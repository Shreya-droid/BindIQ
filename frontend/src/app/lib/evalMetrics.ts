import { EvaluationResult } from "../types";

export interface ParsedMetricEntry {
  metricLabel: string;
  displayValue: string;
  numericValue: number | null;
  unit: string;
  range: string;
  direction: "higher" | "lower" | "neutral";
  directionLabel: string;
}

export function getMetricDirectionInfo(metricName: string): {
  direction: "higher" | "lower" | "neutral";
  directionLabel: string;
  range: string;
} {
  const m = metricName.toLowerCase();
  if (/(mae|mse|rmse|loss|error|distance)/.test(m)) {
    return {
      direction: "lower",
      directionLabel: "Lower is better",
      range: ">= 0 (0 = perfect)",
    };
  }
  if (/(pearson|spearman|\br\b)/.test(m) && !/(aupr|auprc|pr-auc|roc|accuracy|precision|recall)/.test(m)) {
    return {
      direction: "higher",
      directionLabel: "Higher is better",
      range: "-1 to +1",
    };
  }
  if (/(mcc|matthews)/.test(m)) {
    return {
      direction: "higher",
      directionLabel: "Higher is better",
      range: "-1 to +1",
    };
  }
  if (/(r²|r2|coefficient of determination|squared correlation)/.test(m)) {
    return {
      direction: "higher",
      directionLabel: "Higher is better",
      range: "0 to 1 (or <= 1)",
    };
  }
  if (/(accuracy|sensitivity|specificity)/.test(m) && /%/.test(m)) {
    return {
      direction: "higher",
      directionLabel: "Higher is better",
      range: "0% to 100%",
    };
  }
  if (/(auroc|roc-auc|auc|auprc|pr-auc|aupr|f1|precision|recall|accuracy|sensitivity|specificity|cosine)/.test(m)) {
    return {
      direction: "higher",
      directionLabel: "Higher is better",
      range: "0 to 1 (or 0–100%)",
    };
  }
  return {
    direction: "neutral",
    directionLabel: "Context-dependent",
    range: "See unit",
  };
}

function extractLeadingNumber(raw: string): number | null {
  const cleaned = raw.replace(/,/g, "").trim();
  // Reject ranges like "0.191–0.841" or "0.27-0.84" or fractions like "31/33"
  if (/^\d+(\.\d+)?\s*[–-]\s*\d+(\.\d+)?$/.test(cleaned)) return null;
  if (/^\d+\s*\/\s*\d+/.test(cleaned)) return null;
  const match = cleaned.match(/^-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) ? num : null;
}

export function parseMetricEntries(ev: EvaluationResult): ParsedMetricEntry[] {
  const names = ev.metric_name.split("/").map((s) => s.trim()).filter(Boolean);
  const rawVal = ev.metric_value.replace(/\s*\((?:delta|vs)[^)]*\)/gi, "").trim();
  const vals = rawVal.split("/").map((s) => s.trim()).filter(Boolean);
  const units = (ev.metric_unit || "").split("/").map((s) => s.trim());

  if (names.length > 1 && names.length === vals.length) {
    return names.map((name, idx) => {
      const v = vals[idx];
      const info = getMetricDirectionInfo(name);
      const num = extractLeadingNumber(v);
      const unitGuess = units[idx] || ev.metric_unit || info.range;
      const isPct = num !== null && num > 1.0 && /(accuracy|sensitivity|specificity)/i.test(name);
      return {
        metricLabel: name,
        displayValue: v,
        numericValue: num,
        unit: isPct ? "%" : unitGuess,
        range: isPct ? "0% to 100%" : info.range,
        direction: info.direction,
        directionLabel: info.directionLabel,
      };
    });
  }

  const info = getMetricDirectionInfo(ev.metric_name);
  return [
    {
      metricLabel: ev.metric_name,
      displayValue: ev.metric_value,
      numericValue: extractLeadingNumber(ev.metric_value),
      unit: ev.metric_unit || info.range,
      range: info.range,
      direction: info.direction,
      directionLabel: info.directionLabel,
    },
  ];
}
