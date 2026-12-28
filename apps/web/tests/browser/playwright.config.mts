import { defineConfig, devices } from '@playwright/test';
import { randomBytes } from 'node:crypto';

const baseURL = 'http://127.0.0.1:3400';
const socketURL = 'http://127.0.0.1:3401';
const JWT_SECRET = randomBytes(32).toString('hex');

export default defineConfig({
  testDir: '.',
  timeout: 90000,
  expect: { timeout: 15000 },
  workers: 4,
  globalTimeout: 180000,
  reporter: 'list',
  use: {
    baseURL,
    actionTimeout: 10000,
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      cwd: '../../../server',
      command: 'node --import tsx src/index.ts',
      stdout: 'pipe',
      url: socketURL + '/health',
      env: { PLAYER_DB: ':memory:', PORT: '3401', CORS_ORIGIN: baseURL, JWT_SECRET, NODE_ENV: 'production' },
    },
    {
      cwd: '../..',
      command: 'node node_modules/next/dist/bin/next build --webpack && node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3400',
      stdout: 'pipe',
      url: baseURL,
      env: { JWT_SECRET, NEXT_PUBLIC_SOCKET_URL: socketURL, NEXT_TELEMETRY_DISABLED: '1' },
      timeout: 120000,
    },
  ],
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL } },
    { name: 'pixel', use: { ...devices['Pixel 5'], channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL } },
    { name: 'iphone', use: { ...devices['iPhone 13'] } },
    { name: 'compact', use: { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } } },
  ],
});
