"""Lossless workspace documents and their strictly typed GraphGate projections."""
from __future__ import annotations

import json
from copy import deepcopy
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from collections import Counter
from typing import Literal

from pydantic import ValidationError
from backend.app.claude_permissions import CATEGORIES as PERMISSIONS, describe_permissions, rule_syntax

from backend.app.graph_builder import populate_inmemory_graph
from backend.app.graph_engine import InMemoryGraphSnapshot
from backend.app.normalize import snapshot_to_graph_data
from backend.app.policies import evaluate_path_policy
from backend.app.schemas import ConfigurationSnapshot

Format = Literal["native", "claude"]
MAX_BYTES = 1_000_000
MAX_ENTITIES = 500
MAX_REFERENCES = 2_000
POLICY_LIMIT = 250
POLICY_CHECKS = {
    "POL-001": ("Restricted egress", "Restricted data reaches an external or untrusted destination."),
    "POL-002": ("Confidential egress", "Confidential data reaches an external or untrusted destination."),
    "POL-003": ("Unknown boundary", "A complete path has an unknown resource classification or destination trust."),
    "POL-004": ("External egress notice", "Public or internal data reaches an external or untrusted destination."),
    "POL-005": ("Other declared flows", "Complete paths that do not match a preceding condition."),
}
COLLECTIONS = tuple(ConfigurationSnapshot.model_fields)
REFERENCES = {
    "agents": {"tools": "tools", "context_id": "contexts"},
    "tools": {"identity_id": "identities", "context_id": "contexts"},
    "identities": {"can_read": "resources", "can_send_to": "destinations"},
}
MISSING = object()


def issue(path, message):
    return {"path": list(path), "message": message}


class InvalidConfiguration(ValueError):
    def __init__(self, issues):
        self.issues = issues
        super().__init__("; ".join(
            f"{'/'.join(map(str, item['path'])) or 'JSON'}: {item['message']}"
            for item in issues
        ))


def reject(path, message):
    raise InvalidConfiguration([issue(path, message)])


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            reject((), "Duplicate JSON object key. Every object key must be unique.")
        result[key] = value
    return result


def reject_constant(_value):
    reject((), "JSON numbers must be finite.")


def check_nesting(value, depth=0):
    if depth > 40:
        reject((), "JSON objects and arrays may be nested up to 40 levels.")
    if isinstance(value, dict):
        for key, item in value.items():
            key.encode("utf-8")
            check_nesting(item, depth + 1)
    elif isinstance(value, list):
        for item in value:
            check_nesting(item, depth + 1)
    elif isinstance(value, str):
        value.encode("utf-8")


def parse_json(raw: bytes | str, limit=MAX_BYTES):
    try:
        if isinstance(raw, str):
            raw = raw.encode("utf-8")
        if len(raw) > limit:
            reject((), "JSON exceeds the size limit.")
        value = json.loads(
            raw.decode("utf-8-sig"), object_pairs_hook=unique_object,
            parse_int=Decimal, parse_float=Decimal, parse_constant=reject_constant,
        )
        check_nesting(value)
        return value
    except json.JSONDecodeError as exc:
        reject((), f"Invalid JSON at line {exc.lineno}, column {exc.colno}. {exc.msg}.")
    except UnicodeError:
        reject((), "Use UTF-8 JSON with valid Unicode text.")
    except (RecursionError, InvalidOperation):
        reject((), "JSON contains an excessively nested value or an unsupported number.")


def serialize(value, *, indent=0, compact=False):
    """Emit JSON numbers without rounding extension data through a binary float."""
    if isinstance(value, Decimal):
        return str(value)
    if isinstance(value, (dict, list)) and value:
        padding = " " * (indent + 2)
        separator = ":" if compact else ": "
        if isinstance(value, dict):
            rows = (
                json.dumps(key, ensure_ascii=False) + separator + serialize(item, indent=indent + 2, compact=compact)
                for key, item in value.items()
            )
            left, right = "{", "}"
        else:
            rows = (serialize(item, indent=indent + 2, compact=compact) for item in value)
            left, right = "[", "]"
        if compact:
            return left + ",".join(rows) + right
        return left + "\n" + padding + (",\n" + padding).join(rows) + "\n" + " " * indent + right
    return json.dumps(value, ensure_ascii=False, allow_nan=False)


@dataclass
class Document:
    format: Format
    data: dict
    snapshot: ConfigurationSnapshot | None = None


