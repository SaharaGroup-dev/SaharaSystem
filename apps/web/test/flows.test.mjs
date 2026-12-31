import { financials, trend, reportOrders, sale } from '../src/finance.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, pricing } from '../src/fixtures.ts'
import {
  businessRoles,
  reflectionIndex,
  requestRecovery,
  recoverIdentity,
  addSupplier,
  appoint,
  offerPack,
  monitored,
  place,
  sellerLabel,
  shareDocument,
  sharedDocument,
  documentLifetime,
  canDocument,
  recordPayment,
  notify,
  countToSale,
  holdSale,
  takeSale,
  activate,
  canMonitor,
  recomputeLeader,
  blocked,
  normalizedPhone,
  reminders,
  move,
  centralProof,
  centralReview,
  issueLink,
  takeLink,
  allocate,
  available,
  canRead,
  change,
  checkout,
  day,
  key,
  potential,
  potentialEntries,
  seller,
  stock,
  voucherBalance,
} from '../src/domain.ts'
import { closePO, poDue, receivePO, revisePO, settlePO } from '../src/purchasing.ts'
import {
  routes,
  permittedPage,
  messagesFor,
  shell,
  parentPath,
  groupOf,
} from '../src/navigation.ts'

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
      source: pos ? 'POS' : 'Restok',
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
  allocate(s, pusat, restock, 8000n)
  assert.equal(restock.credit, 8000n)
  assert.equal(voucherBalance(s), 60000n)
  allocate(s, pusat, restock, 60000n)
  assert.equal(restock.total, 632000n)
  assert.throws(() => allocate(s, pusat, restock, 1n))
  change(s, k, restock, 'Batalkan', { note: 'Tidak jadi restok' })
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
test('U52 U56 U62 – POS tunai dan transfer, QRIS perlu profil', () => {
  const { s, k, order } = setup()
  assert.throws(() => order(k, 1, { pos: true, method: 'QRIS' }))
  const cash = order(k, 1, { pos: true, source: 'POS', method: 'Tunai', cash: 150000n })
  assert.equal(cash.cash - cash.total, 50000n)
  assert.equal(stock(s, 1, 0), 9)
  const o = order(k, 2, { pos: true, method: 'Transfer' })
  assert.equal(o.stage, 'Verifikasi')
  assert(!canDocument(k, o, 'receipt'))
  assert.equal(stock(s, 1, 0), 9)
  change(s, k, o, 'Verifikasi transfer', { amount: '200000', reference: 'POS01' })
  assert.equal(stock(s, 1, 0), 7)
  assert(canDocument(k, o, 'receipt'))
  assert(!canDocument(k, o, 'invoice'))
  assert.equal(o.paymentRecord.total, 200000n)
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
  change(s, ind, o, 'Batalkan', { note: 'Tidak jadi beli' })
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
  revisePO(pusat, p, 100, 45000n, 'Harga sisa naik')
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
    source: 'POS',
    code: '',
    address: '',
  }
  const o = checkout(s, k, args)
  assert.equal(o.buyer, -1)
  assert.equal(o.source, 'POS')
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
  const { ref } = shareDocument(s, a, o, 'invoice', false, 1000)
  assert.equal(sharedDocument(s, a, ref, 2000).order.id, o.id)
  assert(!sharedDocument(s, ind, ref, 2000))
  assert(!sharedDocument(s, a, ref, documentLifetime + 1000))
  s.goods[0].prices[3] = 1n
  assert.equal(sharedDocument(s, a, ref, 2000).order.paymentRecord.lines[0].price, 85000n)
  o.revision++
  assert(!sharedDocument(s, a, ref, 2000))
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
  assert.equal(p.refund, 28n * 190000n)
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
  change(s, k, other, 'Batalkan', { note: 'Tidak jadi restok' })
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
  a.restrictions = [{ id: 42, rights: ['orders', 'pos', 'invite'], from: day(), until: day(), reason: 'Tes' }]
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
  const { ref: link } = shareDocument(s, a, receive(ctx), 'invoice')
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
  assert(!sharedDocument(s, a, link))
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
  s.costs[key(0, item)] = 190000n
  const n = s.messages.length
  assert.throws(() => revisePO(sup, po, 40, 189000n, 'Usulan'))
  assert.throws(() => revisePO(pusat, po, 11, 189000n, 'Di bawah penerimaan'))
  receivePO(s, pusat, po, 8, BigInt(count + 8), '  KIRIM-2 ')
  assert.equal(s.costs[key(0, item)], 190001n)
  assert.throws(() => receivePO(s, pusat, po, 8, 0n, 'KIRIM-2'))
  assert.equal(s.messages.length, n + 1)
  assert.equal(stock(s, 0, item), count + 8)
  assert.equal(po.history.at(-1).event, 'KIRIM-2')
  revisePO(pusat, po, 30, 189000n, 'Sisa sepuluh')
  // 20 × 190.000 yang sudah datang, ditambah 10 × 189.000. PO sudah dibayar 7.600.000.
  assert.equal(poDue(po), 5690000n)
  assert.equal(po.refund, 1910000n)
  assert.throws(() => settlePO(sup, po, 'RF-1'))
  settlePO(pusat, po, ' RF-1 ')
  assert.throws(() => settlePO(pusat, po, 'RF-2'))
  closePO(pusat, po, 'Sisa batal')
  assert.equal(po.refund, 1890000n)
  assert.throws(() => settlePO(pusat, po, 'RF-1'))
  settlePO(pusat, po, 'RF-2')
  assert.equal(po.paid, 3800000n)
  assert.equal(po.refund, 0n)
  assert.deepEqual(
    po.settlements.map((x) => x.amount),
    [1910000n, 1890000n],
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
  assert.throws(() => order(pusat, 1, { pos: true, source: 'Web' }), /sumber penjualan/i)
  const o = order(pusat, 1, { pos: true, source: 'POS', method: 'Tunai', cash: 100000n })
  assert.equal(o.buyer, -1)
  assert.equal(o.source, 'POS')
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

test('POS · tahan, tukar, batalkan, harga berubah dan pengiriman ulang', () => {
  const { s, pusat, a, sup } = setup()
  const item = (qty) => ({ 0: { qty, price: 100000n } })
  pusat.till = item(3)
  pusat.tillLabel = 'A'
  holdSale(s, pusat)
  const id = pusat.held[0].id
  assert.equal(available(s, 0, 0), 100)
  assert.throws(() => takeSale(s, a, id, 'resume'))
  assert.throws(() => holdSale(s, sup))
  pusat.till = item(2)
  assert.throws(() => takeSale(s, pusat, id, 'resume'))
  takeSale(s, pusat, id, 'swap')
  assert.equal(pusat.till[0].qty, 3)
  takeSale(s, pusat, pusat.held[0].id, 'cancel')
  assert.equal(s.orders.length, 0)
  const opts = {
    pos: true,
    ship: 'Serah langsung',
    address: '',
    code: '',
    cash: 300000n,
    method: 'Tunai',
    saleKey: 'ulang',
  }
  s.goods[0].prices[0] = 110000n
  assert.throws(() => checkout(s, pusat, opts), /Harga berubah/)
  s.goods[0].prices[0] = 100000n
  s.stock['0:0'] = 2
  assert.throws(() => checkout(s, pusat, opts))
  assert.equal(pusat.till[0].qty, 3)
  s.stock['0:0'] = 100
  const o = checkout(s, pusat, opts)
  assert.equal(o.customerLabel, 'A')
  assert.equal(o.id, checkout(s, pusat, opts).id)
  assert.equal(s.orders.length, 1)
  assert.equal(available(s, 0, 0), 97)
  assert.equal(o.lines[0].cost, 50000n)
})

test('U27 · hari besar dan Jumat mengikuti pergantian hari WIB', () => {
  const count = (t) => new Set([0, 1, 2, 3, 4, 5].map((i) => reflectionIndex(Date.parse(t), i, 3))).size
  assert.equal(count('2026-08-24T16:59:59Z'), 3)
  assert.equal(count('2026-08-24T17:00:00Z'), 1)
  assert.equal(count('2026-12-25T03:00:00Z'), 1)
  assert.equal(count('2027-03-10T02:00:00Z'), 1)
})

test('U63 · restok yang direfund sebelum dikirim tidak menghapus pengingat aktivitas', () => {
  const { s, pusat, k, l, a, order } = setup()
  const now = Date.now()
  a.joined = now - 100 * 86400000
  a.placed = a.joined
  const see = (x) => reminders(s, x, now).some((n) => n.title === 'Aktivitas ' + a.name)
  for (const actor of [pusat, k, l]) assert(see(actor), actor.name)
  const o = order(a, 1)
  change(s, k, o, 'Terbitkan invoice')
  change(s, a, o, 'Kirim bukti', { amount: String(o.total), file: 'bukti' })
  change(s, k, o, 'Verifikasi transfer', { amount: String(o.total), reference: 'mutasi' })
  const paid = structuredClone(o.paymentRecord)
  change(s, a, o, 'Batalkan', { note: 'Tidak jadi restok' })
  change(s, k, o, 'Selesaikan refund', { note: 'pembatalan', file: 'bukti' })
  assert(canDocument(k, o, 'invoice'))
  assert.deepEqual(o.paymentRecord, paid)
  for (const actor of [pusat, k, l]) assert(see(actor), actor.name)
})

function deliveredSample() {
  const ctx = setup(),
    { s, pusat, c, order } = ctx
  const o = order(c, 2, { ship: 'Kirim', acceptedFee: 15000n })
  change(s, pusat, o, 'Terbitkan invoice')
  const payment = { file: 'demo', amount: String(o.total), reference: 'demo-bank' }
  change(s, c, o, 'Kirim bukti', payment)
  return { ...ctx, o, payment }
}
test('PM01 · cek mutasi sebelum melepas stok dan catat refund sekali', () => {
  for (const funds of [false, true]) {
    const { s, pusat, c, o, payment } = deliveredSample()
    change(s, c, o, 'Batalkan', { note: 'Salah alamat' })
    assert.equal(o.stage, 'Verifikasi')
    assert.equal(available(s, 0, 0), 98)
    assert.throws(() => change(s, c, o, 'Batalkan', { note: 'ulang' }))
    assert.throws(() => change(s, pusat, o, 'Verifikasi transfer', payment))
    assert.throws(() => change(s, c, o, 'Dana tidak masuk', { note: 'cek' }))
    if (funds) {
      change(s, pusat, o, 'Dana masuk', payment)
      assert.equal(o.stage, 'Menunggu refund')
      assert.equal(o.refund, o.total)
      assert(!canDocument(pusat, o, 'receipt'))
      assert(!canDocument(c, o, 'invoice'))
      assert.throws(() => change(s, pusat, o, 'Dana masuk', payment))
    } else {
      change(s, pusat, o, 'Dana tidak masuk', { note: 'Cek bank' })
      assert.equal(o.stage, 'Batal')
      change(s, pusat, o, 'Catat dana terlambat', payment)
      assert.equal(o.stage, 'Batal')
      assert.throws(() => change(s, pusat, o, 'Catat dana terlambat', payment))
      change(s, pusat, o, 'Refund dana terlambat', { file: 'demo', note: 'RF' })
      assert.equal(o.latePayment.refundRef, 'RF')
      assert.equal(o.stage, 'Batal')
    }
    assert.equal(available(s, 0, 0), 100)
  }
})
test('PM02 · gagal antar tidak membuat stok ganda atau penerimaan semu', () => {
  const { s, pusat, c, o, payment } = deliveredSample()
  change(s, pusat, o, 'Verifikasi transfer', payment)
  const proof = { tracking: '001', courier: 'Kurir A', file: 'demo' }
  change(s, pusat, o, 'Kirim barang', proof)
  change(s, c, o, 'Laporkan gagal antar', { note: 'Kurir kembali' })
  assert.throws(() => change(s, c, o, 'Terima barang'))
  assert.equal(available(s, 0, 0), 98)
  change(s, pusat, o, 'Kirim ulang', { ...proof, tracking: '002' })
  assert.equal(available(s, 0, 0), 98)
  change(s, pusat, o, 'Laporkan gagal antar', { note: 'Rusak' })
  const parcel = { index: '0', qty: '1', reference: 'R1', file: 'demo' }
  change(s, pusat, o, 'Terima kembali', parcel)
  assert.equal(available(s, 0, 0), 99)
  assert.throws(() => change(s, pusat, o, 'Terima kembali', parcel))
  assert.throws(() => change(s, pusat, o, 'Kirim ulang', proof))
  change(s, pusat, o, 'Terima kembali', { ...parcel, reference: 'R2' })
  assert.equal(available(s, 0, 0), 100)
  assert.equal(o.stage, 'Menunggu refund')
  assert.equal(o.received, undefined)
  assert.equal(financials(s, 0).net, 0n)
})

test('PM07 · tanggal kas, serah, retur dan refund terpisah lintas bulan', (t) => {
  const clock = t.mock.method(Date, 'now', () => Date.parse('2026-12-31T15:00:00Z'))
  const { s, pusat, c, o, payment } = deliveredSample()
  change(s, pusat, o, 'Verifikasi transfer', payment)
  clock.mock.mockImplementation(() => Date.parse('2027-01-31T03:00:00Z'))
  change(s, pusat, o, 'Kirim barang', { courier: 'demo', tracking: 'PM07', file: 'foto' })
  change(s, c, o, 'Terima barang')
  clock.mock.mockImplementation(() => Date.parse('2027-02-01T03:00:00Z'))
  change(s, c, o, 'Ajukan retur', { reason: 'Rusak', qty: '1', index: '0', file: 'foto' })
  change(s, pusat, o, 'Setujui retur', { resolution: 'Refund' })
  clock.mock.mockImplementation(() => Date.parse('2027-03-01T03:00:00Z'))
  change(s, pusat, o, 'Selesaikan refund', { note: 'RF-07', file: 'foto' })
  const dec = financials(s, 0, '2026-12'),
    jan = financials(s, 0, '2027-01'),
    feb = financials(s, 0, '2027-02'),
    mar = financials(s, 0, '2027-03')
  assert.equal(dec.net, 0n)
  assert.equal(dec.advance, 215000n)
  assert.equal(dec.cash, 215000n)
  assert.equal(jan.net, 200000n)
  assert.equal(jan.cost, 100000n)
  assert.equal(jan.cash, 0n)
  assert.equal(feb.net, -100000n)
  assert.equal(feb.cost, -50000n)
  assert.equal(feb.cash, 0n)
  assert.equal(mar.cash, -100000n)
  assert.equal(mar.net, 0n)
  for (const p of ['2026-12', '2027-01', '2027-02', '2027-03']) {
    const rows = reportOrders(s, 0, p)
    assert.deepEqual(
      rows.map((x) => x.id),
      [o.id],
    )
    assert.equal(
      rows.reduce((n, x) => n + sale(x, p).net, 0n),
      financials(s, 0, p).net,
    )
  }
})
test('PM07 · serah oleh cabang tidak masuk laporan Pusat', () => {
  const ctx = setup(),
    o = receive(ctx)
  assert.equal(reportOrders(ctx.s, 0, '').length, 0)
  assert.deepEqual(reportOrders(ctx.s, 1, ''), [o])
  assert.equal(financials(ctx.s, 1).net, sale(o).net)
})

test('PM01 · pemeriksaan tetap wajib setelah bukti diminta ulang dan penjual membatalkan', () => {
  const { s, pusat, c, o, payment } = deliveredSample()
  change(s, pusat, o, 'Minta perbaikan', { note: 'Tidak terbaca' })
  change(s, c, o, 'Kirim bukti', { ...payment, file: 'kedua' })
  change(s, pusat, o, 'Minta perbaikan', { note: 'Cek nominal' })
  change(s, pusat, o, 'Batalkan', { note: 'Salah jumlah' })
  assert.equal(o.proofs.length, 2)
  assert.equal(o.cancelRequest.by, pusat.id)
  assert.throws(() => change(s, c, o, 'Kirim bukti', payment))
  assert.throws(() => change(s, pusat, o, 'Dana masuk', { ...payment, reference: ' ' }))
  change(s, pusat, o, 'Dana masuk', { ...payment, amount: '17000' })
  assert.equal(o.refund, 17000n)
  assert.equal(financials(s, 0).cash, 17000n)
  change(s, pusat, o, 'Selesaikan refund', { file: 'foto', note: 'RF' })
  assert.equal(financials(s, 0).cash, 0n)
  assert.throws(() => change(s, pusat, o, 'Selesaikan refund', { file: 'foto', note: 'RF' }))
})
test('PM02 · barang rusak yang kembali tidak menjadi stok tersedia', () => {
  const { s, pusat, c, o, payment } = deliveredSample()
  const bad = s.bad['0:0'] ?? 0
  change(s, pusat, o, 'Verifikasi transfer', payment)
  change(s, pusat, o, 'Kirim barang', { courier: 'Demo', tracking: 'S', file: 'foto' })
  change(s, c, o, 'Laporkan gagal antar', { note: 'Rusak' })
  change(s, pusat, o, 'Terima kembali', {
    condition: 'Karantina',
    file: 'foto',
    reference: 'B1',
    qty: '2',
    index: '0',
  })
  assert.equal(s.bad['0:0'], bad + 2)
  assert.equal(available(s, 0, 0), 98)
  assert.equal(o.refund, o.total)
  assert.equal(o.received, undefined)
})
test('PM03 · kuantitas yang masih salah menghalangi tahan dan bayar pada lapisan transaksi', () => {
  const { s, pusat } = setup()
  pusat.till = { 0: { qty: 1, price: 100000n } }
  pusat.tillInvalid = { 0: '101' }
  assert.throws(() => holdSale(s, pusat), /jumlah/)
  assert.throws(
    () =>
      checkout(s, pusat, {
        pos: true,
        ship: 'Serah langsung',
        address: '',
        code: '',
        method: 'Tunai',
        cash: 100000n,
      }),
    /jumlah/,
  )
  assert.equal(s.orders.length, 0)
  assert.equal(available(s, 0, 0), 100)
})

test('D22 · satu tautan per jenis selama tujuh hari, akses dan penerbitan ulang', () => {
  const ctx = setup(),
    { s, a, k, ind, pusat } = ctx,
    o = receive(ctx)
  const first = o.paid + 12 * 86400000
  const invoice = shareDocument(s, k, o, 'invoice', false, first)
  assert.equal(invoice.deadline, first + documentLifetime)
  assert.equal(shareDocument(s, a, o, 'invoice', false, invoice.deadline - 1).ref, invoice.ref)
  assert.equal(sharedDocument(s, k, invoice.ref, first).order.id, o.id)
  assert.equal(sharedDocument(s, a, invoice.ref, first).kind, 'invoice')
  assert(!sharedDocument(s, ind, invoice.ref, first))
  assert(!sharedDocument(s, pusat, invoice.ref, first))
  const receipt = shareDocument(s, k, o, 'receipt', false, first)
  assert.notEqual(receipt.ref, invoice.ref)
  assert(!sharedDocument(s, a, invoice.ref, invoice.deadline))
  assert.throws(() => shareDocument(s, k, o, 'invoice', false, invoice.deadline))
  assert.throws(() => shareDocument(s, ind, o, 'invoice', true, invoice.deadline))
  const saved = structuredClone(o.paymentRecord)
  s.company = 'Perusahaan baru'
  s.accounts[k.id].bank = 'Rekening baru'
  a.name = 'Nama berubah'
  recordPayment(s, o)
  const next = shareDocument(s, k, o, 'invoice', true, invoice.deadline)
  assert.notEqual(next.ref, invoice.ref)
  assert.equal(next.deadline, invoice.deadline + documentLifetime)
  assert.deepEqual(o.paymentRecord, saved)
  assert(!sharedDocument(s, a, invoice.ref, invoice.deadline + 1))
  assert.equal(sharedDocument(s, a, next.ref, invoice.deadline + 1).kind, 'invoice')
})
test('D22 · batas dokumen pesanan dan POS', () => {
  const { s, pusat, k, a, order } = setup()
  const unpaid = order(a, 1)
  change(s, k, unpaid, 'Terbitkan invoice')
  assert(!canDocument(a, unpaid, 'receipt'))
  assert.throws(() => shareDocument(s, k, unpaid, 'invoice'))
  const pending = order(pusat, 1, { pos: true, method: 'Transfer' })
  assert(!canDocument(pusat, pending, 'receipt'))
  const pos = order(pusat, 1, { pos: true, method: 'Tunai', cash: 100000n })
  assert(canDocument(pusat, pos, 'receipt'))
  assert(!canDocument(k, pos, 'receipt'))
  assert.throws(() => shareDocument(s, pusat, pos, 'invoice'))
  assert.equal(shareDocument(s, pusat, pos, 'receipt').kind, 'receipt')
})

test('D22 · sesi sebelumnya tetap privat dan mengikuti batas akses akun', () => {
  const ctx = setup(),
    o = receive(ctx),
    { s, k, a } = ctx
  delete o.paymentRecord
  recordPayment(s, o)
  assert.equal(o.paymentRecord.id, o.id)
  s.shares = [{ owner: k.id, order: o.id, revision: o.revision, ref: 'lama', deadline: 100 }]
  assert.equal(sharedDocument(s, k, 'lama', 50).kind, 'invoice')
  assert(!sharedDocument(s, a, 'lama', 50))
  assert(!sharedDocument(s, k, 'lama', 100))
  const ref = shareDocument(s, k, o, 'invoice').ref
  assert.notEqual(ref, 'lama')
  a.restrictions = [{ rights: ['orders'], from: '2000-01-01', until: '2100-01-01' }]
  assert(!sharedDocument(s, a, ref))
  assert.throws(() => shareDocument(s, a, o, 'receipt'))
  assert(sharedDocument(s, k, ref))
})

test('D26 · QRIS statis, reservasi, kedaluwarsa dan verifikasi tunggal', async () => {
  const { parseQr, dynamicQr, sample } = await import('../src/qris.ts')
  const { cancelQr } = await import('../src/domain.ts')
  const { s, k, order } = setup()
  const qr = parseQr(sample)
  assert.equal(qr.name, 'ARASS & CO DEMO')
  for (const bad of [
    '',
    'https://example.invalid',
    '0812',
    '00020199',
    sample.slice(0, -1) + 'X',
    dynamicQr(sample, 100000n),
  ])
    assert.throws(() => parseQr(bad))
  k.qris = { ...qr, active: true }
  const before = available(s, 1, 0)
  const o = order(k, 1, { pos: true, method: 'QRIS' })
  assert.equal(available(s, 1, 0), before - 1)
  o.charge.expires = 1
  const confirm = (o) => change(s, k, o, 'Verifikasi transfer', { amount: '100000', reference: 'QRIS-01' })
  assert.throws(() => confirm(o), /kedaluwarsa/)
  cancelQr(s, o)
  assert.equal(available(s, 1, 0), before)
  const paid = order(k, 1, { pos: true, method: 'QRIS' })
  confirm(paid)
  assert.throws(() => confirm(paid))
  assert.equal(stock(s, 1, 0), 9)
  assert.equal(paid.paymentRecord.method, 'QRIS')
})
test('D26 · shift, selisih, pembalikan dan lebar cetak', async () => {
  const { closeShift, voidSale, totals } = await import('../src/domain.ts')
  const { thermalLines, thermalBytes, defaultStyle } = await import('../src/thermal.ts')
  const { s, k, order, pusat } = setup()
  const shift = { id: 1, opening: 50000n, entries: [] }
  k.shifts = [shift]
  const o = order(k, 1, { pos: true, method: 'Tunai', cash: 150000n })
  assert.equal(totals(s, k, shift).expected, 150000n)
  assert.throws(() => voidSale(s, pusat, o, 'Salah input'))
  assert.throws(() => voidSale(s, k, o, 'abc'))
  voidSale(s, k, o, 'Salah input')
  assert.throws(() => voidSale(s, k, o, 'Salah input'))
  assert.equal(stock(s, 1, 0), 10)
  assert.equal(sale(o).net, 0n)
  assert.equal(totals(s, k, shift).expected, 50000n)
  assert.throws(() => closeShift(s, k, 1, 1n, ''))
  closeShift(s, k, 1, 50000n, '')
  assert.equal(shift.report.actual, 50000n)
  o.paymentRecord.lines[0].name = 'Teh'.repeat(40)
  for (const width of [32, 48]) {
    const lines = thermalLines(o, width)
    assert.match(lines[0], /VOID/)
    assert.ok(lines.every((l) => l.length <= width))
    for (const qr of ['raster', 'native', 'none']) {
      const bytes = thermalBytes(o, width, { ...defaultStyle, qr, body: 17 })
      assert.deepEqual([...bytes.slice(-3)], [29, 86, 0])
      if (qr === 'raster') assert.ok(bytes.length > 1000)
    }
  }
})

test('D26 · tagihan reguler dapat kembali ke transfer, tanpa membuat pesanan baru', async () => {
  const { charge, cancelQr } = await import('../src/domain.ts')
  const { parseQr, sample } = await import('../src/qris.ts')
  const { s, k, order, a } = setup()
  k.qris = { ...parseQr(sample), active: true }
  const o = order(a, 1)
  assert.throws(() => charge(s, o))
  change(s, k, o, 'Terbitkan invoice')
  charge(s, o)
  assert.throws(() => change(s, a, o, 'Kirim bukti', { amount: String(o.total), file: 'a' }))
  cancelQr(s, o)
  assert.equal(o.method, 'Transfer')
  assert.equal(o.stage, 'Menunggu pembayaran')
  charge(s, o)
  change(s, k, o, 'Verifikasi transfer', { amount: String(o.total), reference: 'QR02' })
  assert.equal(o.paymentRecord.method, 'QRIS')
  assert.equal(o.stage, 'Lunas')
  assert.equal(s.orders.length, 1)
})

test('D29 · kerangka tiap role hanya memuat tujuan yang diizinkan', () => {
  const s = initial()
  const expected = {
    0: ['home', 'activity', 'action', 'inventory', 'account'],
    1: ['home', 'incoming', 'action', 'inventory', 'account'],
    2: ['home', 'orders', 'action', 'inventory', 'account'],
    3: ['home', 'orders', 'action', 'inventory', 'account'],
    4: ['home', 'orders', 'action', 'inventory', 'account'],
    5: ['home', 'supply', 'action', 'po', 'account'],
    6: ['catalog', 'basket', 'orders', 'account'],
  }
  for (const [role, bottom] of Object.entries(expected)) {
    const a = s.accounts.find((x) => x.role === Number(role))
    const frame = shell(a.role)
    assert.deepEqual(frame.bottom, bottom)
    assert(frame.bottom.length <= 5)
    for (const path of [...bottom, ...frame.pins, ...frame.menu, ...frame.quick.map(([x]) => x)])
      if (path !== 'action') assert(permittedPage(a, path), role + ' ' + path)
    assert.equal(frame.quick.length > 0, bottom.includes('action'))
    assert.equal(new Set(frame.menu).size, frame.menu.length)
  }
  assert.deepEqual(shell(4).quick.at(-1), ['aff', 'Ajukan Afiliasi'])
  assert.deepEqual(shell(2).quick.at(-1), ['newInvite', 'Ajukan calon'])
})
test('D29 · Kembali dari tautan langsung menuju induk, bukan selalu Beranda', () => {
  const up = (role, page, id = 0, tab = null) => parentPath(role, page, id, tab, true)
  assert.equal(up(3, 'detail', 2), 'catalog')
  assert.equal(up(3, 'checkout'), 'basket')
  assert.equal(up(3, 'order', 1115), 'orders')
  assert.equal(up(3, 'proof', 1115), 'order/1115')
  assert.equal(up(1, 'review', 1114), 'order/1114')
  assert.equal(up(2, 'count'), 'inventory')
  assert.equal(up(2, 'inventory', 0, '0'), 'inventory')
  assert.equal(parentPath(2, 'inventory', 0, '0', false), undefined)
  assert.equal(up(4, 'receipt', 9), 'history')
  assert.equal(up(5, 'podetail', 1), 'po')
  assert.equal(up(6, 'addresses'), 'account')
  assert.equal(up(2, 'catalog'), undefined)
  assert.equal(up(0, 'inventory', 0, '4'), 'inventory?tab=1')
  assert.equal(up(0, 'member', 1), 'members?tab=4')
  assert.equal(up(0, 'order', 1), 'orders')
  assert.equal(groupOf(1, 'orders'), 'incoming')
  assert.equal(groupOf(2, 'moves'), 'inventory')
  assert.equal(groupOf(0, 'message'), 'activity')
})
