"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  formatComparisonGroup,
  formatModelRole,
  formatModelTypeBadge,
  formatPredictionDomain,
  getComparisonGroups,
  getEvaluations,
  getModelById,
  getModelTypeBadgeTooltip,
} from "../lib/api";
import {
  ArchitectureSpec,
  ComparisonGroupInfo,
  ComputationalModel,
  ComputationalModelSummary,
  EvaluationResult,
} from "../types";
import {
  Badge,
  getDomainVariant,
  getModelTypeVariant,
  getRoleVariant,
} from "./Badge";
import { InfoTooltip, getMetricTooltip, splitParamDisplay } from "./Tooltip";
import { getMetricDirectionInfo, parseMetricEntries } from "../lib/evalMetrics";

interface ModelComparisonProps {
  models: ComputationalModelSummary[];
  onBackToModels?: () => void;
}

function summarizeLayerCount(
  specs: ArchitectureSpec[],
  kind: "cnn" | "transformer" | "mlp",
  modelKey?: string
): string {
  if (specs.length === 0) return "NR";
  const hasInheritedBackbone = specs.some((s) => s.is_backbone_inherited);
  if (kind === "cnn") {
    const cnnSpecs = specs.filter((s) => s.cnn_layers !== null);
    if (cnnSpecs.length === 0) return "NA";
    return cnnSpecs
      .map((s) => {
        if (modelKey === "deepbind" && s.cnn_layers === 1) {
          return "1 convolutional motif-detection layer";
        }
        if (s.component_type === "CNN" && s.cnn_layers !== null && s.dilated_conv_layers !== null) {
          const standard = Math.max(0, s.cnn_layers - s.dilated_conv_layers);
          return `${s.cnn_layers} backbone layers (${standard} standard + ${s.dilated_conv_layers} dilated)`;
        }
        const dilated = s.dilated_conv_layers ? ` (${s.dilated_conv_layers} dilated)` : "";
        const prefix = s.is_backbone_inherited
          ? "Inherited "
          : hasInheritedBackbone
          ? "Added "
          : "";
        return `${prefix}${s.cnn_layers}${dilated}`;
      })
      .join("; ");
  }
  if (kind === "transformer") {
    const tSpecs = specs.filter((s) => s.transformer_blocks !== null);
    if (tSpecs.length === 0) return "NA";
    return tSpecs
      .map((s) => {
        if (modelKey === "epixformer") {
          return "1 self-attention encoder block + 1 cross-attention decoder block";
        }
        const prefix = s.is_backbone_inherited ? "Inherited " : "";
        const blockWord = s.transformer_blocks === 1 ? "block" : "blocks";
        const headWord = s.attention_heads === 1 ? "head" : "heads";
        return `${prefix}${s.transformer_blocks} ${blockWord} (${s.attention_heads ?? "NR"} ${headWord}, ${s.hidden_dim ?? "NR"}d)`;
      })
      .join("; ");
  }
  const mSpecs = specs.filter((s) => s.mlp_hidden_layers !== null);
  if (mSpecs.length === 0) return "NA";
  return mSpecs.map((s) => s.mlp_hidden_layers).join("; ");
}

function getTransformerTooltip(specs: ArchitectureSpec[], modelKey?: string): string | undefined {
  if (modelKey !== "epixformer") return undefined;
  const t = specs.find((s) => s.transformer_blocks !== null);
  if (!t) return undefined;
  const headWord = t.attention_heads === 1 ? "head" : "heads";
  return `${t.attention_heads ?? "NR"} attention ${headWord}, ${t.hidden_dim ?? "NR"}d embedding/key dim, ${t.ffn_dim ?? "NR"}d FFN (Peng et al. 2026, Table S1).`;
}

