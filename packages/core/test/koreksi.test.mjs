import assert from 'node:assert/strict'
import test from 'node:test'
import { initial } from './fixtures.ts'
import { execute } from '../src/commands.ts'
import { day, key } from '../src/domain.ts'
import { expensesIn, financials } from '../src/finance.ts'
import { closeMonth, closingDrift, ledger, nextClosing, trialBalance } from '../src/journal.ts'
import { matchPO } from '../src/purchasing.ts'

const hour = 3_600_000
/** Jalankan dengan jam yang digeser, lalu kembalikan. */
function at(time, work) {
  const now = Date.now
  Date.now = () => time
  try {
    return work()
  } finally {
    Date.now = now
  }
}
const offline = (s, over = {}) => {
  const unit = s.goods[1].prices[0]
  return {
    key: 'offline-d34-000000001', method: 'Tunai', cash: unit * 2n, total: unit * 2n, at: Date.now() - 2 * hour,
    lines: [{ id: 1, qty: 2, price: unit }], ...over,
  }
}
const reprice = (s, value) => {
  const g = s.goods[1]
  g.history = [...g.history, g.prices]
  g.prices = [value, ...g.prices.slice(1)]
}
const saldo = (s, owner, id, period) => trialBalance(ledger(s, owner), period).rows.find((r) => r.id === id)?.closing ?? 0n

test('D34 · nota offline tetap diterima walau harga atau status produk berubah sebelum tersambung', () => {
  const s = initial(),
    sale = offline(s),
    left = s.stock[key(1, 1)]
  s.accounts[1].till = {}
  reprice(s, s.goods[1].prices[0] + 5000n)
  s.goods[1].active = false
  const id = execute(s, 1, 'pos.sell', sale),
    o = s.orders.find((x) => x.id === id)
  assert.equal(o.total, sale.total)
  assert.equal(s.stock[key(1, 1)], left - 2)
  assert.ok(trialBalance(ledger(s, 1)).balanced)
})

test('D34 · harga lama hanya berlaku untuk nota offline paling lama 24 jam dan satu harga sebelumnya', () => {
  const s = initial(),
    sale = offline(s),
    old = s.goods[1].prices[0]
  reprice(s, old + 5000n)
  assert.throws(() => execute(s, 1, 'pos.sell', { ...sale, at: Date.now() - 25 * hour }), /Harga berubah/)
  // Penjualan biasa tetap memakai harga sekarang.
  s.accounts[1].till = { 1: { qty: 1, price: old } }
  assert.throws(() => execute(s, 1, 'pos.sell', { key: 'biasa-d34-0000000001', method: 'Tunai', cash: old, total: old }), /Harga berubah/)
  reprice(s, old + 9000n)
  assert.throws(() => execute(s, 1, 'pos.sell', sale), /Harga berubah/)
})

test('D34 · nota offline bertanggal saat dijual, kecuali bulannya sudah ditutup atau jamnya di depan', () => {
  const sold = new Date('2026-11-30T21:00:00+07:00').getTime(),
    sent = new Date('2026-12-01T08:00:00+07:00').getTime()
  const run = (prepare = () => {}, over = {}) =>
    at(sent, () => {
      const s = initial()
      prepare(s)
      const id = execute(s, 1, 'pos.sell', offline(s, { at: sold, ...over }))
      return { s, o: s.orders.find((x) => x.id === id) }
    })
  const { s, o } = run()
  assert.deepEqual([o.time, o.paid, o.shippedAt, o.received, o.paymentRecord.paid], [sold, sold, sold, sold, sold])
  assert.ok(s.moves.filter((m) => m.ref === o.id).every((m) => m.time === sold))
  assert.ok(o.notes.some((n) => n.startsWith('Dibuat saat offline')))
  assert.ok(ledger(s, 1).filter((x) => x.to === 'order/' + o.id).every((x) => day(x.at) === '2026-11-30'))
  const closed = run((s) => (s.closings ??= []).push({ owner: 1, period: '2026-11', at: sent, by: 'x', rows: [] }))
  assert.equal(closed.o.time, sent)
  assert.equal(run(undefined, { at: sent + 9 * hour }).o.time, sent)
})

