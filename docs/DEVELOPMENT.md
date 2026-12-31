# Development

Use Python 3.11 or newer and Node.js 22.13+ on the 22.x line or Node.js 24 LTS. Install Python development extras and frontend packages from the repository root.

```sh
python -m venv .venv
# Activate the environment for the current shell.
python -m pip install -e '.[dev]'
npm --prefix frontend ci
```

The regular server command serves the compiled UI at port 8000. For Vite hot reload, start the backend with `python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000` and start `npm --prefix frontend run dev` in another terminal. Vite proxies the API on the same frontend origin.

- `backend/app` contains schemas, adapters, CLI, workspace routes, graph engine, and legacy reporting.
- `frontend/src/workspace` contains the editor and workspace views.
- `backend/tests` and `frontend/tests` use synthetic documents.
- `scripts` contains the wheel build, clean-install smoke test, and synthetic benchmark.

```sh
python scripts/build_wheel.py
python scripts/build_skill.py
python scripts/smoke_wheel.py dist/graphgate_ci-1.0.0rc1-py3-none-any.whl --skill dist/graphgate-skill-1.0.0rc1.zip
```

The build runs the locked frontend install and compilation. Pass `--skip-frontend` after a verified production build. `--outdir` selects the artifact directory. A source checkout built with the root Python metadata alone does not copy Vite assets. Use the wheel script for a self-contained editor.

When extending adapters, validate syntax on the backend, preserve the source object separately from interpreted fields, and record unsupported input instead of inventing relationships. Keep editor labels and API issue paths consistent. Add synthetic round-trip and failure cases with the corresponding adapter change. [Architecture](ARCHITECTURE.md) · [Verification](TESTING.md)
