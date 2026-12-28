"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";

export const METRIC_DEFINITIONS: Record<string, string> = {
  "ACC / MCC / PR-AUC / ROC-AUC":
    "Accuracy (proportion correct), Matthews Correlation Coefficient (-1 to 1), Precision-Recall AUC (0 to 1), and ROC-AUC (0 to 1).",
  auROC: "Area Under the Receiver Operating Characteristic Curve (threshold-independent binary discrimination; 0.5 random, 1.0 perfect).",
  AUROC: "Area Under the Receiver Operating Characteristic Curve (threshold-independent binary discrimination; 0.5 random, 1.0 perfect).",
  "ROC-AUC": "Area Under the Receiver Operating Characteristic Curve.",
  AUC: "Area Under the ROC Curve.",
  auPR: "Area Under the Precision-Recall Curve (sensitive to class imbalance; baseline equals positive class prevalence).",
  auPRC: "Area Under the Precision-Recall Curve (sensitive to class imbalance).",
  AUPR: "Area Under the Precision-Recall Curve.",
  AUPRC: "Area Under the Precision-Recall Curve (sensitive to class imbalance).",
  "PR-AUC": "Area Under the Precision-Recall Curve.",
  MCC: "Matthews Correlation Coefficient (-1 to +1; balanced binary classification metric accounting for all four confusion matrix quadrants).",
  F1: "Harmonic mean of precision and recall (2 * Precision * Recall / (Precision + Recall)).",
  "F1-score": "Harmonic mean of precision and recall.",
  Accuracy: "Proportion of correct predictions across all evaluated samples.",
  Precision: "Positive predictive value: TP / (TP + FP).",
  Recall: "True positive rate / sensitivity: TP / (TP + FN).",
  Sensitivity: "True positive rate: TP / (TP + FN).",
  Specificity: "True negative rate: TN / (TN + FP).",
  SD: "Standard deviation across cross-validation folds or independent runs.",
  Pearson: "Pearson correlation coefficient (r) between observed and predicted continuous counts or profiles.",
  "Pearson r": "Pearson linear correlation coefficient between observed and predicted continuous values.",
  "Cosine AP": "Average Precision computed from cosine similarity rankings in embedding retrieval.",
  Cosine: "Embedding similarity-based retrieval or classification metric.",
};

export const STATUS_DEFINITIONS: Record<string, string> = {
  Reported: "Explicitly reported in the original publication, supplementary materials, or official configuration.",
  Calculated: "Reproducibly computed from the official architecture specification or model source code.",
  Derived: "Derived from published equations, architecture dimensions, or official specifications.",
  Approximate: "Justified estimate based on published architecture details; exact value not explicitly stated.",
  Inherited: "Inherited unchanged from an upstream pretrained backbone model.",
  Variable: "Depends on target transcription factor, dataset, or selected model configuration.",
  NR: "Not Reported: not stated in the original publication, supplementary tables, or official repository, and not reliably derivable.",
  "Not Reported": "Not stated in the original publication, supplementary tables, or official repository, and not reliably derivable.",
  NA: "Not Applicable: this architectural component or parameter is not used by this model family.",
  "Not Applicable": "This architectural component or parameter is not used by this model family.",
  Unverified: "Not independently verified against an authoritative primary source.",
  Backbone: "Parameters belonging to the pretrained or base encoder module.",
  Total: "All parameters across backbone, downstream heads, and adapters.",
  Trainable: "Parameters updated by gradient descent during the specified training stage.",
  Frozen: "Parameters held fixed (requires_grad = False) during downstream training.",
};

export function getMetricTooltip(metricName: string): string | undefined {
  if (!metricName) return undefined;
  if (METRIC_DEFINITIONS[metricName]) return METRIC_DEFINITIONS[metricName];
  const lower = metricName.toLowerCase();
  const sortedEntries = Object.entries(METRIC_DEFINITIONS).sort(
    ([a], [b]) => b.length - a.length
  );
  for (const [k, v] of sortedEntries) {
    if (lower.includes(k.toLowerCase())) return v;
  }
  return undefined;
}

