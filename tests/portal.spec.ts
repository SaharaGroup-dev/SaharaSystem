import { openCart, placeOrder, submitOrder, toPromo, toReview } from './belanja'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test, expect, type Page } from './sesi'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first()
async function adminBack(page: Page) {
  const back = button(page, 'Kembali')
  if (await back.isVisible()) await back.click()
  else await page.goBack()
}
async function changeTheme(page: Page) {
  const profile = button(page, 'Menu profil')
  if (await profile.isVisible()) {
    await profile.click()
    await page.getByRole('switch', { name: 'Ganti tema' }).click()
    await page.keyboard.press('Escape')
  } else await button(page, 'Ganti tema').click()
}
// D29: di HP, Tema dan Ganti peran berada di menu profil untuk semua peran.
async function openRoles(page: Page) {
  const profile = button(page, 'Menu profil')
  if (await profile.isVisible()) await profile.click()
  await button(page, 'Ganti peran').click()
}
async function choose(page: Page, name: string) {
  await openRoles(page)
  await page
    .getByRole('dialog')
    .getByRole('button', { name: new RegExp(name) })
    .click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
const sandi = 'pasar pagi kota solo'
/** D29: buka tautan dari kotak email simulasi, buat sandi, lalu masuk dengan sandi itu. */
async function openMail(page: Page, email: string) {
  await page.getByText(/^Kotak email simulasi/).click()
  await page.getByRole('button', { name: new RegExp(email) }).click()
  await page.getByLabel('Kata sandi baru', { exact: true }).fill(sandi)
  await page.getByLabel('Ulangi kata sandi baru', { exact: true }).fill(sandi)
  await button(page, 'Simpan kata sandi').click()
  await expect(page.locator('h1')).toHaveText('Selamat datang')
  await page.getByLabel('Kata sandi', { exact: true }).fill(sandi)
  await button(page, 'Masuk').click()
}
const incidents = new WeakMap<Page, string[]>()
test.afterEach(({ page }) => {
  expect(incidents.get(page)).toEqual([])
})
test.beforeEach(async ({ page }) => {
  const blocked: string[] = []
  page.on('request', (r) => {
    const url = new URL(r.url())
    if (
      /^https?:/.test(url.protocol) &&
      (url.origin !== new URL(test.info().project.use.baseURL!).origin || url.pathname.startsWith('/api'))
    )
      blocked.push(url.origin + url.pathname)
  })
  page.on('pageerror', (err) => blocked.push(err.name))
  incidents.set(page, blocked)
  await page.goto('/demo/0/home')
  await expect(page.getByRole('heading', { name: /Admin/ })).toBeVisible()
})
test('U31 U36 U41 U51 U54 U55 · akses semua peran dan isolasi navigasi', async ({ page }) => {
  await changeTheme(page)
  await expect(page.locator('body')).toHaveClass(/night/)
  await page.keyboard.press('Control+k')
  await expect(page.getByRole('searchbox')).toBeFocused()
  await page.getByRole('searchbox').fill('Pengajuan')
  await expect(page.locator('.d20-grid').first()).toContainText('Pengajuan')
  await adminBack(page)
  const phone = test.info().project.name === 'hp'
  const trigger = button(page, phone ? 'Menu profil' : 'Ganti peran')
  if (phone) {
    await trigger.tap()
    await button(page, 'Ganti peran').tap()
  } else {
    await trigger.focus()
    await page.keyboard.press('Enter')
  }
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  for (const name of [
    'Kepala Cabang',
    'Leader',
    'Agen Terafiliasi',
    'Agen Independen',
    'Supplier',
    'Pelanggan',
    'Admin Pusat',
  ]) {
    await choose(page, name)
    await expect(page.locator('h1')).toBeVisible()
    expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1)).toBeTruthy()
    if (name === 'Leader') {
      await page.goto('/demo/2/voucher')
      await expect(page.getByText(/Akses ditolak. Pilih/)).toBeVisible()
      await page.goBack()
    }
  }
  await page.getByRole('button', { name: /^4 Pengajuan mitra/ }).click()
  await expect(page).toHaveURL(/members\?tab=5/)
  await expect(page.getByText('Rina Sari')).toBeVisible()
  await choose(page, 'Supplier')
  await page.goBack()
  await expect(page.getByText('Rina Sari')).toHaveCount(0)
})
test('U09 U53 · checkout kemudian verifikasi oleh penjual yang benar', async ({ page }) => {
  await choose(page, 'Agen Terafiliasi')
  await button(page, 'Katalog').click()
  await button(page, 'Tambah').click()
  await page.reload()
  await openCart(page)
  await button(page, 'Checkout').click()
  await button(page, 'Ambil sendiri').click()
  await placeOrder(page)
  await expect(page.getByText('Tinjau pesanan', { exact: true })).toBeVisible()
  const order = (await page.locator('h2').first().innerText()).match(/#\d+/)![0]
  await choose(page, 'Kepala Cabang')
  await page
    .getByRole('button', { name: /Pesanan Masuk/ })
    .first()
    .click()
  await page
    .getByRole('button', { name: new RegExp(order) })
    .first()
    .click()
  await button(page, 'Terbitkan invoice').click()
  await page.getByRole('dialog').getByText('Terbitkan invoice', { exact: true }).last().click()
  await expect(page.getByText('Menunggu pembayaran', { exact: true })).toBeVisible()
  await choose(page, 'Agen Terafiliasi')
  await page
    .getByRole('button', { name: new RegExp(order) })
    .first()
    .click()
  await button(page, 'Kirim bukti').click()
  await page.locator('input[type=file]').setInputFiles({
    name: 'tes.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 simulasi'),
  })
  await page.getByRole('dialog').getByRole('button', { name: 'Kirim bukti' }).click()
  await expect(page.getByText('Verifikasi', { exact: true })).toBeVisible()
  await choose(page, 'Kepala Cabang')
  await page
    .getByRole('button', { name: /Pesanan Masuk/ })
    .first()
    .click()
  await page
    .getByRole('button', { name: new RegExp(order) })
    .first()
    .click()
  await button(page, 'Verifikasi transfer').click()
  await page.getByLabel('Referensi mutasi').fill('SINTETIS-1')
  await page.getByRole('dialog').getByRole('button', { name: 'Verifikasi transfer' }).click()
  await expect(page.getByText('Lunas', { exact: true })).toBeVisible()
  await expect(page.locator('.print-question')).toContainText('Mau cetak invoice atau struk?')
  await button(page, 'Cetak Invoice').click()
  await expect(button(page, 'Cetak biasa')).toBeVisible()
  await expect(button(page, 'Cetak thermal')).toHaveCount(0)
})
async function payPOS(page: Page) {
  await expect(page.locator('.pos-layout')).toBeVisible()
  const tray = page.getByRole('button', { name: /Lihat Keranjang/ })
  if (await tray.isVisible()) await tray.click()
  await button(page, 'Bayar').click()
}
async function finishPOS(page: Page) {
  await page.getByRole('button', { name: /^Terima Rp.* dan serahkan$/ }).click()
}
test('U56 U62 · POS tunai dan struk', async ({ page }) => {
  if (test.info().project.name === 'hp') await button(page, 'Cepat').tap()
  await button(page, 'POS').click()
  await button(page, 'Tambah MATARA').click()
  await payPOS(page)
  await page.getByRole('radio', { name: /QRIS/ }).click()
  await expect(page.getByRole('button', { name: /^Tampilkan QRIS/ })).toBeDisabled()
  await page.getByRole('radio', { name: 'Tunai' }).click()
  await page.getByRole('textbox', { name: 'Uang diterima' }).fill('409000')
  await finishPOS(page)
  await expect(page.getByText('Rp10.000', { exact: true })).toBeVisible()
  await expect(button(page, 'Buat Invoice')).toHaveCount(0)
  await button(page, 'Buat Struk').click()
  await expect(page.locator('.paper.slip')).toContainText('LUNAS')
  await button(page, 'Cetak').click()
  await expect(button(page, 'Cetak thermal')).toBeVisible()
})
test('U03 U36 · pelanggan dan sesi privat', async ({ page }) => {
  await choose(page, 'Pelanggan')
  await button(page, 'Tambah').click()
  await choose(page, 'Agen Independen')
  await button(page, 'Katalog').click()
  await expect(page.locator('.product').first()).toBeVisible()
  await expect(page.locator('.tray')).toHaveCount(0)
  await choose(page, 'Pelanggan')
  await expect(page.locator('.tray')).toContainText('Keranjang · 1')
  await choose(page, 'Halaman login')
  await button(page, 'Daftar pelanggan').click()
  await page.getByLabel('Nama lengkap').fill('Uji')
  await page.getByLabel('Nomor HP').fill('081200101001')
  await page.getByLabel('Email', { exact: true }).fill('baru@example.invalid')
  await page.getByLabel('Kata sandi', { exact: true }).fill(sandi)
  await button(page, 'Daftar').click()
  await expect(page.locator('.product').first()).toBeVisible()
  await expect(page.locator('.tray')).toHaveCount(0)
})
test('U22 U24 · penawaran pasokan tampil di pusat', async ({ page }) => {
  await choose(page, 'Supplier')
  await button(page, 'Ajukan Penawaran').click()
  await page.getByLabel('Jumlah').fill('20')
  await page.getByLabel('Catatan').fill('Pengujian PO')
  await button(page, 'Kirim penawaran').click()
  await choose(page, 'Admin Pusat')
  await page.goto('/demo/0/all')
  await page.locator('.d20-all').getByText('Supplier', { exact: true }).click()
  await button(page, 'Penawaran Masuk').click()
  await page
    .getByRole('button', { name: /SEVRA/ })
    .first()
    .click()
  await expect(page.getByText('Pengujian PO')).toBeVisible()
  await button(page, 'Terima dan buat PO').click()
  await expect(page.locator('.po-page')).toContainText('0 dari 20 diterima')
})

