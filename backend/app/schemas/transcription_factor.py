"""Pydantic v2 schemas for TranscriptionFactor."""
from typing import Optional
from pydantic import BaseModel, ConfigDict


class TranscriptionFactorBase(BaseModel):
    name: str
    gene_symbol: Optional[str] = None
    alternative_names: Optional[str] = None
    organism: Optional[str] = None
    organism_taxon_id: Optional[str] = None
    family: Optional[str] = None
    dbd_class: Optional[str] = None
    role: Optional[str] = None
    uniprot_id: Optional[str] = None
    jaspar_id: Optional[str] = None
    encode_id: Optional[str] = None
    unibind_id: Optional[str] = None
    description: Optional[str] = None
    data_source: str = "manual_curation"
    curation_notes: Optional[str] = None


class TranscriptionFactorCreate(TranscriptionFactorBase):
    pass


class TranscriptionFactorRead(TranscriptionFactorBase):
    id: int
    model_config = ConfigDict(from_attributes=True)
