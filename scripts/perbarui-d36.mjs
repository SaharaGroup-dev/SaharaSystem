// Tambahkan produk XANARA, brand, dan nama ARA Innovation ke database yang sudah berisi. Aman diulang.
//   node scripts/perbarui-d36.mjs            hanya melihat
//   node scripts/perbarui-d36.mjs --simpan   menyimpan
// Untuk database di server, isi DATABASE_URL, APP_KEY, dan APP_ENV di terminal ini. Harga, stok, dan teks yang ada tidak diubah.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url)),
  program = root + 'apps/api/dist/perbarui-d36.js'
if (existsSync(root + '.env')) loadEnvFile(root + '.env')
if (!existsSync(program)) throw new Error('Jalankan pnpm build dulu.')
execFileSync(process.execPath, [program, ...process.argv.slice(2, 3)], { stdio: 'inherit' })
