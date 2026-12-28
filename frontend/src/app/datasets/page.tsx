"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { getDatasets, getModels, getTFs } from "../lib/api";
import { Dataset, ComputationalModelSummary, TranscriptionFactor } from "../types";
import { LoadingSkeleton, ErrorState, EmptyState } from "../components/UIState";
import { Badge, getSourceVariant } from "../components/Badge";
import { ExternalLink } from "../components/ExternalLink";
import { InfoTooltip } from "../components/Tooltip";

function formatUsageRole(role: string): string {
  const map: Record<string, string> = {
    training_and_evaluation: "Training and Evaluation",
    training_and_validation: "Training and Validation",
    training_validation_and_prediction: "Training, Validation & Prediction",
    "pretraining / benchmark": "Pretraining / Benchmark",
    pretraining: "Pretraining",
    benchmark: "Benchmark",
  };
  if (map[role]) return map[role];
  return role
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function getDatasetAssociationMeta(ds: Dataset): {
  heading: string;
  text: string;
  tooltip?: string;
} {
  const acc = ds.accession || "";
  const name = ds.name || "";
  if (acc.includes("GSE137193")) {
    return { heading: "Associated TFs:", text: "Oct4, Sox2, Nanog, Klf4" };
  }
  if (acc.includes("823297")) {
    return {
      heading: "Associated Chromatin Factors:",
      text: "63 chromatin factors",
      tooltip:
        "63 chromatin factors evaluated in ENCODE/CistromeDB; 36 factors with median MCC > 0.3 across validation cell types predicted across 33 Roadmap tissues and cell types.",
    };
  }
  if (name.includes("Human Reference Genome")) {
    return {
      heading: "Associated TFs:",
      text: "Not applicable — whole-genome pretraining",
    };
  }
  if (name.includes("Multi-species Genome Corpus")) {
    return {
      heading: "Associated TFs:",
      text: "Not applicable — multi-species genome pretraining",
    };
  }
  if (acc.includes("GUE")) {
    return {
      heading: "Associated TFs:",
      text: "Multiple TFs across 5 human (TF-H) and 5 mouse (TF-M) datasets",
    };
  }
  if (name.includes("165 ENCODE")) {
    return { heading: "Associated TFs:", text: "29 transcription factors" };
  }
  if (name.includes("NyxBind")) {
    return {
      heading: "Associated TFs:",
      text: "160 TFs (pretraining) / 35 TFs (benchmarking)",
    };
  }
  if (acc === "Zenodo:10215073") {
    return {
      heading: "Associated Protein Classes:",
      text: "DNA-binding and non-DNA-binding proteins",
    };
  }
  if (name.includes("EpiXFormer")) {
    return {
      heading: "Associated DNA-Binding Proteins:",
      text: "43 DNA-binding proteins (32 TFs + 11 non-specific DBPs; 199 pairs in Table S3)",
      tooltip: "Note 2 lists 33 TFs + 11 ns-DBPs whereas Table S3 evaluates 32 TFs + 11 ns-DBPs. Curated directory links: CTCF, CEBPB, GABPA.",
    };
  }
  if (name.includes("maxATAC")) {
    return {
      heading: "Associated TFs:",
      text: "127 human transcription factors across 35 TF families",
      tooltip: "74 TFs (332 pairs, Table S2) evaluated in round-robin benchmarking; 73 TFs (193 matched pairs, Table S3) in scATAC. Curated directory links: CTCF, CEBPB, GABPA.",
    };
  }
  if (name.includes("deepTFBS")) {
    return {
      heading: "Associated TFs:",
      text: "359 Arabidopsis TFs, 110 wheat TFs and a WUS case study in Arabidopsis and maize.",
      tooltip: "Curated directory link: Arabidopsis thaliana WUS (Q9SB92).",
    };
  }
  if (name.includes("HAMPLE")) {
    return {
      heading: "Experimental Targets:",
      text: "7 ENCODE targets: GABPA, JUND, MAX, NRF1, RFX5 (TFs); TAF1 (general TF); EZH2 (PRC2 regulator)",
      tooltip: "EZH2 is a non-TF chromatin regulator; curated directory link: GABPA (Q06546).",
    };
  }
  if (name.includes("BioSeq2Seq")) {
    return {
      heading: "Associated TFs:",
      text: "90 K562 TF targets — complete target list pending verification.",
      tooltip: "Paper reports 90 ENCODE TF targets in K562 (Fig 7a) and repo TF_results.xlsx lists 97 TF symbols across 6 cell lines, but Supplementary Table S8 is not locally available to verify the exact 90-target K562 list.",
    };
  }
  if (name.includes("AlphaGenome")) {
    return {
      heading: "ChIP-seq Targets:",
      text: "757 unique target symbols across 1,744 ChIP-TF tracks (1,617 human + 127 mouse, Suppl. Table 2)",
      tooltip: "Verified from AlphaGenome_tables.xlsx Supplementary Table 2 (757 raw case-sensitive unique Target label symbols: 751 human + 45 mouse with 39 shared; 756 case-insensitive; 0 missing). 1,744 is the track count across biosamples.",
    };
  }
  if (name.includes("TRAFICA")) {
    return {
      heading: "Associated TFs:",
      text: "66 mouse TFs across 2 alternating DREAM5 PBM arrays",
      tooltip: "TRAFICA pretrains on human open-chromatin DNA and evaluates TF–DNA binding affinity across 66 mouse TFs on DREAM5 PBM arrays.",
    };
  }
  if (name.includes("BoltzNet")) {
    return {
      heading: "Associated TFs:",
      text: "E. coli K-12 TF compendium (incl. PdhR, AllR, GlnG) + human MAX comparator",
      tooltip: "GSE268698 covers 9 passing PdhR Library-ChIP experiments; GSE59845 covers the human MAX ChIP-seq comparison.",
    };
  }
  if (name.includes("ProBound")) {
    return {
      heading: "Associated TFs:",
      text: "Human Glucocorticoid Receptor (GR) + SELEX TF binding libraries",
      tooltip: "PRJEB7372 covers IMR90 GR ChIP-seq/input; GSE175942 covers SELEX-seq, SMiLE-seq, and Kinase-seq assays.",
    };
  }
  if (name.includes("DeepPBS")) {
    return {
      heading: "Associated TFs:",
      text: "130 held-out benchmark protein–DNA complex chains (523 development complexes)",
      tooltip: "Covers diverse structural TF families across PDB and JASPAR/HOCOMOCO PWMs (e.g., PDB 1A66_A NFAC1_HUMAN).",
    };
  }
  if (name.includes("DeepBind")) {
    return {
      heading: "Associated TFs:",
      text: "137 unique ENCODE TF symbols across 506 ChIP-seq experiments (Table S5)",
      tooltip: "Audited from Nature Biotech MOESM56_ESM.xlsx Table S5 (506 ENCODE ChIP-seq experiments; curated directory links: GABPA, CTCF).",
    };
  }
  return { heading: "Associated TFs:", text: "See dataset description" };
}

function formatModelAssocRole(role?: string | null): string | null {
  if (!role) return null;
  const map: Record<string, string> = {
    subset_benchmark: "Subset (159/165)",
    pretrained_backbone_only: "Pretrained Backbone Only",
    backbone_and_comparator_subset: "Backbone & Comparator (159 datasets)",
    comparator_subset: "Comparator (159-set)",
    comparator_only: "Comparator (57 matched targets)",
    derived_dataset_unverified_overlap: "Related data source",
    benchmark_comparator: "Benchmark comparator",
    benchmark_evaluation: "Benchmark evaluation",
    external_benchmark: "Benchmark",
    pretraining: "Pretraining",
  };
  return map[role] || null;
}

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [models, setModels] = useState<ComputationalModelSummary[]>([]);
  const [tfs, setTfs] = useState<TranscriptionFactor[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedSource, setSelectedSource] = useState<string>("ALL");
  const [selectedDataType, setSelectedDataType] = useState<string>("ALL");
  const [selectedOrganism, setSelectedOrganism] = useState<string>("ALL");
  const [selectedModelId, setSelectedModelId] = useState<string>("ALL");

  useEffect(() => {
    let ignore = false;

    async function fetchData() {
      try {
        const [datasetsData, modelsData, tfsData] = await Promise.all([
          getDatasets(),
          getModels(),
          getTFs(),
        ]);
        if (!ignore) {
          setDatasets(datasetsData);
          setModels(modelsData);
          setTfs(tfsData);
          setError(null);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (!ignore) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to load datasets from the API.";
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
    setSelectedSource("ALL");
    setSelectedDataType("ALL");
    setSelectedOrganism("ALL");
    setSelectedModelId("ALL");
    setSearchQuery("");
  };

  // Model lookup map
  const modelsById = useMemo(() => {
    const map = new Map<number, ComputationalModelSummary>();
    models.forEach((m) => map.set(m.id, m));
    return map;
  }, [models]);

  // TF lookup map
  const tfsById = useMemo(() => {
    const map = new Map<number, TranscriptionFactor>();
    tfs.forEach((t) => map.set(t.id, t));
    return map;
  }, [tfs]);

  const distinctOrganisms = useMemo(() => {
    const s = new Set<string>();
    datasets.forEach((d) => {
      if (d.organism) s.add(d.organism);
    });
    return Array.from(s).sort();
  }, [datasets]);

  // Distinct sources and data types for filter dropdowns
  const distinctSources = useMemo(() => {
    const sources = new Set<string>();
    datasets.forEach((d) => {
      if (d.source) sources.add(d.source);
    });
    return Array.from(sources).sort();
  }, [datasets]);

  const distinctDataTypes = useMemo(() => {
    const types = new Set<string>();
    datasets.forEach((d) => {
      if (d.data_type) types.add(d.data_type);
    });
    return Array.from(types).sort();
  }, [datasets]);

  // Filtered dataset list
  const filteredDatasets = useMemo(() => {
    return datasets.filter((ds) => {
      const matchesSource =
        selectedSource === "ALL" || ds.source === selectedSource;

      const matchesDataType =
        selectedDataType === "ALL" || ds.data_type === selectedDataType;

      const matchesOrganism =
        selectedOrganism === "ALL" ||
        (ds.organism &&
          ds.organism.toLowerCase().includes(selectedOrganism.toLowerCase()));

      const matchesModel =
        selectedModelId === "ALL" ||
        (ds.model_id !== null && String(ds.model_id) === selectedModelId) ||
        (ds.associated_models || []).some((m) => String(m.id) === selectedModelId);

      const q = searchQuery.toLowerCase().trim();
      const targetText = getDatasetAssociationMeta(ds).text.toLowerCase();
      const matchesSearch =
        !q ||
        ds.name.toLowerCase().includes(q) ||
        (ds.description && ds.description.toLowerCase().includes(q)) ||
        (ds.accession && ds.accession.toLowerCase().includes(q)) ||
        (ds.geo_accession && ds.geo_accession.toLowerCase().includes(q)) ||
        (ds.encode_accession && ds.encode_accession.toLowerCase().includes(q)) ||
        (ds.organism && ds.organism.toLowerCase().includes(q)) ||
        (ds.cell_line && ds.cell_line.toLowerCase().includes(q)) ||
        (ds.source && ds.source.toLowerCase().includes(q)) ||
        targetText.includes(q) ||
        (ds.associated_models || []).some((m) => m.name.toLowerCase().includes(q));

      return (
        matchesSource &&
        matchesDataType &&
        matchesOrganism &&
        matchesModel &&
        matchesSearch
      );
    });
  }, [
    datasets,
    selectedSource,
    selectedDataType,
    selectedOrganism,
    selectedModelId,
    searchQuery,
  ]);

  // -------------------------------------------------------------------------
  // 1. Loading Skeleton
  // -------------------------------------------------------------------------
  if (loading) {
    return <LoadingSkeleton type="cards" count={4} />;
  }

  // -------------------------------------------------------------------------
  // 2. Error State with Retry
  // -------------------------------------------------------------------------
  if (error) {
    return (
      <ErrorState
        title="Failed to Load Datasets"
        message={error}
        onRetry={handleRetry}
      />
    );
  }

  // -------------------------------------------------------------------------
  // 3. Normal Datasets View
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          Filter and inspect curated genomic, epigenomic and protein datasets with source traceability.
        </p>
        <Badge variant="slate" size="md" className="self-start sm:self-auto font-mono shrink-0">
          {filteredDatasets.length} of {datasets.length} Dataset Collections
        </Badge>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        {/* Real-time search */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search by dataset, accession, organism, cell line, transcription factor or source…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
          <span className="absolute left-3 top-2.5 text-xs text-slate-400">
            🔍
          </span>
        </div>

        {/* Filters Row (4 balanced columns) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-slate-500">Source</label>
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Sources</option>
              {distinctSources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-slate-500">Data Modality</label>
            <select
              value={selectedDataType}
              onChange={(e) => setSelectedDataType(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Modalities</option>
              {distinctDataTypes.map((dt) => (
                <option key={dt} value={dt}>
                  {dt}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-slate-500">Organism</label>
            <select
              value={selectedOrganism}
              onChange={(e) => setSelectedOrganism(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Organisms</option>
              {distinctOrganisms.map((org) => (
                <option key={org} value={org}>
                  {org}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-slate-500">Associated Model</label>
            <select
              value={selectedModelId}
              onChange={(e) => setSelectedModelId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Models</option>
              {models.map((m) => (
                <option key={m.id} value={String(m.id)}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        {(selectedSource !== "ALL" ||
          selectedDataType !== "ALL" ||
          selectedOrganism !== "ALL" ||
          selectedModelId !== "ALL" ||
          searchQuery !== "") && (
          <div className="flex justify-end pt-1">
            <button
              onClick={handleResetFilters}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Datasets List */}
      {filteredDatasets.length === 0 ? (
        <EmptyState
          icon="📁"
          title="No datasets match the current filters"
          description="Try adjusting your search criteria or resetting filters to view all datasets."
          onReset={handleResetFilters}
        />
      ) : (
        <div className="space-y-4">
          {filteredDatasets.map((ds) => {
            const linkedModels = (() => {
              const map = new Map<number, { id: number; name: string; role?: string | null }>();
              (ds.associated_models || []).forEach((m) => map.set(m.id, m));
              if (ds.model_id) {
                const fallback = modelsById.get(ds.model_id);
                if (fallback && !map.has(fallback.id)) {
                  map.set(fallback.id, { id: fallback.id, name: fallback.name });
                }
              }
              return Array.from(map.values());
            })();
            const associatedTf = ds.tf_id ? tfsById.get(ds.tf_id) : null;

            return (
              <div
                key={ds.id}
                className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-blue-300 dark:hover:border-blue-800 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Top Line: Name & Source Badges */}
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 mb-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {ds.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                        {ds.organism && (
                          <span className="italic">{ds.organism}</span>
                        )}
                        {ds.genome_assembly && ds.genome_assembly !== "NA" && ds.genome_assembly !== "Not applicable" && (
                          <span className="font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px]">
                            {ds.genome_assembly}
                          </span>
                        )}
                        {ds.cell_line && ds.cell_line !== "NA" && ds.cell_line !== "Not applicable" && (
                          <span>
                            • Biological Context: {ds.cell_line}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start">
                      {ds.source && (
                        <Badge variant={getSourceVariant(ds.source)}>
                          {ds.source}
                        </Badge>
                      )}
                      {ds.data_type && (
                        <Badge variant="slate">{ds.data_type}</Badge>
                      )}
                      {ds.usage_role && (
                        <Badge variant="blue">{formatUsageRole(ds.usage_role)}</Badge>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  {ds.description && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 my-3 leading-relaxed bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-2">
                      <span className="whitespace-normal break-words">{ds.description}</span>
                      {ds.name.includes("Multi-species Genome Corpus") && (
                        <InfoTooltip
                          iconOnly
                          text="DNABERT-2 was pretrained on 32.49 billion nucleotide bases from 135 species across six categories (Zhou et al., 2024, Section 4.1 and Table 11)."
                        />
                      )}
                      {ds.name.includes("Human Reference Genome") && (
                        <InfoTooltip
                          iconOnly
                          text="Ji et al. (2021) documents GRCh38 human genome pretraining and Zhou et al. (2024) reports 2.75 billion nucleotide bases; the linked NCBI resource provides the GRCh38.p13 reference assembly (GCA_000001405.28 / GCF_000001405.39)."
                        />
                      )}
                    </div>
                  )}

                  {/* Metadata Attributes Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 py-2 text-xs">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 font-semibold block text-[11px]">
                        File Format:
                      </span>
                      <span className="font-mono text-slate-700 dark:text-slate-300 whitespace-normal break-words">
                        <InfoTooltip
                          label={ds.file_format || "Not reported"}
                          text={
                            ds.file_format?.includes("HDF5") ||
                            ds.file_format?.includes("Joblib") ||
                            ds.file_format?.includes("PKL")
                              ? "Specialised scientific or Python serialized format; requires HDF5/BigWig tools or Python (joblib/pickle) to inspect."
                              : undefined
                          }
                        />
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 dark:text-slate-400 font-semibold block text-[11px]">
                        Dataset Size &amp; Coverage:
                      </span>
                      <span className="text-slate-700 dark:text-slate-300 whitespace-normal break-words">
                        {ds.dataset_size ||
                          (ds.size_mb ? `${ds.size_mb} MB` : "Not reported")}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-500 dark:text-slate-400 font-semibold block text-[11px]">
                        Accessions &amp; Source Identifiers:
                      </span>
                      <span className="font-mono text-slate-700 dark:text-slate-300 font-bold whitespace-normal break-words">
                        {ds.accession || "Not reported"}
                      </span>
                    </div>

                    <div>
                      {(() => {
                        const tfInfo = getDatasetAssociationMeta(ds);
                        return (
                          <>
                            <span className="text-slate-500 dark:text-slate-400 font-semibold block text-[11px]">
                              {tfInfo.heading}
                            </span>
                            {associatedTf ? (
                              <Link
                                href="/tf-explorer"
                                className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                              >
                                {associatedTf.name}
                              </Link>
                            ) : (
                              <span className="text-slate-700 dark:text-slate-300 whitespace-normal break-words">
                                <InfoTooltip label={tfInfo.text} text={tfInfo.tooltip} />
                              </span>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Model Association & Download Link */}
                <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-500">
                      {ds.name.includes("GUE")
                        ? "Models Evaluated on This Benchmark:"
                        : "Associated Models:"}
                    </span>
                    {linkedModels.length > 0 ? (
                      linkedModels.map((m) => {
                        const roleTag = formatModelAssocRole(m.role);
                        const assocTip = ds.name.includes("165 ENCODE")
                          ? m.name === "DNABERT"
                            ? "Provides the pretrained 5-mer backbone for TFBS-Finder. Standalone evaluation on the complete 165-dataset benchmark has not been established."
                            : m.name === "DNABERT-2"
                              ? "Provides the pretrained backbone for BERT-TFBS. Standalone evaluation on the complete 165-dataset benchmark has not been established."
                              : undefined
                          : ds.name.includes("NyxBind")
                            ? m.name === "NyxBind"
                              ? "Contrastive pretraining, fine-tuning and evaluation."
                              : m.name === "DNABERT-2"
                                ? "DNABERT-2 provides the pretrained backbone for NyxBind and was independently evaluated as a baseline on the 159-dataset ChIP-seq benchmark."
                                : m.name === "BERT-TFBS"
                                  ? "Benchmark comparator on the 159-dataset subset."
                                  : undefined
                            : ds.name.includes("maxATAC") && m.name === "BioSeq2Seq"
                              ? "BioSeq2Seq reports using maxATAC-curated ENCODE TF-binding data. Exact file-level correspondence has not been independently verified."
                              : ds.name.includes("BioSeq2Seq") && m.name === "maxATAC"
                                ? "maxATAC was evaluated on 57 matched K562 targets in the BioSeq2Seq comparative experiment (Figure 7)."
                                : undefined;
                        return (
                          <span key={m.id} className="inline-flex items-center gap-1">
                            <Link
                              href={`/models/${m.id}`}
                              className="inline-flex items-center gap-1.5 font-bold text-indigo-600 dark:text-indigo-400 hover:underline bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 rounded border border-indigo-200 dark:border-indigo-800"
                            >
                              <span>🧬 {m.name}</span>
                              {roleTag && (
                                <span className="text-[10px] font-medium text-indigo-500 dark:text-indigo-300 bg-white/80 dark:bg-slate-900/70 px-1.5 py-0.2 rounded">
                                  {roleTag}
                                </span>
                              )}
                              <span className="text-[10px]">&rarr;</span>
                            </Link>
                            {assocTip && <InfoTooltip iconOnly text={assocTip} />}
                          </span>
                        );
                      })
                    ) : (
                      <span className="text-slate-400 italic">None linked</span>
                    )}
                    {ds.name.includes("NyxBind") && (
                      <InfoTooltip
                        iconOnly
                        text="NyxBind retained 159 of the original 165 benchmark datasets after excluding six datasets containing fewer than 100 test samples."
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {ds.geo_accession &&
                      !ds.name.includes("maxATAC") &&
                      (ds.geo_accession.match(/GSE\d+/g) || [])
                        .filter(
                          (g, idx, arr) =>
                            arr.indexOf(g) === idx &&
                            !ds.download_url?.includes(g) &&
                            !ds.secondary_url?.includes(g)
                        )
                        .map((g) => (
                          <ExternalLink
                            key={g}
                            href={`https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=${g}`}
                            label={g}
                            prefix="GEO"
                            variant="pill"
                            color="blue"
                          />
                        ))}
                    {ds.download_url && (ds.download_url.includes("TFBS_peak.zip") || ds.download_url.includes("ENCFF797SDL.bed.gz")) ? (
                      <>
                        <a
                          href={ds.download_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-all bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          <span>
                            {ds.download_url_label ||
                              (ds.download_url.includes("ENCFF797SDL.bed.gz")
                                ? "Download Example CTCF Peaks (BED.gz)"
                                : "Download TFBS Peaks (ZIP, 914 MiB)")}
                          </span>
                          <span className="text-[11px] opacity-90">↓</span>
                        </a>
                        {ds.download_url.includes("TFBS_peak.zip") && (
                          <ExternalLink
                            href="https://zenodo.org/records/18234973"
                            label="View Dataset on Zenodo"
                            variant="button"
                            className="bg-slate-700 hover:bg-slate-800 text-white"
                          />
                        )}
                        {ds.download_url.includes("ENCFF797SDL.bed.gz") && (
                          <ExternalLink
                            href="https://www.encodeproject.org/files/ENCFF797SDL/"
                            label="View CTCF File Details (ENCODE)"
                            variant="button"
                            className="bg-slate-700 hover:bg-slate-800 text-white"
                          />
                        )}
                      </>
                    ) : (
                      ds.download_url && (
                        <ExternalLink
                          href={ds.download_url}
                          label={ds.download_url_label || "Access Resource"}
                          variant="button"
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        />
                      )
                    )}
                    {ds.accession?.includes("4294904") && (
                      <ExternalLink
                        href="https://zenodo.org/records/4294904"
                        label="Predictions & Tracks (Zenodo 4294904)"
                        variant="button"
                        className="bg-slate-700 hover:bg-slate-800 text-white"
                      />
                    )}
                    {ds.name.includes("maxATAC") && (
                      <span className="inline-flex items-center gap-1">
                        <ExternalLink
                          href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE92782"
                          label="View A549 ChIP-seq Data (GSE92782)"
                          variant="button"
                          className="bg-slate-700 hover:bg-slate-800 text-white"
                        />
                        <InfoTooltip
                          iconOnly
                          text="Individual contributing A549 CTCF ChIP-seq dataset (ENCSR035OXA / ENCFF631SBB) in Supplementary Table S1, not the complete maxATAC training collection."
                        />
                      </span>
                    )}
                    {ds.accession?.includes("1455759") && (
                      <ExternalLink
                        href="https://virchip.hoffmanlab.org/"
                        label="Virtual ChIP-seq Project & Track Hub"
                        variant="button"
                        className="bg-slate-700 hover:bg-slate-800 text-white"
                      />
                    )}
                    {ds.secondary_url && (
                      <span className="inline-flex items-center gap-1">
                        <ExternalLink
                          href={ds.secondary_url}
                          label={ds.secondary_url_label || "Secondary Archive"}
                          variant="button"
                          className="bg-slate-800 hover:bg-slate-900 text-white dark:bg-slate-700 dark:hover:bg-slate-600"
                        />
                        {ds.secondary_url_label?.includes("Full ENCODE Peak Collection") && (
                          <InfoTooltip
                            iconOnly
                            text="The UCSC collection contains 690 peak files. The benchmark described here uses a subset of 165 datasets."
                          />
                        )}
                        {ds.name.includes("NyxBind") && ds.secondary_url_label?.includes("UCSC") && (
                          <InfoTooltip
                            iconOnly
                            text="Browse the original UCSC ENCODE uniform ChIP-seq peak collection. NyxBind used 690 ENCODE datasets for contrastive pretraining and a 159-dataset subset for benchmarking."
                          />
                        )}
                        {ds.name.includes("HAMPLE") && ds.secondary_url_label === "View Publication" && (
                          <InfoTooltip
                            iconOnly
                            text="Sample counts and dataset splits are reported in Supplementary Table S1, available through the publication's supplementary materials."
                          />
                        )}
                      </span>
                    )}
                    {ds.name.includes("NyxBind") && (
                      <span className="inline-flex items-center gap-1">
                        <ExternalLink
                          href="https://jaspar.elixir.no/"
                          label="Browse JASPAR Database"
                          variant="button"
                          className="bg-slate-700 hover:bg-slate-800 text-white"
                        />
                        <InfoTooltip
                          iconOnly
                          text="General upstream JASPAR motif database; does not directly represent the exact 33-dataset NyxBind evaluation subset (listed in NyxBind Supplementary Table S3)."
                        />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
