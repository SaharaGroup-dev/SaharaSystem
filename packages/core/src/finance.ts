import { day, type Order, type State } from './domain.ts'

export function handover(o: Order) {
  return o.shipped ? (o.shippedAt ?? o.received ?? o.paid) : undefined
}
/** Saat seluruh kiriman gagal kembali ke penjual. Ongkirnya ikut dikembalikan. */
export function failedDelivery(o: Order) {
  return !o.received && o.recovered?.length && o.lines.every((l) => l.returned === l.qty)
    ? Math.max(...o.recovered.map((x) => x.at))
    : undefined
}
const matches = (at: number | undefined, period: string) => at !== undefined && day(at).startsWith(period)
export function reportOrders(s: State, owner: number, period: string) {
  return s.orders.filter(
    (o) =>
      o.seller === owner &&
      (!period ||
        [
          o.paid ?? o.time,
          handover(o),
          o.received,
          o.latePayment?.at,
          o.latePayment?.refundedAt,
          o.overpaid?.refundedAt,
          ...(o.payments ?? []).map((r) => r.at),
          ...(o.refunds ?? []).map((r) => r.at),
          ...(o.adjustments ?? []).map((r) => r.at),
        ].some((at) => matches(at, period))),
  )
}
export function cashIn(o: Order, period: string) {
  const late = o.latePayment
  const received = o.payments
    ? o.payments.reduce((sum, x) => sum + (matches(x.at, period) ? x.amount : 0n), 0n)
    : matches(o.paid, period)
      ? (o.deposit ?? o.total)
      : 0n
  const refunded =
    o.refunds?.reduce((sum, r) => sum + (matches(r.at, period) ? r.amount : 0n), 0n) ??
    (matches(o.paid, period) ? (o.refunded ?? 0n) : 0n)
  return (
    received -
    refunded +
    (late && matches(late.at, period) ? late.amount : 0n) -
    (late && matches(late.refundedAt, period) ? late.amount : 0n) -
    (o.overpaid && matches(o.overpaid.refundedAt, period) ? o.overpaid.amount : 0n)
  )
}
export function sale(o: Order, period = '') {
  let net = 0n,
    cost = 0n,
    units = 0
  if (o.paid && o.shipped) {
    for (const line of o.lines) {
      const n = line.qty - line.returned
      units += n
      net +=
        line.price * BigInt(n) - line.discount + (line.discount * BigInt(line.returned)) / BigInt(line.qty)
      cost += line.cost * BigInt(n)
    }
  }
  if (period) {
    const adjustments = o.adjustments ?? []
    const include = matches(handover(o), period)
    if (!include) {
      net = 0n
      cost = 0n
      units = 0
    }
    // Harga dan jumlah sekarang sudah memuat koreksi. Pisahkan koreksi berdasarkan waktu kejadian.
    for (const row of adjustments) {
      const direction = Number(matches(row.at, period)) - Number(include)
      net += row.net * BigInt(direction)
      cost += row.cost * BigInt(direction)
      units += row.units * direction
    }
  }
  return { net, cost, units }
}
/** Biaya pada rentang waktu. Pembatalan mengurangi rentang saat dibatalkan, jadi bulan lama tidak berubah. */
export const expensesIn = (s: State, owner: number, valid: (at: number) => boolean) =>
  s.expenses.reduce(
    (n, x) =>
      x.owner === owner
        ? n + (valid(x.time) ? x.amount : 0n) - (x.void && valid(x.void.at) ? x.amount : 0n)
        : n,
    0n,
  )
export function financials(s: State, owner: number, period = '') {
  const valid = (at: number) => day(at).startsWith(period)
  const orders = s.orders.filter((o) => o.seller === owner && (o.paid || o.latePayment || o.payments?.length))
  const expenses = expensesIn(s, owner, valid)
  let net = 0n,
    cost = 0n,
    personal = 0n,
    credit = 0n,
    advance = 0n,
    cash = 0n,
    distribution = 0n,
    freight = 0n
  for (const o of orders) {
    cash += cashIn(o, period)
    const until = (at: number | undefined) =>
      at !== undefined && (!period || day(at).slice(0, period.length) <= period)
    // Dana sebagian adalah uang muka sampai pesanan lunas.
    if (!until(o.paid)) advance += (o.payments ?? []).reduce((n, x) => n + (until(x.at) ? x.amount : 0n), 0n)
    if (!o.paid) continue
    if (until(o.paid) && !until(handover(o)) && !o.deposit) {
      advance += o.total - (o.refunds ?? []).reduce((n, r) => n + (until(r.at) ? r.amount : 0n), 0n)
    }
    if (!o.shipped) continue
    const v = sale(o, period)
    const voucher = s.vouchers.find((x) => x.owner === owner && x.source === o.id)
    const include = matches(o.received, period)
    let earned = include ? (voucher?.amount ?? 0n) : 0n
    for (const entry of o.adjustments ?? [])
      earned += entry.credit * BigInt(Number(matches(entry.at, period)) - Number(include))
    net += v.net
    cost += v.cost
    if (matches(handover(o), period)) freight += o.fee
    if (matches(failedDelivery(o), period)) freight -= o.fee
    credit += earned
    if (o.pos || o.signedRole === 6 || o.signedRole === 0) personal += v.net - v.cost
    else distribution += v.net - v.cost + earned
  }
  return {
    net,
    cost,
    freight,
    expenses,
    credit,
    advance,
    cash,
    personal,
    distribution,
    gross: net + credit - cost,
  }
}

/** Nilai, jumlah pesanan, dan unit per cabang per hari, beserta periode sebelumnya yang sama panjang. */
export function trend(s: State, names: string[], period: number, now = Date.now()) {
  const count = period === 1 ? 7 : period === 2 ? 14 : Number(day(now).slice(-2))
  const dates = Array.from({ length: count }, (_, i) => now - (count - i - 1) * 86400000)
  const data = names.map((name) => {
    const orders = s.orders.filter(
      (o) =>
        o.paid &&
        o.shipped &&
        !o.pos &&
        (o.sellerLabel
          ? o.sellerLabel === 'Cabang ' + name
          : s.accounts[o.seller]?.role === 1 && s.accounts[o.seller]?.branch === name),
    )
    const on = (t: number) =>
      orders.reduce(
        (sum, o) => {
          const { net, units } = sale(o, day(t))
          return [sum[0]! + Number(net), sum[1]! + Number(matches(handover(o), day(t))), sum[2]! + units]
        },
        [0, 0, 0],
      )
    const add = (rows: number[][]) => [0, 1, 2].map((i) => rows.reduce((n, x) => n + x[i]!, 0))
    const daily = dates.map(on)
    return { daily, totals: add(daily), previous: add(dates.map((t) => on(t - count * 86400000))) }
  })
  return { dates, data }
}
