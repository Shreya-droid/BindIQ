"""
ComputationalModel ORM model (v1.1.0).

Preserves all v1.0.0 columns and relationships while adding normalized
classification, organism-role, source-code, backbone, multi-paper,
architecture-spec, and evaluation relationships.
"""
from sqlalchemy import Column, Integer, String, Text, ForeignKey, Table
from sqlalchemy.orm import relationship

from app.database import Base


model_tf_association = Table(
    "model_tf_association",
    Base.metadata,
    Column("model_id", Integer, ForeignKey("computational_models.id", ondelete="CASCADE"), primary_key=True),
    Column("tf_id", Integer, ForeignKey("transcription_factors.id", ondelete="CASCADE"), primary_key=True),
)

model_paper_association = Table(
    "model_paper_association",
    Base.metadata,
    Column("model_id", Integer, ForeignKey("computational_models.id", ondelete="CASCADE"), primary_key=True),
    Column("paper_id", Integer, ForeignKey("papers.id", ondelete="CASCADE"), primary_key=True),
    Column("relationship_type", String(50), nullable=False, default="originating"),
)

model_dataset_association = Table(
    "model_dataset_association",
    Base.metadata,
    Column("model_id", Integer, ForeignKey("computational_models.id", ondelete="CASCADE"), primary_key=True),
    Column("dataset_id", Integer, ForeignKey("datasets.id", ondelete="CASCADE"), primary_key=True),
    Column("role", String(100), nullable=False, default="training_and_evaluation"),
)


class ComputationalModel(Base):
    __tablename__ = "computational_models"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False, index=True)
    version = Column(String(50), nullable=True)

    # Architecture metadata (v1.0.0 preserved)
    model_type = Column(String(100), nullable=True)   # CNN | Transformer | MLP | Hybrid | etc.
    architecture = Column(String(500), nullable=True)
    input_type = Column(String(300), nullable=True)
    input_length = Column(String(100), nullable=True)
    output_type = Column(String(300), nullable=True)
    tokenization = Column(String(200), nullable=True)

    # Training details (v1.0.0 preserved)
    training_data = Column(Text, nullable=True)
    training_organism = Column(String(100), nullable=True)
    training_cell_line = Column(String(100), nullable=True)
    num_parameters = Column(String(100), nullable=True)

    # Interpretability & external links (v1.0.0 preserved)
    interpretability = Column(String(300), nullable=True)
    github_url = Column(String(500), nullable=True)
    zenodo_url = Column(String(500), nullable=True)
    huggingface_url = Column(String(500), nullable=True)
    pypi_package = Column(String(200), nullable=True)

    description = Column(Text, nullable=True)
    tags = Column(Text, nullable=True)
    paper_id = Column(Integer, ForeignKey("papers.id"), nullable=True, index=True)

    # Provenance (v1.0.0 preserved)
    data_source = Column(String(100), nullable=False, default="manual_curation")
    curation_notes = Column(Text, nullable=True)

    # -----------------------------------------------------------------------
    # v1.1.0 Additive Fields
    # -----------------------------------------------------------------------
    model_key = Column(String(100), nullable=True, unique=True, index=True)
    model_role = Column(String(100), nullable=True)          # foundation_model | task_specific_predictor
    prediction_domain = Column(String(100), nullable=True)   # dna_tfbs_profile | dna_tfbs_bin | dna_foundation | protein_dna_binding
    prediction_tasks = Column(Text, nullable=True)           # JSON array of tasks
    learning_paradigm = Column(String(250), nullable=True)
    backbone_model_id = Column(Integer, ForeignKey("computational_models.id", ondelete="SET NULL"), nullable=True)
    backbone_name = Column(String(200), nullable=True)

    # Explicit organism roles
    pretraining_organism = Column(String(200), nullable=True)
    fine_tuning_organism = Column(String(200), nullable=True)
    evaluation_organism = Column(String(200), nullable=True)
    study_organism = Column(String(200), nullable=True)
    cross_species_applicability = Column(Text, nullable=True)
    inference_requirements = Column(Text, nullable=True)

    # Platform-aware resource links & parameter breakdown
    source_code_url = Column(String(500), nullable=True)
    source_code_platform = Column(String(100), nullable=True)
    web_server_url = Column(String(500), nullable=True)
    backbone_parameters = Column(String(100), nullable=True)
    trainable_parameters = Column(String(100), nullable=True)
    evidence_status = Column(String(50), nullable=True, default="Reported")

    # Relationships
    paper = relationship("Paper", back_populates="computational_models")
    papers = relationship(
        "Paper",
        secondary=model_paper_association,
        back_populates="associated_models",
    )
    transcription_factors = relationship(
        "TranscriptionFactor",
        secondary=model_tf_association,
        back_populates="computational_models",
    )
    datasets = relationship("Dataset", back_populates="computational_model")
    associated_datasets = relationship(
        "Dataset",
        secondary=model_dataset_association,
        back_populates="associated_models",
    )
    architecture_specs = relationship(
        "ModelArchitectureSpec",
        back_populates="computational_model",
        cascade="all, delete-orphan",
    )
    evaluations = relationship(
        "ModelEvaluation",
        back_populates="computational_model",
        cascade="all, delete-orphan",
    )
    backbone_model = relationship(
        "ComputationalModel",
        remote_side=[id],
        foreign_keys=[backbone_model_id],
    )

    def __repr__(self) -> str:
        return f"<ComputationalModel id={self.id} name={self.name!r}>"
