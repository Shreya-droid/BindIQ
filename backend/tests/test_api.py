"""
Comprehensive tests for TF Data Explorer API v1.1.0 (canonical entry point: backend/main.py).

Run with:
  cd backend && .venv/bin/python -m pytest tests/ -v
"""
import pytest
from fastapi.testclient import TestClient


@pytest.fixture(scope="module")
def client(patch_db_engine):
    import app.database as db_module
    from app.database import get_db
    from main import app

    app.dependency_overrides[get_db] = db_module._override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


# ---------------------------------------------------------------------------
# Health & Dynamic Stats
# ---------------------------------------------------------------------------
def test_health(client):
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_stats_returns_dynamic_counts_and_filters(client):
    r = client.get("/api/v1/stats")
    assert r.status_code == 200
    data = r.json()
    assert data["total_papers"] == 20
    assert data["total_models"] == 19
    assert data["total_tfs"] == 9
    assert data["total_datasets"] == 19
    assert data["total_architecture_specs"] == 23
    assert data["total_evaluations"] == 71
    assert data["model_type_breakdown"] == {
        "Biophysical": 2,
        "CNN": 3,
        "Graph": 1,
        "Hybrid": 8,
        "MLP": 1,
        "Transformer": 4,
    }
    assert "protein_dna_binding" in data["prediction_domain_breakdown"]
    assert "filters" in data
    assert "MLP" in data["filters"]["model_types"]
    assert len(data["filters"]["comparison_groups"]) >= 6


# ---------------------------------------------------------------------------
# Papers & Corrections
# ---------------------------------------------------------------------------
def test_list_papers_and_bpnet_correction(client):
    r = client.get("/api/v1/papers/")
    assert r.status_code == 200
    papers = r.json()
    assert len(papers) == 20
    bpnet_paper = client.get("/api/v1/papers/1").json()
    assert bpnet_paper["doi"] == "10.1038/s41588-021-00782-6"
    assert bpnet_paper["pubmed_id"] == "33603233"
    assert bpnet_paper["journal"] == "Nature Genetics"
    virchip_paper = client.get("/api/v1/papers/2").json()
    assert virchip_paper["pubmed_id"] == "35681170"


def test_paper_not_found(client):
    assert client.get("/api/v1/papers/9999").status_code == 404


# ---------------------------------------------------------------------------
# Models, Architecture Specs, Evaluations & Scientific Corrections
# ---------------------------------------------------------------------------
def test_list_all_eight_models(client):
    r = client.get("/api/v1/models/")
    assert r.status_code == 200
    models = r.json()
    assert len(models) == 19
    names = {m["name"] for m in models}
    assert names == {
        "BPNet", "Virtual ChIP-seq", "DNABERT", "DNABERT-2",
        "BERT-TFBS", "TFBS-Finder", "TransBind", "NyxBind",
        "EpiXFormer", "maxATAC", "deepTFBS", "HAMPLE",
        "BioSeq2Seq", "AlphaGenome",
        "TRAFICA", "BoltzNet", "ProBound", "DeepPBS", "DeepBind",
    }


def test_virtual_chipseq_corrected_to_mlp_and_verified_links(client):
    r = client.get("/api/v1/models/2")
    assert r.status_code == 200
    m = r.json()
    assert m["name"] == "Virtual ChIP-seq"
    assert m["model_type"] == "MLP"
    assert m["source_code_url"] == "https://www.hoffmanlab.org/proj/virchip/"
    assert m["zenodo_url"] == "https://doi.org/10.5281/zenodo.3463561"
    assert m["github_url"] is None


def test_dnabert2_verified_repo_and_gue_organism(client):
    m = client.get("/api/v1/models/4").json()
    assert m["github_url"] == "https://github.com/MAGICS-LAB/DNABERT_2"
    assert m["source_code_url"] == "https://github.com/MAGICS-LAB/DNABERT_2"
    gue = client.get("/api/v1/datasets/5").json()
    assert gue["organism"] == "Human, mouse, yeast, other fungi and viruses"
    assert gue["download_url"] == "https://github.com/MAGICS-LAB/DNABERT_2#21-gue-genome-understanding-evaluation"


def test_bpnet_dataset_corrected_to_gse137193(client):
    ds = client.get("/api/v1/datasets/1").json()
    assert "GSE137193" in ds["accession"]
    assert ds["geo_accession"] == "GSE137193"
    assert ds["secondary_url"] == "https://zenodo.org/records/3371215"
    assert "147,974" in (ds["dataset_size"] or "")


