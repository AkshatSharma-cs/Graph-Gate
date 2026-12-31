import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { DocumentVersion, Entity, Field, FieldValue, Issue, labels, NativeSchema } from './workspaceApi';

export type Selection = { category: string; id?: string; adding?: boolean };

type EditorProps = {
  version: DocumentVersion;
  schema: NativeSchema | null;
  issues: Issue[];
  selection: Selection;
  onSelect: (selection: Selection) => void;
  onDraft: (dirty: boolean) => void;
  onEdit: (change: object) => Promise<boolean>;
  onConfirm: (message: string) => Promise<boolean>;
  disabled: boolean;
};

const names: Record<string, string> = {
  agents: 'agent', tools: 'tool', identities: 'identity', resources: 'resource',
  destinations: 'destination', contexts: 'context', policies: 'policy note',
};

export function Issues({ issues }: { issues: Issue[] }) {
  if (!issues.length) return null;
  return <ul className="gg-issues" role="alert">
    {issues.map(({ path, message }, index) => <li key={index}>
      {path.length > 0 && <code>{path.join(' / ')} </code>}{message}
    </li>)}
  </ul>;
}

export function ConfigEditor(props: EditorProps) {
  return props.version.format === 'native' ? <NativeEditor {...props} /> : <PermissionsEditor {...props} />;
}

function NativeEditor({ version, schema, selection, onSelect, ...props }: EditorProps) {
  const { category, id, adding } = selection;
  const rows = version.editable[category] ?? [];
  const selected = rows.find(row => row.id === id);
  if (!schema) return <p role="status">Loading field definitions…</p>;
  return <div className="gg-editor-grid">
      <div className="gg-entities">
        <div className="gg-section-heading gg-entity-controls">
          <label className="gg-field">Entity type
            <select value={category} onChange={event => onSelect({ category: event.target.value })} disabled={props.disabled}>
              {Object.keys(schema.collections).map(key => <option key={key} value={key}>
                {labels[key]} ({version.editable[key]?.length ?? 0})
              </option>)}
            </select>
          </label>
          <button disabled={props.disabled} onClick={() => onSelect({ category, adding: true })}>
            <Plus size={15} /> Add {names[category]}
          </button>
        </div>
        {rows.length === 0 && <p className="gg-muted gg-empty-small">No {labels[category].toLowerCase()} yet.</p>}
        {rows.map(row => <button className="gg-entity" key={row.id} aria-pressed={id === row.id}
          onClick={() => onSelect({ category, id: row.id })} disabled={props.disabled}>
          <strong>{row.name || row.id}</strong>{row.name && row.id !== row.name && <code>{row.id}</code>}
        </button>)}
      </div>
      {adding || selected ? <EntityForm key={category + ':' + (id ?? '+')}
        {...props} version={version} schema={schema} category={category} entity={selected} /> :
        <div className="gg-editor-empty"><h3>{rows.length ? 'Select an entity' : 'Add your first ' + names[category]}</h3>
          <p>{rows.length ? 'Choose an entry to edit its fields and references.' : 'Add an entry to configure its fields and relationships.'}</p></div>}
    </div>;
}

