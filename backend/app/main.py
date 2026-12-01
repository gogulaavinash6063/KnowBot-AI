import logging

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .routers import auth, chat, knowledge_bases, sources

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

app = FastAPI(title="KnowBot AI API", version="0.2.0", description="Milestone 2: auth, knowledge bases, sources, documents, chat history, feedback.")
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in settings.CORS_ORIGINS.split(",")], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

api = APIRouter(prefix="/api")
for r in (auth.router, knowledge_bases.router, sources.router, chat.router):
    api.include_router(r)


@api.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}


app.include_router(api)