def test_klf4_uniprot_corrected_and_bpnet_tf_links(client):
    tfs = client.get("/api/v1/tfs/").json()
    klf4 = next(t for t in tfs if t["name"] == "Klf4")
    assert klf4["uniprot_id"] == "Q60793"
    bpnet = client.get("/api/v1/models/1").json()
    assert {t["name"] for t in bpnet["transcription_factors"]} == {"Oct4", "Sox2", "Nanog", "Klf4"}
    nyxbind = client.get("/api/v1/models/8").json()
    assert {t["name"] for t in nyxbind["transcription_factors"]} == {"CTCF", "CEBPB", "E2F6"}
    dnabert = client.get("/api/v1/models/3").json()
    assert {t["name"] for t in dnabert["transcription_factors"]} == {"CTCF"}
    tfbs_finder = client.get("/api/v1/models/6").json()
    assert {t["name"] for t in tfbs_finder["transcription_factors"]} == {"CTCF", "CEBPB"}
    assert "98.24M" in (tfbs_finder["num_parameters"] or "")
    assert len(tfbs_finder["evaluations"]) == 6
    bpnet_evals = client.get("/api/v1/models/1").json()["evaluations"]
    assert any("Spearman r" in e["metric_name"] and e["metric_value"] == "0.625" for e in bpnet_evals)
    assert any("31/33" in e["metric_value"] for e in nyxbind["evaluations"])


def test_transbind_domain_separation_and_web_server(client):
    r = client.get("/api/v1/models/?prediction_domain=protein_dna_binding")
    assert r.status_code == 200
    items = r.json()
    assert len(items) == 1
    assert items[0]["name"] == "TransBind"
    detail = client.get(f"/api/v1/models/{items[0]['id']}").json()
    assert detail["web_server_url"] == "https://trans-bind-web-server-frontend.vercel.app/"
    assert len(detail["evaluations"]) >= 2


def test_tfbs_finder_dual_papers_and_backbone(client):
    models = client.get("/api/v1/models/").json()
    tfbs_finder = next(m for m in models if m["name"] == "TFBS-Finder")
    detail = client.get(f"/api/v1/models/{tfbs_finder['id']}").json()
    assert len(detail["papers"]) == 2
    assert detail["backbone_model_id"] == 3  # DNABERT


def test_architecture_and_evaluation_endpoints(client):
    arch = client.get("/api/v1/models/1/architecture").json()
    assert len(arch) == 1
    assert arch[0]["dilated_conv_layers"] == 9
    assert arch[0]["cnn_layers"] == 10

    evals = client.get("/api/v1/evaluations/?comparison_group=encode_165_tfbs_101bp").json()
    assert len(evals) >= 4
    groups = client.get("/api/v1/evaluations/comparison-groups").json()
    assert any(g["comparison_group"] == "protein_dna_residue_binding" for g in groups)


def test_filter_models_by_type_and_role(client):
    assert len(client.get("/api/v1/models/?model_type=MLP").json()) == 1
    assert len(client.get("/api/v1/models/?model_role=foundation_model").json()) == 4


# ---------------------------------------------------------------------------
# TFs & Datasets
# ---------------------------------------------------------------------------
def test_tfs_and_datasets_preserved(client):
    assert len(client.get("/api/v1/tfs/").json()) == 9
    assert client.get("/api/v1/tfs/1").json()["name"] == "Oct4"
    assert len(client.get("/api/v1/tfs/?organism=Mus+musculus").json()) == 4
    assert len(client.get("/api/v1/tfs/?organism=Homo+sapiens").json()) == 4
    assert len(client.get("/api/v1/tfs/?organism=Arabidopsis+thaliana").json()) == 1


def test_dataset_model_many_to_many_associations(client):
    datasets = client.get("/api/v1/datasets/").json()
    assert len(datasets) == 19
    encode_165 = next(d for d in datasets if "165 ENCODE" in d["name"])
    assert {m["name"] for m in encode_165["associated_models"]} == {
        "BERT-TFBS", "TFBS-Finder", "NyxBind", "DNABERT", "DNABERT-2"
    }
    maxatac_ds = next(d for d in datasets if "maxATAC Pan-Cell" in d["name"])
    assert {m["name"] for m in maxatac_ds["associated_models"]} == {"maxATAC", "BioSeq2Seq"}
    bio_ds = next(d for d in datasets if "BioSeq2Seq K562" in d["name"])
    assert {m["name"] for m in bio_ds["associated_models"]} == {"BioSeq2Seq", "maxATAC"}
    gue = next(d for d in datasets if "GUE & GUE+" in d["name"])
    assert {m["name"] for m in gue["associated_models"]} == {"DNABERT", "DNABERT-2"}
    tfbs_finder = next(m for m in client.get("/api/v1/models/").json() if m["name"] == "TFBS-Finder")
    filtered = client.get(f"/api/v1/datasets/?model_id={tfbs_finder['id']}").json()
    assert any("165 ENCODE" in d["name"] for d in filtered)
    assert len(client.get("/api/v1/datasets/").json()) == 19


