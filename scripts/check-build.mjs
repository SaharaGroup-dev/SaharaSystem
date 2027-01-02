import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const root = resolve('apps/web/dist')
const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).map((p) => p.replaceAll('\\', '/'))
assert(files.includes('index.html'))
for (const name of [
  'Inter.woff2',
  'Inter-license.txt',
  'Marcellus.woff2',
  'Marcellus-license.txt',
  'Newsreader-italic.woff2',
  'Newsreader-license.txt',
  'Poppins-300.woff2',
  'Poppins-400.woff2',
  'Poppins-500.woff2',
  'Poppins-license.txt',
  'Allura.woff2',
  'Allura-license.txt',
  ...['MATARA', 'MAJES', 'SEVRA', 'SERUM', 'SOAP', 'SUNSCREEN', 'MIST'].flatMap((x) =>
    [x, x + '-m', 's' + x].map((y) => 'landing/' + y + '.webp'),
  ),
  'landing/logo.webp',
  'landing/logo-gelap.webp',
  'landing/bagikan.jpg',
  'lucide-license.txt',
  'day.webp',
  'night.png',
  'tray.webp',
  'tanpa-foto.webp',
  'aplikasi.webmanifest',
  'aplikasi-192.png',
  'aplikasi-512.png',
  'aplikasi-maskable.png',
  'aplikasi-apple.png',
]) {
  const asset = 'aset/' + name
  assert(files.includes(asset))
  assert(readFileSync(resolve(root, asset)).equals(readFileSync(resolve('apps/web/public', asset))))
}
let company = 0
for (const file of files) {
  assert(!/\.(md|zip|sql|csv|prisma|env|cjs)$/i.test(file), file)
  if (!/\.(html|js|css)$/.test(file)) continue
  const code = readFileSync(resolve(root, file), 'utf8')
  assert(
    !/Sahara-V11|chatgpt\.site|design-procedure|DATABASE_URL|SHADOW_DATABASE_URL|data-qa-ready/.test(
      code,
    ),
    file,
  )
  // Tidak boleh ada sisa data contoh, akun uji, atau kata simulasi di web yang dirilis.
  const left = /.{0,40}(?:\bdemo\b|simulasi|example\.invalid|SAHARA-DEMO|\b123123\b).{0,40}/i.exec(code)
  assert(!left, file + ': ' + left?.[0])
  // Pesanan hanya lewat sistem sendiri, dan nama PT hanya ada di papan nama Bunda Ara.
  assert(!/lynk\.id/i.test(code), file + ': tautan Lynk.id')
  company += code.match(/Arafah Global Nusantara/gi)?.length ?? 0
}
assert.equal(company, 1, 'Nama PT muncul ' + company + ' kali')
// Node di Vercel menolak require() untuk modul ESM, sedangkan Node di komputer sendiri menerimanya.
execFileSync(process.execPath, ['--no-experimental-require-module', '-e', "require('./apps/api/dist/app.js')"], { stdio: 'inherit' })
console.log('Build web bersih, aset dan lisensi lokal tersedia, dan API bisa dimuat.')
