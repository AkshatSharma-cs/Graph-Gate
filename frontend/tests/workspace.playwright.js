// Shared browser journey run by the repository Playwright suite.
export default async (page, baseURL = 'http://127.0.0.1:8000') => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const button = name => page.getByRole('button', { name, exact: true });
  const text = (value, options = { exact: true }) => page.getByText(value, options).first();
  const ready = name => page.getByRole('heading', { name, exact: true }).waitFor();
  const expectVisible = async locator => { await locator.waitFor({ state: 'visible', timeout: 8000 }); };
  const confirm = () => page.getByRole('dialog').getByRole('button', { name: 'Confirm', exact: true }).click();
  const failures = [];
  const expected422 = [];
  const logError = error => failures.push(error.message);
  const logConsole = message => {
    if (message.type() === 'error' && !message.text().includes('status of 422')) failures.push(message.text());
  };
  const logRequest = request => failures.push(request.method() + ' ' + request.url() + ' ' + request.failure()?.errorText);
  const logResponse = response => {
    if (response.status() === 422) expected422.push(response.url());
    else if (response.status() >= 400) failures.push(response.status() + ' ' + response.url());
  };
  page.on('pageerror', logError);
  page.on('console', logConsole);
  page.on('requestfailed', logRequest);
  page.on('response', logResponse);

  function upload(label, name, contents) {
    return page.getByLabel(label, { exact: true }).setInputFiles({
      name, mimeType: 'application/json', buffer: Buffer.from(contents),
    });
  }

  async function exported(name) {
    const [download] = await Promise.all([page.waitForEvent('download'), button(name).click()]);
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    return Buffer.concat(chunks).toString('utf8');
  }

  const passed = [];
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(baseURL);
    await ready('Configuration workspace');
    await page.keyboard.press('Tab');
    assert(await page.evaluate(() => document.activeElement?.textContent?.trim()) === 'Import configuration', 'Keyboard focus did not reach the first workspace action');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await ready('Create configuration');
    await page.getByLabel('Configuration name').fill('synthetic-new.json');
    await button('Create workspace').click();
    await ready('synthetic-new.json');
    await button('Add agent').click();
    const entityId = page.getByRole('textbox', { name: 'ID', exact: true });
    await entityId.fill(' ');
    await button('Add to configuration').click();
    await expectVisible(page.getByRole('alert'));
    assert(await entityId.getAttribute('aria-invalid') === 'true', 'Invalid entity ID was not flagged at the field');
    await entityId.fill('editor-test');
    await page.getByLabel('Name', { exact: true }).fill('Workspace test agent');
    await button('Add to configuration').click();
    await expectVisible(text('Workspace test agent'));
    await button('Graph').click();
    await expectVisible(page.getByLabel('Working capability graph'));
    await button('Zoom out').click();
    await button('Zoom in').click();
    await button('Fit graph').click();
    await page.getByLabel('Search nodes').fill('no-such-node');
    await expectVisible(text('No graph nodes match the filter.'));
    await page.getByLabel('Search nodes').clear();
    await page.getByLabel('Node category').selectOption('Agent');
    await page.getByLabel('Inspect node').selectOption('editor-test');
    await button('Edit selected entity').click();
    assert(await entityId.inputValue() === 'editor-test', 'Graph selection did not open the form');
    await button('Policy review').click();
    await ready('Not evaluated');
    await button('Export and restore').click();
    const created = await exported('Export working JSON');
    assert(JSON.parse(created).agents[0].id === 'editor-test', 'Created export had incorrect agent');
    assert(JSON.parse(await exported('Download original backup')).agents.length === 0, 'Original was modified');
    const summary = JSON.parse(await exported('Download change summary'));
    assert(summary.changes.some(row => row.kind === 'added' && row.path.join('/') === 'agents/editor-test'), 'Change summary omitted the created agent');
    await button('Import').click();
    await upload('Configuration file', 'synthetic-reimport.json', created);
    await button('Open configuration').click();
    await ready('synthetic-reimport.json');
    await expectVisible(text('Workspace test agent'));
    await page.getByRole('button', { name: /Workspace test agent/ }).click();
    await button('Remove entity').click();
    await confirm();
    await expectVisible(text('No agents yet.'));
    await button('Undo').click();
    await expectVisible(text('Workspace test agent'));
    passed.push('Create, validate, graph selection and filters, export, backup, summary and file re-import');

    await button('Import').click();
    const custom = '{"resources":[{"id":"research","name":"Synthetic resource","classification":"public","vendor":{"n":90071992547409933}}],"contexts":[{"id":"support"}]}';
    const dropped = await page.evaluateHandle(contents => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([contents], 'synthetic-custom.json', { type: 'application/json' }));
      return transfer;
    }, custom);
    await text('Drop a JSON file here').dispatchEvent('drop', { dataTransfer: dropped });
    await page.waitForFunction(() => document.querySelector('textarea')?.value.includes('research'));
    await button('Open configuration').click();
    await ready('synthetic-custom.json');
    await page.getByRole('combobox', { name: 'Entity type', exact: true }).selectOption('resources');
    await page.getByRole('button', { name: /Synthetic resource/ }).click();
    await page.getByLabel('Name', { exact: true }).fill('Edited resource');
    await button('Apply entity changes').click();
    await expectVisible(text('Edited resource'));
    await page.getByRole('button', { name: /^Changes/ }).click();
    await expectVisible(text('Edited resource'));
    await button('Raw JSON differences').click();
    await expectVisible(page.getByText('"name": "Edited resource"', { exact: false }).last());
    passed.push('Custom native upload, structured edit and side-by-side preview');

    let releaseCompare;
    const gate = new Promise(resolve => { releaseCompare = resolve; });
    const compareRoute = '**/api/workspace/compare?*';
    await page.route(compareRoute, async route => {
      await gate;
      await route.continue();
    });
    await button('Undo').click();
    await expectVisible(text('Comparing versions…'));
    assert(!await page.getByText('resources / research', { exact: true }).count(), 'Stale comparison stayed visible during refresh');
    releaseCompare();
    await expectVisible(text('The working configuration matches the original.'));
    await page.unroute(compareRoute);
    await button('Redo').click();
    await expectVisible(text('resources / research'));
    await button('Revert this change').click();
    await expectVisible(text('The working configuration matches the original.'));
    await button('Configuration').click();
    await page.getByRole('button', { name: /Synthetic resource/ }).click();
    await page.getByLabel('Name', { exact: true }).fill('Temporary resource');
    await button('Apply entity changes').click();
    await expectVisible(text('Temporary resource'));
    await button('Reset changes').click();
    await confirm();
    await expectVisible(text('Synthetic resource'));
    passed.push('Undo, redo, individual revert and reset');

    await button('Raw JSON').click();
    await page.getByLabel('Working JSON').fill('{"resources": [}');
    await button('Validate and apply JSON').click();
    await expectVisible(page.getByRole('alert'));
    await expectVisible(text('Unapplied JSON draft'));
    await page.getByLabel('Working JSON').fill(custom.replace('Synthetic resource', 'Raw edit'));
    await button('Validate and apply JSON').click();
    await expectVisible(text('Working version updated.'));
    await button('Structured editor').click();
    await expectVisible(text('Raw edit'));
    await button('Export and restore').click();
    assert((await exported('Export working JSON')).includes('90071992547409933'), 'Unsupported number changed precision');
    await upload('Backup file', 'synthetic-custom.backup.json', custom);
    await confirm();
    await expectVisible(text('Backup loaded as the working version.'));
    assert(JSON.parse(await exported('Export working JSON')).resources[0].name === 'Synthetic resource', 'Restore did not use the backup');
    passed.push('Invalid raw draft recovery, structured synchronization, lossless export and browser restore');

    await button('Import').click();
    await page.getByLabel('Configuration JSON').fill('{"permissions":{"allow": [}');
    await button('Open configuration').click();
    await expectVisible(page.getByRole('alert'));
    await button('← Back').click();
    await confirm();
    await ready('synthetic-custom.json');
    await button('Import').click();
    const settings = '{"permissions":{"allow":["Read"],"defaultMode":"default"},"env":{"SAMPLE":"untouched"}}';
    await upload('Configuration file', 'settings.json', settings);
    await button('Open configuration').click();
    await ready('settings.json');
    await page.getByText('Other settings · read-only').click();
    await expectVisible(page.getByText('"SAMPLE": "untouched"', { exact: false }));
    await button('Add rule').click();
    await page.getByLabel('Rule 2', { exact: true }).fill('Read(./notes/**)');
    await button('Apply permission changes').click();
    await expectVisible(text('Working version updated.'));
    await button('Graph').click();
    await expectVisible(page.getByText('This format has no capability graph.', { exact: false }));
    await button('Policy review').click();
    await ready('Unsupported');
    await button('Export and restore').click();
    const updated = JSON.parse(await exported('Export working JSON'));
    assert(updated.permissions.allow.length === 2 && updated.permissions.defaultMode === 'default', 'Claude permission data was not preserved');
    assert(updated.env.SAMPLE === 'untouched' && !updated.resources, 'Unrelated settings or previous workspace leaked');
    passed.push('Malformed import, previous-session recovery, Claude upload/edit/export and session isolation');

    const sizes = [[1920, 1080], [1440, 900], [1366, 768], [1024, 768], [768, 1024], [390, 844]];
    await button('Configuration').click();
    const viewports = [];
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      const dimensions = await page.evaluate(() => ({
        viewport: innerWidth,
        client: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
      }));
      assert(dimensions.viewport === width && dimensions.scroll === dimensions.client, 'Horizontal overflow at ' + width + 'px');
      viewports.push(width + 'x' + height);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await button('Explore examples').click();
    const scenario = page.getByRole('combobox', { name: 'Demo scenario' });
    await expectVisible(scenario);
    await expectVisible(page.getByText('Run check', { exact: true }));
    assert(await scenario.inputValue() === 'scenario-risky', 'Initial example did not load');
    await scenario.selectOption('scenario-safe');
    await expectVisible(page.getByText('Run check', { exact: true }));
    assert(await scenario.inputValue() === 'scenario-safe', 'Safe example did not load');
    await expectVisible(page.getByText('GraphGate examples', { exact: true }));
    await button('← Configuration workspace').click();
    await ready('settings.json');
    passed.push('Legacy example route and return to working document');
    assert(expected422.length === 3, 'Expected three intentional validation responses, received ' + expected422.length);
    const unexpected = failures.filter(message => !/ERR_ABORTED|NS_BINDING_ABORTED|cancelled/i.test(message));
    assert(unexpected.length === 0, 'Unexpected browser errors: ' + unexpected.join('; '));
    return { passed, viewports, expectedValidationResponses: expected422.length, unexpectedBrowserErrors: unexpected };
  } finally {
    page.off('pageerror', logError);
    page.off('console', logConsole);
    page.off('requestfailed', logRequest);
    page.off('response', logResponse);
  }
}
