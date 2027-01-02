import {
  canMonitor,
  canRead,
  consumesPromo,
  key,
  monitored,
  reserved,
  seller,
  stock,
  type Account,
  type Order,
  type State,
} from './domain.ts'
import { isBroadcast, isChat } from './messaging.ts'

/** Akun yang tidak boleh dilihat. Layar tetap bisa membaca indeksnya tanpa mendapat data apa pun. */
const hidden = (id: number): Account => ({
  id,
  role: 6,
  name: 'Akun lain',
  email: '',
  phone: '',
  address: '',
  branch: '',
  bank: '',
  nickname: '',
  active: false,
  archived: true,
  hide: false,
  cart: {},
  till: {},
  epoch: 0,
  read: [],
})

/** Pembeli tidak pernah menerima HPP penjual maupun catatan kasirnya. */
function forBuyer(o: Order): Order {
  return {
    ...o,
    shiftId: undefined,
    saleKey: undefined,
    lines: o.lines.map((l) => ({ ...l, cost: 0n })),
    ...(o.adjustments && { adjustments: o.adjustments.map((x) => ({ ...x, cost: 0n })) }),
  }
}
/** Leader memantau kegiatan anggota: kapan dan berapa banyak, tanpa nominal, alamat, atau bukti bayar. */
const forLeader = (o: Order): Order => ({
  id: o.id,
  buyer: o.buyer,
  seller: o.seller,
  origin: o.origin,
  stage: o.stage,
  time: o.time,
  paid: o.paid,
  received: o.received,
  shipped: o.shipped,
  shippedAt: o.shippedAt,
  refund: o.refund === undefined ? undefined : 1n,
  source: o.source,
  ship: o.ship,
  method: o.method,
  pos: false,
  revision: o.revision,
  sellerLabel: o.sellerLabel,
  lines: o.lines.map((l) => ({ ...l, price: 0n, standard: 0n, cost: 0n, discount: 0n })),
  address: '',
  bank: '',
  fee: 0n,
  discount: 0n,
  credit: 0n,
  total: 0n,
  notes: [],
})

/**
 * Isi State yang boleh diterima satu akun. Semua yang tidak disebut di sini tidak dikirim.
 * Akun dan produk Supplier dikirim tanpa lubangnya; `expand` mengisinya kembali di browser.
 */
