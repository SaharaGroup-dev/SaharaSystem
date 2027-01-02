import { log, type Audit } from './audit.ts'
import { dynamicQr } from './qris.ts'
export const personas = [
  'Admin Pusat',
  'Kepala Cabang',
  'Leader',
  'Agen Terafiliasi',
  'Agen Independen',
  'Supplier',
  'Pelanggan',
] as const
export type Restriction = {
  id: number
  reason: string
  from: string
  until: string
  rights: string[]
  revoked?: number
}
// Indeks persona memisahkan dua tampilan Agen. Keduanya memakai peran bisnis AGEN.
export const businessRoles = [
  'ADMIN_PUSAT',
  'KEPALA_CABANG',
  'LEADER',
  'AGEN',
  'AGEN',
  'SUPPLIER',
  'PELANGGAN',
] as const
export type Role = 0 | 1 | 2 | 3 | 4 | 5 | 6
export type Cart = Record<number, { qty: number; price: bigint; packs?: number[] }>
export type Shift = {
  id: number
  opening: bigint
  started: number
  entries: { at: number; value: bigint; reason: string }[]
  report?: { at: number; expected: bigint; actual: bigint; note: string; count: number; gross: bigint }
}
export type Account = {
  qris?: { text: string; name: string; provider: string; nmid?: string; active: boolean }
  shifts?: Shift[]
  id: number
  role: Role
  name: string
  email: string
  address: string
  phone: string
  bank: string
  branch: string
  active: boolean
  archived: boolean
  joined?: number
  opname?: number
  restrictions?: Restriction[]
  assigned?: number
  branchOwner?: number
  placed?: number
  replacedBy?: number
  hide: boolean
  cart: Cart
  till: Cart
  tillInvalid?: Record<number, string>
  cartRevision?: number
  dismissed?: number[]
  tillLabel?: string
  held?: { id: number; actor: number; role: Role; label: string; time: number; cart: Cart }[]
  inviter?: number
  epoch: number
  link?: { id: number; deadline: number; kind: string }
  pendingRecovery?: boolean
  verified?: boolean
  /** Dipakai untuk masuk selain email dan nomor HP. Pelanggan tidak memilikinya. */
  username?: string
  /** Tujuan kirim yang disimpan, terbaru di depan. */
  addresses?: Address[]
  read: number[]
  readAt?: Record<number, number>
  nickname: string
}
export const brands = ['ARASS & Co', 'XANARA'] as const
export type Brand = (typeof brands)[number]
export type Product = {
  id: number
  name: string
  sku: string
  category: string
  unit: string
  photo: string
  prices: bigint[]
  history: bigint[][]
  active: boolean
  limit: number
  brand?: Brand
  /** Cerita untuk web utama. Hanya ada pada produk yang tampil di sana. */
  story?: {
    key: 'MATARA' | 'MAJES' | 'SEVRA' | 'SERUM' | 'SOAP' | 'SUNSCREEN' | 'MIST'
    tagline: string
    text: string
    notes: [string, string][]
  }
}
export type Line = {
  product: number
  name: string
  qty: number
  price: bigint
  standard: bigint
  cost: bigint
  discount: bigint
  returned: number
}
export type Stage =
  | 'Perlu tarif'
  | 'Tinjau pesanan'
  | 'Persetujuan cabang'
  | 'Persetujuan pusat'
  | 'Konfirmasi ongkir'
  | 'Menunggu pembayaran'
  | 'Verifikasi'
  | 'Lunas'
  | 'Dikirim'
  | 'Gagal antar'
  | 'Siap diambil'
  | 'Selesai'
  | 'Batal'
  | 'Retur diajukan'
  | 'Menunggu refund'
  | 'Penggantian'
  | 'Pengganti dikirim'
  | 'Refund selesai'
export type Address = {
  recipient: string
  phone: string
  address: string
  district: string
  region: string
  postcode: string
  extra: string
}
export type DocumentKind = 'invoice' | 'receipt'
export type PaymentRecord = {
  id: number
  revision: number
  company: string
  seller: string
  customer: string
  issued: number
  paid: number
  source: string
  method: string
  bank: string
  address: string
  lines: Pick<Line, 'name' | 'price' | 'qty'>[]
  fee: bigint
  discount: bigint
  credit: bigint
  total: bigint
  cash?: bigint
}
export type DocumentLink = {
  owner: number
  order: number
  revision: number
  ref: string
  deadline: number
  // Salinan lama hanya berlaku untuk pembuat sampai tenggat aslinya.
  kind?: DocumentKind
  created?: number
}
export type Order = {
  offerPrint?: boolean
  charge?: { expires: number; name: string; payload: string }
  shiftId?: number
  queue?: 'pending' | 'conflict' | 'done'
  voidReason?: string
  paymentRecord?: PaymentRecord
  id: number
  buyer: number
  seller: number
  lines: Line[]
  stage: Stage
  customerLabel?: string
  saleKey?: string
  source: string
  ship: string
  address: string
  bank: string
  fee: bigint
  discount: bigint
  credit: bigint
  total: bigint
  time: number
  received?: number
  tracking?: string
  proof?: string
  proofs?: { file: string; amount: bigint; time: number }[]
  issued?: number
  /** Batas bayar yang dijanjikan saat invoice terbit. */
  payBy?: number
  /** Setiap dana yang masuk. Pesanan lama tanpa daftar ini dianggap dibayar sekali. */
  payments?: { at: number; amount: bigint; reference: string }[]
  /** Kelebihan bayar yang harus kembali ke pembeli. Pengiriman tidak menunggu. */
  overpaid?: { at: number; amount: bigint; refundRef?: string; proof?: string; refundedAt?: number }
  /** Penjual menutup kiriman yang tidak dikonfirmasi pembeli. */
  closedBySeller?: { at: number; proof: string; note: string }
  replacedAt?: number
  amount?: bigint
  promo?: string
  reference?: string
  notes: string[]
  returnLog?: {
    at: number
    name: string
    qty: number
    reason: string
    proof: string
    seller: number
    shipping?: bigint
    decision: string
    damaged?: boolean
  }[]
  /** Nota yang barangnya sudah kembali ke keranjang kasir. */
  reopened?: boolean
  requested?: { index: number; qty: number; reason: string; proof: string }
  corrections?: { at: number; kind: 'Retur' | 'Penggantian'; amount: bigint }[]
  refunds?: { at: number; amount: bigint; reference: string; proof?: string }[]
  refund?: bigint
  cash?: bigint
  method: string
  pos: boolean
  signedRole?: Role
  paid?: number
  deposit?: bigint
  shipped?: boolean
  shippedAt?: number
  readyAt?: number
  pickupBy?: string
  shipments?: { at: number; courier: string; tracking: string; proof: string }[]
  recovered?: { at: number; index: number; qty: number; reference: string; proof: string; damaged: boolean }[]
  cancelRequest?: { by: number; at: number; reason: string }
  latePayment?: {
    at: number
    reference: string
    amount: bigint
    refundRef?: string
    proof?: string
    refundedAt?: number
  }
  proposal?: { previousFee: bigint; previousTotal: bigint; reason: string; at: number; initial: boolean }
  adjustments?: { at: number; net: bigint; cost: bigint; units: number; credit: bigint }[]
  revision: number
  redirected?: boolean
  sellerLabel?: string
  origin?: number
  refunded?: bigint
}
export type Promo = {
  code: string
  pct: number
  min: bigint
  cap: bigint
  role: Role
  quota: number
  active: boolean
  start: string
  end: string
  sku?: number
}
export type Movement = {
  owner: number
  product: number
  qty: number
  reason: string
  time: number
  /** Biaya per unit saat mutasi terjadi. */
  unit?: bigint
  /** Perubahan nilai persediaan yang sebenarnya, termasuk pembulatan rata-rata biaya. */
  value?: bigint
} & Posting
/** Sebab mutasi. Menentukan akun lawan di journal.ts. */
export type MoveKind =
  | 'jual'
  | 'kembali'
  | 'tukar'
  | 'ganti'
  | 'beli'
  | 'retur'
  | 'po'
  | 'awal'
  | 'selisih'
