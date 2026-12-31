import {
  businessRoles,
  key,
  normalizedPhone,
  reserved,
  stock,
  type Account,
  type Movement,
  type Order,
  type Product,
  type State,
} from '@ara/core/domain'
import { bankParts } from '@ara/core/sales'
import type { Audit } from '@ara/core/audit'
import { mac, seal, version } from './crypto'
import type { Link, Row } from './db'
import type { Change } from './store'

/*
 * Salinan ke tabel 3.2, dalam transaksi yang sama. Nomor di aplikasi mulai dari 0, di database dari 1.
 * Bila CHECK atau trigger menolak salah satunya, seluruh perubahan ikut dibatalkan.
 */
const row = (n: number) => n + 1
const at = (t: number | undefined) => new Date(t ?? Date.now())
const parse = <T>(json: string | undefined): T | undefined =>
  json === undefined ? undefined : JSON.parse(json, (_, v) => (v?.$rupiah !== undefined ? BigInt(v.$rupiah) : v))

const kinds = ['CENTRAL', 'BRANCH', 'PARTNER', 'PARTNER', 'PARTNER', 'SUPPLIER', 'CUSTOMER']
const portals = ['ADMIN', 'MITRA', 'MITRA', 'MITRA', 'MITRA', 'SUPPLIER', 'TOKO']
const status = (x: Account) =>
  x.archived ? 'ARCHIVED' : !x.active ? 'SUSPENDED' : x.verified === false ? 'INVITED' : 'ACTIVE'
const card = (x: Account) => [
  portals[x.role],
  x.email.trim().toLowerCase() || `tanpa-email-${row(x.id)}`,
  x.username || null,
  normalizedPhone(x.phone) || null,
  x.name.slice(0, 191),
  x.nickname || null,
  status(x),
  x.epoch,
]
async function accounts(items: { now: Account; old?: Account }[], link: Link) {
  for (const { now: x, old } of items) {
    const n = row(x.id)
    if (!old || JSON.stringify(card(old)) !== JSON.stringify(card(x))) {
      await link.query(
        `INSERT INTO accounts(id,portal,email_norm,username,phone_norm,display_name,nickname,state,session_epoch,email_verified_at)
         VALUES(?,?,?,?,?,?,?,?,?,?)
         ON DUPLICATE KEY UPDATE portal=VALUES(portal),email_norm=VALUES(email_norm),username=VALUES(username),
           phone_norm=VALUES(phone_norm),display_name=VALUES(display_name),nickname=VALUES(nickname),state=VALUES(state),
           session_epoch=VALUES(session_epoch),email_verified_at=COALESCE(email_verified_at,VALUES(email_verified_at)),
           version=version+1,updated_at=CURRENT_TIMESTAMP(3)`,
        [n, ...card(x), x.verified === false ? null : new Date()],
      )
      await link.query(
        `INSERT INTO parties(id,kind,account_id,code,name,state) VALUES(?,?,?,?,?,?)
         ON DUPLICATE KEY UPDATE kind=VALUES(kind),name=VALUES(name),state=VALUES(state),updated_at=CURRENT_TIMESTAMP(3)`,
        [n, kinds[x.role], n, 'A' + n, x.name.slice(0, 191), status(x)],
      )
      if (x.role <= 4)
        await link.query('INSERT IGNORE INTO stock_books(party_id,opened_at,status) VALUES(?,?,?)', [n, at(x.joined), 'OPEN'])
    }
    if (!old || old.role !== x.role) {
      await link.query(
        `UPDATE role_periods SET ends_at=GREATEST(CURRENT_TIMESTAMP(3),starts_at+INTERVAL 1000 MICROSECOND)
         WHERE account_id=? AND ends_at IS NULL`,
        [n],
      )
      await link.query('INSERT INTO role_periods(account_id,role,starts_at,reason) VALUES(?,?,CURRENT_TIMESTAMP(3),?)', [
        n,
        businessRoles[x.role],
        old ? 'Perubahan jabatan' : 'Akun dibuat',
      ])
    }
    if (x.bank.trim() && old?.bank !== x.bank) {
      const { name, number, owner } = bankParts(x.bank)
      await link.query(
        `UPDATE bank_accounts SET status='ENDED',ends_at=GREATEST(CURRENT_TIMESTAMP(3),starts_at+INTERVAL 1000 MICROSECOND)
         WHERE party_id=? AND ends_at IS NULL`,
        [n],
      )
      await link.query(
        `INSERT INTO bank_accounts(party_id,bank,number_enc,holder,starts_at,status) VALUES(?,?,?,?,CURRENT_TIMESTAMP(3),'ACTIVE')`,
        [n, name || '-', seal(number || x.bank, 'rekening'), owner || x.name],
      )
    }
  }
}

