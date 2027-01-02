import { resolve } from 'node:path'
import { placeOrder } from './belanja'
import { tamu as test, as, expect, type Page, buatSandi, buka, daftar, orangLain, sandi as contoh, surat } from './sesi'

// Web utama dan sambungannya ke web kerja. Setiap uji mulai tanpa sesi, seperti pengunjung sungguhan.
const byName = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first()
const baru = 'kebun mawar pagi hari'
/** Perubahan dari perangkat lain tiba paling lama 20 detik. */
const slow = { timeout: 30000 }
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
const semua = ['MATARA', 'MAJES', 'SEVRA', 'Serum', 'Face and Body Soap', 'Sunscreen', 'Face Mist']
const alamat = ['matara', 'majes', 'sevra', 'serum', 'soap', 'sunscreen', 'mist']
/** Rincian produk dibuka dari alamatnya, seperti tautan yang dibagikan. */
async function rincian(page: Page, name: string) {
  await page.goto('/#produk-' + alamat[semua.indexOf(name)])
  const sheet = page.getByRole('dialog', { name, exact: true })
  await expect(sheet).toBeVisible()
  return sheet
}
async function confirm(page: Page, name: string) {
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name, exact: true }).click()
  await expect(dialog).toHaveCount(0)
}

test('D32 · landing menjadi pintu masuk dan memakai katalog sistem', async ({ page, isMobile }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('ARA Innovation')
  await expect(page.locator('h1')).toHaveText('Wangi yang berkarakter, kulit yang terawat.')
  for (const [i, name] of semua.entries()) {
    const part = page.locator('#brand article').nth(i)
    await expect(part).toContainText(name)
    await expect(part).toContainText(i < 3 ? 'Rp399.000' : 'Rp299.000')
    await expect(part.locator('button', { hasText: /^Pesan$/ })).toBeEnabled()
  }
  await expect(page.locator('a[href*="lynk.id"]')).toHaveCount(0)
  // Nama PT hanya ada di papan nama Bunda Ara.
  await expect(page.getByText(/Arafah Global Nusantara/i)).toHaveCount(1)
  await expect(page.locator('#founder .ar-papan')).toContainText('PT ARAFAH GLOBAL NUSANTARA')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await page.getByRole('link', { name: 'Lihat produk' }).click()
  await expect(page).toHaveURL('/#brand')
  await expect(page.locator('#brand')).toBeInViewport()
  // Pemilih brand mengganti botol di atas laut.
  await page.goto('/')
  const picker = page.getByRole('group', { name: 'Ganti brand' })
  await picker.getByRole('button', { name: 'XANARA' }).click()
  await expect(picker.getByRole('button', { name: 'XANARA' })).toHaveAttribute('aria-pressed', 'true')
  if (isMobile) await byName(page, 'Menu').click()
  await (isMobile ? page.getByRole('dialog', { name: 'Menu' }) : page.locator('header')).getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(page).toHaveURL('/login')
  await signIn(page, 'demo0@example.invalid')
  await expect(page).toHaveURL('/app/home')
})

