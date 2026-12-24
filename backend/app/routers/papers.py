"""Papers router — CRUD for published papers."""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_write_access
from app.models.paper import Paper
from app.schemas.paper import PaperCreate, PaperRead

router = APIRouter(prefix="/papers", tags=["papers"])


@router.get("/", response_model=List[PaperRead], summary="List all papers")
def list_papers(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    year: Optional[int] = Query(None, description="Filter by publication year"),
    journal: Optional[str] = Query(None, description="Filter by journal name (partial match)"),
    db: Session = Depends(get_db),
):
    q = db.query(Paper)
    if year:
        q = q.filter(Paper.year == year)
    if journal:
        q = q.filter(Paper.journal.ilike(f"%{journal}%"))
    return q.order_by(Paper.year.desc()).offset(skip).limit(limit).all()


@router.get("/{paper_id}", response_model=PaperRead, summary="Get a single paper by ID")
def get_paper(paper_id: int, db: Session = Depends(get_db)):
    paper = db.query(Paper).filter(Paper.id == paper_id).first()
    if not paper:
        raise HTTPException(status_code=404, detail=f"Paper {paper_id} not found")
    return paper


@router.post(
    "/",
    response_model=PaperRead,
    status_code=201,
    summary="Create a new paper",
    dependencies=[Depends(require_write_access)],
)
def create_paper(payload: PaperCreate, db: Session = Depends(get_db)):
    db_paper = Paper(**payload.model_dump())
    db.add(db_paper)
    db.commit()
    db.refresh(db_paper)
    return db_paper
