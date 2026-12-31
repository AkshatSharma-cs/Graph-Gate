# GraphGate Beta 2 plan

## 1. Executive summary

Refine the Beta 1 editor and produce a wheel with bundled UI assets and a local console command.

## 2. Beta 1 baseline

Starting branch `main`, HEAD `432817a8b751ef46c3937f1929458dced4082f89`. The checkout already contains the Beta 1 changes, including tracked backend/UI changes and untracked workspace, tests, fixture, plan and guides. No AGENTS.md was found. Record the complete status in Progress tracker.

## 3. Source-code assessment

Source JSON with exact decimal numbers flows through a strict parser. Typed projections serve forms, native graphs and policy review. Workspace revisions live in React. The server is stateless for workspace requests. The CLI reuses parsing and comparison and stages local file replacement.

## 4. Confirmed implementation gaps

P0 — Noninteractive approval binds only the original target bytes, so the proposal can change after preview. P1 — No installable frontend distribution, Claude rules only get nonempty-string validation, built-in applicability is opaque, diff shows whole entities and exports do not record a revision. P2 — Nested navigation, default graph routing through labels, and MCP-only frontend regression checks.

## 5. Documentation discrepancies

The current install guide requires source and Node. Baseline recovery uses a target-only digest. Historical screenshot paths are machine-specific. Validate exact current docs and commands as each area changes.

## 6. Target product specification

Install a local wheel, start loopback UI with one command, review native and Claude changes through clear validation, and confirm file updates against the exact reviewed inputs.

## 7. Technical decisions

Preserve JSON without interpreting unsupported rules. Retain the policy engine, app routes, CLI scan flags and package dependencies where practical. Use standard-library approval fingerprints, bounded inputs and explicit file replacement. Use React Flow for existing declared relationships.

## 8. Architecture changes

Extend workspace response data with diagnostics and summaries. Separate UI revision status from exported bytes. Stage only application Python, example fixtures and compiled UI into the wheel.

## 9. Implementation phases

### 0. Baseline

- Objective — Baseline
- Relevant files — Existing docs, configuration, CLI, frontend, tests, CI
- Steps — Trace current workflows and rerun the baseline
- Dependencies — Existing checkout and toolchains
- Acceptance — Capture actual baseline
- Checks — pytest, npm run build, Playwright MCP
- Status — [x] VERIFIED
- Actual results — Reproduced 50 passing backend tests, the Vite 5 baseline production build and all six historical Playwright MCP workflow groups. Baseline retained one Starlette/httpx deprecation warning.

### 1. Claude settings

- Objective — Claude settings
- Relevant files — configuration.py, ConfigEditor.tsx
- Steps — Validate a narrow documented rule grammar, report duplicates and unsupported forms, preserve unknown data
- Dependencies — Vendor docs
- Acceptance — Lists round-trip with diagnostics
- Checks — pytest, npm run test:e2e
- Status — [x] VERIFIED
- Actual results — Validated documented bare, scoped file, wildcard and domain forms. Unsupported syntax and duplicate declarations remain intact and receive diagnostics. Pytest, component and Chromium/Firefox/WebKit flows verified display and round trips. Vendor sources are linked in the format guide with consultation date.

### 2. Policy transparency

- Objective — Policy transparency
- Relevant files — configuration.py, policies.py, Workspace.tsx
- Steps — Report per-check applicability and incomplete review using existing evaluator
- Dependencies — Current path query
- Acceptance — Exercise limit boundary and skipped states
- Checks — pytest, npm run test:e2e
- Status — [x] VERIFIED
- Actual results — Existing evaluator reports named outcome counts, skipped conditions, missing declared paths and incomplete evaluation. Synthetic tests proved 250 paths is complete and 251 available paths is truncated. All three browser projects exercised the limit.

### 3. File reliability

- Objective — File reliability
- Relevant files — config_files.py, test_configuration.py
- Steps — Bind approvals to both files, paths, operation and format. Reread after approval and test failures
- Dependencies — Existing standard library write path
- Acceptance — Changed inputs, failures and cancellation leave target intact
- Checks — pytest
- Status — [x] VERIFIED
- Actual results — Approval binds original and proposal bytes, resolved paths, operation and format. Tests passed for expired approval, cancellation, changed proposal during staging, backup/write failure, missing validity, exact rollback and recovery over a malformed target.

### 4. Installation

