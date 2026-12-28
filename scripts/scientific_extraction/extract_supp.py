import json
import os
import zipfile
import xml.etree.ElementTree as ET

EXP_DIR = os.environ.get("TF_EXPANSION_DIR", "./TF_Explorer_Expansion")
OUT_PATH = os.environ.get("BATCH1_SUPP_OUT", "./batch1_supp_summary.txt")


def read_docx_paragraphs(path: str) -> list[str]:
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    with zipfile.ZipFile(path) as zf:
        root = ET.fromstring(zf.read("word/document.xml"))
    paras = []
    for p in root.findall(".//w:p", ns):
        txt = "".join(t.text or "" for t in p.findall(".//w:t", ns)).strip()
        if txt:
            paras.append(txt)
    return paras


def read_xlsx_sheets(path: str, max_rows_per_sheet: int = 25) -> dict[str, list[list[str]]]:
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
            for row in sroot.findall(f".//{{{ns_main}}}row")[:max_rows_per_sheet]:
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


lines = []

# 1. EpiXFormer
lines.append("=== 01_EpiXFormer.docx ===")
for p in read_docx_paragraphs(os.path.join(EXP_DIR, "01_EpiXFormer/EpiXFormer.docx")):
    lines.append(p)

lines.append("\n=== 01_EpiXFormer.xlsx (Table S1, S2, S3, S6) ===")
epix_sheets = read_xlsx_sheets(os.path.join(EXP_DIR, "01_EpiXFormer/EpiXFormer.xlsx"), max_rows_per_sheet=40)
for sname in ["Table S1", "Table S2", "Table S3", "Table S6"]:
    if sname in epix_sheets:
        lines.append(f"-- {sname} (showing up to 40 rows) --")
        for r in epix_sheets[sname]:
            lines.append(" | ".join(r[:12]))

# 2. maxATAC
lines.append("\n=== 02_maxATAC s002 & s003 ===")
s2 = read_xlsx_sheets(os.path.join(EXP_DIR, "02_maxATAC/maxATACSUPPLEMENTARY/pcbi.1010863.s002.xlsx"), max_rows_per_sheet=15)
for sname, rows in s2.items():
    lines.append(f"-- s002 {sname} --")
    for r in rows[:10]:
        lines.append(" | ".join(r[:12]))

s3 = read_xlsx_sheets(os.path.join(EXP_DIR, "02_maxATAC/maxATACSUPPLEMENTARY/pcbi.1010863.s003.xlsx"), max_rows_per_sheet=20)
for sname, rows in s3.items():
    lines.append(f"-- s003 {sname} --")
    for r in rows[:15]:
        lines.append(" | ".join(r[:12]))

# 3. deepTFBS
lines.append("\n=== 03_deepTFBS deeptfbsfigures.docx ===")
for p in read_docx_paragraphs(os.path.join(EXP_DIR, "03_deepTFBS/deeptfbsfigures.docx")):
    lines.append(p)

lines.append("\n=== 03_deepTFBS deeptfbstables.xlsx ===")
dt_sheets = read_xlsx_sheets(os.path.join(EXP_DIR, "03_deepTFBS/deeptfbstables.xlsx"), max_rows_per_sheet=25)
for sname, rows in dt_sheets.items():
    lines.append(f"-- {sname} --")
    for r in rows[:12]:
        lines.append(" | ".join(r[:12]))

# 4. HAMPLE
lines.append("\n=== 04_HAMPLE hamplesupplementary_data.xlsx ===")
h_sheets = read_xlsx_sheets(os.path.join(EXP_DIR, "04_HAMPLE/hamplesupplementary_data.xlsx"), max_rows_per_sheet=30)
for sname, rows in h_sheets.items():
    lines.append(f"-- {sname} --")
    for r in rows:
        lines.append(" | ".join(r[:12]))

with open(OUT_PATH, "w", encoding="utf-8") as f:
    f.write("\n".join(lines))

print(f"Wrote {len(lines)} lines to {OUT_PATH}")