export type Posting = {
  kind?: MoveKind
  /** Nomor pesanan atau Pesanan Pembelian. */
  ref?: number
  /** Nilai menurut dokumennya, bertanda sama dengan `value`. Selisihnya masuk akun selisih stok. */
  basis?: bigint
  /** Biaya angkut di dalam `basis`. */
  freight?: bigint
}
export type Message = {
  sender?: number
  removedAt?: number
  broadcast?: boolean
  id: number
  title: string
  text: string
  to: number[]
  route: string
  time: number
  file?: string
  destination?: string
  popup?: boolean
  /** Pesanan yang dilampirkan di percakapan. */
  order?: number
}
export type PO = {
  id: number
  item: number
  qty: number
  cost: bigint
  got: number
  closed: boolean
  paid: bigint
  refund: bigint
  letters?: { version: number; lines: string[] }[]
  versions: string[]
  events: string[]
  supplier: number
  settlements?: { at: number; amount: bigint; reference: string }[]
  reviews?: { reason: string; note: string; at: number }[]
  anchor?: number
  history?: { item?: number; qty: number; unit: bigint; freight: bigint; at: number; event: string }[]
  /** Isi pesanan. PO lama tanpa kolom ini dibaca lewat poLines() di purchasing.ts. */
  lines?: POLine[]
  damages?: { at: number; item: number; qty: number; note: string; photo?: string }[]
  bills?: { number: string; date: string; amount: bigint; file?: string; at: number; void?: Voided }[]
  payments?: {
    at: number
    date: string
    amount: bigint
    reference: string
    proof: string
    reason?: string
  }[]
}
export type Voided = { at: number; reason: string }
export type POLine = { item: number; qty: number; cost: bigint; got: number; bad: number }
export type Request = {
  id: number
  kind: string
  evidence?: string
  name: string
  phone: string
  email: string
  by: number
  status: string
  note: string
  leader: number
  /** Diisi sendiri oleh calon mitra di web utama. Admin memilih pengundangnya saat meninjau. */
  web?: { city: string; referral: string }
}
export type Offer = { id: number; item: number; qty: number; price: bigint; status: string; note: string }
/** Neraca saldo yang dikunci saat bulan ditutup. */
export type Closing = { owner: number; period: string; at: number; by: string; rows: [string, bigint][] }
export type State = {
  accounts: Account[]
  goods: Product[]
  orders: Order[]
  promos: Promo[]
  stock: Record<string, number>
  costs: Record<string, bigint>
  bad: Record<string, number>
  /** Nilai dan mutasi barang karantina. */
  badValue?: Record<string, bigint>
  holds?: Movement[]
  moves: Movement[]
  messages: Message[]
  requests: Request[]
  offers: Offer[]
  purchases: PO[]
  supply: {
    supplier: number
    id: number
    name: string
    unit: string
    price: bigint
    sku: string
    product: number
    photo?: string
  }[]
  vouchers: { owner: number; source: number; amount: bigint; used: bigint }[]
  voucherCommands?: Record<string, { order: number; value: bigint }>
  allocations: { order: number; source: number; value: bigint; released?: number }[]
  expenses: {
    owner: number
    amount: bigint
    note: string
    time: number
    from?: 'Kas' | 'Bank'
    /** Salah catat. Nilainya dibalik pada tanggal pembatalan, catatannya tetap ada. */
    void?: Voided
  }[]
  /** Saldo kas dan bank sebelum memakai sistem, per pemilik buku. */
  openings?: Record<number, { cash: bigint; bank: bigint }>
  closings?: Closing[]
  packs: {
    id: number
    by: number
    to: number
    title: string
    viewed?: number
    order?: number
    cart: Cart
    expires: number
    status: string
  }[]
  audit: Audit[]
  rate: bigint
  /** Lama batas bayar dalam jam. Kosong berarti 72. */
  payHours?: number
  needsQuote?: boolean
  zoneRates?: Record<string, bigint>
  regional?: boolean
  shares?: DocumentLink[]
  contact: string
  company: string
  seq: number
  evidenceRequired?: boolean
  /** Hari besar yang memakai kutipan seragam. Kosong berarti daftar bawaan. */
  holidays?: string[]
}
export const currency = (x: bigint | number) => 'Rp' + x.toLocaleString('id-ID')
export const day = (t = Date.now()) => new Date(t + 25200000).toISOString().slice(0, 10)
// Pembuat format disiapkan sekali. Membuatnya ulang untuk setiap baris terasa di daftar panjang.
const dates = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' })
const clocks = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
export const fmt = (t: number) => (Number.isFinite(t) ? dates.format(t) : '')
export const clock = (t: number) => (Number.isFinite(t) ? clocks.format(t) : '')
export const fmtTime = (t: number) => fmt(t) + ', ' + clock(t)
export function ensure(x: unknown, reason: string): asserts x {
  if (!x) throw Error(reason)
}
export function integer(x: unknown, min = 1) {
  const n = Number(x)
  ensure(Number.isSafeInteger(n) && n >= min && n <= 100000000, 'Jumlah tidak valid.')
  return n
}
export function rupiah(x: unknown) {
  ensure(/^\d{1,18}$/.test(String(x)), 'Isi rupiah dengan angka bulat.')
  return BigInt(String(x))
}
/** Nama ditambah nomor akun, sehingga dua orang bernama sama tetap berbeda. */
export const usernameFor = (id: number, name: string) =>
  (name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .slice(0, 30)
    .replace(/^\.+|\.+$/g, '') || 'mitra') +
  '.' +
  id
export const account = (id: number, role: Role, name: string): Account => ({
  id,
  role,
  name,
  username: role === 6 ? undefined : usernameFor(id, name),
  joined: Date.now(),
  nickname: '',
  email: '',
  phone: '',
  address: '',
  branch: '',
  bank: '',
  active: true,
  archived: false,
  hide: false,
  cart: {},
  till: {},
  epoch: 0,
  read: [],
})
export const key = (owner: number, product: number) => owner + ':' + product
export const stock = (s: State, o: number, p: number) => s.stock[key(o, p)] ?? 0
export const reserved = (s: State, o: number, p: number) =>
  s.orders
    .filter(
      (x) =>
        x.seller === o &&
        !x.shipped &&
        !['Batal', 'Refund selesai', 'Menunggu refund', 'Persetujuan cabang', 'Persetujuan pusat'].includes(
          x.stage,
        ) &&
        !(x.redirected && x.stage === 'Konfirmasi ongkir'),
    )
    .reduce((n, x) => n + (x.lines.find((l) => l.product === p)?.qty ?? 0), 0)
export const available = (s: State, o: number, p: number) => stock(s, o, p) - reserved(s, o, p)
export function move(
  s: State,
  owner: number,
  product: number,
  qty: number,
  reason: string,
  cost?: bigint,
  adjustment = 0n,
  posting: Posting = {},
) {
  const k = key(owner, product),
    before = stock(s, owner, product),
    after = before + qty,
    old = (s.costs[k] ?? 0n) * BigInt(before)
  ensure(after >= 0, 'Stok fisik tidak mencukupi.')
  if (cost !== undefined && qty > 0)
    s.costs[k] = (old + cost * BigInt(qty) + adjustment) / BigInt(after)
  s.stock[k] = after
  const value = (s.costs[k] ?? 0n) * BigInt(after) - old
  s.moves.unshift({
    owner,
    product,
    qty,
    reason,
    time: Date.now(),
    unit: cost ?? s.costs[k] ?? 0n,
    kind: 'selisih',
    value,
    basis: cost !== undefined && qty > 0 ? cost * BigInt(qty) + adjustment : value,
    ...posting,
  })
}
/** Barang masuk (positif) atau keluar (negatif) karantina. Biaya keluar mengikuti nilai yang tersimpan. */
export function quarantine(
  s: State,
  owner: number,
  product: number,
  qty: number,
  reason: string,
  unit = 0n,
  posting: Posting = {},
) {
  const k = key(owner, product),
    held = s.bad[k] ?? 0,
    kept = s.badValue?.[k] ?? 0n
  ensure(held + qty >= 0, 'Jumlah karantina tidak mencukupi.')
  const value = qty > 0 ? unit * BigInt(qty) : held ? (kept * BigInt(qty)) / BigInt(held) : 0n
  s.bad[k] = held + qty
  ;(s.badValue ??= {})[k] = kept + value
  ;(s.holds ??= []).unshift({
    owner,
    product,
    qty,
    reason,
    time: Date.now(),
    unit,
    kind: 'selisih',
    value,
    basis: value,
    ...posting,
  })
  return value
}
export function notify(
  s: State,
  to: number[],
  title: string,
  text: string,
  route: string,
  file?: string,
  popup = false,
) {
  s.messages.unshift({
    id: ++s.seq,
    title,
    text,
    to: [...new Set(to)],
    time: Date.now(),
    route,
    file,
    popup,
  })
}
export function price(g: Product, role: Role, pos = false) {
  return g.prices[pos || role > 4 ? 0 : role] ?? 0n
}
export const seller = (a: Account) => ([2, 3].includes(a.role) ? (a.branchOwner ?? 0) : 0)
export function sellerLabel(s: State, o: Order) {
  return (
    o.sellerLabel ??
    (o.seller === 0 ? 'Pusat' : o.pos ? s.accounts[o.seller]!.name : 'Cabang ' + s.accounts[o.seller]!.branch)
  )
}
export function place(
  s: State,
  actor: Account,
  x: Account,
  branch: string,
  supervisor: number,
  following: number[] = [],
) {
  const head = s.accounts.find((y) => y.role === 1 && y.branch === branch && y.active && !y.archived)
  const mentor = s.accounts[supervisor]
  ensure(
    actor.role === 0 &&
      actor.active &&
      !actor.archived &&
      [2, 3, 4].includes(x.role) &&
      x.active &&
      !x.archived &&
      head,
    'Penempatan memerlukan pusat dan cabang aktif.',
  )
  ensure(
    mentor &&
      mentor.active &&
      !mentor.archived &&
      mentor !== x &&
      (mentor.role === 0 || (mentor.role === 2 && mentor.branch === branch)),
    'Penanggung jawab tidak sesuai.',
  )
  const previous = x.assigned ?? x.inviter,
    old = x.branch
  const moving = s.accounts.filter((c) => following.includes(c.id))
  ensure(
    moving.length === new Set(following).size &&
      moving.every(
        (c) => x.role === 2 && (c.assigned ?? c.inviter) === x.id && c.branch === old && !c.archived,
      ),
    'Periksa anggota yang ikut pindah.',
  )
  ensure(!moving.includes(mentor), 'Penanggung jawab tidak boleh ikut dipindahkan.')
  const effective = Date.now()
  const assign = (c: Account, leader: number) => {
    c.branch = branch
    c.branchOwner = head.id
    c.assigned = leader
    c.epoch++
    c.cart = {}
    c.placed = effective
    for (const pack of s.packs) if (pack.to === c.id && pack.status === 'Baru') pack.status = 'Dibatalkan'
  }

  if (x.role === 2) {
    for (const child of s.accounts.filter((c) => (c.assigned ?? c.inviter) === x.id && c.branch === old)) {
      if (moving.includes(child)) {
        for (const other of s.accounts.filter(
          (m) => (m.assigned ?? m.inviter) === child.id && m.branch === old,
        )) {
          other.assigned = 0
          other.epoch++
        }
        assign(child, x.id)
        recomputeLeader(s, child.id)
        notify(s, [child.id], 'Perpindahan cabang', branch, 'account')
        log(s, actor, 'Ikut pindah cabang', child.name, { to: 'member/' + child.id, before: old, after: branch })
        continue
      }
      child.assigned = 0
      child.epoch++
      log(s, actor, 'Dipantau pusat sementara', child.name, { to: 'member/' + child.id, before: old })
    }
  }
  assign(x, supervisor)
  if (x.role === 4) x.role = 3

  recomputeLeader(s, previous)
  recomputeLeader(s, supervisor)
  recomputeLeader(s, x.id)
  log(s, actor, 'Penempatan', x.name, { to: 'member/' + x.id, before: old || 'Tanpa cabang', after: branch })
  notify(s, [head.id], 'Penempatan anggota', x.name, 'member/' + x.id)
}

