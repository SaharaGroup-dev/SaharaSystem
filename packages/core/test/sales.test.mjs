import assert from 'node:assert/strict'
import test from 'node:test'
import { initial } from './fixtures.ts'
import { available, cancelQr, checkout, key, move, totals, voidSale } from '../src/domain.ts'
import { financials } from '../src/finance.ts'
import { parseQr } from '../src/qris.ts'
import { sample } from './qris-sample.ts'
import {
  bankParts,
  quickCash,
  remindBank,
  reopenSale,
  returnSale,
  saveBank,
  suggestedQty,
} from '../src/sales.ts'

function shop() {
  const s = initial(),
    a = s.accounts[1]
  a.qris = { ...parseQr(sample), active: true }
  a.shifts = [{ id: 900, opening: 100000n, entries: [], started: Date.now() }]
  s.costs[key(1, 1)] = 40000n
  return { s, a }
}
function sell(s, a, qty = 3, method = 'Tunai') {
  a.till = { 1: { qty, price: s.goods[1].prices[0] } }
  return checkout(s, a, {
    pos: true,
    ship: 'Serah langsung',
    address: '',
    code: '',
    method,
    cash: method === 'Tunai' ? 10_000_000n : 0n,
    saleKey: crypto.randomUUID(),
  })
}

test('D29 POS · nominal cepat selalu cukup, berurutan, dan tidak berulang', () => {
  assert.deepEqual(quickCash(255000n), [255000n, 260000n, 300000n])
  assert.deepEqual(quickCash(100000n), [100000n, 150000n, 200000n])
  assert.deepEqual(quickCash(18500n), [18500n, 20000n, 50000n])
  assert.deepEqual(quickCash(1234567n), [1234567n, 1240000n, 1250000n])
  assert.deepEqual(quickCash(0n), [])
})

test('D29 POS · void mengembalikan persediaan dengan biaya saat barang dijual', () => {
  const { s, a } = shop(),
    before = s.stock[key(1, 1)],
    o = sell(s, a)
  // Pembelian baru yang lebih mahal datang setelah penjualan.
  move(s, 1, 1, 10, 'Penerimaan uji', 80000n)
  const left = s.stock[key(1, 1)],
    value = s.costs[key(1, 1)] * BigInt(left)
  voidSale(s, a, o, 'Salah input')
  assert.equal(s.stock[key(1, 1)], before + 10)
  assert.equal(s.costs[key(1, 1)], (value + 40000n * 3n) / BigInt(before + 10))
})

test('D29 POS · retur sebagian mengurangi penjualan, HPP, kas shift, dan mengembalikan stok', () => {
  const { s, a } = shop(),
    o = sell(s, a),
    price = o.lines[0].price
  const base = financials(s, 1),
    stock = s.stock[key(1, 1)],
    cash = totals(s, a, a.shifts[0]).expected
  returnSale(s, a, o, { items: [{ index: 0, qty: 1, damaged: false }], reason: 'Salah ukuran', resolution: 'Refund' })
  const now = financials(s, 1)
  assert.equal(o.stage, 'Selesai')
  assert.equal(now.net, base.net - price)
  assert.equal(now.cost, base.cost - 40000n)
  assert.equal(now.cash, base.cash - price)
  assert.equal(s.stock[key(1, 1)], stock + 1)
  assert.equal(totals(s, a, a.shifts[0]).expected, cash - price)
  assert.throws(() =>
    returnSale(s, a, o, { items: [{ index: 0, qty: 3, damaged: false }], reason: 'Kelebihan', resolution: 'Refund' }),
  )
  returnSale(s, a, o, { items: [{ index: 0, qty: 2, damaged: true }], reason: 'Kemasan bocor', resolution: 'Refund' })
  assert.equal(o.stage, 'Refund selesai')
  assert.equal(o.refunded, o.total)
  assert.equal(s.bad[key(1, 1)], 2)
  assert.equal(s.stock[key(1, 1)], stock + 1)
  assert.equal(new Set(o.refunds.map((r) => r.reference)).size, 2)
})

test('D29 POS · retur di shift berikutnya mengurangi kas shift yang sedang dibuka', () => {
  const { s, a } = shop(),
    o = sell(s, a)
  a.shifts[0].report = { count: 1, gross: 0n, expected: 0n, actual: 0n, note: '', at: Date.now() }
  a.shifts.unshift({ id: 901, opening: 200000n, entries: [], started: Date.now() })
  returnSale(s, a, o, { items: [{ index: 0, qty: 1, damaged: false }], reason: 'Salah ukuran', resolution: 'Refund' })
  assert.equal(totals(s, a, a.shifts[0]).expected, 200000n - o.lines[0].price)
})

test('D29 POS · tukar barang sejenis tidak mengubah uang, dan barang rusak masuk karantina', () => {
  const { s, a } = shop(),
    o = sell(s, a),
    base = financials(s, 1),
    stock = s.stock[key(1, 1)]
  returnSale(s, a, o, { items: [{ index: 0, qty: 1, damaged: true }], reason: 'Segel rusak', resolution: 'Tukar' })
  assert.deepEqual(financials(s, 1), base)
  assert.equal(s.stock[key(1, 1)], stock - 1)
  assert.equal(s.bad[key(1, 1)], 1)
  assert.equal(o.stage, 'Selesai')
  s.stock[key(1, 1)] = 0
  assert.throws(
    () => returnSale(s, a, o, { items: [{ index: 0, qty: 1, damaged: true }], reason: 'Segel rusak', resolution: 'Tukar' }),
    /Stok/,
  )
})

