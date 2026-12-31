import { resolve } from 'node:path'
import { placeOrder } from './belanja'
import { test, expect, type Page } from '@playwright/test'

// Web utama dan sambungannya ke web kerja. Setiap uji mulai tanpa sesi, seperti pengunjung sungguhan.
const byName = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first()
const contoh = 'simulasi-sahara'
const sandi = 'kebun mawar pagi hari'
const outside = new WeakMap<Page, string[]>()

test.beforeEach(({ context, baseURL }) => {
  context.on('page', (page) => watch(page, baseURL!))
})
test.afterEach(({ context }) => {
  for (const page of context.pages()) expect(outside.get(page) ?? []).toEqual([])
})
function watch(page: Page, baseURL: string) {
  const found: string[] = []
  outside.set(page, found)
  page.on('request', (r) => {
    const url = new URL(r.url())
    if (/^https?:/.test(url.protocol) && url.origin !== new URL(baseURL).origin) found.push(url.href)
  })
  page.on('pageerror', (e) => found.push(e.message))
}
async function signIn(page: Page, who: string, password = contoh) {
  await page.getByLabel('Email, username, atau nomor HP').fill(who)
  await page.getByLabel('Kata sandi', { exact: true }).fill(password)
  await byName(page, 'Masuk').click()
}
async function confirm(page: Page, name: string) {
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name, exact: true }).click()
  await expect(dialog).toHaveCount(0)
}

test('D32 · landing menjadi pintu masuk dan memakai katalog sistem', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('ARASS & Co | Extrait de Parfum')
  await expect(page.locator('h1')).toHaveText(/Wear your\s+throne\./)
  for (const name of ['MATARA', 'MAJES', 'SEVRA']) {
    const part = page.locator('section[aria-label="' + name + '"]')
    await expect(part).toContainText('Rp399.000')
    await expect(part.getByRole('button', { name: 'Pesan ' + name })).toBeEnabled()
  }
  await expect(page.locator('a[href*="lynk.id"]')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await page.getByRole('link', { name: 'Temukan aromamu' }).click()
  await expect(page).toHaveURL('/#aroma')
  await expect(page.locator('#aroma')).toBeInViewport()
  // Pemilih aroma mengganti botol di atas laut.
  await page.goto('/')
  const picker = page.getByRole('group', { name: 'Ganti parfum' })
  await picker.getByRole('button', { name: 'SEVRA' }).click()
  await expect(picker.getByRole('button', { name: 'SEVRA' })).toHaveAttribute('aria-pressed', 'true')
  await page.locator('header').getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(page).toHaveURL('/login')
  await signIn(page, 'demo0@example.invalid')
  await expect(page).toHaveURL('/demo/0/home')
})

