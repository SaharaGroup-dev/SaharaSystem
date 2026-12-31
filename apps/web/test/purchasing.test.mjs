import assert from 'node:assert/strict'
import test from 'node:test'
import { initial } from '../src/fixtures.ts'
import { key, stock } from '../src/domain.ts'
import {
  closePO,
  createPO,
  matchPO,
  payPO,
  poDue,
  poLines,
  receiveLines,
  recordBill,
  revisePO,
} from '../src/purchasing.ts'

const setup = () => {
  const s = initial()
  s.supply[0].price = 80000n
  s.supply[1].price = 42000n
  const admin = s.accounts[0]
  return { s, admin }
}
const order = (s, admin) =>
  createPO(s, admin, {
    lines: [
      { item: 0, qty: 10 },
      { item: 1, qty: 20 },
    ],
  })
const today = () => new Date(Date.now() + 25200000).toISOString().slice(0, 10)

test('PO lama satu produk tetap terbaca dan bisa diterima', () => {
  const { s, admin } = setup()
  const p = s.purchases[0]
  assert.deepEqual(
    poLines(p).map((l) => [l.item, l.qty, l.got, l.cost]),
    [[1, 40, 12, 190000n]],
  )
  receiveLines(s, admin, p, { lines: [{ item: 1, good: 8, bad: 0 }], freight: 0n, reference: 'KIRIM-2' })
  assert.equal(p.got, 20)
  assert.equal(poLines(p)[0].got, 20)
  assert.equal(poDue(p), 7600000n)
})

test('Satu PO memuat banyak produk dari satu supplier', () => {
  const { s, admin } = setup()
  const p = order(s, admin)
  // 10 × 80.000 + 20 × 42.000
  assert.equal(poDue(p), 1640000n)
  assert.equal(p.qty, 30)
  assert.throws(() => createPO(s, admin, { lines: [] }), /produk/)
  assert.throws(
    () =>
      createPO(s, admin, {
        lines: [
          { item: 0, qty: 1 },
          { item: 0, qty: 2 },
        ],
      }),
    /dua kali/,
  )
  s.supply.push({ ...s.supply[0], id: s.supply.length, supplier: 6 })
  assert.throws(
    () =>
      createPO(s, admin, {
        lines: [
          { item: 0, qty: 1 },
          { item: s.supply.length - 1, qty: 2 },
        ],
      }),
    /satu Supplier/,
  )
})

test('Barang rusak masuk karantina, tidak menambah stok, dan tidak ditagih', () => {
  const { s, admin } = setup()
  const p = order(s, admin),
    good = s.supply[0].product,
    before = stock(s, 0, good),
    bad = s.bad[key(0, good)] ?? 0
  assert.throws(
    () =>
      receiveLines(s, admin, p, {
        lines: [{ item: 0, good: 7, bad: 3 }],
        freight: 0n,
        reference: 'SJ-1',
      }),
    /kerusakan/,
  )
  receiveLines(s, admin, p, {
    lines: [
      { item: 0, good: 7, bad: 3 },
      { item: 1, good: 20, bad: 0 },
    ],
    freight: 0n,
    reference: 'SJ-1',
    note: 'Botol pecah tiga',
  })
  assert.equal(stock(s, 0, good), before + 7)
  assert.equal(s.bad[key(0, good)], bad + 3)
  // Tiga unit masih terbuka karena menunggu pengganti.
  assert.equal(p.closed, false)
  assert.equal(matchPO(p).received, 7n * 80000n + 20n * 42000n)
  closePO(admin, p, 'Supplier tidak mengganti')
  assert.equal(poDue(p), 1400000n)
})

test('Biaya angkut dibagi menurut nilai barang yang diterima', () => {
  const { s, admin } = setup()
  const p = order(s, admin)
  const [a, b] = [s.supply[0].product, s.supply[1].product]
  s.stock[key(0, a)] = 0
  s.stock[key(0, b)] = 0
  receiveLines(s, admin, p, {
    lines: [
      { item: 0, good: 10, bad: 0 },
      { item: 1, good: 20, bad: 0 },
    ],
    freight: 16400n,
    reference: 'SJ-2',
  })
  // 800.000 : 840.000 dari 16.400 adalah 8.000 : 8.400
  assert.equal(s.costs[key(0, a)], 80800n)
  assert.equal(s.costs[key(0, b)], 42420n)
  assert.equal(p.closed, true)
})

