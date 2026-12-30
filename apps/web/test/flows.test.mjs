import { financials, trend } from '../src/finance.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, pricing } from '../src/fixtures.ts'
import {
  businessRoles,
  requestRecovery,
  recoverIdentity,
  addSupplier,
  appoint,
  offerPack,
  monitored,
  place,
  sellerLabel,
  shareInvoice,
  sharedInvoice,
  notify,
  countToSale,
  activate,
  canMonitor,
  recomputeLeader,
  blocked,
  normalizedPhone,
  reminders,
  move,
  poDue,
  centralProof,
  centralReview,
  issueLink,
  takeLink,
  allocate,
  available,
  canRead,
  change,
  checkout,
  closePO,
  day,
  key,
  potential,
  receivePO,
  revisePO,
  settlePO,
  potentialEntries,
  seller,
  stock,
  voucherBalance,
} from '../src/domain.ts'
import { routes, permittedPage, messagesFor } from '../src/navigation.ts'

function setup() {
  const s = initial()
  s.orders = []
  s.goods[0].prices = pricing(100000n)
  s.stock['0:0'] = 100
  s.costs['0:0'] = 50000n
  s.costs['1:0'] = 70000n
  const [pusat, k, l, a, ind, sup, c] = s.accounts
  const order = (actor, qty = 8, opts = {}) => {
    const pos = !!opts.pos
    actor[pos ? 'till' : 'cart'] = { 0: { qty, price: s.goods[0].prices[pos ? 0 : actor.role] ?? 100000n } }
    return checkout(s, actor, {
      ship: 'Ambil sendiri',
      address: 'Solo',
      code: '',
      pos,
      method: 'Transfer',
      cash: 0n,
      source: pos ? 'Kasir' : 'Restok',
      ...opts,
    })
  }
  return { s, pusat, k, l, a, ind, sup, c, order }
}
function receive(ctx) {
  const { s, k, a, order } = ctx,
    o = order(a, 8, { code: 'MITRA10' })
  change(s, k, o, 'Terbitkan invoice')
  change(s, a, o, 'Kirim bukti', { amount: '612000', file: 'sintetis' })
  change(s, k, o, 'Verifikasi transfer', { amount: '612000', reference: 'bank-1' })
  change(s, k, o, 'Siap diambil')
  change(s, a, o, 'Terima barang')
  return o
}
test('U03 U36 U53 – batas akses, harga dan rute pemenuhan', () => {
  const { s, k, a, l, ind, sup, c, order } = setup()
  assert.deepEqual([k, l, a, ind].map(seller), [0, 1, 1, 0])
  for (const r of [2, 3, 4, 5, 6]) assert(!routes(r).has('voucher'))
  assert(!routes(5).has('pos'))
  assert(!routes(4).has('newInvite'))
  assert(!routes(6).has('inventory'))
  assert.throws(() => order(c, 1))
  assert.throws(() => order(sup, 1))
  const o = order(a, 1)
  assert(!canRead(l, o))
  assert(!canRead(ind, o))
  assert(canRead(k, o))
  assert.throws(() => change(s, l, o, 'Terbitkan invoice'))
})
test('U09 U10 U45 – harga lama dan jumlah melebihi stok ditolak', () => {
  const { s, a, l, order } = setup()
  const o = order(a, 8, { code: 'MITRA10' })
  assert.equal(o.total, 612000n)
  assert.equal(available(s, 1, 0), 2)
  assert.throws(() => order(l, 5))
  a.cart = { 0: { price: 200n, qty: 1 } }
  assert.throws(() => checkout(s, a, { pos: false }), /Harga berubah/)
})
test('U13 – bukti salah nominal, verifikasi ganda dan mutasi yang sama', () => {
  const { s, k, a, l, order } = setup()
  const o = order(a, 1)
  change(s, k, o, 'Terbitkan invoice')
  change(s, a, o, 'Kirim bukti', { file: 'contoh', amount: '1' })
  const v = { amount: '85000', reference: 'sama' }
  assert.throws(() => change(s, k, o, 'Verifikasi transfer', v))
  change(s, k, o, 'Minta perbaikan', { note: 'Nominal tidak cocok' })
  change(s, a, o, 'Kirim bukti', { file: 'contoh', amount: '85000' })
  change(s, k, o, 'Verifikasi transfer', v)
  assert.throws(() => change(s, k, o, 'Verifikasi transfer', v))
  const other = order(l, 1)
  change(s, k, other, 'Terbitkan invoice')
  change(s, l, other, 'Kirim bukti', { file: 'contoh', amount: '80000' })
  assert.throws(() => change(s, k, other, 'Verifikasi transfer', { ...v, amount: '80000' }))
})
test('U14 U15 – batas modal, periode dan kuota', () => {
  const { s, a, order } = setup()
  s.costs[key(1, 0)] = 80000n
  assert.throws(() => order(a, 1, { code: 'MITRA10' }), /modal/)
  s.costs[key(1, 0)] = 70000n
  s.promos[1].end = '2000-01-01'
  assert.throws(() => order(a, 1, { code: 'MITRA10' }))
  s.promos[1].end = day()
  order(a, 1, { code: 'MITRA10' })
  assert.throws(() => order(a, 1, { code: 'MITRA10' }), /Kuota/)
})
test('U16 U46 U58 – potensi, hak sekali, alokasi dan batal', () => {
  const ctx = setup(),
    { s, a, k, pusat, order } = ctx,
    o = receive(ctx)
  assert.equal(stock(s, 1, 0), 2)
  assert.equal(potential(s, 3), 188000n)
  assert.equal(voucherBalance(s), 68000n)
  assert.throws(() => change(s, a, o, 'Terima barang'))
  assert.equal(voucherBalance(s), 68000n)
  s.promos[1].active = false
  const restock = order(k, 10)
  assert.throws(() => allocate(s, k, restock, 1000n))
  allocate(s, pusat, restock, 8000n)
  assert.equal(voucherBalance(s), 60000n)
  allocate(s, pusat, restock, 60000n)
  assert.equal(restock.total, 632000n)
  assert.throws(() => allocate(s, pusat, restock, 1n))
  change(s, k, restock, 'Batalkan')
  assert.equal(voucherBalance(s), 68000n)
  assert.throws(() => change(s, k, restock, 'Batalkan'))
})
test('U17 U61 – retur sebagian, bukti dan tenggat', () => {
  const ctx = setup(),
    { s, a, k } = ctx,
    o = receive(ctx)
  const d = { index: '0', qty: '2', reason: 'Rusak', file: 'foto' }
  o.received = Date.now() - 604800001
  assert.throws(() => change(s, a, o, 'Ajukan retur', d))
  o.received = Date.now()
  assert.throws(() => change(s, a, o, 'Ajukan retur', { ...d, file: '' }))
  change(s, a, o, 'Ajukan retur', d)
  change(s, k, o, 'Setujui retur', { resolution: 'Refund' })
  assert.equal(o.refund, 153000n)
  assert.equal(voucherBalance(s), 51000n)
  assert.throws(() => change(s, k, o, 'Setujui retur'))
})
test('U47 U60 – pengalihan satu pesanan dan persetujuan ongkir', () => {
  const { s, k, a, pusat, order } = setup()
  s.stock['1:0'] = 2
  const o = order(a, 5, { ship: 'Kirim', redirect: true })
  assert.equal(available(s, 1, 0), 2)
  assert.throws(() => change(s, pusat, o, 'Setujui pengalihan'))
  change(s, k, o, 'Teruskan ke pusat')
  change(s, pusat, o, 'Setujui pengalihan', { fee: '15000' })
  change(s, a, o, 'Setujui ongkir')
  assert.equal(o.seller, 0)
  assert.equal(o.total, 440000n)
  assert.equal(o.bank, pusat.bank)
  assert.equal(available(s, 0, 0), 95)
  assert(!canRead(k, o))
})
test('U22 U23 U44 U49 U63 – PO parsial, angkut dan dana tertunda', () => {
  const { s, pusat, sup } = setup(),
    po = s.purchases[0]
  Object.assign(po, { qty: 20, got: 0, history: [], events: [], cost: 40000n, paid: 800000n })
  assert.throws(() => receivePO(s, sup, po, 12, 0n, 'A'))
  receivePO(s, pusat, po, 12, 12000n, 'A')
  assert.equal(stock(s, 0, po.item), 85)
  assert.throws(() => receivePO(s, pusat, po, 12, 12000n, 'A'))
  closePO(pusat, po, 'Sisa batal')
  assert.equal(po.refund, 320000n)
  assert.throws(() => receivePO(s, pusat, po, 8, 0n, 'B'))
})
test('U52 U56 U62 – POS tunai dan transfer, tanpa QRIS', () => {
  const { s, k, order } = setup()
  assert.throws(() => order(k, 1, { pos: true, method: 'QRIS' }))
  const cash = order(k, 1, { pos: true, source: 'WhatsApp', method: 'Tunai', cash: 150000n })
  assert.equal(cash.cash - cash.total, 50000n)
  assert.equal(stock(s, 1, 0), 9)
  const o = order(k, 2, { pos: true, method: 'Transfer' })
  assert.equal(o.stage, 'Verifikasi')
  assert.equal(stock(s, 1, 0), 9)
  change(s, k, o, 'Verifikasi transfer', { amount: '200000', reference: 'POS01' })
  assert.equal(stock(s, 1, 0), 7)
  assert.throws(() => change(s, k, o, 'Verifikasi transfer'))
})

