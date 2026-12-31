import { test, expect, type Page } from './sesi'

const byName = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const title = (page: Page) => page.locator('main h1')

test('D24 · induk HP dan sidebar desktop tidak menggandakan tujuan', async ({ page }) => {
  const mobile = test.info().project.name === 'hp'
  await page.goto('/demo/0/all')
  const all = page.locator('.d20-all')
  await all.getByRole('button', { name: 'Mitra', exact: true }).click()
  const hub = page.locator('.module-home')
  if (mobile) {
    await expect(title(page)).toHaveText('Mitra')
    await expect(page.locator('.module-stats dd')).toHaveText(['55', '6', '4'])
    await expect(hub.locator('button')).toHaveText([
      'Semua Mitra',
      'Cabang',
      'Pengajuan Masuk',
      'Kelola akun',
      'Paket mitra',
    ])
    await byName(page, 'Semua Mitra').click()
  } else {
    await expect(page.locator('aside .sub')).toHaveText([
      'Semua Mitra',
      'Cabang',
      'Pengajuan Masuk',
      'Kelola akun',
      'Paket mitra',
    ])
  }
  await expect(title(page)).toHaveText('Semua Mitra')
  await expect(hub).toHaveCount(0)
  await expect(page.locator('.member-navigator')).toHaveCount(0)
  // Sejak D28 halaman terbuka sebagai struktur. Saringan peran hanya ada di tampilan Daftar.
  await expect(page.getByLabel('Tampilan mitra')).toBeVisible()
  if (mobile) {
    await byName(page, 'Kembali').click()
    await expect(hub).toBeVisible()
    await byName(page, 'Kembali').click()
    await expect(all).toBeVisible()
  }
})

test('D24 · riwayat siaran dan jurnal dapat dicari tanpa menambah ikon', async ({ page }) => {
  await page.goto('/demo/0/all')
  const q = page.locator('#admin-find')
  const menu = page.locator('.d20-all')
  await expect(menu).not.toContainText('Riwayat siaran')
  for (const [key, path] of [
    ['riwayat komunikasi', 'communication?tab=1'],
    ['jurnal', 'journal'],
    ['riwayat aktivitas', 'activity?tab=1'],
    ['audit', 'activity?tab=2'],
    ['stok keluar', 'inventory?tab=5'],
    ['siaran baru', 'communication?compose=1'],
    ['catat biaya', 'cost'],
  ] as const) {
    await q.fill(key)
    await menu.locator('.menu-results button').first().press('Enter')
    await expect(page).toHaveURL('/demo/0/' + path)
    if (test.info().project.name === 'hp') await byName(page, 'Kembali').click()
    else await page.goBack()
    await expect(q).toHaveValue(key)
  }
})

test('D24 · mutasi dan pengadaan memakai aksi serta status setempat', async ({ page }) => {
  const mobile = test.info().project.name === 'hp'
  await page.goto('/demo/0/inventory')
  await byName(page, 'Mutasi stok').click()
  await expect(page.locator('main .module-home')).toHaveCount(0)
  await byName(page, 'Catat keluar').click()
  await expect(page).toHaveURL('/demo/0/inventory?tab=5')
  await page.goBack()
  await byName(page, 'Catat masuk').click()
  await expect(page).toHaveURL('/demo/0/inventory?tab=4')
  await page.goto('/demo/0/suppliers')
  await byName(page, 'Pembelian').click()
  await byName(page, 'Selesai').click()
  await expect(page).toHaveURL('/demo/0/suppliers?tab=4')
  await page.reload()
  await expect(byName(page, 'Selesai')).toHaveAttribute('aria-pressed', 'true')
  await byName(page, 'Aktif').click()
  await expect(page.locator('main')).toContainText('PO #1')
  await byName(page, 'Buat PO').click()
  await expect(byName(page, 'Tambah SEVRA')).toBeVisible()
  if (mobile) await expect(page.locator('.module-home')).toHaveCount(0)
  else
    await expect(page.locator('aside .sub')).toHaveText(['Daftar Supplier', 'Penawaran Masuk', 'Pembelian'])
})

test('D24 · ringkasan dan pengeluaran memakai periode yang sama', async ({ page }) => {
  const mobile = test.info().project.name === 'hp'
  await page.goto('/demo/0/finance')
  await expect(title(page)).toHaveText('Keuangan')
  await expect(page.locator('.module-home button')).toHaveCount(mobile ? 5 : 0)
  if (!mobile)
    await expect(page.locator('aside .sub')).toHaveText([
      'Ringkasan',
      'Cek mutasi bank',
      'Tagihan supplier',
      'Voucher restok',
      'Pengeluaran',
      'Jurnal',
    ])
  await page.locator('.finance-period summary').click()
  await page.getByLabel('Periode', { exact: true }).fill('2001-11')
  await page.locator('.finance-period summary').click()
  await byName(page, 'Pengeluaran').click()
  await expect(title(page)).toHaveText('Pengeluaran')
  await expect(page.locator('.finance-period summary')).toContainText('November 2001')
  await page.goBack()
  await expect(page.locator('.finance-period summary')).toContainText('November 2001')
  await byName(page, 'Catat biaya').click()
  await page.getByLabel('Keterangan').fill('Biaya uji D24')
  await page.getByLabel('Nominal').fill('5000')
  await byName(page, 'Simpan biaya').click()
  await expect(page.locator('main')).toContainText('Biaya uji D24')
  await page.locator('.finance-period summary').click()
  await byName(page, 'Semua periode').click()
  await expect(page.locator('.finance-period summary')).toHaveText('Semua periode')
})
