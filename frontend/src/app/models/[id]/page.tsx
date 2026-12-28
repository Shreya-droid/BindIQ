"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  formatComparisonGroup,
  formatModelRole,
  formatModelTypeBadge,
  formatPredictionDomain,
  getModelById,
  getModelTypeBadgeTooltip,
  getPrimaryResourceMeta,
} from "../../lib/api";
import {
  ArchitectureSpec,
  ComputationalModel,
  EvaluationResult,
} from "../../types";
import { ErrorState, LoadingSkeleton } from "../../components/UIState";
import {
  Badge,
  getDomainVariant,
  getEvidenceStatusVariant,
  getModelTypeVariant,
  getRoleVariant,
  getSourceVariant,
} from "../../components/Badge";
import { ExternalLink } from "../../components/ExternalLink";
import { InfoTooltip, getMetricTooltip, getStatusTooltip, splitParamDisplay } from "../../components/Tooltip";

function SpecItem({
  label,
  value,
  mono = false,
  tooltip,
}: {
  label: string;
  value: string | number | null | undefined;
  mono?: boolean;
  tooltip?: string;
}) {
  if (value === null || value === undefined || value === "" || value === "NA" || value === "Not applicable") return null;
  const valStr = String(value);
  const statusTip = tooltip || getStatusTooltip(valStr);
  return (
    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
      <span className="text-[11px] font-semibold text-slate-400 block mb-0.5">{label}</span>
      <span className={`text-xs text-slate-800 dark:text-slate-200 ${mono ? "font-mono" : "font-medium"}`}>
        {statusTip && (valStr.startsWith("NR") || valStr.startsWith("Variable") || valStr.startsWith("NA")) ? (
          <InfoTooltip label={valStr} text={statusTip} />
        ) : (
          valStr
        )}
      </span>
    </div>
  );
}