test('D32 · pesan dari landing sampai barang diterima, Admin di perangkat lain', async ({ context, browser }) => {
  test.setTimeout(180000)
  const admin = await orangLain(browser)
  await buka(admin, 0, 'orders')
  // Tautan yang dibuka sebelum masuk dilanjutkan.
  await expect(admin).toHaveURL('/app/orders')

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
  await expect(buyer.locator('.login')).toContainText('2 barang menunggu di keranjang')
  await daftar(buyer, { name: 'Pembeli Web', phone: '081299998888', email: 'pembeli@example.test' }, baru)

  await expect(buyer).toHaveURL('/app/checkout')
  await expect(buyer.getByLabel('Alamat', { exact: true })).toHaveValue('')
  await buyer.getByLabel('Alamat', { exact: true }).fill('Jalan Contoh 1')
  await buyer.getByLabel('Kota dan kecamatan').fill('Solo, Banjarsari')
  await buyer.getByLabel('Kode pos').fill('57139')
  await placeOrder(buyer)
  await expect(buyer).toHaveURL(/order\/\d+$/)
  const number = buyer.url().match(/\d+$/)![0]

  // Admin melihatnya tanpa memuat ulang.
  await admin.getByRole('button', { name: new RegExp('Pembeli Web.*#' + number) }).click(slow)
  await expect(admin.locator('main')).toContainText('Rp813.000')
  await byName(admin, 'Terbitkan invoice').click()
  await confirm(admin, 'Terbitkan invoice')

  await expect(buyer.locator('.order-next')).toContainText('Bayar Rp813.000', slow)
  await byName(buyer, 'Kirim bukti').click()
  await buyer.getByRole('dialog').locator('input[type=file]').setInputFiles(resolve('apps/web/public/aset/tanpa-foto.webp'))
  await confirm(buyer, 'Kirim bukti')

  await byName(admin, 'Verifikasi transfer').click(slow)
  await admin.getByLabel('Referensi mutasi').fill('WEB-1')
  await confirm(admin, 'Verifikasi transfer')
  await byName(admin, 'Kirim barang').click()
  await admin.getByRole('dialog').getByLabel('Kurir', { exact: true }).fill('Kurir Uji')
  await admin.getByLabel('Bukti serah ke kurir').setInputFiles(resolve('apps/web/public/aset/tanpa-foto.webp'))
  await admin.getByLabel('Nomor resi').fill('RESI-WEB-1')
  await confirm(admin, 'Kirim barang')

  await expect(buyer.getByText('RESI-WEB-1')).toBeVisible(slow)
  await byName(buyer, 'Terima barang').click()
  await confirm(buyer, 'Terima barang')
  await expect(admin.locator('main')).toContainText('Selesai', slow)
  // Keranjang pengunjung sudah pindah, dan sandi tidak pernah disimpan apa adanya.
  const kept = await buyer.evaluate(() => [
    localStorage['arass.keranjang'],
    JSON.stringify([sessionStorage, localStorage]),
  ])
  expect(kept[0]).toBe('{}')
  expect(kept[1]).not.toContain(baru)
})

test('D32 · perubahan harga, stok, dan produk dari Admin langsung terlihat di landing', async ({ context, browser }) => {
  test.setTimeout(120000)
  const shop = await context.newPage()
  await shop.goto('/')
  const admin = await orangLain(browser)
  await buka(admin, 0, 'product?edit=0')
  await admin.locator('input[name=t0]').fill('425000')
  await admin.locator('[name=priceReason]').fill('Harga musim baru')
  await byName(admin, 'Simpan produk').click()
  await expect(shop.locator('article[aria-label=MATARA]')).toContainText('Rp425.000', slow)
  await expect(shop.locator('article[aria-label=MATARA]')).toContainText(/ylang ylang/i)
  // Stok SEVRA dihabiskan lewat barang keluar.
  await buka(admin, 0, 'stock/2')
  await byName(admin, 'Barang keluar').click()
  const sheet = admin.getByRole('dialog')
  await sheet.getByLabel('Jumlah').fill(String(await free(admin)))
  await sheet.getByLabel('Alasan').last().fill('Dipindah ke pameran')
  await sheet.locator('.primary').click()
  await expect(sheet).toHaveCount(0)
  await expect(shop.locator('article[aria-label=SEVRA] button', { hasText: 'Sedang habis' })).toBeDisabled(slow)
  await expect(shop.locator('article[aria-label=MAJES] button', { hasText: 'Pesan' })).toBeEnabled()
})
/** Stok bebas SEVRA di Pusat menurut data yang sedang dipakai. */
async function free(page: Page) {
  const text = await page.locator('.stock-figures').innerText()
  return Number(text.match(/(?:Tersedia|Bebas)\s*(\d+)/i)![1])
}