def validate(data, selected: str = "auto") -> Document:
    if not isinstance(data, dict):
        reject((), "The configuration must be a JSON object.")
    if selected == "auto":
        native = any(key in data for key in COLLECTIONS)
        claude = "permissions" in data
        if native == claude or "mcpServers" in data:
            reject((), "Select GraphGate or Claude Code explicitly. This JSON cannot be identified automatically.")
        selected = "native" if native else "claude"
    if selected == "claude":
        permissions = data.get("permissions", {})
        if not isinstance(permissions, dict):
            reject(("permissions",), "Permissions must be an object.")
        issues = []
        for key in PERMISSIONS:
            values = permissions.get(key, [])
            if not isinstance(values, list):
                issues.append(issue(("permissions", key), "Use an array of rule strings."))
                continue
            for index, rule in enumerate(values):
                if not isinstance(rule, str) or not rule.strip():
                    issues.append(issue(("permissions", key, index), "Enter a non-empty permission rule."))
                    continue
                status, message = rule_syntax(rule)
                if status == "malformed":
                    issues.append(issue(("permissions", key, index), message))
        if issues:
            raise InvalidConfiguration(issues[:100])
        return Document("claude", data)
    if selected != "native":
        reject((), "Choose GraphGate or Claude Code JSON.")
    if not any(key in data for key in COLLECTIONS) and data:
        reject((), "A GraphGate snapshot needs a recognized entity collection.")
    if sum(len(data[key]) for key in COLLECTIONS if isinstance(data.get(key), list)) > MAX_ENTITIES:
        reject((), f"A GraphGate document can contain up to {MAX_ENTITIES} entities.")
    try:
        snapshot = ConfigurationSnapshot.model_validate(data, strict=True)
    except ValidationError as exc:
        raise InvalidConfiguration([
            issue(error["loc"], error["msg"])
            for error in exc.errors(include_input=False, include_context=False, include_url=False)[:100]
        ]) from None

    by_collection = {key: {item.id for item in getattr(snapshot, key)} for key in COLLECTIONS}
    seen = set()
    issues = []
    for key in COLLECTIONS:
        for index, entity in enumerate(getattr(snapshot, key)):
            path = (key, index, "id")
            if not entity.id.strip() or entity.id != entity.id.strip():
                issues.append(issue(path, "Use a non-empty ID without leading or trailing spaces."))
            elif entity.id in seen:
                issues.append(issue(path, "Entity IDs must be unique across the snapshot."))
            elif key != "policies" and entity.id in {
                "dataclass-public", "dataclass-internal", "dataclass-confidential",
                "dataclass-restricted", "dataclass-unknown",
            }:
                issues.append(issue(path, "This ID is reserved for a graph classification node."))
            seen.add(entity.id)
    reference_count = 0
    for key, fields in REFERENCES.items():
        for index, entity in enumerate(getattr(snapshot, key)):
            for field, target in fields.items():
                value = getattr(entity, field)
                ids = value if isinstance(value, list) else ([] if value is None else [value])
                reference_count += len(ids)
                if reference_count > MAX_REFERENCES:
                    reject((), f"A GraphGate document can contain up to {MAX_REFERENCES:,} references.")
                for position, identifier in enumerate(ids):
                    if identifier not in by_collection[target]:
                        path = (key, index, field, position) if isinstance(value, list) else (key, index, field)
                        issues.append(issue(path, f"Select an existing ID from {target}."))
                if len(ids) != len(set(ids)):
                    issues.append(issue((key, index, field), "Remove duplicate references."))
    if issues:
        raise InvalidConfiguration(issues[:100])
    return Document("native", data, snapshot)


def load_document(raw: bytes | str, selected: str = "auto") -> Document:
    return validate(parse_json(raw), selected)


def equal(before, after):
    if type(before) is not type(after):
        return False
    if isinstance(before, dict):
        return before.keys() == after.keys() and all(equal(value, after[key]) for key, value in before.items())
    if isinstance(before, list):
        return len(before) == len(after) and all(equal(left, right) for left, right in zip(before, after))
    return before == after


