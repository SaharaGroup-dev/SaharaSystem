import { expect, test, type Page, buka } from './sesi'

async function become(page: Page, id: number, path: string) {
  await buka(page, id, path)
}
/** Catat fase tekan dan klik tanpa menjalankan aksi tombol, supaya halaman tidak berpindah. */
async function watch(page: Page) {
  await page.evaluate(() => {
    const log = ((window as unknown as { log: object }).log = { clicks: 0, downs: 0, held: 0 })
    let since = 0
    new MutationObserver((list) => {
      for (const { target } of list) {
        const phase = (target as HTMLElement).dataset.press ?? ''
        if (phase.startsWith('down')) {
          log.downs++
          since = performance.now()
        } else if (phase.startsWith('up')) log.held = performance.now() - since
      }
    }).observe(document.body, { subtree: true, attributeFilter: ['data-press'] })
    document.addEventListener(
      'click',
      (event) => {
        if ((event.target as Element).closest('button')) log.clicks++
        event.stopImmediatePropagation()
        event.preventDefault()
      },
      true,
    )
  })
  return () =>
    page.evaluate(() => (window as unknown as { log: { clicks: number; downs: number; held: number } }).log)
}

test('D31 · tombol terasa ditekan, kembali utuh, dan bidang klik diam saat disorot', async ({ page }) => {
  test.skip(test.info().project.name === 'hp', 'Sorot hanya berlaku untuk mouse.')
  await become(page, 1, 'pos')
  await watch(page)
  const button = page.locator('.pos-grid button:not(:disabled)').first()
  await expect(button).toBeVisible()
  await page.waitForTimeout(1300)
  const box = (await button.boundingBox())!
  await button.hover()
  await expect(button).not.toHaveCSS('box-shadow', 'none')
  expect(await button.boundingBox()).toEqual(box)
  await page.mouse.down()
  await expect(button).toHaveAttribute('data-press', 'down')
  await expect.poll(async () => (await button.boundingBox())!.width).toBeLessThan(box.width - 4)
  // Tidak ada bentuk tambahan yang tumbuh di atas tombol.
  expect(await button.evaluate((el) => getComputedStyle(el, '::after').content)).toBe('none')
  await page.mouse.up()
  await expect(button).not.toHaveAttribute('data-press', /.*/)
  await expect(button).toHaveCSS('scale', 'none')
  expect(await button.boundingBox()).toEqual(box)
  expect(await button.getAttribute('style')).toBeFalsy()
})

test('D31 · klik di pinggir tombol tidak pernah hilang', async ({ page }) => {
  test.skip(test.info().project.name === 'hp', 'Titik klik tepat memakai mouse.')
  await buka(page, 0, 'home')
  await page.waitForTimeout(1300)
  const log = await watch(page)
  const points = await page.locator('header button, .attention button, .d20-grid button').evaluateAll((all) =>
    all.flatMap((el) => {
      const { left, top, right, bottom } = el.getBoundingClientRect()
      const middle = (top + bottom) / 2
      return [
        [left + 1, middle],
        [right - 1, middle],
        [(left + right) / 2, top + 1],
        [(left + right) / 2, bottom - 1],
      ].filter(([x, y]) => document.elementFromPoint(x!, y!)?.closest('button') === el)
    }),
  )
  expect(points.length).toBeGreaterThan(35)
  for (const [x, y] of points) {
    await page.mouse.move(x!, y!)
    await page.mouse.down()
    await page.waitForTimeout(25)
    await page.mouse.up()
    // Titik berikutnya ada di sisi lain, jadi tunggu tombol kembali utuh.
    await page.waitForTimeout(260)
  }
  expect((await log()).clicks).toBe(points.length)
})

test('D31 · ketukan cepat di HP terlihat, guliran tidak menyalakan tombol', async ({ page }) => {
  test.skip(test.info().project.name !== 'hp', 'Alur sentuh.')
  await become(page, 3, 'catalog')
  const button = page.locator('main button:visible').first()
  await expect(button).toBeVisible()
  await page.waitForTimeout(1300)
  const log = await watch(page)
  await button.tap()
  await expect.poll(async () => (await log()).held).toBeGreaterThan(100)
  expect((await log()).clicks).toBe(1)
  const before = (await log()).downs
  const touch = await page.context().newCDPSession(page)
  const point = (y: number) => [{ x: 195, y }]
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(620) })
  for (let y = 600; y > 300; y -= 30)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(y) })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  expect((await log()).downs).toBe(before)
})

test('D31 · papan ketik mendapat umpan balik dan pengurangan gerak dihormati', async ({ page }) => {
  await buka(page, 0, 'home')
  await page.waitForTimeout(1300)
  const log = await watch(page)
  const button = page.locator('.attention button').first()
  await button.focus()
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await log()).downs).toBe(1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.keyboard.press('Enter')
  await expect(button).toHaveAttribute('data-press', 'down')
  await expect(button).toHaveCSS('scale', 'none')
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().map((a) => (a as CSSAnimation).animationName ?? a.constructor.name)))
    .toEqual([])
})

