"""Transcription factors router."""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_write_access
from app.models.transcription_factor import TranscriptionFactor
from app.schemas.transcription_factor import TranscriptionFactorCreate, TranscriptionFactorRead

router = APIRouter(prefix="/tfs", tags=["transcription-factors"])


@router.get("/", response_model=List[TranscriptionFactorRead], summary="List all transcription factors")
def list_tfs(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    organism: Optional[str] = Query(None, description="Filter by organism"),
    family: Optional[str] = Query(None, description="Filter by TF family"),
    db: Session = Depends(get_db),
):
    q = db.query(TranscriptionFactor)
    if organism:
        q = q.filter(TranscriptionFactor.organism.ilike(f"%{organism}%"))
    if family:
        q = q.filter(TranscriptionFactor.family.ilike(f"%{family}%"))
    return q.order_by(TranscriptionFactor.name).offset(skip).limit(limit).all()


@router.get("/{tf_id}", response_model=TranscriptionFactorRead, summary="Get a single TF by ID")
def get_tf(tf_id: int, db: Session = Depends(get_db)):
    tf = db.query(TranscriptionFactor).filter(TranscriptionFactor.id == tf_id).first()
    if not tf:
        raise HTTPException(status_code=404, detail=f"TranscriptionFactor {tf_id} not found")
    return tf


@router.post(
    "/",
    response_model=TranscriptionFactorRead,
    status_code=201,
    summary="Create a new TF",
    dependencies=[Depends(require_write_access)],
)
def create_tf(payload: TranscriptionFactorCreate, db: Session = Depends(get_db)):
    db_tf = TranscriptionFactor(**payload.model_dump())
    db.add(db_tf)
    db.commit()
    db.refresh(db_tf)
    return db_tf
