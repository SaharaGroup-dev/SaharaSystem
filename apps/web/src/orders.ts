import { log } from './audit.ts'
import {
  basket,
  blocked,
  canRead,
  currency,
  ensure,
  integer,
  notify,
  outstanding,
  paidIn,
  price,
  quote,
  releaseCredit,
  sellerLabel,
  sentAt,
  closeAfterDays,
  type Account,
  type Address,
  type Order,
  type State,
} from './domain.ts'

const hour = 3600000

/** Batas bayar yang berlaku. Invoice lama tanpa tenggat memakai pengaturan sekarang. */
export const payDeadline = (s: State, o: Order) =>
  o.stage === 'Menunggu pembayaran' && !o.pos && !o.proofs?.length && !paidIn(o) && o.issued
    ? (o.payBy ?? o.issued + (s.payHours ?? 72) * hour)
    : undefined
export function setPayHours(s: State, a: Account, value: number) {
  ensure(a.role === 0 && a.active && !a.archived, 'Akses ditolak.')
  ensure(value >= 24 && value <= 336, 'Isi batas bayar antara 24 dan 336 jam.')
  s.payHours = integer(value)
}
/** Batalkan pesanan yang melewati batas bayar, lepaskan stok dan voucher, lalu beri tahu kedua pihak. */
export function expireOrders(s: State, now = Date.now()) {
  const late = s.orders.filter((o) => (payDeadline(s, o) ?? Infinity) <= now)
  for (const o of late) {
    const hours = Math.round((payDeadline(s, o)! - o.issued!) / hour)
    o.stage = 'Batal'
    releaseCredit(s, o)
    const text = 'Dibatalkan otomatis karena belum dibayar dalam ' + hours + ' jam. Stok sudah dilepas.'
    o.notes.push(new Date(now).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' · Sistem · ' + text)
    log(s, undefined, 'Batal otomatis', 'Pesanan #' + o.id, { to: 'order/' + o.id, reason: text })
    notify(s, [o.buyer, o.seller], 'Pesanan #' + o.id, text, 'order/' + o.id)
  }
  return late.map((o) => o.id)
}

