"""
conftest.py — sets up a temp-file SQLite database for all tests.

Using a file-based SQLite (not :memory:) so that the lifespan's
`Base.metadata.create_all(bind=engine)` and the test session share the same
physical database. The temp file is cleaned up after the session.
"""
import os
import tempfile
import pytest


@pytest.fixture(scope="session", autouse=True)
def patch_db_engine(tmp_path_factory):
    """
    Redirect app.database to a session-scoped temp SQLite file BEFORE the
    app module is first imported by any test.
    """
    import app.database as db_module
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    # Create a temp file for the test DB
    tmp_dir = tmp_path_factory.mktemp("test_db")
    db_path = tmp_dir / "test_tf_explorer.db"
    test_url = f"sqlite:///{db_path}"

    test_engine = create_engine(
        test_url,
        connect_args={"check_same_thread": False},
    )
    TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

    # Patch before any TestClient creates the lifespan
    original_engine = db_module.engine
    original_session = db_module.SessionLocal

    db_module.engine = test_engine
    db_module.SessionLocal = TestSessionLocal

    def override_get_db():
        db = TestSessionLocal()
        try:
            yield db
        finally:
            db.close()

    db_module._override_get_db = override_get_db

    # Create tables and seed test data
    from app.models import Paper, ComputationalModel, TranscriptionFactor, Dataset  # noqa: F401
    from app.seed.seed_data import seed_database

    db_module.Base.metadata.create_all(bind=test_engine)
    with TestSessionLocal() as session:
        seed_database(session)

    yield test_engine

    db_module.engine = original_engine
    db_module.SessionLocal = original_session
    test_engine.dispose()
