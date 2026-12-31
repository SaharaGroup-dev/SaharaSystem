import { resolve } from 'node:path'
import { openCart, placeOrder, submitOrder, toPromo, toReview } from './belanja'
import { test, expect, type Page } from '@playwright/test'

const byName = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first()
const identity = 'Email, username, atau nomor HP'
const contoh = 'simulasi-sahara'
const baru = 'kebun teh di lereng gunung'

async function signIn(page: Page, who: string, password: string) {
  await page.getByLabel(identity).fill(who)
  await page.getByLabel('Kata sandi', { exact: true }).fill(password)
  await byName(page, 'Masuk').click()
}

test('D29 · satu form login membawa setiap akun ke halamannya', async ({ page }) => {
  for (const [who, path] of [
    ['demo0@example.invalid', '/demo/0/home'],
    ['08120000101', '/demo/1/home'],
    ['+62 812 0000 102', '/demo/2/home'],
    ['demo5@example.invalid', '/demo/5/home'],
    ['pelanggan@example.com', '/demo/6/catalog'],
  ] as const) {
    await page.goto('/login')
    await expect(page.getByLabel('Akun demo')).toHaveCount(0)
    await signIn(page, who, contoh)
    await expect(page).toHaveURL(path)
  }
})

test('D29 · tautan yang dibuka sebelum masuk dilanjutkan untuk pemiliknya', async ({ page }) => {
  await page.goto('/login')
  await page.evaluate(() => sessionStorage.setItem('persona', '-1'))
  await page.goto('/demo/3/inventory')
  await signIn(page, 'demo3@example.invalid', contoh)
  await expect(page).toHaveURL('/demo/3/inventory')
})

test('D29 · sandi salah ditolak, tombol tidak bergeser, lalu ada jeda', async ({ page }) => {
  // Tanpa animasi masuk kartu, supaya yang terukur hanya tata letaknya.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/login')
  const submit = byName(page, 'Masuk')
  await page.evaluate(() => document.fonts.ready)
  const place = async () =>
    Math.round((await submit.boundingBox())!.y + (await page.evaluate(() => window.scrollY)))
  const before = await place()
  await signIn(page, 'demo2@example.invalid', 'salah-total')
  const alert = page.getByRole('alert')
  await expect(alert).toHaveText('Akun atau kata sandi tidak cocok.')
  expect(await place()).toBe(before)
  await signIn(page, 'tidak.ada@example.test', 'salah-total')
  await expect(alert).toHaveText('Akun atau kata sandi tidak cocok.')
  for (let i = 0; i < 4; i++) {
    await signIn(page, 'demo2@example.invalid', 'salah-total')
    await expect(submit).toBeEnabled()
    await expect(alert).toBeVisible()
  }
  await page.reload()
  await signIn(page, 'demo2@example.invalid', contoh)
  await expect(alert).toContainText('Terlalu banyak percobaan')
})

