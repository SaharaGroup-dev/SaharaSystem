import assert from 'node:assert/strict'
import test from 'node:test'
import { initial } from './fixtures.ts'
import { allocate, change, checkout, closeShift, day, key, stock, voidSale } from '../src/domain.ts'
import { financials } from '../src/finance.ts'
import {
  canJournal,
  closeMonth,
  closingDrift,
  journal,
  ledger,
  nextClosing,
  setOpening,
  trialBalance,
} from '../src/journal.ts'
import { createPO, payPO, receiveLines, recordBill, settlePO, closePO } from '../src/purchasing.ts'
import { returnSale } from '../src/sales.ts'
import { issueStock, receiveStock, releaseQuarantine, saveCount } from '../src/stock.ts'

const file = '/aset/tanpa-foto.webp'
const balances = (s, owner) => {
  const { rows, balanced } = trialBalance(ledger(s, owner))
  assert.ok(balanced, 'neraca saldo seimbang')
  return Object.fromEntries(rows.map((r) => [r.id, r.closing]))
}
/** Jurnal harus sama dengan laporan keuangan dan nilai stok yang sebenarnya. */
function check(s, owner) {
  const b = balances(s, owner),
    f = financials(s, owner),
    of = (id) => b[id] ?? 0n
  for (const x of ledger(s, owner)) assert.equal(x.legs.reduce((n, [, v]) => n + v, 0n), 0n, x.title)
  assert.equal(-of('penjualan') - of('returJual'), f.net, 'penjualan neto')
  assert.equal(of('hpp'), f.cost, 'HPP')
  assert.equal(-of('ongkir'), f.freight, 'ongkir')
  assert.equal(of('beban'), f.expenses, 'biaya')
  assert.equal(-of('mukaJual'), f.advance, 'uang muka')
  if (owner) assert.equal(-of('promo'), f.credit, 'voucher')
  const goods = s.goods.reduce(
    (n, g) => n + (s.costs[key(owner, g.id)] ?? 0n) * BigInt(stock(s, owner, g.id)),
    0n,
  )
  assert.equal(of('persediaan'), goods, 'nilai persediaan')
  assert.equal(
    of('karantina'),
    s.goods.reduce((n, g) => n + (s.badValue?.[key(owner, g.id)] ?? 0n), 0n),
    'nilai karantina',
  )
  return of
}
const act = (s, who, o, action, data) => change(s, s.accounts[who], o, action, data)
const find = (s, id) => s.orders.find((o) => o.id === id)
const pay = (s, o, seller, buyer, reference) => {
  if (o.stage === 'Tinjau pesanan') act(s, seller, o, 'Terbitkan invoice')
  const amount = String(o.total)
  act(s, buyer, o, 'Kirim bukti', { file, amount })
  act(s, seller, o, 'Verifikasi transfer', { amount, reference })
}
const sell = (s, who, lines, method = 'Tunai') => {
  const a = s.accounts[who]
  a.till = Object.fromEntries(lines.map(([p, qty]) => [p, { qty, price: s.goods[p].prices[0] }]))
  return checkout(s, a, {
    ship: '',
    address: '',
    code: '',
    pos: true,
    method,
    cash: 100000000n,
  })
}

test('Data contoh menghasilkan jurnal seimbang untuk Pusat dan cabang', () => {
  const s = initial()
  check(s, 0)
  check(s, 1)
  assert.deepEqual(s.accounts.slice(0, 7).map(canJournal), [true, true, false, false, false, false, false])
})

test('Nota kasir, retur, tukar barang, dan void', () => {
  const s = initial(),
    a = s.accounts[1]
  const o = sell(s, 1, [
    [0, 2],
    [1, 3],
  ])
  check(s, 1)
  returnSale(s, a, o, {
    items: [
      { index: 0, qty: 1, damaged: true },
      { index: 1, qty: 1, damaged: false },
    ],
    reason: 'Botol bocor',
    resolution: 'Refund',
  })
  let of = check(s, 1)
  assert.equal(of('refund'), 0n)
  receiveStock(s, a, 1, { origin: 'Barang temuan', qty: 7, cost: 71111n, note: 'Ditemukan di gudang' })
  returnSale(s, a, o, {
    items: [{ index: 1, qty: 1, damaged: true }],
    reason: 'Tutup retak',
    resolution: 'Tukar',
  })
  check(s, 1)
  const cash = check(s, 1)('kas')
  voidSale(s, a, sell(s, 1, [[0, 4]]), 'Salah input barang')
  of = check(s, 1)
  assert.equal(of('kas'), cash)
  assert.equal(of('refund'), 0n)
})

