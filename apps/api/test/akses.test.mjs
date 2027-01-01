import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { createHash, generateKeyPairSync, sign } from 'node:crypto'
import { createServer } from 'node:http'
import { createServer as createSocketServer } from 'node:net'
import test, { after, before } from 'node:test'
import { start } from './setup.mjs'

let w, fake, me, asked
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url')
before(async () => {
  w = await start('akses', { GOOGLE_CLIENT_ID: 'klien-uji', GOOGLE_CLIENT_SECRET: 'rahasia-uji' })
  fake = createServer((request, response) => {
    response.setHeader('Content-Type', 'application/json')
    if (request.url === '/kunci') return response.end(JSON.stringify({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1' }] }))
    let text = ''
    request.on('data', (x) => (text += x)).on('end', () => {
      const form = new URLSearchParams(text)
      if (createHash('sha256').update(form.get('code_verifier')).digest('base64url') !== asked.challenge) return response.writeHead(400).end('{}')
      const head = b64({ alg: me.alg ?? 'RS256', kid: 'k1' })
      const body = b64({
        iss: 'https://accounts.google.com', aud: 'klien-uji', exp: Date.now() / 1000 + 300, nonce: asked.nonce, email_verified: true, name: 'Orang Google', ...me,
      })
      response.end(JSON.stringify({ id_token: [head, body, sign('RSA-SHA256', Buffer.from(head + '.' + body), privateKey).toString('base64url')].join('.') }))
    })
  })
  await new Promise((done) => fake.listen(0, '127.0.0.1', done))
  const at = 'http://127.0.0.1:' + fake.address().port
  Object.assign(w.load('server/google.js').provider, { token: at + '/token', keys: at + '/kunci' })
})
after(async () => {
  fake?.close()
  await w?.stop()
})
async function google(b, person, { query = 'tujuan=/app/checkout', state } = {}) {
  me = person
  const go = await b.raw('/api/v1/auth/google?' + query)
  const url = new URL(go.headers.get('location'))
  asked = { nonce: url.searchParams.get('nonce'), challenge: url.searchParams.get('code_challenge') }
  const back = await b.raw(`/api/v1/auth/google/kembali?code=abc&state=${state ?? url.searchParams.get('state')}`)
  return back.headers.get('location')
}

test('Google · pelanggan baru dibuat, masuk, lalu kembali ke checkout', async () => {
  const b = w.browser()
  assert.equal(await google(b, { sub: 'g-1', email: 'baru@gmail.example' }), '/app/checkout')
  await b.load()
  assert.deepEqual([b.a.role, b.a.name], [6, 'Orang Google'])
  const again = w.browser()
  await google(again, { sub: 'g-1', email: 'ganti@gmail.example' })
  await again.load()
  assert.equal(again.id, b.id, 'akun dikenali dari sub, bukan email')
  assert.deepEqual(await again.call('auth/keamanan'), { sandi: false, diganti: null, google: true })
})
test('Google · bukti yang tidak sah ditolak', async () => {
  const good = { sub: 'g-9', email: 'x@gmail.example' }
  for (const [label, person, options] of [
    ['state', good, { state: 'palsu' }],
    ['kedaluwarsa', { ...good, exp: 1 }],
    ['nonce', { ...good, nonce: 'lain' }],
    ['aud', { ...good, aud: 'aplikasi-lain' }],
    ['iss', { ...good, iss: 'https://jahat.example' }],
    ['alg', { ...good, alg: 'none' }],
    ['email belum terverifikasi', { ...good, email_verified: false }],
  ]) {
    const b = w.browser()
    assert.equal(await google(b, person, options), '/login?google=gagal', label)
    await assert.rejects(b.load(), { status: 401 })
  }
  for (const next of ['//jahat.example', 'https://jahat.example', '/\\jahat.example'])
    assert.equal(await google(w.browser(), { sub: 'g-1', email: 'baru@gmail.example' }, { query: 'tujuan=' + encodeURIComponent(next) }), '/app')
})
test('Google · mitra ditolak, pelanggan bersandi harus masuk dulu', async () => {
  for (const x of ['admin', 'cabang', 'leader', 'agen', 'agenmandiri', 'supplier'])
    assert.equal(await google(w.browser(), { sub: 'm-' + x, email: x + '@example.com' }), '/login?google=mitra')
  const person = { sub: 'g-2', email: 'pelanggan@example.com' }
  assert.equal(await google(w.browser(), person), '/login?google=tautkan')
  const b = await w.browser().login('pelanggan')
  assert.equal(await google(b, person, { query: 'taut=1' }), '/app/security?google=tertaut')
  const fresh = w.browser()
  assert.equal(await google(fresh, person), '/app/checkout')
  await fresh.load()
  assert.equal(fresh.id, 6)
  const partner = await w.browser().login('agen')
  assert.equal(await google(partner, { sub: 'g-3', email: 'lain@gmail.example' }, { query: 'taut=1' }), '/login?google=gagal')
})
test('dua server dan dua belas pembeli berebut lima barang', async () => {
  const child = fork('test/server.mjs', { env: process.env, stdio: 'pipe' })
  const port = await new Promise((done, fail) => {
    child.once('message', done)
    child.once('exit', (code) => fail(new Error('Server kedua berhenti: ' + code)))
  })
  try {
    const branch = await w.browser().login('cabang')
    await branch.run('stock.out', { product: 0, reason: 'Hilang', qty: 35, note: 'Sisakan lima' })
    // Batas masuk berlaku per akun, jadi tidak masuk sekaligus.
    const seats = []
    for (let i = 0; i < 12; i++) seats.push(await w.browser(i % 2 ? undefined : 'http://127.0.0.1:' + port).login(i % 4 < 2 ? 'leader' : 'agen'))
    // Enam kursi berbagi satu keranjang, jadi "Keranjang kosong" berarti coba lagi, bukan kalah.
    const placed = [],
      refused = []
    await Promise.all(
      seats.map(async (b) => {
        for (let i = 0; i < 60; i++) {
          try {
            await b.run('cart.set', { items: [{ id: 0, qty: 1 }] })
            placed.push(await b.run('order.place', { ship: 'Ambil sendiri', fee: 0n, redirect: false, save: false }))
          } catch (e) {
            if (e.message === 'Keranjang kosong.') continue
            return void refused.push(e.message)
          }
        }
      }),
    )
    assert.equal(new Set(placed).size, 5, JSON.stringify(refused))
    assert.equal(refused.length, 12)
    for (const x of refused) assert.match(x, /stok/i)
    const [row] = await w.sql('SELECT b.good,b.held FROM balances b JOIN stock_books k ON k.id=b.book_id WHERE k.party_id=2 AND b.product_id=1')
    assert.deepEqual([row.good, row.held], [5, 5])
    assert.match(w.run('dist/reconcile.js'), /Semua cocok/)
  } finally {
    child.kill()
  }
})
test('tugas harian dijaga rahasia, surat gagal dicoba lagi', async () => {
  const b = w.browser()
  assert.equal((await b.raw('/api/v1/cron')).status, 404)
  assert.equal((await b.raw('/api/v1/cron', { headers: { Authorization: 'Bearer salah' } })).status, 404)
  assert.equal((await b.raw('/api/v1/cron', { headers: { Authorization: 'Bearer rahasia-cron' } })).status, 200)
})
test('D34 · email sungguhan dikirim lewat SMTP ke satu alamat, dan server email yang menolak dicoba lagi', async () => {
  const admin = await w.browser().login('admin'),
    letters = []
  let refuse = true
  const smtp = createSocketServer((socket) => {
    let text = '',
      reading = false,
      to = []
    const say = (line) => socket.write(line + '\r\n')
    say('220 uji')
    socket.on('error', () => {})
    socket.on('data', (chunk) => {
      text += chunk
      for (let end; (end = text.indexOf(reading ? '\r\n.\r\n' : '\r\n')) >= 0; ) {
        const part = text.slice(0, end)
        text = text.slice(end + (reading ? 5 : 2))
        if (reading) {
          letters.push({ to, body: part })
          ;[reading, to] = [false, []]
          say('250 ok')
        } else if (/^RCPT/i.test(part)) {
          if (refuse) say('450 nanti')
          else {
            to.push(part)
            say('250 ok')
          }
        } else if (/^DATA/i.test(part)) {
          reading = true
          say('354 lanjut')
        } else if (/^QUIT/i.test(part)) socket.end('221 selesai\r\n')
        else say('250 ok')
      }
    })
  })
  await new Promise((done) => smtp.listen(0, '127.0.0.1', done))
  const status = async (id) => (await w.sql('SELECT status,attempts,last_error FROM outbox WHERE id=?', [id]))[0]
  const until = async (test) => {
    for (let i = 0; i < 60 && !(await test()); i++) await new Promise((done) => setTimeout(done, 100))
    assert(await test())
  }
  process.env.SMTP_URL = 'smtp://127.0.0.1:' + smtp.address().port
  process.env.MAIL_FROM = 'ARASS & Co <toko@example.com>'
  try {
    await admin.run('account.link', { id: 2 })
    const [{ id }] = await w.sql('SELECT MAX(id) id FROM outbox')
    await until(async () => (await status(id)).last_error?.includes('450'))
    assert.equal((await status(id)).status, 'PENDING')
    refuse = false
    await w.sql("UPDATE outbox SET next_at='2000-01-01' WHERE id=?", [id])
    await w.browser().raw('/api/v1/cron', { headers: { Authorization: 'Bearer rahasia-cron' } })
    await until(async () => (await status(id)).status === 'SENT')
    const mine = letters.filter((x) => x.to.join().includes('leader@example.com'))
    assert.equal(mine.length, 1)
    assert.deepEqual(mine[0].to.map((x) => x.match(/<(.+?)>/)[1]), ['leader@example.com'])
    assert.match(mine[0].body, /^From: .*<toko@example\.com>/m)
    assert.match(mine[0].body, /^To: leader@example\.com/m)
  } finally {
    process.env.SMTP_URL = ''
    delete process.env.MAIL_FROM
    smtp.close()
  }
})
test('pesanan yang lewat 72 jam batal sendiri dan stoknya lepas', async () => {
  const buyer = await w.browser().login('pelanggan'),
    admin = await w.browser().login('admin')
  await buyer.run('cart.set', { items: [{ id: 1, qty: 3 }] })
  const id = await buyer.run('order.place', {
    ship: 'Kirim', fee: buyer.state.rate, redirect: false, save: false,
    to: { recipient: 'Budi', phone: '081234567890', address: 'Jl. Mawar 1', district: 'Laweyan', postcode: '57148' },
  })
  await admin.run('order.act', { id, action: 'Terbitkan invoice', data: {} })
  const real = Date.now
  Date.now = () => real() + 73 * 3600_000
  try {
    await admin.load()
  } finally {
    Date.now = real
  }
  assert.equal(admin.state.orders.find((o) => o.id === id).stage, 'Batal')
  const [row] = await w.sql('SELECT b.held FROM balances b JOIN stock_books k ON k.id=b.book_id WHERE k.party_id=1 AND b.product_id=2')
  assert.equal(row.held, 0)
})
test('produksi menolak database uji', async () => {
  const child = fork('test/server.mjs', { env: { ...process.env, APP_ENV: 'produksi' }, stdio: 'pipe' })
  try {
    const port = await new Promise((done) => child.once('message', done))
    const answer = await fetch(`http://127.0.0.1:${port}/api/v1/public/katalog`)
    assert.equal(answer.status, 503)
  } finally {
    child.kill()
  }
  await w.sql("UPDATE clock SET environment='produksi'")
  const second = fork('test/server.mjs', { env: { ...process.env, APP_ENV: 'produksi' }, stdio: 'pipe' })
  try {
    const port = await new Promise((done) => second.once('message', done))
    assert.equal((await fetch(`http://127.0.0.1:${port}/api/v1/public/katalog`)).status, 503)
  } finally {
    second.kill()
  }
})