test('D29 · lupa kata sandi sampai masuk lagi, dan tautan hanya sekali pakai', async ({ page }) => {
  await page.goto('/login')
  await byName(page, 'Lupa kata sandi?').click()
  await expect(page).toHaveURL('/forgot')
  // Akun yang tidak dikenal mendapat jawaban yang sama, tanpa email.
  await page.getByLabel(identity).fill('tidak.ada@example.test')
  await byName(page, 'Kirim tautan').click()
  const answer = page.locator('.login-answer')
  await expect(answer).toContainText('Jika akun terdaftar')
  const text = await answer.innerText()
  await expect(page.getByText('Kotak email simulasi · 0')).toBeVisible()
  await byName(page, 'Pakai akun lain').click()
  await page.getByLabel(identity).fill('08120000103')
  await byName(page, 'Kirim tautan').click()
  await expect(answer).toHaveText(text.replace(/\n+/g, ''))
  await page.getByText('Kotak email simulasi · 1').click()
  await page.getByRole('button', { name: /demo3@example.invalid/ }).click()
  const link = page.url()
  const first = page.getByLabel('Kata sandi baru', { exact: true }),
    second = page.getByLabel('Ulangi kata sandi baru', { exact: true })
  await first.fill('terlalu pendek')
  await second.fill('terlalu pendek')
  await byName(page, 'Simpan kata sandi').click()
  await expect(page.getByRole('alert')).toHaveText('Gunakan minimal 15 karakter.')
  await first.fill(baru)
  await second.fill(baru + '!')
  await byName(page, 'Simpan kata sandi').click()
  await expect(page.getByRole('alert')).toHaveText('Kedua kata sandi harus sama.')
  await second.fill(baru)
  // Sandi yang sedang ditampilkan tetap tidak masuk draf.
  await byName(page, 'Lihat kata sandi baru').click()
  await expect(first).toHaveAttribute('type', 'text')
  await byName(page, 'Simpan kata sandi').click()
  await expect(page.getByLabel(identity)).toHaveValue('demo3@example.invalid')
  await page.getByLabel('Kata sandi', { exact: true }).fill(contoh)
  await byName(page, 'Masuk').click()
  await expect(page.getByRole('alert')).toHaveText('Akun atau kata sandi tidak cocok.')
  await page.getByLabel('Kata sandi', { exact: true }).fill(baru)
  await byName(page, 'Masuk').click()
  await expect(page).toHaveURL('/demo/3/home')
  expect(await page.evaluate(() => JSON.stringify([sessionStorage, localStorage]))).not.toContain(baru)
  await page.goto(link)
  await expect(answer).toContainText('Tautan tidak berlaku')
  await byName(page, 'Minta tautan baru').click()
  await expect(page).toHaveURL('/forgot')
})

test('D29 · ganti kata sandi meminta sandi sekarang dan tidak menyimpan draf', async ({ page }) => {
  await page.goto('/login')
  await signIn(page, 'demo4@example.invalid', contoh)
  await expect(page).toHaveURL('/demo/4/home')
  await page.goto('/demo/4/security')
  const current = page.getByLabel('Kata sandi sekarang', { exact: true })
  await current.fill('bukan sandi saya')
  await page.getByLabel('Kata sandi baru', { exact: true }).fill(baru)
  await page.getByLabel('Ulangi kata sandi baru', { exact: true }).fill(baru)
  await byName(page, 'Lihat kata sandi baru').click()
  await byName(page, 'Ubah kata sandi').click()
  await expect(page.getByRole('alert')).toHaveText('Kata sandi sekarang tidak cocok.')
  expect(await page.evaluate(() => JSON.stringify([sessionStorage, localStorage]))).not.toContain(baru)
  await current.fill(contoh)
  await byName(page, 'Ubah kata sandi').click()
  await expect(page.getByText('Kata sandi diubah. Tautan lama dicabut.')).toBeVisible()
  await expect(current).toHaveValue('')
})

/** Tab baru langsung memakai akun contoh ini. */
const as = (page: Page, id: number) =>
  page.addInitScript((who) => {
    sessionStorage.persona ??= String(who)
  }, id)
async function openPay(page: Page, id: number, ...items: string[]) {
  await as(page, id)
  await page.goto('/demo/' + id + '/pos')
  for (const item of items) await byName(page, 'Tambah ' + item).click()
  const tray = page.getByRole('button', { name: /Lihat Keranjang/ })
  if (await tray.isVisible()) await tray.click()
  await byName(page, 'Bayar').click()
}

test('D29 · QRIS diatur dari kasir tanpa kehilangan keranjang', async ({ page }) => {
  await openPay(page, 1, 'MATARA', 'MAJES')
  await page.getByRole('radio', { name: /QRIS/ }).click()
  const show = page.getByRole('button', { name: 'Tampilkan QRIS Rp798.000' })
  await expect(show).toBeDisabled()
  await byName(page, 'Atur sekarang').click()
  await byName(page, 'Lihat contoh QRIS').click()
  await byName(page, 'Gunakan contoh').click()
  await byName(page, 'Simpan QRIS').click()
  await expect(page).toHaveURL('/demo/1/pos?step=bayar')
  await expect(page.getByRole('radio', { name: 'QRIS' })).toBeChecked()
  await show.click()
  await expect(page.getByRole('timer')).toContainText(/1[45]:\d\d/)
  // QR dibatalkan: barang kembali ke keranjang, lalu dibayar tunai.
  await byName(page, 'Batalkan QRIS').click()
  await byName(page, 'Ganti cara bayar').click()
  await page.getByRole('radio', { name: 'Tunai' }).click()
  await page.getByLabel('Uang diterima').fill('800000')
  await expect(page.locator('.pos-change')).toContainText('Rp2.000')
  await byName(page, 'Terima Rp798.000 dan serahkan').click()
  await expect(page.locator('.print-question')).toContainText('Transaksi selesai')
})