export function getStatusTooltip(value: string | null | undefined, customReason?: string): string | undefined {
  if (!value) return customReason;
  const trimmed = value.trim();
  const base =
    STATUS_DEFINITIONS[trimmed] ||
    (trimmed.startsWith("NR") ? STATUS_DEFINITIONS.NR : undefined) ||
    (trimmed.startsWith("NA") ? STATUS_DEFINITIONS.NA : undefined) ||
    (trimmed.startsWith("Variable") ? STATUS_DEFINITIONS.Variable : undefined);
  if (customReason && base) return `${base} ${customReason}`;
  return customReason || base;
}

export function splitParamDisplay(
  raw: string | null | undefined,
  fallback: "NA" | "NR"
): { short: string; detail?: string } {
  if (!raw || !raw.trim()) {
    return { short: fallback, detail: getStatusTooltip(fallback) };
  }
  const val = raw.trim();
  if (val === "NA" || val === "NR" || val === "Variable") {
    return { short: val, detail: getStatusTooltip(val) };
  }
  if (val.startsWith("NR (") || val.startsWith("NA (") || val.startsWith("Variable (")) {
    const tag = val.split(" ")[0];
    return { short: tag, detail: `${getStatusTooltip(tag)} ${val}` };
  }
  if (val.startsWith("~1.21B") || val.includes("ProtT5-XL-UniRef50")) {
    return { short: "~1.21B (frozen)", detail: val };
  }
  if (val.startsWith("0 (")) {
    return { short: "0 (frozen)", detail: val };
  }
  if (val.includes("Full FT") && val.includes("LoRA")) {
    return { short: "~117M+head / ~164K", detail: val };
  }
  const parenIdx = val.indexOf(" (");
  if (parenIdx > 0) {
    return { short: val.slice(0, parenIdx).trim(), detail: val };
  }
  return { short: val, detail: val.startsWith("~") ? `${STATUS_DEFINITIONS.Approximate} (${val})` : undefined };
}

interface InfoTooltipProps {
  label?: React.ReactNode;
  text?: string;
  className?: string;
  iconOnly?: boolean;
}

export function InfoTooltip({ label, text, className = "", iconOnly = false }: InfoTooltipProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placement: "top" | "bottom" }>({
    top: 0,
    left: 0,
    placement: "top",
  });
  const triggerRef = useRef<HTMLButtonElement>(null);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tooltipWidth = 272;
    const margin = 12;
    const left = Math.max(
      margin,
      Math.min(rect.left + rect.width / 2 - tooltipWidth / 2, window.innerWidth - tooltipWidth - margin)
    );
    const placeBottom = rect.top < 110;
    const top = placeBottom ? rect.bottom + 8 : rect.top - 8;
    setCoords({ top, left, placement: placeBottom ? "bottom" : "top" });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const handleScrollOrResize = () => setOpen(false);
    const handleDocClick = (e: MouseEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    document.addEventListener("mousedown", handleDocClick);
    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
      document.removeEventListener("mousedown", handleDocClick);
    };
  }, [open, updatePosition]);

  if (!text) {
    return <span className={className}>{label}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      {!iconOnly && label}
      <button
        ref={triggerRef}
        type="button"
        aria-label={typeof label === "string" ? `${label}: ${text}` : text}
        onMouseEnter={() => {
          updatePosition();
          setOpen(true);
        }}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => {
          updatePosition();
          setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        onClick={(e) => {
          e.stopPropagation();
          updatePosition();
          setOpen((prev) => !prev);
        }}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-colors cursor-pointer align-middle"
      >
        ⓘ
      </button>
      {open && (
        <span
          role="tooltip"
          style={{
            position: "fixed",
            top: coords.top,
            left: coords.left,
            width: 272,
            transform: coords.placement === "top" ? "translateY(-100%)" : "translateY(0)",
          }}
          className="z-50 pointer-events-none rounded-lg bg-slate-900 dark:bg-slate-800 text-slate-100 text-[11px] leading-relaxed px-3 py-2 shadow-lg border border-slate-700/80 whitespace-normal text-left font-normal"
        >
          {text}
        </span>
      )}
    </span>
  );
}
