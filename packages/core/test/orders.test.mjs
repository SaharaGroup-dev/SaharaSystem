import assert from 'node:assert/strict'
import test from 'node:test'
import { initial } from './fixtures.ts'
import { available, change, checkout, charge, day, key, outstanding, price } from '../src/domain.ts'
import { cashIn, financials } from '../src/finance.ts'
import { parseQr } from '../src/qris.ts'
import { sample } from './qris-sample.ts'
import {
  expireOrders,
  nextStep,
  promoOptions,
  reorder,
  saveAddress,
  setPayHours,
  timeline,
} from '../src/orders.ts'

const hour = 3600000
/** Agen Independen (4) belanja dua Herbal Cleanser ke Pusat. Harga role 4 dari data contoh. */
function shop(ship = 'Ambil sendiri', product = 1) {
  const s = initial(),
    pusat = s.accounts[0],
    a = s.accounts[4]
  // Pesanan contoh dikeluarkan supaya angka kas hanya berasal dari pesanan yang diuji.
  s.orders = []
  a.cart = { [product]: { qty: 2, price: price(s.goods[product], 4) } }
  const o = checkout(s, a, {
    pos: false,
    ship,
    address: 'Jalan Contoh',
    code: '',
    method: 'Transfer',
    cash: 0n,
    acceptedFee: s.rate,
    region: Object.keys(s.zoneRates ?? {})[0],
  })
  if (o.stage === 'Perlu tarif') {
    change(s, pusat, o, 'Ajukan ongkir', { fee: '10000' })
    change(s, a, o, 'Setujui ongkir', { proposal: String(o.proposal.at) })
  }
  change(s, pusat, o, 'Terbitkan invoice')
  return { s, pusat, a, o }
}
const proof = (o, amount = outstanding(o)) => ({ file: 'foto', amount: String(amount) })
function pay({ s, pusat, a, o }) {
  change(s, a, o, 'Kirim bukti', proof(o))
  change(s, pusat, o, 'Verifikasi transfer', { amount: String(o.total), reference: 'LUNAS' })
}

test('D29 72 jam · pesanan tanpa pembayaran batal, stok lepas, dan kedua pihak diberi tahu', () => {
  const { s, a, o } = shop(),
    free = available(s, 0, 1)
  assert.equal(o.payBy, o.issued + 72 * hour)
  assert.deepEqual(expireOrders(s, o.payBy - 1), [])
  assert.equal(o.stage, 'Menunggu pembayaran')
  const mail = s.messages.length
  assert.deepEqual(expireOrders(s, o.payBy), [o.id])
  assert.equal(o.stage, 'Batal')
  assert.equal(available(s, 0, 1), free + 2)
  assert.equal(s.messages.length, mail + 1)
  assert.deepEqual([...s.messages[0].to].sort(), [0, a.id])
  assert.match(s.messages[0].text, /72 jam/)
  // Pemeriksaan kedua tidak membatalkan atau memberi tahu lagi.
  assert.deepEqual(expireOrders(s, o.payBy + hour), [])
  assert.equal(s.messages.length, mail + 1)
})

test('D29 72 jam · bukti, QRIS berjalan, dan dana sebagian tidak dibatalkan otomatis', () => {
  const sent = shop()
  change(sent.s, sent.a, sent.o, 'Kirim bukti', proof(sent.o))
  assert.deepEqual(expireOrders(sent.s, sent.o.payBy + hour), [])
  change(sent.s, sent.pusat, sent.o, 'Minta perbaikan', { note: 'Buram' })
  assert.deepEqual(expireOrders(sent.s, sent.o.payBy + hour), [])

  const qr = shop()
  qr.pusat.qris = { ...parseQr(sample), active: true }
  charge(qr.s, qr.o)
  assert.deepEqual(expireOrders(qr.s, qr.o.payBy + hour), [])
  assert.equal(qr.o.stage, 'Verifikasi')
})

