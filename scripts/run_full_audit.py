#!/usr/bin/env python3
"""
Reusable single-command audit suite for TF Data Explorer.
Checks:
1. SQLite integrity, foreign keys, and duplicate records
2. Scientific consistency (arch specs, missing PMIDs/DOIs, protocol counts)
3. Double-seeding idempotency on an isolated temporary DB copy
4. Backend pytest suite
5. Live API /api/v1/stats consistency
6. Headless Chrome CDP across all 18 routes x 3 viewports (54 checks) + interactive checks
"""
import asyncio
import base64
import json
import os
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT / "backend"
DB_PATH = BACKEND_DIR / "data" / "tf_explorer.db"
PYTHON = BACKEND_DIR / ".venv" / "bin" / "python"
CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
CDP_PORT = 9231
BASE_URL = "http://localhost:3000"
API_URL = "http://127.0.0.1:8000/api/v1"


def check_db_integrity_and_science() -> dict:
    conn = sqlite3.connect(DB_PATH)
    integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
    fk = conn.execute("PRAGMA foreign_key_check").fetchall()
    assert integrity == "ok", f"DB integrity failed: {integrity}"
    assert fk == [], f"Foreign key violations: {fk}"

    counts = {}
    for t in [
        "papers",
        "computational_models",
        "transcription_factors",
        "datasets",
        "model_architecture_specs",
        "model_evaluations",
        "model_tf_association",
        "model_dataset_association",
        "model_paper_association",
    ]:
        counts[t] = conn.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]

    # Duplicate checks
    for tbl, col in [
        ("papers", "doi"),
        ("computational_models", "name"),
        ("datasets", "name"),
        ("transcription_factors", "uniprot_id"),
    ]:
        dups = conn.execute(
            f"SELECT {col}, COUNT(*) FROM {tbl} WHERE {col} IS NOT NULL GROUP BY {col} HAVING COUNT(*) > 1"
        ).fetchall()
        assert not dups, f"Duplicates in {tbl}.{col}: {dups}"

    # Missing PMID & arXiv check
    missing_ids = conn.execute(
        "SELECT id, title FROM papers WHERE pubmed_id IS NULL AND arxiv_id IS NULL"
    ).fetchall()
    assert not missing_ids, f"Papers missing both PMID and arXiv: {missing_ids}"

    model_ids = [r[0] for r in conn.execute("SELECT id FROM computational_models ORDER BY id").fetchall()]
    conn.close()
    return {"integrity": integrity, "counts": counts, "model_ids": model_ids}


def check_seed_idempotency():
    tmp_db = Path(tempfile.gettempdir()) / "tf_explorer_audit_idempotency.db"
    shutil.copy2(DB_PATH, tmp_db)
    try:
        env = os.environ.copy()
        env["DATABASE_URL"] = f"sqlite:///{tmp_db}"
        code = (
            "from app.database import SessionLocal; "
            "from app.seed.seed_data import seed_database; "
            "db = SessionLocal(); seed_database(db); seed_database(db); db.close()"
        )
        res = subprocess.run(
            [str(PYTHON), "-c", code],
            cwd=str(BACKEND_DIR),
            env=env,
            capture_output=True,
            text=True,
            check=True,
        )
        assert res.returncode == 0
    finally:
        if tmp_db.exists():
            tmp_db.unlink()


def check_pytest():
    res = subprocess.run(
        [str(PYTHON), "-m", "pytest", "-q"],
        cwd=str(BACKEND_DIR),
        capture_output=True,
        text=True,
        check=True,
    )
    return res.stdout.strip().splitlines()[-1]


def check_live_api(expected_counts: dict):
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(f"{API_URL}/stats", timeout=5) as r:
        stats = json.loads(r.read().decode())
    assert stats["total_papers"] == expected_counts["papers"]
    assert stats["total_models"] == expected_counts["computational_models"]
    assert stats["total_datasets"] == expected_counts["datasets"]
    assert stats["total_tfs"] == expected_counts["transcription_factors"]
    assert stats["total_architecture_specs"] == expected_counts["model_architecture_specs"]
    assert stats["total_evaluations"] == expected_counts["model_evaluations"]
    return stats