function EntityForm({ version, schema, category, entity, onDraft, onEdit, onConfirm, issues, disabled }:
  Omit<EditorProps, 'schema' | 'selection' | 'onSelect'> & { schema: NativeSchema; category: string; entity?: Entity }) {
  const definition = schema.collections[category];
  const refs = schema.references[category] ?? {};
  const [fields, setFields] = useState<Record<string, FieldValue>>({});
  useEffect(() => setFields({}), [entity]);
  const index = entity ? version.editable[category].findIndex(row => row.id === entity.id) : version.editable[category].length;
  const dependents = entity ? Object.entries(schema.references).flatMap(([collection, fields]) =>
    Object.entries(fields).filter(([, target]) => target === category).flatMap(([field]) =>
      version.editable[collection].filter(row => row[field] === entity.id ||
        (Array.isArray(row[field]) && (row[field] as string[]).includes(entity.id)))
        .map(row => labels[collection] + ' › ' + row.id + ' › ' + labels[field]))) : [];

  function change(key: string, value: FieldValue) {
    setFields(previous => ({ ...previous, [key]: value }));
    onDraft(true);
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    const value = entity ? fields : {
      ...Object.fromEntries(Object.entries(definition.properties)
        .filter(([key, field]) => field.default !== undefined && !(key in refs))
        .map(([key, field]) => [key, key === 'classification' || key === 'trust' ? 'unknown' : field.default])),
      ...fields,
    };
    void onEdit({ action: entity ? 'update' : 'add', category, id: entity?.id, value }).then(ok => {
      if (ok) setFields({});
    });
  }

  return <form className="gg-edit-form" onSubmit={save}>
    <h3>{entity ? 'Edit ' + names[category] : 'New ' + names[category]}</h3>
    <p className="gg-muted">{category === 'policies' ? 'Notes are descriptive. Built-in checks appear in Policy review.'
      : entity ? 'Imported fields are preserved when you apply edits.' : 'Set an ID and choose any references to existing entries.'}</p>
    <fieldset disabled={disabled} className="gg-fields">
      {Object.entries(definition.properties).map(([key, field]) => {
        const target = refs[key];
        const value = fields[key] ?? (key in fields ? null : entity?.[key]);
        const hint = key === 'id' ? 'IDs are unique across this configuration.' :
          target ? 'Choose from ' + labels[target].toLowerCase() + ' in this configuration.' :
          key === 'classification' || key === 'trust' ? 'Undeclared values are treated as unknown during policy review.' : '';
        const fieldIssue = issues.find(issue => issue.path[0] === category && issue.path[1] === index && issue.path[2] === key);
        return <div className="gg-field" key={key}>
          <label htmlFor={target && field.type === 'array' ? undefined : 'gg-field-' + key}>
            {key === 'tools' ? 'Available tools' : labels[key] ?? field.title}
            {definition.required?.includes(key) && <span className="gg-required" aria-hidden="true"> • required</span>}
          </label>
          <EntityInput id={'gg-field-' + key} field={field} value={value}
            required={definition.required?.includes(key)} invalid={!!fieldIssue}
            refs={target ? version.editable[target] : undefined}
            fallback={key === 'classification' || key === 'trust' ? 'unknown' : undefined}
            onChange={value => change(key, value)} />
          {(fieldIssue || hint) && <small className={fieldIssue ? 'gg-error-text' : ''}>{fieldIssue?.message ?? hint}</small>}
        </div>;
      })}
      <div className="gg-row gg-form-actions">
        <button type="submit" className="gg-primary" disabled={!!entity && !Object.keys(fields).length}>
          {entity ? 'Apply entity changes' : 'Add to configuration'}
        </button>
        {Object.keys(fields).length > 0 && <button type="button" onClick={() => { setFields({}); onDraft(false); }}>
          Cancel form edits
        </button>}
        {entity && <button type="button" className="gg-danger" disabled={dependents.length > 0}
          onClick={async () => {
            if (await onConfirm('Remove ' + entity.id + ' from the working configuration?')) {
              void onEdit({ action: 'remove', category, id: entity.id });
            }
          }}><Trash2 size={15} /> Remove entity</button>}
      </div>
    </fieldset>
    {dependents.length > 0 && <aside className="gg-note">
      <strong>Resolve these references before removing this entity</strong>
      <ul>{dependents.map(item => <li key={item}>{item}</li>)}</ul>
    </aside>}
  </form>;
}

