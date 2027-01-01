import { expireOrders, payDeadline } from '@ara/core/orders'
import { cancelQr, recordPayment, type State } from '@ara/core/domain'
import { open, seal } from './crypto'
import { query, transaction, type Link, type Row } from './db'
import { project } from './projection'

/* Bentuk penyimpanan. Daftar yang entri barunya di depan dibaca dari posisi terbesar. */
const front = [
  'orders', 'promos', 'holds', 'moves', 'messages', 'requests', 'offers', 'purchases', 'expenses', 'packs', 'audit', 'shares',
] as const
const back = ['accounts', 'goods', 'supply', 'vouchers', 'allocations', 'closings'] as const
const maps = ['stock', 'costs', 'bad', 'badValue', 'openings', 'voucherCommands'] as const
const settings = [
  'rate', 'payHours', 'needsQuote', 'zoneRates', 'regional', 'contact', 'company', 'seq', 'evidenceRequired', 'holidays',
] as const
const lists = [...front, ...back] as const
export type ListKind = (typeof lists)[number]
export type Kind = ListKind | (typeof maps)[number] | 'settings'
/** Entri ini tidak pernah berubah setelah ditulis, jadi tidak perlu dibandingkan lagi. */
const fixed = new Set<string>(['moves', 'holds', 'audit', 'closings'])

const refs: Partial<Record<ListKind, (x: never) => string>> = {
  promos: (x: { code: string }) => x.code,
  shares: (x: { ref: string }) => x.ref,
  vouchers: (x: { owner: number; source: number }) => x.owner + ':' + x.source,
  closings: (x: { owner: number; period: string }) => x.owner + ':' + x.period,
}
type Saved = { kind: Kind; ref: string; pos: number; json: string; value: unknown }
export type Change = { kind: Kind; ref: string; pos: number; json: string | null; value: unknown; before?: string }

/** Nomor rekening tidak pernah tersimpan sebagai teks biasa. */
const encode = (value: unknown) =>
  JSON.stringify(value, (_, v) => (typeof v === 'bigint' ? { $rupiah: v.toString() } : v))
const decode = (raw: string): unknown =>
  JSON.parse(raw, (_, v) => (v?.$rupiah !== undefined ? BigInt(v.$rupiah) : v))
const guard = (json: string) =>
  json.includes('"bank":"')
    ? JSON.stringify(JSON.parse(json), (k, v) => (k === 'bank' && typeof v === 'string' && v ? { $rahasia: seal(v, 'rekening') } : v))
    : json
const unguard = (raw: string) =>
  raw.includes('"$rahasia"')
    ? JSON.stringify(JSON.parse(raw, (_, v) => (v?.$rahasia !== undefined ? open(v.$rahasia, 'rekening') : v)))
    : raw

export const blank = (): State => ({
  accounts: [], goods: [], orders: [], promos: [], stock: {}, costs: {}, bad: {}, badValue: {}, holds: [], moves: [],
  messages: [], requests: [], offers: [], purchases: [], supply: [], vouchers: [], voucherCommands: {}, allocations: [],
  expenses: [], openings: {}, closings: [], packs: [], audit: [], shares: [], rate: 0n, contact: '', company: '', seq: 0,
})

let state = blank(),
  rev = 0,
  highest = 0,
  rows = new Map<string, Saved>(),
  known = new WeakMap<object, string>()
const id = (kind: Kind, ref: string) => kind + '/' + ref

/** Satu pekerjaan dalam satu waktu per proses. Antarproses dijaga kunci baris `clock`. */
let turn: Promise<unknown> = Promise.resolve()
function exclusive<T>(work: () => Promise<T>): Promise<T> {
  const next = turn.then(work, work)
  turn = next.catch(() => undefined)
  return next
}
export function forget() {
  state = blank()
  rev = highest = 0
  rows = new Map()
  known = new WeakMap()
}

function rebuild(kinds: Iterable<Kind>) {
  const wanted = new Set(kinds)
  if (!wanted.size) return
  const groups = new Map<Kind, Saved[]>()
  for (const x of rows.values()) {
    if (!wanted.has(x.kind)) continue
    const group = groups.get(x.kind)
    if (group) group.push(x)
    else groups.set(x.kind, [x])
  }
  const target = state as unknown as Record<string, unknown>
  for (const kind of wanted) {
    const items = groups.get(kind) ?? []
    if (kind === 'settings') {
      for (const name of settings) delete target[name]
      Object.assign(target, { rate: 0n, contact: '', company: '', seq: 0 }, items[0]?.value)
    } else if ((maps as readonly string[]).includes(kind))
      target[kind] = Object.fromEntries(items.map((x) => [x.ref, x.value]))
    else {
      const newest = (front as readonly string[]).includes(kind)
      items.sort((a, b) => (newest ? b.pos - a.pos : a.pos - b.pos))
      for (const x of items) known.set(x.value as object, x.ref)
      target[kind] = items.map((x) => x.value)
    }
  }
}
async function catchUp(read: (sql: string, values: unknown[]) => Promise<Row[]>) {
  const fresh = await read('SELECT kind,ref,pos,rev,data FROM entities WHERE rev>?', [rev])
  const touched = new Set<Kind>()
  for (const x of fresh) {
    const kind = x.kind as Kind,
      ref = String(x.ref),
      json = x.data === null ? null : unguard(String(x.data))
    touched.add(kind)
    if (json === null) rows.delete(id(kind, ref))
    else rows.set(id(kind, ref), { kind, ref, pos: Number(x.pos), json, value: decode(json) })
    rev = Math.max(rev, Number(x.rev))
    highest = Math.max(highest, Number(x.pos))
  }
  rebuild(touched)
}

