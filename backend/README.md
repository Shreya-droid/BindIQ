# TF Data Explorer — Backend API 🧬

FastAPI REST API and curated SQLite database for **TF Data Explorer**, a unified computational genomics platform for exploring transcription factor (TF) binding models, peer-reviewed publications, and experimental dataset assets.

---

## Overview & Tech Stack

**TF Data Explorer** connects deep neural network sequence models (`BPNet`, `DNABERT`, `DNABERT-2`, `Virtual ChIP-seq`) with experimental ChIP-nexus, ChIP-seq, and reference genome datasets across human (*Homo sapiens*) and mouse (*Mus musculus*) contexts.

- **Backend**: FastAPI, SQLAlchemy 2, Pydantic v2, SQLite (WAL mode), Uvicorn
- **Frontend Companion**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 (deployed at `https://tf-data-explorer.vercel.app/`)
- **Testing**: Pytest (`tests/test_api.py` with isolated temporary SQLite fixture)

---

## Architecture

```text
TF-data-Explorer/
├── backend/                # FastAPI service (tracked on the `backend` branch)
│   ├── app/
│   │   ├── database.py     # SQLAlchemy engine, WAL pragmas, session dependency
│   │   ├── dependencies.py # Write-endpoint access guard (POST disabled by default)
│   │   ├── models/         # SQLAlchemy ORM models (papers, models, tfs, datasets)
│   │   ├── routers/        # FastAPI /api/v1 routes (papers, models, tfs, datasets)
│   │   ├── schemas/        # Pydantic v2 validation & response schemas
│   │   ├── services/       # Dashboard summary aggregation (stats.py)
│   │   └── seed/           # Curated primary-source seed loader (seed_data.py)
│   ├── data/               # Pre-seeded SQLite database (tf_explorer.db)
│   ├── tests/              # Pytest suite (conftest.py, test_api.py)
│   ├── main.py             # FastAPI entry point, CORS middleware, /health & /stats
│   ├── render.yaml         # Render Blueprint deployment spec
│   ├── requirements.txt    # pip dependency manifest (used by Render)
│   └── pyproject.toml      # uv / PEP 621 project & dev dependencies
│
└── frontend/               # Next.js 16 dashboard (tracked on the `main` branch)
```

---

## Setup & Local Development

### 1. Environment & Dependencies

Using `uv` (recommended) or `pip`:

```bash
cd backend

# Option A: uv
uv sync

# Option B: standard venv + pip
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/pip install pytest httpx pytest-asyncio
```

Optional environment configuration:

```bash
cp .env.example .env
```

Key environment variables (all optional for local SQLite development):
- `DATABASE_URL`: Defaults to `sqlite:///.../backend/data/tf_explorer.db`.
- `CORS_ORIGINS`: Comma-separated allowed origins (`http://localhost:3000,http://127.0.0.1:3000` are always allowed; add production origins such as `https://tf-data-explorer.vercel.app`).
- `FRONTEND_URL`: Additional single frontend origin appended to CORS allowlist.
- `WRITE_API_KEY`: Optional secret key required via `X-API-Key` header for `POST` endpoints. Public `POST` endpoints are **disabled by default** (`403 Forbidden`).
- `ENABLE_PUBLIC_WRITES`: Defaults to `false`. Set to `true` only for local unauthenticated write testing.

### 2. Run the API Server

```bash
cd backend
.venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

- **API Base URL**: `http://127.0.0.1:8000/api/v1`
- **Interactive Swagger Docs**: `http://127.0.0.1:8000/docs`

---

## Database & Reproducible Seeding

`data/tf_explorer.db` comes pre-seeded with primary-source curated records:
- **4** published papers
- **4** computational models (`BPNet`, `Virtual ChIP-seq`, `DNABERT`, `DNABERT-2`)
- **7** transcription factors (`4` *Mus musculus*, `3` *Homo sapiens*)
- **5** experimental/reference datasets

To rebuild or re-seed `data/tf_explorer.db` idempotently from `app/seed/seed_data.py`:

```bash
cd backend
.venv/bin/python -c "
from app.database import Base, engine, SessionLocal
import app.models  # register ORM models
from app.seed.seed_data import seed_database

Base.metadata.create_all(bind=engine)
with SessionLocal() as session:
    seed_database(session)
"
```

`seed_database()` is idempotent and skips insertion if `papers` is non-empty.

---

## API Endpoints

All public read (`GET`) endpoints are open; `POST` endpoints require `X-API-Key` (`WRITE_API_KEY`) and return `403` by default:

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/v1/health` | `GET` | Service health check (`{"status": "ok"}`) |
| `/api/v1/stats` | `GET` | Aggregate counts & model/organism/data-type breakdowns |
| `/api/v1/papers/` & `/api/v1/papers/{id}` | `GET` | List / retrieve curated publications (`year`, `journal` filters) |
| `/api/v1/models/` & `/api/v1/models/{id}` | `GET` | List / retrieve computational models (`model_type`, `organism` filters) |
| `/api/v1/tfs/` & `/api/v1/tfs/{id}` | `GET` | List / retrieve transcription factors (`organism`, `family` filters) |
| `/api/v1/datasets/` & `/api/v1/datasets/{id}` | `GET` | List / retrieve datasets (`source`, `data_type`, `organism`, `model_id`, `tf_id` filters) |

---

## Testing

The test suite creates an isolated temporary SQLite database in `tests/conftest.py`, seeds it via `seed_database()`, and never mutates `data/tf_explorer.db`:

```bash
cd backend
.venv/bin/python -m pytest -v
```

Verify SQLite database integrity directly:

```bash
python3 -c "import sqlite3; print(sqlite3.connect('backend/data/tf_explorer.db').execute('PRAGMA integrity_check').fetchall())"
```

---

## Deployment (Render)

1. Deployed on Render (`https://tf-data-explorer.onrender.com`) from the `backend` branch using `render.yaml`:
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
2. Ensure the Render service environment includes:
   - `CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,https://tf-data-explorer.vercel.app`
   - `FRONTEND_URL=https://tf-data-explorer.vercel.app`
   *(Note: If the Render service was originally provisioned outside Blueprint sync, update `CORS_ORIGINS` / `FRONTEND_URL` directly in the Render Dashboard → Environment tab and redeploy.)*
