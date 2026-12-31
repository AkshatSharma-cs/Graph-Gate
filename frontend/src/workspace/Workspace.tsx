import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Viewport } from '@xyflow/react';
import { ArrowDownToLine, Braces, FilePlus2, FolderOpen, GitCompare, Maximize, Minimize, Network, RotateCcw, ShieldCheck } from 'lucide-react';
import { ConfigEditor, Issues, Selection } from './ConfigEditor';
import { ChangeView, PermissionOverview, Policy } from './ReviewPanels';
import { workspaceCategories } from './graphCategories';
import {
  Change, DocumentVersion, FormatChoice, Issue, NativeSchema, WorkspaceError, download, getSchema, operation, showError,
} from './workspaceApi';
import './workspace.css';

const Examples = lazy(() => import('../App').then(module => ({ default: module.App })));
const GraphExplorer = lazy(() => import('../components/GraphExplorer').then(module => ({ default: module.GraphExplorer })));
const MAX_BYTES = 1_000_000;
const nativeEmpty = JSON.stringify({
  agents: [], tools: [], identities: [], resources: [], destinations: [], contexts: [], policies: [],
}, null, 2) + '\n';
const claudeEmpty = '{\n  "permissions": {}\n}\n';
const tabs = [
  ['Configuration', Braces], ['Graph', Network], ['Changes', GitCompare],
  ['Policy review', ShieldCheck], ['Export and restore', ArrowDownToLine],
] as const;
type Tab = typeof tabs[number][0];
type Mode = 'home' | 'import' | 'create' | 'examples' | 'workspace';
type Session = { name: string; original: DocumentVersion; history: DocumentVersion[]; cursor: number; offset: number };
type Comparison = { version: DocumentVersion; changes: Change[] };

const nodeCollections: Record<string, string> = {
  Agent: 'agents', Tool: 'tools', Identity: 'identities', Resource: 'resources',
  Destination: 'destinations', AgentContext: 'contexts',
};