test('U02 U59 – tautan diganti, kedaluwarsa atau dipakai ulang', () => {
  const { a, s } = setup(),
    old = issueLink(s, a, 'Aktivasi'),
    active = issueLink(s, a, 'Pemulihan')
  assert.throws(() => takeLink(a, old))
  takeLink(a, active)
  assert.equal(a.epoch, 1)
  assert.throws(() => takeLink(a, active))
  const expired = issueLink(s, a, 'Pemulihan')
  a.link.deadline = Date.now() - 1
  assert.throws(() => takeLink(a, expired))
})

test('U04 U05 U06 U48 – hubungan langsung, promosi dan akhir akses', () => {
  const { s, pusat, k, l, a } = setup(),
    r = s.requests[0]
  r.by = a.id
  assert.equal(normalizedPhone('0812-123'), normalizedPhone('+62 812 123'))
  assert.throws(() => activate(s, k, r, r.email, false, 'file'))
  const child = activate(s, pusat, r, r.email, false, 'file')
  assert.equal(a.role, 2)
  assert(canMonitor(l, a))
  assert(!canMonitor(l, child))
  assert.throws(() => activate(s, pusat, r, r.email, false, 'file'))
  const duplicate = { ...s.requests[1], phone: '+62' + r.phone.slice(1) }
  assert.throws(() => activate(s, pusat, duplicate, duplicate.email, false, 'file'), /Nomor/)
  child.active = false
  recomputeLeader(s, a.id)
  assert.equal(a.role, 2)
  child.archived = true
  recomputeLeader(s, a.id)
  assert.equal(a.role, 3)
  a.branch = 'Semarang'
  a.assigned = 0
  assert(!canMonitor(l, a))
  assert.equal(a.inviter, l.id)
})
test('U11 U27 U34 U55 – pengingat dan jumlah pekerjaan mengikuti status invoice', () => {
  const { s, k, pusat, ind, order } = setup()
  const o = order(ind, 1)
  assert(centralReview(o))
  change(s, pusat, o, 'Terbitkan invoice')
  const jobs = () => reminders(s, ind, Date.now() + 49 * 3600000).filter((x) => x.to === 'order/' + o.id)
  assert.equal(jobs().length, 3)
  assert.equal(o.stage, 'Menunggu pembayaran')
  change(s, ind, o, 'Batalkan')
  assert.equal(jobs().length, 0)
  assert.equal(available(s, 0, 0), 100)
  assert.throws(() => change(s, pusat, o, 'Batalkan'))
  const y = order(k, 1)
  change(s, pusat, y, 'Terbitkan invoice')
  for (const file of ['a', 'b']) change(s, k, y, 'Kirim bukti', { file, amount: '70000' })
  assert.equal(y.proofs.length, 2)
  assert.equal(s.orders.filter(centralProof).length, 1)
})
test('U12 – potensi agen independen lintas bulan', () => {
  const { s, pusat, ind, order } = setup(),
    o = order(ind, 10)
  change(s, pusat, o, 'Terbitkan invoice')
  change(s, ind, o, 'Kirim bukti', { amount: '900000', file: 'bukti' })
  change(s, pusat, o, 'Verifikasi transfer', { amount: '900000', reference: 'INV1' })
  change(s, pusat, o, 'Siap diambil')
  assert.equal(potential(s, ind.id), 0n)
  change(s, ind, o, 'Terima barang')
  o.received = Date.UTC(2026, 2, 31, 18)
  assert.equal(potential(s, ind.id, '2026-03'), 0n)
  assert.equal(potential(s, ind.id, '2026-04'), 100000n)
  assert.equal(voucherBalance(s), 0n)
})
test('U20 U29 – ambang dan sanksi bertumpuk', () => {
  const { s, k } = setup()
  const low = () => reminders(s, k).some((j) => j.title === s.goods[0].name)
  s.stock['1:0'] = 20
  assert(!low())
  s.stock['1:0'] = 19
  assert(low())
  const rule = { id: 1, reason: 'uji', from: '2025-01-01', until: '2025-01-10', rights: ['login'] }
  k.restrictions = [rule, { ...rule, id: 2, until: '2025-02-01', rights: ['pos'] }]
  assert(blocked(k, 'login', '2025-01-05'))
  assert(!blocked(k, 'login', '2025-01-11'))
  assert(blocked(k, 'pos', '2025-01-11'))
})
test('U22 U24 U44 – revisi harga hanya berlaku atas sisa PO', () => {
  const { s, pusat } = setup(),
    p = s.purchases[0]
  p.qty = 100
  p.got = 0
  p.history = []
  p.events = []
  p.cost = 40000n
  const before = stock(s, 0, p.item)
  receivePO(s, pusat, p, 60, 0n, 'A')
  p.cost = 45000n
  assert.equal(poDue(p), 4200000n)
  assert.throws(() => receivePO(s, pusat, p, 40, 0n, 'A'))
  receivePO(s, pusat, p, 40, 0n, 'B')
  assert.equal(poDue(p), 4200000n)
  assert.equal(stock(s, 0, p.item), before + 100)
  assert(p.closed)
})
test('U28 – modal tertimbang dan nilai stok akhir', () => {
  const { s, k, order } = setup()
  s.stock['1:0'] = 100
  s.costs['1:0'] = 10000n
  s.goods[0].prices[0] = 15000n
  move(s, 1, 0, 50, 'angkut', 13000n)
  const o = order(k, 20, { pos: true, method: 'Tunai', cash: 300000n })
  const cost = o.lines[0].cost * 20n
  assert.equal(cost, 220000n)
  assert.equal(o.total - cost, 80000n)
  assert.equal(s.costs['1:0'] * BigInt(stock(s, 1, 0)), 1430000n)
})

