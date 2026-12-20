from collections.abc import Generator
import logging

from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings

logger = logging.getLogger(__name__)


def _build_engine():
    url = settings.DATABASE_URL
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    eng = create_engine(url, pool_pre_ping=True, connect_args=connect_args)

    if settings.APP_ENV == "local" and url.startswith("postgresql"):
        try:
            with eng.connect():
                pass
        except OperationalError:
            logger.warning("PostgreSQL unreachable in local mode; falling back to SQLite ./dev.db")
            eng.dispose()
            eng = create_engine(
                "sqlite+pysqlite:///./dev.db",
                pool_pre_ping=True,
                connect_args={"check_same_thread": False},
            )
    return eng


engine = _build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
