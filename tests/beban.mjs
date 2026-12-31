// Uji beban: 20 pembeli bersamaan dengan riwayat pesanan yang sudah menumpuk.
//   node tests/beban.mjs [detik] [jumlah riwayat]     k6 dicari di K6 atau .ara-local
import { spawn } from 'node:child_process'
import { globSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { start } from '../apps/api/test/setup.mjs'

const [seconds = 30, history = 1000] = process.argv.slice(2).map(Number),
  people = 20,
  root = fileURLToPath(new URL('../', import.meta.url)),
  k6 = process.env.K6 || globSync(root + '.ara-local/k6-*/k6.exe')[0] || 'k6',
  w = await start('beban')
const { change } = w.load('server/store.js'),
  { startSession } = w.load('server/access.js'),
  { execute } = await import('../packages/core/dist/commands.js'),
  { shippingRate } = await import('../packages/core/dist/domain.js')
let failed = 1
try {
  const cookies = []
  let first = 0
  await change((s) => {
    first = s.accounts.length
    const model = s.accounts.find((a) => a.role === 6)
    for (let i = 0; i < people; i++)
      s.accounts.push({ ...structuredClone(model), id: first + i, name: 'Pembeli ' + i, username: undefined, email: `beban${i}@example.invalid`, phone: '62812000' + (10000 + i) })
    for (const g of s.goods) s.stock['0:' + g.id] = 1_000_000
  })
  const order = {
    ship: 'Kirim',
    redirect: false,
    save: false,
    fee: 0n,
    to: { recipient: 'Pembeli', phone: '081200000001', address: 'Jl. Uji 1', district: 'Laweyan', postcode: '57141' },
  }
  await change((s) => void (order.fee = shippingRate(s, undefined) ?? 0n))
  for (let done = 0; done < history; done += 100)
    await change((s) => {
      for (let i = 0; i < 100; i++) {
        const who = first + (i % people)
        execute(s, who, 'cart.set', { items: [{ id: i % 3, qty: 1 }] })
        execute(s, who, 'order.place', order)
      }
    })
  for (let i = 0; i < people; i++) {
    const person = await change((s) => ({ ...s.accounts[first + i] }))
    await startSession({ cookie: (name, value) => cookies.push(name + '=' + value) }, person)
  }
  const before = (await w.sql('SELECT COUNT(*) n FROM orders'))[0].n
  failed = await new Promise((done) =>
    spawn(k6, ['run', '--quiet', '--no-usage-report', root + 'tests/beban.k6.js'], {
      stdio: 'inherit',
      env: { ...process.env, BASE: w.base, COOKIES: JSON.stringify(cookies), SECONDS: String(seconds), ONGKIR: String(order.fee), TUJUAN: JSON.stringify(order.to) },
    }).on('close', done),
  )
  const after = (await w.sql('SELECT COUNT(*) n FROM orders'))[0].n,
    twice = await w.sql('SELECT number FROM orders GROUP BY number HAVING COUNT(*)>1')
  console.log(`Pesanan ${before} → ${after}. Nomor ganda: ${twice.length}. Memori: ${Math.round(process.memoryUsage().rss / 1e6)} MB`)
} finally {
  await w.stop()
}
process.exit(failed ? 1 : 0)
