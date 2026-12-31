// Pulihkan akun Admin yang kehilangan email dan kata sandinya. Hanya bisa dijalankan pemegang akses database.
//   node scripts/pulihkan-admin.mjs                      email tetap
//   node scripts/pulihkan-admin.mjs email-baru@contoh.id  sekaligus ganti email
// Untuk produksi, isi DATABASE_URL, APP_KEY, APP_ENV, dan PUBLIC_ORIGIN produksi di terminal ini. Tercatat di jejak audit.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url)),
  program = root + 'apps/api/dist/pulihkan.js'
if (existsSync(root + '.env')) loadEnvFile(root + '.env')
if (!existsSync(program)) throw new Error('Jalankan pnpm build dulu.')
execFileSync(process.execPath, [program, ...process.argv.slice(2, 3)], { stdio: 'inherit' })
