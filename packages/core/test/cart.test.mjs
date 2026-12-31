import assert from 'node:assert/strict'
import test from 'node:test'
import { register } from '../src/access.ts'
import { countCart, guestLines, mergeCart, putCart, readCart } from '../src/cart.ts'
import { available, checkout, price } from '../src/domain.ts'
import { initial } from './fixtures.ts'
import { saveProduct } from '../src/products.ts'
import { decode, encode } from '../src/codec.ts'

const buyer = (s) => s.accounts[6]
const names = (s, cart) => guestLines(s, cart).map((x) => [x.g.name, x.qty, x.price])

test('D32 · keranjang pengunjung hanya menyimpan nomor produk dan jumlah yang masuk akal', () => {
  assert.deepEqual(readCart(null), {})
  assert.deepEqual(readCart('bukan json'), {})
  assert.deepEqual(readCart('[1,2]'), {})
  assert.deepEqual(readCart('{"0":2,"1":0,"2":-1,"x":3,"3":1.5,"4":"2","5":1000}'), { 0: 2 })
  let cart = putCart({}, 0, 1)
  cart = putCart(cart, 2, 5000)
  assert.deepEqual(cart, { 0: 1, 2: 999 })
  assert.equal(countCart(cart), 1000)
  assert.deepEqual(putCart(cart, 2, 0), { 0: 1 })
})

test('D32 · harga selalu dari katalog, jadi perubahan Admin langsung berlaku', () => {
  const s = initial(),
    cart = { 0: 2 }
  assert.deepEqual(names(s, cart), [['MATARA', 2, 399000n]])
  const g = s.goods[0]
  saveProduct(s, s.accounts[0], {
    ...g,
    prices: g.prices.map((p, i) => (i ? p : 425000n)),
    reason: 'Harga baru',
  })
  assert.deepEqual(names(s, cart), [['MATARA', 2, 425000n]])
  assert.equal(s.goods[0].story.key, 'MATARA', 'cerita aroma tidak hilang saat produk disimpan')
  mergeCart(s, buyer(s), cart)
  assert.equal(buyer(s).cart[0].price, 425000n)
})

test('D32 · produk yang ditarik atau tidak dikenal tidak ikut dipesan', () => {
  const s = initial()
  s.goods[1].active = false
  const cart = { 0: 1, 1: 3, 77: 1 }
  assert.deepEqual(names(s, cart), [['MATARA', 1, 399000n]])
  mergeCart(s, buyer(s), cart)
  assert.deepEqual(Object.keys(buyer(s).cart), ['0'])
})

test('D32 · isi keranjang dijumlahkan dengan keranjang akun dan stok tetap diperiksa saat checkout', () => {
  const s = initial(),
    a = buyer(s)
  a.cart = { 0: { qty: 1, price: price(s.goods[0], 6) } }
  mergeCart(s, a, { 0: 2, 2: 1 })
  assert.equal(a.cart[0].qty, 3)
  assert.equal(a.cart[2].qty, 1)
  const left = available(s, 0, 2)
  assert.equal(guestLines(s, { 2: left + 1 })[0].left, left)
  a.cart = {}
  mergeCart(s, a, { 2: left + 1 })
  assert.throws(() => checkout(s, a, { pos: false, code: '', cash: 0n, method: 'Transfer', ship: 'Kirim', address: 'Jl. Contoh 1', acceptedFee: 15000n, region: 'Solo, Banjarsari' }), /[Ss]tok/)
})

test('D32 · mitra, admin, dan supplier tidak menerima keranjang web utama', () => {
  const s = initial()
  for (const a of s.accounts.slice(0, 6)) {
    assert.throws(() => mergeCart(s, a, { 0: 1 }), /pelanggan/)
    assert.deepEqual(a.cart, {})
  }
})

test('D32 · pembeli baru mendaftar, memesan, dan pesanannya masuk ke Admin Pusat', async () => {
  const s = initial()
  const a = register(s, {
    name: 'Pembeli Web',
    phone: '081299998888',
    email: 'pembeli@example.test',
  })
  assert.equal(a.verified, false)
  assert.equal(a.link.kind, 'Aktivasi')
  assert.equal(register(s, { name: 'Lain', phone: '081299998888', email: 'lain@example.test' }), undefined)
  assert.equal(a.address, '', 'alamat contoh tidak terbawa ke akun baru')
  mergeCart(s, a, { 0: 2 })
  const o = checkout(s, a, { pos: false, code: '', cash: 0n, method: 'Transfer', ship: 'Kirim', address: 'Jl. Contoh 1', acceptedFee: 15000n, region: 'Solo, Banjarsari' })
  assert.equal(o.seller, 0)
  assert.equal(o.stage, 'Tinjau pesanan')
  assert.equal(o.lines[0].price, 399000n)
  assert(s.messages.some((m) => m.to.includes(0) && m.route === 'order/' + o.id))
})

test('D32 · data antar-tab utuh setelah disimpan dan dibaca lagi', () => {
  const s = initial()
  assert.deepEqual(decode(encode(s)), JSON.parse(JSON.stringify(s, (_, v) => (typeof v === 'bigint' ? { b: String(v) } : v)), (_, v) => (v?.b !== undefined ? BigInt(v.b) : v)))
  assert.equal(typeof decode(encode(s)).goods[0].prices[0], 'bigint')
})
