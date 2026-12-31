import { defineConfig, devices } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const python = process.env.GRAPHGATE_PYTHON ?? 'python';
const port = 8765;
const baseURL = 'http://127.0.0.1:' + port;

export default defineConfig({
  testDir: './tests/browser',
  outputDir: join(tmpdir(), 'graphgate-playwright-' + process.pid),
  timeout: 90_000,
  workers: 2,
  use: { baseURL, trace: 'retain-on-failure', acceptDownloads: true, actionTimeout: 10_000, navigationTimeout: 20_000 },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
  webServer: {
    command: '"' + python + '" -m backend.app.cli serve --port ' + port,
    cwd: root,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
