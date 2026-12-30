import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test, expect, type Page } from '@playwright/test'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first()
async function choose(page: Page, name: string) {
  await button(page, 'Ganti peran').click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: new RegExp(name) })
    .click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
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
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Nadia/ })).toBeVisible()
})
test('U31 U36 U41 U51 U54 U55 · akses semua peran dan isolasi navigasi', async ({ page }) => {
  await button(page, 'Ganti tema').click()
  await expect(page.locator('body')).toHaveClass(/night/)
  await button(page, 'Cari menu').click()
  await page.getByRole('searchbox').fill('Pengajuan')
  await expect(page.getByRole('dialog')).toContainText('Pengajuan')
  await page.keyboard.press('Escape')
  await expect(button(page, 'Cari menu')).toBeFocused()
  const trigger = button(page, 'Ganti peran')
  if (test.info().project.name === 'hp') await trigger.tap()
  else {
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
  await page.getByRole('button', { name: /^4 Pengajuan Mitra/ }).click()
  await expect(page.getByRole('heading', { name: 'Form Pengajuan Mitra' })).toBeVisible()
  await button(page, 'Lihat Pengajuan Masuk').click()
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
  await button(page, 'Keranjang · 1').click()
  await button(page, 'Checkout').click()
  await page.getByLabel('Metode penerimaan').selectOption({ label: 'Ambil sendiri' })
  await button(page, 'Buat pesanan').click()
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
})
test('U56 U62 · POS tunai dan struk', async ({ page }) => {
  await button(page, 'POS').click()
  await button(page, 'Tambah Paket Daily Care').click()
  await button(page, 'Bayar').click()
  await expect(page.getByText('QRIS')).toHaveCount(0)
  await page.getByLabel('Diterima').fill('210000')
  await button(page, 'Simpan transaksi').click()
  await expect(page.getByText('Rp10.000', { exact: true })).toBeVisible()
  await expect(button(page, 'Cetak thermal')).toBeVisible()
})
test('U03 U36 · pelanggan dan sesi privat', async ({ page }) => {
  await choose(page, 'Pelanggan')
  await button(page, 'Tambah').click()
  await choose(page, 'Agen Independen')
  await button(page, 'Katalog').click()
  await expect(button(page, 'Keranjang · 0')).toBeVisible()
  await choose(page, 'Pelanggan')
  await expect(button(page, 'Keranjang · 1')).toBeVisible()
  await choose(page, 'Halaman login')
  await button(page, 'Pelanggan').click()
  await button(page, 'Daftar pelanggan').click()
  await page.getByLabel('Nama lengkap').fill('Uji')
  await page.getByLabel('Nomor HP').fill('081200101001')
  await page.getByLabel('Email', { exact: true }).fill('baru@example.invalid')
  await button(page, 'Daftar').click()
  await expect(button(page, 'Keranjang · 0')).toBeVisible()
})
test('U22 U24 · penawaran pasokan tampil di pusat', async ({ page }) => {
  await choose(page, 'Supplier')
  await button(page, 'Ajukan Penawaran').click()
  await page.getByLabel('Jumlah').fill('20')
  await page.getByLabel('Catatan').fill('Pengujian PO')
  await button(page, 'Kirim penawaran').click()
  await choose(page, 'Admin Pusat')
  await button(page, 'Cari menu').click()
  await page.getByRole('dialog').getByText('Penawaran Masuk', { exact: true }).click()
  await page
    .getByRole('button', { name: /Olive Oil Soap/ })
    .first()
    .click()
  await expect(page.getByText('Pengujian PO')).toBeVisible()
  await button(page, 'Terima dan buat PO').click()
  await expect(page.getByText('0 / 20')).toBeVisible()
})

test('U38 U39 · dokumen PDF dan lembar kerja lokal', async ({ page }) => {
  await page.goto('/demo/0/order/1108')
  const pdf = page.waitForEvent('download', { timeout: 15000 })
  await button(page, 'Unduh PDF').click()
  expect((await pdf).suggestedFilename()).toBe('Invoice-1108-v1.pdf')
  await page.goto('/demo/0/finance')
  await page.getByText('Rincian dan ekspor', { exact: true }).click()
  const spreadsheet = page.waitForEvent('download', { timeout: 15000 })
  await button(page, 'Ekspor Excel').click()
  expect((await spreadsheet).suggestedFilename()).toBe('Keuangan.xlsx')
})
test('U31 U41 · navigasi kembali dan filter per akun', async ({ page }) => {
  await choose(page, 'Agen Terafiliasi')
  await button(page, 'Katalog').click()
  await page.getByRole('searchbox').fill('Teh')
  await page.getByRole('button', { name: /Teh Herbal/ }).click()
  await button(page, 'Kembali').click()
  await expect(page.getByRole('searchbox')).toHaveValue('Teh')
  await page.reload()
  await expect(page.getByRole('searchbox')).toHaveValue('Teh')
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
  await button(page, 'Kembali').click()
  await expect(page.getByText('2 cabang teratas')).toBeVisible()
  await button(page, 'Ganti peran').click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Kepala Cabang/ })
    .click()
  await expect(page.getByRole('status')).toContainText('Akun tidak aktif')
})
test('U18 U40 U50 · opname dan WhatsApp memakai satu transaksi', async ({ page }) => {
  await page.goto('/demo/0/count')
  await page.getByRole('button', { name: /Paket Daily Care/ }).click()
  await page.getByLabel('Jumlah fisik').fill('43')
  await page.getByLabel('Alasan mutasi').fill('Pesanan via percakapan')
  await page.getByLabel('Penyelesaian').selectOption('POS WhatsApp')
  await button(page, 'Simpan mutasi').click()
  await expect(page.getByLabel('Sumber penjualan')).toHaveValue('WhatsApp')
  await page.getByLabel('Diterima').fill('1000000')
  await page.context().setOffline(true)
  try {
    await button(page, 'Simpan transaksi').click()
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
  await page.goto('/demo/0/count')
  await expect(page.getByRole('button', { name: /Paket Daily Care/ })).toContainText('Fisik 43')
})
test('U26 · satu siaran bagi anggota yang terpilih dua kali', async ({ page }) => {
  await page.goto('/demo/0/communication')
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
  await button(page, 'Ganti peran').click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Leader/ })
    .click()
  await expect(page.getByRole('dialog')).toContainText('Pertemuan mitra')
  await button(page, 'Buka pesan').click()
  await expect(page.getByText('Sesi simulasi')).toBeVisible()
})
test('U31 U41 U57 · lima harga positif dan draf pada 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/demo/0/products')
  await button(page, 'Tambah produk').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('SKU').fill('TES-01')
  await dialog.getByLabel('Nama produk').fill('Produk contoh')
  await dialog.getByLabel('Kategori').fill('Uji')
  const values = dialog.locator('input[name^=t]')
  await expect(values).toHaveCount(5)
  for (let i = 0; i < 4; i++) await values.nth(i).fill('5000')
  await button(page, 'Simpan produk').click()
  await expect(values.last()).toBeFocused()
  await page.keyboard.press('Escape')
  await button(page, 'Ganti tema').click()
  await button(page, 'Tambah produk').click()
  await expect(dialog.getByLabel('SKU')).toHaveValue('TES-01')
  await values.last().fill('5000')
  await button(page, 'Simpan produk').click()
  await expect(page.getByText('Produk contoh')).toBeVisible()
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
  await button(page, 'Ganti tema').click()
  expect(await page.locator('.reflection').innerText()).toBe(slot)
  await choose(page, 'Leader')
  await expect(page.locator('h1')).toHaveText(/Amelia/)
  await expect(page.locator('h1')).not.toContainText('Nadia')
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
  await expect(page.getByText('Disetujui', { exact: true })).toBeVisible()
  await choose(page, 'Halaman login')
  await page.getByLabel('Akun demo').selectOption({ label: 'Agen Terafiliasi' })
  await page.getByLabel('Username atau nomor HP').fill(email)
  await button(page, 'Masuk').click()
  await expect(page.getByRole('dialog')).toContainText('Aktivasi akun')
  await page.getByLabel('Sandi demo baru').fill('data-simulasi')
  await button(page, 'Aktifkan').click()
  await expect(page.locator('h1')).toContainText('Rina')
  await choose(page, 'Halaman login')
  await button(page, 'Lupa kata sandi?').click()
  await page.getByLabel('Akun demo').selectOption({ label: 'Agen Terafiliasi' })
  await page.getByLabel('Email', { exact: true }).fill(email)
  await button(page, 'Kirim tautan pemulihan').click()
  await button(page, 'Buka kotak simulasi').click()
  await page.getByLabel('Sandi demo baru').fill('contoh-simulasi')
  await button(page, 'Buat sandi').click()
  await expect(page.locator('h1')).toHaveText('Selamat datang')
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain('contoh-simulasi')
})

