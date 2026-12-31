import { log } from './audit.ts'
import {
  currency,
  day,
  ensure,
  fmt,
  integer,
  move,
  notify,
  quarantine,
  type Account,
  type PO,
  type POLine,
  type State,
} from './domain.ts'

const legacy = (p: PO): POLine => ({ item: p.item, qty: p.qty, cost: p.cost, got: p.got, bad: 0 })
/** Baris pesanan. PO lama hanya punya satu produk di kolom utamanya. */
export const poLines = (p: PO): readonly POLine[] => p.lines ?? [legacy(p)]
const sum = (list: readonly POLine[], pick: (l: POLine) => number) => list.reduce((n, l) => n + pick(l), 0)

/** Pastikan PO memakai bentuk berbaris sebelum diubah. Riwayat lama ikut diberi nomor produk. */
function open(p: PO) {
  if (!p.lines) {
    if (!p.history && p.got)
      p.history = [
        { event: 'Penerimaan awal', qty: p.got, unit: p.cost, freight: 0n, at: p.anchor ?? Date.now() },
      ]
    for (const h of p.history ?? []) h.item = p.item
    p.lines = [legacy(p)]
  }
  return p.lines
}
/** Kolom lama tetap berisi ringkasannya, supaya daftar dan laporan lama terbaca. */
function sync(p: PO) {
  const lines = open(p)
  p.item = lines[0]!.item
  p.cost = lines[0]!.cost
  p.qty = sum(lines, (l) => l.qty)
  p.got = sum(lines, (l) => l.got)
}
const receivedValue = (p: PO) => (p.history ?? []).reduce((n, h) => n + h.unit * BigInt(h.qty), 0n)
/** Nilai yang harus dibayar: barang diterima dengan harga saat itu, ditambah sisa yang masih dipesan. */
export function poDue(p: PO) {
  return poLines(p).reduce((n, l) => {
    const got = (p.history ?? []).reduce((m, h) => m + ((h.item ?? p.item) === l.item ? h.qty : 0), 0)
    return n + l.cost * BigInt((p.closed ? l.got : l.qty) - got)
  }, receivedValue(p))
}
export const activeBills = (p: PO) => (p.bills ?? []).filter((b) => !b.void)
/** Bandingkan pesanan, penerimaan, dan tagihan. `gap` positif berarti ditagih lebih dari yang diterima. */
export function matchPO(p: PO) {
  const received = receivedValue(p),
    ordered = poDue(p),
    billed = activeBills(p).reduce((n, b) => n + b.amount, 0n)
  return { ordered, received, billed, paid: p.paid, open: ordered - p.paid, gap: billed - received }
}
function requirePOAdmin(a: Account) {
  ensure(a.id === 0 && a.role === 0 && a.active && !a.archived, 'Hanya pusat yang dapat mengubah PO.')
}
function refund(p: PO) {
  const due = poDue(p)
  p.refund = p.paid > due ? p.paid - due : 0n
}