export const canRead = (a: Account, o: Order) =>
  a.active && !a.archived && (o.buyer === a.id || o.seller === a.id || (a.role === 0 && !o.pos))
export const subtotal = (lines: Line[]) => lines.reduce((v, l) => v + l.price * BigInt(l.qty), 0n)
/** `late` untuk nota tunai yang terjadi saat offline: barangnya sudah diserahkan dengan harga yang berlaku saat itu. */
export function basket(s: State, a: Account, pos = false, late = false): Line[] {
  const cart = pos ? a.till : a.cart
  return Object.entries(cart).map(([id, c]) => {
    const g = s.goods[+id]
    ensure(g && (g.active || late), 'Produk tidak tersedia.')
    const now = price(g, a.role, pos),
      unit = late && c.price === g.history.at(-1)?.[0] ? c.price : now
    ensure(unit > 0n && unit === c.price, 'Harga berubah. Tinjau ulang keranjang.')
    return {
      qty: integer(c.qty),
      price: unit,
      standard: price(g, 0),
      discount: 0n,
      product: g.id,
      name: g.name,
      cost: s.costs[key(pos ? a.id : seller(a), g.id)] ?? 0n,
      returned: 0,
    }
  })
}
export const consumesPromo = (o: Order) =>
  o.stage !== 'Batal' && (o.stage !== 'Refund selesai' || !!o.received)
export function quote(s: State, a: Account, lines: Line[], code: string) {
  if (!code) return 0n
  const promo = s.promos.find((p) => p.code === code.toUpperCase().trim())
  ensure(
    promo?.active && promo.role === a.role && promo.start <= day() && day() <= promo.end,
    'Promo tidak berlaku untuk akun atau tanggal ini.',
  )
  const used = s.orders.filter((o) => o.promo === promo.code && consumesPromo(o))
  ensure(used.length < promo.quota && !used.some((o) => o.buyer === a.id), 'Kuota promo sudah terpakai.')
  const eligible = lines.filter((l) => promo.sku === undefined || promo.sku === l.product)
  const base = subtotal(eligible)
  ensure(base > 0n && base >= promo.min, 'Belanja belum memenuhi syarat promo.')
  let amount = (base * BigInt(promo.pct)) / 100n
  if (promo.cap && amount > promo.cap) amount = promo.cap
  let rest = amount
  const shares = eligible.map((l) => {
    const v = amount * l.price * BigInt(l.qty)
    l.discount = v / base
    rest -= l.discount
    return { l, r: v % base }
  })
  shares.sort((x, y) => (x.r === y.r ? 0 : x.r > y.r ? -1 : 1))
  for (const { l } of shares) {
    if (rest > 0n) {
      l.discount++
      rest--
    }
    ensure((l.price - l.cost) * BigInt(l.qty) >= l.discount, 'Harga setelah promo di bawah modal.')
  }
  return amount
}
export function shippingRate(s: State, region?: string) {
  if (s.needsQuote) return undefined
  if (!s.regional) return s.rate
  return region ? s.zoneRates?.[region] : undefined
}
export function checkout(
  s: State,
  a: Account,
  options: {
    ship: string
    address: string
    code: string
    pos: boolean
    method: string
    cash: bigint
    source?: string
    saleKey?: string
    redirect?: boolean
    late?: boolean
    acceptedFee?: bigint
    region?: string
  },
) {
  const { pos, ship, method, source, cash, address, redirect } = options
  ensure(
    s.accounts[a.id] === a && a.active && !a.archived && a.role !== 5 && (!pos || a.role <= 4),
    'Akses ditolak.',
  )
  ensure(!pos || !Object.keys(a.tillInvalid ?? {}).length, 'Perbaiki jumlah di keranjang.')
  ensure(pos || a.role !== 0, 'Gunakan POS untuk mencatat penjualan langsung.')
  ensure(!pos || !source || source === 'POS', 'Sumber penjualan POS ditentukan otomatis.')
  ensure(
    !blocked(a, pos ? 'pos' : 'orders') && (!options.code || !blocked(a, 'promo')),
    'Akses transaksi dibatasi.',
  )
  ensure(
    pos || !seller(a) || a.branch === s.accounts[seller(a)]?.branch,
    'Cabang tujuan belum memiliki penanggung jawab.',
  )
  ensure(pos || (s.accounts[seller(a)]?.active && !s.accounts[seller(a)]?.archived), 'Penjual belum aktif.')
  if (pos && options.saleKey) {
    const existing = s.orders.find((o) => o.seller === a.id && o.pos && o.saleKey === options.saleKey)
    if (existing) return existing
  }
  const lines = basket(s, a, pos, options.late),
    owner = pos ? a.id : seller(a)
  ensure(lines.length, 'Keranjang kosong.')
  ensure(
    pos ? ['Tunai', 'Transfer', 'QRIS'].includes(method) : method === 'Transfer',
    'Metode tidak tersedia.',
  )
  ensure(
    pos || (['Kirim', 'Ambil sendiri'].includes(ship) && (a.role !== 6 || ship === 'Kirim')),
    'Pilih pengiriman yang sesuai.',
  )
  ensure(pos || ship !== 'Kirim' || address.trim(), 'Lengkapi alamat kirim.')
  const shortage = lines.some((l) => l.qty > available(s, owner, l.product))
  if (redirect) ensure(!pos && owner !== 0 && shortage, 'Pengalihan hanya untuk kekurangan stok cabang.')
  else ensure(!shortage, 'Stok tidak cukup. Kurangi jumlah atau ajukan pengalihan.')
  const tariff = shippingRate(s, options.region)
  if (!pos && ship === 'Kirim' && tariff !== undefined && !redirect)
    ensure(options.acceptedFee === tariff, 'Setujui ongkir dan total terbaru.')
  const discount = pos ? 0n : quote(s, a, lines, options.code),
    fee = pos || ship !== 'Kirim' || redirect ? 0n : (tariff ?? 0n),
    total = subtotal(lines) - discount + fee
  if (pos && method === 'Tunai') ensure(cash >= total, 'Uang yang diterima belum cukup.')
  const order: Order = {
    id: ++s.seq,
    buyer: pos ? -1 : a.id,
    seller: owner,
    origin: owner,
    sellerLabel: pos ? a.name : owner ? 'Cabang ' + a.branch : 'Pusat',
    lines,
    fee,
    total,
    discount,
    credit: 0n,
    promo: options.code.trim().toUpperCase(),
    source: pos ? 'POS' : a.role === 6 ? 'Web' : 'Restok',
    customerLabel: pos ? a.tillLabel?.trim() : undefined,
    saleKey: pos ? options.saleKey : undefined,
    method,
    cash,
    pos,
    signedRole: a.role,
    time: Date.now(),
    address,
    ship,
    bank: s.accounts[owner]!.bank,
    notes: [],
    revision: 1,
    redirected: redirect,
    stage: redirect
      ? 'Persetujuan cabang'
      : pos
        ? 'Verifikasi'
        : tariff === undefined && ship === 'Kirim'
          ? 'Perlu tarif'
          : 'Tinjau pesanan',
  }
  if (pos) order.shiftId = a.shifts?.find((x) => !x.report)?.id
  if (method === 'QRIS') {
    ensure(pos, 'Pilih QRIS setelah tagihan terbit.')
    charge(s, order)
  }
  s.orders.unshift(order)
  if (pos && method === 'Tunai') {
    order.paid = Date.now()
    complete(s, order)
    recordPayment(s, order)
    order.offerPrint = true
  }
  if (pos) {
    a.till = {}
    a.tillLabel = undefined
  } else {
    for (const pack of s.packs.filter(
      (x) =>
        x.status === 'Terima' &&
        x.to === a.id &&
        !x.order &&
        x.by === owner &&
        lines.some((l) => a.cart[l.product]?.packs?.includes(x.id)),
    ))
      pack.order = order.id
    a.cartRevision = (a.cartRevision ?? 0) + 1
    a.cart = {}
  }
  notify(s, pos ? [owner] : [owner, order.buyer], 'Pesanan #' + order.id, order.stage, 'order/' + order.id)
  return order
}
function dispatch(s: State, o: Order) {
  ensure(!o.shipped, 'Pesanan sudah diserahkan.')
  for (const l of o.lines) {
    l.cost = s.costs[key(o.seller, l.product)] ?? 0n
    move(s, o.seller, l.product, -l.qty, 'Penjualan #' + o.id, undefined, 0n, { kind: 'jual', ref: o.id })
  }
  o.shipped = true
  o.shippedAt = Date.now()
}
function complete(s: State, o: Order) {
  ensure(!o.received, 'Penerimaan sudah tercatat.')
  if (!o.shipped) dispatch(s, o)
  o.received = Date.now()
  o.stage = 'Selesai'
  if (o.pos || s.accounts[o.buyer]?.role === 6) return
  for (const l of o.lines)
    move(s, o.buyer, l.product, l.qty, 'Terima #' + o.id, l.price, -l.discount, { kind: 'beli', ref: o.id })
  if (s.accounts[o.seller]?.role === 1 && o.discount > 0n && (o.signedRole === 3 || o.signedRole === 2))
    s.vouchers.push({ owner: o.seller, source: o.id, amount: o.discount, used: 0n })
}
export function allocate(
  s: State,
  a: Account,
  o: Order,
  value: bigint,
  command = o.id + '/' + value,
  revision = o.revision,
) {
  ensure(a.id === 0 && a.active && !a.archived && s.orders.includes(o) && !o.pos, 'Akses alokasi ditolak.')
  const previous = s.voucherCommands?.[command]
  if (previous) {
    ensure(previous.order === o.id && previous.value === value, 'Referensi alokasi sudah digunakan.')
    return
  }
  ensure(o.revision === revision, 'Invoice berubah. Buka kembali untuk memeriksa sisa tagihan.')
  ensure(
    a.id === 0 &&
      a.active &&
      !a.archived &&
      s.accounts[o.buyer]?.active &&
      !s.accounts[o.buyer]?.replacedBy &&
      o.seller === 0 &&
      s.accounts[o.buyer]?.role === 1 &&
      o.stage === 'Tinjau pesanan' &&
      value > 0n &&
      value <= o.total,
    'Periksa invoice restok dan nominal.',
  )
  ensure(value <= voucherBalance(s, o.buyer), 'Sisa voucher tidak cukup.')
  let pending = value
  for (const v of s.vouchers) {
    if (!pending) break
    if (v.owner !== o.buyer || v.used >= v.amount) continue
    const part = v.amount - v.used < pending ? v.amount - v.used : pending
    v.used += part
    pending -= part
    s.allocations.push({ order: o.id, source: v.source, value: part })
  }
  ;(s.voucherCommands ??= {})[command] = { order: o.id, value }
  o.credit += value
  o.total -= value
  o.revision++
  notify(
    s,
    [o.buyer],
    'Revisi restok #' + o.id,
    'Voucher ' + currency(value) + ' · Sisa invoice ' + currency(o.total),
    'order/' + o.id,
  )
}
export function releaseCredit(s: State, o: Order) {
  for (const x of s.allocations.filter((x) => x.order === o.id && !x.released)) {
    s.vouchers.find((v) => v.source === x.source)!.used -= x.value
    x.released = Date.now()
  }
}
export const voucherBalance = (s: State, owner?: number) =>
  s.vouchers
    .filter((x) => owner === undefined || x.owner === owner)
    .reduce((v, x) => v + (x.amount > x.used ? x.amount - x.used : 0n), 0n)
