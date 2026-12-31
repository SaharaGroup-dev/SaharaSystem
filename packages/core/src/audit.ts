import type { Account, State } from './domain.ts'

/** Satu tindakan yang mengubah uang, stok, harga, atau akses. Hanya ditambah, tidak pernah diubah. */
export type Audit = {
  at: number
  /** Nomor akun pelaku, atau -1 bila sistem yang menjalankan. */
  by: number
  who: string
  action: string
  object: string
  /** Halaman untuk membuka objeknya. */
  to?: string
  before?: string
  after?: string
  reason?: string
}
type Detail = Pick<Audit, 'to' | 'before' | 'after' | 'reason'>

export function log(
  s: State,
  actor: Account | undefined,
  action: string,
  object: string,
  detail: Detail = {},
) {
  s.audit.unshift({
    at: Date.now(),
    by: actor?.id ?? -1,
    who: actor?.name ?? 'Sistem',
    action,
    object,
    ...detail,
    reason: detail.reason?.trim() || undefined,
  })
}
/** Sesi lama menyimpan catatan sebagai teks. Bentuk itu tetap bisa dibaca. */
export function trail(s: State): Audit[] {
  return (s.audit as (Audit | string)[]).map((x) =>
    typeof x === 'string' ? { at: 0, by: -1, who: 'Catatan lama', action: x, object: '' } : x,
  )
}
/** Isi yang bisa dicari dan yang dibaca pada satu baris. */
export const auditChange = (x: Audit) =>
  x.before && x.after ? x.before + ' menjadi ' + x.after : (x.after ?? x.before ?? '')
const text = (x: Audit) =>
  [x.who, x.action, x.object, x.before, x.after, x.reason].filter(Boolean).join(' ').toLowerCase()
export function searchTrail(s: State, d: { q?: string; month?: string; who?: number }) {
  const q = (d.q ?? '').trim().toLowerCase()
  return trail(s).filter(
    (x) =>
      (!q || text(x).includes(q)) &&
      (!d.month || new Date(x.at + 25200000).toISOString().startsWith(d.month)) &&
      (d.who === undefined || x.by === d.who),
  )
}
