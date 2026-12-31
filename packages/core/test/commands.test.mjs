import assert from 'node:assert/strict'
import test from 'node:test'
import { initial } from './fixtures.ts'
import { commands, execute } from '../src/commands.ts'
import { decode, encode } from '../src/codec.ts'

const phone = (x) => ({ recipient: 'Budi', phone: '081234567890', address: 'Jl. Mawar 1', district: 'Laweyan', postcode: '57148', ...x })

test('D33 · masukan asing, salah jenis, atau perintah tak dikenal ditolak', () => {
  const s = initial()
  assert.throws(() => execute(s, 0, 'tidak.ada', {}), /tidak dikenal/)
  assert.throws(() => execute(s, 0, 'constructor', {}), /tidak dikenal/)
  assert.throws(() => execute(s, 4, 'cart.set', { items: [{ id: 0, qty: 1, price: 1n }] }), /price tidak dikenal/)
  assert.throws(() => execute(s, 4, 'cart.set', { items: [{ id: 0, qty: 1.5 }] }), /tidak valid/)
  assert.throws(() => execute(s, 4, 'cart.set', { items: 'x' }), /tidak valid/)
  assert.throws(() => execute(s, 4, 'cart.set', null), /tidak valid/)
  assert.throws(() => execute(s, 5, 'supply.save', { sku: 'A', name: 'A', unit: 'botol', price: 1n, photo: 'data:image/png;base64,AA' }), /Unggah ulang/)
})

test('D33 · harga keranjang selalu dari server', () => {
  const s = initial()
  execute(s, 4, 'cart.set', { items: [{ id: 0, qty: 2 }] })
  assert.equal(s.accounts[4].cart[0].price, s.goods[0].prices[4])
  execute(s, 4, 'cart.set', { items: [{ id: 0, qty: 0 }] })
  assert.equal(s.accounts[4].cart[0], undefined)
})

/** Perintah milik Admin Pusat dengan masukan yang bentuknya sah, dicoba oleh setiap role lain. */
const central = {
  'account.active': { ids: [3], active: false, note: 'alasan panjang' },
  'account.resend': { ids: [3] },
  'account.import': { rows: [['A', 'B', 'C', 'D', 'E', 'F']], file: 'x.xlsx' },
  'account.archive': { id: 3, archived: true, note: 'alasan panjang' },
  'account.monitor': { id: 3, leader: 0, note: 'alasan panjang' },
  'account.link': { id: 3 },
  'account.restrict': { id: 3, reason: 'x', from: '2027-01-01', until: '2027-02-01', rights: ['login'] },
  'account.unrestrict': { id: 3, restriction: 1 },
  'account.placement': { id: 3, epoch: 0, role: 3, title: 'x', impact: 'x', reason: 'x' },
  'branch.create': { branch: 'Cabang Baru', name: 'Kepala', phone: '081299990000', email: 'a@b.co', address: 'Jl. A' },
  'branch.toggle': { id: 1, active: false, note: 'alasan' },
  'branch.appoint': { former: 1, head: 2, note: 'alasan' },
  'settings.save': { name: 'X', contact: '', evidence: true, tariff: 'Tarif tetap', rate: 1n, payHours: 72 },
  'settings.zone.remove': { zone: 'Solo' },
  'request.approve': { id: 1 },
  'request.reject': { id: 1, note: 'x' },
  'promo.create': { code: 'A', role: 4, pct: 10, min: 0n, cap: 0n, quota: 1, start: '2027-01-01', end: '2027-02-01' },
  'promo.stop': { code: 'A' },
  'product.save': { sku: 'Z', name: 'Z', unit: 'pcs', active: true, limit: 1, prices: [5n, 4n, 3n, 2n, 1n] },
  'supplier.create': { name: 'A', email: 'a@b.co', address: 'x', bank: 'x' },
  'supplier.phone': { id: 5 },
  'offer.accept': { id: 1 },
  'offer.reject': { id: 1 },
  'po.create': { lines: [{ item: 0, qty: 1 }] },
  'po.receive': { id: 1, lines: [{ item: 0, good: 1, bad: 0 }], freight: 0n, reference: 'x' },
  'po.bill': { id: 1, number: 'x', date: '2027-01-01', amount: 1n },
  'po.bill.void': { id: 1, number: 'x', note: 'alasan panjang' },
  'po.pay': { id: 1, amount: 1n, date: '2027-01-01', reference: 'x' },
  'po.finish': { id: 1, act: 'Tutup sisa', note: 'x' },
  'po.review': { id: 1, reason: 'x', note: 'x' },
  'po.letter': { id: 1, version: 0 },
  'chat.broadcast': { to: [3], title: 'x', text: 'x', popup: false },
}
test('D33 · perintah Admin Pusat ditolak untuk semua role lain tanpa mengubah data', () => {
  const s = initial()
  // Nomor contoh harus benar-benar ada supaya yang menolak adalah penjaga akses, bukan data kosong.
  const ids = { request: s.requests[0]?.id, offer: s.offers[0]?.id, po: s.purchases[0]?.id }
  const before = encode(s)
  for (const [name, input] of Object.entries(central)) {
    const target = ids[name.split('.')[0]]
    const data = 'id' in input && target !== undefined ? { ...input, id: target } : input
    for (const actor of [1, 2, 3, 4, 5, 6])
      assert.throws(() => execute(s, actor, name, data), (e) => !/tidak ditemukan|TypeError/.test(e.message + e.name), name + ' oleh ' + actor)
    assert.equal(encode(s), before, name + ' mengubah data walau ditolak')
  }
})

