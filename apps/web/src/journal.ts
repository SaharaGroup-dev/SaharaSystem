import { log } from './audit.ts'
import {
  currency,
  day,
  ensure,
  key,
  type Account,
  type MoveKind,
  type Movement,
  type Order,
  type PO,
  type State,
} from './domain.ts'
import { failedDelivery, handover } from './finance.ts'

/*
 * Jurnal diturunkan dari transaksi, jadi tidak ada pencatatan kedua yang bisa berbeda.
 * Nilai positif berarti debit, negatif berarti kredit. Setiap ayat selalu berjumlah nol.
 * Penjualan diakui saat barang diserahkan. Tanggal pengakuan resmi masih perlu persetujuan Finance (T08).
 */
export const chart = {
  kas: ['1-100', 'Kas'],
  bank: ['1-110', 'Bank'],
  voucherPiutang: ['1-200', 'Piutang voucher dari Pusat'],
  retur: ['1-210', 'Piutang retur ke Pusat'],
  persediaan: ['1-300', 'Persediaan'],
  karantina: ['1-310', 'Persediaan karantina'],
  pengganti: ['1-320', 'Barang pengganti dikirim'],
  mukaBeli: ['1-400', 'Uang muka pembelian'],
  utang: ['2-100', 'Utang supplier'],
  mukaJual: ['2-200', 'Uang muka pelanggan'],
  refund: ['2-210', 'Utang refund'],
  voucherUtang: ['2-300', 'Kewajiban voucher cabang'],
  modal: ['3-100', 'Modal awal'],
  kasir: ['3-200', 'Setoran dan pengambilan kas kasir'],
  penjualan: ['4-100', 'Penjualan'],
  returJual: ['4-110', 'Retur penjualan'],
  ongkir: ['4-200', 'Pendapatan ongkir'],
  promo: ['4-300', 'Penggantian promo dari Pusat'],
  hpp: ['5-100', 'HPP'],
  ongkirBeli: ['5-200', 'Ongkir pembelian'],
  beban: ['6-100', 'Beban operasional'],
  promoBeban: ['6-200', 'Beban promo cabang'],
  selisihStok: ['6-300', 'Selisih dan kerugian stok'],
  selisihKas: ['6-310', 'Selisih kas'],
} as const
export type Ledger = keyof typeof chart
export type Leg = readonly [Ledger, bigint]
export type Entry = { at: number; title: string; to?: string; legs: Leg[] }
export const ledgers = Object.keys(chart) as Ledger[]

export const canJournal = (a: Account) => a.role <= 1 && a.active && !a.archived

/** Akun lawan untuk mutasi stok. Penjelasan nilainya ada di Posting pada domain.ts. */
const against: Record<MoveKind, Ledger> = {
  jual: 'hpp',
  kembali: 'hpp',
  tukar: 'selisihStok',
  ganti: 'pengganti',
  beli: 'mukaBeli',
  retur: 'retur',
  po: 'utang',
  awal: 'modal',
  selisih: 'selisihStok',
}
const total = (list: { amount: bigint }[] | undefined) => (list ?? []).reduce((n, x) => n + x.amount, 0n)

