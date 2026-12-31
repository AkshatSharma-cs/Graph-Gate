# GraphGate · 1.0.0rc1

GraphGate is a local editor for reviewing changes to agent configuration. Open a snapshot, edit a working revision, then inspect what changed before downloading or replacing a file. Use it to review new tool access, understand declared data paths, or maintain a shared Claude Code permission list.

![GraphGate native configuration editor](docs/images/native-editor.png)

| Capability | GraphGate snapshot | Claude Code project settings |
| --- | --- | --- |
| Structured editing | Agents, tools, identities, resources, destinations, contexts and policy notes | Allow, ask and deny declarations |
| JSON editing, comparison, undo and export | Yes | Yes |
| Preservation of unrecognized data | Yes | Yes |
| Declared capability graph and built-in policy review | Yes, where applicable | Permission overview |
| Confirmed CLI save and restore | Yes | Yes |

## Install the local wheel

This release candidate requires Python 3.11 or newer. [Build the wheel](docs/RELEASE_GUIDE.md) or obtain it from the maintainer. The wheel includes the browser interface and needs no Node.js at runtime. In an activated virtual environment run

```sh
python -m pip install ./dist/graphgate_ci-1.0.0rc1-py3-none-any.whl
graphgate --version
graphgate serve --open
```

Open [GraphGate on loopback](http://127.0.0.1:8000). Use `graphgate serve --port 8080` if port 8000 is occupied.

## Edit, review and recover

Import or create a document, apply structured edits, and inspect **Changes**. Use **Policy review** to check applicability before exporting native snapshots. The original remains available for comparison or backup. Claude settings show syntax findings, duplicates and preserved declarations without calculating effective permissions.

```sh
graphgate validate proposed.json
graphgate preview --target original.json --source proposed.json
graphgate save --target original.json --source proposed.json
graphgate restore --target original.json --backup BACKUP_PATH --preview
```

Save and restore prompt in a terminal. Automation can pass `--confirm PREVIEW_TOKEN` from a matching preview. A changed target or proposal requires a fresh preview. [User guide](docs/USER_GUIDE.md) · [CLI reference](docs/CLI.md) · [Supported formats](docs/CONFIGURATION_FORMATS.md)

![Field-level change review](docs/images/change-review.png)

## GraphGate agent skill

The [skill](skills/graphgate/SKILL.md) guides a compatible local agent through validation, comparison and approval-bound replacement. It requires the installed CLI and local shell access. The skill ZIP contains instructions and synthetic examples. Your agent may send context to its provider. [Privacy guidance](skills/graphgate/references/privacy.md)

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
