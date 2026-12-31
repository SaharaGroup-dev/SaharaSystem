import assert from 'node:assert/strict'
import test from 'node:test'
import { auditChange, log, searchTrail, trail } from '../src/audit.ts'
import { initial } from '../src/fixtures.ts'

test('jejak audit menyimpan pelaku, perubahan, dan alasan, lalu bisa dicari', () => {
  const s = initial()
  log(s, s.accounts[0], 'Ubah harga', 'Body Wash Natural', {
    to: 'product/2',
    before: 'Rp90.000',
    after: 'Rp95.000',
    reason: '  Biaya kirim naik  ',
  })
  log(s, undefined, 'Batal otomatis', '#1117')
  const [system, price] = trail(s)
  assert.deepEqual([system.by, system.who], [-1, 'Sistem'])
  assert.equal(price.who, s.accounts[0].name)
  assert.equal(price.reason, 'Biaya kirim naik')
  assert.equal(auditChange(price), 'Rp90.000 menjadi Rp95.000')
  assert.deepEqual(searchTrail(s, { q: 'biaya KIRIM' }), [price])
  assert.deepEqual(searchTrail(s, { q: 'Batal otomatis', who: -1 }), [system])
  assert.equal(searchTrail(s, { q: 'Batal otomatis', who: 0 }).length, 0)
  const month = new Date(price.at + 25200000).toISOString().slice(0, 7)
  assert.ok(searchTrail(s, { month }).includes(price))
  assert.equal(searchTrail(s, { month: '2020-01', q: 'harga' }).length, 0)
})
test('catatan teks dari sesi lama tetap terbaca', () => {
  const s = initial()
  s.audit.push('Nina mengubah stok')
  const old = trail(s).at(-1)
  assert.equal(old.action, 'Nina mengubah stok')
  assert.equal(searchTrail(s, { q: 'nina mengubah' }).length, 1)
})