test('Referensi penerimaan tidak bisa dipakai dua kali', () => {
  const { s, admin } = setup()
  const p = order(s, admin)
  const event = { lines: [{ item: 0, good: 1, bad: 0 }], freight: 0n, reference: 'SJ-3' }
  receiveLines(s, admin, p, event)
  assert.throws(() => receiveLines(s, admin, p, event), /sudah tercatat/)
  assert.throws(
    () => receiveLines(s, admin, p, { ...event, reference: 'SJ-4', lines: [{ item: 0, good: 10, bad: 0 }] }),
    /sisa/,
  )
})

test('Tagihan dibandingkan dengan pesanan dan penerimaan sebelum dibayar', () => {
  const { s, admin } = setup()
  const p = order(s, admin)
  const pay = { amount: 1000000n, date: today(), reference: 'TRF-1', proof: 'data:image/png;base64,AA' }
  assert.throws(() => payPO(s, admin, p, pay), /alasan/i)
  receiveLines(s, admin, p, {
    lines: [
      { item: 0, good: 10, bad: 0 },
      { item: 1, good: 20, bad: 0 },
    ],
    freight: 0n,
    reference: 'SJ-5',
  })
  recordBill(s, admin, p, { number: 'INV-9', date: today(), amount: 1700000n })
  assert.throws(() => recordBill(s, admin, p, { number: 'inv-9', date: today(), amount: 1n }), /sudah tercatat/)
  assert.deepEqual(matchPO(p), {
    ordered: 1640000n,
    received: 1640000n,
    billed: 1700000n,
    paid: 0n,
    open: 1640000n,
    gap: 60000n,
  })
  assert.throws(() => payPO(s, admin, p, pay), /alasan/i)
  payPO(s, admin, p, { ...pay, reason: 'Selisih dibahas dengan Supplier' })
  assert.throws(() => payPO(s, admin, p, { ...pay, reason: 'Selisih dibahas' }), /sudah digunakan/)
  assert.throws(
    () => payPO(s, admin, p, { ...pay, reference: 'TRF-2', amount: 640000n, proof: '', reason: 'Selisih dibahas' }),
    /bukti/i,
  )
  assert.throws(
    () => payPO(s, admin, p, { ...pay, reference: 'TRF-2', amount: 700000n, reason: 'Selisih dibahas' }),
    /sisa/,
  )
  payPO(s, admin, p, { ...pay, reference: 'TRF-2', amount: 640000n, reason: 'Selisih dibahas' })
  assert.equal(p.paid, 1640000n)
  assert.equal(p.payments.length, 2)
  assert.equal(matchPO(p).open, 0n)
})

test('Tagihan yang cocok dibayar tanpa alasan', () => {
  const { s, admin } = setup()
  const p = order(s, admin)
  receiveLines(s, admin, p, {
    lines: [
      { item: 0, good: 10, bad: 0 },
      { item: 1, good: 20, bad: 0 },
    ],
    freight: 0n,
    reference: 'SJ-6',
  })
  recordBill(s, admin, p, { number: 'INV-10', date: today(), amount: 1640000n })
  payPO(s, admin, p, {
    amount: 1640000n,
    date: today(),
    reference: 'TRF-3',
    proof: 'data:image/png;base64,AA',
  })
  assert.equal(p.paid, 1640000n)
})

test('Revisi satu baris tidak mengubah barang yang sudah diterima', () => {
  const { s, admin } = setup()
  const p = order(s, admin)
  receiveLines(s, admin, p, { lines: [{ item: 0, good: 4, bad: 0 }], freight: 0n, reference: 'SJ-7' })
  assert.throws(() => revisePO(admin, p, 3, 80000n, 'Kurangi pesanan', 0), /penerimaan/)
  revisePO(admin, p, 6, 90000n, 'Harga naik', 0)
  // 4 × 80.000 diterima, 2 × 90.000 sisa, 20 × 42.000 baris lain
  assert.equal(poDue(p), 320000n + 180000n + 840000n)
})
