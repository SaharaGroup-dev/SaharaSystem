/* global document, window */
// Membuat docs/klien/Fitur-ARA-Innovation.pdf. Argumen pertama, bila ada, adalah folder untuk gambar tiap halaman.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const akar = resolve(import.meta.dirname, '..'),
  sementara = join(akar, '.ara-local', 'tmp')
mkdirSync(sementara, { recursive: true })
process.env.TEMP = process.env.TMP = sementara
process.env.PLAYWRIGHT_BROWSERS_PATH ??= join(akar, '.ara-local', 'playwright-browsers')
const { chromium } = await import('@playwright/test')

// Sandi akun uji hanya ada di .ara-local, yang tidak masuk Git. PDF hasilnya juga diabaikan Git.
const catatan = readFileSync(join(akar, '.ara-local', 'akun-uji-vercel.txt'), 'utf8'),
  role = {
    admin: 'Admin Pusat',
    cabang: 'Kepala Cabang',
    leader: 'Leader',
    agen: 'Agen Terafiliasi',
    agenmandiri: 'Agen Independen',
    supplier: 'Supplier',
    pelanggan: 'Pelanggan',
  },
  akunUji = {
    alamat: catatan.match(/https:\/\/\S+/)?.[0],
    akun: Object.entries(role).map(([nama, label]) => {
      const sandi = catatan.match(new RegExp(`^${nama}\\s+(\\S+)\\s*$`, 'm'))?.[1]
      assert(sandi, `Sandi ${nama} tidak ada di .ara-local/akun-uji-vercel.txt`)
      return [label, nama, sandi]
    }),
  }
assert(akunUji.alamat, 'Alamat situs uji tidak ada di .ara-local/akun-uji-vercel.txt')

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1.5 })
  page.on('pageerror', (e) => {
    throw e
  })
  await page.addInitScript((x) => (window.akunUji = x), akunUji)
  await page.goto(pathToFileURL(join(akar, 'docs/klien/fitur.html')).href)
  await page.waitForSelector('body[data-siap]')
  await page.evaluate(() => Promise.all([...document.images].map((x) => x.decode())))
  const lebih = await page.evaluate(() =>
    [...document.querySelectorAll('.page')].flatMap((p, i) => {
      const body = p.querySelector('.body'),
        foot = p.querySelector('footer')
      if (!body) return []
      const mm = ((body.getBoundingClientRect().bottom - foot.getBoundingClientRect().top) * 25.4) / 96
      return mm > -2 ? [`${i + 1} (lebih ${Math.ceil(mm + 2)} mm)`] : []
    }),
  )
  assert.deepEqual(lebih, [], 'Isi melewati batas di halaman ' + lebih.join(', '))
  const keluar = join(akar, 'docs/klien/Fitur-ARA-Innovation.pdf')
  await page.pdf({ path: keluar, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true })
  const jumlah = await page.locator('.page').count()
  if (process.argv[2]) {
    mkdirSync(process.argv[2], { recursive: true })
    for (let i = 0; i < jumlah; i++)
      await page.locator('.page').nth(i).screenshot({ path: join(process.argv[2], `hal-${i + 1}.png`) })
  }
  console.log(`${keluar}\n${jumlah} halaman, ${Math.round(statSync(keluar).size / 1024)} KB`)
} finally {
  await browser.close()
}
