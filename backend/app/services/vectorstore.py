from functools import lru_cache

from langchain_chroma import Chroma
from langchain_openai import OpenAIEmbeddings

from ..config import settings


@lru_cache
def get_store() -> Chroma:
    return Chroma(
        collection_name="knowbot",
        embedding_function=OpenAIEmbeddings(model=settings.EMBEDDING_MODEL, api_key=settings.OPENAI_API_KEY),
        persist_directory=settings.CHROMA_DIR,
    )


def add_chunks(docs) -> None:
    get_store().add_documents(docs, ids=[f"{d.metadata['source_id']}-{d.metadata['chunk']}" for d in docs])


def delete_source(source_id: int) -> None:
    store = get_store()
    ids = store.get(where={"source_id": source_id})["ids"]
    if ids:
        store.delete(ids=ids)


def search(query: str, user_id: int, kb_id: int | None, k: int):
    """Returns [(chunk, similarity 0..1)].
    kb_id None or 0 means: search ALL of this user's sources. The user filter always applies,
    which is what keeps each user's data isolated."""
    if kb_id:
        flt = {"$and": [{"user_id": user_id}, {"kb_id": kb_id}]}
    else:
        flt = {"user_id": user_id}  # never put None inside a Chroma filter
    hits = get_store().similarity_search_with_score(query, k=k, filter=flt)
    # Chroma returns squared L2 distance. OpenAI vectors have length 1, so cosine similarity = 1 - d/2.
    return [(doc, 1 - dist / 2) for doc, dist in hits]