test('D29 72 jam · lama batas diatur Admin dan tidak mengubah janji pada invoice lama', () => {
  const { s, pusat, a, o } = shop(),
    promised = o.payBy
  assert.throws(() => setPayHours(s, a, 96))
  assert.throws(() => setPayHours(s, pusat, 12))
  assert.throws(() => setPayHours(s, pusat, 400))
  setPayHours(s, pusat, 96)
  assert.equal(o.payBy, promised)
  a.cart = { 1: { qty: 1, price: price(s.goods[1], 4) } }
  const later = checkout(s, a, {
    pos: false,
    ship: 'Ambil sendiri',
    address: '',
    code: '',
    method: 'Transfer',
    cash: 0n,
  })
  change(s, pusat, later, 'Terbitkan invoice')
  assert.equal(later.payBy, later.issued + 96 * hour)
})

test('D29 selisih bayar · kurang bayar dicatat lalu sisanya ditagih', () => {
  const ctx = shop(),
    { s, pusat, a, o } = ctx,
    total = o.total
  change(s, a, o, 'Kirim bukti', proof(o, total - 10000n))
  const short = { amount: String(total - 10000n), reference: 'M1' }
  assert.throws(() => change(s, pusat, o, 'Verifikasi transfer', short), /[Kk]urang/)
  change(s, pusat, o, 'Verifikasi transfer', { ...short, difference: 'tagih' })
  assert.equal(o.stage, 'Menunggu pembayaran')
  assert.equal(o.paid, undefined)
  assert.equal(outstanding(o), 10000n)
  assert.equal(financials(s, 0).cash, total - 10000n)
  assert.equal(financials(s, 0).advance, total - 10000n)
  // Dana sudah masuk, jadi tidak ada pembatalan otomatis.
  assert.deepEqual(expireOrders(s, o.payBy + hour), [])
  change(s, a, o, 'Kirim bukti', proof(o))
  assert.throws(() =>
    change(s, pusat, o, 'Verifikasi transfer', { amount: '10000', reference: 'M1' }),
  )
  change(s, pusat, o, 'Verifikasi transfer', { amount: '10000', reference: 'M2' })
  assert.equal(o.stage, 'Lunas')
  assert.equal(outstanding(o), 0n)
  assert.equal(financials(s, 0).cash, total)
  assert.equal(financials(s, 0).advance, total)
  assert.equal(o.paymentRecord.total, total)
})

test('D29 selisih bayar · kas mengikuti tanggal setiap dana masuk', () => {
  const { s, pusat, a, o } = shop()
  change(s, a, o, 'Kirim bukti', proof(o, 50000n))
  change(s, pusat, o, 'Verifikasi transfer', { amount: '50000', reference: 'M1', difference: 'tagih' })
  o.payments[0].at -= 40 * 24 * hour
  const before = day(o.payments[0].at).slice(0, 7),
    now = day().slice(0, 7)
  assert.equal(cashIn(o, before), 50000n)
  assert.equal(cashIn(o, now), 0n)
})

test('D29 selisih bayar · lebih bayar melunasi dan kelebihannya dikembalikan', () => {
  const { s, pusat, a, o } = shop(),
    total = o.total
  change(s, a, o, 'Kirim bukti', proof(o, total + 25000n))
  const over = { amount: String(total + 25000n), reference: 'M1' }
  assert.throws(() => change(s, pusat, o, 'Verifikasi transfer', over), /[Ll]ebih/)
  change(s, pusat, o, 'Verifikasi transfer', { ...over, difference: 'kembalikan' })
  assert.equal(o.stage, 'Lunas')
  assert.equal(o.overpaid.amount, 25000n)
  assert.equal(financials(s, 0).cash, total + 25000n)
  assert.equal(financials(s, 0).advance, total)
  // Barang tetap berjalan sementara kelebihan belum dikembalikan.
  change(s, pusat, o, 'Siap diambil')
  assert.throws(() => change(s, pusat, o, 'Kembalikan kelebihan', { note: 'RF' }))
  change(s, pusat, o, 'Kembalikan kelebihan', { note: 'RF', file: 'foto' })
  assert.equal(financials(s, 0).cash, total)
  assert.throws(() => change(s, pusat, o, 'Kembalikan kelebihan', { note: 'RF2', file: 'foto' }))
})

