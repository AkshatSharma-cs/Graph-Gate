"""Install the local wheel in a clean environment and verify it outside the checkout."""
from __future__ import annotations

import argparse
import json
import os
import re
import runpy
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time
import venv
from pathlib import Path
from queue import Queue
from urllib.error import URLError
from urllib.request import Request, urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
VERSION = runpy.run_path(str(ROOT / "backend/app/version.py"))["VERSION"]


def smoke(wheel: Path, work: Path, find_links: Path | None, skill: Path | None):
    envdir = work / "environment"
    venv.EnvBuilder(with_pip=True).create(envdir)
    bindir = envdir / ("Scripts" if os.name == "nt" else "bin")
    python = bindir / ("python.exe" if os.name == "nt" else "python")
    executable = bindir / ("graphgate.exe" if os.name == "nt" else "graphgate")
    outside = work / "outside"
    outside.mkdir()
    install = [str(python), "-m", "pip", "install", str(wheel)]
    if find_links:
        install.extend(["--no-index", "--find-links", str(find_links)])
    subprocess.run(install, cwd=outside, check=True)
    subprocess.run([str(python), "-m", "pip", "check"], cwd=outside, check=True)
    runtime_env = os.environ.copy()
    for name in ("PYTHONPATH", "PYTHONHOME", "FALKORDB_HOST"):
        runtime_env.pop(name, None)
    runtime_env["PATH"] = str(bindir)
    runtime_env["PYTHONUTF8"] = "1"

    def cli(*args, expected=0):
        run = subprocess.run([str(executable), *map(str, args)], cwd=outside, env=runtime_env,
                             capture_output=True, text=True, encoding="utf-8", timeout=30)
        assert run.returncode == expected, run.stdout + run.stderr
        return run.stdout + run.stderr

    assert "Commands:" in cli("--help")
    assert cli("--version").strip() == f"GraphGate {VERSION}"
    assert shutil.which("graphgate", path=str(bindir)) is not None
    assert shutil.which("graphgate", path=str(outside)) is None
    assert shutil.which("node", path=str(bindir)) is None
    for command in ("serve", "validate", "preview", "save", "restore", "scan"):
        assert f"graphgate {command}" in cli(command, "--help")
    before = b'{"agents":[]}\n'
    after = b'{"agents":[{"id":"installed-agent"}]}\n'
    original, proposal = outside / "target.json", outside / "proposed.json"
    original.write_bytes(before)
    proposal.write_bytes(after)
    assert "Valid native" in cli("validate", proposal)
    arguments = ("--target", original, "--source", proposal)

    def token(output):
        return re.search(r"Preview token: ([0-9a-f]{64})", output).group(1)

    approval = token(cli("preview", *arguments))
    result = cli("save", *arguments, "--confirm", approval)
    backup = Path(re.search(r"^Backup: (.+)$", result, re.MULTILINE).group(1))
    assert original.read_bytes() == after and backup.read_bytes() == before
    restore_args = ("restore", "--target", original, "--backup", backup)
    restore_approval = token(cli(*restore_args, "--preview"))
    cli(*restore_args, "--confirm", restore_approval)
    assert original.read_bytes() == before
    scan = ("--baseline", original, "--candidate", proposal, "--fail-on", "never")
    cli("scan", *scan, "--json", "report.json", "--sarif", "report.sarif")
    assert "GraphGate:" in cli(*scan)
    assert "findings" in json.loads((outside / "report.json").read_bytes())
    sarif = json.loads((outside / "report.sarif").read_bytes())
    assert sarif["version"] == "2.1.0" and sarif["runs"][0]["tool"]["driver"]["version"] == VERSION
    if skill:
        from build_skill import extract_verified

        extract_verified(skill, outside / "graphgate")
        outside = outside / "graphgate"
        for kind, field in (("native", "tools"), ("claude", "ask")):
            base = Path(f"examples/{kind}-original.json")
            next_file = Path(f"examples/{kind}-proposed.json")
            for path in (base, next_file):
                assert f"Valid {kind}" in cli("validate", path)
            pair = ("--target", base, "--source", next_file)
            initial, proposed = (outside / base).read_bytes(), (outside / next_file).read_bytes()
            summary = cli("preview", *pair)
            assert field in summary and "change(s)" in summary and "SYNTHETIC" not in summary
            assert (outside / base).read_bytes() == initial
            (outside / next_file).write_bytes(proposed + b" ")
            assert "Preview again" in cli("save", *pair, "--confirm", token(summary), expected=2)
            assert (outside / base).read_bytes() == initial
            renewed = token(cli("preview", *pair))
            result = cli("save", *pair, "--confirm", renewed)
            backup = Path(re.search(r"^Backup: (.+)$", result, re.MULTILINE).group(1))
            assert (outside / base).read_bytes() == proposed + b" " and backup.read_bytes() == initial
            recovery = ("restore", "--target", base, "--backup", backup)
            cli(*recovery, "--confirm", token(cli(*recovery, "--preview")))
            assert (outside / base).read_bytes() == initial
            (outside / next_file).write_bytes(proposed)
        for data, message in [(b'{', "Invalid JSON"), (b'{"other":[]}', "cannot be identified")]:
            (outside / "invalid.json").write_bytes(data)
            assert message in cli("validate", "invalid.json", expected=2)
        print("Extracted skill examples, summaries, invalid inputs, stale approvals and recovery passed.")

    proc = subprocess.Popen(
        [str(executable), "serve", "--port", "0"], cwd=outside, env=runtime_env,
        text=True, encoding="utf-8", stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if os.name == "nt" else 0,
    )
    lines = Queue()
    reader = threading.Thread(target=lambda: [lines.put(line) for line in proc.stdout], daemon=True)
    reader.start()
    try:
        url = lines.get(timeout=20).strip().removeprefix("GraphGate editor: ")
        assert url.startswith("http://127.0.0.1:")
        deadline = time.monotonic() + 15
        while True:
            try:
                with urlopen(url + "/api/health", timeout=2) as response:
                    health = json.load(response)
                    assert health["status"] == "healthy" and health["version"] == VERSION
                break
            except URLError:
                if proc.poll() is not None or time.monotonic() >= deadline:
                    raise
                time.sleep(0.1)
        with urlopen(url, timeout=3) as response:
            html = response.read().decode()
            assert "GraphGate" in html
        assets = re.findall(r'(?:src|href)="(/assets/[^"]+)"', html)
        assert any(asset.endswith(".js") for asset in assets) and any(asset.endswith(".css") for asset in assets)
        for asset in assets:
            with urlopen(url + asset, timeout=3) as response:
                assert response.read()
        with urlopen(url + "/api/demo/scenarios", timeout=3) as response:
            assert len(json.load(response)) >= 3
        with urlopen(url + "/api/workspace/schema", timeout=3) as response:
            assert "agents" in json.load(response)["collections"]
        request = Request(url + "/api/workspace/validate?format=native", data=after,
                          headers={"Content-Type": "application/json"})
        with urlopen(request, timeout=3) as response:
            document = json.load(response)
            assert document["editable"]["agents"][0]["id"] == "installed-agent"
            assert document["policy"]["status"] == "not_evaluated"
        assert "Choose another port" in cli("serve", "--port", url.rsplit(":", 1)[-1], expected=2)
    finally:
        if proc.poll() is None:
            try:
                proc.send_signal(signal.CTRL_BREAK_EVENT if os.name == "nt" else signal.SIGINT)
                proc.wait(timeout=10)
            except (OSError, subprocess.TimeoutExpired):
                proc.kill()
                proc.wait(timeout=10)
                raise RuntimeError("Installed server could not shut down using its console signal.")
        reader.join(timeout=3)
        proc.stdout.close()
    assert proc.returncode == 0, proc.returncode
    print("Installed help, version, browser assets, workspace API, examples, validation, approval, backup, restore, port conflict and shutdown passed.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("wheel", type=Path)
    parser.add_argument("--skill", type=Path, help="Verify a skill ZIP and run its examples in isolation")
    parser.add_argument("--find-links", type=Path, help="Install runtime dependencies from an offline wheelhouse")
    args = parser.parse_args()
    wheel = args.wheel.resolve()
    with ZipFile(wheel) as archive:
        names = archive.namelist()
        assert all(name.startswith(("backend/", "graphgate_ci-")) for name in names)
        assert not any(part in name for name in names for part in ("node_modules", ".venv", "tests/", ".log"))
        assert "backend/app/static/OFL.txt" in names
        assert b"react" in archive.read("backend/app/static/THIRD_PARTY_NOTICES.txt")
        assert f"Version: {VERSION}" in archive.read(f"graphgate_ci-{VERSION}.dist-info/METADATA").decode()
    with tempfile.TemporaryDirectory(prefix="graphgate-install-") as directory:
        smoke(wheel, Path(directory), args.find_links.resolve() if args.find_links else None, args.skill)


if __name__ == "__main__":
    main()
