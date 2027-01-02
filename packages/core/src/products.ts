import { log } from './audit.ts'
import { currency, ensure, integer, move, type Account, type Brand, type State } from './domain.ts'
import { tiers } from './catalog.ts'

export type ProductInput = {
  id?: number
  sku: string
  name: string
  category: string
  unit: string
  photo?: string
  brand?: Brand
  active: boolean
  limit: number
  prices: bigint[]
  /** Hanya untuk produk baru. */
  opening?: { qty: number; cost: bigint }
  /** Wajib bila harga produk lama berubah. */
  reason?: string
}
type Data = Record<string, string | undefined>
const digits = (x?: string) => /^\d{1,15}$/.test(x ?? '') && BigInt(x!) > 0n

/** Galat per isian formulir produk. Kosong berarti boleh disimpan. */
export function productIssues(s: State, d: Data, id?: number) {
  const issues: Record<string, string> = {}
  if (!d.name) issues.name = 'Tuliskan nama produk.'
  if (!d.unit) issues.unit = 'Tuliskan satuan, misalnya pcs.'
  if (!d.sku) issues.sku = 'Tuliskan SKU.'
  else if (s.goods.some((g) => g.id !== id && g.sku.toUpperCase() === d.sku!.toUpperCase()))
    issues.sku = 'SKU ini sudah dipakai produk lain.'
  tiers.forEach((_, i) => {
    if (!digits(d['t' + i])) issues['t' + i] = 'Isi harga lebih dari nol.'
  })
  const old = id === undefined ? undefined : s.goods[id]
  if (old?.prices.some((p, i) => d['t' + i] !== String(p)) && (d.priceReason?.trim().length ?? 0) < 5)
    issues.priceReason = 'Tuliskan alasan mengubah harga, minimal 5 karakter.'
  if (d.openQty && d.openQty !== '0' && !digits(d.openCost))
    issues.openCost = 'Isi biaya per unit untuk stok awal.'
  return issues
}
export function saveProduct(s: State, actor: Account, d: ProductInput) {
  ensure(actor.role === 0 && actor.active, 'Hanya Admin Pusat yang mengubah produk.')
  const old = d.id === undefined ? undefined : s.goods[d.id]
  const { sku, name, unit } = d,
    amounts = Object.fromEntries(d.prices.map((p, i) => ['t' + i, String(p)]))
  const issue = Object.values(productIssues(s, { sku, name, unit, priceReason: d.reason, ...amounts }, d.id))[0]
  ensure(!issue && d.prices.length === tiers.length, issue ?? 'Lengkapi lima harga.')
  const id = d.id ?? s.goods.length
  const changed = !!old && old.prices.some((p, i) => p !== d.prices[i])
  s.goods[id] = {
    id,
    sku: d.sku,
    name: d.name,
    category: d.category || 'Lainnya',
    unit: d.unit,
    photo: d.photo || old?.photo || '/aset/tanpa-foto.webp',
    active: d.active,
    limit: integer(d.limit, 0),
    prices: d.prices,
    history: old ? (changed ? [...old.history, old.prices] : old.history) : [],
    ...(d.brand && { brand: d.brand }),
    ...(old?.story && { story: old.story }),
  }
  if (changed)
    log(s, actor, 'Ubah harga', d.name, {
      to: 'detail/' + id,
      before: old!.prices.map(currency).join(' / '),
      after: d.prices.map(currency).join(' / '),
      reason: d.reason,
    })
  else log(s, actor, old ? 'Ubah produk' : 'Tambah produk', d.name, { to: 'detail/' + id })
  if (!old && d.opening?.qty) {
    ensure(d.opening.cost > 0n, 'Isi biaya per unit untuk stok awal.')
    move(s, 0, id, integer(d.opening.qty), 'Masuk · Stok awal · Produk baru', d.opening.cost, 0n, {
      kind: 'awal',
    })
  }
  return id
}
/** Galat setiap baris berkas impor, supaya bisa diperbaiki sekali jalan. */
export function importIssues(headers: string[], rows: string[][], taken: Set<string>) {
  const first = new Map<string, number>()
  return rows.map((r, i) => {
    const issues: string[] = [],
      sku = (r[0] ?? '').toLowerCase()
    headers.slice(0, 3).forEach((h, j) => {
      if (!r[j]?.trim()) issues.push(h + ' kosong')
    })
    headers.slice(3).forEach((h, j) => {
      if (!digits(r[j + 3])) issues.push(h + ' harus angka lebih dari nol')
    })
    if (sku) {
      if (taken.has(sku)) issues.push('SKU sudah ada di katalog')
      const same = first.get(sku)
      if (same !== undefined) issues.push('SKU sama dengan baris ' + same)
      // Baris pertama berkas berisi judul kolom.
      else first.set(sku, i + 2)
    }
    return issues
  })
}