test('D29 selisih bayar · batal setelah kurang bayar mengembalikan dana yang sudah masuk', () => {
  for (const extra of [0n, 7000n]) {
    const { s, pusat, a, o } = shop()
    change(s, a, o, 'Kirim bukti', proof(o, 30000n))
    change(s, pusat, o, 'Verifikasi transfer', { amount: '30000', reference: 'M1', difference: 'tagih' })
    change(s, a, o, 'Batalkan', { note: 'Tidak jadi' })
    // Bukti pernah dikirim, jadi mutasi tetap diperiksa dulu.
    assert.equal(o.stage, 'Verifikasi')
    if (extra) change(s, pusat, o, 'Dana masuk', { amount: String(extra), reference: 'M2' })
    else change(s, pusat, o, 'Dana tidak masuk', { note: 'Tidak ada tambahan' })
    assert.equal(o.stage, 'Menunggu refund')
    assert.equal(o.refund, 30000n + extra)
    assert.equal(financials(s, 0).cash, 30000n + extra)
    assert.equal(financials(s, 0).net, 0n)
    change(s, pusat, o, 'Selesaikan refund', { note: 'RF', file: 'foto' })
    assert.equal(financials(s, 0).cash, 0n)
    assert.equal(financials(s, 0).advance, 0n)
  }
})

test('D29 penyelesaian · siap diambil dapat dibatalkan dengan refund', () => {
  const ctx = shop(),
    { s, pusat, a, o } = ctx,
    free = available(s, 0, 1)
  pay(ctx)
  change(s, pusat, o, 'Siap diambil')
  change(s, a, o, 'Batalkan', { note: 'Tidak sempat mengambil' })
  assert.equal(o.stage, 'Menunggu refund')
  assert.equal(o.refund, o.total)
  assert.equal(available(s, 0, 1), free + 2)
})

test('D29 penyelesaian · serah di tempat dicatat penjual dengan nama penerima', () => {
  const ctx = shop(),
    { s, pusat, a, o } = ctx
  pay(ctx)
  change(s, pusat, o, 'Siap diambil')
  const before = s.stock[key(4, 1)] ?? 0
  assert.throws(() => change(s, pusat, o, 'Catat serah terima', { recipient: '', file: 'foto' }))
  assert.throws(() => change(s, a, o, 'Catat serah terima', { recipient: 'Wulan', file: 'foto' }))
  change(s, pusat, o, 'Catat serah terima', { recipient: 'Wulan', file: 'foto' })
  assert.equal(o.stage, 'Selesai')
  assert.equal(o.pickupBy, 'Wulan')
  assert.equal(s.stock[key(4, 1)], before + 2)
})

test('D29 penyelesaian · kiriman yang tidak dikonfirmasi baru bisa ditutup setelah tujuh hari', () => {
  const ctx = shop('Kirim'),
    { s, pusat, a, o } = ctx
  pay(ctx)
  change(s, pusat, o, 'Kirim barang', { courier: 'JNE', tracking: 'R1', file: 'foto' })
  const close = { note: 'Diterima satpam', file: 'foto' }
  assert.throws(() => change(s, pusat, o, 'Selesaikan pengiriman', close), /tujuh hari|7 hari/)
  o.shipments[0].at -= 7 * 24 * hour
  assert.throws(() => change(s, a, o, 'Selesaikan pengiriman', close))
  assert.throws(() => change(s, pusat, o, 'Selesaikan pengiriman', { note: 'tanpa bukti' }))
  change(s, pusat, o, 'Selesaikan pengiriman', close)
  assert.equal(o.stage, 'Selesai')
  assert.equal(o.closedBySeller.proof, 'foto')
})

