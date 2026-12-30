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
export type Account = {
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
  inviter?: number
  epoch: number
  link?: { id: number; deadline: number; kind: string }
  pendingRecovery?: boolean
  verified?: boolean
  read: number[]
  nickname: string
}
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
  | 'Siap diambil'
  | 'Selesai'
  | 'Batal'
  | 'Retur diajukan'
  | 'Menunggu refund'
  | 'Penggantian'
  | 'Pengganti dikirim'
  | 'Refund selesai'
export type Order = {
  id: number
  buyer: number
  seller: number
  lines: Line[]
  stage: Stage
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
  amount?: bigint
  promo?: string
  reference?: string
  notes: string[]
  requested?: { index: number; qty: number; reason: string; proof: string }
  corrections?: { at: number; kind: 'Retur' | 'Penggantian'; amount: bigint }[]
  refunds?: { at: number; amount: bigint; reference: string; proof?: string }[]
  refund?: bigint
  cash?: bigint
  method: string
  pos: boolean
  signedRole?: Role
  paid?: number
  shipped?: boolean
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
export type Movement = { owner: number; product: number; qty: number; reason: string; time: number }
export type Message = {
  id: number
  title: string
  text: string
  to: number[]
  route: string
  time: number
  file?: string
  popup?: boolean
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
  versions: string[]
  events: string[]
  supplier: number
  settlements?: { at: number; amount: bigint; reference: string }[]
  reviews?: { reason: string; note: string; at: number }[]
  anchor?: number
  history?: { qty: number; unit: bigint; freight: bigint; at: number; event: string }[]
}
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
}
export type Offer = { id: number; item: number; qty: number; price: bigint; status: string; note: string }
export type State = {
  accounts: Account[]
  goods: Product[]
  orders: Order[]
  promos: Promo[]
  stock: Record<string, number>
  costs: Record<string, bigint>
  bad: Record<string, number>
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
  allocations: { order: number; source: number; value: bigint; released?: number }[]
  expenses: { owner: number; amount: bigint; note: string; time: number }[]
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
  audit: string[]
  rate: bigint
  needsQuote?: boolean
  zoneRates?: Record<string, bigint>
  regional?: boolean
  shares?: { owner: number; order: number; revision: number; deadline: number; ref: string }[]
  contact: string
  company: string
  seq: number
  evidenceRequired?: boolean
}
export const currency = (x: bigint | number) => 'Rp' + x.toLocaleString('id-ID')
export const day = (t = Date.now()) => new Date(t + 25200000).toISOString().slice(0, 10)
export const fmt = (t: number) =>
  new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' })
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
export const account = (id: number, role: Role, name: string): Account => ({
  id,
  role,
  name,
  joined: Date.now(),
  nickname: '',
  email: 'demo' + id + '@example.invalid',
  phone: '0812000010' + id,
  address: 'Jl. Melati 12, Solo',
  branch: role >= 1 && role <= 3 ? 'Solo' : '',
  bank: 'BSI · 000100' + id,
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
) {
  const k = key(owner, product),
    before = stock(s, owner, product),
    after = before + qty
  ensure(after >= 0, 'Stok fisik tidak mencukupi.')
  if (cost !== undefined && qty > 0)
    s.costs[k] = ((s.costs[k] ?? 0n) * BigInt(before) + cost * BigInt(qty) + adjustment) / BigInt(after)
  s.stock[k] = after
  s.moves.unshift({ owner, product, qty, reason, time: Date.now() })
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
export const seller = (a: Account) => ([2, 3].includes(a.role) ? (a.branchOwner ?? 1) : 0)
export function sellerLabel(s: State, o: Order) {
  return (
    o.sellerLabel ??
    (o.seller === 0
      ? 'Pusat'
      : o.pos
        ? s.accounts[o.seller]!.name
        : 'Cabang ' + s.accounts[o.seller]!.branch)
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
        s.audit.unshift('Ikut pindah · ' + child.name + ' · ' + old + ' → ' + branch + ' · ' + day())
        continue
      }
      child.assigned = 0
      child.epoch++
      s.audit.unshift('Pemantauan sementara oleh pusat · ' + child.name + ' · ' + old)
    }
  }
  assign(x, supervisor)
  if (x.role === 4) x.role = 3

  recomputeLeader(s, previous)
  recomputeLeader(s, supervisor)
  recomputeLeader(s, x.id)
  s.audit.unshift(
    'Penempatan · ' + actor.name + ' · ' + x.name + ' · ' + old + ' → ' + branch + ' · ' + day(),
  )
  notify(s, [head.id], 'Penempatan anggota', x.name, 'member/' + x.id)
}

