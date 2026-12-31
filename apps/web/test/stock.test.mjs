import assert from 'node:assert/strict'
import test from 'node:test'
import { initial } from '../src/fixtures.ts'
import { available, key, reserved, stock } from '../src/domain.ts'
import { importIssues, productIssues, saveProduct } from '../src/products.ts'
import { issueStock, receiveStock, saveCount } from '../src/stock.ts'

const setup = () => {
  const s = initial()
  return { s, head: s.accounts[1], admin: s.accounts[0] }
}
const k = key(1, 0)

test('Barang masuk manual wajib punya asal, biaya, dan alasan', () => {
  const { s, head } = setup()
  const before = stock(s, 1, 0)
  const ok = { origin: 'Barang temuan', qty: 2, cost: 100000n, note: 'Ditemukan di rak belakang' }
  assert.throws(() => receiveStock(s, head, 0, { ...ok, origin: 'Kiriman Pusat' }), /asal/)
  assert.throws(() => receiveStock(s, head, 0, { ...ok, cost: 0n }), /biaya/i)
  assert.throws(() => receiveStock(s, head, 0, { ...ok, note: 'ya' }), /5 karakter/)
  assert.equal(stock(s, 1, 0), before)
  s.stock[k] = 8
  s.costs[k] = 90000n
  receiveStock(s, head, 0, ok)
  assert.equal(stock(s, 1, 0), 10)
  // (8 × 90.000 + 2 × 100.000) ÷ 10
  assert.equal(s.costs[k], 92000n)
  assert.equal(s.moves[0].unit, 100000n)
  assert.match(s.moves[0].reason, /Barang temuan/)
})

test('Barang keluar tidak boleh memakai stok yang sudah dipesan', () => {
  const { s, head } = setup()
  const free = available(s, 1, 0)
  assert.throws(
    () => issueStock(s, head, 0, { reason: 'Rusak atau kedaluwarsa', qty: free + 1, note: 'Kemasan bocor' }),
    /tersedia/,
  )
  issueStock(s, head, 0, { reason: 'Rusak atau kedaluwarsa', qty: 1, note: 'Kemasan bocor' })
  assert.equal(available(s, 1, 0), free - 1)
})

test('Opname satu sesi menyimpan semua koreksi sekaligus atau tidak sama sekali', () => {
  const { s, head } = setup()
  const a = stock(s, 1, 0),
    b = stock(s, 1, 1)
  const lines = [
    { product: 0, expected: a, actual: a - 1 },
    { product: 1, expected: b + 5, actual: b },
  ]
  const draft = structuredClone(s)
  assert.throws(() => saveCount(draft, draft.accounts[1], lines, 'Hitung akhir bulan'), /berubah/)
  lines[1] = { product: 1, expected: b, actual: b + 2 }
  assert.throws(() => saveCount(structuredClone(s), head, lines, ''), /alasan/i)
  const result = saveCount(s, head, lines, 'Hitung akhir bulan')
  assert.deepEqual(result, { corrected: 2, sold: 0 })
  assert.equal(stock(s, 1, 0), a - 1)
  assert.equal(stock(s, 1, 1), b + 2)
  assert.ok(head.opname)
})

test('Opname tanpa selisih tetap tercatat tanpa mutasi', () => {
  const { s, head } = setup()
  const moves = s.moves.length
  const lines = s.goods.map((g) => ({ product: g.id, expected: stock(s, 1, g.id), actual: stock(s, 1, g.id) }))
  assert.deepEqual(saveCount(s, head, lines, ''), { corrected: 0, sold: 0 })
  assert.equal(s.moves.length, moves)
  assert.ok(head.opname)
})

test('Selisih yang belum dicatat sebagai penjualan masuk ke POS tanpa mengurangi stok dua kali', () => {
  const { s, head } = setup()
  const a = stock(s, 1, 0),
    b = stock(s, 1, 1)
  const result = saveCount(
    s,
    head,
    [
      { product: 0, expected: a, actual: a - 1, sale: true },
      { product: 1, expected: b, actual: b - 2, sale: true },
    ],
    '',
  )
  assert.deepEqual(result, { corrected: 0, sold: 2 })
  assert.equal(stock(s, 1, 0), a)
  assert.equal(head.till[0].qty, 1)
  assert.equal(head.till[1].qty, 2)
})

test('Hasil hitung tidak boleh di bawah stok yang sudah dipesan', () => {
  const { s, head } = setup()
  const held = s.goods.find((g) => reserved(s, 1, g.id) > 0)
  assert.ok(held)
  const n = stock(s, 1, held.id)
  assert.throws(
    () =>
      saveCount(
        s,
        head,
        [{ product: held.id, expected: n, actual: reserved(s, 1, held.id) - 1 }],
        'Hitung ulang',
      ),
    /dipesan/,
  )
})

const product = {
  sku: 'BARU-01',
  name: 'Produk uji',
  category: 'Perawatan',
  unit: 'pcs',
  active: true,
  limit: 10,
  prices: [50000n, 40000n, 42000n, 44000n, 46000n],
}
test('Produk baru dengan stok awal membawa biaya', () => {
  const { s, admin } = setup()
  const id = saveProduct(s, admin, { ...product, opening: { qty: 12, cost: 30000n } })
  assert.equal(stock(s, 0, id), 12)
  assert.equal(s.costs[key(0, id)], 30000n)
  assert.throws(() => saveProduct(s, admin, { ...product, sku: 'baru-01' }), /SKU/)
  assert.throws(() => saveProduct(s, s.accounts[1], { ...product, sku: 'X' }), /Admin/)
})
test('Mengubah harga menyimpan harga lama ke riwayat', () => {
  const { s, admin } = setup()
  const g = s.goods[0],
    old = [...g.prices],
    n = g.history.length
  const change = { ...product, id: 0, sku: g.sku, name: g.name }
  assert.throws(() => saveProduct(s, admin, change), /alasan/)
  saveProduct(s, admin, { ...change, reason: 'Harga bahan naik' })
  assert.equal(s.audit[0].action, 'Ubah harga')
  assert.deepEqual(s.goods[0].history.at(-1), old)
  saveProduct(s, admin, { ...product, id: 0, sku: g.sku, name: 'Nama lain' })
  assert.equal(s.goods[0].history.length, n + 1)
})
test('Galat produk menunjuk isiannya', () => {
  const { s } = setup()
  const issues = productIssues(s, { sku: s.goods[1].sku, name: '', t0: '0', t1: '1', t2: '1', t3: '1', t4: '1' })
  assert.deepEqual(Object.keys(issues).sort(), ['name', 'sku', 't0', 'unit'])
})
test('Impor menjelaskan galat setiap baris', () => {
  const headers = ['SKU', 'Nama', 'Satuan', 'Harga']
  const issues = importIssues(
    headers,
    [
      ['A1', 'Satu', 'pcs', '1000'],
      ['a1', 'Dua', 'pcs', '1000'],
      ['B1', '', 'pcs', 'seribu'],
      ['LAMA', 'Tiga', 'pcs', '0'],
    ],
    new Set(['lama']),
  )
  assert.deepEqual(issues[0], [])
  assert.match(issues[1].join(), /sama dengan baris 2/)
  assert.match(issues[2].join(), /Nama kosong/)
  assert.match(issues[2].join(), /Harga harus angka/)
  assert.match(issues[3].join(), /sudah ada/)
})
