import logging

from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter

from ..config import settings
from ..database import SessionLocal
from ..models import KnowledgeSource
from . import extractors, vectorstore

log = logging.getLogger("knowbot.ingest")


def _set(db, src, status, progress):
    src.status, src.progress = status, progress
    db.commit()


def ingest_source(source_id: int) -> None:
    db = SessionLocal()  # background task: needs its own DB session
    try:
        src = db.get(KnowledgeSource, source_id)
        if not src:
            return
        _set(db, src, "indexing", 5)
        vectorstore.delete_source(src.id)  # re-index starts clean

        if src.type == "website":
            sections = extractors.crawl(src.url, settings.CRAWL_MAX_PAGES)
        else:
            sections = extractors.read_document(src.document.stored_path, src.document.filename)
        _set(db, src, "indexing", 35)

        splitter = RecursiveCharacterTextSplitter(
            chunk_size=settings.CHUNK_SIZE, chunk_overlap=settings.CHUNK_OVERLAP,
            separators=["\n## ", "\n\n", "\n", ". ", " ", ""],
        )
        docs: list[Document] = []
        seen_chunks: set[str] = set()
        for sec in sections:
            for piece in splitter.split_text(sec.text):
                norm = " ".join(piece.split())
                if not norm or norm in seen_chunks:
                    continue
                seen_chunks.add(norm)
                docs.append(Document(page_content=piece, metadata={
                    "user_id": src.user_id, "kb_id": src.kb_id, "source_id": src.id,
                    "title": sec.title or src.name, "url": sec.url, "page": sec.page, "chunk": len(docs),
                }))
        if not docs:
            raise ValueError("No readable text found")

        for i in range(0, len(docs), 50):  # embed in batches so progress moves
            vectorstore.add_chunks(docs[i:i + 50])
            _set(db, src, "indexing", 35 + int(60 * min(i + 50, len(docs)) / len(docs)))
        _set(db, src, "indexed", 100)
    except Exception:
        log.exception("Indexing failed for source %s", source_id)
        db.rollback()
        src = db.get(KnowledgeSource, source_id)
        if src:
            _set(db, src, "failed", 0)
    finally:
        db.close()