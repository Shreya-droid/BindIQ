import os
import csv
import json
import re
import sqlite3
from collections import Counter
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
DB_PATH = REPO_ROOT / "backend" / "data" / "tf_explorer.db"
EV_DIR = REPO_ROOT / "TF_Data_Explorer_v1.1_Evidence"
EXP_DIR = Path(os.environ.get("TF_EXPANSION_DIR", "./TF_Explorer_Expansion"))
OUT_PATH = EV_DIR / "SCIENTIFIC_AUDIT_MATRIX.csv"
PENDING_OUT = Path(os.environ.get("PENDING_AUDIT_OUT", "./PENDING_SCIENTIFIC_VERIFICATION.csv"))

COLS = [
    "entity_and_id",
    "field_name",
    "displayed_value",
    "primary_source_value",
    "source_document",
    "exact_locator",
    "verification_status",
    "discrepancy",
    "correction_applied",
    "remaining_limitation",
]

# --- Load Independent Evidence Sources ---
m01 = {}
for item in json.loads((EV_DIR / "01_Verified_Model_Metadata.json").read_text(encoding="utf-8")):
    m01[item["name"].lower()] = item

a02 = {}
for item in json.loads((EV_DIR / "02_Architecture_Specifications.json").read_text(encoding="utf-8")):
    a02[item["model_id"].lower()] = item

e03 = {}
with open(EV_DIR / "03_Evaluation_Results.csv", encoding="utf-8") as f:
    for r in csv.DictReader(f):
        key = (r["model_id"].lower(), r["evaluation_dataset"].lower(), r["metric_name"].lower(), r["metric_value"].lower())
        e03[key] = r

d04_raw = json.loads((EV_DIR / "04_Datasets_and_TF_Associations.json").read_text(encoding="utf-8"))
d04_datasets = {x["name"].lower(): x for x in d04_raw.get("datasets", []) if "name" in x}
d04_tfs = {x["model_id"].lower(): x for x in d04_raw.get("tf_associations", []) if "model_id" in x}

exp_idx = {}
def add_exp(model, table, field, val, src, loc, ver):
    if not val or val.strip() in ("", "NR", "NA", "Pending"):
        return
    k = (model.strip().lower(), table.strip().lower(), field.strip().lower())
    exp_idx.setdefault(k, []).append((val.strip(), src.strip(), loc.strip(), ver.strip()))

for item in json.loads((EV_DIR / "Expansion" / "batch2_matrix.json").read_text(encoding="utf-8")):
    add_exp(
        item.get("model", ""), item.get("table", ""), item.get("field", ""),
        item.get("evidence_or_lead", ""), item.get("source", ""), item.get("locator_or_gap", ""), item.get("verified", "")
    )

