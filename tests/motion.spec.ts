import { expect, test } from './sesi'

const easing = 'cubic-bezier(0.22, 1, 0.36, 1)'

test('D25 · sapaan, ambang gulir, gerak satu kali dan interupsi', async ({ page }) => {
  const hp = test.info().project.name === 'hp'
  await page.setViewportSize({ width: hp ? 390 : 1366, height: 480 })
  await page.addInitScript(() => {
    // Rekam animasi asli di browser agar pengujian tidak bergantung pada waktu screenshot.
    const seen = new WeakSet<Animation>()
    function record() {
      for (const animation of document.getAnimations()) {
        if (seen.has(animation)) continue
        seen.add(animation)
        const effect = animation.effect as KeyframeEffect
        const node = effect.target as HTMLElement
        const group = node?.closest<HTMLElement>('[data-entrance]')
        if (!group) continue
        const frame = effect.getKeyframes()[0]
        const { duration, delay, easing } = effect.getTiming()
        if (frame?.transform) {
          group.dataset.timing = JSON.stringify([duration, delay, easing, frame.transform])
          node.dataset.runs = String(Number(node.dataset.runs ?? 0) + 1)
        }
      }
      requestAnimationFrame(record)
    }
    requestAnimationFrame(record)
  })
  await page.goto('/demo/0/home')
  const offset = hp ? 'translateY(8px)' : 'translateY(12px)'
  const hero = page.locator('[data-entrance="hero"]')
  const first = page.locator('.reflection')
  await expect(hero).toHaveAttribute('data-timing', JSON.stringify([800, 0, easing, offset]))
  await expect(first).toHaveAttribute('data-timing', JSON.stringify([1000, 100, easing, offset]))
  await expect(first).toHaveCSS('opacity', '1')
  await expect(page.locator('nav, aside, footer').locator('[data-entrance]')).toHaveCount(0)
  const trend = page.locator('.card:has(.plot)')
  const position = async (ratio: number) =>
    trend.evaluate((el, amount) => {
      const rect = el.getBoundingClientRect()
      window.scrollBy(0, rect.top - innerHeight + rect.height * amount)
    }, ratio)
  await position(0.1)
  await expect(trend).toHaveAttribute('data-waiting', '')
  await expect(trend).toHaveCSS('opacity', '0')
  await position(0.2)
  await expect(trend).toHaveAttribute('data-timing', JSON.stringify([1000, 100, easing, offset]))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(trend).toHaveCSS('opacity', '1')
  await expect(page.locator('[data-waiting]')).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await position(0)
  await position(1)
  await expect(trend).toHaveAttribute('data-runs', '1')
  // Tautan langsung harus dimulai di atas walau Beranda sudah digulir.
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  await page.goto('/demo/0/detail/0')
  const photo = page.locator('.product-photo')
  await expect(photo).toBeInViewport({ ratio: 0.15 })
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  await expect(photo).toHaveAttribute('data-timing', JSON.stringify([1000, 100, easing, 'scale(0.98)']))
  await expect(photo).toHaveCSS('transform', 'none')
})

test('D25 · kelompok tinggi, fokus keyboard, cetak dan gerakan dikurangi', async ({ page }) => {
  await page.goto('/demo/0/home')
  const chart = page.locator('.card:has(.plot)')
  await chart.getByRole('button', { name: 'Pesanan', exact: true }).focus()
  await expect(chart).toHaveCSS('opacity', '1')
  await expect(chart).toHaveCSS('transform', 'none')
  await page.evaluate(() => dispatchEvent(new Event('beforeprint')))
  await expect(page.locator('[data-waiting]')).toHaveCount(0)
  // Katalog berisi tiga produk sejak D32, jadi layarnya dipendekkan supaya daftar tetap lebih tinggi.
  await page.setViewportSize({ width: 360, height: 240 })
  await page.goto('/demo/0/products?tab=0')
  const list = page.locator('.product-collection')
  expect(await list.evaluate((el) => el.clientHeight > innerHeight)).toBe(true)
  await expect(list).toHaveCSS('opacity', '1')
  await expect(list.locator('button[data-entrance]')).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/demo/0/home')
  await expect(page.locator('h1')).toBeVisible()
  await expect(page.locator('[data-waiting]')).toHaveCount(0)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await page.locator('.reflection').hover()
  await expect(page.locator('.reflection')).toHaveCSS('scale', 'none')
})

test('D25 · umpan balik saat ditekan dan saat penunjuk pergi', async ({ page }) => {
  await page.goto('/demo/0/home')
  const reflection = page.locator('.reflection')
  await expect(reflection).toHaveCSS('opacity', '1')
  if (test.info().project.name === 'desktop') {
    await reflection.hover()
    // D31: bidang klik diam saat disorot, bayangan yang menjawab.
    await expect(reflection).toHaveCSS('scale', 'none')
    await expect(reflection).not.toHaveCSS('box-shadow', 'none')
    await page.mouse.down()
    await expect(reflection).toHaveAttribute('data-press', /down/)
    await expect.poll(() => reflection.evaluate((el) => Number(getComputedStyle(el).scale))).toBeLessThan(1)
    await page.mouse.move(1, 1)
    await page.mouse.up()
    await expect(reflection).toHaveCSS('scale', 'none')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByRole('button', { name: 'Mode HP' }).click()
  } else {
    await reflection.tap()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
  }
  await expect(page.locator('nav')).toBeVisible()
  await expect(page.locator('main h1')).toBeVisible()
  await expect(page.locator('.desktop-latest')).toBeHidden()
  await expect(page.locator('.desktop-latest [data-waiting]')).toHaveCount(0)
})

test('D25 · warna peringatan stok tetap terbaca setelah animasi dan ganti tema', async ({ page }) => {
  // Stok SEVRA di cabang di bawah batas. Stok pusat semuanya cukup sejak D32.
  await page.addInitScript(() => (sessionStorage.persona = '1'))
  await page.goto('/demo/1/inventory?tab=0')
  const low = page.locator('.stock-item .tag.warn').first()
  await expect(low).toContainText('Menipis')
  await expect(low).toHaveCSS('color', 'rgb(163, 76, 19)')
  if (test.info().project.name === 'hp') {
    await page.getByRole('button', { name: 'Menu profil' }).click()
    await page.getByRole('switch', { name: 'Ganti tema' }).click()
  } else {
    await page.getByRole('button', { name: 'Ganti tema' }).click()
  }
  await expect(low).toHaveCSS('color', 'rgb(255, 184, 136)')
})