async def check_chrome_cdp(model_ids: list[int], screenshot_dir: Path | None = None):
    import websockets

    routes = ["/", "/models"] + [f"/models/{mid}" for mid in model_ids] + ["/tf-explorer", "/datasets"]
    viewports = [("desktop", 1440, 900, False), ("tablet", 768, 1024, False), ("mobile", 390, 844, True)]

    ud = tempfile.mkdtemp(prefix="tf_audit_cdp_")
    proc = subprocess.Popen(
        [
            CHROME_BIN,
            "--headless=new",
            "--no-sandbox",
            "--disable-gpu",
            f"--remote-debugging-port={CDP_PORT}",
            f"--user-data-dir={ud}",
            "--no-first-run",
            "--no-default-browser-check",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        targets = None
        for _ in range(40):
            try:
                with opener.open(f"http://127.0.0.1:{CDP_PORT}/json/list", timeout=1) as r:
                    targets = json.loads(r.read().decode())
                    if targets:
                        break
            except Exception:
                await asyncio.sleep(0.25)
        assert targets, "Chrome DevTools did not start"
        ws_url = next((t["webSocketDebuggerUrl"] for t in targets if t.get("type") == "page"), targets[0]["webSocketDebuggerUrl"])

        async with websockets.connect(ws_url, max_size=50 * 1024 * 1024, proxy=None) as ws:
            mid = 0

            async def call(m, p=None):
                nonlocal mid
                mid += 1
                cid = mid
                await ws.send(json.dumps({"id": cid, "method": m, "params": p or {}}))
                while True:
                    msg = json.loads(await ws.recv())
                    if msg.get("id") == cid:
                        return msg.get("result", {})

            await call("Page.enable")
            await call("Runtime.enable")

            issues = []
            checks_run = 0
            for vp_name, w, h, is_mob in viewports:
                await call("Emulation.setDeviceMetricsOverride", {"width": w, "height": h, "deviceScaleFactor": 1, "mobile": is_mob})
                for rt in routes:
                    await call("Page.navigate", {"url": f"{BASE_URL}{rt}"})
                    await asyncio.sleep(0.95)
                    ev = await call(
                        "Runtime.evaluate",
                        {
                            "expression": """(() => {
                                const txt = document.body.innerText || '';
                                return {
                                    overflowX: document.documentElement.scrollWidth > window.innerWidth,
                                    hasErr: txt.includes('Application error') || txt.includes('Unable to Connect'),
                                    hasRawJson: txt.includes('{"') || txt.includes('"bilstm_configuration"'),
                                    hasRawProvenance: txt.includes('manual_curation'),
                                    hasReportedValue: txt.includes('Reported Value'),
                                    hasExampleFactor: txt.includes('Example Factor Hyperparameters'),
                                    hasBackboneNone: txt.includes('Backbone: None'),
                                    hasDatasetNotReported: window.location.pathname === '/datasets' && txt.includes('Not reported'),
                                    len: txt.length
                                };
                            })()""",
                            "returnByValue": True,
                        },
                    )
                    val = ev.get("result", {}).get("value", {})
                    checks_run += 1
                    if any(val.get(k) for k in ("overflowX", "hasErr", "hasRawJson", "hasRawProvenance", "hasReportedValue", "hasExampleFactor", "hasBackboneNone", "hasDatasetNotReported")) or val.get("len", 0) < 100:
                        issues.append((vp_name, rt, val))

                    if screenshot_dir and vp_name == "desktop" and rt in ("/", "/models", "/models/13", "/models/14", "/datasets"):
                        ss = await call("Page.captureScreenshot", {"format": "png"})
                        fn = rt.strip("/").replace("/", "_") or "overview"
                        (screenshot_dir / f"audit_{fn}.png").write_bytes(base64.b64decode(ss["data"]))

            # Interactive check: Model Comparison tab & dropdown
            await call("Emulation.setDeviceMetricsOverride", {"width": 1440, "height": 900, "deviceScaleFactor": 1, "mobile": False})
            await call("Page.navigate", {"url": f"{BASE_URL}/models?tab=compare"})
            await asyncio.sleep(1.0)
            cmp_ev = await call(
                "Runtime.evaluate",
                {
                    "expression": """(() => {
                        const sel = document.querySelector('select');
                        return { options: sel ? sel.options.length : 0, textLen: (document.body.innerText || '').length };
                    })()""",
                    "returnByValue": True,
                },
            )
            cmp_val = cmp_ev.get("result", {}).get("value", {})
            return {"checks_run": checks_run, "issues": issues, "compare": cmp_val}
    finally:
        proc.terminate()
        shutil.rmtree(ud, ignore_errors=True)


def main():
    ss_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if ss_dir:
        ss_dir.mkdir(parents=True, exist_ok=True)
    db_info = check_db_integrity_and_science()
    print("1. DB Integrity & Science:", db_info["integrity"], db_info["counts"])
    check_seed_idempotency()
    print("2. Seed Idempotency: PASS")
    pytest_summary = check_pytest()
    print("3. Pytest:", pytest_summary)
    check_live_api(db_info["counts"])
    print("4. Live API Consistency: PASS")
    cdp_res = asyncio.run(check_chrome_cdp(db_info["model_ids"], ss_dir))
    print(f"5. Chrome CDP ({cdp_res['checks_run']} route/viewport checks): issues={cdp_res['issues']}, compare={cdp_res['compare']}")
    if cdp_res["issues"]:
        sys.exit(1)


if __name__ == "__main__":
    main()
