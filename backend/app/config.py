from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+psycopg2://postgres:root@127.0.0.1:5432/knowbot"
    SECRET_KEY: str = "change-me"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    CORS_ORIGINS: str = "http://localhost:5173"
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_MB: int = 20
    model_config = SettingsConfigDict(env_file=".env")
    CHAT_MODEL: str = "gpt-4o-mini"
    EMBEDDING_MODEL: str = "text-embedding-3-small"
    CHROMA_DIR: str = "chroma_db"
    CHUNK_SIZE: int = 1000
    CHUNK_OVERLAP: int = 200
    RETRIEVAL_K: int = 10
    RELEVANCE_THRESHOLD: float = 0.20
    CRAWL_MAX_PAGES: int = 25
    CRAWL_MAX_PAGES: int = 25
    CRAWLER_USER_AGENT: str = "KnowBotAI/1.0 (contact: gogulaavinash22@gmail.com) httpx"


settings = Settings()