test('D29 · QR kedaluwarsa menawarkan QR baru', async ({ page }) => {
  await page.clock.install()
  await openPay(page, 1, 'MATARA')
  await page.getByRole('radio', { name: /QRIS/ }).click()
  await byName(page, 'Atur sekarang').click()
  await byName(page, 'Lihat contoh QRIS').click()
  await byName(page, 'Gunakan contoh').click()
  await byName(page, 'Simpan QRIS').click()
  await byName(page, 'Tampilkan QRIS Rp399.000').click()
  await expect(page.getByRole('timer')).toBeVisible()
  await page.clock.fastForward('15:05')
  await expect(page.getByRole('timer')).toHaveCount(0)
  await byName(page, 'Buat QR baru').click()
  await expect(page.getByRole('timer')).toContainText(/1[45]:\d\d/)
})

test('D29 · retur sebagian mengembalikan uang dan stok', async ({ page }) => {
  await openPay(page, 1, 'MATARA', 'MAJES')
  await byName(page, 'Uang pas').click()
  await byName(page, 'Terima Rp798.000 dan serahkan').click()
  await byName(page, 'Retur barang').click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('button', { name: 'Pilih barang yang diretur' })).toBeVisible()
  await sheet.getByRole('button', { name: 'Tambah retur MAJES' }).click()
  await sheet.getByLabel('Alasan').fill('ya')
  await sheet.getByRole('button', { name: 'Kembalikan Rp399.000' }).click()
  await expect(sheet.getByRole('alert')).toContainText('5 karakter')
  await sheet.getByLabel('Alasan').fill('Segel rusak saat dibuka')
  await sheet.getByRole('button', { name: 'Kembalikan Rp399.000' }).click()
  await expect(sheet).toHaveCount(0)
  await page.goto('/demo/1/pos')
  await expect(byName(page, 'Tambah MAJES')).toContainText('15 tersedia')
  await expect(byName(page, 'Tambah MATARA')).toContainText('5 tersedia')
})