test('U08 U31 · paket penerima dapat diubah tanpa mengurangi stok cabang', async ({ page }) => {
  await choose(page, 'Agen Terafiliasi')
  await page.goto('/demo/3/packdetail/1')
  await button(page, 'Terima').click()
  await expect(page.locator('output').first()).toHaveText('2')
  await button(page, 'Kurangi').click()
  await expect(page.locator('output').first()).toHaveText('1')
  await choose(page, 'Kepala Cabang')
  await page.goto('/demo/1/inventory')
  await expect(page.getByRole('button', { name: /Herbal Cleanser/ })).toContainText('Fisik 15')
})

test('U38 U39 U62 · salinan privat dan cetak ulang tidak mengubah pesanan', async ({ page }) => {
  await page.goto('/demo/0/order/1108')
  await button(page, 'Bagikan').click()
  const link = await page.getByLabel('Tautan salinan').inputValue()
  await page.keyboard.press('Escape')
  await page.goto(link)
  await expect(page.locator('h2').first()).toContainText('1108')
  await page.evaluate(() => {
    window.print = () => {
      document.body.dataset.prints = String(Number(document.body.dataset.prints ?? 0) + 1)
    }
  })
  const print = button(page, 'Cetak / PDF')
  await print.scrollIntoViewIfNeeded()
  await print.focus()
  const snapshot = () =>
    page.evaluate(() => ({
      data: Object.fromEntries(
        Object.entries(sessionStorage).filter(([key]) => !key.startsWith('scroll:')),
      ),
      position: window.scrollY,
    }))
  const before = await snapshot()
  expect(Object.keys(before.data).some((key) => key.startsWith('sahara.demo.'))).toBe(true)
  await print.press('Enter')
  await print.press('Enter')
  await expect(page.locator('body')).toHaveAttribute('data-prints', '2')
  expect(await snapshot()).toEqual(before)
  await choose(page, 'Supplier')
  await page.goto(link)
  await expect(page.getByText('Rekening tujuan', { exact: true })).toHaveCount(0)
  await expect(button(page, 'Unduh PDF')).toHaveCount(0)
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
      [
        'SKU',
        'Nama',
        'Satuan',
        'Standar',
        'Kepala Cabang',
        'Leader',
        'Agen Terafiliasi',
        'Agen Independen',
      ],
      ['CEK-01', 'Satu', 'buah', ...price],
      ['CEK-02', 'Dua', 'buah', ...price],
    ]
    if (error) data.push(['ARA-001', 'Konflik', 'buah', ...price])
    workbook.addWorksheet('Produk').addRows(data)
    await page.getByLabel('Pilih berkas Excel').setInputFiles({
      name: error ? 'cek.xlsx' : 'valid.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from(await workbook.xlsx.writeBuffer()),
    })
  }
  await page.goto('/demo/0/import')
  await upload(true)
  await expect(page.getByText('Valid', { exact: true })).toHaveCount(2)
  await expect(page.getByText('Periksa SKU atau harga')).toHaveCount(1)
  await expect(button(page, 'Terapkan impor')).toBeDisabled()
  await upload(false)
  await expect(button(page, 'Terapkan impor')).toBeEnabled()
  await button(page, 'Terapkan impor').click()
  await expect(page.getByText('Satu', { exact: true })).toHaveCount(1)
  await page.goto('/demo/0/import')
  await upload(false)
  await expect(page.getByText('Periksa SKU atau harga')).toHaveCount(2)
  await expect(button(page, 'Terapkan impor')).toBeDisabled()
})

