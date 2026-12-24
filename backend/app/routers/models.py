"""Computational models router (v1.1.0)."""
import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.dependencies import require_write_access
from app.models.architecture_spec import ModelArchitectureSpec
from app.models.computational_model import ComputationalModel, model_dataset_association
from app.models.evaluation import ModelEvaluation
from app.schemas.computational_model import (
    ArchitectureSpecRead,
    ComputationalModelCreate,
    ComputationalModelRead,
    ComputationalModelSummary,
    EvaluationRead,
)
from app.schemas.dataset import AssociatedModelBrief, DatasetRead

router = APIRouter(prefix="/models", tags=["models"])


@router.get("/", response_model=List[ComputationalModelSummary], summary="List all computational models")
def list_models(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    model_type: Optional[str] = Query(None, description="Filter by model type (CNN, Transformer, MLP, Hybrid)"),
    organism: Optional[str] = Query(None, description="Filter by training/study organism"),
    model_role: Optional[str] = Query(None, description="Filter by role (foundation_model, task_specific_predictor)"),
    prediction_domain: Optional[str] = Query(None, description="Filter by prediction domain"),
    db: Session = Depends(get_db),
):
    q = db.query(ComputationalModel)
    if model_type:
        q = q.filter(ComputationalModel.model_type.ilike(f"%{model_type}%"))
    if organism:
        q = q.filter(
            (ComputationalModel.training_organism.ilike(f"%{organism}%"))
            | (ComputationalModel.study_organism.ilike(f"%{organism}%"))
            | (ComputationalModel.evaluation_organism.ilike(f"%{organism}%"))
        )
    if model_role:
        q = q.filter(ComputationalModel.model_role == model_role)
    if prediction_domain:
        q = q.filter(ComputationalModel.prediction_domain == prediction_domain)
    return q.order_by(ComputationalModel.id).offset(skip).limit(limit).all()


def _serialize_model_with_dataset_roles(db: Session, model: ComputationalModel) -> ComputationalModelRead:
    out = ComputationalModelRead.model_validate(model)
    ds_ids = [ds.id for ds in model.associated_datasets]
    if not ds_ids:
        return out
    role_rows = db.execute(
        select(
            model_dataset_association.c.dataset_id,
            model_dataset_association.c.model_id,
            model_dataset_association.c.role,
        ).where(model_dataset_association.c.dataset_id.in_(ds_ids))
    ).fetchall()
    pair_roles = {(r.dataset_id, r.model_id): r.role for r in role_rows}
    serialized_datasets: list[DatasetRead] = []
    for ds in model.associated_datasets:
        ds_out = DatasetRead.model_validate(ds)
        ds_out.role = pair_roles.get((ds.id, model.id))
        ds_out.associated_models = [
            AssociatedModelBrief(
                id=m.id,
                name=m.name,
                model_type=m.model_type,
                role=pair_roles.get((ds.id, m.id)),
            )
            for m in ds.associated_models
        ]
        serialized_datasets.append(ds_out)
    out.associated_datasets = serialized_datasets
    return out


@router.get("/{model_id}", response_model=ComputationalModelRead, summary="Get a single model with full detail")
def get_model(model_id: int, db: Session = Depends(get_db)):
    model = (
        db.query(ComputationalModel)
        .options(
            selectinload(ComputationalModel.paper),
            selectinload(ComputationalModel.papers),
            selectinload(ComputationalModel.transcription_factors),
            selectinload(ComputationalModel.associated_datasets),
            selectinload(ComputationalModel.architecture_specs),
            selectinload(ComputationalModel.evaluations),
        )
        .filter(ComputationalModel.id == model_id)
        .first()
    )
    if not model:
        raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
    return _serialize_model_with_dataset_roles(db, model)


@router.get(
    "/{model_id}/architecture",
    response_model=List[ArchitectureSpecRead],
    summary="Get architecture specification variants/components for a model",
)
def get_model_architecture(model_id: int, db: Session = Depends(get_db)):
    if not db.query(ComputationalModel.id).filter(ComputationalModel.id == model_id).first():
        raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
    return (
        db.query(ModelArchitectureSpec)
        .filter(ModelArchitectureSpec.model_id == model_id)
        .order_by(ModelArchitectureSpec.id)
        .all()
    )


@router.get(
    "/{model_id}/evaluations",
    response_model=List[EvaluationRead],
    summary="Get protocol-stratified evaluation results for a model",
)
def get_model_evaluations(
    model_id: int,
    comparison_group: Optional[str] = Query(None),
    metric_name: Optional[str] = Query(None),
    result_type: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    if not db.query(ComputationalModel.id).filter(ComputationalModel.id == model_id).first():
        raise HTTPException(status_code=404, detail=f"Model {model_id} not found")
    q = db.query(ModelEvaluation).filter(ModelEvaluation.model_id == model_id)
    if comparison_group:
        q = q.filter(ModelEvaluation.comparison_group == comparison_group)
    if metric_name:
        q = q.filter(ModelEvaluation.metric_name.ilike(f"%{metric_name}%"))
    if result_type:
        q = q.filter(ModelEvaluation.result_type == result_type)
    return q.order_by(ModelEvaluation.id).all()


@router.post(
    "/",
    response_model=ComputationalModelRead,
    status_code=201,
    summary="Create a new model",
    dependencies=[Depends(require_write_access)],
)
def create_model(payload: ComputationalModelCreate, db: Session = Depends(get_db)):
    data = payload.model_dump()
    if isinstance(data.get("prediction_tasks"), list):
        data["prediction_tasks"] = json.dumps(data["prediction_tasks"])
    db_model = ComputationalModel(**data)
    db.add(db_model)
    db.commit()
    db.refresh(db_model)
    return db_model