export const canRead = (a: Account, o: Order) =>
  a.active && !a.archived && (o.buyer === a.id || o.seller === a.id || (a.role === 0 && !o.pos))
export const subtotal = (lines: Line[]) => lines.reduce((v, l) => v + l.price * BigInt(l.qty), 0n)
export function basket(s: State, a: Account, pos = false): Line[] {
  const cart = pos ? a.till : a.cart
  return Object.entries(cart).map(([id, c]) => {
    const g = s.goods[+id]
    ensure(g?.active, 'Produk tidak tersedia.')
    const unit = price(g, a.role, pos)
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
export function quote(s: State, a: Account, lines: Line[], code: string) {
  if (!code) return 0n
  const promo = s.promos.find((p) => p.code === code.toUpperCase().trim())
  ensure(
    promo?.active && promo.role === a.role && promo.start <= day() && day() <= promo.end,
    'Promo tidak berlaku untuk akun atau tanggal ini.',
  )
  const used = s.orders.filter((o) => o.promo === promo.code && o.stage !== 'Batal')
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
    source: string
    redirect?: boolean
    acceptedFee?: bigint
    region?: string
  },
) {
  const { pos, ship, method, source, cash, address, redirect } = options
  ensure(a.active && !a.archived && a.role !== 5 && (!pos || a.role <= 4), 'Akses ditolak.')
  ensure(pos || a.role !== 0, 'Gunakan POS untuk mencatat penjualan langsung.')
  ensure(!pos || ['Kasir', 'WhatsApp', 'Event', 'Offline'].includes(source), 'Pilih sumber penjualan POS.')
  ensure(
    !blocked(a, pos ? 'pos' : 'orders') && (!options.code || !blocked(a, 'promo')),
    'Akses transaksi dibatasi.',
  )
  ensure(
    pos || !seller(a) || a.branch === s.accounts[seller(a)]?.branch,
    'Cabang tujuan belum memiliki penanggung jawab simulasi.',
  )
  ensure(pos || (s.accounts[seller(a)]?.active && !s.accounts[seller(a)]?.archived), 'Penjual belum aktif.')
  const lines = basket(s, a, pos),
    owner = pos ? a.id : seller(a)
  ensure(lines.length, 'Keranjang kosong.')
  ensure(!pos || ['Tunai', 'Transfer'].includes(method), 'Metode tidak tersedia.')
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
    source,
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
  s.orders.unshift(order)
  if (pos && method === 'Tunai') {
    order.paid = Date.now()
    complete(s, order)
  }
  if (pos) a.till = {}
  else {
    for (const pack of s.packs.filter(
      (x) =>
        x.status === 'Terima' &&
        x.to === a.id &&
        !x.order &&
        x.by === owner &&
        lines.some((l) => a.cart[l.product]?.packs?.includes(x.id)),
    ))
      pack.order = order.id
    a.cart = {}
  }
  notify(s, pos ? [owner] : [owner, order.buyer], 'Pesanan #' + order.id, order.stage, 'order/' + order.id)
  return order
}
function dispatch(s: State, o: Order) {
  ensure(!o.shipped, 'Pesanan sudah diserahkan.')
  for (const l of o.lines) {
    l.cost = s.costs[key(o.seller, l.product)] ?? 0n
    move(s, o.seller, l.product, -l.qty, 'Penjualan #' + o.id)
  }
  o.shipped = true
}
function complete(s: State, o: Order) {
  ensure(!o.received, 'Penerimaan sudah tercatat.')
  if (!o.shipped) dispatch(s, o)
  o.received = Date.now()
  o.stage = 'Selesai'
  if (o.pos || s.accounts[o.buyer]?.role === 6) return
  for (const l of o.lines) move(s, o.buyer, l.product, l.qty, 'Terima #' + o.id, l.price, -l.discount)
  if (s.accounts[o.seller]?.role === 1 && o.discount > 0n && (o.signedRole === 3 || o.signedRole === 2))
    s.vouchers.push({ owner: o.seller, source: o.id, amount: o.discount, used: 0n })
}
export function allocate(s: State, a: Account, o: Order, value: bigint) {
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
function releaseCredit(s: State, o: Order) {
  for (const x of s.allocations.filter((x) => x.order === o.id && !x.released)) {
    s.vouchers.find((v) => v.source === x.source)!.used -= x.value
    x.released = Date.now()
  }
}
export const voucherBalance = (s: State, owner?: number) =>
  s.vouchers
    .filter((x) => owner === undefined || x.owner === owner)
    .reduce((v, x) => v + (x.amount > x.used ? x.amount - x.used : 0n), 0n)
export function change(s: State, a: Account, o: Order, action: string, data: Record<string, string> = {}) {
  ensure(canRead(a, o), 'Akses pesanan ditolak.')
  const buyer = o.buyer === a.id,
    own = o.seller === a.id
  const allow = (ok: boolean, ...stages: Stage[]) =>
    ensure(ok && stages.includes(o.stage), 'Status berubah atau tindakan tidak diizinkan.')
  const previous = o.stage
  switch (action) {
    case 'Teruskan ke pusat':
      allow(own, 'Persetujuan cabang')
      o.stage = 'Persetujuan pusat'
      break
    case 'Setujui pengalihan':
      allow(a.id === 0, 'Persetujuan pusat')
      o.fee = o.ship === 'Kirim' ? rupiah(data.fee) : 0n
      o.total = subtotal(o.lines) + o.fee - o.discount
      o.stage = 'Konfirmasi ongkir'
      break
    case 'Ajukan ongkir':
      allow(own && o.ship === 'Kirim', 'Tinjau pesanan', 'Perlu tarif')
      if (o.stage === 'Tinjau pesanan' && o.fee !== rupiah(data.fee))
        ensure(data.note?.trim(), 'Cantumkan alasan koreksi ongkir.')
      o.fee = rupiah(data.fee)
      o.total = subtotal(o.lines) + o.fee - o.credit - o.discount
      o.stage = 'Konfirmasi ongkir'
      break
    case 'Setujui ongkir':
      allow(buyer, 'Konfirmasi ongkir')
      if (o.redirected) {
        ensure(
          o.lines.every((l) => available(s, 0, l.product) >= l.qty),
          'Stok pusat belum cukup.',
        )
        o.seller = 0
        o.sellerLabel = 'Pusat'
        o.bank = s.accounts[0]!.bank
      }
      o.revision++
      o.stage = 'Tinjau pesanan'
      break
    case 'Terbitkan invoice':
      allow(own, 'Tinjau pesanan')
      o.issued = Date.now()
      if (o.total === 0n) {
        o.method = 'Nonkas'
        o.paid = o.issued
        o.stage = 'Lunas'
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
    case 'Verifikasi transfer':
      allow(own, 'Verifikasi')
      ensure(o.pos || o.amount === o.total, 'Nominal bukti berbeda dari invoice.')
      ensure(
        rupiah(data.amount) === o.total && data.reference?.trim(),
        'Cocokkan nominal dan referensi bank.',
      )
      ensure(
        !s.orders.some((x) => x.reference === data.reference!.trim() && x.bank === o.bank),
        'Mutasi ini sudah digunakan.',
      )
      o.reference = data.reference!.trim()
      o.paid = Date.now()
      o.stage = 'Lunas'
      if (o.pos) complete(s, o)
      break
    case 'Kirim barang':
      allow(own && o.ship === 'Kirim', 'Lunas')
      ensure(data.tracking?.trim(), 'Isi resi.')
      o.tracking = data.tracking
      dispatch(s, o)
      o.stage = 'Dikirim'
      break
    case 'Siap diambil':
      allow(own && o.ship === 'Ambil sendiri', 'Lunas')
      o.stage = 'Siap diambil'
      break
    case 'Terima barang':
      allow(buyer, 'Dikirim', 'Siap diambil')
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
      )
      if (o.paid) {
        o.refund = o.total
        o.stage = 'Menunggu refund'
      } else {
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
      o.requested = undefined
      o.stage = 'Selesai'
      break
    case 'Setujui retur': {
      allow(own, 'Retur diajukan')
      ensure(['Refund', 'Penggantian'].includes(data.resolution ?? ''), 'Pilih penyelesaian retur.')
      const r = o.requested!,
        l = o.lines[r.index]!
      if (s.accounts[o.buyer]?.role !== 6) {
        ensure(available(s, o.buyer, l.product) >= r.qty, 'Stok pembeli tidak cukup.')
        move(s, o.buyer, l.product, -r.qty, 'Retur #' + o.id)
      }
      const k = key(o.seller, l.product)
      s.bad[k] = (s.bad[k] ?? 0) + r.qty
      const share =
        (l.discount * BigInt(l.returned + r.qty)) / BigInt(l.qty) -
        (l.discount * BigInt(l.returned)) / BigInt(l.qty)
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
      l.returned += r.qty
      o.refund = l.price * BigInt(r.qty) - share
      o.stage = data.resolution === 'Penggantian' ? 'Penggantian' : 'Menunggu refund'
      break
    }
    case 'Kirim pengganti': {
      allow(own, 'Penggantian')
      const r = o.requested!,
        l = o.lines[r.index]!
      ensure(available(s, a.id, l.product) >= r.qty, 'Stok tidak cukup.')
      move(s, a.id, l.product, -r.qty, 'Penggantian')
      o.refund = 0n
      o.stage = 'Pengganti dikirim'
      break
    }
    case 'Terima pengganti': {
      allow(buyer, 'Pengganti dikirim')
      const r = o.requested!,
        l = o.lines[r.index]!
      const value =
        (l.discount * BigInt(l.returned)) / BigInt(l.qty) -
        (l.discount * BigInt(l.returned - r.qty)) / BigInt(l.qty)
      const v = s.vouchers.find((x) => x.source === o.id)
      if (s.accounts[o.buyer]?.role !== 6)
        move(s, o.buyer, l.product, r.qty, 'Terima pengganti', l.price, -value)
      ;(o.corrections ??= []).push({
        at: Date.now(),
        kind: 'Penggantian',
        amount: (l.standard - l.price) * BigInt(r.qty) + value,
      })
      if (v) v.amount += value
      l.returned -= r.qty
      o.stage = 'Selesai'
      o.requested = undefined
      break
    }
    case 'Selesaikan refund':
      allow(own, 'Menunggu refund')
      ensure(data.note?.trim(), 'Catat referensi refund simulasi.')
      ensure(!o.refund || data.file, 'Lampirkan bukti refund simulasi.')
      ensure(!o.refunds?.some((x) => x.reference === data.note!.trim()), 'Referensi refund sudah dipakai.')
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
  o.notes.push(previous + ' → ' + action + ' ' + (data.note ?? ''))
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
function requirePOAdmin(a: Account) {
  ensure(a.id === 0 && a.role === 0 && a.active && !a.archived, 'Hanya pusat yang dapat mengubah PO.')
}
export function revisePO(a: Account, p: PO, qty: number, cost: bigint, reason: string) {
  requirePOAdmin(a)
  ensure(!p.closed && integer(qty) >= p.got, 'Jumlah kurang dari penerimaan atau PO sudah ditutup.')
  ensure(cost > 0n && reason.trim(), 'Lengkapi harga dan alasan revisi.')
  if (!p.history && p.got)
    p.history = [
      { event: 'Penerimaan awal', qty: p.got, unit: p.cost, freight: 0n, at: p.anchor ?? Date.now() },
    ]
  p.qty = qty
  p.cost = cost
  p.closed = qty === p.got
  const due = poDue(p)
  p.refund = p.paid > due ? p.paid - due : 0n
  p.versions.push(
    'Versi ' + (p.versions.length + 1) + ' · ' + qty + ' × ' + currency(cost) + ' · ' + reason.trim(),
  )
}
export function settlePO(a: Account, p: PO, reference: string) {
  requirePOAdmin(a)
  const ref = reference.trim()
  ensure(
    p.refund > 0n && ref && !p.settlements?.some((x) => x.reference === ref),
    'Periksa referensi dan sisa refund.',
  )
  ;(p.settlements ??= []).push({ at: Date.now(), amount: p.refund, reference: ref })
  p.paid -= p.refund
  p.refund = 0n
}
export function receivePO(s: State, a: Account, p: PO, qty: number, freight: bigint, event: string) {
  requirePOAdmin(a)
  event = event.trim()
  ensure(
    !p.closed &&
      freight >= 0n &&
      event &&
      !p.events.some((e) => e.trim() === event) &&
      !p.history?.some((h) => h.event.trim() === event),
    'Penerimaan tidak valid atau sudah tercatat.',
  )
  ensure(integer(qty) + p.got <= p.qty, 'Jumlah melebihi sisa PO.')
  const item = s.supply[p.item]
  ensure(item && item.supplier === p.supplier && s.goods[item.product], 'Periksa padanan SKU dan Supplier.')
  p.got += qty
  p.anchor = Date.now()
  ;(p.history ??= []).push({ qty, unit: p.cost, freight, event, at: p.anchor })
  p.events.push(event)
  p.closed = p.got === p.qty
  move(s, 0, item.product, qty, 'Penerimaan PO #' + p.id, p.cost, freight)
  notify(
    s,
    [p.supplier],
    'Penerimaan PO #' + p.id,
    p.got + ' dari ' + p.qty + ' diterima',
    'podetail/' + p.id,
  )
}
export function closePO(a: Account, p: PO, note: string) {
  requirePOAdmin(a)
  ensure(!p.closed && note.trim(), 'Periksa status dan alasan penutupan.')
  p.closed = true
  p.versions.push(note)
  const bill = poDue(p)
  p.refund = p.paid > bill ? p.paid - bill : 0n
}

export function issueLink(s: State, x: Account, kind: string) {
  ensure(x.email.trim() && !x.archived, 'Verifikasi alamat email terlebih dahulu.')
  x.link = { id: ++s.seq, deadline: Date.now() + 30 * 60000, kind }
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
export function poDue(p: PO) {
  const entries = p.history ?? []
  const received = entries.reduce((n, h) => n + h.qty, 0)
  return (
    entries.reduce((n, h) => n + h.unit * BigInt(h.qty), 0n) +
    p.cost * BigInt((p.closed ? p.got : p.qty) - received)
  )
}
export const normalizedPhone = (n: string) => n.replace(/[\s()-]/g, '').replace(/^(?:0|\+62)/, '62')
export function blocked(x: Account, right: string, at = day()) {
  return x.restrictions?.find(
    (v) => !v.revoked && v.rights.includes(right) && v.from <= at && at <= v.until,
  )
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
  s.audit.unshift(label + ' · ' + x.name)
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
    /\.(test|invalid)$/i.test(email) &&
      !s.accounts.some((x) => x.email.toLowerCase() === email.toLowerCase()),
    'Periksa email demo.',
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
              ...monitored(s, a, x).map((o) => (o.stage === 'Batal' ? 0 : (o.paid ?? 0))),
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

export function shareInvoice(s: State, a: Account, o: Order, now = Date.now()) {
  ensure(
    canRead(a, o) && (a.id === o.seller || a.id === o.buyer) && (!o.pos || o.received),
    'Dokumen tidak dapat dibagikan.',
  )
  const ref = 'salinan-' + ++s.seq
  ;(s.shares ??= []).push({ owner: a.id, order: o.id, revision: o.revision, deadline: now + 86400000, ref })
  return ref
}
export function sharedInvoice(s: State, a: Account, ref: string, now = Date.now()) {
  const token = s.shares?.find((v) => v.ref === ref && v.owner === a.id && v.deadline > now)
  return (
    token &&
    s.orders.find(
      (o) =>
        o.id === token.order &&
        o.revision === token.revision &&
        canRead(a, o) &&
        (o.seller === a.id || o.buyer === a.id),
    )
  )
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
  for (const pack of s.packs)
    if (pack.by === former.id && pack.status === 'Baru') pack.status = 'Dibatalkan'
  recomputeLeader(s, previous)
  notify(s, [head.id], 'Penugasan Kepala Cabang', head.branch, 'home')
  s.audit.unshift(day() + ' · ' + former.name + ' → ' + head.name + ' · ' + note)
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
    'Lengkapi profil dan rekening simulasi.',
  )
  ensure(
    /^[^@ ]+@[^@ ]+\.(test|invalid)$/.test(email) &&
      !s.accounts.some((x) => x.email.toLowerCase() === email),
    'Periksa keunikan email demo .test atau .invalid.',
  )
  const phone = fields.phone.trim()
  ensure(
    !phone ||
      (/^62\d{8,13}$/.test(normalizedPhone(phone)) &&
        !s.accounts.some((x) => normalizedPhone(x.phone) === normalizedPhone(phone))),
    'Periksa nomor WhatsApp simulasi.',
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
  s.audit.unshift('Supplier · ' + x.name + ' · ' + day())
  return x
}

export function requestRecovery(s: State, owner: Account, email: string, note: string) {
  const next = email.trim().toLowerCase()
  ensure(
    owner.active && !owner.archived && owner.verified !== false && note.trim(),
    'Periksa akun dan data pemilik simulasi.',
  )
  ensure(
    /^[^@ ]+@[^@ ]+\.(test|invalid)$/.test(next) && !s.accounts.some((a) => a.email.toLowerCase() === next),
    'Gunakan alamat simulasi baru .test atau .invalid.',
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
  s.shares = s.shares?.filter((x) => x.owner !== owner.id)
  issueLink(s, owner, 'Pemulihan')
  r.status = 'Disetujui'
}
