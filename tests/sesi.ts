import { test as base } from '@playwright/test'
export { expect, type Page } from '@playwright/test'

/**
 * Sejak D32 portal tidak lagi masuk otomatis sebagai Admin.
 * Uji yang memulai dari pekerjaan Admin memakai sesi ini. Uji login dan web utama memakai test bawaan.
 */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript(() => {
      sessionStorage.persona ??= '0'
    })
    await use(context)
  },
})
