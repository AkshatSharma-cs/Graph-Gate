# Agensi submission

## Title

GraphGate — Review Agent Configuration Changes

## Short description

Compare two local agent configurations and see which declarations changed before approving a replacement. Requires the separate GraphGate CLI.

## Full description

Use GraphGate to check a proposed change to an agent’s tools or shared Claude Code project settings. Ask for a plain-language summary, open the local editor for a closer look, or preview restoring a backup.

A preview leaves both files intact. Before a save or restore, the skill asks you to approve the specific revision. The CLI checks both files against the preview and creates a sibling backup before replacing the target.

## Capabilities

- Validate JSON structure and native references.
- Compare configuration fields and ordered permission lists.
- Open the local editor to inspect declared native relationships and applicable checks.
- Preview, approve and recover local changes.

## Prerequisites

Python 3.11 or later, the separate GraphGate 1.0.0rc1 CLI and an agent with permission to run local commands. No Node.js or paid Agensi tools are required.

## Installation guidance

Follow the installation reference included with the skill. Verify the downloaded wheel against its checksum before installing it. Run `graphgate --version` in the agent’s shell. If the command is missing, check the active environment or PATH.

## Example requests

- “Check this snapshot for missing tool references.”
- “Which Claude permission rules changed?”
- “Open the editor so I can review the graph.”
- “Preview restoring this backup. Leave the current file untouched.”

## Supported formats

GraphGate native snapshots and shared Claude Code project settings in UTF-8 JSON. Structured Claude editing covers allow, ask and deny declarations. Unrelated settings are preserved.

## Limitations

Files can contain up to 1,000,000 bytes. Native snapshots support 500 entities and 2,000 references. Built-in workspace checks inspect up to 250 complete declared paths. Claude syntax support is partial. Declarations alone cannot establish effective permissions. Agent compatibility depends on local shell access.

## Privacy disclosure

The CLI processes files locally. The agent may send prompts, output or excerpts to its provider. Keep backups private. For sensitive files, consider running commands directly in your terminal.

---

## Creator-only submission instructions

Use only the sections above as buyer-facing copy. Set the price to **Free**. Select **Code Quality & Review** as primary and **Agents & Orchestration** as secondary.

### Suggested tags

GraphGate, configuration review, JSON, Claude Code, agent tools, CLI

### Screenshot selection

1. [Change review](images/change-review.png)
2. [Native editor](images/native-editor.png)
3. [Native graph](images/native-graph.png)
4. [Claude declarations](images/claude-permissions.png)
5. [Policy review](images/policy-review.png)

### Submission

Check the [RC1 package](https://github.com/AkshatSharma-cs/Graph-Gate/releases/tag/v1.0.0-rc.1) against SHA256SUMS. Upload only `graphgate-skill-1.0.0rc1.zip` in Creator Studio. Declare local command execution, selected file reads, approved file replacement and backup creation, plus optional loopback access. Confirm the separate CLI requirement is visible. Review the preview and submit when authorized. Marketplace review is pending submission.
