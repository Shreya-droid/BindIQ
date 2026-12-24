"""
Paper ORM model.

Represents a published or preprint scientific paper describing a computational
model, dataset, or benchmark. Provenance fields allow future tracing back to
PubMed, arXiv, bioRxiv, or other primary sources.
"""
from sqlalchemy import Column, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


class Paper(Base):
    __tablename__ = "papers"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    # Stored as comma-separated string for SQLite simplicity;
    # future: normalised Author table for ENCODE/PubMed integration
    authors = Column(Text, nullable=True)
    year = Column(Integer, nullable=True)
    journal = Column(String(300), nullable=True)

    # Identifiers — multiple so we can integrate with different databases
    doi = Column(String(300), nullable=True, unique=True, index=True)
    pubmed_id = Column(String(50), nullable=True, index=True)
    arxiv_id = Column(String(50), nullable=True, index=True)

    abstract = Column(Text, nullable=True)
    url = Column(String(500), nullable=True)
    citation_count = Column(Integer, nullable=True)
    publication_status = Column(String(100), nullable=True)

    # -----------------------------------------------------------------------
    # Provenance / traceability
    # -----------------------------------------------------------------------
    # Source of this record: 'manual_curation' | 'pubmed' | 'arxiv' | 'biorxiv'
    data_source = Column(String(100), nullable=False, default="manual_curation")
    curated_by = Column(String(100), nullable=True)
    curation_notes = Column(Text, nullable=True)

    # Relationships
    computational_models = relationship("ComputationalModel", back_populates="paper")
    associated_models = relationship(
        "ComputationalModel",
        secondary="model_paper_association",
        back_populates="papers",
    )

    def __repr__(self) -> str:
        return f"<Paper id={self.id} title={self.title!r} year={self.year}>"
