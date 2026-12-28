import os
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app import database as db_module
from app.migrations import run_migrations
from app.routers import datasets, evaluations, models, papers, tfs
from app.services.stats import get_dashboard_stats

def create_app() -> FastAPI:
    docs_enabled = os.getenv("ENABLE_API_DOCS", "false").strip().lower() in {
        "1",
        "true",
        "yes",
        "on",
    }
    application = FastAPI(
        title="TF Data Explorer API",
        description="REST API for exploring transcription factor binding models, papers, and datasets.",
        version="0.1.0",
        docs_url="/docs" if docs_enabled else None,
        redoc_url="/redoc" if docs_enabled else None,
        openapi_url="/openapi.json" if docs_enabled else None,
    )
    return application


app = create_app()

# CORS configuration: preserve localhost and allow production overrides via env
default_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

cors_origins_env = os.getenv("CORS_ORIGINS", "")
if cors_origins_env:
    for origin in cors_origins_env.split(","):
        cleaned = origin.strip()
        if cleaned and cleaned not in default_origins:
            default_origins.append(cleaned)

frontend_url = os.getenv("FRONTEND_URL", "").strip()
if frontend_url and frontend_url not in default_origins:
    default_origins.append(frontend_url)

if "*" in default_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )
else:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=default_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


@app.on_event("startup")
def init_db():
    run_migrations(db_module.engine)


# Routers
API_PREFIX = "/api/v1"

app.include_router(papers.router, prefix=API_PREFIX)
app.include_router(models.router, prefix=API_PREFIX)
app.include_router(tfs.router, prefix=API_PREFIX)
app.include_router(datasets.router, prefix=API_PREFIX)
app.include_router(evaluations.router, prefix=API_PREFIX)


# Core endpoints
@app.get("/api/v1/health", tags=["health"], summary="Health check")
def health_check():
    return {"status": "ok"}


@app.get(f"{API_PREFIX}/stats", tags=["dashboard"], summary="Dashboard summary statistics")
def dashboard_stats(db: Session = Depends(db_module.get_db)):
    return get_dashboard_stats(db)