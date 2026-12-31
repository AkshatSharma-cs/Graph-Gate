import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChangeView, PermissionOverview, Policy } from '../../src/workspace/ReviewPanels';
import type { Change, DocumentVersion } from '../../src/workspace/workspaceApi';

afterEach(cleanup);

const row: Change = {
  path: ['agents', 'sample'],
  kind: 'modified',
  before: '{"id":"sample","name":"Research"}',
  after: '{"id":"sample","name":"Research assistant"}',
  details: [{ key: 'name', kind: 'modified', before: '"Research"', after: '"Research assistant"', revertable: true }],
};

describe('review panels', () => {
  it('defaults to changed field values and sends a field-scoped revert', () => {
    const revert = vi.fn();
    render(<ChangeView rows={[row]} disabled={false} onRevert={revert} />);
    expect(screen.getByText('Research assistant')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Revert Name' }));
    expect(revert).toHaveBeenCalledWith(['agents', 'sample'], 'name');
    fireEvent.click(screen.getByRole('button', { name: 'Raw JSON differences' }));
    expect(screen.getByText(row.after!)).toBeTruthy();
  });

  it('filters by change type without reporting equivalence', () => {
    render(<ChangeView rows={[row]} disabled={false} onRevert={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Change type'), { target: { value: 'removed' } });
    expect(screen.getByText('No changes match this filter.')).toBeTruthy();
    expect(screen.queryByText('The working configuration matches the original.')).toBeNull();
  });

  it('reports incomplete policy review and an explicit path limit', () => {
    const version: DocumentVersion = {
      format: 'native', text: '{}', editable: {}, unsupported: null, graph: null,
      policy: { status: 'review_required', message: 'Additional paths were not evaluated.', paths: 250,
        limit: 250, incomplete: true, checks: [
          { id: 'POL-003', title: 'Unknown boundary', description: 'Incomplete boundary information.', count: 0, reason: 'No matching path.' },
        ] },
    };
    render(<Policy version={version} />);
    expect(screen.getByRole('heading', { name: 'Incomplete review' })).toBeTruthy();
    expect(screen.getByText('250 inspected · 250 path limit')).toBeTruthy();
    expect(screen.getByText('Skipped')).toBeTruthy();
  });

  it('reports preserved unsupported declarations and duplicate counts', () => {
    const version: DocumentVersion = {
      format: 'claude', text: '{}', editable: {}, unsupported: null, graph: null,
      permission_review: { rules: { allow: [] }, duplicates: 1, unsupported: 2 },
      policy: { status: 'unsupported', message: 'No graph' },
    };
    render(<PermissionOverview version={version} changes={3} />);
    expect(screen.getByText('Unsupported rules').nextElementSibling?.textContent).toBe('2');
    expect(screen.getByText('Duplicates').nextElementSibling?.textContent).toBe('1');
    expect(screen.getByText('Changed positions').nextElementSibling?.textContent).toBe('3');
  });
});