function stockLegs(m: Movement, account: 'persediaan' | 'karantina'): Leg[] {
  const value = m.value ?? (m.unit ?? 0n) * BigInt(m.qty),
    basis = m.basis ?? value,
    freight = m.freight ?? 0n
  return [
    [account, value],
    [against[m.kind ?? 'selisih'], freight - basis],
    // Biaya angkut pembelian dianggap dibayar langsung dari bank.
    ['bank', -freight],
    ['selisihStok', basis - value],
  ]
}
/** Transaksi contoh yang stok awalnya sudah termasuk, sehingga tidak punya mutasi sendiri. */
function earlier(s: State, owner: number): Movement[] {
  const has = (kind: MoveKind, ref: number) => s.moves.some((m) => m.owner === owner && m.kind === kind && m.ref === ref)
  const list: Movement[] = []
  const add = (kind: MoveKind, ref: number, product: number, qty: number, time: number, value: bigint) =>
    list.push({ owner, product, qty, reason: '', time, kind, ref, value, basis: value })
  for (const o of s.orders) {
    const out = handover(o)
    if (o.seller === owner && out && !has('jual', o.id))
      for (const l of o.lines) add('jual', o.id, l.product, -l.qty, out, -l.cost * BigInt(l.qty))
    if (o.buyer === owner && o.received && !has('beli', o.id))
      for (const l of o.lines)
        add('beli', o.id, l.product, l.qty, o.received, l.price * BigInt(l.qty) - l.discount)
  }
  if (!owner)
    for (const p of s.purchases)
      for (const h of p.history ?? [])
        if (!p.events.includes(h.event))
          add('po', p.id, s.supply[h.item ?? p.item]!.product, h.qty, h.at, h.unit * BigInt(h.qty))
  return list
}
const titles: Record<MoveKind, string> = {
  jual: 'Biaya barang terjual',
  kembali: 'Barang kembali',
  tukar: 'Tukar barang',
  ganti: 'Kirim pengganti',
  beli: 'Terima barang',
  retur: 'Retur ke Pusat',
  po: 'Terima barang supplier',
  awal: 'Stok awal',
  selisih: 'Koreksi stok',
}