function ArchitectureCard({
  spec,
  isFoundation = false,
  isProtein = false,
}: {
  spec: ArchitectureSpec;
  isFoundation?: boolean;
  isProtein?: boolean;
}) {
  const showCnn =
    spec.cnn_layers !== null ||
    spec.dilated_conv_layers !== null ||
    Boolean(spec.filters_per_layer) ||
    Boolean(spec.kernel_sizes) ||
    Boolean(spec.receptive_field);

  const isPureAttention =
    spec.transformer_blocks === null &&
    spec.vocab_size === null &&
    !spec.positional_encoding &&
    (spec.attention_heads !== null || Boolean(spec.attention_mechanism));

  const showTransformer =
    spec.transformer_blocks !== null ||
    spec.vocab_size !== null ||
    Boolean(spec.positional_encoding);

  const showMlp = spec.mlp_hidden_layers !== null;

  const standardConvLayers =
    spec.cnn_layers !== null && spec.dilated_conv_layers !== null
      ? Math.max(0, spec.cnn_layers - spec.dilated_conv_layers)
      : null;

  return (
    <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {spec.component_name}
            </h3>
            <Badge variant={getModelTypeVariant(spec.component_type)}>
              {spec.component_type}
            </Badge>
            <Badge variant={spec.is_backbone_inherited ? "purple" : "blue"}>
              {spec.is_backbone_inherited
                ? "Inherited Backbone"
                : isFoundation
                  ? "Core Encoder Backbone"
                  : "Task / New Module"}
            </Badge>
            <Badge variant={getEvidenceStatusVariant(spec.evidence_status)}>
              {spec.evidence_status}
            </Badge>
            <InfoTooltip iconOnly text={getStatusTooltip(spec.evidence_status)} />
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Variant: <span className="font-medium text-slate-700 dark:text-slate-300">{spec.variant_name}</span>
          </p>
        </div>
      </div>

      {showCnn && (
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Convolutional Specifications
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            <SpecItem label="Standard Conv Layers" value={standardConvLayers} mono />
            <SpecItem label="Dilated Conv Layers" value={spec.dilated_conv_layers} mono />
            <SpecItem label="Total Conv Layers (Component)" value={spec.cnn_layers} mono />
            <SpecItem label="Filters / Channels" value={spec.filters_per_layer} mono />
            <SpecItem label="Kernel Sizes" value={spec.kernel_sizes} mono />
            <SpecItem label="Dilation Rates" value={spec.dilation_rates} mono />
            <SpecItem label="Receptive Field" value={spec.receptive_field} mono />
            <SpecItem label="Pooling Layers" value={spec.pooling_layers} />
            <SpecItem label="Residual Connections" value={spec.residual_connections} />
          </div>
        </div>
      )}

      {showTransformer && (
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
            Transformer Specifications
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            <SpecItem label="Encoder Blocks" value={spec.transformer_blocks} mono />
            <SpecItem label="Attention Heads" value={spec.attention_heads} mono />
            <SpecItem label="Hidden Dimension" value={spec.hidden_dim} mono />
            <SpecItem label="Feed-Forward Dim" value={spec.ffn_dim} mono />
            <SpecItem label="Embedding Dim" value={spec.embedding_dim} mono />
            <SpecItem label="Positional Encoding" value={spec.positional_encoding} />
            <SpecItem label="Tokenization" value={spec.tokenization} />
            <SpecItem label="Vocabulary Size" value={spec.vocab_size} mono />
            {spec.is_backbone_inherited ? (
              <SpecItem label="Backbone Parameters" value={spec.backbone_parameters} mono />
            ) : (
              <SpecItem label="Max Context Length" value={spec.max_context_length} mono />
            )}
          </div>
        </div>
      )}

      {isPureAttention && (
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
            BiLSTM &amp; Self-Attention Specifications
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            <SpecItem label="Attention Heads" value={spec.attention_heads} mono />
            <SpecItem label="Dense / Concatenated Dim" value={spec.hidden_dim} mono />
            <SpecItem label="Tokenization / Encoding" value={spec.tokenization} />
            <SpecItem label="Input Window" value={spec.max_context_length} mono />
          </div>
        </div>
      )}

      {showMlp && (
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            MLP / Dense Specifications
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <SpecItem label="Hidden-Layer Configurations" value={spec.mlp_hidden_layers} />
            <SpecItem label="Dense Hidden Units" value={spec.hidden_dim} mono />
            <SpecItem
              label={spec.component_type === "MLP" ? "Input Feature Groups" : "Dense / Feature Dimensions"}
              value={spec.input_feature_dim}
            />
            <SpecItem label="Training Protocol & Hyperparameters" value={spec.training_hyperparameters} mono />
          </div>
        </div>
      )}

      {/* General & Training Specs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
        <SpecItem label="Activation Functions" value={spec.activation_functions} />
        <SpecItem label="Attention Mechanism / Module" value={spec.attention_mechanism} />
        {showTransformer && spec.is_backbone_inherited && (
          <SpecItem
            label={isProtein ? "Input Sequence Length" : "Max Context Length"}
            value={spec.max_context_length}
            mono
            tooltip={isProtein ? "Input length varies with the protein sequence." : undefined}
          />
        )}
        <SpecItem label="Output Heads" value={spec.output_heads} />
        {!(showTransformer && spec.is_backbone_inherited) && spec.is_backbone_inherited && (
          <SpecItem label="Backbone Parameters" value={spec.backbone_parameters} mono />
        )}
        <SpecItem label="Total Parameters" value={spec.total_parameters} mono />
        <SpecItem
          label={
            spec.is_backbone_inherited && String(spec.trainable_parameters || "").startsWith("0")
              ? "Trainable Backbone Parameters"
              : "Trainable Parameters"
          }
          value={spec.trainable_parameters}
          mono
        />
        <SpecItem label="Loss Function" value={spec.loss_function} />
        <SpecItem label="Optimizer & Schedule" value={spec.optimizer} />
        <SpecItem label="Training Stages / Hyperparameters" value={!showMlp ? spec.training_hyperparameters : null} mono />
      </div>

      {/* Structured Model-Specific Extensions (never raw JSON) */}
      {(() => {
        if (!spec.extra_specs_json) return null;
        let parsed: Record<string, unknown> | null = null;
        try {
          const obj = JSON.parse(spec.extra_specs_json);
          if (obj && typeof obj === "object" && !Array.isArray(obj)) {
            parsed = obj as Record<string, unknown>;
          }
        } catch {
          return null;
        }
        if (!parsed || Object.keys(parsed).length === 0) return null;
        const LABEL_OVERRIDES: Record<string, string> = {
          bilstm_configuration: "BiLSTM Configuration",
          tf_specific_models: "TF-Specific Models",
          publication_vs_repo_note: "Publication vs Repository Note",
          script_discrepancy: "Script Discrepancy",
          attention_block_breakdown: "Attention Block Breakdown",
          epigenomic_tracks: "Epigenomic Tracks",
          encode_experiments_audited: "ENCODE Experiments Audited",
          unique_encode_tf_symbols: "Unique ENCODE TF Symbols",
          dna_representation: "DNA Representation",
        };
        const formatKey = (k: string) =>
          LABEL_OVERRIDES[k] ||
          k
            .split("_")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
        const formatVal = (v: unknown): string | null => {
          if (v === null || v === undefined || v === "") return null;
          if (Array.isArray(v)) return v.map((x) => String(x)).join(", ");
          if (typeof v === "boolean") return v ? "Yes" : "No";
          if (typeof v === "object") {
            return Object.entries(v as Record<string, unknown>)
              .map(([sk, sv]) => `${formatKey(sk)}: ${String(sv)}`)
              .join("; ");
          }
          return String(v);
        };
        const entries = Object.entries(parsed)
          .map(([k, v]) => [formatKey(k), formatVal(v)] as const)
          .filter(([, v]) => v !== null);
        if (entries.length === 0) return null;
        return (
          <div className="space-y-2 pt-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Additional Model-Specific Specifications
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {entries.map(([label, value]) => (
                <SpecItem key={label} label={label} value={value} />
              ))}
            </div>
          </div>
        );
      })()}

      {spec.source_reference && (
        <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="font-semibold">Evidence Source:</span> {spec.source_reference}
        </div>
      )}
    </div>
  );
}

