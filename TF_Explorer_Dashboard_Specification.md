# TF Data Explorer (v1.1) — Complete Dashboard & Database Specification

> **Audit Mode:** Read-only inspection of local frontend (`http://localhost:3000/`), backend (`http://127.0.0.1:8000/`), and SQLite database (`backend/data/tf_explorer.db`).
> **Record Counts:** 9 papers · 8 computational models · 7 transcription factors · 8 dataset collections · 11 architecture specifications · 42 evaluations · 14 model–TF associations · 12 dataset–model associations · 12 model–paper associations.

---

## 1. Complete Dashboard Structure & All Pages

| Route | Source File | Page Title | Purpose & Core Sections |
|---|---|---|---|
| `/` | `frontend/src/app/page.tsx` | **Transcription Factor Data & Model Explorer** | Hero banner; **Core Repository Metrics** (4 dynamic stat cards: Total Papers, Computational Models, Transcription Factors, Genomic & Protein Datasets); 4 dynamic breakdown cards (**Architecture Families**, **Roles & Domains**, **Curated TF Organisms**, **Dataset Categories**); **Curated Computational Models (8)** overview table with `Official Resource` links. |
| `/models` | `frontend/src/app/models/page.tsx` | **Computational Models & Literature** | 3 tabs: **Models (8)** (search + Model Type, Role, Domain, Organism filters; model cards), **Research Papers (9)** (search + Journal, Status, Year filters; paper cards with DOI/PMID/arXiv/external links), **Compare Models** (`ModelComparison.tsx`: 1–4 model selector, Architecture & Scope table with 3 separate Parameter rows + legend, Protocol-Stratified Evaluation Comparison). |
| `/models/[id]` | `frontend/src/app/models/[id]/page.tsx` | **Dynamic Model Detail View** (`/models/1`–`/models/8`) | Back link; **A. Model Overview Header** (metadata grid + external resource buttons); **B. Detailed Architecture Specifications** (`ArchitectureCard` per component, conditional CNN/Transformer/MLP grids); **C. Evaluation Metrics & Performance** (protocol-grouped tables + collapsible `<details>` Ablation & Variant sections); **D. Organisms & Biological Scope**; **E. Datasets & Curated Transcription Factors**; **F. Linked Publications & Preprints**. |
| `/tf-explorer` | `frontend/src/app/tf-explorer/page.tsx` | **Transcription Factors Explorer** | Search + Organism, DBD Class, Family filters; dynamic count badge (`7 of 7 Factors Available`); TF cards with UniProt links, expandable biological role (`line-clamp-3` toggle), and associated model links. |
| `/datasets` | `frontend/src/app/datasets/page.tsx` | **Genomic Dataset Explorer** | Subtitle: *Curated genomic, multi-omics and protein–DNA binding datasets with source traceability.*; Search + Source, Type, Organism, Model filters; dynamic count badge (`8 of 8 Dataset Collections`); dataset cards with `Utilized by Models:` multi-model links, `InfoTooltip`s, and resource buttons. |
| `/docs` (Backend) | FastAPI auto-generated | **TF Data Explorer API (OAS 3.1)** | Interactive Swagger UI for all `/api/v1/*` endpoints. |
| Global Shell | `Sidebar.tsx`, `Header.tsx`, `Tooltip.tsx`, `Badge.tsx`, `ExternalLink.tsx` | Navigation & Shared UI | Collapsible sidebar (`Dashboard`, `Models & Papers` — *TF models & publications*, `TF Explorer` — *Transcription factors directory*, `Datasets` — *Genomic & multi-omics data*, Backend API status); Top header (`Swagger Docs ↗`); Viewport-clamped `position: fixed` `<InfoTooltip>` with `cursor-pointer`. |

---

## 2. Displayed Fields, Subsections, Expandable Sections, Tabs & Parameters

### 2.1 Overview (`/`)

- **Stat Cards (4):** `Total Papers` (`9`, *Primary literature & preprints*); `Computational Models` (`8`, `{total_architecture_specs} architecture specifications · {total_evaluations} evaluation records`); `Transcription Factors` (`7`, *Curated regulators with domain & UniProt links*); `Genomic & Protein Datasets` (`8`, *ChIP-nexus, ChIP-seq, GUE & protein-DNA sets*).
- **Breakdown Cards (4):** `Architecture Families` (`CNN` 12.5%, `Hybrid` 37.5%, `MLP` 12.5%, `Transformer` 37.5%); `Roles & Domains` (`Foundation Model` 25%, `Task-Specific Predictor` 75% + domain badges); `Curated TF Organisms` (`Mus musculus` 57.1%, `Homo sapiens` 42.9%); `Dataset Categories` (6 categories at 12.5% each + `Reference genome` at 25%).
- **Overview Table Columns:** `Model` (+ concise `Backbone:` via `getOverviewBackboneLabel()` for task-specific predictors), `Family`, `Role & Domain`, `Primary Task`, `Input Modality`, `Organism(s) & Biological Scope`, `Official Resource`.

### 2.2 Models & Papers (`/models`)

- **Tabs:** `Models (8)`, `Research Papers (9)`, `Compare Models`.
- **Models Tab Filters:** Search (`name`, `architecture`, `tags`, `learning_paradigm`), `Type` (`ALL`, `CNN`, `Hybrid`, `MLP`, `Transformer`), `Role` (`ALL`, `foundation_model`, `task_specific_predictor`), `Domain` (`ALL`, `dna_foundation`, `dna_tfbs_bin`, `dna_tfbs_profile`, `protein_dna_binding`), `Organism`.
- **Model Card Fields:** `name`, `version` (no `v` prefix), `study_organism`/`training_organism`, `model_type` badge, `model_role` badge, `prediction_domain` badge, `backbone_name` badge, `architecture` (`line-clamp-3`), `input_type`, `output_type`, linked paper title/journal/year, primary resource link, `View Architecture ->` link.
- **Compare Models (`ModelComparison.tsx`):**
  - **Selector:** 1–4 models (checkbox toggle).
  - **Architecture & Scope Table Rows:** `Architecture Family`, `Model Role`, `Prediction Domain`, `Input Modality`, `Pretrained Backbone`, `CNN Layers` (`summarizeLayerCount`: BPNet shows `10 backbone layers (1 standard + 9 dilated)`), `Transformer Blocks`, `MLP Hidden Layers`, `Backbone Parameters`, `Total Parameters`, `Trainable Parameters` (with `splitParamDisplay()` + `<InfoTooltip>`), `Prediction Tasks` + compact legend (`NA`, `NR`, `Variable`, `~`).
  - **Protocol-Stratified Evaluation Comparison:** Group `<select>` dropdown; notice: *"Results are grouped by benchmark. Direct ranking requires equivalent preprocessing, negative sampling and test splits."*; columns: `Model`, `Variant / Type`, `Metric` (`<InfoTooltip>`), `Value (Scale)`, `Dataset & Split`, `Source`.

### 2.3 Individual Model Detail Pages (`/models/[id]`)

- **A. Model Overview Header:** `name`, `version`, `model_type`, `model_role`, `prediction_domain`, `description`, 6-card metadata grid (`Learning Paradigm`, `Pretrained Backbone`, `Parameters` [3 lines, or 4 lines for TransBind: `Backbone`, `Total`, `Trainable backbone`, `Trainable downstream`], `Input Modality & Length`, `Output Signal`, `Inference Requirements`), `Tasks:` badges, and right-column resource buttons (`getPrimaryResourceMeta()`, `Archived Software`, `Pretrained Model (HF)` / `Pretrained DNABERT-6 (Hugging Face)` / `Pretrained DNABERT-2 Backbone (HF)`, `Web Server`, `pip install ...`).
- **B. Detailed Architecture Specifications (`ArchitectureCard`):**
  - Header badges: `component_type`, `Inherited Backbone` / `Core Encoder Backbone` (when `foundation_model`) / `Task / New Module`, `evidence_status` + `<InfoTooltip>`.
  - **Conditional CNN Grid** (`showCnn`): `Standard Conv Layers` (derived `cnn_layers - dilated_conv_layers`), `Dilated Conv Layers`, `Total Conv Layers (Component)`, `Filters / Channels`, `Kernel Sizes`, `Dilation Rates`, `Receptive Field`, `Pooling Layers`, `Residual Connections`.
  - **Conditional Transformer Grid** (`showTransformer`, 3×3 layout when inherited): `Encoder Blocks`, `Attention Heads`, `Hidden Dimension`, `Feed-Forward Dim`, `Embedding Dim`, `Positional Encoding`, `Tokenization`, `Vocabulary Size`, `Backbone Parameters` (if inherited) or `Max Context Length`.
  - **Conditional MLP Grid** (`showMlp`): `Hidden-Layer Configurations`, `Hidden Units / Dim`, `Input Feature Groups` (when `MLP`) / `Input Feature Dimensions`, `Example Factor Hyperparameters`.
  - **General Grid:** `Activation Functions`, `Attention Mechanism / Module`, `Max Context Length` (or `Input Sequence Length` for protein models), `Output Heads`, `Backbone Parameters` (if not already in Transformer 3×3), `Total Parameters`, `Trainable Parameters` (or `Trainable Backbone Parameters` when `0`), `Loss Function`, `Optimizer & Schedule`, `Training Stages / Hyperparameters`, `Evidence Source`.
