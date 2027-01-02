import { useEffect, useState, useSyncExternalStore } from 'react'
import { del, get, set } from 'idb-keyval'
import { showcase } from '@ara/core/catalog'
import { decode, encode } from '@ara/core/codec'
import { commands, execute, type CommandInput, type CommandName, type CommandResult } from '@ara/core/commands'
import { available, type State } from '@ara/core/domain'
import { expand, type Storefront } from '@ara/core/view'

/*
 * Satu-satunya pintu ke server. Layar membaca `State` dan mengirim perintah bernama.
 * Aturan bisnis di browser hanya dipakai untuk tampilan cepat, keputusan akhir tetap di server.
 */

/** Ditolak server, dengan pesan yang boleh dibaca pengguna. */
export class Refused extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}
/** Server tidak terjangkau. Belum tentu gagal tersimpan, jadi permintaan yang sama dikirim ulang dengan kunci yang sama. */
export class Unreachable extends Error {
  constructor() {
    super('Tidak ada koneksi. Perubahan belum tersimpan.')
  }
}
async function request(path: string, init: RequestInit = {}) {
  let answer: Response
  try {
    answer = await fetch('/api/v1/' + path, {
      credentials: 'same-origin',
      signal: AbortSignal.timeout(30_000),
      ...init,
      headers: { 'X-ARA': '1', ...init.headers },
    })
  } catch {
    throw new Unreachable()
  }
  const text = await answer.text()
  let content: unknown
  try {
    content = text ? decode<unknown>(text) : undefined
  } catch {
    throw new Unreachable()
  }
  if (!answer.ok) {
    if (answer.status >= 502) throw new Unreachable()
    const message = (content as { pesan?: string } | undefined)?.pesan
    throw new Refused(message ?? 'Ada gangguan di server. Coba lagi sebentar.', answer.status)
  }
  return content
}
export const ask = <T>(path: string) => request(path) as Promise<T>
export const tell = <T = { ok: true }>(path: string, data: unknown = {}) => {
  const body = encode(data)
  // Perubahan kecil tetap sampai walau halaman langsung ditutup.
  return request(path, {
    method: 'POST', body, keepalive: body.length < 8000, headers: { 'Content-Type': 'application/json' },
  }) as Promise<T>
}

/* ------------------------------------------------------------------ Data */
type Answer = { akun: number; rev: number; tanda: Record<string, string>; isi?: Record<string, unknown[]>; hasil?: unknown }
export type Snapshot = {
  /** `memuat` sebelum jawaban pertama, `tamu` tanpa sesi, `putus` bila server tidak terjangkau dan belum ada data. */
  phase: 'memuat' | 'tamu' | 'masuk' | 'putus'
  id: number
  s: State
}
const newestFirst = [
  'orders', 'promos', 'holds', 'moves', 'messages', 'requests', 'offers', 'purchases', 'expenses', 'packs', 'audit', 'shares',
] as const
const empty = (): State => ({
  accounts: [], goods: [], orders: [], promos: [], stock: {}, costs: {}, bad: {}, badValue: {}, holds: [], moves: [],
  messages: [], requests: [], offers: [], purchases: [], supply: [], vouchers: [], voucherCommands: {}, allocations: [],
  expenses: [], openings: {}, closings: [], packs: [], audit: [], shares: [], rate: 0n, contact: '', company: 'ARA Innovation', seq: 0,
})
/** Cerita parfum tetap terbaca sebelum harga dan stoknya tiba. */
function shelf(shop?: Storefront): State {
  const s = empty()
  if (!shop) {
    s.goods = showcase.map((g, i) => ({ ...g, id: i, sku: '', active: true, prices: [0n, 0n, 0n, 0n, 0n], history: [] }))
    return s
  }
  s.company = shop.company
  s.contact = shop.contact
  for (const { price, left, ...g } of shop.goods) {
    s.goods[g.id] = { ...g, active: true, limit: 0, prices: [price, 0n, 0n, 0n, 0n], history: [] }
    s.stock['0:' + g.id] = left
  }
  for (let i = 0; i < s.goods.length; i++)
    s.goods[i] ??= {
      id: i, name: '', sku: '', category: '', unit: '', photo: '', active: false, limit: 0, prices: [0n, 0n, 0n, 0n, 0n], history: [],
    }
  return s
}

