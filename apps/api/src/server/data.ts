import { randomUUID } from 'node:crypto'
import { execute, type CommandName } from '@ara/core/commands'
import { encode } from '@ara/core/codec'
import type { State } from '@ara/core/domain'
import { view } from '@ara/core/view'
import { flush, owner, type Session } from './access'
import { digest } from './crypto'
import type { Row } from './db'
import { limit } from './limits'
import { problem } from './problem'
import { change, read } from './store'

/*
 * Data dikirim per potong. Browser menyebut potongan yang sudah dimiliki beserta sidiknya, server hanya
 * mengirim yang berbeda. Daftar panjang dipotong dari yang tertua, jadi entri baru tidak menggeser potongan lama.
 */
const size = 100
const oldestFirst = new Set(['accounts', 'goods', 'supply', 'vouchers', 'allocations', 'closings'])
export type Parts = Record<string, string>
export function split(v: State): Parts {
  const parts: Parts = {},
    rest: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(v)) {
    if (!Array.isArray(value) || name === 'holidays') {
      if (value !== undefined) rest[name] = value
      continue
    }
    const items = oldestFirst.has(name) ? value : value.toReversed()
    if (!items.length) parts[name + '.0'] = '[]'
    for (let i = 0; i < items.length; i += size) parts[name + '.' + i / size] = encode(items.slice(i, i + size))
  }
  parts.lain = encode(rest)
  return parts
}
let cache: { of?: State; rev: number; parts: Map<number, Record<string, [mark: string, json: string]>> } = { rev: -1, parts: new Map() }
function partsOf(s: State, rev: number, who: Session) {
  const a = owner(s, who)
  if (cache.of !== s || cache.rev !== rev) cache = { of: s, rev, parts: new Map() }
  let parts = cache.parts.get(a.id)
  if (!parts) {
    parts = Object.fromEntries(
      Object.entries(split(view(s, a))).map(([k, json]) => [k, [digest(json).slice(0, 12), json]]),
    )
    cache.parts.set(a.id, parts)
  }
  return parts
}
/** Teks JSON siap kirim: `{"akun":4,"rev":12,"tanda":{…},"isi":{…}}` */
export function compose(s: State, rev: number, who: Session, have: Record<string, string>, extra = '') {
  const parts = partsOf(s, rev, who),
    entries = Object.entries(parts)
  const marks = JSON.stringify(Object.fromEntries(entries.map(([k, [mark]]) => [k, mark])))
  const body = entries
    .filter(([k, [mark]]) => have[k] !== mark)
    .map(([k, [, json]]) => JSON.stringify(k) + ':' + json)
    .join(',')
  return `{"akun":${who.id},"rev":${rev},"tanda":${marks},"isi":{${body}}${extra}}`
}
export const marks = (value: unknown): Record<string, string> =>
  value && typeof value === 'object'
    ? Object.fromEntries(Object.entries(value).filter(([k, v]) => k.length < 40 && typeof v === 'string').slice(0, 5000))
    : {}
export const load = (who: Session, have: Record<string, string>) => read((s, rev) => compose(s, rev, who, have))

export async function run(who: Session, name: string, input: unknown, key: unknown, have: Record<string, string>) {
  await limit('perintah/' + who.id, 600, 60)
  const request = typeof key === 'string' && /^[\w-]{8,64}$/.test(key) ? key : randomUUID(),
    scope = 'akun:' + who.id,
    print = digest(encode(input ?? {}))
  const result = await change(async (s, link) => {
    owner(s, who)
    const [known] = await link.query<Row[]>(
      'SELECT payload_digest,result_ref FROM request_keys WHERE scope_key=? AND operation=? AND request_key=?',
      [scope, name.slice(0, 190), request],
    )
    if (known) {
      if (known.payload_digest !== print) throw problem(409, 'Permintaan berubah. Muat ulang lalu coba lagi.')
      return known.result_ref === null ? 'null' : String(known.result_ref)
    }
    const value = encode(execute(s, who.id, name as CommandName, input)) ?? 'null'
    await link.query(
      `INSERT INTO request_keys(scope_key,operation,request_key,payload_digest,state,result_ref,expires_at)
       VALUES(?,?,?,?,'DONE',?,CURRENT_TIMESTAMP(3)+INTERVAL 2 DAY)`,
      [scope, name, request, print, value.length <= 190 ? value : null],
    )
    return value
  })
  flush()
  return read((s, rev) => {
    const a = s.accounts[who.id]
    // Mengubah jabatan sendiri mengakhiri sesi. Hasilnya tetap dilaporkan, datanya tidak.
    if (!a || a.epoch !== who.epoch) return `{"hasil":${result}}`
    return compose(s, rev, who, have, `,"hasil":${result}`)
  })
}