test('U18 U40 U50 – opname dialihkan ke POS tanpa pengurangan ganda', () => {
  const { s, k } = setup()
  countToSale(s, k, 0, 10, 5)
  assert.equal(stock(s, k.id, 0), 10)
  assert.throws(() => countToSale(s, k, 0, 10, 5))
  const args = {
    pos: true,
    method: 'Tunai',
    cash: 500000n,
    ship: 'Serah langsung',
    source: 'WhatsApp',
    code: '',
    address: '',
  }
  const o = checkout(s, k, args)
  assert.equal(o.buyer, -1)
  assert.equal(o.source, 'WhatsApp')
  assert.equal(o.total, 500000n)
  assert.throws(() => checkout(s, k, args))
  assert.throws(() => countToSale(s, k, 0, 10, 5))
  assert.equal(stock(s, k.id, 0), 5)
  assert.equal(s.orders.length, 1)
})
test('U19 U53 – tarif manual, alamat beku dan persetujuan ulang', () => {
  const { s, c, k, a, pusat, order } = setup()
  assert.throws(() => order(c, 1, { ship: 'Kirim' }), /ongkir/)
  s.needsQuote = true
  const o = order(c, 1, { ship: 'Kirim', code: 'HEMAT10' })
  c.address = 'Alamat baru'
  assert.equal(o.address, 'Solo')
  assert.equal(o.bank, pusat.bank)
  assert.throws(() => change(s, pusat, o, 'Terbitkan invoice'))
  change(s, pusat, o, 'Ajukan ongkir', { fee: '12000' })
  assert.equal(o.total, 102000n)
  assert.equal(available(s, 0, 0), 99)
  assert.throws(() => change(s, k, o, 'Setujui ongkir'))
  change(s, c, o, 'Setujui ongkir')
  change(s, pusat, o, 'Terbitkan invoice')
  const b = order(a, 2, { ship: 'Kirim' })
  change(s, k, b, 'Ajukan ongkir', { fee: '10000' })
  change(s, a, b, 'Setujui ongkir')
  assert.equal(b.seller, 1)
  assert.equal(available(s, 1, 0), 8)
})

