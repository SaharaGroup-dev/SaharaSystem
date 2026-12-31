import { available, ensure, price, type Account, type Product, type State } from './domain.ts'

/**
 * Keranjang pengunjung web utama. Hanya menyimpan nomor produk dan jumlah.
 * Harga dan stok selalu dibaca dari katalog, jadi isian di browser tidak bisa mengubah harga.
 */
export type GuestCart = Record<number, number>
export const cartKey = 'arass.keranjang'
/** Diisi saat pengunjung menekan Checkout, supaya setelah masuk langsung kembali ke pesanannya. */
export const intentKey = 'arass.lanjut'
const most = 999

export function readCart(raw: string | null): GuestCart {
  try {
    const data: unknown = JSON.parse(raw ?? '{}')
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
    return Object.fromEntries(
      Object.entries(data).filter(
        ([id, qty]) => /^\d+$/.test(id) && Number.isSafeInteger(qty) && qty > 0 && qty <= most,
      ),
    )
  } catch {
    return {}
  }
}
export const countCart = (cart: GuestCart) => Object.values(cart).reduce((n, qty) => n + qty, 0)
export function putCart(cart: GuestCart, id: number, qty: number): GuestCart {
  const next = { ...cart }
  if (qty > 0) next[id] = Math.min(most, qty)
  else delete next[id]
  return next
}

/** Pembeli web utama selalu dilayani Admin Pusat dengan harga standar. */
export const stockFor = (s: State, g: Product) => available(s, 0, g.id)
export type GuestLine = { g: Product; qty: number; price: bigint; left: number }
export const guestLines = (s: State, cart: GuestCart): GuestLine[] =>
  Object.entries(cart).flatMap(([id, qty]) => {
    const g = s.goods[Number(id)]
    return g?.active && price(g, 6) > 0n ? [{ g, qty, price: price(g, 6), left: stockFor(s, g) }] : []
  })

/** Pindahkan ke keranjang akun dengan harga katalog saat ini. */
export function mergeCart(s: State, a: Account, cart: GuestCart) {
  ensure(a.role === 6 && a.active && !a.archived, 'Keranjang web utama hanya untuk akun pelanggan.')
  for (const { g, qty, price: unit } of guestLines(s, cart)) {
    const now = a.cart[g.id]
    a.cart[g.id] = { ...now, qty: Math.min(most, (now?.qty ?? 0) + qty), price: unit }
  }
}