const pick = () =>
  Object.fromEntries(settings.map((k) => [k, state[k]]).filter(([, v]) => v !== undefined))
function differences(): Change[] {
  const changes: Change[] = [],
    seen = new Set<string>()
  const put = (kind: Kind, ref: string, value: unknown, place: () => number) => {
    const key = id(kind, ref),
      old = rows.get(key)
    seen.add(key)
    if (old && old.value === value && fixed.has(kind)) return
    const json = encode(value)
    if (old?.json !== json) changes.push({ kind, ref, pos: old?.pos ?? place(), json, value, before: old?.json })
    else if (old.value !== value) old.value = value
  }
  for (const kind of lists) {
    const items = (state[kind] ?? []) as object[],
      ordered = (front as readonly string[]).includes(kind) ? [...items].reverse() : items
    for (const x of ordered) {
      let ref = refs[kind]?.(x as never) ?? ('id' in x ? String(x.id) : known.get(x))
      let pos = 0
      const place = () => (pos ||= ++highest)
      if (ref === undefined) known.set(x, (ref = String(place())))
      if (seen.has(id(kind, ref))) throw new Error('Nomor ganda pada ' + kind + ' ' + ref)
      put(kind, ref, x, place)
    }
  }
  for (const kind of maps) for (const [ref, x] of Object.entries(state[kind] ?? {})) put(kind, ref, x, () => 0)
  put('settings', '0', pick(), () => 0)
  for (const [key, x] of rows)
    if (!seen.has(key)) changes.push({ kind: x.kind, ref: x.ref, pos: x.pos, json: null, value: undefined, before: x.json })
  return changes
}
function revert() {
  // Isi kembali dari salinan teks terakhir yang tersimpan. Yang tidak berubah dibiarkan.
  const touched = new Set<Kind>()
  let changes: Change[] | undefined
  try {
    changes = differences()
  } catch {
    changes = undefined
  }
  if (!changes) {
    for (const x of rows.values()) x.value = decode(x.json)
    rebuild([...lists, ...maps, 'settings'])
    return
  }
  for (const c of changes) {
    touched.add(c.kind)
    const old = rows.get(id(c.kind, c.ref))
    if (old) old.value = decode(old.json)
  }
  rebuild(touched)
}

/** Batas waktu yang terlewat dijalankan server sebelum data dibaca atau diubah. */
function overdue(now = Date.now()) {
  return state.orders.some(
    (o) =>
      (o.charge && !o.paid && o.stage === 'Verifikasi' && o.charge.expires <= now) ||
      (payDeadline(state, o) ?? Infinity) <= now,
  )
}
function sweep() {
  for (const o of state.orders)
    if (o.charge && !o.paid && o.stage === 'Verifikasi' && o.charge.expires <= Date.now()) cancelQr(state, o)
  expireOrders(state)
}

export type Work<T> = (s: State, link: Link) => T | Promise<T>
export type Effect = (changes: Change[], s: State, link: Link) => Promise<void>
const effects: Effect[] = [project]
/** Pekerjaan yang ikut transaksi setiap perubahan, seperti menyiapkan email. */
export const onChange = (effect: Effect) => effects.push(effect)

async function write<T>(work: Work<T>): Promise<T> {
  let pending: Change[] = []
  try {
    const result = await transaction(async (link) => {
      if (pending.length) revert()
      pending = []
      const [clock] = await link.query<Row[]>('SELECT rev,pos FROM clock WHERE id=1 FOR UPDATE')
      if (!clock) throw new Error('Database belum disiapkan.')
      if (Number(clock.rev) < rev) forget()
      await catchUp((sql, values) => link.query(sql, values))
      highest = Math.max(highest, Number(clock.pos))
      if (overdue()) sweep()
      const value = await work(state, link)
      for (const o of state.orders) recordPayment(state, o)
      pending = differences()
      if (pending.length) {
        const next = Number(clock.rev) + 1
        await link.batch(
          'INSERT INTO entities(kind,ref,pos,rev,data) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE rev=VALUES(rev),data=VALUES(data)',
          pending.map((c) => [c.kind, c.ref, c.pos, next, c.json === null ? null : guard(c.json)]),
        )
        await link.query('UPDATE clock SET rev=?,pos=? WHERE id=1', [next, highest])
        for (const effect of effects) await effect(pending, state, link)
      }
      return { value, next: pending.length ? Number(clock.rev) + 1 : rev }
    })
    for (const c of pending)
      if (c.json === null) rows.delete(id(c.kind, c.ref))
      else rows.set(id(c.kind, c.ref), { kind: c.kind, ref: c.ref, pos: c.pos, json: c.json, value: c.value })
    rev = Math.max(rev, result.next)
    return result.value
  } catch (error) {
    revert()
    throw error
  }
}
export const change = <T>(work: Work<T>) => exclusive(() => write(work))
/** Baca data terbaru. `use` harus selesai tanpa menunggu, supaya datanya tidak berubah di tengah jalan. */
export const read = <T>(use: (s: State, rev: number) => T) =>
  exclusive(async () => {
    // Database dikembalikan ke salinan yang lebih lama: ingatan server tidak berlaku lagi.
    const [clock] = await query<Row[]>('SELECT rev FROM clock WHERE id=1')
    if (Number(clock?.rev ?? 0) < rev) forget()
    await catchUp((sql, values) => query(sql, values))
    if (overdue()) await write(() => undefined)
    return use(state, rev)
  })
