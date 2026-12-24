import React from "react";

export type BadgeVariant =
  | "indigo"
  | "purple"
  | "blue"
  | "emerald"
  | "teal"
  | "amber"
  | "rose"
  | "slate";

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: "sm" | "md";
  className?: string;
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  indigo:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/80",
  purple:
    "bg-purple-50 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300 border-purple-200 dark:border-purple-800/80",
  blue:
    "bg-blue-50 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border-blue-200 dark:border-blue-800/80",
  emerald:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/80",
  teal:
    "bg-teal-50 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300 border-teal-200 dark:border-teal-800/80",
  amber:
    "bg-amber-50 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border-amber-200 dark:border-amber-800/80",
  rose:
    "bg-rose-50 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300 border-rose-200 dark:border-rose-800/80",
  slate:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
};

export function Badge({
  children,
  variant = "slate",
  size = "sm",
  className = "",
}: BadgeProps) {
  const sizeStyles =
    size === "sm"
      ? "px-2 py-0.5 text-[11px] leading-tight"
      : "px-2.5 py-1 text-xs leading-normal";

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border tracking-tight transition-colors ${sizeStyles} ${VARIANT_STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function getModelTypeVariant(modelType: string | null | undefined): BadgeVariant {
  if (!modelType) return "slate";
  const lower = modelType.toLowerCase();
  if (lower.includes("transformer") || lower.includes("bert") || lower.includes("language model")) return "purple";
  if (lower.includes("cnn") || lower.includes("convolutional")) return "indigo";
  if (lower.includes("mlp") || lower.includes("perceptron")) return "emerald";
  if (lower.includes("hybrid") || lower.includes("fusion")) return "teal";
  if (lower.includes("multiscale") || lower.includes("graph") || lower.includes("biophysical")) return "blue";
  return "blue";
}

export function getRoleVariant(role: string | null | undefined): BadgeVariant {
  if (role === "foundation_model") return "blue";
  if (role === "task_specific_predictor") return "slate";
  return "slate";
}

export function getDomainVariant(domain: string | null | undefined): BadgeVariant {
  if (domain === "protein_dna_binding") return "purple";
  if (domain === "dna_foundation") return "indigo";
  if (domain === "dna_tfbs_profile" || domain === "multimodal_genomic_tracks" || domain === "tf_binding_signal") return "blue";
  if (domain === "dna_tfbs_bin" || domain === "multitask_tfbs_classification") return "teal";
  if (domain === "binding_affinity" || domain === "binding_energy_coverage") return "amber";
  if (domain === "binding_specificity") return "emerald";
  return "slate";
}

export function getEvidenceStatusVariant(status: string | null | undefined): BadgeVariant {
  if (!status) return "slate";
  const s = status.toLowerCase();
  if (s === "reported") return "emerald";
  if (s === "derived" || s === "code-derived" || s === "calculated") return "blue";
  if (s === "variable" || s === "approximate" || s === "estimated") return "slate";
  if (s === "unverified") return "amber";
  return "slate";
}

export function getSourceVariant(source: string | null | undefined): BadgeVariant {
  if (!source) return "slate";
  const upper = source.toUpperCase();
  if (
    upper.includes("GEO") ||
    upper.includes("ENCODE") ||
    upper.includes("ZENODO") ||
    upper.includes("UCSC") ||
    upper.includes("JASPAR") ||
    upper.includes("NCBI") ||
    upper.includes("MAGICS") ||
    upper.includes("PDB")
  ) {
    return "blue";
  }
  if (upper.includes("REFERENCE")) return "slate";
  return "blue";
}
