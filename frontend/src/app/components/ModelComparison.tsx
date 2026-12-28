"use client";

import { useEffect, useMemo, useState } from "react";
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

interface ModelComparisonProps {
  models: ComputationalModelSummary[];
  onBackToModels?: () => void;
}

function summarizeLayerCount(specs: ArchitectureSpec[], kind: "cnn" | "transformer" | "mlp"): string {
  if (specs.length === 0) return "NR";
  if (kind === "cnn") {
    const cnnSpecs = specs.filter((s) => s.cnn_layers !== null);
    if (cnnSpecs.length === 0) return "NA";
    return cnnSpecs
      .map((s) => {
        if (s.component_type === "CNN" && s.cnn_layers !== null && s.dilated_conv_layers !== null) {
          const standard = Math.max(0, s.cnn_layers - s.dilated_conv_layers);
          return `${s.cnn_layers} backbone layers (${standard} standard + ${s.dilated_conv_layers} dilated)`;
        }
        const dilated = s.dilated_conv_layers ? ` (${s.dilated_conv_layers} dilated)` : "";
        const prefix = s.is_backbone_inherited ? "Inherited " : "Added ";
        return `${prefix}${s.cnn_layers}${dilated}`;
      })
      .join("; ");
  }
  if (kind === "transformer") {
    const tSpecs = specs.filter((s) => s.transformer_blocks !== null);
    if (tSpecs.length === 0) return "NA";
    return tSpecs
      .map((s) => {
        const prefix = s.is_backbone_inherited ? "Inherited " : "";
        return `${prefix}${s.transformer_blocks} blocks (${s.attention_heads ?? "NR"} heads, ${s.hidden_dim ?? "NR"}d)`;
      })
      .join("; ");
  }
  const mSpecs = specs.filter((s) => s.mlp_hidden_layers !== null);
  if (mSpecs.length === 0) return "NA";
  return mSpecs.map((s) => s.mlp_hidden_layers).join("; ");
}

export default function ModelComparison({ models, onBackToModels }: ModelComparisonProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>(() =>
    models.slice(0, 3).map((m) => m.id)
  );
  const [detailsById, setDetailsById] = useState<Record<number, ComputationalModel>>({});
  const [groups, setGroups] = useState<ComparisonGroupInfo[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>("");
  const [groupEvals, setGroupEvals] = useState<EvaluationResult[]>([]);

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

  const toggleModel = (id: number) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      return prev.length >= 4 ? [...prev.slice(1), id] : [...prev, id];
    });
  };

  const selectedModels = useMemo(
    () => selectedIds.map((id) => detailsById[id]).filter(Boolean),
    [selectedIds, detailsById]
  );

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
              Select Models to Compare (1–4)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Architecture specs note inherited vs newly added layers. Numerical
              performance is strictly isolated by compatible benchmark protocol.
            </p>
          </div>
          {loadingDetails && (
            <span className="text-[11px] font-mono text-blue-500">
              Loading specs...
            </span>
          )}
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
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
          Architecture &amp; Scope Comparison
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-3 font-semibold min-w-[160px]">
                  Attribute
                </th>
                {selectedModels.map((m) => (
                  <th
                    key={m.id}
                    className="py-2.5 px-3 font-bold text-slate-900 dark:text-white min-w-[190px]"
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
                <td className="py-2.5 px-3 font-semibold text-slate-500">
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
                <td className="py-2.5 px-3 font-semibold text-slate-500">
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
                <td className="py-2.5 px-3 font-semibold text-slate-500">
                  Prediction Domain
                </td>
                {selectedModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3">
                    <Badge variant={getDomainVariant(m.prediction_domain)}>
                      {formatPredictionDomain(m.prediction_domain)}
                    </Badge>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-500">
                  Input Modality
                </td>
                {selectedModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                    {m.input_type || "NR"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-500">
                  Pretrained Backbone
                </td>
                {selectedModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                    {m.backbone_name || "None (trained from scratch)"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-500">
                  CNN Layers
                </td>
                {selectedModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {summarizeLayerCount(m.architecture_specs || [], "cnn")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-500">
                  Transformer Blocks
                </td>
                {selectedModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {summarizeLayerCount(m.architecture_specs || [], "transformer")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-500">
                  MLP Hidden Layers
                </td>
                {selectedModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {summarizeLayerCount(m.architecture_specs || [], "mlp")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-500">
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
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-500">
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
                <td className="py-2.5 px-3 font-semibold text-slate-500">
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
                <td className="py-2.5 px-3 font-semibold text-slate-500">
                  Prediction Tasks
                </td>
                {selectedModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                    {(m.prediction_tasks || []).join("; ") || m.output_type || "NR"}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-600 dark:text-slate-300">Legend:</span>
          <span><code className="font-mono font-semibold">NA</code> Not Applicable</span>
          <span><code className="font-mono font-semibold">NR</code> Not Reported</span>
          <span><code className="font-mono font-semibold">Variable</code> Varies by TF / configuration</span>
          <span><code className="font-mono font-semibold">~</code> Approximate / Calculated</span>
        </div>
      </div>

      {/* Protocol-Stratified Performance Comparison */}
      <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Protocol-Stratified Evaluation Comparison
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Results are grouped by benchmark. Direct ranking requires equivalent
              preprocessing, negative sampling and test splits.
            </p>
          </div>
          <select
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          >
            {groups.map((g) => (
              <option key={g.comparison_group} value={g.comparison_group}>
                {formatComparisonGroup(g.comparison_group)} ({g.count})
              </option>
            ))}
          </select>
        </div>

        {compatibleEvalsForSelected.length === 0 ? (
          <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-xs text-blue-800 dark:text-blue-200">
            None of the currently selected models share verified evaluation
            records under{" "}
            <strong>{formatComparisonGroup(selectedGroup)}</strong>. Switch the
            protocol group above or select models evaluated on the same
            benchmark (e.g., <code>DNABERT</code> &amp; <code>DNABERT-2</code>{" "}
            on GUE, or <code>BERT-TFBS</code> &amp; <code>TFBS-Finder</code> on
            165 ENCODE datasets).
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
                        {ev.evaluation_split || "Split NR"}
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
      </div>
    </div>
  );
}
