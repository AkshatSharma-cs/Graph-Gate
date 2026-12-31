# User guide

## Open a workspace

[Download RC1](https://github.com/AkshatSharma-cs/Graph-Gate/releases/tag/v1.0.0-rc.1), follow the [installation and checksum steps](../skills/graphgate/references/installation.md) and run `graphgate serve --open`. Choose **Import configuration** to drop, select, or paste a JSON file. Select the format manually when detection is ambiguous. **Create configuration** starts a blank document. The examples are available separately, and returning from them keeps the open workspace.

## Edit and review

Select a category and an entity, or add an entry. Reference controls show existing entities of the matching category. The form displays validation errors beside known fields. Apply to create a working revision or cancel to discard form values. Use **Raw JSON** to update multiple related entries together. A failed apply leaves the draft and working version intact.

Open **Changes** for grouped field differences, use **Raw JSON differences** for full values, and revert an entire change or an available individual field. Changes that would leave dangling references are rejected. Use **Undo**, **Redo** and **Reset changes** for working revision history.

Native **Graph** supports a clickable category legend, direct relationship highlights, full-screen inspection, fit/zoom and navigation to the entity editor. **Policy review** lists built-in checks and explains unavailable or incomplete results. Claude settings show rule counts, supported declarations, unsupported syntax and exact duplicates. [Supported formats](CONFIGURATION_FORMATS.md)

## Export and recover

Open **Export and restore** to download the working JSON, original backup, or a change summary containing paths and types. The workspace marks the current revision as exported when a download starts. Browser sessions and at most 30 recent working revisions remain in memory. Download work you want to retain before closing the tab. Import a backup from this panel to restore it as a working revision that can be undone.

For an approved local file replacement, preview the target and source through the CLI. After confirmation it keeps a sibling backup and prints the restoration command. To see which file bytes your confirmation covers and how to use the noninteractive token, read the command reference. [CLI reference](CLI.md)
