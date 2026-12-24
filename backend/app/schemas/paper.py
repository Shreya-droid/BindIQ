"""Pydantic v2 schemas for Paper."""
from typing import Optional
from pydantic import BaseModel, ConfigDict


class PaperBase(BaseModel):
    title: str
    authors: Optional[str] = None
    year: Optional[int] = None
    journal: Optional[str] = None
    doi: Optional[str] = None
    pubmed_id: Optional[str] = None
    arxiv_id: Optional[str] = None
    abstract: Optional[str] = None
    url: Optional[str] = None
    citation_count: Optional[int] = None
    publication_status: Optional[str] = None
    data_source: str = "manual_curation"
    curated_by: Optional[str] = None
    curation_notes: Optional[str] = None


class PaperCreate(PaperBase):
    pass


class PaperRead(PaperBase):
    id: int
    model_config = ConfigDict(from_attributes=True)