test('D32 · keranjang tidak pindah ke akun mitra, dan web kerja tersambung ke web utama', async ({ page, isMobile }) => {
  await (await rincian(page, 'MAJES')).getByRole('button', { name: 'Pesan MAJES' }).click()
  await byName(page, 'Checkout').click()
  await signIn(page, 'demo3@example.invalid')
  await expect(page).toHaveURL('/app/home')
  await expect(page.getByRole('status')).toContainText('Pesanan web utama memakai akun pelanggan')
  await buka(page, 3, 'basket')
  await expect(page.locator('main')).toContainText('Keranjang masih kosong')
  await byName(page, 'Menu profil').click()
  await byName(page, 'Lihat web utama').click()
  await expect(page).toHaveURL('/')
  if (isMobile) {
    await byName(page, 'Menu').click()
    await expect(byName(page, 'Buka dashboard')).toBeVisible()
    await byName(page, 'Tutup').click()
  } else await expect(byName(page, 'Buka dashboard')).toBeVisible()
  await expect(byName(page, 'Keranjang, 1 barang')).toBeVisible()
  await byName(page, 'Keranjang, 1 barang').click()
  await expect(page.locator('main')).toContainText('Kamu sedang masuk sebagai Agen Terafiliasi')
  await byName(page, 'Checkout dengan akun pelanggan').click()
  await signIn(page, 'pelanggan@example.com')
  await expect(page).toHaveURL('/app/checkout')
  await expect(page.locator('main')).toContainText('Checkout')
  // Pelanggan yang sudah masuk memakai keranjang akunnya.
  await page.goto('/keranjang')
  await expect(page).toHaveURL('/app/basket')
  await expect(page.locator('.basket')).toContainText('MAJES')
})

test('D32 · tanpa sesi tidak ada halaman kerja yang terbuka', async ({ page }) => {
  for (const path of ['/app/home', '/app/finance', '/app/orders']) {
    await page.goto(path)
    await expect(page.locator('.login h1')).toHaveText('Selamat datang')
    await expect(page.locator('.portal')).toHaveCount(0)
  }
  for (const path of ['/toko', '/catalog']) {
    await page.goto(path)
    await expect(page).toHaveURL('/#brand')
    await expect(page.locator('#brand')).toBeInViewport()
  }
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
  await page.getByRole('link', { name: 'Lihat produk' }).click()
  await expect(page).toHaveURL('/#brand')
  await expect
    .poll(() => page.evaluate(() => Math.abs(document.getElementById('brand')!.getBoundingClientRect().top)))
    .toBeLessThan(2)
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen)
  expect(seen.length, 'bergerak bertahap').toBeGreaterThan(8)
  expect(seen.every((y, i) => !i || y >= seen[i - 1]!)).toBe(true)
  expect(await taken()).toBe(true)
  // Pilihan mengurangi gerakan memakai gulir bawaan browser.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await taken()).toBe(false)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/keranjang')
  expect(await taken()).toBe(false)
  await page.goto('/login')
  expect(await taken()).toBe(false)
  await signIn(page, 'demo0@example.invalid')
  await expect(page).toHaveURL('/app/home')
  expect(await taken()).toBe(false)
})

