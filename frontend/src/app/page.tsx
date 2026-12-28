"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  formatModelRole,
  formatModelTypeBadge,
  formatPredictionDomain,
  getModels,
  getPrimaryResourceMeta,
  getStats,
} from "./lib/api";
import { ComputationalModelSummary, DashboardStats } from "./types";
import { ErrorState, LoadingSkeleton } from "./components/UIState";
import {
  Badge,
  getDomainVariant,
  getModelTypeVariant,
  getRoleVariant,
} from "./components/Badge";
import { ExternalLink } from "./components/ExternalLink";

function formatPct(count: number, total: number): string {
  if (!total) return "0";
  const raw = (count / total) * 100;
  return Number.isInteger(raw) ? String(raw) : raw.toFixed(1);
}

function getOverviewBackboneLabel(model: ComputationalModelSummary): string | null {
  if (
    model.model_role === "foundation_model" ||
    !model.backbone_name ||
    model.backbone_name.startsWith("None") ||
    model.backbone_name.startsWith("Not applicable")
  ) {
    return null;
  }
  if (model.backbone_name.startsWith("DNABERT-2")) return "DNABERT-2";
  if (model.backbone_name.startsWith("ProtT5-XL-UniRef50")) return "ProtT5-XL-UniRef50";
  if (model.backbone_name.startsWith("DNABERT (5-mer)")) return "DNABERT (5-mer)";
  return model.backbone_name.split(" (")[0].trim();
}

