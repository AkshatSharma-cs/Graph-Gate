# Supported documents

Use UTF-8 JSON objects up to 1,000,000 bytes and 40 nested levels. Duplicate keys are invalid. Auto detection needs unambiguous indicators.

- Native GraphGate snapshots describe agents, tools, identities, resources, destinations, contexts and policy notes. IDs are unique and references must resolve. Built-in workspace checks inspect up to 250 complete declared paths. Missing paths and incomplete review limit the conclusions.
- Claude Code shared project settings support ordered string lists under `permissions.allow`, `permissions.ask` and `permissions.deny`. Syntax checks cover selected tools, simple file rules, wildcards and WebFetch domains. Unknown syntax may produce diagnostics. Preserve unknown rules and other settings. Other layers can affect effective permissions.

Do not force arbitrary JSON, MCP server configurations, other vendors' settings or merged runtime policies through these adapters.
