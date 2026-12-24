"""Pydantic v2 schemas for Dataset."""
from typing import List, Optional
from pydantic import BaseModel, ConfigDict


class AssociatedModelBrief(BaseModel):
    id: int
    name: str
    model_type: Optional[str] = None
    role: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class DatasetBase(BaseModel):
    name: str
    description: Optional[str] = None
    source: Optional[str] = None
    data_type: Optional[str] = None
    organism: Optional[str] = None
    cell_line: Optional[str] = None
    tissue: Optional[str] = None
    genome_assembly: Optional[str] = None
    accession: Optional[str] = None
    geo_accession: Optional[str] = None
    encode_accession: Optional[str] = None
    download_url: Optional[str] = None
    download_url_label: Optional[str] = None
    secondary_url: Optional[str] = None
    secondary_url_label: Optional[str] = None
    file_format: Optional[str] = None
    size_mb: Optional[int] = None
    dataset_size: Optional[str] = None
    usage_role: Optional[str] = None
    purpose: Optional[str] = None
    evidence_status: Optional[str] = None
    tf_id: Optional[int] = None
    model_id: Optional[int] = None
    data_source: str = "manual_curation"
    curation_notes: Optional[str] = None


class DatasetCreate(DatasetBase):
    pass


class DatasetRead(DatasetBase):
    id: int
    role: Optional[str] = None
    associated_models: List[AssociatedModelBrief] = []
    model_config = ConfigDict(from_attributes=True)
