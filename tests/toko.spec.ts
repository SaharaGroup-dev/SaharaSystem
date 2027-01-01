import { resolve } from 'node:path'
import { placeOrder } from './belanja'
import { tamu as test, expect, type Page, buatSandi, buka, daftar, orangLain, sandi as contoh, surat } from './sesi'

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
  await expect(buyer.locator('.login')).toContainText('2 botol menunggu di keranjang')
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
  await expect(shop.locator('section[aria-label=MATARA]')).toContainText('Rp425.000', slow)
  await expect(shop.locator('section[aria-label=MATARA]')).toContainText('Ylang ylang')
  // Stok SEVRA dihabiskan lewat barang keluar.
  await buka(admin, 0, 'stock/2')
  await byName(admin, 'Barang keluar').click()
  const sheet = admin.getByRole('dialog')
  await sheet.getByLabel('Jumlah').fill(String(await free(admin)))
  await sheet.getByLabel('Alasan').last().fill('Dipindah ke pameran')
  await sheet.locator('.primary').click()
  await expect(sheet).toHaveCount(0)
  await expect(shop.getByRole('button', { name: 'SEVRA sedang habis' }).first()).toBeDisabled(slow)
  await expect(shop.getByRole('button', { name: 'Pesan MAJES' }).first()).toBeEnabled()
})
/** Stok bebas SEVRA di Pusat menurut data yang sedang dipakai. */
async function free(page: Page) {
  const text = await page.locator('.stock-figures').innerText()
  return Number(text.match(/(?:Tersedia|Bebas)\s*(\d+)/i)![1])
}

