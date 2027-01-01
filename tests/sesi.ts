import { test as base, type Browser, type Page, type Request } from '@playwright/test'
import { sample } from '../packages/core/test/qris-sample'
import { sandi } from './akun.mjs'
export { expect, type Page } from '@playwright/test'
export { sandi }

const control = (url: string) => {
  const at = new URL(url)
  at.port = String(Number(at.port) + 1000)
  return at.origin
}
async function kendali<T = null>(path: string, url = base.info().project.use.baseURL!): Promise<T> {
  const answer = await fetch(control(url) + path)
  if (!answer.ok) throw new Error(await answer.text())
  return answer.json() as Promise<T>
}
/** Data contoh diulang dari awal sebelum setiap uji. Pengunjung belum masuk. */
export const tamu = base.extend({
  context: async ({ context, baseURL }, use) => {
    await kendali('/reset', baseURL)
    await use(context)
  },
})
/** Sama, tetapi mulai sebagai Admin Pusat. */
export const test = tamu.extend({
  page: async ({ page }, use) => {
    await as(page, 0)
    await use(page)
  },
})
const sending = new WeakMap<Page, Set<Request>>()
/** Perintah yang baru ditekan harus sampai dulu sebelum akunnya diganti, seperti pengguna yang menunggu tanda berhasil. */
async function settled(page: Page) {
  const open = sending.get(page)
  if (!open) {
    const fresh = new Set<Request>()
    sending.set(page, fresh)
    page.on('request', (x) => void (x.url().endsWith('/api/v1/perintah') && fresh.add(x)))
    page.on('requestfinished', (x) => void fresh.delete(x))
    page.on('requestfailed', (x) => void fresh.delete(x))
    return
  }
  await page.waitForTimeout(60)
  for (let i = 0; open.size && i < 200; i++) await page.waitForTimeout(50)
  open.clear()
}
/** Pakai sesi akun contoh bernomor `who`. Nomor negatif berarti keluar. */
export async function as(page: Page, who: number) {
  await settled(page)
  const context = page.context(),
    url = base.info().project.use.baseURL!
  await context.clearCookies()
  if (who < 0) return
  const value = await kendali<string>('/masuk?akun=' + who)
  await context.addCookies([{ name: 'ara', value, url, httpOnly: true, sameSite: 'Lax' }])
}
/** Buka halaman kerja sebagai akun contoh. */
export async function buka(page: Page, who: number, path: string) {
  await as(page, who)
  await page.goto('/app/' + path)
}
/** Surat terakhir untuk alamat ini. */
export const surat = (to: string) =>
  kendali<{ subject: string; text: string; action?: { path: string } } | null>('/surat?to=' + encodeURIComponent(to))
/** Buat akun pelanggan dari formulir, lalu kata sandinya lewat tautan. */
export async function daftar(page: Page, who: { name: string; phone: string; email: string }, password: string) {
  await page.getByRole('button', { name: 'Daftar pelanggan', exact: true }).click()
  await page.getByLabel('Nama lengkap').fill(who.name)
  await page.getByLabel('Nomor HP').fill(who.phone)
  await page.getByLabel('Email', { exact: true }).fill(who.email)
  await page.getByLabel('Saya setuju dengan Syarat dan Kebijakan Privasi').check()
  await page.getByRole('button', { name: 'Daftar', exact: true }).click()
  await buatSandi(page, password)
}
export async function buatSandi(page: Page, password: string) {
  await page.getByLabel('Kata sandi baru', { exact: true }).fill(password)
  await page.getByLabel('Ulangi kata sandi baru', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Simpan kata sandi', exact: true }).click()
}
/** Ulangi data contoh seolah-olah hari ini tanggal itu. */
export const mulaiPada = (at: Date) => kendali('/reset?pada=' + Number(at))
/** Ulangi dari keadaan lain: `kosong` seperti baru dipasang, `besar` seperti sudah lama dipakai, `belumSiap` tanpa rekening dan alamat Pusat. */
export const mulaiDari = (keadaan: 'kosong' | 'besar' | 'belumSiap') => kendali('/reset?keadaan=' + keadaan)
/** Setel jam server uji. Jam browser disetel terpisah lewat `page.clock`. */
export const jam = (at: number | Date) => kendali('/jam?pada=' + Number(at))
/** Ubah total nota langsung di database, seperti data yang dirusak dari luar. */
export const rusakTotal = (order: number, total: string) => kendali('/total?nota=' + order + '&nilai=' + total)
/** Pasang QRIS toko lewat kolom tempel kode. */
export async function isiQris(page: Page) {
  await page.getByText('Tempel kode merchant').click()
  await page.getByLabel('Kode merchant', { exact: true }).fill(sample)
  await page.getByRole('button', { name: 'Simpan QRIS', exact: true }).click()
}
/** Orang kedua dengan browsernya sendiri. Satu browser hanya memuat satu akun. */
export async function orangLain(browser: Browser) {
  return (await browser.newContext()).newPage()
}
