# Configuration formats

## Detection and limits

Select a format explicitly if the root object is empty, contains mixed format indicators, or contains only unsupported settings. Automatic detection recognizes native collections or the Claude `permissions` section. In all formats, input must be UTF-8 JSON, no greater than 1,000,000 bytes or 40 nested levels. Duplicate object keys and non-finite numbers are invalid. Native documents support up to 500 entities and 2,000 references.

Unrecognized keys are preserved in exported JSON. Changed files may have different whitespace. Source numbers are preserved without conversion through JavaScript floating point. Object key order is ignored in comparisons. Array ordering is meaningful. The backup preserves the imported JSON text or the exact original file bytes for CLI replacements.

## GraphGate snapshot

Each row contains a required, unique `id`. References must match IDs in the named target collection. Collections may be absent or empty.

| Collection | Optional fields (unless marked required) |
| --- | --- |
| `agents` | `name`, `framework`, `tools` (tool IDs), `context_id` |
| `tools` | `name`, `kind` (`read`, `write`, `send`, `execute`), `identity_id`, `context_id` |
| `identities` | `name`, `principal_type`, `can_read` (resource IDs), `can_send_to` (destination IDs) |
| `resources` | `name`, `resource_type`, `classification` (`public`, `internal`, `confidential`, `restricted`, `unknown`) |
| `destinations` | `name`, `trust` (`internal`, `approved_external`, `external`, `untrusted`, `unknown`) |
| `contexts` | `name`, `is_shared` |
| `policies` | Required `name`, `severity` (`critical`, `high`, `medium`, `low`, `info`), and `description` |

Strings are used for names, IDs, types and descriptions. Reference lists contain strings. `is_shared` is Boolean. Optional single references may be null. Agent framework defaults to `custom`, tool kind to `read`, principal type to `service_account`, resource type to `file` and shared context to true in the native schema. Omitted classification and trust are treated as unknown for workspace policy review. Policy notes are descriptive. The classification node IDs `dataclass-public`, `dataclass-internal`, `dataclass-confidential`, `dataclass-restricted` and `dataclass-unknown` are reserved for graph entities.

```json
{
  "agents": [{ "id": "editor", "name": "Project editor", "tools": ["notes"] }],
  "tools": [{ "id": "notes", "kind": "read" }]
}
```

## Claude Code shared project settings

The adapter supports shared project-level `.claude/settings.json` and the ordered string arrays `permissions.allow`, `permissions.ask`, and `permissions.deny`. It recognizes selected bare tool names, their wildcard forms, simple file-tool specifiers, and domain-form WebFetch rules. For recognized forms it reports missing closing parentheses or empty specifiers. Exact duplicate entries within one list are reported and preserved. Unknown tools, complex specifiers, and other vendor rules are preserved with an unsupported diagnostic. GraphGate checks this limited syntax without interpreting patterns or resolving runtime permissions. Vendor references consulted on 2026-12-31 local time. [Settings files](https://code.claude.com/docs/en/settings) · [Permission rule syntax](https://code.claude.com/docs/en/permissions#permission-rule-syntax)

```json
{
  "permissions": {
    "allow": ["Read(./docs/**)"],
    "ask": ["Edit(./docs/**)"]
  },
  "env": { "SAMPLE": "preserved" }
}
```

Unknown settings appear in the read-only section of the structured editor. The raw editor allows explicit changes to the entire document. Review counts report current declarations and changed list positions. Claude settings do not project into a native graph.

The legacy MCP analysis adapter remains accessible in the original scan experience. It is outside the lossless workspace adapters.
