# BindIQ — Transcription Factor & DNA-Binding Model Explorer

**BindIQ** (built on **TF Data Explorer**) is a full-stack scientific curation and benchmarking platform for computational models of transcription factor binding sites (TFBS) and protein–DNA binding.

---

## Architecture

```text
BindIQ/
├── frontend/                     # Next.js 16 (App Router, TypeScript, Tailwind CSS)
│   ├── src/app/                  # Overview, Models & Papers, Model Detail, TF Explorer, Datasets
│   ├── package.json              # Node dependencies & scripts
│   └── .env.example              # NEXT_PUBLIC_API_URL template
├── backend/                      # FastAPI + SQLAlchemy + SQLite
│   ├── main.py                   # FastAPI entrypoint & CORS configuration
│   ├── app/
│   │   ├── models/               # SQLAlchemy ORM models & association tables
│   │   ├── schemas/              # Pydantic v2 response & request schemas
│   │   ├── routers/              # /api/v1/{papers,models,tfs,datasets,evaluations,stats}
│   │   ├── migrations.py         # Idempotent SQLite schema migrations
│   │   └── seed/seed_data.py     # Idempotent scientific database seeder
│   ├── data/tf_explorer.db       # Pre-seeded SQLite database snapshot
│   ├── tests/test_api.py         # Pytest API & scientific integrity suite (24 tests)
│   └── .env.example              # Backend environment template
├── TF_Data_Explorer_v1.1_Evidence/ # Curated JSON/CSV/MD primary-source evidence & evaluations
├── scripts/
│   ├── run_full_audit.py         # DB, seed idempotency, pytest, API & Chrome CDP audit
│   └── sync_from_upstream.sh     # Safe sync helper from local TF-data-Explorer workspace
└── TF_Explorer_Dashboard_Specification.md
```

---

## Curated Inventory (Current Snapshot)
- **14** Computational Models (`BPNet`, `Virtual ChIP-seq`, `DNABERT`, `DNABERT-2`, `BERT-TFBS`, `TFBS-Finder`, `TransBind`, `NyxBind`, `EpiXFormer`, `maxATAC`, `deepTFBS`, `HAMPLE`, `BioSeq2Seq`, `AlphaGenome`)
- **15** Research Papers
- **14** Dataset Collections (`23` qualified model–dataset associations)
- **9** Curated Transcription Factors (`24` model–TF associations)
- **18** Architecture Specifications & **64** Protocol-Stratified Evaluation Records

---

## Local Setup & Execution

### 1. Backend (FastAPI)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Optional: copy .env.example to .env if overriding defaults
cp .env.example .env

# Run API server (http://127.0.0.1:8000)
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```
Swagger UI is available at `http://127.0.0.1:8000/docs`. Public `POST` endpoints are disabled (`HTTP 403`) by default unless `WRITE_API_KEY` or `ENABLE_PUBLIC_WRITES` is configured.

### 2. Frontend (Next.js)
```bash
cd frontend
npm ci

# Optional: point to a custom backend URL (defaults to http://127.0.0.1:8000/api/v1)
cp .env.example .env.local

# Development mode
npm run dev

# Or production build & start (http://localhost:3000)
npm run build -- --webpack
npx next start -p 3000
```

---

## Database Regeneration from Scratch

The SQLite database (`backend/data/tf_explorer.db`) can be regenerated idempotently from `backend/app/migrations.py`, `backend/app/seed/seed_data.py`, and `TF_Data_Explorer_v1.1_Evidence/03_Evaluation_Results.csv`:

```bash
cd backend
.venv/bin/python -c "
from app.database import engine, SessionLocal
from app.migrations import run_migrations
from app.seed.seed_data import seed_database

run_migrations(engine)
with SessionLocal() as db:
    seed_database(db)
print('Database regenerated successfully.')
"
```

---

## Testing & Verification

```bash
# Backend tests (24 tests)
cd backend && .venv/bin/python -m pytest -q

# Frontend checks
cd frontend && npx tsc --noEmit && npm run lint && npm run build -- --webpack
```