let parts: Record<string, unknown[]> = {},
  marks: Record<string, string> = {},
  base: State | undefined,
  snapshot: Snapshot = { phase: 'memuat', id: -1, s: shelf() }
const listeners = new Set<() => void>()
const publish = (next: Snapshot) => {
  snapshot = next
  for (const x of listeners) x()
}
export const useServer = () =>
  useSyncExternalStore(
    (on) => {
      listeners.add(on)
      return () => void listeners.delete(on)
    },
    () => snapshot,
  )
export const current = () => snapshot

/** Perintah yang sudah tampil di layar tetapi belum dijawab server. */
type Pending = { name: CommandName; input: Record<string, unknown>; sent: boolean; key: string }
let waiting: Pending[] = []
/** Nota tunai yang dibuat saat tanpa koneksi. Tersimpan di perangkat sampai server menerimanya. */
export type Sale = { local: number; input: CommandInput<'pos.sell'>; issue?: string }
let sales: Sale[] = []
export const localNumber = 9_000_000
/** Nomor sementara nota offline ke nomor asli dari server. */
export const renumbered = new Map<number, number>()
const salesKey = (id: number) => 'kasir/' + id + '/nota',
  deskKey = (id: number) => 'kasir/' + id + '/katalog'
let failed: (message: string) => void = () => {}
export const onIssue = (listener: typeof failed) => {
  failed = listener
}

/** Perintah instan hanya mengubah akun sendiri, jadi cukup akun itu yang disalin. Dijaga uji di akses.test.mjs. */
function personal(s: State, id: number): State {
  const accounts = s.accounts.slice()
  accounts[id] = structuredClone(accounts[id]!)
  return { ...s, accounts }
}
function show() {
  if (!base) return
  const id = snapshot.id
  let s = base
  if (waiting.length || sales.length) {
    s = sales.length ? structuredClone(base) : personal(base, id)
    for (const x of sales) recordOffline(s, id, x)
    for (const x of waiting)
      try {
        execute(s, id, x.name, x.input)
      } catch {
        /* Server yang memutuskan. */
      }
  }
  publish({ phase: 'masuk', id, s })
}
function recordOffline(s: State, id: number, sale: Sale) {
  try {
    if (s.orders.some((o) => o.saleKey === sale.input.key)) return
    s.seq = sale.local - 1
    const n = execute(s, id, 'pos.sell', sale.input),
      o = s.orders.find((x) => x.id === n)
    if (o) o.queue = sale.issue ? 'conflict' : 'pending'
  } catch {
    /* Tetap terlihat di antrean kasir. */
  }
}
function take(answer: Answer) {
  if (!answer.tanda) return
  const changed = answer.akun !== snapshot.id || snapshot.phase !== 'masuk' || Object.keys(answer.isi ?? {}).length > 0
  for (const [k, v] of Object.entries(answer.isi ?? {})) parts[k] = v
  const gone = Object.keys(parts).filter((k) => !(k in answer.tanda))
  for (const k of gone) delete parts[k]
  marks = answer.tanda
  if (!changed && !gone.length) return
  const s = { ...empty(), ...(parts.lain as unknown as Partial<State>) } as State & Record<string, unknown[]>
  const pieces = Object.keys(parts)
    .filter((k) => k !== 'lain')
    .map((k) => k.split('.') as [string, string])
    .sort((a, b) => +a[1] - +b[1])
  for (const [name, n] of pieces) (s[name] ??= []).push(...parts[name + '.' + n]!)
  for (const name of newestFirst) (s[name] as unknown[] | undefined)?.reverse()
  base = expand(s)
  snapshot = { ...snapshot, phase: 'masuk', id: answer.akun }
  show()
  void keepDesk()
}

