import json
import os
import statistics
import zipfile
import xml.etree.ElementTree as ET

EXP_DIR = os.environ.get("TF_EXPANSION_DIR", "./TF_Explorer_Expansion")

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

print("=== deepTFBS Table S11 (FULL) ===")
dt = read_xlsx_sheets(os.path.join(EXP_DIR, "03_deepTFBS/deeptfbstables.xlsx"))
for r in dt["Table S11"]:
    print(" | ".join(r))

print("\n=== deepTFBS Table S2 summary ===")
t2 = dt["Table S2"]
# Find header row
for i, r in enumerate(t2[:5]):
    print(f"Row {i}: {r}")
# Parse AUC (cols 5..8) and PRAUC (cols 9..12)
aucs = {k: [] for k in ["PWM", "deepSEA", "DanQ", "deepTFBS-MT"]}
praucs = {k: [] for k in ["PWM", "deepSEA", "DanQ", "deepTFBS-MT"]}
for r in t2[3:]:
    if len(r) >= 13 and r[5]:
        for idx, k in enumerate(["PWM", "deepSEA", "DanQ", "deepTFBS-MT"]):
            try:
                aucs[k].append(float(r[5 + idx]))
                praucs[k].append(float(r[9 + idx]))
            except ValueError:
                pass
print(f"N_TFs={len(aucs['deepTFBS-MT'])}")
for k in ["PWM", "deepSEA", "DanQ", "deepTFBS-MT"]:
    print(f"  {k}: mean_AUC={statistics.mean(aucs[k]):.4f} (median={statistics.median(aucs[k]):.4f}), mean_PRAUC={statistics.mean(praucs[k]):.4f} (median={statistics.median(praucs[k]):.4f})")

print("\n=== deepTFBS Table S4 summary (Arabidopsis TL) ===")
t4 = dt["Table S4"]
for i, r in enumerate(t4[:4]):
    print(f"Row {i}: {r}")
s4_vals = {k: [] for k in ["MTL", "ST", "TL"]}
for r in t4[2:]:
    if len(r) >= 9 and r[6]:
        try:
            s4_vals["MTL"].append(float(r[6]))
            s4_vals["ST"].append(float(r[7]))
            s4_vals["TL"].append(float(r[8]))
        except ValueError:
            pass
print(f"N_TFs={len(s4_vals['TL'])}")
for k, v in s4_vals.items():
    print(f"  {k}: mean={statistics.mean(v):.4f}, median={statistics.median(v):.4f}")

print("\n=== deepTFBS Table S5 summary (Wheat cross-species TL) ===")
t5 = dt["Table S5"]
s5_vals = {k: [] for k in ["TL", "ST"]}
for r in t5[2:]:
    if len(r) >= 7 and r[5]:
        try:
            s5_vals["TL"].append(float(r[5]))
            s5_vals["ST"].append(float(r[6]))
        except ValueError:
            pass
print(f"N_TFs={len(s5_vals['TL'])}")
for k, v in s5_vals.items():
    print(f"  {k}: mean={statistics.mean(v):.4f}, median={statistics.median(v):.4f}")

print("\n=== EpiXFormer Table S3 summary ===")
ep = read_xlsx_sheets(os.path.join(EXP_DIR, "01_EpiXFormer/EpiXFormer.xlsx"))
t3 = ep["Table S3"]
print("Header:", t3[2])
# Note: Table S3 has two side-by-side blocks or 10 columns! Let's check len(r)
print("Sample row len:", len(t3[3]), t3[3][:10])
print("Sample row cols 10+:", t3[3][10:])
