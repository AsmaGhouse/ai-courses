from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import bad_request, unauthorized
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User


def register_user(db: Session, email: str, password: str, display_name: str) -> tuple[User, str]:
    normalized = email.strip().lower()
    existing = db.scalar(select(User).where(User.email == normalized))
    if existing:
        raise bad_request("An account with this email already exists")

    user = User(
        email=normalized,
        password_hash=hash_password(password),
        display_name=display_name.strip(),
        role="learner",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.role)
    return user, token


def authenticate_user(db: Session, email: str, password: str) -> tuple[User, str]:
    normalized = email.strip().lower()
    user = db.scalar(select(User).where(User.email == normalized))
    if not user or not user.is_active or not verify_password(password, user.password_hash):
        raise unauthorized("Invalid email or password")

    token = create_access_token(user.id, user.role)
    return user, token