/** Alat uji gulir web utama. */
const scroller = (page: Page) => {
  /** Posisi setelah gulir benar-benar diam. */
  const rest = () =>
    page.evaluate(async () => {
      for (let y = -1; y !== scrollY; await new Promise((done) => setTimeout(done, 400))) y = scrollY
      return scrollY
    })
  const tops = () =>
    page.evaluate(() => [...document.querySelectorAll('main > section')].map((e) => Math.round(e.getBoundingClientRect().top + scrollY)))
  const from = (y: number) => page.evaluate((y) => scrollTo(0, y), Math.round(y))
  /** Rekam posisi tiap bingkai. */
  const record = () =>
    page.evaluate(() => {
      const w = window as unknown as { seen: number[]; frame: number }
      cancelAnimationFrame(w.frame)
      w.seen = []
      const look = () => {
        w.seen.push(scrollY)
        w.frame = requestAnimationFrame(look)
      }
      look()
    })
  /** Tidak pernah mundur, dan tidak pernah berhenti dulu lalu bergerak lagi sendiri. */
  const seamless = () =>
    page.evaluate(() => {
      const { seen } = window as unknown as { seen: number[] },
        first = seen.findIndex((y) => y !== seen[0]),
        // Beberapa piksel terakhir memang ditempuh makin pelan.
        end = seen.findIndex((y) => Math.abs(y - seen.at(-1)!) < 6)
      let still = 0,
        longest = 0
      for (let i = Math.max(first, 1); i < end; i++) longest = Math.max(longest, (still = seen[i] === seen[i - 1] ? still + 1 : 0))
      return { back: seen.some((y, i) => i > 0 && y < seen[i - 1]! - 1), longest }
    })
  /** Putaran roda dengan jeda pasti, supaya hasilnya tidak bergantung pada kecepatan komputer. */
  const roll = (sizes: number[], gap: number) =>
    page.evaluate(
      async ({ sizes, gap }) => {
        const start = performance.now(),
          part = document.querySelector('main > section')!
        for (const [i, size] of sizes.entries()) {
          await new Promise((done) => setTimeout(done, start + i * gap - performance.now()))
          const event = new WheelEvent('wheel', { deltaY: size, bubbles: true, cancelable: true })
          Object.defineProperty(event, 'timeStamp', { value: start + i * gap })
          part.dispatchEvent(event)
        }
      },
      { sizes, gap },
    )
  return { rest, tops, from, record, seamless, roll }
}
test('D35 · roda menggulir bebas dan hanya pas di bagian bila sudah dekat', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Roda hanya ada di desktop')
  const { rest, tops, from, record, seamless, roll } = scroller(page)
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  const top = await tops(),
    view = page.viewportSize()!.height
  // Satu takik hanya bergeser satu takik, tidak melompat ke bagian berikutnya dan tidak ditarik kembali.
  await roll([100], 0)
  expect(await rest()).toBe(100)
  // Berhenti di tengah bagian dibiarkan.
  await from(0)
  await roll([100, 100, 100, 100], 60)
  expect(await rest()).toBe(400)
  // Sudah dekat: berhenti tepat di bagiannya, dalam satu gerakan tanpa jeda dan tanpa mundur.
  for (const short of [0.05, 0.15, 0.24]) {
    await from(top[2]! - 600 - view * short)
    await page.waitForTimeout(300)
    await record()
    await roll([100, 100, 100, 100, 100, 100], 50)
    expect(await rest(), 'kurang ' + short).toBe(top[2])
    const seen = await seamless()
    expect(seen.back).toBe(false)
    expect(seen.longest, 'jeda di tengah gerakan').toBeLessThan(4)
  }
  // Ke atas juga.
  await from(top[2]! + 400 + view * 0.1)
  await roll([-100, -100, -100, -100], 50)
  expect(await rest()).toBe(top[2])
  // Gulir cepat boleh melewati beberapa bagian.
  await from(0)
  await roll(Array(20).fill(200), 20)
  expect(await rest()).toBeGreaterThan(top[3]!)
  // Arah balik langsung dituruti.
  await from(top[2]!)
  await roll([100, 100, 100], 50)
  await roll([-100], 0)
  expect(await rest()).toBeLessThan(top[2]! + 300)
  await from(0)
  await page.keyboard.press('PageDown')
  expect(await rest()).toBe(top[1])
  await page.keyboard.press('PageUp')
  expect(await rest()).toBe(0)
  await from(1e6)
  await rest()
  await expect(page.locator('footer').getByRole('button', { name: 'Daftar sebagai mitra' })).toBeInViewport()
})
test('D35 · luncuran touchpad dibelokkan halus ke bagian yang dekat', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Touchpad hanya ada di desktop')
  const { rest, tops, from, record, seamless, roll } = scroller(page)
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  const top = await tops(),
    view = page.viewportSize()!.height,
    swipe = Array.from({ length: 60 }, (_, i) => (i < 8 ? 6.3 + i * 7 : Math.max(1.3, 55.3 * 0.93 ** (i - 8)))),
    far = swipe.reduce((a, b) => a + b)
  for (const short of [-0.06, 0.08, 0.2]) {
    await from(top[2]! - far - view * short)
    await page.waitForTimeout(300)
    await record()
    await roll(swipe, 12)
    expect(await rest(), 'kurang ' + short).toBe(top[2])
    const seen = await seamless()
    expect(seen.back).toBe(false)
    expect(seen.longest, 'jeda di tengah gerakan').toBeLessThan(4)
  }
  // Jauh dari bagian mana pun: berhenti di tempat luncurannya habis.
  await from(top[2]! - far - view * 0.5)
  await roll(swipe, 12)
  expect(Math.abs((await rest()) - (top[2]! - view * 0.5))).toBeLessThan(6)
})
test('D35 · geseran jari meluncur bebas dan pas di bagian bila sudah dekat', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Jari hanya ada di HP')
  const { rest, tops, from, record, seamless } = scroller(page)
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType)).toBe('none')
  const top = await tops(),
    view = page.viewportSize()!.height,
    cdp = await page.context().newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y = 0) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 195, y }] })
  const swipe = async (way: number, steps: number, hold = 0) => {
    await touch('touchStart', 600)
    for (let i = 1; i <= steps; i++) await touch('touchMove', 600 - (i * way) / steps)
    if (hold) await page.waitForTimeout(hold)
    await touch('touchEnd')
  }
  // Jari yang berhenti dulu di tengah bagian tidak dipindahkan, juga geseran pendek dari awal bagian.
  await from(top[2]!)
  await swipe(200, 10, 200)
  expect(Math.abs((await rest()) - top[2]! - 200)).toBeLessThan(3)
  // Hampir sampai: dirapikan ke bagiannya.
  await from(top[2]! - 200 - view * 0.06)
  await swipe(200, 10, 200)
  expect(await rest()).toBe(top[2])
  // Sentilan keras meluncur lebih jauh dari geseran jarinya, tanpa mundur dan tanpa jeda.
  await from(0)
  await page.waitForTimeout(300)
  await record()
  await swipe(400, 5)
  expect(await rest()).toBeGreaterThan(460)
  const seen = await seamless()
  expect(seen.back).toBe(false)
  expect(seen.longest).toBeLessThan(6)
})
test('D35 · pindah antar halaman luar saling memudar, halaman kerja tidak ikut', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    const w = window as unknown as { turns: string[] },
      start = document.startViewTransition.bind(document)
    w.turns = []
    document.startViewTransition = ((run: () => void) => {
      w.turns.push(location.pathname)
      return start(run)
    }) as typeof document.startViewTransition
  })
  const turns = () => page.evaluate(() => (window as unknown as { turns: string[] }).turns)
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  // Tautan bagian di halaman yang sama tetap menggulir.
  await page.evaluate(() => document.querySelector<HTMLElement>('a[href="#brand"]')!.click())
  await expect(page).toHaveURL('/#brand')
  expect(await turns()).toEqual([])
  await page.locator('footer').getByRole('button', { name: 'Privasi' }).click()
  await expect(page).toHaveURL('/privasi')
  await expect(page.locator('h1')).toBeVisible()
  expect(await turns()).toEqual(['/privasi'])
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.goBack()
  await expect(page.locator('main.ar')).toBeVisible()
  expect(await turns()).toEqual(['/privasi', '/'])
  // Kembali ke tempat yang tadi dibaca.
  await expect(page.locator('footer').getByRole('button', { name: 'Privasi' })).toBeInViewport()
  await page.goto('/login')
  await signIn(page, 'demo0@example.invalid')
  await expect(page).toHaveURL('/app/home')
  await expect(page.locator('main h1')).toContainText('Assalamu')
  expect(await turns()).toEqual(['/app/home'])
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent === 'Produk')!.click())
  await expect(page.locator('main h1')).toHaveText(/Produk|Daftar produk/)
  expect(await turns()).toEqual(['/app/home'])
  // Gerakan dikurangi: pindah langsung.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('header.ar-nav').getByRole('button', { name: 'Keranjang' }).click()
  await expect(page).toHaveURL('/keranjang')
  expect(await turns()).toEqual([])
  expect(errors).toEqual([])
})
test('D34 · tombol kembali ke atas muncul mulai dari galeri dan tidak menutupi kaki halaman', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  const up = page.getByRole('link', { name: 'Kembali ke atas' })
  await expect(up).toBeHidden()
  // Tidak menimpa kendali cerita dan panah produk.
  for (const part of ['#founder', '#brand']) {
    await page.evaluate((x) => document.querySelector(x)!.scrollIntoView(), part)
    await page.waitForTimeout(300)
    await expect(up).toBeHidden()
  }
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await expect(up).toBeVisible()
  await expect
    .poll(async () => {
      const a = (await up.boundingBox())!,
        links = await page.locator('.ar-foot').locator('a, button').all()
      for (const x of links) {
        const b = (await x.boundingBox())!
        if (a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height) return false
      }
      return true
    })
    .toBe(true)
  await up.click()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await expect(up).toBeHidden()
})
test('D34 · Daftar sebagai mitra tetap ada saat masuk sebagai Admin', async ({ page, isMobile }) => {
  await page.goto('/login')
  await signIn(page, 'demo0@example.invalid')
  await expect(page).toHaveURL('/app/home')
  await page.goto('/')
  if (!isMobile) await expect(page.locator('header.ar-nav').getByRole('button', { name: 'Buka dashboard' })).toBeVisible()
  await page.locator('footer').getByRole('button', { name: 'Daftar sebagai mitra' }).click()
  await expect(page).toHaveURL('/daftar-mitra')
  await expect(page.getByLabel('Nama lengkap')).toBeVisible()
})