- **C. Evaluation Metrics & Performance:** Grouped by `comparison_group`; primary rows shown directly; `Ablation` / `Variant` rows placed in expandable `<details>` (`Show Ablation & Variant Results (N)`).
- **D. Organisms & Biological Scope:** `Pretraining Organism(s)`, `Training Organism(s)`, `Fine-Tuning Organism(s)`, `Evaluation Organism(s)`, `Biological Study Organism(s)`, `Cell Line / Tissue Context`, `Cross-Species Applicability` (`NA` / `Not applicable` hidden via `SpecItem`).
- **E. Datasets & Curated Transcription Factors:** `Associated Datasets` cards + `Curated TF Associations` (hidden for `protein_dna_binding`).
- **F. Linked Publications & Preprints:** `title`, `publication_status` + `year`, `authors`, `journal`, `abstract`, `doi`, `pubmed_id`, `arxiv_id`, `url`.

### 2.4 TF Explorer (`/tf-explorer`) & Dataset Explorer (`/datasets`)

- **TF Explorer:** Search (`name`, `gene_symbol`, `alternative_names`, `uniprot_id`, `family`), `Organism`, `DBD`, `Family` filters; cards display `name`, `gene_symbol`, `alternative_names`, `organism`, `organism_taxon_id`, `family`, `dbd_class`, `description`, expandable `role` (`Read more` / `Show less` when > 150 chars), `uniprot_id` link, and associated `models` links.
- **Dataset Explorer:** Search (`name`, `accession`, `cell_line`, `source`), `Source`, `Type`, `Organism`, `Model` filters; cards display `name`, `organism`, `genome_assembly` (hidden if `NA`/`Not applicable`), `Cell Line / Cell Type / Tissue`, `source` badge, `data_type` badge, Title-cased `usage_role` badge, `description` (+ `<InfoTooltip>` on DNABERT/DNABERT-2), `File Format` (+ `<InfoTooltip>` on HDF5/Joblib/PKL), `Dataset Size / Scope`, `Accession / Dataset Identifier`, dynamic `Associated TFs:` / `Associated Chromatin Factors:` / `Associated Proteins:`, `Utilized by Model(s):` clickable links, and resource buttons (`GEO`, `download_url`, `secondary_url`, plus conditional BPNet `Zenodo 4294904` & Virtual ChIP-seq `virchip.hoffmanlab.org/`).

---

## 3. Complete Database Schema, Columns, Types, Constraints & Relationships

### Table: `computational_models` (8 rows)

| Column | SQLite Type | Not Null | Default | PK |
|---|---|---|---|---|
| `id` | `INTEGER` | `True` | `None` | `True` |
| `name` | `VARCHAR(200)` | `True` | `None` | `False` |
| `version` | `VARCHAR(50)` | `False` | `None` | `False` |
| `model_type` | `VARCHAR(100)` | `False` | `None` | `False` |
| `architecture` | `VARCHAR(500)` | `False` | `None` | `False` |
| `input_type` | `VARCHAR(300)` | `False` | `None` | `False` |
| `input_length` | `VARCHAR(100)` | `False` | `None` | `False` |
| `output_type` | `VARCHAR(300)` | `False` | `None` | `False` |
| `tokenization` | `VARCHAR(200)` | `False` | `None` | `False` |
| `training_data` | `TEXT` | `False` | `None` | `False` |
| `training_organism` | `VARCHAR(100)` | `False` | `None` | `False` |
| `training_cell_line` | `VARCHAR(100)` | `False` | `None` | `False` |
| `num_parameters` | `VARCHAR(100)` | `False` | `None` | `False` |
| `interpretability` | `VARCHAR(300)` | `False` | `None` | `False` |
| `github_url` | `VARCHAR(500)` | `False` | `None` | `False` |
| `zenodo_url` | `VARCHAR(500)` | `False` | `None` | `False` |
| `huggingface_url` | `VARCHAR(500)` | `False` | `None` | `False` |
| `pypi_package` | `VARCHAR(200)` | `False` | `None` | `False` |
| `description` | `TEXT` | `False` | `None` | `False` |
| `tags` | `TEXT` | `False` | `None` | `False` |
| `paper_id` | `INTEGER` | `False` | `None` | `False` |
| `data_source` | `VARCHAR(100)` | `True` | `None` | `False` |
| `curation_notes` | `TEXT` | `False` | `None` | `False` |
| `model_key` | `VARCHAR(100)` | `False` | `None` | `False` |
| `model_role` | `VARCHAR(100)` | `False` | `None` | `False` |
| `prediction_domain` | `VARCHAR(100)` | `False` | `None` | `False` |
| `prediction_tasks` | `TEXT` | `False` | `None` | `False` |
| `learning_paradigm` | `VARCHAR(250)` | `False` | `None` | `False` |
| `backbone_model_id` | `INTEGER` | `False` | `None` | `False` |
| `backbone_name` | `VARCHAR(200)` | `False` | `None` | `False` |
| `pretraining_organism` | `VARCHAR(200)` | `False` | `None` | `False` |
| `fine_tuning_organism` | `VARCHAR(200)` | `False` | `None` | `False` |
| `evaluation_organism` | `VARCHAR(200)` | `False` | `None` | `False` |
| `study_organism` | `VARCHAR(200)` | `False` | `None` | `False` |
| `cross_species_applicability` | `TEXT` | `False` | `None` | `False` |
| `inference_requirements` | `TEXT` | `False` | `None` | `False` |
| `source_code_url` | `VARCHAR(500)` | `False` | `None` | `False` |
| `source_code_platform` | `VARCHAR(100)` | `False` | `None` | `False` |
| `web_server_url` | `VARCHAR(500)` | `False` | `None` | `False` |
| `backbone_parameters` | `VARCHAR(100)` | `False` | `None` | `False` |
| `trainable_parameters` | `VARCHAR(100)` | `False` | `None` | `False` |
| `evidence_status` | `VARCHAR(50)` | `False` | `'Reported'` | `False` |

**Foreign Keys:**
- `paper_id` → `papers.id` (`ON DELETE NO ACTION`)
- `backbone_model_id` → `computational_models.id` (`ON DELETE NO ACTION`)

### Table: `datasets` (8 rows)

| Column | SQLite Type | Not Null | Default | PK |
|---|---|---|---|---|
| `id` | `INTEGER` | `True` | `None` | `True` |
| `name` | `VARCHAR(500)` | `True` | `None` | `False` |
| `description` | `TEXT` | `False` | `None` | `False` |
| `source` | `VARCHAR(100)` | `False` | `None` | `False` |
| `data_type` | `VARCHAR(100)` | `False` | `None` | `False` |
| `organism` | `VARCHAR(100)` | `False` | `None` | `False` |
| `cell_line` | `VARCHAR(100)` | `False` | `None` | `False` |
| `tissue` | `VARCHAR(100)` | `False` | `None` | `False` |
| `genome_assembly` | `VARCHAR(50)` | `False` | `None` | `False` |
| `accession` | `VARCHAR(100)` | `False` | `None` | `False` |
| `geo_accession` | `VARCHAR(50)` | `False` | `None` | `False` |
| `encode_accession` | `VARCHAR(50)` | `False` | `None` | `False` |
| `download_url` | `VARCHAR(500)` | `False` | `None` | `False` |
| `file_format` | `VARCHAR(50)` | `False` | `None` | `False` |
| `size_mb` | `INTEGER` | `False` | `None` | `False` |
| `usage_role` | `VARCHAR(50)` | `False` | `None` | `False` |
| `tf_id` | `INTEGER` | `False` | `None` | `False` |
| `model_id` | `INTEGER` | `False` | `None` | `False` |
| `data_source` | `VARCHAR(100)` | `True` | `None` | `False` |
| `curation_notes` | `TEXT` | `False` | `None` | `False` |
| `purpose` | `VARCHAR(100)` | `False` | `None` | `False` |
| `evidence_status` | `VARCHAR(50)` | `False` | `'Reported'` | `False` |
| `download_url_label` | `VARCHAR(120)` | `False` | `None` | `False` |
| `secondary_url` | `VARCHAR(500)` | `False` | `None` | `False` |
| `secondary_url_label` | `VARCHAR(120)` | `False` | `None` | `False` |
| `dataset_size` | `VARCHAR(200)` | `False` | `None` | `False` |

