"""Dashboard aggregate statistics and dynamic filter metadata service (v1.1.0)."""
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.architecture_spec import ModelArchitectureSpec
from app.models.computational_model import ComputationalModel
from app.models.dataset import Dataset
from app.models.evaluation import ModelEvaluation
from app.models.paper import Paper
from app.models.transcription_factor import TranscriptionFactor


def _group_counts(db: Session, column) -> dict[str, int]:
    rows = db.query(column, func.count(column)).group_by(column).all()
    return {(row[0] or "Unknown"): row[1] for row in rows}


def _distinct_values(db: Session, column) -> list[str]:
    rows = db.query(column).filter(column.isnot(None)).distinct().order_by(column).all()
    return [r[0] for r in rows if r[0]]


def get_dashboard_stats(db: Session) -> dict:
    """Return counts, dynamic distributions, and frontend filter metadata."""
    total_papers = db.query(func.count(Paper.id)).scalar()
    total_models = db.query(func.count(ComputationalModel.id)).scalar()
    total_tfs = db.query(func.count(TranscriptionFactor.id)).scalar()
    total_datasets = db.query(func.count(Dataset.id)).scalar()
    total_architecture_specs = db.query(func.count(ModelArchitectureSpec.id)).scalar()
    total_evaluations = db.query(func.count(ModelEvaluation.id)).scalar()

    return {
        # v1.0.0 preserved keys
        "total_papers": total_papers,
        "total_models": total_models,
        "total_tfs": total_tfs,
        "total_datasets": total_datasets,
        "model_type_breakdown": _group_counts(db, ComputationalModel.model_type),
        "organism_breakdown": _group_counts(db, TranscriptionFactor.organism),
        "data_type_breakdown": _group_counts(db, Dataset.data_type),
        # v1.1.0 dynamic breakdowns & filter metadata
        "total_architecture_specs": total_architecture_specs,
        "total_evaluations": total_evaluations,
        "model_role_breakdown": _group_counts(db, ComputationalModel.model_role),
        "prediction_domain_breakdown": _group_counts(db, ComputationalModel.prediction_domain),
        "source_platform_breakdown": _group_counts(db, ComputationalModel.source_code_platform),
        "filters": {
            "model_types": _distinct_values(db, ComputationalModel.model_type),
            "model_roles": _distinct_values(db, ComputationalModel.model_role),
            "prediction_domains": _distinct_values(db, ComputationalModel.prediction_domain),
            "organisms": _distinct_values(db, ComputationalModel.training_organism),
            "tf_organisms": _distinct_values(db, TranscriptionFactor.organism),
            "dataset_organisms": _distinct_values(db, Dataset.organism),
            "dataset_sources": _distinct_values(db, Dataset.source),
            "comparison_groups": _distinct_values(db, ModelEvaluation.comparison_group),
        },
    }
