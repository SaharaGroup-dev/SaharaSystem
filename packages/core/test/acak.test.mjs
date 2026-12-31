import assert from 'node:assert/strict'
import test from 'node:test'
import { initial } from './fixtures.ts'
import { decode, encode } from '../src/codec.ts'
import { execute } from '../src/commands.ts'
import { available, day, key, stock } from '../src/domain.ts'
import { financials } from '../src/finance.ts'
import { ledger, trialBalance } from '../src/journal.ts'
import { expireOrders } from '../src/orders.ts'
import { poDue } from '../src/purchasing.ts'
import { origins, reasons } from '../src/stock.ts'
import { expand, view } from '../src/view.ts'

/**
 * Langkah acak oleh semua peran. Yang diuji bukan satu alur, melainkan janji yang harus tetap benar
 * apa pun urutannya: penolakan selalu berupa pesan, stok tidak minus, jurnal seimbang dan sama dengan laporan.
 * Ulangi satu perjalanan: ACAK=benih,langkah node --test test/acak.test.mjs
 */
const [seed = 1, steps = 300, walks = 5] = (process.env.ACAK ?? '').split(',').filter(Boolean).map(Number)
const file = '/api/v1/berkas/' + 'a'.repeat(32)

function dice(n) {
  let x = n * 2654435761
  const next = () => {
    x = (x + 0x6d2b79f5) | 0
    let t = Math.imul(x ^ (x >>> 15), 1 | x)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (max) => Math.floor(next() * max)
  return { next, int, pick: (list = []) => list[int(list.length)], maybe: (p) => next() < p }
}
const orderActions = [
  'Teruskan ke pusat', 'Setujui pengalihan', 'Ajukan ongkir', 'Setujui ongkir', 'Terbitkan invoice', 'Kirim bukti', 'Minta perbaikan',
  'Verifikasi transfer', 'Kembalikan kelebihan', 'Dana tidak masuk', 'Dana masuk', 'Catat dana terlambat', 'Refund dana terlambat',
  'Laporkan gagal antar', 'Terima kembali', 'Kirim ulang', 'Kirim barang', 'Siap diambil', 'Terima barang', 'Batalkan', 'Ajukan retur',
  'Tolak retur', 'Setujui retur', 'Selesaikan refund', 'Kirim pengganti', 'Terima pengganti', 'Catat serah terima', 'Selesaikan pengiriman',
]
/** Isian yang masuk akal dari keadaan sekarang, sesekali sengaja keliru. */
function moves(s, r) {
  const goods = () => r.pick(s.goods).id,
    qty = () => r.pick([1, 1, 2, 3, 7, 40]),
    money = (n) => (r.maybe(0.75) ? n : r.pick([0n, 1n, n + 1000n, n / 2n])),
    note = () => r.pick(['alasan yang jelas', 'x', '']),
    order = () => r.pick(s.orders),
    po = () => r.pick(s.purchases),
    sale = () => r.pick(s.orders.filter((o) => o.pos)) ?? order()
  return {
    order(action = r.pick(orderActions), o = order()) {
      const
        due = o.total - (o.receipts?.reduce((n, x) => n + x.amount, 0n) ?? 0n)
      return [r.maybe(0.95) ? r.pick([o.buyer, o.seller]) : r.int(7), 'order.act', {
        id: o.id, action,
        data: {
          note: note(), file, amount: String(money(due)), reference: 'REF-' + r.int(40), fee: String(money(18000n)), tracking: 'JNE' + r.int(99),
          courier: 'JNE', index: String(r.int(2)), qty: String(r.pick([1, 1, 2, 5])), reason: r.pick(['Rusak', 'Salah kirim']),
          resolution: r.pick(['Refund', 'Penggantian']), condition: r.pick(['Baik', 'Karantina']), difference: r.pick(['', 'tagih', 'kembalikan']),
          recipient: 'Budi', returnFee: r.pick(['', '5000']),
        },
      }]
    },
    cart: () => [r.pick([1, 2, 3, 4, 6]), 'cart.set', { items: [{ id: goods(), qty: qty() }] }],
    place: () => [r.pick([1, 2, 3, 4, 6]), 'order.place', {
      ship: r.pick(['Kirim', 'Ambil sendiri']), code: r.pick([undefined, undefined, ...s.promos.map((x) => x.code)]), fee: r.pick([s.rate, 0n]), redirect: r.maybe(0.2), save: r.maybe(0.3),
      to: { recipient: 'Budi', phone: '081234567890', address: 'Jl. A 1', district: 'Laweyan', postcode: '57148' },
    }],
    till: () => [r.int(5), 'pos.till', { id: goods(), qty: qty() }],
    sell() {
      const who = r.int(5),
        total = Object.values(s.accounts[who].till).reduce((n, l) => n + l.price * BigInt(l.qty), 0n)
      return [who, 'pos.sell', { key: 'nota-acak-' + String(r.int(1e9)).padStart(10, '0'), method: r.pick(['Tunai', 'Tunai', 'Transfer', 'QRIS']), cash: money(total + 50000n), total }]
    },
    offline() {
      const who = r.int(5), g = r.pick(s.goods), n = qty()
      return [who, 'pos.sell', { key: 'nota-acak-' + String(r.int(1e9)).padStart(10, '0'), method: 'Tunai', cash: 10n ** 9n, total: g.prices[0] * BigInt(n), at: Date.now() - r.int(100) * 1_800_000, lines: [{ id: g.id, qty: n, price: g.prices[0] }] }]
    },
    hold: () => [r.int(5), 'pos.hold', {}],
    take: () => [r.int(5), 'pos.take', { id: r.pick(s.holds)?.id ?? 1, mode: r.pick(['cancel', 'resume', 'swap', 'discard']) }],
    void: () => ((o) => [o.seller, 'pos.void', { id: o.id, reason: note() }])(sale()),
    giveBack: () => ((o) => [o.seller, 'pos.return', { id: o.id, items: [{ index: 0, qty: qty(), damaged: r.maybe(0.3) }], reason: note(), resolution: r.pick(['Refund', 'Tukar']), via: r.pick(['Tunai', 'Transfer']), reference: 'R' + r.int(50) }])(sale()),
    reopen: () => ((o) => [o.seller, 'pos.reopen', { id: o.id, mode: r.pick(['qris', 'cart']) }])(sale()),
    qr: () => ((o) => [r.pick([o.buyer, o.seller]), r.pick(['order.qr', 'order.qr.cancel']), { id: o.id }])(order()),
    voucher: () => ((o) => [o.buyer, 'order.voucher', { id: o.id, amount: BigInt(r.int(60)) * 1000n, revision: o.revision }])(order()),
    shift() {
      const who = r.int(5), open = s.accounts[who].shifts?.find((x) => !x.report)
      return [who, 'shift.act', { mode: open ? r.pick(['Kas masuk', 'Kas keluar', 'Tutup shift']) : 'Buka shift', shift: open?.id, value: BigInt(r.int(500)) * 1000n, note: note() }]
    },
    stockIn: () => [r.int(5), 'stock.in', { product: goods(), origin: r.pick(origins), qty: qty(), cost: BigInt(1 + r.int(900)) * 777n, note: note() }],
    stockOut: () => [r.int(5), 'stock.out', { product: goods(), reason: r.pick(reasons), qty: qty(), note: note() }],
    release: () => [r.int(5), 'stock.release', { product: goods(), qty: qty(), sellable: r.maybe(0.5), note: note() }],
    count() {
      const who = r.int(5), product = goods(), expected = stock(s, who, product)
      return [who, 'stock.count', { lines: [{ product, expected, actual: Math.max(0, expected + r.int(7) - 3), sale: r.maybe(0.3) }], note: 'hitung bulanan' }]
    },
    price() {
      const g = r.pick(s.goods), top = BigInt(200 + r.int(300)) * 1000n
      return [0, 'product.save', { id: g.id, sku: g.sku, name: g.name, unit: g.unit, category: g.category, active: r.maybe(0.95), limit: g.limit, prices: [top, top - 50000n, top - 40000n, top - 30000n, top - 20000n], reason: 'harga baru' }]
    },
    poNew: () => [0, 'po.create', { lines: [...new Set([r.int(s.supply.length), r.int(s.supply.length)])].map((item) => ({ item, qty: qty(), link: goods() })) }],
    poReceive() {
      const p = po()
      return [0, 'po.receive', { id: p.id, lines: (p.lines ?? [{ item: p.item }]).map((l) => ({ item: l.item, good: r.int(8), bad: r.int(3) })), freight: BigInt(r.int(40)) * 1000n, reference: 'SJ-' + r.int(60), note: note(), photo: file }]
    },
    poBill: () => [0, 'po.bill', { id: po().id, number: 'INV-' + r.int(30), date: day(), amount: BigInt(1 + r.int(3000)) * 1000n, file }],
    poBillVoid: () => ((p) => [0, 'po.bill.void', { id: p.id, number: r.pick(p.bills ?? [])?.number ?? 'x', note: note() }])(po()),
    poPay: () => ((p) => [0, 'po.pay', { id: p.id, amount: money(poDue(p) > 0n ? poDue(p) : 1000n), date: day(), reference: 'TRF-' + r.int(60), proof: file, reason: note() }])(po()),
    poRevise: () => ((p) => [0, 'po.revise', { id: p.id, item: r.pick(p.lines ?? [p]).item, qty: qty(), price: BigInt(1 + r.int(300)) * 1000n, note: note() }])(po()),
    poFinish: () => [0, 'po.finish', { id: po().id, act: r.pick(['Terima refund', 'Tutup sisa']), note: note() }],
    offer: () => [5, 'offer.create', { item: r.int(s.supply.length), qty: qty() }],
    offerAnswer: () => [0, r.pick(['offer.accept', 'offer.reject']), { id: r.pick(s.offers)?.id ?? 1, link: goods() }],
    expense: () => [r.int(6), 'expense.add', { note: note(), amount: BigInt(r.int(90)) * 1000n, from: r.pick(['Kas', 'Bank']) }],
    expenseVoid: () => ((x) => [x?.owner ?? 0, 'expense.void', { time: x?.time ?? 1, note: note() }])(r.pick(s.expenses)),
    close: () => [r.int(2), 'book.close', { month: day(new Date(Date.now() - r.int(3) * 2.6e9)).slice(0, 7) }],
    pack: () => [r.int(2), 'pack.offer', { title: 'Paket', to: [r.pick([1, 2, 3, 4])], items: [{ id: goods(), qty: qty() }] }],
    packAnswer: () => ((x) => [x?.to ?? 3, 'pack.answer', { id: x?.id ?? 1, accept: r.maybe(0.7) }])(r.pick(s.packs)),
    active: () => [0, 'account.active', { ids: [1 + r.int(6)], active: r.maybe(0.8), note: note() }],
    archive: () => [0, 'account.archive', { id: 1 + r.int(6), archived: r.maybe(0.2), note: note() }],
    ask: () => [r.pick([2, 3, 4]), 'request.create', { kind: r.pick(['Afiliasi', 'Perpindahan']), branch: 'Solo' }],
    answer: () => [0, r.pick(['request.approve', 'request.reject']), { id: r.pick(s.requests)?.id ?? 1, note: note(), leader: r.pick([undefined, 1, 2]), email: 'baru' + r.int(1e6) + '@toko.co.id' }],
    chat: () => [r.int(5), 'chat.send', { to: 1 + r.int(4), text: r.pick(['halo', '']), order: r.maybe(0.3) ? order().id : undefined }],
    share: () => ((o) => [r.pick([o.buyer, o.seller]), 'document.share', { order: o.id, revision: o.revision, kind: r.pick(['invoice', 'receipt']), renew: r.maybe(0.3) }])(order()),
    bank: () => [r.int(5), 'profile.bank', { name: 'BCA', number: '12345678' + r.int(99), owner: 'A', reason: 'ganti bank' }],
  }
}
function promises(s) {
  for (const a of s.accounts)
    if (a.role < 5)
      for (const g of s.goods) {
        const n = stock(s, a.id, g.id)
        assert.ok(Number.isSafeInteger(n) && n >= 0, 'stok ' + n + ' akun ' + a.id + ' produk ' + g.id)
        assert.ok(available(s, a.id, g.id) >= 0, 'stok tersedia minus, akun ' + a.id + ' produk ' + g.id)
        assert.ok((s.bad[key(a.id, g.id)] ?? 0) >= 0, 'karantina minus')
        assert.ok((s.costs[key(a.id, g.id)] ?? 0n) >= 0n && (s.badValue?.[key(a.id, g.id)] ?? 0n) >= 0n, 'nilai minus')
      }
  for (const o of s.orders) assert.ok(o.total >= 0n, 'total minus #' + o.id)
  for (const a of s.accounts.filter((x) => x.role <= 1)) {
    const book = ledger(s, a.id)
    for (const x of book) assert.equal(x.legs.reduce((n, [, v]) => n + v, 0n), 0n, 'jurnal timpang: ' + x.title)
    const { rows, balanced } = trialBalance(book)
    assert.ok(balanced, 'neraca saldo timpang')
    const of = (id) => rows.find((x) => x.id === id)?.closing ?? 0n,
      f = financials(s, a.id)
    assert.equal(-of('penjualan') - of('returJual'), f.net, 'penjualan neto akun ' + a.id)
    assert.equal(of('hpp'), f.cost, 'HPP akun ' + a.id)
    assert.equal(-of('ongkir'), f.freight, 'ongkir akun ' + a.id)
    assert.equal(of('beban'), f.expenses, 'biaya akun ' + a.id)
    assert.equal(-of('mukaJual'), f.advance, 'uang muka akun ' + a.id)
    assert.equal(of('persediaan'), s.goods.reduce((n, g) => n + (s.costs[key(a.id, g.id)] ?? 0n) * BigInt(stock(s, a.id, g.id)), 0n), 'persediaan akun ' + a.id)
    assert.equal(of('karantina'), s.goods.reduce((n, g) => n + (s.badValue?.[key(a.id, g.id)] ?? 0n), 0n), 'karantina akun ' + a.id)
  }
}

for (let walk = seed; walk < seed + walks; walk++)
  test('D34 · ' + steps + ' langkah acak, perjalanan ' + walk, (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-10T09:00:00+07:00') })
    const r = dice(walk),
      done = {},
      trail = []
    let s = initial()
    promises(s)
    for (let i = 0; i < steps; i++) {
      t.mock.timers.tick(r.pick([1000, 60_000, 3_600_000, 9 * 3_600_000]))
      expireOrders(s)
      const all = moves(s, r),
        kind = r.maybe(0.35) ? 'order' : r.pick(Object.keys(all))
      // Seperti di server: perintah yang ditolak tidak meninggalkan bekas.
      const saved = structuredClone(s)
      let last = kind
      // Untuk pesanan, coba beberapa tindakan sampai ada yang sah di tahapnya, supaya retur dan refund ikut tercapai.
      for (let tries = kind === 'order' ? 12 : 1; tries; tries--) {
        let who, name, input
        try {
          ;[who, name, input] = kind === 'order' ? moves(s, r).order() : all[kind]()
          // Batal mengakhiri pesanan, jadi dibuat jarang supaya tahap sesudahnya sempat dijalani.
          if (input.action === 'Batalkan' && r.maybe(0.85)) continue
          execute(s, who, name, input)
          last = name === 'order.act' ? input.action : name
          done[last] = (done[last] ?? 0) + 1
          trail.push(i + ' ' + who + ' ' + last + ' ' + encode(input).slice(0, 200))
          break
        } catch (e) {
          if (e?.name !== 'Error') throw new Error(`Langkah ${i}, ${kind} ${name} oleh ${who} rusak: ${e.stack}\n${trail.slice(-6).join('\n')}`, { cause: e })
          s = structuredClone(saved)
        }
      }
      try {
        promises(s)
        if (i % 25 === 0) {
          for (const a of s.accounts) if (a.active && !a.archived) expand(decode(encode(view(s, a))))
          // Server memuat ulang data dari database, jadi rujukan yang tersisa di memori tidak boleh berpengaruh.
          s = decode(encode(s))
        }
      } catch (e) {
        throw new Error(`Langkah ${i} setelah ${last}: ${e.message}\n${trail.slice(-8).join('\n')}`, { cause: e })
      }
    }
    if (process.env.ACAK) console.log(done)
    assert.ok(Object.keys(done).length > 20, 'Terlalu sedikit jenis tindakan yang berhasil')
  })
