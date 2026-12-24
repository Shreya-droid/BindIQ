"""
TranscriptionFactor ORM model.

Represents a transcription factor with identifiers for future integration with
JASPAR, ENCODE, UniProt, and UniBind.
"""
from sqlalchemy import Column, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base
from app.models.computational_model import model_tf_association


class TranscriptionFactor(Base):
    __tablename__ = "transcription_factors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False, index=True)
    gene_symbol = Column(String(100), nullable=True, index=True)
    # Comma-separated alternative names / synonyms
    alternative_names = Column(Text, nullable=True)

    # Taxonomy
    organism = Column(String(100), nullable=True)
    organism_taxon_id = Column(String(50), nullable=True)  # NCBI Taxonomy ID; future auto-link

    # Classification
    family = Column(String(200), nullable=True)        # e.g. "Zinc finger C2H2"
    dbd_class = Column(String(200), nullable=True)     # DNA-binding domain class (JASPAR nomenclature)
    role = Column(String(500), nullable=True)          # Biological role / function summary

    # External cross-references (all nullable for forward-compatible design)
    uniprot_id = Column(String(50), nullable=True, index=True)  # For future UniProt integration
    jaspar_id = Column(String(50), nullable=True, index=True)   # For future JASPAR integration
    encode_id = Column(String(100), nullable=True, index=True)  # For future ENCODE integration
    unibind_id = Column(String(100), nullable=True)             # For future UniBind integration

    description = Column(Text, nullable=True)

    # -----------------------------------------------------------------------
    # Provenance / traceability
    # -----------------------------------------------------------------------
    data_source = Column(String(100), nullable=False, default="manual_curation")
    curation_notes = Column(Text, nullable=True)

    # Relationships
    computational_models = relationship(
        "ComputationalModel",
        secondary=model_tf_association,
        back_populates="transcription_factors",
    )
    datasets = relationship("Dataset", back_populates="transcription_factor")

    def __repr__(self) -> str:
        return f"<TranscriptionFactor id={self.id} name={self.name!r} organism={self.organism!r}>"
