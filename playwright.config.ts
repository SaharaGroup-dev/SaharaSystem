import { defineConfig } from '@playwright/test';

const devApi = 'http://127.0.0.1:3101';
const devWeb = 'http://127.0.0.1:5101';
const built = 'http://127.0.0.1:3102';
const channel = process.env.ARA_BROWSER_CHANNEL;

export default defineConfig({
  testDir: './tests',
  workers: 1,
  webServer: [
    {
      command: 'pnpm --filter @ara/api dev',
      url: `${devApi}/api/health`,
      env: { API_PORT: '3101' },
    },
    {
      command: 'pnpm --filter @ara/web dev',
      url: `${devWeb}/api/health`,
      env: { API_PORT: '3101', WEB_PORT: '5101' },
    },
    {
      command: 'pnpm start',
      url: `${built}/api/health`,
      env: { API_PORT: '3102' },
    },
  ],
  projects: [
    { name: 'dev', use: { baseURL: devWeb, channel } },
    { name: 'build', use: { baseURL: built, channel } },
  ],
});