**Foreign Keys:**
- `model_id` → `computational_models.id` (`ON DELETE SET NULL`)
- `tf_id` → `transcription_factors.id` (`ON DELETE SET NULL`)

### Table: `model_architecture_specs` (11 rows)

| Column | SQLite Type | Not Null | Default | PK |
|---|---|---|---|---|
| `id` | `INTEGER` | `True` | `None` | `True` |
| `model_id` | `INTEGER` | `True` | `None` | `False` |
| `variant_name` | `VARCHAR(200)` | `True` | `None` | `False` |
| `component_name` | `VARCHAR(200)` | `True` | `None` | `False` |
| `component_type` | `VARCHAR(100)` | `True` | `None` | `False` |
| `is_backbone_inherited` | `BOOLEAN` | `True` | `None` | `False` |
| `is_selected_config` | `BOOLEAN` | `True` | `None` | `False` |
| `cnn_layers` | `INTEGER` | `False` | `None` | `False` |
| `dilated_conv_layers` | `INTEGER` | `False` | `None` | `False` |
| `transformer_blocks` | `INTEGER` | `False` | `None` | `False` |
| `mlp_hidden_layers` | `VARCHAR(100)` | `False` | `None` | `False` |
| `attention_heads` | `INTEGER` | `False` | `None` | `False` |
| `hidden_dim` | `INTEGER` | `False` | `None` | `False` |
| `ffn_dim` | `INTEGER` | `False` | `None` | `False` |
| `filters_per_layer` | `VARCHAR(200)` | `False` | `None` | `False` |
| `kernel_sizes` | `VARCHAR(200)` | `False` | `None` | `False` |
| `dilation_rates` | `VARCHAR(200)` | `False` | `None` | `False` |
| `pooling_layers` | `VARCHAR(200)` | `False` | `None` | `False` |
| `residual_connections` | `VARCHAR(100)` | `False` | `None` | `False` |
| `receptive_field` | `VARCHAR(100)` | `False` | `None` | `False` |
| `activation_functions` | `VARCHAR(200)` | `False` | `None` | `False` |
| `attention_mechanism` | `VARCHAR(200)` | `False` | `None` | `False` |
| `positional_encoding` | `VARCHAR(200)` | `False` | `None` | `False` |
| `tokenization` | `VARCHAR(200)` | `False` | `None` | `False` |
| `vocab_size` | `INTEGER` | `False` | `None` | `False` |
| `max_context_length` | `VARCHAR(150)` | `False` | `None` | `False` |
| `embedding_dim` | `INTEGER` | `False` | `None` | `False` |
| `input_feature_dim` | `VARCHAR(300)` | `False` | `None` | `False` |
| `output_heads` | `VARCHAR(400)` | `False` | `None` | `False` |
| `backbone_parameters` | `VARCHAR(100)` | `False` | `None` | `False` |
| `total_parameters` | `VARCHAR(100)` | `False` | `None` | `False` |
| `trainable_parameters` | `VARCHAR(100)` | `False` | `None` | `False` |
| `loss_function` | `VARCHAR(300)` | `False` | `None` | `False` |
| `optimizer` | `VARCHAR(300)` | `False` | `None` | `False` |
| `training_hyperparameters` | `TEXT` | `False` | `None` | `False` |
| `extra_specs_json` | `TEXT` | `False` | `None` | `False` |
| `evidence_status` | `VARCHAR(50)` | `True` | `None` | `False` |
| `source_reference` | `VARCHAR(500)` | `False` | `None` | `False` |

**Foreign Keys:**
- `model_id` → `computational_models.id` (`ON DELETE CASCADE`)

### Table: `model_dataset_association` (12 rows)

| Column | SQLite Type | Not Null | Default | PK |
|---|---|---|---|---|
| `model_id` | `INTEGER` | `True` | `None` | `True` |
| `dataset_id` | `INTEGER` | `True` | `None` | `True` |
| `role` | `VARCHAR(100)` | `True` | `None` | `False` |

**Foreign Keys:**
- `dataset_id` → `datasets.id` (`ON DELETE CASCADE`)
- `model_id` → `computational_models.id` (`ON DELETE CASCADE`)

### Table: `model_evaluations` (42 rows)

| Column | SQLite Type | Not Null | Default | PK |
|---|---|---|---|---|
| `id` | `INTEGER` | `True` | `None` | `True` |
| `model_id` | `INTEGER` | `True` | `None` | `False` |
| `paper_id` | `INTEGER` | `False` | `None` | `False` |
| `dataset_id` | `INTEGER` | `False` | `None` | `False` |
| `model_variant` | `VARCHAR(200)` | `True` | `None` | `False` |
| `comparison_group` | `VARCHAR(100)` | `True` | `None` | `False` |
| `result_type` | `VARCHAR(50)` | `True` | `None` | `False` |
| `metric_name` | `VARCHAR(150)` | `True` | `None` | `False` |
| `metric_value` | `VARCHAR(100)` | `True` | `None` | `False` |
| `metric_unit` | `VARCHAR(100)` | `False` | `None` | `False` |
| `uncertainty` | `VARCHAR(150)` | `False` | `None` | `False` |
| `prediction_task` | `VARCHAR(300)` | `True` | `None` | `False` |
| `evaluation_dataset` | `VARCHAR(300)` | `True` | `None` | `False` |
| `organism` | `VARCHAR(150)` | `False` | `None` | `False` |
| `tf_name` | `VARCHAR(150)` | `False` | `None` | `False` |
| `cell_type` | `VARCHAR(150)` | `False` | `None` | `False` |
| `evaluation_split` | `VARCHAR(250)` | `False` | `None` | `False` |
| `cross_validation` | `VARCHAR(200)` | `False` | `None` | `False` |
| `experimental_conditions` | `TEXT` | `False` | `None` | `False` |
| `baseline_comparator` | `VARCHAR(300)` | `False` | `None` | `False` |
| `evidence_status` | `VARCHAR(50)` | `True` | `None` | `False` |
| `source_reference` | `VARCHAR(500)` | `False` | `None` | `False` |

**Foreign Keys:**
- `dataset_id` → `datasets.id` (`ON DELETE SET NULL`)
- `paper_id` → `papers.id` (`ON DELETE SET NULL`)
- `model_id` → `computational_models.id` (`ON DELETE CASCADE`)

### Table: `model_paper_association` (12 rows)

| Column | SQLite Type | Not Null | Default | PK |
|---|---|---|---|---|
| `model_id` | `INTEGER` | `True` | `None` | `True` |
| `paper_id` | `INTEGER` | `True` | `None` | `True` |
| `relationship_type` | `VARCHAR(50)` | `True` | `None` | `False` |

**Foreign Keys:**
- `paper_id` → `papers.id` (`ON DELETE CASCADE`)
- `model_id` → `computational_models.id` (`ON DELETE CASCADE`)

### Table: `model_tf_association` (14 rows)

| Column | SQLite Type | Not Null | Default | PK |
|---|---|---|---|---|
| `model_id` | `INTEGER` | `True` | `None` | `True` |
| `tf_id` | `INTEGER` | `True` | `None` | `True` |

**Foreign Keys:**
- `tf_id` → `transcription_factors.id` (`ON DELETE CASCADE`)
- `model_id` → `computational_models.id` (`ON DELETE CASCADE`)

### Table: `papers` (9 rows)

| Column | SQLite Type | Not Null | Default | PK |
|---|---|---|---|---|
| `id` | `INTEGER` | `True` | `None` | `True` |
| `title` | `VARCHAR(500)` | `True` | `None` | `False` |
| `authors` | `TEXT` | `False` | `None` | `False` |
| `year` | `INTEGER` | `False` | `None` | `False` |
| `journal` | `VARCHAR(300)` | `False` | `None` | `False` |
| `doi` | `VARCHAR(300)` | `False` | `None` | `False` |
| `pubmed_id` | `VARCHAR(50)` | `False` | `None` | `False` |
| `arxiv_id` | `VARCHAR(50)` | `False` | `None` | `False` |
| `abstract` | `TEXT` | `False` | `None` | `False` |
| `url` | `VARCHAR(500)` | `False` | `None` | `False` |
| `citation_count` | `INTEGER` | `False` | `None` | `False` |
| `data_source` | `VARCHAR(100)` | `True` | `None` | `False` |
| `curated_by` | `VARCHAR(100)` | `False` | `None` | `False` |
| `curation_notes` | `TEXT` | `False` | `None` | `False` |
| `publication_status` | `VARCHAR(100)` | `False` | `None` | `False` |