function sold(s: State, o: Order, post: (at: number | undefined, title: string, legs: Leg[]) => void) {
  const pocket: Ledger = o.method === 'Tunai' ? 'kas' : 'bank'
  const receipts = o.payments ?? (o.paid ? [{ at: o.paid, amount: o.deposit ?? o.total }] : [])
  for (const x of receipts)
    post(x.at, 'Pembayaran diterima', [
      [pocket, x.amount],
      ['mukaJual', -x.amount],
    ])
  if (o.deposit !== undefined)
    post(o.paid, 'Dana pesanan batal', [
      ['mukaJual', o.deposit],
      ['refund', -o.deposit],
    ])
  if (o.overpaid) {
    post(o.overpaid.at, 'Lebih bayar', [
      ['mukaJual', o.overpaid.amount],
      ['refund', -o.overpaid.amount],
    ])
    post(o.overpaid.refundedAt, 'Kembalikan kelebihan', [
      ['refund', o.overpaid.amount],
      ['bank', -o.overpaid.amount],
    ])
  }
  if (o.latePayment) {
    post(o.latePayment.at, 'Dana terlambat', [
      ['bank', o.latePayment.amount],
      ['refund', -o.latePayment.amount],
    ])
    post(o.latePayment.refundedAt, 'Refund dana terlambat', [
      ['refund', o.latePayment.amount],
      ['bank', -o.latePayment.amount],
    ])
  }
  if (o.paid && o.shipped)
    post(handover(o), 'Barang diserahkan', [
      ['mukaJual', o.total],
      ['voucherUtang', o.credit],
      ['ongkir', -o.fee],
      ['penjualan', o.fee - o.total - o.credit],
    ])
  for (const x of o.adjustments ?? []) {
    post(x.at, x.units > 0 ? 'Pengganti diterima' : 'Retur penjualan', [
      ['returJual', -x.net],
      ['refund', x.net],
    ])
    if (x.units > 0)
      post(x.at, 'Biaya barang pengganti', [
        ['hpp', x.cost],
        ['pengganti', -x.cost],
      ])
  }
  const failed = failedDelivery(o)
  // Kiriman gagal mengembalikan ongkir dan memulihkan voucher, di luar nilai barangnya.
  if (failed)
    post(failed, 'Batalkan ongkir dan voucher', [
      ['ongkir', o.fee],
      ['voucherUtang', -o.credit],
      ['refund', o.credit - o.fee],
    ])
  for (const x of o.refunds ?? (o.refunded ? [{ at: o.paid!, amount: o.refunded, reference: '' }] : []))
    post(x.at, 'Refund dibayar', [
      [o.shipped || o.deposit !== undefined ? 'refund' : 'mukaJual', x.amount],
      [x.reference.startsWith('RETUR-') ? 'kas' : pocket, -x.amount],
    ])
}
function bought(o: Order, post: (at: number | undefined, title: string, legs: Leg[]) => void) {
  for (const x of o.payments ?? (o.paid ? [{ at: o.paid, amount: o.deposit ?? o.total }] : []))
    post(x.at, 'Bayar ke Pusat', [
      ['mukaBeli', x.amount],
      ['bank', -x.amount],
    ])
  if (o.received)
    post(o.received, 'Ongkir dan voucher pembelian', [
      ['ongkirBeli', o.fee],
      ['voucherPiutang', -o.credit],
      ['mukaBeli', o.credit - o.fee],
    ])
  const back = (at: number | undefined, amount: bigint, from: Ledger) =>
    post(at, 'Refund dari Pusat', [
      ['bank', amount],
      [from, -amount],
    ])
  for (const x of o.refunds ?? []) back(x.at, x.amount, o.received ? 'retur' : 'mukaBeli')
  if (o.overpaid) back(o.overpaid.refundedAt, o.overpaid.amount, 'mukaBeli')
  if (o.latePayment) {
    post(o.latePayment.at, 'Bayar ke Pusat', [
      ['mukaBeli', o.latePayment.amount],
      ['bank', -o.latePayment.amount],
    ])
    back(o.latePayment.refundedAt, o.latePayment.amount, 'mukaBeli')
  }
}
/** Bayar sebelum barang datang menjadi uang muka, lalu dipakai saat barang diterima. */
function supplied(p: PO, post: (at: number | undefined, title: string, legs: Leg[]) => void) {
  const known = total(p.payments),
    before = p.paid + total(p.settlements) - known
  const events = [
    ...(p.history ?? []).map((h) => ({ at: h.at, kind: 0, amount: h.unit * BigInt(h.qty) })),
    ...(before > 0n ? [{ at: p.anchor ?? 0, kind: 1, amount: before }] : []),
    ...(p.payments ?? []).map((x) => ({ at: x.at, kind: 1, amount: x.amount })),
    ...(p.settlements ?? []).map((x) => ({ at: x.at, kind: 2, amount: x.amount })),
  ].sort((a, b) => a.at - b.at || a.kind - b.kind)
  let owed = 0n,
    advance = 0n
  for (const x of events) {
    if (x.kind === 0) {
      const used = advance < x.amount ? advance : x.amount
      advance -= used
      owed += x.amount - used
      post(x.at, 'Pakai uang muka supplier', [
        ['utang', used],
        ['mukaBeli', -used],
      ])
    } else if (x.kind === 1) {
      const settled = owed < x.amount ? owed : x.amount
      owed -= settled
      advance += x.amount - settled
      post(x.at, 'Bayar supplier', [
        ['utang', settled],
        ['mukaBeli', x.amount - settled],
        ['bank', -x.amount],
      ])
    } else {
      advance -= x.amount
      post(x.at, 'Refund dari supplier', [
        ['bank', x.amount],
        ['mukaBeli', -x.amount],
      ])
    }
  }
}
function vouchers(s: State, owner: number, post: Post) {
  const central = owner === 0,
    [debit, credit]: Ledger[] = central ? ['promoBeban', 'voucherUtang'] : ['voucherPiutang', 'promo']
  for (const v of s.vouchers) {
    const o = s.orders.find((x) => x.id === v.source)
    if (!o || (!central && v.owner !== owner)) continue
    const changes = o.adjustments ?? [],
      first = v.amount - changes.reduce((n, x) => n + x.credit, 0n)
    const give = (at: number | undefined, title: string, amount: bigint) =>
      post(at, title + ' #' + o.id, central ? undefined : 'order/' + o.id, [
        [debit!, amount],
        [credit!, -amount],
      ])
    give(o.received, 'Voucher cabang', first)
    for (const x of changes) give(x.at, 'Koreksi voucher', x.credit)
  }
}
type Post = (at: number | undefined, title: string, to: string | undefined, legs: Leg[]) => void

