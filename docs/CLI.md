# Command-line reference

[Install the RC1 wheel](../skills/graphgate/references/installation.md) from [GitHub Releases](https://github.com/AkshatSharma-cs/Graph-Gate/releases/tag/v1.0.0-rc.1). Use `graphgate --help` to list commands and `graphgate --version` for the installed version. Exit code 0 indicates success. Input, confirmation, I/O and server startup errors return 2. Legacy scans may return 1 according to their configured finding threshold.

| Command | Usage and options |
| --- | --- |
| `serve` | `graphgate serve [--port PORT] [--open]`. Binds 127.0.0.1; port 8000 is the default. Port 0 reserves a free port. |
| `validate` | `graphgate validate FILE [--format auto\|native\|claude]`. Reports structural validity and policy state. |
| `preview` | `graphgate preview --target FILE --source PROPOSED [--format FORMAT] [--show-values]`. Prints paths and a confirmation token. Values are optional because they may be private. |
| `save` | `graphgate save --target FILE --source PROPOSED [--confirm PREVIEW_TOKEN] [--format FORMAT] [--show-values]`. Requires an existing target and confirmation. |
| `restore` | `graphgate restore --target FILE --backup BACKUP [--preview] [--confirm PREVIEW_TOKEN] [--format FORMAT] [--show-values]`. Can replace an invalid target with a validated backup. |
| `scan` | `graphgate scan --baseline BASE --candidate CANDIDATE [--json FILE] [--sarif FILE] [--fail-on LEVEL]`. The original flag-only invocation is also supported. |

For native scans, severity thresholds are `critical`, `high`, `medium`, `low`, `info`, and `never`. A new finding meeting the configured threshold returns 1. Choose distinct output files separate from the inputs. Existing reports can be overwritten. For a field comparison use `preview`. Auto detection checks both inputs independently. Use the same explicit format for preview and replacement when a document is ambiguous.

## Approved replacement

```sh
graphgate preview --target agent.json --source proposed.json
graphgate save --target agent.json --source proposed.json --confirm PREVIEW_TOKEN
graphgate restore --target agent.json --backup BACKUP_PATH --preview
graphgate restore --target agent.json --backup BACKUP_PATH --confirm RESTORE_PREVIEW_TOKEN
```

Replace the uppercase placeholders with the matching printed token or path. In an interactive terminal, omit `--confirm` and type `save` or `restore` after reviewing the printed preview. The token is bound to both file bytes, paths, action and configuration format. A token generated for one proposal cannot approve a changed proposal. The tool rechecks inputs before writing and prints the sibling backup path on success or recovery after staging failures. An incomplete write can leave the backup available. Run a restore preview to verify its intended target and source before replacing anything.

Windows and POSIX use same-directory replacement where the filesystem supports it. Read-only targets and files held open by other programs can prevent replacement. An independent process can write between the last check and the atomic replacement because it does not share GraphGate’s lock. Recovery files may themselves contain private configuration.
