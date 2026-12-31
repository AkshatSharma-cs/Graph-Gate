"""Build an sdist and its wheel from a clean, allowlisted source staging directory."""
from __future__ import annotations

import argparse
import json
import shutil
import runpy
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]


def stage_release(stage: Path):
    for name in ("pyproject.toml", "README.md", "LICENSE"):
        shutil.copy2(ROOT / name, stage / name)
    source = ROOT / "backend" / "app"
    package = stage / "backend" / "app"
    package.mkdir(parents=True)
    shutil.copy2(ROOT / "backend" / "__init__.py", package.parent / "__init__.py")
    modules = (
        "__init__ claude_permissions cli config config_files configuration diff_engine "
        "graph_builder graph_engine graph_queries importer main normalize policies "
        "remediation reports schemas server version workspace_api"
    )
    for module in modules.split():
        shutil.copy2(source / f"{module}.py", package / f"{module}.py")
    (package / "fixtures").mkdir()
    for name in ("baseline", "candidate-safe", "candidate-risky", "demo-upload-synthetic", "mcp-config"):
        shutil.copy2(source / "fixtures" / f"{name}.json", package / "fixtures" / f"{name}.json")
    static = package / "static"
    (static / "assets").mkdir(parents=True)
    dist = ROOT / "frontend" / "dist"
    shutil.copy2(dist / "index.html", static / "index.html")
    shutil.copy2(dist / "THIRD_PARTY_NOTICES.txt", static / "THIRD_PARTY_NOTICES.txt")
    shutil.copy2(ROOT / "frontend/src/workspace/OFL.txt", static / "OFL.txt")
    for asset in (dist / "assets").iterdir():
        if asset.is_file() and asset.suffix in {".js", ".css", ".woff2"}:
            shutil.copy2(asset, static / "assets" / asset.name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--outdir", type=Path, default=ROOT / "dist")
    parser.add_argument("--skip-frontend", action="store_true", help="Use a production build already in frontend/dist")
    parser.add_argument("--no-isolation", action="store_true", help="Use the build dependencies in this Python environment")
    args = parser.parse_args()
    version = runpy.run_path(str(ROOT / "backend/app/version.py"))["VERSION"]
    for name in ("package.json", "package-lock.json"):
        manifest = json.loads((ROOT / "frontend" / name).read_text(encoding="utf-8"))
        if manifest["version"] != version.replace("rc", "-rc."):
            parser.error(f"Synchronize {name} with the application version.")
    if not args.skip_frontend:
        npm = shutil.which("npm.cmd" if sys.platform == "win32" else "npm")
        if npm is None:
            parser.error("Install Node.js and npm to build the wheel. Wheel users do not need either tool.")
        subprocess.run([npm, "ci"], cwd=ROOT / "frontend", check=True)
        subprocess.run([npm, "run", "build"], cwd=ROOT / "frontend", check=True)
    if not (ROOT / "frontend" / "dist" / "index.html").is_file():
        parser.error("The production frontend is missing. Run without --skip-frontend.")
    outdir = args.outdir.resolve()
    outdir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="graphgate-build-") as directory:
        stage = Path(directory)
        stage_release(stage)
        expected = {file.relative_to(stage).as_posix() for file in (stage / "backend").rglob("*") if file.is_file()}
        command = [sys.executable, "-m", "build", "--outdir", str(outdir)]
        if args.no_isolation:
            command.append("--no-isolation")
        subprocess.run(command, cwd=stage, check=True)
    # Verify wheels selected by this distribution's version, including its UI entry.
    wheel = outdir / f"graphgate_ci-{version}-py3-none-any.whl"
    license_text = (ROOT / "LICENSE").read_text(encoding="utf-8")
    with tarfile.open(outdir / f"graphgate_ci-{version}.tar.gz") as source:
        prefix = f"graphgate_ci-{version}/"
        if source.extractfile(prefix + "LICENSE").read().decode().splitlines() != license_text.splitlines():
            raise SystemExit("Source license differs from the project license.")
        for notice in ("OFL.txt", "THIRD_PARTY_NOTICES.txt"):
            if not source.getmember(prefix + "backend/app/static/" + notice).size:
                raise SystemExit(f"Missing source notice: {notice}")
    with ZipFile(wheel) as archive:
        names = archive.namelist()
        info = f"graphgate_ci-{version}.dist-info/"
        if archive.read(info + "licenses/LICENSE").decode().splitlines() != license_text.splitlines():
            raise SystemExit("Wheel license differs from the project license.")
        if "License-Expression: MIT" not in archive.read(info + "METADATA").decode().splitlines():
            raise SystemExit("Missing MIT license metadata.")
        payload = {name for name in names if not name.startswith(f"graphgate_ci-{version}.dist-info/")}
        if payload != expected or archive.testzip() is not None:
            raise SystemExit(f"Unexpected wheel payload difference: {payload ^ expected}")
        if "backend/app/static/index.html" not in names or not any(
            name.startswith("backend/app/static/assets/") and name.endswith(".js") for name in names
        ):
            raise SystemExit("Wheel is missing compiled frontend assets.")
    print(wheel)


if __name__ == "__main__":
    main()