/** Seluruh jurnal satu pemilik buku, dari yang terlama. */
export function ledger(s: State, owner: number): Entry[] {
  const list: Entry[] = []
  const post: Post = (at, title, to, legs) => {
    const sums = new Map<Ledger, bigint>()
    for (const [name, value] of legs) sums.set(name, (sums.get(name) ?? 0n) + value)
    const rows = [...sums].filter(([, value]) => value)
    if (!at || !rows.length) return
    ensure(rows.reduce((n, [, value]) => n + value, 0n) === 0n, 'Jurnal tidak seimbang: ' + title)
    list.push({ at, title, to, legs: rows.sort((a, b) => Number(b[1] > 0n) - Number(a[1] > 0n)) })
  }
  const mine = [...earlier(s, owner), ...s.moves.filter((m) => m.owner === owner)],
    held = (s.holds ?? []).filter((m) => m.owner === owner)
  // Satu ayat per dokumen dan waktu, supaya nota dengan banyak barang tidak terpecah.
  const groups = new Map<string, { m: Movement; legs: Leg[] }>()
  for (const [moves, account] of [
    [mine, 'persediaan'],
    [held, 'karantina'],
  ] as const)
    for (const m of moves) {
      const id = [m.kind, m.ref ?? m.product + m.reason, m.ref ? Math.floor(m.time / 1000) : m.time].join('|')
      const group = groups.get(id) ?? { m, legs: [] }
      group.legs.push(...stockLegs(m, account))
      groups.set(id, group)
    }
  for (const { m, legs } of groups.values()) {
    const kind = m.kind ?? 'selisih',
      doc = kind === 'po' ? 'PO #' + m.ref : m.ref ? '#' + m.ref : s.goods[m.product]!.name
    post(
      m.time,
      titles[kind] + ' ' + doc,
      kind === 'po' ? 'podetail/' + m.ref : m.ref && kind !== 'selisih' ? 'order/' + m.ref : 'stock/' + m.product,
      legs,
    )
  }
  for (const o of s.orders) {
    const at = (time: number | undefined, title: string, legs: Leg[]) =>
      post(time, title + ' #' + o.id, 'order/' + o.id, legs)
    if (o.seller === owner) sold(s, o, at)
    if (o.buyer === owner) bought(o, at)
  }
  vouchers(s, owner, post)
  if (!owner)
    for (const p of s.purchases)
      supplied(p, (time, title, legs) => post(time, title + ' PO #' + p.id, 'podetail/' + p.id, legs))
  for (const x of s.expenses.filter((e) => e.owner === owner))
    post(x.time, 'Biaya ' + x.note, 'finance?tab=1', [
      ['beban', x.amount],
      [x.from === 'Kas' ? 'kas' : 'bank', -x.amount],
    ])
  for (const shift of s.accounts[owner]?.shifts ?? []) {
    // Retur dan void sudah dicatat dari notanya.
    for (const x of shift.entries.filter((e) => !/^(Void|Retur nota) #/.test(e.reason)))
      post(x.at, 'Kas kasir, ' + x.reason, undefined, [
        ['kas', x.value],
        ['kasir', -x.value],
      ])
    if (shift.report) {
      const gap = shift.report.actual - shift.report.expected
      post(shift.report.at, 'Selisih shift #' + shift.id, undefined, [
        ['kas', gap],
        ['selisihKas', -gap],
      ])
    }
  }
  // Saldo awal adalah nilai sekarang dikurangi semua mutasi yang tercatat, jadi tidak berubah.
  const value = (sums: (id: number) => bigint, moves: Movement[]) =>
    s.goods.reduce((n, g) => n + sums(g.id), 0n) - moves.reduce((n, m) => n + (m.value ?? 0n), 0n)
  const goods = value((id) => (s.costs[key(owner, id)] ?? 0n) * BigInt(s.stock[key(owner, id)] ?? 0), mine),
    waiting = value((id) => s.badValue?.[key(owner, id)] ?? 0n, held),
    { cash = 0n, bank = 0n } = s.openings?.[owner] ?? {}
  const start = Math.min(...list.map((x) => x.at), s.accounts[owner]?.joined ?? Infinity)
  post(Number.isFinite(start) ? start : Date.now(), 'Saldo awal', undefined, [
    ['kas', cash],
    ['bank', bank],
    ['persediaan', goods],
    ['karantina', waiting],
    ['modal', -cash - bank - goods - waiting],
  ])
  return list.sort((a, b) => a.at - b.at || Number(b.title === 'Saldo awal') - Number(a.title === 'Saldo awal'))
}

const month = (at: number) => day(at).slice(0, 7)
export const journal = (entries: Entry[], period = '') =>
  entries.filter((x) => !period || month(x.at) === period)

export type Balance = { id: Ledger; code: string; name: string; opening: bigint; debit: bigint; credit: bigint; closing: bigint }
/** Neraca saldo sampai akhir periode. Akun tanpa mutasi dan saldo tidak ditampilkan. */
export function trialBalance(entries: Entry[], period = '') {
  const rows = new Map<Ledger, Balance>(
    ledgers.map((id) => [
      id,
      { id, code: chart[id][0], name: chart[id][1], opening: 0n, debit: 0n, credit: 0n, closing: 0n },
    ]),
  )
  for (const x of entries) {
    const when = month(x.at)
    if (period && when > period) continue
    for (const [id, value] of x.legs) {
      const row = rows.get(id)!
      row.closing += value
      if (period && when < period) row.opening += value
      else if (value > 0n) row.debit += value
      else row.credit -= value
    }
  }
  const list = [...rows.values()].filter((r) => r.opening || r.debit || r.credit)
  const side = (positive: boolean) =>
    list.reduce((n, r) => (r.closing > 0n === positive ? n + (positive ? r.closing : -r.closing) : n), 0n)
  const debit = side(true),
    credit = side(false)
  return { rows: list, debit, credit, balanced: debit === credit }
}

export const closingOf = (s: State, owner: number, period: string) =>
  s.closings?.find((x) => x.owner === owner && x.period === period)
/** Bulan paling lama yang berisi jurnal, sudah lewat, dan belum ditutup. */
export function nextClosing(s: State, owner: number, entries: Entry[]) {
  const now = month(Date.now())
  return [...new Set(entries.map((x) => month(x.at)))]
    .sort()
    .find((period) => period < now && !closingOf(s, owner, period))
}
export function closeMonth(s: State, a: Account, period: string) {
  ensure(canJournal(a) && s.accounts[a.id] === a, 'Hanya Admin Pusat dan Kepala Cabang yang menutup buku.')
  ensure(/^\d{4}-\d{2}$/.test(period) && period < month(Date.now()), 'Bulan ini belum selesai.')
  ensure(!closingOf(s, a.id, period), 'Bulan ini sudah ditutup.')
  const entries = ledger(s, a.id),
    first = nextClosing(s, a.id, entries)
  ensure(first === period, first ? 'Tutup bulan ' + first + ' lebih dulu.' : 'Tidak ada jurnal pada bulan ini.')
  const { rows, debit, balanced } = trialBalance(entries, period)
  ensure(balanced, 'Neraca saldo tidak seimbang.')
  ;(s.closings ??= []).push({
    owner: a.id,
    period,
    at: Date.now(),
    by: a.name,
    rows: rows.map((r) => [r.id, r.closing]),
  })
  log(s, a, 'Tutup bulan', period, { to: 'journal?tab=2', after: currency(debit) })
}
/** Akun yang nilainya berbeda dari saat bulan ditutup. Seharusnya selalu kosong. */
export function closingDrift(s: State, owner: number, period: string, entries: Entry[]) {
  const saved = new Map(closingOf(s, owner, period)?.rows)
  return trialBalance(entries, period)
    .rows.filter((r) => (saved.get(r.id) ?? 0n) !== r.closing)
    .map((r) => r.name)
}
/** Saldo kas dan bank sebelum memakai sistem. Terkunci setelah bulan pertama ditutup. */
export function setOpening(s: State, a: Account, cash: bigint, bank: bigint) {
  ensure(canJournal(a) && s.accounts[a.id] === a, 'Akses ditolak.')
  ensure(cash >= 0n && bank >= 0n, 'Saldo awal tidak boleh negatif.')
  ensure(!s.closings?.some((x) => x.owner === a.id), 'Saldo awal terkunci sejak bulan pertama ditutup.')
  const old = s.openings?.[a.id]
  ;(s.openings ??= {})[a.id] = { cash, bank }
  log(s, a, 'Saldo awal kas dan bank', a.name, {
    before: old && currency(old.cash + old.bank),
    after: currency(cash + bank),
  })
}