### Table: `transcription_factors` (7 rows)

| Column | SQLite Type | Not Null | Default | PK |
|---|---|---|---|---|
| `id` | `INTEGER` | `True` | `None` | `True` |
| `name` | `VARCHAR(200)` | `True` | `None` | `False` |
| `gene_symbol` | `VARCHAR(100)` | `False` | `None` | `False` |
| `alternative_names` | `TEXT` | `False` | `None` | `False` |
| `organism` | `VARCHAR(100)` | `False` | `None` | `False` |
| `organism_taxon_id` | `VARCHAR(50)` | `False` | `None` | `False` |
| `family` | `VARCHAR(200)` | `False` | `None` | `False` |
| `dbd_class` | `VARCHAR(200)` | `False` | `None` | `False` |
| `role` | `VARCHAR(500)` | `False` | `None` | `False` |
| `uniprot_id` | `VARCHAR(50)` | `False` | `None` | `False` |
| `jaspar_id` | `VARCHAR(50)` | `False` | `None` | `False` |
| `encode_id` | `VARCHAR(100)` | `False` | `None` | `False` |
| `unibind_id` | `VARCHAR(100)` | `False` | `None` | `False` |
| `description` | `TEXT` | `False` | `None` | `False` |
| `data_source` | `VARCHAR(100)` | `True` | `None` | `False` |
| `curation_notes` | `TEXT` | `False` | `None` | `False` |

---

## 4. Existing Records: Papers, Transcription Factors, Datasets & Relationships

### 4.1 Papers (9)

| ID | Year | Status | Journal | DOI | PMID | arXiv | Title |
|---|---|---|---|---|---|---|---|
| 1 | 2021 | Published | Nature Genetics | `10.1038/s41588-021-00782-6` | `33603233` | `None` | Base-resolution models of transcription-factor binding reveal soft motif syntax |
| 2 | 2022 | Published | Genome Biology | `10.1186/s13059-022-02690-2` | `35681170` | `None` | Virtual ChIP-seq: predicting transcription factor binding by learning from the transcriptome |
| 3 | 2021 | Published | Bioinformatics | `10.1093/bioinformatics/btab083` | `33538820` | `None` | DNABERT: pre-trained Bidirectional Encoder Representations from Transformers model for DNA-language in genome |
| 4 | 2024 | Published | ICLR 2024 (Preprint: arXiv:2306.15006, 2023) | `None` | `None` | `2306.15006` | DNABERT-2: Efficient Foundation Model and Benchmark For Multi-Species Genomes |
| 5 | 2024 | Published | Briefings in Bioinformatics | `10.1093/bib/bbae195` | `38701417` | `None` | BERT-TFBS: a novel BERT-based model for predicting transcription factor binding sites by transfer learning |
| 6 | 2026 | Published | Scientific Reports | `10.1038/s41598-026-37483-1` | `41634097` | `None` | A DNABERT based deep learning framework for predicting transcription factor binding sites |
| 7 | 2025 | Preprint | arXiv preprint | `None` | `None` | `2502.01311` | TFBS-Finder: Deep Learning-based Model with DNABERT and Convolutional Networks to Predict Transcription Factor Binding Sites |
| 8 | 2025 | Published | Communications Biology | `10.1038/s42003-025-07534-w` | `40185915` | `None` | TransBind allows precise detection of DNA-binding proteins and residues using language models and deep learning |
| 9 | 2026 | Published | Briefings in Bioinformatics | `10.1093/bib/bbag182` | `42007520` | `None` | NyxBind: enhancing deep neural representations for transcription factor binding site prediction via contrastive learning |

### 4.2 Transcription Factors (7)

| ID | Name | Gene | Organism (Taxon) | Family | DBD | UniProt |
|---|---|---|---|---|---|---|
| 1 | Oct4 | `Pou5f1` | *Mus musculus* (`10090`) | POU domain | POU | `P20263` |
| 2 | Sox2 | `Sox2` | *Mus musculus* (`10090`) | HMG box | HMG | `P48432` |
| 3 | Nanog | `Nanog` | *Mus musculus* (`10090`) | Homeodomain | Homeodomain | `Q80Z64` |
| 4 | Klf4 | `Klf4` | *Mus musculus* (`10090`) | Krüppel-like / Zinc finger C2H2 | Zinc finger C2H2 | `Q60793` |
| 5 | CTCF | `CTCF` | *Homo sapiens* (`9606`) | Zinc finger C2H2 | Zinc finger C2H2 | `P49711` |
| 6 | CEBPB | `CEBPB` | *Homo sapiens* (`9606`) | bZIP | bZIP | `P17676` |
| 7 | E2F6 | `E2F6` | *Homo sapiens* (`9606`) | E2F / DP | Winged-helix | `O75461` |

### 4.3 Datasets (8)

| ID | Name | Source | Data Type | Organism | Assembly | Usage Role | Accession / Identifier | Format |
|---|---|---|---|---|---|---|---|---|
| 1 | BPNet ChIP-nexus mESC (Oct4/Sox2/Nanog/Klf4) | GEO / Zenodo | ChIP-nexus | Mus musculus | `mm10` | `training_and_evaluation` | `GEO: GSE137193 · Zenodo: 3371215 & 4294904` | `BigWig / BED / HDF5` |
| 2 | ENCODE & CistromeDB ChIP-seq + RNA-seq Compendium (Virtual ChIP-seq) | ENCODE / CistromeDB / Zenodo | ChIP-seq + Multi-omic | Homo sapiens | `GRCh38` | `training_and_validation` | `Training/Validation: Zenodo 823297 · Roadmap Predictions: Zenodo 1455759` | `TAR.GZ / TSV / BED.GZ (data); Joblib (trained models)` |
| 3 | Human Reference Genome GRCh38 (DNABERT pre-training) | NCBI / UCSC | Reference genome | Homo sapiens | `GRCh38` | `pretraining` | `GCA_000001405.28 / GCF_000001405.39 (GRCh38.p13 reference link)` | `FASTA` |
| 4 | Multi-species Genome Corpus (DNABERT-2 pre-training) | DNABERT-2 Multi-species Genome Corpus (Zhou et al.) | Reference genome | Multi-species (135 species) | `Multi-species` | `pretraining` | `No single accession — multi-species genome collection` | `FASTA / Text` |
| 5 | Genome Understanding Evaluation (GUE & GUE+) Benchmark | MAGICS-LAB / GUE | Multi-task genomic sequence benchmark | Human, mouse, yeast, other fungi and viruses | `Multiple` | `benchmark` | `Benchmark ID: GUE / GUE+` | `CSV` |
| 6 | 165 ENCODE ChIP-seq TFBS Datasets (Zeng et al. Benchmark Subset) | ENCODE / UCSC | ChIP-seq | Homo sapiens | `hg19` | `training_and_evaluation` | `Source track: wgEncodeAwgTfbsUniform (hg19) · 165-dataset subset: BERT-TFBS Supplementary Table S1` | `UCSC source: narrowPeak.gz (BED6+4); BERT-TFBS repo: .data / .csv` |
| 7 | NyxBind — ENCODE ChIP-seq and JASPAR TFBS Datasets | ENCODE / JASPAR | ChIP-seq / JASPAR TFBS Data | Homo sapiens | `hg19` | `Pretraining / Fine-tuning / Benchmarking / Motif Evaluation` | `ENCODE: wgEncodeAwgTfbsUniform (hg19) · JASPAR: NyxBind Supplementary Table S3` | `NyxBind repo: CSV (labeled sequences); UCSC source: narrowPeak.gz (BED6+4)` |
| 8 | TransBind — Protein–DNA Binding Residue and Protein Classification Benchmarks | PDB / Zenodo | Protein sequences | Multi-species | `Not applicable` | `training_and_evaluation` | `Zenodo:10215073` | `TXT / PKL.GZ / GZ (Zenodo 10215073)` |

### 4.4 Relationships (Junction Tables)

