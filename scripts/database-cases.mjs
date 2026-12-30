import assert from 'node:assert/strict'

// Hanya dipanggil oleh penguji lokal setelah pemeriksaan nama DB. Semua kasus di-rollback.
export async function exerciseLedger(c) {
  const [db] = await c.query('SELECT DATABASE() AS name')
  assert.match(db.name, /^ara_v11_test_\d+$/)
  const q = (sql, params = []) => c.query(sql, params)
  async function add(table, values) {
    const result = await q(
      'INSERT INTO ' +
        table +
        ' (' +
        Object.keys(values).join(',') +
        ') VALUES (' +
        Object.keys(values)
          .map(() => '?')
          .join(',') +
        ')',
      Object.values(values),
    )
    return result.insertId
  }
  const now = '2026-12-29 09:30:00.000'
  const move = async (id, event, good, held, delta, avg, toAvg, links = {}) => {
    await add('stock_moves', {
      balance_id: id,
      event_key: event,
      kind: event.split('-')[0],
      delta_good: good,
      delta_held: held,
      delta_value: delta,
      delta_quarantine: 0,
      before_avg: avg,
      after_avg: toAvg,
      at_time: now,
      ...links,
    })
    const update = await q(
      'UPDATE balances SET held=held+?, good=good+?, carrying_value=carrying_value+?, avg_cost=? WHERE id=?',
      [held, good, delta, toAvg, id],
    )
    assert.equal(update.affectedRows, 1)
  }
  const duplicate = async (fn) => assert.rejects(fn, { errno: 1062 })
  const [prices] = await q(`SELECT
    MAX(IF(tier='STANDARD',amount,NULL)) AS retail, MAX(IF(tier='AFFILIATED',amount,NULL)) AS partner
    FROM price_values WHERE price_set_id=1`)
  const unit = BigInt(prices.partner)
  const subtotal = 8n * unit
  const discount = subtotal / 10n
  const due = subtotal - discount
  assert.equal(due, 612000n)
  const sale = await add('orders', {
    number: 'U45',
    channel: 'RESTOCK',
    fulfillment_method: 'PICKUP',
    pickup_snapshot: '{"location":"Solo"}',
    seller_id: 2,
    buyer_id: 6,
    actor_id: 6,
    tier: 'AFFILIATED',
    role_at_order: 'AGEN',
    branch_origin: 2,
    state: 'HELD',
    subtotal,
    discount,
    shipping: 0,
    credit_used: 0,
    total_due: due,
    placed_at: now,
  })
  const line = await add('order_lines', {
    order_id: sale,
    seq: 1,
    product_id: 1,
    price_id: 3,
    sku_name: 'Latihan',
    unit: 'pcs',
    qty: 8,
    standard_price: prices.retail,
    buy_price: unit,
    allocated_discount: discount,
    net: due,
    cost_at_quote: 70000,
  })
  const link = { sale_line_id: line }
  const hold = await add('reservations', {
    line_id: line,
    balance_id: 2,
    qty: 8,
    status: 'HELD',
    reserved_at: now,
  })
  await move(2, 'HOLD-U45', 0, 8, 0, 70000, 70000, link)
  const [{ available }] = await q('SELECT good-held AS available FROM balances WHERE id=2')
  assert.equal(Number(available), 2)
  const claim = await add('promo_claims', { promo_id: 1, account_id: 6, status: 'USED' })
  const use = await add('promo_uses', {
    claim_id: claim,
    promo_version_id: 1,
    order_id: sale,
    discount,
    state: 'USED',
    held_at: now,
    used_at: now,
  })
  await q("UPDATE reservations SET status='CONSUMED', ended_at=? WHERE id=?", [now, hold])
  await move(2, 'SHIP-U46', -8, -8, -560000, 70000, 70000, link)
  const receive = () => move(6, 'RECEIVE-U46', 8, 0, due, 0, due / 8n, link)
  await receive()
  await duplicate(receive)
  await q("UPDATE orders SET state='COMPLETED', completed_at=? WHERE id=?", [now, sale])
  const amount = 8n * BigInt(prices.retail) - due
  assert.equal(amount, 188000n)
  const potential = () =>
    add('potential_entries', {
      party_id: 6,
      order_line_id: line,
      event_key: 'U46',
      quantity_delta: 8,
      amount_delta: amount,
      effective_at: now,
    })
  await potential()
  await duplicate(potential)
  const issue = () =>
    add('credit_lots', {
      branch_id: 2,
      order_line_id: line,
      use_id: use,
      amount: discount,
      state: 'AVAILABLE',
      earned_at: now,
    })
  const lot = await issue()
  await duplicate(issue)
  await add('credit_events', {
    lot_id: lot,
    event_key: 'ISSUE-U46',
    kind: 'ISSUED',
    delta_right: discount,
    delta_held: 0,
    delta_used: 0,
    at_time: now,
  })
  const alloc = await add('credit_allocations', {
    lot_id: lot,
    restock_id: 11,
    amount: discount,
    status: 'USED',
    held_at: now,
    used_at: now,
  })
  await add('credit_events', {
    lot_id: lot,
    allocation_id: alloc,
    event_key: 'USE-U46',
    kind: 'USED',
    delta_right: 0,
    delta_held: 0,
    delta_used: discount,
    at_time: now,
  })
  await q('UPDATE orders SET credit_used=?,total_due=subtotal-discount+shipping-? WHERE id=11', [
    discount,
    discount,
  ])
  const [restock] = await q('SELECT total_due FROM orders WHERE id=11')
  assert.equal(BigInt(restock.total_due), 632000n)
  const [distribution] = await q(
    'SELECT (SELECT good FROM balances WHERE id=2) AS branch_qty, (SELECT good FROM balances WHERE id=6) AS agent_qty',
  )
  assert.equal(Number(distribution.branch_qty), 2)
  assert.equal(Number(distribution.agent_qty), 8)

  // U49 berbagi SKU dengan PO latihan, namun memakai nomor, versi dan baris terpisah.
  const po = await add('purchase_orders', {
    number: 'U49',
    supplier_id: 9,
    buyer_party_id: 1,
    actor_id: 1,
    status: 'OPEN',
    ordered_at: now,
  })
  const version = await add('po_versions', {
    po_id: po,
    rev: 1,
    status: 'CURRENT',
    total: 1000000,
    actor_id: 1,
  })
  const [source] = await q('SELECT item_id,sourcing_link_id FROM po_lines WHERE id=100')
  const base = await add('po_lines', {
    po_id: po,
    line_no: 1,
    item_id: source.item_id,
    sourcing_link_id: source.sourcing_link_id,
  })
  const detail = await add('po_version_lines', {
    po_version_id: version,
    po_line_id: base,
    ordered: 20,
    unit_price: 50000,
    unit: 'pcs',
    conversion: 1,
  })
  const receipt = () =>
    add('receipts', { po_id: po, version_id: version, event_key: 'U49', received_by: 1, received_at: now })
  const received = await receipt()
  await duplicate(receipt)
  const item = await add('receipt_lines', {
    receipt_id: received,
    version_line_id: detail,
    qty: 12,
    good: 12,
    damaged: 0,
    acquisition_cost: '600000.00000000',
  })
  await move(1, 'RECEIPT-U49', 12, 0, 600000, 70000, '67857.14285714', { receipt_line_id: item })
  const closure = await add('po_closures', {
    po_id: po,
    kind: 'PARTIAL',
    actor_id: 1,
    remaining_received: 0,
    note: 'Sisa dibatalkan',
    closed_at: now,
  })
  await add('closed_quantities', { closure_id: closure, po_line_id: base, qty: 8 })
  await q("UPDATE purchase_orders SET status='CLOSED' WHERE id=?", [po])
  const [result] = await q(
    `SELECT l.ordered-r.good-x.qty AS remaining,x.qty*l.unit_price AS outstanding
    FROM po_version_lines l JOIN receipt_lines r ON r.version_line_id=l.id
    JOIN closed_quantities x ON x.po_line_id=l.po_line_id WHERE l.id=?`,
    [detail],
  )
  assert.equal(Number(result.remaining), 0)
  assert.equal(Number(result.outstanding), 400000)
  // U23, U44, U49. Penutupan fisik tidak melunasi utang Supplier.
  const destination = await add('bank_accounts', {
    party_id: 9,
    bank: 'Simulasi',
    number_enc: 'TIDAK-ADA-NOMOR',
    holder: 'Pasokan uji',
    starts_at: now,
    status: 'ACTIVE',
  })
  await add('po_payments', {
    po_id: po,
    destination_id: destination,
    amount: 1000000,
    status: 'PAID',
    paid_at: now,
    actor_id: 1,
  })
  const refund = await add('refunds', {
    po_id: po,
    payer_id: 9,
    recipient_id: 1,
    amount: result.outstanding,
    status: 'PENDING',
    reason: 'Penutupan sebagian',
  })
  const [balance] = await q(
    `SELECT o.status, r.settled_at, r.status AS refund_state, p.amount - r.amount AS net
    FROM purchase_orders o JOIN refunds r ON r.po_id=o.id JOIN po_payments p ON p.po_id=o.id
    WHERE r.id=? AND r.payer_id=9 AND r.recipient_id=o.buyer_party_id`,
    [refund],
  )
  assert.equal(balance.status, 'CLOSED')
  assert.equal(balance.refund_state, 'PENDING')
  assert.equal(balance.settled_at, null)
  assert.equal(Number(balance.net), 600000)
  console.log('U23 U44 U45 U46 U49 · stok, saldo, penutupan dan dana tertunda sesuai')

  // U02, U04, U59. Data sintetis, tanpa autentikasi, email atau tautan yang dapat dipakai.
  const until = '2026-12-29 10:00:00.000'
  const issueLink = () =>
    add('access_links', {
      account_id: 4,
      issued_by: 1,
      purpose: 'RESET',
      digest: 'a'.repeat(64),
      expires_at: until,
    })
  const access = await issueLink()
  await duplicate(issueLink)
  const consume = async (id, at) =>
    (
      await q(
        'UPDATE access_links SET used_at=? WHERE id=? AND used_at IS NULL AND revoked_at IS NULL AND expires_at>?',
        [at, id, at],
      )
    ).affectedRows
  assert.equal(await consume(access, until), 0)
  assert.equal(await consume(access, now), 1)
  assert.equal(await consume(access, now), 0)
  const revoked = await add('access_links', {
    account_id: 4,
    issued_by: 1,
    purpose: 'RESET',
    digest: 'b'.repeat(64),
    expires_at: until,
    revoked_at: now,
  })
  assert.equal(await consume(revoked, now), 0)
  const claimPhone = (account_id) =>
    add('phone_claims', { account_id, phone_norm: '6200000000001', state: 'CLAIMED', claimed_at: now })
  await claimPhone(4)
  await duplicate(() => claimPhone(5))
  const event = await add('audit_events', {
    actor_id: 1,
    operation: 'SIMULATION',
    subject_type: 'ACCOUNT',
    subject_id: 4,
    trace: 'U59',
    occurred_at: now,
  })
  await assert.rejects(q("UPDATE audit_events SET operation='SIMULATION-2' WHERE id=?", [event]), {
    errno: 1644,
  })
  console.log('U02 U04 U59 · pemakaian tunggal, kedaluwarsa, pencabutan, nomor unik dan audit sesuai')

  // U26, U27, U30, U34. Rekam tugas dan antrean hanya di transaksi latihan.
  const message = await add('messages', {
    sender_id: 1,
    mode: 'BROADCAST',
    title: 'Latihan',
    body: 'Penerimaan PO',
    filter_snapshot: '{}',
    popup: 1,
    status: 'SENT',
    sent_at: now,
  })
  const deliver = () =>
    add('recipients', { message_id: message, account_id: 4, status: 'DELIVERED', delivered_at: now })
  const to = await deliver()
  await duplicate(deliver)
  const task = await add('tasks', {
    event_key: 'U27-1',
    kind: 'PO_REFUND',
    subject_type: 'REFUND',
    subject_id: refund,
    owner_id: 1,
    state: 'OPEN',
    anchor_at: now,
    generation: 1,
  })
  const reminder = (generation) =>
    add('reminders', {
      task_id: task,
      generation,
      step_code: 'D30',
      due_at: '2027-01-28 09:30:00.000',
      status: 'SCHEDULED',
    })
  await reminder(1)
  await duplicate(() => reminder(1))
  await q('UPDATE recipients SET read_at=?, dismissed_at=? WHERE id=?', [now, now, to])
  const remaining = () =>
    q(
      "SELECT r.generation FROM reminders r JOIN tasks t ON t.id=r.task_id AND t.generation=r.generation WHERE t.id=? AND t.state='OPEN'",
      [task],
    )
  assert.equal((await remaining()).length, 1)
  await q('UPDATE tasks SET generation=generation+1 WHERE id=?', [task])
  assert.equal((await remaining()).length, 0)
  await reminder(2)
  assert.equal((await remaining())[0].generation, 2)
  const request = () =>
    add('request_keys', {
      scope_key: 'LOCAL-1',
      operation: 'U30',
      request_key: 'ONCE',
      payload_digest: 'c'.repeat(64),
      state: 'DONE',
      expires_at: until,
    })
  await request()
  await duplicate(request)
  const enqueue = () =>
    add('outbox', {
      event_key: 'U30-1',
      topic: 'LOCAL_TEST',
      payload: '{}',
      status: 'PENDING',
      attempts: 0,
      next_at: now,
    })
  await enqueue()
  await duplicate(enqueue)
  console.log('U26 U27 U30 U34 · penerima, generasi pengingat dan pengulangan antrean sesuai')
}