# ---------------------------------------------------------------------------
# Migration Idempotency, Write Protection & CORS
# ---------------------------------------------------------------------------
def test_migration_and_seed_idempotency(patch_db_engine):
    from sqlalchemy.orm import sessionmaker
    from app.migrations import run_migrations
    from app.models.computational_model import ComputationalModel
    from app.seed.seed_data import seed_database

    run_migrations(patch_db_engine)
    Session = sessionmaker(bind=patch_db_engine)
    with Session() as db:
        seed_database(db)
        assert db.query(ComputationalModel).count() == 19


def test_batch1_scientific_reconciliation_regressions(client):
    models = {m["name"]: m for m in client.get("/api/v1/models/").json()}
    # 1. EpiXFormer: 1 encoder block, within-cell-line protocol
    epi = client.get(f"/api/v1/models/{models['EpiXFormer']['id']}").json()
    assert epi["architecture_specs"][0]["transformer_blocks"] == 1
    assert any(e["comparison_group"] == "epixformer_within_cell_199pairs" for e in epi["evaluations"])
    # 2. maxATAC: v1.0-alpha isolation & masked BCE loss
    mx = client.get(f"/api/v1/models/{models['maxATAC']['id']}").json()
    assert "v1.0-alpha" in mx["version"]
    assert "Masked binary cross-entropy" in mx["architecture_specs"][0]["loss_function"]
    # 3. deepTFBS: MT vs TL separated specs & separate species benchmarks
    dt = client.get(f"/api/v1/models/{models['deepTFBS']['id']}").json()
    assert len(dt["architecture_specs"]) == 2
    assert "2,517,632" in dt["backbone_name"]
    groups = {e["comparison_group"] for e in dt["evaluations"]}
    assert {"deeptfbs_arabidopsis_359tf_mt", "deeptfbs_tl_arabidopsis", "deeptfbs_tl_wheat", "deeptfbs_wus_case_study"}.issubset(groups)
    # 4. HAMPLE: unverified trainable params & 101 bp vs 201 bp reconciliation
    hm = client.get(f"/api/v1/models/{models['HAMPLE']['id']}").json()
    assert "Unverified" in hm["trainable_parameters"]
    assert "101 bp" in hm["input_length"] and "201 bp" in hm["input_length"]


@pytest.mark.parametrize(
    "endpoint,payload",
    [
        ("/api/v1/papers/", {"title": "Unauthorized Paper"}),
        ("/api/v1/models/", {"name": "Unauthorized Model"}),
        ("/api/v1/tfs/", {"name": "UNAUTH_TF", "organism": "Homo sapiens"}),
        ("/api/v1/datasets/", {"name": "Unauthorized Dataset"}),
    ],
)
def test_public_post_disabled_by_default(client, monkeypatch, endpoint, payload):
    monkeypatch.delenv("WRITE_API_KEY", raising=False)
    monkeypatch.delenv("ENABLE_PUBLIC_WRITES", raising=False)
    assert client.post(endpoint, json=payload).status_code == 403


