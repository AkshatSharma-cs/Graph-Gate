# GraphGate listing draft

## Recommended title

GraphGate — Review agent configuration changes

## Short description

Compare two local agent configurations, understand which declarations changed and preview a replacement before approving it. Requires the GraphGate CLI.

## Full description

GraphGate helps developers and maintainers review GraphGate snapshots and shared Claude Code project settings. Ask your agent to check a proposed JSON file, explain the declared relationships or summarize the difference between two versions. Use the local editor to inspect fields and review a native capability graph.

A comparison leaves the files untouched. If you decide to replace a file, the skill asks for explicit approval of the preview. The CLI checks the reviewed inputs and keeps a sibling backup. Restoring a backup has its own preview and approval.

## Example requests

- “Validate this snapshot and explain any missing references.”
- “Which permission declarations changed between these two project settings files?”
- “Open the editor so I can review the graph.”
- “Preview restoring this backup. Leave my current file untouched.”

## Requirements and limits

Use an agent that can run local commands with your permission. Install the separate GraphGate 1.0.0rc1 wheel with Python 3.11 or later. No Node.js or paid Agensi tool is required. The skill includes synthetic examples.

The editor accepts UTF-8 JSON up to 1,000,000 bytes. Native snapshots support up to 500 entities and 2,000 references. Built-in workspace checks inspect up to 250 declared paths. Claude Code support covers selected syntax in shared project allow, ask and deny lists. Other settings are preserved. Structural checks cannot establish effective runtime permissions. Agent compatibility depends on the host.

## Privacy and troubleshooting

The CLI processes files locally. Your agent may send prompts, command output or file excerpts to its provider. Keep backups private. If the command is unavailable, check the active environment with `graphgate --version`. If an input changed, request another preview before approving. If the editor port is busy, request another port.

## Creator notes

- Suggested starting price **Free**.
- Suggested categories **Agents & Orchestration** and **Code Quality & Review**.
- Tags include graphgate, configuration review, JSON, Claude Code, developer tools and change management.
- Declare local command execution and selected file reads. Replacement and backup creation require approval. The optional editor binds loopback.
- Show the synthetic screenshots in this order — change review, native editor, native graph, Claude permission declarations, policy review.
- Keep creator notes outside the buyer description. Confirm a legitimate way for users to obtain the CLI before submission. Marketplace review is outstanding.
