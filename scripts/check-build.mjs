import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const root = resolve('apps/web/dist')
const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).map((p) => p.replaceAll('\\', '/'))
assert(files.includes('index.html'))
for (const name of [
  'Inter.woff2',
  'Inter-license.txt',
  'lucide-license.txt',
  'day.webp',
  'night.png',
  'tray.webp',
]) {
  const asset = 'aset/' + name
  assert(files.includes(asset))
  assert(readFileSync(resolve(root, asset)).equals(readFileSync(resolve('apps/web/public', asset))))
}
for (const file of files) {
  assert(!/\.(md|zip|sql|csv|prisma|env|cjs)$/i.test(file), file)
  if (!/\.(html|js|css)$/.test(file)) continue
  const code = readFileSync(resolve(root, file), 'utf8')
  assert(
    !/Sahara-V11|chatgpt\.site|design-procedure|\/api\/(business|orders|home|auth)|DATABASE_URL|SHADOW_DATABASE_URL|data-qa-ready/.test(
      code,
    ),
    file,
  )
}
console.log('Build web bersih, aset dan lisensi lokal tersedia.')
