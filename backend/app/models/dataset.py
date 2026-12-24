"""
Dataset ORM model.

Represents a genomics dataset (ChIP-seq, ChIP-nexus, RNA-seq, etc.) used
to train, evaluate, or benchmark a computational model. Accession fields
are pre-wired for future ENCODE and GEO integration.
"""
from sqlalchemy import Column, Integer, String, Text, ForeignKey
from sqlalchemy.orm import relationship

from app.database import Base


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)

    # Source metadata
    # source: ENCODE | GEO | manual | zenodo | etc. (future enum)
    source = Column(String(100), nullable=True, index=True)
    data_type = Column(String(100), nullable=True, index=True)  # ChIP-seq | ChIP-nexus | ATAC-seq | RNA-seq | WGS
    organism = Column(String(100), nullable=True, index=True)
    cell_line = Column(String(100), nullable=True)
    tissue = Column(String(100), nullable=True)
    genome_assembly = Column(String(50), nullable=True)  # hg38 | mm10 | etc.

    # Accessions — multiple identifiers for future cross-database lookups
    accession = Column(String(100), nullable=True, index=True)  # ENCODE/GEO primary accession
    geo_accession = Column(String(50), nullable=True)           # GEO GSE/GSM accession
    encode_accession = Column(String(50), nullable=True)        # ENCODE experiment accession

    # Download / file info
    download_url = Column(String(500), nullable=True)
    download_url_label = Column(String(120), nullable=True)
    secondary_url = Column(String(500), nullable=True)
    secondary_url_label = Column(String(120), nullable=True)
    file_format = Column(String(50), nullable=True)   # BED | BigWig | FASTQ | BAM | etc.
    size_mb = Column(Integer, nullable=True)
    dataset_size = Column(String(200), nullable=True)

    # Usage role in the computational model pipeline
    # role: training | validation | test | benchmark
    usage_role = Column(String(50), nullable=True)
    purpose = Column(String(100), nullable=True)
    evidence_status = Column(String(50), nullable=True, default="Reported")

    # Foreign keys
    tf_id = Column(Integer, ForeignKey("transcription_factors.id", ondelete="SET NULL"), nullable=True, index=True)
    model_id = Column(Integer, ForeignKey("computational_models.id", ondelete="SET NULL"), nullable=True, index=True)

    # -----------------------------------------------------------------------
    # Provenance / traceability
    # -----------------------------------------------------------------------
    data_source = Column(String(100), nullable=False, default="manual_curation")
    curation_notes = Column(Text, nullable=True)

    # Relationships
    transcription_factor = relationship("TranscriptionFactor", back_populates="datasets")
    computational_model = relationship("ComputationalModel", back_populates="datasets")
    associated_models = relationship(
        "ComputationalModel",
        secondary="model_dataset_association",
        back_populates="associated_datasets",
    )

    def __repr__(self) -> str:
        return f"<Dataset id={self.id} name={self.name!r} source={self.source!r}>"