def compare(original: Document, working: Document):
    """Compare native entities by ID and treat ordered lists as a unit when reordered."""
    changes = []

    def visit(path, before, after, *, collection=False):
        if before is not MISSING and after is not MISSING and collection:
            old = {entity["id"]: entity for entity in before}
            new = {entity["id"]: entity for entity in after}
            if [key for key in old if key in new] == [key for key in new if key in old]:
                for key in sorted(old.keys() | new.keys()):
                    visit([*path, key], old.get(key, MISSING), new.get(key, MISSING))
                return
        if isinstance(before, dict) and isinstance(after, dict) and (
            not path or original.format == "claude" and path == ["permissions"]
        ):
            for key in sorted(before.keys() | after.keys()):
                visit([*path, key], before.get(key, MISSING), after.get(key, MISSING),
                      collection=original.format == "native" and not path and key in COLLECTIONS)
            return
        kind = ("added" if before is MISSING else "removed" if after is MISSING
                else "unchanged" if equal(before, after) else "modified")
        row = {
            "path": path, "kind": kind,
            "before": None if before is MISSING else serialize(before),
            "after": None if after is MISSING else serialize(after),
        }
        if kind == "modified" and isinstance(before, dict) and isinstance(after, dict):
            row["details"] = [detail(key, before.get(key, MISSING), after.get(key, MISSING),
                                     revertable=original.format == "native" and len(path) == 2)
                              for key in sorted(before.keys() | after.keys())
                              if not equal(before.get(key, MISSING), after.get(key, MISSING))]
        elif kind != "unchanged" and original.format == "claude" and path[:1] == ["permissions"] and path[-1] in PERMISSIONS:
            prior = [] if before is MISSING else before
            proposed = [] if after is MISSING else after
            start = 0
            end_old, end_new = len(prior), len(proposed)
            while start < min(end_old, end_new) and prior[start] == proposed[start]:
                start += 1
            while min(end_old, end_new) > start and prior[end_old - 1] == proposed[end_new - 1]:
                end_old -= 1
                end_new -= 1
            row["details"] = [detail(str(index + 1),
                                     prior[index] if index < end_old else MISSING,
                                     proposed[index] if index < end_new else MISSING,
                                     revertable=before is not MISSING and after is not MISSING and len(prior) == len(proposed))
                              for index in range(start, max(end_old, end_new))
                              if index >= min(end_old, end_new) or prior[index] != proposed[index]]
            row["declarations"] = len(row["details"])
        elif original.format == "claude" and path == ["permissions"] and kind in {"added", "removed"}:
            container = after if before is MISSING else before
            row["declarations"] = sum(len(container.get(key, [])) for key in PERMISSIONS)
        changes.append(row)

    visit([], original.data, working.data)
    return changes


def detail(key, before, after, *, revertable=False):
    return {
        "key": key, "kind": "added" if before is MISSING else "removed" if after is MISSING else "modified",
        "before": None if before is MISSING else serialize(before),
        "after": None if after is MISSING else serialize(after),
        "revertable": revertable,
    }


def revert(original: Document, working: Document, path: list[str], field: str | None = None):
    change = next((row for row in compare(original, working)
                   if row["path"] == path and row["kind"] != "unchanged"), None)
    if change is None:
        reject((), "Select a current change to revert.")
    data = deepcopy(working.data)
    key = path[-1]
    if field is not None:
        if not any(item["key"] == field and item["revertable"] for item in change.get("details", [])):
            reject(path, "Select a current field change to revert.")
        if working.format == "native" and len(path) == 2:
            current = next(entity for entity in data[path[0]] if entity["id"] == key)
            previous = next(entity for entity in original.data[path[0]] if entity["id"] == key)
            if field in previous:
                current[field] = deepcopy(previous[field])
            else:
                current.pop(field, None)
        elif working.format == "claude" and len(path) == 2 and key in PERMISSIONS:
            current, previous = data["permissions"][key], original.data["permissions"][key]
            if len(current) != len(previous):
                reject(path, "Revert the entire permission list when its length changed.")
            index = int(field) - 1
            current[index] = previous[index]
        else:
            reject(path, "Revert the entire change for this field.")
        return validate(data, working.format)
    if working.format == "native" and len(path) == 2:
        collection = data[path[0]]
        old = original.data[path[0]]
        previous = next((entity for entity in old if entity["id"] == key), MISSING)
        index = next((i for i, entity in enumerate(collection) if entity["id"] == key), None)
        if previous is MISSING:
            collection.pop(index)
        elif index is not None:
            collection[index] = deepcopy(previous)
        else:
            following = {entity["id"] for entity in old[old.index(previous) + 1:]}
            position = next((i for i, entity in enumerate(collection) if entity["id"] in following), len(collection))
            collection.insert(position, deepcopy(previous))
    else:
        target = data if len(path) == 1 else data[path[0]]
        source = original.data if len(path) == 1 else original.data[path[0]]
        if key in source:
            target[key] = deepcopy(source[key])
        else:
            target.pop(key, None)
    return validate(data, working.format)


