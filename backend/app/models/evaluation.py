"""Evaluation result ORM model supporting protocol-stratified metrics and provenance."""
from sqlalchemy import Column, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


class ModelEvaluation(Base):
    __tablename__ = "model_evaluations"

    id = Column(Integer, primary_key=True, index=True)
    model_id = Column(
        Integer,
        ForeignKey("computational_models.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    paper_id = Column(
        Integer,
        ForeignKey("papers.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    dataset_id = Column(
        Integer,
        ForeignKey("datasets.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    model_variant = Column(String(200), nullable=False)
    comparison_group = Column(String(100), nullable=False, index=True)
    result_type = Column(String(50), nullable=False, default="Primary")  # Primary | Baseline | Ablation | Variant

    metric_name = Column(String(150), nullable=False, index=True)
    metric_value = Column(String(100), nullable=False)
    metric_unit = Column(String(100), nullable=True)
    uncertainty = Column(String(150), nullable=True)

    prediction_task = Column(String(300), nullable=False)
    evaluation_dataset = Column(String(300), nullable=False)
    organism = Column(String(150), nullable=True)
    tf_name = Column(String(150), nullable=True)
    cell_type = Column(String(150), nullable=True)

    evaluation_split = Column(String(250), nullable=True)
    cross_validation = Column(String(200), nullable=True)
    experimental_conditions = Column(Text, nullable=True)
    baseline_comparator = Column(String(300), nullable=True)

    evidence_status = Column(String(50), nullable=False, default="Reported")
    source_reference = Column(String(500), nullable=True)

    computational_model = relationship(
        "ComputationalModel", back_populates="evaluations"
    )
    paper = relationship("Paper")
    dataset = relationship("Dataset")
