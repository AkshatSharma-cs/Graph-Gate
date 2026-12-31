import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
// The same journey can also run through Playwright MCP.
import baselineJourney from '../workspace.playwright.js';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const python = process.env.GRAPHGATE_PYTHON ?? 'python';

function pathFixture(paths: number) {
  const destinations = Array.from({ length: paths }, (_, i) => ({ id: 'destination-' + i, trust: 'internal' }));
  return {
    agents: [{ id: 'studio', name: 'Studio assistant', context_id: 'studio-context', tools: ['read-notes', 'send-summary'] }],
    resources: [{ id: 'notes', classification: 'internal' }],
    contexts: [{ id: 'studio-context' }],
    tools: [
      { id: 'read-notes', kind: 'read', context_id: 'studio-context', identity_id: 'reader' },
      { id: 'send-summary', kind: 'send', identity_id: 'sender' },
    ],
    identities: [{ id: 'reader', can_read: ['notes'] }, { id: 'sender', can_send_to: destinations.map(entry => entry.id) }],
    destinations,
  };
}

test('Beta 1 regression journey with six responsive widths', async ({ page, baseURL }) => {
  const result = await baselineJourney(page, baseURL);
  expect(result.passed).toHaveLength(6);
  expect(result.viewports).toHaveLength(6);
});

test('created native document, policy review, browser export to CLI save and rollback', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create configuration', exact: true }).click();
  await page.getByRole('button', { name: 'Create workspace' }).click();
  await page.getByRole('button', { name: 'Raw JSON', exact: true }).click();
  const data = pathFixture(2);
  await page.getByLabel('Working JSON').fill(JSON.stringify(data));
  await page.getByRole('button', { name: 'Validate and apply JSON' }).click();
  await expect(page.getByText('Working version updated.')).toBeVisible();
  await page.getByRole('button', { name: 'Policy review', exact: true }).click();
  await expect(page.getByText('No findings on the inspected paths.')).toBeVisible();
  await page.getByRole('button', { name: 'Graph', exact: true }).click();
  await page.getByRole('button', { name: 'Fullscreen graph', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Fullscreen graph' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Fullscreen graph' })).toBeFocused();
  await page.getByRole('button', { name: 'Export and restore', exact: true }).click();

  const [download] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', { name: 'Export working JSON' }).click(),
  ]);
  const proposal = testInfo.outputPath('browser.json');
  const target = testInfo.outputPath('original.json');
  await download.saveAs(proposal);
  writeFileSync(target, '{"agents":[]}\n');
  expect(JSON.parse(readFileSync(proposal, 'utf8'))).toEqual(data);
  const cli = (...args: string[]) => execFileSync(python, ['-m', 'backend.app.cli', ...args], { cwd: root, encoding: 'utf8' });
  const token = (output: string) => /Preview token: ([a-f0-9]{64})/.exec(output)![1];
  const args = ['--target', target, '--source', proposal];
  cli('save', ...args, '--confirm', token(cli('preview', ...args)));
  expect(readFileSync(target)).toEqual(readFileSync(proposal));
  const backupName = readdirSync(dirname(target)).find(file => file.startsWith('original.json.backup-'))!;
  const restore = ['restore', '--target', target, '--backup', join(dirname(target), backupName)];
  cli(...restore, '--confirm', token(cli(...restore, '--preview')));
  expect(readFileSync(target, 'utf8')).toBe('{"agents":[]}\n');
});

test('Claude syntax feedback, unapplied drafts, and an exported revision re-import', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Import configuration', exact: true }).click();
  const initial = { permissions: { allow: ['Read', 'Read', 'custom_vendor(value)'], deny: ['Read(./private/**)'] },
    env: { SAMPLE: 'untouched' } };
  await page.getByLabel('Configuration JSON').fill(JSON.stringify(initial));
  await page.getByRole('button', { name: 'Open configuration' }).click();
  await expect(page.getByText('Duplicate in this list.', { exact: false })).toBeVisible();
  await expect(page.getByText('GraphGate cannot verify this rule syntax.', { exact: false })).toBeVisible();
  await page.getByLabel('Rule 2', { exact: true }).fill('Read(./docs/**');
  await page.getByRole('button', { name: 'Apply permission changes' }).click();
  await expect(page.getByRole('alert')).toContainText('Close the permission rule');
  await page.getByRole('button', { name: 'Raw JSON', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByLabel('Rule 2', { exact: true })).toHaveValue('Read(./docs/**');
  await page.getByLabel('Rule 2', { exact: true }).fill('Read(./docs/**)');
  await page.getByRole('button', { name: 'Apply permission changes' }).click();
  await expect(page.getByText('Working version updated.')).toBeVisible();
  await page.getByRole('button', { name: /^Changes/ }).click();
  await expect(page.getByRole('button', { name: 'Revert rule 2' })).toBeVisible();
  await page.getByRole('button', { name: 'Export and restore' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export working JSON' }).click()]);
  const payload = JSON.parse(readFileSync((await file.path())!, 'utf8'));
  expect(payload).toEqual({ ...initial, permissions: { ...initial.permissions, allow: ['Read', 'Read(./docs/**)', 'custom_vendor(value)'] } });
  await expect(page.getByText('Current revision exported')).toBeVisible();
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await page.getByLabel('Configuration name').fill('claude-export.json');
  await page.getByLabel('Configuration JSON').fill(JSON.stringify(payload));
  await page.getByRole('button', { name: 'Open configuration' }).click();
  await expect(page.getByRole('heading', { name: 'claude-export.json' })).toBeVisible();
  await expect(page.getByLabel('Rule 2', { exact: true })).toHaveValue('Read(./docs/**)');
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled();
});

test('large native review shows truncation and serves declared graph data', async ({ page, request }) => {
  const data = pathFixture(493);
  const result = await request.post('/api/workspace/validate?format=native', { data: JSON.stringify(data) });
  expect(result.ok()).toBeTruthy();
  const reviewed = await result.json();
  expect(reviewed.graph.nodes.length).toBeGreaterThan(490);
  expect(reviewed.policy).toMatchObject({ status: 'review_required', paths: 250, incomplete: true });
  await page.goto('/');
  await page.getByRole('button', { name: 'Import configuration', exact: true }).click();
  await page.getByLabel('Configuration JSON').fill(JSON.stringify(data));
  await page.getByRole('button', { name: 'Open configuration' }).click();
  await page.getByRole('button', { name: 'Policy review' }).click();
  await expect(page.getByRole('heading', { name: 'Incomplete review' })).toBeVisible();
  await expect(page.getByText('250 inspected · 250 path limit')).toBeVisible();
  await page.getByRole('button', { name: 'Graph', exact: true }).click();
  await page.getByLabel('Search nodes').fill('destination-492');
  await expect(page.getByLabel('Inspect node').locator('option')).toHaveCount(2);
});

test('welcome and input have no axe WCAG A/AA violations', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Chromium hosts the axe check. Browser workflows run in each project.');
  await page.goto('/');
  async function check() {
    const findings = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(findings.violations.map(violation => ({ id: violation.id, nodes: violation.nodes.map(node => node.target) }))).toEqual([]);
  }
  await check();
  await page.getByRole('button', { name: 'Import configuration', exact: true }).click();
  await check();
});
