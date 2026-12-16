# GraphGate CI

GraphGate compares two AI agent configuration snapshots and finds sensitive data paths that become reachable after a change. It shows the path, evaluates deterministic policies, simulates removing a capability, and exports JSON and SARIF reports.

The website's example scenarios run the real analysis engine. They are demonstrations, not GitHub pull request checks. A merge gate exists only when a repository runs the CLI in its own GitHub Actions workflow and requires that check.

## How analysis works

```mermaid
flowchart LR
  A[Before configuration] --> N[Validate and normalize]
  B[After configuration] --> N
  N --> G[Build capability graphs]
  G --> T[Find source to destination paths]
  T --> P[Apply deterministic policies]
  P --> D[Compare findings and report]
```

GraphGate checks reachability implied by declared configuration. It does not establish that data was accessed or sent at runtime. No LLM decides policy outcomes.

The in-memory graph engine is the default and requires no graph server. Set `FALKORDB_HOST` to opt into FalkorDB. The health endpoint reports the engine actually active; the in-memory implementation is purpose-built for GraphGate's path query and is not a Cypher engine.

## Run locally

Requirements: Python 3.11+, Node.js 18+.

```bash
python -m venv .venv
# Activate the virtual environment, then:
python -m pip install -r backend/requirements.txt
cd frontend && npm ci && npm run build && cd ..
python run.py
```

Open `http://127.0.0.1:8000`. The API is documented at `/docs`, and `/api/health` reports service and graph engine status.

To use the frontend dev server, run `npm run dev` in `frontend` and open the Vite URL. The API uses the same-origin `/api` path; proxy it to the backend in your local dev setup when needed.

## CLI and pull request checks

Snapshots are JSON files using the schema in `backend/app/schemas.py`. For example:

```bash
python backend/app/cli.py \
  --baseline backend/app/fixtures/baseline.json \
  --candidate backend/app/fixtures/candidate-risky.json \
  --json findings.json --sarif findings.sarif --fail-on critical
```

The CLI exits `1` when a new finding meets the selected severity threshold, `0` otherwise, and `2` when an input cannot be loaded. Thresholds are `critical`, `high`, `medium`, `low`, `info`, and `never`. The safe and risky fixtures provide pass and fail examples. The built-in website scenarios are `scenario-safe`, `scenario-risky`, and `scenario-remediated`.

To adopt the example workflow, copy [graphgate-example.yml](.github/workflows/graphgate-example.yml) into the repository that owns the configuration, change `CONFIG_FILE` and `paths` to match its JSON snapshot, and require the `graphgate` job in branch protection. The workflow checks the PR head against its base revision, writes findings to the job summary, preserves reports as an artifact, and attempts SARIF upload. SARIF upload requires GitHub code scanning support and repository permissions. The public GraphGate site does not block merges.

## Stack and deployment

- FastAPI, Pydantic, Python graph traversal, optional FalkorDB
- React, TypeScript, Vite, React Flow
- Docker image builds the frontend and serves it with FastAPI.

The [public Render site](https://graph-gate.onrender.com) was verified on 2026-12-16: the home page returned HTTP 200, `/api/health` reported `healthy` with the `in_memory` engine, and the live risky, safe, and remediated analysis examples returned the expected results. The service uses the existing free Render web service and URL. Deploy with the included [Render configuration](render.yaml) or [Dockerfile](Dockerfile). The service binds to `0.0.0.0:$PORT`. No persistent disk is needed for analysis. Scan history is held in process memory and resets when the service restarts.

## Tests

```bash
cd backend && python -m pytest
cd frontend && npm ci && npm run build
```

Backend tests cover path detection, snapshot differences, remediation, and API behavior. The frontend build runs TypeScript checks before bundling.

## Limitations and security notes

- The public demo scenarios are controlled examples. Do not upload sensitive production configurations to a public instance.
- API scan storage is in memory and is not tenant-isolated; the public demo should be treated as non-confidential.
- Supported inputs are GraphGate's normalized snapshot JSON and the existing MCP importer. This is not a universal agent configuration parser.
- The traversal model covers the declared read identity, tool, shared context, agent, outbound tool, and destination chain. It does not model runtime behavior or arbitrary graph queries.
- FalkorDB is optional; configure it only when a reachable service is available.

## License

See [LICENSE](LICENSE).
