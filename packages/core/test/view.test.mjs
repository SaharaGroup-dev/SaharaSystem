import assert from 'node:assert/strict'
import test from 'node:test'
import { initial } from './fixtures.ts'
import { available, basket, canMonitor, checkout, price, stock } from '../src/domain.ts'
import { decode, encode } from '../src/codec.ts'
import { execute } from '../src/commands.ts'
import { branchNames } from '../src/catalog.ts'
import { expand, storefront, view } from '../src/view.ts'
import { ledger } from '../src/journal.ts'
import { trend } from '../src/finance.ts'

/** Data dengan tanda pengenal rahasia di tempat yang tidak boleh sampai ke akun lain. */
function world() {
  const s = initial()
  for (const x of s.accounts) {
    x.bank = 'BANK-' + x.id + '-RAHASIA'
    x.email = 'email' + x.id + '@rahasia.test'
    x.addresses = [{ recipient: 'ALAMAT-' + x.id + '-RAHASIA', phone: '', address: '', district: '', region: '', postcode: '', extra: '' }]
  }
  for (const g of s.goods) for (const x of s.accounts) s.costs[x.id + ':' + g.id] = 12345n + BigInt(x.id)
  const buy = (id) => {
    const a = s.accounts[id]
    a.cart = { 1: { qty: 2, price: price(s.goods[1], a.role) } }
    return checkout(s, a, { pos: false, ship: a.role === 6 ? 'Kirim' : 'Ambil sendiri', region: Object.keys(s.zoneRates ?? {})[0], acceptedFee: s.rate, address: 'TUJUAN-' + id, code: '', method: 'Transfer', cash: 0n })
  }
  for (const id of [1, 2, 3, 4, 6]) buy(id).lines[0].cost = 777777n
  return s
}
const wire = (s, id) => encode(view(s, s.accounts[id]))

test('D33 · setiap akun hanya menerima pesanan, rekening, email, dan alamatnya sendiri', () => {
  const s = world()
  for (const id of [1, 2, 3, 4, 5, 6]) {
    const a = s.accounts[id],
      v = view(s, a),
      text = wire(s, id)
    for (const x of s.accounts)
      if (x.id !== id) {
        assert(!text.includes('email' + x.id + '@rahasia'), id + ' melihat email ' + x.id)
        assert(!text.includes('ALAMAT-' + x.id + '-'), id + ' melihat alamat ' + x.id)
        const store = id === 5 ? 0 : [2, 3].includes(a.role) ? 1 : 0
        if (![0, store].includes(x.id)) assert(!text.includes('BANK-' + x.id + '-'), id + ' melihat rekening ' + x.id)
      }
    for (const o of v.orders)
      if (o.buyer !== id && o.seller !== id) {
        assert.equal(a.role, 2)
        assert(canMonitor(a, s.accounts[o.buyer]))
        assert.equal(o.total, 0n)
        assert(o.lines.every((l) => !l.price && !l.standard && !l.cost))
        assert(!encode(o).includes('TUJUAN'))
      }
    assert.equal(v.audit.length, 0)
    assert(!Object.keys(v.costs).some((k) => !k.startsWith(id + ':')))
    if (id !== 1) assert(!text.includes('777777'), id + ' melihat HPP penjual')
    if (id !== 5) assert(!v.supply.length && !v.purchases.length)
  }
})

test('D33 · harga tingkat lain tidak dikirim', () => {
  const s = world()
  assert.deepEqual(view(s, s.accounts[6]).goods[0].prices.map(Boolean), [true, false, false, false, false])
  assert.deepEqual(view(s, s.accounts[4]).goods[0].prices.map(Boolean), [true, false, false, false, true])
  assert.deepEqual(view(s, s.accounts[3]).goods[0].prices.map(Boolean), [true, false, false, true, false])
  assert(view(s, s.accounts[5]).goods.every((g) => g.prices.every((p) => !p)))
  const guest = encode(storefront(s))
  for (const secret of ['RAHASIA', 'rahasia', 'history', 'prices', '12345', 'TUJUAN']) assert(!guest.includes(secret), secret)
})

test('D33 · angka di layar sama dengan perhitungan server', () => {
  const s = world()
  for (const id of [1, 2, 3, 4, 6]) {
    const a = s.accounts[id],
      v = expand(decode(wire(s, id))),
      store = [2, 3].includes(a.role) ? 1 : 0
    for (const g of s.goods) {
      assert.equal(available(v, store, g.id), available(s, store, g.id), 'stok penjual ' + id)
      assert.equal(available(v, id, g.id), available(s, id, g.id))
      assert.equal(stock(v, id, g.id), stock(s, id, g.id))
    }
    if (a.role !== 6) assert.deepEqual(branchNames(v).toSorted(), branchNames(s).toSorted())
  }
  execute(s, 4, 'cart.set', { items: [{ id: 0, qty: 1 }] })
  const v = expand(decode(wire(s, 4)))
  assert.equal(basket(v, v.accounts[4]).length, 1)
})

test('D33 · buku Kepala Cabang yang dihitung di browser sama dengan di server', () => {
  const s = world()
  const v = expand(decode(wire(s, 1)))
  assert(ledger(s, 1).length > 0)
  assert.equal(encode(ledger(v, 1)), encode(ledger(s, 1)))
})

test('D33 · grafik cabang kosong bila belum ada penjualan', () => {
  const s = initial()
  s.orders = []
  const t = trend(s, ['Solo'], 1)
  assert.deepEqual(t.data[0].totals, [0, 0, 0])
  assert.deepEqual(t.data[0].previous, [0, 0, 0])
})