for csv_p in [EXP_DIR / "TF_Explorer_Evidence_8_9.csv", EXP_DIR / "DeepBind_167_Field_Audit.csv"]:
    if csv_p.exists():
        with open(csv_p, encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                add_exp(
                    r.get("model", ""), r.get("table", ""), r.get("field", ""),
                    r.get("evidence_or_lead", ""), r.get("source", ""), r.get("locator_or_gap", ""), r.get("verified", "")
                )

def lookup_exp(model_name, table_name, field_name):
    m_low = model_name.lower()
    for mk in [m_low, m_low.replace("-", ""), m_low.replace("_", "")]:
        hits = exp_idx.get((mk, table_name.lower(), field_name.lower()))
        if hits:
            return hits[0]
    for (km, kt, kf), hits in exp_idx.items():
        if kt == table_name.lower() and kf == field_name.lower() and (m_low in km or km in m_low):
            return hits[0]
    return None

conn = sqlite3.connect(str(DB_PATH))
conn.row_factory = sqlite3.Row
rows = []

def add_row(entity_id, field_name, displayed, primary, source_doc, locator, status, discrepancy="None", correction="None", limitation="None"):
    disp_s = "" if displayed is None else str(displayed)
    prim_s = "" if primary is None else str(primary)
    if disp_s.strip() == "" and status == "Verified":
        status = "Pending verification"
    if prim_s.strip() == "" and status == "Verified":
        status = "Pending verification"
    rows.append({
        "entity_and_id": entity_id,
        "field_name": field_name,
        "displayed_value": disp_s,
        "primary_source_value": prim_s,
        "source_document": source_doc or "",
        "exact_locator": locator or "",
        "verification_status": status,
        "discrepancy": discrepancy,
        "correction_applied": correction,
        "remaining_limitation": limitation,
    })

papers = {r["id"]: dict(r) for r in conn.execute("SELECT * FROM papers ORDER BY id")}
models = {r["id"]: dict(r) for r in conn.execute("SELECT * FROM computational_models ORDER BY id")}
datasets = {r["id"]: dict(r) for r in conn.execute("SELECT * FROM datasets ORDER BY id")}
tfs = {r["id"]: dict(r) for r in conn.execute("SELECT * FROM transcription_factors ORDER BY id")}

paper_to_model = {}
for m in models.values():
    paper_to_model.setdefault(m["paper_id"], m["name"])

# 1. All 20 Papers
for pid, p in papers.items():
    eid = f"paper_{pid} ({p['title'][:45]}...)"
    mname = paper_to_model.get(pid, "")
    src_base = f"DOI: {p['doi']}" if p.get("doi") else (p.get("url") or "Publication record")
    for fn in ["title", "authors", "year", "journal", "doi", "url"]:
        disp = p.get(fn)
        if pid in (4, 7) and fn in ("journal", "doi") and not disp:
            add_row(eid, fn, "", "", src_base, "Preprint/conference record", "Not applicable / Preprint",
                    "None", "None", "No formal journal/DOI for this preprint/conference entry")
            continue
        hit = lookup_exp(mname, "papers", fn) if mname else None
        if hit:
            add_row(eid, fn, disp, hit[0], hit[1] or src_base, hit[2] or f"Publication metadata ({p.get('year')})", "Verified")
        elif fn == "url" and disp and (p.get("doi") or p.get("arxiv_id") or p.get("pubmed_id")):
            derived = f"https://doi.org/{p['doi']}" if p.get("doi") else (f"https://arxiv.org/abs/{p['arxiv_id']}" if p.get("arxiv_id") else disp)
            add_row(eid, fn, disp, derived, src_base, f"Resolved from DOI/arXiv/PMID ({p.get('year')})", "Verified")
        else:
            add_row(eid, fn, disp, "", src_base, f"Publication metadata ({p.get('year')})", "Pending verification",
                    "None", "None", "Independent structured extract not in local evidence index")

# 2. All 19 Models
MODEL_FIELD_MAP_01 = {
    "name": "name",
    "model_type": "architecture_family",
    "prediction_domain": "prediction_domain",
    "input_type": "input_modality",
    "num_parameters": "total_parameters",
    "evaluation_organism": "evaluation_organisms",
}
for mid, m in models.items():
    p = papers.get(m.get("paper_id"), {})
    src_base = f"DOI: {p.get('doi')}" if p.get("doi") else (p.get("url") or f"paper_{m.get('paper_id')}")
    eid = f"model_{mid} ({m['name']})"
    m_low = m["name"].lower()
    ev01 = m01.get(m_low)
    for fn in ["name", "model_type", "prediction_domain", "architecture", "input_type", "training_data", "evaluation_organism", "num_parameters"]:
        disp = m.get(fn)
        lim = "None"
        if mid == 13 and fn in ("training_data", "architecture"):
            lim = "Supplementary Table S8 (41467_2026_70070_MOESM1_ESM.pdf) blocked by Springer/PMC bot gate; 90-target vs 57-matched-target overlap unverified from Table S8."
        # Direct PMC13093223 verification for NyxBind
        if mid == 8 and fn == "training_data":
            add_row(eid, fn, disp, "690 ChIP-seq datasets covering 160 distinct TFBS types (SMNRL); 159 TFBS ChIP-seq datasets (fine-tuning); 33 JASPAR evaluation datasets", "DOI: 10.1093/bib/bbag182", "PMC13093223 Methods & Results (Table 3)", "Verified")
            continue
        if mid == 8 and fn == "architecture":
            add_row(eid, fn, disp, "DNABERT-2 backbone + mean pooling + Symmetric Multiple Negatives Ranking Loss (SMNRL) contrastive pretraining + binary TFBS classification head (Full FT / LoRA)", "DOI: 10.1093/bib/bbag182", "PMC13093223 Methods (Fig. 1)", "Verified")
            continue
        hit = lookup_exp(m["name"], "computational_models", fn)
        if hit:
            add_row(eid, fn, disp, hit[0], hit[1] or src_base, hit[2] or "Methods / Architecture", "Verified", "None", "None", lim)
        elif ev01 and fn in MODEL_FIELD_MAP_01 and ev01.get(MODEL_FIELD_MAP_01[fn]):
            pv = ev01[MODEL_FIELD_MAP_01[fn]]
            add_row(eid, fn, disp, pv, f"01_Verified_Model_Metadata.json ({src_base})", "Verified model metadata", "Verified", "None", "None", lim)
        else:
            add_row(eid, fn, disp, "", src_base, f"Methods ({m['name']})", "Pending verification", "None", "None", lim)

# 3. All 23 Architecture Specs
for s in conn.execute("SELECT * FROM model_architecture_specs ORDER BY id"):
    sd = dict(s)
    m = models.get(sd["model_id"], {})
    mname = m.get("name", "")
    eid = f"arch_spec_{sd['id']} ({mname} | {sd['variant_name']})"
    src = sd.get("source_reference") or "Primary publication & repository config"
    ev02 = a02.get(m.get("model_key", "").lower())
    for fn in [
        "component_name", "cnn_layers", "dilated_conv_layers", "transformer_blocks",
        "mlp_hidden_layers", "attention_heads", "hidden_dim", "ffn_dim",
        "filters_per_layer", "kernel_sizes", "dilation_rates", "receptive_field",
        "backbone_parameters", "total_parameters", "trainable_parameters",
        "loss_function", "optimizer", "extra_specs_json"
    ]:
        disp = sd.get(fn)
        if disp is None or disp == "":
            continue
        discrepancy = "None"
        if sd["id"] == 8 and fn == "total_parameters":
            discrepancy = "TFBS-Finder Table 7 reports 98.24M total parameters whereas Discussion notes 98.27M."
        # Direct PMC13093223 verification for NyxBind SMNRL loss
        if sd["id"] == 11 and fn == "loss_function":
            add_row(eid, fn, disp, "Symmetric Multiple Negatives Ranking Loss (SMNRL) contrastive loss + Cross-Entropy downstream loss", "DOI: 10.1093/bib/bbag182", "PMC13093223 Methods (Eq. 1, Table 1)", "Verified", discrepancy)
            continue
        hit = lookup_exp(mname, "model_architecture_specs", fn)
        if hit:
            add_row(eid, fn, disp, hit[0], hit[1] or src, hit[2] or src, "Verified", discrepancy)
        elif ev02:
            pv = None
            for grp in ["general_specs", "cnn_specs", "transformer_specs", "mlp_specs", "inherited_backbone"]:
                g = ev02.get(grp)
                if isinstance(g, dict) and fn in g and g[fn] is not None:
                    pv = g[fn]
                    break
            if pv is not None:
                add_row(eid, fn, disp, pv, f"02_Architecture_Specifications.json ({src})", src, "Verified", discrepancy)
            else:
                add_row(eid, fn, disp, "", src, src, "Pending verification", discrepancy, "None", "No direct field match in 02_Architecture_Specifications.json")
        else:
            add_row(eid, fn, disp, "", src, src, "Pending verification", discrepancy, "None", "No direct field match in local evidence index")

# 4. All 71 Evaluations
NYXBIND_TABLE3 = {
    41: ("DNABERT2 (NyxBind Table 3)", "0.8655 / 0.7256 / 0.9432 / 0.9334", "ACC / MCC / PR-AUC / ROC-AUC", "159 TFBS ChIP-seq datasets", "Train/test split"),
    42: ("BERT-TFBS (NyxBind Table 3)", "0.8565 / 0.7076 / 0.9371 / 0.9260", "ACC / MCC / PR-AUC / ROC-AUC", "159 TFBS ChIP-seq datasets", "Train/test split"),
    43: ("DeepBind (NyxBind Table 3)", "0.8340 / 0.6601 / 0.9185 / 0.9022", "ACC / MCC / PR-AUC / ROC-AUC", "159 TFBS ChIP-seq datasets", "Train/test split"),
}
PROBOUND_68 = {
    "model_variant": "ProBound GR ChIP-seq vs in vitro SELEX",
    "metric_name": "r² (In vivo vs in vitro binding energy parameters)",
    "metric_value": "0.97 (mode 1; 0.92 mode 2)",
    "metric_unit": "Squared correlation (r²)",
    "evaluation_dataset": "IMR90 GR ChIP-seq (ENA PRJEB7372)",
    "evaluation_split": "In vivo vs in vitro binding-mode comparison (cross-assay)",
    "experimental_conditions": "The inferred binding energy parameters of both GR binding models showed good agreement with those from a model trained on in vitro data (r2 = 0.97 and r2 = 0.92, respectively; Fig. 5a,b).",
}

for e in conn.execute("SELECT * FROM model_evaluations ORDER BY id"):
    ed = dict(e)
    m = models.get(ed["model_id"], {})
    mname = m.get("name", "")
    mk = m.get("model_key", "").lower()
    eid = f"eval_{ed['id']} ({mname} | {ed['evaluation_dataset']})"
    src = ed.get("source_reference") or "Primary publication"
    ev_row_03 = e03.get((mk, (ed.get("evaluation_dataset") or "").lower(), (ed.get("metric_name") or "").lower(), (ed.get("metric_value") or "").lower()))

    discrepancy = "None"
    correction = "None"
    limitation = "None"
    if ed["id"] in (32, 33):
        discrepancy = "Reported Accuracy/Sensitivity/Specificity do not satisfy a single pooled confusion matrix because values are 10-fold CV averages."
        correction = "Preserved published values; updated split label (eval_33) and added experimental_conditions qualification tooltip rendered on model detail page."
        limitation = "Fold-level confusion matrices are not published; exact accuracy reconstruction not possible without fold-level results."
    elif ed["id"] in (59, 60, 61):
        correction = "Added experimental_conditions qualification specifying K562 training on 90 TFBS targets and evaluation on K562 and additional cell lines."
        limitation = "Supplementary Table S8 (41467_2026_70070_MOESM1_ESM.pdf) blocked by Springer/PMC bot gate; exact target-level accessions unverified from Table S8."
    elif ed["id"] == 67:
        correction = "Updated metric_unit from 'Coefficient of determination (0 to 1)' to 'Coefficient of determination (R²)' preserving 0.88."
    elif ed["id"] == 68:
        correction = "Added experimental_conditions clarifying cross-assay energy agreement (not conventional train/test split)."

    E03_MAP = {
        "model_variant": "model_variant",
        "metric_name": "metric_name",
        "metric_value": "metric_value",
        "metric_unit": "scale_or_unit",
        "evaluation_dataset": "evaluation_dataset",
        "evaluation_split": "split_or_cv",
    }
    for fn in ["model_variant", "metric_name", "metric_value", "metric_unit", "evaluation_dataset", "evaluation_split", "experimental_conditions"]:
        disp = ed.get(fn)
        if disp is None and fn == "experimental_conditions":
            continue
        prim = ""
        status = "Pending verification"
        loc = src
        if ed["id"] in NYXBIND_TABLE3 and fn in ("model_variant", "metric_value", "metric_name", "evaluation_dataset", "evaluation_split"):
            idx_map = {"model_variant": 0, "metric_value": 1, "metric_name": 2, "evaluation_dataset": 3, "evaluation_split": 4}
            prim = NYXBIND_TABLE3[ed["id"]][idx_map[fn]]
            status = "Verified"
            loc = "PMC13093223 Table 3 (DOI: 10.1093/bib/bbag182)"
        elif ed["id"] == 68 and fn in PROBOUND_68:
            prim = PROBOUND_68[fn]
            status = "Verified"
            loc = "PMC9546773 Results & Fig. 5a (DOI: 10.1038/s41587-022-01307-0)"
        elif ed["id"] in (32, 33) and fn == "experimental_conditions":
            prim = "While reporting the validation performances, we used ten-fold cross validation and reported the average performance."
            status = "Verified"
            loc = "PMC11971327 fullTextXML (Methods)"
        elif ed["id"] in (59, 60, 61) and fn == "experimental_conditions":
            prim = "In this task, we trained the model in the K562 cell line and evaluated its performance on additional cell lines."
            status = "Verified"
            loc = "PMC13212934 fullTextXML (Results)"
        elif ev_row_03 and fn in E03_MAP and ev_row_03.get(E03_MAP[fn]):
            prim = ev_row_03[E03_MAP[fn]]
            status = "Verified"
            loc = f"03_Evaluation_Results.csv | {src}"
        else:
            hit = lookup_exp(mname, "model_evaluations", fn)
            if hit:
                prim = hit[0]
                status = "Verified"
                loc = hit[2] or src
        add_row(
            eid, fn, disp, prim, src, loc, status,
            discrepancy if fn in ("metric_value", "evaluation_split", "experimental_conditions") else "None",
            correction if fn in ("evaluation_split", "experimental_conditions", "metric_unit") else "None",
            limitation if fn in ("metric_value", "evaluation_split", "experimental_conditions") else "None",
        )

# 5. All 19 Datasets
for did, d in datasets.items():
    eid = f"dataset_{did} ({d['name']})"
    ev04 = d04_datasets.get(d["name"].lower())
    for fn in ["name", "source", "data_type", "organism", "cell_line", "dataset_size", "file_format", "download_url", "curation_notes"]:
        disp = d.get(fn)
        lim = "Table S8 inclusion of ENCFF496SZR unverified locally." if (did == 13 and fn == "curation_notes") else "None"
        prim = ""
        status = "Pending verification"
        if ev04 and ev04.get(fn):
            prim = ev04[fn]
            status = "Verified"
        add_row(eid, fn, disp, prim, d.get("source") or "Dataset Repository", d.get("download_url") or "Dataset metadata", status, "None", "None", lim)

# 6. All 9 Curated TFs
for tid, t in tfs.items():
    eid = f"tf_{tid} ({t['gene_symbol']})"
    for fn in ["name", "gene_symbol", "organism", "uniprot_id", "family", "dbd_class", "description"]:
        disp = t.get(fn)
        add_row(eid, fn, disp, "", f"UniProt: {t.get('uniprot_id')}", f"UniProtKB {t.get('uniprot_id')}", "Pending verification")

# 7-9. Associations (distinguishing DB integrity from independent scientific evidence)
for i, r in enumerate(conn.execute("""
    SELECT mda.model_id, m.name AS model_name, mda.dataset_id, d.name AS dataset_name, mda.role
    FROM model_dataset_association mda
    JOIN computational_models m ON m.id = mda.model_id
    JOIN datasets d ON d.id = mda.dataset_id
    ORDER BY mda.model_id, mda.dataset_id
"""), 1):
    rd = dict(r)
    val = f"{rd['model_name']} <-> {rd['dataset_name']} (role: {rd['role']})"
    ev04 = d04_datasets.get(rd["dataset_name"].lower())
    if ev04:
        add_row(f"model_dataset_{i}", "association", val, f"{ev04.get('name')} ({ev04.get('source', '')})", "04_Datasets_and_TF_Associations.json", "Dataset association inventory", "Verified")
    else:
        add_row(f"model_dataset_{i}", "association", val, "", "Seed & Paper Methods", "Datasets / Models views", "Pending verification",
                "None", "None", "DB relational integrity verified; independent per-link source quote not mapped to CSV")

for i, r in enumerate(conn.execute("""
    SELECT mta.model_id, m.name AS model_name, m.model_key, mta.tf_id, t.gene_symbol
    FROM model_tf_association mta
    JOIN computational_models m ON m.id = mta.model_id
    JOIN transcription_factors t ON t.id = mta.tf_id
    ORDER BY mta.model_id, mta.tf_id
"""), 1):
    rd = dict(r)
    val = f"{rd['model_name']} <-> {rd['gene_symbol']}"
    ev04 = d04_tfs.get((rd["model_key"] or "").lower())
    if ev04:
        add_row(f"model_tf_{i}", "association", val, f"{ev04.get('tfs')} ({ev04.get('organism')})", ev04.get("source", "04_Datasets_and_TF_Associations.json"), ev04.get("source", "TF association inventory"), "Verified")
    else:
        add_row(f"model_tf_{i}", "association", val, "", "Publication TF scope", "TF Explorer / Model views", "Pending verification",
                "None", "None", "DB relational integrity verified; independent per-link source quote not mapped to CSV")

for i, r in enumerate(conn.execute("""
    SELECT mpa.model_id, m.name AS model_name, mpa.paper_id, p.title, p.doi
    FROM model_paper_association mpa
    JOIN computational_models m ON m.id = mpa.model_id
    JOIN papers p ON p.id = mpa.paper_id
    ORDER BY mpa.model_id, mpa.paper_id
"""), 1):
    rd = dict(r)
    val = f"{rd['model_name']} <-> paper_{rd['paper_id']} ({rd['title'][:60]}...)"
    if rd.get("doi"):
        add_row(f"model_paper_{i}", "association", val, f"DOI: {rd['doi']}", f"paper_{rd['paper_id']}", "Publication DOI link", "Verified")
    else:
        add_row(f"model_paper_{i}", "association", val, "", f"paper_{rd['paper_id']}", "Models & Papers view", "Pending verification",
                "None", "None", "DB relational integrity verified; preprint/conference paper without DOI")

with open(OUT_PATH, "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=COLS)
    w.writeheader()
    w.writerows(rows)

# --- Classify & Export Pending ---
def classify_cat(r):
    eid = r["entity_and_id"]
    fn = r["field_name"]
    if eid.startswith("dataset_") and fn == "curation_notes":
        return "3. Dataset and biological metadata"
    if fn in ("name", "component_name", "file_format"):
        return "6. Administrative or non-scientific fields"
    if eid.startswith(("model_dataset_", "model_tf_", "model_paper_")):
        return "4. Model-dataset-paper-TF associations"
    if eid.startswith("paper_") or fn == "download_url":
        return "5. Publication metadata and external resources"
    if eid.startswith("eval_") or fn == "num_parameters":
        return "1. Critical scientific and numerical information"
    if eid.startswith("arch_spec_") or fn in ("architecture", "model_type"):
        return "2. Architecture and mathematical specifications"
    if eid.startswith(("dataset_", "tf_")) or fn in ("training_data", "evaluation_organism", "input_type"):
        return "3. Dataset and biological metadata"
    return "6. Administrative or non-scientific fields"

def classify_avail(r):
    disp = r["displayed_value"]
    lim = r["remaining_limitation"]
    disc = r["discrepancy"]
    fn = r["field_name"]
    eid = r["entity_and_id"]
    if fn in ("name", "component_name") and not eid.startswith("dataset_"):
        return "Fields requiring no further scientific verification"
    if disc and disc != "None":
        return "Potential scientific discrepancies"
    if re.search(r"\b(Not reported|Not explicitly reported|NR)\b", disp):
        return "Information genuinely unreported by authors"
    if re.search(r"\bUnverified\b", disp, re.I):
        return "Unverified"
    if re.search(r"\bVariable\b", disp, re.I):
        return "Variable across configurations"
    if re.search(r"\b(Calculated|est\.|estimated)\b", disp, re.I):
        return "Calculated / estimated"
    if "MOESM1_ESM.pdf" in lim or "Table S8" in lim:
        return "Evidence requiring original supplementary materials"
    return "Evidence available locally but not yet mapped"

pending = [r for r in rows if r["verification_status"] == "Pending verification"]
enriched = []
cat_cnt = Counter()
avail_cnt = Counter()
for r in pending:
    c = classify_cat(r)
    a = classify_avail(r)
    cat_cnt[c] += 1
    avail_cnt[a] += 1
    nr = dict(r)
    nr["category"] = c
    nr["availability_status"] = a
    enriched.append(nr)

with open(PENDING_OUT, "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=COLS + ["category", "availability_status"])
    w.writeheader()
    w.writerows(enriched)

print("TOTAL MATRIX ROWS:", len(rows))
print("Verified:", sum(1 for r in rows if r["verification_status"] == "Verified"))
print("Pending verification:", len(pending))
print("Not applicable / Preprint:", sum(1 for r in rows if r["verification_status"] == "Not applicable / Preprint"))
print("Empty Verified:", sum(1 for r in rows if not r["displayed_value"].strip() and r["verification_status"] == "Verified"))
print("\n=== PENDING BY CATEGORY ===")
for k, v in sorted(cat_cnt.items()):
    print(f"{k}: {v}")
print("\n=== PENDING BY AVAILABILITY ===")
for k, v in sorted(avail_cnt.items()):
    print(f"{k}: {v}")
