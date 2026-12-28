/**
 * Centralized API client and scientific display helpers for TF Data Explorer (v1.1.0).
 */

import {
  ArchitectureSpec,
  ComparisonGroupInfo,
  ComputationalModel,
  ComputationalModelSummary,
  DashboardStats,
  Dataset,
  DatasetsParams,
  EvaluationResult,
  EvaluationsParams,
  HealthResponse,
  ModelsParams,
  Paper,
  PapersParams,
  TranscriptionFactor,
  TFsParams,
} from "../types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

export const BACKEND_BASE_URL = API_BASE_URL.replace(
  /\/api\/v1\/?$/,
  ""
).replace(/\/+$/, "");

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    let errorMessage = `API Error ${response.status}: ${response.statusText}`;
    try {
      const errorBody = await response.json();
      if (errorBody && errorBody.detail) {
        errorMessage =
          typeof errorBody.detail === "string"
            ? errorBody.detail
            : JSON.stringify(errorBody.detail);
      }
    } catch {
      // Ignore JSON parsing failure for non-JSON error responses
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

function buildQueryString(params?: Record<string, unknown>): string {
  if (!params) return "";
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.append(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
}

export async function getHealth(): Promise<HealthResponse> {
  return fetchApi<HealthResponse>("/health");
}

export async function getStats(): Promise<DashboardStats> {
  return fetchApi<DashboardStats>("/stats");
}

export async function getPapers(params?: PapersParams): Promise<Paper[]> {
  const qs = buildQueryString(params as Record<string, unknown>);
  return fetchApi<Paper[]>(`/papers/${qs}`);
}

export async function getPaperById(id: number | string): Promise<Paper> {
  return fetchApi<Paper>(`/papers/${id}`);
}

export async function getModels(
  params?: ModelsParams
): Promise<ComputationalModelSummary[]> {
  const qs = buildQueryString(params as Record<string, unknown>);
  return fetchApi<ComputationalModelSummary[]>(`/models/${qs}`);
}

export async function getModelById(
  id: number | string
): Promise<ComputationalModel> {
  return fetchApi<ComputationalModel>(`/models/${id}`);
}

export async function getModelArchitecture(
  id: number | string
): Promise<ArchitectureSpec[]> {
  return fetchApi<ArchitectureSpec[]>(`/models/${id}/architecture`);
}

export async function getModelEvaluations(
  id: number | string,
  params?: Omit<EvaluationsParams, "model_id">
): Promise<EvaluationResult[]> {
  const qs = buildQueryString(params as Record<string, unknown>);
  return fetchApi<EvaluationResult[]>(`/models/${id}/evaluations${qs}`);
}

export async function getEvaluations(
  params?: EvaluationsParams
): Promise<EvaluationResult[]> {
  const qs = buildQueryString(params as Record<string, unknown>);
  return fetchApi<EvaluationResult[]>(`/evaluations/${qs}`);
}

export async function getComparisonGroups(): Promise<ComparisonGroupInfo[]> {
  return fetchApi<ComparisonGroupInfo[]>("/evaluations/comparison-groups");
}

export async function getTFs(
  params?: TFsParams
): Promise<TranscriptionFactor[]> {
  const qs = buildQueryString(params as Record<string, unknown>);
  return fetchApi<TranscriptionFactor[]>(`/tfs/${qs}`);
}

export async function getTFById(
  id: number | string
): Promise<TranscriptionFactor> {
  return fetchApi<TranscriptionFactor>(`/tfs/${id}`);
}

export async function getDatasets(
  params?: DatasetsParams
): Promise<Dataset[]> {
  const qs = buildQueryString(params as Record<string, unknown>);
  return fetchApi<Dataset[]>(`/datasets/${qs}`);
}

export async function getDatasetById(
  id: number | string
): Promise<Dataset> {
  return fetchApi<Dataset>(`/datasets/${id}`);
}

// ---------------------------------------------------------------------------
// Scientific label & platform-aware resource helpers
// ---------------------------------------------------------------------------
export function formatModelRole(role?: string | null): string {
  if (role === "foundation_model") return "Foundation Model";
  if (role === "task_specific_predictor") return "Task-Specific Predictor";
  return role || "Not reported";
}

export function formatPredictionDomain(domain?: string | null): string {
  const map: Record<string, string> = {
    dna_tfbs_profile: "DNA TFBS (Base Profile)",
    dna_tfbs_bin: "DNA TFBS (Binary)",
    tf_binding_signal: "TF Binding Signal Prediction",
    multimodal_genomic_tracks: "Multimodal Genomic Track Prediction",
    multitask_tfbs_classification: "Multi-task TFBS Classification",
    dna_foundation: "DNA Foundation",
    protein_dna_binding: "DNA-binding protein and residue prediction",
    binding_affinity: "TF–DNA Binding Affinity",
    binding_energy_coverage: "Biophysical Binding Energy / Coverage",
    binding_specificity: "3D Structural Binding Specificity",
  };
  return (
    (domain && map[domain]) ||
    (domain
      ? domain
          .split("_")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ")
      : "Not reported")
  );
}

export function formatComparisonGroup(group: string): string {
  const map: Record<string, string> = {
    bpnet_chipnexus_profile: "BPNet ChIP-nexus Profile & Count (mESC)",
    bpnet_binary_peak_tuning: "Binary Peak Classification — Tuning Set (BPNet)",
    bpnet_total_count_test: "Total Read Count Prediction — Test Set (BPNet)",
    virchip_celltype_generalization_200bp:
      "Virtual ChIP-seq Cross-Cell-Type (200-bp Bins, Human)",
    virchip_avocado_benchmark:
      "Avocado Benchmark Comparison (21 of 32 Chromatin Factors)",
    virchip_cross_cell_type_validation:
      "Cross-Cell-Type Validation (Virtual ChIP-seq)",
    gue_28_multispecies_benchmark:
      "GUE Benchmark (28 Multi-Species Datasets)",
    encode_165_tfbs_101bp:
      "165 Human ENCODE ChIP-seq TFBS (101-bp Windows) — Cross-Study Results",
    nyxbind_159_encode_tfbs:
      "159 Human ENCODE ChIP-seq TFBS (NyxBind Protocol)",
    nyxbind_contrastive_embedding:
      "TFBS Embedding Similarity Evaluation (NyxBind Contrastive)",
    nyxbind_motif_discovery:
      "Motif Discovery & TOMTOM Evaluation (33 JASPAR TFs)",
    protein_dna_residue_binding:
      "Protein-side DNA-Binding Residue (PDNA Benchmarks)",
    protein_dna_protein_classification:
      "Protein-side DNA-Binding Protein Classification (PDB-1075 / PDB-186)",
    epixformer_within_cell_199pairs:
      "EpiXFormer Within-Cell-Line Base-Model Benchmark (199 DBP–Cell-Line Pairs)",
    maxatac_round_robin_74tf:
      "maxATAC Round-Robin Benchmark (74 TFs, 20 Cell Types, 332 Pairs)",
    maxatac_scatac_benchmark:
      "maxATAC scATAC-seq Pseudobulk vs Bulk ATAC Benchmark (193 Pairs)",
    deeptfbs_arabidopsis_359tf_mt:
      "deepTFBS-MT — Arabidopsis Multi-Task Benchmark (359 TFs, TAIR10 Chr4)",
    deeptfbs_tl_arabidopsis:
      "deepTFBS-TL vs ST — Arabidopsis Within-Species Transfer (359 TFs)",
    deeptfbs_tl_wheat:
      "deepTFBS-TL vs ST — Wheat Cross-Species Transfer (110 TFs, IWGSC v1.0)",
    deeptfbs_wus_case_study:
      "deepTFBS WUS Experimental Case Study (Arabidopsis & Maize, Fig 6A)",
    hample_encode_7targets_5cell:
      "HAMPLE Multi-Cell Benchmark (7 ENCODE Targets × 5 Human Cell Lines)",
    bioseq2seq_k562_tfbs_1kb:
      "BioSeq2Seq K562 ENCODE TFBS Benchmark (90 Targets, chr22 1-kb Bins)",
    alphagenome_encode_chip_tf:
      "AlphaGenome ENCODE ChIP-TF Track Benchmark (128-bp & 32-bp Bins)",
    alphagenome_spi1_bqtl_zeroshot:
      "AlphaGenome Zero-Shot SPI1 bQTL Variant Effect Benchmark",
    trafica_dream5_pbm_affinity:
      "TRAFICA DREAM5 PBM TF–DNA Binding Affinity (66 Mouse TFs)",
    boltznet_ecoli_chip_coverage:
      "BoltzNet E. coli K-12 Library-ChIP Coverage (PdhR, GSE268698)",
    probound_gr_energy_agreement:
      "ProBound IMR90 GR In Vivo vs In Vitro Binding Energy (PRJEB7372)",
    deeppbs_structure_pwm_specificity:
      "DeepPBS 3D Structure-to-PWM Specificity Benchmark (130 Held-Out Chains)",
    deepbind_encode_506_auroc:
      "DeepBind ENCODE ChIP-seq AUROC Benchmark (506 Experiments, 137 TFs)",
  };
  return map[group] || group.replace(/_/g, " ");
}

const HYBRID_BADGE_MAP: Record<string, string> = {
  bert_tfbs: "Hybrid (Transformer + CNN)",
  "bert-tfbs": "Hybrid (Transformer + CNN)",
  tfbs_finder: "Hybrid (Transformer + CNN)",
  "tfbs-finder": "Hybrid (Transformer + CNN)",
  transbind: "Hybrid (Transformer + Inception CNN)",
  epixformer: "Hybrid (CNN + Transformer)",
  deeptfbs: "Hybrid (CNN + BiLSTM + Attention)",
  hample: "Hybrid (CNN + PLE + Attention)",
  bioseq2seq: "Hybrid (CNN + Transformer)",
  alphagenome: "Hybrid (CNN U-Net + Transformer)",
};

const BIOPHYSICAL_BADGE_MAP: Record<string, string> = {
  boltznet: "Biophysical (CNN + Feed-forward NN)",
  probound: "Biophysical (Statistical-Mechanical Model)",
};

const GRAPH_BADGE_MAP: Record<string, string> = {
  deeppbs: "Graph (Geometric GNN)",
};

const MODEL_TYPE_TOOLTIP_MAP: Record<string, string> = {
  deeppbs:
    "Geometric Graph Neural Network using protein spatial graphs and bipartite geometric convolutions to model protein–DNA interactions.",
};

export function formatModelTypeBadge(
  modelType: string | null | undefined,
  modelKeyOrName?: string | null
): string {
  if (!modelType) return "Model";
  const lowerType = modelType.toLowerCase();
  if (lowerType === "hybrid" && modelKeyOrName) {
    const mapped = HYBRID_BADGE_MAP[modelKeyOrName.trim().toLowerCase()];
    if (mapped) return mapped;
  }
  if (lowerType === "biophysical" && modelKeyOrName) {
    const mapped = BIOPHYSICAL_BADGE_MAP[modelKeyOrName.trim().toLowerCase()];
    if (mapped) return mapped;
  }
  if (lowerType === "graph" && modelKeyOrName) {
    const mapped = GRAPH_BADGE_MAP[modelKeyOrName.trim().toLowerCase()];
    if (mapped) return mapped;
  }
  return modelType;
}

export function getModelTypeBadgeTooltip(
  modelType: string | null | undefined,
  modelKeyOrName?: string | null
): string | undefined {
  if (!modelType || !modelKeyOrName) return undefined;
  return MODEL_TYPE_TOOLTIP_MAP[modelKeyOrName.trim().toLowerCase()];
}

export function getPrimaryResourceMeta(model: {
  source_code_url?: string | null;
  source_code_platform?: string | null;
  github_url?: string | null;
  zenodo_url?: string | null;
}): { href: string; label: string; kind: "code" | "project" | "archive" } | null {
  const url = model.source_code_url || model.github_url;
  if (url) {
    const platform = model.source_code_platform;
    if (platform === "Project Page") {
      return { href: url, label: "Project Page", kind: "project" };
    }
    if (platform === "Zenodo") {
      return { href: url, label: "Source Code (Zenodo)", kind: "archive" };
    }
    if (platform === "GitHub" || url.includes("github.com")) {
      return { href: url, label: "Source Code (GitHub)", kind: "code" };
    }
    return { href: url, label: platform || "Source Code", kind: "code" };
  }
  if (model.zenodo_url) {
    return {
      href: model.zenodo_url,
      label: "Archived Software",
      kind: "archive",
    };
  }
  return null;
}
