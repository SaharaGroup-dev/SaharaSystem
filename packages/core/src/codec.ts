import type { State } from './domain.ts'

/** Rupiah disimpan sebagai bigint. JSON tidak mengenalnya, jadi dibungkus supaya nilainya tidak berubah. */
export const encode = (value: unknown) =>
  JSON.stringify(value, (_, v) => (typeof v === 'bigint' ? { $rupiah: v.toString() } : v))
export const decode = <T = State>(raw: string): T =>
  JSON.parse(raw, (_, v) => (v?.$rupiah !== undefined ? BigInt(v.$rupiah) : v))