- **`model_tf_association` (14):** BPNet ↔ Oct4, BPNet ↔ Sox2, BPNet ↔ Nanog, BPNet ↔ Klf4, Virtual ChIP-seq ↔ CTCF, Virtual ChIP-seq ↔ CEBPB, Virtual ChIP-seq ↔ E2F6, NyxBind ↔ CTCF, NyxBind ↔ CEBPB, NyxBind ↔ E2F6, DNABERT ↔ CTCF, BERT-TFBS ↔ CTCF, TFBS-Finder ↔ CTCF, TFBS-Finder ↔ CEBPB
- **`model_dataset_association` (12):** BPNet ↔ BPNet ChIP-nexus mESC (Oct4/Sox2/Nanog/Klf4) (`training_and_evaluation`); Virtual ChIP-seq ↔ ENCODE & CistromeDB ChIP-seq + RNA-seq Compendium (Virtual ChIP-seq) (`training_and_validation`); DNABERT ↔ Human Reference Genome GRCh38 (DNABERT pre-training) (`pretraining`); DNABERT-2 ↔ Multi-species Genome Corpus (DNABERT-2 pre-training) (`pretraining`); DNABERT-2 ↔ Genome Understanding Evaluation (GUE & GUE+) Benchmark (`external_benchmark`); DNABERT ↔ Genome Understanding Evaluation (GUE & GUE+) Benchmark (`external_benchmark`); BERT-TFBS ↔ 165 ENCODE ChIP-seq TFBS Datasets (Zeng et al. Benchmark Subset) (`training_and_evaluation`); TFBS-Finder ↔ 165 ENCODE ChIP-seq TFBS Datasets (Zeng et al. Benchmark Subset) (`training_and_evaluation`); NyxBind ↔ NyxBind — ENCODE ChIP-seq and JASPAR TFBS Datasets (`contrastive_pretraining_and_benchmark`); DNABERT-2 ↔ NyxBind — ENCODE ChIP-seq and JASPAR TFBS Datasets (`independent_evaluation`); BERT-TFBS ↔ NyxBind — ENCODE ChIP-seq and JASPAR TFBS Datasets (`independent_evaluation`); TransBind ↔ TransBind — Protein–DNA Binding Residue and Protein Classification Benchmarks (`training_and_evaluation`)
- **`model_paper_association` (12):** BPNet ↔ Paper #1 (`originating`); Virtual ChIP-seq ↔ Paper #2 (`originating`); DNABERT ↔ Paper #3 (`originating`); DNABERT ↔ Paper #4 (`independent_evaluation`); DNABERT-2 ↔ Paper #4 (`originating`); DNABERT-2 ↔ Paper #9 (`independent_evaluation`); BERT-TFBS ↔ Paper #5 (`originating`); BERT-TFBS ↔ Paper #9 (`independent_evaluation`); TFBS-Finder ↔ Paper #6 (`originating`); TFBS-Finder ↔ Paper #7 (`preprint`); TransBind ↔ Paper #8 (`originating`); NyxBind ↔ Paper #9 (`originating`)

---

## 5. Existing Populated Data for All Eight Models

### Model 1: BPNet (`model_key=bpnet`)

- **Identity:** Version: `Kipoi Model ID: BPNet-OSKN` | Type: `CNN` | Role: `task_specific_predictor` | Domain: `dna_tfbs_profile`
- **Paradigm & Backbone:** Supervised multi-task deep convolutional learning | Backbone ID: `None` | Backbone Name: `None`
- **Input / Output:** `One-hot encoded DNA sequence + experimental bias control (PAtCh-Cap for ChIP-nexus or input DNA for ChIP-seq).` (`1,000 bp experimental input (2,069-bp theoretical RF)`) → `Base-resolution strand-specific profile logits + total log read counts`
- **Parameters:** Backbone: `117,632 (Calculated CNN backbone, trained from scratch)` | Total: `Not explicitly reported (117,632 calculated CNN backbone)` | Trainable: `Not explicitly reported (117,632 CNN backbone + 4-TF heads)`
- **Organisms:** Pretraining: `NA` | Training: `Mus musculus` | Fine-tuning: `NA` | Evaluation: `Mus musculus` | Study: `Mus musculus (mESC R1)`
- **Resources:** Source: `https://github.com/kundajelab/bpnet` (GitHub) | Zenodo: `https://doi.org/10.5281/zenodo.3371163` | HF: `None` | Web: `None` | PyPI: `bpnet`

### Model 2: Virtual ChIP-seq (`model_key=virtual_chipseq`)

- **Identity:** Version: `Archived Software` | Type: `MLP` | Role: `task_specific_predictor` | Domain: `dna_tfbs_bin`
- **Paradigm & Backbone:** Supervised per-factor MLP with 4-fold cross-validation optimizing MCC | Backbone ID: `None` | Backbone Name: `None`
- **Input / Output:** `4 core feature groups (RNA-seq expression score, ChIP-seq binding frequency, chromatin accessibility and PhastCons conservation) + 0–7 JASPAR motif scores.` (`200-bp genomic bins (50-bp sliding steps)`) → `Posterior probability of TF binding per 200-bp bin`
- **Parameters:** Backbone: `NA` | Total: `Variable (per-TF MLP 2–10 hidden layers)` | Trainable: `Variable`
- **Organisms:** Pretraining: `NA` | Training: `Homo sapiens` | Fine-tuning: `NA` | Evaluation: `Homo sapiens` | Study: `Homo sapiens (ENCODE, CistromeDB and 33 Roadmap tissues and cell types)`
- **Resources:** Source: `https://www.hoffmanlab.org/proj/virchip/` (Project Page) | Zenodo: `https://doi.org/10.5281/zenodo.3463561` | HF: `None` | Web: `None` | PyPI: `None`

### Model 3: DNABERT (`model_key=dnabert`)

- **Identity:** Version: `Original DNABERT (2021)` | Type: `Transformer` | Role: `foundation_model` | Domain: `dna_foundation`
- **Paradigm & Backbone:** Self-supervised masked language pretraining + task fine-tuning | Backbone ID: `None` | Backbone Name: `BERT-base architecture pretrained from scratch on human genomic DNA`
- **Input / Output:** `DNA sequence (overlapping k-mer tokens, k in {3,4,5,6})` (`512 tokens`) → `Contextual token/sequence embeddings. Classification logits after task-specific fine-tuning.`
- **Parameters:** Backbone: `~86M–89M` | Total: `~86M–89M (89M for 6-mer)` | Trainable: `~86M–89M (full fine-tuning)`
- **Organisms:** Pretraining: `Homo sapiens — human reference genome` | Training: `Homo sapiens (GRCh38)` | Fine-tuning: `Homo sapiens, Mus musculus (original ENCODE & GUE TF-M)` | Evaluation: `Homo sapiens, Mus musculus (original); yeast, other fungi, viruses (GUE)` | Study: `Homo sapiens and Mus musculus`
- **Resources:** Source: `https://github.com/jerryji1993/DNABERT` (GitHub) | Zenodo: `None` | HF: `https://huggingface.co/zhihan1996/DNA_bert_6/tree/main` | Web: `None` | PyPI: `None`

### Model 4: DNABERT-2 (`model_key=dnabert2`)

- **Identity:** Version: `DNABERT-2 (117M)` | Type: `Transformer` | Role: `foundation_model` | Domain: `dna_foundation`
- **Paradigm & Backbone:** Self-supervised MLM pretraining + fine-tuning | Backbone ID: `None` | Backbone Name: `BERT-based encoder pretrained from scratch on multi-species genomic DNA`
- **Input / Output:** `DNA sequence (BPE tokens)` (`Variable token context via ALiBi (evaluated on sequences of 70–10,000 bp)`) → `Contextual token and sequence embeddings. Classification logits after task-specific fine-tuning.`
- **Parameters:** Backbone: `117M` | Total: `117M` | Trainable: `~117M (full fine-tuning; plus task-specific classification head)`
- **Organisms:** Pretraining: `Multi-species genome corpus comprising 135 species` | Training: `Multi-species genome corpus comprising 135 species` | Fine-tuning: `Homo sapiens, Mus musculus, yeast, other fungi and viruses` | Evaluation: `Homo sapiens, Mus musculus, yeast, other fungi and viruses` | Study: `Multi-species (135-species pretraining; GUE/GUE+ evaluation)`
- **Resources:** Source: `https://github.com/MAGICS-LAB/DNABERT_2` (GitHub) | Zenodo: `None` | HF: `https://huggingface.co/zhihan1996/DNABERT-2-117M` | Web: `None` | PyPI: `None`

### Model 5: BERT-TFBS (`model_key=bert_tfbs`)

- **Identity:** Version: `Not reported` | Type: `Hybrid` | Role: `task_specific_predictor` | Domain: `dna_tfbs_bin`
- **Paradigm & Backbone:** Transfer learning (DNABERT-2 backbone + multi-branch CNN + CBAM) | Backbone ID: `4` | Backbone Name: `DNABERT-2 (117M)`
- **Input / Output:** `DNA sequence (BPE tokens via DNABERT-2)` (`101 bp`) → `Probability that the input DNA sequence contains a TF-binding site.`
- **Parameters:** Backbone: `~117M (DNABERT-2)` | Total: `Not independently established (backbone ~117M; TFBS-Finder Table 7 reports 110.87M for comparison impl.)` | Trainable: `Not independently established (24,883,742 calculated linear-head params)`
- **Organisms:** Pretraining: `Multi-species (inherited from DNABERT-2)` | Training: `Homo sapiens` | Fine-tuning: `Homo sapiens` | Evaluation: `Homo sapiens` | Study: `Homo sapiens — 165 ENCODE ChIP-seq datasets, 29 TFs, 32 cell lines`
- **Resources:** Source: `https://github.com/ZX1998-12/BERT-TFBS` (GitHub) | Zenodo: `None` | HF: `https://huggingface.co/zhihan1996/DNABERT-2-117M` | Web: `None` | PyPI: `None`

