# GraphGate upgrade plan

## 1. Executive summary

Make the configuration workspace the default product entry and keep the existing analysis experience reachable through examples.

## 2. Existing architecture

FastAPI serves React/Vite, with React Flow, Pydantic models, graph normalization, deterministic path evaluation, memory storage and optional FalkorDB. The CLI emits JSON and SARIF.

## 3. Existing functionality

Scenario loading, legacy JSON/MCP import, graph analysis, comparison, remediation simulation, Markdown/SARIF and CLI severity gating.

## 4. Current limitations

Legacy UI is scenario-led. Import projects into Pydantic models, dropping unknown data. It has no durable editor history or controlled configuration output.

## 5. Verified implementation gaps

The existing import route receives parsed JSON, so duplicate keys are already lost. Normalization derives contexts and defaults. Neither is suitable as the editor’s lossless document store.

## 6. Target product specification

Import, create or explore examples. Edit native entities and supported Claude permission lists, review validation and changes, export JSON, and restore backups.

## 7. Target architecture

```mermaid
flowchart LR
  Browser --> API[Workspace API]
  CLI --> Core[Configuration validation and comparison]
  API --> Core
  Core --> Graph[Declared graph and existing policy engine]
  Browser --> Download[JSON downloads]
  CLI --> Files[Explicit atomic local writes]
```

## 8. Technical decisions and justification

Keep source JSON separate from typed projections. Add stateless workspace endpoints alongside legacy endpoints. Browser downloads avoid arbitrary server filesystem paths.

## 9. Configuration data model

Document format plus original JSON, last valid working JSON, pending draft and undo/redo history. Derived data attaches to a validated version.

## 10. Supported input formats

