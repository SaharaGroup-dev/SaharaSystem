// Buat kunci acak untuk .env atau Environment Variables Vercel. Kunci uji dan produksi harus berbeda.
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, appendFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const values = { APP_KEY: 'v1:' + randomBytes(32).toString('base64url'), CRON_SECRET: randomBytes(24).toString('base64url') }
if (process.argv.includes('--lokal')) {
  const file = fileURLToPath(new URL('../.env', import.meta.url)),
    now = existsSync(file) ? readFileSync(file, 'utf8') : ''
  const missing = Object.entries({ APP_ENV: 'uji', ...values }).filter(([k]) => !new RegExp('^' + k + '=\\S', 'm').test(now))
  if (missing.length) appendFileSync(file, (now.endsWith('\n') || !now ? '' : '\n') + missing.map(([k, v]) => k + '=' + v).join('\n') + '\n')
  console.log(missing.length ? 'Ditambahkan ke .env: ' + missing.map(([k]) => k).join(', ') : 'Kunci lokal sudah ada.')
} else for (const [k, v] of Object.entries({ ...values, BACKUP_KEY: randomBytes(32).toString('base64url') })) console.log(k + '=' + v)
