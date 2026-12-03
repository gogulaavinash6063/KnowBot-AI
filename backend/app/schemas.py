from datetime import datetime

from pydantic import AnyHttpUrl, BaseModel, ConfigDict, EmailStr, Field


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---- auth ----
class RegisterIn(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(max_length=72)


class UserOut(ORM):
    id: int
    first_name: str
    last_name: str
    email: EmailStr


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ProfileUpdate(BaseModel):
    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, min_length=1, max_length=100)
    email: EmailStr | None = None


# ---- knowledge bases / sources ----
class KBCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    description: str = Field(default="", max_length=2000)


class KBUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=2000)


class KBOut(ORM):
    id: int
    name: str
    description: str
    status: str
    created_at: datetime


class WebsiteIn(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    url: AnyHttpUrl
    kb_id: int


class SourceOut(ORM):
    id: int
    type: str
    name: str
    url: str | None
    kb_id: int
    status: str
    progress: int
    size: int | None
    created_at: datetime


class DocumentOut(ORM):
    id: int
    source_id: int
    kb_id: int
    filename: str
    content_type: str | None
    size: int
    created_at: datetime


# ---- chat ----
class AskIn(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    kb_id: int | None = None
    conversation_id: int | None = None


class MessageOut(ORM):
    id: int
    role: str
    content: str
    status: str | None
    sources: list[dict]
    created_at: datetime


class ConversationOut(ORM):
    id: int
    title: str
    kb_id: int | None
    created_at: datetime
    updated_at: datetime
    messages: list[MessageOut]


class FeedbackIn(BaseModel):
    message_id: int
    helpful: bool
    comment: str | None = Field(default=None, max_length=2000)

class ContactRequestIn(BaseModel):
    conversation_id: int | None = None
    question: str = Field(min_length=1, max_length=4000)
    name: str = Field(min_length=1, max_length=150)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=50)
    
class ContactRequestOut(ORM):
    id: int
    status: str
    created_at: datetime