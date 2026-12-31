# GraphGate · 1.0.0rc1

GraphGate is a local editor for reviewing agent configuration changes. Compare two revisions, inspect declared tool relationships and preview changes before replacing a file.

[![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776AB)](https://www.python.org/downloads/)
[![MIT](https://img.shields.io/badge/License-MIT-276749)](LICENSE)
[![GraphGate checks](https://github.com/AkshatSharma-cs/Graph-Gate/actions/workflows/graphgate.yml/badge.svg?branch=main)](https://github.com/AkshatSharma-cs/Graph-Gate/actions/workflows/graphgate.yml)
[![GitHub release candidate](https://img.shields.io/badge/GitHub-1.0.0rc1-245780)](https://github.com/AkshatSharma-cs/Graph-Gate/releases/tag/v1.0.0-rc.1)

![GraphGate native configuration editor](docs/images/native-editor.png)

## Install the release candidate

Use Python 3.11 or newer. The [RC1 pre-release](https://github.com/AkshatSharma-cs/Graph-Gate/releases/tag/v1.0.0-rc.1) includes a [Python wheel](https://github.com/AkshatSharma-cs/Graph-Gate/releases/download/v1.0.0-rc.1/graphgate_ci-1.0.0rc1-py3-none-any.whl) with the editor and CLI. Download [SHA256SUMS](https://github.com/AkshatSharma-cs/Graph-Gate/releases/download/v1.0.0-rc.1/SHA256SUMS) alongside it. No Node.js is needed. See the [Windows, macOS and Linux instructions](skills/graphgate/references/installation.md) for download, verification, pipx, agent setup and removal.

After verifying the wheel, run these commands in an activated virtual environment in your download directory.

```sh
python -m pip install ./graphgate_ci-1.0.0rc1-py3-none-any.whl
graphgate --version
graphgate serve --port 0 --open
```

The editor opens on an available loopback port. Stop it with Ctrl+C.

## Quick usage

```sh
graphgate validate proposed.json
graphgate preview --target original.json --source proposed.json
```

## Supported configurations

| Capability | GraphGate snapshot | Claude Code project settings |
| --- | --- | --- |
| Structured editing | Agents, tools, identities, resources, destinations, contexts and policy notes | Allow, ask and deny declarations |
| JSON editing, comparison, undo and export | Yes | Yes |
| Preservation of unrecognized data | Yes | Yes |
| Declared capability graph and built-in policy review | Yes, where applicable | Permission overview |
| Confirmed CLI save and restore | Yes | Yes |

## Edit, review and recover

Import or create a document, apply structured edits, and inspect **Changes**. Use **Policy review** to check applicability before exporting native snapshots. The original remains available for comparison or backup. Claude settings show syntax findings, duplicates and preserved declarations without calculating effective permissions.

```sh
graphgate save --target original.json --source proposed.json
graphgate restore --target original.json --backup BACKUP_PATH --preview
```

Save and restore prompt in a terminal. Automation can pass `--confirm PREVIEW_TOKEN` from a matching preview. A changed target or proposal requires a fresh preview. [User guide](docs/USER_GUIDE.md) · [CLI reference](docs/CLI.md) · [Supported formats](docs/CONFIGURATION_FORMATS.md)

![Field-level change review](docs/images/change-review.png)

## GraphGate agent skill

Download the [standalone skill ZIP](https://github.com/AkshatSharma-cs/Graph-Gate/releases/download/v1.0.0-rc.1/graphgate-skill-1.0.0rc1.zip). The [skill](skills/graphgate/SKILL.md) guides a compatible local agent through validation, comparison and approval-bound replacement. It requires the installed CLI and local shell access. The skill ZIP contains instructions and synthetic examples. Your agent may send context to its provider. [Privacy guidance](skills/graphgate/references/privacy.md)

## Develop and verify

```sh
python -m pip install -e '.[dev]'
npm --prefix frontend ci
python -m pytest backend/tests -ra
npm --prefix frontend run test
npm --prefix frontend run build
python -m backend.app.cli serve
```

Use Node.js 22.13+ on the 22.x line or Node.js 24 LTS to develop or build the wheel with `python scripts/build_wheel.py`. The browser uses a same-origin FastAPI workspace service, with structural validation and the declared graph derived from source JSON. Browser documents and history remain in memory. Policy evaluation is capped at 250 complete paths and does not represent runtime access or applicable settings from outside the document. [Development](docs/DEVELOPMENT.md) · [Architecture](docs/ARCHITECTURE.md) · [Tests](docs/TESTING.md) · [Changelog](CHANGELOG.md)

The existing CI comparison flags and JSON/SARIF reports remain supported. A sample consumer workflow is available in the repository. [GitHub Actions example](.github/workflows/graphgate-example.yml)

## License

Original GraphGate code and skill materials are distributed under the [MIT License](LICENSE). Copyright (c) 2026 Akshat Sharma. The packaged editor includes third-party notices and the [Instrument Sans font license](frontend/src/workspace/OFL.txt).
