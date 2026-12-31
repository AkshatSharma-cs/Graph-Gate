# Troubleshooting

- Missing executable or unsupported subcommand — check the active environment and [installation](installation.md). Do not claim to have validated anything.
- Exit 2 — report the specific input, confirmation, file or startup error without copying sensitive data. Resolve format ambiguity before retrying. Use another loopback port if busy.
- Exit 1 from a scan — report the configured finding threshold and actual results.
- Changed files — stop, preview again and ask for fresh approval. If a write failed after staging, inspect the reported state and retain the recovery backup. Do not assume success or that the target is untouched.
- No semantic changes — save can be a no-op. Restore can still recover byte differences. Never substitute a save token for a restore token.