test('U08 U26 U42 – paket tidak menahan stok, penerima unik dan dua persona Agen', () => {
  const { s, k, a, ind } = setup()
  assert.equal(businessRoles[a.role], businessRoles[ind.role])
  assert.equal(available(s, k.id, 1), stock(s, k.id, 1))
  notify(s, [a.id, a.id, k.id], 'Rapat', 'Simulasi', 'mail')
  assert.deepEqual(s.messages[0].to, [a.id, k.id])
  assert(canMonitor(k, a))
  a.branch = 'Semarang'
  assert(!canMonitor(k, a))
})
test('U38 U39 – revisi invoice dan batas waktu salinan', () => {
  const ctx = setup(),
    o = receive(ctx),
    { s, a, ind } = ctx
  const ref = shareInvoice(s, a, o, 1000)
  assert.equal(sharedInvoice(s, a, ref, 2000).id, o.id)
  assert(!sharedInvoice(s, ind, ref, 2000))
  assert(!sharedInvoice(s, a, ref, 86401000))
  s.goods[0].prices[3] = 1n
  assert.equal(sharedInvoice(s, a, ref, 2000).lines[0].price, 85000n)
  o.revision++
  assert(!sharedInvoice(s, a, ref, 2000))
})
test('U37 – peninjauan yang terlewat tetap terbuka dan status berubah ditolak', () => {
  const { k, s, a, order } = setup()
  const queue = Array.from({ length: 5 }, () => order(a, 1))
  for (const item of queue.slice(1)) change(s, k, item, 'Terbitkan invoice')
  assert.equal(queue[0].stage, 'Tinjau pesanan')
  assert.throws(() => change(s, k, queue[3], 'Terbitkan invoice'))
})
test('U21 U25 – pemasok tidak mengubah modal PO lama dan penutupan wajib beralasan', () => {
  const { s, pusat, sup } = setup(),
    p = s.purchases[0]
  const before = poDue(p),
    tier = s.goods[p.item].prices[3]
  s.supply[p.item].price = 90000n
  assert.equal(poDue(p), before)
  assert.equal(s.goods[p.item].prices[3], tier)
  assert.throws(() => closePO(sup, p, 'Lainnya'))
  assert.throws(() => closePO(pusat, p, ''))
  closePO(pusat, p, 'Lainnya · Berita acara diterima')
  assert.equal(p.refund, 1176000n)
})

