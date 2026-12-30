// Jalankan dari root. Direktori acuan dan hasil selalu privat.
import { existsSync, mkdirSync, readFileSync, realpathSync, statfsSync, writeFileSync } from 'node:fs'
import { join, resolve, relative, isAbsolute } from 'node:path'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
const [home, version, file = 'targets.json'] = process.argv.slice(2)
assert(home && /^[a-z0-9-]+$/.test(version), 'Gunakan node scripts/parity.mjs <lokasi privat> <label>')
const base = realpathSync(home),
  diff = relative(process.cwd(), base)
assert(diff.startsWith('..') || isAbsolute(diff))
const dest = join(base, version)
mkdirSync(dest, { recursive: true })
assert(/^targets(?:-[a-z0-9-]+)?\.json$/.test(file), 'Gunakan mapping JSON lokal')
const targets = join(base, file)
const manifest = join(dest, 'mapping.json')
const mapping = readFileSync(targets, 'utf8')
if (existsSync(manifest))
  assert.equal(readFileSync(manifest, 'utf8'), mapping, 'Mapping berubah. Pakai label baru.')
else if (existsSync(join(dest, 'summary.json')))
  throw Error('Simpan pengukuran terdahulu dan pakai label baru.')
else writeFileSync(manifest, mapping)

const ids = Object.keys(JSON.parse(readFileSync(targets, 'utf8'))).sort((a, b) => priority(a) - priority(b))
function priority(id) {
  return /^(P-(0-0|1-0|1-1|1-5|2-0|3-0|7-0|13-0|26-0)$|R[1-5]-home|R6-catalog|login-)/.test(id) ? 0 : 1
}
const sizes = process.env.SIZES?.split(',') ?? [
  '390x844',
  '1440x900',
  '320x740',
  '360x800',
  '430x932',
  '768x1024',
  '899x900',
  '900x900',
  '1024x768',
  '1366x768',
]
const executable = resolve(base, 'Sahara-V11/tools/visual.cjs')
const read = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : [])
const seen = new Map(read(join(dest, 'summary.json')).map((row) => [row.name, row]))
const batches = []
for (let n = 0; n < ids.length; n += 10) for (const size of sizes.slice(0, 2)) batches.push([n, size])
for (const size of sizes.slice(2)) for (let n = 0; n < ids.length; n += 10) batches.push([n, size])
for (const [n, size] of batches) {
  const dir = join(dest, size + '-' + n)
  const done = () => read(join(dir, 'hasil.json'))
  const list = ids.slice(n, n + 10)
  if (done().length < 2 * list.length) {
    const disk = statfsSync(base)
    if (disk.bavail * disk.bsize < 4e9) throw Error('Ruang tersisa di bawah 4 GB.')
    for (let attempt = 1; attempt <= 3; attempt++) {
      const r = spawnSync(process.execPath, [executable, dir, targets], {
        stdio: 'inherit',
        windowsHide: true,
        env: { ...process.env, SIZES: size, CASE: '^(' + list.join('|') + ')$' },
        timeout: 240000,
      })
      if (done().length === 2 * list.length) break
      console.warn('Batch belum lengkap', dir, attempt, r.error?.message ?? r.status)
      if (attempt === 3) throw Error('Pemeriksaan gagal di ' + dir)
    }
  }
  for (const row of done()) {
    if (row.status !== 'ERROR' || !seen.has(row.name)) seen.set(row.name, { ...row, dir })
    if (row.status !== 'ERROR' || seen.get(row.name).status !== 'ERROR') continue
    const id = row.name.split('-' + size + '-')[0]
    assert(list.includes(id))
    const retry = join(dest, 'ulang-' + row.name + '-' + Date.now())
    console.warn('Ulangi kesalahan alat, simpan hasil pertama', row.name)
    spawnSync(process.execPath, [executable, retry, targets], {
      stdio: 'inherit',
      windowsHide: true,
      timeout: 90000,
      env: { ...process.env, SIZES: size, CASE: '^' + id + '$' },
    })
    const replacement = read(join(retry, 'hasil.json')).find((x) => x.name === row.name)
    if (replacement && ['IDENTIK', 'BERBEDA'].includes(replacement.status))
      seen.set(row.name, { ...replacement, dir: retry, first: dir })
  }
  writeFileSync(join(dest, 'summary.json'), JSON.stringify([...seen.values()], null, 2))
  console.log(size, n, seen.size, 'pasangan diperiksa')
}
if (seen.size !== ids.length * sizes.length * 2 || [...seen.values()].some((x) => x.status !== 'IDENTIK'))
  process.exitCode = 1
