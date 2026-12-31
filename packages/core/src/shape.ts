import { ensure } from './domain.ts'

/**
 * Pemeriksa bentuk masukan perintah. Isian yang tidak dikenal, terlalu panjang, atau salah jenis
 * ditolak sebelum aturan bisnis berjalan, jadi data aneh dari browser tidak pernah tersimpan.
 */
export type Check<T> = (value: unknown, name: string) => T
export type Shape = Record<string, Check<unknown>>
type Loose<T> = { [K in keyof T as undefined extends T[K] ? K : never]?: T[K] } & {
  [K in keyof T as undefined extends T[K] ? never : K]: T[K]
}
export type Input<S extends Shape> = Loose<{ [K in keyof S]: ReturnType<S[K]> }>

const wrong = (name: string) => 'Isian ' + name + ' tidak valid.'
export const str =
  (max = 300): Check<string> =>
  (v, name) => {
    ensure(typeof v === 'string', wrong(name))
    ensure(v.length <= max, 'Teks terlalu panjang. Paling banyak ' + max + ' karakter.')
    // eslint-disable-next-line no-control-regex
    ensure(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v), wrong(name))
    return v
  }
export const num =
  (min = 0, max = 1e15): Check<number> =>
  (v, name) => {
    ensure(typeof v === 'number' && Number.isSafeInteger(v), wrong(name))
    ensure(v >= min, 'Angka paling sedikit ' + min.toLocaleString('id-ID') + '.')
    ensure(v <= max, 'Angka paling banyak ' + max.toLocaleString('id-ID') + '.')
    return v
  }
/** Nomor urut akun, produk, atau dokumen. */
export const id = num(0)
export const bool: Check<boolean> = (v, name) => {
  ensure(typeof v === 'boolean', wrong(name))
  return v
}
export const cash: Check<bigint> = (v, name) => {
  ensure(typeof v === 'bigint' && v >= 0n && v < 10n ** 15n, wrong(name))
  return v
}
export const one =
  <const T extends readonly string[]>(...values: T): Check<T[number]> =>
  (v, name) => {
    ensure(typeof v === 'string' && values.includes(v), wrong(name))
    return v
  }
/** Berkas diunggah lebih dulu. Perintah hanya membawa alamatnya. */
export const filePath = /^\/api\/v1\/berkas\/([a-f0-9]{32})$/
export const file: Check<string> = (v) => {
  ensure(typeof v === 'string' && filePath.test(v), 'Unggah ulang berkasnya.')
  return v
}
export const opt =
  <T>(check: Check<T>): Check<T | undefined> =>
  (v, name) =>
    v === undefined || v === null || v === '' ? undefined : check(v, name)
export const list =
  <T>(check: Check<T>, max = 500, min = 0): Check<T[]> =>
  (v, name) => {
    ensure(Array.isArray(v) && v.length <= max && v.length >= min, wrong(name))
    return v.map((x) => check(x, name))
  }
export const row =
  <S extends Shape>(shape: S): Check<Input<S>> =>
  (v, name) => {
    ensure(v && typeof v === 'object' && !Array.isArray(v), wrong(name))
    return read(shape, v as Record<string, unknown>)
  }
/** Isian formulir: nama isian ke teks. */
export const form: Check<Record<string, string>> = (v, name) => {
  ensure(v && typeof v === 'object' && !Array.isArray(v), wrong(name))
  const entries = Object.entries(v).filter(([, x]) => x !== undefined)
  ensure(entries.length <= 20, wrong(name))
  return Object.fromEntries(
    entries.map(([k, x]) => {
      ensure(/^[a-zA-Z]\w{0,30}$/.test(k), wrong(name))
      return [k, k === 'file' ? file(x, k) : str(1000)(x, k)]
    }),
  )
}
export function read<S extends Shape>(shape: S, value: Record<string, unknown>): Input<S> {
  for (const k of Object.keys(value)) ensure(Object.hasOwn(shape, k), 'Isian ' + k + ' tidak dikenal.')
  return Object.fromEntries(
    Object.entries(shape).map(([k, check]) => [k, check(value[k], k)]),
  ) as Input<S>
}