test('D31 · warna teks utama tetap terbaca di tema terang dan gelap', async ({ page }) => {
  await buka(page, 0, 'home')
  await expect(page.locator('main h1')).toHaveCSS('color', 'rgb(43, 26, 18)')
  await page.evaluate(() => localStorage.setItem('saharaNight', '1'))
  await page.reload()
  await expect(page.locator('body')).toHaveClass(/night/)
  await expect(page.locator('main h1')).toHaveCSS('color', 'rgb(247, 236, 220)')
})

test('D31 · desktop tanpa Semua Menu, akun pusat tanpa nama orang', async ({ page }) => {
  const mobile = test.info().project.name === 'hp'
  for (const id of [0, 1, 5]) {
    await become(page, id, 'home')
    await expect(page.locator('main h1')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Semua Menu' })).toHaveCount(mobile ? 1 : 0)
  }
  await become(page, 0, 'home')
  await expect(page.locator('main h1')).toHaveText(/, Admin!$/)
  if (!mobile) return
  await page.getByRole('button', { name: 'Menu profil' }).click()
  await expect(page.locator('#profile-short strong')).toHaveText('Admin')
})

test('D31 · Pesanan di HP hanya dua baris kendali, cari dan filter tetap bekerja', async ({ page }) => {
  test.skip(test.info().project.name !== 'hp', 'Susunan khusus HP.')
  await become(page, 1, 'incoming')
  const head = page.locator('.list-head')
  await expect(head).toBeVisible()
  expect((await head.boundingBox())!.height).toBeLessThan(112)
  const rows = page.locator('.order-card')
  const all = await rows.count()
  expect(all).toBeGreaterThan(1)
  await page.getByRole('button', { name: 'Cari pesanan' }).click()
  await page.getByRole('searchbox', { name: 'Cari pesanan' }).fill('Dimas')
  await expect(rows).toHaveCount(1)
  await page.getByRole('button', { name: 'Tutup pencarian' }).click()
  await expect(rows).toHaveCount(all)
  await page.getByRole('button', { name: 'Filter', exact: true }).click()
  await page.getByLabel('Status').selectOption('Verifikasi')
  await page.getByRole('button', { name: 'Terapkan' }).click()
  await expect(rows).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Filter aktif' })).toBeVisible()
})

test('D31 · kalender, galat isian, dan kotak unggah memakai tampilan portal', async ({ page }) => {
  await become(page, 0, 'promo')
  await page.getByRole('button', { name: 'Buat promo' }).click()
  const sheet = page.getByRole('dialog', { name: 'Buat promo' })
  await sheet.getByRole('button', { name: 'Simpan promo' }).click()
  await expect(sheet.getByText('Wajib diisi.')).toBeVisible()
  await expect(sheet.getByLabel('Kode')).toBeFocused()
  await sheet.getByLabel('Kode').fill('UJI31')
  // Catatan mengikuti penerimanya. Pelanggan dan Agen Independen tidak pernah membeli dari cabang.
  const role = sheet.getByLabel('Penerima'),
    note = sheet.locator('.promo-note')
  await role.selectOption({ label: 'Leader' })
  await expect(note).toContainText('Kepala Cabang mendapat voucher')
  await role.selectOption({ label: 'Pelanggan' })
  await expect(note).toContainText('Tidak ada voucher')
  await role.selectOption({ label: 'Kepala Cabang' })
  await expect(note).toHaveCount(0)
  await expect(sheet.getByText('Wajib diisi.')).toHaveCount(0)
  // Papan ketik saja: buka, pindah tujuh hari, pilih.
  const end = sheet.getByLabel('Berakhir')
  await end.focus()
  await page.keyboard.press('Enter')
  const calendar = page.getByRole('dialog', { name: 'Pilih tanggal' })
  await expect(calendar).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(calendar).toBeHidden()
  await expect(sheet).toBeVisible()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  const next = new Date(Date.now() + 25200000 + 7 * 86400000).toISOString().slice(0, 10)
  await expect(end).toHaveValue(next)
  await become(page, 0, 'product/new')
  const file = page.getByLabel('Foto produk')
  await file.setInputFiles('apps/web/public/aset/tanpa-foto.webp')
  await expect(page.locator('.file-box')).toContainText('tanpa-foto.webp')
  await page.getByRole('button', { name: 'Hapus tanpa-foto.webp' }).click()
  await expect(page.locator('.file-box')).toContainText('Pilih foto')
  expect(await file.evaluate((el: HTMLInputElement) => el.files!.length)).toBe(0)
})

test('D31 · lembar menutup halus dan halaman langsung bisa dipakai', async ({ page }) => {
  await become(page, 1, 'orders')
  const filter = page.getByRole('button', { name: 'Filter', exact: true })
  await filter.click()
  const sheet = page.getByRole('dialog', { name: 'Filter pesanan' })
  await expect(sheet).toBeVisible()
  const ghost = page.evaluate(
    () =>
      new Promise<boolean>((done) => {
        const seen = new MutationObserver(() => {
          const node = document.querySelector<HTMLElement>('.leaving')
          if (!node) return
          seen.disconnect()
          done(node.inert && node.getAttribute('aria-hidden') === 'true' && !node.querySelector('[id]'))
        })
        seen.observe(document.body, { subtree: true, childList: true })
      }),
  )
  await sheet.getByRole('button', { name: 'Tutup' }).click()
  expect(await ghost).toBe(true)
  await expect(filter).toBeFocused()
  await expect(page.locator('.leaving')).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await filter.click()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog.leaving')).toHaveCount(0)
})
