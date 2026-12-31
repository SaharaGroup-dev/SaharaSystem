import type { State } from './domain'

/**
 * Data simulasi disimpan per browser, jadi pembeli di satu tab dan Admin di tab lain melihat pesanan yang sama.
 * Akun yang sedang dipakai tetap per tab (sessionStorage).
 */
export const storeKey = 'arass.demo.v12'
export const encode = (s: State) =>
  JSON.stringify(s, (_, v) => (typeof v === 'bigint' ? { $rupiah: v.toString() } : v))
export const decode = (raw: string): State =>
  JSON.parse(raw, (_, v) => (v?.$rupiah !== undefined ? BigInt(v.$rupiah) : v))
/** Kembalikan data contoh. Tab lain ikut memuat ulang lewat event storage. */
export function resetDemo() {
  for (const key of Object.keys(localStorage)) if (key.startsWith('arass.')) localStorage.removeItem(key)
  sessionStorage.clear()
  location.assign('/login')
}
