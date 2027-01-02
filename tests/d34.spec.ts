import { as, buka, expect, mulaiDari, test, type Page } from './sesi'

const lembar = (page: Page) => page.getByRole('dialog')
/** Jual satu MATARA tunai dari layar kasir yang sudah terbuka. */
async function jual(page: Page) {
  await page.getByRole('button', { name: 'Tambah MATARA' }).click()
  const tray = page.getByRole('button', { name: /Lihat Keranjang/ })
  if (await tray.isVisible()) await tray.click()
  await page.getByRole('button', { name: 'Bayar', exact: true }).click()
  await page.getByText('Uang pas').click()
  await page.getByRole('button', { name: /^Terima Rp.* dan serahkan$/ }).click()
  await expect(page.getByText('Buat Struk', { exact: true })).toBeVisible()
}

test('D34 · pengeluaran salah catat dibatalkan dengan alasan dan tetap terlihat', async ({ page }) => {
  await buka(page, 1, 'cost')
  await page.getByLabel(/Keterangan|Untuk apa/).first().fill('Listrik salah ketik')
  await page.getByLabel(/Nominal/).first().fill('9000000')
  await page.locator('main form').getByRole('button').last().click()
  await buka(page, 1, 'finance')
  const row = page.getByRole('button', { name: /Listrik salah ketik/ }).first()
  await row.click()
  await lembar(page).getByLabel('Alasan pembatalan').fill('abc')
  await lembar(page).getByRole('button', { name: 'Batalkan pengeluaran' }).click()
  await expect(lembar(page)).toContainText('minimal 5 karakter')
  await lembar(page).getByLabel('Alasan pembatalan').fill('Nominal kelebihan nol')
  await lembar(page).getByRole('button', { name: 'Batalkan pengeluaran' }).click()
  await expect(lembar(page)).toHaveCount(0)
  await expect(row).toContainText('Dibatalkan')
  await row.click()
  await expect(lembar(page)).toContainText('Nominal kelebihan nol')
  await expect(lembar(page).getByRole('button', { name: 'Batalkan pengeluaran' })).toHaveCount(0)
})

test('D34 · nota offline yang ditolak: tutup shift menunggu, hapus wajib beralasan', async ({ page, context }) => {
  await buka(page, 1, 'pos')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.getByRole('button', { name: /^Shift/ }).click()
  await lembar(page).getByRole('button', { name: 'Buka shift' }).click()
  await lembar(page).getByLabel('Modal awal (Rp)').fill('100000')
  await lembar(page).getByRole('button', { name: 'Buka shift' }).click()
  await expect(lembar(page)).toHaveCount(0)
  await context.setOffline(true)
  await jual(page)
  // Server menolak nota ini begitu tersambung.
  await page.route('**/api/v1/perintah', async (route) =>
    (route.request().postData() ?? '').includes('"pos.sell"')
      ? route.fulfill({ status: 400, contentType: 'application/json', body: '{"pesan":"Stok tidak cukup."}' })
      : route.continue(),
  )
  const refused = page.waitForResponse((x) => x.url().endsWith('/perintah') && x.status() === 400)
  await context.setOffline(false)
  await refused
  await page.goto('/app/pos')
  await page.getByRole('button', { name: /^Shift/ }).click()
  await expect(lembar(page)).toContainText('Stok tidak cukup.')
  await lembar(page).getByRole('button', { name: 'Tutup shift' }).click()
  await expect(lembar(page)).toContainText('Kirim atau hapus nota offline sebelum menutup shift.')
  await lembar(page).getByRole('button', { name: 'Hapus', exact: true }).click()
  await lembar(page).getByLabel('Alasan').fill('Pembeli batal, uang dikembalikan')
  await lembar(page).getByRole('button', { name: 'Hapus nota' }).click()
  await expect(lembar(page)).toHaveCount(0)
  await page.getByRole('button', { name: /^Shift/ }).click()
  await expect(lembar(page)).not.toContainText('Nota offline')
  await lembar(page).getByRole('button', { name: 'Tutup shift' }).click()
  // Kas seharusnya kembali ke modal awal, jadi tidak ada selisih palsu.
  await expect(lembar(page)).toContainText('Rp100.000')
  await buka(page, 0, 'activity?tab=2')
  await expect(page.locator('main')).toContainText('Hapus nota offline')
})

test('D34 · satu bagian yang rusak tidak membuat layar putih', async ({ page }) => {
  await page.route('**/api/v1/data', async (route) => {
    const answer = await route.fetch()
    // Harga produk hilang, seperti data yang tidak lengkap.
    await route.fulfill({ response: answer, body: (await answer.text()).replaceAll('"prices"', '"hilang"') })
  })
  await buka(page, 0, 'products?tab=0')
  const broken = page.getByText('Bagian ini gagal ditampilkan.')
  await expect(broken).toBeVisible()
  await expect(page.getByRole('link', { name: 'Beranda' })).toBeVisible()
  await expect(page.locator('main h1')).toBeVisible()
})