test('D32 · pesan dari landing sampai barang diterima, Admin di tab lain', async ({ context }) => {
  test.setTimeout(90000)
  const admin = await context.newPage()
  await admin.goto('/demo/0/orders')
  await signIn(admin, 'demo0@example.invalid')
  // Tautan yang dibuka sebelum masuk dilanjutkan.
  await expect(admin).toHaveURL('/demo/0/orders')

  const buyer = await context.newPage()
  await buyer.goto('/')
  await buyer.getByRole('button', { name: 'Pesan MATARA' }).first().click()
  await expect(buyer).toHaveURL('/keranjang')
  await byName(buyer, 'Tambah MATARA').click()
  await expect(buyer.locator('.checkout-total')).toContainText('Rp798.000')
  await buyer.reload()
  await expect(buyer.locator('.checkout-total')).toContainText('Rp798.000')
  await byName(buyer, 'Checkout').click()
  await expect(buyer).toHaveURL('/login')
  await expect(buyer.locator('.login')).toContainText('2 botol menunggu di keranjang')
  await byName(buyer, 'Daftar pelanggan').click()
  await buyer.getByLabel('Nama lengkap').fill('Pembeli Web')
  await buyer.getByLabel('Nomor HP').fill('081299998888')
  await buyer.getByLabel('Email', { exact: true }).fill('pembeli@example.test')
  await buyer.getByLabel('Kata sandi', { exact: true }).fill(sandi)
  await byName(buyer, 'Daftar').click()

  await expect(buyer).toHaveURL(/\/demo\/\d+\/checkout$/)
  await expect(buyer.getByLabel('Alamat', { exact: true })).toHaveValue('')
  await buyer.getByLabel('Alamat', { exact: true }).fill('Jalan Contoh 1')
  await buyer.getByLabel('Kota dan kecamatan').fill('Solo, Banjarsari')
  await buyer.getByLabel('Kode pos').fill('57139')
  await placeOrder(buyer)
  await expect(buyer).toHaveURL(/order\/\d+$/)
  const number = buyer.url().match(/\d+$/)![0]

  // Admin melihatnya tanpa memuat ulang.
  await admin.getByRole('button', { name: new RegExp('Pembeli Web.*#' + number) }).click()
  await expect(admin.locator('main')).toContainText('Rp813.000')
  await byName(admin, 'Terbitkan invoice').click()
  await confirm(admin, 'Terbitkan invoice')

  await expect(buyer.locator('.order-next')).toContainText('Bayar Rp813.000')
  await byName(buyer, 'Kirim bukti').click()
  await buyer.getByRole('dialog').locator('input[type=file]').setInputFiles(resolve('apps/web/public/aset/p0.webp'))
  await confirm(buyer, 'Kirim bukti')

  await byName(admin, 'Verifikasi transfer').click()
  await admin.getByLabel('Referensi mutasi').fill('WEB-1')
  await confirm(admin, 'Verifikasi transfer')
  await byName(admin, 'Kirim barang').click()
  await admin.getByRole('dialog').getByLabel('Kurir', { exact: true }).fill('Kurir demo')
  await admin.getByLabel('Bukti serah ke kurir').setInputFiles(resolve('apps/web/public/aset/p0.webp'))
  await admin.getByLabel('Nomor resi').fill('RESI-WEB-1')
  await confirm(admin, 'Kirim barang')

  await expect(buyer.getByText('RESI-WEB-1')).toBeVisible()
  await byName(buyer, 'Terima barang').click()
  await confirm(buyer, 'Terima barang')
  await expect(admin.locator('main')).toContainText('Selesai')
  // Keranjang pengunjung sudah pindah, dan sandi tidak pernah disimpan apa adanya.
  const kept = await buyer.evaluate(() => [
    localStorage['arass.keranjang'],
    JSON.stringify([sessionStorage, localStorage]),
  ])
  expect(kept[0]).toBe('{}')
  expect(kept[1]).not.toContain(sandi)
})

test('D32 · perubahan harga, stok, dan produk dari Admin langsung terlihat di landing', async ({ context }) => {
  const shop = await context.newPage()
  await shop.goto('/')
  const admin = await context.newPage()
  await admin.goto('/demo/0/product?edit=0')
  await signIn(admin, 'demo0@example.invalid')
  await admin.locator('input[name=t0]').fill('425000')
  await admin.locator('[name=priceReason]').fill('Harga musim baru')
  await byName(admin, 'Simpan produk').click()
  await expect(shop.locator('section[aria-label=MATARA]')).toContainText('Rp425.000')
  await expect(shop.locator('section[aria-label=MATARA]')).toContainText('Ylang ylang')
  // Stok SEVRA dihabiskan lewat barang keluar.
  await admin.goto('/demo/0/stock/2')
  await byName(admin, 'Barang keluar').click()
  const sheet = admin.getByRole('dialog')
  await sheet.getByLabel('Jumlah').fill(String(await free(admin)))
  await sheet.getByLabel('Alasan').last().fill('Dipindah ke pameran')
  await sheet.locator('.primary').click()
  await expect(sheet).toHaveCount(0)
  await expect(shop.getByRole('button', { name: 'SEVRA sedang habis' }).first()).toBeDisabled()
  await expect(shop.getByRole('button', { name: 'Pesan MAJES' }).first()).toBeEnabled()
})
/** Stok bebas SEVRA di Pusat menurut data yang sedang dipakai. */
async function free(page: Page) {
  const text = await page.locator('.stock-figures').innerText()
  return Number(text.match(/(?:Tersedia|Bebas)\s*(\d+)/i)![1])
}

