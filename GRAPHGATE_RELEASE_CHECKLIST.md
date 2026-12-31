# GraphGate 1.0.0rc1 release qualification

## Publication

[x] VERIFIED — Started from clean release branch at `ee1c64c`. Fast-forwarded to `71225c5`, which added only the [MIT license](LICENSE). Confirmed the copyright and terms against the [OSI text](https://opensource.org/license/mit). Public repository, PR #1, base main and head verified. No conflicting RC tag or release at preflight.

[x] VERIFIED — MIT metadata, exact license in wheel, sdist and standalone skill, preserved third-party notices, release URLs, [installation instructions](skills/graphgate/references/installation.md) and [Agensi copy](docs/AGENSI_LISTING.md). Skill ZIP contains 12 files, including root SKILL.md and LICENSE. Metadata validation and extracted examples passed.

[x] VERIFIED — Pre-merge Windows qualification passed 67 pytest, four Vitest and 13 Playwright cases with two Chromium-only axe skips on other browsers. Type checking, lint, production build, pip check, locked npm install and full and production npm audits passed with zero npm advisories. Checked 66 relative links before adding the two references above. Tested the wheel in a clean environment and exercised pipx in isolated directories. Added macOS installation verification alongside Ubuntu CI.

For publication, require passing checks on the PR and merged main commit. Rebuild from the verified commit, verify SHA256SUMS against the uploaded assets and test anonymous downloads. No PyPI publication or Agensi submission.

## Historical qualification

The results below describe the pre-licensing build and draft PR. Its checksums do not apply to the public release.

## Starting point

[x] VERIFIED — Repository root `graphgate-ci/` (all paths relative to the Git root). Only remote [origin](https://github.com/AkshatSharma-cs/Graph-Gate) for fetch and push. Local main and remote main at `432817a8b751ef46c3937f1929458dced4082f89`. No staged paths. Created `release/graphgate-1.0.0-rc1` after checking both branch inventories. Preserved the unstaged (M) and untracked (??) Beta work below.

<details><summary>Initial git status</summary>

```text
 M .github/workflows/graphgate.yml
 M README.md
 M backend/app/cli.py
 M backend/app/config.py
 M backend/app/graph_builder.py
 M backend/app/main.py
 M backend/tests/test_api.py
 M frontend/index.html
 M frontend/package-lock.json
 M frontend/package.json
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
?? CHANGELOG.md
?? GRAPHGATE_BETA2_PLAN.md
?? GRAPHGATE_UPGRADE_PLAN.md
?? backend/__init__.py
?? backend/app/claude_permissions.py
?? backend/app/config_files.py
?? backend/app/configuration.py
?? backend/app/fixtures/demo-upload-synthetic.json
?? backend/app/server.py
?? backend/app/version.py
?? backend/app/workspace_api.py
?? backend/tests/test_configuration.py
?? docs/ARCHITECTURE.md
?? docs/CLI.md
?? docs/CONFIGURATION_FORMATS.md
?? docs/DEVELOPMENT.md
?? docs/TESTING.md
?? docs/USER_GUIDE.md
?? docs/images/beta1/graphgate-changes-768.png
?? docs/images/beta1/graphgate-editor-1440.png
?? docs/images/beta1/graphgate-graph-1366.png
?? docs/images/beta1/graphgate-settings-390.png
?? docs/images/change-review.png
?? docs/images/claude-permissions.png
?? docs/images/native-editor.png
?? docs/images/native-graph.png
?? docs/images/policy-review.png
?? docs/images/welcome.png
?? frontend/eslint.config.js
?? frontend/playwright.config.ts
?? frontend/src/components/WorkspaceGraphNode.tsx
?? frontend/src/workspace/ConfigEditor.tsx
?? frontend/src/workspace/OFL.txt
?? frontend/src/workspace/ReviewPanels.tsx
?? frontend/src/workspace/Workspace.tsx
?? frontend/src/workspace/font.css
?? frontend/src/workspace/graphCategories.ts
?? frontend/src/workspace/workspace.css
?? frontend/src/workspace/workspaceApi.ts
?? frontend/tests/browser/workspace.spec.ts
?? frontend/tests/unit/review.test.tsx
?? frontend/tests/workspace.playwright.js
?? pyproject.toml
?? scripts/benchmark.py
?? scripts/build_wheel.py
?? scripts/smoke_wheel.py
```

</details>

[Beta 2](GRAPHGATE_BETA2_PLAN.md) recorded 63 backend, four component and 13 browser passes, two planned skips, local wheel verification and a moderate development advisory. Initial pytest rerun passed 63 cases.

## Qualification


01 [x] VERIFIED — P0 scan report paths could overwrite input snapshots. P1 two reports could overwrite one another, auto detection could treat native proposals as Claude settings, and a field revert on an absent permission list could raise an internal error. Added collision checks, independent format detection and a revertability guard. Four new regression cases passed alongside all 63 existing cases. P2 dense native graphs still benefit from filtering.

02 [x] VERIFIED — Tailwind 3.4.19 directly and via postcss-nested 6.2.0 pulled development-only postcss-selector-parser 6.1.4. Both ranges accept the registry’s legacy-v6 patch 6.1.6. [Upstream](https://github.com/postcss/postcss-selector-parser) · [Advisory](https://github.com/advisories/GHSA-67xj-gfww-g738). Clean npm ci installed 384 packages. Full and production npm audits each reported zero. Parser excluded from runtime. Aligned source requirements with the three wheel dependencies. PyYAML is a development extra for skill packaging, FalkorDB remains optional. pip check passed.

03 [x] VERIFIED — backend/app/version.py drives Python metadata, CLI, health, SARIF and release scripts. Build checks frontend SemVer 1.0.0-rc.1. Built sdist and wheel from isolated staging, matched all application members with the staged payload including five fixtures, schemas, JS, CSS, OFL and generated third-party notices.

04 [x] VERIFIED — Fresh Windows venv outside checkout with only its Scripts directory on PATH. pip check, all command help, version, native validation, preview, approved save, backup, restore, both scan forms, JSON, SARIF, assets, health, schema, examples, workspace validation, ephemeral port, occupied port and shutdown passed. pipx unavailable.

05 [x] VERIFIED — [GraphGate](skills/graphgate/SKILL.md) includes six references and four synthetic examples. Checked [Agent Skills](https://agentskills.io/specification) and [Agensi packaging](https://www.agensi.io/docs/packaging). Requires a local CLI. No bundled wheel, code runner or paid tools.

06 [x] VERIFIED — quick_validate.py passed. PyYAML parsed the metadata, references resolved, and local Codex skills/list discovered the enabled package in a disposable home after retrying outside Windows Temp. No agent model ran. CLI verification covered present and absent PATH lookup, both formats, field summaries, invalid and unsupported JSON, no-write preview, stale token refusal, renewed approval, temporary saves and byte-exact backup recovery. Missing-CLI instructions reviewed manually.

07 [x] VERIFIED — `dist/graphgate-skill-1.0.0rc1.zip`, 11 files, 6,071 bytes. Fixed metadata, root SKILL.md, exact allowlist, extraction, payload equality, repeated build and installed example workflows passed. Local `dist/SHA256SUMS` verified.

```text
bd2e186c841922bb1ec0c4c63139050686cc00b8ec249317bd00aed360b52e3d  graphgate_ci-1.0.0rc1-py3-none-any.whl
46c7d2f0b1e6505f036539cf84cbde6abd5f8e42bd59d64434b121789af8df95  graphgate_ci-1.0.0rc1.tar.gz
e7e9c15207337c43bf6acbb8d832db4f588c56e70a079433a59c896036a2b6f2  graphgate-skill-1.0.0rc1.zip
```

08 [x] VERIFIED — [Listing](docs/AGENSI_LISTING.md) includes a Free recommendation, local prerequisite, examples, screenshot sequence and privacy disclosure. Excluded from the ZIP.

09 [x] VERIFIED — README, changelog, command help and guides checked. [Release guide](docs/RELEASE_GUIDE.md) covers builds, installation, checks and future publication. Checked relative links and machine-specific paths in public Markdown. Both workflow definitions parsed.

10 [x] VERIFIED — Windows Python 3.13.5 and Node 24.13.0. pytest 67 passed (+4 since Beta 2), one inherited Starlette/httpx warning. Vitest 4 passed. TypeScript, ESLint and production build passed. Chromium, Firefox and WebKit 13 passed, two planned skips (Chromium-only axe checks passed for welcome and input). Six responsive widths exercised. Playwright MCP inspected desktop welcome, native editor and graph plus mobile export, Claude settings and comparison. No blocking clipping. Initial combined smoke harness reused the Claude fixture for a native API request (422). Separated inputs, repeated backend and combined installation checks successfully. No remaining local failures.

11 [x] VERIFIED — Reviewed all 91 staged paths, source changes, lockfile and synthetic fixtures. Only documentation screenshots are binary additions. Ignored build outputs, environments, local settings, backups and reports. Removed one trailing blank line in the historical plan. No unrelated working changes.

12 [x] VERIFIED — Pushed [implementation commit 393efd4bac135e6a008c3035c390a6b531098d70](https://github.com/AkshatSharma-cs/Graph-Gate/commit/393efd4bac135e6a008c3035c390a6b531098d70) to the [release branch](https://github.com/AkshatSharma-cs/Graph-Gate/tree/release/graphgate-1.0.0-rc1). Verified the remote SHA, 91 changed files, clean working tree, whitespace and unchanged main.

13 [x] VERIFIED — [Draft PR #1](https://github.com/AkshatSharma-cs/Graph-Gate/pull/1) targets main. [First hosted run](https://github.com/AkshatSharma-cs/Graph-Gate/actions/runs/52917521217) passed validation but Playwright 1.58.2 rejected Ubuntu 26.04 during dependency installation. Pinned verification to Ubuntu 24.04 in `9c9746208cd85a2ea71d7f177d011865dad3d7ca`. All five local Chromium cases passed again. [Hosted rerun](https://github.com/AkshatSharma-cs/Graph-Gate/actions/runs/52917758162) passed source checks, Chromium, distribution builds, installed wheel and extracted skill smoke tests. No tests disabled. See [PR checks](https://github.com/AkshatSharma-cs/Graph-Gate/pull/1/checks) for the latest head including this record.

14 [x] VERIFIED — Overall **READY WITH DOCUMENTED LIMITATIONS** for RC review. No unresolved P0 or P1 functional failures.

| Area | Decision | Evidence or remaining condition |
| --- | --- | --- |
| Local application | READY FOR REVIEW | Editor and CLI regressions passed. Memory-only history, 250-path review bound and independent writer races remain documented. |
| Python wheel | READY FOR REVIEW | Clean Windows and hosted Ubuntu pip installations and smoke passed. Runtime dependencies must be available. |
| Agent skill | READY WITH DOCUMENTED LIMITATIONS | Format, discovery and installed CLI examples verified. No end-to-end model session, Claude Code or Cursor integration tested. |
| Agensi submission | READY WITH DOCUMENTED LIMITATIONS | ZIP and listing prepared. Confirm rights and CLI availability before submission. No marketplace review or approval. |
| GitHub release | READY WITH DOCUMENTED LIMITATIONS | Draft PR has passed hosted checks. The maintainer must decide licensing, distribution location and merge before publishing. |

No project license found or added. No public release, tag, deployment, submission or merge. Live FalkorDB was outside the default local runtime checks. The hosted runner reported a nonblocking deprecation warning for the Node 20 runtime declared by checkout and setup actions, which ran on Node 24.