export function adjustSale(o: Order, l: Line, qty: number, compensated: boolean) {
  const discount =
    (l.discount * BigInt(l.returned + qty)) / BigInt(l.qty) -
    (l.discount * BigInt(l.returned)) / BigInt(l.qty)
  ;(o.adjustments ??= []).push({
    at: Date.now(),
    net: discount - l.price * BigInt(qty),
    cost: -l.cost * BigInt(qty),
    units: -qty,
    credit: compensated ? -discount : 0n,
  })
}
export const paidIn = (o: Order) => (o.payments ?? []).reduce((n, x) => n + x.amount, 0n)
/** Sisa tagihan setelah dana yang sudah masuk. */
export const outstanding = (o: Order) => {
  const rest = o.paid ? 0n : o.total - paidIn(o)
  return rest > 0n ? rest : 0n
}
function recordDeposit(s: State, o: Order, data: Record<string, string>) {
  const reference = data.reference?.trim(),
    amount = rupiah(data.amount)
  ensure(reference && amount > 0n, 'Isi nominal masuk dan referensi bank.')
  ensure(
    !s.orders.some(
      (x) =>
        x.bank === o.bank &&
        (x.reference === reference ||
          x.latePayment?.reference === reference ||
          x.payments?.some((v) => v.reference === reference)),
    ),
    'Mutasi ini sudah digunakan.',
  )
  return { reference, amount, at: Date.now() }
}
/** Dana yang sudah masuk untuk pesanan batal harus kembali seluruhnya. */
function returnDeposits(o: Order) {
  o.paid = Date.now()
  o.deposit = paidIn(o)
  o.refund = o.deposit
  o.stage = 'Menunggu refund'
}
export const closeAfterDays = 7
/** Waktu barang terakhir diserahkan ke kurir, untuk kiriman biasa atau pengganti. */
export const sentAt = (o: Order) =>
  o.stage === 'Pengganti dikirim' ? o.replacedAt : (o.shipments?.at(-1)?.at ?? o.shippedAt)
