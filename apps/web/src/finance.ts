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
export function financials(s: State, owner: number, period = '') {
  const valid = (at: number) => day(at).startsWith(period)
  const orders = s.orders.filter((o) => o.seller === owner && (o.paid || o.latePayment || o.payments?.length))
  const costs = s.expenses.filter((x) => x.owner === owner && valid(x.time))
  const expenses = costs.reduce((n, x) => n + x.amount, 0n)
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

// Agregat historis sintetis terpisah dari dokumen yang dibuat selama sesi.
const profile = [
  118, 118, 105, 79, 71, 59, 66, 89, 106, 118, 116, 98, 86, 62, 58, 80, 85, 105, 113, 113, 98, 71, 61, 66, 73,
  94, 108, 121, 100,
]
const history = [26110000, 23805000, 20885000, 18480000, 15730000, 13850000]
const sum = history.reduce((a, b) => a + b, 0)
const sample = (total: number, i: number) => {
  const before = history.slice(0, i).reduce((a, b) => a + b, 0)
  return Math.round((total * (before + history[i]!)) / sum) - Math.round((total * before) / sum)
}
export function trend(s: State, names: string[], period: number, now = Date.now()) {
  const count = period === 1 ? 7 : period === 2 ? 14 : Number(day(now).slice(-2))
  const dates = Array.from({ length: count }, (_, i) => now - (count - i - 1) * 86400000)
  const data = names.map((name, index) => {
    const changes = s.orders.filter(
      (o) =>
        o.paid &&
        o.shipped &&
        !o.pos &&
        (o.sellerLabel
          ? o.sellerLabel === 'Cabang ' + name
          : s.accounts[o.seller]?.role === 1 && s.accounts[o.seller]?.branch === name),
    )
    const base = [history[index]!, sample(635, index), sample(3147, index)]
    const scale = profile.reduce((a, b) => a + b, 0)
    const previous = [0, 0, 0]
    const daily = dates.map((t) => {
      const j = Number(day(t).slice(-2)) - 1
      const prior = profile.slice(0, j).reduce((a, b) => a + b, 0)
      const values = base.map(
        (n) => Math.round((n * (prior + (profile[j] ?? 100))) / scale) - Math.round((n * prior) / scale),
      )
      values.forEach((v, i) => {
        previous[i] = previous[i]! + Math.round(v / 1.04)
      })
      for (const o of changes) {
        const date = day(t - count * 86400000)
        const v = sale(o, date)
        previous[0] = previous[0]! + Number(v.net)
        previous[1] = previous[1]! + Number(matches(handover(o), date))
        previous[2] = previous[2]! + v.units
      }
      for (const o of changes) {
        const date = day(t)
        const { net, units } = sale(o, date)
        values[0] = values[0]! + Number(net)
        values[1] = values[1]! + Number(matches(handover(o), date))
        values[2] = values[2]! + units
      }
      return values
    })
    const totals = base.map((_, i) => daily.reduce((n, x) => n + x[i]!, 0))
    return { daily, totals, previous }
  })
  return { dates, data }
}