def inspect(document: Document):
    if document.snapshot is None:
        permissions = document.data.get("permissions", {})
        unsupported = {key: value for key, value in document.data.items() if key != "permissions"}
        other_permissions = {key: value for key, value in permissions.items() if key not in PERMISSIONS}
        if other_permissions:
            unsupported["permissions"] = other_permissions
        return {
            "editable": {},
            "permissions": {key: permissions[key] for key in PERMISSIONS if key in permissions},
            "permission_review": describe_permissions(permissions),
            "unsupported": serialize(unsupported) if unsupported else None,
            "graph": None,
            "policy": {"status": "unsupported", "message": "Claude Code permission lists do not establish a capability graph.",
                       "checks": [{"id": key, "title": title, "description": description,
                                   "count": 0, "reason": "This format does not declare GraphGate capability paths."}
                                  for key, (title, description) in POLICY_CHECKS.items()]},
        }

    snapshot = document.snapshot.model_copy(deep=True)
    for key, field in (("resources", "classification"), ("destinations", "trust")):
        for entity, raw in zip(getattr(snapshot, key), document.data.get(key, [])):
            if field not in raw:
                setattr(entity, field, "unknown")
    graph = snapshot_to_graph_data(snapshot)
    for index, edge in enumerate(graph.edges):
        edge.id = f"workspace-edge-{index}"
    mem = InMemoryGraphSnapshot("workspace")
    populate_inmemory_graph(mem, snapshot, normalize=False)
    records = mem.query_source_to_sink_paths(limit=POLICY_LIMIT + 1).records
    incomplete = len(records) > POLICY_LIMIT
    records = records[:POLICY_LIMIT]
    findings = []
    outcomes = Counter()
    for record in records:
        policy_id, title, message, severity, violation = evaluate_path_policy(record)
        outcomes[policy_id] += 1
        if violation:
            findings.append({
                "id": policy_id, "title": title, "message": message, "severity": severity,
                "source": record["source_id"], "destination": record["destination_id"],
            })
    status = ("review_required" if findings or incomplete else
              "evaluated" if records else "not_evaluated")
    unsupported = {key: value for key, value in document.data.items() if key not in COLLECTIONS}
    for key in COLLECTIONS:
        extensions = []
        for raw, entity in zip(document.data.get(key, []), getattr(document.snapshot, key)):
            extra = {field: value for field, value in raw.items() if field not in type(entity).model_fields}
            if extra:
                extensions.append({"id": entity.id, **extra})
        if extensions:
            unsupported[key] = extensions
    return {
        "editable": {
            key: [row.model_dump(exclude_unset=True) for row in getattr(document.snapshot, key)]
            for key in COLLECTIONS
        },
        "unsupported": serialize(unsupported) if unsupported else None,
        "graph": graph.model_dump(),
        "policy": {
            "status": status, "findings": findings, "paths": len(records), "limit": POLICY_LIMIT,
            "incomplete": incomplete,
            "checks": [{"id": key, "title": title, "description": description, "count": outcomes[key],
                        "reason": ("No inspected path matched this condition." if records
                                   else "Declare a source, identities, tools, context, agent and destination.")}
                       for key, (title, description) in POLICY_CHECKS.items()],
            "message": (f"The review reached its {POLICY_LIMIT}-path limit. Additional paths were not evaluated." if incomplete else
                        "No complete declared source-to-destination paths were available." if not records else
                        "Reviewed complete paths in the declared GraphGate model."),
        },
    }


def edit(document: Document, change: dict):
    data = deepcopy(document.data)
    action = change.get("action")
    category = change.get("category")
    value = change.get("value")
    if document.format == "claude":
        if action != "permission" or category not in PERMISSIONS:
            reject((), "Select a supported permission list.")
        data.setdefault("permissions", {})[category] = value
    else:
        if category not in COLLECTIONS:
            reject((), "Select a supported entity collection.")
        rows = data.setdefault(category, [])
        if action == "add" and isinstance(value, dict):
            rows.append(value)
        elif action in ("update", "remove"):
            identifier = change.get("id")
            index = next((i for i, row in enumerate(rows) if row["id"] == identifier), None)
            if index is None:
                reject((), "The selected entity no longer exists.")
            if action == "remove":
                rows.pop(index)
            elif isinstance(value, dict):
                rows[index] = {**rows[index], **value}
            else:
                reject((), "Supply entity fields as an object.")
        else:
            reject((), "Choose an entity editing operation.")
    return validate(data, document.format)
