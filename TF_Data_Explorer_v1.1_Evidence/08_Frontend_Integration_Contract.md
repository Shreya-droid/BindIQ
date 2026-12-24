# TF Data Explorer v1.1.0 — Frontend Integration Contract

## 1. Endpoints (Base: `NEXT_PUBLIC_API_URL`, default `http://127.0.0.1:8000/api/v1`)
- `GET /stats`: Returns v1.0.0 counts/breakdowns **plus**:
  - `total_architecture_specs`, `total_evaluations`
  - `model_role_breakdown`, `prediction_domain_breakdown`, `source_platform_breakdown`
  - `filters`: `{ model_types, model_roles, prediction_domains, organisms, tf_organisms, dataset_organisms, dataset_sources, comparison_groups }`
- `GET /models/`: Supports `?model_type=`, `?organism=`, `?model_role=`, `?prediction_domain=`. Returns `ComputationalModelSummary[]`.
- `GET /models/{id}`: Returns `ComputationalModelRead` with nested `paper`, `papers[]`, `transcription_factors[]`, `associated_datasets[]`, `architecture_specs[]`, `evaluations[]`.
- `GET /models/{id}/architecture`: Returns `ArchitectureSpecRead[]`.
- `GET /models/{id}/evaluations`: Returns `EvaluationRead[]` (optional `?comparison_group=`, `?metric_name=`, `?result_type=`).
- `GET /evaluations/` & `GET /evaluations/comparison-groups`: Cross-model evaluation queries & compatible protocol groups.

## 2. Backward-Compatible Types (`src/app/types/index.ts`)
- Preserve all v1.0.0 properties (`github_url`, `training_organism`, `paper`, `transcription_factors`).
- Add optional v1.1.0 properties on `ComputationalModelSummary` / `ComputationalModel`:
  - `model_key`, `model_role` (`"foundation_model" | "task_specific_predictor"`), `prediction_domain` (`"dna_tfbs_profile" | "dna_tfbs_bin" | "dna_foundation" | "protein_dna_binding"`), `prediction_tasks: string[] | null`, `learning_paradigm`, `backbone_model_id`, `backbone_name`
  - `pretraining_organism`, `fine_tuning_organism`, `evaluation_organism`, `study_organism`, `cross_species_applicability`, `inference_requirements`
  - `source_code_url`, `source_code_platform`, `web_server_url`, `backbone_parameters`, `trainable_parameters`, `evidence_status`
  - `papers: Paper[]`, `associated_datasets: Dataset[]`, `architecture_specs: ArchitectureSpec[]`, `evaluations: EvaluationResult[]`

## 3. UI & Scientific Rules for Phase 4
1. **Dynamic Filters & Charts:** Populate model type (`CNN`, `Transformer`, `MLP`, `Hybrid`), role, domain, and organism filters from `stats.filters` rather than hardcoded arrays. Add `MLP` badge styling in `Badge.tsx`.
2. **Organism Labels:** Replace `"Target Organism"` with `"Study / Training Organism"` on Overview cards/tables, and show separate `pretraining_organism`, `training_organism`, `fine_tuning_organism`, `evaluation_organism`, and `cross_species_applicability` fields on `/models/[id]`.
3. **Domain Separation (`TransBind`):** Clearly badge `prediction_domain === "protein_dna_binding"` as **Protein-side (DBP/DBR)** so it is never mixed into genomic DNA-side TFBS comparisons.
4. **Source Code Links:** Render `source_code_url || github_url` with platform-aware labels (`source_code_platform || "Source Code"` — e.g. `GitHub`, `Project Page`, `Zenodo`) plus separate `zenodo_url` (Archive), `huggingface_url`, and `web_server_url` buttons.
5. **Conditional Architecture Rendering:** On `/models/[id]`, render each `architecture_specs` component conditionally by `component_type` (`CNN`, `Transformer`, `MLP`, `Hybrid`) and badge `is_backbone_inherited` (`Inherited Backbone` vs `New Module`), hiding `NA` fields while showing `NR` / `Variable` / `Derived` / `Reported` status badges and `source_reference`.
6. **Protocol-Stratified Evaluations:** Group evaluation tables by `comparison_group` so metrics from incompatible protocols (e.g., `bpnet_chipnexus_profile` vs `encode_165_tfbs_101bp` vs `protein_dna_residue_binding`) are never ranked or compared side-by-side.
