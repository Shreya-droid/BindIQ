/**
 * Shared TypeScript interfaces and types for TF Data Explorer (v1.1.0).
 * Matches backend Pydantic schemas in backend/app/schemas/.
 */

export interface HealthResponse {
  status: string;
}

export interface StatsFilters {
  model_types: string[];
  model_roles: string[];
  prediction_domains: string[];
  organisms: string[];
  tf_organisms: string[];
  dataset_organisms: string[];
  dataset_sources: string[];
  comparison_groups: string[];
}

export interface DashboardStats {
  total_papers: number;
  total_models: number;
  total_tfs: number;
  total_datasets: number;
  model_type_breakdown: Record<string, number>;
  organism_breakdown: Record<string, number>;
  data_type_breakdown: Record<string, number>;
  // v1.1.0 dynamic breakdowns
  total_architecture_specs?: number;
  total_evaluations?: number;
  model_role_breakdown?: Record<string, number>;
  prediction_domain_breakdown?: Record<string, number>;
  source_platform_breakdown?: Record<string, number>;
  filters?: StatsFilters;
}

export interface Paper {
  id: number;
  title: string;
  authors: string | null;
  year: number | null;
  journal: string | null;
  doi: string | null;
  pubmed_id: string | null;
  arxiv_id: string | null;
  abstract: string | null;
  url: string | null;
  citation_count: number | null;
  publication_status?: string | null;
  data_source: string;
  curated_by: string | null;
  curation_notes: string | null;
}

export interface PapersParams {
  skip?: number;
  limit?: number;
  year?: number;
  journal?: string;
}

export interface TranscriptionFactor {
  id: number;
  name: string;
  gene_symbol: string | null;
  alternative_names: string | null;
  organism: string | null;
  organism_taxon_id: string | null;
  family: string | null;
  dbd_class: string | null;
  role: string | null;
  uniprot_id: string | null;
  jaspar_id: string | null;
  encode_id: string | null;
  unibind_id: string | null;
  description: string | null;
  data_source: string;
  curation_notes: string | null;
}

export interface TFsParams {
  skip?: number;
  limit?: number;
  organism?: string;
  family?: string;
}

export interface ArchitectureSpec {
  id: number;
  model_id: number;
  variant_name: string;
  component_name: string;
  component_type: string;
  is_backbone_inherited: boolean;
  is_selected_config: boolean;
  cnn_layers: number | null;
  dilated_conv_layers: number | null;
  transformer_blocks: number | null;
  mlp_hidden_layers: string | null;
  attention_heads: number | null;
  hidden_dim: number | null;
  ffn_dim: number | null;
  filters_per_layer: string | null;
  kernel_sizes: string | null;
  dilation_rates: string | null;
  pooling_layers: string | null;
  residual_connections: string | null;
  receptive_field: string | null;
  activation_functions: string | null;
  attention_mechanism: string | null;
  positional_encoding: string | null;
  tokenization: string | null;
  vocab_size: number | null;
  max_context_length: string | null;
  embedding_dim: number | null;
  input_feature_dim: string | null;
  output_heads: string | null;
  backbone_parameters: string | null;
  total_parameters: string | null;
  trainable_parameters: string | null;
  loss_function: string | null;
  optimizer: string | null;
  training_hyperparameters: string | null;
  extra_specs_json: string | null;
  evidence_status: string;
  source_reference: string | null;
}

export interface EvaluationResult {
  id: number;
  model_id: number;
  paper_id: number | null;
  dataset_id: number | null;
  model_variant: string;
  comparison_group: string;
  result_type: string;
  metric_name: string;
  metric_value: string;
  metric_unit: string | null;
  uncertainty: string | null;
  prediction_task: string;
  evaluation_dataset: string;
  organism: string | null;
  tf_name: string | null;
  cell_type: string | null;
  evaluation_split: string | null;
  cross_validation: string | null;
  experimental_conditions: string | null;
  baseline_comparator: string | null;
  evidence_status: string;
  source_reference: string | null;
}

export interface ComparisonGroupInfo {
  comparison_group: string;
  count: number;
}

export interface Dataset {
  id: number;
  name: string;
  description: string | null;
  source: string | null;
  data_type: string | null;
  organism: string | null;
  cell_line: string | null;
  tissue: string | null;
  genome_assembly: string | null;
  accession: string | null;
  geo_accession: string | null;
  encode_accession: string | null;
  download_url: string | null;
  download_url_label?: string | null;
  secondary_url?: string | null;
  secondary_url_label?: string | null;
  file_format: string | null;
  size_mb: number | null;
  dataset_size?: string | null;
  usage_role: string | null;
  purpose?: string | null;
  role?: string | null;
  evidence_status?: string | null;
  tf_id: number | null;
  model_id: number | null;
  associated_models?: { id: number; name: string; model_type?: string | null; role?: string | null }[];
  data_source: string;
  curation_notes: string | null;
}

export interface DatasetsParams {
  skip?: number;
  limit?: number;
  source?: string;
  data_type?: string;
  organism?: string;
  model_id?: number;
  tf_id?: number;
}

export interface ComputationalModelSummary {
  id: number;
  name: string;
  version: string | null;
  model_type: string | null;
  architecture: string | null;
  input_type: string | null;
  output_type: string | null;
  training_organism: string | null;
  github_url: string | null;
  tags: string | null;
  paper_id: number | null;
  // v1.1.0 extensions
  model_key?: string | null;
  model_role?: string | null;
  prediction_domain?: string | null;
  prediction_tasks?: string[] | null;
  learning_paradigm?: string | null;
  backbone_name?: string | null;
  pretraining_organism?: string | null;
  evaluation_organism?: string | null;
  study_organism?: string | null;
  source_code_url?: string | null;
  source_code_platform?: string | null;
  zenodo_url?: string | null;
  huggingface_url?: string | null;
  web_server_url?: string | null;
}

export interface ComputationalModel extends ComputationalModelSummary {
  input_length: string | null;
  tokenization: string | null;
  training_data: string | null;
  training_cell_line: string | null;
  num_parameters: string | null;
  interpretability: string | null;
  pypi_package: string | null;
  description: string | null;
  data_source: string;
  curation_notes: string | null;
  backbone_model_id?: number | null;
  fine_tuning_organism?: string | null;
  cross_species_applicability?: string | null;
  inference_requirements?: string | null;
  backbone_parameters?: string | null;
  trainable_parameters?: string | null;
  evidence_status?: string | null;
  paper: Paper | null;
  papers?: Paper[];
  transcription_factors: TranscriptionFactor[];
  associated_datasets?: Dataset[];
  architecture_specs?: ArchitectureSpec[];
  evaluations?: EvaluationResult[];
}

export interface ModelsParams {
  skip?: number;
  limit?: number;
  model_type?: string;
  organism?: string;
  model_role?: string;
  prediction_domain?: string;
}

export interface EvaluationsParams {
  skip?: number;
  limit?: number;
  model_id?: number;
  comparison_group?: string;
  metric_name?: string;
  result_type?: string;
  organism?: string;
  tf_name?: string;
}
