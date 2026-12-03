import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user, get_owned
from ..services import rag

log = logging.getLogger("knowbot.chat")
router = APIRouter(prefix="/chat", tags=["Chat"])

FALLBACK_STATUSES = ("NOT_FOUND", "NO_SOURCES", "INDEXING", "SOURCE_FAILED")


@router.post("/ask", response_model=schemas.ConversationOut)
def ask(body: schemas.AskIn, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if body.conversation_id:
        conv = get_owned(db, models.Conversation, body.conversation_id, user)
        if body.kb_id is not None:               # the chat can change scope at any time
            new_kb = body.kb_id or None          # 0 means all sources
            if new_kb != conv.kb_id:
                if new_kb:
                    get_owned(db, models.KnowledgeBase, new_kb, user)
                conv.kb_id = new_kb
    else:
        kb = body.kb_id or None                  # None or 0 means all sources
        if kb:
            get_owned(db, models.KnowledgeBase, kb, user)
        conv = models.Conversation(user_id=user.id, kb_id=kb, title=body.question.strip()[:60])
        db.add(conv)
        db.flush()

    question = body.question.strip()

    # The sources this chat may search: all of the user's sources, or one knowledge base if one is set.
    q = select(models.KnowledgeSource).where(models.KnowledgeSource.user_id == user.id)
    if conv.kb_id:
        q = q.where(models.KnowledgeSource.kb_id == conv.kb_id)
    kb_sources = [
        {"name": s.name, "type": s.type, "url": s.url, "status": s.status}
        for s in db.scalars(q).all()
    ]

    history = []
    for m in conv.messages:
        if m.role == "ai" and m.status in FALLBACK_STATUSES:
            if history and history[-1][0] == "human":
                history.pop()                    # drop the question that got a fallback reply
            continue
        history.append(("human" if m.role == "user" else "ai", m.content))

    try:
        result = rag.answer(question, history, user.id, conv.kb_id, kb_sources=kb_sources)
    except Exception:
        log.exception("RAG failed")
        db.rollback()
        raise HTTPException(502, "The AI service is unavailable. Please try again.")

    conv.messages.append(models.Message(role="user", content=question))
    conv.messages.append(models.Message(role="ai", content=result["content"], status=result["status"], sources=result["sources"]))
    conv.updated_at = datetime.now(timezone.utc)
    db.commit()
    return conv


@router.get("/history", response_model=list[schemas.ConversationOut])
def history(user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = select(models.Conversation).where(models.Conversation.user_id == user.id).order_by(models.Conversation.updated_at.desc())
    return db.scalars(q).all()


@router.post("/feedback", status_code=204)
def feedback(body: schemas.FeedbackIn, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    msg = db.get(models.Message, body.message_id)
    conv = db.get(models.Conversation, msg.conversation_id) if msg else None
    if not msg or msg.role != "ai" or conv.user_id != user.id:
        raise HTTPException(404, "Message not found")
    fb = db.scalar(select(models.Feedback).where(models.Feedback.message_id == msg.id, models.Feedback.user_id == user.id))
    if fb:
        fb.helpful, fb.comment = body.helpful, body.comment
    else:
        db.add(models.Feedback(message_id=msg.id, user_id=user.id, helpful=body.helpful, comment=body.comment))
    db.commit()
    return Response(status_code=204)


@router.post("/contact-request", response_model=schemas.ContactRequestOut, status_code=201)
def contact_request(body: schemas.ContactRequestIn, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if body.conversation_id:
        get_owned(db, models.Conversation, body.conversation_id, user)  # makes sure it's the user's own chat
    cr = models.ContactRequest(user_id=user.id, **body.model_dump())
    db.add(cr)
    db.commit()
    return cr


@router.get("/{conversation_id}", response_model=schemas.ConversationOut)
def get_conversation(conversation_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return get_owned(db, models.Conversation, conversation_id, user)


@router.delete("/{conversation_id}", status_code=204)
def delete_conversation(conversation_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(get_owned(db, models.Conversation, conversation_id, user))
    db.commit()
    return Response(status_code=204)