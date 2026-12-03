from fastapi import APIRouter, Depends, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user, get_owned
from .sources import remove_files
from ..services import vectorstore

router = APIRouter(prefix="/knowledge-bases", tags=["Knowledge Bases"])


@router.post("", response_model=schemas.KBOut, status_code=201)
def create_kb(body: schemas.KBCreate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    kb = models.KnowledgeBase(user_id=user.id, name=body.name.strip(), description=body.description.strip())
    db.add(kb)
    db.commit()
    return kb


@router.get("", response_model=list[schemas.KBOut])
def list_kbs(user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(models.KnowledgeBase).where(models.KnowledgeBase.user_id == user.id).order_by(models.KnowledgeBase.id.desc())).all()


@router.get("/{kb_id}", response_model=schemas.KBOut)
def get_kb(kb_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return get_owned(db, models.KnowledgeBase, kb_id, user)


@router.patch("/{kb_id}", response_model=schemas.KBOut)
def update_kb(kb_id: int, body: schemas.KBUpdate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    kb = get_owned(db, models.KnowledgeBase, kb_id, user)
    for k, v in body.model_dump(exclude_unset=True, exclude_none=True).items():
        setattr(kb, k, v.strip())
    db.commit()
    return kb


@router.delete("/{kb_id}", status_code=204)
def delete_kb(kb_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    kb = get_owned(db, models.KnowledgeBase, kb_id, user)
    remove_files(kb.sources)
    for s in kb.sources:                    # <- new
        vectorstore.delete_source(s.id)
    db.delete(kb)
    db.commit()
    return Response(status_code=204)
