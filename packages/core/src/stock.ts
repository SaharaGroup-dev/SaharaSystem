import { log } from './audit.ts'
import {
  available,
  blocked,
  countToSale,
  currency,
  ensure,
  integer,
  key,
  move,
  quarantine,
  reserved,
  stock,
  type Account,
  type Product,
  type State,
} from './domain.ts'

/** Barang dari pesanan dan Pesanan Pembelian masuk lewat dokumennya, bukan dari sini. */
export const origins = ['Stok awal', 'Barang temuan', 'Koreksi pencatatan']
export const reasons = ['Rusak atau kedaluwarsa', 'Contoh atau dipakai sendiri', 'Hilang', 'Koreksi pencatatan']

export const isLow = (s: State, owner: number, g: Product) => available(s, owner, g.id) < g.limit
/** Jumlah yang mengembalikan stok ke ambangnya. */
export const toLimit = (s: State, owner: number, g: Product) =>
  Math.max(1, g.limit - available(s, owner, g.id))

function permit(x: Account) {
  ensure(x.active && !x.archived && x.role < 5 && !blocked(x, 'inventory'), 'Akses inventori tidak tersedia.')
}
function explain(note: string) {
  ensure(note.trim().length >= 5, 'Tuliskan alasan minimal 5 karakter.')
}
export function receiveStock(
  s: State,
  x: Account,
  product: number,
  d: { origin: string; qty: number; cost: bigint; note: string },
) {
  permit(x)
  ensure(s.goods[product], 'Produk tidak ditemukan.')
  ensure(origins.includes(d.origin), 'Pilih asal barang.')
  ensure(d.cost > 0n, 'Isi biaya per unit. Tanpa biaya, laba penjualan akan salah.')
  explain(d.note)
  move(s, x.id, product, integer(d.qty), 'Masuk · ' + d.origin + ' · ' + d.note.trim(), d.cost, 0n, {
    kind: d.origin === 'Stok awal' ? 'awal' : 'selisih',
  })
  log(s, x, 'Barang masuk manual', s.goods[product].name, {
    to: 'stock/' + product,
    after: '+' + d.qty + ' dengan biaya ' + currency(d.cost),
    reason: d.origin + '. ' + d.note.trim(),
  })
}
export function issueStock(
  s: State,
  x: Account,
  product: number,
  d: { reason: string; qty: number; note: string },
) {
  permit(x)
  ensure(reasons.includes(d.reason), 'Pilih sebab barang keluar.')
  explain(d.note)
  const free = available(s, x.id, product)
  ensure(integer(d.qty) <= free, 'Hanya ' + free + ' unit yang tersedia. Sisanya sudah dipesan.')
  move(s, x.id, product, -d.qty, 'Keluar · ' + d.reason + ' · ' + d.note.trim())
  log(s, x, 'Barang keluar manual', s.goods[product]!.name, {
    to: 'stock/' + product,
    after: '-' + d.qty,
    reason: d.reason + '. ' + d.note.trim(),
  })
}

/** Putuskan barang karantina: kembali dijual dengan nilai yang tersimpan, atau dihapus sebagai kerugian. */
export function releaseQuarantine(
  s: State,
  x: Account,
  product: number,
  d: { qty: number; sellable: boolean; note: string },
) {
  permit(x)
  explain(d.note)
  const value = -quarantine(s, x.id, product, -integer(d.qty), 'Keluar karantina · ' + d.note.trim())
  if (d.sellable) {
    const unit = value / BigInt(d.qty)
    // Barang tanpa nilai tersimpan memakai biaya rata-rata yang berlaku.
    if (value > 0n)
      move(s, x.id, product, d.qty, 'Dari karantina · ' + d.note.trim(), unit, value - unit * BigInt(d.qty))
    else move(s, x.id, product, d.qty, 'Dari karantina · ' + d.note.trim())
  }
  log(s, x, d.sellable ? 'Karantina layak jual' : 'Karantina dihapus', s.goods[product]!.name, {
    to: 'stock/' + product,
    after: d.qty + ' unit',
    reason: d.note,
  })
}

export type Counted = { product: number; expected: number; actual: number; sale?: boolean }
/** Simpan satu sesi hitung. Galat di satu barang membatalkan seluruh sesi. */
export function saveCount(s: State, x: Account, lines: Counted[], note: string) {
  permit(x)
  ensure(lines.length, 'Belum ada barang yang dihitung.')
  const wrong = lines.filter((l) => l.actual !== l.expected)
  if (wrong.some((l) => !l.sale)) explain(note)
  for (const l of lines) {
    const name = s.goods[l.product]!.name,
      now = stock(s, x.id, l.product)
    ensure(now === l.expected, 'Stok ' + name + ' berubah menjadi ' + now + '. Hitung ulang barang itu.')
    integer(l.actual, 0)
  }
  const till: Account['till'] = {}
  let corrected = 0,
    sold = 0
  for (const l of wrong) {
    const g = s.goods[l.product]!
    if (l.sale) {
      countToSale(s, x, l.product, l.expected, l.actual)
      Object.assign(till, x.till)
      x.till = {}
      sold++
      continue
    }
    const held = reserved(s, x.id, l.product)
    ensure(l.actual >= held, g.name + ': ' + held + ' unit sudah dipesan. Selesaikan pesanannya dulu.')
    ensure(
      l.actual < l.expected || (s.costs[key(x.id, l.product)] ?? 0n) > 0n,
      g.name + ' belum punya biaya. Catat tambahannya lewat Barang masuk.',
    )
    move(s, x.id, l.product, l.actual - l.expected, 'Opname · ' + note.trim())
    log(s, x, 'Koreksi opname', g.name, {
      to: 'stock/' + l.product,
      before: String(l.expected),
      after: String(l.actual),
      reason: note,
    })
    corrected++
  }
  if (sold) x.till = till
  x.opname = Date.now()
  return { corrected, sold }
}
