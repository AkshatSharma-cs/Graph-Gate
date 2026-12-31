import { useState } from 'react';
import { labels } from './workspaceApi';
import type { Change, DocumentVersion } from './workspaceApi';

function displayValue(value: string | null) {
  if (value === null) return '—';
  return value.startsWith('"') ? JSON.parse(value) as string : value;
}

function pair(before: string | null, after: string | null, raw: boolean) {
  const prior = (before ?? '—').split('\n');
  const next = (after ?? '—').split('\n');
  let prefix = 0;
  let suffix = 0;
  const common = Math.min(prior.length, next.length);
  if (raw) {
    while (prefix < common && prior[prefix] === next[prefix]) prefix++;
    while (suffix < common - prefix && prior[prior.length - suffix - 1] === next[next.length - suffix - 1]) suffix++;
  }
  const lines = (parts: string[]) => parts.map((line, index) =>
    <span className="gg-diff-line" key={index}
      data-changed={index >= prefix && index < parts.length - suffix || undefined}>
      {line}{index < parts.length - 1 ? '\n' : ''}
    </span>);
  return <div className="gg-diff-grid">
    <div><h4>Original</h4><pre className="gg-before">{raw ? lines(prior) : displayValue(before)}</pre></div>
    <div><h4>Working</h4><pre className="gg-after">{raw ? lines(next) : displayValue(after)}</pre></div>
  </div>;
}

export function ChangeView({ rows, onRevert, disabled }: {
  rows: Change[]; onRevert: (path: string[], field?: string) => void; disabled: boolean;
}) {
  const [showUnchanged, setShowUnchanged] = useState(false);
  const [raw, setRaw] = useState(false);
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const changed = rows.filter(row => row.kind !== 'unchanged');
  const visible = (showUnchanged ? rows : changed).filter(row => filter === 'all' || row.kind === filter);
  const groups = new Map<string, Change[]>();
  for (const row of visible) {
    const key = row.path[0];
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return <div className="gg-changes">
    <div className="gg-row gg-between">
      <p className="gg-muted">{changed.length} {changed.length === 1 ? 'change' : 'changes'} from original to working.</p>
      <div className="gg-row" aria-label="Comparison view">
        <button aria-pressed={!raw} onClick={() => setRaw(false)}>Fields</button>
        <button aria-pressed={raw} onClick={() => setRaw(true)}>Raw JSON differences</button>
      </div>
    </div>
    <div className="gg-row gg-review-filters">
      <label className="gg-row">Change type <select value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="all">All changes</option><option value="added">Added</option>
        <option value="modified">Modified</option><option value="removed">Removed</option>
      </select></label>
      <label className="gg-row"><input type="checkbox" checked={showUnchanged}
        onChange={event => setShowUnchanged(event.target.checked)} /> Show unchanged</label>
    </div>
    {visible.length === 0 && <p className="gg-note">{changed.length
      ? 'No changes match this filter.' : 'The working configuration matches the original.'}</p>}
    {[...groups].map(([group, entries]) => <section key={group} className="gg-change-section">
      <h3>{labels[group] ?? (group === 'permissions' ? 'Permission lists' : group)}</h3>
      {entries.map((row, index) => {
        const key = JSON.stringify(row.path);
        return <details className="gg-change" key={key} open={expanded[key] ?? (row.kind !== 'unchanged' && index < 4)}
          onToggle={event => {
            const open = event.currentTarget.open;
            setExpanded(previous => previous[key] === open ? previous : { ...previous, [key]: open });
          }}>
          <summary><span className={'gg-kind gg-kind-' + row.kind}>{row.kind}</span>
            <code>{row.path.join(' / ')}</code></summary>
          {!raw && row.details?.length ? row.details.map(item => <div key={item.key} className="gg-field-change">
            <div className="gg-row gg-between">
              <h4>{row.path[0] === 'permissions' ? 'Rule ' + item.key : labels[item.key] ?? item.key}</h4>
              <span className={'gg-kind gg-kind-' + item.kind}>{item.kind}</span>
            </div>
            {pair(item.before, item.after, false)}
            {item.revertable && <button disabled={disabled}
              onClick={() => onRevert(row.path, item.key)}>Revert {row.path[0] === 'permissions' ? 'rule ' : ''}{labels[item.key] ?? item.key}</button>}
          </div>) : pair(row.before, row.after, raw)}
          {row.kind !== 'unchanged' && <button disabled={disabled} onClick={() => onRevert(row.path)}>Revert this change</button>}
        </details>;
      })}
    </section>)}
  </div>;
}

export function Policy({ version }: { version: DocumentVersion }) {
  const { policy } = version;
  const titles = {
    unsupported: 'Unsupported', not_evaluated: 'Not evaluated', evaluated: 'Evaluated',
    review_required: 'Policy review required',
  };
  return <div className="gg-policy">
    <div className={'gg-note' + (policy.incomplete ? ' gg-incomplete' : '')}>
      <h3>{policy.incomplete ? 'Incomplete review' : titles[policy.status]}</h3><p>{policy.message}</p>
      {policy.limit && <p>{policy.paths ?? 0} inspected · {policy.limit} path limit</p>}
    </div>
    {version.format === 'native' && <p className="gg-muted">Built-in checks apply to complete declared flows. Policy notes are descriptive metadata.</p>}
    {policy.status === 'evaluated' && <p>No findings on the inspected paths.</p>}
    <section aria-label="Built-in policy checks" className="gg-checks">
      {policy.checks?.map(check => <article key={check.id} className="gg-check">
        <h4>{check.title} <code>{check.id}</code></h4>
        <p>{check.description}</p>
        <strong>{check.count ? 'Matched ' + check.count + ' inspected ' + (check.count === 1 ? 'path' : 'paths') : 'Skipped'}</strong>
        {!check.count && <p>{check.reason}</p>}
      </article>)}
    </section>
    {policy.findings?.map((finding, index) => <article key={index} className="gg-finding">
      <h3>{finding.title}</h3>
      <p><code>{finding.id}</code> · {finding.severity} · {finding.source} → {finding.destination}</p>
      <p>{finding.message}</p>
    </article>)}
  </div>;
}

const permissions = ['allow', 'ask', 'deny'];

export function PermissionOverview({ version, changes }: { version: DocumentVersion; changes?: number }) {
  const review = version.permission_review;
  if (!review) return null;
  return <section className="gg-permission-overview" aria-label="Permission overview">
    <dl>
      {permissions.map(list => <div key={list}><dt>{list}</dt><dd>{review.rules[list]?.length ?? 0}</dd></div>)}
      <div><dt>Unsupported rules</dt><dd>{review.unsupported}</dd></div>
      <div><dt>Duplicates</dt><dd>{review.duplicates}</dd></div>
      <div><dt>Changed positions</dt><dd>{changes ?? '…'}</dd></div>
    </dl>
    <p>Counts reflect this project file. Exact repeats are counted within each list. GraphGate preserves unsupported rules and leaves effective permissions to Claude Code.</p>
  </section>;
}
