# Synthetic walkthrough

These examples assume a local copy of the skill directory. When an agent receives references as text, use them as illustrations. Do not assume a local examples directory exists.

## Explain a native change

Compare the [original](../examples/native-original.json) and [proposal](../examples/native-proposed.json) from the skill root.

```sh
graphgate validate examples/native-original.json
graphgate validate examples/native-proposed.json
graphgate preview --target examples/native-original.json --source examples/native-proposed.json
```

The editor agent gains a reference to the existing notes reader. The snapshot does not specify an identity or a readable resource. No actual data access is established.

## Review Claude settings

Compare the [settings](../examples/claude-original.json) and [proposal](../examples/claude-proposed.json).

```sh
graphgate validate examples/claude-original.json
graphgate validate examples/claude-proposed.json
graphgate preview --target examples/claude-original.json --source examples/claude-proposed.json
```

The proposal adds one ask rule for editing docs. The existing allow and deny rules and unrelated environment entry remain unchanged. Stop at preview unless separately authorized. Use [commands](commands.md) for the confirmation and backup workflow.