test('U38 U39 · dokumen PDF dan lembar kerja lokal', async ({ page }) => {
  await page.goto('/demo/0/order/1108')
  await expect(page.locator('main h1')).toBeVisible()
  await expect(button(page, 'Buat Struk')).toHaveCount(0)
  await expect(button(page, 'Buat Invoice')).toHaveCount(0)
  await page.goto('/demo/0/order/1102')
  await button(page, 'Buat Invoice').click()
  const pdf = page.waitForEvent('download', { timeout: 15000 })
  await button(page, 'Unduh Invoice').click()
  expect((await pdf).suggestedFilename()).toBe('Invoice-1102-v1.pdf')
  await page.goto('/demo/0/finance')
  await page.getByText('Rincian dan ekspor', { exact: true }).click()
  const spreadsheet = page.waitForEvent('download', { timeout: 15000 })
  await button(page, 'Ekspor Excel').click()
  expect((await spreadsheet).suggestedFilename()).toBe('Keuangan.xlsx')
})
test('U31 U41 · navigasi kembali dan filter per akun', async ({ page }) => {
  await choose(page, 'Agen Terafiliasi')
  await button(page, 'Katalog').click()
  await page.getByRole('searchbox').fill('SEV')
  await page.getByRole('button', { name: /SEVRA/ }).click()
  await button(page, 'Kembali').click()
  await expect(page.getByRole('searchbox')).toHaveValue('SEV')
  await page.reload()
  await expect(page.getByRole('searchbox')).toHaveValue('SEV')
  await choose(page, 'Agen Independen')
  await button(page, 'Katalog').click()
  await expect(page.getByRole('searchbox')).toHaveValue('')
})
test('U54 · mode sempit dan kembali', async ({ page }) => {
  if ((page.viewportSize()?.width ?? 0) > 899) await button(page, 'Mode HP').click()
  await page.getByRole('button', { name: 'Semua Menu', exact: true }).first().click()
  await expect(page.locator('nav')).toHaveAttribute('inert', '')
  await button(page, 'Kembali').click()
  await expect(page.locator('nav')).not.toHaveAttribute('inert', '')
})

test('U07 U32 U35 · cabang terpilih, akses lama dan pengelolaan pusat', async ({ page }) => {
  await page.getByRole('button', { name: /Semua cabang Rp/ }).click()
  const picker = page.getByRole('dialog')
  await picker.getByLabel(/Solo/).check()
  await picker.getByLabel(/Semarang/).check()
  await button(page, 'Terapkan').click()
  await expect(page.getByText('2 cabang teratas')).toBeVisible()
  await page
    .getByRole('button', { name: /Solo Nina Marlina/ })
    .first()
    .click()
  await button(page, 'Alih pengelolaan').click()
  await page.getByLabel('Alasan').fill('Peralihan demonstrasi')
  await button(page, 'Kelola sementara').click()
  await expect(page.getByText('Dalam pengelolaan pusat')).toBeVisible()
  await adminBack(page)
  await expect(page.getByText('2 cabang teratas')).toBeVisible()
  await openRoles(page)
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Kepala Cabang/ })
    .click()
  await expect(page.getByRole('status')).toContainText('Akun tidak aktif')
})
test('U18 U40 U50 · opname dan WhatsApp memakai satu transaksi', async ({ page }) => {
  await page.goto('/demo/0/count')
  await page.getByLabel('Jumlah fisik MATARA').fill('43')
  await button(page, 'Tinjau hasil hitung').click()
  await button(page, 'Catat di POS').click()
  await button(page, 'Simpan hasil hitung').click()
  await payPOS(page)
  await expect(page.getByLabel('Sumber penjualan')).toHaveCount(0)
  await page.getByRole('textbox', { name: 'Uang diterima' }).fill('2000000')
  await page.context().setOffline(true)
  try {
    await finishPOS(page)
    await expect(button(page, 'Buat Invoice')).toHaveCount(0)
    await button(page, 'Buat Struk').click()
    await expect(page.locator('.paper.slip')).toContainText('LUNAS')
    await button(page, 'Cetak').click()
    await expect(button(page, 'Cetak thermal')).toBeVisible()
    await page.evaluate(() => {
      window.print = () => {
        document.body.dataset.thermal = String(Number(document.body.dataset.thermal ?? 0) + 1)
      }
    })
    await button(page, 'Cetak thermal').click()
    await button(page, 'Cetak thermal').click()
    await expect(page.locator('body')).toHaveAttribute('data-thermal', '2')
  } finally {
    await page.context().setOffline(false)
  }
  await page.reload()
  await page.goto('/demo/0/inventory?tab=0')
  await expect(page.getByRole('button', { name: /MATARA/ })).toContainText('Fisik 43')
})
test('U26 · satu siaran bagi anggota yang terpilih dua kali', async ({ page }) => {
  await page.goto('/demo/0/communication')
  await button(page, 'Siaran baru').click()
  await page.getByLabel('Semua mitra').check()
  await page.getByLabel('Agen Independen').check()
  await page.getByLabel('Judul').fill('Pertemuan mitra')
  await page.getByLabel('Isi', { exact: true }).fill('Sesi simulasi')
  await page.getByLabel('Tampilkan saat dibuka').check()
  await page.reload()
  await expect(page.getByLabel('Semua mitra')).toBeChecked()
  await expect(page.getByLabel('Agen Independen')).toBeChecked()
  await expect(page.getByLabel('Tampilkan saat dibuka')).toBeChecked()
  await expect(page.getByLabel('Judul')).toHaveValue('Pertemuan mitra')
  await button(page, 'Pratinjau').click()
  await button(page, 'Kirim ke 55 penerima').click()
  await choose(page, 'Supplier')
  await expect(page.getByText('Pertemuan mitra')).toHaveCount(0)
  await openRoles(page)
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Leader/ })
    .click()
  await expect(page.getByRole('dialog')).toContainText('Pertemuan mitra')
  await button(page, 'Buka pesan').click()
  await expect(page.locator('main').getByText('Sesi simulasi')).toBeVisible()
})
test('U31 U41 U57 · lima harga positif dan draf pada 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/demo/0/products')
  await button(page, 'Daftar produk').click()
  await button(page, 'Tambah produk').click()
  await page.getByLabel('SKU', { exact: true }).fill('TES-01')
  await page.getByLabel('Nama produk').fill('Produk contoh')
  await page.getByLabel('Kategori').fill('Uji')
  const values = page.locator('.product-form input[data-money][name^=t]')
  await expect(values).toHaveCount(5)
  for (let i = 0; i < 4; i++) await values.nth(i).fill('5000')
  await button(page, 'Simpan produk').click()
  await expect(values.last()).toBeFocused()
  await expect(values.first()).toHaveValue('5.000')
  await changeTheme(page)
  await adminBack(page)
  await button(page, 'Tambah produk').click()
  await expect(page.getByLabel('SKU', { exact: true })).toHaveValue('TES-01')
  await values.last().fill('5000')
  await button(page, 'Simpan produk').click()
  await expect(page.getByRole('heading', { name: 'Produk contoh' })).toBeVisible()
})

test('U25 U39 · catatan pribadi dan pengembalian dana PO', async ({ page }) => {
  await page.goto('/demo/0/podetail/1')
  await page.getByText('Catatan internal Supplier').click()
  await page.getByLabel('Catatan khusus pusat').fill('Catatan khusus tanpa skor')
  await button(page, 'Catat evaluasi').click()
  await expect(page.getByText('Catatan khusus tanpa skor', { exact: true })).toHaveCount(1)
  await button(page, 'Tutup sisa').click()
  await page.getByLabel('Alasan atau referensi').fill('Sisa dibatalkan')
  await page.getByRole('dialog').getByRole('button', { name: 'Tutup sisa' }).click()
  await expect(page.getByText('Selesai Sebagian')).toBeVisible()
  await expect(button(page, 'Terima refund')).toBeVisible()
  await choose(page, 'Supplier')
  await page.goto('/demo/5/podetail/1')
  await expect(page.getByText('Catatan khusus tanpa skor')).toHaveCount(0)
  await expect(button(page, 'Terima refund')).toHaveCount(0)
})
test('U33 U41 U51 · salam dan tema saat jam berganti', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-31T17:01:00Z'))
  await page.reload()
  await expect(page.locator('header')).toContainText('1 Januari 2027')
  const slot = await page.locator('.reflection').innerText()
  await changeTheme(page)
  expect(await page.locator('.reflection').innerText()).toBe(slot)
  await choose(page, 'Leader')
  await expect(page.locator('h1')).toHaveText(/Amelia/)
  await expect(page.locator('h1')).not.toContainText('Admin')
})

test('U02 U04 U59 · aktivasi pemilik dan pemulihan simulasi', async ({ page }) => {
  await page.goto('/demo/0/application/200')
  const email = await page.getByLabel('Email terverifikasi').inputValue()
  await page.getByLabel('Bukti pendaftaran').setInputFiles({
    name: 'contoh.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 simulasi'),
  })
  await page.getByLabel('Identitas dan alamat telah diperiksa').check()
  await button(page, 'Setujui pengajuan').click()
  await expect(button(page, 'Lihat pengajuan selesai')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Disetujui', { exact: true })).toBeVisible()
  await choose(page, 'Halaman login')
  await openMail(page, email)
  await expect(page.locator('h1')).toContainText('Rina')
  expect(await page.evaluate(() => JSON.stringify([sessionStorage, localStorage]))).not.toContain(sandi)
})