const tiers = ['STANDARD', 'BRANCH', 'LEADER', 'AFFILIATED', 'INDEPENDENT']
async function products(items: { now: Product; old?: Product }[], link: Link) {
  for (const { now: g, old } of items) {
    const category = g.category.trim() || 'Lainnya',
      slug = category.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'lainnya'
    await link.query('INSERT IGNORE INTO categories(name,slug,active) VALUES(?,?,1)', [category, slug])
    await link.query(
      `INSERT INTO products(id,sku,category_id,name,unit,description,low_limit,state,visible_web,visible_partner)
       VALUES(?,?,(SELECT id FROM categories WHERE slug=?),?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE sku=VALUES(sku),category_id=VALUES(category_id),name=VALUES(name),unit=VALUES(unit),
         description=VALUES(description),low_limit=VALUES(low_limit),state=VALUES(state),visible_web=VALUES(visible_web),
         visible_partner=VALUES(visible_partner),version=version+1,updated_at=CURRENT_TIMESTAMP(3)`,
      [row(g.id), g.sku, slug, g.name, g.unit, g.story?.text ?? null, g.limit, g.active ? 'ACTIVE' : 'INACTIVE', g.active, g.active],
    )
    if (old && String(old.prices) === String(g.prices)) continue
    if (g.prices.length !== 5 || g.prices.some((p) => p <= 0n)) continue
    await link.query(
      `UPDATE price_sets SET status='ENDED',ends_at=GREATEST(CURRENT_TIMESTAMP(3),starts_at+INTERVAL 1000 MICROSECOND)
       WHERE product_id=? AND status='CURRENT'`,
      [row(g.id)],
    )
    const [last] = await link.query<Row[]>('SELECT COALESCE(MAX(rev),0) n FROM price_sets WHERE product_id=?', [row(g.id)])
    const { insertId } = await link.query(
      `INSERT INTO price_sets(product_id,rev,starts_at,published_by,status) VALUES(?,?,CURRENT_TIMESTAMP(3),1,'DRAFT')`,
      [row(g.id), Number(last!.n) + 1],
    )
    await link.batch(
      'INSERT INTO price_values(price_set_id,tier,amount) VALUES(?,?,?)',
      g.prices.map((p, i) => [insertId, tiers[i], p]),
    )
    await link.query(`UPDATE price_sets SET status='CURRENT' WHERE id=?`, [insertId])
  }
}

