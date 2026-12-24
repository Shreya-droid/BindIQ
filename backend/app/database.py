"""
Database engine, session factory, and base class for SQLAlchemy ORM.

Phase 1: SQLite (zero-config, local dev).
Future phases: swap DATABASE_URL to PostgreSQL without touching any model code.
"""
from pathlib import Path

from sqlalchemy import create_engine, event
import os
from sqlalchemy.orm import sessionmaker, DeclarativeBase

# ---------------------------------------------------------------------------
# Database URL — SQLite stored in backend/data/ (default) or configurable via env
# ---------------------------------------------------------------------------
DB_DIR = Path(__file__).parent.parent / "data"
DB_DIR.mkdir(exist_ok=True)
DEFAULT_DB_URL = f"sqlite:///{DB_DIR}/tf_explorer.db"
DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_DB_URL)

is_sqlite = DATABASE_URL.startswith("sqlite")
connect_args = {"check_same_thread": False} if is_sqlite else {}

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
    echo=False,  # Set True for SQL debug logging
)

if is_sqlite:
    # Enable WAL mode for better SQLite concurrency
    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Declarative base for all ORM models."""
    pass


# ---------------------------------------------------------------------------
# FastAPI dependency
# ---------------------------------------------------------------------------
def get_db():
    """Yield a database session; always closes on exit."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
