import sys
from pathlib import Path

# Ensure project root and backend dir are in sys.path from any working directory
_backend_dir = Path(__file__).resolve().parent.parent
_project_root = _backend_dir.parent
for _p in [str(_project_root), str(_backend_dir)]:
    if _p not in sys.path:
        sys.path.insert(0, _p)

import logging
import time
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import ValidationError
from backend.app.config import settings
from backend.app.schemas import (

    AnalyzeRequest,
    AnalysisResult,
    SimulateFixRequest,
    SimulateFixResult,
    DemoScenario,
    ConfigurationSnapshot,
)
from backend.app.importer import get_fixture_snapshot, parse_mcp_config
from backend.app.diff_engine import run_diff_analysis
from backend.app.remediation import simulate_remediation
from backend.app.reports import generate_markdown_report, generate_sarif_report
from backend.app.graph_engine import engine_manager
from backend.app.workspace_api import router as workspace_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("graphgate")

app = FastAPI(
    title="GraphGate CI API",
    description="Before-and-after capability graph analysis for AI agent configurations, using the in-memory engine or optional FalkorDB.",
    version=settings.app_version
)

# The hosted frontend shares this origin. Only allow the local Vite origins for development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


_request_buckets: dict[str, tuple[float, int]] = {}


@app.middleware("http")
async def limit_request_size(request: Request, call_next):
    """Apply basic body-size and analysis request limits."""
    content_length = request.headers.get("content-length")
    if content_length:
        try:
            if not request.url.path.startswith("/api/workspace/") and int(content_length) > 1_000_000:
                return JSONResponse(status_code=413, content={"detail": "Request body exceeds the 1 MB limit."})
        except ValueError:
            return JSONResponse(status_code=400, content={"detail": "Invalid Content-Length header."})
    if request.url.path == "/api/analyze" or request.url.path.endswith("/simulate-fix"):
        client = request.client.host if request.client else "unknown"
        now = time.monotonic()
        start, count = _request_buckets.get(client, (now, 0))
        if now - start >= 60:
            start, count = now, 0
        if count >= 30:
            return JSONResponse(status_code=429, headers={"Retry-After": str(max(1, int(60 - (now - start))))},
                                content={"detail": "Analysis rate limit reached. Try again in a minute."})
        _request_buckets[client] = (start, count + 1)
        if len(_request_buckets) > 10_000:
            _request_buckets.clear()
    return await call_next(request)

# In-memory storage of completed scans for session inspection
scan_store: dict[str, AnalysisResult] = {}
snapshot_store: dict[str, tuple] = {}  # scan_id -> (baseline_snapshot, candidate_snapshot)

@app.get("/api/health")
def get_health():
    """Health check endpoint indicating the graph engine actually in use."""
    engine_status = engine_manager.get_status()
    return {
        "status": "healthy",
        "app": settings.app_name,
        "version": settings.app_version,
        "engine": engine_status
    }

@app.get("/api/demo/scenarios", response_model=list[DemoScenario])
def list_demo_scenarios():
    """Returns the pre-seeded interactive demo scenarios."""
    baseline = get_fixture_snapshot("baseline")
    candidate_risky = get_fixture_snapshot("candidate-risky")
    candidate_safe = get_fixture_snapshot("candidate-safe")
    candidate_synthetic = get_fixture_snapshot("demo-upload-synthetic")
    candidate_remediated = candidate_risky.model_copy(deep=True)
    for identity in candidate_remediated.identities:
        if identity.id == "drive-read-id":
            identity.can_read = [resource for resource in identity.can_read if resource != "payroll.csv"]

    scenarios = [
        DemoScenario(
            id="scenario-risky",
            title="Payroll data reaches an external webhook",
            description="This change gives a reporting agent access to payroll data and adds an external sender.",
            expected_status="fail",
            expected_new_violations=1,
            explanation="Payroll data can pass through the reporting agent and reach an external webhook.",
            baseline=baseline,
            candidate=candidate_risky
        ),
        DemoScenario(
            id="scenario-safe",
            title="Internal feedback stays inside approved systems",
            description="A new feedback reader can only reach the internal Slack destination.",
            expected_status="pass",
            expected_new_violations=0,
            explanation="Zero new violations: All new capability flows remain completely confined within trusted internal boundaries.",
            baseline=baseline,
            candidate=candidate_safe
        ),
        DemoScenario(
            id="scenario-remediated",
            title="Fix: Remove payroll access",
            description="The sender remains configured, but the reader no longer has access to payroll data.",
            expected_status="pass",
            expected_new_violations=0,
            explanation="Path resolved: Removing read privilege on payroll.csv breaks the chain while preserving reporting capabilities.",
            baseline=baseline,
            candidate=candidate_remediated
        ),
        DemoScenario(
            id="scenario-synthetic-upload",
            title="Synthetic upload: restricted data reaches an external webhook",
            description="A locally created synthetic agent snapshot. It contains no real data or credentials.",
            expected_status="fail",
            expected_new_violations=1,
            explanation="The synthetic reader can access restricted payroll data and the shared agent context can reach an external webhook sender.",
            baseline=ConfigurationSnapshot(),
            candidate=candidate_synthetic
        )
    ]
    return scenarios