test('Pesanan cabang ke Pusat dibayar, diterima, lalu diretur dengan refund dan penggantian', () => {
  const s = initial(),
    o = find(s, 1106)
  pay(s, o, 0, 1, 'TF-1106')
  assert.equal(check(s, 1)('mukaBeli'), o.total)
  act(s, 0, o, 'Kirim barang', { courier: 'JNE', tracking: 'R1', file })
  check(s, 0)
  act(s, 1, o, 'Terima barang')
  check(s, 0)
  assert.equal(check(s, 1)('mukaBeli'), 0n)
  act(s, 1, o, 'Ajukan retur', { index: '0', qty: '1', reason: 'Rusak', file })
  act(s, 0, o, 'Setujui retur', { resolution: 'Penggantian' })
  assert.ok(check(s, 0)('refund') < 0n)
  assert.ok(check(s, 1)('retur') > 0n)
  act(s, 0, o, 'Kirim pengganti')
  assert.ok(check(s, 0)('pengganti') > 0n)
  act(s, 1, o, 'Terima pengganti')
  assert.equal(check(s, 0)('pengganti'), 0n)
  assert.equal(check(s, 0)('refund'), 0n)
  assert.equal(check(s, 1)('retur'), 0n)
  act(s, 1, o, 'Ajukan retur', { index: '0', qty: '1', reason: 'Rusak', file })
  act(s, 0, o, 'Setujui retur', { resolution: 'Refund' })
  act(s, 0, o, 'Selesaikan refund', { note: 'RF-1', file })
  assert.equal(check(s, 0)('refund'), 0n)
  assert.equal(check(s, 1)('retur'), 0n)
})

test('Kurang bayar, lebih bayar, batal, dan dana terlambat', () => {
  const s = initial(),
    o = find(s, 1117)
  act(s, 6, o, 'Kirim bukti', { file, amount: '100000' })
  act(s, 0, o, 'Verifikasi transfer', { amount: '100000', reference: 'A1', difference: 'tagih' })
  check(s, 0)
  const rest = o.total - 100000n + 5000n
  act(s, 6, o, 'Kirim bukti', { file, amount: String(rest) })
  act(s, 0, o, 'Verifikasi transfer', { amount: String(rest), reference: 'A2', difference: 'kembalikan' })
  assert.equal(check(s, 0)('refund'), -5000n)
  act(s, 0, o, 'Kembalikan kelebihan', { note: 'K1', file })
  assert.equal(check(s, 0)('refund'), 0n)
  act(s, 6, o, 'Batalkan', { note: 'Tidak jadi beli' })
  act(s, 0, o, 'Selesaikan refund', { note: 'K2', file })
  assert.equal(check(s, 0)('mukaJual'), check(initial(), 0)('mukaJual'))
  const late = find(s, 1112)
  act(s, 4, late, 'Batalkan', { note: 'Batal' })
  act(s, 0, late, 'Catat dana terlambat', { amount: '50000', reference: 'L1' })
  assert.equal(check(s, 0)('refund'), -50000n)
  act(s, 0, late, 'Refund dana terlambat', { note: 'L2', file })
  assert.equal(check(s, 0)('refund'), 0n)
})

test('Kiriman gagal mengembalikan ongkir dan nilai barang', () => {
  const s = initial(),
    before = check(s, 0)('ongkir'),
    o = find(s, 1107)
  act(s, 0, o, 'Verifikasi transfer', { amount: String(o.total), reference: 'G1' })
  act(s, 0, o, 'Kirim barang', { courier: 'JNE', tracking: 'G1', file })
  act(s, 0, o, 'Laporkan gagal antar', { note: 'Alamat salah' })
  act(s, 0, o, 'Terima kembali', { index: '0', qty: '1', reference: 'GB', file, condition: 'Karantina' })
  check(s, 0)
  act(s, 0, o, 'Selesaikan refund', { note: 'GR', file })
  const of = check(s, 0)
  assert.equal(of('refund'), 0n)
  assert.equal(of('ongkir'), before)
})

test('Voucher cabang menjadi piutang cabang dan kewajiban Pusat, lalu dipakai', () => {
  const s = initial(),
    agent = s.accounts[3]
  agent.cart = { 0: { qty: 1, price: s.goods[0].prices[3] } }
  const o = checkout(s, agent, { ship: 'Ambil sendiri', address: '', code: 'MITRA10', pos: false, method: 'Transfer', cash: 0n })
  pay(s, o, 1, 3, 'V1')
  act(s, 1, o, 'Siap diambil')
  act(s, 3, o, 'Terima barang')
  const amount = s.vouchers[0].amount
  assert.equal(check(s, 1)('voucherPiutang'), amount)
  assert.equal(check(s, 0)('voucherUtang'), -amount)
  const restock = find(s, 1106)
  allocate(s, s.accounts[0], restock, amount)
  pay(s, restock, 0, 1, 'V2')
  act(s, 0, restock, 'Kirim barang', { courier: 'JNE', tracking: 'V2', file })
  act(s, 1, restock, 'Terima barang')
  assert.equal(check(s, 1)('voucherPiutang'), 0n)
  assert.equal(check(s, 0)('voucherUtang'), 0n)
  assert.equal(check(s, 1)('mukaBeli'), 0n)
})