test('U48 U60 · perpindahan mengakhiri akses lama tanpa mengubah pesanan terbuka', () => {
  const { s, pusat, k, l, a, order } = setup()
  const old = order(a, 1)
  const head = s.accounts[7],
    mentor = s.accounts[8]
  const child = activate(
    s,
    pusat,
    { name: 'Anggota Baru', phone: '08123454001', kind: 'Pengajuan mitra', status: 'Menunggu', by: a.id },
    'baru@example.test',
    false,
    'bukti',
  )
  assert.equal(a.role, 2)
  assert(!canMonitor(l, child))
  assert.throws(() => place(s, k, a, 'Semarang', 8))
  assert.throws(() => place(s, pusat, a, 'Semarang', 2))
  place(s, pusat, a, 'Semarang', 8)
  assert.equal(a.inviter, l.id)
  assert.equal(child.inviter, a.id)
  assert.equal(child.assigned, 0)
  assert.equal(old.seller, k.id)
  assert.equal(old.bank, k.bank)
  assert.equal(sellerLabel(s, old), 'Cabang Solo')
  assert(!canRead(head, old))
  assert(!canMonitor(k, a))
  assert(!canMonitor(l, a))
  assert(!canMonitor(a, child))
  assert(canMonitor(mentor, a))
  assert.equal(s.packs[0].status, 'Dibatalkan')
  const next = order(a, 1)
  assert.equal(next.seller, head.id)
  assert.equal(next.bank, head.bank)
  assert(!canRead(k, next))
  change(s, k, old, 'Terbitkan invoice')
  change(s, head, next, 'Terbitkan invoice')
})
test('U16 U58 · saldo dan pemakaian voucher terpisah per cabang', () => {
  const ctx = setup(),
    { s, pusat, k, order, ind } = ctx
  const head = s.accounts[7]
  receive(ctx)
  const other = order(head, 2)
  assert.equal(voucherBalance(s, k.id), 68000n)
  assert.equal(voucherBalance(s, head.id), 0n)
  assert.throws(() => allocate(s, pusat, other, 1000n))
  place(s, pusat, ind, 'Semarang', 8)
  assert.equal(ind.role, 3)
  assert.equal(seller(ind), head.id)
  assert.equal(order(ind, 1).seller, head.id)
})

