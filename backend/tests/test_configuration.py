import json
import stat
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app.cli import main
from backend.app.config_files import digest, read_local, replace_config
from backend.app.configuration import (
    MAX_BYTES, InvalidConfiguration, compare, edit, inspect, load_document, revert, serialize,
)
from backend.app.main import app, scan_store, snapshot_store


client = TestClient(app)


@pytest.mark.parametrize("collision", ["input", "report"])
def test_scan_rejects_report_collisions_before_writing(tmp_path, collision):
    source = tmp_path / "snapshot.json"
    source.write_bytes(b'{"agents":[]}')
    report = tmp_path / "report.json"
    other = source if collision == "input" else report
    assert main(["scan", "--baseline", str(source), "--candidate", str(source),
                 "--json", str(report), "--sarif", str(other)]) == 2
    assert source.read_bytes() == b'{"agents":[]}'
    assert not report.exists()


def test_preview_does_not_treat_native_proposal_as_claude_settings(tmp_path, capsys):
    target, proposal = tmp_path / "settings.json", tmp_path / "snapshot.json"
    target.write_bytes(b'{"permissions":{}}')
    proposal.write_bytes(b'{"agents":[]}')
    assert main(["preview", "--target", str(target), "--source", str(proposal)]) == 2
    assert "same configuration format" in capsys.readouterr().err


def test_reject_field_revert_on_entirely_new_permission_list():
    result = request("revert", {"original": '{"permissions":{}}',
                     "working": '{"permissions":{"ask":["Read"]}}',
                     "path": ["permissions", "ask"], "field": "1"}, "claude")
    assert result.status_code == 422


def request(operation, payload, selected="auto"):
    url = f"/api/workspace/{operation}?format={selected}"
    if isinstance(payload, str):
        return client.post(url, content=payload.encode("utf-8"))
    return client.post(url, json=payload)


@pytest.mark.parametrize("text,selected,expected", [
    ('{}', "auto", "cannot be identified"),
    ('[]', "native", "must be a JSON object"),
    ('{"mcpServers":{}}', "auto", "cannot be identified"),
    ('{"permissions":{},"agents":[]}', "auto", "cannot be identified"),
    ('{"agents": [}', "native", "line 1"),
    ('{"agents":[{"id":"a","id":"b"}]}', "native", "Duplicate JSON"),
    ('{"agents":[{"id":"same"}],"tools":[{"id":"same"}]}', "native", "unique"),
    ('{"agents":[{"id":"a","tools":["missing"]}]}', "native", "existing ID"),
    ('{"agents":[{"id":"a","context_id":""}]}', "native", "existing ID"),
    ('{"policies":[{"id":"p"}]}', "native", "Field required"),
    ('{"tools":[{"id":"t","kind":"invoke"}]}', "native", "Input should be"),
    ('{"contexts":[{"id":"c","is_shared":"yes"}]}', "native", "valid boolean"),
    ('{"permissions":{"allow":"Read"}}', "claude", "array of rule strings"),
    ('{"permissions":{"ask":[" "]}}', "claude", "non-empty"),
    ('{"permissions":{"deny":[14]}}', "claude", "permission rule"),
    ('{"permissions":false}', "claude", "must be an object"),
    ('{"permissions":{},"value":NaN}', "auto", "finite"),
    ('{"agents":[],"value":"\\ud800"}', "native", "valid Unicode"),
])
def test_input_validation(text, selected, expected):
    with pytest.raises(InvalidConfiguration, match=expected):
        load_document(text, selected)


