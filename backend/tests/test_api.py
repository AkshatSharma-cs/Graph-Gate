from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.importer import get_fixture_snapshot

client = TestClient(app)

def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert "engine" in data

def test_demo_scenarios_endpoint():
    res = client.get("/api/demo/scenarios")
    assert res.status_code == 200
    scenarios = res.json()
    assert len(scenarios) >= 3
    assert {scenario["id"] for scenario in scenarios} >= {"scenario-risky", "scenario-safe", "scenario-remediated", "scenario-synthetic-upload"}
    assert scenarios[0]["id"] == "scenario-risky"

    for scenario in scenarios:
        result = client.post("/api/analyze", json={
            "scenario_id": scenario["id"],
            "baseline": scenario["baseline"],
            "candidate": scenario["candidate"],
        })
        assert result.status_code == 200
        assert result.json()["ci_status"] == scenario["expected_status"]
        assert result.json()["summary"]["new_violations_count"] == scenario["expected_new_violations"]

def test_configuration_import_accepts_snapshots_and_mcp_json():
    snapshot = get_fixture_snapshot("candidate-risky").model_dump()
    snapshot_res = client.post("/api/import/configuration", json=snapshot)
    assert snapshot_res.status_code == 200
    assert snapshot_res.json()["agents"][0]["id"] == "reporting-agent"

    uploaded_scan = client.post("/api/analyze", json={
        "baseline": {"agents": [], "tools": [], "identities": [], "resources": [], "destinations": [], "contexts": [], "policies": []},
        "candidate": snapshot_res.json(),
    })
    assert uploaded_scan.status_code == 200
    assert uploaded_scan.json()["summary"]["new_violations_count"] == 1

    mcp_res = client.post("/api/import/configuration", json={
        "mcpServers": {
            "drive": {"tools": [{"name": "read", "kind": "read", "resources": ["payroll.csv"]}]},
            "webhook": {"tools": [{"name": "send", "kind": "send", "destinations": ["external-webhook"]}]},
        }
    })
    assert mcp_res.status_code == 200
    assert mcp_res.json()["agents"][0]["framework"] == "mcp"
    assert "payroll.csv" in mcp_res.json()["identities"][0]["can_read"]

    invalid_res = client.post("/api/import/configuration", json={"agents": "invalid"})
    assert invalid_res.status_code == 422

def test_analyze_endpoint():
    baseline = get_fixture_snapshot("baseline").model_dump()
    candidate = get_fixture_snapshot("candidate-risky").model_dump()
    
    payload = {
        "scenario_id": "test-scenario",
        "baseline": baseline,
        "candidate": candidate
    }
    
    res = client.post("/api/analyze", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["ci_status"] == "fail"
    assert data["summary"]["new_violations_count"] == 1
    scan_id = data["scan_id"]
    
    # Check scan retrieval
    scan_res = client.get(f"/api/scans/{scan_id}")
    assert scan_res.status_code == 200
    
    # Check report.md
    md_res = client.get(f"/api/scans/{scan_id}/report.md")
    assert md_res.status_code == 200
    assert "GraphGate CI" in md_res.text
    
    # Check report.sarif
    sarif_res = client.get(f"/api/scans/{scan_id}/report.sarif")
    assert sarif_res.status_code == 200
    assert sarif_res.json()["version"] == "2.1.0"
    
    # Test simulate-fix endpoint
    fix_payload = {
        "candidate": candidate,
        "edge_to_remove": ["drive-read-id", "CAN_READ", "payroll.csv"]
    }
    fix_res = client.post(f"/api/scans/{scan_id}/simulate-fix", json=fix_payload)
    assert fix_res.status_code == 200
    fix_data = fix_res.json()
    assert fix_data["resolved"] is True
    assert fix_data["remediated_violation_count"] == 0

def test_corrected_snapshot_is_reanalyzed_and_findings_are_removed():
    baseline = get_fixture_snapshot("baseline").model_dump()
    initial = get_fixture_snapshot("candidate-risky").model_dump()
    initial_res = client.post("/api/analyze", json={"baseline": baseline, "candidate": initial})
    assert initial_res.status_code == 200
    initial_data = initial_res.json()
    assert initial_data["summary"]["new_violations_count"] == 1
    assert initial_data["findings"][0]["source_id"] == "payroll.csv"

    corrected = get_fixture_snapshot("candidate-risky").model_copy(deep=True)
    drive_identity = next(identity for identity in corrected.identities if identity.id == "drive-read-id")
    drive_identity.can_read.remove("payroll.csv")
    corrected_res = client.post("/api/analyze", json={
        "baseline": baseline,
        "candidate": corrected.model_dump(),
    })
    assert corrected_res.status_code == 200
    corrected_data = corrected_res.json()
    assert corrected_data["scan_id"] != initial_data["scan_id"]
    assert corrected_data["summary"]["new_violations_count"] == 0
    assert corrected_data["summary"]["total_candidate_violations"] == 0
    assert corrected_data["findings"] == []