test('D34 · Semua Mitra di HP: baris cabang, pencarian cabang, dan orangnya', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Khusus HP')
  await buka(page, 0, 'members?tab=4')
  const strip = page.getByRole('group', { name: 'Cabang' })
  await expect(strip.getByRole('button', { pressed: true })).toHaveCount(1)
  await expect(page.locator('.org-person').first()).toBeVisible()
  await page.getByRole('button', { name: 'Semua cabang' }).click()
  await expect(lembar(page)).toBeVisible()
  await lembar(page).getByRole('button', { name: /Solo/ }).first().click()
  await expect(lembar(page)).toHaveCount(0)
  await expect(strip.getByRole('button', { pressed: true })).toContainText('Solo')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('D34 · aplikasi bisa dipasang di layar utama', async ({ page, request }) => {
  await page.goto('/login')
  const path = await page.locator('link[rel=manifest]').getAttribute('href')
  const manifest = await (await request.get(path!)).json()
  expect(manifest).toMatchObject({ name: 'ARA Innovation', display: 'standalone', start_url: '/app' })
  for (const icon of manifest.icons) expect((await request.get(icon.src)).headers()['content-type']).toBe('image/png')
})

const catat = async (page: Page, name: string) => {
  await page.getByLabel(/Keterangan|Untuk apa/).first().fill(name)
  await page.getByLabel(/Nominal/).first().fill('45000')
}
const simpan = (page: Page) => page.locator('main form').getByRole('button').last()

test('D34 · jawaban server hilang di jalan: isian tetap ada dan simpan ulang tidak menggandakan', async ({ page }) => {
  await buka(page, 1, 'cost')
  await catat(page, 'Parkir sekali saja')
  let cut = 0
  await page.route('**/api/v1/perintah', async (route) => {
    // Server sudah menyimpan, tetapi jawabannya tidak pernah sampai.
    if (!cut++) await route.fetch().then(() => route.abort('connectionreset'))
    else await route.continue()
  })
  await simpan(page).click()
  await expect(page.locator('main form').getByRole('alert')).toContainText('Tidak ada koneksi')
  await expect(page.getByLabel(/Keterangan|Untuk apa/).first()).toHaveValue('Parkir sekali saja')
  await simpan(page).click()
  await expect.poll(() => cut).toBe(2)
  await expect(page.locator('main form').getByRole('alert')).toHaveCount(0)
  await buka(page, 1, 'finance')
  await expect(page.getByRole('button', { name: /Parkir sekali saja/ })).toHaveCount(1)
})

test('D34 · mencoba lagi setelah ditolak: klik ganda tidak mengenai isian lain', async ({ page }) => {
  await as(page, -1)
  await page.route('**/api/v1/public/mitra', async (route) => {
    await new Promise((done) => setTimeout(done, 300))
    await route.fulfill({ status: 400, contentType: 'application/json', body: '{"pesan":"Nomor sudah terdaftar."}' })
  })
  await page.goto('/daftar-mitra')
  const form = page.locator('form').filter({ hasText: 'Kota domisili' }),
    send = form.getByRole('button', { name: /Kirim pendaftaran|Memproses/ })
  await form.locator('[name=name]').fill('Uji Coba')
  await form.locator('[name=phone]').fill('081234567890')
  await form.locator('[name=email]').fill('uji@toko.co.id')
  await form.locator('[name=city]').fill('Solo')
  await form.locator('[name=setuju]').check()
  await send.click()
  await expect(form.getByRole('alert')).toHaveText('Nomor sudah terdaftar.')
  await send.scrollIntoViewIfNeeded()
  const before = (await send.boundingBox())!
  await send.dblclick()
  expect((await send.boundingBox())!.y).toBeCloseTo(before.y, 0)
  await expect(form.getByRole('alert')).toHaveText('Nomor sudah terdaftar.')
  await expect(form.locator('[name=setuju]')).toBeChecked()
})

test('D34 · server lambat: tombol simpan menunggu dan klik berulang hanya sekali terkirim', async ({ page }) => {
  await buka(page, 1, 'cost')
  await catat(page, 'Galon lambat')
  let sent = 0
  await page.route('**/api/v1/perintah', async (route) => {
    sent++
    await new Promise((done) => setTimeout(done, 1500))
    await route.continue()
  })
  const button = simpan(page)
  await button.dblclick()
  await expect(button).toBeDisabled()
  await button.click({ force: true })
  await expect(page.locator('main form').getByRole('alert')).toHaveCount(0)
  await page.waitForTimeout(2200)
  expect(sent).toBe(1)
  await buka(page, 1, 'finance')
  await expect(page.getByRole('button', { name: /Galon lambat/ })).toHaveCount(1)
})

test('D34 · sesi habis saat mengisi formulir: masuk lagi kembali ke halaman dan isian yang sama', async ({ page, context }) => {
  await buka(page, 1, 'cost')
  await catat(page, 'Bensin sebelum sesi habis')
  await context.clearCookies()
  await simpan(page).click()
  await expect(page.getByLabel('Kata sandi', { exact: true })).toBeVisible()
  await as(page, 1)
  await page.goto('/app/cost')
  await expect(page.getByLabel(/Keterangan|Untuk apa/).first()).toHaveValue('Bensin sebelum sesi habis')
  await simpan(page).click()
  await buka(page, 1, 'finance')
  await expect(page.getByRole('button', { name: /Bensin sebelum sesi habis/ })).toHaveCount(1)
})

test('D34 · dua tab selalu sama, dan keluar di satu tab menutup tab lain', async ({ page, context }) => {
  await buka(page, 1, 'finance')
  const second = await context.newPage()
  await second.goto('/app/cost')
  await catat(second, 'Dari tab kedua')
  await simpan(second).click()
  await expect(page.getByRole('button', { name: /Dari tab kedua/ })).toHaveCount(1)
  await second.evaluate(async () => {
    await fetch('/api/v1/auth/keluar', { method: 'POST', headers: { 'X-ARA': '1', 'Content-Type': 'application/json' }, body: '{}' })
    new BroadcastChannel('ara').postMessage('berubah')
  })
  await expect(page.getByRole('button', { name: /Dari tab kedua/ })).toHaveCount(0)
  await expect(page.getByLabel('Kata sandi', { exact: true })).toBeVisible()
})

test('D34 · pengaturan yang belum lengkap terlihat di Beranda penjual dan bisa diisi dari sana', async ({ page }) => {
  await mulaiDari('kosong')
  await buka(page, 0, 'home')
  const main = page.locator('main')
  for (const text of ['Rekening belum diisi.', 'Alamat pengambilan belum diisi.', 'Belum ada produk yang dijual.', 'Kontak bantuan belum diisi.'])
    await expect(main).toContainText(text)
  await main.locator('.ready-notice', { hasText: 'Rekening belum diisi.' }).getByRole('button').click()
  await lembar(page).getByLabel('Nomor rekening').fill('1234567890')
  await lembar(page).getByLabel('Nama bank').fill('BSI')
  await lembar(page).getByLabel('Nama pemilik').fill('ARASS')
  await lembar(page).getByRole('button', { name: /Simpan/ }).click()
  await expect(lembar(page)).toHaveCount(0)
  await expect(main).not.toContainText('Rekening belum diisi.')
  await main.locator('.ready-notice', { hasText: 'produk' }).getByRole('button').click()
  await expect(page.locator('h1')).toHaveText('Data produk')
})

test('D34 · Ambil sendiri tidak bisa dipilih bila penjual belum mengisi alamat', async ({ page }) => {
  await mulaiDari('belumSiap')
  await buka(page, 4, 'catalog')
  await page.getByRole('button', { name: 'Tambah', exact: true }).first().click()
  await page.locator('.tray').click()
  await page.getByRole('button', { name: 'Checkout', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Ambil sendiri' })).toBeDisabled()
  await expect(page.locator('main')).toContainText('Alamat pengambilan belum diisi penjual.')
})

for (const who of [0, 1, 4, 5, 6])
  test(`D34 · halaman HP tidak melebar saat berpindah, akun ${who}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'hp', 'Hanya HP yang memperkecil halaman yang melebar.')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await buka(page, who, 'home')
    await page.evaluate(() => {
      const wide: string[] = ((window as unknown as { lebar: string[] }).lebar = [])
      const look = () => {
        const width = document.documentElement.scrollWidth
        if (width > screen.width) wide.push(location.pathname + ' ' + width)
        requestAnimationFrame(look)
      }
      look()
    })
    const bar = page.getByRole('navigation').last().locator('button:not(.quick-action)')
    await expect(bar.nth(2)).toBeVisible()
    const count = await bar.count()
    expect(count).toBeGreaterThan(2)
    for (let i = count - 1; i >= 0; i--) {
      await bar.nth(i).click()
      await page.waitForTimeout(500)
    }
    expect(await page.evaluate(() => (window as unknown as { lebar: string[] }).lebar)).toEqual([])
  })

test('D34 · daftar panjang dibuka bertahap, lengkap, dan tidak kembali ke awal', async ({ page }) => {
  await mulaiDari('besar')
  await buka(page, 0, 'orders')
  const rows = page.locator('main .order-line')
  await expect(rows).toHaveCount(20)
  await page.getByRole('button', { name: 'Tampilkan lagi' }).click()
  await expect(rows).toHaveCount(40)
  await rows.nth(35).click()
  await expect(page).toHaveURL(/order\/\d+/)
  await page.goBack()
  await expect(rows).toHaveCount(40)
  await buka(page, 0, 'activity')
  await expect(page.locator('main .card .row')).toHaveCount(20)
})
