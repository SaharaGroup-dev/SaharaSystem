import { log } from './audit.ts'
import { closingOf } from './journal.ts'
import {
  adjustSale,
  available,
  blocked,
  charge,
  currency,
  day,
  ensure,
  fmtTime,
  holdSale,
  integer,
  move,
  notify,
  quarantine,
  stock,
  type Account,
  type Order,
  type Posting,
  type State,
} from './domain.ts'

const dayMs = 86400000

/** Uang pas ditambah dua pecahan terdekat di atasnya. */
export function quickCash(total: bigint) {
  if (total <= 0n) return []
  const options = [total]
  for (const step of [10000n, 50000n, 100000n]) {
    const last = options.at(-1)!
    let next = ((total + step - 1n) / step) * step
    // Pecahan yang sama dengan pilihan sebelumnya tidak membantu kasir.
    if (next <= last) next = (last / step + 1n) * step
    if (step > 10000n || total % 10000n) options.push(next)
  }
  return options.slice(0, 3)
}

type Bank = { name: string; number: string; owner: string }
export function bankParts(text: string): Bank {
  const [name = '', number = '', owner = ''] = text.split(' · ').map((x) => x.trim())
  return { name, number, owner: owner.replace(/^a\.n\. /, '') }
}
/** Untuk jejak audit dan surat. Nomor lengkap hanya ada di profil pemilik dan pembayaran pembeli. */
export const maskBank = (text: string) => text.replace(/\d(?=\d{4})/g, '•')
export function saveBank(s: State, a: Account, fields: Bank, reason = '') {
  const name = fields.name.trim().replaceAll('·', ' '),
    number = fields.number.replace(/[\s.-]/g, ''),
    owner = fields.owner.trim().replaceAll('·', ' ')
  ensure(name, 'Pilih atau tulis nama bank.')
  ensure(/^\d{5,20}$/.test(number), 'Nomor rekening berisi 5 sampai 20 angka.')
  ensure(owner, 'Tulis nama pemilik sesuai buku rekening.')
  const before = a.bank,
    next = [name, number, 'a.n. ' + owner].join(' · ')
  // Rekening adalah tujuan uang pembeli, jadi penggantian harus bisa ditelusuri.
  ensure(!before.trim() || before === next || reason.trim().length >= 5, 'Tuliskan alasan mengganti rekening.')
  a.bank = next
  // Pesanan yang dibuat saat rekening masih kosong ikut mendapat tujuan bayar.
  for (const o of s.orders) if (o.seller === a.id && !o.paid && !o.bank.trim()) o.bank = a.bank
  if (before !== next)
    log(s, a, 'Ubah rekening', a.name, { before: maskBank(before) || 'Belum diisi', after: maskBank(next), reason })
}
/** Beri tahu penjual bahwa pembeli tidak bisa transfer karena rekeningnya kosong. */
export function remindBank(s: State, buyer: Account, o: Order) {
  ensure(o.buyer === buyer.id && !o.pos, 'Akses pesanan ditolak.')
  const title = 'Isi rekening tujuan',
    text = 'Pembeli pesanan #' + o.id + ' belum bisa membayar.'
  if (!s.messages.some((m) => m.title === title && m.text === text)) notify(s, [o.seller], title, text, 'bank')
}

/** Kebutuhan dua minggu dari penjualan 30 hari terakhir, dikurangi stok yang masih bisa dijual. */
export function suggestedQty(s: State, owner: number, product: number, now = Date.now()) {
  const sold = s.moves.reduce(
    (n, m) =>
      m.owner === owner &&
      m.product === product &&
      m.qty < 0 &&
      m.reason.startsWith('Penjualan') &&
      now - m.time <= 30 * dayMs
        ? n - m.qty
        : n,
    0,
  )
  return Math.max(1, Math.ceil((sold * 14) / 30) - available(s, owner, product))
}

function requireCashier(s: State, a: Account, o: Order) {
  ensure(
    s.accounts[a.id] === a &&
      s.orders.includes(o) &&
      a.active &&
      !a.archived &&
      a.role <= 4 &&
      !blocked(a, 'pos') &&
      o.pos &&
      o.seller === a.id,
    'Nota ini tidak dapat diubah.',
  )
}
/** Lanjutkan nota QRIS atau transfer yang batal sebelum dibayar. */
export function reopenSale(s: State, a: Account, o: Order, mode: 'qris' | 'cart') {
  requireCashier(s, a, o)
  ensure(o.stage === 'Batal' && !o.paid && !o.voidReason && !o.reopened, 'Nota ini sudah dilanjutkan.')
  if (mode === 'cart') {
    if (Object.keys(a.till).length) holdSale(s, a)
    a.tillInvalid = undefined
    a.till = Object.fromEntries(o.lines.map((l) => [l.product, { qty: l.qty, price: l.price }]))
    a.tillLabel = o.customerLabel
    o.reopened = true
    o.notes.push('Barang kembali ke keranjang kasir')
    return
  }
  for (const l of o.lines)
    ensure(available(s, a.id, l.product) >= l.qty, 'Stok ' + l.name + ' tidak cukup. Kembalikan ke keranjang.')
  o.stage = 'Verifikasi'
  o.shiftId = a.shifts?.find((x) => !x.report)?.id
  charge(s, o)
  o.notes.push('QR baru dibuat')
}

