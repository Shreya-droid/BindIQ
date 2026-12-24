"""Evaluations router — protocol-stratified metrics and comparison groups."""
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.evaluation import ModelEvaluation
from app.schemas.computational_model import EvaluationRead

router = APIRouter(prefix="/evaluations", tags=["evaluations"])


@router.get("/", response_model=List[EvaluationRead], summary="List evaluation results with protocol filters")
def list_evaluations(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    model_id: Optional[int] = Query(None),
    comparison_group: Optional[str] = Query(None),
    metric_name: Optional[str] = Query(None),
    result_type: Optional[str] = Query(None),
    organism: Optional[str] = Query(None),
    tf_name: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(ModelEvaluation)
    if model_id is not None:
        q = q.filter(ModelEvaluation.model_id == model_id)
    if comparison_group:
        q = q.filter(ModelEvaluation.comparison_group == comparison_group)
    if metric_name:
        q = q.filter(ModelEvaluation.metric_name.ilike(f"%{metric_name}%"))
    if result_type:
        q = q.filter(ModelEvaluation.result_type == result_type)
    if organism:
        q = q.filter(ModelEvaluation.organism.ilike(f"%{organism}%"))
    if tf_name:
        q = q.filter(ModelEvaluation.tf_name.ilike(f"%{tf_name}%"))
    return q.order_by(ModelEvaluation.id).offset(skip).limit(limit).all()


@router.get("/comparison-groups", summary="List compatible evaluation comparison groups")
def list_comparison_groups(db: Session = Depends(get_db)):
    rows = (
        db.query(ModelEvaluation.comparison_group, func.count(ModelEvaluation.id))
        .group_by(ModelEvaluation.comparison_group)
        .order_by(ModelEvaluation.comparison_group)
        .all()
    )
    return [{"comparison_group": g, "count": c} for g, c in rows]
