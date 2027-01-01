// Keadaan data yang jarang muncul saat mencoba sendiri: baru dipasang, dan sudah lama dipakai.
import { initial } from '../../packages/core/test/fixtures.ts'
import { key } from '../../packages/core/src/domain.ts'

/** Sistem baru dipasang: akun ada, belum ada produk, transaksi, rekening, atau alamat. */
function kosong() {
  const s = initial()
  for (const a of s.accounts) Object.assign(a, { bank: '', address: '', joined: Date.now() })
  Object.assign(s, {
    goods: [], stock: {}, bad: {}, costs: {}, moves: [], expenses: [], vouchers: [], allocations: [], audit: [], promos: [],
    orders: [], requests: [], messages: [], packs: [], supply: [], offers: [], purchases: [], contact: '',
  })
  return s
}
/** Sudah lama dipakai: ribuan pesanan, nama sangat panjang, dan nominal sangat besar. */
function besar() {
  const s = initial(),
    long = 'Raden Ajeng Siti Nurhaliza Kusumawardhani Prawiradiredja',
    first = [...s.orders]
  s.accounts.forEach((a, i) => {
    if (i && i % 3 === 0) a.name = long + ' ' + i
    if (i % 4 === 1) a.address = 'Perumahan Griya Asri Kencana Blok C12 Nomor 45, RT 003 RW 012, Kelurahan Karangasem, Laweyan, Surakarta 57145'
  })
  s.accounts[1].name = long
  const base = s.goods[0]
  for (let i = s.goods.length; i < 60; i++) {
    s.goods.push({ ...structuredClone(base), id: i, sku: 'PANJANG-SEKALI-' + i, name: 'Parfum Edisi Terbatas Ramadan Eau de Parfum Intense ' + i, story: undefined, prices: base.prices.map((x) => x * 1000n) })
    for (const a of s.accounts) if (a.role < 5) {
      s.stock[key(a.id, i)] = 12345
      s.costs[key(a.id, i)] = 199500000n
    }
  }
  const day = 86_400_000
  for (let i = 0; i < 1000; i++) {
    const o = structuredClone(first[i % first.length])
    o.id = 2000 + i
    o.time -= (i % 300) * day
    for (const k of ['issued', 'paid', 'received']) if (typeof o[k] === 'number') o[k] = o.time
    if (o.reference) o.reference = 'LAMA-' + o.id
    if (i % 50 === 0) {
      o.total = o.total * 100000n
      o.amount &&= o.total
    }
    s.orders.push(o)
  }
  for (let i = 0; i < 400; i++)
    s.messages.push({ id: 5000 + i, to: [i % 7], title: 'Pesan lama ' + i, text: 'Isi pesan yang cukup panjang supaya terpotong rapi di daftar. '.repeat(3), time: Date.now() - i * day / 4, route: i % 7 ? 'mail' : 'home' })
  s.seq = 9000
  return s
}
/** Barang sudah dijual, tetapi rekening dan alamat Pusat belum diisi. */
function belumSiap() {
  const s = initial()
  Object.assign(s.accounts[0], { bank: '', address: '' })
  return s
}
export const keadaan = { contoh: initial, kosong, besar, belumSiap }