Native GraphGate snapshots and project-level Claude Code settings JSON. The adapter supports three permission lists and preserves unknown settings. [Claude Code settings](https://code.claude.com/docs/en/settings) and [permission rules](https://code.claude.com/docs/en/permissions).

## 11. Backend implementation plan

Share parser, consistency checks, compare and serialization between CLI and workspace API. Preserve existing scan contracts.

## 12. Frontend implementation plan

Add a separate configuration workspace and make the existing interface an optional example path.

## 13. API contracts

Workspace validation accepts raw JSON to detect duplicate keys. `GET /api/workspace/schema` exposes native fields and reference mappings. `POST /api/workspace/{validate,edit,compare,revert}` uses raw UTF-8 for validation and version-text envelopes for edits, comparison and revert. Responses carry field paths, graph availability and policy applicability.

## 14. Configuration editing workflow

```mermaid
flowchart LR
  Import[Import or create] --> Original[Original]
  Original --> Working[Working version]
  Draft --> Validation
  Validation -->|Valid| Working
  Working --> Review[Review and export]
  Review --> Restore[Restore from backup]
```

## 15. Validation and policy workflow

Validate format, types and references before projection. Evaluate applicable existing checks only when the source establishes the necessary data.

## 16. Save, backup and rollback design

Browser downloads edited files and original backups. CLI previews before explicit confirmation, backs up the destination, detects intervening changes and replaces atomically.

## 17. Privacy and data handling

Workspace documents are ephemeral. Default to loopback, do not execute imported content, and keep uploads out of legacy scan storage.

## 18. Testing strategy

Exercise strict parsing, round-trip data, semantic comparison, file operations, existing tests and browser journeys with synthetic data.

## 19. Implementation phases

### 0. Audit and baseline

- Objective — Audit and baseline
- Existing files — README, backend, frontend, CI
- Expected changes — Plan
- Steps — Inventory and run existing checks
- Dependencies — Installed toolchains
- Acceptance — Record baseline
- Checks — `pytest; tsc; npm build`
- Status — [x] VERIFIED
- Actual results — 19 backend tests passed with one pre-existing Starlette/httpx deprecation warning. Lockfile install and baseline production build passed. The baseline build warned about a chunk above 500 kB. No standalone frontend tests or lint script existed.

### 1. Architecture

- Objective — Architecture
- Existing files — schemas, normalize, CLI, App
- Expected changes — Plan
- Steps — Separate documents from graph projections
- Dependencies — Audit
- Acceptance — Document data flow
- Checks — `Review contracts`
- Status — [x] VERIFIED
- Actual results — Reviewed stateless workspace API, CLI and graph projection boundaries. Legacy API and CLI checks passed. FastAPI request streaming, Pydantic strict validation and React Flow viewport behavior checked against Context7 and installed types.

### 2. Input and adapters

- Objective — Input and adapters
- Existing files — schemas, importer
- Expected changes — configuration.py, workspace_api.py
- Steps — Strict parse, format detection, reference validation, lossless JSON
- Dependencies — Architecture
- Acceptance — Native and Claude fixtures round-trip
- Checks — `pytest`
- Status — [x] VERIFIED
- Actual results — Pytest exercised strict parsing, bounded streaming input, format selection, duplicate keys and IDs, invalid references, and lossless native and Claude round trips.

### 3. Configuration workspace

- Objective — Configuration workspace
- Existing files — App, existing examples
- Expected changes — Workspace, editor and client
- Steps — Entry screen, structured fields, raw drafts and history
- Dependencies — Input API
- Acceptance — Synthetic input editing works
- Checks — `tsc; Playwright`
- Status — [x] VERIFIED
- Actual results — Playwright exercised creation, file upload, drop, paste, native form validation, addition, removal, raw drafts, history, resets and independent documents.

### 4. Graph visualization

- Objective — Graph visualization
- Existing files — GraphExplorer, normalize
- Expected changes — GraphExplorer, Workspace
- Steps — Declared graph, graph filters and editor selection
- Dependencies — Workspace
- Acceptance — Current entities and edges visible
- Checks — `Playwright`
- Status — [x] VERIFIED
- Actual results — Playwright exercised graph rendering, inspection, filters, search, fit and return to the selected editor form. A targeted test verified pan, zoom and retention of the viewport after navigation. Visual review drove the compact layout and visible zoom controls.

### 5. Policy review

- Objective — Policy review
- Existing files — graph queries, policies
- Expected changes — configuration.py, workspace_api.py
- Steps — Reuse fixed checks with applicability and missing-data boundaries
- Dependencies — Validated native configuration
- Acceptance — No false pass for incomplete inputs
- Checks — `pytest; Playwright`
- Status — [x] VERIFIED
- Actual results — Pytest verified complete-path applicability, unknown trust review, an applicable policy violation, evaluated paths without findings, and unsupported Claude inputs. Playwright verified unsupported and not-evaluated views.

### 6. Change preview

- Objective — Change preview
- Existing files — CompareSnapshots
- Expected changes — configuration.py, Workspace
- Steps — Semantic diff, per-change revert and reset
- Dependencies — Shared document API
- Acceptance — Ordering and history behave consistently
- Checks — `pytest; Playwright`
- Status — [x] VERIFIED
- Actual results — Pytest verified deterministic comparisons, key and array ordering, isolated document edits, reverts and rejected dependent removals. Playwright exercised side-by-side preview, history, per-change revert and stale response handling.

### 7. Save and restore

- Objective — Save and restore
- Existing files — cli, importer
- Expected changes — config_files.py, cli.py, Workspace
- Steps — Browser downloads and backup import, CLI preview and atomic replace
- Dependencies — Shared validation and diff
- Acceptance — Temporary-file rollback works
- Checks — `pytest; CLI smoke`
- Status — [x] VERIFIED
- Actual results — Playwright checked actual working JSON, original backup and summary downloads, re-import and restore. CLI tests used temporary files for confirmation, byte-exact rollback, invalid-target recovery, external modification, failed replacement and read-only staging cleanup.

### 8. Frontend design

- Objective — Frontend design
- Existing files — index.css, App
- Expected changes — workspace.css and workspace components
- Steps — Responsive neutral workbench and accessible controls
- Dependencies — Workspace features
- Acceptance — Four viewport checks
- Checks — `Playwright`
- Status — [x] VERIFIED
- Actual results — Applied the Taste workspace folio direction with the existing neutral palette and locally bundled Instrument Sans. Verified keyboard entry, confirmation dialogs and the four viewport widths.

### 9. Privacy and reliability

- Objective — Privacy and reliability
- Existing files — main, config, API client
- Expected changes — workspace_api.py, Workspace, docs
- Steps — Bounded requests, ephemeral state, local-only upload defaults
- Dependencies — Contracts
- Acceptance — No raw configuration logs or persistence
- Checks — `pytest; source review`
- Status — [x] VERIFIED
- Actual results — Workspace API calls never create legacy scan entries. Custom uploads in the UI are limited to loopback. Verified bounded body reads, no command execution and preserved working revisions during validation errors.

### 10. Regression tests

- Objective — Regression tests
- Existing files — backend/tests, package.json
- Expected changes — test_configuration.py, browser journey tests
- Steps — Exercise custom data and legacy compatibility
- Dependencies — Feature implementation
- Acceptance — Execute complete journeys
- Checks — `pytest; Playwright`
- Status — [x] VERIFIED
- Actual results — 50 backend tests passed. The Playwright MCP regression script passed six grouped browser workflows. The CLI journey runs in pytest.

### 11. Browser verification

- Objective — Browser verification
- Existing files — Vite and static serving
- Expected changes — Screenshots outside repo
- Steps — Inspect four viewports, error and keyboard behavior
- Dependencies — Running application
- Acceptance — Verify screenshots and requests
- Checks — `Playwright MCP`
- Status — [x] VERIFIED
- Actual results — Reran the six browser workflow groups on the final build and inspected four final screenshots. No horizontal overflow at the requested dimensions. The separate graph asset failure test confirmed the editor retained an edited working revision.

### 12. Documentation

- Objective — Documentation
- Existing files — README
- Expected changes — README and docs
- Steps — Document workflows, limits and commands
- Dependencies — Implemented behavior
- Acceptance — Examples match checked commands
- Checks — `Link review`
- Status — [x] VERIFIED
- Actual results — README and four guides written. Relative file links exist. Documented read-only validate and preview commands and the legacy CLI smoke command executed successfully.

### 13. Final verification

- Objective — Final verification
- Existing files — All changed files
- Expected changes — Plan
- Steps — Run suites and review complete diff
- Dependencies — All phases
- Acceptance — Record results and remaining limits
- Checks — `pytest; tsc; build; git diff --check`
- Status — [x] VERIFIED
- Actual results — 50 backend tests and the six Playwright workflow groups passed. The separate TypeScript check, final Vite build, visual inspection, documentation link checks and repository whitespace checks passed.

## 20. Acceptance criteria

Verify independent real inputs, immutable original, validation and applicability, reversible editing, usable exports, controlled save and restore, example compatibility and responsive browser workflows.

## 21. Progress tracker

Initial branch `main`, HEAD `432817a8b751ef46c3937f1929458dced4082f89`. Initial dirty files were `backend/app/main.py`, `backend/tests/test_api.py`, `frontend/src/App.tsx`, `frontend/src/api/client.ts`, `frontend/src/components/{CIReportView,CompareSnapshots,CustomNodes,FindingsTable,GraphExplorer,KPICards,PolicyList,Sidebar,SimulateFixModal,TopNav}.tsx`, and untracked `backend/app/fixtures/demo-upload-synthetic.json`. No repository AGENTS.md found.

All phases are verified for the local editor. Existing working-tree changes were preserved. No commits, pushes, deployments or changes to real configuration files were made.

## 22. Decisions and deviations

Keep legacy MCP import available to local example users. The hosted UI exposes only example data. Use backend validation for both CLI and web editing. Browser exports use downloads. CLI writes require an existing target, validated input and deliberate confirmation. Workspace graphs use declared edges and the in-memory engine even when legacy scans can use FalkorDB. The browser keeps 30 recent working revisions plus the original.

## 23. Known limitations

Claude settings cannot establish GraphGate graph relationships or effective permissions. Native policies evaluate complete declared paths and report the review limit. CLI writers check target bytes and file metadata before atomic replacement. Independent external writers do not share GraphGate’s lock. Browser revisions are memory-only.

## 24. Final verification results

- Baseline `python -m pytest -q` ran 19 tests successfully. Final `python -m pytest backend/tests -ra` ran 50 tests successfully, with one Starlette/httpx deprecation warning inherited from the baseline.
- `npm --prefix frontend ci --no-audit --no-fund`, `npm --prefix frontend exec -- tsc --project frontend/tsconfig.json --noEmit` and `npm --prefix frontend run build` passed. The upgraded build split the examples and graph into separate chunks and stayed below Vite’s baseline warning threshold. No lint command is defined.
- `node --check frontend/tests/workspace.playwright.js` and `git diff --check` passed. The working tree retained its pre-existing changes and contains no generated screenshots or logs.
- Read-only CLI smoke commands for `validate`, `preview`, and legacy scan analysis passed against repository fixtures. All write and rollback tests used temporary files.
- Playwright verified creation and round-trip import, unrelated native data, Claude settings preservation, malformed JSON recovery, history and reverts, examples and session switching. Three deliberate requests returned validation errors and there were no unexpected browser errors in the regression run. A separate intentional graph module failure preserved the edited workspace.
- Captured and inspected [desktop editor](docs/images/beta1/graphgate-editor-1440.png), [laptop graph](docs/images/beta1/graphgate-graph-1366.png), [tablet comparison](docs/images/beta1/graphgate-changes-768.png), and [mobile settings](docs/images/beta1/graphgate-settings-390.png).

## 25. Remaining work

No pending local editor implementation work. Agent skill packaging and public deployment were outside the requested scope. Live FalkorDB and browsers beyond Playwright Chromium were not exercised.
