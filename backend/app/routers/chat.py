from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user, get_owned

router = APIRouter(prefix="/chat", tags=["Chat"])

NOT_FOUND_TEXT = ("I couldn't find the requested information in the provided website or documentation. "
                  "Please provide additional documentation or check the official source.")


@router.post("/ask", response_model=schemas.ConversationOut)
def ask(body: schemas.AskIn, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Saves the question and returns the updated conversation.

    Milestone 2 has no retrieval engine yet, so the assistant reply is always the NOT_FOUND fallback.
    Milestone 3 replaces this block with the RAG pipeline (ANSWERED / PARTIALLY_ANSWERED / NOT_FOUND).
    """
    if body.conversation_id:
        conv = get_owned(db, models.Conversation, body.conversation_id, user)
    else:
        if not body.kb_id:
            raise HTTPException(422, "kb_id is required to start a new conversation.")
        get_owned(db, models.KnowledgeBase, body.kb_id, user)
        conv = models.Conversation(user_id=user.id, kb_id=body.kb_id, title=body.question.strip()[:60])
        db.add(conv)
        db.flush()
    conv.messages.append(models.Message(role="user", content=body.question.strip()))
    conv.messages.append(models.Message(role="ai", content=NOT_FOUND_TEXT, status="NOT_FOUND", sources=[]))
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


@router.get("/{conversation_id}", response_model=schemas.ConversationOut)
def get_conversation(conversation_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return get_owned(db, models.Conversation, conversation_id, user)


@router.delete("/{conversation_id}", status_code=204)
def delete_conversation(conversation_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(get_owned(db, models.Conversation, conversation_id, user))
    db.commit()
    return Response(status_code=204)