- Objective — Installation
- Relevant files — pyproject.toml, CLI, main.py, scripts
- Steps — Stage an allowlisted wheel with production assets and verify installed commands outside checkout
- Dependencies — Python, npm and build frontend
- Acceptance — Fresh install serves assets without Node
- Checks — build_wheel.py, smoke_wheel.py
- Status — [x] VERIFIED
- Actual results — Built a pure Python wheel with production assets, fixture JSON and font license. Installed with pip in a clean temporary venv, ran outside checkout with the venv alone on PATH, and exercised console help/version, serving, assets, preview, confirmation, backup, rollback, occupied port and graceful shutdown.

### 5. Workspace design

- Objective — Workspace design
- Relevant files — Workspace.tsx, ConfigEditor.tsx, workspace.css
- Steps — Compact header and navigation, improve drafts, form fields and actions
- Dependencies — Taste workspace direction
- Acceptance — Usable compact layouts and visible focus
- Checks — Playwright
- Status — [x] VERIFIED
- Actual results — Reduced filename size and removed the secondary native category tab bar. Added a contextual selector, compact actions, required markers and form cancellation. Verified on synthetic content at all six widths.

### 6. Graph

- Objective — Graph
- Relevant files — GraphExplorer.tsx, workspace.css, Workspace.tsx
- Steps — Improve nodes, path routing, direct connection selection and full-screen navigation
- Dependencies — Existing React Flow
- Acceptance — Readable direction and entity navigation
- Checks — Playwright
- Status — [x] VERIFIED
- Actual results — Added color plus icons, direction-sensitive handles, selected and directly connected highlights, interactive legend, fullscreen and navigation to editing. Browser projects verified graph interactions and keyboard dismissal.

### 7. Comparison

- Objective — Comparison
- Relevant files — configuration.py, workspace API and editor
- Steps — Add field summaries and ordered-list differences while keeping raw data and reversion
- Dependencies — Existing semantic comparison
- Acceptance — Review changes without reading entire entities
- Checks — pytest, Playwright
- Status — [x] VERIFIED
- Actual results — Default grouping presents field-level original and working values, named change kinds, filtering and revert controls. Raw view retains JSON, with line-range highlighting. Object key order, list changes, nested values and reversion guards tested.

### 8. Browser reliability

- Objective — Browser reliability
- Relevant files — Workspace.tsx and ConfigEditor.tsx
- Steps — Guard pending work, track exported revisions and reject stale results
- Dependencies — Existing history and API
- Acceptance — Failed edits and navigation preserve state
- Checks — Playwright
- Status — [x] VERIFIED
- Actual results — Browser revision and last-export states are separate. In-app confirmation protects unapplied and imported drafts. Validation/network requests preserve the last valid state and obsolete comparisons are aborted. Legacy examples return to the open revision.

### 9. Test infrastructure

- Objective — Test infrastructure
- Relevant files — frontend/package.json and tests
- Steps — Run component, lint and repository-owned browser suites
- Dependencies — Locked test tools
- Acceptance — One-command reproducible suites
- Checks — npm run test, npm run test:e2e, npm run lint
- Status — [x] VERIFIED
- Actual results — Added Vitest, ESLint, TypeScript, Playwright, and axe commands. Reused the historical browser journey and added focused native, Claude, large-input and accessibility coverage. Final suite runs through a repository-owned loopback webServer.

### 10. Regression journeys

- Objective — Regression journeys
- Relevant files — backend/tests and frontend/tests
- Steps — Run ten requested journeys using synthetic files
- Dependencies — Installed tool and browser suites
- Acceptance — Record completed journeys and limits
- Checks — pytest, Playwright, smoke_wheel.py
- Status — [x] VERIFIED
- Actual results — 63 backend tests and 13 browser tests passed. Two planned skips apply to the Chromium-only axe test across Firefox and WebKit. The CLI journey uses a browser download and temporary original file. Installed package verification used a separate clean environment.

### 11. Visual and accessibility

- Objective — Visual and accessibility
- Relevant files — Playwright, docs/images
- Steps — Inspect six widths, keyboard, contrast and browser projects
- Dependencies — Synthetic UI states
- Acceptance — Relative documentation images and actual browser results
- Checks — Playwright MCP and standard tests
- Status — [x] VERIFIED
- Actual results — Inspected current welcome, intake, native and Claude forms, graph and fullscreen, comparison, policy, raw and invalid drafts, export, empty state and confirmation. Captured six repository-relative product images. Adjusted the tablet entity selector and graph label spacing after visual inspection.