test('D34 · nota offline yang dihapus wajib beralasan dan masuk jejak audit', () => {
  const s = initial(),
    sale = offline(s),
    drop = { key: sale.key, total: sale.total, at: sale.at, note: 'Uang sudah dikembalikan' }
  assert.throws(() => execute(s, 1, 'pos.drop', { ...drop, note: 'x' }), /alasan/i)
  execute(s, 1, 'pos.drop', drop)
  assert.equal(s.audit[0].action, 'Hapus nota offline')
  assert.equal(s.audit[0].reason, drop.note)
  assert.throws(() => execute(s, 6, 'pos.drop', drop))
  execute(s, 1, 'pos.sell', sale)
  assert.throws(() => execute(s, 1, 'pos.drop', drop), /sudah tercatat/)
})

test('D34 · biaya yang salah dibatalkan dengan jurnal pembalik, bulan yang ditutup tidak berubah', () => {
  const november = new Date('2026-11-20T10:00:00+07:00').getTime(),
    desember = new Date('2026-12-05T10:00:00+07:00').getTime()
  const s = initial()
  at(november, () => execute(s, 1, 'expense.add', { note: 'Listrik', amount: 9_000_000n, from: 'Kas' }))
  const x = s.expenses[0],
    before = saldo(s, 1, 'beban')
  at(desember, () => {
    for (let p; (p = nextClosing(s, 1, ledger(s, 1))); ) closeMonth(s, s.accounts[1], p)
    assert.throws(() => execute(s, 1, 'expense.void', { time: x.time, note: 'x' }), /alasan/i)
    assert.throws(() => execute(s, 0, 'expense.void', { time: x.time, note: 'Salah ketik nominal' }), /tidak ditemukan/)
    execute(s, 1, 'expense.void', { time: x.time, note: 'Salah ketik nominal' })
    assert.throws(() => execute(s, 1, 'expense.void', { time: x.time, note: 'Salah ketik nominal' }), /sudah dibatalkan/)
  })
  assert.ok(s.expenses.includes(x), 'catatan lama tetap ada')
  assert.equal(saldo(s, 1, 'beban'), before - 9_000_000n)
  assert.deepEqual(closingDrift(s, 1, '2026-11', ledger(s, 1)), [])
  const inside = (p) => (t) => day(t).startsWith(p)
  assert.equal(expensesIn(s, 1, inside('2026-11')), 9_000_000n)
  assert.equal(expensesIn(s, 1, inside('2026-12')), -9_000_000n)
  assert.equal(financials(s, 1).expenses, expensesIn(s, 1, () => true))
  assert.equal(s.audit[0].action, 'Batalkan biaya')
})

test('D34 · tagihan supplier yang salah dibatalkan dan nomornya bisa dipakai lagi', () => {
  const s = initial(),
    p = s.purchases[0],
    bill = { id: p.id, number: 'INV-D34', date: day(), amount: 500_000n },
    before = matchPO(p).billed
  execute(s, 0, 'po.bill', bill)
  assert.throws(() => execute(s, 0, 'po.bill', bill), /sudah tercatat/)
  assert.throws(() => execute(s, 0, 'po.bill.void', { id: p.id, number: 'INV-D34', note: 'x' }), /alasan/i)
  execute(s, 0, 'po.bill.void', { id: p.id, number: 'INV-D34', note: 'Nominal salah' })
  assert.equal(matchPO(p).billed, before)
  assert.ok(p.bills.some((b) => b.number === 'INV-D34' && b.void?.reason === 'Nominal salah'))
  assert.throws(() => execute(s, 0, 'po.bill.void', { id: p.id, number: 'INV-D34', note: 'Nominal salah' }), /tidak ditemukan/)
  execute(s, 0, 'po.bill', { ...bill, amount: 50_000n })
  assert.equal(matchPO(p).billed, before + 50_000n)
  for (const actor of [1, 2, 3, 4, 5, 6])
    assert.throws(() => execute(s, actor, 'po.bill.void', { id: p.id, number: 'INV-D34', note: 'Nominal salah' }))
})