test('D32 · keranjang tidak pindah ke akun mitra, dan web kerja tersambung ke web utama', async ({ page }) => {
  const mobile = test.info().project.name === 'hp'
  await page.goto('/')
  await page.getByRole('button', { name: 'Pesan MAJES' }).first().click()
  await byName(page, 'Checkout').click()
  await signIn(page, 'demo3@example.invalid')
  await expect(page).toHaveURL('/demo/3/home')
  await expect(page.getByRole('status')).toContainText('Pesanan web utama memakai akun pelanggan')
  await page.goto('/demo/3/basket')
  await expect(page.locator('main')).toContainText('Keranjang masih kosong')
  if (mobile) await byName(page, 'Menu profil').click()
  await byName(page, 'Lihat web utama').click()
  await expect(page).toHaveURL('/')
  await expect(byName(page, 'Buka dashboard')).toBeVisible()
  await expect(byName(page, 'Keranjang, 1 botol')).toBeVisible()
  await byName(page, 'Keranjang, 1 botol').click()
  await expect(page.locator('main')).toContainText('Kamu sedang masuk sebagai Agen Terafiliasi')
  await byName(page, 'Checkout dengan akun pelanggan').click()
  await signIn(page, 'pelanggan@example.com')
  await expect(page).toHaveURL('/demo/6/checkout')
  await expect(page.locator('main')).toContainText('Checkout')
  // Pelanggan yang sudah masuk memakai keranjang akunnya.
  await page.goto('/keranjang')
  await expect(page).toHaveURL('/demo/6/basket')
  await expect(page.locator('.basket')).toContainText('MAJES')
})

test('D32 · tanpa sesi tidak ada halaman kerja yang terbuka', async ({ page }) => {
  for (const path of ['/demo/0/home', '/demo/1/finance', '/demo/6/orders']) {
    await page.goto(path)
    await expect(page.locator('.login h1')).toHaveText('Selamat datang')
    await expect(page.locator('.portal')).toHaveCount(0)
  }
  for (const path of ['/toko', '/catalog']) {
    await page.goto(path)
    await expect(page).toHaveURL('/#aroma')
    await expect(page.locator('#aroma')).toBeInViewport()
  }
})

test('D32 · atur ulang mengembalikan data contoh di semua tab', async ({ context }) => {
  const page = await context.newPage(),
    other = await context.newPage()
  await page.goto('/demo/0/product?edit=1')
  await signIn(page, 'demo0@example.invalid')
  await page.locator('input[name=name]').fill('MAJES UJI')
  await byName(page, 'Simpan produk').click()
  await other.goto('/demo/6/catalog')
  await signIn(other, 'pelanggan@example.com')
  await expect(other.locator('.catalog')).toContainText('MAJES UJI')
  await page.goto('/demo/0/account')
  await byName(page, 'Atur ulang data simulasi').click()
  await byName(page, 'Batal').click()
  await expect(other.locator('.catalog')).toContainText('MAJES UJI')
  await byName(page, 'Atur ulang data simulasi').click()
  await byName(page, 'Hapus dan atur ulang').click()
  await expect(page).toHaveURL('/login')
  await expect(other.locator('.catalog')).toBeVisible()
  await expect(other.locator('.catalog')).not.toContainText('MAJES UJI')
})

test('D32 · keranjang pengunjung tetap terbaca di semua lebar layar', async ({ page }) => {
  await page.addInitScript(() => (localStorage['arass.keranjang'] ??= '{"0":1,"2":2}'))
  for (const width of [390, 768, 960, 1300, 1920]) {
    await page.setViewportSize({ width, height: 700 })
    await page.goto('/keranjang')
    for (const line of await page.locator('.basket-line').all()) {
      const name = (await line.locator('strong').boundingBox())!
      expect(name.height, 'nama sebaris pada ' + width).toBeLessThan(30)
      const remove = (await line.getByRole('button', { name: /^Hapus/ }).boundingBox())!
      expect(remove.width, 'tombol Hapus pada ' + width).toBeGreaterThan(40)
    }
    // Kotak subtotal tidak menutup barang.
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
    const last = (await page.locator('.basket-line').last().boundingBox())!
    const total = (await page.locator('.basket .form-bar').boundingBox())!
    expect(total.y, 'subtotal pada ' + width).toBeGreaterThanOrEqual(last.y + last.height)
  }
})

