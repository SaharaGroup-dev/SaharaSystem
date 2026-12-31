import { test, expect, buka, buatSandi, orangLain, surat } from './sesi'

test('D23 · urutan Mitra dan pencarian berdasarkan tugas', async ({ page }) => {
  await buka(page, 0, 'all')
  const menu = page.locator('.d20-all')
  await expect(menu.locator('.d20-grid button')).toHaveText([
    'Pesanan',
    'POS',
    'Mitra',
    'Komunikasi',
    'Produk',
    'Inventori',
    'Supplier',
    'Promo',
    'Keuangan',
    'Laporan',
    'Aktivitas',
    'Akun',
  ])
  const query = menu.getByRole('searchbox')
  for (const [input, first] of [
    ['mitra', 'Semua Mitra'],
    ['daftar mitra', 'Semua Mitra'],
    ['inventori', 'Persediaan'],
    ['paket', 'Paket mitra'],
    ['undang', 'Ajukan Mitra'],
    ['tambah   agen', 'Ajukan Mitra'],
    ['pengajuan', 'Pengajuan Masuk'],
    ['nonaktifkan', 'Kelola akun'],
    ['excel', 'Impor mitra'],
    ['agen', 'Agen'],
  ] as const) {
    await query.fill(input)
    await expect(menu.locator('.d20-grid button > span:last-of-type').first()).toHaveText(first)
    await expect(menu).not.toContainText('Notifikasi')
  }
  await query.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('main h1')).toHaveText('Semua Mitra')
  const mobile = test.info().project.name === 'hp'
  if (mobile) await expect(page.locator('.member-navigator,.module-home')).toHaveCount(0)
  else
    await expect(page.locator('aside .sub')).toHaveText([
      'Semua Mitra',
      'Cabang',
      'Pengajuan Masuk',
      'Kelola akun',
      'Paket mitra',
    ])
  await expect(
    page.getByRole('group', { name: 'Peran mitra' }).getByText('Agen', { exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.directory-total h2')).toHaveText('37 agen')
  if (mobile) await page.getByRole('button', { name: 'Filter', exact: true }).click()
  await page.getByLabel('Afiliasi agen').selectOption('4')
  await expect(page.locator('.directory-total h2')).toHaveText('1 agen')
  await expect(page.locator('.member-select').first()).toContainText('Agen Independen')
  await page.getByLabel('Afiliasi agen').selectOption('3')
  await expect(page.locator('.directory-total h2')).toHaveText('36 agen')
})

test('D23 · temukan agen yang tertutup filter setelah muat ulang', async ({ page }) => {
  await buka(page, 0, 'members?tab=4')
  if (test.info().project.name === 'hp') await page.getByLabel('Tampilan mitra').selectOption('')
  else await page.getByRole('button', { name: 'Daftar', exact: true }).click()
  const role = page.getByRole('group', { name: 'Peran mitra' })
  const q = page.getByPlaceholder('Nama, HP, atau kode')
  await role.getByText('Leader').click()
  await q.fill('Dimas Putra')
  const filters = page.locator('.directory-filter')
  if (test.info().project.name === 'hp') await page.getByRole('button', { name: 'Filter', exact: true }).click()
  else await filters.getByText('Filter', { exact: true }).click()
  await page.getByLabel('Status', { exact: true }).selectOption('Aktif')
  await page.reload()
  await expect(role.getByText('Leader')).toHaveAttribute('aria-pressed', 'true')
  await expect(filters.locator('.active-criteria')).toContainText('Aktif')
  await expect(page.locator('.directory-empty')).toContainText('Tidak ada mitra yang cocok')
  await page.getByRole('button', { name: 'Hapus filter' }).click()
  await expect(q).toHaveValue('Dimas Putra')
  await expect(page.locator('.directory-total h2')).toHaveText('1 mitra')
  const result = page.locator('.member-select .row')
  await expect(result).toContainText('Dimas Putra')
  if (test.info().project.name === 'hp') await page.getByLabel('Tampilan mitra').selectOption('tree')
  else await page.getByRole('button', { name: 'Hierarki' }).click()
  await expect(result).toContainText('Di bawah')
  await result.click()
  await page.getByRole('button', { name: 'Buka profil', exact: true }).click()
  await expect(page.locator('main h1')).toHaveText('Profil mitra')
  await page.goBack()
  await expect(q).toHaveValue('Dimas Putra')
  await expect(result).toContainText('Di bawah')
})

test('D23 · pengajuan, tinjauan dan riwayat', async ({ page }) => {
  await buka(page, 0, 'members?tab=4')
  await page.getByRole('button', { name: 'Ajukan Mitra', exact: true }).first().click()
  await page.getByLabel('Nama lengkap').fill('Calon Uji')
  await page.getByLabel('Nomor WhatsApp').fill('081200009080')
  await page.getByRole('button', { name: 'Kirim pengajuan' }).click()
  await expect(page.getByRole('button', { name: 'Menunggu (5)' })).toBeVisible()
  await page.getByRole('button', { name: /Calon Uji/ }).click()
  await page.getByRole('button', { name: 'Tolak pengajuan' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Alasan').fill('Data contoh tidak lengkap')
  await dialog.getByRole('button', { name: 'Tolak', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Menunggu (4)' })).toBeVisible()
  await expect(page.locator('main')).not.toContainText('Calon Uji')
  await page.getByRole('button', { name: 'Selesai', exact: true }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: /Calon Uji.*Ditolak/ })).toBeVisible()
})

test('D33 · Admin menambah cabang sampai Kepala Cabang bisa masuk', async ({ page, browser }) => {
  await buka(page, 0, 'members?tab=0')
  await page.getByRole('button', { name: 'Tambah cabang' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Nama cabang').fill('Denpasar')
  await form.getByLabel('Alamat cabang').fill('Jl. Teuku Umar 10, Denpasar')
  await form.getByLabel('Nama Kepala Cabang').fill('Kepala Denpasar')
  await form.getByLabel('Nomor WhatsApp').fill('0812000')
  await form.getByLabel('Email').fill('denpasar@example.test')
  await form.getByRole('button', { name: 'Buat cabang' }).click()
  await expect(form.getByText('Periksa nomor HP. Contoh: 0812 3456 7890.').first()).toBeVisible()
  // Isian yang sudah benar tidak hilang saat ditolak.
  await expect(form.getByLabel('Nama cabang')).toHaveValue('Denpasar')
  await form.getByLabel('Nomor WhatsApp').fill('081277778888')
  await form.getByRole('button', { name: 'Buat cabang' }).click()
  await expect(page).toHaveURL(/\/app\/member\/\d+/)
  await expect(page.locator('main')).toContainText('Kepala Denpasar')

  await buka(page, 0, 'members?tab=0')
  await expect(page.getByRole('region', { name: 'Daftar cabang' })).toContainText('Denpasar')

  let link: string | undefined
  await expect.poll(async () => (link = (await surat('denpasar@example.test'))?.action?.path)).toBeTruthy()
  const kepala = await orangLain(browser)
  await kepala.goto(link!)
  await buatSandi(kepala, 'sandi-kepala-baru')
  await expect(kepala).toHaveURL('/app/home')
  await expect(kepala.locator('h1')).toContainText('Kepala')
  // Selain Admin tidak mendapat tombolnya.
  await buka(page, 1, 'members')
  await expect(page.getByRole('button', { name: 'Tambah cabang' })).toHaveCount(0)
})