export type Step = { mine: boolean; text: string; until?: number }
/** Siapa yang bertindak sekarang, dan apa yang ditunggu, dari sudut pandang pembaca. */
export function nextStep(s: State, o: Order, who: number): Step {
  const buyer = s.accounts[o.buyer]?.name ?? 'pembeli',
    head = s.accounts[o.seller],
    seller = o.seller ? sellerLabel(s, o) + (head ? ' (' + head.name + ')' : '') : 'Admin Pusat'
  const bySeller = (mine: string, other: string, until?: number): Step =>
    o.seller === who
      ? { mine: true, text: mine, until }
      : { mine: false, text: 'Menunggu ' + seller + ' ' + other, until }
  const byBuyer = (mine: string, other: string, until?: number): Step =>
    o.buyer === who
      ? { mine: true, text: mine, until }
      : { mine: false, text: 'Menunggu ' + buyer + ' ' + other, until }
  const done = (text: string): Step => ({ mine: false, text })
  if (o.cancelRequest)
    return bySeller(
      'Periksa mutasi bank, lalu catat apakah dana masuk.',
      'memeriksa mutasi sebelum pesanan dibatalkan.',
    )
  switch (o.stage) {
    case 'Perlu tarif':
      return bySeller('Isi ongkir untuk alamat ini.', 'menentukan ongkir.')
    case 'Tinjau pesanan':
      return bySeller('Periksa stok dan ongkir, lalu terbitkan invoice.', 'meninjau pesanan.')
    case 'Persetujuan cabang':
      return bySeller('Stok cabang kurang. Teruskan ke Pusat atau batalkan.', 'meneruskan pesanan ke Pusat.')
    case 'Persetujuan pusat':
      return who === 0
        ? { mine: true, text: 'Tentukan ongkir dan setujui pengalihan dari cabang.' }
        : { mine: false, text: 'Menunggu Admin Pusat menyetujui pengalihan.' }
    case 'Konfirmasi ongkir':
      return byBuyer('Periksa ongkir dan total baru, lalu setujui.', 'menyetujui ongkir.')
    case 'Menunggu pembayaran': {
      const amount = currency(outstanding(o)),
        until = payDeadline(s, o)
      return byBuyer(
        paidIn(o)
          ? 'Dana ' + currency(paidIn(o)) + ' sudah masuk. Bayar sisanya ' + amount + ', lalu kirim bukti.'
          : 'Bayar ' + amount + ', lalu kirim bukti transfer.',
        'membayar ' + amount + '.',
        until,
      )
    }
    case 'Verifikasi':
      return bySeller(
        'Cocokkan dana dengan mutasi bank, lalu verifikasi.',
        'memeriksa pembayaran. Tidak perlu transfer ulang.',
      )
    case 'Lunas':
      return o.ship === 'Kirim'
        ? bySeller('Kemas barang, lalu isi kurir dan resi.', 'mengirim barang.')
        : bySeller('Siapkan barang, lalu tandai siap diambil.', 'menyiapkan barang.')
    case 'Dikirim':
    case 'Pengganti dikirim': {
      const sent = sentAt(o),
        open = sent !== undefined && Date.now() - sent >= closeAfterDays * 24 * hour
      if (o.seller === who && open)
        return { mine: true, text: 'Pembeli belum mengonfirmasi. Anda bisa menutup dengan bukti terima kurir.' }
      return byBuyer('Periksa isi paket, lalu konfirmasi barang diterima.', 'mengonfirmasi barang diterima.')
    }
    case 'Siap diambil':
      return o.buyer === who
        ? { mine: true, text: 'Ambil barang di lokasi penjual, lalu konfirmasi.' }
        : bySeller('Serahkan barang saat pembeli datang, lalu catat pengambilnya.', 'menyerahkan barang.')
    case 'Gagal antar':
      return bySeller(
        o.recovered?.length ? 'Catat sisa barang yang kembali.' : 'Kirim ulang atau catat barang yang kembali.',
        'menangani kiriman yang gagal.',
      )
    case 'Retur diajukan':
      return bySeller('Periksa bukti retur, lalu setujui atau tolak.', 'memeriksa retur.')
    case 'Penggantian':
      return bySeller('Kirim barang pengganti.', 'mengirim barang pengganti.')
    case 'Menunggu refund':
      return bySeller(
        'Kembalikan ' + currency(o.refund ?? 0n) + ', lalu simpan buktinya.',
        'mengembalikan ' + currency(o.refund ?? 0n) + '.',
      )
    case 'Batal':
      return o.latePayment && !o.latePayment.refundRef
        ? bySeller(
            'Kembalikan dana terlambat ' + currency(o.latePayment.amount) + '.',
            'mengembalikan dana ' + currency(o.latePayment.amount) + '.',
          )
        : done('Pesanan dibatalkan. Tidak ada tindakan lagi.')
    case 'Refund selesai':
      return done('Dana sudah dikembalikan. Tidak ada tindakan lagi.')
    case 'Selesai':
      return done(
        o.buyer === who && o.received && Date.now() - o.received <= 7 * 24 * hour
          ? 'Pesanan selesai. Retur bisa diajukan sampai tujuh hari setelah diterima.'
          : 'Pesanan selesai. Tidak ada tindakan lagi.',
      )
  }
}
export type Mark = { name: string; at?: number; state: 'done' | 'now' | 'next' }
/** Lima tahap yang dilihat pembeli dan penjual. Pesanan batal berhenti di tahap terakhirnya. */
export function timeline(o: Order): Mark[] {
  const pickup = o.ship !== 'Kirim'
  const marks: [string, number | undefined, boolean][] = [
    ['Dibuat', o.time, true],
    ['Ditinjau', o.issued, !!o.issued],
    ['Dibayar', o.deposit === undefined ? o.paid : undefined, !!o.paid && o.deposit === undefined],
    [pickup ? 'Disiapkan' : 'Diserahkan', pickup ? o.readyAt : sentAt(o), pickup ? !!o.readyAt : !!o.shipped],
    ['Diterima', o.received, !!o.received],
  ]
  const last = marks.reduce((n, mark, i) => (mark[2] ? i : n), 0)
  const closed = ['Batal', 'Refund selesai', 'Menunggu refund'].includes(o.stage) && !o.received
  return marks.map(([name, at, passed], i) => ({
    name,
    at: passed ? at : undefined,
    state: passed || i <= last ? 'done' : i === last + 1 && !closed ? 'now' : 'next',
  }))
}

/** Masukkan kembali isi pesanan dengan harga sekarang. Mengembalikan nama produk yang tidak dijual lagi. */
export function reorder(s: State, a: Account, o: Order) {
  ensure(o.buyer === a.id && canRead(a, o) && !o.pos && !blocked(a, 'orders'), 'Akses pesanan ditolak.')
  const missing: string[] = []
  for (const l of o.lines) {
    const g = s.goods[l.product]
    if (!g?.active) {
      missing.push(l.name)
      continue
    }
    const now = a.cart[g.id]
    a.cart[g.id] = { ...now, qty: (now?.qty ?? 0) + l.qty, price: price(g, a.role) }
  }
  ensure(missing.length < o.lines.length, 'Semua produk pada pesanan ini tidak dijual lagi.')
  return missing
}

export function promoOptions(s: State, a: Account) {
  return s.promos
    .filter((p) => p.role === a.role && p.active)
    .map((p) => {
      let saving = 0n,
        reason = ''
      try {
        // Baris baru untuk setiap promo, karena potongan ditulis pada barisnya.
        saving = quote(s, a, basket(s, a), p.code)
      } catch (e) {
        reason = (e as Error).message
      }
      const base = Object.entries(a.cart).reduce(
        (n, [k, x]) => (p.sku === undefined || p.sku === Number(k) ? n + x.price * BigInt(x.qty) : n),
        0n,
      )
      if (reason && base < p.min) reason = 'Belanja ' + currency(p.min - base) + ' lagi'
      return { code: p.code, pct: p.pct, min: p.min, cap: p.cap, end: p.end, saving, reason }
    })
}

const same = (x: Address, y: Address) =>
  (x.address + x.postcode).toLowerCase() === (y.address + y.postcode).toLowerCase()
export function saveAddress(a: Account, item: Address) {
  a.addresses = [item, ...(a.addresses ?? []).filter((x) => !same(x, item))].slice(0, 5)
}
