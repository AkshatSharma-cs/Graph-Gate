# GraphGate architecture

GraphGate edits two configuration formats locally and reviews relationships declared by native snapshots. React and React Flow provide the browser editor, Pydantic projects native data into typed models, and FastAPI exposes a small stateless workspace API. The same Python parsing and comparison code powers the CLI.

```mermaid
flowchart LR
  Browser[React workspace] --> API[FastAPI workspace endpoints]
  Command[graphgate CLI] --> Document[Lossless document and semantic comparison]
  API --> Document
  Document --> Validation[Structural validation and format diagnostics]
  Validation --> Projection[Native typed projection]
  Projection --> Graph[React Flow view and existing path evaluator]
  Browser --> Download[Browser downloads]
  Command --> Files[Approved local replacement and sibling backup]
  Wheel[Python wheel] --> Server[Loopback Uvicorn]
  Server --> Browser
```

## Document and revision lifecycle

The document consists of the source JSON object and selected adapter. Strict UTF-8 parsing rejects duplicate keys and unbounded input. Unknown JSON and precise numbers stay in the source data. The native Pydantic model provides reference validation and the projection used by graph layout and built-in review. The Claude adapter accepts documented lists of strings and reports narrow syntax diagnostics without using tool installation or merged settings.

The browser holds the immutable imported revision, a bounded history of valid working revisions, an unapplied draft, and a record of the last revision submitted for download. Original and working text travel together only for comparison or revert. Comparison ignores object key order and preserves array order. Entity identifiers establish identity when an entity array has stable relative order. The review payload adds changed-field summaries and keeps the raw JSON view. Reverts revalidate the resulting document and fail atomically when a dependency would break.

GraphGate associates comparisons with the exact current revision and aborts obsolete requests. An invalid draft stays editable. Export and backup downloads use the exact revision text. A downloads-started status does not imply that the operating system completed a save.

```mermaid
sequenceDiagram
  participant User
  participant Editor
  participant WorkspaceAPI
  User->>Editor: Change a field or raw JSON
  Editor->>WorkspaceAPI: Submit draft against working revision
  alt Valid
    WorkspaceAPI-->>Editor: Valid revision and derived views
    Editor->>Editor: Append to working history
  else Invalid or unavailable
    WorkspaceAPI-->>Editor: Field error or request failure
    Editor->>Editor: Keep the draft and the last valid revision
  end
  Editor->>WorkspaceAPI: Compare original and current revision
  WorkspaceAPI-->>Editor: Semantic change rows and raw values
```

## Graph and policy review

Native nodes are laid out in deterministic category columns and use direction-aware handles. Search and filters reuse the full document layout. The selected node highlights its direct relationships, and the editor remembers the viewport when switching views. Very large graphs benefit from search and category filtering.

The native workspace uses the existing in-memory evaluator. Each inspected path receives a built-in outcome. The UI identifies matching checks, skipped conditions and unavailable reviews. The 251st path distinguishes truncation from exactly 250 paths. The actual inspected sample is capped at 250. Legacy scan and report behavior is separate, with optional FalkorDB and existing JSON/SARIF output.

## File approval and recovery

The CLI token covers the operation, resolved target and proposal paths, exact bytes of both files and chosen format. The CLI validates before preview, reads again after approval and checks both files during staging. An exclusive sibling lock coordinates GraphGate writers. Each replacement creates a private-mode sibling backup where platform semantics support it. A temporary file in the same directory supports atomic replacement. After replacement the CLI rereads the target and reports the recovery file.

```mermaid
sequenceDiagram
  participant User
  participant CLI
  participant Files
  User->>CLI: Preview target and proposal
  CLI->>Files: Read and validate inputs
  CLI-->>User: Change summary and approval token
  User->>CLI: Confirm matching preview
  CLI->>Files: Recheck both inputs and create backup
  CLI->>Files: Stage and replace the target
  CLI->>Files: Verify written bytes and syntax
  CLI-->>User: Backup location and recovery command
```

Independent external writers do not share the lock. A race is still possible between the final file checks and replacement. Ordinary mode bits are preserved where supported. ACLs, ownership metadata and filesystem-specific crash durability are outside the mechanism. The web service does not write arbitrary local paths.

## Distribution

The RC build creates a Python source distribution with precompiled browser assets and Vite dependency notices, then builds the wheel from that archive. The [agent skill](../skills/graphgate/SKILL.md) is packaged separately and invokes the installed CLI.

The build stages application modules, allowlisted example fixtures, frontend index and compiled assets, and the Instrument Sans license in a temporary directory. The wheel resolves assets from inside its installed package. The source layout keeps the existing Vite development server and fallback to a compiled source checkout. The runtime requires Python, FastAPI, Pydantic and Uvicorn. Build, tests, browser binaries and Node.js are development tools. The console launcher binds loopback and reports port conflicts before starting Uvicorn.
