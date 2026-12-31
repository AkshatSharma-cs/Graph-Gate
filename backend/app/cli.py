"""Run a GraphGate before/after analysis from the command line."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

_backend_dir = Path(__file__).resolve().parent.parent
_project_root = _backend_dir.parent
for _path in (str(_project_root), str(_backend_dir)):
    if _path not in sys.path:
        sys.path.insert(0, _path)

from backend.app.version import VERSION


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="graphgate", description="Compare agent capability configurations with GraphGate CI.")
    parser.add_argument("--baseline", required=True, type=Path, help="JSON baseline snapshot")
    parser.add_argument("--candidate", required=True, type=Path, help="JSON candidate snapshot")
    parser.add_argument("--json", dest="json_path", type=Path, help="Write full findings JSON to this file")
    parser.add_argument("--sarif", type=Path, help="Write SARIF 2.1.0 report to this file")
    parser.add_argument("--fail-on", choices=("critical", "high", "medium", "low", "info", "never"),
                        default="critical", help="Fail when a new finding meets this severity (default: critical)")
    return parser


def main(argv: list[str] | None = None) -> int:
    argv = sys.argv[1:] if argv is None else argv
    if not argv or argv == ["--help"] or argv == ["-h"]:
        help_parser = argparse.ArgumentParser(
            prog="graphgate", description="Edit and review local agent configurations.",
            epilog="Commands: serve, validate, preview, save, restore, scan. "
                   "Run graphgate COMMAND --help for command options. Legacy --baseline/--candidate scan flags still work.",
        )
        help_parser.add_argument("--version", action="version", version=f"GraphGate {VERSION}")
        help_parser.print_help()
        return 0
    if argv == ["--version"]:
        print(f"GraphGate {VERSION}")
        return 0
    if argv[0] == "serve":
        from backend.app.server import serve

        return serve(argv[1:])
    if argv and argv[0] in {"validate", "preview", "save", "restore"}:
        from backend.app.config_files import config_main

        return config_main(argv)
    parser = build_parser()
    if argv[0] == "scan":
        parser.prog = "graphgate scan"
    args = parser.parse_args(argv[1:] if argv[0] == "scan" else argv)
    from backend.app.diff_engine import run_diff_analysis
    from backend.app.importer import load_snapshot_from_file
    from backend.app.normalize import normalize_snapshot
    from backend.app.reports import generate_sarif_report

    try:
        reserved = [args.baseline, args.candidate]
        for report in (args.json_path, args.sarif):
            if report is None:
                continue
            if any(report.resolve() == path.resolve() or
                   (report.exists() and path.exists() and report.samefile(path)) for path in reserved):
                raise ValueError("Choose distinct report paths separate from both input snapshots.")
            reserved.append(report)
        baseline = normalize_snapshot(load_snapshot_from_file(args.baseline))
        candidate = normalize_snapshot(load_snapshot_from_file(args.candidate))
        result = run_diff_analysis(baseline, candidate)
        payload = result.model_dump(mode="json")
        sarif = generate_sarif_report(result)
        if args.json_path:
            args.json_path.parent.mkdir(parents=True, exist_ok=True)
            args.json_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
        if args.sarif:
            args.sarif.parent.mkdir(parents=True, exist_ok=True)
            args.sarif.write_text(json.dumps(sarif, indent=2) + "\n", encoding="utf-8")

        new_findings = [f for f in result.findings if f.status == "new"]
        print(f"GraphGate: {result.ci_status.upper()} — {len(new_findings)} new risk(s), "
              f"{result.summary.pre_existing_count} existing, {result.summary.resolved_count} fixed, "
              f"{result.summary.needs_review_count} needs review")
        for finding in new_findings:
            print(f"  {finding.severity.upper()} {finding.policy_id}: {finding.witness_description}")

        severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3, "info": 4}
        if args.fail_on == "never":
            return 0
        threshold = severity_order[args.fail_on]
        return int(any(severity_order[f.severity] <= threshold for f in new_findings))
    except (OSError, ValueError) as exc:
        print(f"GraphGate: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
