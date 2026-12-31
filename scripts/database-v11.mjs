import { exerciseLedger } from './database-cases.mjs'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

const api = createRequire(new URL('../apps/api/package.json', import.meta.url))
const driver = createRequire(api.resolve('@prisma/adapter-mariadb'))('mariadb')
const config = parseEnv(readFileSync(new URL('../.env', import.meta.url), 'utf8'))
const url = new URL(config.DATABASE_URL),
  shadow = new URL(config.SHADOW_DATABASE_URL)
const [action, target] = process.argv.slice(2)
for (const db of [url, shadow])
  assert(
    db.protocol === 'mysql:' &&
      db.hostname === '127.0.0.1' &&
      db.port === '13306' &&
      db.username &&
      db.username !== 'root' &&
      !db.search,
  )
assert(url.pathname === '/ara_dev' && shadow.pathname === '/ara_dev_shadow')
const test = /^ara_v11_test_\d+$/.test(target)
assert(
  test ||
    (action === 'check' && /^(ara_dev|ara_v11_restore_\d+)$/.test(target)) ||
    (action === 'auth' && /^ara_v11_auth_\d+$/.test(target)),
  'Cek target lokal khusus V11.',
)
url.pathname = '/' + target
if (action === 'auth') {
  const result = spawnSync(
    process.execPath,
    ['--experimental-vm-modules', 'node_modules/jest/bin/jest.js', '--runInBand'],
    {
      cwd: new URL('../apps/api/', import.meta.url),
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'test', DATABASE_URL: url.href, AUTH_TEST_DATABASE_URL: url.href },
    },
  )
  process.exit(result.status ?? 1)
}
const connect = () =>
  driver.createConnection({
    host: url.hostname,
    port: 13306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: target,
    timezone: 'Z',
    dateStrings: true,
  })
