"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  formatModelRole,
  formatModelTypeBadge,
  formatPredictionDomain,
  getModelTypeBadgeTooltip,
  getModels,
  getPapers,
  getPrimaryResourceMeta,
  getStats,
} from "../lib/api";
import { InfoTooltip } from "../components/Tooltip";
import {
  ComputationalModelSummary,
  DashboardStats,
  Paper,
} from "../types";
import { EmptyState, ErrorState, LoadingSkeleton } from "../components/UIState";
import {
  Badge,
  getDomainVariant,
  getModelTypeVariant,
  getRoleVariant,
} from "../components/Badge";
import { ExternalLink } from "../components/ExternalLink";
import ModelComparison from "../components/ModelComparison";

function ModelsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const typeParam = searchParams.get("type");
  const activeTab: "models" | "papers" | "compare" =
    tabParam === "papers" || tabParam === "compare" ? tabParam : "models";

  const handleTabChange = (tab: "models" | "papers" | "compare") => {
    if (tab === "models") {
      router.push("/models", { scroll: false });
    } else {
      router.push(`/models?tab=${tab}`, { scroll: false });
    }
  };

  const [models, setModels] = useState<ComputationalModelSummary[]>([]);
  const [papers, setPapers] = useState<Paper[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);
  const selectedType = typeParam ? typeParam : "ALL";
  const [selectedRole, setSelectedRole] = useState<string>("ALL");
  const [selectedDomain, setSelectedDomain] = useState<string>("ALL");
  const [selectedOrganism, setSelectedOrganism] = useState<string>("ALL");
  const [selectedModality, setSelectedModality] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const handleTypeChange = (type: string) => {
    setSelectedRole("ALL");
    setSelectedDomain("ALL");
    setSelectedOrganism("ALL");
    setSelectedModality("ALL");
    setSearchQuery("");
    if (type === "ALL") {
      router.push("/models", { scroll: false });
    } else {
      router.push(`/models?type=${encodeURIComponent(type)}`, { scroll: false });
    }
  };

  useEffect(() => {
    let ignore = false;

    async function fetchData() {
      try {
        const [modelsData, papersData, statsData] = await Promise.all([
          getModels({ limit: 50 }),
          getPapers({ limit: 50 }),
          getStats(),
        ]);
        if (!ignore) {
          setModels(modelsData);
          setPapers(papersData);
          setStats(statsData);
          setError(null);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (!ignore) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to load models and papers from the API.";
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

  const handleResetFilters = () => {
    if (typeParam) {
      router.push("/models", { scroll: false });
    }
    setSelectedRole("ALL");
    setSelectedDomain("ALL");
    setSelectedOrganism("ALL");
    setSelectedModality("ALL");
    setSearchQuery("");
  };

  const papersById = useMemo(() => {
    const map = new Map<number, Paper>();
    papers.forEach((p) => map.set(p.id, p));
    return map;
  }, [papers]);

  // Dynamic filter options derived from backend stats / loaded models
  const dynamicTypes = useMemo(() => {
    if (stats?.filters?.model_types?.length) {
      return ["ALL", ...stats.filters.model_types];
    }
    const s = new Set<string>();
    models.forEach((m) => m.model_type && s.add(m.model_type));
    return ["ALL", ...Array.from(s).sort()];
  }, [stats, models]);

  const dynamicRoles = useMemo(() => {
    if (stats?.filters?.model_roles?.length) return stats.filters.model_roles;
    const s = new Set<string>();
    models.forEach((m) => m.model_role && s.add(m.model_role));
    return Array.from(s).sort();
  }, [stats, models]);

  const dynamicDomains = useMemo(() => {
    if (stats?.filters?.prediction_domains?.length) {
      return stats.filters.prediction_domains;
    }
    const s = new Set<string>();
    models.forEach((m) => m.prediction_domain && s.add(m.prediction_domain));
    return Array.from(s).sort();
  }, [stats, models]);

  const dynamicOrganisms = useMemo(() => {
    if (stats?.filters?.organisms?.length) return stats.filters.organisms;
    const s = new Set<string>();
    models.forEach((m) => m.training_organism && s.add(m.training_organism));
    return Array.from(s).sort();
  }, [stats, models]);

  const dynamicModalities = useMemo(() => {
    const s = new Set<string>();
    models.forEach((m) => {
      const inp = (m.input_type || "").toLowerCase();
      if (inp.includes("protein")) s.add("Protein sequence");
      else if (inp.includes("multi-omic") || inp.includes("rna-seq"))
        s.add("Multi-omic features");
      else if (inp.includes("dna")) s.add("DNA sequence");
    });
    return Array.from(s);
  }, [models]);

  const filteredModels = useMemo(() => {
    return models.filter((m) => {
      const matchesType =
        selectedType === "ALL" ||
        (m.model_type &&
          m.model_type.toLowerCase() === selectedType.toLowerCase());

      const matchesRole =
        selectedRole === "ALL" || m.model_role === selectedRole;

      const matchesDomain =
        selectedDomain === "ALL" || m.prediction_domain === selectedDomain;

      const matchesOrganism =
        selectedOrganism === "ALL" ||
        [m.training_organism, m.study_organism, m.evaluation_organism]
          .filter(Boolean)
          .some((org) =>
            org!.toLowerCase().includes(selectedOrganism.toLowerCase())
          );

      const inp = (m.input_type || "").toLowerCase();
      const matchesModality =
        selectedModality === "ALL" ||
        (selectedModality === "Protein sequence" && inp.includes("protein")) ||
        (selectedModality === "Multi-omic features" &&
          (inp.includes("multi-omic") || inp.includes("rna-seq"))) ||
        (selectedModality === "DNA sequence" && inp.includes("dna"));

      const linkedPaper = m.paper_id ? papersById.get(m.paper_id) : null;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.architecture && m.architecture.toLowerCase().includes(q)) ||
        (m.tags && m.tags.toLowerCase().includes(q)) ||
        (m.backbone_name && m.backbone_name.toLowerCase().includes(q)) ||
        (linkedPaper && linkedPaper.title.toLowerCase().includes(q));

      return (
        matchesType &&
        matchesRole &&
        matchesDomain &&
        matchesOrganism &&
        matchesModality &&
        matchesSearch
      );
    });
  }, [
    models,
    papersById,
    selectedType,
    selectedRole,
    selectedDomain,
    selectedOrganism,
    selectedModality,
    searchQuery,
  ]);

  const filteredPapers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return papers;
    return papers.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.authors && p.authors.toLowerCase().includes(q)) ||
        (p.journal && p.journal.toLowerCase().includes(q)) ||
        (p.doi && p.doi.toLowerCase().includes(q)) ||
        (p.arxiv_id && p.arxiv_id.toLowerCase().includes(q))
    );
  }, [papers, searchQuery]);

  if (loading) {
    return <LoadingSkeleton count={4} />;
  }

  if (error) {
    return (
      <ErrorState
        title="Failed to Load Models & Papers"
        message={error}
        onRetry={handleRetry}
      />
    );
  }

  const hasActiveFilters =
    selectedType !== "ALL" ||
    selectedRole !== "ALL" ||
    selectedDomain !== "ALL" ||
    selectedOrganism !== "ALL" ||
    selectedModality !== "ALL" ||
    searchQuery !== "";

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Computational Models &amp; Scientific Literature
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Curated DNA foundation models, TFBS predictors, protein–DNA models,
            and primary publications
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start sm:self-auto border border-slate-200 dark:border-slate-700">
          <button
            onClick={() => handleTabChange("models")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === "models"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            Models ({models.length})
          </button>
          <button
            onClick={() => handleTabChange("papers")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === "papers"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            Publications ({papers.length})
          </button>
          <button
            onClick={() => handleTabChange("compare")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === "compare"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            Compare Models
          </button>
        </div>
      </div>

      {/* Filter Bar (Models & Papers tabs) */}
      {activeTab !== "compare" && (
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="relative">
            <input
              type="text"
              placeholder={
                activeTab === "models"
                  ? "Search models by name, paper title, backbone, architecture, or tags..."
                  : "Search publications by title, authors, journal, DOI, or arXiv..."
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
            <span className="absolute left-3 top-2.5 text-xs text-slate-400">
              🔍
            </span>
          </div>

          {activeTab === "models" && (
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Dynamic Architecture Type Filter */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-slate-500">
                  Architecture:
                </span>
                <div className="flex flex-wrap gap-1">
                  {dynamicTypes.map((type) => (
                    <button
                      key={type}
                      onClick={() => handleTypeChange(type)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        selectedType.toLowerCase() === type.toLowerCase()
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Role Filter */}
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Roles</option>
                {dynamicRoles.map((r) => (
                  <option key={r} value={r}>
                    {formatModelRole(r)}
                  </option>
                ))}
              </select>

              {/* Domain Filter */}
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Domains</option>
                {dynamicDomains.map((d) => (
                  <option key={d} value={d}>
                    {formatPredictionDomain(d)}
                  </option>
                ))}
              </select>

              {/* Modality Filter */}
              <select
                value={selectedModality}
                onChange={(e) => setSelectedModality(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Input Modalities</option>
                {dynamicModalities.map((mod) => (
                  <option key={mod} value={mod}>
                    {mod}
                  </option>
                ))}
              </select>

              {/* Dynamic Organism Filter */}
              <select
                value={selectedOrganism}
                onChange={(e) => setSelectedOrganism(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Organisms</option>
                {dynamicOrganisms.map((org) => (
                  <option key={org} value={org}>
                    {org}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: MODELS LIST */}
      {activeTab === "models" && (
        <>
          {filteredModels.length === 0 ? (
            <EmptyState
              icon="🧬"
              title="No matching models found"
              description="No computational models matched your active filters or search query."
              onReset={handleResetFilters}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredModels.map((model) => {
                const linkedPaper = model.paper_id
                  ? papersById.get(model.paper_id)
                  : null;
                const res = getPrimaryResourceMeta(model);

                return (
                  <div
                    key={model.id}
                    className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-blue-300 dark:hover:border-blue-800 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link
                              href={`/models/${model.id}`}
                              className="text-lg font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                            >
                              {model.name}
                            </Link>
                            {model.version &&
                              !model.version.startsWith("NR") &&
                              !model.version.startsWith("Not specified") &&
                              model.version !== "Not reported" && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                  {model.version}
                                </span>
                              )}
                          </div>
                          <div className="text-xs text-slate-500 italic mt-0.5">
                            Organism(s) &amp; Scope:{" "}
                            {model.study_organism ||
                              model.training_organism ||
                              "Not reported"}
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 max-w-[55%]">
                          <InfoTooltip
                            text={getModelTypeBadgeTooltip(model.model_type, model.model_key || model.name)}
                            label={
                              <Badge variant={getModelTypeVariant(model.model_type)} className="text-center">
                                {formatModelTypeBadge(model.model_type, model.model_key || model.name)}
                              </Badge>
                            }
                          />
                          <Badge variant={getRoleVariant(model.model_role)}>
                            {formatModelRole(model.model_role)}
                          </Badge>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {model.prediction_domain && (
                          <Badge
                            variant={getDomainVariant(model.prediction_domain)}
                          >
                            {formatPredictionDomain(model.prediction_domain)}
                          </Badge>
                        )}
                        {model.backbone_name &&
                          !model.backbone_name.startsWith("None") &&
                          !model.backbone_name.startsWith("Not applicable") && (
                            <Badge variant="slate">
                              Backbone: {model.backbone_name}
                            </Badge>
                          )}
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 mb-4 leading-relaxed">
                        {model.architecture || "Architecture details not reported."}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-100 dark:border-slate-800 text-xs mb-4">
                        <div>
                          <span className="font-semibold text-slate-500 text-[11px] block mb-0.5">
                            Input Modality:
                          </span>
                          <span className="text-slate-800 dark:text-slate-200 leading-relaxed whitespace-normal break-words block">
                            {model.input_type || "Not reported"}
                          </span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-500 text-[11px] block mb-0.5">
                            Output Signal:
                          </span>
                          <span className="text-slate-800 dark:text-slate-200 leading-relaxed whitespace-normal break-words block">
                            {model.output_type || "Not reported"}
                          </span>
                        </div>
                      </div>

                      {linkedPaper && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Paper:{" "}
                          </span>
                          <span className="italic">{linkedPaper.title}</span>{" "}
                          {linkedPaper.journal &&
                            `(${linkedPaper.journal} ${linkedPaper.year || ""})`}
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-3 flex-wrap">
                        {res ? (
                          <ExternalLink
                            href={res.href}
                            label={res.label}
                            prefix={res.kind === "project" ? "🌐" : "📦"}
                            color="slate"
                          />
                        ) : (
                          <span className="text-slate-400">No resource link</span>
                        )}
                        {model.zenodo_url &&
                          model.zenodo_url !== res?.href && (
                            <ExternalLink
                              href={model.zenodo_url}
                              label="Archived Software"
                              color="indigo"
                            />
                          )}
                      </div>

                      <Link
                        href={`/models/${model.id}`}
                        className="px-3.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900 font-semibold transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <span>View Details</span>
                        <span>&rarr;</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: PUBLICATIONS & PAPERS LIST */}
      {activeTab === "papers" && (
        <>
          {filteredPapers.length === 0 ? (
            <EmptyState
              icon="📚"
              title="No matching publications found"
              description="No peer-reviewed papers or preprints matched your search query."
              onReset={() => setSearchQuery("")}
              resetLabel="Clear Search"
            />
          ) : (
            <div className="space-y-4">
              {filteredPapers.map((paper) => {
                const isPreprint =
                  paper.publication_status?.toLowerCase() === "preprint" ||
                  (!paper.doi && !!paper.arxiv_id);

                return (
                  <div
                    key={paper.id}
                    className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-300 dark:hover:border-blue-800 transition-all"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 mb-2">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {paper.title}
                      </h3>
                      <div className="flex items-center gap-2 self-start">
                        <Badge variant={isPreprint ? "slate" : "emerald"}>
                          {paper.publication_status ||
                            (isPreprint ? "Preprint" : "Published")}
                        </Badge>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {paper.year || "Year N/A"}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-400 mb-1.5">
                      <span className="font-semibold">Authors:</span>{" "}
                      {(() => {
                        const raw = paper.authors || "Not reported";
                        const list = raw.split(",").map((s) => s.trim()).filter(Boolean);
                        if (list.length <= 5) return raw;
                        return (
                          <details className="inline">
                            <summary className="inline cursor-pointer text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400">
                              {list.slice(0, 4).join(", ")} (+{list.length - 4} more — View all authors)
                            </summary>
                            <span className="block mt-1 text-slate-600 dark:text-slate-400">
                              {raw}
                            </span>
                          </details>
                        );
                      })()}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                      <span className="font-semibold">Journal / Venue:</span>{" "}
                      <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                        {paper.journal || "Preprint"}
                      </span>
                    </p>

                    {paper.abstract && (
                      <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-100 dark:border-slate-800 mb-4 leading-relaxed">
                        {paper.abstract}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                      {paper.doi && (
                        <ExternalLink
                          href={`https://doi.org/${paper.doi}`}
                          label={paper.doi}
                          prefix="DOI"
                          variant="pill"
                          color="blue"
                        />
                      )}
                      {paper.pubmed_id && (
                        <ExternalLink
                          href={`https://pubmed.ncbi.nlm.nih.gov/${paper.pubmed_id}/`}
                          label={paper.pubmed_id}
                          prefix="PMID"
                          variant="pill"
                          color="emerald"
                        />
                      )}
                      {paper.arxiv_id && (
                        <ExternalLink
                          href={`https://arxiv.org/abs/${paper.arxiv_id}`}
                          label={paper.arxiv_id}
                          prefix="arXiv"
                          variant="pill"
                          color="indigo"
                        />
                      )}
                      {paper.url && (
                        <ExternalLink
                          href={paper.url}
                          label="Publisher Link"
                          className="ml-auto"
                          color="slate"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 3: MODEL COMPARISON */}
      {activeTab === "compare" && (
        <ModelComparison
          models={models}
          onBackToModels={() => handleTabChange("models")}
        />
      )}
    </div>
  );
}

export default function ModelsPage() {
  return (
    <Suspense fallback={<LoadingSkeleton type="cards" />}>
      <ModelsPageContent />
    </Suspense>
  );
}
