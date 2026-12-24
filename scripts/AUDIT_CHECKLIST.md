# TF Data Explorer — Reusable Audit Checklist

## Single-Command Automated Audit
Ensure both local servers (`127.0.0.1:8000` backend and `localhost:3000` frontend) are running, then execute:

```bash
env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY -u all_proxy \
  backend/.venv/bin/python scripts/run_full_audit.py
```

Pass an optional directory argument (e.g. `/tmp/audit_shots`) to capture desktop screenshots.

## Automated Checks Covered
1. **Database Integrity & Foreign Keys:** `PRAGMA integrity_check = ok`, `PRAGMA foreign_key_check = []`.
2. **Duplicate Prevention:** Zero duplicates in `papers.doi`, `computational_models.name`, `datasets.name`, and `transcription_factors.uniprot_id`.
3. **Publication Provenance:** Every paper has at least one verified `pubmed_id` or `arxiv_id`.
4. **Seeding Idempotency:** Double-execution of `seed_database()` on an isolated temporary SQLite copy.
5. **Backend Regression Suite:** Full `pytest` suite (`backend/tests/test_api.py`).
6. **Live API Consistency:** `/api/v1/stats` matches SQLite table counts exactly.
7. **Chrome CDP Multi-Viewport Inspection:** All `18` routes (`/`, `/models`, `/models/1`–`/models/14`, `/tf-explorer`, `/datasets`) × `3` viewports (`1440×900`, `768×1024`, `390×844`) = `54` checks for `overflowX`, error boundaries, raw JSON, `manual_curation`, `"Reported Value"`, `"Example Factor Hyperparameters"`, `"Backbone: None"`, plus Model Comparison dropdown verification.

## Manual Pre-Commit / Pre-Demo Checks
- `cd frontend && npx tsc --noEmit && npm run lint && npm run build -- --webpack`
- Visual inspection of Dataset Categories, Architecture Comparison, Performance Comparison protocols, and expandable author lists.