export function view(s: State, a: Account): State {
  const admin = a.role === 0,
    supplier = a.role === 5,
    store = seller(a)
  const base = {
    rate: s.rate,
    payHours: s.payHours,
    needsQuote: s.needsQuote,
    zoneRates: s.zoneRates,
    regional: s.regional,
    contact: s.contact,
    company: s.company,
    evidenceRequired: s.evidenceRequired,
    holidays: s.holidays,
    seq: 0,
  }
  if (admin) {
    return {
      ...s,
      voucherCommands: {},
      ...base,
      accounts: s.accounts.map((x) =>
        x === a ? x : { ...x, cart: {}, till: {}, held: undefined, tillInvalid: undefined, addresses: undefined },
      ),
      moves: s.moves.filter((m) => m.owner === a.id),
      holds: s.holds?.filter((m) => m.owner === a.id),
      expenses: s.expenses.filter((x) => x.owner === a.id),
      messages: s.messages.filter(
        (m) => m.to.includes(a.id) || m.sender === a.id || isBroadcast(s, m) || isChat(s, m),
      ),
    }
  }
  const mine = (o: Order) => canRead(a, o)
  const watched = new Set<Order>()
  if (a.role === 2)
    for (const x of s.accounts) if (x !== a && canMonitor(a, x)) for (const o of monitored(s, a, x)) watched.add(o)
  const orders = supplier
    ? []
    : s.orders.flatMap((o) =>
        mine(o) ? [o.seller === a.id ? o : forBuyer(o)] : watched.has(o) ? [forLeader(o)] : [],
      )

  // Siapa saja yang muncul di layar akun ini, dan sejauh mana.
  const partners = new Set([0, store])
  const messages = s.messages
    .filter((m) => m.to.includes(a.id) || m.sender === a.id)
    .map((m) => ({ ...m, to: m.sender === a.id ? m.to : [a.id] }))
  for (const m of messages) if (m.sender !== undefined) partners.add(m.sender)
  const buyers = new Set<number>()
  for (const o of orders) {
    if (o.seller === a.id) buyers.add(o.buyer)
    else partners.add(o.seller)
    if (o.origin !== undefined) partners.add(o.origin)
  }
  const packs = s.packs.filter((x) => x.to === a.id || x.by === a.id)
  for (const x of packs) partners.add(x.by).add(x.to)
  if (a.inviter !== undefined) partners.add(a.inviter)
  if (a.assigned !== undefined) partners.add(a.assigned)
  const sent = new Set(messages.filter((m) => m.sender === a.id).map((m) => m.id))
  const accounts = s.accounts.flatMap((x): Account[] => {
    if (x === a) return [x]
    const card = {
      ...hidden(x.id),
      role: x.role,
      name: x.name,
      branch: x.branch,
      active: x.active,
      archived: x.archived,
      replacedBy: x.replacedBy,
      branchOwner: x.branchOwner,
    }
    if (canMonitor(a, x))
      return [
        {
          ...card,
          phone: x.phone,
          joined: x.joined,
          placed: x.placed,
          inviter: x.inviter,
          assigned: x.assigned,
          verified: x.verified,
          restrictions: x.restrictions?.map((r) => ({ ...r, reason: '' })),
        },
      ]
    const read = x.read.filter((id) => sent.has(id))
    if (partners.has(x.id))
      return [
        {
          ...card,
          read,
          ...(x.id === store && {
            address: x.address,
            phone: x.phone,
            bank: x.bank,
            qris: x.qris && { ...x.qris, text: '', nmid: undefined },
          }),
        },
      ]
    if (buyers.has(x.id)) return [{ ...card, phone: x.phone }]
    // Nama cabang dipakai di pilihan pindah cabang dan afiliasi.
    return x.role === 1 && a.role !== 6 && !supplier ? [card] : []
  })

  const supply = supplier ? s.supply.filter((x) => x.supplier === a.id) : []
  const linked = new Set(supply.map((x) => x.product))
  const tiers = a.role === 1 ? [0, 1, 2, 3] : [0, supplier || a.role === 6 ? 0 : a.role]
  const only = (prices: bigint[]) => prices.map((p, i) => (tiers.includes(i) ? p : 0n))
  const goods = s.goods.map((g) => ({
    ...g,
    prices: supplier ? g.prices.map(() => 0n) : only(g.prices),
    history: supplier || a.role === 6 ? [] : g.history.map(only),
  }))

  const own = <T,>(rows: Record<string, T> | undefined) =>
    Object.fromEntries(Object.entries(rows ?? {}).filter(([k]) => k.startsWith(a.id + ':')))
  const stocks: Record<string, number> = own(s.stock)
  const partial = { orders } as State
  for (const g of s.goods)
    if (supplier ? linked.has(g.id) : store !== a.id)
      // Pesanan orang lain tidak dikirim, jadi stok penjual dikirim sudah dikurangi pesanan itu.
      stocks[key(store, g.id)] = supplier
        ? stock(s, 0, g.id)
        : stock(s, store, g.id) - reserved(s, store, g.id) + reserved(partial, store, g.id)

  const vouchers = s.vouchers.filter((v) => v.owner === a.id),
    sources = new Set(vouchers.map((v) => v.source)),
    visible = new Set(orders.filter(mine).map((o) => o.id))
  return {
    ...base,
    accounts,
    goods,
    orders,
    promos: s.promos
      .filter((p) => p.role === a.role)
      .map((p) => ({
        ...p,
        quota: p.quota - s.orders.filter((o) => o.promo === p.code && !mine(o) && consumesPromo(o)).length,
      })),
    stock: stocks,
    costs: own(s.costs),
    bad: own(s.bad),
    badValue: own(s.badValue),
    holds: s.holds?.filter((m) => m.owner === a.id),
    moves: s.moves.filter((m) => m.owner === a.id),
    messages,
    requests: s.requests.filter((r) => r.by === a.id && !r.web),
    offers: supplier ? s.offers.filter((x) => s.supply[x.item]?.supplier === a.id) : [],
    purchases: supplier ? s.purchases.filter((x) => x.supplier === a.id).map((x) => ({ ...x, reviews: undefined })) : [],
    supply,
    vouchers,
    allocations: s.allocations.filter((x) => sources.has(x.source)),
    expenses: s.expenses.filter((x) => x.owner === a.id),
    openings: s.openings?.[a.id] && { [a.id]: s.openings[a.id]! },
    closings: s.closings?.filter((x) => x.owner === a.id),
    packs,
    audit: [],
    shares: s.shares?.filter((x) => visible.has(x.order) || x.owner === a.id),
  }
}

/** Kembalikan posisi akun dan produk Supplier yang tidak dikirim, karena layar membacanya lewat nomor. */
export function expand(s: State): State {
  const accounts: Account[] = []
  for (const x of s.accounts) accounts[x.id] = x
  for (let i = 0; i < accounts.length; i++) accounts[i] ??= hidden(i)
  const supply: State['supply'] = []
  for (const x of s.supply) supply[x.id] = x
  for (let i = 0; i < supply.length; i++)
    supply[i] ??= { supplier: -1, id: i, name: '', unit: '', price: 0n, sku: '', product: -1 }
  return { ...s, accounts, supply }
}

/** Katalog web utama untuk pengunjung tanpa akun. */
export function storefront(s: State) {
  return {
    company: s.company,
    contact: s.contact,
    goods: s.goods
      .filter((g) => g.active)
      .map((g) => ({
        id: g.id,
        name: g.name,
        sku: g.sku,
        category: g.category,
        brand: g.brand,
        unit: g.unit,
        photo: g.photo,
        price: g.prices[0] ?? 0n,
        left: Math.max(0, stock(s, 0, g.id) - reserved(s, 0, g.id)),
        story: g.story,
      })),
  }
}
export type Storefront = ReturnType<typeof storefront>
