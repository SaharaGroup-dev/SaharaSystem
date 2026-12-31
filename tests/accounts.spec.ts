import { expect, test, type Page, buka } from './sesi'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const local = createRequire(resolve('apps/web/package.json'))
type Sheet = {
  rowCount: number
  addRow(cells: string[]): void
  getCell(row: number, column: number): { value: unknown; text: string; dataValidation?: { formulae?: string[] } }
}
type Book = {
  worksheets: Sheet[]
  getWorksheet(name: string): Sheet
  xlsx: { readFile(path: string): Promise<void>; writeBuffer(): Promise<ArrayBuffer> }
}
const workbook = () => new (local('exceljs') as { Workbook: new () => Book }).Workbook()

async function become(page: Page, id: number, path: string) {
  await buka(page, id, path)
}

test('D31 · Kelola akun menyaring peran dan mengubah status dalam dua ketukan', async ({ page }) => {
  await become(page, 0, 'accounts')
  await expect(page.locator('main h1')).toHaveText('Kelola akun')
  const lines = page.locator('.account-line'),
    filter = page.getByRole('button', { name: /^Filter/ }),
    roles = page.getByRole('group', { name: 'Peran akun' }),
    states = page.getByRole('group', { name: 'Status akun' })
  await expect(roles).toBeHidden()
  await filter.click()
  const box = (await page.locator('#account-filter').boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  await expect(page.locator('.account-line').first().getByRole('switch')).toHaveCount(0)
  await roles.getByRole('button', { name: /^Supplier/ }).click()
  await expect(lines.first()).toContainText('Supplier')
  expect(await lines.filter({ hasNotText: 'Supplier' }).count()).toBe(0)
  await roles.getByRole('button', { name: /^Leader/ }).click()
  await expect(page.getByRole('button', { name: 'Filter aktif' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(roles).toBeHidden()
  const name = (await lines.first().locator('strong').innerText()).trim()
  await page.getByPlaceholder(/HP, atau email$/).fill(name)
  const flip = page.getByRole('switch', { name: 'Akun ' + name + ' aktif' })
  await expect(flip).toBeChecked()
  await flip.click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toContainText('Pemilik langsung keluar')
  await sheet.getByRole('button', { name: 'Permintaan pemilik akun' }).click()
  await expect(flip).not.toBeChecked()
  await expect(lines.first()).toContainText('Nonaktif')
  await filter.click()
  await states.getByRole('button', { name: 'Aktif', exact: true }).click()
  await expect(page.getByText('Tidak ada akun yang cocok.')).toBeVisible()
  await states.getByRole('button', { name: 'Nonaktif', exact: true }).click()
  await page.keyboard.press('Escape')
  await flip.click()
  await page.getByRole('dialog').getByRole('button', { name: 'Masalah sudah selesai' }).click()
  await expect(page.getByText(name + ' aktif kembali.')).toBeVisible()
  const width = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth])
  expect(width[0]).toBeLessThanOrEqual(width[1]!)
})

test('D31 · akun mitra dibuat dari template Excel sistem', async ({ page }) => {
  await become(page, 0, 'accounts')
  await page.getByRole('button', { name: 'Impor mitra' }).last().click()
  await expect(page.locator('main h1')).toHaveText('Impor mitra')
  const waiting = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Unduh template' }).click()
  const file = await waiting
  expect(file.suggestedFilename()).toBe('Template mitra.xlsx')
  const book = workbook()
  await book.xlsx.readFile((await file.path())!)
  const main = book.worksheets[0]!,
    inviter = book.getWorksheet('Pengundang').getCell(2, 1).text
  expect(main.getCell(2, 4).dataValidation?.formulae).toEqual(['"Terafiliasi,Independen"'])
  expect(inviter).toMatch(/^08/)
  const fill = async (rows: string[][]) => {
    rows.forEach((cells, i) => cells.forEach((v, j) => (main.getCell(i + 2, j + 1).value = v)))
    await page.locator('main input[type=file]').setInputFiles({
      name: 'mitra.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from(await book.xlsx.writeBuffer()),
    })
  }
  const good = ['Mitra Impor Satu', '089900000001', 'impor1@contoh.test', 'Terafiliasi', inviter, 'Jl. Uji 1, Solo']
  const bad = ['Mitra Impor Dua', '089900000001', 'impor2@contoh.test', 'Independen', '', 'Jl. Uji 2, Solo']
  await fill([good, bad])
  await expect(page.getByText('1 baris perlu diperbaiki')).toBeVisible()
  await expect(page.locator('main .row').first()).toContainText('Nomor sama dengan baris 2')
  await expect(page.getByRole('button', { name: /^Buat/ })).toHaveCount(0)
  await fill([good, bad.with(1, '089900000002')])
  const create = page.getByRole('button', { name: 'Buat 2 akun' })
  await create.click()
  // Pernyataan bukti belum dicentang, jadi belum ada akun yang dibuat.
  await expect(page.getByRole('heading', { name: '2 akun dibuat' })).toHaveCount(0)
  await page.getByLabel('Identitas dan bukti pendaftaran sudah diperiksa').check()
  await create.click()
  await expect(page.getByRole('heading', { name: '2 akun dibuat' })).toBeVisible()
  await expect(page.getByText('Belum aktivasi')).toHaveCount(2)
  await page.getByRole('button', { name: 'Kirim ulang tautan' }).click()
  await expect(page.getByText('Tautan aktivasi dikirim ulang ke 2 akun.')).toBeVisible()
  await page.getByRole('button', { name: 'Buka Kelola akun' }).click()
  await page.getByRole('button', { name: 'Filter', exact: true }).click()
  await page.getByRole('group', { name: 'Status akun' }).getByRole('button', { name: 'Belum aktivasi' }).click()
  await page.keyboard.press('Escape')
  await page.getByPlaceholder(/HP, atau email$/).fill('Mitra Impor')
  await expect(page.locator('.account-line')).toHaveCount(2)
})

test('D31 · Kelola akun dan impor hanya untuk Admin Pusat', async ({ page }) => {
  for (const path of ['accounts', 'importMembers']) {
    await become(page, 1, path)
    await expect(page.locator('main')).toContainText('Akses ditolak')
    await expect(page.locator('.account-line, main input[type=file]')).toHaveCount(0)
  }
})