test('U07 U35 U48 · ikut pindah, cakupan waktu, alih kelola dan penunjukan pengganti', () => {
  const { s, pusat, l, a, k, order } = setup()
  const semarang = s.accounts[7],
    old = order(a, 1)
  assert.throws(() => place(s, pusat, l, 'Semarang', 8, [4]))
  place(s, pusat, l, 'Semarang', 8, [a.id])
  assert.equal(l.role, 2)
  assert.equal(seller(a), semarang.id)
  assert(canMonitor(l, a))
  assert(!monitored(s, semarang, a).includes(old))
  const moved = order(a, 1)
  assert(monitored(s, semarang, a).includes(moved))
  assert.throws(() => appoint(s, pusat, semarang, l, 'Sebelum dinonaktifkan'))
  semarang.active = false
  assert.throws(() => order(a, 1))
  appoint(s, pusat, semarang, l, 'Penyerahan selesai')
  assert.equal(l.role, 1)
  assert.equal(seller(a), l.id)
  assert.equal(order(a, 1).seller, l.id)
  assert(!monitored(s, l, a).includes(moved))
  assert.equal(moved.seller, semarang.id)
  assert.equal(old.seller, k.id)
  assert.throws(() => appoint(s, pusat, semarang, s.accounts[8], 'Ulangi'))
})
test('U08 · beberapa produk, duplikasi penerima dan akses di luar cabang', () => {
  const { s, k, a, ind } = setup()
  const before = available(s, k.id, 0)
  assert.throws(() => offerPack(s, k, 'Salah', [ind.id], [[0, 1]]))
  assert.throws(() => offerPack(s, k, 'Kosong', [a.id], []))
  assert.throws(() => offerPack(s, k, 'Berlebih', [a.id], [[0, 11]]))
  offerPack(
    s,
    k,
    'Awal',
    [a.id, a.id],
    [
      [0, 1],
      [1, 2],
    ],
  )
  assert.equal(s.packs.filter((x) => x.title === 'Awal').length, 1)
  assert.equal(s.packs[0].cart[0].price, 85000n)
  assert.equal(available(s, k.id, 0), before)
  assert.equal(s.packs[0].cart[1].qty, 2)
})
test('U14 U16 U28 U35 · produk neto, margin, tanggal dan peringkat tanpa menghitung ulang voucher', () => {
  const ctx = setup(),
    { s, pusat, k, order } = ctx
  const base = trend(s, ['Solo', 'Semarang'], 0)
  const o = receive(ctx)
  const amount = financials(s, k.id)
  assert.equal(amount.cash, 612000n)
  assert.equal(amount.net, 612000n)
  assert.equal(amount.cost, 560000n)
  assert.equal(amount.credit, 68000n)
  assert.equal(amount.distribution, 120000n)
  allocate(s, pusat, order(k, 2), 50000n)
  assert.deepEqual(financials(s, k.id), amount)
  assert.equal(financials(s, k.id, '1990-01').gross, 0n)
  const after = trend(s, ['Solo', 'Semarang'], 0)
  assert.equal(after.data[0].totals[0] - base.data[0].totals[0], 612000)
  assert.deepEqual(after.data[1], base.data[1])
  o.shipped = false
  assert.equal(financials(s, k.id).advance, 612000n)
  assert.equal(financials(s, k.id).gross, 0n)
})

test('U16 U58 · selisih retur tidak mengambil sisa hak lain dan tagihan nol dicatat nonkas', () => {
  const ctx = setup(),
    { s, a, k, order, pusat } = ctx
  const purchase = receive(ctx)
  const other = order(k, 1)
  s.vouchers.push({ owner: k.id, source: 999, amount: 10000n, used: 0n })
  allocate(s, pusat, other, 70000n)
  change(s, pusat, other, 'Terbitkan invoice')
  assert.equal(other.method, 'Nonkas')
  assert.equal(other.stage, 'Lunas')
  assert.equal(financials(s, 0).cash, 0n)
  change(s, a, purchase, 'Ajukan retur', { index: '0', qty: '2', reason: 'Rusak', file: 'contoh' })
  change(s, k, purchase, 'Setujui retur', { resolution: 'Refund' })
  assert.equal(voucherBalance(s, k.id), 8000n)
  assert(s.messages.some((m) => m.title.startsWith('Selisih voucher') && m.to.includes(0)))
  change(s, k, other, 'Batalkan')
  assert.equal(voucherBalance(s, k.id), 8000n)
  change(s, pusat, other, 'Selesaikan refund', { note: 'Pembalikan nonkas' })
  assert.equal(voucherBalance(s, k.id), 61000n)
  assert(s.allocations.every((x) => x.released))
})

test('U19 · tarif wilayah, perubahan nominal dan persetujuan ulang pelanggan', () => {
  const { s, c, pusat, order } = setup()
  s.regional = true
  s.zoneRates = { 'Solo, Laweyan': 9000n }
  const options = { ship: 'Kirim', region: 'Solo, Laweyan', acceptedFee: 9000n }
  assert.throws(() => order(c, 1, { ...options, acceptedFee: 8000n }))
  const o = order(c, 1, options)
  assert.equal(o.total, 109000n)
  assert.throws(() => change(s, pusat, o, 'Ajukan ongkir', { fee: '11000' }))
  change(s, pusat, o, 'Ajukan ongkir', { fee: '11000', note: 'Alamat diperiksa' })
  assert.equal(o.stage, 'Konfirmasi ongkir')
  assert.equal(o.total, 111000n)
  assert.equal(order(c, 1, { ship: 'Kirim', region: 'Lainnya' }).stage, 'Perlu tarif')
})

