import fs from 'node:fs';
import { defineConfig } from '@playwright/test';

const chromePath = '/usr/bin/google-chrome';
const hasSystemChrome = fs.existsSync(chromePath);

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  fullyParallel: false,
  timeout: 60000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    permissions: ['clipboard-read', 'clipboard-write'],
    headless: true,
    launchOptions: hasSystemChrome
      ? {
          executablePath: chromePath,
          args: ['--no-sandbox', '--disable-dev-shm-usage'],
        }
      : undefined,
  },
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});
