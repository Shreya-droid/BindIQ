"""Datasets router."""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import require_write_access
from app.models.computational_model import ComputationalModel, model_dataset_association
from app.models.dataset import Dataset
from app.schemas.dataset import AssociatedModelBrief, DatasetCreate, DatasetRead

router = APIRouter(prefix="/datasets", tags=["datasets"])


def _serialize_dataset_with_roles(db: Session, ds: Dataset) -> DatasetRead:
    role_rows = db.execute(
        model_dataset_association.select().where(model_dataset_association.c.dataset_id == ds.id)
    ).fetchall()
    role_map = {r.model_id: r.role for r in role_rows}
    out = DatasetRead.model_validate(ds)
    out.associated_models = [
        AssociatedModelBrief(
            id=m.id,
            name=m.name,
            model_type=m.model_type,
            role=role_map.get(m.id),
        )
        for m in ds.associated_models
    ]
    return out


@router.get("/", response_model=List[DatasetRead], summary="List all datasets")
def list_datasets(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    source: Optional[str] = Query(None, description="Filter by source (ENCODE, GEO, ...)"),
    data_type: Optional[str] = Query(None, description="Filter by data type"),
    organism: Optional[str] = Query(None, description="Filter by organism"),
    model_id: Optional[int] = Query(None, description="Filter by associated model ID"),
    tf_id: Optional[int] = Query(None, description="Filter by associated TF ID"),
    db: Session = Depends(get_db),
):
    q = db.query(Dataset).options(joinedload(Dataset.associated_models))
    if source:
        q = q.filter(Dataset.source.ilike(f"%{source}%"))
    if data_type:
        q = q.filter(Dataset.data_type.ilike(f"%{data_type}%"))
    if organism:
        q = q.filter(Dataset.organism.ilike(f"%{organism}%"))
    if model_id:
        q = q.filter(
            or_(
                Dataset.model_id == model_id,
                Dataset.associated_models.any(ComputationalModel.id == model_id),
            )
        )
    if tf_id:
        q = q.filter(Dataset.tf_id == tf_id)
    rows = q.order_by(Dataset.name).offset(skip).limit(limit).all()
    return [_serialize_dataset_with_roles(db, ds) for ds in rows]


@router.get("/{dataset_id}", response_model=DatasetRead, summary="Get a single dataset by ID")
def get_dataset(dataset_id: int, db: Session = Depends(get_db)):
    ds = (
        db.query(Dataset)
        .options(joinedload(Dataset.associated_models))
        .filter(Dataset.id == dataset_id)
        .first()
    )
    if not ds:
        raise HTTPException(status_code=404, detail=f"Dataset {dataset_id} not found")
    return _serialize_dataset_with_roles(db, ds)


@router.post(
    "/",
    response_model=DatasetRead,
    status_code=201,
    summary="Create a new dataset",
    dependencies=[Depends(require_write_access)],
)
def create_dataset(payload: DatasetCreate, db: Session = Depends(get_db)):
    db_ds = Dataset(**payload.model_dump())
    db.add(db_ds)
    db.commit()
    db.refresh(db_ds)
    return db_ds
