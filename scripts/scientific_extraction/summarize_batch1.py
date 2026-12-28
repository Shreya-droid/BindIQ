import json
import os
import statistics
import zipfile
import xml.etree.ElementTree as ET

EXP_DIR = os.environ.get("TF_EXPANSION_DIR", "./TF_Explorer_Expansion")
MATRIX_PATH = os.environ.get("BATCH1_MATRIX_PATH", "./batch1_matrix.json")
OUT_PATH = os.environ.get("BATCH1_BRIEF_OUT", "./batch1_evidence_brief.txt")


def read_xlsx_sheets(path: str) -> dict[str, list[list[str]]]:
    ns_main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    ns_rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    with zipfile.ZipFile(path) as zf:
        shared = []
        if "xl/sharedStrings.xml" in zf.namelist():
            sroot = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in sroot.findall(f"{{{ns_main}}}si"):
                shared.append("".join(t.text or "" for t in si.iter(f"{{{ns_main}}}t")))
        wb = ET.fromstring(zf.read("xl/workbook.xml"))
        rels = ET.fromstring(zf.read("xl/_rels/workbook.xml.rels"))
        rid_to_target = {r.attrib["Id"]: r.attrib["Target"] for r in rels}
        out = {}
        for sh in wb.findall(f".//{{{ns_main}}}sheet"):
            name = sh.attrib["name"]
            rid = sh.attrib[f"{{{ns_rel}}}id"]
            target = rid_to_target[rid]
            if not target.startswith("xl/"):
                target = "xl/" + target.lstrip("/")
            sroot = ET.fromstring(zf.read(target))
            rows = []
            for row in sroot.findall(f".//{{{ns_main}}}row"):
                vals = []
                for c in row.findall(f"{{{ns_main}}}c"):
                    t = c.attrib.get("t", "")
                    v_el = c.find(f"{{{ns_main}}}v")
                    is_el = c.find(f"{{{ns_main}}}is")
                    if t == "s" and v_el is not None and v_el.text is not None:
                        vals.append(shared[int(v_el.text)])
                    elif t == "inlineStr" and is_el is not None:
                        vals.append("".join(x.text or "" for x in is_el.iter(f"{{{ns_main}}}t")))
                    elif v_el is not None and v_el.text is not None:
                        vals.append(v_el.text)
                    else:
                        vals.append("")
                if any(vals):
                    rows.append(vals)
            out[name] = rows
    return out


# 1. Compute EpiXFormer Table S3 stats
ep = read_xlsx_sheets(os.path.join(EXP_DIR, "01_EpiXFormer/EpiXFormer.xlsx"))
t3 = ep["Table S3"]
tf_rows, ns_rows = [], []
for r in t3[3:]:
    if len(r) >= 10 and r[0] and r[1]:
        try:
            tf_rows.append([float(r[i]) for i in range(1, 8)])
        except ValueError:
            pass
    if len(r) >= 20 and r[10] and r[11]:
        try:
            ns_rows.append([float(r[i]) for i in range(11, 18)])
        except ValueError:
            pass

all_ep = tf_rows + ns_rows
metrics = ["AUROC", "AUPRC", "Accuracy", "Recall", "Precision", "F1", "MCC"]
print(f"EpiXFormer Table S3: TF_pairs={len(tf_rows)}, nsDBP_pairs={len(ns_rows)}, total={len(all_ep)}")
for label, grp in [("All", all_ep), ("TFs", tf_rows), ("ns-DBPs", ns_rows)]:
    means = {m: round(statistics.mean(x[i] for x in grp), 4) for i, m in enumerate(metrics)}
    medians = {m: round(statistics.median(x[i] for x in grp), 4) for i, m in enumerate(metrics)}
    print(f"  {label} mean: {means}")
    print(f"  {label} median: {medians}")

# 2. Compute maxATAC s002 Round Robin & s003 scATAC stats
s2 = read_xlsx_sheets(os.path.join(EXP_DIR, "02_maxATAC/maxATACSUPPLEMENTARY/pcbi.1010863.s002.xlsx"))
rr = s2["Round Robin Benchmarking Result"]
rr_aupr, rr_p5, rr_p10, rr_log2 = [], [], [], []
rr_tfs, rr_cts = set(), set()
for r in rr[1:]:
    if len(r) >= 6 and r[2]:
        try:
            rr_tfs.add(r[0])
            rr_cts.add(r[1])
            rr_aupr.append(float(r[2]))
            rr_p5.append(float(r[3]))
            rr_p10.append(float(r[4]))
            rr_log2.append(float(r[5]))
        except ValueError:
            pass
print(f"\nmaxATAC Round Robin: pairs={len(rr_aupr)}, TFs={len(rr_tfs)}, CTs={len(rr_cts)}")
print(f"  AUPR: median={statistics.median(rr_aupr):.4f}, mean={statistics.mean(rr_aupr):.4f}")
print(f"  Prec@5%Rec: median={statistics.median(rr_p5):.4f}, mean={statistics.mean(rr_p5):.4f}")
print(f"  Prec@10%Rec: median={statistics.median(rr_p10):.4f}, mean={statistics.mean(rr_p10):.4f}")
print(f"  log2FC: median={statistics.median(rr_log2):.4f}, mean={statistics.mean(rr_log2):.4f}")

s3 = read_xlsx_sheets(os.path.join(EXP_DIR, "02_maxATAC/maxATACSUPPLEMENTARY/pcbi.1010863.s003.xlsx"))
sc = s3["scATAC Performance"]
sc_vals, bulk_vals, motif_vals = [], [], []
for r in sc[1:]:
    if len(r) >= 5 and r[2]:
        try:
            sc_vals.append(float(r[2]))
            bulk_vals.append(float(r[3]))
            motif_vals.append(float(r[4]))
        except ValueError:
            pass
print(f"\nmaxATAC scATAC (n={len(sc_vals)} pairs): scATAC median={statistics.median(sc_vals):.4f} (mean={statistics.mean(sc_vals):.4f}), Bulk median={statistics.median(bulk_vals):.4f} (mean={statistics.mean(bulk_vals):.4f}), Motif median={statistics.median(motif_vals):.4f}")

# 3. Dump compact batch1_evidence_brief.txt grouped by model -> table -> field
rows = json.load(open(MATRIX_PATH))
by_model = {}
for r in rows:
    m = r.get("model", "")
    if m in ("EpiXFormer", "maxATAC", "deepTFBS", "HAMPLE"):
        by_model.setdefault(m, []).append(r)

with open(OUT_PATH, "w", encoding="utf-8") as f:
    for m in ["EpiXFormer", "maxATAC", "deepTFBS", "HAMPLE"]:
        f.write(f"\n==================== {m} ({len(by_model.get(m, []))} rows) ====================\n")
        for r in by_model.get(m, []):
            val = (r.get("evidence_or_lead") or "").replace("\n", " ")
            src = (r.get("source") or "").replace("\n", " ")
            loc = (r.get("locator_or_gap") or "").replace("\n", " ")
            f.write(f"[{r.get('table')}.{r.get('field')}] ({r.get('variant_scope')}) | {r.get('classification')} | {val} || SRC: {src} | {loc}\n")

print(f"\nWrote {OUT_PATH}")