test('D33 · akun nonaktif, diarsipkan, atau diblokir masuk tidak bisa menjalankan apa pun', () => {
  const s = initial(),
    a = s.accounts[4]
  a.active = false
  assert.throws(() => execute(s, 4, 'profile.hide', { hide: true }), /ditolak/)
  a.active = true
  a.restrictions = [{ id: 1, reason: 'x', from: '2000-01-01', until: '2999-01-01', rights: ['login'] }]
  assert.throws(() => execute(s, 4, 'profile.hide', { hide: true }), /ditolak/)
  assert.throws(() => execute(s, 999, 'profile.hide', { hide: true }), /ditolak/)
})

test('D33 · pesanan orang lain tidak bisa diubah', () => {
  const s = initial()
  execute(s, 4, 'cart.set', { items: [{ id: 1, qty: 1 }] })
  const id = execute(s, 4, 'order.place', { ship: 'Kirim', fee: s.rate, redirect: false, save: true, region: Object.keys(s.zoneRates ?? {})[0], to: phone() })
  const before = encode(s.orders)
  for (const actor of [3, 5, 6])
    for (const [name, data] of [
      ['order.act', { id, action: 'Batalkan', data: { reason: 'x' } }],
      ['order.act', { id, action: 'Terbitkan invoice', data: {} }],
      ['order.act', { id, action: 'Verifikasi transfer', data: { amount: '1', reference: 'x' } }],
      ['order.qr', { id }],
      ['document.share', { order: id, revision: 1, kind: 'invoice', renew: false }],
    ])
      assert.throws(() => execute(s, actor, name, data), name + ' oleh ' + actor)
  assert.equal(encode(s.orders), before)
})

test('D33 · nota dengan nomor yang sama hanya tercatat sekali, termasuk nota offline', () => {
  const s = initial(),
    a = s.accounts[1]
  a.till = {}
  const count = s.orders.length,
    unit = s.goods[1].prices[0]
  const sale = { key: 'offline-0000-0000-0001', method: 'Tunai', cash: unit, total: unit, at: Date.now(), lines: [{ id: 1, qty: 1, price: unit }] }
  const first = execute(s, 1, 'pos.sell', sale)
  assert.equal(execute(s, 1, 'pos.sell', sale), first)
  assert.equal(s.orders.length, count + 1)
  assert.throws(() => execute(s, 1, 'pos.sell', { ...sale, total: 1n }), /sudah dipakai/)
  assert.throws(() => execute(s, 1, 'pos.sell', { ...sale, key: 'offline-0000-0000-0002', lines: [{ id: 1, qty: 1, price: 1n }], total: 1n, cash: 1n }))
})

test('D33 · cabang pertama bisa dibuat dari data kosong lalu menerima agen', () => {
  const s = initial(),
    before = s.accounts.length
  const id = execute(s, 0, 'branch.create', { branch: 'Kota Baru', name: 'Kepala Baru', phone: '081299990000', email: 'Kepala@Toko.co.id', address: 'Jl. A' })
  assert.equal(id, before)
  assert.deepEqual([s.accounts[id].role, s.accounts[id].branch, s.accounts[id].verified, s.accounts[id].link.kind], [1, 'Kota Baru', false, 'Aktivasi'])
  assert.throws(() => execute(s, 0, 'branch.create', { branch: 'kota baru', name: 'X', phone: '081299990001', email: 'b@toko.co.id', address: 'x' }), /sudah dipakai/)
})

test('D33 · State utuh setelah dikirim dan dibaca kembali', () => {
  const s = initial()
  assert.equal(encode(decode(encode(s))), encode(s))
  assert(Object.keys(commands).length > 60)
})