export default function ModelDetailPage() {
  const params = useParams();
  const modelId = params?.id as string;

  const [model, setModel] = useState<ComputationalModel | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  useEffect(() => {
    if (!modelId) return;
    let ignore = false;

    async function fetchModel() {
      try {
        const data = await getModelById(modelId);
        if (!ignore) {
          setModel(data);
          setError(null);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (!ignore) {
          const message =
            err instanceof Error
              ? err.message
              : `Failed to load details for Model #${modelId}.`;
          setError(message);
          setLoading(false);
        }
      }
    }

    fetchModel();
    return () => {
      ignore = true;
    };
  }, [modelId, reloadKey]);

  const groupedEvaluations = useMemo(() => {
    const groups: Record<string, EvaluationResult[]> = {};
    (model?.evaluations || []).forEach((ev) => {
      if (!groups[ev.comparison_group]) groups[ev.comparison_group] = [];
      groups[ev.comparison_group].push(ev);
    });
    return groups;
  }, [model]);

  const linkedPapers = useMemo(() => {
    if (!model) return [];
    if (model.papers && model.papers.length > 0) return model.papers;
    return model.paper ? [model.paper] : [];
  }, [model]);

  const [copiedCmd, setCopiedCmd] = useState(false);

  const handleCopyInstall = async (cmd: string) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(cmd);
      } else {
        throw new Error("Clipboard API unavailable");
      }
      setCopiedCmd(true);
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = cmd;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setCopiedCmd(true);
      } catch {
        setCopiedCmd(false);
      }
    }
    setTimeout(() => setCopiedCmd(false), 2000);
  };

  if (loading) return <LoadingSkeleton type="detail" />;

  if (error || !model) {
    return (
      <div className="space-y-4">
        <Link
          href="/models"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          <span>&larr;</span> Back to Models
        </Link>
        <ErrorState
          title="Model Not Found or API Error"
          message={error || "Model could not be retrieved."}
          onRetry={() => {
            setLoading(true);
            setError(null);
            setReloadKey((p) => p + 1);
          }}
        />
      </div>
    );
  }

  const res = getPrimaryResourceMeta(model);
  const datasets = model.associated_datasets || [];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/models"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors"
        >
          <span>&larr;</span> Back to Models &amp; Papers
        </Link>
      </div>

      {/* A. Model Overview Header */}
      <div className="p-6 sm:p-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="space-y-3 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              {model.name}
            </h1>
            {model.version && !model.version.startsWith("NR") && model.version !== "Not reported" && (
              <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {model.version}
              </span>
            )}
            <InfoTooltip
              text={getModelTypeBadgeTooltip(model.model_type, model.model_key || model.name)}
              label={
                <Badge variant={getModelTypeVariant(model.model_type)} size="md">
                  {formatModelTypeBadge(model.model_type, model.model_key || model.name)}
                </Badge>
              }
            />
            <Badge variant={getRoleVariant(model.model_role)} size="md">
              {formatModelRole(model.model_role)}
            </Badge>
            {model.prediction_domain && (
              model.model_key === "deepbind" || model.name === "DeepBind" ? (
                <InfoTooltip
                  text="DeepBind predicts DNA- and RNA-binding sequence specificity through assay-specific binding scores. Binary TFBS classification represents the curated ENCODE evaluation context, not its entire capability."
                  label={
                    <Badge variant={getDomainVariant(model.prediction_domain)} size="md">
                      {formatPredictionDomain(model.prediction_domain)}
                    </Badge>
                  }
                />
              ) : (
                <Badge variant={getDomainVariant(model.prediction_domain)} size="md">
                  {formatPredictionDomain(model.prediction_domain)}
                </Badge>
              )
            )}
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            {model.description || model.architecture || "No description available."}
          </p>

          {/* Overview metadata grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Learning Paradigm</span>
              <span className="text-slate-800 dark:text-slate-200">{model.learning_paradigm || "Not reported"}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Pretrained Backbone</span>
              {model.backbone_model_id ? (
                <Link href={`/models/${model.backbone_model_id}`} className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                  {model.backbone_name || `Model #${model.backbone_model_id}`} &rarr;
                </Link>
              ) : (
                <span className="text-slate-800 dark:text-slate-200">{model.backbone_name || "None (trained from scratch)"}</span>
              )}
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block mb-1">Parameters</span>
              <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300 space-y-0.5">
                {model.model_key === "transbind" ? (
                  <>
                    <div>
                      <span className="text-slate-400">Backbone:</span>{" "}
                      <InfoTooltip
                        label="~1.21B (frozen)"
                        text={model.backbone_parameters || "1,208,141,824 Calculated ProtT5-XL-UniRef50 encoder-only parameters (frozen)."}
                      />
                    </div>
                    <div>
                      <span className="text-slate-400">Total:</span>{" "}
                      <InfoTooltip
                        label="NR"
                        text={splitParamDisplay(model.num_parameters, "NR").detail}
                      />
                    </div>
                    <div>
                      <span className="text-slate-400">Trainable backbone:</span>{" "}
                      <InfoTooltip
                        label="0"
                        text="ProtT5-XL-UniRef50 encoder parameters are frozen during downstream training."
                      />
                    </div>
                    <div>
                      <span className="text-slate-400">Trainable downstream:</span>{" "}
                      <InfoTooltip
                        label="NR"
                        text="3 Inception V2 blocks + 128/32 dense head are trainable; exact downstream parameter count is not reported."
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <span className="text-slate-400">Backbone:</span>{" "}
                      <InfoTooltip
                        label={splitParamDisplay(model.backbone_parameters, "NA").short}
                        text={splitParamDisplay(model.backbone_parameters, "NA").detail}
                      />
                    </div>
                    <div>
                      <span className="text-slate-400">Total:</span>{" "}
                      <InfoTooltip
                        label={splitParamDisplay(model.num_parameters, "NR").short}
                        text={splitParamDisplay(model.num_parameters, "NR").detail}
                      />
                    </div>
                    <div>
                      <span className="text-slate-400">Trainable:</span>{" "}
                      <InfoTooltip
                        label={splitParamDisplay(model.trainable_parameters, "NR").short}
                        text={splitParamDisplay(model.trainable_parameters, "NR").detail}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Input Modality &amp; Length</span>
              <span className="text-slate-800 dark:text-slate-200">{model.input_type || "NR"} ({model.input_length || "NR"})</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Output Signal</span>
              <span className="text-slate-800 dark:text-slate-200">{model.output_type || "NR"}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block">Inference Requirements</span>
              <span className="text-slate-800 dark:text-slate-200">{model.inference_requirements || "Standard model input"}</span>
            </div>
          </div>

          {model.prediction_tasks && model.prediction_tasks.length > 0 && (
            <div className="pt-1 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[11px] font-semibold text-slate-400 mr-1">Tasks:</span>
              {model.prediction_tasks.map((t) => (
                <Badge key={t} variant="slate">{t}</Badge>
              ))}
            </div>
          )}
        </div>

        {/* F. Official External Resource Links */}
        <div className="flex flex-wrap md:flex-col gap-2 self-start min-w-[190px]">
          {res && (
            <ExternalLink
              href={res.href}
              label={res.label}
              variant="button"
              className="w-full bg-slate-900 hover:bg-black text-white dark:bg-slate-800 dark:hover:bg-slate-700"
              icon={res.kind === "project" ? "🌐" : "📦"}
            />
          )}
          {model.zenodo_url && model.zenodo_url !== res?.href && (
            <ExternalLink
              href={model.zenodo_url}
              label={
                model.zenodo_url.includes("figshare")
                  ? "Weights & Data (Figshare)"
                  : "Archived Software"
              }
              variant="button"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
              icon="🗄️"
            />
          )}
          {model.huggingface_url && (
            <ExternalLink
              href={model.huggingface_url}
              label={
                model.model_key === "dnabert"
                  ? "Pretrained DNABERT-6 (Hugging Face)"
                  : model.model_key === "bert_tfbs"
                    ? "Pretrained DNABERT-2 Backbone (HF)"
                    : "Pretrained Model (HF)"
              }
              variant="button"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
              icon="🤗"
            />
          )}
          {model.web_server_url && (
            <ExternalLink
              href={model.web_server_url}
              label="Web Server"
              variant="button"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
              icon="🖥️"
            />
          )}
          {model.pypi_package && (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => handleCopyInstall(`pip install ${model.pypi_package}`)}
                aria-label={`Copy install command: pip install ${model.pypi_package}`}
                className="w-full px-3 py-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="truncate">pip install {model.pypi_package}</span>
                <span className="shrink-0 text-[10px] font-sans font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                  {copiedCmd ? (
                    "Copied!"
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                      Copy
                    </>
                  )}
                </span>
              </button>
              {model.model_key === "bpnet" && (
                <p className="text-[10px] text-slate-500 dark:text-slate-400 text-center">
                  Official setup: GPU + Docker/AnVIL (see GitHub)
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* B. Detailed Architecture Specifications */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>⚙️</span> Detailed Architecture Specifications
          </h2>
          <span className="text-[11px] text-slate-400">
            Conditional on architecture family; inherited vs newly added layers separated
          </span>
        </div>

        {(model.architecture_specs || []).length > 0 ? (
          <div className="space-y-4">
            {model.architecture_specs!.map((spec) => (
              <ArchitectureCard
                key={spec.id}
                spec={spec}
                isFoundation={model.model_role === "foundation_model"}
                isProtein={model.prediction_domain === "protein_dna_binding"}
              />
            ))}
          </div>
        ) : (
          <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            {model.architecture || "Detailed structured specs not reported."}
          </div>
        )}
      </section>

      {/* C. Evaluation Metrics & Performance */}
      <section className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>📊</span> Evaluation Metrics &amp; Performance ({(model.evaluations || []).length})
          </h2>
          <span className="text-[11px] text-slate-400">
            Grouped strictly by compatible prediction task, dataset, and protocol
          </span>
        </div>

        {Object.keys(groupedEvaluations).length === 0 ? (
          <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
            No structured evaluation records available.
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(groupedEvaluations).map(([group, rows]) => {
              const ablationRows = rows.filter((ev) => {
                const rt = (ev.result_type || "").toLowerCase();
                return rt.includes("ablation") || rt.includes("variant");
              });
              const primaryRows = rows.filter((ev) => !ablationRows.includes(ev));
              const visibleRows = primaryRows.length > 0 ? primaryRows : rows;
              const collapsibleAblations = primaryRows.length > 0 ? ablationRows : [];

              return (
              <div
                key={group}
                className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
              >
                <h3 className="text-xs font-bold tracking-wide text-indigo-600 dark:text-indigo-400">
                  Protocol Group: {formatComparisonGroup(group)}
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2 px-3 font-semibold">Metric</th>
                        <th className="py-2 px-3 font-semibold">Metric Value</th>
                        <th className="py-2 px-3 font-semibold">Variant &amp; Type</th>
                        <th className="py-2 px-3 font-semibold">Dataset &amp; Scope</th>
                        <th className="py-2 px-3 font-semibold">Protocol / Split</th>
                        <th className="py-2 px-3 font-semibold">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {visibleRows.map((ev) => (
                        <tr key={ev.id}>
                          <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200">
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
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-slate-800 dark:text-slate-200">{ev.model_variant}</div>
                            <Badge variant={ev.result_type === "Primary" ? "emerald" : "slate"}>
                              {ev.result_type}
                            </Badge>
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
                                label={ev.evaluation_split || ev.cross_validation || "Not reported"}
                                text={ev.experimental_conditions}
                              />
                            ) : (
                              ev.evaluation_split || ev.cross_validation || "Not reported"
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-slate-500">
                            {ev.source_reference}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {collapsibleAblations.length > 0 && (
                  <details className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 p-3">
                    <summary className="cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300 select-none">
                      Show Ablation &amp; Variant Results ({collapsibleAblations.length})
                    </summary>
                    <div className="overflow-x-auto mt-3">
                      <table className="w-full text-left text-xs">
                        <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                          {collapsibleAblations.map((ev) => (
                            <tr key={ev.id}>
                              <td className="py-2 px-3 font-semibold text-slate-800 dark:text-slate-200">
                                <InfoTooltip label={ev.metric_name} text={getMetricTooltip(ev.metric_name)} />
                              </td>
                              <td className="py-2 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                {ev.metric_value}
                              </td>
                              <td className="py-2 px-3">
                                <div className="font-medium text-slate-800 dark:text-slate-200">{ev.model_variant}</div>
                                <Badge variant="slate">{ev.result_type}</Badge>
                              </td>
                              <td className="py-2 px-3 text-slate-600 dark:text-slate-300">
                                {ev.evaluation_split || ev.cross_validation || "Not reported"}
                              </td>
                              <td className="py-2 px-3 text-[11px] text-slate-500">
                                {ev.source_reference}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                )}
              </div>
              );
            })}
          </div>
        )}
      </section>

      {/* D. Organisms & Biological Scope + E. Datasets & TFs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
            🧬 Organisms &amp; Biological Scope
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <SpecItem label="Pretraining Organism(s)" value={model.pretraining_organism} />
            <SpecItem label="Training Organism(s)" value={model.training_organism} />
            <SpecItem label="Fine-Tuning Organism(s)" value={model.fine_tuning_organism} />
            <SpecItem label="Evaluation Organism(s)" value={model.evaluation_organism} />
            <SpecItem label="Biological Study Organism(s)" value={model.study_organism} />
            <SpecItem label="Cell Line / Tissue Context" value={model.training_cell_line} />
          </div>
          {model.cross_species_applicability && (
            <div className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
              <span className="font-semibold block text-[11px] text-slate-400 mb-1">Cross-Species Applicability</span>
              {model.cross_species_applicability}
            </div>
          )}
        </div>

        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
            📁 Datasets &amp; Curated Transcription Factors
          </h2>

          <div className="space-y-2.5 text-xs">
            <div className="text-[11px] font-semibold text-slate-400">
              Associated Datasets ({datasets.length})
            </div>
            {datasets.length > 0 ? (
              datasets.map((ds) => {
                const dsRoleMap: Record<string, { label: string; tip?: string; variant: "emerald" | "blue" | "amber" | "slate" | "indigo" }> = {
                  pretraining: { label: "Pretraining", variant: "indigo" },
                  training_and_evaluation: { label: "Training & Evaluation", variant: "emerald" },
                  training_and_validation: { label: "Training & Validation", variant: "emerald" },
                  contrastive_pretraining_and_benchmark: { label: "Contrastive Pretraining & Benchmark", variant: "emerald" },
                  benchmark_evaluation: { label: "Benchmark Evaluation", variant: "blue" },
                  benchmark_comparator: { label: "Benchmark Comparator", variant: "blue", tip: "Evaluated as a comparison baseline on this benchmark." },
                  external_benchmark: { label: "Benchmark Evaluation", variant: "blue" },
                  pretrained_backbone_only: { label: "Pretrained Backbone Only", variant: "slate", tip: "Provides the inherited pretrained backbone for downstream models; standalone evaluation on this complete dataset has not been established." },
                  backbone_and_comparator_subset: { label: "Backbone & Comparator (159 datasets)", variant: "amber", tip: "Provides the pretrained backbone and was independently evaluated as a baseline on the 159-dataset subset." },
                  comparator_subset: { label: "Benchmark Comparator (159-set)", variant: "blue", tip: "Evaluated as a comparison baseline on the 159-dataset subset." },
                  comparator_only: { label: "Comparator (57 matched targets)", variant: "blue", tip: "Evaluated as a comparator on 57 matched K562 targets in the BioSeq2Seq comparative experiment (Figure 7)." },
                  subset_benchmark: { label: "Benchmark Subset (159/165)", variant: "amber", tip: "159 of the 165 datasets retained after excluding six datasets with fewer than 100 test samples." },
                  derived_dataset_unverified_overlap: { label: "Related Data Source", variant: "slate", tip: "Reports using maxATAC-curated ENCODE TF-binding data; exact file-level correspondence has not been independently verified." },
                };
                const roleMeta = ds.role ? dsRoleMap[ds.role] : undefined;
                return (
                  <div key={ds.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{ds.name}</span>
                        {roleMeta && (
                          <span className="inline-flex items-center gap-1">
                            <Badge variant={roleMeta.variant}>{roleMeta.label}</Badge>
                            {roleMeta.tip && <InfoTooltip iconOnly text={roleMeta.tip} />}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 flex flex-wrap gap-1.5 mt-1">
                        <Badge variant={getSourceVariant(ds.source)}>{ds.source || "Dataset"}</Badge>
                        <span>{ds.data_type}</span>
                        <span>• {ds.organism}</span>
                        {ds.accession && <span>• {ds.accession}</span>}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 justify-end">
                      {ds.download_url && (
                        <ExternalLink
                          href={ds.download_url}
                          label={ds.download_url_label || "Access"}
                          variant="pill"
                          color="blue"
                        />
                      )}
                      {ds.secondary_url && (
                        <ExternalLink
                          href={ds.secondary_url}
                          label={ds.secondary_url_label || "Archive"}
                          variant="pill"
                          color="indigo"
                        />
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-slate-400 italic">No linked datasets.</p>
            )}
          </div>

          {model.prediction_domain !== "protein_dna_binding" && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 font-semibold block text-[11px] mb-2">
                Curated TF Associations ({model.transcription_factors.length}):
              </span>
              {model.transcription_factors.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {model.transcription_factors.map((tf) => (
                    <Link
                      key={tf.id}
                      href="/tf-explorer"
                      className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-medium hover:bg-emerald-100 dark:hover:bg-emerald-900 transition-colors"
                    >
                      <span className="font-bold">{tf.name}</span>{" "}
                      <span className="text-[10px] italic">({tf.organism})</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-slate-400 italic text-xs">
                  No individual curated TF entries linked in the curated TF directory for this model.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* F. Linked Literature & Preprints */}
      {linkedPapers.length > 0 && (
        <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
            📚 Linked Publications &amp; Preprints ({linkedPapers.length})
          </h2>

          {linkedPapers.map((p) => (
            <div key={p.id} className="space-y-2.5 text-xs pb-4 border-b last:border-b-0 last:pb-0 border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{p.title}</h3>
                <Badge variant={p.publication_status === "Preprint" ? "slate" : "emerald"}>
                  {p.publication_status || "Published"} ({p.year})
                </Badge>
              </div>
              <p className="text-slate-600 dark:text-slate-400">
                <span className="font-semibold">Authors:</span> {p.authors || "Not reported"} •{" "}
                <span className="font-semibold">Venue:</span> {p.journal || "Preprint"}
              </p>
              {p.abstract && (
                <p className="text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-100 dark:border-slate-800 leading-relaxed">
                  {p.abstract}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {p.doi && (
                  <ExternalLink href={`https://doi.org/${p.doi}`} label={p.doi} prefix="DOI" variant="pill" color="blue" />
                )}
                {p.pubmed_id && (
                  <ExternalLink href={`https://pubmed.ncbi.nlm.nih.gov/${p.pubmed_id}/`} label={p.pubmed_id} prefix="PMID" variant="pill" color="emerald" />
                )}
                {p.arxiv_id && (
                  <ExternalLink href={`https://arxiv.org/abs/${p.arxiv_id}`} label={p.arxiv_id} prefix="arXiv" variant="pill" color="indigo" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="p-4 bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
        <div>
          <span className="font-semibold">Data Provenance:</span>{" "}
          {model.data_source === "manual_curation" ? "Manual curation" : model.data_source}
          {model.curation_notes && ` — ${model.curation_notes}`}
        </div>
        <div className="font-mono">Model ID: {model.id}</div>
      </div>
    </div>
  );
}
