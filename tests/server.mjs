// Server uji browser: database baru, data contoh dari packages/core/test, dan pintu kendali di port + 1000.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { start } from '../apps/api/test/setup.mjs'
import { sandi } from './akun.mjs'
import { keadaan } from './audit/keadaan.mjs'

const port = Number(process.argv[2] ?? 5101)
const w = await start('web' + port, { PUBLIC_ORIGIN: process.env.E2E_ORIGIN ?? 'http://127.0.0.1:' + port }, { port, builtWeb: true })
const { change, forget } = w.load('server/store.js'),
  { storePassword, startSession } = w.load('server/access.js'),
  { hashPassword } = w.load('server/crypto.js')
const hash = await hashPassword(sandi),
  letters = fileURLToPath(new URL('../.ara-local/surat/', import.meta.url))
const tables = (await w.sql('SELECT table_name name FROM information_schema.tables WHERE table_schema=?', [w.database]))
  .map((x) => x.name)
  .filter((x) => !x.startsWith('_prisma') && x !== 'reflections')
let since = 0,
  ahead = 0
const clock = Date.now.bind(Date)
Date.now = () => clock() + ahead

/** Kembali ke data contoh. `at` menyetel jam server, supaya tanggal data contoh ikut bergeser. */
async function reset(at, state = 'contoh') {
  const used = []
  for (const name of tables) if ((await w.sql('SELECT 1 FROM `' + name + '` LIMIT 1')).length) used.push(name)
  await w.sql('SET FOREIGN_KEY_CHECKS=0')
  for (const name of used) await w.sql('TRUNCATE TABLE `' + name + '`')
  await w.sql('SET FOREIGN_KEY_CHECKS=1')
  await w.sql("INSERT INTO clock VALUES(1,0,0,'uji')")
  forget()
  ahead = at ? at - clock() : 0
  since = Date.now()
  await change((s) => void Object.assign(s, keadaan[state]()))
  await change(async (s, link) => {
    for (const a of s.accounts) await storePassword(link, a.id, hash)
  })
}
/** Sesi baru untuk satu akun, seperti baru saja masuk. */
async function enter(id) {
  const person = await change((s) => ({ ...s.accounts[id] }))
  let cookie
  await startSession({ cookie: (_, value) => (cookie = value) }, person)
  return cookie
}
/** Surat terakhir untuk satu alamat, dari berkas yang ditulis server saat SMTP kosong. */
function letter(to) {
  if (!existsSync(letters)) return null
  for (const name of readdirSync(letters).sort().reverse()) {
    if (Number(name.split('-')[0]) < since) break
    const mail = JSON.parse(readFileSync(letters + name, 'utf8'))
    if (mail.to === to) return mail
  }
  return null
}
createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x')
  try {
    const q = url.searchParams
    const answer = await {
      '/reset': () => reset(Number(q.get('pada')), q.get('keadaan') ?? undefined),
      '/masuk': () => enter(Number(q.get('akun'))),
      '/surat': () => letter(q.get('to')),
      '/jam': () => void (ahead = Number(q.get('pada')) - clock()),
      '/total': () =>
        change((s) => {
          const order = s.orders.find((o) => o.id === Number(q.get('nota')))
          order.paymentRecord.total = BigInt(q.get('nilai'))
        }),
    }[url.pathname]()
    response.end(JSON.stringify(answer ?? null))
  } catch (error) {
    console.error(error)
    response.statusCode = 500
    response.end(JSON.stringify(String(error?.message)))
  }
}).listen(port + 1000, '127.0.0.1')
