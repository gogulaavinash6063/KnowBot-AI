from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from . import models
from .database import get_db
from .security import decode_token

bearer = HTTPBearer(auto_error=False)


def get_current_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> models.User:
    error = HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token", headers={"WWW-Authenticate": "Bearer"})
    if not creds:
        raise error
    user_id = decode_token(creds.credentials)
    user = db.get(models.User, user_id) if user_id else None
    if not user:
        raise error
    return user


def get_owned(db: Session, model, obj_id: int, user: models.User):
    """Fetch an object only if it belongs to the user (per-user isolation). Returns 404 otherwise."""
    obj = db.get(model, obj_id)
    if not obj or obj.user_id != user.id:
        raise HTTPException(404, f"{model.__name__} not found")
    return obj