### 12. Performance

- Objective — Performance
- Relevant files — Backend and browser fixture harness
- Steps — Measure small, medium and near-limit data with repeatable inputs
- Dependencies — Final build
- Acceptance — Report representative timings and environment
- Checks — Benchmark script and Playwright
- Status — [x] VERIFIED
- Actual results — Measured synthetic validation, graph projection, comparison, browser operations and CLI startup. Eliminated a repeated comparison request for the same working object, indexed graph lookups, and deferred heavy analysis imports for help/version. Recorded absolute timings and two directly comparable CLI startup runs.

### 13. Documentation

- Objective — Documentation
- Relevant files — README, docs, CHANGELOG, historical links
- Steps — Document implementation, compatibility, limits and exact commands
- Dependencies — Implementation and evidence
- Acceptance — Working relative references and accurate documentation
- Checks — Link validation
- Status — [x] VERIFIED
- Actual results — Updated metadata, README and format, architecture, user, CLI, development and testing guides. Added changelog and repository screenshot references. Historical Beta 1 screenshots now use relative paths.

### 14. CI

- Objective — CI
- Relevant files — .github/workflows/graphgate.yml
- Steps — Add project checks and isolated install smoke, preserve example workflow
- Dependencies — All local suites
- Acceptance — Validate workflow and run local equivalents
- Checks — YAML parse, local suite commands
- Status — [x] VERIFIED
- Actual results — Ordinary CI now checks backend, type checking, lint, component tests, build, Chromium and clean installed wheel. Preserved the consumer example workflow. Parsed YAML and executed local equivalents. GitHub-hosted execution remains unverified.

### 15. Final review

- Objective — Final review
- Relevant files — All task files
- Steps — Inspect diff and repeat applicable checks
- Dependencies — Completed evidence
- Acceptance — Publish no artifacts externally and document blockers
- Checks — git diff --check and verification suites
- Status — [x] VERIFIED
- Actual results — Reviewed the working tree. Repeated the clean lockfile install, lint, component tests, type check, production build, all three browser projects, screenshot checks, isolated wheel build, installed workspace API/CLI smoke, docs links, YAML parse and whitespace checks after the final fixes.

## 10. File-level change plan

Backend configuration, policies, workspace API and CLI. Frontend workspace, graph, styles and tests. Root Python package metadata, build/smoke scripts, project CI and product documentation.

## 11. Acceptance criteria

Verify native and Claude editing, unknown data, policy applicability, bound confirmation, recovery, wheel installation, usable UI, graph, diff, revision isolation, automated tests, responsive evidence, docs and CI. Detailed definition of done will be updated against executed checks.

### Definition of done

- [x] Existing Beta 1 functionality preserved.
- [x] Native configuration editing verified.
- [x] Claude settings editing improved.
- [x] Supported syntax validation implemented.
- [x] Unknown configuration data preserved.
- [x] Unsupported capabilities clearly communicated.
- [x] Policy metadata and actual evaluation distinguished.
- [x] Incomplete policy reviews clearly indicated.
- [x] File preview and confirmation consistent.
- [x] Backup and restoration verified.
- [x] CLI installation simplified.
- [x] Local Python distribution built.
- [x] Installed application tested outside repository.
- [x] Installed editor works without a frontend build.
- [x] Configuration workspace refined.
- [x] Graph visualization improved.
- [x] Semantic change comparison implemented.
- [x] Browser editing history verified.
- [x] Frontend regression tests automated.
- [x] Existing backend tests preserved.
- [x] End-to-end journeys executed.
- [x] Responsive layouts inspected.
- [x] Documentation expanded.
- [x] Screenshots included using relative links.
- [x] CI configuration prepared.
- [x] Final verification completed.
- [x] Remaining limitations documented.

## 12. Testing strategy

Use synthetic documents for pytest, component tests, Playwright tests, packaged CLI smoke and visual review. Run ordinary source and installed entry points.

## 13. Progress tracker

Initial status follows. No stage, commit, push, publication or deployment is authorized.

All phases are verified for the local Beta 2 scope. Existing working-tree changes were carried forward. The release wheel is `dist/graphgate_ci-0.2.0b2-py3-none-any.whl`.

