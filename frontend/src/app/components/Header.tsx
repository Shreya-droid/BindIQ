"use client";

import { usePathname } from "next/navigation";
import { BACKEND_BASE_URL } from "../lib/api";

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Overview Dashboard",
    subtitle: "Overview of curated computational models, publications and datasets",
  },
  "/models": {
    title: "Computational Models & Papers",
    subtitle: "Explore DNA foundation models, TF binding predictors, and protein-DNA models with verified literature",
  },
  "/tf-explorer": {
    title: "Transcription Factor Explorer",
    subtitle: "Directory of transcription factors with taxonomy, DNA-binding domains, and cross-references",
  },
  "/datasets": {
    title: "Genomic & Protein Dataset Explorer",
    subtitle: "Explore curated genomic, epigenomic and protein datasets with traceable sources and associated computational models.",
  },
};

export default function Header() {
  const pathname = usePathname();
  const currentRoute =
    ROUTE_TITLES[pathname] || {
      title: "TF Data Explorer",
      subtitle: "Computational Biology & Transcription Factor Analysis Platform",
    };

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
      {/* Title & context */}
      <div className="pl-10 md:pl-0">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          {currentRoute.title}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {currentRoute.subtitle}
        </p>
      </div>

      {/* Action buttons & Docs link */}
      <div className="flex items-center gap-3 self-end md:self-auto">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
          Live API Mode
        </span>

        <a
          href={`${BACKEND_BASE_URL}/docs`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors"
          title="Open FastAPI Swagger Documentation in a new tab"
        >
          <span>Swagger Docs</span>
          <span className="text-[10px]">↗</span>
        </a>
      </div>
    </header>
  );
}
