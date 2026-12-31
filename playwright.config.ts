import { defineConfig } from '@playwright/test'
// Uji berjalan pada hasil build dan database sendiri. Jalankan `pnpm build` lebih dulu.
const port = Number(process.env.E2E_PORT ?? 5101)
const url = 'http://127.0.0.1:' + port
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  outputDir: './test-results/' + port,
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
    command: 'node tests/server.mjs ' + port,
    url,
    reuseExistingServer: false,
    timeout: 120000,
    stdout: 'ignore',
  },
})
