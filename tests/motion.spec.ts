import { expect, test, buka } from './sesi'

test('D33 · skeleton saat membuka halaman, isi langsung bisa diklik, tab dan Kembali cukup memudar', async ({ page }) => {
  await buka(page, 0, 'home')
  await expect(page.locator('main h1')).toContainText('Assalamu')
  // Catat setiap kerangka yang muncul, supaya uji tidak bergantung pada waktu tangkapan layar.
  await page.evaluate(() => {
    const w = window as unknown as { kerangka: number[] }
    w.kerangka = []
    new MutationObserver((list) => {
      for (const x of list)
        for (const n of x.addedNodes)
          if (n instanceof HTMLElement && n.className === 'skeleton') w.kerangka.push(n.childElementCount)
    }).observe(document.body, { childList: true })
  })
  const count = () => page.evaluate(() => (window as unknown as { kerangka: number[] }).kerangka)
  await page.locator('.d20-pins').getByRole('button', { name: 'Produk', exact: true }).or(
    page.locator('aside').getByRole('button', { name: 'Produk', exact: true }),
  ).filter({ visible: true }).first().click()
  await expect.poll(async () => (await count()).length).toBe(1)
  expect((await count())[0]).toBeGreaterThan(3)
  // Kerangka tidak menghalangi klik dan pergi sendiri.
  expect(await page.evaluate(() => {
    const x = document.querySelector('.skeleton')
    return !x || getComputedStyle(x).pointerEvents === 'none'
  })).toBe(true)
  await expect(page.locator('.skeleton')).toHaveCount(0)
  await page.goBack()
  await expect(page.locator('main h1')).toContainText('Assalamu')
  expect((await count()).length).toBe(1)
  // Gerakan dikurangi: tanpa kerangka dan tanpa animasi.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goForward()
  await expect(page.locator('main h1')).toHaveText(/Produk|Daftar produk/)
  expect((await count()).length).toBe(1)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test('D33 · halaman panjang menawarkan jalan ke atas dan menu aktif yang diklik lagi juga ke atas', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 480 })
  await buka(page, 1, 'home')
  const top = page.getByRole('button', { name: 'Ke atas' })
  const y = () => page.evaluate(() => scrollY)
  await top.scrollIntoViewIfNeeded()
  expect(await y()).toBeGreaterThan(200)
  await top.click()
  await expect.poll(y).toBe(0)
  await page.evaluate(() => scrollTo(0, 300))
  await page.locator('nav').getByRole('button', { name: 'Beranda' }).click()
  await expect.poll(y).toBe(0)
  await expect(page).toHaveURL('/app/home')
})

test('D33 · tombol Kembali ada di halaman tanpa baris menu, untuk semua peran', async ({ page }) => {
  const back = page.getByRole('button', { name: 'Kembali', exact: true })
  for (const [who, path, parent] of [
    [0, 'member/3', /members/],
    [0, 'order/1108', /orders/],
    [1, 'stock/0', /inventory/],
    [2, 'security', /account/],
    [3, 'security', /account/],
    [5, 'bank', /account/],
    [6, 'addresses', /account/],
  ] as const) {
    await buka(page, who, path)
    await back.click()
    await expect(page).toHaveURL(parent)
  }
})

test('D25 · umpan balik saat ditekan dan saat penunjuk pergi', async ({ page }) => {
  await buka(page, 0, 'home')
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
    await page.setViewportSize({ width: 390, height: 844 })
  } else {
    await reflection.tap()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
  }
  await expect(page.locator('nav')).toBeVisible()
  await expect(page.locator('main h1')).toBeVisible()
  await expect(page.locator('.desktop-latest')).toBeHidden()
})

test('D25 · warna peringatan stok tetap terbaca setelah animasi dan ganti tema', async ({ page }) => {
  // Stok SEVRA di cabang di bawah batas. Stok pusat semuanya cukup sejak D32.
  await buka(page, 1, 'inventory?tab=0')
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