test('D29 · peramban tanpa Bluetooth menjelaskan jalur cetak lain', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['bluetooth', 'serial'])
      Object.defineProperty(navigator, name, { configurable: true, value: undefined })
  })
  await as(page, 2)
  await page.goto('/demo/2/pos')
  await page.getByRole('button', { name: 'Printer memakai dialog cetak' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toContainText('iPhone')
  await expect(sheet.getByRole('button', { name: /Bluetooth|USB/ })).toHaveCount(0)
  await sheet.getByRole('button', { name: '80 mm' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Printer memakai dialog cetak' }).click()
  await expect(sheet.getByRole('button', { name: '80 mm' })).toHaveAttribute('aria-pressed', 'true')
})

/** Buka portal sebagai akun lain dalam tab yang sama, jadi datanya tetap satu. */
async function become(page: Page, id: number, path: string) {
  await page.evaluate((who) => sessionStorage.setItem('persona', String(who)), id)
  await page.goto('/demo/' + id + '/' + path)
}
async function sendProof(page: Page, amount?: string) {
  await byName(page, 'Kirim bukti').click()
  const sheet = page.getByRole('dialog')
  await sheet.locator('input[type=file]').setInputFiles(resolve('apps/web/public/aset/p0.webp'))
  if (amount) await sheet.getByLabel('Nominal transfer').fill(amount)
  await sheet.getByRole('button', { name: 'Kirim bukti', exact: true }).click()
  await expect(sheet).toHaveCount(0)
}

test('D29 · checkout menjaga isian per langkah dan menyimpan alamat', async ({ page }) => {
  await as(page, 3)
  await page.goto('/demo/3/catalog')
  await byName(page, 'Tambah').click()
  await page.getByLabel('Jumlah MATARA').fill('3')
  await page.keyboard.press('Enter')
  await expect(page.locator('.tray')).toContainText('Rp1.017.450')
  await openCart(page)
  await byName(page, 'Checkout').click()
  await page.getByLabel('Kota dan kecamatan').fill('Solo, Laweyan')
  await page.getByLabel('Kode pos').fill('57141')
  await toPromo(page)
  await page.locator('.promo-card').filter({ hasText: 'MITRA10' }).click()
  await toReview(page)
  if (test.info().project.name === 'hp') {
    await expect(page.locator('.checkout')).toContainText('Laweyan')
    await page.goBack()
    await page.goBack()
    await expect(page.getByLabel('Kode pos')).toHaveValue('57141')
    await toPromo(page)
    await toReview(page)
  }
  await submitOrder(page)
  await expect(page).toHaveURL(/order\/\d+$/)
  await expect(page.locator('.order-next')).toContainText('Menunggu Cabang Solo')
  await page.goto('/demo/3/catalog')
  await byName(page, 'Tambah').click()
  await openCart(page)
  await byName(page, 'Checkout').click()
  await expect(page.getByRole('radio', { name: /57141/ })).toHaveAttribute('aria-checked', 'true')
  await placeOrder(page)
  await expect(page).toHaveURL(/order\/\d+$/)
})

test('D29 · kurang bayar ditagih sisanya, lebih bayar masuk refund', async ({ page }) => {
  await as(page, 6)
  await page.goto('/demo/6/order/1117')
  await sendProof(page, '100000')
  await become(page, 0, 'order/1117')
  const sheet = page.getByRole('dialog')
  await byName(page, 'Verifikasi transfer').click()
  await sheet.getByLabel('Referensi mutasi').fill('KURANG-1')
  const rest = sheet.getByRole('button', { name: /^Catat dan tagih sisa Rp/ })
  const short = (await rest.innerText()).match(/Rp[\d.]+/)![0]
  await rest.click()
  await expect(sheet).toHaveCount(0)
  await become(page, 6, 'order/1117')
  await expect(page.locator('main')).toContainText(short)
  await sendProof(page, String(Number(short.replace(/\D/g, '')) + 5000))
  await become(page, 0, 'order/1117')
  await byName(page, 'Verifikasi transfer').click()
  await sheet.getByLabel('Referensi mutasi').fill('LEBIH-1')
  await sheet.getByRole('button', { name: 'Lunas, kembalikan kelebihan Rp5.000' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(byName(page, 'Kirim barang')).toBeVisible()
  await expect(page.getByText('Pembeli kelebihan bayar Rp5.000.')).toBeVisible()
  await expect(byName(page, 'Kembalikan')).toBeVisible()
})

test('D29 · pesanan yang lewat batas bayar batal dan bisa dipesan lagi', async ({ page }) => {
  await page.clock.install()
  await as(page, 6)
  await page.goto('/demo/6/order/1117')
  await expect(page.locator('.order-next')).toContainText('Batal otomatis')
  await page.clock.fastForward(80 * 3600000)
  await expect(page.locator('.order-next')).toContainText('Sudah ditutup')
  await expect(byName(page, 'Kirim bukti')).toHaveCount(0)
  await byName(page, 'Pesan lagi').click()
  await expect(page).toHaveURL(/basket/)
  await expect(byName(page, 'Checkout')).toBeEnabled()
})

test('D29 · Admin melihat pihak yang ditunggu, Kepala Cabang meninjau beruntun', async ({ page }) => {
  await as(page, 0)
  await page.goto('/demo/0/order/1115')
  await expect(page.locator('.order-next')).toContainText('Menunggu Cabang Solo (Nina Marlina)')
  await expect(byName(page, 'Terbitkan invoice')).toHaveCount(0)
  await become(page, 1, 'incoming')
  await page.getByRole('button', { name: /^Giliran Anda/ }).click()
  await expect(page.locator('main .row')).toHaveCount(2)
  await page.getByRole('button', { name: /^Tinjau beruntun/ }).click()
  await expect(page.locator('.order-next')).toContainText('Giliran Anda')
  await expect(page.locator('main')).toContainText('Pesanan 1 dari 2')
  await byName(page, 'Lewati').click()
  await expect(page.locator('main')).toContainText('Pesanan 2 dari 2')
})

test('D29 · opname satu sesi meninjau selisih sebelum menyimpan', async ({ page }) => {
  await as(page, 1)
  await page.goto('/demo/1/count')
  await expect(byName(page, 'Tinjau hasil hitung')).toBeDisabled()
  await byName(page, 'MATARA sesuai').click()
  await page.getByLabel('Jumlah fisik MAJES').fill('14')
  await page.getByLabel('Jumlah fisik SEVRA').fill('4')
  await page.reload()
  await expect(page.locator('.form-bar')).toContainText('3 dari 3 dihitung')
  await byName(page, 'Tinjau hasil hitung').click()
  await expect(page.getByRole('heading', { name: '2 barang berbeda' })).toBeVisible()
  await page.getByLabel('Alasan koreksi').fill('Hitung akhir tahun')
  await byName(page, 'Simpan hasil hitung').click()
  await expect(page).toHaveURL(/inventory/)
  await page.goto('/demo/1/stock/2')
  await expect(page.locator('.stock-figures')).toContainText('Fisik4')
  await expect(page.locator('main')).toContainText('Opname · Hitung akhir tahun')
})

test('D29 · barang masuk manual butuh asal, biaya dan alasan', async ({ page }) => {
  await as(page, 1)
  await page.goto('/demo/1/stock/2')
  await byName(page, 'Barang masuk').click()
  const sheet = page.getByRole('dialog')
  await sheet.getByLabel('Asal barang').selectOption('Barang temuan')
  await sheet.getByLabel('Jumlah').fill('2')
  await sheet.getByLabel(/^Biaya per/).fill('300000')
  await expect(sheet.getByLabel(/^Biaya per/)).toHaveValue('300.000')
  await sheet.getByLabel('Alasan').fill('ya')
  await sheet.getByRole('button', { name: 'Tambah ke stok' }).click()
  await expect(sheet.getByRole('alert')).toContainText('5 karakter')
  await sheet.getByLabel('Alasan').fill('Ditemukan di gudang')
  await sheet.getByRole('button', { name: 'Tambah ke stok' }).click()
  await expect(sheet).toHaveCount(0)
  // (3 × 279.300 + 2 × 300.000) ÷ 5
  await expect(page.locator('main')).toContainText('Rp287.580')
  await byName(page, 'Belanja 15 botol').click()
  await expect(page).toHaveURL(/basket/)
  await expect(page.getByLabel('Jumlah SEVRA')).toHaveValue('15')
})

test('D29 · pembelian banyak produk dari pesanan sampai lunas', async ({ page }) => {
  await as(page, 0)
  await page.goto('/demo/0/suppliers?tab=2')
  await byName(page, 'Tambah SEVRA').click()
  await page.getByLabel('Jumlah SEVRA').fill('10')
  await page.keyboard.press('Enter')
  await byName(page, 'Tambah MAJES').click()
  await byName(page, 'Buat PO Rp2.040.000').click()
  await expect(page).toHaveURL(/podetail\/\d+$/)
  const sheet = page.getByRole('dialog')
  await byName(page, 'Terima barang').click()
  await sheet.getByLabel('Jumlah rusak').first().fill('2')
  await expect(sheet.getByLabel('Jumlah baik').first()).toHaveValue('8')
  await sheet.getByRole('textbox', { name: 'Kerusakan' }).fill('Dus penyok dan basah')
  await sheet.getByLabel('Referensi penerimaan').fill('SJ-100')
  await sheet.getByRole('button', { name: 'Terima barang' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(page.locator('.po-page')).toContainText('8 dari 10 diterima, 2 rusak')
  await byName(page, 'Tutup sisa').click()
  await sheet.getByLabel('Alasan atau referensi').fill('Tidak diganti')
  await sheet.getByRole('button', { name: 'Tutup sisa' }).click()
  await byName(page, 'Catat tagihan').click()
  await sheet.getByLabel('Nomor tagihan').fill('INV-100')
  await expect(sheet.getByLabel('Nilai tagihan')).toHaveValue('1.670.000')
  await sheet.getByRole('button', { name: 'Catat tagihan' }).click()
  await expect(sheet).toHaveCount(0)
  await byName(page, 'Catat pembayaran').click()
  await expect(sheet.getByLabel('Alasan pembayaran')).toHaveCount(0)
  await sheet.getByLabel('Referensi mutasi').fill('TRF-100')
  await sheet.getByLabel('Bukti transfer').setInputFiles(resolve('apps/web/public/aset/p0.webp'))
  await sheet.getByRole('button', { name: 'Catat pembayaran' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(page.locator('.order-next')).toContainText('Pesanan selesai dan lunas.')
})

test('D29 · jurnal seimbang, jejak audit, dan batas akses pembukuan', async ({ page }) => {
  await as(page, 1)
  await page.goto('/demo/1/stock/2')
  await byName(page, 'Barang keluar').click()
  const sheet = page.getByRole('dialog')
  await sheet.getByLabel('Jumlah').fill('1')
  await sheet.getByLabel('Alasan').last().fill('Botol pecah di rak')
  await sheet.locator('.primary').click()
  await expect(sheet).toHaveCount(0)
  await page.goto('/demo/1/finance')
  await page.locator('main').getByRole('button', { name: 'Jurnal' }).click()
  await expect(page).toHaveURL(/journal/)
  await expect(page.locator('main')).toContainText('Seimbang. Debit dan kredit sama')
  await page.goto('/demo/1/journal?tab=1')
  await expect(page.locator('.trial')).toContainText('Persediaan')
  await become(page, 0, 'activity?tab=2')
  await page.getByPlaceholder('Cari tindakan, nomor, atau alasan').fill('botol pecah')
  await expect(page.locator('.audit li')).toHaveCount(1)
  await expect(page.locator('.audit li')).toContainText('Barang keluar manual')
  // Leader dan Agen memakai ringkasan tanpa jurnal.
  for (const id of [2, 3]) {
    await become(page, id, 'finance')
    await expect(page.locator('main')).toContainText('Ringkasan')
    await expect(page.locator('main').getByRole('button', { name: 'Jurnal' })).toHaveCount(0)
    await page.goto('/demo/' + id + '/journal')
    await expect(page.locator('.trial, .journal')).toHaveCount(0)
    await expect(page.locator('main')).not.toContainText('Seimbang')
  }
})

test('D29 · tutup bulan mengunci saldo dan hanya sekali', async ({ page }) => {
  await page.clock.install()
  await as(page, 1)
  await page.goto('/demo/1/journal?tab=2')
  await expect(page.locator('main')).toContainText('Belum ada bulan yang bisa ditutup')
  await page.clock.fastForward(32 * 86400000)
  await page.goto('/demo/1/journal?tab=2')
  const close = page.getByRole('button', { name: /^Tutup [A-Z]\w+ \d{4}$/ })
  await close.click()
  await expect(page.locator('main')).toContainText('Bulan yang sudah ditutup')
  await expect(page.locator('main')).toContainText('Sesuai')
  await expect(page.locator('main')).toContainText('Terkunci sejak bulan pertama ditutup.')
})

test('D29 · mitra dan Admin Pusat saling membalas dengan lampiran pesanan', async ({ page }) => {
  await as(page, 3)
  await page.goto('/demo/3/mail')
  await expect(page.getByRole('log', { name: 'Pesan' })).toContainText('Belum ada pesan')
  await byName(page, 'Mohon cek pesanan saya.').click()
  const box = page.getByLabel('Isi', { exact: true })
  await expect(box).toHaveValue('Mohon cek pesanan saya.')
  await page.getByLabel('Lampiran dan tujuan').click()
  await page.getByLabel('Lampirkan pesanan').selectOption('1115')
  // Draf bertahan setelah halaman dimuat ulang.
  await page.reload()
  await expect(box).toHaveValue('Mohon cek pesanan saya.')
  await expect(page.locator('.chat-attached')).toContainText('#1115')
  await byName(page, 'Kirim').click()
  await expect(page.locator('.bubble')).toContainText('Terkirim')
  await expect(box).toHaveValue('')

  await become(page, 0, 'communication')
  await page.getByRole('button', { name: /Belum dibalas/ }).click()
  const row = page.locator('.chat-list .row')
  await expect(row).toHaveCount(1)
  await expect(row).toContainText('1 pesan belum dibaca')
  await row.click()
  await expect(page.locator('.bubble.theirs')).toContainText('Mohon cek pesanan saya.')
  await expect(page.locator('.chat-order')).toContainText('Pesanan #1115')
  await byName(page, 'Baik, kami cek dulu.').click()
  await byName(page, 'Kirim').click()
  await expect(page.locator('.bubble')).toHaveCount(2)

  await become(page, 3, 'mail')
  await expect(page.locator('.bubble').first()).toContainText('Dibaca')
  await expect(page.locator('.bubble.theirs')).toContainText('Baik, kami cek dulu.')
  // Mitra lain tidak melihat percakapan ini.
  await become(page, 2, 'mail')
  await expect(page.locator('.bubble')).toHaveCount(0)
  await become(page, 5, 'mail')
  await expect(page.locator('main')).toContainText('Akses ditolak')
})

test('D29 · bertanya dari halaman pesanan langsung melampirkan pesanannya', async ({ page }) => {
  await as(page, 4)
  await page.goto('/demo/4/order/1112')
  await byName(page, 'Tanya Admin Pusat').click()
  await expect(page.locator('.chat-attached')).toContainText('Pesanan #1112 ikut dikirim')
  await page.getByLabel('Isi', { exact: true }).fill('Rekeningnya yang mana?')
  await byName(page, 'Kirim').click()
  await expect(page.locator('.chat-order')).toContainText('#1112')
  await expect(page.locator('.chat-attached')).toHaveCount(0)
})

test('D29 · fokus mengikuti Tambah dan kembali saat jumlah menjadi nol', async ({ page }) => {
  await page.goto('/login')
  await become(page, 3, 'detail/0')
  const add = byName(page, 'Tambah ke keranjang')
  await add.focus()
  await page.keyboard.press('Enter')
  await expect(byName(page, 'Tambah MATARA')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  await expect(byName(page, 'Kurangi MATARA')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(add).toBeFocused()
})

test('D29 · galat formulir berada tepat di bawah isiannya', async ({ page }) => {
  await page.goto('/login')
  await become(page, 0, 'product')
  await byName(page, 'Simpan produk').click()
  for (const [name, issue] of [
    ['name', 'Tuliskan nama produk.'],
    ['sku', 'Tuliskan SKU.'],
  ] as const) {
    const field = (await page.locator('[name="' + name + '"]').boundingBox())!,
      error = (await page.getByText(issue, { exact: true }).boundingBox())!
    expect(error.y).toBeGreaterThan(field.y + field.height - 1)
    expect(error.y - field.y - field.height).toBeLessThan(24)
    expect(Math.abs(error.x - field.x)).toBeLessThan(4)
  }
})

test('D29 · tombol pesan diam saat galat dan lampiran terbuka', async ({ page }) => {
  await page.goto('/login')
  await become(page, 1, 'mail')
  const send = byName(page, 'Kirim'),
    more = page.locator('.message-options summary'),
    spot = async () => [await send.boundingBox(), await more.boundingBox()].map((b) => [Math.round(b!.x), Math.round(b!.y)])
  const before = await spot()
  await send.click()
  await expect(page.locator('main form [role=alert]')).toBeVisible()
  // Tombol yang baru ditekan memegas sebentar, jadi yang diperiksa letak akhirnya.
  await expect.poll(spot).toEqual(before)
  await more.click()
  await expect(page.getByLabel('Lampiran', { exact: false }).last()).toBeVisible()
  // Tombol yang baru ditekan memegas sebentar, jadi yang diperiksa letak akhirnya.
  await expect.poll(spot).toEqual(before)
})

test('D29 · belanja cabang menyalakan Pesanan Saya, pesanan agen menyalakan Pesanan Masuk', async ({ page }, info) => {
  test.skip(info.project.name === 'hp', 'Sidebar hanya ada di desktop.')
  await page.goto('/login')
  for (const [id, label] of [
    ['1113', 'Pesanan Saya'],
    ['1115', 'Pesanan Masuk'],
  ] as const) {
    await become(page, 1, 'order/' + id)
    await expect(page.locator('#portal-nav [aria-current=page]')).toHaveText(label)
  }
})
