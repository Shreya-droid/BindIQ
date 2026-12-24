"use client";

import React from "react";
import { BACKEND_BASE_URL } from "../lib/api";

// ---------------------------------------------------------------------------
// Loading Skeleton Component
// ---------------------------------------------------------------------------
interface LoadingSkeletonProps {
  type?: "cards" | "table" | "detail" | "dashboard";
  count?: number;
}

export function LoadingSkeleton({
  type = "cards",
  count = 4,
}: LoadingSkeletonProps) {
  if (type === "dashboard") {
    return (
      <div className="space-y-8 animate-pulse" aria-busy="true" aria-label="Loading dashboard data">
        {/* Banner */}
        <div className="h-32 bg-slate-200 dark:bg-slate-800/70 rounded-2xl"></div>

        {/* 4 Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 bg-slate-200 dark:bg-slate-800/70 rounded-xl p-5"
            ></div>
          ))}
        </div>

        {/* 3 Breakdown Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-60 bg-slate-200 dark:bg-slate-800/70 rounded-xl"
            ></div>
          ))}
        </div>

        {/* Table Skeleton */}
        <div className="h-64 bg-slate-200 dark:bg-slate-800/70 rounded-xl"></div>
      </div>
    );
  }

  if (type === "detail") {
    return (
      <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading details">
        <div className="h-5 w-36 bg-slate-200 dark:bg-slate-800/70 rounded"></div>
        <div className="h-36 bg-slate-200 dark:bg-slate-800/70 rounded-2xl"></div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-slate-200 dark:bg-slate-800/70 rounded-xl"></div>
          <div className="h-80 bg-slate-200 dark:bg-slate-800/70 rounded-xl"></div>
        </div>
        <div className="h-48 bg-slate-200 dark:bg-slate-800/70 rounded-xl"></div>
      </div>
    );
  }

  if (type === "table") {
    return (
      <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading table data">
        <div className="h-10 w-72 bg-slate-200 dark:bg-slate-800/70 rounded-lg"></div>
        <div className="h-14 bg-slate-200 dark:bg-slate-800/70 rounded-xl"></div>
        <div className="space-y-3">
          {Array.from({ length: count }).map((_, i) => (
            <div
              key={i}
              className="h-16 bg-slate-200 dark:bg-slate-800/70 rounded-xl"
            ></div>
          ))}
        </div>
      </div>
    );
  }

  // Default: Grid Cards
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading items">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800/70 rounded-lg"></div>
        <div className="h-8 w-36 bg-slate-200 dark:bg-slate-800/70 rounded-lg"></div>
      </div>
      <div className="h-14 bg-slate-200 dark:bg-slate-800/70 rounded-xl"></div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="h-64 bg-slate-200 dark:bg-slate-800/70 rounded-xl p-6"
          ></div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Error State Component
// ---------------------------------------------------------------------------
interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Unable to Load Data",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="max-w-xl mx-auto my-12 p-8 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 rounded-2xl shadow-lg text-center">
      <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center text-2xl font-bold border border-rose-200 dark:border-rose-900">
        ⚠️
      </div>
      <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
        {title}
      </h3>
      <p className="text-xs text-slate-600 dark:text-slate-400 mb-6 font-mono bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-left overflow-x-auto leading-relaxed">
        {message}
      </p>
      <div className="space-y-3">
        {onRetry && (
          <button
            onClick={onRetry}
            className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <span>↻</span>
            <span>Retry Connection</span>
          </button>
        )}
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          FastAPI Backend expected at{" "}
          <code className="font-mono text-slate-700 dark:text-slate-300 font-semibold">
            {BACKEND_BASE_URL}
          </code>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Empty State Component
// ---------------------------------------------------------------------------
interface EmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  onReset?: () => void;
  resetLabel?: string;
}

export function EmptyState({
  icon = "🔍",
  title,
  description,
  onReset,
  resetLabel = "Reset Filters",
}: EmptyStateProps) {
  return (
    <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs max-w-md mx-auto my-8">
      <div className="text-4xl mb-3">{icon}</div>
      <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
        {title}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-5">
        {description}
      </p>
      {onReset && (
        <button
          onClick={onReset}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
        >
          {resetLabel}
        </button>
      )}
    </div>
  );
}
