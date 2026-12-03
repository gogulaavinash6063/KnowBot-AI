import logging
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Query, Response, UploadFile  # NEW: BackgroundTasks
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..config import settings
from ..database import get_db
from ..deps import get_current_user, get_owned
from ..services import vectorstore  # NEW
from ..services.ingest import ingest_source  # NEW

log = logging.getLogger("knowbot.sources")
router = APIRouter(tags=["Sources & Documents"])
ALLOWED_EXT = {".pdf", ".docx", ".txt", ".md"}


def remove_files(sources) -> None:
    for s in sources:
        if s.document:
            Path(s.document.stored_path).unlink(missing_ok=True)


@router.post("/sources/website", response_model=schemas.SourceOut, status_code=201)
def add_website(body: schemas.WebsiteIn, bg: BackgroundTasks, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):  # NEW: bg
    get_owned(db, models.KnowledgeBase, body.kb_id, user)
    src = models.KnowledgeSource(user_id=user.id, kb_id=body.kb_id, type="website", name=body.name.strip(), url=str(body.url), status="pending")
    db.add(src)
    db.commit()
    bg.add_task(ingest_source, src.id)  # NEW
    return src


@router.post("/sources/upload", response_model=schemas.SourceOut, status_code=201)
async def upload_document(bg: BackgroundTasks, kb_id: int = Form(...), file: UploadFile = File(...), user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):  # NEW: bg first
    get_owned(db, models.KnowledgeBase, kb_id, user)
    name = Path(file.filename or "").name
    ext = Path(name).suffix.lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(415, "Unsupported file type. Upload PDF, DOCX, TXT or MD files.")
    folder = Path(settings.UPLOAD_DIR) / str(user.id)
    folder.mkdir(parents=True, exist_ok=True)
    dest = folder / f"{uuid4().hex}{ext}"
    limit, size = settings.MAX_UPLOAD_MB * 1024 * 1024, 0
    try:
        with dest.open("wb") as out:
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)
                if size > limit:
                    raise HTTPException(413, f"File is larger than {settings.MAX_UPLOAD_MB} MB.")
                out.write(chunk)
        if size == 0:
            raise HTTPException(400, "The file is empty.")
    except HTTPException:
        dest.unlink(missing_ok=True)
        raise
    src = models.KnowledgeSource(user_id=user.id, kb_id=kb_id, type="document", name=name, status="pending")
    src.document = models.Document(user_id=user.id, filename=name, content_type=file.content_type, size=size, stored_path=str(dest))
    db.add(src)
    db.commit()
    bg.add_task(ingest_source, src.id)  # NEW
    log.info("user %s uploaded %s (%s bytes)", user.id, name, size)
    return src


@router.get("/sources", response_model=list[schemas.SourceOut])
def list_sources(kb_id: int | None = Query(None), user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = select(models.KnowledgeSource).where(models.KnowledgeSource.user_id == user.id).order_by(models.KnowledgeSource.id.desc())
    if kb_id:
        q = q.where(models.KnowledgeSource.kb_id == kb_id)
    return db.scalars(q).all()


@router.get("/sources/{source_id}", response_model=schemas.SourceOut)
def get_source(source_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return get_owned(db, models.KnowledgeSource, source_id, user)


@router.delete("/sources/{source_id}", status_code=204)
def delete_source(source_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    src = get_owned(db, models.KnowledgeSource, source_id, user)
    remove_files([src])
    vectorstore.delete_source(src.id) 
    db.delete(src)
    db.commit()
    return Response(status_code=204)


@router.post("/sources/{source_id}/reindex", response_model=schemas.SourceOut)
def reindex_source(source_id: int, bg: BackgroundTasks, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):  # NEW: bg
    src = get_owned(db, models.KnowledgeSource, source_id, user)
    src.status, src.progress = "pending", 0
    db.commit()
    bg.add_task(ingest_source, src.id)  # NEW
    return src


@router.get("/documents", response_model=list[schemas.DocumentOut])
def list_documents(user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(models.Document).where(models.Document.user_id == user.id).order_by(models.Document.id.desc())).all()


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    doc = get_owned(db, models.Document, document_id, user)
    return delete_source(doc.source_id, user, db)