test('U08 U31 · pratinjau paket beberapa produk dan status dilihat per penerima', async ({ page }) => {
  await choose(page, 'Kepala Cabang')
  await page.goto('/demo/1/pack')
  await page.getByLabel('Nama paket').fill('Paket uji cabang')
  await page.getByLabel('Dimas Putra').check()
  await page.getByLabel('Olive Oil Soap').fill('1')
  await page.getByLabel('Body Wash Natural').fill('2')
  await button(page, 'Pratinjau penawaran').click()
  await expect(page.getByRole('dialog')).toContainText('Rp246.500')
  await button(page, 'Kirim penawaran').click()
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
  await page.getByRole('button', { name: /Bukti diterima/ }).click()
  await expect(page.locator('h2').first()).toContainText('1108')
})

test('U21 U24 U36 · dua pemasok dengan SKU sama tidak saling melihat PO atau katalog privat', async ({
  page,
}) => {
  await button(page, 'Ganti peran').click()
  await page.getByText('Akun demo lainnya').click()
  await page.getByRole('button', { name: /Laras Natura/ }).click()
  await expect(page.getByRole('heading', { name: /Laras/ })).toBeVisible()
  await page.goto('/demo/22/supply')
  await expect(page.getByText('Rp21.500', { exact: true })).toBeVisible()
  await expect(page.getByText('Herbal Cleanser', { exact: true })).toHaveCount(0)
  await page.goto('/demo/22/edit/0')
  await expect(page.getByLabel('Harga pasokan')).toHaveCount(0)
  await page.goto('/demo/22/podetail/1')
  await expect(page.getByText('Herbal Cleanser')).toHaveCount(0)
  await page.goto('/demo/22/sdetail/1')
  await expect(page.getByText('Stok siap')).toHaveCount(0)
  await choose(page, 'Supplier')
  await page.goto('/demo/5/supply')
  await expect(page.getByText('Rp20.000', { exact: true })).toBeVisible()
  await expect(page.getByText('Rp21.500', { exact: true })).toHaveCount(0)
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
        for (let i = 1; i < qty; i++) routes.push(p + '?tab=' + i)
      }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if ((page.viewportSize()?.width ?? 0) > 899) await button(page, 'Mode HP').click()
    else await button(page, 'Ganti tema').click()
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
        await expect(page.locator('main')).toHaveAttribute('data-view', path.split('/')[0]!.split('?')[0]!)
        await expect(page.locator('main')).toHaveAttribute(
          'data-tab',
          path.split('?tab=')[1] ?? (path === 'orders' && !id ? '1' : '0'),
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
          await expect(page.locator('main')).toContainText('Penawaran Olive Oil Soap')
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
  await button(page, 'Pelanggan').click()
  await button(page, 'Daftar pelanggan').click()
  await page.getByLabel('Nama lengkap').fill('Pelanggan Simulasi')
  await page.getByLabel('Nomor HP').fill('081200555019')
  await page.getByLabel('Email', { exact: true }).fill('coba019@example.test')
  await button(page, 'Daftar').click()
  await button(page, 'Tambah').click()
  await button(page, 'Keranjang · 1').click()
  await button(page, 'Checkout').click()
  await page.getByLabel('Alamat', { exact: true }).fill('Jalan Contoh')
  await page.getByLabel('Kode pos').fill('57141')
  await expect(page.getByText('Rp9.000', { exact: true })).toBeVisible()
  await page.getByLabel(/Saya menyetujui/).check()
  await page.getByLabel('Kode promo').fill('HEMAT10')
  await expect(page.getByLabel(/Saya menyetujui/)).not.toBeChecked()
  await page.getByLabel(/Saya menyetujui/).check()
  await button(page, 'Buat pesanan').click()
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
  await expect(page.getByText('Disetujui', { exact: true })).toBeVisible()
  await choose(page, 'Halaman login')
  await page.getByLabel('Akun demo').selectOption({ label: 'Agen Terafiliasi' })
  await page.getByLabel('Username atau nomor HP').fill(email)
  await button(page, 'Masuk').click()
  await expect(page.getByRole('dialog')).toContainText('Pemulihan akun')
  await page.getByLabel('Sandi demo baru').fill('uji-pemulihan')
  await button(page, 'Buat sandi').click()
  await expect(page.locator('h1')).toContainText('Dimas')
  await page.reload()
  await expect(page.locator('h1')).toContainText('Dimas')
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain('uji-pemulihan')
})
test('U37 U55 · lewati antrean dan buka kembali pesanan yang belum diproses', async ({ page }) => {
  await page
    .getByRole('button', { name: /4 Pesanan Perlu Ditinjau/ })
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
  await button(page, 'Ganti peran').click()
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
  await dialog.getByLabel('Jumlah').fill('8')
  await dialog.getByLabel('Referensi penerimaan').fill('KIRIM-2')
  await dialog.getByLabel('Biaya angkut pembelian').fill('5000')
  await confirmDialog(page, 'Terima barang')
  await expect(page.getByText('20 dari 40 diterima')).toBeVisible()
  await button(page, 'Revisi PO').click()
  await dialog.getByLabel('Jumlah').fill('30')
  await dialog.getByLabel('Harga satuan').fill('41000')
  await dialog.getByLabel('Alasan atau referensi').fill('Ubah sisa')
  await confirmDialog(page, 'Revisi PO')
  await expect(page.getByText('Rp1.250.000', { exact: true })).toBeVisible()
  await button(page, 'Tutup sisa').click()
  await dialog.getByLabel('Alasan atau referensi').fill('Barang tidak tersedia')
  await confirmDialog(page, 'Tutup sisa')
  await expect(page.getByText('Selesai Sebagian')).toBeVisible()
  await expect(page.locator('.row').filter({ hasText: 'Refund tertunda' })).toContainText('Rp840.000')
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
  await confirmDialog(page, 'Setujui retur')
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
  await expect(page.getByText('Agen · 30', { exact: true })).toBeVisible()
  await expect(page.getByText('Baru bergabung', { exact: true })).toBeVisible()
  await button(page, 'Berikutnya').click()
  await expect(page.getByText('Baru bergabung', { exact: true })).toHaveCount(0)
  await page.getByLabel('Cabang', { exact: true }).selectOption('Solo')
  await expect(page.getByText('Agen · 5', { exact: true })).toBeVisible()
  await expect(button(page, 'Berikutnya')).toHaveCount(0)
  await page.getByRole('button', { name: /Dimas Putra Agen/ }).click()
  await button(page, 'Kembali').click()
  await expect(page.getByLabel('Cabang', { exact: true })).toHaveValue('Solo')
  await page.goto('/demo/0/members?tab=2')
  await expect(page.getByText('Leader · 12', { exact: true })).toBeVisible()
  await button(page, 'Berikutnya').click()
  await expect(page.getByText('Hana Asri', { exact: true })).toBeVisible()
  await button(page, 'Sebelumnya').click()
  await expect(page.getByText('Amelia Rani', { exact: true })).toBeVisible()
})

