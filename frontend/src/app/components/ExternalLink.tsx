import React from "react";

interface ExternalLinkProps {
  href: string;
  label?: string;
  prefix?: string;
  icon?: React.ReactNode;
  variant?: "pill" | "text" | "button";
  color?: "blue" | "emerald" | "amber" | "slate" | "indigo";
  className?: string;
}

const COLOR_MAP = {
  blue: "text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300",
  emerald: "text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300",
  amber: "text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300",
  slate: "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white",
  indigo: "text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300",
};

export function ExternalLink({
  href,
  label,
  prefix,
  icon,
  variant = "text",
  color = "blue",
  className = "",
}: ExternalLinkProps) {
  if (variant === "button") {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-all ${className}`}
      >
        {icon && <span>{icon}</span>}
        <span>{label}</span>
        <span className="text-[10px] opacity-70">↗</span>
      </a>
    );
  }

  if (variant === "pill") {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 transition-colors ${COLOR_MAP[color]} ${className}`}
      >
        {prefix && <span className="text-slate-400">{prefix}:</span>}
        <span>{label}</span>
        <span className="text-[9px] opacity-70">↗</span>
      </a>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1 text-xs font-medium hover:underline transition-colors ${COLOR_MAP[color]} ${className}`}
    >
      {prefix && <span className="font-semibold text-slate-500">{prefix}: </span>}
      {icon && <span>{icon}</span>}
      <span>{label || href}</span>
      <span className="text-[10px] opacity-70">↗</span>
    </a>
  );
}
