import type { GraphData } from '../types';

export type Format = 'native' | 'claude';
export type FormatChoice = Format | 'auto';
export type FieldValue = string | string[] | boolean | null;
export type Entity = { id: string } & Record<string, FieldValue>;
export type Issue = { path: (string | number)[]; message: string };
export type Change = {
  path: string[];
  kind: 'added' | 'removed' | 'modified' | 'unchanged';
  before: string | null;
  after: string | null;
  details?: { key: string; kind: 'added' | 'removed' | 'modified'; before: string | null; after: string | null; revertable: boolean }[];
  declarations?: number;
};
export type DocumentVersion = {
  format: Format;
  text: string;
  editable: Record<string, Entity[]>;
  permissions?: Record<string, string[]>;
  permission_review?: {
    rules: Record<string, { status: 'supported' | 'unsupported'; message: string; duplicate: boolean }[]>;
    duplicates: number;
    unsupported: number;
  };
  unsupported: string | null;
  graph: GraphData | null;
  policy: {
    status: 'unsupported' | 'not_evaluated' | 'review_required' | 'evaluated';
    message: string;
    paths?: number;
    limit?: number;
    incomplete?: boolean;
    checks?: { id: string; title: string; description: string; count: number; reason: string }[];
    findings?: { id: string; title: string; severity: string; message: string; source: string; destination: string }[];
  };
};
export type Field = {
  type?: string;
  title: string;
  enum?: string[];
  anyOf?: { type: string }[];
  default?: FieldValue;
};
export type NativeSchema = {
  collections: Record<string, { properties: Record<string, Field>; required: string[] }>;
  references: Record<string, Record<string, string>>;
};

export const labels: Record<string, string> = {
  agents: 'Agents', tools: 'Tools', identities: 'Identities', resources: 'Resources',
  destinations: 'Destinations', contexts: 'Contexts', policies: 'Policy notes',
  id: 'ID', name: 'Name', framework: 'Framework', context_id: 'Context', identity_id: 'Identity',
  kind: 'Kind', principal_type: 'Principal type', can_read: 'Readable resources',
  can_send_to: 'Allowed destinations', resource_type: 'Resource type', classification: 'Classification',
  trust: 'Trust', is_shared: 'Shared context', description: 'Description', severity: 'Severity',
};

export class WorkspaceError extends Error {
  constructor(public issues: Issue[], public status?: number) {
    super(issues.map(issue => issue.message).join(' '));
  }
}

const BASE = '/api/workspace';

async function receive<T>(response: Response): Promise<T> {
  if (response.ok) return response.json();
  const body = await response.json().catch(() => null);
  const detail = body?.detail;
  throw new WorkspaceError(Array.isArray(detail) ? detail : [{
    path: [], message: typeof detail === 'string' ? detail : 'The workspace service is unavailable. Try again.',
  }], response.status);
}

export async function operation<T>(
  action: 'validate' | 'edit' | 'compare' | 'revert',
  format: FormatChoice,
  payload: string | object,
  signal?: AbortSignal,
): Promise<T> {
  const raw = typeof payload === 'string';
  return receive<T>(await fetch(BASE + '/' + action + '?format=' + format, {
    method: 'POST',
    headers: { 'Content-Type': raw ? 'text/plain;charset=utf-8' : 'application/json' },
    body: raw ? payload : JSON.stringify(payload),
    signal,
  }));
}

export async function getSchema(signal: AbortSignal) {
  return receive<NativeSchema>(await fetch(BASE + '/schema', { signal }));
}

export function showError(error: unknown): Issue[] {
  return error instanceof WorkspaceError ? error.issues : [{
    path: [], message: 'Could not reach the GraphGate workspace service. Check that the local backend is running.',
  }];
}

export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