test('U08 U31 · paket penerima dapat diubah tanpa mengurangi stok cabang', async ({ page }) => {
  await choose(page, 'Agen Terafiliasi')
  await page.goto('/demo/3/packdetail/1')
  await button(page, 'Terima').click()
  const amount = page.locator('.basket .stepper input').first()
  await expect(amount).toHaveValue('2')
  await page
    .getByRole('button', { name: /^Kurangi / })
    .first()
    .click()
  await expect(amount).toHaveValue('1')
  await choose(page, 'Kepala Cabang')
  await page.goto('/demo/1/inventory')
  await expect(page.getByRole('button', { name: /MAJES/ })).toContainText(
    test.info().project.name === 'hp' ? '15 tersedia' : 'Fisik 15',
  )
})

test('U38 U39 U62 · salinan privat dan cetak ulang tidak mengubah pesanan', async ({ page }) => {
  await page.goto('/demo/0/order/1102')
  await button(page, 'Buat Invoice').click()
  await button(page, 'Salin Link').click()
  const link = await page.getByLabel('Tautan salinan').inputValue()
  await page.keyboard.press('Escape')
  await page.goto(link)
  await expect(page.locator('.paper.invoice')).toContainText('1102')
  await button(page, 'Cetak').click()
  await page.evaluate(() => {
    window.print = () => {
      document.body.dataset.prints = String(Number(document.body.dataset.prints ?? 0) + 1)
    }
  })
  const print = button(page, 'Cetak biasa')
  await print.scrollIntoViewIfNeeded()
  await print.focus()
  const snapshot = () =>
    page.evaluate(() => ({
      data: Object.fromEntries(Object.entries({ ...sessionStorage, ...localStorage }).filter(([key]) => !key.startsWith('scroll:'))),
      position: window.scrollY,
    }))
  const before = await snapshot()
  expect(Object.keys(before.data).some((key) => key.startsWith('arass.demo.'))).toBe(true)
  await print.press('Enter')
  await print.press('Enter')
  await expect(page.locator('body')).toHaveAttribute('data-prints', '2')
  expect(await snapshot()).toEqual(before)
  await button(page, 'Tutup').click()
  await expect(page).toHaveURL(/order\/1102$/)
  await choose(page, 'Pelanggan')
  await page.goto(link)
  await expect(page.locator('.paper.invoice')).toContainText('1102')
  await button(page, 'Tutup').click()
  await choose(page, 'Supplier')
  await page.goto(link)
  await expect(page.getByText('Rekening tujuan', { exact: true })).toHaveCount(0)
  await expect(page.locator('.paper')).toHaveCount(0)
  await expect(button(page, 'Unduh Invoice')).toHaveCount(0)
})

test('U43 U57 U63 · pratinjau impor menolak SKU bermasalah dan impor berulang', async ({ page }) => {
  const local = createRequire(resolve('apps/web/package.json'))
  const { Workbook } = local('exceljs') as {
    Workbook: new () => {
      addWorksheet: (name: string) => { addRows: (rows: string[][]) => void }
      xlsx: { writeBuffer: () => Promise<Buffer> }
    }
  }
  const upload = async (error: boolean) => {
    const workbook = new Workbook()
    const price = ['100000', '70000', '80000', '85000', '90000']
    const data = [
      ['SKU', 'Nama', 'Satuan', 'Standar', 'Kepala Cabang', 'Leader', 'Agen Terafiliasi', 'Agen Independen'],
      ['CEK-01', 'Satu', 'buah', ...price],
      ['CEK-02', 'Dua', 'buah', ...price],
    ]
    if (error) data.push(['ARASS-001', 'Konflik', 'buah', ...price])
    workbook.addWorksheet('Produk').addRows(data)
    await page.getByLabel('Pilih berkas Excel').setInputFiles({
      name: error ? 'cek.xlsx' : 'valid.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from(await workbook.xlsx.writeBuffer()),
    })
  }
  await page.goto('/demo/0/import')
  await upload(true)
  await expect(page.locator('main').getByRole('status')).toContainText('3 baris, 1 perlu diperbaiki')
  await expect(page.locator('main .tag.warn')).toHaveText(['Baris 4'])
  await expect(button(page, 'Terapkan impor')).toBeDisabled()
  await upload(false)
  await expect(button(page, 'Terapkan impor')).toBeEnabled()
  await button(page, 'Terapkan impor').click()
  await expect(page.getByText('Satu', { exact: true })).toHaveCount(1)
  await page.goto('/demo/0/import')
  await upload(false)
  await expect(page.locator('main .tag.warn')).toHaveText(['Baris 2', 'Baris 3'])
  await expect(button(page, 'Terapkan impor')).toBeDisabled()
})