export function createPO(
  s: State,
  a: Account,
  d: { lines: { item: number; qty: number; price?: bigint; link?: number }[]; note?: string },
) {
  requirePOAdmin(a)
  ensure(d.lines.length, 'Pilih minimal satu produk.')
  ensure(new Set(d.lines.map((l) => l.item)).size === d.lines.length, 'Produk yang sama dipilih dua kali.')
  const supplier = s.supply[d.lines[0]!.item]?.supplier,
    owner = s.accounts[supplier ?? -1]
  const lines = d.lines.map((l): POLine => {
    const g = s.supply[l.item]
    ensure(g && g.supplier === supplier, 'Satu PO hanya untuk satu Supplier.')
    if (g.product < 0) g.product = integer(l.link, 0)
    ensure(s.goods[g.product], 'Pilih padanan SKU pusat untuk ' + g.name + '.')
    return { item: l.item, qty: integer(l.qty), cost: l.price ?? g.price, got: 0, bad: 0 }
  })
  ensure(owner?.active && !owner.archived && owner.verified !== false, 'Pilih Supplier aktif.')
  const po: PO = {
    id: ++s.seq,
    anchor: Date.now(),
    supplier: owner.id,
    lines,
    item: lines[0]!.item,
    cost: lines[0]!.cost,
    qty: sum(lines, (l) => l.qty),
    got: 0,
    closed: false,
    paid: 0n,
    refund: 0n,
    versions: [
      'Versi 1 · ' + lines.map((l) => l.qty + ' ' + s.supply[l.item]!.unit + ' ' + s.supply[l.item]!.name).join(', '),
    ],
    events: [],
  }
  s.purchases.unshift(po)
  log(s, a, 'Buat PO', 'PO #' + po.id, { to: 'podetail/' + po.id, after: currency(poDue(po)), reason: d.note })
  notify(s, [po.supplier], 'PO #' + po.id, lines.length + ' produk dipesan', 'podetail/' + po.id)
  return po
}
export function revisePO(a: Account, p: PO, qty: number, cost: bigint, reason: string, item = p.item) {
  requirePOAdmin(a)
  const l = open(p).find((x) => x.item === item)
  ensure(
    !p.closed && l && integer(qty) >= l.got,
    'Jumlah kurang dari penerimaan atau PO sudah ditutup.',
  )
  ensure(cost > 0n && reason.trim(), 'Lengkapi harga dan alasan revisi.')
  l.qty = qty
  l.cost = cost
  sync(p)
  p.closed = p.qty === p.got
  refund(p)
  p.versions.push(
    'Versi ' + (p.versions.length + 1) + ' · ' + qty + ' × ' + currency(cost) + ' · ' + reason.trim(),
  )
}
export type Arrival = {
  lines: { item: number; good: number; bad: number }[]
  freight: bigint
  reference: string
  /** Wajib bila ada barang rusak. */
  note?: string
  photo?: string
}
/** Barang baik menambah stok. Barang rusak masuk karantina, tidak ditagih, dan tetap ditunggu gantinya. */
export function receiveLines(s: State, a: Account, p: PO, d: Arrival) {
  requirePOAdmin(a)
  const reference = d.reference.trim()
  ensure(
    !p.closed &&
      d.freight >= 0n &&
      reference &&
      !p.events.some((e) => e.trim() === reference) &&
      !p.history?.some((h) => h.event.trim() === reference),
    'Penerimaan tidak valid atau sudah tercatat.',
  )
  const lines = open(p)
  const arrived = d.lines.filter((x) => x.good || x.bad)
  ensure(arrived.length, 'Isi jumlah barang yang datang.')
  ensure(!arrived.some((x) => x.bad) || (d.note?.trim().length ?? 0) >= 5, 'Jelaskan kerusakan barang.')
  const rows = arrived.map((x) => {
    const l = lines.find((y) => y.item === x.item),
      g = s.supply[x.item]
    ensure(l && g && g.supplier === p.supplier && s.goods[g.product], 'Periksa padanan SKU dan Supplier.')
    ensure(
      integer(x.good, 0) + integer(x.bad, 0) + l.got <= l.qty,
      g.name + ' melebihi sisa ' + (l.qty - l.got) + '.',
    )
    return { ...x, l, product: g.product, value: l.cost * BigInt(x.good) }
  })
  const at = Date.now(),
    good = rows.filter((x) => x.good),
    value = good.reduce((n, x) => n + x.value, 0n)
  ensure(good.length || !d.freight, 'Biaya angkut hanya untuk barang yang diterima baik.')
  let left = d.freight
  good.forEach((x, i) => {
    // Sisa pembulatan masuk ke baris terakhir, jadi jumlahnya selalu tepat.
    const freight = i === good.length - 1 ? left : value ? (d.freight * x.value) / value : 0n
    left -= freight
    x.l.got += x.good
    ;(p.history ??= []).push({ item: x.item, qty: x.good, unit: x.l.cost, freight, event: reference, at })
    move(s, 0, x.product, x.good, 'Penerimaan PO #' + p.id, x.l.cost, freight, {
      kind: 'po',
      ref: p.id,
      freight,
    })
  })
  for (const x of rows.filter((y) => y.bad)) {
    x.l.bad += x.bad
    // Barang rusak belum menjadi milik Pusat, jadi nilainya nol.
    quarantine(s, 0, x.product, x.bad, 'Rusak saat diterima, PO #' + p.id, 0n, { ref: p.id })
    ;(p.damages ??= []).push({ at, item: x.item, qty: x.bad, note: d.note!.trim(), photo: d.photo })
  }
  p.anchor = at
  p.events.push(reference)
  sync(p)
  p.closed = p.got === p.qty
  log(s, a, 'Terima barang PO', 'PO #' + p.id, {
    to: 'podetail/' + p.id,
    after: p.got + ' dari ' + p.qty + ' diterima',
    reason: reference + (d.note ? '. ' + d.note.trim() : ''),
  })
  notify(
    s,
    [p.supplier],
    'Penerimaan PO #' + p.id,
    p.got +
      ' dari ' +
      p.qty +
      ' diterima' +
      (rows.some((x) => x.bad) ? ', ' + rows.reduce((n, x) => n + x.bad, 0) + ' rusak' : ''),
    'podetail/' + p.id,
  )
}
export const receivePO = (s: State, a: Account, p: PO, qty: number, freight: bigint, event: string) =>
  receiveLines(s, a, p, { lines: [{ item: p.item, good: integer(qty), bad: 0 }], freight, reference: event })