/** 18 keadaan di layar menjadi 11 keadaan di database. */
export function orderState(o: Order) {
  switch (o.stage) {
    case 'Perlu tarif':
    case 'Konfirmasi ongkir':
      return 'AWAITING_TOTAL'
    case 'Tinjau pesanan':
    case 'Persetujuan cabang':
    case 'Persetujuan pusat':
      return 'SUBMITTED'
    case 'Menunggu pembayaran':
    case 'Verifikasi':
      return 'AWAITING_PAYMENT'
    case 'Lunas':
      return 'PAID'
    case 'Penggantian':
      return 'PREPARING'
    case 'Dikirim':
    case 'Gagal antar':
    case 'Pengganti dikirim':
      return 'DISPATCHED'
    case 'Siap diambil':
      return 'READY_PICKUP'
    case 'Selesai':
    case 'Retur diajukan':
      return 'COMPLETED'
    case 'Menunggu refund':
    case 'Refund selesai':
      return o.received ? 'COMPLETED' : 'CANCELLED'
    case 'Batal':
      return 'CANCELLED'
  }
}
async function orders(items: { now: Order; old?: Order }[], s: State, link: Link) {
  for (const { now: o, old } of items) {
    const buyer = s.accounts[o.buyer]!,
      role = o.signedRole ?? buyer.role,
      tier = o.pos ? 0 : role > 4 ? 0 : role
    const subtotal = o.lines.reduce((n, l) => n + l.price * BigInt(l.qty), 0n)
    const pickup = !o.pos && o.ship === 'Ambil sendiri'
    const shipping = pickup ? 0n : o.fee,
      due = subtotal - o.discount + shipping - o.credit
    await link.query(
      `INSERT INTO orders(id,number,channel,pos_source,fulfillment_method,pickup_snapshot,seller_id,buyer_id,actor_id,tier,
         role_at_order,state,subtotal,discount,shipping,credit_used,total_due,placed_at,completed_at)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE fulfillment_method=VALUES(fulfillment_method),pickup_snapshot=VALUES(pickup_snapshot),
         seller_id=VALUES(seller_id),state=VALUES(state),subtotal=VALUES(subtotal),discount=VALUES(discount),
         shipping=VALUES(shipping),credit_used=VALUES(credit_used),total_due=VALUES(total_due),
         completed_at=VALUES(completed_at),version=version+1,updated_at=CURRENT_TIMESTAMP(3)`,
      [
        o.id,
        (o.pos ? 'POS-' : 'INV-') + o.id,
        o.pos ? 'POS' : role === 6 ? 'WEB' : 'RESTOCK',
        o.pos ? 'KASIR' : null,
        o.pos ? 'HANDOVER' : pickup ? 'PICKUP' : 'DELIVERY',
        pickup ? JSON.stringify({ alamat: o.address }) : null,
        row(o.seller),
        o.pos ? null : row(o.buyer),
        row(o.pos ? o.seller : o.buyer),
        tiers[tier],
        businessRoles[role],
        orderState(o),
        subtotal,
        o.discount,
        shipping,
        o.credit,
        due,
        at(o.time),
        o.received ? at(o.received) : null,
      ],
    )
    if (!old || JSON.stringify(old.lines.map((l) => [l.product, l.qty])) !== JSON.stringify(o.lines.map((l) => [l.product, l.qty])))
      for (const [i, l] of o.lines.entries()) {
        const { affectedRows } = await link.query(
          `INSERT INTO order_lines(order_id,seq,product_id,price_id,sku_name,unit,qty,standard_price,buy_price,allocated_discount,net,cost_at_quote)
           SELECT ?,?,?,v.id,?,?,?,?,?,?,?,? FROM price_values v JOIN price_sets p ON p.id=v.price_set_id
           WHERE p.product_id=? AND p.status='CURRENT' AND v.tier=?
           ON DUPLICATE KEY UPDATE qty=VALUES(qty),net=VALUES(net),allocated_discount=VALUES(allocated_discount)`,
          [
            o.id, i + 1, row(l.product), l.name, s.goods[l.product]?.unit ?? '-', l.qty, l.standard, l.price, l.discount,
            l.price * BigInt(l.qty) - l.discount, l.cost, row(l.product), tiers[tier],
          ],
        )
        if (!affectedRows) throw new Error('Harga produk belum diterbitkan.')
      }
    if (old?.stage !== o.stage)
      await link.query('INSERT INTO order_events(order_id,prev,next,at_time) VALUES(?,?,?,CURRENT_TIMESTAMP(3))', [
        o.id,
        old?.stage ?? null,
        o.stage,
      ])
  }
}