export default function Workspace() {
  const [mode, setMode] = useState<Mode>('home');
  const [session, setSession] = useState<Session | null>(null);
  const current = session?.history[session.cursor];
  const original = session?.original;
  const [tab, setTab] = useState<Tab>('Configuration');
  const [selection, setSelection] = useState<Selection>({ category: 'agents' });
  const [format, setFormat] = useState<FormatChoice>('auto');
  const [name, setName] = useState('');
  const [input, setInput] = useState('');
  const [rawMode, setRawMode] = useState(false);
  const [rawDraft, setRawDraft] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<string | null>(null);
  const [formDirty, setFormDirty] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const [schema, setSchema] = useState<NativeSchema | null>(null);
  const [schemaError, setSchemaError] = useState(false);
  const [schemaAttempt, setSchemaAttempt] = useState(0);
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [compareError, setCompareError] = useState<Issue[]>([]);
  const [compareAttempt, setCompareAttempt] = useState(0);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [invalidRaw, setInvalidRaw] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [confirmation, setConfirmation] = useState<{ message: string; resolve: (value: boolean) => void } | null>(null);
  const inFlight = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const restoreInput = useRef<HTMLInputElement>(null);
  const graphViewport = useRef<Viewport>();
  const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

  const activeComparison = comparison?.version === current ? comparison : null;
  const changes = activeComparison?.changes.filter(row => row.kind !== 'unchanged');
  const differsFromOriginal = Boolean(current && original && (changes ? changes.length : current.text !== original.text));
  const documentDirty = lastExport === null ? differsFromOriginal : current?.text !== lastExport;
  const permissionChanges = changes?.reduce((count, row) => count + (row.declarations ?? 0), 0)
    ?? (current === original ? 0 : undefined);
  const pending = rawDraft !== null || formDirty;
  const intakeDraft = (mode === 'import' || mode === 'create') && Boolean(input || name);
  const unsaved = documentDirty || pending || intakeDraft;

  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  useEffect(() => { heading.current?.focus(); }, [mode]);

  useEffect(() => {
    if (current?.format !== 'native' || schema) return;
    const abort = new AbortController();
    setSchemaError(false);
    getSchema(abort.signal).then(setSchema).catch(() => {
      if (!abort.signal.aborted) setSchemaError(true);
    });
    return () => abort.abort();
  }, [current?.format, schema, schemaAttempt]);

  useEffect(() => {
    if (!current || !original || activeComparison || current === original && tab !== 'Changes') return;
    const abort = new AbortController();
    setCompareError([]);
    operation<{ changes: Change[] }>('compare', current.format, {
      original: original.text, working: current.text,
    }, abort.signal).then(result => {
      if (!abort.signal.aborted) setComparison({ version: current, changes: result.changes });
    }).catch(error => {
      if (!abort.signal.aborted) setCompareError(showError(error));
    });
    return () => abort.abort();
  }, [current, original, activeComparison, tab === 'Changes', compareAttempt]);

  function clearDraft() {
    setFormDirty(false);
    setRawDraft(null);
    setInvalidRaw(false);
    setIssues([]);
    setEditorKey(key => key + 1);
  }

  function confirm(message: string) {
    return new Promise<boolean>(resolve => setConfirmation({ message, resolve }));
  }

  async function allowDiscard() {
    if (inFlight.current) return false;
    if (!pending) return true;
    if (!await confirm('Discard the unapplied editor draft?')) return false;
    clearDraft();
    return true;
  }

  async function enter(next: Mode) {
    if (!await allowDiscard()) return;
    if (intakeDraft && !await confirm('Discard this configuration input?')) return;
    setIssues([]);
    setNotice('');
    setFormat(next === 'create' ? 'native' : 'auto');
    setName('');
    setInput('');
    setMode(next);
  }

  async function switchTab(next: Tab) {
    if (tab === next || !await allowDiscard()) return;
    setTab(next);
    setIssues([]);
    setNotice('');
  }

  async function select(next: Selection) {
    if (!await allowDiscard()) return;
    setIssues([]);
    setSelection(next);
    setRawMode(false);
  }

  async function task(run: () => Promise<void>, onError?: (error: unknown) => void) {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setIssues([]);
    setNotice('');
    try {
      await run();
      return true;
    } catch (error) {
      setIssues(showError(error));
      onError?.(error);
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function openDocument(version: DocumentVersion, filename: string) {
    graphViewport.current = undefined;
    setSession({ name: filename, original: version, history: [version], cursor: 0, offset: 0 });
    setComparison(null);
    setLastExport(null);
    setCompareError([]);
    clearDraft();
    setRawMode(false);
    setSelection({ category: version.format === 'native' ? 'agents' : 'allow' });
    setTab('Configuration');
    setMode('workspace');
  }

  function append(version: DocumentVersion) {
    setSession(previous => {
      if (!previous || previous.history[previous.cursor].text === version.text) return previous;
      const revisions = [...previous.history.slice(0, previous.cursor + 1), version];
      const history = revisions.slice(-30);
      return { ...previous, history, cursor: history.length - 1, offset: previous.offset + revisions.length - history.length };
    });
    clearDraft();
  }

  async function acceptInput(text: string, filename: string) {
    void task(async () => {
      const version = await operation<DocumentVersion>('validate', format, text);
      if (session && documentDirty && !await confirm('Replace the open configuration? Its working changes will be discarded.')) return;
      openDocument(version, filename.trim() || (version.format === 'claude' ? 'settings.json' : 'graphgate.json'));
    });
  }

  async function readFile(file: File) {
    if (!file.name.toLowerCase().endsWith('.json')) {
      throw new WorkspaceError([{ path: [], message: 'Choose a .json configuration file.' }]);
    }
    if (file.size > MAX_BYTES) {
      throw new WorkspaceError([{ path: [], message: 'Choose a file of 1 MB or less.' }]);
    }
    try {
      return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
    } catch {
      throw new WorkspaceError([{ path: [], message: 'Could not read the file. Save it as UTF-8 JSON and try again.' }]);
    }
  }

  async function selectFile(file?: File) {
    if (!file || busy) return;
    await task(async () => {
      const text = await readFile(file);
      setInput(text);
      setName(file.name);
    });
  }

  async function restoreFile(file?: File) {
    if (!file || !current || busy || !await allowDiscard()) return;
    if (!await confirm('Replace the working version with this backup? You can undo the restore.')) return;
    await task(async () => {
      const text = await readFile(file);
      append(await operation<DocumentVersion>('validate', current.format, text));
      setNotice('Backup loaded as the working version.');
    });
  }

  async function changeHistory(offset: number) {
    if (!await allowDiscard()) return;
    setIssues([]);
    setNotice('');
    setEditorKey(key => key + 1);
    setSession(previous => previous && { ...previous, cursor: previous.cursor + offset });
  }

  function applyEdit(change: object) {
    if (!current) return Promise.resolve(false);
    return task(async () => {
      const version = await operation<DocumentVersion>('edit', current.format, { working: current.text, change });
      append(version);
      if ('action' in change && (change.action === 'add' || change.action === 'update') && 'value' in change &&
          typeof change.value === 'object' && change.value && 'id' in change.value) {
        setSelection({ category: selection.category, id: String(change.value.id) });
      }
      if ('action' in change && change.action === 'remove') setSelection({ category: selection.category });
      setNotice('Working version updated.');
    });
  }

  if (mode === 'examples') return <>
    <div className="gg-example-bar"><button onClick={() => enter(session ? 'workspace' : 'home')}>← Configuration workspace</button>
      <span>GraphGate examples</span></div>
    <ViewBoundary message="Could not load examples. Return to the configuration workspace to continue.">
      <Suspense fallback={<p className="gg-loading">Loading examples…</p>}><Examples allowUpload={localHost} /></Suspense>
    </ViewBoundary>
  </>;

  const formatSelect = <label className="gg-field">Input format
    <select value={format} onChange={event => setFormat(event.target.value as FormatChoice)} disabled={busy}>
      {mode === 'import' && <option value="auto">Detect from JSON</option>}
      <option value="native">GraphGate snapshot</option>
      <option value="claude">Claude Code project settings</option>
    </select></label>;

  return <div className="gg-workspace">
    <header className="gg-top">
      <div className="gg-top-inner">
        <button className="gg-brand" onClick={() => enter('home')} disabled={busy}>
          <Network size={21} strokeWidth={1.8} /> GraphGate
        </button>
        <div className="gg-row">
          {session && mode !== 'workspace' && <button onClick={() => enter('workspace')} disabled={busy}>Return to workspace</button>}
          <button className="gg-quiet" onClick={() => enter('examples')} disabled={busy}>Explore examples</button>
        </div>
      </div>
    </header>
    <main className="gg-main">
      {mode === 'home' && <section className="gg-home">
        <h1 ref={heading} tabIndex={-1}>Configuration workspace</h1>
        <p className="gg-lead">Edit agent configuration, validate changes, and export a reviewed version.</p>
        <div className="gg-home-actions">
          <div><FolderOpen size={23} /><div><h2>Import configuration</h2><p>Open a GraphGate snapshot or Claude Code project settings.</p></div>
            <button className="gg-primary" disabled={!localHost} onClick={() => enter('import')}>Import configuration</button></div>
          <div><FilePlus2 size={23} /><div><h2>Create configuration</h2><p>Start with empty entity collections or permission lists.</p></div>
            <button disabled={!localHost} onClick={() => enter('create')}>Create configuration</button></div>
          <div><Network size={23} /><div><h2>Explore examples</h2><p>Inspect sample capability graphs and policy findings.</p></div>
            <button onClick={() => enter('examples')}>Explore examples</button></div>
        </div>
        <aside className="gg-note">{localHost
          ? 'Configuration text goes to the GraphGate service on this local origin for validation. Workspace data stays in memory until you download a file.'
          : 'This example instance accepts synthetic scenarios. Start GraphGate on loopback to open your own configuration.'}</aside>
      </section>}
      {(mode === 'import' || mode === 'create') && <section className="gg-intake">
        <button onClick={() => enter(session ? 'workspace' : 'home')} disabled={busy}>← Back</button>
        <h1 ref={heading} tabIndex={-1}>{mode === 'import' ? 'Import configuration' : 'Create configuration'}</h1>
        <form onSubmit={event => {
          event.preventDefault();
          acceptInput(mode === 'import' ? input : format === 'claude' ? claudeEmpty : nativeEmpty, name);
        }}>
          <div className="gg-input-grid">
            <label className="gg-field">Configuration name
              <input value={name} placeholder={format === 'claude' ? 'settings.json' : 'graphgate.json'}
                onChange={event => setName(event.target.value)} maxLength={180} disabled={busy} /></label>
            {formatSelect}
          </div>
          {mode === 'import' && <>
            <div className={'gg-drop' + (dragging ? ' gg-dragging' : '')}
              onDragOver={event => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={event => {
                event.preventDefault();
                setDragging(false);
                void selectFile(event.dataTransfer.files[0]);
              }}>
              <FolderOpen size={22} /><span>Drop a JSON file here</span>
              <button type="button" onClick={() => fileInput.current?.click()} disabled={busy}>Choose JSON file</button>
              <input ref={fileInput} type="file" accept=".json,application/json" hidden aria-label="Configuration file"
                onChange={event => { void selectFile(event.target.files?.[0]); event.target.value = ''; }} />
            </div>
            <label className="gg-field">Configuration JSON
              <textarea className="gg-json" rows={10} value={input} disabled={busy} spellCheck={false}
                placeholder="Paste JSON or choose a file" onChange={event => setInput(event.target.value)} /></label>
          </>}
          <Issues issues={issues} />
          <button className="gg-primary" type="submit" disabled={busy}>
            {busy ? 'Validating…' : mode === 'import' ? 'Open configuration' : 'Create workspace'}
          </button>
        </form>
      </section>}
      {mode === 'workspace' && session && current && original && <>
        <div className="gg-doc-heading">
          <div className="gg-doc-identity">
            <h1 ref={heading} tabIndex={-1}>{session.name}</h1>
            <div className="gg-doc-meta">
              <span>{current.format === 'native' ? 'GraphGate snapshot' : 'Claude Code project settings'}</span>
              <span>Working · revision {session.offset + session.cursor + 1}</span>
              <strong className={unsaved ? 'gg-warn-text' : ''}>{unsaved ? 'Unsaved changes' :
                lastExport === current.text ? 'Current revision exported' : 'No unsaved changes'}</strong>
            </div>
          </div>
          <div className="gg-row">
            <button onClick={() => enter('import')} disabled={busy}><FolderOpen size={15} /> Import</button>
            <button onClick={() => enter('create')} disabled={busy}><FilePlus2 size={15} /> Create</button>
            <button className="gg-primary" onClick={() => switchTab('Export and restore')} disabled={busy || tab === 'Export and restore'}>
              <ArrowDownToLine size={15} /> Export…
            </button>
          </div>
        </div>
        <div className="gg-version-bar">
          <div className="gg-row">
            <button disabled={busy || session.cursor === 0} onClick={() => changeHistory(-1)}>Undo</button>
            <button disabled={busy || session.cursor >= session.history.length - 1} onClick={() => changeHistory(1)}>Redo</button>
            <button disabled={busy || !(differsFromOriginal || pending)} onClick={async () => {
              if (!await confirm('Reset the working version to the original configuration?')) return;
              append(original);
              setNotice('Working version reset.');
            }}><RotateCcw size={14} /> Reset changes</button>
          </div>
        </div>
        <nav className="gg-tabs" aria-label="Workspace views">
          {tabs.map(([label, Icon]) => <button key={label} aria-current={tab === label ? 'page' : undefined}
            disabled={busy} onClick={() => switchTab(label)}><Icon size={16} /> {label}
            {label === 'Changes' && Boolean(changes?.length) && <span>{changes?.length}</span>}</button>)}
        </nav>
        <div className="gg-panel">
          <div className="gg-row gg-panel-heading"><h2>{tab}</h2><span className={pending ? 'gg-warn-text' : 'gg-valid'}>
            {busy ? 'Working…' : invalidRaw ? 'Unapplied JSON draft' : pending ? 'Draft pending validation' : 'Structurally valid'}
          </span></div>
          <Issues issues={issues} />
          {notice && <p className="gg-status" role="status">{notice}</p>}
          {tab === 'Configuration' && <>
            {current.format === 'claude' && !rawMode && <PermissionOverview version={current} changes={permissionChanges} />}
            <div className="gg-row gg-edit-modes">
              <button aria-pressed={!rawMode} disabled={busy} onClick={async () => {
                if (rawMode && await allowDiscard()) setRawMode(false);
              }}>Structured editor</button>
              <button aria-pressed={rawMode} disabled={busy} onClick={async () => {
                if (!rawMode && await allowDiscard()) setRawMode(true);
              }}>Raw JSON</button>
            </div>
            {rawMode ? <form className="gg-raw" onSubmit={event => {
              event.preventDefault();
              if (rawDraft === null) return;
              void task(async () => {
                append(await operation<DocumentVersion>('validate', current.format, rawDraft));
                setNotice('Working version updated.');
              }, error => setInvalidRaw(error instanceof WorkspaceError && error.status === 422));
            }}>
              <label className="gg-field">Working JSON
                <textarea className="gg-json" rows={19} spellCheck={false} disabled={busy}
                  aria-invalid={invalidRaw} value={rawDraft ?? current.text}
                  onChange={event => {
                    setRawDraft(event.target.value === current.text ? null : event.target.value);
                    setIssues([]);
                    setInvalidRaw(false);
                  }} /></label>
              <div className="gg-row">
                <button className="gg-primary" disabled={busy || rawDraft === null}>Validate and apply JSON</button>
                <button type="button" disabled={busy || rawDraft === null} onClick={clearDraft}>Discard JSON draft</button>
              </div>
            </form> : schemaError && current.format === 'native' ?
              <button onClick={() => setSchemaAttempt(attempt => attempt + 1)}>Retry loading editor fields</button> :
              <ConfigEditor key={editorKey} version={current} schema={schema} disabled={busy} issues={issues}
                selection={selection} onSelect={select} onDraft={dirty => {
                  setFormDirty(dirty);
                  if (!dirty) setIssues([]);
                }} onEdit={applyEdit} onConfirm={confirm} />}
            {!rawMode && current.unsupported && <details className="gg-unsupported">
              <summary>Other settings · read-only</summary><pre>{current.unsupported}</pre>
            </details>}
            <details className="gg-unsupported"><summary>Original JSON · read-only</summary><pre>{original.text}</pre></details>
          </>}
          {tab === 'Graph' && !current.graph && <>
            <p className="gg-note">This format has no capability graph. Configuration lists the project’s permission declarations.</p>
            <PermissionOverview version={current} changes={permissionChanges} />
          </>}
          {tab === 'Graph' && current.graph && <WorkspaceGraph version={current} viewport={graphViewport.current}
            onViewportChange={view => { graphViewport.current = view; }} onSelect={(category, id) => {
            setSelection({ category, id });
            setRawMode(false);
            switchTab('Configuration');
          }} />}
          {tab === 'Changes' && <>
            <Issues issues={compareError} />
            {compareError.length > 0 && <button disabled={busy} onClick={() => setCompareAttempt(attempt => attempt + 1)}>Retry comparison</button>}
            {!activeComparison && compareError.length === 0 && <p role="status">Comparing versions…</p>}
            {activeComparison && <ChangeView rows={activeComparison.changes} disabled={busy}
              onRevert={(path, field) => void task(async () => {
                append(await operation<DocumentVersion>('revert', current.format, {
                  original: original.text, working: current.text, path, field,
                }));
                setNotice('Change reverted.');
              })} />}
          </>}
          {tab === 'Policy review' && <Policy version={current} />}
          {tab === 'Export and restore' && <div className="gg-export">
            <div><h3>Working configuration</h3><p>Download the working revision. The source file stays on disk, and the browser workspace stays in memory.</p>
              <button className="gg-primary" disabled={busy || pending} onClick={() => {
                download(/\.json$/i.test(session.name) ? session.name : session.name + '.json', current.text);
                setLastExport(current.text);
                setNotice('Download started. Your source file is unchanged.');
              }}><ArrowDownToLine size={16} /> Export working JSON</button></div>
            <div><h3>Original backup</h3><p>Download the original or load a backup as the next working revision.</p>
              <div className="gg-row"><button disabled={busy} onClick={() => download(session.name.replace(/\.json$/i, '') + '.backup.json', original.text)}>
                Download original backup</button>
                <button disabled={busy} onClick={() => restoreInput.current?.click()}>Restore from backup</button>
                <input ref={restoreInput} type="file" accept=".json,application/json" hidden aria-label="Backup file"
                  onChange={event => { void restoreFile(event.target.files?.[0]); event.target.value = ''; }} /></div></div>
            <div><h3>Change summary</h3><p>Download change types and paths. Change paths can include entity IDs.</p>
              <button disabled={busy || pending} onClick={() => void task(async () => {
                const result = activeComparison ?? await operation<{ changes: Change[] }>('compare', current.format, {
                  original: original.text, working: current.text,
                });
                const entries = result.changes.filter(row => row.kind !== 'unchanged').map(({ path, kind }) => ({ path, kind }));
                download('graphgate-changes.json', JSON.stringify({ format: current.format, changes: entries }, null, 2) + '\n');
                setNotice('Change summary download started.');
              })}>Download change summary</button></div>
          </div>}
        </div>
      </>}
    </main>
    {confirmation && <ConfirmDialog message={confirmation.message} onClose={accepted => {
      setConfirmation(null);
      confirmation.resolve(accepted);
    }} />}
  </div>;
}

class ViewBoundary extends Component<{ message: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed
      ? <p role="alert" className="gg-loading">{this.props.message}</p>
      : this.props.children;
  }
}

function ConfirmDialog({ message, onClose }: { message: string; onClose: (accepted: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function finish(accepted: boolean) {
    dialog.current?.close();
    onClose(accepted);
  }

  return <dialog ref={dialog} className="gg-dialog" aria-labelledby="gg-confirm-title"
    onCancel={event => { event.preventDefault(); finish(false); }}>
    <h2 id="gg-confirm-title">{message}</h2>
    <div className="gg-row">
      <button autoFocus onClick={() => finish(false)}>Cancel</button>
      <button className="gg-primary" onClick={() => finish(true)}>Confirm</button>
    </div>
  </dialog>;
}


function WorkspaceGraph({ version, viewport, onViewportChange, onSelect }: {
  version: DocumentVersion;
  viewport?: Viewport;
  onViewportChange: (view: Viewport) => void;
  onSelect: (category: string, id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('');
  const [selected, setSelected] = useState('');
  const [full, setFull] = useState(false);
  const view = useRef(viewport);
  const dialog = useRef<HTMLDialogElement>(null);
  const expand = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!full) return;
    const modal = dialog.current;
    modal?.showModal();
    return () => { modal?.close(); };
  }, [full]);

  function leaveFull() {
    setFull(false);
    requestAnimationFrame(() => expand.current?.focus());
  }
  const graph = useMemo(() => {
    if (!version.graph) return null;
    const query = search.trim().toLowerCase();
    const nodes = version.graph.nodes.filter(node =>
      (!kind || node.node_type === kind) && (!query ||
        node.label.toLowerCase().includes(query) || node.id.toLowerCase().includes(query)));
    const ids = new Set(nodes.map(node => node.id));
    return { nodes, edges: version.graph.edges.filter(edge => ids.has(edge.source) && ids.has(edge.target)) };
  }, [version.graph, search, kind]);

  if (!graph || !version.graph) return null;
  const selectedNode = graph.nodes.find(node => node.id === selected);
  const category = selectedNode && nodeCollections[selectedNode.node_type];
  const relationships = selectedNode ? version.graph.edges.filter(edge =>
    edge.source === selectedNode.id || edge.target === selectedNode.id) : [];
  const content = <>
    <div className="gg-row gg-graph-tools">
      <label className="gg-field">Search nodes<input type="search" value={search}
        onChange={event => setSearch(event.target.value)} placeholder="Name or ID" /></label>
      <label className="gg-field">Node category<select value={kind} onChange={event => setKind(event.target.value)}>
        <option value="">All categories</option>
        {Object.entries(workspaceCategories).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
      </select></label>
      <button ref={full ? undefined : expand} onClick={() => full ? leaveFull() : setFull(true)}>
        {full ? <Minimize size={16} /> : <Maximize size={16} />}{full ? 'Exit fullscreen' : 'Fullscreen graph'}
      </button>
    </div>
    <div className="gg-legend gg-row" aria-label="Node legend">
      {Object.entries(workspaceCategories).map(([key, { label, Icon, color }]) =>
        <button key={key} data-category={color} aria-pressed={kind === key}
          onClick={() => setKind(kind === key ? '' : key)}><Icon size={14} /> {label}</button>)}
    </div>
    {graph.nodes.length ? <ViewBoundary message="Could not load the graph. Your working configuration is available in the editor.">
      <Suspense fallback={<p role="status">Loading graph…</p>}>
      <GraphExplorer graphData={graph} title="Working capability graph" workspace selectedId={selectedNode?.id}
        layoutGraph={version.graph} viewport={view.current} onViewportChange={value => {
          view.current = value;
          onViewportChange(value);
        }}
        onNodeClick={id => setSelected(id)} />
      </Suspense>
    </ViewBoundary> : <p className="gg-note">{search || kind ? 'No graph nodes match the filter.' : 'Add entities to display their graph.'}</p>}
    {graph.nodes.length > 0 && <label className="gg-field gg-node-picker">Inspect node
      <select value={selectedNode?.id ?? ''} onChange={event => setSelected(event.target.value)}>
        <option value="">Select a node</option>
        {graph.nodes.map(node => <option key={node.id} value={node.id}>{node.label} · {node.id}</option>)}
      </select></label>}
    {selectedNode && <div className="gg-note gg-inspector">
      <h3>{selectedNode.label}</h3>
      <p><code>{selectedNode.id}</code> · {workspaceCategories[selectedNode.node_type].label}</p>
      {relationships.length > 0 && <ul aria-label="Direct relationships">
        {relationships.map(edge => <li key={edge.id}>
          {edge.source === selectedNode.id ? 'To' : 'From'} <code>{edge.source === selectedNode.id ? edge.target : edge.source}</code>
          {' · '}{edge.relationship.toLowerCase().replace(/_/g, ' ')}
        </li>)}
      </ul>}
      <pre>{JSON.stringify(selectedNode.data, null, 2)}</pre>
      {category && <button onClick={() => onSelect(category, selectedNode.id)}>Edit selected entity</button>}
    </div>}
  </>;
  return full ? <dialog ref={dialog} className="gg-graph-dialog" aria-label="Fullscreen graph"
    onCancel={event => { event.preventDefault(); leaveFull(); }}>{content}</dialog> : content;
}