/** Satu permintaan data dalam satu waktu, supaya jawaban lama tidak menimpa yang baru. */
let chain: Promise<unknown> = Promise.resolve()
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const next = chain.then(work, work)
  chain = next.catch(() => undefined)
  return next
}
async function leave() {
  parts = {}
  marks = {}
  base = undefined
  waiting = []
  sales = []
  publish({ phase: 'tamu', id: -1, s: snapshot.phase === 'tamu' ? snapshot.s : shelf() })
  try {
    const shop = await ask<Storefront>('public/katalog')
    if (snapshot.phase === 'tamu') publish({ ...snapshot, s: shelf(shop) })
  } catch {
    /* Cerita parfum tetap tampil, harga menyusul saat koneksi kembali. */
  }
}
let shop = shelf()
/** Katalog publik untuk web utama selama ada akun yang masuk. */
export function useShop(open: boolean) {
  const [now, set] = useState(shop)
  useEffect(() => {
    if (!open) return
    let live = true
    const load = () =>
      ask<Storefront>('public/katalog').then(
        (x) => {
          shop = shelf(x)
          if (live) set(shop)
        },
        () => undefined,
      )
    void load()
    const timer = setInterval(load, 20_000)
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [open])
  return now
}
/** Muat atau segarkan data. Aman dipanggil kapan saja. */
export const refresh = () =>
  inTurn(async () => {
    try {
      const answer = (await tell<unknown>('data', { tanda: marks })) as Answer
      if (answer.akun !== snapshot.id) await openDesk(answer.akun)
      take(answer)
    } catch (e) {
      if (e instanceof Refused && e.status === 401) return leave()
      if (snapshot.phase === 'memuat' || snapshot.phase === 'putus') await offlineDesk()
      else if (!(e instanceof Unreachable)) throw e
    }
  })

/* ------------------------------------------------------------------ Perintah */
type Merge = (old: Record<string, unknown>, next: Record<string, unknown>) => Record<string, unknown> | undefined
/** Ketukan beruntun digabung, jadi menambah dua puluh botol tidak menjadi dua puluh permintaan. */
const merges: Partial<Record<CommandName, Merge>> = {
  'cart.set': (old, next) => {
    const items = new Map([...(old.items as { id: number }[]), ...(next.items as { id: number }[])].map((x) => [x.id, x]))
    return { items: [...items.values()] }
  },
  'pos.till': (old, next) => (old.id === next.id ? next : undefined),
  'pos.label': (_, next) => next,
  'profile.hide': (_, next) => next,
}
const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('ara')
channel?.addEventListener('message', () => void refresh())
const announce = () => channel?.postMessage('berubah')

/** Kunci permintaan yang gagal di jalan, dipakai lagi saat pengguna mencoba ulang isian yang sama. */
const retries = new Map<string, string>()
const running = new Map<string, Promise<unknown>>()
async function send(name: CommandName, input: unknown, key: string) {
  const answer = (await tell<unknown>('perintah', { nama: name, isi: input, kunci: key, tanda: marks })) as Answer
  if (answer.akun === undefined) void refresh()
  return answer
}
export function run<K extends CommandName>(name: K, input: CommandInput<K>): Promise<CommandResult<K>> {
  const given = input as Record<string, unknown>
  if (commands[name].instant) return instant(name, given) as Promise<CommandResult<K>>
  const print = name + encode(input),
    twice = running.get(print)
  // Klik ganda menunggu jawaban yang sama.
  if (twice) return twice as Promise<CommandResult<K>>
  const key = retries.get(print) ?? crypto.randomUUID()
  const work = inTurn(async () => {
    try {
      const answer = await send(name, input, key)
      retries.delete(print)
      take(answer)
      announce()
      return answer.hasil as CommandResult<K>
    } catch (e) {
      if (e instanceof Unreachable) retries.set(print, key)
      else retries.delete(print)
      if (e instanceof Refused && e.status === 401) await leave()
      throw e
    }
  }).finally(() => running.delete(print))
  running.set(print, work)
  return work
}
async function instant(name: CommandName, input: Record<string, unknown>) {
  if (!base) throw new Refused('Sesi berakhir. Silakan masuk kembali.', 401)
  const { id, s } = snapshot,
    draft = personal(s, id),
    value = execute(draft, id, name, input)
  publish({ phase: 'masuk', id, s: draft })
  const last = waiting.at(-1),
    joined = last && !last.sent && last.name === name ? merges[name]?.(last.input, input) : undefined
  if (last && joined) {
    last.input = joined
    return value
  }
  const entry: Pending = { name, input, sent: false, key: crypto.randomUUID() }
  waiting.push(entry)
  void inTurn(async () => {
    if (!waiting.includes(entry)) return
    entry.sent = true
    const done = () => {
      waiting = waiting.filter((x) => x !== entry)
    }
    try {
      const answer = await send(name, entry.input, entry.key)
      done()
      take(answer)
      announce()
    } catch (e) {
      if (e instanceof Unreachable && desk(name)) return void (entry.sent = false) // keranjang kasir tetap jalan tanpa koneksi
      done()
      if (e instanceof Refused && e.status === 401) return leave()
      show()
      failed((e as Error).message)
    }
  })
  return value
}
const desk = (name: string) => name.startsWith('pos.')

/* ------------------------------------------------------------------ Kasir tanpa koneksi */
type Desk = { s: State; at: number }
let deskSaved = 0
/** Hanya data kasir sendiri: katalog, stok, dan shift. Pesanan dan pelanggan tidak ikut tersimpan. */
async function keepDesk() {
  const { id, s } = snapshot,
    a = s.accounts[id]
  if (!base || !a || a.role > 4 || sales.length || Date.now() - deskSaved < 15_000) return
  deskSaved = Date.now()
  const accounts = [] as State['accounts']
  accounts[id] = { ...a, bank: '', address: '', email: '', phone: '', addresses: undefined, cart: {}, qris: undefined, link: undefined }
  const small: State = {
    ...empty(),
    company: s.company,
    contact: s.contact,
    goods: s.goods.map((g) => ({ ...g, prices: [g.prices[0] ?? 0n, 0n, 0n, 0n, 0n], history: [] })),
    stock: Object.fromEntries(s.goods.map((g) => [id + ':' + g.id, available(s, id, g.id)])),
    accounts: accounts.filter(Boolean),
  }
  await set(deskKey(id), encode({ s: small, at: Date.now() } satisfies Desk)).catch(() => undefined)
  localStorage.setItem('ara.kasir', String(id))
}
async function openDesk(id: number) {
  sales = ((await get<Sale[]>(salesKey(id)).catch(() => undefined)) ?? []) as Sale[]
  waiting = []
}
/** Halaman dibuka tanpa koneksi. Kasir yang terakhir masuk di perangkat ini tetap bisa berjualan tunai. */
async function offlineDesk() {
  const id = Number(localStorage.getItem('ara.kasir') ?? -1),
    raw = id < 0 ? undefined : await get<string>(deskKey(id)).catch(() => undefined)
  const saved = raw && decode<Desk>(raw)
  if (!saved || Date.now() - saved.at > 86_400_000) return publish({ ...snapshot, phase: 'putus' })
  await openDesk(id)
  base = expand(saved.s)
  snapshot = { phase: 'masuk', id, s: base }
  show()
}
/** Catat penjualan tunai di perangkat, lalu kirim begitu tersambung. */
export async function sellOffline(input: Omit<CommandInput<'pos.sell'>, 'at' | 'lines'>) {
  const { id, s } = snapshot,
    a = s.accounts[id]!
  const sale: Sale = {
    local: Math.max(localNumber, ...sales.map((x) => x.local)) + 1,
    input: {
      ...input, at: Date.now(), label: a.tillLabel || undefined,
      lines: Object.entries(a.till).map(([n, l]) => ({ id: Number(n), qty: l.qty, price: l.price })),
    },
  }
  const draft = structuredClone(s)
  draft.seq = sale.local - 1
  execute(draft, id, 'pos.sell', sale.input)
  await set(salesKey(id), [...sales, sale])
  sales = [...sales, sale]
  // Keranjangnya sudah menjadi nota.
  const mine = base!.accounts[id]!
  mine.till = {}
  mine.tillLabel = undefined
  waiting = waiting.filter((x) => !desk(x.name))
  show()
  return sale.local
}
export const offlineSales = () => sales
let sending = false
export async function sendSales() {
  if (sending || !sales.length || snapshot.phase !== 'masuk') return
  sending = true
  const id = snapshot.id
  try {
    await inTurn(async () => {
      for (const sale of sales) {
        try {
          const answer = await send('pos.sell', sale.input, sale.input.key)
          renumbered.set(sale.local, answer.hasil as number)
          sales = sales.filter((x) => x !== sale)
          await set(salesKey(id), sales)
          take(answer)
        } catch (e) {
          if (e instanceof Unreachable) return
          if (e instanceof Refused && [401, 429].includes(e.status)) return
          sale.issue = (e as Error).message
          await set(salesKey(id), sales)
        }
      }
    })
    show()
    announce()
  } finally {
    sending = false
  }
}
/** Nota yang ditolak server dan sudah dicocokkan dengan uang di laci. Alasannya dicatat server dulu. */
export async function dropSale(local: number, note: string) {
  const sale = sales.find((x) => x.local === local)
  if (!sale) return
  await run('pos.drop', { key: sale.input.key, total: sale.input.total, at: sale.input.at!, note })
  sales = sales.filter((x) => x.local !== local)
  await set(salesKey(snapshot.id), sales)
  show()
}

/* ------------------------------------------------------------------ Sesi */
/** Ambil data akun yang baru saja masuk. */
export async function entered() {
  parts = {}
  marks = {}
  await refresh()
  announce()
  return snapshot
}
export async function signOut() {
  const id = snapshot.id
  if (sales.length) throw new Error('Masih ada nota offline. Sambungkan internet dulu supaya terkirim.')
  await tell('auth/keluar')
  await Promise.all([del(salesKey(id)), del(deskKey(id))]).catch(() => undefined)
  localStorage.removeItem('ara.kasir')
  sessionStorage.clear()
  await inTurn(leave)
  announce()
}
/** Segarkan tiap 20 detik selama halaman terlihat, dan segera saat kembali dibuka atau tersambung. */
export function keepFresh() {
  const visit = () => {
    if (document.visibilityState === 'visible') void refresh().then(sendSales).catch(() => undefined)
  }
  const timer = setInterval(visit, 20_000)
  document.addEventListener('visibilitychange', visit)
  addEventListener('online', visit)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', visit)
    removeEventListener('online', visit)
  }
}

/* ------------------------------------------------------------------ Berkas */
const biggest = 4_000_000,
  side = 1600
/** Foto HP dikecilkan di perangkat, jadi pengunggahan tetap cepat di sinyal lemah. */
async function shrink(file: File): Promise<Blob> {
  if (file.type === 'application/pdf' || file.size < 400_000) return file
  try {
    const picture = await createImageBitmap(file, { imageOrientation: 'from-image' }),
      scale = Math.min(1, side / Math.max(picture.width, picture.height)),
      canvas = document.createElement('canvas')
    canvas.width = Math.round(picture.width * scale)
    canvas.height = Math.round(picture.height * scale)
    canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height)
    picture.close()
    return (await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85))) ?? file
  } catch {
    return file
  }
}
export async function upload(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type))
    throw new Error('Gunakan foto JPG, PNG, WebP, atau dokumen PDF.')
  const body = await shrink(file)
  if (body.size > biggest) throw new Error('Berkas terlalu besar. Batasnya 4 MB.')
  const { berkas } = (await request('berkas', {
    method: 'POST', body, headers: { 'Content-Type': 'application/octet-stream' },
  })) as { berkas: string }
  return berkas
}
