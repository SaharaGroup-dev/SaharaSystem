import { log } from './audit.ts'
import { canRead, ensure, markRead, type Account, type Message, type Order, type State } from './domain.ts'

/** Mitra yang boleh bercakap dengan Admin Pusat. Supplier dan pelanggan tidak termasuk. */
export const isPartner = (x?: Account): x is Account => !!x && x.role > 0 && x.role < 5
/** Percakapan pribadi. Siaran punya daftar sendiri dan tidak bisa dibalas. */
export const isChat = (s: State, m: Message) =>
  m.route === 'mail' && !m.broadcast && (m.to.length === 1 || isPartner(s.accounts[m.sender ?? 0]))
export const isBroadcast = (s: State, m: Message) => m.route === 'mail' && !isChat(s, m)
const partnerOf = (s: State, m: Message) => (isPartner(s.accounts[m.sender ?? 0]) ? m.sender! : m.to[0]!)
/** Isi percakapan satu mitra, dari yang paling lama. */
export const thread = (s: State, partner: number) =>
  s.messages.filter((m) => isChat(s, m) && partnerOf(s, m) === partner).reverse()
/** Pesan terakhir setiap percakapan. */
export function lastMessages(s: State) {
  const last = new Map<number, Message>()
  for (const m of s.messages)
    if (isChat(s, m) && !last.has(partnerOf(s, m))) last.set(partnerOf(s, m), m)
  return last
}
const unseen = (a: Account, m: Message) => m.to.includes(a.id) && !m.removedAt && !a.read.includes(m.id)
export const unreadChat = (s: State, a: Account, partner: number) =>
  thread(s, partner).filter((m) => unseen(a, m)).length
/** Jumlah pesan mitra yang belum dibuka Admin Pusat. */
export const unreadChats = (s: State, a: Account) =>
  s.messages.filter((m) => isChat(s, m) && isPartner(s.accounts[m.sender ?? 0]) && unseen(a, m)).length
/** Mitra yang pesan terakhirnya belum dibalas. */
export const awaiting = (s: State) =>
  [...lastMessages(s)].filter(([id, m]) => m.sender === id && !m.removedAt).map(([id]) => id)
/** Pesanan yang boleh dilihat kedua pihak, jadi lampiran tidak membuka data pihak lain. */
export const shareable = (s: State, partner: Account, o: Order) =>
  canRead(partner, o) && s.accounts.some((x) => x.role === 0 && x.active && canRead(x, o))

export function sendChat(
  s: State,
  actor: Account,
  d: {
    to?: number
    text?: string
    title?: string
    file?: string
    order?: number
    destination?: string
    popup?: boolean
  },
) {
  const partner = actor.role ? actor : s.accounts[d.to ?? -1]
  ensure(
    actor.active && !actor.archived && isPartner(partner) && partner.active && !partner.archived,
    'Percakapan ini tidak tersedia.',
  )
  const text = d.text?.trim() ?? ''
  ensure(text || d.file || d.order, 'Tulis pesan atau lampirkan berkas.')
  ensure(text.length <= 2000, 'Pesan paling panjang 2.000 huruf.')
  if (d.order) {
    const o = s.orders.find((x) => x.id === d.order)
    ensure(o && shareable(s, partner, o), 'Pesanan ini tidak bisa dilampirkan.')
  }
  const to = actor.role
    ? s.accounts.filter((x) => x.role === 0 && x.active && !x.archived).map((x) => x.id)
    : [partner.id]
  ensure(to.length, 'Admin Pusat belum tersedia.')
  s.messages.unshift({
    id: ++s.seq,
    sender: actor.id,
    broadcast: false,
    to,
    title: d.title?.trim() || 'Pesan dari ' + (actor.role ? actor.name : 'Admin Pusat'),
    text,
    time: Date.now(),
    route: 'mail',
    file: d.file,
    order: d.order,
    destination: actor.role ? undefined : d.destination,
    popup: !actor.role && !!d.popup,
  })
}
/** Membuka percakapan menandai semua pesannya sudah dibaca. */
export function readChat(s: State, actor: Account, partner: number) {
  ensure(actor.role === 0 || actor.id === partner, 'Percakapan ini tidak tersedia.')
  for (const m of thread(s, partner)) if (unseen(actor, m)) markRead(actor, m.id)
}
export function removeChat(s: State, actor: Account, id: number) {
  const m = s.messages.find((x) => x.id === id)
  ensure(m && isChat(s, m) && m.sender === actor.id && !m.removedAt, 'Pesan tidak bisa dihapus.')
  m.removedAt = Date.now()
  m.title = m.text = 'Pesan dihapus'
  m.file = m.destination = m.order = undefined
  m.popup = false
  log(s, actor, 'Hapus pesan', 'Pesan #' + m.id)
}