test('D36 · kepala web utama tetap terlihat dan terbaca di setiap bagian', async ({ page, isMobile }) => {
  await page.goto('/')
  const head = page.locator('header.ar-nav'),
    to = (x: string) => page.evaluate((x) => document.querySelector(x)!.scrollIntoView(), x)
  await expect(head).toBeVisible()
  await expect(head).not.toHaveAttribute('data-stuck')
  for (const part of ['#tentang', '#founder', '#brand', '#galeri', '.ar-end']) {
    await to(part)
    await expect(head).toHaveAttribute('data-stuck', 'true')
    await expect(head.getByRole('button', { name: 'Keranjang' })).toBeInViewport()
    expect((await head.boundingBox())!.y, part).toBe(0)
  }
  const ink = () => head.getByRole('button', { name: 'Keranjang' }).evaluate((x) => getComputedStyle(x).color)
  await to('#brand')
  const dark = await ink()
  if (isMobile) {
    // Kendali cerita dan pilihan brand ada di bawah navbar, tidak tertutup olehnya.
    const low = (await head.boundingBox())!.height
    for (const [part, control] of [['#founder', '.ar-kendali'], ['#brand', '.ar-jalur']] as const) {
      await to(part)
      expect((await page.locator(control).boundingBox())!.y, control).toBeGreaterThanOrEqual(low)
    }
    await page.locator('.ar-jalur').getByRole('button', { name: 'XANARA' }).click()
  } else await page.getByRole('button', { name: 'Buka XANARA' }).click()
  await expect(head).toHaveAttribute('data-terang', 'true')
  await expect.poll(ink).not.toBe(dark)
})
test('D36 · rincian produk punya alamat sendiri, bisa ditutup, dan tidak menggeser halaman', async ({ page }) => {
  const sheet = await rincian(page, 'Serum')
  await expect(sheet).toContainText('Rp299.000')
  await expect(sheet).toContainText('EGCG, Symwhite 377, niacinamide, tranexamide acid, ceramide complex')
  await expect(sheet).toContainText('20 ml')
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await expect(page).toHaveURL('/#brand')
  await expect(page.locator('#brand')).toBeInViewport()
  const open = page.locator('#brand').getByRole('button', { name: 'Rincian MATARA' })
  await open.click()
  await expect(page).toHaveURL('/#produk-matara')
  const before = await page.evaluate(() => scrollY)
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(Math.abs((await page.evaluate(() => scrollY)) - before)).toBeLessThan(2)
  await expect(open).toBeFocused()
})
test('D36 · ketujuh produk dipesan dari rinciannya, pindah ke akun, dan masuk ke Admin', async ({ page }) => {
  test.setTimeout(120000)
  for (const name of semua) {
    const sheet = await rincian(page, name)
    if (name === 'Serum') await sheet.getByRole('button', { name: 'Tambah jumlah' }).click()
    await sheet.getByRole('button', { name: 'Pesan ' + name }).click()
    await expect(page).toHaveURL('/keranjang')
    await expect(page.locator('.basket')).toContainText(name)
  }
  await expect(page.locator('.basket-line')).toHaveCount(7)
  // 3 × 399.000 dan 5 × 299.000.
  await expect(page.locator('.checkout-total')).toContainText('Rp2.692.000')
  await byName(page, 'Checkout').click()
  await signIn(page, 'pelanggan@example.com')
  await expect(page).toHaveURL('/app/checkout')
  await page.getByLabel('Kota dan kecamatan').fill('Solo, Banjarsari')
  await page.getByLabel('Kode pos').fill('57139')
  await placeOrder(page)
  await expect(page).toHaveURL(/order\/\d+$/)
  const number = page.url().match(/\d+$/)![0]
  await buka(page, 0, 'order/' + number)
  for (const name of semua) await expect(page.locator('main')).toContainText(name)
  await expect(page.locator('main')).toContainText('Rp2.707.000')
})
test('D36 · tombol WhatsApp CS mengikuti nomor di Pengaturan perusahaan', async ({ page, isMobile }) => {
  await page.goto('/')
  const help = page.locator('.ar-foot').getByRole('link', { name: 'WhatsApp CS' })
  await expect(help).toHaveAttribute('href', /^https:\/\/wa\.me\/6281200000999\?text=/)
  if (isMobile) {
    await byName(page, 'Menu').click()
    await expect(page.getByRole('dialog').getByRole('link', { name: 'WhatsApp CS' })).toBeVisible()
  }
  await buka(page, 0, 'settings')
  await page.getByLabel('Kontak bantuan').fill('Customer Service ARA Innovation')
  await page.locator('main form .primary').click()
  await expect(page.getByRole('status')).toBeVisible()
  await as(page, -1)
  await page.goto('/')
  await expect(page.locator('.ar-foot')).toContainText('Instagram XANARA')
  await expect(help).toHaveCount(0)
})