test('U29 U36 U48 · pesan dan saran mengikuti izin terbaru saat pindah atau terkena pembatasan', () => {
  const { s, pusat, k, a, l } = setup()
  notify(s, [k.id, l.id], 'Aktivitas anggota', 'Nama sintetis', 'member/' + a.id)
  assert(messagesFor(s, k).some((x) => x.title === 'Aktivitas anggota'))
  place(s, pusat, a, 'Semarang', 8)
  for (const x of [k, l]) assert(!messagesFor(s, x).some((m) => m.title === 'Aktivitas anggota'))
  a.restrictions = [
    { id: 42, rights: ['orders', 'pos', 'invite'], from: day(), until: day(), reason: 'Tes' },
  ]
  for (const path of [
    'order/1',
    'proof/1',
    'checkout',
    'orders?tab=2',
    'newInvite',
    'pos',
    'sale',
    'history',
  ])
    assert(!permittedPage(a, path))
  assert(permittedPage(a, 'account'))
  a.restrictions[0].revoked = Date.now()
  assert(permittedPage(a, 'newInvite'))
})

test('U02 U21 U39 · Supplier tanpa WhatsApp, email wajib unik dan aktivasi pribadi', () => {
  const { s, pusat, k } = setup()
  const fields = {
    name: 'Pasokan Uji',
    email: 's@example.invalid',
    phone: '',
    address: 'Solo',
    bank: 'Rekening demo',
  }
  assert.throws(() => addSupplier(s, k, fields))
  assert.throws(() => addSupplier(s, pusat, { ...fields, email: '' }))
  const x = addSupplier(s, pusat, fields)
  assert.equal(x.role, 5)
  assert.equal(x.verified, false)
  assert.equal(x.phone, '')
  assert.throws(() => addSupplier(s, pusat, fields))
  takeLink(x, x.link.id)
  assert.equal(x.verified, true)
})

test('U59 · pemulihan mengikat alamat baru, mencabut akses dan tautan lama', () => {
  const ctx = setup(),
    { s, pusat, a, k } = ctx
  const link = shareInvoice(s, a, receive(ctx))
  const old = issueLink(s, a, 'Pemulihan')
  const next = 'anggota-baru@example.test'
  requestRecovery(s, a, next, 'Contoh identitas')
  const req = s.requests[0]
  assert.throws(() => requestRecovery(s, a, next, 'Ulangi'))
  assert.throws(() => recoverIdentity(s, k, req, next))
  assert.throws(() => recoverIdentity(s, pusat, req, 'berbeda@example.test'))
  recoverIdentity(s, pusat, req, next)
  assert(a.pendingRecovery)
  assert.equal(a.email, next)
  assert(!sharedInvoice(s, a, link))
  assert.throws(() => takeLink(a, old))
  const current = a.link.id
  takeLink(a, current)
  assert(!a.pendingRecovery)
  assert.throws(() => takeLink(a, current))
})