### Model 6: TFBS-Finder (`model_key=tfbs_finder`)

- **Identity:** Version: `Scientific Reports (2026)` | Type: `Hybrid` | Role: `task_specific_predictor` | Domain: `dna_tfbs_bin`
- **Paradigm & Backbone:** Transfer learning (DNABERT k=5 backbone + parallel MCBAM & MSCA branches) | Backbone ID: `3` | Backbone Name: `DNABERT (5-mer)`
- **Input / Output:** `DNA sequence (5-mer tokens via DNABERT)` (`101 bp`) → `Probability that the input DNA sequence contains a TF-binding site.`
- **Parameters:** Backbone: `~87M (DNABERT 5-mer)` | Total: `98.24M (Table 7; Discussion notes 98.27M)` | Trainable: `Not explicitly separated (98.24M total reported in Table 7)`
- **Organisms:** Pretraining: `Homo sapiens (inherited from DNABERT)` | Training: `Homo sapiens` | Fine-tuning: `Homo sapiens` | Evaluation: `Homo sapiens` | Study: `Homo sapiens (165 ENCODE ChIP-seq, 29 TFs, 32 cell lines)`
- **Resources:** Source: `https://github.com/NimishaGhosh/TFBS-Finder` (GitHub) | Zenodo: `None` | HF: `None` | Web: `None` | PyPI: `None`

### Model 7: TransBind (`model_key=transbind`)

- **Identity:** Version: `Not reported` | Type: `Hybrid` | Role: `task_specific_predictor` | Domain: `protein_dna_binding`
- **Paradigm & Backbone:** Frozen ProtT5 protein language model embeddings + Inception V2 + dense head | Backbone ID: `None` | Backbone Name: `ProtT5-XL-UniRef50 (1024-d per-residue embeddings)`
- **Input / Output:** `Protein amino acid sequence (ProtT5-XL-UniRef50 1024-d embeddings)` (`Variable protein sequence length`) → `Per-residue DNA-binding probabilities (DBR) and protein-level DNA-binding score (DBP) through weighted pooling.`
- **Parameters:** Backbone: `~1.21B (frozen ProtT5-XL-UniRef50; 1,208,141,824 Calculated encoder-only)` | Total: `Not explicitly reported (~1.21B frozen ProtT5 encoder + Inception V2/Dense head)` | Trainable: `0 (frozen backbone) / Not reported (Inception V2 + 128/32 dense head)`
- **Organisms:** Pretraining: `Multi-species UniRef50 protein corpus (ProtT5-XL-UniRef50)` | Training: `Multi-species (protein benchmarks)` | Fine-tuning: `Multi-species (protein benchmarks)` | Evaluation: `Multi-species (PDNA-224/316/543/41, DNA-573/129, PDB-1075/186; RNA-117 specificity check)` | Study: `Multi-species (protein sequences)`
- **Resources:** Source: `https://zenodo.org/records/14272818` (Zenodo) | Zenodo: `None` | HF: `None` | Web: `https://trans-bind-web-server-frontend.vercel.app/` | PyPI: `None`

### Model 8: NyxBind (`model_key=nyxbind`)

- **Identity:** Version: `Not reported` | Type: `Transformer` | Role: `task_specific_predictor` | Domain: `dna_tfbs_bin`
- **Paradigm & Backbone:** Two-stage pretraining (MLM + SMNRL), followed by downstream fine-tuning | Backbone ID: `4` | Backbone Name: `DNABERT-2 (117M)`
- **Input / Output:** `DNA sequence (BPE tokens)` (`101-bp experimental window (backbone supports variable-length sequences via ALiBi)`) → `Mean-pooled sequence embeddings and downstream binary classification head.`
- **Parameters:** Backbone: `117M (DNABERT-2)` | Total: `~117M (117M DNABERT-2 backbone + binary head)` | Trainable: `~117M+head (Full FT) / ~0.14% (~164K est., LoRA)`
- **Organisms:** Pretraining: `Multi-species (DNABERT-2 MLM) + Homo sapiens (690 ENCODE SMNRL)` | Training: `Homo sapiens` | Fine-tuning: `Homo sapiens (159 ENCODE ChIP-seq + 33 JASPAR)` | Evaluation: `Homo sapiens` | Study: `Homo sapiens (ENCODE & JASPAR)`
- **Resources:** Source: `https://github.com/ai4nucleome/NyxBind` (GitHub) | Zenodo: `None` | HF: `None` | Web: `None` | PyPI: `None`

---

## 6. Architecture Specifications (11) & Evaluations (42)

### 6.1 `model_architecture_specs` (11 rows)

| ID | Model | Component | Type | Inherited | CNN (Dilated) | Transf. Blocks (Heads/Dim/FFN) | MLP | Backbone / Total / Trainable Params | Status |
|---|---|---|---|---|---|---|---|---|---|
| 1 | BPNet | Dilated Residual CNN Backbone + Profile/Count Heads | CNN | 0 | 10 (9) | — | — | `117,632 (Calculated CNN backbone, trained from scratch) / Not explicitly reported (117,632 calculated CNN backbone) / Not explicitly reported (117,632 CNN backbone + 4-TF heads)` | Reported |
| 2 | Virtual ChIP-seq | Supervised Multilayer Perceptron | MLP | 0 | — | — | Variable per factor (2, 5, or 10 selected; 2, 5, 10, 50 tested) | `— / Variable (by input feature count, depth 2–10, and width) / Variable` | Variable |
| 3 | DNABERT | BERT Encoder Backbone | Transformer | 0 | — | 12 (12/768/3072) | — | `~86M-89M / ~86M-89M (89M for 6-mer) / ~86M-89M (full fine-tuning)` | Reported |
| 4 | DNABERT-2 | BERT + ALiBi + FlashAttention Backbone | Transformer | 0 | — | 12 (12/768/3072) | — | `117M / 117M / ~117M (full fine-tuning; plus task-specific classification head)` | Reported |
| 5 | BERT-TFBS | Inherited DNABERT-2 Backbone | Transformer | 1 | — | 12 (12/768/3072) | — | `117M / — / —` | Reported |
| 6 | BERT-TFBS | Downstream Multi-Scale Dilated CNN + CBAM + Classifier | Hybrid | 0 | 11 (2) | — | — | `~117M / Not independently established (TFBS-Finder Table 7 reports 110.87M for comparison impl.) / Not independently established (24,883,742 calculated linear-head params)` | Code-derived |
| 7 | TFBS-Finder | Inherited DNABERT (5-mer) Backbone | Transformer | 1 | — | 12 (12/768/3072) | — | `~87M / — / —` | Reported |
| 8 | TFBS-Finder | Downstream CNN + Parallel MCBAM & MSCA + Classifier | Hybrid | 0 | 8 (2) | — | — | `~87M / 98.24M (Table 7; Discussion notes 98.27M) / Not explicitly separated (98.24M total reported in Table 7)` | Reported |
| 9 | TransBind | Inherited Frozen ProtT5-XL-UniRef50 Encoder | Transformer | 1 | — | 24 (32/1024/16384) | — | `1,208,141,824 (~1.21B Calculated encoder-only; ~3B full T5) / — / 0 (frozen encoder)` | Calculated |
| 10 | TransBind | Downstream 3 Inception V2 Blocks + Dense Classifier | Hybrid | 0 | 18 (None) | — | 2 dense layers (128, 32 neurons) | `— / — / NR (3 Inception V2 blocks + 128/32 dense head)` | Derived |
| 11 | NyxBind | DNABERT-2 + SMNRL Contrastive Encoder | Transformer | 1 | — | 12 (12/768/3072) | — | `117M (DNABERT-2) / ~117M (117M DNABERT-2 backbone + binary head) / ~117M+head (Full FT) / ~0.14% (~164K est., LoRA)` | Reported |

### 6.2 `model_evaluations` (42 rows)

