// Siapkan database: kunci lokal, migrasi, lalu isi awal. Aman diulang, data yang sudah ada tidak disentuh.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url)),
  api = root + 'apps/api/'
const run = (file, args, cwd) => execFileSync(process.execPath, [file, ...args], { cwd, stdio: 'inherit' })
// Di komputer sendiri kunci dibuat otomatis. Di server, isi lewat Environment Variables.
if (!process.argv.includes('--server')) run('scripts/kunci.mjs', ['--lokal'], root)
run(root + 'node_modules/typescript/bin/tsc', ['-p', 'tsconfig.build.json'], root + 'packages/core')
run('node_modules/@nestjs/cli/bin/nest.js', ['build'], api)
run('node_modules/prisma/build/index.js', ['migrate', 'deploy'], api)
run('dist/seed.js', [], api)