def test_cors_preflight(client):
    r = client.options(
        "/api/v1/stats",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert r.status_code == 200
    assert r.headers.get("access-control-allow-origin") == "http://localhost:3000"


def test_batch0_extra_specs_json_and_taxonomy_schema():
    """Verify Batch 0 schema compatibility for new model taxonomy and extra_specs_json in memory."""
    import json
    from app.schemas.computational_model import ArchitectureSpecRead, ComputationalModelCreate

    extra_payload = {
        "bilstm_layers": 2,
        "bilstm_hidden_units": 128,
        "fusion_mechanism": "Cross-attention",
        "supports_multitask": True,
    }
    spec = ArchitectureSpecRead(
        id=999,
        model_id=999,
        variant_name="Batch0 Test Variant",
        component_name="Hybrid CNN-BiLSTM-Attention",
        component_type="downstream_head",
        is_backbone_inherited=False,
        is_selected_config=True,
        extra_specs_json=json.dumps(extra_payload),
        evidence_status="Code-derived",
    )
    assert spec.extra_specs_json is not None
    assert json.loads(spec.extra_specs_json)["bilstm_layers"] == 2
    assert spec.evidence_status == "Code-derived"

    for model_type, domain in [
        ("Hybrid (CNN + BiLSTM + Attention)", "binding_affinity"),
        ("Multiscale", "binding_energy_coverage"),
        ("Biophysical", "binding_specificity"),
    ]:
        model = ComputationalModelCreate(
            name=f"Test-{model_type}",
            model_type=model_type,
            prediction_domain=domain,
            learning_paradigm="Multi-task supervised",
        )
        assert model.model_type == model_type
        assert model.prediction_domain == domain


def test_model_dataset_roles_and_reciprocal_consistency(client):
    """Verify scientific association roles, nested API roles, and 64 evaluations preservation."""
    datasets = {d["id"]: d for d in client.get("/api/v1/datasets/").json()}
    assert len(datasets) == 19

    # Check 165 ENCODE (id=6) roles
    ds6_roles = {m["name"]: m["role"] for m in datasets[6]["associated_models"]}
    assert ds6_roles["DNABERT"] == "pretrained_backbone_only"
    assert ds6_roles["DNABERT-2"] == "pretrained_backbone_only"
    assert ds6_roles["NyxBind"] == "subset_benchmark"
    assert ds6_roles["BERT-TFBS"] == "training_and_evaluation"
    assert ds6_roles["TFBS-Finder"] == "training_and_evaluation"

    # Check NyxBind (id=7) roles
    ds7_roles = {m["name"]: m["role"] for m in datasets[7]["associated_models"]}
    assert ds7_roles["DNABERT-2"] == "backbone_and_comparator_subset"
    assert ds7_roles["BERT-TFBS"] == "comparator_subset"

    # Check GUE (id=5), maxATAC (id=10), BioSeq2Seq (id=13), Virtual ChIP-seq (id=2)
    ds5_roles = {m["name"]: m["role"] for m in datasets[5]["associated_models"]}
    assert ds5_roles["DNABERT"] == "benchmark_comparator"
    assert ds5_roles["DNABERT-2"] == "benchmark_evaluation"
    ds10_roles = {m["name"]: m["role"] for m in datasets[10]["associated_models"]}
    assert ds10_roles["BioSeq2Seq"] == "derived_dataset_unverified_overlap"
    ds13_roles = {m["name"]: m["role"] for m in datasets[13]["associated_models"]}
    assert ds13_roles["maxATAC"] == "comparator_only"
    ds2_roles = {m["name"]: m["role"] for m in datasets[2]["associated_models"]}
    assert ds2_roles["Virtual ChIP-seq"] == "training_and_validation"

    # Reciprocal consistency on /api/v1/models/{id} and no missing nested roles
    total_pairs = 0
    for d in datasets.values():
        seen_ids = set()
        for m in d["associated_models"]:
            assert m["id"] not in seen_ids
            seen_ids.add(m["id"])
            assert m["role"] is not None
            total_pairs += 1
    assert total_pairs == 29

    for mid in [2, 3, 4, 5, 8, 10, 13, 15, 16, 17, 18, 19]:
        m_detail = client.get(f"/api/v1/models/{mid}").json()
        for ds in m_detail["associated_datasets"]:
            assert ds["role"] is not None
            expected = {am["id"]: am["role"] for am in datasets[ds["id"]]["associated_models"]}
            assert ds["role"] == expected[mid]
            for nested_m in ds["associated_models"]:
                assert nested_m["role"] == expected[nested_m["id"]]

    # Preserve all 71 evaluation records across 19 models
    evals = client.get("/api/v1/evaluations/?limit=200").json()
    assert len(evals) == 71


def test_api_docs_disabled_by_default_and_enabled_via_env(monkeypatch):
    from fastapi.testclient import TestClient
    import main as main_mod

    monkeypatch.delenv("ENABLE_API_DOCS", raising=False)
    prod_app = main_mod.create_app()
    prod_client = TestClient(prod_app)
    for doc_path in ("/docs", "/redoc", "/openapi.json"):
        assert prod_client.get(doc_path).status_code == 404

    monkeypatch.setenv("ENABLE_API_DOCS", "true")
    dev_app = main_mod.create_app()
    dev_client = TestClient(dev_app)
    for doc_path in ("/docs", "/redoc", "/openapi.json"):
        assert dev_client.get(doc_path).status_code == 200



