// Rekap dari laporan asli pembanding. Berkas acuan dan hasil tetap di luar repo.
import { readFileSync, realpathSync, existsSync, writeFileSync } from 'node:fs'
import { join, relative, isAbsolute } from 'node:path'
import assert from 'node:assert/strict'

const [folder] = process.argv.slice(2)
assert(folder, 'Berikan direktori bukti di luar repo.')
const dir = realpathSync(folder)
const distance = relative(process.cwd(), dir)
assert(distance.startsWith('..') || isAbsolute(distance))
const load = (name) => JSON.parse(readFileSync(join(dir, name), 'utf8'))
const results = load('summary.json')
const mapping = load('mapping.json')
const keys = Object.keys(mapping)
const seen = new Set()
const sizes = [
  '320x740',
  '360x800',
  '390x844',
  '430x932',
  '768x1024',
  '899x900',
  '900x900',
  '1024x768',
  '1366x768',
  '1440x900',
]
const expected = keys.length * sizes.length * 2
const lines = [
  [
    'ID',
    'Viewport',
    'Tema',
    'Status',
    'Piksel berbeda',
    'Piksel total',
    'Persen identik',
    'Gambar referensi',
    'Gambar baru',
    'Diff',
  ],
]
const tally = new Map()
function add(group, row) {
  const stat = tally.get(group) ?? { total: 0, changed: 0, compared: 0, errors: 0, identical: 0 }
  if (row.status === 'IDENTIK' || row.status === 'BERBEDA') {
    stat.total += row.total
    stat.changed += row.pixels
    stat.compared++
    if (row.status === 'IDENTIK') stat.identical++
  } else stat.errors++
  tally.set(group, stat)
}
for (const row of results) {
  const match = /^([A-Za-z0-9-]+)-(\d+x\d+)-(light|dark)$/.exec(row.name)
  assert(match && !seen.has(row.name))
  seen.add(row.name)
  const [, id, size, theme] = match
  assert(keys.includes(id) && sizes.includes(size))
  const ok = ['IDENTIK', 'BERBEDA'].includes(row.status)
  const names = ['', '', '']
  if (ok) {
    assert(Number.isSafeInteger(row.total) && row.total > 0)
    assert(Number.isSafeInteger(row.pixels) && row.pixels >= 0 && row.pixels <= row.total)
    const inside = relative(dir, realpathSync(row.dir))
    assert(!inside.startsWith('..') && !isAbsolute(inside))
    for (const [i, type] of ['ref', 'new', 'diff'].entries()) {
      if (i === 2 && !row.pixels) continue
      names[i] = join(inside, row.name + '-' + type + '.png')
      assert(existsSync(join(dir, names[i])), names[i])
    }
  }
  for (const key of ['Semua', size, theme, id.split('-')[0]]) add(key, row)
  lines.push([
    id,
    size,
    theme,
    row.status,
    row.pixels,
    row.total,
    ok ? (100 - (100 * row.pixels) / row.total).toFixed(4) : '',
    ...names,
  ])
}
const summary = [...tally].map(([group, t]) => ({
  group,
  ...t,
  samePercent: t.total ? +(100 - (100 * t.changed) / t.total).toFixed(4) : null,
}))
writeFileSync(join(dir, 'piksel.csv'), lines.map((r) => r.join(',')).join('\n') + '\n')
writeFileSync(join(dir, 'rekap.json'), JSON.stringify({ expected, measured: seen.size, summary }, null, 2))
console.log('Diperiksa', seen.size, 'dari', expected, 'pasangan.', summary[0])
if (summary[0]?.identical !== expected) process.exitCode = 1