const hour = 3_600_000
/** Harga sebelumnya hanya diterima selama satu hari, supaya tidak menjadi cara menjual dengan harga lama. */
export const lateSale = (at: number | undefined) => !!at && Date.now() - at <= 24 * hour
/** Nota offline memakai waktu jual, supaya laporan harian dan jurnalnya tidak bergeser ke hari pengiriman. */
export function backdate(s: State, a: Account, o: Order, at: number | undefined) {
  // Jam HP yang meleset jauh tidak dipercaya.
  if (!at || at >= o.time || o.time - at > 7 * dayMs || closingOf(s, a.id, day(at).slice(0, 7))) return
  const sent = o.time
  o.time = at
  if (o.paid) o.paid = at
  if (o.shippedAt) o.shippedAt = at
  if (o.received) o.received = at
  for (const x of o.payments ?? []) x.at = at
  if (o.paymentRecord) {
    o.paymentRecord.paid = at
    o.paymentRecord.issued = at
  }
  for (const m of s.moves) {
    if (m.time < sent) break
    if (m.ref === o.id && m.owner === a.id) m.time = at
  }
}
/** Nota offline yang tidak bisa dikirim dihapus dari perangkat, jejaknya tetap ada di server. */
export function dropSale(s: State, a: Account, d: { key: string; total: bigint; at: number; note: string }) {
  const reason = d.note.trim()
  ensure(reason.length >= 5, 'Tuliskan alasan minimal 5 karakter.')
  ensure(!s.orders.some((o) => o.pos && o.seller === a.id && o.saleKey === d.key), 'Nota ini sudah tercatat di server. Tekan Coba kirim lagi.')
  log(s, a, 'Hapus nota offline', 'Nota ' + fmtTime(d.at), { to: 'pos', before: currency(d.total), reason })
}

export type ReturnItem = { index: number; qty: number; damaged: boolean }
/** Retur nota kasir. Tukar hanya untuk produk yang sama, tanpa perubahan uang. */
export function returnSale(
  s: State,
  a: Account,
  o: Order,
  input: {
    items: ReturnItem[]
    reason: string
    resolution: 'Refund' | 'Tukar'
    /** Uang kembali untuk nota nontunai. Nota tunai selalu kembali tunai. */
    via?: 'Tunai' | 'Transfer'
    reference?: string
  },
) {
  requireCashier(s, a, o)
  ensure(o.stage === 'Selesai' && o.paid && o.received && !o.voidReason, 'Nota ini tidak dapat diretur.')
  ensure(Date.now() - o.received <= 7 * dayMs, 'Batas retur tujuh hari sudah lewat.')
  const reason = input.reason.trim()
  ensure(reason.length >= 5, 'Tuliskan alasan minimal 5 karakter.')
  const items = input.items.filter((x) => x.qty > 0)
  ensure(items.length, 'Pilih barang yang diretur.')
  const refund = input.resolution === 'Refund',
    cash = o.method === 'Tunai' || input.via !== 'Transfer'
  const proof = input.reference?.trim()
  ensure(!refund || cash || proof, 'Isi referensi transfer pengembalian.')
  const at = Date.now()
  let amount = 0n
  for (const { index, qty, damaged } of items) {
    const l = o.lines[integer(index, 0)]
    ensure(l && integer(qty) <= l.qty - l.returned, 'Jumlah melebihi barang yang belum diretur.')
    const posting: Posting = { kind: refund ? 'kembali' : 'tukar', ref: o.id }
    if (!refund) ensure(stock(s, a.id, l.product) >= qty, 'Stok ' + l.name + ' tidak cukup untuk ditukar.')
    if (damaged) quarantine(s, a.id, l.product, qty, 'Retur nota #' + o.id, l.cost, posting)
    else move(s, a.id, l.product, qty, 'Retur nota #' + o.id, l.cost, 0n, posting)
    if (refund) {
      adjustSale(o, l, qty, false)
      l.returned += qty
      amount += l.price * BigInt(qty)
    } else move(s, a.id, l.product, -qty, 'Tukar nota #' + o.id, undefined, 0n, posting)
    ;(o.returnLog ??= []).push({
      at,
      name: l.name,
      qty,
      reason,
      proof: '',
      seller: a.id,
      decision: input.resolution,
      damaged,
    })
  }
  if (refund) {
    const reference = cash ? 'RETUR-' + o.id + '-' + ((o.refunds?.length ?? 0) + 1) : proof!
    ensure(!s.orders.some((x) => x.refunds?.some((r) => r.reference === reference)), 'Referensi sudah dipakai.')
    ;(o.refunds ??= []).push({ at, amount, reference })
    o.refunded = (o.refunded ?? 0n) + amount
    const active = a.shifts?.find((x) => !x.report)
    // Shift asal nota tunai sudah menghitung refund dari nilai nota.
    if (active && cash && !(o.method === 'Tunai' && active.id === o.shiftId))
      active.entries.push({ value: -amount, reason: 'Retur nota #' + o.id, at })
    if (o.lines.every((l) => l.returned === l.qty)) o.stage = 'Refund selesai'
  }
  log(s, a, refund ? 'Refund nota' : 'Tukar barang nota', 'Nota #' + o.id, {
    to: 'order/' + o.id,
    after: refund ? 'Kembali ' + currency(amount) : 'Barang ditukar',
    reason,
  })
  o.notes.push(input.resolution + ' · ' + reason)
}
