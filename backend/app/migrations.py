"""Idempotent SQLite/SQLAlchemy schema migration helper for v1.1.0."""
from sqlalchemy import text
from sqlalchemy.engine import Engine

from app.database import Base
import app.models  # noqa: F401 — ensure all ORM models are registered


ADDITIVE_COLUMNS: dict[str, list[tuple[str, str]]] = {
    "papers": [
        ("publication_status", "VARCHAR(100)"),
    ],
    "datasets": [
        ("purpose", "VARCHAR(100)"),
        ("evidence_status", "VARCHAR(50) DEFAULT 'Reported'"),
        ("download_url_label", "VARCHAR(120)"),
        ("secondary_url", "VARCHAR(500)"),
        ("secondary_url_label", "VARCHAR(120)"),
        ("dataset_size", "VARCHAR(200)"),
    ],
    "computational_models": [
        ("model_key", "VARCHAR(100)"),
        ("model_role", "VARCHAR(100)"),
        ("prediction_domain", "VARCHAR(100)"),
        ("prediction_tasks", "TEXT"),
        ("learning_paradigm", "VARCHAR(250)"),
        ("backbone_model_id", "INTEGER REFERENCES computational_models(id)"),
        ("backbone_name", "VARCHAR(200)"),
        ("pretraining_organism", "VARCHAR(200)"),
        ("fine_tuning_organism", "VARCHAR(200)"),
        ("evaluation_organism", "VARCHAR(200)"),
        ("study_organism", "VARCHAR(200)"),
        ("cross_species_applicability", "TEXT"),
        ("inference_requirements", "TEXT"),
        ("source_code_url", "VARCHAR(500)"),
        ("source_code_platform", "VARCHAR(100)"),
        ("web_server_url", "VARCHAR(500)"),
        ("backbone_parameters", "VARCHAR(100)"),
        ("trainable_parameters", "VARCHAR(100)"),
        ("evidence_status", "VARCHAR(50) DEFAULT 'Reported'"),
    ],
}


def run_migrations(engine: Engine) -> None:
    """
    Safely apply idempotent schema migrations:
    1. Create any missing tables via Base.metadata.create_all.
    2. Add any missing v1.1.0 columns to existing tables via ALTER TABLE.
    3. Create unique index on computational_models.model_key if missing.
    """
    Base.metadata.create_all(bind=engine)

    with engine.begin() as conn:
        for table_name, columns in ADDITIVE_COLUMNS.items():
            existing_rows = conn.execute(
                text(f"PRAGMA table_info('{table_name}')")
            ).fetchall()
            existing_cols = {row[1] for row in existing_rows}
            for col_name, col_type in columns:
                if col_name not in existing_cols:
                    conn.execute(
                        text(
                            f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_type}"
                        )
                    )

        conn.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS ix_computational_models_model_key "
                "ON computational_models (model_key)"
            )
        )