test('U08 U31 · pratinjau paket beberapa produk dan status dilihat per penerima', async ({ page }) => {
  await choose(page, 'Kepala Cabang')
  await page.goto('/demo/1/pack')
  await button(page, 'Dimas Putra').click()
  await button(page, 'Tambah MAJES').click()
  await button(page, 'Tambah SEVRA').click()
  await button(page, 'Tambah SEVRA').click()
  await button(page, 'Tinjau penawaran').click()
  await page.getByLabel('Nama paket').fill('Paket uji cabang')
  await expect(page.locator('main')).toContainText('Rp1.017.450')
  await button(page, 'Kirim ke 1 penerima').click()
  await expect(page.getByText('Paket uji cabang', { exact: true })).toBeVisible()
  await choose(page, 'Agen Terafiliasi')
  await page.goto('/demo/3/packs')
  await page.getByRole('button', { name: /Paket uji cabang/ }).click()
  await expect(button(page, 'Terima')).toBeVisible()
  await choose(page, 'Kepala Cabang')
  await page.goto('/demo/1/packs')
  await expect(page.getByRole('button', { name: /Paket uji cabang/ })).toContainText('Dilihat')
})
test('U28 U38 · laporan, margin dan jurnal dapat dibuka dari pusat', async ({ page }) => {
  await page.goto('/demo/0/reports')
  await expect(page.getByText('Belum diserahkan', { exact: false })).toBeVisible()
  const report = page.waitForEvent('download')
  await button(page, 'Ekspor Excel').click()
  expect((await report).suggestedFilename()).toBe('Laporan.xlsx')
  await button(page, 'HPP dan margin').click()
  await expect(page.getByText('Biaya rata-rata per unit')).toBeVisible()
  await page.goto('/demo/0/ledger')
  await page.getByRole('button', { name: /Bukti diterima · #1108/ }).click()
  await expect(page.locator('h2').first()).toContainText('1108')
})

test('U21 U24 U36 · dua pemasok dengan SKU sama tidak saling melihat PO atau katalog privat', async ({
  page,
}) => {
  await openRoles(page)
  await page.getByText('Akun demo lainnya').click()
  await page.getByRole('button', { name: /Laras Natura/ }).click()
  await expect(page.getByRole('heading', { name: /Laras/ })).toBeVisible()
  await page.goto('/demo/22/supply')
  await expect(page.getByText('Rp192.000', { exact: true })).toBeVisible()
  await expect(page.getByText('MAJES', { exact: true })).toHaveCount(0)
  await page.goto('/demo/22/edit/0')
  await expect(page.getByLabel('Harga pasokan')).toHaveCount(0)
  await page.goto('/demo/22/podetail/1')
  await expect(page.getByText('MAJES')).toHaveCount(0)
  await page.goto('/demo/22/sdetail/1')
  await expect(page.getByText('Stok siap')).toHaveCount(0)
  await choose(page, 'Supplier')
  await page.goto('/demo/5/supply')
  await expect(page.getByText('Rp185.000', { exact: true })).toBeVisible()
  await expect(page.getByText('Rp192.000', { exact: true })).toHaveCount(0)
})

// Akses langsung memakai sesi yang telah dipilih. Perubahan URL SPA juga memicu pemeriksaan rute dan batas akun.
const partnerPages =
  'home catalog basket orders pos inventory finance mail alerts account all profile security potential history moves count cost bank sale detail checkout'
const pagesByRole = [
  [
    'Admin Pusat',
    'home orders members products inventory finance suppliers pos all account promo communication reports new order/1108 basket checkout branch member/1 application/200 ledger settings history newInvite voucher vendor access margin reconcile liability detail promolog alerts import recovery packs pack',
  ],
  [
    'Kepala Cabang',
    partnerPages +
      ' incoming team invite packs order/1113 proof/1113 newInvite member/3 voucher pack review/1114',
  ],
  ['Leader', partnerPages + ' team invite order/1114 proof/1114 newInvite member/3 move'],
  ['Agen Terafiliasi', partnerPages + ' invite packs order/1115 proof/1115 newInvite move packdetail/1'],
  ['Agen Independen', partnerPages + ' aff packs order/1116 proof/1116'],
  [
    'Supplier',
    'home supply offers po finance alerts account all profile security edit newOffer sdetail/1 import podetail/1',
  ],
  [
    'Pelanggan',
    'catalog basket orders help alerts account all profile security detail checkout order/1117 proof/1117 addresses',
  ],
] as const
for (const [id, [name, paths]] of pagesByRole.entries()) {
  test('U31 U36 U41 · rute dan tab ' + name, async ({ page }) => {
    test.setTimeout(120000)
    if (id) await choose(page, name)
    const routes = paths.split(' ')
    if (!id) {
      for (const [p, qty] of Object.entries({
        orders: 9,
        members: 6,
        inventory: 6,
        suppliers: 5,
        communication: 2,
        reconcile: 3,
        products: 2,
      })) {
        for (let i = ['members', 'products', 'inventory', 'suppliers'].includes(p) ? 0 : 1; i < qty; i++)
          routes.push(p + '?tab=' + i)
      }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if ((page.viewportSize()?.width ?? 0) > 899) await button(page, 'Mode HP').click()
    else await changeTheme(page)
    for (const path of routes) {
      await test.step(path, async () => {
        await page.evaluate(
          (url) => {
            const state = { ...history.state, key: url }
            history.pushState(state, '', url)
            dispatchEvent(new PopStateEvent('popstate', { state }))
          },
          '/demo/' + id + '/' + path,
        )
        const view =
          path === 'alerts'
            ? !id
              ? 'activity'
              : 'alerts'
            : path.split('/')[0]!.split('?')[0]!
        await expect(page.locator('main')).toHaveAttribute('data-view', view)
        if (path === 'alerts') await expect(page.locator('main')).toContainText('Pemberitahuan')
        await expect(page.locator('main')).toHaveAttribute(
          'data-tab',
          path.split('?tab=')[1] ?? (path === 'members' && !id ? '4' : '0'),
        )
        await expect(page.locator('h1')).toBeVisible()
        await expect(page.locator('main')).not.toContainText('Akses ditolak')
        if (path === 'potential') {
          await expect(page.getByLabel('Periode')).toBeVisible()
          await expect(page.locator('main')).toContainText('Harga standar dikurangi biaya produk')
          await expect(page.getByLabel('Nama lengkap')).toHaveCount(0)
        }
        if (path === 'alerts' && name === 'Supplier') {
          await expect(page.locator('main')).toContainText('12 dari 40 diterima')
          await expect(page.locator('main')).toContainText('Penawaran SEVRA')
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        expect.soft(overflow, name + ' ' + path).toBeLessThanOrEqual(1)
      })
    }
  })
}
test('U03 U19 · pelanggan mendaftar dan menyetujui ongkir sesuai wilayah', async ({ page }) => {
  await page.goto('/demo/0/settings')
  await page.getByLabel('Penentuan ongkir').selectOption({ label: 'Tarif wilayah' })
  await page.getByLabel('Wilayah baru atau yang diperbarui').fill('Solo, Laweyan')
  await page.getByLabel('Ongkir wilayah').fill('9000')
  await button(page, 'Simpan').click()
  await choose(page, 'Halaman login')
  await button(page, 'Daftar pelanggan').click()
  await page.getByLabel('Nama lengkap').fill('Pelanggan Simulasi')
  await page.getByLabel('Nomor HP').fill('081200555019')
  await page.getByLabel('Email', { exact: true }).fill('coba019@example.test')
  await page.getByLabel('Kata sandi', { exact: true }).fill(sandi)
  await button(page, 'Daftar').click()
  await button(page, 'Tambah').click()
  await openCart(page)
  await button(page, 'Checkout').click()
  await page.getByLabel('Alamat', { exact: true }).fill('Jalan Contoh')
  await page.getByLabel('Kode pos').fill('57141')
  await toPromo(page)
  await page.getByLabel('Kode promo').fill('HEMAT10')
  await toReview(page)
  await expect(page.locator('.checkout .row').filter({ hasText: 'Ongkir' })).toContainText('Rp9.000')
  await submitOrder(page)
  await expect(page.getByText('Tinjau pesanan', { exact: true })).toBeVisible()
  await expect(page.getByText(/Jalan Contoh/)).toBeVisible()
})

test('U59 · akun dipulihkan melalui persetujuan pusat dan email simulasi baru', async ({ page }) => {
  const email = 'pulih-u59@example.test'
  await choose(page, 'Agen Terafiliasi')
  await page.goto('/demo/3/security')
  await button(page, 'Email tidak bisa diakses').click()
  await page.getByLabel('Email simulasi baru').fill(email)
  await page.getByLabel('Keterangan identitas fiktif').fill('Identitas simulasi 59')
  await button(page, 'Ajukan verifikasi').click()
  await choose(page, 'Admin Pusat')
  await page.goto('/demo/0/recovery')
  await page.getByRole('button', { name: /Dimas Putra Pemulihan/ }).click()
  await expect(page.getByLabel('Email terverifikasi')).toHaveValue(email)
  await page.getByLabel('Identitas dan alamat telah diperiksa').check()
  await button(page, 'Setujui pengajuan').click()
  await expect(button(page, 'Lihat pengajuan selesai')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Disetujui', { exact: true })).toBeVisible()
  await choose(page, 'Halaman login')
  await openMail(page, email)
  await expect(page.locator('h1')).toContainText('Dimas')
  await page.reload()
  await expect(page.locator('h1')).toContainText('Dimas')
  expect(await page.evaluate(() => JSON.stringify([sessionStorage, localStorage]))).not.toContain(sandi)
})
test('U37 U55 · lewati antrean dan buka kembali pesanan yang belum diproses', async ({ page }) => {
  await page
    .getByRole('button', { name: /4 Tinjau pesanan/ })
    .first()
    .click()
  await page
    .getByRole('button', { name: /Tinjau beruntun/ })
    .first()
    .click()
  const first = page.url()
  await button(page, 'Lewati').click()
  await expect(page).not.toHaveURL(first)
  await button(page, 'Akhiri tinjauan').click()
  await page.goto(first)
  await expect(page.getByText('Tinjau pesanan', { exact: true })).toBeVisible()
  await expect(button(page, 'Terbitkan invoice')).toBeVisible()
})
test('U07 U48 · pindah cabang menghentikan pemantauan sekaligus mempertahankan invoice lama', async ({
  page,
}) => {
  await choose(page, 'Agen Terafiliasi')
  await page.goto('/demo/3/move')
  await page.getByLabel('Cabang tujuan').selectOption('Semarang')
  await button(page, 'Kirim pengajuan').click()
  await choose(page, 'Admin Pusat')
  await page.goto('/demo/0/members?tab=5')
  await page.getByRole('button', { name: /Dimas Putra Perpindahan/ }).click()
  await page.getByLabel('Penanggung jawab baru').selectOption({ label: 'Fajar Putra' })
  await button(page, 'Setujui pengajuan').click()
  await expect(page.getByText('Disetujui', { exact: true })).toBeVisible()
  await choose(page, 'Kepala Cabang')
  await page.goto('/demo/1/member/3')
  await expect(page.getByText('Akses ditolak.', { exact: true })).toBeVisible()
  await page.goto('/demo/1/order/1115')
  await expect(page.getByText('Cabang Solo', { exact: true })).toBeVisible()
  await openRoles(page)
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Dimas Putra/ })
    .click()
  await page.goto('/demo/3/catalog')
  await expect(page.getByText(/Dilayani oleh Cabang Semarang/)).toBeVisible()
})

async function confirmDialog(page: Page, name: string) {
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name, exact: true }).click()
  await expect(dialog).toHaveCount(0)
}
test('U22 U23 U24 U44 U49 U63 · terima sebagian, revisi sisa dan rekonsiliasi refund PO', async ({
  page,
}) => {
  await page.goto('/demo/0/podetail/1')
  const dialog = page.getByRole('dialog')
  await button(page, 'Terima barang').click()
  await dialog.getByLabel('Jumlah baik').fill('8')
  await dialog.getByLabel('Referensi penerimaan').fill('KIRIM-2')
  await dialog.getByLabel('Biaya angkut pembelian').fill('5000')
  await confirmDialog(page, 'Terima barang')
  await expect(page.locator('.po-page')).toContainText('20 dari 40 diterima')
  await button(page, 'Revisi PO').click()
  await dialog.getByLabel('Jumlah').fill('30')
  await dialog.getByLabel('Harga satuan').fill('189000')
  await dialog.getByLabel('Alasan atau referensi').fill('Ubah sisa')
  await confirmDialog(page, 'Revisi PO')
  await expect(page.getByText('Rp5.690.000', { exact: true })).toBeVisible()
  await button(page, 'Tutup sisa').click()
  await dialog.getByLabel('Alasan atau referensi').fill('Barang tidak tersedia')
  await confirmDialog(page, 'Tutup sisa')
  await expect(page.getByText('Selesai Sebagian')).toBeVisible()
  await expect(page.locator('.row').filter({ hasText: 'Refund tertunda' })).toContainText('Rp3.800.000')
  await button(page, 'Terima refund').click()
  await dialog.getByLabel('Alasan atau referensi').fill('RF-PO-1')
  await confirmDialog(page, 'Terima refund')
  await page.reload()
  await expect(button(page, 'Terima refund')).toHaveCount(0)
  await page.getByText('Riwayat versi').click()
  await expect(page.getByText('Angkut Rp5.000')).toBeVisible()
  await expect(page.getByText(/RF-PO-1/)).toBeVisible()
  await choose(page, 'Supplier')
  await page.goto('/demo/5/podetail/1')
  await page.getByText('Riwayat versi').click()
  await expect(page.getByText('KIRIM-2', { exact: true })).toHaveCount(1)
  await expect(page.getByText(/RF-PO-1|Angkut Rp5.000/)).toHaveCount(0)
  await expect(page.getByText('Refund diterima')).toBeVisible()
  await expect(button(page, 'Revisi PO')).toHaveCount(0)
})
test('U13 U17 U53 U61 · kirim ke pelanggan, retur sebagian dan bukti refund', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  await page.goto('/demo/0/order/1108')
  await button(page, 'Verifikasi transfer').click()
  await dialog.getByLabel('Referensi mutasi').fill('TF-1108')
  await confirmDialog(page, 'Verifikasi transfer')
  await button(page, 'Kirim barang').click()
  await dialog.getByLabel('Kurir', { exact: true }).fill('Kurir demo')
  await dialog.getByLabel('Bukti serah ke kurir').setInputFiles(resolve('apps/web/public/aset/p0.webp'))
  await dialog.getByLabel('Nomor resi').fill('RESI-1108')
  await confirmDialog(page, 'Kirim barang')
  await choose(page, 'Pelanggan')
  await page.goto('/demo/6/order/1108')
  await expect(page.getByText('RESI-1108')).toBeVisible()
  await button(page, 'Terima barang').click()
  await confirmDialog(page, 'Terima barang')
  await button(page, 'Ajukan retur').click()
  await dialog.getByLabel('Jumlah').fill('1')
  await dialog.locator('input[type=file]').setInputFiles(resolve('apps/web/public/aset/p0.webp'))
  await confirmDialog(page, 'Ajukan retur')
  await choose(page, 'Admin Pusat')
  await page.goto('/demo/0/order/1108')
  await button(page, 'Setujui retur').click()
  await expect(dialog).toContainText('Ongkir retur ditanggung penjual')
  await dialog.getByLabel('Ongkir retur (Rp)').fill('9000')
  await dialog.getByLabel('Barang retur sudah diterima.').check()
  await confirmDialog(page, 'Setujui retur')
  await expect(page.locator('main')).toContainText('Ongkir ditanggung penjual Rp9.000')
  await button(page, 'Selesaikan refund').click()
  await dialog.getByLabel('Catatan').fill('RF-1108')
  await dialog.locator('input[type=file]').setInputFiles(resolve('apps/web/public/aset/p0.webp'))
  await confirmDialog(page, 'Selesaikan refund')
  await choose(page, 'Pelanggan')
  await page.goto('/demo/6/order/1108')
  await expect(button(page, 'Selesaikan refund')).toHaveCount(0)
  await page.getByRole('button', { name: /Refund selesai.*RF-1108/ }).click()
  await expect(dialog.locator('img')).toBeVisible()
})