test('D32 · keranjang tidak pindah ke akun mitra, dan web kerja tersambung ke web utama', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Pesan MAJES' }).first().click()
  await byName(page, 'Checkout').click()
  await signIn(page, 'demo3@example.invalid')
  await expect(page).toHaveURL('/app/home')
  await expect(page.getByRole('status')).toContainText('Pesanan web utama memakai akun pelanggan')
  await buka(page, 3, 'basket')
  await expect(page.locator('main')).toContainText('Keranjang masih kosong')
  await byName(page, 'Menu profil').click()
  await byName(page, 'Lihat web utama').click()
  await expect(page).toHaveURL('/')
  await expect(byName(page, 'Buka dashboard')).toBeVisible()
  await expect(byName(page, 'Keranjang, 1 botol')).toBeVisible()
  await byName(page, 'Keranjang, 1 botol').click()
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
    await expect(page).toHaveURL('/#aroma')
    await expect(page.locator('#aroma')).toBeInViewport()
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
  await page.getByRole('link', { name: 'Temukan aromamu' }).click()
  await expect(page).toHaveURL('/#aroma')
  await expect
    .poll(() => page.evaluate(() => Math.abs(document.getElementById('aroma')!.getBoundingClientRect().top)))
    .toBeLessThan(2)
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen)
  expect(seen.length, 'bergerak bertahap').toBeGreaterThan(8)
  expect(seen.every((y, i) => !i || y >= seen[i - 1]!)).toBe(true)
  expect(await taken()).toBe(true)
  // Pilihan mengurangi gerakan tetap satu bagian, hanya tanpa animasi.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await taken()).toBe(true)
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
  /** Bagian yang atasnya tepat di atas layar, setelah gulir benar-benar diam. */
  const rest = () =>
    page.evaluate(async () => {
      for (let y = -1; y !== scrollY; await new Promise((done) => setTimeout(done, 400))) y = scrollY
      return [...document.querySelectorAll('main > section')].findIndex(
        (e) => Math.abs(e.getBoundingClientRect().top) < 2,
      )
    })
  /** Rekam posisi, lalu pastikan halaman tidak pernah mundur. */
  const record = () =>
    page.evaluate(() => {
      const seen = ((window as unknown as { seen: number[] }).seen = [scrollY])
      addEventListener('scroll', () => seen.push(scrollY))
    })
  const forward = () =>
    page.evaluate(() => (window as unknown as { seen: number[] }).seen.every((y, i, all) => !i || y >= all[i - 1]! - 1))
  /** Putaran roda dengan jeda pasti, supaya hasilnya tidak bergantung pada kecepatan komputer. */
  const rollAt = (times: number[], size: number | number[] = 100, last = 0) =>
    page.evaluate(
      async ({ times, size, last }) => {
        const start = performance.now(),
          part = document.querySelector('main > section')!,
          until = (time: number) => new Promise((done) => setTimeout(done, start + time - performance.now()))
        for (const [i, time] of times.entries()) {
          await until(time)
          const event = new WheelEvent('wheel', { deltaY: Array.isArray(size) ? size[i]! : size, bubbles: true, cancelable: true })
          Object.defineProperty(event, 'timeStamp', { value: start + time })
          part.dispatchEvent(event)
        }
        await until(times.at(-1)! + last)
      },
      { times, size, last },
    )
  const roll = (count: number, gap: number, size = 100) =>
    rollAt(Array.from({ length: count }, (_, i) => i * gap), size, gap)
  return { rest, record, forward, roll, rollAt }
}
test('D34 · satu gulir selalu satu bagian, sekencang apa pun', async ({ page, isMobile }) => {
  const { rest, record, forward, roll, rollAt } = scroller(page)
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  await record()
  if (isMobile) {
    // Henti bawaan browser menarik geseran pendek kembali, jadi tidak boleh dipakai lagi.
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType)).toBe('none')
    const cdp = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y = 0) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 195, y }] })
    const last = await page.locator('main > section').first().evaluate((e) => e.getBoundingClientRect().height)
    await page.evaluate((y) => scrollTo(0, y), Math.max(0, last - page.viewportSize()!.height))
    await touch('touchStart', 520)
    for (let i = 1; i <= 12; i++) await touch('touchMove', 520 - i * 20)
    await touch('touchEnd')
    await expect.poll(rest).toBe(1)
    expect(await forward()).toBe(true)
    // Sentilan keras tetap berhenti di bagian berikutnya, atau di ujung bagian yang lebih tinggi dari layar.
    const target = () =>
      page.evaluate(() => {
        const parts = [...document.querySelectorAll<HTMLElement>('main > section')].map((e) => e.offsetTop)
        const next = parts.find((y) => y > scrollY + 2)!
        return Math.max(next, scrollY) - scrollY > innerHeight + 2 ? next - innerHeight : next
      })
    const stop = await target()
    await touch('touchStart', 700)
    for (let i = 1; i <= 5; i++) await touch('touchMove', 700 - i * 120)
    await touch('touchEnd')
    await rest()
    expect(Math.abs((await page.evaluate(() => scrollY)) - stop)).toBeLessThan(3)
    return
  }
  await page.mouse.move(600, 400)
  await page.mouse.wheel(0, 100)
  expect(await rest()).toBe(1)
  // Satu sentilan jari sering berisi beberapa klik roda. Itu tetap satu bagian.
  await roll(4, 40)
  expect(await rest()).toBe(2)
  // Putaran cepat dan keras juga tidak melompati bagian.
  await roll(20, 20, 300)
  expect(await rest()).toBe(3)
  // Takik terakhir yang makin jarang masih putaran yang sama.
  await rollAt([0, 40, 80, 130, 210, 340, 590])
  expect(await rest()).toBe(4)
  expect(await forward()).toBe(true)
  await roll(1, 0, -100)
  const back = await rest()
  expect(back).toBe(3)
  // Gerakan kedua setelah jeda singkat tidak hilang walau halaman masih bergerak, jadi halaman tidak terasa terkunci.
  await roll(1, 500)
  await roll(1, 0)
  expect(await rest()).toBe(back + 2)
  // Arah baru langsung dituruti walau halaman masih bergerak.
  await roll(1, 200)
  await roll(1, 0, -100)
  expect(await rest()).toBe(back + 2)
  await page.evaluate(() => scrollTo(0, 0))
  await page.keyboard.press('PageDown')
  expect(await rest()).toBe(1)
  await page.keyboard.press('ArrowUp')
  expect(await rest()).toBe(0)
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await rest()
  await expect(page.locator('footer').getByRole('button', { name: 'Daftar sebagai mitra' })).toBeInViewport()
})
test('D34 · gulir cepat beruntun dan sapuan touchpad tetap satu bagian', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Roda dan touchpad hanya ada di desktop')
  const { rest, record, forward, rollAt } = scroller(page)
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  // Sentilan cepat beruntun dan seretan touchpad yang besarnya naik turun tetap satu gerakan.
  await record()
  const burst = Array.from({ length: 10 }, (_, k) => Array.from({ length: 6 }, (_, i) => k * 360 + i * 25)).flat()
  await rollAt(burst)
  expect(await rest(), 'sentilan beruntun').toBe(1)
  const drag = Array.from({ length: 140 }, (_, i) => (i < 90 ? 6.3 + ((i * 37) % 70) : Math.max(1.3, 60.3 * 0.92 ** (i - 90))))
  await rollAt(drag.map((_, i) => i * 12), drag)
  expect(await rest(), 'seretan touchpad').toBe(2)
  const swipes = Array.from({ length: 8 }, (_, k) =>
    Array.from({ length: 22 }, (_, i) => ({ at: k * 390 + i * 12, size: i < 8 ? 20.3 + i * 19 : 150.3 * 0.9 ** (i - 8) })),
  ).flat()
  await rollAt(swipes.map((x) => x.at), swipes.map((x) => x.size))
  expect(await rest(), 'sapuan touchpad beruntun').toBe(3)
  expect(await forward()).toBe(true)
})
test('D34 · roda yang terus diputar berhenti di setiap bagian', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Roda hanya ada di desktop')
  const { rest, record, roll } = scroller(page)
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  // Roda yang terus diputar lanjut satu per satu dan berhenti di setiap bagian.
  await record()
  await roll(45, 80)
  const far = await rest()
  expect(far).toBeGreaterThan(1)
  // Setiap bagian yang dilewati dicapai tepat di atasnya dulu, bukan dilintasi begitu saja.
  expect(
    await page.evaluate((far) => {
      const seen = (window as unknown as { seen: number[] }).seen
      return [...document.querySelectorAll<HTMLElement>('main > section')]
        .slice(1, far + 1)
        .every((part) => seen.some((y) => Math.abs(y - part.offsetTop) < 1))
    }, far),
  ).toBe(true)
})
test('D34 · tombol kembali ke atas muncul setelah pembuka dan tidak menutupi kaki halaman', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  const up = page.getByRole('link', { name: 'Kembali ke atas' })
  await expect(up).toBeHidden()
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
test('D34 · Daftar sebagai mitra tetap ada saat masuk sebagai Admin', async ({ page }) => {
  await page.goto('/login')
  await signIn(page, 'demo0@example.invalid')
  await expect(page).toHaveURL('/app/home')
  await page.goto('/')
  await expect(page.locator('header.ar-nav').getByRole('button', { name: 'Buka dashboard' })).toBeVisible()
  await page.locator('footer').getByRole('button', { name: 'Daftar sebagai mitra' }).click()
  await expect(page).toHaveURL('/daftar-mitra')
  await expect(page.getByLabel('Nama lengkap')).toBeVisible()
})

test('D33 · kepala web utama tetap terlihat setelah digulir', async ({ page }) => {
  await page.goto('/')
  const head = page.locator('header.ar-nav')
  await expect(head).toBeVisible()
  await expect(head).not.toHaveAttribute('data-stuck')
  await page.evaluate(() => scrollTo(0, 2000))
  await expect(head).toHaveAttribute('data-stuck', 'true')
  await expect(head.getByRole('button', { name: 'Keranjang' })).toBeInViewport()
  expect((await head.boundingBox())!.y).toBe(0)
})

test('D33 · setiap momen di jam tayang punya foto dan kalimat sendiri', async ({ page }) => {
  await page.goto('/')
  const jam = page.locator('#jam'),
    photos = new Set<string>(),
    texts = new Set<string>()
  for (const [name, scent] of [
    ['Kuliah', 'SEVRA'],
    ['Kerja', 'SEVRA'],
    ['Sehari-hari', 'MATARA'],
    ['Kencan', 'MATARA'],
    ['Acara formal', 'MAJES'],
    ['Pesta malam', 'MAJES'],
  ] as const) {
    await jam.getByRole('button', { name, exact: true }).click()
    const photo = jam.locator('.ar-frame img:not(.off)')
    await expect(photo).toHaveCount(1)
    await expect(photo).toHaveAttribute('alt', new RegExp(scent))
    photos.add((await photo.getAttribute('src'))!)
    texts.add(await jam.locator('.ar-txt > div:not(.off) p').innerText())
    await expect(jam.getByRole('button', { name: new RegExp('Pesan ' + scent) })).toBeVisible()
  }
  expect([photos.size, texts.size]).toEqual([6, 6])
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