function classifyDatasetCategory(dataType: string): string {
  const dt = dataType.toLowerCase();
  if (dt.includes("reference genome")) return "Reference Genomes";
  if (dt.includes("protein")) return "Protein Sequence Datasets";
  if (dt.includes("multi-task genomic")) return "Genomic Sequence Benchmarks";
  if (
    dt.includes("epigenome") ||
    dt.includes("histone") ||
    dt.includes("atac-seq") ||
    dt.includes("ro-seq") ||
    dt.includes("multi-omic")
  ) {
    return "Integrated Genomic & Multi-omics";
  }
  return "TF Binding & Occupancy";
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [models, setModels] = useState<ComputationalModelSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  useEffect(() => {
    let ignore = false;

    async function fetchData() {
      try {
        const [statsData, modelsData] = await Promise.all([
          getStats(),
          getModels({ limit: 50 }),
        ]);
        if (!ignore) {
          setStats(statsData);
          setModels(modelsData);
          setError(null);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (!ignore) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to connect to the TF Data Explorer backend.";
          setError(message);
          setLoading(false);
        }
      }
    }

    fetchData();

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((prev) => prev + 1);
  };

  if (loading) {
    return <LoadingSkeleton type="dashboard" />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to Connect to API"
        message={error}
        onRetry={handleRetry}
      />
    );
  }

  const statCards = [
    {
      title: "Total Papers",
      value: stats?.total_papers ?? 0,
      icon: "📚",
      iconBg:
        "bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
      description: "Curated peer-reviewed articles & preprints",
      href: "/models?tab=papers",
      accent: "hover:border-blue-300 dark:hover:border-blue-800",
    },
    {
      title: "Computational Models",
      value: stats?.total_models ?? 0,
      icon: "🧬",
      iconBg:
        "bg-purple-500/10 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400",
      description: `${stats?.total_architecture_specs ?? 0} architecture specifications · ${stats?.total_evaluations ?? 0} evaluation records`,
      href: "/models",
      accent: "hover:border-purple-300 dark:hover:border-purple-800",
    },
    {
      title: "Curated TFs",
      value: stats?.total_tfs ?? 0,
      icon: "🔬",
      iconBg:
        "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
      description: "Transcription factors with linked UniProt records",
      href: "/tf-explorer",
      accent: "hover:border-emerald-300 dark:hover:border-emerald-800",
    },
    {
      title: "Genomic & Protein Datasets",
      value: stats?.total_datasets ?? 0,
      icon: "📁",
      iconBg:
        "bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
      description: "Genomic, epigenomic and protein sequence datasets",
      href: "/datasets",
      accent: "hover:border-blue-300 dark:hover:border-blue-800",
    },
  ];

  const roleEntries = Object.entries(stats?.model_role_breakdown || {});
  const domainEntries = Object.entries(stats?.prediction_domain_breakdown || {});

  return (
    <div className="space-y-8">
      {/* Welcome Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white p-6 sm:p-8 shadow-lg border border-slate-800">
        <div className="relative z-10 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/30 mb-3 backdrop-blur-xs">
            <span>🧬</span> Computational Genomics Knowledge Hub
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Transcription Factor Data & Model Explorer
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
            Explore DNA foundation models, transcription factor binding
            predictors and protein–DNA interaction models through curated
            architecture specifications, documented scientific evidence
            and protocol-specific benchmarks.
          </p>
        </div>
      </section>

      {/* 4 Summary Stat Cards */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Database Summary
          </h2>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Summary of curated genomic and protein–DNA models, publications and datasets.
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {statCards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className={`group p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${card.accent}`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${card.iconBg}`}
                >
                  {card.icon}
                </span>
                <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  {card.value}
                </span>
              </div>
              <div className="mt-4">
                <div className="text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors flex items-center justify-between">
                  <span>{card.title}</span>
                  <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                    &rarr;
                  </span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {card.description}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Category Breakdowns Grid (4 dynamic cards) */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Architecture Family Distribution */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center justify-between">
            <span>Architecture Families</span>
            <span className="text-[11px] font-medium text-slate-400">
              Models
            </span>
          </h3>
          <div className="space-y-3">
            {stats && Object.keys(stats.model_type_breakdown).length > 0 ? (
              Object.entries(stats.model_type_breakdown).map(
                ([type, count]) => {
                  const pct = formatPct(count, stats.total_models || 1);
                  return (
                    <Link
                      key={type}
                      href={`/models?type=${encodeURIComponent(type)}`}
                      className="block space-y-1 rounded-lg p-1.5 -mx-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors cursor-pointer group"
                    >
                      <div className="flex justify-between items-start gap-2 text-xs font-medium">
                        <span className="text-slate-700 dark:text-slate-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {type}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px] shrink-0 whitespace-nowrap">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 dark:bg-indigo-500 group-hover:bg-indigo-500 dark:group-hover:bg-indigo-400 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                    </Link>
                  );
                }
              )
            ) : (
              <p className="text-xs text-slate-500">No model types reported.</p>
            )}
          </div>
        </div>

        {/* Model Role & Prediction Domain Distribution */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center justify-between">
            <span>Roles &amp; Domains</span>
            <span className="text-[11px] font-medium text-slate-400">
              Scope
            </span>
          </h3>
          <div className="space-y-3">
            {roleEntries.map(([role, count]) => {
              const pct = formatPct(count, stats?.total_models || 1);
              return (
                <div key={role} className="space-y-1">
                  <div className="flex justify-between items-start gap-2 text-xs font-medium">
                    <span className="text-slate-700 dark:text-slate-300">
                      {formatModelRole(role)}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px] shrink-0 whitespace-nowrap">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
            {domainEntries.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
                {domainEntries.map(([dom, count]) => (
                  <Badge key={dom} variant={getDomainVariant(dom)}>
                    {formatPredictionDomain(dom)}: {count}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* TF Organisms */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center justify-between gap-2">
            <span>Organisms in the TF Directory</span>
            <span className="text-[11px] font-medium text-slate-400 shrink-0">
              Curated TFs
            </span>
          </h3>
          <div className="space-y-3">
            {stats && Object.keys(stats.organism_breakdown).length > 0 ? (
              Object.entries(stats.organism_breakdown).map(
                ([organism, count]) => {
                  const pct = formatPct(count, stats.total_tfs || 1);
                  return (
                    <div key={organism} className="space-y-1">
                      <div className="flex justify-between items-start gap-2 text-xs font-medium">
                        <span className="text-slate-700 dark:text-slate-300 italic">
                          {organism}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px] shrink-0 whitespace-nowrap">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-teal-600 dark:bg-teal-500 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                }
              )
            ) : (
              <p className="text-xs text-slate-500">No organisms reported.</p>
            )}
          </div>
        </div>

        {/* Dataset Categories (high-level mutually exclusive classification) */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center justify-between gap-2">
              <span className="whitespace-nowrap">Dataset Categories</span>
              <span className="text-[11px] font-medium text-slate-400 shrink-0">
                Primary Type
              </span>
            </h3>
            <div className="space-y-3">
              {stats && Object.keys(stats.data_type_breakdown).length > 0 ? (
                (() => {
                  const grouped: Record<string, { count: number; details: string[] }> = {};
                  Object.entries(stats.data_type_breakdown).forEach(([dt, cnt]) => {
                    const cat = classifyDatasetCategory(dt);
                    if (!grouped[cat]) grouped[cat] = { count: 0, details: [] };
                    grouped[cat].count += cnt;
                    grouped[cat].details.push(`${dt} (${cnt})`);
                  });
                  return Object.entries(grouped)
                    .sort((a, b) => b[1].count - a[1].count)
                    .map(([cat, info]) => {
                      const pct = formatPct(info.count, stats.total_datasets || 1);
                      return (
                        <div key={cat} className="space-y-1" title={info.details.join(" · ")}>
                          <div className="flex justify-between items-start gap-2 text-xs font-medium">
                            <span className="text-slate-700 dark:text-slate-300 min-w-0">
                              {cat}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px] shrink-0 whitespace-nowrap">
                              {info.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    });
                })()
              ) : (
                <p className="text-xs text-slate-500">No dataset categories reported.</p>
              )}
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>{stats?.total_datasets ?? 0} curated collections</span>
            <Link
              href="/datasets"
              className="font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
            >
              View all datasets &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* Curated Computational Models Table (all models) */}
      <section className="p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Curated Computational Models ({models.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              DNA foundation models, TF binding predictors, and protein–DNA
              binding frameworks
            </p>
          </div>
          <Link
            href="/models"
            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 inline-flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Explore &amp; Compare Models</span>
            <span>&rarr;</span>
          </Link>
        </div>

        {models.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-sm">
            No computational models loaded.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-3 font-semibold">Model</th>
                  <th className="py-3 px-3 font-semibold">Family</th>
                  <th className="py-3 px-3 font-semibold">Role &amp; Domain</th>
                  <th className="py-3 px-3 font-semibold">Primary Task</th>
                  <th className="py-3 px-3 font-semibold">Input Modality</th>
                  <th className="py-3 px-3 font-semibold">
                    Organism(s) &amp; Biological Scope
                  </th>
                  <th className="py-3 px-3 font-semibold text-right">
                    Official Resource
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {models.map((model) => {
                  const res = getPrimaryResourceMeta(model);
                  const primaryTask =
                    model.prediction_tasks && model.prediction_tasks.length > 0
                      ? model.prediction_tasks[0]
                      : model.output_type || "Not reported";
                  const organismLabel =
                    model.study_organism ||
                    model.training_organism ||
                    "Not reported";

                  return (
                    <tr
                      key={model.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
                    >
                      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        <Link
                          href={`/models/${model.id}`}
                          className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors inline-flex items-center gap-1"
                        >
                          <span>{model.name}</span>
                          <span className="text-xs text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                            &rarr;
                          </span>
                        </Link>
                        {getOverviewBackboneLabel(model) && (
                          <div className="text-[10px] font-normal text-slate-400 whitespace-normal">
                            Backbone: {getOverviewBackboneLabel(model)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant={getModelTypeVariant(model.model_type)}>
                          {formatModelTypeBadge(model.model_type, model.model_key || model.name)}
                        </Badge>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-col gap-1 items-start">
                          <Badge variant={getRoleVariant(model.model_role)}>
                            {formatModelRole(model.model_role)}
                          </Badge>
                          {model.prediction_domain && (
                            <Badge
                              variant={getDomainVariant(
                                model.prediction_domain
                              )}
                            >
                              {formatPredictionDomain(model.prediction_domain)}
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300 text-xs min-w-[180px] max-w-[240px] whitespace-normal break-words leading-relaxed align-top">
                        <span>{primaryTask}</span>
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300 text-xs min-w-[180px] max-w-[240px] whitespace-normal break-words leading-relaxed align-top">
                        <span>
                          {model.input_type || "Not reported"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300 text-xs italic min-w-[140px] max-w-[200px] whitespace-normal break-words leading-relaxed align-top">
                        {organismLabel}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        {res ? (
                          <ExternalLink
                            href={res.href}
                            label={res.label}
                            color="blue"
                          />
                        ) : (
                          <span className="text-xs text-slate-400">
                            Not reported
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