test('U31 U35 U42 · direktori memisahkan agen baru dan mempertahankan filter per tab', async ({ page }) => {
  await page.goto('/demo/0/members?tab=3')
  await expect(page.getByText('30 agen', { exact: true })).toBeVisible()
  await expect(page.getByText('Baru bergabung', { exact: true })).toBeVisible()
  await button(page, 'Berikutnya').click()
  await expect(page.getByText('Baru bergabung', { exact: true })).toHaveCount(0)
  if (test.info().project.name === 'hp') await page.getByRole('button', { name: 'Filter', exact: true }).click()
  await page.getByRole('combobox', { name: 'Cabang', exact: true }).selectOption('Solo')
  await expect(page.getByText('5 agen', { exact: true })).toBeVisible()
  await expect(button(page, 'Berikutnya')).toHaveCount(0)
  await page.getByRole('button', { name: /Dimas Putra Agen/ }).click()
  await adminBack(page)
  if (test.info().project.name === 'hp') {
    await expect(page.locator('.active-criteria')).toContainText('Solo')
    // Sejak D31 panel saringan tetap terbuka saat kembali.
    if (!(await page.getByRole('combobox', { name: 'Cabang', exact: true }).isVisible()))
      await page.getByRole('button', { name: 'Filter', exact: true }).click()
  }
  await expect(page.getByRole('combobox', { name: 'Cabang', exact: true })).toHaveValue('Solo')
  await page.goto('/demo/0/members?tab=2')
  await expect(page.getByText('12 leader', { exact: true })).toBeVisible()
  await button(page, 'Berikutnya').click()
  await expect(page.getByText('Hana Asri', { exact: true })).toBeVisible()
  await button(page, 'Sebelumnya').click()
  await expect(page.getByText('Amelia Rani', { exact: true })).toBeVisible()
})