test('D32 · gulir halus hanya di web utama', async ({ page }) => {
  const taken = () =>
    page.evaluate(() => {
      const e = new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true })
      document.querySelector('main')!.dispatchEvent(e)
      return e.defaultPrevented
    })
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  await page.evaluate(() => {
    const seen = ((window as unknown as { seen: number[] }).seen = [])
    addEventListener('scroll', () => (seen as number[]).push(scrollY))
  })
  await page.getByRole('link', { name: 'Temukan aromamu' }).click()
  await expect(page).toHaveURL('/#aroma')
  await expect
    .poll(() => page.evaluate(() => Math.abs(document.getElementById('aroma')!.getBoundingClientRect().top)))
    .toBeLessThan(2)
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen)
  expect(seen.length, 'bergerak bertahap').toBeGreaterThan(8)
  expect(seen.every((y, i) => !i || y >= seen[i - 1]!)).toBe(true)
  expect(await taken()).toBe(true)
  // Pilihan mengurangi gerakan mengembalikan gulir biasa.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await taken()).toBe(false)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/keranjang')
  expect(await taken()).toBe(false)
  await page.goto('/login')
  expect(await taken()).toBe(false)
  await signIn(page, 'demo0@example.invalid')
  await expect(page).toHaveURL('/demo/0/home')
  expect(await taken()).toBe(false)
})

test('D32 · daftar sebagai mitra dari bawah web utama sampai akun aktif', async ({ context }) => {
  test.setTimeout(90000)
  const calon = await context.newPage()
  await calon.goto('/')
  await calon.locator('footer').getByRole('button', { name: 'Daftar sebagai mitra' }).click()
  await expect(calon).toHaveURL('/daftar-mitra')
  await calon.getByLabel('Nama lengkap').fill('Mitra Web')
  await calon.getByLabel('Nomor WhatsApp').fill('081266667777')
  await calon.getByLabel('Email', { exact: true }).fill('mitra@example.test')
  await calon.getByLabel('Kota domisili').fill('Solo')
  await byName(calon, 'Kirim pendaftaran').click()
  await expect(calon.getByRole('heading', { name: 'Pendaftaran terkirim' })).toBeFocused()

  const admin = await context.newPage()
  await admin.goto('/demo/0/members?tab=5')
  await signIn(admin, 'demo0@example.invalid')
  await admin.getByRole('button', { name: /Mitra Web/ }).click()
  await expect(admin.locator('main')).toContainText('Web utama')
  await expect(admin.locator('main')).toContainText('Solo')
  await admin.getByLabel('Bukti pendaftaran').setInputFiles(resolve('apps/web/public/aset/p0.webp'))
  await admin.getByLabel('Identitas dan alamat telah diperiksa').check()
  // Terafiliasi harus punya pengundang.
  await admin.getByLabel('Penempatan').selectOption('Terafiliasi')
  await byName(admin, 'Setujui pengajuan').click()
  await expect(admin.getByText('Pilih pengundang untuk mitra terafiliasi.').first()).toBeVisible()
  await admin.locator('select[name=leader]').selectOption({ index: 1 })
  await byName(admin, 'Setujui pengajuan').click()
  await expect(admin.locator('main')).toContainText('Disetujui')

  await byName(calon, 'Selesai').click()
  await calon.locator('header').getByRole('button', { name: 'Masuk', exact: true }).click()
  await calon.getByText(/Kotak email simulasi/).click()
  await calon.getByRole('button', { name: /Aktifkan akun.*mitra@example.test/ }).click()
  await calon.getByLabel('Kata sandi baru', { exact: true }).fill(sandi)
  await calon.getByLabel('Ulangi kata sandi baru', { exact: true }).fill(sandi)
  await byName(calon, 'Simpan kata sandi').click()
  await signIn(calon, 'mitra@example.test', sandi)
  await expect(calon).toHaveURL(/\/demo\/\d+\/home$/)
  await expect(calon.locator('h1')).toContainText('Mitra')
})