| ID | Model | Group | Type | Metric | Value | Unit | Dataset | Split / CV |
|---|---|---|---|---|---|---|---|---|
| 1 | BPNet | `bpnet_binary_peak_tuning` | Ablation/Variant | Binary classification auPRC | `0.25` | auPRC (mean across 4 TFs) | Genome-wide ChIP-nexus peak classification (Oct4, Sox2, Nanog, Klf4) | Held-out tuning chromosomes 2, 3, 4 |
| 2 | BPNet | `bpnet_binary_peak_tuning` | Ablation/Variant | Binary classification auPRC | `0.31` | auPRC (mean across 4 TFs) | Genome-wide ChIP-nexus peak classification (Oct4, Sox2, Nanog, Klf4) | Held-out tuning chromosomes 2, 3, 4 |
| 3 | BPNet | `bpnet_total_count_test` | Primary | Spearman r (observed vs predicted total read counts) | `0.62` | Spearman r | ChIP-nexus Oct4/Sox2/Nanog/Klf4 (147,974 regions) | Held-out test chromosomes 1, 8, 9 |
| 4 | Virtual ChIP-seq | `virchip_avocado_benchmark` | Primary (vs Avocado 0.33) | Median auPR (vs Avocado 0.33) | `0.51` | auPR | 21 of 32 benchmarked chromatin factors across 3 cell types | Held-out cell types |
| 5 | Virtual ChIP-seq | `virchip_cross_cell_type_validation` | Primary | auPR range across 36 chromatin factors | `0.27-0.84` | auPR | ENCODE / CistromeDB validation cell types (36 factors with median MCC > 0.3) | Held-out cell types |
| 6 | Virtual ChIP-seq | `virchip_cross_cell_type_validation` | Primary | Maximum MCC (and MCC at H1-hESC cutoff 0.20) | `0.7679 (at cutoff 0.34); 0.7526 (at cutoff 0.20)` | MCC (-1 to 1) | ENCODE / CistromeDB K562 | 4-fold CV chr 5,10,15,20; held-out cell type |
| 7 | Virtual ChIP-seq | `virchip_cross_cell_type_validation` | Primary | F1 Score Median (SD) | `0.732 (SD 0.0078)` | F1 (0-1) | ENCODE / CistromeDB K562 | Median & SD across chr 5, 10, 15, 20 in held-out cell type |
| 8 | Virtual ChIP-seq | `virchip_cross_cell_type_validation` | Primary | Maximum MCC (and MCC at H1-hESC cutoff 0.20) | `0.5176 (at cutoff 0.19); 0.5161 (at cutoff 0.20)` | MCC (-1 to 1) | ENCODE / CistromeDB MCF-7 | 4-fold CV chr 5,10,15,20; held-out cell type |
| 9 | Virtual ChIP-seq | `virchip_cross_cell_type_validation` | Primary | F1 Score Median (SD) | `0.480 (SD 0.0246)` | F1 (0-1) | ENCODE / CistromeDB MCF-7 | Median & SD across chr 5, 10, 15, 20 in held-out cell type |
| 10 | DNABERT | `gue_28_multispecies_benchmark` | Baseline in DNABERT-2 | Average GUE score (28 datasets) | `61.62` | Mean task-specific MCC/F1 x 100 | GUE benchmark (28 datasets) | Standard train/dev/test (3 seeds) |
| 11 | DNABERT | `gue_28_multispecies_benchmark` | Baseline in DNABERT-2 | Average GUE score (28 datasets) | `60.51` | Mean task-specific MCC/F1 x 100 | GUE benchmark (28 datasets) | Standard train/dev/test (3 seeds) |
| 12 | DNABERT | `gue_28_multispecies_benchmark` | Baseline in DNABERT-2 | GUE TF-H / TF-M average score | `64.17 / 56.43` | MCC x 100 (-100 to +100) | GUE TF-H (5) / TF-M (5) | Standard train/dev/test (3 seeds) |
| 13 | DNABERT-2 | `gue_28_multispecies_benchmark` | Primary | Average GUE score (28 datasets) | `66.80` | Mean task-specific MCC/F1 x 100 | GUE benchmark (28 datasets) | Standard train/dev/test (3 seeds) |
| 14 | DNABERT-2 | `gue_28_multispecies_benchmark` | Variant | Average GUE score (28 datasets) | `67.77` | Mean task-specific MCC/F1 x 100 | GUE benchmark (28 datasets) | Further MLM on GUE train sets |
| 15 | DNABERT-2 | `gue_28_multispecies_benchmark` | Primary | GUE TF-H average score | `70.10` | MCC x 100 (-100 to +100) | GUE TF-H (5 datasets) | Standard train/dev/test (3 seeds) |
| 16 | DNABERT-2 | `gue_28_multispecies_benchmark` | Primary | GUE TF-M average score | `67.99` | MCC x 100 (-100 to +100) | GUE TF-M (5 datasets) | Standard train/dev/test (3 seeds) |
| 17 | BERT-TFBS | `encode_165_tfbs_101bp` | Primary (vs DSAC 0.816/DanQ 0.782) | Average Accuracy | `0.851` | Proportion (0-1) | 165 ENCODE ChIP-seq datasets | Random 80% training / 20% testing per dataset |
| 18 | BERT-TFBS | `encode_165_tfbs_101bp` | Primary | Average ROC-AUC | `0.919` | AUC (0-1) | 165 ENCODE ChIP-seq datasets | Random 80% training / 20% testing per dataset |
| 19 | BERT-TFBS | `encode_165_tfbs_101bp` | Primary | Average PR-AUC | `0.920` | AUC (0-1) | 165 ENCODE ChIP-seq datasets | Random 80% training / 20% testing per dataset |
| 20 | BERT-TFBS | `encode_165_tfbs_101bp` | Ablation | Average Accuracy / ROC-AUC / PR-AUC | `0.838 / 0.887 / 0.872` | Proportion / AUC | 165 ENCODE ChIP-seq datasets | Random 80% training / 20% testing per dataset |
| 21 | BERT-TFBS | `encode_165_tfbs_101bp` | Ablation | Average Accuracy / ROC-AUC / PR-AUC | `0.844 / 0.906 / 0.904` | Proportion / AUC | 165 ENCODE ChIP-seq datasets | Random 80% training / 20% testing per dataset |
| 22 | TFBS-Finder | `encode_165_tfbs_101bp` | Primary (SciRep 2026) | Average Accuracy / ROC-AUC / PR-AUC | `0.930 / 0.961 / 0.961` | Proportion / AUC | 165 ENCODE ChIP-seq datasets | Train/test split per dataset |
| 23 | TFBS-Finder | `encode_165_tfbs_101bp` | Ablation | Average Accuracy / ROC-AUC / PR-AUC | `0.918 / 0.955 / 0.954` | Proportion / AUC | 165 ENCODE ChIP-seq datasets | Train/test split per dataset |
| 24 | TFBS-Finder | `encode_165_tfbs_101bp` | Ablation | Average Accuracy / ROC-AUC / PR-AUC | `0.925 / 0.956 / 0.957` | Proportion / AUC | 165 ENCODE ChIP-seq datasets | Train/test split per dataset |
| 25 | TFBS-Finder | `encode_165_tfbs_101bp` | Ablation | Average Accuracy / ROC-AUC / PR-AUC | `0.900 / 0.942 / 0.942` | Proportion / AUC | 165 ENCODE ChIP-seq datasets | Train/test split per dataset |
| 26 | TFBS-Finder | `encode_165_tfbs_101bp` | Ablation | Average Accuracy / ROC-AUC / PR-AUC | `0.909 / 0.950 / 0.950` | Proportion / AUC | 165 ENCODE ChIP-seq datasets | Train/test split per dataset |
| 27 | TFBS-Finder | `encode_165_tfbs_101bp` | Ablation | Average Accuracy / ROC-AUC / PR-AUC | `0.927 / 0.961 / 0.961` | Proportion / AUC | 165 ENCODE ChIP-seq datasets | Train/test split per dataset |
| 28 | TransBind | `protein_dna_residue_binding` | Primary | AUPR (PDNA-224) | `0.873` | AUPR (0-1) | PDNA-224 | 10-fold cross-validation |
| 29 | TransBind | `protein_dna_residue_binding` | Primary | AUPR (PDNA-316) | `0.951` | AUPR (0-1) | PDNA-316 | 10-fold cross-validation |
| 30 | TransBind | `protein_dna_residue_binding` | Primary | AUPR (PDNA-543) | `0.906` | AUPR (0-1) | PDNA-543 | 10-fold cross-validation |
| 31 | TransBind | `protein_dna_residue_binding` | Primary | AUPR (PDNA-41) | `0.844` | AUPR (0-1) | PDNA-41 | Independent test set |
| 32 | TransBind | `protein_dna_residue_binding` | Primary | Accuracy / Sensitivity / Specificity / MCC / AUC | `98.17 / 87.43 / 97.75 / 0.827 / 0.970` | % / MCC / AUC | PDNA-316 | 10-fold cross-validation |
| 33 | TransBind | `protein_dna_protein_classification` | Primary | Accuracy / Sensitivity / Specificity / MCC | `82.71 / 83.12 / 83.27 / 0.65` | % / MCC | PDB-1075 | Cross-validation (validation set) |
| 34 | TransBind | `protein_dna_protein_classification` | Primary | Accuracy / Sensitivity / Specificity / MCC | `90.86 / 82.79 / 98.92 / 0.82` | % / MCC | PDB-186 | Independent test set |
| 35 | NyxBind | `nyxbind_159_encode_tfbs` | Primary | ACC / MCC / PR-AUC / ROC-AUC | `0.8888 / 0.7727 / 0.9557 / 0.9485` | Proportion / MCC / AUC | 159 ENCODE ChIP-seq datasets | Train/test split (Full FT) |
| 36 | NyxBind | `nyxbind_159_encode_tfbs` | Variant | ACC / MCC / PR-AUC / ROC-AUC | `0.8867 / 0.7680 / 0.9562 / 0.9472` | Proportion / MCC / AUC | 159 ENCODE ChIP-seq datasets | Train/test split (LoRA) |
| 37 | NyxBind | `nyxbind_contrastive_embedding` | Primary | Cosine AP / Cosine Acc / Cosine F1 | `0.7928 / 0.7003 / 0.7017` | Score (0-1) | TFBS embedding similarity evaluation | Held-out chr 11 & 12 (split evenly: val/test) |
| 38 | NyxBind | `nyxbind_motif_discovery` | Primary | Reference motifs recovered (TOMTOM) | `31/33 (93.94%)` | Count (%) | 33 JASPAR TFBS evaluation datasets | Independent motif evaluation |
| 39 | NyxBind | `nyxbind_159_encode_tfbs` | Ablation | ACC / MCC / PR-AUC / ROC-AUC | `0.8655 / 0.7256 / 0.9432 / 0.9334 (delta: -0.0233 / -0.0471 / -0.0125 / -0.0151)` | Proportion / MCC / AUC | 159 ENCODE ChIP-seq datasets | Train/test split (Ablation) |
| 40 | NyxBind | `nyxbind_159_encode_tfbs` | Ablation | ACC / MCC / PR-AUC / ROC-AUC | `0.8152 / 0.6235 / 0.9068 / 0.8907 (delta: -0.0736 / -0.1492 / -0.0489 / -0.0578)` | Proportion / MCC / AUC | 159 ENCODE ChIP-seq datasets | Train/test split (Ablation) |
| 41 | DNABERT-2 | `nyxbind_159_encode_tfbs` | Baseline | ACC / MCC / PR-AUC / ROC-AUC | `0.8655 / 0.7256 / 0.9432 / 0.9334` | Proportion / MCC / AUC | 159 ENCODE ChIP-seq datasets | Train/test split (FT) |
| 42 | BERT-TFBS | `nyxbind_159_encode_tfbs` | Baseline | ACC / MCC / PR-AUC / ROC-AUC | `0.8565 / 0.7076 / 0.9371 / 0.9260` | Proportion / MCC / AUC | 159 ENCODE ChIP-seq datasets | Train/test split (FT) |