test('U13 U34 U55 · satu antrean per invoice pusat, dua bukti dan satu tugas cabang', async ({ page }) => {
  await expect(page.getByRole('button', { name: /2 Cek pembayaran/ }).first()).toBeVisible()
  await choose(page, 'Pelanggan')
  await page.goto('/demo/6/order/1117')
  const dialog = page.getByRole('dialog')
  for (const incorrect of [true, false]) {
    await button(page, 'Kirim bukti').click()
    await dialog.locator('input[type=file]').setInputFiles(resolve('apps/web/public/aset/p0.webp'))
    if (incorrect) await dialog.getByLabel('Nominal transfer').fill('1')
    else await expect(dialog.getByLabel('Nominal transfer')).not.toHaveValue('1')
    await confirmDialog(page, 'Kirim bukti')
  }
  await choose(page, 'Admin Pusat')
  await page
    .getByRole('button', { name: /3 Cek pembayaran/ })
    .first()
    .click()
  await expect(page.locator('.order-line')).toHaveCount(3)
  await expect(page.locator('.order-line').filter({ hasText: '#1114' })).toHaveCount(0)
  await page.locator('.order-line').filter({ hasText: '#1117' }).click()
  await button(page, 'Verifikasi transfer').click()
  await dialog.getByLabel('Referensi mutasi').fill('BUKTI-1117')
  await confirmDialog(page, 'Verifikasi transfer')
  await page.reload()
  await expect(button(page, 'Verifikasi transfer')).toHaveCount(0)
  await page.goto('/demo/0/order/1107')
  await button(page, 'Verifikasi transfer').click()
  await dialog.getByLabel('Referensi mutasi').fill('BUKTI-1117')
  await dialog.getByRole('button', { name: 'Verifikasi transfer' }).click()
  await expect(page.getByText('Mutasi ini sudah digunakan.')).toBeAttached()
  await page.keyboard.press('Escape')
  await page.goto('/demo/0/home')
  await expect(page.getByRole('button', { name: /2 Cek pembayaran/ }).first()).toBeVisible()
})
test('U29 U36 · pencabutan batas POS tidak mengaktifkan izin pemesanan yang masih dibatasi', async ({
  page,
}) => {
  const dialog = page.getByRole('dialog')
  await page.goto('/demo/0/member/3')
  for (const right of ['POS', 'Pesanan']) {
    // Sejak D31 sidebar juga punya menu Kelola akun.
    await page.locator('main').getByRole('button', { name: 'Kelola akun', exact: true }).click()
    await button(page, 'Pembatasan akun').click()
    await dialog.getByLabel('Alasan').fill('Evaluasi ' + right)
    await dialog.getByLabel('Mulai').fill('2025-01-01')
    await dialog.getByLabel('Berakhir').fill('2035-12-31')
    await dialog.getByLabel(right, { exact: true }).check()
    await confirmDialog(page, 'Catat keputusan')
  }
  await choose(page, 'Agen Terafiliasi')
  await expect(page.getByText('Pesanan terbaru', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Pesanan aktif', { exact: true })).toHaveCount(0)
  await page.goto('/demo/3/pos')
  await expect(page.getByText(/Akses ditolak. Pilih/)).toBeVisible()
  await choose(page, 'Admin Pusat')
  await page.goto('/demo/0/member/3')
  await page.locator('main').getByRole('button', { name: 'Kelola akun', exact: true }).click()
  await dialog.getByRole('button', { name: /Evaluasi POS.*Cabut/ }).click()
  await expect(dialog).toHaveCount(0)
  await choose(page, 'Agen Terafiliasi')
  await page.goto('/demo/3/pos')
  await expect(button(page, 'Transaksi Tertahan · 0')).toBeVisible()
  await page.goto('/demo/3/orders')
  await expect(page.getByText(/Akses ditolak. Pilih/)).toBeVisible()
})

test('U36 U56 U62 · Tautan lama Pesanan Baru pusat memakai satu keranjang POS dan menjaga riwayat pelanggan', async ({
  page,
}) => {
  await page.goto('/demo/0/orders')
  await expect(page.getByLabel('Kategori pesanan')).toHaveValue('0')
  await expect(page.locator('main .order-line').first()).toBeVisible()
  await expect(page.locator('main .tabs')).toHaveCount(0)
  await expect(page.locator('main').getByRole('button', { name: 'Pesanan Baru', exact: true })).toHaveCount(0)
  await page.goto('/demo/0/new')
  await button(page, 'Tambah MATARA').click()
  await page.goto('/demo/0/pos')
  await payPOS(page)
  await expect(page.getByLabel('Sumber penjualan')).toHaveCount(0)
  await page.getByRole('textbox', { name: 'Uang diterima' }).fill('399000')
  await finishPOS(page)
  await expect(page.locator('main')).toContainText('POS')
  await expect(page.locator('h2').first()).toContainText(/Struk #\d+/)
  const number = (await page.locator('h2').first().innerText()).match(/#(\d+)/)![1]!
  await choose(page, 'Pelanggan')
  await page.goto('/demo/6/orders')
  await expect(page.locator('main')).not.toContainText('#' + number)
  await page.goto('/demo/6/order/' + number)
  await expect(page.getByText('Pesanan tidak tersedia untuk akun ini.')).toBeVisible()
})

test('U14 U15 U16 U46 U58 · voucher setelah penerimaan, promo nonaktif, alokasi sebagian dan batal', async ({
  page,
}) => {
  test.setTimeout(90000)
  const dialog = page.getByRole('dialog')
  const showPromo = async () => {
    await page.goto('/demo/0/promo')
    await page.getByRole('button', { name: /MITRA10 · 10%/ }).click()
  }
  await showPromo()
  await dialog.getByLabel('Subtotal produk yang memenuhi syarat').fill('170000')
  await button(page, 'Simulasikan').click()
  await expect(dialog.getByText('Rp153.000', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await choose(page, 'Agen Terafiliasi')
  await button(page, 'Katalog').click()
  await button(page, 'Tambah').click()
  await openCart(page)
  await button(page, 'Checkout').click()
  await button(page, 'Ambil sendiri').click()
  await toPromo(page)
  await page.getByLabel('Kode promo').fill('MITRA10')
  await expect(page.locator('.promo-card')).toContainText('Hemat Rp33.915')
  await toReview(page)
  await expect(page.getByText('-Rp33.915', { exact: true })).toBeVisible()
  await expect(page.locator('.checkout-total')).toContainText('Rp305.235')
  await submitOrder(page)
  await expect(page.getByText('Tinjau pesanan', { exact: true })).toBeVisible()
  const number = (await page.locator('h2').first().innerText()).match(/#(\d+)/)![1]!
  async function openOrder(persona: number) {
    await choose(page, persona === 1 ? 'Kepala Cabang' : 'Agen Terafiliasi')
    await page.goto('/demo/' + persona + '/order/' + number)
  }
  async function act(label: string) {
    await button(page, label).click()
    await confirmDialog(page, label)
  }
  await openOrder(1)
  await act('Terbitkan invoice')
  await openOrder(3)
  await expect(page.locator('.bank-to')).toContainText('0001001')
  await button(page, 'Kirim bukti').click()
  await dialog.locator('input[type=file]').setInputFiles(resolve('apps/web/public/aset/p0.webp'))
  await confirmDialog(page, 'Kirim bukti')
  await openOrder(1)
  await button(page, 'Verifikasi transfer').click()
  await dialog.getByLabel('Referensi mutasi').fill('TF-AGEN-1')
  await confirmDialog(page, 'Verifikasi transfer')
  await act('Siap diambil')
  await page.goto('/demo/1/voucher')
  await expect(page.getByText('Kompensasi menunggu #' + number)).toBeVisible()
  await expect(page.locator('.big').first()).toHaveText('Rp0')
  await openOrder(3)
  await act('Terima barang')
  await choose(page, 'Admin Pusat')
  await showPromo()
  await button(page, 'Nonaktifkan').click()
  await page.goto('/demo/0/voucher')
  await expect(page.locator('.big').first()).toHaveText('Rp33.915')
  await page.getByRole('button', { name: /#1106 Solo/ }).click()
  await dialog.getByLabel('Nominal').fill('10000')
  const submit = dialog.getByRole('button', { name: 'Terapkan', exact: true })
  await submit.dblclick()
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('main')).toHaveAttribute('data-view', 'voucher')
  await expect(page.locator('.big').first()).toHaveText('Rp23.915')
  await choose(page, 'Kepala Cabang')
  await page.goto('/demo/1/order/1106')
  await expect(page.getByText('Rp284.300', { exact: true })).toBeVisible()
  await button(page, 'Batalkan').click()
  await dialog.getByLabel('Catatan').fill('Restok ditunda')
  await confirmDialog(page, 'Batalkan')
  await page.goto('/demo/1/voucher')
  await expect(page.locator('.big').first()).toHaveText('Rp33.915')
  await expect(page.getByText(/Dilepas/)).toBeVisible()
})
test('U26 U27 U31 U41 · drawer, renungan, notifikasi pemasok dan bantuan pelanggan', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  if (test.info().project.name === 'desktop') await button(page, 'Mode HP').click()
  await expect(button(page, 'Buka menu')).toHaveCount(0)
  await button(page, 'Semua Menu').click()
  await page.getByRole('searchbox').fill('Promo')
  await expect(page.locator('main').getByRole('button', { name: /Promo/ }).first()).toBeVisible()
  await button(page, 'Kembali').click()
  await page
    .getByRole('button', { name: /Renungan hari ini/ })
    .first()
    .click()
  await expect(dialog).toContainText('QS.')
  await page.keyboard.press('Escape')
  await choose(page, 'Supplier')
  await button(page, 'Notifikasi').click()
  await page.getByRole('button', { name: /PO #1.*12 dari 40/ }).click()
  await expect(page.getByRole('heading', { name: 'PO #1' })).toBeVisible()
  await button(page, 'Buka tujuan').click()
  await expect(page.locator('.po-page')).toContainText('12 dari 40 diterima')
  await choose(page, 'Pelanggan')
  await page.goto('/demo/6/help')
  await page.getByLabel('Pesan', { exact: true }).fill('Simulasi bantuan')
  await button(page, 'Pratinjau WhatsApp').click()
  await expect(dialog).toContainText('Pesan tidak dikirim.')
  await expect(dialog).toContainText('Simulasi bantuan')
})

test('Notifikasi tetap di beranda dan grafik memberi data per titik', async ({ page }) => {
  const url = page.url()
  if (test.info().project.name === 'hp') {
    await button(page, 'Aktivitas').click()
    await expect(page.locator('main')).toContainText('Pemberitahuan')
    await button(page, 'Beranda').click()
  } else {
    await button(page, 'Notifikasi').click()
    const popup = page.getByRole('dialog', { name: 'Notifikasi' })
    const feed = popup.getByRole('region', { name: 'Pemberitahuan' })
    await expect(feed).toBeVisible()
    expect(page.url()).toBe(url)
    const initial = (await popup.boundingBox())!
    expect(initial.width).toBeGreaterThanOrEqual(460)
    const filters = popup.getByRole('group', { name: 'Filter notifikasi' })
    await popup.evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((a) => a.finished))
    })
    const pinned = await filters.boundingBox()
    await feed.evaluate((el) => (el.scrollTop = el.scrollHeight))
    expect(await feed.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
    expect(await filters.boundingBox()).toEqual(pinned)
    await popup.getByRole('button', { name: /Belum dibaca/ }).click()
    expect(await feed.evaluate((el) => el.scrollTop)).toBe(0)
    await expect(feed.locator('[data-unread=false]')).toHaveCount(0)
    await popup.getByRole('button', { name: 'Semua', exact: true }).click()
    await expect(feed.locator('.notification-item').first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(button(page, 'Notifikasi')).toBeFocused()
  }
  const points = page.locator('.chart rect[role=button]')
  await points.first().hover()
  const tip = page.getByRole('tooltip')
  await expect(tip).toBeVisible()
  const first = await tip.innerText()
  await points.last().hover()
  await expect(tip).not.toHaveText(first)
  await points.first().focus()
  await page.keyboard.press('ArrowRight')
  await expect(points.nth(1)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('Kasir menahan dua transaksi dan melindungi keranjang setelah muat ulang', async ({ page }) => {
  await page.goto('/demo/0/pos')
  const tray = page.getByRole('button', { name: /Lihat Keranjang/ })
  await button(page, 'Tambah MATARA').click()
  if (await tray.isVisible()) await tray.click()
  await page.locator('input[placeholder="Contoh, Ibu Rani"]:visible').fill('Pelanggan A')
  await page
    .locator('button:visible')
    .filter({ hasText: /^Tahan$/ })
    .click()
  await page.reload()
  await button(page, 'Tambah MATARA').click()
  await button(page, 'Transaksi Tertahan · 1').click()
  await button(page, 'Lanjutkan').click()
  await button(page, 'Tahan dan lanjutkan').click()
  const dialog = page.getByRole('dialog')
  await expect(page.locator('input[placeholder="Contoh, Ibu Rani"]:visible')).toHaveValue('Pelanggan A')
  await button(page, 'Bayar').click()
  await button(page, 'Uang pas').click()
  await finishPOS(page)
  await expect(page.locator('main')).toContainText('Pelanggan A')
  await button(page, 'Transaksi Baru').click()
  await button(page, 'Transaksi Tertahan · 1').click()
  await button(page, 'Batalkan').click()
  await button(page, 'Ya, batalkan').click()
  await expect(dialog).toContainText('Belum ada transaksi tertahan')
})

test('Surat Pesanan mencetak revisi yang sama dan hanya menyimulasikan pengiriman', async ({ page }) => {
  await page.goto('/demo/0/podetail/1')
  await button(page, 'Buat Surat Pesanan').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Surat Pesanan v1')
  const download = page.waitForEvent('download')
  await dialog.getByRole('link', { name: 'Unduh PDF' }).click()
  expect((await download).suggestedFilename()).toBe('PO-1-v1.pdf')
  await page.keyboard.press('Escape')
  await page
    .locator('main')
    .getByRole('button', { name: /^Kirim ke / })
    .click()
  await expect(dialog).toContainText('Pesan tidak dikirim')
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(button(page, 'Surat Pesanan v1')).toBeVisible()
})

test('URL katalog pelanggan tetap privat saat menyegarkan keranjang', async ({ page }) => {
  // Tanpa sesi, tautan ini meminta masuk lebih dulu lalu dilanjutkan.
  await page.evaluate(() => sessionStorage.setItem('persona', '-1'))
  await page.goto('/demo/6/catalog')
  await page.getByLabel('Email, username, atau nomor HP').fill('pelanggan@example.com')
  await page.getByLabel('Kata sandi', { exact: true }).fill('simulasi-sahara')
  await button(page, 'Masuk').click()
  await expect(page).toHaveURL('/demo/6/catalog')
  await button(page, 'Tambah').click()
  await openCart(page)
  await page.reload()
  await expect(button(page, 'Checkout')).toBeVisible()
  await page.goto('/demo/0/home')
  await expect(page).toHaveTitle(/Pelanggan/)
})

test('U54 · Kembali dari Semua Menu memulihkan posisi pintasan', async ({ page }) => {
  if ((page.viewportSize()?.width ?? 0) > 899) await button(page, 'Mode HP').click()
  const all = button(page, 'Semua Menu')
  await all.scrollIntoViewIfNeeded()
  await page.evaluate(() => window.scrollBy(0, -50))
  const before = await page.evaluate(() => window.scrollY)
  await all.click()
  await button(page, 'Kembali').click()
  await expect
    .poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - before))
    .toBeLessThanOrEqual(2)
})

test('Komunikasi pribadi memisahkan mitra, kirim langsung dan bukti baca', async ({ page }) => {
  await page.goto('/demo/0/communication')
  await page.getByRole('searchbox', { name: /Cari mitra/ }).fill('Nina Marlina')
  await page.locator('.contacts .row').first().click()
  await page.locator('.message-options summary').click()
  await page.getByLabel('Judul').fill('Periksa pesanan Solo')
  await page.getByLabel('Isi', { exact: true }).fill('Mohon cek pesanan cabang.')
  await button(page, 'Kirim').click()
  await expect(page.getByLabel('Judul')).toHaveValue('')
  await choose(page, 'Leader')
  await page.goto('/demo/2/mail')
  await expect(page.getByText('Periksa pesanan Solo')).toHaveCount(0)
  await choose(page, 'Kepala Cabang')
  await page.goto('/demo/1/mail')
  // D29: membuka percakapan menandai pesannya sudah dibaca.
  await expect(page.getByText('Periksa pesanan Solo')).toBeVisible()
  await choose(page, 'Admin Pusat')
  await page.goto('/demo/0/communication?to=1')
  await expect(page.locator('.bubble').first()).toContainText('Dibaca')
})

async function adminPhone(page: Page) {
  if (test.info().project.name === 'desktop') await button(page, 'Mode HP').click()
  await expect(button(page, 'Cepat')).toBeVisible()
}
test('D20 · beranda, profil ringkas dan pencarian menu tetap terlihat ketika digulir', async ({ page }) => {
  await adminPhone(page)
  const main = page.locator('main')
  await expect(page.locator('nav button')).toHaveText(['Beranda', /Aktivitas/, 'Cepat', 'Inventori', 'Akun'])
  for (const name of ['Buka menu', 'Notifikasi', 'Ganti tema', 'Cari menu'])
    await expect(button(page, name)).toBeHidden()
  await expect(button(page, 'Ganti peran')).toBeHidden()
  await expect(main.locator('.d20-grid button')).toHaveText([
    'Produk',
    'Keuangan',
    'Supplier',
    'Promo',
    'Komunikasi',
    'Laporan',
    'Mitra',
    'Semua Menu',
  ])
  await expect(main.locator('.tabs button')).toHaveText(['Nilai', 'Pesanan'])
  await expect(main.getByText('Rincian angka')).toHaveCount(0)
  await expect(main.getByText('Aktivitas terbaru')).toBeHidden()
  const order = await main.evaluate((el) =>
    ['h1', '.reflection', '.attention', '.d20-pins', '.plot', '.columns>.card:last-child'].map(
      (s) => el.querySelector(s)?.getBoundingClientRect().top ?? -1,
    ),
  )
  expect(order.every((y, i) => y >= 0 && (!i || y > order[i - 1]!))).toBeTruthy()
  await button(page, 'Menu profil').click()
  const profile = page.locator('#profile-short')
  await expect(profile.locator('button')).toHaveText(['Tema gelap', 'Ganti peran', 'Lihat web utama', 'Keluar'])
  expect((await profile.boundingBox())!.height).toBeLessThan(250)
  await profile.getByRole('switch').click()
  await expect(page.locator('body')).toHaveClass(/night/)
  await page.keyboard.press('Escape')
  await expect(profile).toBeHidden()
  await page.goto('/demo/0/all')
  const find = page.getByRole('searchbox', { name: 'Cari menu' })
  await expect(find).toBeVisible()
  await page.setViewportSize({ width: 390, height: 340 })
  await page.evaluate(() => window.scrollTo(0, 160))
  await expect.poll(async () => Math.abs((await page.locator('.d20-find').boundingBox())!.y)).toBeLessThan(3)
  await find.fill('pesanan')
  await page.locator('.d20-grid').getByRole('button', { name: 'Pesanan', exact: true }).click()
  await expect(page.getByLabel('Kategori pesanan')).toHaveValue('0')
  await expect(find).toHaveCount(0)
  await page.keyboard.press('Control+k')
  await expect(find).toBeFocused()
  await expect(page).toHaveURL(/all#cari$/)
})
test('D20 · menu Cepat bisa dibatalkan dan setiap aksi membuka halaman sendiri', async ({ page }) => {
  await adminPhone(page)
  const quick = button(page, 'Cepat')
  const tray = page.getByRole('dialog', { name: 'Menu Cepat' })
  const origin = (await quick.locator('span').boundingBox())!
  expect(origin.width).toBe(48)
  expect(origin.height).toBe(origin.width)
  await quick.press('Enter')
  await expect(tray).toBeVisible()
  const surface = tray.locator('.d20-island')
  await expect(surface).toHaveCSS('transform', 'none')
  const bounds = (await surface.boundingBox())!
  expect(bounds.width).toBeLessThanOrEqual(324)
  expect(bounds.height).toBe(92)
  const [left, midLeft, midRight, right] = await tray
    .locator('.d20-actions button')
    .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().top))
  expect(left).toBe(right)
  expect(midLeft).toBe(midRight)
  expect(left).toBe(midLeft)
  await expect(surface).toBeVisible()
  const anchor = (await tray.locator('.d20-close').boundingBox())!
  expect(Math.abs(origin.x - anchor.x)).toBeLessThan(3)
  expect(Math.abs(origin.y - anchor.y)).toBeLessThan(3)
  for (const name of ['Keuangan', 'Ajukan Mitra', 'POS', 'Cabang']) {
    const caption = tray.getByRole('button', { name, exact: true }).locator('span')
    await expect(caption).toBeVisible()
    await expect(caption).toHaveCSS('opacity', '1')
    await expect(caption).toHaveText(name)
  }
  await page.keyboard.press('Escape')
  await expect(quick).toBeFocused()
  await quick.click()
  await expect(tray).toBeVisible()
  await page.goBack()
  await expect(tray).toBeHidden()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [label, path] of [
    ['Keuangan', 'finance'],
    ['Ajukan Mitra', 'newInvite'],
    ['POS', 'pos'],
    ['Cabang', 'members?tab=0'],
  ] as const) {
    if (test.info().project.name === 'hp') await quick.tap()
    else await quick.click()
    await expect(tray.locator('.d20-actions button')).toHaveText([
      'Keuangan',
      'Ajukan Mitra',
      'POS',
      'Cabang',
    ])
    await expect(tray.locator('.d20-close span')).toHaveText('Cepat')
    const controls = tray.locator('.d20-actions button')
    await expect(controls).toHaveCount(4)
    await expect
      .poll(() =>
        controls.evaluateAll((buttons) =>
          buttons.every((b) => {
            const img = b.querySelector('img')
            const hit = b.getBoundingClientRect()
            return img && img.naturalWidth > 0 && img.width === 38 && hit.width >= 44 && hit.height >= 44
          }),
        ),
      )
      .toBe(true)
    await expect(tray.locator('.d20-actions svg')).toHaveCount(0)
    await tray.getByRole('button', { name: label, exact: true }).click()
    await expect(page).toHaveURL('/demo/0/' + path)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    if (path === 'pos') await expect(page.locator('.pos-layout')).toBeVisible()
    await page.goBack()
    await expect(page.getByRole('heading', { name: /Admin/ })).toBeVisible()
    await expect(tray).toBeHidden()
  }
})
test('D20 · notifikasi dan aktivitas, kategori pesanan, pencarian SKU dan tampilan stok', async ({
  page,
}) => {
  await adminPhone(page)
  await button(page, 'Aktivitas').click()
  const tabs = page.locator('main .tabs button')
  await expect(tabs).toHaveText(['Notifikasi', 'Aktivitas', 'Jejak audit'])
  await expect(tabs.first()).toHaveAttribute('aria-pressed', 'true')
  await tabs.nth(1).click()
  await expect(tabs.nth(1)).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: /Bukti diterima · #1108/ }).click()
  await expect(page.locator('h2').first()).toContainText('1108')
  await page.goto('/demo/0/orders')
  const category = page.getByLabel('Kategori pesanan')
  await category.selectOption('1')
  await expect(page).toHaveURL(/orders\?tab=1$/)
  await category.selectOption('0')
  await expect(page).toHaveURL(/orders$/)
  await page.goto('/demo/0/inventory')
  if (test.info().project.name === 'hp') await button(page, 'Persediaan').click()
  const stock = page.locator('.stock-item')
  const search = page.getByPlaceholder('Cari SKU')
  await expect(button(page, 'Daftar')).toHaveAttribute('aria-pressed', 'true')
  await search.fill('ARASS-002')
  await expect(stock).toHaveCount(1)
  await expect(stock).toHaveAccessibleName(/ARASS-002 MAJES.*Fisik.*Tertahan.*Karantina/)
  const content = (await stock.textContent())!
  await button(page, 'Grid').click()
  await expect(page.locator('.grid-view .stock-item')).toHaveText(content)
  await page.reload()
  await expect(search).toHaveValue('ARASS-002')
  await expect(button(page, 'Grid')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Daftar').click()
  await expect(page.locator('.list-view .stock-item')).toHaveText(content)
})

test('D20 · cari Leader tanpa mengirim pengajuan atau membuang isian', async ({ page }) => {
  await page.goto('/demo/0/newInvite')
  const name = page.getByLabel('Nama lengkap')
  await name.fill('Mitra Simulasi')
  const choice = page.getByRole('combobox', { name: 'Leader' })
  const previous = await choice.inputValue()
  await button(page, 'Cari leader').click()
  const search = page.getByRole('searchbox', { name: 'Cari leader' })
  await expect(search).toBeFocused()
  await search.fill('tidak ditemukan')
  await expect(page.getByText('Pilihan tidak ditemukan.')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(search).toBeHidden()
  await expect(button(page, 'Cari leader')).toBeFocused()
  await expect(choice).toHaveValue(previous)
  await button(page, 'Cari leader').click()
  await search.fill('Desi Kirana')
  await search.press('Enter')
  await expect(search).toBeHidden()
  await expect(choice.locator('option:checked')).toHaveText('Desi Kirana')
  await expect(name).toHaveValue('Mitra Simulasi')
  await expect(page).toHaveURL(/newInvite$/)
})

test('D21 · hierarki, tampilan produk dan titik tombol sidebar', async ({ page }) => {
  const desktop = test.info().project.name === 'desktop'
  const nav = page.locator('#portal-nav')
  if (desktop) {
    const fold = page.locator('.sidebar-toggle')
    const point = await fold.boundingBox()
    await fold.click()
    await expect(nav).toBeHidden()
    // Tombol memegas sesudah ditekan. Letak akhirnya harus sama.
    await expect.poll(() => fold.boundingBox()).toEqual(point)
    await fold.click()
    await expect(nav).toBeVisible()
    for (const [name, first, path] of [
      ['Inventori', 'Persediaan', 'inventory?tab=0'],
      ['Mitra', 'Semua Mitra', 'members?tab=4'],
      ['Supplier', 'Daftar Supplier', 'suppliers?tab=0'],
      ['Produk', 'Daftar produk', 'products?tab=0'],
    ] as const) {
      const parent = nav.getByRole('button', { name, exact: true })
      await parent.click()
      await expect(nav.locator('.sub').first()).toHaveText(first)
      await expect(nav.locator('.sub').first()).toHaveAttribute('aria-current', 'page')
      await expect(page).toHaveURL('/demo/0/' + path)
      await expect(page.locator('main h1')).toHaveText(first)
    }
    await nav.getByRole('button', { name: 'Riwayat harga' }).click()
    await expect(page.locator('main h1')).toHaveText('Riwayat harga')
    await nav.getByRole('button', { name: 'Produk', exact: true }).press('Enter')
    await expect(page).toHaveURL('/demo/0/products?tab=0')
    await nav.getByRole('button', { name: 'Produk', exact: true }).click()
    await expect(nav.locator('.sub')).toHaveCount(0)
    await nav.getByRole('button', { name: 'Produk', exact: true }).click()
    await expect(nav.locator('.sub').first()).toBeVisible()
  } else {
    await page.locator('.d20-grid').getByRole('button', { name: 'Produk', exact: true }).tap()
    await expect(page.locator('.module-home button')).toHaveText([
      'Daftar produk',
      'Impor produk',
      'Riwayat harga',
    ])
    await button(page, 'Daftar produk').click()
  }
  await expect(page.locator('main h1')).toHaveText('Daftar produk')
  await expect(page.locator('main .tabs')).toHaveCount(0)
  if (desktop) await expect(button(page, 'Kembali')).toHaveCount(0)
  const field = page.getByPlaceholder('Cari SKU atau produk')
  await field.fill('ARASS-002')
  await button(page, 'Grid').click()
  const row = page.locator('.product-collection.grid .product-entry')
  await expect(row).toHaveCount(1)
  await expect(row).toContainText('MAJES')
  await row.click()
  await expect(page).toHaveURL(/detail\//)
  await adminBack(page)
  await expect(field).toHaveValue('ARASS-002')
  await expect(row).toHaveCount(1)
  await button(page, 'Daftar').click()
  await expect(page.locator('.product-collection.list .product-entry')).toHaveCount(1)
})
test('D21 · tujuan utama HP, pintasan stok dan subhalaman cabang', async ({ page }) => {
  await adminPhone(page)
  for (const item of ['Aktivitas', 'Akun', 'Beranda', 'Inventori']) {
    await page
      .locator('nav')
      .getByRole('button', { name: new RegExp(item) })
      .click()
    await expect(button(page, 'Kembali')).toHaveCount(0)
  }
  await expect(page.locator('.module-stats dd')).toHaveCount(3)
  await expect(page.locator('.module-home button')).toHaveText([
    'Persediaan',
    'Mutasi stok',
    'Stok opname',
    'Karantina',
  ])
  await button(page, 'Persediaan').click()
  await expect(page.locator('.stock-item').first()).toBeVisible()
  await button(page, 'Kembali').click()
  await expect(page.locator('.module-home')).toBeVisible()
  await button(page, 'Cepat').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cabang' }).click()
  await expect(page.locator('main h1')).toHaveText('Cabang')
  await expect(page.locator('.member-navigator, .module-home')).toHaveCount(0)
  await button(page, 'Grid').click()
  const first = page.locator('.branch-collection.grid .branch-entry').first()
  const name = await first.locator('strong').innerText()
  await first.click()
  await expect(page.locator('.branch-head')).toContainText(name)
  for (const label of ['Tim', 'Stok', 'Pengalihan', 'Ringkasan']) {
    await button(page, label).click()
    await expect(button(page, label)).toHaveAttribute('aria-pressed', 'true')
  }
  await button(page, 'Kembali').click()
  await expect(first).toBeVisible()
  await button(page, 'Daftar').click()
  await expect(page.locator('.branch-collection.list')).toBeVisible()
  await button(page, 'Kembali').click()
  await expect(page.locator('main h1')).toHaveText('Inventori')
  await button(page, 'Beranda').click()
  await button(page, 'Mitra').click()
  await expect(page.locator('.module-home button')).toHaveText([
    'Semua Mitra',
    'Cabang',
    'Pengajuan Masuk',
    'Kelola akun',
    'Paket mitra',
  ])
  await button(page, 'Semua Mitra').click()
  await expect(page.locator('main')).toHaveAttribute('data-tab', '4')
  await expect(page.locator('.module-home,.member-navigator')).toHaveCount(0)
})
test('D21 · chat tanpa judul, kirim langsung, kembali ke kontak dan riwayat siaran', async ({ page }) => {
  await page.goto('/demo/0/communication')
  const contacts = page.locator('.messenger .contacts')
  await contacts.locator('.row').first().click()
  if (test.info().project.name === 'hp') {
    await expect(contacts).toBeHidden()
    await expect(page.locator('main h1')).toHaveText('Nina Marlina')
  } else await expect(contacts).toBeVisible()
  await page.getByPlaceholder('Ketik pesan').fill('Stok siap diperiksa')
  await button(page, 'Kirim').click()
  await expect(page.getByRole('log', { name: 'Pesan' })).toContainText('Stok siap diperiksa')
  await expect(page.locator('.bubble')).toContainText('Terkirim')
  await expect(page.locator('.toast')).toHaveCount(0)
  await expect(page.getByPlaceholder('Ketik pesan')).toHaveValue('')
  await adminBack(page)
  await expect(contacts).toBeVisible()
  await expect(contacts.locator('.row').first()).toContainText('Stok siap diperiksa')
  await button(page, 'Riwayat siaran').click()
  await expect(page.locator('.transcript')).not.toContainText('Stok siap diperiksa')
})

test('D22 · dokumen lunas, simulasi kanal dan penerbitan ulang setelah tujuh hari', async ({ page }) => {
  const start = new Date('2026-12-30T09:00:00+07:00')
  await page.clock.setFixedTime(start)
  await page.goto('/demo/0/order/1102')
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }),
  )
  await expect(button(page, 'Bagikan')).toHaveCount(0)
  const invoice = button(page, 'Buat Invoice')
  await invoice.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('.doc-actions button')).toHaveText(['Cetak','Unduh Invoice', 'Bagikan', 'Salin Link'])
  await expect(dialog.locator('.paper')).toContainText('MAJES')
  const original = await dialog.locator('.paper-items').innerText()
  await button(page, 'Salin Link').click()
  const field = page.getByLabel('Tautan salinan')
  const link = await field.inputValue()
  await expect(dialog).toContainText('secara manual')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(invoice).toBeFocused()
  await page.clock.setFixedTime(new Date(start.getTime() + 7 * 86400000 - 1))
  for (const channel of ['WhatsApp', 'Email']) {
    await invoice.click()
    await button(page, 'Bagikan').click()
    await button(page, channel).click()
    await expect(dialog.locator('.doc-message')).toContainText(link)
    await button(page, 'Kirim simulasi').click()
    await expect(dialog).toContainText('Pesan tidak dikirim')
    await button(page, 'Tutup').click()
    await expect(dialog).toHaveCount(0)
  }
  await button(page, 'Buat Struk').click()
  await expect(dialog.locator('.slip')).toContainText('Struk #1102')
  await button(page, 'Salin Link').click()
  expect(await field.inputValue()).not.toEqual(link)
  await page.goBack()
  await expect(dialog).toHaveCount(0)
  await page.clock.setFixedTime(new Date(start.getTime() + 7 * 86400000))
  await invoice.click()
  await button(page, 'Salin Link').click()
  await button(page, 'Buka riwayat pesanan').click()
  await button(page, 'Terbitkan ulang Invoice').click()
  expect(await dialog.locator('.paper-items').innerText()).toBe(original)
  await button(page, 'Terbitkan ulang').click()
  const renewed = await field.inputValue({ timeout: 15000 })
  expect(renewed).not.toBe(link)
  await page.goto(link)
  await expect(page.locator('main')).toContainText('kedaluwarsa')
  await expect(page.locator('.paper')).toHaveCount(0)
  await page.goto(renewed)
  await expect(page.locator('.paper-foot')).toContainText('6 Jan 2027')
  await expect(page.locator('.paper dl').first()).toContainText('30 Des 2026')
})