test('U13 U34 U55 · satu antrean per invoice pusat, dua bukti dan satu tugas cabang', async ({ page }) => {
  await expect(page.getByRole('button', { name: /2 Bukti Bayar Perlu Diverifikasi/ }).first()).toBeVisible()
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
    .getByRole('button', { name: /3 Bukti Bayar Perlu Diverifikasi/ })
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
  await expect(page.getByRole('button', { name: /2 Bukti Bayar Perlu Diverifikasi/ }).first()).toBeVisible()
})
test('U29 U36 · pencabutan batas POS tidak mengaktifkan izin pemesanan yang masih dibatasi', async ({
  page,
}) => {
  const dialog = page.getByRole('dialog')
  await page.goto('/demo/0/member/3')
  for (const right of ['POS', 'Pesanan']) {
    await button(page, 'Kelola akun').click()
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
  await button(page, 'Kelola akun').click()
  await dialog.getByRole('button', { name: /Evaluasi POS.*Cabut/ }).click()
  await expect(dialog).toHaveCount(0)
  await choose(page, 'Agen Terafiliasi')
  await page.goto('/demo/3/pos')
  await expect(button(page, 'Bayar · 0')).toBeVisible()
  await page.goto('/demo/3/orders')
  await expect(page.getByText(/Akses ditolak. Pilih/)).toBeVisible()
})

test('U36 U56 U62 · Pesanan Baru pusat memakai satu keranjang POS dan menjaga riwayat pelanggan', async ({
  page,
}) => {
  await page.goto('/demo/0/orders')
  await expect(
    page.locator('main').getByRole('button', { name: 'Pesanan Masuk', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await page.locator('main').getByRole('button', { name: 'Pesanan Baru', exact: true }).click()
  await button(page, 'Tambah Paket Daily Care').click()
  await page.goto('/demo/0/pos')
  await button(page, 'Bayar').click()
  await page.getByLabel('Sumber penjualan').selectOption('WhatsApp')
  await page.getByLabel('Diterima').fill('200000')
  await button(page, 'Simpan transaksi').click()
  await expect(page.locator('main')).toContainText('WhatsApp')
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
  await button(page, 'Keranjang · 1').click()
  await button(page, 'Checkout').click()
  await page.getByLabel('Metode penerimaan').selectOption('Ambil sendiri')
  await page.getByLabel('Kode promo').fill('MITRA10')
  await expect(page.getByText('Rp17.000', { exact: true })).toBeVisible()
  await expect(page.getByText('Rp153.000', { exact: true })).toBeVisible()
  await button(page, 'Buat pesanan').click()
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
  await expect(page.getByText('BSI · 0001001', { exact: true })).toBeVisible()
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
  await expect(page.locator('.big').first()).toHaveText('Rp17.000')
  await page.getByRole('button', { name: /#1106 Solo/ }).click()
  await dialog.getByLabel('Nominal').fill('10000')
  await confirmDialog(page, 'Terapkan')
  await expect(page.locator('.big').first()).toHaveText('Rp7.000')
  await choose(page, 'Kepala Cabang')
  await page.goto('/demo/1/order/1106')
  await expect(page.getByText('Rp64.500', { exact: true })).toBeVisible()
  await button(page, 'Batalkan').click()
  await dialog.getByLabel('Catatan').fill('Restok ditunda')
  await confirmDialog(page, 'Batalkan')
  await page.goto('/demo/1/voucher')
  await expect(page.locator('.big').first()).toHaveText('Rp17.000')
  await expect(page.getByText(/Dilepas/)).toBeVisible()
})
test('U26 U27 U31 U41 · drawer, renungan, notifikasi pemasok dan bantuan pelanggan', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  if (test.info().project.name === 'desktop') await button(page, 'Mode HP').click()
  await button(page, 'Buka menu').click()
  await dialog.getByRole('searchbox').fill('Promo')
  await expect(dialog.getByRole('button', { name: /Promo/ }).first()).toBeVisible()
  await dialog.getByRole('button', { name: 'Tutup' }).click()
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
  await expect(page.getByText('12 dari 40 diterima', { exact: true })).toBeVisible()
  await choose(page, 'Pelanggan')
  await page.goto('/demo/6/help')
  await page.getByLabel('Pesan', { exact: true }).fill('Simulasi bantuan')
  await button(page, 'Pratinjau WhatsApp').click()
  await expect(dialog).toContainText('Pesan tidak dikirim.')
  await expect(dialog).toContainText('Simulasi bantuan')
})