def test_limits_include_streaming_bodies():
    oversize = " " * (MAX_BYTES + 1)
    with pytest.raises(InvalidConfiguration, match="size limit"):
        load_document(oversize, "native")
    response = client.post("/api/workspace/validate?format=native",
                           content=iter([b" " * (MAX_BYTES // 2), b" " * (MAX_BYTES // 2 + 1)]))
    assert response.status_code == 413


def test_empty_is_valid_as_a_selected_format_with_no_evaluated_policies():
    native = inspect(load_document("{}", "native"))
    assert native["graph"]["nodes"] == []
    assert native["policy"]["status"] == "not_evaluated"
    claude = inspect(load_document("{}", "claude"))
    assert claude["graph"] is None
    assert claude["policy"]["status"] == "unsupported"


def test_native_round_trip_preserves_unknown_fields_and_original_bytes():
    text = '\ufeff{"agents":[{"id":"source","vendor":{"counter":90071992547409931}}],"mode":"sample"}\r\n'
    original = request("validate", text).json()
    assert original["text"] == text
    assert "90071992547409931" in original["unsupported"]
    edited = request("edit", {
        "working": original["text"],
        "change": {"action": "update", "category": "agents", "id": "source", "value": {"name": "Synthetic"}},
    }, "native").json()
    new = load_document(edited["text"])
    assert new.data["agents"][0]["vendor"]["counter"] == 90071992547409931
    assert new.data["mode"] == "sample"
    assert new.snapshot.agents[0].name == "Synthetic"
    assert load_document(original["text"]).snapshot.agents[0].name == ""
    assert all(row["kind"] == "unchanged" for row in compare(new, load_document(serialize(new.data))))


def test_claude_round_trip_preserves_unsupported_settings_without_execution(tmp_path):
    marker = tmp_path / "never-created"
    text = json.dumps({"permissions": {"ask": ["Read"], "defaultMode": "default"},
                       "hooks": {"custom": [{"command": f"touch {marker}"}]}, "ratio": 0.125})
    initial = request("validate", text).json()
    assert "hooks" in initial["unsupported"]
    assert initial["policy"]["status"] == "unsupported"
    response = request("edit", {
        "working": text,
        "change": {"action": "permission", "category": "deny", "value": ["Read(./private/**)"]},
    }, "claude")
    assert response.status_code == 200
    assert load_document(response.json()["text"]).data == {
        **load_document(text).data,
        "permissions": {"ask": ["Read"], "defaultMode": "default", "deny": ["Read(./private/**)"]},
    }
    assert not marker.exists()


def test_diff_is_ordered_and_reverts_individual_entities():
    before = '{"extra":{"a":1,"z":2},"agents":[{"id":"a"},{"id":"b"},{"id":"c"}]}'
    after = '{"agents":[{"id":"a","name":"new"},{"id":"c"},{"id":"d"}],"extra":{"z":2,"a":1}}'
    rows = request("compare", {"original": before, "working": after}, "native").json()["changes"]
    assert [(row["path"], row["kind"]) for row in rows] == [
        (["agents", "a"], "modified"), (["agents", "b"], "removed"),
        (["agents", "c"], "unchanged"), (["agents", "d"], "added"), (["extra"], "unchanged"),
    ]
    reverted = request("revert", {"original": before, "working": after, "path": ["agents", "b"]}, "native")
    assert [row["id"] for row in reverted.json()["editable"]["agents"]] == ["a", "b", "c", "d"]
    assert compare(load_document('{"agents":[{"id":"a"},{"id":"b"}]}'),
                   load_document('{"agents":[{"id":"b"},{"id":"a"}]}'))[0]["kind"] == "modified"
    assert compare(load_document('{"permissions":{"allow":["X","Y"]}}'),
                   load_document('{"permissions":{"allow":["Y","X"]}}'))[0]["kind"] == "modified"
    assert compare(load_document('{"agents":[],"x":true}'),
                   load_document('{"agents":[],"x":1}'))[-1]["kind"] == "modified"


def test_removing_or_reverting_a_referenced_entity_is_rejected():
    baseline = '{"agents":[],"tools":[]}'
    current = '{"agents":[{"id":"a","tools":["t"]}],"tools":[{"id":"t"}]}'
    removed = request("edit", {
        "working": current, "change": {"action": "remove", "category": "tools", "id": "t"},
    }, "native")
    reverted = request("revert", {"original": baseline, "working": current, "path": ["tools", "t"]}, "native")
    assert removed.status_code == reverted.status_code == 422
    assert removed.json()["detail"][0]["path"] == ["agents", 0, "tools", 0]
    assert load_document(current).snapshot.agents[0].tools == ["t"]


def test_core_edit_and_revert_leave_their_input_documents_unchanged():
    original = load_document('{"agents":[{"id":"a","name":"Original"}]}')
    working = edit(original, {"action": "update", "category": "agents", "id": "a",
                              "value": {"name": "Working"}})
    reverted = revert(original, working, ["agents", "a"])
    assert original.data["agents"][0]["name"] == "Original"
    assert working.data["agents"][0]["name"] == "Working"
    assert reverted.data["agents"][0]["name"] == "Original"
    reverted.data["agents"][0]["name"] = "Separate"
    assert original.data["agents"][0]["name"] == "Original"


def test_policy_requires_complete_declared_path_and_does_not_infer_trust():
    data = {
        "agents": [{"id": "a", "context_id": "c", "tools": ["read", "send"]}],
        "contexts": [{"id": "c"}],
        "tools": [{"id": "read", "identity_id": "reader", "context_id": "c"},
                  {"id": "send", "identity_id": "sender", "kind": "send"}],
        "resources": [{"id": "r", "classification": "restricted"}],
        "destinations": [{"id": "d"}],
        "identities": [{"id": "reader", "can_read": ["r"]}, {"id": "sender", "can_send_to": ["d"]}],
    }
    saved = (set(scan_store), set(snapshot_store))
    result = request("validate", json.dumps(data)).json()
    assert result["policy"]["status"] == "review_required"
    assert result["policy"]["findings"][0]["id"] == "POL-003"
    data["destinations"][0]["trust"] = "external"
    assert request("validate", json.dumps(data)).json()["policy"]["findings"][0]["id"] == "POL-001"
    data["destinations"][0]["trust"] = "internal"
    assert request("validate", json.dumps(data)).json()["policy"]["status"] == "evaluated"
    del data["tools"][0]["context_id"]
    assert request("validate", json.dumps(data)).json()["policy"]["status"] == "not_evaluated"
    assert saved == (set(scan_store), set(snapshot_store))


def write_pair(tmp_path):
    target = tmp_path / "project.json"
    proposed = tmp_path / "proposed.json"
    target.write_bytes(b'{"agents": []}\r\n')
    proposed.write_bytes(b'{"agents": [{"id":"new-agent"}]}\n')
    return target, proposed


def preview_token(output):
    return next(line.split(": ", 1)[1] for line in output.splitlines() if line.startswith("Preview token: "))


def test_cli_preview_save_and_restore(tmp_path, capsys):
    target, proposed = write_pair(tmp_path)
    payload = target.read_bytes()
    args = ["--target", str(target), "--source", str(proposed)]
    assert main(["validate", str(proposed)]) == 0
    assert main(["preview", *args]) == 0
    preview = capsys.readouterr().out
    assert digest(payload) in preview
    token = preview_token(preview)
    assert main(["save", *args, "--confirm", "wrong"]) == 2
    assert target.read_bytes() == payload
    assert main(["save", *args, "--confirm", token]) == 0
    backup = next(tmp_path.glob("project.json.backup-*"))
    assert backup.read_bytes() == payload
    assert target.read_bytes() == proposed.read_bytes()
    capsys.readouterr()
    restore = ["restore", "--target", str(target), "--backup", str(backup)]
    assert main([*restore, "--preview"]) == 0
    assert main([*restore, "--confirm", preview_token(capsys.readouterr().out)]) == 0
    assert target.read_bytes() == payload
    assert len(list(tmp_path.glob("project.json.backup-*"))) == 2


def test_external_changes_are_preserved(tmp_path):
    target, proposed = write_pair(tmp_path)
    data, info = read_local(target)
    external = b'{"agents":[{"id":"external"}]}'
    target.write_bytes(external)
    with pytest.raises(ValueError, match="changed since preview"):
        replace_config(target, proposed.read_bytes(), data, info, "native")
    assert target.read_bytes() == external
    assert not list(tmp_path.glob("*.backup-*"))


def test_restore_from_valid_backup_when_target_is_invalid(tmp_path, capsys):
    target, backup = write_pair(tmp_path)
    broken = b'{"agents":'
    target.write_bytes(broken)
    args = ["restore", "--target", str(target), "--backup", str(backup)]
    assert main([*args, "--preview"]) == 0
    preview = capsys.readouterr().out
    assert "current target is invalid" in preview
    assert target.read_bytes() == broken
    assert main([*args, "--confirm", preview_token(preview)]) == 0
    assert target.read_bytes() == backup.read_bytes()
    assert next(tmp_path.glob("project.json.backup-*")).read_bytes() == broken


@pytest.mark.parametrize("mode", [stat.S_IREAD, stat.S_IREAD | stat.S_IWRITE])
def test_failed_replace_leaves_original_and_recovery_backup(tmp_path, monkeypatch, mode):
    target, proposed = write_pair(tmp_path)

    def fail(_source: Path, _destination: Path):
        raise OSError("synthetic replacement failure")

    monkeypatch.setattr("backend.app.config_files.os.replace", fail)
    target.chmod(mode)
    try:
        data, info = read_local(target)
        with pytest.raises(ValueError, match="Recovery backup:"):
            replace_config(target, proposed.read_bytes(), data, info, "native")
    finally:
        target.chmod(stat.S_IREAD | stat.S_IWRITE)
    assert target.read_bytes() == data
    assert next(tmp_path.glob("*.backup-*")).read_bytes() == data
    assert not list(tmp_path.glob(".*.graphgate.lock"))
    assert not list(tmp_path.glob(".*.staged-*"))


@pytest.mark.parametrize("modified", ["target", "proposal", "invalid proposal"])
def test_approval_expires_after_either_input_changes(tmp_path, capsys, modified):
    target, proposal = write_pair(tmp_path)
    args = ["--target", str(target), "--source", str(proposal)]
    assert main(["preview", *args]) == 0
    token = preview_token(capsys.readouterr().out)
    path = target if modified == "target" else proposal
    path.write_bytes(b'{' if modified == "invalid proposal" else b'{"agents":[{"id":"changed"}]}')
    expected = target.read_bytes()
    assert main(["save", *args, "--confirm", token]) == 2
    assert target.read_bytes() == expected
    assert not list(tmp_path.glob("*.backup-*"))


@pytest.mark.parametrize("response", ["cancel", "save"])
def test_interactive_cancellation_or_proposal_edit_preserves_target(tmp_path, monkeypatch, response):
    target, proposal = write_pair(tmp_path)
    original = target.read_bytes()
    monkeypatch.setattr("backend.app.config_files.sys.stdin.isatty", lambda: True)

    def prompt(_message):
        proposal.write_bytes(b'{"agents":[{"id":"changed-during-approval"}]}')
        return response

    monkeypatch.setattr("builtins.input", prompt)
    assert main(["save", "--target", str(target), "--source", str(proposal)]) == 2
    assert target.read_bytes() == original
    assert not list(tmp_path.glob("*.backup-*"))


def test_backup_creation_failure_does_not_write_target(tmp_path, monkeypatch):
    target, proposal = write_pair(tmp_path)
    original, info = read_local(target)

    def fail(*_):
        raise OSError("synthetic backup creation failure")

    monkeypatch.setattr("backend.app.config_files.write_temp", fail)
    with pytest.raises(OSError, match="backup creation failure"):
        replace_config(target, proposal.read_bytes(), original, info, "native")
    assert target.read_bytes() == original
    assert not list(tmp_path.glob("*.lock"))


def test_changed_proposal_during_staging_keeps_target_and_backup(tmp_path, capsys, monkeypatch):
    from backend.app import config_files

    target, proposal = write_pair(tmp_path)
    original = target.read_bytes()
    args = ["--target", str(target), "--source", str(proposal)]
    assert main(["preview", *args]) == 0
    token = preview_token(capsys.readouterr().out)
    write_temp = config_files.write_temp

    def change_during_stage(directory, data, mode, prefix):
        result = write_temp(directory, data, mode, prefix)
        if ".staged-" in prefix:
            proposal.write_bytes(b'{"agents":[{"id":"changed-during-staging"}]}')
        return result

    monkeypatch.setattr(config_files, "write_temp", change_during_stage)
    assert main(["save", *args, "--confirm", token]) == 2
    assert target.read_bytes() == original
    assert next(tmp_path.glob("*.backup-*")).read_bytes() == original
    assert not list(tmp_path.glob(".*.staged-*"))


def test_reference_cap_covers_exact_limit_and_overflow():
    destinations = [{"id": f"d-{index}"} for index in range(200)]
    identifiers = [entry["id"] for entry in destinations]
    data = {
        "destinations": destinations,
        "identities": [{"id": f"sender-{index}", "can_send_to": identifiers} for index in range(10)],
    }
    assert len(load_document(json.dumps(data)).snapshot.identities) == 10
    data["identities"].append({"id": "one-more", "can_send_to": ["d-0"]})
    with pytest.raises(InvalidConfiguration, match="2,000 references"):
        load_document(json.dumps(data))


def test_permission_diagnostics_and_field_reverts_preserve_data():
    source = '{"permissions":{"allow":["Read","Read","CustomTool(foo)","Read(./notes/**)"]},"env":{"SAMPLE":"value"}}'
    original = load_document(source)
    review = inspect(original)["permission_review"]
    assert review["duplicates"] == review["unsupported"] == 1
    assert review["rules"]["allow"][2]["status"] == "unsupported"
    working = edit(original, {"action": "permission", "category": "allow",
                              "value": ["Read", "Edit", "CustomTool(foo)", "Read(./notes/**)"]})
    row = next(row for row in compare(original, working) if row["kind"] == "modified")
    assert row["details"][0]["key"] == "2" and row["declarations"] == 1
    assert revert(original, working, row["path"], "2").data == original.data
    with pytest.raises(InvalidConfiguration, match="Close the permission rule"):
        load_document('{"permissions":{"allow":["Read(./docs/**"]}}')


def test_claude_cli_validate_reports_diagnostics_without_dumping_rule_values(tmp_path, capsys):
    settings = tmp_path / "settings.json"
    settings.write_text('{"permissions":{"allow":["Read","Read","Vendor(private-demo)"]}}')
    assert main(["validate", str(settings)]) == 0
    summary = capsys.readouterr().out
    assert "Unsupported: 1" in summary and "Duplicates: 1" in summary
    assert "permissions.allow[2]: Duplicate" in summary
    assert "private-demo" not in summary


def test_native_field_revert_preserves_other_changes_and_key_order_is_ignored():
    original = load_document('{"agents":[{"id":"a","name":"Old","extra":{"a":1,"b":2}}]}')
    working = load_document('{"agents":[{"name":"New","id":"a","framework":"custom","extra":{"b":2,"a":1}}]}')
    change = compare(original, working)[0]
    assert [field["key"] for field in change["details"]] == ["framework", "name"]
    assert revert(original, working, change["path"], "name").data["agents"][0]["framework"] == "custom"


@pytest.mark.parametrize(("paths", "incomplete"), [(250, False), (251, True)])
def test_policy_review_limit_distinguishes_exact_and_truncated_counts(paths, incomplete):
    destinations = [{"id": f"d-{index}", "trust": "internal"} for index in range(paths)]
    data = {
        "agents": [{"id": "a", "context_id": "c", "tools": ["read", "send"]}],
        "contexts": [{"id": "c"}],
        "tools": [{"id": "read", "identity_id": "reader", "context_id": "c"},
                  {"id": "send", "identity_id": "sender", "kind": "send"}],
        "resources": [{"id": "r", "classification": "internal"}],
        "destinations": destinations,
        "identities": [{"id": "reader", "can_read": ["r"]},
                       {"id": "sender", "can_send_to": [row["id"] for row in destinations]}],
    }
    policy = inspect(load_document(json.dumps(data)))["policy"]
    assert policy["paths"] == policy["limit"] == 250
    assert policy["incomplete"] is incomplete
    assert policy["status"] == ("review_required" if incomplete else "evaluated")
    assert {check["id"]: check["count"] for check in policy["checks"]}["POL-005"] == 250
