"""Pydantic v2 schemas for ComputationalModel, ArchitectureSpecs, and Evaluations."""
import json
from typing import Any, List, Optional
from pydantic import BaseModel, ConfigDict, field_validator

from app.schemas.dataset import DatasetRead
from app.schemas.paper import PaperRead
from app.schemas.transcription_factor import TranscriptionFactorRead


class ArchitectureSpecRead(BaseModel):
    id: int
    model_id: int
    variant_name: str
    component_name: str
    component_type: str
    is_backbone_inherited: bool
    is_selected_config: bool
    cnn_layers: Optional[int] = None
    dilated_conv_layers: Optional[int] = None
    transformer_blocks: Optional[int] = None
    mlp_hidden_layers: Optional[str] = None
    attention_heads: Optional[int] = None
    hidden_dim: Optional[int] = None
    ffn_dim: Optional[int] = None
    filters_per_layer: Optional[str] = None
    kernel_sizes: Optional[str] = None
    dilation_rates: Optional[str] = None
    pooling_layers: Optional[str] = None
    residual_connections: Optional[str] = None
    receptive_field: Optional[str] = None
    activation_functions: Optional[str] = None
    attention_mechanism: Optional[str] = None
    positional_encoding: Optional[str] = None
    tokenization: Optional[str] = None
    vocab_size: Optional[int] = None
    max_context_length: Optional[str] = None
    embedding_dim: Optional[int] = None
    input_feature_dim: Optional[str] = None
    output_heads: Optional[str] = None
    backbone_parameters: Optional[str] = None
    total_parameters: Optional[str] = None
    trainable_parameters: Optional[str] = None
    loss_function: Optional[str] = None
    optimizer: Optional[str] = None
    training_hyperparameters: Optional[str] = None
    extra_specs_json: Optional[str] = None
    evidence_status: str = "Reported"
    source_reference: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class EvaluationRead(BaseModel):
    id: int
    model_id: int
    paper_id: Optional[int] = None
    dataset_id: Optional[int] = None
    model_variant: str
    comparison_group: str
    result_type: str
    metric_name: str
    metric_value: str
    metric_unit: Optional[str] = None
    uncertainty: Optional[str] = None
    prediction_task: str
    evaluation_dataset: str
    organism: Optional[str] = None
    tf_name: Optional[str] = None
    cell_type: Optional[str] = None
    evaluation_split: Optional[str] = None
    cross_validation: Optional[str] = None
    experimental_conditions: Optional[str] = None
    baseline_comparator: Optional[str] = None
    evidence_status: str = "Reported"
    source_reference: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class ComputationalModelBase(BaseModel):
    name: str
    version: Optional[str] = None
    model_type: Optional[str] = None
    architecture: Optional[str] = None
    input_type: Optional[str] = None
    input_length: Optional[str] = None
    output_type: Optional[str] = None
    tokenization: Optional[str] = None
    training_data: Optional[str] = None
    training_organism: Optional[str] = None
    training_cell_line: Optional[str] = None
    num_parameters: Optional[str] = None
    interpretability: Optional[str] = None
    github_url: Optional[str] = None
    zenodo_url: Optional[str] = None
    huggingface_url: Optional[str] = None
    pypi_package: Optional[str] = None
    description: Optional[str] = None
    tags: Optional[str] = None
    paper_id: Optional[int] = None
    data_source: str = "manual_curation"
    curation_notes: Optional[str] = None
    # v1.1.0 fields
    model_key: Optional[str] = None
    model_role: Optional[str] = None
    prediction_domain: Optional[str] = None
    prediction_tasks: Optional[List[str]] = None
    learning_paradigm: Optional[str] = None
    backbone_model_id: Optional[int] = None
    backbone_name: Optional[str] = None
    pretraining_organism: Optional[str] = None
    fine_tuning_organism: Optional[str] = None
    evaluation_organism: Optional[str] = None
    study_organism: Optional[str] = None
    cross_species_applicability: Optional[str] = None
    inference_requirements: Optional[str] = None
    source_code_url: Optional[str] = None
    source_code_platform: Optional[str] = None
    web_server_url: Optional[str] = None
    backbone_parameters: Optional[str] = None
    trainable_parameters: Optional[str] = None
    evidence_status: Optional[str] = "Reported"

    @field_validator("prediction_tasks", mode="before")
    @classmethod
    def _parse_tasks(cls, v: Any) -> Optional[List[str]]:
        if v is None or isinstance(v, list):
            return v
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    return [str(x) for x in parsed]
            except json.JSONDecodeError:
                return [s.strip() for s in v.split(",") if s.strip()]
        return None


class ComputationalModelCreate(ComputationalModelBase):
    pass


class ComputationalModelSummary(BaseModel):
    """Lightweight schema for list views — v1.0.0 compatible + v1.1.0 extensions."""
    id: int
    name: str
    version: Optional[str] = None
    model_type: Optional[str] = None
    architecture: Optional[str] = None
    input_type: Optional[str] = None
    output_type: Optional[str] = None
    training_organism: Optional[str] = None
    github_url: Optional[str] = None
    tags: Optional[str] = None
    paper_id: Optional[int] = None
    # v1.1.0 extensions
    model_key: Optional[str] = None
    model_role: Optional[str] = None
    prediction_domain: Optional[str] = None
    prediction_tasks: Optional[List[str]] = None
    learning_paradigm: Optional[str] = None
    backbone_name: Optional[str] = None
    pretraining_organism: Optional[str] = None
    evaluation_organism: Optional[str] = None
    study_organism: Optional[str] = None
    source_code_url: Optional[str] = None
    source_code_platform: Optional[str] = None
    zenodo_url: Optional[str] = None
    huggingface_url: Optional[str] = None
    web_server_url: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

    @field_validator("prediction_tasks", mode="before")
    @classmethod
    def _parse_tasks(cls, v: Any) -> Optional[List[str]]:
        return ComputationalModelBase._parse_tasks(v)


class ComputationalModelRead(ComputationalModelBase):
    id: int
    paper: Optional[PaperRead] = None
    papers: List[PaperRead] = []
    transcription_factors: List[TranscriptionFactorRead] = []
    associated_datasets: List[DatasetRead] = []
    architecture_specs: List[ArchitectureSpecRead] = []
    evaluations: List[EvaluationRead] = []
    model_config = ConfigDict(from_attributes=True)
