import { test, expect, type Page, buka, isiQris } from './sesi'
async function pay(page: Page) {
  await page.getByRole('button', { name: 'Tambah MATARA' }).click()
  const tray = page.getByRole('button', { name: /Lihat Keranjang/ })
  if (await tray.isVisible()) await tray.click()
  await page.getByRole('button', { name: 'Bayar', exact: true }).click()
}
test('D26 · merchant hingga pembayaran QRIS', async ({ page }) => {
  await buka(page, 0, 'pos')
  await page.getByRole('button', { name: 'QRIS belum diatur' }).click()
  await isiQris(page)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page).toHaveURL('/app/pos')
  await expect(page.getByRole('button', { name: 'QRIS aktif' })).toBeVisible()
  await pay(page)
  await page.getByRole('radio', { name: 'QRIS' }).click()
  await expect(page.getByText(/atas nama ARASS & CO/)).toBeVisible()
  await page.getByRole('button', { name: 'Tampilkan QRIS Rp399.000' }).click()
  await expect(page.getByAltText('Kode QRIS')).toBeVisible()
  await page.getByText('Verifikasi QRIS').click()
  await expect(page.getByLabel('Nominal diterima')).toHaveValue('399000')
  await page.getByLabel('Referensi mutasi').fill('QR-026')
  await page.getByRole('button', { name: 'Dana Rp399.000 masuk, serahkan barang' }).click()
  await expect(page.getByText('Buat Struk')).toBeVisible()
  await page.locator('.print-question').getByRole('button', { name: 'Cetak Struk' }).click()
  await expect(page.getByRole('button', { name: 'Cetak thermal', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await expect(page.locator('.print-question')).toHaveCount(0)
})
test('D26 · navigasi jaringan', async ({ page }) => {
  await buka(page, 0, 'members?tab=4')
  if (test.info().project.name === 'hp') await page.getByLabel('Tampilan mitra').selectOption('tree')
  else await page.getByRole('button', { name: 'Hierarki' }).click()
  await page.locator('.org-branches button,.org-unit').filter({ hasText: 'Solo' }).first().click()
  await page.locator('.org-person').first().click()
  await page.getByText('Ubah jabatan / pindah').click()
  await expect(page.getByLabel('Alasan perubahan')).toBeVisible()
  await expect(page.locator('body')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('D26 · shift, transaksi dan pembatalan', async ({ page, context }) => {
  await buka(page, 0, 'pos')
  await page.getByRole('button', { name: 'Shift belum dibuka' }).click()
  await page.getByText('Buka shift').click()
  await page.getByLabel('Modal awal').fill('50000')
  await page.locator('form').getByText('Buka shift').click()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await pay(page)
  await page.getByText('Uang pas').click()
  await page.getByRole('button', { name: /^Terima Rp.* dan serahkan$/ }).click()
  await expect(page.getByText('Buat Struk')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Buat Struk')).toBeVisible()
  await context.setOffline(false)
  await page.getByText('Batalkan nota').click()
  await page.getByLabel('Alasan pembatalan').fill('Salah input barang')
  await page.getByText('Konfirmasi pembatalan').click()
  await expect(page.getByText('Salinan VOID')).toBeVisible()
  await buka(page, 0, 'pos')
  await page.getByRole('button', { name: 'Shift aktif' }).click()
  await page.getByText('Tutup shift').click()
  await page.getByLabel('Uang di laci').fill('50000')
  await page.locator('form').getByText('Tutup shift').click()
  await page.getByRole('button', { name: 'Shift belum dibuka' }).click()
  await expect(page.getByText(/Laporan Z/)).toBeVisible()
})

test('D26 · pemindahan agen, tampilan HP dan bagan gelap', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.saharaNight = '1'
  })
  await buka(page, 0, 'members?tab=4')
  if (test.info().project.name === 'desktop') {
    await page.getByRole('button', { name: 'Hierarki' }).click()
    await page.getByRole('button', { name: 'Bagan', exact: true }).click()
  } else {
    await page.getByLabel('Tampilan mitra').selectOption('tree')
  }
  const branch = page.locator('.org-branches button,.org-unit')
  if (test.info().project.name === 'desktop')
    await page.locator('.org-unit').filter({ hasText: 'Solo' }).first().click()
  else await branch.filter({ hasText: 'Solo' }).first().click()
  const agent = page.locator('.org-person').filter({ hasText: 'Dimas Putra' })
  // D29: di HP daftar agen tertutup di bawah leadernya.
  if (test.info().project.name === 'hp')
    await page.locator('.org-agents').filter({ hasText: 'Dimas Putra' }).locator('summary').click()
  await expect(agent).toBeVisible()
  await agent.click()
  await page.getByText('Ubah jabatan / pindah').click()
  await page.getByLabel('Penugasan Dimas').selectOption({ label: 'Jadikan agen independen' })
  await page.getByLabel('Alasan perubahan').fill('Permintaan pindah dari agen')
  await page.getByRole('button', { name: 'Simpan perubahan', exact: true }).click()
  await expect(agent).toHaveCount(0)
  await page.getByText(/← Semua cabang/).click()
  await page.getByLabel('Lingkup cabang').selectOption('Independen')
  await expect(agent).toBeVisible()
  if (test.info().project.name === 'desktop') {
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.getByLabel('Tampilan mitra')).toBeVisible()
  }
})

test('D27 · koneksi Bluetooth lokal bertahan sampai kasir mencetak atau memutus', async ({ page }) => {
  await page.addInitScript(() => {
    const device = Object.assign(new EventTarget(), {
      name: 'RPP02N Simulasi',
      gatt: {
        disconnect() {
          device.dispatchEvent(new Event('gattserverdisconnected'))
        },
        async connect() {
          return {
            async getPrimaryService() {
              return {
                async getCharacteristics() {
                  return [
                    {
                      properties: { writeWithoutResponse: true },
                      async writeValueWithoutResponse(data: Uint8Array) {
                        sessionStorage.printBytes = String(
                          Number(sessionStorage.printBytes || 0) + data.length,
                        )
                      },
                    },
                  ]
                },
              }
            },
          }
        },
      },
    })
    Object.defineProperty(navigator, 'bluetooth', {
      configurable: true,
      value: {
        async requestDevice() {
          sessionStorage.pairs = String(Number(sessionStorage.pairs || 0) + 1)
          return device
        },
      },
    })
    window.addEventListener('mock-drop', () => device.gatt.disconnect())
  })
  await buka(page, 0, 'pos')
  await page.getByRole('button', { name: 'Printer belum terhubung' }).click()
  await page.getByRole('button', { name: 'Cari printer Bluetooth' }).click()
  await expect(page.locator('.printer-now')).toContainText('RPP02N Simulasi')
  await page.getByRole('button', { name: 'Tutup', exact: true }).click()
  await expect(page.getByRole('button', { name: 'RPP02N Simulasi tersambung' })).toBeVisible()
  await pay(page)
  await page.getByText('Uang pas').click()
  await page.getByRole('button', { name: /^Terima Rp.* dan serahkan$/ }).click()
  await expect(page.locator('.print-question')).toContainText('Mau cetak struk?')
  await expect(page.locator('.printer-linked')).toContainText('RPP02N Simulasi')
  await page.getByText('Buat Struk', { exact: true }).click()
  await expect(page.locator('.doc-actions button')).toHaveText([
    'Cetak',
    'Unduh Struk',
    'Bagikan',
    'Salin Link',
  ])
  await page.getByRole('button', { name: 'Cetak', exact: true }).click()
  await page.getByText('Cetak ke RPP02N Simulasi').click()
  await expect(page.getByText('Data terkirim. Periksa hasil cetak.')).toBeVisible()
  expect(await page.evaluate(() => Number(sessionStorage.printBytes))).toBeGreaterThan(100)
  expect(await page.evaluate(() => sessionStorage.pairs)).toBe('1')
  await page.evaluate(() => {
    window.dispatchEvent(new Event('mock-drop'))
  })
  await expect(page.getByText('Cetak ke RPP02N Simulasi')).toHaveCount(0)
  await expect(page.getByText('Printer terputus.')).toBeVisible()
})

test('D33 · klik produk yang sama di kasir menambah jumlahnya', async ({ page }) => {
  await buka(page, 1, 'pos')
  const item = page.getByRole('button', { name: 'Tambah MATARA' })
  await expect(item).toBeVisible()
  // Lima ketukan tanpa jeda. Tidak satu pun boleh hilang.
  await item.evaluate((el: HTMLElement) => {
    for (let i = 0; i < 5; i++) el.click()
  })
  await expect(item.locator('.pos-in-cart')).toHaveText('5')
  await item.click()
  await expect(item.locator('.pos-in-cart')).toHaveText('6')
  // Stoknya enam. Ketukan ketujuh ditolak dan jumlahnya tetap.
  await item.click()
  await expect(page.getByRole('alert').filter({ hasText: 'tersisa 6' })).toBeVisible()
  // Angka yang sama tersimpan di server, bukan hanya di layar.
  await page.waitForTimeout(500)
  await page.reload()
  await expect(item.locator('.pos-in-cart')).toHaveText('6')
})

test('D33 · minus di jumlah satu menghapus barang, di kasir dan di keranjang belanja', async ({ page }) => {
  const minus = page.getByRole('button', { name: 'Kurangi MATARA' })
  await buka(page, 1, 'pos')
  const item = page.getByRole('button', { name: 'Tambah MATARA' })
  await item.click()
  await item.click()
  await expect(item.locator('.pos-in-cart')).toHaveText('2')
  if (test.info().project.name === 'hp') await page.getByRole('button', { name: 'Lihat Keranjang' }).click()
  await minus.click()
  await expect(page.getByLabel('Jumlah MATARA')).toHaveValue('1')
  await minus.click()
  await expect(minus).toHaveCount(0)
  await expect(item.locator('.pos-in-cart')).toHaveCount(0)

  await buka(page, 6, 'detail/0')
  await page.getByRole('button', { name: 'Tambah ke keranjang' }).click()
  await buka(page, 6, 'basket')
  await minus.click()
  await expect(page.locator('main')).toContainText('Keranjang masih kosong.')
})

test('D33 · mitra yang diklik tampil sebagai panel kanan atau lembar bawah', async ({ page }) => {
  const phone = test.info().project.name === 'hp'
  // Admin, Kepala Cabang, dan Leader memakai ringkasan yang sama.
  for (const [who, path] of [[0, 'members?tab=3'], [1, 'team'], [2, 'team']] as const) {
    await buka(page, who, path)
    const row = page.locator('.member-select .row')
    const name = (await row.first().locator('strong').textContent())!
    const address = page.url()
    await row.first().click()
    const brief = page.locator('.member-brief')
    await expect(brief.locator('h3')).toHaveText(name)
    await expect(brief).toContainText('Transaksi')
    // Leader tidak melihat nominal maupun nomor HP anggota.
    await expect(brief.getByText('Total transaksi')).toHaveCount(who === 2 ? 0 : 1)
    await expect(brief.locator('button').last()).toHaveText('Buka profil')
    expect(page.url()).toBe(address)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (phone) {
      // Setelah selesai naik, lembarnya menempel di tepi bawah layar.
      await expect
        .poll(async () => {
          const box = (await page.locator('dialog[open]').boundingBox())!
          return Math.round(box.y + box.height)
        })
        .toBe(page.viewportSize()!.height)
    } else {
      const side = page.locator('.member-side')
      await expect(row.first()).toHaveAttribute('aria-current', 'true')
      if ((await row.count()) > 1) {
        // Mitra lain langsung menggantikan isi panel, tanpa menutupnya dulu.
        const other = (await row.nth(1).locator('strong').textContent())!
        await row.nth(1).click()
        await expect(brief.locator('h3')).toHaveText(other)
        await row.first().click()
      }
      await expect(brief.locator('h3')).toHaveText(name)
      await page.keyboard.press('Escape')
      await expect(side).toHaveCount(0)
      await row.first().click()
    }
    await page.getByRole('button', { name: 'Buka profil', exact: true }).click()
    await expect(page).toHaveURL(/\/app\/member\/\d+$/)
    await expect(page.locator('main')).toContainText(name)
    await page.goBack()
    if (!phone) await expect(brief.locator('h3')).toHaveText(name)
  }
})

test('D33 · kasir HP mengurangi jumlah dari kartu produk', async ({ page }) => {
  test.skip(test.info().project.name !== 'hp', 'Di layar lebar keranjangnya selalu terlihat.')
  await buka(page, 1, 'pos')
  const add = page.getByRole('button', { name: 'Tambah MATARA' }),
    less = page.getByRole('button', { name: 'Kurangi MATARA' })
  await expect(add).toBeVisible()
  await expect(less).toHaveCount(0)
  await add.click()
  await add.click()
  await less.click()
  await expect(add.locator('.pos-in-cart')).toHaveText('1')
  await less.click()
  await expect(add.locator('.pos-in-cart')).toHaveCount(0)
  await expect(less).toHaveCount(0)
})

test('D33 · tombol keluar di menu profil, dan di HP juga paling bawah halaman Akun', async ({ page }) => {
  await buka(page, 3, 'account')
  const out = page.locator('main .sign-out')
  await expect(page.locator('main .card').first()).toBeVisible()
  if (test.info().project.name !== 'hp') return void (await expect(out).toHaveCount(0))
  await out.click()
  await expect(page).toHaveURL(/login/)
})