function EntityInput({ id, field, value, required, invalid, refs, fallback, onChange }: {
  id: string; field: Field; value?: FieldValue; required?: boolean; invalid: boolean;
  refs?: Entity[]; fallback?: string; onChange: (value: FieldValue) => void;
}) {
  if (refs && field.type === 'array') {
    const selected = Array.isArray(value) ? value : [];
    return <div className="gg-ref-list" id={id} role="group" aria-label={field.title}>
      {refs.length === 0 && <span className="gg-muted">No entries available</span>}
      {selected.map((identifier, index) => <div className="gg-row" key={index}>
        <select aria-label={field.title + ' reference ' + (index + 1)} value={identifier} aria-invalid={invalid}
          onChange={event => onChange(selected.map((item, i) => i === index ? event.target.value : item))}>
          {refs.filter(row => row.id === identifier || !selected.includes(row.id)).map(row =>
            <option key={row.id} value={row.id}>{row.id}</option>)}
        </select>
        <button type="button" aria-label={'Remove reference ' + identifier}
          onClick={() => onChange(selected.filter((_, i) => i !== index))}><Trash2 size={15} /></button>
      </div>)}
      {refs.length > selected.length && <select aria-label={'Add ' + field.title.toLowerCase() + ' reference'}
        value="" onChange={event => onChange([...selected, event.target.value])}>
        <option value="" disabled>Add reference…</option>
        {refs.filter(row => !selected.includes(row.id)).map(row => <option key={row.id}>{row.id}</option>)}
      </select>}
    </div>;
  }
  if (refs || field.enum) return <select id={id} required={required} aria-invalid={invalid}
    value={typeof value === 'string' ? value : fallback ?? field.default?.toString() ?? ''}
    onChange={event => onChange(event.target.value || (refs ? null : ''))}>
    {(refs || required && field.default === undefined) && <option value="">{refs ? 'No reference' : 'Select an option'}</option>}
    {(refs ? refs.map(row => row.id) : field.enum ?? []).map(option => <option key={option}>{option}</option>)}
  </select>;
  if (field.type === 'boolean') return <input type="checkbox" id={id} checked={Boolean(value ?? field.default)}
    onChange={event => onChange(event.target.checked)} />;
  return <input id={id} required={required} aria-invalid={invalid}
    value={typeof value === 'string' ? value : typeof field.default === 'string' ? field.default : ''}
    onChange={event => onChange(event.target.value)} />;
}

const lists = ['allow', 'ask', 'deny'] as const;
const meaning = { allow: 'Rules that permit an action', ask: 'Rules that require a prompt', deny: 'Rules that block an action' };

function PermissionsEditor({ version, selection, onSelect, onDraft, onEdit, disabled, issues }: EditorProps) {
  const active = lists.find(list => list === selection.category) ?? 'allow';
  const current = version.permissions?.[active];
  const [draft, setDraft] = useState<string[] | null>(null);
  useEffect(() => setDraft(null), [active, current]);
  const rules = draft ?? current ?? [];

  function change(values: string[]) {
    setDraft(values);
    onDraft(true);
  }

  return <>
    <nav className="gg-categories" aria-label="Permission lists">
      {lists.map(list => <button key={list} aria-pressed={list === active}
        disabled={disabled} onClick={() => onSelect({ category: list })}>{list}</button>)}
    </nav>
    <form className="gg-edit-form gg-permissions" onSubmit={event => {
      event.preventDefault();
      void onEdit({ action: 'permission', category: active, value: rules }).then(ok => {
        if (ok) setDraft(null);
      });
    }}>
      <h3>{meaning[active]}</h3>
      <p className="gg-muted">Use a tool name such as <code>Read</code> or a scoped rule such as <code>Read(./docs/**)</code>.</p>
      <fieldset disabled={disabled} className="gg-fields">
        {rules.length === 0 && <p className="gg-muted">No rules in this list.</p>}
        {rules.map((rule, index) => {
          const problem = issues.find(issue => issue.path[1] === active && issue.path[2] === index);
          const diagnostic = draft === null ? version.permission_review?.rules[active]?.[index] : undefined;
          const duplicate = rules.indexOf(rule) !== index && rule.trim() !== '';
          return <div className="gg-field" key={index}>
            <label htmlFor={'permission-' + index}>Rule {index + 1}</label>
            <div className="gg-row">
              <input id={'permission-' + index} required value={rule} aria-invalid={!!problem}
                aria-describedby={'permission-note-' + index}
                onChange={event => change(rules.map((item, i) => i === index ? event.target.value : item))} />
              <button type="button" aria-label={'Remove rule ' + (index + 1)}
                onClick={() => change(rules.filter((_, i) => i !== index))}><Trash2 size={15} /></button>
            </div>
            <small id={'permission-note-' + index} className={problem ? 'gg-error-text' : duplicate ? 'gg-warn-text' : ''}>
              {problem?.message ?? [
                duplicate ? 'Duplicate in this list.' : '',
                diagnostic?.message ?? (draft !== null ? 'Apply to validate this draft.' : ''),
              ].filter(Boolean).join(' ')}
            </small>
          </div>;
        })}
        <div className="gg-row gg-form-actions">
          <button type="button" onClick={() => change([...rules, ''])}><Plus size={15} /> Add rule</button>
          <button type="submit" className="gg-primary" disabled={!draft}>Apply permission changes</button>
          {draft !== null && <button type="button" onClick={() => { setDraft(null); onDraft(false); }}>Cancel form edits</button>}
        </div>
      </fieldset>
    </form>
  </>;
}