```text
## main...origin/main
 M README.md
 M backend/app/cli.py
 M backend/app/graph_builder.py
 M backend/app/main.py
 M backend/tests/test_api.py
 M frontend/index.html
 M frontend/src/App.tsx
 M frontend/src/api/client.ts
 M frontend/src/components/CIReportView.tsx
 M frontend/src/components/CompareSnapshots.tsx
 M frontend/src/components/CustomNodes.tsx
 M frontend/src/components/FindingsTable.tsx
 M frontend/src/components/GraphExplorer.tsx
 M frontend/src/components/KPICards.tsx
 M frontend/src/components/PolicyList.tsx
 M frontend/src/components/Sidebar.tsx
 M frontend/src/components/SimulateFixModal.tsx
 M frontend/src/components/TopNav.tsx
 M frontend/src/main.tsx
 M run.py
?? GRAPHGATE_UPGRADE_PLAN.md
?? backend/app/config_files.py
?? backend/app/configuration.py
?? backend/app/fixtures/demo-upload-synthetic.json
?? backend/app/workspace_api.py
?? backend/tests/test_configuration.py
?? docs/
?? frontend/src/workspace/
?? frontend/tests/
```

## 14. Verification results

| Check | Observed result |
| --- | --- |
| Beta 1 baseline | 50 pytest cases, six MCP workflow groups and the original Vite build passed. |
| Backend | 63 passed on Windows and Python 3.13.5. One inherited Starlette/httpx deprecation warning. |
| Frontend | Four Vitest cases passed. TypeScript, ESLint and the Vite 8 production build passed. |
| E2E | 13 passed across Chromium, Firefox and WebKit. The Chromium axe test is intentionally skipped in the two other projects. |
| Accessibility | Chromium axe found no WCAG A/AA violations in the welcome and import views under the configured tags. Keyboard navigation and fullscreen focus restoration were checked. |
| Wheel | Built with build isolation and installed 0.2.0b2 with runtime dependencies into a fresh temporary venv. Console, editor assets, workspace API, examples, port conflict, shutdown, validation, preview, save and restore passed. |
| Dependency audit | Zero production dependency advisories reported by npm audit. One moderate development-only transitive advisory remains in `postcss-selector-parser` after upgrading the build/test tools. |
| CI and docs | GitHub Actions YAML parsed locally. Relative documentation links resolve. `git diff --check` passed. |

**Screenshots** — [welcome at 1920 × 1080](docs/images/welcome.png), [native editor at 1440 × 900](docs/images/native-editor.png), [fullscreen graph at 1366 × 768](docs/images/native-graph.png), [policy review at 1024 × 768](docs/images/policy-review.png), [semantic changes at 768 × 1024](docs/images/change-review.png), and [Claude settings at 390 × 844](docs/images/claude-permissions.png).

**Timing** — Windows 10 build 19045, CPython 3.13.5 and Node 24.13.0. Backend values are medians of nine in-process samples.

| Synthetic document | Input | Validate | Project and review | Compare |
| --- | ---: | ---: | ---: | ---: |
| Small, 11 entities | 752 bytes | 0.06 ms | 0.23 ms | 0.21 ms |
| Medium, 118 entities | 107,719 bytes | 0.44 ms | 2.54 ms | 2.57 ms |
| Large, 499 entities | 993,250 bytes | 4.37 ms | 18.11 ms | 15.68 ms |

Median cold subprocess `--version` startup measured 382.55 ms before deferring graph imports and 100.15 ms afterward. This comparison uses the same host and nine samples per run. Medium and large backend fixtures reached the policy review cap.

Browser observations from one local Chromium pass include request, rendering and automation overhead. The initial navigation took 123 ms. The three documents took 75/92/260 ms to open, 110/192/536 ms to display their first graph node, 65/103/329 ms to apply raw edits, 41/38/54 ms to show changes, 146/156/397 ms for undo plus redo, and 43/44/38 ms to start a download. The largest browser payload was 981,623 bytes. These are sampled local timings, not performance guarantees.

## 15. Remaining limitations

The Claude adapter recognizes a narrow syntax subset and cannot determine effective permissions. Large or dense native graphs benefit from filtering; the layout uses deterministic columns instead of general edge routing. Browser revisions are memory-only. Independent external writers do not share GraphGate’s lock. Installed smoke was on Windows, with the Python dependency set resolved at installation. GitHub-hosted CI and live FalkorDB were not run.

## 16. Release-readiness assessment

The local beta is suitable for subsequent skill-integration work. For external distribution, execute the configured hosted CI on the candidate and review the remaining development-only advisory. Agent skill packaging, public package publication and deployment remain outside this iteration.
