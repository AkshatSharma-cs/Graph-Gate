# Testing GraphGate

## Local checks

With the Python development extras and the locked frontend packages installed, run the checks from the repository root.

```sh
python -m pytest backend/tests -ra
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run test
npm --prefix frontend run build
npm --prefix frontend exec -- playwright install chromium firefox webkit
npm --prefix frontend run test:e2e
python scripts/build_wheel.py --skip-frontend
python scripts/build_skill.py
python scripts/checksums.py
python scripts/checksums.py --check
python scripts/smoke_wheel.py dist/graphgate_ci-1.0.0rc1-py3-none-any.whl --skill dist/graphgate-skill-1.0.0rc1.zip
python -m scripts.benchmark
git diff --check
```

Set `GRAPHGATE_PYTHON` to the path of an alternate Python interpreter if the shell does not already have the project environment activated. Playwright launches the built app on loopback and writes temporary output outside the repository. Use `npm --prefix frontend run test:e2e -- --project=chromium` for the same browser target as CI.

Backend tests cover adapters, references, ordered semantic comparison, policy applicability, legacy reports, file confirmation, cancellation and temporary-file recovery. Vitest covers review view states. The Playwright suite covers creation, independent native input, Claude edits, export/re-import, malformed draft recovery, history, graph, examples, large documents, cross-document isolation and browser-to-CLI rollback. The Chromium accessibility check uses axe on the welcome and import views. The wheel smoke test installs into a fresh environment and exercises the console command from outside the repository.

Playwright MCP was used for visual inspection alongside the repository-owned test commands. Platform coverage and executed results are recorded in the release plan. [Beta 2 verification results](../GRAPHGATE_BETA2_PLAN.md#14-verification-results)

The [release checklist](../GRAPHGATE_RELEASE_CHECKLIST.md) records current RC evidence. The combined smoke test checks both scan forms, JSON and SARIF output and the extracted skill examples, including changed proposal rejection. [Release guide](RELEASE_GUIDE.md)

## Beta 2 results (historical)

| Check | Executed result |
| --- | --- |
| Backend | 63 tests passed, with one inherited Starlette/httpx deprecation warning. |
| Frontend | Four component tests passed. TypeScript, ESLint, and the production build passed. |
| Browser | 13 tests passed across Chromium, Firefox, and WebKit. The axe test ran only in Chromium and found no WCAG A/AA violations in the welcome and import views under the selected tags. |
| Distribution | The isolated wheel build and fresh Windows virtual environment smoke test passed. |
| CI | Workflow YAML was parsed and the local equivalent checks ran. GitHub-hosted execution was outside this verification. |
