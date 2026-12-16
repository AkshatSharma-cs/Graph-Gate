import json
from pathlib import Path

from backend.app.cli import main


FIXTURES = Path(__file__).resolve().parents[1] / "app" / "fixtures"


def test_cli_writes_json_and_sarif_and_gates_new_risk(tmp_path, capsys):
    json_path = tmp_path / "reports" / "findings.json"
    sarif_path = tmp_path / "reports" / "findings.sarif"
    code = main([
        "--baseline", str(FIXTURES / "baseline.json"),
        "--candidate", str(FIXTURES / "candidate-risky.json"),
        "--json", str(json_path), "--sarif", str(sarif_path), "--fail-on", "critical",
    ])

    assert code == 1
    assert "1 new risk" in capsys.readouterr().out
    report = json.loads(json_path.read_text(encoding="utf-8"))
    sarif = json.loads(sarif_path.read_text(encoding="utf-8"))
    assert report["summary"]["new_violations_count"] == 1
    assert sarif["version"] == "2.1.0"
    assert sarif["runs"][0]["results"]


def test_cli_passes_safe_candidate(tmp_path):
    assert main([
        "--baseline", str(FIXTURES / "baseline.json"),
        "--candidate", str(FIXTURES / "candidate-safe.json"),
    ]) == 0


def test_cli_can_disable_policy_exit_code():
    assert main([
        "--baseline", str(FIXTURES / "baseline.json"),
        "--candidate", str(FIXTURES / "candidate-risky.json"),
        "--fail-on", "never",
    ]) == 0