async function balances(keys: Set<string>, s: State, link: Link) {
  for (const k of keys) {
    const [owner, product] = k.split(':').map(Number) as [number, number]
    if (!s.accounts[owner] || !s.goods[product]) continue
    const good = stock(s, owner, product),
      cost = s.costs[k] ?? 0n
    await link.query(
      `INSERT INTO balances(book_id,product_id,good,held,quarantine,carrying_value,avg_cost,blocked)
       SELECT id,?,?,?,?,?,?,0 FROM stock_books WHERE party_id=?
       ON DUPLICATE KEY UPDATE good=VALUES(good),held=VALUES(held),quarantine=VALUES(quarantine),
         carrying_value=VALUES(carrying_value),avg_cost=VALUES(avg_cost),version=balances.version+1,balances.updated_at=CURRENT_TIMESTAMP(3)`,
      // Pusat boleh menerima pesanan melebihi stok. Yang benar-benar tertahan tidak pernah melebihi barang yang ada.
      [row(product), good, Math.max(0, Math.min(good, reserved(s, owner, product))), s.bad[k] ?? 0, cost * BigInt(good), cost, row(owner)],
    )
  }
}
async function moves(items: { kind: string; ref: string; m: Movement }[], s: State, link: Link) {
  for (const { kind, ref, m } of items) {
    const held = kind === 'holds',
      average = s.costs[key(m.owner, m.product)] ?? 0n
    const { affectedRows } = await link.query(
      `INSERT INTO stock_moves(balance_id,event_key,kind,delta_good,delta_held,delta_quarantine,delta_value,before_avg,after_avg,at_time,reason)
       SELECT b.id,?,?,?,0,?,?,?,?,?,? FROM balances b JOIN stock_books k ON k.id=b.book_id WHERE k.party_id=? AND b.product_id=?`,
      [
        kind + '/' + ref, (m.kind ?? 'lain').toUpperCase(), held ? 0 : m.qty, held ? m.qty : 0,
        m.value ?? (m.unit ?? 0n) * BigInt(m.qty), m.unit ?? average, average, at(m.time), m.reason, row(m.owner), row(m.product),
      ],
    )
    if (!affectedRows) throw new Error('Mutasi stok tanpa saldo.')
  }
}

export const auditText = (x: {
  actor: number | null
  action: string
  type: string
  subject: number
  before?: string | null
  after?: string | null
  reason?: string | null
  at: number
}) => JSON.stringify([x.actor, x.action, x.type, x.subject, x.before ?? null, x.after ?? null, x.reason ?? null, x.at])
async function audit(items: Audit[], link: Link) {
  if (!items.length) return
  const [last] = await link.query<Row[]>('SELECT chain FROM audit_events ORDER BY id DESC LIMIT 1')
  let previous = String(last?.chain ?? '')
  for (const x of items) {
    const [, type = 'sistem', subject = '0'] = /^([a-zA-Z]+)(?:\/(\d+))?/.exec(x.to ?? '') ?? []
    const entry = {
      actor: x.by < 0 ? null : row(x.by),
      action: x.action.slice(0, 191),
      type: type.slice(0, 48),
      subject: Number(subject),
      before: x.before,
      after: x.after === undefined ? x.object : x.object + ' · ' + x.after,
      reason: x.reason,
      at: x.at,
    }
    previous = mac(previous + auditText(entry), 'audit')
    await link.query(
      `INSERT INTO audit_events(actor_id,operation,subject_type,subject_id,before_json,after_json,reason,trace,occurred_at,chain)
       VALUES(?,?,?,?,?,?,?,?,?,?)`,
      [
        entry.actor, entry.action, entry.type, entry.subject, x.before === undefined ? null : JSON.stringify(x.before),
        JSON.stringify(entry.after), x.reason ?? null, version(), at(x.at), previous,
      ],
    )
  }
}

export async function project(changes: Change[], s: State, link: Link) {
  const of = <T>(kind: string) =>
    changes.filter((c) => c.kind === kind && c.json !== null).map((c) => ({ now: c.value as T, old: parse<T>(c.before) }))
  await accounts(of<Account>('accounts'), link)
  await products(of<Product>('goods'), link)
  const sold = of<Order>('orders')
  await orders(sold, s, link)
  const movement = changes.filter((c) => c.kind === 'moves' || c.kind === 'holds')
  const touched = new Set(
    changes.filter((c) => ['stock', 'costs', 'bad'].includes(c.kind)).map((c) => c.ref),
  )
  for (const { now, old } of sold) for (const o of old ? [now, old] : [now]) for (const l of o.lines) touched.add(key(o.seller, l.product))
  for (const c of movement) touched.add(key((c.value as Movement).owner, (c.value as Movement).product))
  await balances(touched, s, link)
  await moves(movement.map((c) => ({ kind: c.kind, ref: c.ref, m: c.value as Movement })), s, link)
  await audit(changes.filter((c) => c.kind === 'audit').map((c) => c.value as Audit), link)
}
