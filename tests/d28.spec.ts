import { test, expect, type Page, buka, rusakTotal } from './sesi'
async function sale(page: Page) {
  await buka(page, 0, 'pos')
  await page.getByRole('button', { name: 'Tambah MATARA' }).click()
  const tray = page.getByRole('button', { name: /Lihat Keranjang/ })
  if (await tray.isVisible()) await tray.click()
  await page.getByRole('button', { name: 'Bayar', exact: true }).click()
  await page.getByText('Uang pas').click()
  await page.getByRole('button', { name: /^Terima Rp.* dan serahkan$/ }).click()
  await page.getByText('Buat Struk', { exact: true }).click()
  await expect(page.getByAltText('QR segel dokumen')).toBeVisible()
  return page.getByLabel('Token SHR1').inputValue()
}
async function verify(page: Page, token: string) {
  await page.getByPlaceholder('SHR1:…').fill(token)
  await page.getByText('Periksa kode', { exact: true }).click()
}
async function account(page: Page) {
  await buka(page, 0, 'account')
  await page.getByText('Verifikasi dokumen', { exact: true }).click()
}
test('D28 · pohon jaringan dan hapus chat langsung', async ({ page }) => {
  await buka(page, 0, 'members?tab=4')
  // Tampilan awalnya daftar. Hierarki dan bagan dipilih sendiri.
  await expect(page.locator('.member-select').first()).toBeVisible()
  await expect(page.locator('.org-layout')).toHaveCount(0)
  if (test.info().project.name === 'desktop') await page.getByRole('button', { name: 'Bagan' }).click()
  else {
    await page.getByLabel('Tampilan mitra').selectOption('tree')
    // D29: di HP hierarki tertutup di awal.
    await page.getByText('Buka semua').click()
  }
  await expect(page.locator('.org-root')).toContainText('Pusat')
  await expect(page.locator('.network-branch')).toHaveCount(7)
  await expect(page.locator('.network-tree .org-person')).toHaveCount(55)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  await expect(page.locator('.network-tree')).not.toContainText('Leader · 0 agen')
  await page.getByText('Ringkas semua').click()
  await expect(page.locator('.network-tree .org-person')).toHaveCount(0)
  await buka(page, 0, 'communication?to=1')
  await page.getByPlaceholder('Ketik pesan').fill('Uji hapus lokal')
  await page.getByRole('button', { name: 'Kirim', exact: true }).click()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Hapus', exact: true }).click()
  await page.getByText('Hapus untuk semua').click()
  await expect(page.getByRole('log')).toContainText('Pesan dihapus')
  await page.reload()
  await expect(page.locator('main')).not.toContainText('Uji hapus lokal')
})
test('D28 · segel, PNG, rotasi, pembatalan dan pencabutan', async ({ page }) => {
  const token = await sale(page)
  expect(token.startsWith('SHR1:')).toBeTruthy()
  const receipt = page.url().split('#')[0]!
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByText('Unduh PNG bersegel').click(),
  ])
  const file = await download.path()
  await account(page)
  const result = page.locator('.seal-result')
  const upload = page.locator('.seal-upload input')
  await upload.setInputFiles(file)
  await expect(result).toContainText('REGISTERED_OK · INTACT', { timeout: 12000 })
  await expect(result).toContainText('MATARA')
  const image = await upload.evaluate(async (el) => {
    const file = (el as HTMLInputElement).files
    return file?.length
  })
  expect(image).toBe(0)
  const data = await import('node:fs/promises').then((fs) => fs.readFile(file))
  const changed = await page.evaluate(async (b64) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + b64
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const ctx = c.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    ctx.fillStyle = 'red'
    ctx.fillRect(22, 40, 1, 1)
    return c.toDataURL().split(',')[1]!
  }, data.toString('base64'))
  await upload.setInputFiles({
    name: 'diubah.png',
    mimeType: 'image/png',
    buffer: Buffer.from(changed, 'base64'),
  })
  await expect(result).toContainText('PIXEL_TAMPERED', { timeout: 12000 })
  await page.getByText('Kunci segel').click()
  await page.getByText('Rotasi kunci').click()
  await page.getByRole('button', { name: 'Ya, ganti kunci' }).click()
  await expect(page.getByText('Kunci #2')).toBeVisible()
  await verify(page, token)
  await expect(result).toContainText('REGISTERED_OK')
  await page.goto(receipt)
  await page.getByText('Batalkan nota').click()
  await page.getByLabel('Alasan pembatalan').fill('Salah barang')
  await page.getByText('Konfirmasi pembatalan').click()
  await expect(page.getByText('Salinan VOID')).toBeVisible()
  await account(page)
  await verify(page, token)
  await expect(result).toContainText('VOID')
  await page.getByText('Kunci segel').click()
  await page.getByText('Cabut kunci').last().click()
  await page.getByRole('button', { name: 'Ya, cabut' }).click()
  await expect(page.getByText('Dicabut', { exact: true })).toBeVisible()
  await verify(page, token)
  await expect(result).toContainText('ROOT_KEY_REVOKED')
})
test('D28 · nota offline dicetak tanpa segel, lalu bersegel setelah tersambung', async ({ page, context }) => {
  await buka(page, 0, 'pos')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.getByRole('button', { name: 'Tambah MATARA' }).click()
  await context.setOffline(true)
  const tray = page.getByRole('button', { name: /Lihat Keranjang/ })
  if (await tray.isVisible()) await tray.click()
  await page.getByRole('button', { name: 'Bayar', exact: true }).click()
  await page.getByText('Uang pas').click()
  await page.getByRole('button', { name: /^Terima Rp.* dan serahkan$/ }).click()
  await page.getByText('Buat Struk', { exact: true }).click()
  await expect(page.locator('.paper.slip')).toContainText('LUNAS')
  await expect(page.getByAltText('QR segel dokumen')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await context.setOffline(false)
  // Nota mendapat nomor asli dari server, lalu segelnya terbit.
  await page.getByText('Buat Struk', { exact: true }).click()
  await expect(page.getByAltText('QR segel dokumen')).toBeVisible({ timeout: 30000 })
  const token = await page.getByLabel('Token SHR1').inputValue()
  await account(page)
  await verify(page, token)
  await expect(page.locator('.seal-result')).toContainText('REGISTERED_OK')
})

test('D28 · satu kode per revisi, QR gambar dan konflik nominal', async ({ page }) => {
  const first = await sale(page)
  const receipt = page.url().split('#')[0]!
  const qr = await page.getByAltText('QR segel dokumen').getAttribute('src')
  await page.goto(receipt)
  await page.getByText('Buat Struk', { exact: true }).click()
  await expect(page.getByLabel('Token SHR1')).toHaveValue(first)
  await account(page)
  await page
    .locator('.seal-upload input')
    .setInputFiles({
      name: 'qr.png',
      mimeType: 'image/png',
      buffer: Buffer.from(qr!.split(',')[1]!, 'base64'),
    })
  await expect(page.locator('.seal-result')).toContainText('REGISTERED_OK · RECOMPRESSED_OR_NONE')
  for (const [value, code] of [
    ['210000', 'DUPLICATE_DOC_REV'],
    ['0', 'ZERO_TOTAL_NOT_ALLOWED'],
  ] as const) {
    await rusakTotal(Number(receipt.split('/').at(-1)), value)
    await page.goto(receipt)
    await page.getByText('Buat Struk', { exact: true }).click()
    await expect(page.locator('.seal-note')).toContainText(code)
    await expect(page.getByRole('button', { name: 'Unduh Struk' })).toBeDisabled()
    await page.getByRole('button', { name: 'Cetak', exact: true }).click()
    await expect(page.getByText('Cetak biasa')).toHaveCount(0)
  }
})
