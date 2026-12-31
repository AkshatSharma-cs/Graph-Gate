# Command reference

Replace placeholders with user-selected file arguments. Use the same format throughout a review. For a known ambiguous document, specify `--format native` or `--format claude` only after checking the intended format with the user.

```sh
graphgate validate FILE
graphgate preview --target ORIGINAL --source PROPOSED
graphgate restore --target ORIGINAL --backup BACKUP --preview
graphgate serve --port 8080 --open
```

Use exactly one of the following commands only after the user approves the matching preview. Tokens bind both paths, both files' bytes, the operation and the format.

```sh
graphgate save --target ORIGINAL --source PROPOSED --confirm SAVE_TOKEN
graphgate restore --target ORIGINAL --backup BACKUP --confirm RESTORE_TOKEN
```

For an optional native finding comparison after validating both files, use `graphgate scan --baseline ORIGINAL --candidate PROPOSED --fail-on never`. The threshold controls exit status. Check reported findings even on exit 0. Omit report flags to avoid writing files.