test('D29 status · setiap status menyebut siapa yang bertindak bagi setiap pembaca', () => {
  const { s, pusat, a, o } = shop()
  assert.match(nextStep(s, o, a.id).text, /Bayar/)
  assert.equal(nextStep(s, o, a.id).mine, true)
  assert.equal(nextStep(s, o, 0).mine, false)
  assert.match(nextStep(s, o, 0).text, new RegExp(a.name))
  assert.equal(nextStep(s, o, a.id).until, o.payBy)
  // Pesanan cabang yang dibuka Pusat tetap menunjuk cabangnya.
  const branch = { ...o, seller: 1, stage: 'Tinjau pesanan' }
  const seen = nextStep(s, branch, 0)
  assert.equal(seen.mine, false)
  assert.match(seen.text, new RegExp(s.accounts[1].name))
  for (const stage of [
    'Perlu tarif', 'Tinjau pesanan', 'Persetujuan cabang', 'Persetujuan pusat', 'Konfirmasi ongkir',
    'Menunggu pembayaran', 'Verifikasi', 'Lunas', 'Dikirim', 'Gagal antar', 'Siap diambil', 'Selesai',
    'Batal', 'Retur diajukan', 'Menunggu refund', 'Penggantian', 'Pengganti dikirim', 'Refund selesai',
  ])
    for (const who of [0, a.id]) assert(nextStep(s, { ...o, stage }, who).text.length > 10, stage)
  const steps = timeline(o)
  assert.deepEqual(steps.map((x) => x.state), ['done', 'done', 'now', 'next', 'next'])
  assert(pusat)
})

test('D29 belanja · pesan lagi memakai harga terbaru dan melewati produk yang ditarik', () => {
  const { s, a, o } = shop()
  s.goods[1].prices = s.goods[1].prices.map((x) => x + 1000n)
  o.lines.push({ ...o.lines[0], product: 2, name: s.goods[2].name, qty: 1 })
  s.goods[2].active = false
  a.cart = {}
  assert.deepEqual(reorder(s, a, o), [s.goods[2].name])
  assert.deepEqual(a.cart[1], { qty: 2, price: price(s.goods[1], 4) })
  assert.equal(a.cart[2], undefined)
  // Menambah ke keranjang yang sudah terisi, bukan menggantinya.
  reorder(s, a, o)
  assert.equal(a.cart[1].qty, 4)
  assert.throws(() => reorder(s, s.accounts[1], o))
})

test('D29 checkout · promo menyebut hemat atau syarat yang kurang', () => {
  const s = initial(),
    a = s.accounts[4]
  const promo = s.promos[0]
  promo.role = 4
  a.cart = { 1: { qty: 1, price: price(s.goods[1], 4) } }
  promo.min = 1_000_000n
  const low = promoOptions(s, a).find((x) => x.code === promo.code)
  assert.equal(low.saving, 0n)
  assert.match(low.reason, /lagi/)
  promo.min = 0n
  promo.pct = 1
  const ok = promoOptions(s, a).find((x) => x.code === promo.code)
  assert.equal(ok.reason, '')
  assert(ok.saving > 0n)
})

test('D29 checkout · alamat tersimpan utuh, tidak berganda, dan paling banyak lima', () => {
  const s = initial(),
    a = s.accounts[6]
  const home = {
    recipient: 'Sinta', phone: '081234567890', address: 'Jalan Melati 4', district: 'Solo, Laweyan',
    region: 'Lainnya', postcode: '57141', extra: '',
  }
  saveAddress(a, home)
  saveAddress(a, { ...home, recipient: 'Sinta Dewi' })
  assert.equal(a.addresses.length, 1)
  assert.equal(a.addresses[0].recipient, 'Sinta Dewi')
  for (let i = 0; i < 6; i++) saveAddress(a, { ...home, address: 'Jalan ' + i })
  assert.equal(a.addresses.length, 5)
  assert.equal(a.addresses[0].address, 'Jalan 5')
})