test('D29 POS · retur wajib beralasan, milik penjual, dan paling lama tujuh hari', () => {
  const { s, a } = shop(),
    o = sell(s, a),
    items = [{ index: 0, qty: 1, damaged: false }]
  assert.throws(() => returnSale(s, a, o, { items, reason: 'x', resolution: 'Refund' }), /alasan/)
  assert.throws(() => returnSale(s, s.accounts[0], o, { items, reason: 'Salah ukuran', resolution: 'Refund' }))
  assert.throws(() => returnSale(s, a, o, { items: [], reason: 'Salah ukuran', resolution: 'Refund' }), /barang/)
  const q = sell(s, a, 1, 'Transfer')
  assert.throws(() => returnSale(s, a, q, { items, reason: 'Salah ukuran', resolution: 'Refund' }))
  o.received -= 8 * 86400000
  assert.throws(() => returnSale(s, a, o, { items, reason: 'Salah ukuran', resolution: 'Refund' }), /tujuh hari/)
})

test('D29 POS · QR kedaluwarsa bisa dibuat baru atau kembali ke keranjang satu kali', () => {
  const { s, a } = shop(),
    free = available(s, 1, 1),
    o = sell(s, a, 2, 'QRIS')
  assert.equal(available(s, 1, 1), free - 2)
  o.charge.expires = Date.now() - 1
  cancelQr(s, o)
  assert.equal(available(s, 1, 1), free)
  reopenSale(s, a, o, 'qris')
  assert.equal(o.stage, 'Verifikasi')
  assert(o.charge.expires > Date.now())
  assert.equal(available(s, 1, 1), free - 2)
  cancelQr(s, o)
  a.till = { 0: { qty: 1, price: s.goods[0].prices[0] } }
  reopenSale(s, a, o, 'cart')
  assert.deepEqual(Object.keys(a.till), ['1'])
  assert.equal(a.till[1].qty, 2)
  assert.equal(a.held.length, 1)
  assert.throws(() => reopenSale(s, a, o, 'cart'))
  assert.throws(() => reopenSale(s, a, o, 'qris'))
})

test('D29 rekening · bank, nomor, dan pemilik disimpan terpisah tetapi data lama tetap terbaca', () => {
  const { s, a } = shop()
  assert.deepEqual(bankParts('BSI · 0001001'), { name: 'BSI', number: '0001001', owner: '' })
  const fields = { name: ' BCA ', number: '123 456-7890', owner: ' Nina Marlina ' }
  assert.throws(() => saveBank(s, a, fields), /alasan/)
  saveBank(s, a, fields, 'Rekening lama ditutup')
  assert.equal(s.audit[0].reason, 'Rekening lama ditutup')
  assert.match(s.audit[0].before, /BSI/)
  assert.equal(a.bank, 'BCA · 1234567890 · a.n. Nina Marlina')
  assert.deepEqual(bankParts(a.bank), { name: 'BCA', number: '1234567890', owner: 'Nina Marlina' })
  assert.throws(() => saveBank(s, a, { name: 'BCA', number: '12', owner: 'Nina' }))
  assert.throws(() => saveBank(s, a, { name: 'BCA', number: '1234567890', owner: '' }))
  assert.deepEqual(bankParts(''), { name: '', number: '', owner: '' })
})

test('D29 rekening · penjual tanpa rekening diingatkan satu kali per pesanan', () => {
  const { s } = shop(),
    o = s.orders.find((x) => x.seller === 1 && x.buyer > 0),
    before = s.messages.length
  s.accounts[1].bank = ''
  remindBank(s, s.accounts[o.buyer], o)
  remindBank(s, s.accounts[o.buyer], o)
  assert.equal(s.messages.length, before + 1)
  assert.deepEqual(s.messages[0].to, [1])
  assert.equal(s.messages[0].route, 'bank')
  assert.throws(() => remindBank(s, s.accounts[6], { ...o, buyer: 3 }))
  o.paid = undefined
  o.bank = ''
  saveBank(s, s.accounts[1], { name: 'BSI', number: '0001001', owner: 'Nina' })
  assert.equal(o.bank, s.accounts[1].bank)
})

test('D29 stok · usulan belanja mengikuti penjualan 30 hari dan stok yang tersisa', () => {
  const { s, a } = shop()
  s.moves = []
  s.stock[key(1, 1)] = 0
  assert.equal(suggestedQty(s, 1, 1), 1)
  s.moves = [
    { owner: 1, product: 1, qty: -30, reason: 'Penjualan #1', time: Date.now() - 86400000 },
    { owner: 1, product: 1, qty: -30, reason: 'Penjualan #2', time: Date.now() - 40 * 86400000 },
    { owner: 1, product: 1, qty: -9, reason: 'Koreksi', time: Date.now() },
    { owner: 2, product: 1, qty: -30, reason: 'Penjualan #3', time: Date.now() },
  ]
  // Penjualan 30 unit per 30 hari berarti 14 unit untuk dua minggu.
  assert.equal(suggestedQty(s, a.id, 1), 14)
  s.stock[key(1, 1)] = 4
  assert.equal(suggestedQty(s, a.id, 1), 10)
})