test('D32 · daftar sebagai mitra dari bawah web utama sampai akun aktif', async ({ context, browser }) => {
  test.setTimeout(90000)
  const calon = await context.newPage()
  await calon.goto('/')
  await calon.locator('footer').getByRole('button', { name: 'Daftar sebagai mitra' }).click()
  await expect(calon).toHaveURL('/daftar-mitra')
  await calon.getByLabel('Nama lengkap').fill('Mitra Web')
  await calon.getByLabel('Nomor WhatsApp').fill('081266667777')
  await calon.getByLabel('Email', { exact: true }).fill('mitra@example.test')
  await calon.getByLabel('Kota domisili').fill('Solo')
  await calon.getByLabel('Saya bersedia dihubungi dan setuju dengan Kebijakan Privasi').check()
  await byName(calon, 'Kirim pendaftaran').click()
  await expect(calon.getByRole('heading', { name: 'Pendaftaran terkirim' })).toBeFocused()

  const admin = await orangLain(browser)
  await buka(admin, 0, 'members?tab=5')
  await admin.getByRole('button', { name: /Mitra Web/ }).click()
  await expect(admin.locator('main')).toContainText('Web utama')
  await expect(admin.locator('main')).toContainText('Solo')
  await admin.getByLabel('Bukti pendaftaran').setInputFiles(resolve('apps/web/public/aset/tanpa-foto.webp'))
  await admin.getByLabel('Identitas dan alamat telah diperiksa').check()
  // Terafiliasi harus punya pengundang.
  await admin.getByLabel('Penempatan').selectOption('Terafiliasi')
  await byName(admin, 'Setujui pengajuan').click()
  await expect(admin.getByText('Pilih pengundang untuk mitra terafiliasi.').first()).toBeVisible()
  await admin.locator('select[name=leader]').selectOption({ index: 1 })
  await byName(admin, 'Setujui pengajuan').click()
  await expect(admin.locator('main')).toContainText('Disetujui')

  await byName(calon, 'Selesai').click()
  let link: string | undefined
  await expect.poll(async () => (link = (await surat('mitra@example.test'))?.action?.path)).toBeTruthy()
  await calon.context().clearCookies()
  await calon.goto(link!)
  await buatSandi(calon, baru)
  await expect(calon).toHaveURL('/app/home')
  await expect(calon.locator('h1')).toContainText('Mitra')
})
test('D35 · masuk dari alamat yang tidak dikenal tetap sampai ke Beranda', async ({ page }) => {
  await page.goto('/masuk')
  await signIn(page, 'demo0@example.invalid')
  await expect(page).toHaveURL(/\/app\/home$/)
  await page.goto('/alamat-salah')
  await expect(page).toHaveURL(/\/app\/home$/)
})
