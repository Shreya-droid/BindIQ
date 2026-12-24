# TF Data Explorer — Frontend Application 🧬

Modern Next.js 16 web application for **TF Data Explorer**, a unified computational genomics dashboard and REST API for exploring, benchmarking, and integrating transcription factor (TF) binding models, peer-reviewed scientific literature, and experimental dataset assets.

---

## Overview & Tech Stack

**TF Data Explorer** connects deep neural network sequence models (`BPNet`, `DNABERT`, `DNABERT-2`, `Virtual ChIP-seq`) with experimental ChIP-nexus, ChIP-seq, and reference genome datasets across human (*Homo sapiens*) and mouse (*Mus musculus*) biological contexts.

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Backend Companion**: FastAPI, SQLAlchemy 2, Pydantic v2, SQLite, Uvicorn (tracked on the `backend` branch; deployed at `https://tf-data-explorer.onrender.com`)
- **Quality & Testing**: TypeScript strict type-checking (`tsc`), ESLint (`eslint`), Pytest (backend)

---

## Architecture

```text
TF-data-Explorer/
├── backend/                     # FastAPI REST API (tracked on the `backend` branch)
│   ├── app/                     # ORM models, routers, Pydantic schemas, stats & seed data
│   ├── data/tf_explorer.db      # Curated SQLite database
│   └── tests/                   # Pytest API test suite
│
└── frontend/                    # Next.js 16 application (tracked on the `main` branch)
    ├── .env.example             # Environment variable template (NEXT_PUBLIC_API_URL)
    └── src/
        └── app/
            ├── components/      # Reusable UI (Header, Sidebar, Badge, UIState, ExternalLink)
            ├── datasets/        # /datasets route (Genomic Dataset Explorer)
            ├── models/          # /models & /models/[id] routes (Models & Literature)
            ├── tf-explorer/     # /tf-explorer route (Transcription Factor directory)
            ├── lib/             # Centralized typed API client (api.ts)
            ├── types/           # Shared TypeScript interfaces matching backend schemas
            └── page.tsx         # / route (Overview Dashboard)
```

### Main Routes & Navigation

| Route | View | Description |
| :--- | :--- | :--- |
| `/` | **Dashboard** | Overview metrics, architecture & modality breakdowns, quick model access |
| `/models` | **Models & Papers** | Filterable deep learning models (CNN, Transformer, Hybrid) and publications with DOI/PMID/arXiv links |
| `/models/[id]` | **Model Detail** | Technical specifications, input/output modality, training context, linked TFs, and papers |
| `/tf-explorer` | **TF Explorer** | Directory of transcription factors with taxonomy, DNA-binding domains, and model cross-links |
| `/datasets` | **Dataset Explorer** | Curated ChIP-nexus/ChIP-seq and reference datasets with GEO accessions and downloads |

---

## Setup & Local Development

### 1. Start the Backend API (Companion Service)

Ensure the FastAPI backend (on the `backend` branch / `backend/` directory) is running locally on port `8000`:

```bash
cd backend
.venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

- Local API Base: `http://127.0.0.1:8000/api/v1` (Swagger Docs: `http://127.0.0.1:8000/docs`)
- Seeding: `backend/data/tf_explorer.db` is pre-seeded (`4` papers, `4` models, `7` TFs, `5` datasets) and can be rebuilt idempotently via `app.seed.seed_data.seed_database` (see `backend/README.md`).

### 2. Configure & Run the Frontend

```bash
cd frontend
npm install

# Optional: copy environment template for custom backend URL
cp .env.example .env.local

# Start development server at http://localhost:3000
npm run dev
```

### Environment Variables

The centralized client in `src/app/lib/api.ts` derives both API requests (`API_BASE_URL`) and Swagger/status links (`BACKEND_BASE_URL`) from `NEXT_PUBLIC_API_URL`:

```dotenv
# Defaults to http://127.0.0.1:8000/api/v1 when unset
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
```

---

## Testing, Type-Checking & Production Build

```bash
cd frontend

# Strict TypeScript check
npx tsc --noEmit

# ESLint check
npm run lint

# Production build
npm run build
# Note: in restricted proxy environments where Turbopack cannot reach fonts.googleapis.com:
npm run build -- --webpack

# Run built production server locally on port 3000
npm run start
```

---

## Deployment (Vercel)

1. Deployed on Vercel (`https://tf-data-explorer.vercel.app/`) from the `main` branch.
2. Configure the Vercel Project Environment Variable:
   - `NEXT_PUBLIC_API_URL=https://tf-data-explorer.onrender.com/api/v1`
3. Ensure the Render backend (`backend/render.yaml` & Render Environment settings) includes `https://tf-data-explorer.vercel.app` in `CORS_ORIGINS` / `FRONTEND_URL`.