function receiveReplacement(s: State, o: Order) {
  const r = o.requested!,
    l = o.lines[r.index]!
  const value =
    (l.discount * BigInt(l.returned)) / BigInt(l.qty) -
    (l.discount * BigInt(l.returned - r.qty)) / BigInt(l.qty)
  const v = s.vouchers.find((x) => x.source === o.id)
  if (s.accounts[o.buyer]?.role !== 6)
    move(s, o.buyer, l.product, r.qty, 'Terima pengganti', l.price, -value, { kind: 'retur', ref: o.id })
  ;(o.corrections ??= []).push({
    at: Date.now(),
    kind: 'Penggantian',
    amount: (l.standard - l.price) * BigInt(r.qty) + value,
  })
  if (v) v.amount += value
  adjustSale(o, l, -r.qty, !!v)
  l.returned -= r.qty
  o.stage = 'Selesai'
  o.requested = undefined
}
export function change(s: State, a: Account, o: Order, action: string, data: Record<string, string> = {}) {
  ensure(canRead(a, o), 'Akses pesanan ditolak.')
  const buyer = o.buyer === a.id,
    own = o.seller === a.id
  const allow = (ok: boolean, ...stages: Stage[]) =>
    ensure(ok && stages.includes(o.stage), 'Status berubah atau tindakan tidak diizinkan.')
  const previous = o.stage
  let outcome = ''
  if (o.charge && !o.paid)
    ensure(action === 'Verifikasi transfer', 'Selesaikan atau batalkan QRIS terlebih dahulu.')
  if (o.cancelRequest)
    ensure(
      ['Dana tidak masuk', 'Dana masuk'].includes(action),
      'Selesaikan pemeriksaan pembatalan terlebih dahulu.',
    )
  switch (action) {
    case 'Teruskan ke pusat':
      allow(own, 'Persetujuan cabang')
      o.stage = 'Persetujuan pusat'
      break
    case 'Setujui pengalihan':
      allow(a.id === 0, 'Persetujuan pusat')
      o.proposal = {
        previousFee: o.fee,
        previousTotal: o.total,
        reason: 'Pengalihan ke Pusat karena stok cabang tidak cukup.',
        at: Date.now(),
        initial: true,
      }
      o.fee = o.ship === 'Kirim' ? rupiah(data.fee) : 0n
      o.total = subtotal(o.lines) + o.fee - o.discount
      o.stage = 'Konfirmasi ongkir'
      break
    case 'Ajukan ongkir':
      allow(own && o.ship === 'Kirim', 'Tinjau pesanan', 'Perlu tarif')
      if (o.stage === 'Tinjau pesanan' && o.fee !== rupiah(data.fee))
        ensure(data.note?.trim(), 'Cantumkan alasan koreksi ongkir.')
      o.proposal = {
        previousFee: o.fee,
        previousTotal: o.total,
        reason: data.note?.trim() || 'Tarif pengiriman dari penjual',
        at: Date.now(),
        initial: o.stage === 'Perlu tarif',
      }
      o.fee = rupiah(data.fee)
      o.total = subtotal(o.lines) + o.fee - o.credit - o.discount
      o.stage = 'Konfirmasi ongkir'
      break
    case 'Setujui ongkir':
      allow(buyer, 'Konfirmasi ongkir')
      ensure(
        !data.proposal || String(o.proposal?.at) === data.proposal,
        'Tarif berubah. Tinjau ulang usulan.',
      )
      if (o.redirected) {
        ensure(
          o.lines.every((l) => available(s, 0, l.product) >= l.qty),
          'Stok pusat belum cukup.',
        )
        o.seller = 0
        o.sellerLabel = 'Pusat'
        o.bank = s.accounts[0]!.bank
      }
      if (o.proposal)
        o.notes.push(
          'Ongkir disetujui · ' +
            currency(o.proposal.previousFee) +
            ' → ' +
            currency(o.fee) +
            ' · ' +
            o.proposal.reason,
        )
      o.proposal = undefined
      o.revision++
      o.stage = 'Tinjau pesanan'
      break
    case 'Terbitkan invoice':
      allow(own, 'Tinjau pesanan')
      o.issued = Date.now()
      o.payBy = o.issued + (s.payHours ?? 72) * 3600000
      if (o.total === 0n) {
        o.method = 'Nonkas'
        o.paid = o.issued
        o.stage = 'Lunas'
        recordPayment(s, o)
        o.offerPrint = true
      } else o.stage = 'Menunggu pembayaran'
      break
    case 'Kirim bukti':
      allow(buyer, 'Menunggu pembayaran', 'Verifikasi')
      ensure(data.file, 'Unggah bukti pembayaran.')
      o.proof = data.file
      o.amount = rupiah(data.amount)
      ;(o.proofs ??= []).push({ file: data.file, amount: o.amount, time: Date.now() })
      o.stage = 'Verifikasi'
      break
    case 'Minta perbaikan':
      allow(own && !o.pos, 'Verifikasi')
      ensure(data.note?.trim(), 'Tulis alasan.')
      o.stage = 'Menunggu pembayaran'
      break
    case 'Verifikasi transfer': {
      allow(own, 'Verifikasi')
      ensure(!o.charge || o.charge.expires > Date.now(), 'QRIS kedaluwarsa.')
      const due = outstanding(o),
        value = rupiah(data.amount)
      // Selisih hanya diterima bila penjual memilih penyelesaiannya.
      const short = !o.pos && value < due,
        over = !o.pos && value > due
      if (short)
        ensure(
          data.difference === 'tagih',
          'Dana kurang ' + currency(due - value) + '. Pilih tagih sisanya atau minta perbaikan.',
        )
      else if (over)
        ensure(
          data.difference === 'kembalikan',
          'Dana lebih ' + currency(value - due) + '. Pilih kembalikan kelebihannya atau minta perbaikan.',
        )
      else {
        ensure(value === due && data.reference?.trim(), 'Cocokkan nominal dan referensi bank.')
        ensure(o.pos || o.amount === due, 'Nominal bukti berbeda dari invoice.')
      }
      const deposit = recordDeposit(s, o, data)
      ;(o.payments ??= []).push(deposit)
      if (short) {
        o.amount = undefined
        o.stage = 'Menunggu pembayaran'
        outcome = 'Kurang bayar, sisa ' + currency(outstanding(o))
        break
      }
      if (over) {
        o.overpaid = { at: deposit.at, amount: value - due }
        outcome = 'Lunas, lebih ' + currency(value - due)
      }
      o.reference = deposit.reference
      o.paid = Date.now()
      o.stage = 'Lunas'
      if (o.pos) complete(s, o)
      recordPayment(s, o)
      o.offerPrint = true
      break
    }
    case 'Kembalikan kelebihan':
      ensure(own && o.overpaid && !o.overpaid.refundRef, 'Tidak ada kelebihan yang perlu dikembalikan.')
      ensure(data.note?.trim() && data.file, 'Isi referensi dan bukti pengembalian.')
      Object.assign(o.overpaid, { refundRef: data.note!.trim(), proof: data.file, refundedAt: Date.now() })
      break
    case 'Dana tidak masuk':
      allow(own && !!o.cancelRequest, 'Verifikasi')
      ensure(data.note?.trim(), 'Catat hasil pemeriksaan mutasi.')
      o.cancelRequest = undefined
      if (paidIn(o)) returnDeposits(o)
      else {
        o.stage = 'Batal'
        releaseCredit(s, o)
      }
      break
    case 'Dana masuk': {
      allow(own && !!o.cancelRequest, 'Verifikasi')
      const result = recordDeposit(s, o, data)
      o.reference = result.reference
      ;(o.payments ??= []).push(result)
      o.cancelRequest = undefined
      returnDeposits(o)
      break
    }
    case 'Catat dana terlambat':
      allow(own && !o.latePayment && !o.pos && !!o.issued && o.method === 'Transfer', 'Batal')
      o.latePayment = recordDeposit(s, o, data)
      break
    case 'Refund dana terlambat':
      allow(own, 'Batal')
      ensure(
        o.latePayment && !o.latePayment.refundRef && data.note?.trim() && data.file,
        'Periksa kasus, referensi dan bukti refund.',
      )
      o.latePayment.refundRef = data.note!.trim()
      o.latePayment.proof = data.file
      o.latePayment.refundedAt = Date.now()
      break
    case 'Laporkan gagal antar':
      allow(own || buyer, 'Dikirim')
      ensure(data.note?.trim(), 'Tuliskan kendala pengiriman.')
      o.stage = 'Gagal antar'
      break
    case 'Terima kembali': {
      allow(own, 'Gagal antar')
      const index = integer(data.index, 0),
        line = o.lines[index],
        qty = integer(data.qty),
        reference = data.reference?.trim()
      ensure(line && qty <= line.qty - line.returned, 'Jumlah melebihi barang yang belum kembali.')
      ensure(
        reference && data.file && !o.recovered?.some((x) => x.reference === reference),
        'Lampirkan bukti dan gunakan referensi penerimaan unik.',
      )
      const damaged = data.condition === 'Karantina'
      const text = 'Kembali gagal antar #' + o.id,
        posting: Posting = { kind: 'kembali', ref: o.id }
      if (damaged) quarantine(s, o.seller, line.product, qty, text, line.cost, posting)
      else move(s, o.seller, line.product, qty, text, line.cost, 0n, posting)
      ;(o.recovered ??= []).push({ at: Date.now(), index, qty, reference, proof: data.file, damaged })
      adjustSale(o, line, qty, false)
      line.returned += qty
      if (o.lines.every((l) => l.returned === l.qty)) {
        o.refund = o.total
        o.stage = 'Menunggu refund'
        releaseCredit(s, o)
      }
      break
    }
    case 'Kirim ulang':
    case 'Kirim barang': {
      allow(
        own && o.ship === 'Kirim' && !o.recovered?.length,
        action === 'Kirim ulang' ? 'Gagal antar' : 'Lunas',
      )
      const tracking = data.tracking?.trim(),
        courier = data.courier?.trim()
      ensure(tracking && courier && data.file, 'Isi kurir, resi dan bukti serah.')
      ensure(
        tracking !== o.tracking && !o.shipments?.some((x) => x.tracking === tracking),
        'Gunakan resi baru.',
      )
      if (action === 'Kirim barang') dispatch(s, o)
      o.tracking = tracking
      ;(o.shipments ??= []).push({ at: Date.now(), courier, tracking, proof: data.file })
      o.stage = 'Dikirim'
      break
    }
    case 'Siap diambil':
      allow(own && o.ship === 'Ambil sendiri', 'Lunas')
      o.readyAt = Date.now()
      o.stage = 'Siap diambil'
      break
    case 'Terima barang':
      allow(buyer, 'Dikirim', 'Siap diambil')
      if (o.stage === 'Siap diambil') o.pickupBy = a.name
      complete(s, o)
      break
    case 'Batalkan':
      allow(
        own || buyer || (a.id === 0 && o.stage === 'Persetujuan pusat'),
        'Perlu tarif',
        'Tinjau pesanan',
        'Persetujuan cabang',
        'Persetujuan pusat',
        'Konfirmasi ongkir',
        'Menunggu pembayaran',
        'Verifikasi',
        'Lunas',
        'Siap diambil',
      )
      if (!o.paid && !o.pos && (o.proof || o.proofs?.length)) {
        ensure(data.note?.trim(), 'Tuliskan alasan pembatalan.')
        o.cancelRequest = { by: a.id, at: Date.now(), reason: data.note!.trim() }
        o.stage = 'Verifikasi'
        break
      }
      if (o.paid) {
        ensure(o.pos || (data.note?.trim().length ?? 0) >= 5, 'Tuliskan alasan pembatalan, minimal 5 karakter.')
        o.refund = o.total
        o.stage = 'Menunggu refund'
      } else if (paidIn(o)) returnDeposits(o)
      else {
        o.stage = 'Batal'
        releaseCredit(s, o)
      }
      break
    case 'Ajukan retur': {
      allow(buyer, 'Selesai')
      ensure(o.received && Date.now() - o.received <= 604800000, 'Batas tujuh hari sudah berlalu.')
      const index = integer(data.index, 0),
        l = o.lines[index],
        qty = integer(data.qty)
      ensure(
        l && qty <= l.qty - l.returned && data.file && ['Rusak', 'Salah kirim'].includes(data.reason ?? ''),
        'Periksa jumlah, alasan dan bukti retur.',
      )
      o.requested = { index, qty, reason: data.reason!, proof: data.file }
      o.stage = 'Retur diajukan'
      break
    }
    case 'Tolak retur':
      allow(own, 'Retur diajukan')
      ensure(data.note?.trim(), 'Isi alasan.')
      if (o.requested) {
        const r = o.requested
        ;(o.returnLog ??= []).push({
          at: Date.now(),
          name: o.lines[r.index]!.name,
          qty: r.qty,
          reason: r.reason,
          proof: r.proof,
          seller: o.seller,
          decision: 'Ditolak · ' + data.note,
        })
      }
      o.requested = undefined
      o.stage = 'Selesai'
      break
    case 'Setujui retur': {
      allow(own, 'Retur diajukan')
      ensure(['Refund', 'Penggantian'].includes(data.resolution ?? ''), 'Pilih penyelesaian retur.')
      const r = o.requested!,
        l = o.lines[r.index]!
      const shipping = data.returnFee ? rupiah(data.returnFee) : undefined
      const share =
        (l.discount * BigInt(l.returned + r.qty)) / BigInt(l.qty) -
        (l.discount * BigInt(l.returned)) / BigInt(l.qty)
      const back = l.price * BigInt(r.qty) - share
      if (s.accounts[o.buyer]?.role !== 6) {
        ensure(available(s, o.buyer, l.product) >= r.qty, 'Stok pembeli tidak cukup.')
        move(s, o.buyer, l.product, -r.qty, 'Retur #' + o.id, undefined, 0n, {
          kind: 'retur',
          ref: o.id,
          basis: -back,
        })
      }
      ;(o.returnLog ??= []).push({
        at: Date.now(),
        name: l.name,
        qty: r.qty,
        reason: r.reason,
        proof: r.proof,
        seller: o.seller,
        shipping,
        decision: data.resolution!,
      })
      quarantine(s, o.seller, l.product, r.qty, 'Retur #' + o.id, l.cost, { kind: 'kembali', ref: o.id })
      const lot = s.vouchers.find((x) => x.source === o.id)
      if (lot) {
        lot.amount -= share
        if (lot.used > lot.amount)
          notify(
            s,
            [0, lot.owner],
            'Selisih voucher #' + o.id,
            'Tinjau selisih ' + currency(lot.used - lot.amount),
            'voucher',
          )
      }
      ;(o.corrections ??= []).push({
        at: Date.now(),
        kind: 'Retur',
        amount: -((l.standard - l.price) * BigInt(r.qty) + share),
      })
      adjustSale(o, l, r.qty, !!lot)
      l.returned += r.qty
      o.refund = back
      o.stage = data.resolution === 'Penggantian' ? 'Penggantian' : 'Menunggu refund'
      break
    }
    case 'Kirim pengganti': {
      allow(own, 'Penggantian')
      const r = o.requested!,
        l = o.lines[r.index]!
      ensure(available(s, a.id, l.product) >= r.qty, 'Stok tidak cukup.')
      move(s, a.id, l.product, -r.qty, 'Penggantian #' + o.id, undefined, 0n, {
        kind: 'ganti',
        ref: o.id,
        basis: -l.cost * BigInt(r.qty),
      })
      o.replacedAt = Date.now()
      o.refund = 0n
      o.stage = 'Pengganti dikirim'
      break
    }
    case 'Terima pengganti':
      allow(buyer, 'Pengganti dikirim')
      receiveReplacement(s, o)
      break
    case 'Selesaikan pengiriman': {
      allow(own, 'Dikirim', 'Pengganti dikirim')
      const sent = sentAt(o)
      ensure(
        sent && Date.now() - sent >= closeAfterDays * 86400000,
        'Pembeli masih bisa mengonfirmasi. Penjual dapat menutup setelah tujuh hari.',
      )
      ensure(data.note?.trim() && data.file, 'Isi penerima dan unggah bukti terima dari kurir.')
      if (o.stage === 'Dikirim') complete(s, o)
      else receiveReplacement(s, o)
      o.closedBySeller = { at: Date.now(), proof: data.file!, note: data.note!.trim() }
      break
    }
    case 'Catat serah terima':
      allow(own, 'Siap diambil')
      ensure(data.recipient?.trim() && data.file, 'Tulis nama pengambil dan unggah bukti serah.')
      o.pickupBy = data.recipient!.trim()
      complete(s, o)
      o.closedBySeller = { at: Date.now(), proof: data.file!, note: 'Diambil oleh ' + o.pickupBy }
      outcome = 'Diambil ' + o.pickupBy
      break
    case 'Selesaikan refund':
      allow(own, 'Menunggu refund')
      ensure(data.note?.trim(), 'Catat referensi refund.')
      ensure(!o.refund || data.file, 'Lampirkan bukti refund.')
      ensure(
        !s.orders.some((x) => x.refunds?.some((r) => r.reference === data.note!.trim())),
        'Referensi refund sudah dipakai.',
      )
      ;(o.refunds ??= []).push({
        at: Date.now(),
        amount: o.refund ?? 0n,
        reference: data.note!.trim(),
        proof: data.file,
      })
      if (!o.shipped) releaseCredit(s, o)
      o.refunded = (o.refunded ?? 0n) + (o.refund ?? 0n)
      o.stage = o.received && o.lines.some((l) => l.returned < l.qty) ? 'Selesai' : 'Refund selesai'
      o.requested = undefined
      break
    default:
      throw Error('Tindakan tidak tersedia.')
  }
  log(s, a, action, 'Pesanan #' + o.id, {
    to: 'order/' + o.id,
    before: previous,
    after: outcome || o.stage,
    reason:
      action === 'Selesaikan refund'
        ? 'Ref ' + data.note + '. ' + (o.returnLog?.at(-1)?.reason ?? 'Pesanan dibatalkan')
        : data.note,
  })
  o.notes.push(
    new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) +
      ' · ' +
      a.name +
      ' · ' +
      previous +
      ' → ' +
      action +
      ' ' +
      (data.note ?? ''),
  )
  notify(
    s,
    [o.buyer, o.seller, ...(o.stage === 'Persetujuan pusat' ? [0] : [])].filter((n) => n >= 0),
    'Pesanan #' + o.id,
    o.stage,
    'order/' + o.id,
  )
}
export function potentialEntries(s: State, id: number, month: string) {
  const rows: { order: number; at: number; origin: string; label: string; amount: bigint }[] = []
  for (const o of s.orders) {
    if (o.buyer !== id || !o.received || o.pos) continue
    const origin = day(o.received).slice(0, 7)
    if (origin === month) {
      // Sesi lama dapat memiliki retur tanpa jurnal koreksi bertanggal.
      const current = o.lines.reduce(
        (n, l) =>
          n +
          (l.standard - l.price) * BigInt(l.qty - l.returned) +
          l.discount -
          (l.discount * BigInt(l.returned)) / BigInt(l.qty),
        0n,
      )
      const original = (o.corrections ?? []).reduce((n, x) => n - x.amount, current)
      rows.push({ order: o.id, at: o.received, origin, label: 'Penerimaan', amount: original })
    }
    for (const c of o.corrections ?? []) {
      if (day(c.at).startsWith(month))
        rows.push({ order: o.id, at: c.at, origin, label: c.kind, amount: c.amount })
    }
  }
  return rows.sort((a, b) => b.at - a.at)
}
export function potential(s: State, id: number, month = day().slice(0, 7)) {
  return potentialEntries(s, id, month).reduce((n, x) => n + x.amount, 0n)
}
export function issueLink(s: State, x: Account, kind: string) {
  ensure(x.email.trim() && !x.archived, 'Verifikasi alamat email terlebih dahulu.')
  // Mitra baru jarang membuka email saat itu juga. Pemulihan sandi tetap singkat.
  x.link = { id: ++s.seq, deadline: Date.now() + (kind === 'Aktivasi' ? 3 * 24 * 60 : 30) * 60000, kind }
  return x.link.id
}
export function takeLink(x: Account, id: number) {
  ensure(
    x.link?.id === id && x.link.deadline > Date.now() && x.active && !x.archived && !blocked(x, 'login'),
    'Tautan kedaluwarsa atau sudah digunakan.',
  )
  x.link = undefined
  x.pendingRecovery = false
  x.epoch++
  x.verified = true
}

