import { log } from '@ara/core/audit'
import { rolePrices, showcase } from '@ara/core/catalog'
import type { Account, Brand, State } from '@ara/core/domain'
import { saveProduct } from '@ara/core/products'
import { receiveStock } from '@ara/core/stock'

export const company = 'ARA Innovation'
export const contact = 'Customer Service ' + company
/** Harga umum dan modal pusat. Hanya untuk lingkungan uji. */
const trial: Record<Brand, { standard: bigint; cost: bigint }> = {
  'ARASS & Co': { standard: 399000n, cost: 150000n },
  XANARA: { standard: 299000n, cost: 110000n },
}
/**
 * Tambahkan produk kedua brand yang belum ada. Produk yang sudah ada hanya diberi brand, sisanya tidak disentuh.
 * Di lingkungan uji produknya langsung tayang dengan harga dan stok uji. Di produksi tetap draf sampai Admin mengisi lima harganya.
 */
export function addShowcase(s: State, admin: Account, test: boolean) {
  const done: string[] = [],
    branch = s.accounts.find((x) => x.role === 1 && x.active && !x.archived)
  for (const { story, ...p } of showcase) {
    const old = s.goods.find((g) => g.story?.key === story.key || g.sku.toUpperCase() === p.sku)
    if (old) {
      if (old.brand) continue
      old.brand = p.brand
      done.push(old.name + ' diberi brand ' + p.brand)
      continue
    }
    if (!test) {
      s.goods.push({ ...p, id: s.goods.length, active: false, prices: [0n, 0n, 0n, 0n, 0n], history: [], story })
      done.push(p.name + ' ditambahkan sebagai draf')
      continue
    }
    const { standard, cost } = trial[p.brand],
      prices = rolePrices(standard),
      id = saveProduct(s, admin, { ...p, active: true, prices })
    s.goods[id]!.story = story
    receiveStock(s, admin, id, { origin: 'Stok awal', qty: 200, cost, note: 'Stok uji' })
    if (branch) receiveStock(s, branch, id, { origin: 'Stok awal', qty: 40, cost: prices[1]!, note: 'Stok uji' })
    done.push(p.name + ' ditambahkan dengan harga dan stok uji')
  }
  return done
}
/** Pembaruan D36 untuk database yang sudah berisi. Nama dan kontak yang pernah diubah Admin dibiarkan. */
export function renew(s: State, test: boolean) {
  const admin = s.accounts.find((x) => x.role === 0)
  if (!admin) throw new Error('Akun Admin tidak ditemukan.')
  const done = addShowcase(s, admin, test)
  if (s.company === 'ARASS & Co') {
    s.company = company
    done.push('Nama perusahaan menjadi ' + company)
  }
  if (s.contact === 'Customer Service ARASS & Co') {
    s.contact = contact
    done.push('Kontak bantuan menjadi ' + contact)
  }
  if (done.length) log(s, undefined, 'Pembaruan D36', 'Produk dan nama perusahaan', { reason: done.join('. ') })
  return done
}
