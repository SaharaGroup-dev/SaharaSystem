import type { DocumentKind, Order } from '@ara/core/domain'
import { ask, tell } from './server'

/* Kunci dan tanda tangan hanya ada di server. Browser meminta segel dan memeriksa hasilnya. */

export const utf = (s: string) => new TextEncoder().encode(s)
export function concat(...data: Uint8Array[]) {
  const bytes = new Uint8Array(data.reduce((n, p) => n + p.length, 0))
  let offset = 0
  for (const part of data) {
    bytes.set(part, offset)
    offset += part.length
  }
  return bytes
}
export const uint = (n: number) => Uint8Array.of(n >>> 24, n >>> 16, n >>> 8, n)

export type Seal = {
  token: string
  kid: number
  owner: number
  key: string
  digest: string
  fingerprint: string
}
export type Verdict = {
  code: string
  info: { number: string; label: string; total: bigint; digest: string }
  items?: { name: string; qty: number; price: bigint }[]
}
export type TrustKey = { kid: number; revoked: boolean; retired: boolean }

export const issueSeal = (o: Order, kind: DocumentKind) => tell<Seal>('segel', { order: o.id, kind })
export const verifySeal = (token: string, tampered: boolean) =>
  tell<Verdict>('segel/periksa', { token, rusak: tampered })
export const trustKeys = () => ask<TrustKey[]>('segel/kunci')
export const manageTrust = (kid: number, action: 'rotate' | 'revoke') =>
  tell<TrustKey[]>('segel/kunci', { kid, aksi: action })

const digest = async (data: Uint8Array) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(data))), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
export async function pixelSignature(seal: Seal, data: Uint8Array) {
  const { kid, tanda } = await tell<{ kid: number; tanda: string }>('segel/gambar', {
    dokumen: seal.key,
    sidik: await digest(data),
  })
  const raw = Uint8Array.from(atob(tanda.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
  return concat(utf('SHST'), Uint8Array.of(kid >> 8, kid), raw)
}
export async function pixelCheck(packet: Uint8Array, data: Uint8Array) {
  const { sah } = await tell<{ sah: boolean }>('segel/gambar', {
    kid: packet[4]! * 256 + packet[5]!,
    tanda: btoa(String.fromCharCode(...packet.slice(6)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, ''),
    sidik: await digest(data),
  })
  return sah
}
