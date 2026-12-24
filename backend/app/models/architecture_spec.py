"""Architecture specification ORM model supporting multi-variant, multi-component specs."""
from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


class ModelArchitectureSpec(Base):
    __tablename__ = "model_architecture_specs"

    id = Column(Integer, primary_key=True, index=True)
    model_id = Column(
        Integer,
        ForeignKey("computational_models.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    variant_name = Column(String(200), nullable=False)
    component_name = Column(String(200), nullable=False, default="Full Architecture")
    component_type = Column(String(100), nullable=False)  # CNN | Transformer | MLP | Attention | Hybrid
    is_backbone_inherited = Column(Boolean, nullable=False, default=False)
    is_selected_config = Column(Boolean, nullable=False, default=True)

    # Layer / dimension specifications (nullable when NA for the component type)
    cnn_layers = Column(Integer, nullable=True)
    dilated_conv_layers = Column(Integer, nullable=True)
    transformer_blocks = Column(Integer, nullable=True)
    mlp_hidden_layers = Column(String(100), nullable=True)  # e.g. "2" or "Variable (2, 5, 10)"
    attention_heads = Column(Integer, nullable=True)
    hidden_dim = Column(Integer, nullable=True)
    ffn_dim = Column(Integer, nullable=True)
    filters_per_layer = Column(String(200), nullable=True)
    kernel_sizes = Column(String(200), nullable=True)
    dilation_rates = Column(String(200), nullable=True)
    pooling_layers = Column(String(200), nullable=True)
    residual_connections = Column(String(100), nullable=True)
    receptive_field = Column(String(100), nullable=True)
    activation_functions = Column(String(200), nullable=True)
    attention_mechanism = Column(String(200), nullable=True)
    positional_encoding = Column(String(200), nullable=True)
    tokenization = Column(String(200), nullable=True)
    vocab_size = Column(Integer, nullable=True)
    max_context_length = Column(String(150), nullable=True)
    embedding_dim = Column(Integer, nullable=True)
    input_feature_dim = Column(String(300), nullable=True)
    output_heads = Column(String(400), nullable=True)

    # Parameter & training details
    backbone_parameters = Column(String(100), nullable=True)
    total_parameters = Column(String(100), nullable=True)
    trainable_parameters = Column(String(100), nullable=True)
    loss_function = Column(String(300), nullable=True)
    optimizer = Column(String(300), nullable=True)
    training_hyperparameters = Column(Text, nullable=True)
    extra_specs_json = Column(Text, nullable=True)

    # Provenance
    evidence_status = Column(String(50), nullable=False, default="Reported")
    source_reference = Column(String(500), nullable=True)

    computational_model = relationship(
        "ComputationalModel", back_populates="architecture_specs"
    )
