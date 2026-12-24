"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { getTFs, getModels, getModelById } from "../lib/api";
import { TranscriptionFactor, ComputationalModel } from "../types";
import { LoadingSkeleton, ErrorState, EmptyState } from "../components/UIState";
import { Badge } from "../components/Badge";
import { ExternalLink } from "../components/ExternalLink";

export default function TFExplorerPage() {
  const [tfs, setTfs] = useState<TranscriptionFactor[]>([]);
  const [modelsWithTfs, setModelsWithTfs] = useState<ComputationalModel[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedOrganism, setSelectedOrganism] = useState<string>("ALL");
  const [selectedFamily, setSelectedFamily] = useState<string>("ALL");
  const [expandedTfId, setExpandedTfId] = useState<number | null>(null);

  useEffect(() => {
    let ignore = false;

    async function fetchData() {
      try {
        const [tfsData, modelsSummaries] = await Promise.all([
          getTFs(),
          getModels(),
        ]);

        // Fetch model details to obtain many-to-many TF associations
        const detailedModels = await Promise.all(
          modelsSummaries.map((m) => getModelById(m.id).catch(() => null))
        );

        if (!ignore) {
          setTfs(tfsData);
          setModelsWithTfs(
            detailedModels.filter((m): m is ComputationalModel => m !== null)
          );
          setError(null);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (!ignore) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to load transcription factors from the API.";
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
    setSelectedOrganism("ALL");
    setSelectedFamily("ALL");
    setSearchQuery("");
  };

  // Build mapping from TF ID to associated computational models
  const tfToModelsMap = useMemo(() => {
    const map = new Map<number, { id: number; name: string }[]>();

    modelsWithTfs.forEach((model) => {
      model.transcription_factors?.forEach((tf) => {
        const existing = map.get(tf.id) || [];
        if (!existing.some((m) => m.id === model.id)) {
          existing.push({ id: model.id, name: model.name });
        }
        map.set(tf.id, existing);
      });
    });

    return map;
  }, [modelsWithTfs]);

  const distinctOrganisms = useMemo(() => {
    const s = new Set<string>();
    tfs.forEach((tf) => {
      if (tf.organism) s.add(tf.organism);
    });
    return Array.from(s).sort();
  }, [tfs]);

  // Distinct families for filter dropdown
  const distinctFamilies = useMemo(() => {
    const families = new Set<string>();
    tfs.forEach((tf) => {
      if (tf.family) families.add(tf.family);
    });
    return Array.from(families).sort();
  }, [tfs]);

  // Filtered TF list
  const filteredTfs = useMemo(() => {
    return tfs.filter((tf) => {
      const matchesOrganism =
        selectedOrganism === "ALL" ||
        (tf.organism &&
          tf.organism.toLowerCase().includes(selectedOrganism.toLowerCase()));

      const matchesFamily =
        selectedFamily === "ALL" || tf.family === selectedFamily;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        tf.name.toLowerCase().includes(q) ||
        (tf.gene_symbol && tf.gene_symbol.toLowerCase().includes(q)) ||
        (tf.alternative_names &&
          tf.alternative_names.toLowerCase().includes(q)) ||
        (tf.family && tf.family.toLowerCase().includes(q)) ||
        (tf.role && tf.role.toLowerCase().includes(q));

      return matchesOrganism && matchesFamily && matchesSearch;
    });
  }, [tfs, selectedOrganism, selectedFamily, searchQuery]);

  // -------------------------------------------------------------------------
  // 1. Loading Skeleton State
  // -------------------------------------------------------------------------
  if (loading) {
    return <LoadingSkeleton count={6} />;
  }

  // -------------------------------------------------------------------------
  // 2. Error State with Retry
  // -------------------------------------------------------------------------
  if (error) {
    return (
      <ErrorState
        title="Failed to Load Transcription Factors"
        message={error}
        onRetry={handleRetry}
      />
    );
  }

  // -------------------------------------------------------------------------
  // 3. Normal Explorer View
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Transcription Factor Explorer
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Curated transcription factors with structural domains, taxonomy, and associated neural models
          </p>
        </div>
        <Badge variant="emerald" size="md" className="self-start sm:self-auto font-mono">
          {filteredTfs.length} of {tfs.length} Factors Available
        </Badge>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center gap-3">
        {/* Real-time search */}
        <div className="flex-1">
          <div className="relative">
            <input
              type="text"
              placeholder="Search by TF name (e.g. Oct4, CTCF), gene symbol, or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
            <span className="absolute left-3 top-2.5 text-xs text-slate-400">
              🔍
            </span>
          </div>
        </div>

        {/* Organism Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Organism:</span>
          <select
            value={selectedOrganism}
            onChange={(e) => setSelectedOrganism(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none"
          >
            <option value="ALL">All Organisms</option>
            {distinctOrganisms.map((org) => (
              <option key={org} value={org}>
                {org}
              </option>
            ))}
          </select>
        </div>

        {/* Family Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Family:</span>
          <select
            value={selectedFamily}
            onChange={(e) => setSelectedFamily(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none max-w-[180px] truncate"
          >
            <option value="ALL">All Families</option>
            {distinctFamilies.map((fam) => (
              <option key={fam} value={fam}>
                {fam}
              </option>
            ))}
          </select>
        </div>

        {/* Reset Filter Button */}
        {(selectedOrganism !== "ALL" ||
          selectedFamily !== "ALL" ||
          searchQuery !== "") && (
          <button
            onClick={handleResetFilters}
            className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:underline cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      {/* TF Cards Grid */}
      {filteredTfs.length === 0 ? (
        <EmptyState
          icon="🔬"
          title="No transcription factors matched"
          description="No transcription factors matched your search query or selected filters."
          onReset={handleResetFilters}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTfs.map((tf) => {
            const associatedModels = tfToModelsMap.get(tf.id) || [];
            const isExpanded = expandedTfId === tf.id;

            return (
              <div
                key={tf.id}
                className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-800 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Top Header */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                          {tf.name}
                        </h3>
                        {tf.gene_symbol && tf.gene_symbol !== tf.name && (
                          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            ({tf.gene_symbol})
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 italic mt-0.5">
                        {tf.organism || "Organism not reported"}
                      </div>
                    </div>

                    <Badge variant="emerald">
                      {tf.family || "Family N/A"}
                    </Badge>
                  </div>

                  {/* Structural & Classification Details */}
                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 mb-3 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
                    {tf.dbd_class && (
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          DNA-Binding Domain:{" "}
                        </span>
                        <span>{tf.dbd_class}</span>
                      </div>
                    )}
                    {tf.alternative_names && (
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Synonyms:{" "}
                        </span>
                        <span className="text-slate-500 truncate block">
                          {tf.alternative_names}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Biological Role */}
                  {tf.role && (
                    <p
                      className={`text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-2 ${
                        isExpanded ? "" : "line-clamp-3"
                      }`}
                    >
                      {tf.role}
                    </p>
                  )}

                  {tf.role && tf.role.length > 120 && (
                    <button
                      onClick={() =>
                        setExpandedTfId(isExpanded ? null : tf.id)
                      }
                      className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline mb-3 cursor-pointer"
                    >
                      {isExpanded ? "Show less" : "Read full role..."}
                    </button>
                  )}

                  {/* Associated Computational Models */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                      Associated Neural Models:
                    </span>
                    {associatedModels.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {associatedModels.map((model) => (
                          <Link
                            key={model.id}
                            href={`/models/${model.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900 border border-indigo-200 dark:border-indigo-800 transition-colors"
                            title={`View ${model.name} model architecture`}
                          >
                            <span>🧬 {model.name}</span>
                            <span className="text-[10px]">&rarr;</span>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 italic">
                        General genome-wide / evaluated across compendium
                      </span>
                    )}
                  </div>
                </div>

                {/* Footer Database Cross-references */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  {tf.uniprot_id ? (
                    <ExternalLink
                      href={`https://www.uniprot.org/uniprotkb/${tf.uniprot_id}`}
                      label={tf.uniprot_id}
                      prefix="UniProt"
                      variant="pill"
                      color="emerald"
                    />
                  ) : (
                    <span className="text-slate-400 text-xs">UniProt N/A</span>
                  )}

                  <span className="text-[11px] text-slate-400 font-mono">
                    TF #{tf.id}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