test('U22 U23 U24 U44 U49 U63 · revisi hanya menyentuh sisa, satu penerimaan dan satu refund', () => {
  const { s, pusat, sup } = setup(),
    po = s.purchases[0],
    item = s.supply[po.item].product
  const count = stock(s, 0, item)
  s.costs[key(0, item)] = 42000n
  const n = s.messages.length
  assert.throws(() => revisePO(sup, po, 40, 41000n, 'Usulan'))
  assert.throws(() => revisePO(pusat, po, 11, 41000n, 'Di bawah penerimaan'))
  receivePO(s, pusat, po, 8, BigInt(count + 8), '  KIRIM-2 ')
  assert.equal(s.costs[key(0, item)], 42001n)
  assert.throws(() => receivePO(s, pusat, po, 8, 0n, 'KIRIM-2'))
  assert.equal(s.messages.length, n + 1)
  assert.equal(stock(s, 0, item), count + 8)
  assert.equal(po.history.at(-1).event, 'KIRIM-2')
  revisePO(pusat, po, 30, 41000n, 'Sisa sepuluh')
  assert.equal(poDue(po), 1250000n)
  assert.equal(po.refund, 430000n)
  assert.throws(() => settlePO(sup, po, 'RF-1'))
  settlePO(pusat, po, ' RF-1 ')
  assert.throws(() => settlePO(pusat, po, 'RF-2'))
  closePO(pusat, po, 'Sisa batal')
  assert.equal(po.refund, 410000n)
  assert.throws(() => settlePO(pusat, po, 'RF-1'))
  settlePO(pusat, po, 'RF-2')
  assert.equal(po.paid, 840000n)
  assert.equal(po.refund, 0n)
  assert.deepEqual(
    po.settlements.map((x) => x.amount),
    [430000n, 410000n],
  )
  assert.equal(stock(s, 0, item), count + 8)
})
test('U12 U17 U61 · koreksi bulan berjalan dan pemulihan pengganti sekali saja', (t) => {
  const start = Date.parse('2026-12-31T16:30:00Z')
  t.mock.method(Date, 'now', () => start)
  const ctx = setup(),
    { s, k, a } = ctx,
    o = receive(ctx)
  const before = stock(s, a.id, 0)
  Date.now.mock.mockImplementation(() => start + 3600000)
  change(s, a, o, 'Ajukan retur', { index: '0', qty: '2', reason: 'Rusak', file: 'contoh' })
  change(s, k, o, 'Setujui retur', { resolution: 'Penggantian' })
  assert.equal(potential(s, a.id, '2026-12'), 188000n)
  assert.equal(potential(s, a.id, '2027-01'), -47000n)
  assert.equal(potentialEntries(s, a.id, '2027-01')[0].origin, '2026-12')
  assert.equal(stock(s, a.id, 0), before - 2)
  change(s, k, o, 'Kirim pengganti')
  assert.throws(() => change(s, k, o, 'Kirim pengganti'))
  change(s, a, o, 'Terima pengganti')
  assert.throws(() => change(s, a, o, 'Terima pengganti'))
  assert.equal(stock(s, a.id, 0), before)
  assert.equal(potential(s, a.id, '2026-12'), 188000n)
  assert.equal(potential(s, a.id, '2027-01'), 0n)
  assert.equal(voucherBalance(s, k.id), 68000n)
  assert.equal(s.orders.length, 1)
})
test('U17 U61 · refund parsial menyimpan bukti dan membatasi retur selanjutnya', () => {
  const ctx = setup(),
    { s, a, k } = ctx,
    o = receive(ctx)
  const data = { index: '0', qty: '2', reason: 'Rusak', file: 'contoh' }
  change(s, a, o, 'Ajukan retur', data)
  change(s, k, o, 'Setujui retur', { resolution: 'Refund' })
  assert.throws(() => change(s, k, o, 'Selesaikan refund', { note: 'RF-1' }))
  change(s, k, o, 'Selesaikan refund', { note: 'RF-1', file: 'bukti' })
  assert.equal(o.refunds[0].amount, 153000n)
  assert.equal(o.refunds[0].proof, 'bukti')
  assert.equal(o.refunded, 153000n)
  assert.throws(() => change(s, a, o, 'Ajukan retur', { ...data, qty: '7' }))
  change(s, a, o, 'Ajukan retur', data)
  change(s, k, o, 'Setujui retur', { resolution: 'Refund' })
  assert.throws(() => change(s, k, o, 'Selesaikan refund', { note: 'RF-1', file: 'bukti' }))
  assert.equal(o.refunded, 153000n)
})

test('U36 U56 U62 · kasir pusat tidak boleh memesan dengan identitas pelanggan lain', () => {
  const { s, pusat, c, order } = setup()
  assert.throws(() => order(pusat, 1), /Gunakan POS/)
  assert.throws(() => order(pusat, 1, { pos: true, source: 'Web' }), /sumber penjualan/)
  const o = order(pusat, 1, { pos: true, source: 'WhatsApp', method: 'Tunai', cash: 100000n })
  assert.equal(o.buyer, -1)
  assert.equal(o.source, 'WhatsApp')
  assert(!canRead(c, o))
  assert.equal(s.orders.length, 1)
  assert.equal(stock(s, 0, 0), 99)
})

test('U34 U47 U53 · kondisi awal kiriman dan pengalihan mengikuti cabang penjual', () => {
  const s = initial()
  const redirected = s.orders.find((o) => o.stage === 'Persetujuan cabang')
  const branch = s.accounts[redirected.seller]
  assert.equal(branch.branch, 'Semarang')
  assert.equal(redirected.buyer, 8)
  assert.equal(available(s, branch.id, 2), 3)
  assert.throws(() => change(s, s.accounts[1], redirected, 'Teruskan ke pusat'))
  change(s, branch, redirected, 'Teruskan ke pusat')
  change(s, s.accounts[0], redirected, 'Setujui pengalihan', { fee: '15000' })
  change(s, s.accounts[8], redirected, 'Setujui ongkir')
  assert.equal(redirected.seller, 0)
  assert.equal(available(s, branch.id, 2), 3)
  assert.equal(s.orders.filter(centralProof).length, 2)
})