function formatConciseCell(text: string, maxLen = 58): { short: string; full?: string } {
  if (!text || text.length <= maxLen) return { short: text };
  const parenIdx = text.indexOf(" (");
  if (parenIdx > 10 && parenIdx <= maxLen) {
    return { short: text.slice(0, parenIdx) + "…", full: text };
  }
  const semiIdx = text.indexOf(";");
  if (semiIdx > 10 && semiIdx <= maxLen) {
    return { short: text.slice(0, semiIdx) + "…", full: text };
  }
  const cut = text.lastIndexOf(" ", maxLen - 1);
  const short = (cut > 15 ? text.slice(0, cut) : text.slice(0, maxLen - 1)) + "…";
  return { short, full: text };
}

export default function ModelComparison({ models, onBackToModels }: ModelComparisonProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>(() =>
    models.slice(0, 3).map((m) => m.id)
  );
  const [detailsById, setDetailsById] = useState<Record<number, ComputationalModel>>({});
  const [groups, setGroups] = useState<ComparisonGroupInfo[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>("");
  const [groupEvals, setGroupEvals] = useState<EvaluationResult[]>([]);
  const [allEvals, setAllEvals] = useState<EvaluationResult[]>([]);
  const [evalViewMode, setEvalViewMode] = useState<"protocol" | "overview">("protocol");
  const [protocolDisplay, setProtocolDisplay] = useState<"table" | "chart">("table");
  const [selectedMetric, setSelectedMetric] = useState<string>("");
  const [overviewModelFilter, setOverviewModelFilter] = useState<number | "ALL">("ALL");
  const [hideNARows, setHideNARows] = useState<boolean>(false);
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = tableScrollRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  const scrollTableBy = (delta: number) => {
    tableScrollRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  const loadingDetails = selectedIds.some((id) => !detailsById[id]);

  useEffect(() => {
    getComparisonGroups()
      .then((g) => {
        setGroups(g);
        if (g.length > 0 && !selectedGroup) {
          setSelectedGroup(g[0].comparison_group);
        }
      })
      .catch(() => {});
  }, [selectedGroup]);

  useEffect(() => {
    const missing = selectedIds.filter((id) => !detailsById[id]);
    if (missing.length === 0) return;
    let ignore = false;
    Promise.all(missing.map((id) => getModelById(id)))
      .then((fetched) => {
        if (!ignore) {
          setDetailsById((prev) => {
            const next = { ...prev };
            fetched.forEach((m) => {
              next[m.id] = m;
            });
            return next;
          });
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [selectedIds, detailsById]);

  useEffect(() => {
    if (!selectedGroup) return;
    let ignore = false;
    getEvaluations({ comparison_group: selectedGroup, limit: 100 })
      .then((rows) => {
        if (!ignore) setGroupEvals(rows);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [selectedGroup]);

  useEffect(() => {
    let ignore = false;
    getEvaluations({ limit: 200 })
      .then((rows) => {
        if (!ignore) setAllEvals(rows);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  const toggleModel = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllModels = () => {
    setSelectedIds(models.map((m) => m.id));
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  const selectedModels = useMemo(
    () => selectedIds.map((id) => detailsById[id]).filter(Boolean),
    [selectedIds, detailsById]
  );

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, [selectedModels.length, updateScrollButtons]);

  const hasProteinSide = selectedModels.some(
    (m) => m.prediction_domain === "protein_dna_binding"
  );
  const hasDnaSide = selectedModels.some(
    (m) => m.prediction_domain !== "protein_dna_binding"
  );

  const compatibleEvalsForSelected = useMemo(
    () => groupEvals.filter((e) => selectedIds.includes(e.model_id)),
    [groupEvals, selectedIds]
  );

  const availableProtocolMetrics = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    groupEvals.forEach((ev) => {
      parseMetricEntries(ev).forEach((entry) => {
        if (!seen.has(entry.metricLabel)) {
          seen.add(entry.metricLabel);
          list.push(entry.metricLabel);
        }
      });
    });
    return list;
  }, [groupEvals]);

  const activeMetric = availableProtocolMetrics.includes(selectedMetric)
    ? selectedMetric
    : availableProtocolMetrics[0] || "";

  const chartEntries = useMemo(() => {
    if (!activeMetric) return [];
    const items: {
      evalId: number;
      modelName: string;
      variant: string;
      resultType: string;
      value: number;
      displayValue: string;
      unit: string;
      range: string;
      direction: "higher" | "lower" | "neutral";
      directionLabel: string;
      dataset: string;
      split: string;
      source: string;
    }[] = [];
    compatibleEvalsForSelected.forEach((ev) => {
      const match = parseMetricEntries(ev).find((p) => p.metricLabel === activeMetric);
      if (match && match.numericValue !== null) {
        items.push({
          evalId: ev.id,
          modelName: models.find((m) => m.id === ev.model_id)?.name || `Model #${ev.model_id}`,
          variant: ev.model_variant,
          resultType: ev.result_type,
          value: match.numericValue,
          displayValue: match.displayValue,
          unit: match.unit,
          range: match.range,
          direction: match.direction,
          directionLabel: match.directionLabel,
          dataset: ev.evaluation_dataset,
          split: ev.evaluation_split || ev.cross_validation || "Not reported",
          source: ev.source_reference || "Not reported",
        });
      }
    });
    return items;
  }, [activeMetric, compatibleEvalsForSelected, models]);

  const notEvaluatedInProtocol = useMemo(() => {
    const evalModelIds = new Set(compatibleEvalsForSelected.map((e) => e.model_id));
    return selectedModels.filter((m) => !evalModelIds.has(m.id));
  }, [compatibleEvalsForSelected, selectedModels]);

  const overviewEvalsForSelected = useMemo(() => {
    return allEvals.filter(
      (e) =>
        selectedIds.includes(e.model_id) &&
        (overviewModelFilter === "ALL" || e.model_id === overviewModelFilter)
    );
  }, [allEvals, selectedIds, overviewModelFilter]);

  const allCnnNA =
    selectedModels.length > 0 &&
    selectedModels.every((m) => summarizeLayerCount(m.architecture_specs || [], "cnn") === "NA");
  const allTransformerNA =
    selectedModels.length > 0 &&
    selectedModels.every((m) => summarizeLayerCount(m.architecture_specs || [], "transformer") === "NA");
  const allMlpNA =
    selectedModels.length > 0 &&
    selectedModels.every((m) => summarizeLayerCount(m.architecture_specs || [], "mlp") === "NA");
  const allBackboneParamNA =
    selectedModels.length > 0 &&
    selectedModels.every((m) => splitParamDisplay(m.backbone_parameters, "NA").short === "NA");

  const modelNameMap = useMemo(() => {
    const map = new Map<number, string>();
    models.forEach((m) => map.set(m.id, m.name));
    return map;
  }, [models]);

  return (
    <div className="space-y-6">
      <div>
        {onBackToModels ? (
          <button
            type="button"
            onClick={onBackToModels}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            <span>&larr;</span> Back to Models
          </button>
        ) : (
          <Link
            href="/models"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors"
          >
            <span>&larr;</span> Back to Models
          </Link>
        )}
      </div>

      {/* Model Selector */}
      <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Select Models to Compare ({selectedIds.length} of {models.length} selected)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Architecture specs note inherited vs newly added layers. Numerical
              performance is strictly isolated by compatible benchmark protocol.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {loadingDetails && (
              <span className="text-[11px] font-mono text-blue-500">
                Loading specs...
              </span>
            )}
            <button
              type="button"
              onClick={selectAllModels}
              disabled={selectedIds.length === models.length}
              className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              Select All ({models.length})
            </button>
            <button
              type="button"
              onClick={clearSelection}
              disabled={selectedIds.length === 0}
              className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              Clear Selection
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {models.map((m) => {
            const active = selectedIds.includes(m.id);
            return (
              <button
                key={m.id}
                onClick={() => toggleModel(m.id)}
                title={getModelTypeBadgeTooltip(m.model_type, m.model_key || m.name)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400"
                }`}
              >
                <span>{m.name}</span>
                <span className="text-[10px] opacity-80">
                  ({formatModelTypeBadge(m.model_type, m.model_key || m.name)})
                </span>
              </button>
            );
          })}
        </div>

        {hasProteinSide && hasDnaSide && (
          <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs text-blue-800 dark:text-blue-200">
            <strong>Domain Boundary Notice:</strong> TransBind predicts{" "}
            <em>protein-side</em> DNA-binding proteins and residues (DBP/DBR),
            whereas DNA-side models predict genomic TFBS or sequence
            representations. Numerical benchmarks cannot be ranked across these
            domains.
          </div>
        )}
      </div>

      {/* Structural & Architecture Comparison Table */}
      <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Architecture &amp; Scope Comparison ({selectedModels.length}{" "}
            {selectedModels.length === 1 ? "model" : "models"} selected)
          </h3>
          {selectedModels.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hideNARows}
                  onChange={(e) => setHideNARows(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Hide rows not applicable to any selected model
              </label>
              <button
                type="button"
                onClick={() => scrollTableBy(-320)}
                disabled={!canScrollLeft}
                aria-label="Scroll comparison table left"
                className="px-2.5 py-1 rounded-md text-xs font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                &larr;
              </button>
              <button
                type="button"
                onClick={() => scrollTableBy(320)}
                disabled={!canScrollRight}
                aria-label="Scroll comparison table right"
                className="px-2.5 py-1 rounded-md text-xs font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                &rarr;
              </button>
            </div>
          )}
        </div>
        {selectedModels.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
            Select one or more models above to compare architectures and evaluation protocols.
          </p>
        ) : (
        <div
          ref={tableScrollRef}
          onScroll={updateScrollButtons}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              scrollTableBy(240);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              scrollTableBy(-240);
            }
          }}
          aria-label="Horizontally scrollable architecture comparison table"
          className="w-full max-w-full overflow-x-auto overflow-y-auto max-h-[70vh] scroll-smooth touch-pan-x pb-2 border border-slate-200 dark:border-slate-800 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          style={{ scrollbarGutter: "stable" }}
        >
          <table className="w-max min-w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-20 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="sticky left-0 z-30 bg-slate-50 dark:bg-slate-800 py-2.5 px-3 font-semibold min-w-[155px] w-[155px] border-r border-slate-200 dark:border-slate-700">
                  Attribute
                </th>
                {selectedModels.map((m) => (
                  <th
                    key={m.id}
                    className="py-2.5 px-3 font-bold text-slate-900 dark:text-white min-w-[220px] w-[220px]"
                  >
                    <Link
                      href={`/models/${m.id}`}
                      className="hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      {m.name} &rarr;
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              <tr>
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 py-2.5 px-3 font-semibold text-slate-500">
                  Architecture Family
                </td>
                {selectedModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3">
                    <InfoTooltip
                      text={getModelTypeBadgeTooltip(m.model_type, m.model_key || m.name)}
                      label={
                        <Badge variant={getModelTypeVariant(m.model_type)}>
                          {formatModelTypeBadge(m.model_type, m.model_key || m.name)}
                        </Badge>
                      }
                    />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 py-2.5 px-3 font-semibold text-slate-500">
                  Model Role
                </td>
                {selectedModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3">
                    <Badge variant={getRoleVariant(m.model_role)}>
                      {formatModelRole(m.model_role)}
                    </Badge>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 py-2.5 px-3 font-semibold text-slate-500">
                  Prediction Domain
                </td>
                {selectedModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3">
                    {m.model_key === "deepbind" || m.name === "DeepBind" ? (
                      <InfoTooltip
                        text="DeepBind predicts DNA- and RNA-binding sequence specificity through assay-specific binding scores. Binary TFBS classification represents the curated ENCODE evaluation context, not its entire capability."
                        label={
                          <Badge variant={getDomainVariant(m.prediction_domain)}>
                            {formatPredictionDomain(m.prediction_domain)}
                          </Badge>
                        }
                      />
                    ) : (
                      <Badge variant={getDomainVariant(m.prediction_domain)}>
                        {formatPredictionDomain(m.prediction_domain)}
                      </Badge>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 py-2.5 px-3 font-semibold text-slate-500">
                  Input Modality
                </td>
                {selectedModels.map((m) => {
                  const c = formatConciseCell(m.input_type || "NR");
                  return (
                    <td key={m.id} className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                      <InfoTooltip label={c.short} text={c.full} />
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 py-2.5 px-3 font-semibold text-slate-500">
                  Pretrained Backbone
                </td>
                {selectedModels.map((m) => {
                  const c = formatConciseCell(m.backbone_name || "None (trained from scratch)");
                  return (
                    <td key={m.id} className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                      <InfoTooltip label={c.short} text={c.full} />
                    </td>
                  );
                })}
              </tr>
              {!(hideNARows && allCnnNA) && (
              <tr>
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 py-2.5 px-3 font-semibold text-slate-500">
                  CNN Layers
                </td>
                {selectedModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {summarizeLayerCount(m.architecture_specs || [], "cnn", m.model_key || m.name.toLowerCase())}
                  </td>
                ))}
              </tr>
              )}
              {!(hideNARows && allTransformerNA) && (
              <tr>
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 py-2.5 px-3 font-semibold text-slate-500">
                  Transformer Blocks
                </td>
                {selectedModels.map((m) => {
                  const mk = m.model_key || m.name.toLowerCase();
                  const val = summarizeLayerCount(m.architecture_specs || [], "transformer", mk);
                  const tip = getTransformerTooltip(m.architecture_specs || [], mk);
                  return (
                    <td key={m.id} className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      <InfoTooltip label={val} text={tip} />
                    </td>
                  );
                })}
              </tr>
              )}
              {!(hideNARows && allMlpNA) && (
              <tr>
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 py-2.5 px-3 font-semibold text-slate-500">
                  <InfoTooltip
                    label="MLP / Hidden Dense Layers"
                    text="Counts standalone MLP predictors and hidden fully connected (dense) layers in prediction heads. Excludes Transformer-internal feed-forward (FFN) sublayers and final output layers."
                  />
                </td>
                {selectedModels.map((m) => {
                  const raw = summarizeLayerCount(m.architecture_specs || [], "mlp", m.model_key || m.name.toLowerCase());
                  const c = formatConciseCell(raw);
                  return (
                    <td key={m.id} className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      <InfoTooltip label={c.short} text={c.full} />
                    </td>
                  );
                })}
              </tr>
              )}
              {!(hideNARows && allBackboneParamNA) && (
              <tr>
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 py-2.5 px-3 font-semibold text-slate-500">
                  Backbone Parameters
                </td>
                {selectedModels.map((m) => {
                  const p = splitParamDisplay(m.backbone_parameters, "NA");
                  return (
                    <td key={m.id} className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      <InfoTooltip label={p.short} text={p.detail} />
                    </td>
                  );
                })}
              </tr>
              )}
              <tr>
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 py-2.5 px-3 font-semibold text-slate-500">
                  Total Parameters
                </td>
                {selectedModels.map((m) => {
                  const p = splitParamDisplay(m.num_parameters, "NR");
                  return (
                    <td key={m.id} className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      <InfoTooltip label={p.short} text={p.detail} />
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 py-2.5 px-3 font-semibold text-slate-500">
                  Trainable Parameters
                </td>
                {selectedModels.map((m) => {
                  const p = splitParamDisplay(m.trainable_parameters, "NR");
                  return (
                    <td key={m.id} className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                      <InfoTooltip label={p.short} text={p.detail} />
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 py-2.5 px-3 font-semibold text-slate-500">
                  Prediction Tasks
                </td>
                {selectedModels.map((m) => {
                  const raw = (m.prediction_tasks || []).join("; ") || m.output_type || "NR";
                  const c = formatConciseCell(raw);
                  return (
                    <td key={m.id} className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                      <InfoTooltip label={c.short} text={c.full} />
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-600 dark:text-slate-300">Legend:</span>
          <span><code className="font-mono font-semibold">NA</code>: Not Applicable</span>
          <span><code className="font-mono font-semibold">NR</code>: Not Reported</span>
          <span><code className="font-mono font-semibold">Variable</code>: Varies by TF or configuration</span>
          <span><code className="font-mono font-semibold">Approximate</code>: Estimated numerical value</span>
          <span><code className="font-mono font-semibold">Calculated</code>: Derived using a reproducible calculation</span>
          <span><code className="font-mono font-semibold">Unverified</code>: Insufficient evidence for confirmation</span>
        </div>
      </div>

      {/* B. Evaluation Metrics & Performance Comparison */}
      <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Evaluation Metrics &amp; Performance Comparison
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {evalViewMode === "protocol"
                ? "Protocol-Specific Performance Comparison: direct ranking is restricted to equivalent benchmarks, preprocessing, and splits."
                : "Reported Metrics Overview: all published metrics for selected models with experimental context (not cross-benchmark ranked)."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setEvalViewMode("protocol")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                  evalViewMode === "protocol"
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                Protocol-Specific Comparison
              </button>
              <button
                type="button"
                onClick={() => setEvalViewMode("overview")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                  evalViewMode === "overview"
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                Reported Metrics Overview ({overviewEvalsForSelected.length})
              </button>
            </div>
          </div>
        </div>

        {evalViewMode === "overview" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Showing {overviewEvalsForSelected.length} verified evaluation records across {selectedModels.length} selected model(s).
              </span>
              <select
                value={overviewModelFilter === "ALL" ? "ALL" : String(overviewModelFilter)}
                onChange={(e) => setOverviewModelFilter(e.target.value === "ALL" ? "ALL" : Number(e.target.value))}
                aria-label="Filter reported metrics by model"
                className="px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Selected Models</option>
                {selectedModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            {overviewEvalsForSelected.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">Select one or more models above to inspect reported evaluation metrics.</p>
            ) : (
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Model &amp; Variant</th>
                      <th className="py-2.5 px-3 font-semibold">Metric &amp; Direction</th>
                      <th className="py-2.5 px-3 font-semibold">Value (Unit / Range)</th>
                      <th className="py-2.5 px-3 font-semibold">Dataset &amp; Biological Context</th>
                      <th className="py-2.5 px-3 font-semibold">Split &amp; Aggregation</th>
                      <th className="py-2.5 px-3 font-semibold">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {overviewEvalsForSelected.map((ev) => {
                      const dirInfo = getMetricDirectionInfo(ev.metric_name);
                      return (
                        <tr key={ev.id}>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {modelNameMap.get(ev.model_id) || `Model #${ev.model_id}`}
                            </div>
                            <div className="text-[11px] text-slate-600 dark:text-slate-300">{ev.model_variant}</div>
                            <span className="text-[10px] text-slate-400">{ev.result_type}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">
                              <InfoTooltip label={ev.metric_name} text={getMetricTooltip(ev.metric_name)} />
                            </div>
                            <span className={`inline-block mt-0.5 text-[10px] font-medium ${dirInfo.direction === "lower" ? "text-amber-600 dark:text-amber-400" : dirInfo.direction === "higher" ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"}`}>
                              {dirInfo.directionLabel}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {ev.metric_value}
                            <div className="font-sans font-normal text-[10px] text-slate-400">
                              {ev.metric_unit || dirInfo.range}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                            <div>{ev.evaluation_dataset}</div>
                            <div className="text-[10px] text-slate-400">
                              {[ev.organism, ev.tf_name, ev.cell_type].filter(Boolean).join(" • ")}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                            {ev.experimental_conditions ? (
                              <InfoTooltip
                                label={ev.evaluation_split || ev.cross_validation || "Split NR"}
                                text={ev.experimental_conditions}
                              />
                            ) : (
                              ev.evaluation_split || ev.cross_validation || "Split NR"
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-slate-500">{ev.source_reference}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedGroup}
                  onChange={(e) => setSelectedGroup(e.target.value)}
                  aria-label="Select benchmark protocol"
                  className="px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                >
                  {groups.map((g) => (
                    <option key={g.comparison_group} value={g.comparison_group}>
                      {formatComparisonGroup(g.comparison_group)} ({g.count})
                    </option>
                  ))}
                </select>
                {availableProtocolMetrics.length > 0 && (
                  <select
                    value={activeMetric}
                    onChange={(e) => setSelectedMetric(e.target.value)}
                    aria-label="Select evaluation metric"
                    className="px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  >
                    {availableProtocolMetrics.map((mName) => (
                      <option key={mName} value={mName}>
                        Metric: {mName}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setProtocolDisplay("table")}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                    protocolDisplay === "table"
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  Table View
                </button>
                <button
                  type="button"
                  onClick={() => setProtocolDisplay("chart")}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                    protocolDisplay === "chart"
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  Bar Chart
                </button>
              </div>
            </div>

            {compatibleEvalsForSelected.length === 0 ? (
              <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-xs text-blue-800 dark:text-blue-200">
                None of the currently selected models share verified evaluation records under{" "}
                <strong>{formatComparisonGroup(selectedGroup)}</strong>. Switch the protocol group above or select models evaluated on the same benchmark (e.g., <code>DNABERT</code> &amp; <code>DNABERT-2</code> on GUE, or <code>BERT-TFBS</code> &amp; <code>TFBS-Finder</code> on 165 ENCODE datasets).
              </div>
            ) : protocolDisplay === "chart" ? (
              <div className="space-y-3 p-4 rounded-lg bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <InfoTooltip label={activeMetric} text={getMetricTooltip(activeMetric)} />
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      {getMetricDirectionInfo(activeMetric).directionLabel}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Range: {getMetricDirectionInfo(activeMetric).range}
                  </span>
                </div>
                {chartEntries.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Selected metric values are non-scalar ranges/counts and are shown in Table View.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {(() => {
                      const maxVal = Math.max(...chartEntries.map((c) => Math.abs(c.value)), 1);
                      const scaleMax = maxVal <= 1.0 ? 1.0 : maxVal <= 100 ? 100 : maxVal * 1.1;
                      return chartEntries.map((item) => {
                        const pct = Math.max(2, Math.min(100, (Math.abs(item.value) / scaleMax) * 100));
                        return (
                          <div key={item.evalId} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-medium text-slate-800 dark:text-slate-200 truncate" title={`${item.modelName} — ${item.variant} (${item.source})`}>
                                <strong>{item.modelName}</strong> · {item.variant}
                              </span>
                              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                                {item.displayValue} <span className="font-sans font-normal text-[10px] text-slate-400">({item.unit})</span>
                              </span>
                            </div>
                            <div className="h-3 w-full bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden" title={`${item.dataset} | ${item.split} | ${item.source}`}>
                              <div
                                className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Model</th>
                      <th className="py-2.5 px-3 font-semibold">Variant / Type</th>
                      <th className="py-2.5 px-3 font-semibold">Metric</th>
                      <th className="py-2.5 px-3 font-semibold">Value (Scale)</th>
                      <th className="py-2.5 px-3 font-semibold">Dataset &amp; Split</th>
                      <th className="py-2.5 px-3 font-semibold">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {compatibleEvalsForSelected.map((ev) => (
                      <tr key={ev.id}>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                          {modelNameMap.get(ev.model_id) || `Model #${ev.model_id}`}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-slate-800 dark:text-slate-200">
                            {ev.model_variant}
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {ev.result_type}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-700 dark:text-slate-300">
                          <InfoTooltip label={ev.metric_name} text={getMetricTooltip(ev.metric_name)} />
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {ev.metric_value}
                          {ev.metric_unit && (
                            <span className="font-normal text-[10px] text-slate-400 ml-1">
                              ({ev.metric_unit})
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                          <div>{ev.evaluation_dataset}</div>
                          <div className="text-[10px] text-slate-400">
                            {ev.experimental_conditions ? (
                              <InfoTooltip
                                label={ev.evaluation_split || "Split NR"}
                                text={ev.experimental_conditions}
                              />
                            ) : (
                              ev.evaluation_split || "Split NR"
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-slate-500">
                          {ev.source_reference}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {notEvaluatedInProtocol.length > 0 && compatibleEvalsForSelected.length > 0 && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="font-semibold">Not evaluated under the selected protocol:</span>{" "}
                {notEvaluatedInProtocol.map((m) => m.name).join(", ")}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