function checkDate(date: string) {
  ensure(/^\d{4}-\d{2}-\d{2}$/.test(date) && date <= day(), 'Tanggal tidak boleh setelah hari ini.')
}
export function recordBill(
  s: State,
  a: Account,
  p: PO,
  d: { number: string; date: string; amount: bigint; file?: string },
) {
  requirePOAdmin(a)
  const number = d.number.trim()
  ensure(number && d.amount > 0n, 'Isi nomor dan nilai tagihan.')
  checkDate(d.date)
  ensure(
    !s.purchases.some(
      (x) =>
        x.supplier === p.supplier && activeBills(x).some((b) => b.number.toLowerCase() === number.toLowerCase()),
    ),
    'Nomor tagihan ini sudah tercatat.',
  )
  ;(p.bills ??= []).push({ number, date: d.date, amount: d.amount, file: d.file, at: Date.now() })
  log(s, a, 'Catat tagihan', 'PO #' + p.id, {
    to: 'podetail/' + p.id,
    after: currency(d.amount),
    reason: 'Tagihan ' + number,
  })
}
/** Tagihan yang salah catat tetap terlihat, tetapi tidak dihitung lagi. */
export function voidBill(s: State, a: Account, p: PO, number: string, note: string) {
  requirePOAdmin(a)
  const bill = activeBills(p).find((b) => b.number === number),
    reason = note.trim()
  ensure(bill, 'Tagihan ini tidak ditemukan atau sudah dibatalkan.')
  ensure(reason.length >= 5, 'Tuliskan alasan minimal 5 karakter.')
  bill.void = { at: Date.now(), reason }
  log(s, a, 'Batalkan tagihan', 'PO #' + p.id, {
    to: 'podetail/' + p.id,
    before: 'Tagihan ' + number + ' ' + currency(bill.amount),
    reason,
  })
}
/** Alasan wajib bila tagihan belum ada, berbeda dari penerimaan, atau dibayar sebelum barang datang. */
export function needsReason(p: PO, amount: bigint) {
  const m = matchPO(p)
  if (!activeBills(p).length) return 'Tagihan Supplier belum dicatat.'
  if (m.gap) return 'Tagihan berbeda ' + currency(m.gap < 0n ? -m.gap : m.gap) + ' dari barang yang diterima.'
  if (m.paid + amount > m.received) return 'Pembayaran melebihi nilai barang yang sudah diterima.'
  return ''
}
export function payPO(
  s: State,
  a: Account,
  p: PO,
  d: { amount: bigint; date: string; reference: string; proof?: string; reason?: string },
) {
  requirePOAdmin(a)
  const reference = d.reference.trim()
  ensure(reference, 'Isi referensi mutasi.')
  checkDate(d.date)
  ensure(
    !s.purchases.some((x) => x.payments?.some((y) => y.reference.toLowerCase() === reference.toLowerCase())),
    'Referensi mutasi ini sudah digunakan.',
  )
  ensure(
    d.amount > 0n && d.amount <= matchPO(p).open,
    'Nominal melebihi sisa ' + currency(matchPO(p).open) + '.',
  )
  ensure(d.proof, 'Lampirkan bukti transfer.')
  const why = needsReason(p, d.amount)
  ensure(!why || (d.reason?.trim().length ?? 0) >= 5, why + ' Tuliskan alasan pembayaran.')
  p.paid += d.amount
  ;(p.payments ??= []).push({
    at: Date.now(),
    date: d.date,
    amount: d.amount,
    reference,
    proof: d.proof!,
    reason: d.reason?.trim() || undefined,
  })
  log(s, a, 'Bayar Supplier', 'PO #' + p.id, {
    to: 'podetail/' + p.id,
    before: 'Sisa ' + currency(matchPO(p).open + d.amount),
    after: 'Sisa ' + currency(matchPO(p).open),
    reason: d.reason?.trim() || 'Sesuai tagihan ' + activeBills(p).map((b) => b.number).join(', '),
  })
  notify(s, [p.supplier], 'PO #' + p.id, 'Pembayaran ' + currency(d.amount) + ' dikirim', 'podetail/' + p.id)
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
export function closePO(a: Account, p: PO, note: string) {
  requirePOAdmin(a)
  ensure(!p.closed && note.trim(), 'Periksa status dan alasan penutupan.')
  open(p)
  p.closed = true
  p.versions.push(note)
  refund(p)
}
export function purchaseStatus(po: PO) {
  if (!po.closed) return po.got ? 'Diterima sebagian' : 'Menunggu barang'
  if (po.got === po.qty) return 'Selesai'
  return po.got ? 'Selesai Sebagian' : 'Dibatalkan'
}

/** Isi surat pesanan dibuat server dari data PO, jadi tidak bisa disisipi teks dari browser. */
export function purchaseLetter(s: State, po: PO, lines: readonly POLine[]) {
  const version = po.versions.length
  return {
    version,
    lines: [
      s.company,
      'Surat Pesanan PO #' + po.id + ' / v' + version,
      fmt(Date.now()),
      'Kepada ' + s.accounts[po.supplier]!.name,
      ...lines.flatMap((l) => {
        const item = s.supply[l.item]!
        return [item.name, l.qty + ' ' + item.unit + ' | Harga satuan saat ini ' + currency(l.cost)]
      }),
      ...(po.history ?? []).map((x) => 'Diterima ' + x.qty + ' x ' + currency(x.unit)),
      'Total ' + currency(poDue(po)),
      po.versions.at(-1) ?? '',
      'Mohon konfirmasi ketersediaan dan estimasi pengiriman.',
    ],
  }
}