export function countToSale(s: State, x: Account, item: number, expected: number, actual: number) {
  const g = s.goods[item]
  ensure(
    x.active && !x.archived && x.role < 5 && !blocked(x, 'pos') && g?.active,
    'Akses POS atau produk tidak tersedia.',
  )
  ensure(stock(s, x.id, item) === expected, 'Stok berubah. Ulangi pemeriksaan.')
  const amount = expected - integer(actual, 0)
  ensure(amount > 0 && amount <= available(s, x.id, item), 'Periksa selisih dan reservasi stok.')
  ensure(!Object.keys(x.till).length, 'Selesaikan keranjang POS yang masih terbuka.')
  x.till[item] = { qty: amount, price: price(g, x.role, true) }
}
/** Bentuk email saja. Kepemilikannya dibuktikan lewat tautan yang dikirim ke alamat itu. */
export const validEmail = (x: string) =>
  x.length <= 190 && /^[^\s@<>"',;]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(x)
export const normalizedPhone = (n: string) => n.replace(/[\s()-]/g, '').replace(/^(?:0|\+62)/, '62')
export function blocked(x: Account, right: string, at = day()) {
  return x.restrictions?.find((v) => !v.revoked && v.rights.includes(right) && v.from <= at && at <= v.until)
}
export function canMonitor(actor: Account, x: Account) {
  if (blocked(actor, 'team') || !actor.active || actor.archived) return false
  if (actor.role === 0) return true
  if (!actor.branch || actor.branch !== x.branch || x.archived) return false
  if (actor.role === 1) return [2, 3].includes(x.role) && seller(x) === actor.id
  return actor.role === 2 && [2, 3].includes(x.role) && (x.assigned ?? x.inviter) === actor.id
}
export function recomputeLeader(s: State, mentor: number | undefined) {
  if (mentor === undefined) return
  const x = s.accounts[mentor]
  if (!x || ![2, 3].includes(x.role)) return
  const hasMembers = s.accounts.some((m) => (m.assigned ?? m.inviter) === mentor && !m.archived)
  if ((x.role === 2) === hasMembers) return
  x.role = hasMembers ? 2 : 3
  const label = hasMembers ? 'Promosi Leader' : 'Kembali menjadi Agen'
  log(s, undefined, label, x.name, { to: 'member/' + x.id })
  notify(s, hasMembers ? [0, seller(x)] : [0], label, x.name, 'member/' + mentor)
}
export function activate(
  s: State,
  actor: Account,
  r: Request,
  email: string,
  independent: boolean,
  file?: string,
) {
  ensure(
    actor.role === 0 && r.status === 'Menunggu' && r.kind === 'Pengajuan mitra',
    'Pengajuan sudah diproses atau akses ditolak.',
  )
  ensure(s.evidenceRequired === false || file, 'Unggah bukti pendaftaran.')
  ensure(
    validEmail(email) && !s.accounts.some((x) => x.email.toLowerCase() === email.toLowerCase()),
    'Email tidak valid atau sudah dipakai.',
  )
  ensure(
    !s.accounts.some((x) => normalizedPhone(x.phone) === normalizedPhone(r.phone)),
    'Nomor sudah digunakan.',
  )
  const origin = s.accounts[r.by]!
  const inviter = independent ? undefined : origin.role <= 1 ? r.leader : r.by
  if (inviter !== undefined)
    ensure(s.accounts[inviter]?.active && !s.accounts[inviter]?.archived, 'Pilih penanggung jawab aktif.')
  const v = account(s.accounts.length, independent ? 4 : 3, r.name)
  v.email = email
  v.phone = r.phone
  ensure(independent || inviter !== undefined, 'Pilih pengundang terafiliasi.')
  v.inviter = inviter
  v.verified = false
  if (inviter !== undefined) {
    const mentor = s.accounts[inviter]!
    ensure(
      [2, 3].includes(mentor.role) && (!origin.role || origin.branch === mentor.branch),
      'Periksa cabang dan pengundang.',
    )
    v.branch = mentor.branch
    v.branchOwner = seller(mentor)
  }
  issueLink(s, v, 'Aktivasi')
  s.accounts.push(v)
  r.evidence = file
  r.status = 'Disetujui'
  recomputeLeader(s, inviter)
  notify(s, [r.by, ...(independent ? [] : [seller(v), inviter!])], 'Pengajuan disetujui', r.name, 'account')
  return v
}
export const centralReview = (o: Order) =>
  o.stage === 'Persetujuan pusat' || (o.seller === 0 && ['Perlu tarif', 'Tinjau pesanan'].includes(o.stage))
/** Uang yang masih harus kembali ke pembeli. */
export const refundDue = (o: Order) =>
  (o.stage === 'Menunggu refund' ? (o.refund ?? 0n) : 0n) +
  (o.latePayment && !o.latePayment.refundRef ? o.latePayment.amount : 0n) +
  (o.overpaid && !o.overpaid.refundRef ? o.overpaid.amount : 0n)
export const pendingCentralRefund = (o: Order) =>
  o.seller === 0 && !!refundDue(o)

export const centralProof = (o: Order) => o.seller === 0 && o.stage === 'Verifikasi'
export function lastPurchase(s: State, x: Account) {
  return s.orders
    .filter((o) => o.buyer === x.id && o.paid && !o.pos && o.stage !== 'Batal' && !(o.refund && !o.shipped))
    .reduce((t, o) => Math.max(t, o.paid!), 0)
}
export function reminders(s: State, a: Account, now = Date.now()) {
  const hour = 3600000,
    days = 24 * hour
  const jobs: { title: string; detail: string; to: string }[] = []
  function add(title: string, anchor: number | undefined, scale: number, schedule: number[], to: string) {
    if (!anchor) return
    for (const n of schedule.filter((i) => now - anchor >= scale * i))
      jobs.push({ title, detail: 'Pengingat ' + n + (scale === hour ? ' jam' : ' hari'), to })
  }
  for (const o of s.orders) {
    if (o.stage === 'Menunggu pembayaran' && (o.buyer === a.id || o.seller === a.id))
      add('Pembayaran #' + o.id, o.issued ?? o.time, hour, [12, 24, 48], 'order/' + o.id)
    if (o.stage === 'Verifikasi' && o.seller === a.id)
      add('Periksa bukti #' + o.id, o.proofs?.at(-1)?.time ?? o.time, hour, [3, 6, 12], 'order/' + o.id)
  }
  for (const o of s.orders)
    if (['Dikirim', 'Pengganti dikirim'].includes(o.stage)) {
      if (o.buyer === a.id) add('Konfirmasi barang #' + o.id, sentAt(o), days, [3, 5], 'order/' + o.id)
      if (o.seller === a.id)
        add('Kiriman belum dikonfirmasi #' + o.id, sentAt(o), days, [closeAfterDays], 'order/' + o.id)
    }
  if (a.role === 0)
    for (const po of s.purchases)
      if (!po.closed) add('Penerimaan PO #' + po.id, po.anchor, days, [10, 15, 20, 30], 'podetail/' + po.id)
  if (a.role <= 2)
    for (const x of s.accounts.filter((x) => x.id !== a.id && x.active && canMonitor(a, x))) {
      const levels =
        x.role === 3 ? [90, 60, 30] : x.role === 2 ? [90, 30] : [1, 4].includes(x.role) ? [30] : []
      const step = levels[a.role]
      if (step) {
        const anchor = a.role
          ? Math.max(
              x.placed ?? x.joined ?? 0,
              ...monitored(s, a, x).map((o) =>
                o.stage === 'Batal' || (o.refund && !o.shipped) ? 0 : (o.paid ?? 0),
              ),
            )
          : lastPurchase(s, x) || x.joined
        add('Aktivitas ' + x.name, anchor, days, [step], 'member/' + x.id)
      }
    }
  if (a.role === 1)
    for (const g of s.goods)
      if (available(s, a.id, g.id) < g.limit)
        jobs.push({ title: g.name, detail: 'Stok di bawah ' + g.limit, to: 'inventory' })
  if (a.role < 5) add('Stok opname', a.opname ?? a.joined, days, [14], 'count')
  return jobs
}

export const documentLifetime = 7 * 24 * 60 * 60 * 1000

// Setoran yang ditemukan saat pembatalan harus dikembalikan, bukan penjualan lunas.
function settled(o: Order) {
  return !!o.paid && o.stage !== 'Batal' && o.deposit === undefined && (!o.pos || !!o.received)
}
export function recordPayment(s: State, o: Order) {
  if (!settled(o) || o.paymentRecord?.revision === o.revision) return
  o.paymentRecord = {
    id: o.id,
    revision: o.revision,
    company: s.company,
    seller: sellerLabel(s, o),
    customer: o.customerLabel || (o.pos ? 'Pelanggan umum' : (s.accounts[o.buyer]?.name ?? 'Pelanggan')),
    issued: o.issued ?? o.time,
    paid: o.paid!,
    source: o.source,
    method: o.method,
    bank: o.bank,
    address: o.address,
    lines: o.lines.map(({ name, price, qty }) => ({ name, price, qty })),
    fee: o.fee,
    discount: o.discount,
    credit: o.credit,
    total: o.total,
    cash: o.cash,
  }
}
export function canDocument(a: Account, o: Order, kind: DocumentKind) {
  return (
    canRead(a, o) &&
    !a.pendingRecovery &&
    !blocked(a, o.pos ? 'pos' : 'orders') &&
    (a.id === o.seller || a.id === o.buyer) &&
    settled(o) &&
    (kind === 'receipt' || (kind === 'invoice' && !o.pos))
  )
}
export function latestDocumentLink(s: State, o: Order, kind: DocumentKind) {
  return s.shares?.find((v) => v.order === o.id && v.revision === o.revision && v.kind === kind)
}
export function shareDocument(
  s: State,
  a: Account,
  o: Order,
  kind: DocumentKind,
  renew = false,
  now = Date.now(),
) {
  ensure(canDocument(a, o, kind), 'Dokumen tidak dapat dibagikan.')
  const previous = latestDocumentLink(s, o, kind)
  if (previous && previous.deadline > now) return previous
  ensure(!previous || renew, 'Tautan kedaluwarsa. Terbitkan ulang dari riwayat pesanan.')
  recordPayment(s, o)
  const link: DocumentLink = {
    owner: a.id,
    order: o.id,
    revision: o.revision,
    kind,
    ref: crypto.randomUUID(),
    created: now,
    deadline: now + documentLifetime,
  }
  ;(s.shares ??= []).unshift(link)
  return link
}
export function sharedDocument(s: State, a: Account, ref: string, now = Date.now()) {
  const link = s.shares?.find((v) => v.ref === ref)
  if (!link || link.deadline <= now || (!link.kind && link.owner !== a.id)) return
  const order = s.orders.find((o) => o.id === link.order && o.revision === link.revision)
  if (!order) return
  const kind = link.kind ?? (order.pos ? 'receipt' : 'invoice')
  if (!canDocument(a, order, kind)) return
  return { order, kind, link }
}

export function recipients(s: State, a: Account) {
  return s.accounts.filter(
    (x) =>
      x.active &&
      !x.archived &&
      !lastPurchase(s, x) &&
      Date.now() - (x.joined ?? 0) <= 604800000 &&
      ((a.role === 1 && x.role === 3 && seller(x) === a.id) || (a.role === 0 && x.role === 4)),
  )
}
export function offerPack(s: State, a: Account, title: string, ids: number[], lines: [number, number][]) {
  const eligible = recipients(s, a)
  ensure(
    a.active && !a.archived && ids.length && ids.every((id) => eligible.some((x) => x.id === id)),
    'Periksa penerima yang masih memenuhi syarat.',
  )
  ensure(lines.length && title.trim(), 'Isi nama dan minimal satu produk.')
  const items = lines.map(([id, qty]) => {
    const g = s.goods[id]
    ensure(g?.active && integer(qty) <= available(s, a.id, id), 'Stok paket tidak tersedia.')
    return { g, qty }
  })
  for (const id of new Set(ids)) {
    const to = s.accounts[id]!
    const cart: Cart = {}
    for (const { g, qty } of items) cart[g.id] = { price: price(g, to.role), qty }
    const k = ++s.seq
    s.packs.unshift({
      id: k,
      by: a.id,
      to: id,
      title,
      cart,
      status: 'Baru',
      expires: Date.now() + 604800000,
    })
    notify(s, [id], title, 'Tawaran baru', 'packdetail/' + k)
  }
}

export function appoint(s: State, admin: Account, former: Account, head: Account, note: string) {
  ensure(
    !admin.role &&
      admin.active &&
      !admin.archived &&
      former.role === 1 &&
      !former.active &&
      !former.replacedBy &&
      note.trim(),
    'Catat serah terima sebelum menetapkan pengganti.',
  )
  ensure(
    head.role === 2 &&
      head.active &&
      !head.archived &&
      head.branch === former.branch &&
      head.bank &&
      seller(head) === former.id,
    'Pilih Leader aktif dengan rekening yang sah.',
  )
  ensure(
    !s.accounts.some((x) => x.role === 1 && x.branch === head.branch && x.active),
    'Sudah ada kepala cabang aktif.',
  )
  const previous = head.assigned ?? head.inviter
  former.replacedBy = head.id
  former.epoch++
  head.role = 1
  head.assigned = 0
  head.epoch++
  head.placed = Date.now()
  head.cart = {}
  for (const member of s.accounts.filter((x) => seller(x) === former.id && x.branch === head.branch)) {
    member.branchOwner = head.id
    member.epoch++
    member.cart = {}
    member.placed = head.placed
    if ((member.assigned ?? member.inviter) === head.id) member.assigned = 0
    notify(s, [member.id], 'Kepala cabang baru', head.name, 'account')
  }
  for (const pack of s.packs) if (pack.by === former.id && pack.status === 'Baru') pack.status = 'Dibatalkan'
  recomputeLeader(s, previous)
  notify(s, [head.id], 'Penugasan Kepala Cabang', head.branch, 'home')
  log(s, admin, 'Ganti Kepala Cabang', head.branch, {
    to: 'branch/' + head.id,
    before: former.name,
    after: head.name,
    reason: note,
  })
}
export function monitored(s: State, actor: Account, target: Account) {
  if (!canMonitor(actor, target)) return []
  return s.orders.filter(
    (o) =>
      o.buyer === target.id &&
      !o.pos &&
      (!actor.role || (o.time >= (target.placed ?? 0) && (o.origin ?? o.seller) === seller(target))),
  )
}

export function addSupplier(
  s: State,
  actor: Account,
  fields: { name: string; email: string; phone: string; address: string; bank: string },
) {
  const email = fields.email.trim().toLowerCase()
  ensure(actor.role === 0 && actor.active && !actor.archived, 'Pembuatan akun hanya oleh pusat.')
  ensure(
    fields.name.trim() && fields.address.trim() && fields.bank.trim(),
    'Lengkapi profil dan rekening.',
  )
  ensure(
    validEmail(email) && !s.accounts.some((x) => x.email.toLowerCase() === email),
    'Email tidak valid atau sudah dipakai.',
  )
  const phone = fields.phone.trim()
  ensure(
    !phone ||
      (/^62\d{8,13}$/.test(normalizedPhone(phone)) &&
        !s.accounts.some((x) => normalizedPhone(x.phone) === normalizedPhone(phone))),
    'Periksa nomor WhatsApp.',
  )
  const x = {
    ...account(s.accounts.length, 5, fields.name),
    address: fields.address,
    phone,
    email,
    bank: fields.bank,
    verified: false,
  }
  issueLink(s, x, 'Aktivasi')
  s.accounts.push(x)
  log(s, actor, 'Tambah Supplier', x.name, { to: 'vendor/' + x.id })
  return x
}

export function requestRecovery(s: State, owner: Account, email: string, note: string) {
  const next = email.trim().toLowerCase()
  ensure(
    owner.active && !owner.archived && owner.verified !== false && note.trim(),
    'Periksa akun dan keterangan pemilik.',
  )
  ensure(
    validEmail(next) && !s.accounts.some((a) => a.email.toLowerCase() === next),
    'Gunakan alamat email baru yang belum dipakai.',
  )
  ensure(
    !s.requests.some(
      (r) => r.kind === 'Pemulihan' && r.status === 'Menunggu' && (r.by === owner.id || r.email === next),
    ),
    'Permintaan masih ditinjau.',
  )
  const id = ++s.seq
  s.requests.unshift({
    id,
    by: owner.id,
    name: owner.name,
    phone: owner.phone,
    email: next,
    note,
    kind: 'Pemulihan',
    status: 'Menunggu',
    leader: 0,
  })
  notify(s, [0], 'Pemulihan akses', owner.name, 'application/' + id)
}
export function recoverIdentity(s: State, actor: Account, r: Request, email: string) {
  const owner = s.accounts[r.by]
  ensure(
    actor.role === 0 &&
      actor.active &&
      !actor.archived &&
      actor.id !== r.by &&
      r.kind === 'Pemulihan' &&
      r.status === 'Menunggu',
    'Periksa kewenangan dan status pengajuan.',
  )
  ensure(
    owner &&
      owner.active &&
      !owner.archived &&
      r.email === email &&
      email &&
      !s.accounts.some((a) => a.email.toLowerCase() === email),
    'Alamat baru harus sesuai pengajuan dan belum dipakai.',
  )
  owner.email = email
  owner.epoch++
  owner.pendingRecovery = true
  s.shares = s.shares?.filter((x) => {
    const order = s.orders.find((o) => o.id === x.order)
    return x.owner !== owner.id && order?.seller !== owner.id && order?.buyer !== owner.id
  })
  issueLink(s, owner, 'Pemulihan')
  r.status = 'Disetujui'
}

export function holdSale(s: State, a: Account) {
  ensure(
    s.accounts[a.id] === a && a.role < 5 && a.active && !a.archived && !blocked(a, 'pos'),
    'Akses kasir ditolak.',
  )
  ensure(Object.keys(a.till).length, 'Pilih produk terlebih dahulu.')
  ensure(!Object.keys(a.tillInvalid ?? {}).length, 'Perbaiki jumlah di keranjang.')
  a.held ??= []
  a.held.unshift({
    id: ++s.seq,
    actor: a.id,
    role: a.role,
    label: a.tillLabel?.trim() ?? '',
    time: Date.now(),
    cart: a.till,
  })
  a.till = {}
  a.tillLabel = undefined
}

export function takeSale(s: State, a: Account, id: number, mode: 'cancel' | 'resume' | 'swap' | 'discard') {
  const held = a.held?.find((x) => x.id === id && x.actor === a.id && x.role === a.role)
  ensure(
    s.accounts[a.id] === a && held && a.role < 5 && a.active && !a.archived && !blocked(a, 'pos'),
    'Transaksi tidak tersedia.',
  )
  if (mode !== 'cancel') {
    if (Object.keys(a.till).length) {
      ensure(mode === 'swap' || mode === 'discard', 'Tahan atau kosongkan keranjang aktif terlebih dahulu.')
      if (mode === 'swap') holdSale(s, a)
    }
    a.tillInvalid = undefined
    a.till = held.cart
    a.tillLabel = held.label
  }
  a.held = a.held!.filter((x) => x.id !== id)
}

export function markRead(x: Account, id: number) {
  if (x.read.includes(id)) return
  x.read.push(id)
  x.readAt ??= {}
  x.readAt[id] = Date.now()
}

// Lampiran SKB hari libur nasional Indonesia 2026 dan 2027. Tanggal sipil WIB.
export const religiousDays: ReadonlySet<string> = new Set([
  '2026-01-16',
  '2026-03-21',
  '2026-03-22',
  '2026-05-27',
  '2026-06-16',
  '2026-08-25',
  '2027-01-05',
  '2027-03-10',
  '2027-03-11',
  '2027-05-17',
  '2027-06-06',
  '2027-08-15',
  '2027-12-26',
])
export function reflectionIndex(
  time: number,
  accountId: number,
  size: number,
  holy: ReadonlySet<string> = religiousDays,
) {
  const wib = new Date(time + 25200000)
  const shared = holy.has(wib.toISOString().slice(0, 10)) || wib.getUTCDay() === 5
  return (Math.floor(wib.getTime() / 18000000) + (shared ? 0 : accountId)) % size
}

export function charge(s: State, o: Order) {
  const seller = s.accounts[o.seller],
    profile = seller?.qris
  ensure(
    seller?.active &&
      !seller.archived &&
      seller.role <= 4 &&
      !blocked(seller, o.pos ? 'pos' : 'orders') &&
      profile?.active,
    'Aktifkan QRIS di Rekening tujuan.',
  )
  ensure(
    !o.charge &&
      !o.paid &&
      ((o.pos && o.stage === 'Verifikasi') ||
        (!o.pos && o.issued && o.stage === 'Menunggu pembayaran' && o.method === 'Transfer')),
    'Tagihan tidak tersedia.',
  )
  o.charge = {
    name: profile.name,
    expires: Date.now() + 900000,
    payload: dynamicQr(profile.text, outstanding(o)),
  }
  o.method = 'QRIS'
  o.stage = 'Verifikasi'
  o.amount = outstanding(o)
  log(s, seller, 'QRIS diterbitkan', 'Pesanan #' + o.id, { to: 'order/' + o.id })
}
export function cancelQr(s: State, o: Order) {
  ensure(o.charge && !o.paid && o.stage === 'Verifikasi', 'Tagihan sudah ditutup.')
  const reason = o.charge.expires <= Date.now() ? 'kedaluwarsa' : 'dibatalkan'
  o.notes.push('QRIS ' + reason)
  log(s, s.accounts[o.seller], 'QRIS ' + reason, 'Pesanan #' + o.id, { to: 'order/' + o.id })
  o.charge = undefined
  if (o.pos) o.stage = 'Batal'
  else {
    o.stage = 'Menunggu pembayaran'
    o.method = 'Transfer'
    o.amount = undefined
    // QRIS sempat berjalan. Beri waktu satu jam untuk memilih cara lain.
    if (o.payBy) o.payBy = Math.max(o.payBy, Date.now() + 3600000)
  }
}
export function totals(s: State, a: Account, shift: Shift) {
  const sales = s.orders.filter((o) => o.seller === a.id && o.shiftId === shift.id && o.paid && !o.voidReason)
  const gross = sales.reduce((n, o) => n + o.total - (o.refunded ?? 0n), 0n)
  const expected = sales.reduce(
    (n, o) => (o.method === 'Tunai' ? n + o.total - (o.refunded ?? 0n) : n),
    shift.entries.reduce((n, x) => n + x.value, shift.opening),
  )
  return { count: sales.length, gross, expected }
}
export function closeShift(s: State, a: Account, id: number, actual: bigint, note: string) {
  const shift = a.shifts?.find((x) => x.id === id && !x.report)
  ensure(
    s.accounts[a.id] === a &&
      a.role <= 4 &&
      a.active &&
      !a.archived &&
      !blocked(a, 'pos') &&
      shift &&
      actual >= 0n,
    'Periksa shift dan saldo akhir.',
  )
  ensure(
    !s.orders.some(
      (o) =>
        o.shiftId === id && (o.stage === 'Verifikasi' || o.queue === 'pending' || o.queue === 'conflict'),
    ),
    'Selesaikan verifikasi dan antrean terlebih dahulu.',
  )
  const summary = totals(s, a, shift)
  ensure(summary.expected === actual || note.trim(), 'Jelaskan selisih kas.')
  shift.report = { ...summary, actual, note, at: Date.now() }
  log(s, a, 'Tutup shift', 'Shift #' + id, {
    before: currency(summary.expected),
    after: currency(actual),
    reason: note,
  })
}
export function voidSale(s: State, a: Account, o: Order, reason: string) {
  ensure(
    s.accounts[a.id] === a &&
      s.orders.includes(o) &&
      a.active &&
      !a.archived &&
      a.role <= 4 &&
      !blocked(a, 'pos') &&
      o.pos &&
      o.seller === a.id &&
      o.stage === 'Selesai' &&
      o.paid &&
      !o.refunded &&
      !o.returnLog?.length &&
      !o.voidReason &&
      o.lines.every((l) => !l.returned),
    'Nota tidak dapat dibatalkan.',
  )
  ensure(!a.role || Date.now() - o.paid <= 86400000, 'Batas pembatalan 24 jam terlewati.')
  ensure(reason.trim().length >= 5, 'Tuliskan alasan minimal 5 karakter.')
  const at = Date.now()
  let cost = 0n,
    units = 0
  for (const l of o.lines) {
    move(s, a.id, l.product, l.qty, 'Void #' + o.id, l.cost, 0n, { kind: 'kembali', ref: o.id })
    l.returned = l.qty
    cost += l.cost * BigInt(l.qty)
    units += l.qty
  }
  ;(o.adjustments ??= []).push({ at, net: -o.total, cost: -cost, units: -units, credit: 0n })
  o.refunded = o.total
  ;(o.refunds ??= []).push({ at, amount: o.total, reference: 'VOID-' + o.id })
  if (o.queue === 'conflict') o.queue = 'done'
  o.stage = 'Batal'
  o.voidReason = reason.trim()
  const active = a.shifts?.find((x) => !x.report)
  if (active && active.id !== o.shiftId && o.method === 'Tunai')
    active.entries.push({ value: -o.total, reason: 'Void #' + o.id, at })
  log(s, a, 'Void nota', 'Nota #' + o.id, { to: 'order/' + o.id, before: currency(o.total), after: 'Rp0', reason })
  o.notes.push('VOID · ' + reason)
}