test('Pembelian: uang muka, barang rusak, angkut, bayar, dan refund', () => {
  const s = initial(),
    admin = s.accounts[0]
  // PO contoh dibayar penuh dan baru datang 12 dari 40.
  assert.equal(check(s, 0)('mukaBeli'), 7600000n - 12n * 190000n)
  const p = createPO(s, admin, { lines: [{ item: 0, qty: 10 }] })
  receiveLines(s, admin, p, {
    lines: [{ item: 0, good: 7, bad: 3 }],
    freight: 5000n,
    reference: 'T1',
    note: 'Dus basah',
  })
  let of = check(s, 0)
  assert.equal(of('utang'), -7n * 185000n)
  recordBill(s, admin, p, { number: 'I1', date: day(), amount: 1295000n })
  payPO(s, admin, p, { amount: 1295000n, date: day(), reference: 'P1', proof: file })
  assert.equal(check(s, 0)('utang'), 0n)
  const old = s.purchases.find((x) => x.id === 1)
  closePO(admin, old, 'Tidak ada stok')
  settlePO(admin, old, 'RF')
  of = check(s, 0)
  assert.equal(of('mukaBeli'), 0n)
})

test('Koreksi stok, karantina, biaya, dan selisih kas masuk akunnya', () => {
  const s = initial(),
    a = s.accounts[1]
  issueStock(s, a, 0, { reason: 'Hilang', qty: 1, note: 'Tidak ditemukan' })
  saveCount(s, a, [{ product: 1, expected: 15, actual: 13 }], 'Hitung akhir tahun')
  const o = sell(s, 1, [[2, 2]])
  returnSale(s, a, o, { items: [{ index: 0, qty: 2, damaged: true }], reason: 'Kemasan sobek', resolution: 'Refund' })
  const loss = check(s, 1)('selisihStok')
  releaseQuarantine(s, a, 2, { qty: 1, sellable: true, note: 'Masih layak' })
  assert.equal(check(s, 1)('selisihStok'), loss)
  releaseQuarantine(s, a, 2, { qty: 1, sellable: false, note: 'Rusak total' })
  assert.ok(check(s, 1)('selisihStok') > loss)
  assert.equal(check(s, 1)('karantina'), 0n)
  s.expenses.push({ owner: 1, amount: 25000n, note: 'Listrik', time: Date.now(), from: 'Kas' })
  a.shifts = [{ id: 1, opening: 100000n, started: Date.now(), entries: [{ at: Date.now(), value: -20000n, reason: 'Setor bank' }] }]
  closeShift(s, a, 1, 79000n, 'Kurang seribu')
  const of = check(s, 1)
  assert.equal(of('selisihKas'), 1000n)
  assert.equal(of('kasir'), 20000n)
})

test('Tutup bulan mengunci saldo, berurutan, dan koreksi masuk bulan berjalan', () => {
  const s = initial(),
    a = s.accounts[1],
    clock = Date.now,
    now = Date.now()
  setOpening(s, a, 1000000n, 5000000n)
  assert.equal(check(s, 1)('bank') >= 0n, true)
  const month = day().slice(0, 7),
    o = sell(s, 1, [[0, 1]])
  assert.throws(() => closeMonth(s, a, month), /belum selesai/)
  try {
    Date.now = () => now + 32 * 86400000
    const entries = ledger(s, 1)
    assert.equal(nextClosing(s, 1, entries) <= month, true)
    if (nextClosing(s, 1, entries) !== month) closeMonth(s, a, nextClosing(s, 1, entries))
    closeMonth(s, a, month)
    assert.throws(() => closeMonth(s, a, month), /sudah ditutup/)
    assert.throws(() => setOpening(s, a, 0n, 0n), /terkunci/)
    assert.throws(() => closeMonth(s, s.accounts[2], month), /Kepala Cabang/)
    returnSale(s, a, Object.assign(o, { received: Date.now() }), {
      items: [{ index: 0, qty: 1, damaged: false }],
      reason: 'Koreksi bulan baru',
      resolution: 'Refund',
    })
    const later = journal(ledger(s, 1), day().slice(0, 7))
    assert.ok(later.some((x) => x.title.startsWith('Refund dibayar')))
    assert.deepEqual(closingDrift(s, 1, month, ledger(s, 1)), [])
    check(s, 1)
  } finally {
    Date.now = clock
  }
  assert.ok(s.audit.some((x) => x.action === 'Tutup bulan' && x.object === month))
})
