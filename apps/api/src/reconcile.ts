import { key, stock } from '@ara/core/domain'
import { trialBalance, ledger } from '@ara/core/journal'
import { mac } from './server/crypto'
import { closeDb, query, type Row } from './server/db'
import { auditText, orderState } from './server/projection'
import { read } from './server/store'

/** Cocokkan isi aplikasi dengan tabel 3.2, hitung ulang rantai audit, dan pastikan buku seimbang. */
async function main() {
  const issues: string[] = []
  const app = await read((s) => ({
    accounts: s.accounts.map((x) => ({ id: x.id + 1, email: x.email.toLowerCase() })),
    orders: s.orders.map((o) => ({ id: o.id, state: orderState(o), total: o.total })),
    stock: s.accounts.flatMap((x) => (x.role > 4 ? [] : s.goods.map((g) => ({ owner: x.id, product: g.id, good: stock(s, x.id, g.id), bad: s.bad[key(x.id, g.id)] ?? 0 })))),
    books: s.accounts.filter((x) => x.role <= 1).map((x) => {
      const { balanced } = trialBalance(ledger(s, x.id))
      return { name: x.name, balanced }
    }),
    audit: s.audit.length,
  }))
  const accounts = new Map((await query<Row[]>('SELECT id,email_norm FROM accounts')).map((x) => [Number(x.id), x.email_norm]))
  for (const x of app.accounts) if (x.email && accounts.get(x.id) !== x.email) issues.push('Akun ' + x.id)
  const orders = new Map((await query<Row[]>('SELECT id,state,CAST(total_due AS CHAR) total FROM orders')).map((x) => [Number(x.id), x]))
  for (const o of app.orders) {
    const x = orders.get(o.id)
    if (x?.state !== o.state || BigInt(String(x.total)) !== o.total) issues.push('Pesanan #' + o.id)
  }
  const moved = await query<Row[]>(
    `SELECT k.party_id-1 owner,b.product_id-1 product,b.good,b.quarantine bad,
       (SELECT COALESCE(SUM(delta_good),0) FROM stock_moves m WHERE m.balance_id=b.id) total
     FROM balances b JOIN stock_books k ON k.id=b.book_id`,
  )
  const balances = new Map(moved.map((x) => [x.owner + ':' + x.product, x]))
  for (const x of app.stock) {
    const row = balances.get(key(x.owner, x.product))
    if (!row && !x.good && !x.bad) continue
    if (Number(row?.good) !== x.good || Number(row?.bad) !== x.bad || Number(row?.total) !== x.good)
      issues.push('Stok akun ' + x.owner + ' produk ' + x.product)
  }
  for (const b of app.books) if (!b.balanced) issues.push('Buku ' + b.name)
  let previous = '',
    count = 0
  for (const x of await query<Row[]>('SELECT * FROM audit_events ORDER BY id')) {
    const plain = (v: unknown) => (v === null ? null : typeof v === 'string' && v.startsWith('"') ? (JSON.parse(v) as string) : String(v))
    const text = auditText({
      actor: x.actor_id === null ? null : Number(x.actor_id), action: String(x.operation), type: String(x.subject_type), subject: Number(x.subject_id),
      before: plain(x.before_json), after: plain(x.after_json), reason: x.reason === null ? null : String(x.reason), at: (x.occurred_at as Date).getTime(),
    })
    previous = mac(previous + text, 'audit', String(x.trace))
    if (previous !== x.chain) {
      issues.push('Rantai audit putus di baris ' + String(x.id))
      break
    }
    count++
  }
  if (count !== app.audit && !issues.length) issues.push(`Jumlah audit ${count}, seharusnya ${app.audit}`)
  console.log(issues.length ? 'Tidak cocok:\n' + issues.join('\n') : `Semua cocok: ${app.accounts.length} akun, ${app.orders.length} pesanan, ${count} jejak audit.`)
  process.exitCode = issues.length ? 1 : 0
}
void main()
  .catch((error: unknown) => {
    console.error((error as Error).message)
    process.exitCode = 1
  })
  .finally(() => closeDb())
