import { defineConfig } from '@playwright/test'
const built = process.env.WEB_BUILD === '1'
const port = Number(process.env.E2E_PORT ?? (built ? 5102 : 5101))
const url = 'http://127.0.0.1:' + port
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: url,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    trace: 'off',
    screenshot: 'only-on-failure',
    launchOptions: { channel: process.env.ARA_BROWSER_CHANNEL },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'hp', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    command:
      'pnpm --filter @ara/web ' +
      (built ? 'preview --host 127.0.0.1 --strictPort' : 'dev --mode e2e') +
      ' --port ' +
      port,
    url,
    reuseExistingServer: false,
    timeout: 90000,
  },
})