const c = await connect()
const query = (sql, params = []) => c.query(sql, params)
const date = '2026-01-01 00:00:00'
async function seed() {
  assert(test)
  // Gunakan ID tetap di database latihan khusus. Jangan memperbarui data lama.
  const insert = async (table, fields) => {
    const keys = Object.keys(fields)
    await query(
      'INSERT INTO ' + table + ' (' + keys.join(',') + ') VALUES (' + keys.map(() => '?').join(',') + ')',
      Object.values(fields),
    )
  }
  const additions = async () => {
    const exists = await query("SELECT id FROM purchase_orders WHERE number='PO-V11-100'")
    if (exists.length) return
    const item = (await query('SELECT id FROM sourcing_links WHERE item_id=9'))[0]
    await insert('purchase_orders', {
      id: 100,
      number: 'PO-V11-100',
      supplier_id: 9,
      buyer_party_id: 1,
      actor_id: 1,
      status: 'OPEN',
      ordered_at: date,
    })
    await insert('po_versions', {
      id: 100,
      po_id: 100,
      rev: 1,
      status: 'CURRENT',
      total: 5000000,
      actor_id: 1,
    })
    await insert('po_lines', { id: 100, po_id: 100, line_no: 1, item_id: 9, sourcing_link_id: item.id })
    await insert('po_version_lines', {
      id: 100,
      po_version_id: 100,
      po_line_id: 100,
      ordered: 100,
      unit_price: 50000,
      unit: 'pcs',
      conversion: 1,
    })
    for (const i of [1, 2]) {
      await insert('carts', { id: i, account_id: i + 4, seller_id: 2, status: 'OPEN' })
      await insert('cart_lines', { cart_id: i, product_id: 1, price_id: 3, qty: i === 1 ? 8 : 5 })
      await insert('tasks', {
        id: i,
        event_key: 'latihan-' + i,
        kind: 'PAYMENT',
        subject_type: 'CART',
        subject_id: i,
        owner_id: i + 4,
        state: 'RESOLVED',
        generation: 2,
        anchor_at: date,
        resolved_at: date,
      })
      await insert('reminders', {
        task_id: i,
        generation: 1,
        step_code: '12H',
        due_at: date,
        status: 'OBSOLETE',
      })
    }
    await insert('orders', {
      id: 10,
      number: 'R-10',
      channel: 'RESTOCK',
      fulfillment_method: 'PICKUP',
      pickup_snapshot: '{"location":"Solo"}',
      seller_id: 2,
      buyer_id: 5,
      actor_id: 5,
      tier: 'AFFILIATED',
      role_at_order: 'AGEN',
      branch_origin: 2,
      state: 'COMPLETED',
      subtotal: 255000,
      discount: 25500,
      shipping: 0,
      credit_used: 0,
      total_due: 229500,
      placed_at: date,
      completed_at: date,
    })
    await insert('order_lines', {
      id: 10,
      order_id: 10,
      seq: 1,
      product_id: 1,
      price_id: 3,
      sku_name: 'Latihan',
      unit: 'pcs',
      qty: 3,
      standard_price: 100000,
      buy_price: 85000,
      allocated_discount: 25500,
      net: 229500,
      cost_at_quote: 70000,
    })
    await insert('returns', {
      id: 10,
      number: 'RT-10',
      order_id: 10,
      requester_id: 5,
      reason: 'DAMAGED',
      status: 'SUBMITTED',
      requested_at: date,
    })
    await insert('return_lines', {
      return_id: 10,
      order_line_id: 10,
      requested: 2,
      accepted: 0,
      received: 0,
      sellable: 0,
      damaged: 0,
      net_share: 153000,
      promo_share: 17000,
    })
    await insert('promo_claims', { id: 10, promo_id: 1, account_id: 5, status: 'USED' })
    await insert('promo_uses', {
      id: 10,
      claim_id: 10,
      promo_version_id: 1,
      order_id: 10,
      discount: 25500,
      state: 'USED',
      held_at: date,
      used_at: date,
    })
    await insert('credit_lots', {
      id: 10,
      branch_id: 2,
      order_line_id: 10,
      use_id: 10,
      amount: 25500,
      state: 'AVAILABLE',
      earned_at: date,
    })
    await insert('credit_events', {
      lot_id: 10,
      event_key: 'R-10:received',
      kind: 'ISSUED',
      delta_right: 25500,
      delta_held: 0,
      delta_used: 0,
      at_time: date,
    })
    await insert('orders', {
      id: 11,
      number: 'R-11',
      channel: 'RESTOCK',
      fulfillment_method: 'PICKUP',
      pickup_snapshot: '{"location":"Pusat"}',
      seller_id: 1,
      buyer_id: 2,
      actor_id: 2,
      tier: 'BRANCH',
      role_at_order: 'KEPALA_CABANG',
      state: 'DRAFT',
      subtotal: 700000,
      discount: 0,
      shipping: 0,
      credit_used: 0,
      total_due: 700000,
      placed_at: date,
    })
    await insert('order_lines', {
      order_id: 11,
      seq: 1,
      product_id: 1,
      price_id: 5,
      sku_name: 'Latihan',
      unit: 'pcs',
      qty: 10,
      standard_price: 100000,
      buy_price: 70000,
      allocated_discount: 0,
      net: 700000,
      cost_at_quote: 50000,
    })
  }
  const roles = [
    'ADMIN_PUSAT',
    'KEPALA_CABANG',
    'KEPALA_CABANG',
    'LEADER',
    'AGEN',
    'AGEN',
    'AGEN',
    'AGEN',
    'SUPPLIER',
    'SUPPLIER',
    'PELANGGAN',
  ]
  const names = [
    'Pusat',
    'Cabang Solo',
    'Cabang Kedua',
    'B',
    'A',
    'C',
    'D',
    'Independen',
    'Pemasok A',
    'Pemasok B',
    'Pelanggan',
  ]
  const rows = await query('SELECT email_norm FROM accounts ORDER BY id')
  if (rows.length) {
    assert.deepEqual(
      rows.map((r) => r.email_norm),
      names.map((_, i) => 'v11-' + i + '@example.invalid'),
    )
    await additions()
    return
  }
  await insert('regions', { id: 1, code: 'ID-TEST', name: 'Solo', level: 'CITY' })
  for (const [i, role] of roles.entries()) {
    const id = i + 1,
      display_name = names[i]
    await insert('accounts', {
      id,
      display_name,
      email_norm: 'v11-' + i + '@example.invalid',
      username: 'v11-' + i,
      portal: i === 10 ? 'CUSTOMER' : 'INTERNAL',
      session_epoch: 1,
      state: 'ACTIVE',
      activated_at: date,
      email_verified_at: date,
    })
    await insert('role_periods', { id, account_id: id, role, starts_at: date, reason: 'Latihan V11' })
    if (i === 1 || i === 2) {
      await insert('branches', {
        id,
        code: 'K' + i,
        name: display_name,
        region_id: 1,
        address: 'Wilayah contoh',
        status: 'ACTIVE',
      })
      await insert('branch_terms', {
        branch_id: id,
        manager_id: id,
        mode: 'REGULAR',
        starts_at: date,
        reason: 'Latihan',
      })
    }
    if (i >= 1 && i <= 7) {
      await insert('members', { id, account_id: id, member_code: 'M' + id, joined_at: date, region_id: 1 })
      await insert('placements', {
        member_id: id,
        affiliation: i === 7 ? 'INDEPENDENT' : 'AFFILIATED',
        branch_id: i === 7 ? null : i === 2 ? 3 : 2,
        supervisor_id: i >= 4 && i <= 6 ? 4 : null,
        starts_at: date,
      })
      if (i >= 4 && i <= 6)
        await insert('invitations', { mentor_id: id - 1, invited_id: id, starts_at: date })
    }
    await insert('parties', {
      id,
      code: 'PT' + i,
      name: display_name,
      kind: ['CENTRAL', 'BRANCH', 'BRANCH'][i] ?? (i < 8 ? 'MEMBER' : i < 10 ? 'SUPPLIER' : 'CUSTOMER'),
      branch_id: i === 1 || i === 2 ? id : null,
      account_id: i > 2 ? id : null,
      state: 'ACTIVE',
    })
    if (i < 8) await insert('stock_books', { id, party_id: id, opened_at: date, status: 'ACTIVE' })
  }
  await insert('categories', { id: 1, name: 'Latihan', slug: 'latihan', active: 1 })
  await insert('products', {
    id: 1,
    sku: 'ARA-01',
    name: 'Produk latihan',
    category_id: 1,
    unit: 'pcs',
    low_limit: 20,
    state: 'ACTIVE',
    visible_web: 1,
    visible_partner: 1,
  })
  await insert('price_sets', {
    id: 1,
    product_id: 1,
    rev: 1,
    starts_at: date,
    published_by: 1,
    status: 'DRAFT',
  })
  for (const [i, tier] of ['STANDARD', 'INDEPENDENT', 'AFFILIATED', 'LEADER', 'BRANCH'].entries()) {
    await insert('price_values', {
      id: i + 1,
      price_set_id: 1,
      tier,
      amount: [100000, 90000, 85000, 80000, 70000][i],
    })
  }
  await query("UPDATE price_sets SET status='CURRENT' WHERE id=1")
  for (const id of [9, 10]) {
    await insert('suppliers', {
      id,
      party_id: id,
      supplier_no: 'S' + id,
      contact_name: 'Pasokan ' + id,
      status: 'ACTIVE',
    })
    await insert('supplier_items', {
      id,
      supplier_id: id,
      code: 'S-01',
      name: 'Produk latihan',
      unit: 'pcs',
      status: 'ACTIVE',
      created_by: id,
    })
    await insert('supplier_prices', { item_id: id, price: 50000, starts_at: date, actor_id: id })
    await insert('sourcing_links', {
      item_id: id,
      product_id: 1,
      units_per_pack: '1',
      valid_from: date,
      approved_by: 1,
    })
  }
  for (let id = 1; id <= 8; id++) {
    const good = id === 1 ? 100 : id === 2 ? 10 : 0
    await insert('balances', {
      id,
      book_id: id,
      product_id: 1,
      good,
      held: 0,
      quarantine: 0,
      carrying_value: good * 70000,
      avg_cost: good ? 70000 : 0,
      blocked: 0,
    })
    if (good)
      await insert('stock_moves', {
        balance_id: id,
        event_key: 'opening-' + id,
        kind: 'OPENING',
        delta_good: good,
        delta_held: 0,
        delta_quarantine: 0,
        delta_value: good * 70000,
        before_avg: 0,
        after_avg: 70000,
        at_time: date,
      })
  }
  await insert('promos', { id: 1, code: 'MITRA10', state: 'ACTIVE', owner_id: 1 })
  await insert('promo_versions', {
    id: 1,
    promo_id: 1,
    rev: 1,
    percent: '10',
    minimum_enabled: 0,
    all_products: 1,
    starts_at: date,
    ends_at: '2027-01-01 00:00:00',
  })
  await insert('promo_roles', { promo_version_id: 1, audience: 'AFFILIATED' })
  await additions()
}
const checks = [
  "SELECT id FROM balances b WHERE held>good OR held<>(SELECT IFNULL(SUM(qty),0) FROM reservations WHERE balance_id=b.id AND status='HELD')",
  'SELECT b.id FROM balances b LEFT JOIN stock_moves m ON b.id=m.balance_id GROUP BY b.id,b.good,b.held,b.quarantine,b.carrying_value HAVING b.good<>IFNULL(SUM(delta_good),0) OR b.held<>IFNULL(SUM(delta_held),0) OR b.quarantine<>IFNULL(SUM(delta_quarantine),0) OR b.carrying_value<>IFNULL(SUM(delta_value),0)',
  'SELECT lot_id FROM credit_events GROUP BY lot_id HAVING SUM(delta_used+delta_held)>SUM(delta_right) OR LEAST(SUM(delta_used),SUM(delta_held))<0',
  "SELECT * FROM (SELECT p.status,l.ordered-COALESCE((SELECT SUM(r.qty) FROM receipt_lines r JOIN po_version_lines x ON x.id=r.version_line_id WHERE x.po_line_id=l.po_line_id),0)-COALESCE((SELECT SUM(qty) FROM closed_quantities WHERE po_line_id=l.po_line_id),0) AS remaining FROM po_version_lines l JOIN po_versions v ON v.id=l.po_version_id JOIN purchase_orders p ON p.id=v.po_id WHERE v.status='CURRENT') q WHERE remaining<0 OR (status='CLOSED' AND remaining<>0)",
  'SELECT s.id FROM settlements s JOIN invoice_revisions v ON v.id=s.revision_id JOIN invoices i ON i.id=s.invoice_id JOIN orders o ON o.id=i.order_id WHERE v.due<>s.cash_amount OR o.credit_used<>s.credit_amount OR s.cash_amount+s.credit_amount<>o.subtotal-o.discount+o.shipping',
  "SELECT id FROM accounts a WHERE state='ACTIVE' AND portal='INTERNAL' AND (SELECT COUNT(*) FROM role_periods WHERE account_id=a.id AND starts_at<=UTC_TIMESTAMP(3) AND (ends_at IS NULL OR ends_at>UTC_TIMESTAMP(3)))<>1",
  'SELECT s.id FROM settlements s JOIN invoice_revisions v ON v.id=s.revision_id LEFT JOIN payment_proofs p ON p.id=s.proof_id WHERE v.invoice_id<>s.invoice_id OR p.revision_id<>v.id',
  'SELECT r.id FROM receipts r JOIN receipt_lines l ON r.id=l.receipt_id JOIN po_version_lines v ON v.id=l.version_line_id JOIN po_versions h ON h.id=v.po_version_id JOIN po_lines b ON b.id=v.po_line_id WHERE r.version_id<>h.id OR r.po_id<>h.po_id OR b.po_id<>h.po_id OR l.qty<>l.good+l.damaged',
  'SELECT c.id FROM credit_lots c JOIN promo_uses p ON p.id=c.use_id JOIN order_lines l ON l.id=c.order_line_id WHERE p.order_id<>l.order_id',
  "SELECT a.id FROM placements a JOIN placements b USING(member_id) WHERE a.id<b.id AND COALESCE(a.ends_at,'9999-12-31')>b.starts_at AND COALESCE(b.ends_at,'9999-12-31')>a.starts_at",
  'SELECT message_id FROM recipients GROUP BY message_id,account_id HAVING COUNT(*)>1',
  'SELECT r.id FROM reservations r JOIN balances b ON b.id=r.balance_id JOIN stock_books k ON k.id=b.book_id JOIN order_lines l ON l.id=r.line_id JOIN orders o ON o.id=l.order_id WHERE k.party_id<>o.seller_id OR b.product_id<>l.product_id',
  "SELECT id FROM price_sets v WHERE status='CURRENT' AND (SELECT COUNT(*) FROM price_values WHERE price_set_id=v.id)<>5",
]
async function verify() {
  const tables = await query(
    "SELECT table_name AS n FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name NOT LIKE 'transition%' AND table_name<>'_prisma_migrations'",
  )
  assert.equal(tables.length, 109)
  for (const [i, sql] of checks.entries()) assert.equal((await query(sql)).length, 0, 'Selisih F' + (i + 1))
  console.log(target, '109 tabel, F1–F12 dan lima harga sesuai')
}
async function concurrency() {
  assert(test)
  const b = await connect()
  try {
    await b.beginTransaction()
    const reserve = 'UPDATE balances SET held=held+? WHERE id=2 AND good-held>=?'
    assert.equal((await query(reserve, [8, 8])).affectedRows, 1)
    const contender = b.query(reserve, [5, 5])
    assert.equal((await query(reserve, [5, 5])).affectedRows, 0)
    await c.rollback()
    assert.equal((await contender).affectedRows, 1)
    await b.rollback()
    const invalid = [
      ["UPDATE orders SET state='INVALID_STATE' WHERE id=11", 4025],
      ["UPDATE price_values SET amount=0 WHERE price_set_id=1 AND tier='STANDARD'", 1644],
      ["DELETE FROM price_values WHERE price_set_id=1 AND tier='LEADER'", 1644],
      [
        "INSERT INTO credit_allocations(lot_id,restock_id,amount,status,held_at) VALUES(10,10,9000,'HELD',UTC_TIMESTAMP())",
        1644,
      ],
      [
        "INSERT INTO credit_allocations(lot_id,restock_id,amount,status,held_at) VALUES(10,11,30000,'HELD',UTC_TIMESTAMP())",
        1644,
      ],
      [
        "INSERT INTO credit_events(lot_id,kind,delta_right,delta_held,delta_used,at_time,event_key) VALUES(10,'ISSUED',25500,0,0,UTC_TIMESTAMP(),'duplicate-issue')",
        1644,
      ],
      [
        'INSERT INTO placements(member_id,affiliation,branch_id,supervisor_id,starts_at) SELECT member_id,affiliation,branch_id,supervisor_id,starts_at+INTERVAL 1 DAY FROM placements WHERE ends_at IS NULL LIMIT 1',
        1644,
      ],
    ]
    for (const [statement, errno] of invalid) await assert.rejects(query(statement), { errno })
    await assert.rejects(query('UPDATE stock_moves SET delta_good=99 WHERE balance_id=2'), { errno: 1644 })
    await assert.rejects(query('UPDATE balances SET held=11 WHERE id=2'), { errno: 4025 })
    await assert.rejects(
      query("INSERT INTO price_values(price_set_id,tier,amount) VALUES(1,'STANDARD',100000)"),
      { errno: 1062 },
    )
    for (const sql of [
      "INSERT INTO receipts(po_id,version_id,event_key,received_by,received_at) VALUES (100,100,'receive-01',1,UTC_TIMESTAMP(3))",
      "INSERT INTO promo_claims(promo_id,account_id,status) VALUES (1,6,'HELD')",
      "INSERT INTO credit_allocations(lot_id,restock_id,amount,status,held_at) VALUES (10,11,20000,'HELD',UTC_TIMESTAMP(3))",
      "INSERT INTO stock_moves(balance_id,event_key,kind,delta_good,delta_held,delta_quarantine,delta_value,before_avg,after_avg,at_time) VALUES (2,'replay','SALE',-1,0,0,-70000,70000,70000,UTC_TIMESTAMP(3))",
    ]) {
      await c.beginTransaction()
      await b.beginTransaction()
      assert.equal((await query(sql)).affectedRows, 1)
      const second = b.query(sql)
      await assert.rejects(query(sql), { errno: 1062 })
      await c.rollback()
      assert.equal((await second).affectedRows, 1)
      await b.rollback()
    }
    await c.beginTransaction()
    assert.equal(
      (
        await query(
          "SELECT id FROM reminders r WHERE EXISTS(SELECT 1 FROM tasks t WHERE t.id=r.task_id AND t.generation=r.generation AND t.state='OPEN')",
        )
      ).length,
      0,
    )
    console.log('Kunci reservasi, rollback, jurnal, saldo dan duplikasi sesuai')
  } finally {
    await b.rollback()
    await b.end()
  }
}
try {
  await query("SET time_zone='+00:00'")
  await c.beginTransaction()
  if (action === 'seed') await seed()
  else if (action === 'test') {
    await concurrency()
    await exerciseLedger(c)
  } else assert.equal(action, 'check')
  await verify()
  if (action === 'seed') await c.commit()
} catch (e) {
  console.error(
    'Validasi gagal',
    e.code ?? '',
    e.errno ?? '',
    e.code === 'ERR_ASSERTION' ? e.message.slice(0, 70) : '',
  )
  process.exitCode = 1
} finally {
  await c.rollback()
  await c.end()
}
