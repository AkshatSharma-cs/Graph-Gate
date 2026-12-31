# Install GraphGate 1.0.0rc1

The skill needs the separate local GraphGate CLI and an agent permitted to run commands. Check `graphgate --version` and `graphgate --help` first. Ask before installing software. If the agent cannot run local commands, give the user these steps to run directly.

Use Python 3.11+ in a new, empty folder. Check with `py -3 --version` on Windows or `python3 --version` on macOS and Linux. The [GitHub RC1 pre-release](https://github.com/AkshatSharma-cs/Graph-Gate/releases/tag/v1.0.0-rc.1) supplies the wheel and SHA256SUMS. Stop if a command fails or the checksum differs. pip may need network access for dependencies. No Node.js or paid marketplace tools are required.

## Windows PowerShell

Download and verify the wheel.

```powershell
$base = 'https://github.com/AkshatSharma-cs/Graph-Gate/releases/download/v1.0.0-rc.1'
$wheel = 'graphgate_ci-1.0.0rc1-py3-none-any.whl'
Invoke-WebRequest "$base/$wheel" -OutFile $wheel -UseBasicParsing -ErrorAction Stop
Invoke-WebRequest "$base/SHA256SUMS" -OutFile SHA256SUMS -UseBasicParsing -ErrorAction Stop
$expected = (Get-Content SHA256SUMS | Where-Object { $_.EndsWith("  $wheel") }) -split '  '
if ($expected.Count -ne 2 -or (Get-FileHash $wheel -Algorithm SHA256).Hash -ne $expected[0]) { throw "Checksum mismatch" }
```

Install in a new environment and add its commands to this session.

```powershell
py -3 -m venv .graphgate-rc1
.\.graphgate-rc1\Scripts\python.exe -m pip install ".\$wheel"
$env:Path = "$(Resolve-Path .\.graphgate-rc1\Scripts);$env:Path"
graphgate --version
graphgate --help
graphgate serve --port 0 --open
```

## macOS and Linux

Download and verify the wheel in a new shell.

```sh
set -e
base='https://github.com/AkshatSharma-cs/Graph-Gate/releases/download/v1.0.0-rc.1'
wheel='graphgate_ci-1.0.0rc1-py3-none-any.whl'
curl -fL "$base/$wheel" -o "$wheel"
curl -fL "$base/SHA256SUMS" -o SHA256SUMS
python3 - "$wheel" <<'PY'
import hashlib, pathlib, sys
wheel = pathlib.Path(sys.argv[1])
expected = hashlib.sha256(wheel.read_bytes()).hexdigest() + "  " + wheel.name
if expected not in pathlib.Path("SHA256SUMS").read_text().splitlines():
    raise SystemExit("Checksum mismatch")
print("Wheel verified")
PY
```

Install in a new environment and start the editor.

```sh
python3 -m venv .graphgate-rc1
. .graphgate-rc1/bin/activate
python -m pip install "./$wheel"
graphgate --version
graphgate --help
graphgate serve --port 0 --open
```

## Optional pipx installation

If pipx is available with Python 3.11+, use it instead of the virtual environment steps after verifying the download. Run `pipx install ./graphgate_ci-1.0.0rc1-py3-none-any.whl` in the download folder. Ensure the pipx bin directory is on PATH. Check `graphgate --version` and run `graphgate serve --port 0 --open`.

## Agent access and removal

Expect GraphGate 1.0.0rc1. Stop the editor with Ctrl+C. Launch the agent from the same shell or add the full path of the environment's `Scripts` directory on Windows or `bin` on macOS/Linux to its command PATH. Restart the agent and verify `graphgate --version` in its shell. Avoid replacing an existing installation.

To uninstall, use `python -m pip uninstall graphgate-ci` with the virtual environment on PATH, or `pipx uninstall graphgate-ci` for pipx. Remove any PATH entry you added. Keep configuration files and backups private.