@app.post("/api/import/configuration", response_model=ConfigurationSnapshot)
def import_configuration(data: dict):
    """Validate a GraphGate snapshot or import the supported MCP JSON format."""
    try:
        if "mcpServers" in data:
            return parse_mcp_config(data)
        return ConfigurationSnapshot.model_validate(data)
    except (ValidationError, ValueError, TypeError) as exc:
        raise HTTPException(status_code=422, detail=f"Unsupported or invalid configuration JSON: {exc}") from exc

@app.post("/api/analyze", response_model=AnalysisResult)
def analyze_configurations(request: AnalyzeRequest):
    """
    Accepts baseline and candidate configuration snapshots.
    Builds isolated graphs, executes multi-hop Cypher queries, evaluates policies,
    and returns findings, graph data, and CI decision.
    """
    result = run_diff_analysis(
        baseline_snapshot=request.baseline,
        candidate_snapshot=request.candidate,
        scenario_id=request.scenario_id,
        traversal_limit=settings.max_path_traversal_limit
    )

    result.markdown_report = generate_markdown_report(result)
    scan_store[result.scan_id] = result
    snapshot_store[result.scan_id] = (request.baseline, request.candidate)
    return result

@app.get("/api/scans/{scan_id}", response_model=AnalysisResult)
def get_scan(scan_id: str):
    """Retrieves an existing scan result."""
    if scan_id not in scan_store:
        raise HTTPException(status_code=404, detail="Scan ID not found")
    return scan_store[scan_id]

@app.post("/api/scans/{scan_id}/simulate-fix", response_model=SimulateFixResult)
def run_simulate_fix(scan_id: str, request: SimulateFixRequest):
    """
    Simulates removing or narrowing a declared edge/scope in a temporary graph,
    rerunning the query to verify if the risky path disappears.
    """
    edge = request.edge_to_remove
    # If remediation option id provided, check if we can resolve edge
    if not edge and request.remediation_option_id and scan_id in scan_store:
        prior_scan = scan_store[scan_id]
        for opt in prior_scan.remediation_options:
            if opt.id == request.remediation_option_id and opt.edge_tuple:
                edge = opt.edge_tuple
                break

    fix_result = simulate_remediation(
        candidate_snapshot=request.candidate,
        edge_to_remove=edge,
        scope_change=request.scope_change
    )
    return fix_result

@app.get("/api/scans/{scan_id}/report.md")
def get_scan_markdown(scan_id: str):
    """Returns the Markdown formatted report for CI/PR comments."""
    if scan_id not in scan_store:
        raise HTTPException(status_code=404, detail="Scan ID not found")
    report_text = generate_markdown_report(scan_store[scan_id])
    return Response(content=report_text, media_type="text/markdown")

@app.get("/api/scans/{scan_id}/report.sarif")
def get_scan_sarif(scan_id: str):
    """Returns SARIF 2.1.0 JSON for GitHub Code Scanning integration."""
    if scan_id not in scan_store:
        raise HTTPException(status_code=404, detail="Scan ID not found")
    sarif_data = generate_sarif_report(scan_store[scan_id])
    return sarif_data

import os
from fastapi.staticfiles import StaticFiles
from backend.app.server import frontend_directory

app.include_router(workspace_router)

# If frontend production build exists, serve it
frontend_dist = frontend_directory()
if frontend_dist is not None:
    app.mount("/", StaticFiles(directory=str(frontend_dist), html=True), name="frontend")

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=port, reload=True)