---

## 7. Mandatory vs Optional vs Model-Specific Fields (Enforced vs Inferred)

| Layer | Enforced Required Fields | Optional / Nullable Fields | Model-Specific / Conditional |
|---|---|---|---|
| **SQLite + Pydantic (`Create`)** | `papers`: `title`, `data_source`; `computational_models`: `name`, `data_source`; `transcription_factors`: `name`, `data_source`; `datasets`: `name`, `data_source`; `model_architecture_specs`: `model_id`, `variant_name`, `component_name`, `component_type`, `is_backbone_inherited`, `is_selected_config`, `evidence_status`; `model_evaluations`: `model_id`, `model_variant`, `comparison_group`, `result_type`, `metric_name`, `metric_value`, `prediction_task`, `evaluation_dataset`, `evidence_status`. | All scientific metadata, accession, URL, parameter, and organism columns are `nullable=True` in SQLite and `Optional[...] = None` in Pydantic. | **Inferred UI Conventions:** `model_key`, `model_role`, `prediction_domain`, `study_organism`, `source_reference` are practically required for rich dashboard rendering & grouping, even though SQLite allows `NULL`. CNN fields (`cnn_layers`, `kernel_sizes`, `receptive_field`) apply only to CNN/Hybrid; Transformer fields (`transformer_blocks`, `vocab_size`, `positional_encoding`) to Transformer/Backbone; MLP fields (`mlp_hidden_layers`, `input_feature_dim`) to MLP/Dense. |

---

## 8. Empty Fields, Missing Values & Placeholders

- **Intentional `NULL`s:** `papers.citation_count` (9/9 `NULL`), `transcription_factors.jaspar_id` / `encode_id` / `unibind_id` (7/7 `NULL`), `datasets.encode_accession` / `tf_id` (8/8 `NULL`), `datasets.size_mb` (7/8 `NULL` — superseded by `dataset_size`), `model_architecture_specs.extra_specs_json` (11/11 `NULL`), `model_evaluations.dataset_id` / `uncertainty` / `experimental_conditions` / `baseline_comparator` (42/42 `NULL`).
- **Explicit Placeholders:** `Not reported` (`version` 3/8), `Not explicitly reported` / `Not independently established` / `Not explicitly separated` (`num_parameters` & `trainable_parameters` where primary sources omit full counts), `NA` / `Not applicable` (genuinely non-applicable fields such as `pretraining_organism` for non-pretrained models or `cell_line`/`tissue` for protein benchmarks — hidden on individual model detail cards via `SpecItem`), `Variable` (Virtual ChIP-seq per-factor MLP architecture & parameter counts).

---

## 9. Data Formatting Conventions & Units

- **Evaluation Units:** Proportions (`0–1` for ACC, PR-AUC, ROC-AUC, auPR, auPRC, F1); Percentages (`%` for TransBind PDB/PDNA Accuracy/Sensitivity/Specificity); Scaled `0–100` (`Mean task-specific MCC/F1 x 100` for GUE overall, `MCC x 100 (-100 to +100)` for GUE TF-H/TF-M); Correlation (`Spearman r` for BPNet); Unscaled MCC (`-1 to +1`).
- **Percentages (Overview):** `formatPct()` uses exact 1 decimal (`12.5%`, `37.5%`, `25%`, `57.1%`, `42.9%`) so mutually exclusive sums equal `100%`.
- **Tooltips:** Shared viewport-clamped `<InfoTooltip>` (`position: fixed`, `z-50`, `cursor-pointer`) with longest-key-first metric matching in `getMetricTooltip()`.
- **Security:** Unauthenticated `POST` endpoints return `HTTP 403` unless `ENABLE_PUBLIC_WRITES=true`; no credentials or secrets are stored in code or spec.

---

## 10. Existing Limitations & Requirements for Integrating 10+ Additional Research Papers

1. **In-App Hardcoded Dataset Helpers (`datasets/page.tsx`):** `getDatasetAssociationMeta()` currently maps `Associated TFs:` / `Associated Chromatin Factors:` / `Associated Proteins:` strings using `accession`/`name` checks in TypeScript. When adding 10+ papers, either generalize this via a DB column (e.g., `datasets.associated_entities_label`) or keep `getDatasetAssociationMeta()` updated per new dataset.
2. **Overview Backbone Strip (`page.tsx`):** `getOverviewBackboneLabel()` strips parentheticals for `DNABERT-2`, `ProtT5-XL-UniRef50`, `DNABERT (5-mer)` — new backbones (e.g., Nucleotide Transformer, HyenaDNA, Enformer, Caduceus) will pass through raw unless mapped or kept concise in `backbone_name`.
3. **Seed Idempotency by `name`:** `seed_database()` matches `Dataset` rows 6+ by `name` and `ComputationalModel` by `model_key`/`name`. Always assign unique `model_key` slugs and keep `Dataset.name` stable.
4. **Evaluation CSV Coupling:** `seed_data.py` loads evaluations from `TF_Data_Explorer_v1.1_Evidence/03_Evaluation_Results.csv` and maps `comparison_group` in `_resolve_comparison_group()`. New papers will need corresponding `comparison_group` entries in `_resolve_comparison_group()` and `formatComparisonGroup()` in `api.ts`.
5. **Live Browser Check Note:** On this final read-only pass, Chrome `DevToolsActivePort` was unavailable (`c3649c3f-da4b-44dd-ac19-1ce655fa8a2b`), though all rendered sections were previously verified in Chrome on desktop (`1440×900`) and mobile (`390×844`) and cross-checked against live SQLite, FastAPI (`/api/v1/*`), and frontend source code.
