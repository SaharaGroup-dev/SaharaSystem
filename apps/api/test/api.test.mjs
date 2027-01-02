import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test, { after, before } from 'node:test'
import { available } from '@ara/core/domain'
import { ledger } from '@ara/core/journal'
import { start } from './setup.mjs'

const sharp = createRequire(import.meta.url)('sharp')
let w
const who = {}
before(async () => {
  w = await start('api')
  for (const name of ['admin', 'cabang', 'leader', 'agen', 'agenmandiri', 'supplier', 'pelanggan']) who[name] = await w.browser().login(name)
})
after(() => w?.stop())
const rejects = (work, status, text) =>
  assert.rejects(work, (e) => {
    assert.equal(e.status, status, e.message)
    if (text) assert.match(e.message, text)
    return true
  })
const to = { recipient: 'Budi', phone: '081234567890', address: 'Jl. Mawar 1', district: 'Laweyan', postcode: '57148' }
const photo = () => sharp({ create: { width: 40, height: 30, channels: 3, background: '#a33' } }).jpeg().withExif({ IFD0: { Copyright: 'RAHASIA' } }).toBuffer()
async function order(b, product = 0, qty = 1) {
  await b.run('cart.set', { items: [{ id: product, qty }] })
  return b.run('order.place', { ship: 'Kirim', fee: b.state.rate, redirect: false, save: false, to })
}

test('masuk · email, username, nomor HP, dan kegagalan yang sama bunyinya', async () => {
  for (const x of ['AGEN', 'agen@example.com', '0812 0000 0004', '+62 812-0000-0004']) assert.equal((await w.browser().login(x)).id, 3)
  await rejects(() => w.browser().login('agen', 'salah'), 401, /tidak cocok/)
  await rejects(() => w.browser().login('tidak-ada', 'salah'), 401, /tidak cocok/)
  const b = w.browser()
  assert.equal(b.jar.size, 0)
  await b.login('leader')
  const saved = [...b.jar][0]
  assert.equal(saved[0], 'ara')
  const [{ n }] = await w.sql('SELECT COUNT(*) n FROM sessions WHERE digest=?', [saved[1]])
  assert.equal(n, 0, 'token asli tidak ada di database')
  await b.call('auth/keluar', {})
  await rejects(() => b.call('data', {}), 401)
  b.jar.set(...saved)
  await rejects(() => b.call('data', {}), 401)
})
test('masuk · jeda setelah lima kegagalan, dan sandi lain tidak menolong', async () => {
  const b = w.browser()
  for (let i = 0; i < 5; i++) await rejects(() => b.login(i % 2 ? 'korban@contoh.co' : 'KORBAN@contoh.co', 'x'), 401)
  await rejects(() => b.login('korban@contoh.co', '123123'), 429, /Coba lagi dalam/)
})
test('permintaan dari situs lain atau tanpa penanda ditolak', async () => {
  const b = who.agen
  const send = (headers) => b.raw('/api/v1/perintah', { method: 'POST', body: '{"nama":"profile.hide","isi":{"hide":true}}', headers: { 'Content-Type': 'application/json', ...headers } })
  assert.equal((await send({ Origin: 'https://jahat.example' })).status, 403)
  assert.equal((await send({ 'X-ARA': '' })).status, 403)
  assert.equal((await send({})).status, 200)
  assert.equal((await b.raw('/api/v1/perintah', { method: 'POST', body: '{"rusak', headers: { 'Content-Type': 'application/json' } })).status, 400)
})
test('tanpa akun · katalog terbuka, sisanya tertutup', async () => {
  const guest = w.browser(),
    shop = await guest.call('public/katalog')
  assert.deepEqual(shop.goods.map((g) => [g.name, g.price, g.story.key]), [
    ['MATARA', 399000n, 'MATARA'], ['MAJES', 399000n, 'MAJES'], ['SEVRA', 399000n, 'SEVRA'],
    ['Serum', 299000n, 'SERUM'], ['Face and Body Soap', 299000n, 'SOAP'], ['Sunscreen', 299000n, 'SUNSCREEN'], ['Face Mist', 299000n, 'MIST'],
  ])
  assert.deepEqual(shop.goods.map((g) => g.brand), [...Array(3).fill('ARASS & Co'), ...Array(4).fill('XANARA')])
  assert(!JSON.stringify(shop, (_, v) => (typeof v === 'bigint' ? String(v) : v)).match(/279000|150000|prices|email|BANK/))
  await rejects(() => guest.call('data', {}), 401)
  await rejects(() => guest.call('perintah', { nama: 'cart.set', isi: {} }), 401)
  for (const path of ['segel/kunci', 'auth/keamanan', 'cron', 'tidak-ada']) assert((await guest.raw('/api/v1/' + path)).status >= 401)
  const page = await guest.raw('/api/health')
  assert.equal(page.status, 200)
  for (const h of ['content-security-policy', 'x-content-type-options', 'x-robots-tag']) assert(page.headers.get(h), h)
})
test('D34 · setiap alamat pribadi menolak tamu, dan alamat Admin menolak role lain', async () => {
  const guest = w.browser()
  const closed = [
    ['GET', 'surat'], ['POST', 'surat', { id: 1 }], ['GET', 'auth/keamanan'], ['POST', 'auth/ganti', { lama: 'x', sandi: 'SandiBaru12345' }],
    ['POST', 'auth/salin-tautan', { id: 3 }], ['POST', 'data', {}], ['POST', 'perintah', { nama: 'profile.hide', isi: { hide: true } }],
    ['GET', 'renungan/semua'], ['POST', 'renungan/semua', { id: 1, tampil: true }], ['POST', 'segel', { order: 1101, kind: 'invoice' }],
    ['POST', 'segel/periksa', { token: 'x' }], ['GET', 'segel/kunci'], ['POST', 'segel/kunci', { kid: 1, aksi: 'rotate' }],
    ['POST', 'segel/gambar', { dokumen: 'x', sidik: 'y' }],
  ]
  const ask = (b, method, path, body) =>
    b.raw('/api/v1/' + path, { method, ...(body && { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }) })
  for (const [method, path, body] of closed) assert.equal((await ask(guest, method, path, body)).status, 401, method + ' ' + path)
  assert.equal((await ask(guest, 'POST', 'berkas', {})).status, 401)
  assert.equal((await ask(guest, 'GET', 'cron')).status, 404)
  const central = closed.filter(([, path]) => ['surat', 'auth/salin-tautan', 'renungan/semua'].includes(path))
  for (const name of ['cabang', 'leader', 'agen', 'agenmandiri', 'supplier', 'pelanggan'])
    for (const [method, path, body] of central) {
      const { status } = await ask(who[name], method, path, body)
      assert(status >= 400 && status < 500, name + ' ' + method + ' ' + path + ' ' + status)
    }
})
test('D34 · berkas hanya terbuka untuk pengunggah dan pihak pada datanya', async () => {
  const path = await who.pelanggan.upload(await photo())
  assert.equal((await who.pelanggan.raw(path)).status, 200)
  for (const name of ['cabang', 'leader', 'agen', 'agenmandiri', 'supplier', 'admin']) assert.equal((await who[name].raw(path)).status, 404, name)
  assert((await w.browser().raw(path)).status >= 401)
  // Setelah menjadi bukti bayar, penjualnya boleh membuka. Pihak lain tetap tidak.
  const id = await order(who.pelanggan)
  await who.admin.refresh?.()
  await who.admin.run('order.act', { id, action: 'Terbitkan invoice', data: {} })
  await who.pelanggan.run('order.act', { id, action: 'Kirim bukti', data: { file: path, amount: '1000' } })
  assert.equal((await who.admin.raw(path)).status, 200)
  for (const name of ['cabang', 'leader', 'agen', 'agenmandiri', 'supplier']) assert.equal((await who[name].raw(path)).status, 404, name)
})
test('perintah · Admin saja, tanpa membocorkan galat dalam', async () => {
  for (const name of ['cabang', 'leader', 'agen', 'agenmandiri', 'supplier', 'pelanggan']) {
    await rejects(() => who[name].run('account.archive', { id: 3, archived: true, note: 'coba saja' }), 400, /ditolak|Hanya Admin/)
    await rejects(() => who[name].call('auth/salin-tautan', { id: 0 }), 400)
  }
  await rejects(() => who.agen.run('__proto__', {}), 400, /tidak dikenal/)
})
test('dua pembeli berebut barang terakhir, hanya satu yang berhasil', async () => {
  const { cabang, leader, agen } = who
  await cabang.load()
  const left = available(cabang.state, 1, 2)
  await cabang.run('stock.out', { product: 2, reason: 'Hilang', qty: left - 1, note: 'Sisakan satu' })
  const take = (b) => b.run('cart.set', { items: [{ id: 2, qty: 1 }] }).then(() => b.run('order.place', { ship: 'Ambil sendiri', fee: 0n, redirect: false, save: false }))
  const result = await Promise.allSettled([take(leader), take(agen)])
  assert.deepEqual(result.map((x) => x.status).sort(), ['fulfilled', 'rejected'], result.map((x) => x.reason?.message).join())
  const [row] = await w.sql('SELECT b.good,b.held FROM balances b JOIN stock_books k ON k.id=b.book_id WHERE k.party_id=2 AND b.product_id=3')
  assert.deepEqual([row.good, row.held], [1, 1])
})
test('permintaan yang terkirim dua kali hanya berlaku sekali', async () => {
  const b = who.agenmandiri
  await b.run('cart.set', { items: [{ id: 1, qty: 2 }] })
  const data = { ship: 'Kirim', fee: b.state.rate, redirect: false, save: false, to }
  const [one, two] = await Promise.all([b.run('order.place', data, 'kunci-sama-1'), b.run('order.place', data, 'kunci-sama-1')])
  assert.equal(one, two)
  await rejects(() => b.run('order.place', { ...data, save: true }, 'kunci-sama-1'), 409)
  assert.equal(b.state.orders.filter((o) => o.id === one).length, 1)
})
test('belanja sampai selesai lintas akun, dan bukunya seimbang', async () => {
  const { pelanggan: buyer, admin } = who
  const id = await order(buyer, 0, 2)
  await rejects(() => who.agen.run('order.act', { id, action: 'Batalkan', data: { reason: 'x' } }), 400)
  await admin.load()
  const at = (b) => b.state.orders.find((o) => o.id === id)
  assert.equal(at(admin).stage, 'Tinjau pesanan')
  await admin.run('order.act', { id, action: 'Terbitkan invoice', data: {} })
  await buyer.load()
  assert.equal(at(buyer).stage, 'Menunggu pembayaran')
  assert.match(at(buyer).bank, /BANK UJI · 0000000001/)
  const file = await buyer.upload(await photo())
  await buyer.run('order.act', { id, action: 'Kirim bukti', data: { file, amount: String(at(buyer).total) } })
  assert.equal((await admin.raw(file)).status, 200)
  assert.equal((await who.agen.raw(file)).status, 404)
  assert.equal((await w.browser().raw(file)).status, 401)
  await admin.run('order.act', { id, action: 'Verifikasi transfer', data: { amount: String(at(buyer).total), reference: 'TRX-1' } })
  assert.equal(at(admin).stage, 'Lunas')
  await admin.run('order.act', { id, action: 'Kirim barang', data: { courier: 'JNE', tracking: 'RESI1', file } })
  await buyer.run('order.act', { id, action: 'Terima barang', data: {} })
  assert.equal(at(buyer).stage, 'Selesai')
  await admin.load()
  for (const e of ledger(admin.state, 0)) assert.equal(e.legs.reduce((n, [, v]) => n + v, 0n), 0n, e.title)
  const [row] = await w.sql('SELECT state,total_due FROM orders WHERE id=?', [id])
  assert.deepEqual([row.state, BigInt(row.total_due)], ['COMPLETED', at(buyer).total])
  const events = await w.sql('SELECT next FROM order_events WHERE order_id=? ORDER BY id', [id])
  assert.deepEqual(events.map((x) => x.next), ['Tinjau pesanan', 'Menunggu pembayaran', 'Verifikasi', 'Lunas', 'Dikirim', 'Selesai'])

  const seal = await admin.call('segel', { order: id, kind: 'receipt' })
  assert.equal((await buyer.call('segel', { order: id, kind: 'receipt' })).token, seal.token)
  assert.equal((await admin.call('segel/periksa', { token: seal.token })).code, 'REGISTERED_OK')
  const fake = seal.token.slice(0, -4) + (seal.token.endsWith('AAAA') ? 'BBBB' : 'AAAA')
  await rejects(() => admin.call('segel/periksa', { token: fake }), 400)
  await rejects(() => who.agen.call('segel', { order: id, kind: 'receipt' }), 400)
  await rejects(() => who.agen.call('segel/periksa', { token: seal.token }), 400, /di luar akses/)
  await admin.call('segel/kunci', { kid: seal.kid, aksi: 'revoke' })
  await rejects(() => admin.call('segel/periksa', { token: seal.token }), 400, /ROOT_KEY_REVOKED/)
})
test('kasir · nota offline tercatat sekali dan stok ikut turun', async () => {
  const b = who.agenmandiri
  await who.admin.load()
  const s = who.cabang
  await s.load()
  const before = available(s.state, 1, 1),
    sale = { key: 'kasir-offline-000001', method: 'Tunai', cash: 400000n, total: 399000n, at: Date.now(), lines: [{ id: 1, qty: 1, price: 399000n }] }
  await s.run('shift.act', { mode: 'Buka shift', value: 100000n })
  const id = await s.run('pos.sell', sale)
  assert.equal(await s.run('pos.sell', sale), id)
  assert.equal(available(s.state, 1, 1), before - 1)
  await rejects(() => b.run('pos.sell', { ...sale, key: 'kasir-offline-000002' }), 400)
})
test('foto dibersihkan, berkas selain foto dan PDF ditolak', async () => {
  const path = await who.agen.upload(await photo()),
    answer = await who.agen.raw(path),
    data = Buffer.from(await answer.arrayBuffer())
  assert.equal(answer.headers.get('content-type'), 'image/webp')
  assert.match(answer.headers.get('content-security-policy'), /sandbox/)
  assert(!data.includes('RAHASIA'))
  await rejects(() => who.agen.upload(Buffer.from('<script>alert(1)</script>')), 400, /JPG/)
  await rejects(() => who.agen.upload(Buffer.alloc(4_100_000)), 413)
  await assert.rejects(() => w.browser().upload(Buffer.from('%PDF-1.4')))
})
test('calon mitra · jawaban sama, disetujui, membuat sandi, lalu masuk', async () => {
  const guest = w.browser(),
    fields = { name: 'Calon Mitra', phone: '081377770001', email: 'calon@toko.co.id', city: 'Solo', setuju: true }
  await rejects(() => guest.call('public/mitra', { ...fields, setuju: false }), 400)
  const first = await guest.call('public/mitra', fields),
    again = await guest.call('public/mitra', fields),
    taken = await guest.call('public/mitra', { ...fields, email: 'agen@example.com' })
  assert.deepEqual([first, again, taken], [{ ok: true }, { ok: true }, { ok: true }])
  const { admin } = who
  await admin.load()
  const mine = admin.state.requests.filter((r) => r.email === fields.email)
  assert.equal(mine.length, 1)
  await admin.run('request.approve', { id: mine[0].id, email: fields.email, affiliation: 'Independen', file: await admin.upload(await photo()) })
  const id = admin.state.accounts.find((x) => x.email === fields.email).id
  const { tautan } = await admin.call('auth/salin-tautan', { id }),
    token = tautan.split('#')[1],
    b = w.browser()
  assert.deepEqual(await b.call('auth/tautan', { token }), { name: 'Calon Mitra', first: true })
  await rejects(() => b.call('auth/sandi', { token, sandi: '123123' }), 400, /15 karakter/)
  await b.call('auth/sandi', { token, sandi: 'kebun mawar pagi hari' })
  await b.load()
  assert.equal(b.id, id)
  await rejects(() => w.browser().call('auth/sandi', { token, sandi: 'kebun mawar sore hari' }), 410)
  const other = await w.browser().login(fields.email, 'kebun mawar pagi hari')
  await b.call('auth/ganti', { lama: 'kebun mawar pagi hari', sandi: 'kebun melati sore hari' })
  await rejects(() => other.load(), 401)
  await b.load()
  const [saved] = await w.sql('SELECT password_hash h FROM accounts WHERE id=?', [id + 1])
  assert.match(saved.h, /^argon2id-v1:/)
})
test('pelanggan mendaftar dan lupa sandi tanpa membocorkan akun yang ada', async () => {
  const guest = w.browser(),
    fields = { name: 'Pembeli Baru', phone: '081366660001', email: 'pembeli@surat.id', setuju: true }
  const { tautan } = await guest.call('auth/daftar', fields)
  await guest.call('auth/sandi', { token: tautan.split('#')[1], sandi: 'langit biru cerah sekali' })
  await guest.load()
  assert.equal(guest.a.role, 6)
  assert.deepEqual(await w.browser().call('auth/daftar', fields), { ok: true })
  for (const identitas of [fields.email, 'tidak-ada@surat.id']) assert.deepEqual(await guest.call('auth/lupa', { identitas }), { ok: true })
  const letters = await w.sql("SELECT payload FROM outbox")
  assert(letters.length && letters.every((x) => !JSON.stringify(x.payload).includes('/reset')), 'isi surat harus tersegel')
})
test('D34 · daftar dengan data yang sudah dipakai: layar sama, pemilik email diberi tahu', async () => {
  // Surat ditahan supaya isinya bisa dibaca sebelum terkirim.
  const hold = () => w.sql("UPDATE outbox SET next_at=next_at+INTERVAL 1 DAY WHERE status='PENDING'")
  const guest = w.browser(),
    seen = async (path, data) => {
      const before = (await w.sql('SELECT COALESCE(MAX(id),0) n FROM outbox'))[0].n
      assert.deepEqual(await guest.call(path, { name: 'Orang Lain', phone: '081355550099', email: 'x@surat.id', setuju: true, ...data }), { ok: true })
      await hold()
      return w.sql('SELECT id FROM outbox WHERE id>?', [before])
    }
  assert.equal((await seen('auth/daftar', { email: 'agen@example.com' })).length, 1, 'email terdaftar mendapat surat')
  assert.equal((await seen('auth/daftar', { phone: '081200000004' })).length, 1, 'nomor HP terpakai mendapat surat')
  assert.equal((await seen('public/mitra', { city: 'Solo', email: 'pelanggan@example.com' })).length, 1, 'pelanggan yang ingin jadi mitra mendapat surat')
  for (let i = 0; i < 2; i++) await seen('auth/daftar', { email: 'agen@example.com' })
  await rejects(() => guest.call('auth/daftar', { name: 'A', phone: '081355550099', email: 'agen@example.com', setuju: true }), 429)
})
test('D34 · email gagal terlihat oleh Admin saja dan bisa dikirim ulang', async () => {
  const { admin } = who
  await admin.load()
  await admin.run('account.link', { id: 2 })
  const [{ id }] = await w.sql('SELECT MAX(id) id FROM outbox')
  const { seal } = w.load('server/crypto.js')
  const broken = (path) =>
    w.sql("UPDATE outbox SET status='FAILED',attempts=8,locked_until=NULL,payload=? WHERE id=?", [
      JSON.stringify({ surat: seal(JSON.stringify({ to: 'leader@example.com', subject: 'Atur ulang', text: 'Halo', action: { label: 'x', path } }), 'surat') }), id,
    ])
  await new Promise((done) => setTimeout(done, 400))
  await broken('/reset#' + 'a'.repeat(43))
  for (const name of ['cabang', 'agen', 'pelanggan']) {
    await rejects(() => who[name].call('surat'), 400, /Admin/)
    await rejects(() => who[name].call('surat', { id: Number(id) }), 400, /Admin/)
  }
  await rejects(() => w.browser().call('surat'), 401)
  const { gagal } = await admin.call('surat')
  assert.deepEqual(gagal.map((x) => [x.id, x.kepada]), [[Number(id), 'leader@example.com']])
  assert(!JSON.stringify(gagal).includes('/reset'), 'tautan rahasia tidak ikut keluar')
  assert.deepEqual(await admin.call('surat', { id: Number(id) }), { terkirim: true })
  const [old] = await w.sql('SELECT status FROM outbox WHERE id=?', [id])
  assert.equal(old.status, 'REPLACED')
  assert.equal((await w.sql('SELECT COUNT(*) n FROM outbox WHERE id>?', [id]))[0].n, 1, 'satu surat baru dengan tautan baru')
  await rejects(() => admin.call('surat', { id: Number(id) }), 404)
  assert.deepEqual((await admin.call('surat')).gagal, [])
})
test('D34 · biaya dan tagihan salah dibatalkan, tersimpan setelah server memuat ulang', async () => {
  const { admin } = who
  await admin.load()
  await admin.run('expense.add', { note: 'Listrik salah ketik', amount: 9_000_000n, from: 'Bank' })
  const x = admin.state.expenses[0]
  await rejects(() => admin.run('expense.void', { time: x.time, note: 'a' }), 400, /alasan/i)
  await rejects(() => who.cabang.run('expense.void', { time: x.time, note: 'bukan milik saya' }), 400)
  await admin.run('expense.void', { time: x.time, note: 'Salah ketik nominal' })
  await rejects(() => admin.run('expense.void', { time: x.time, note: 'Salah ketik nominal' }), 400, /sudah dibatalkan/)
  w.load('server/store.js').forget()
  await admin.login('admin')
  assert.equal(admin.state.expenses.find((e) => e.time === x.time).void.reason, 'Salah ketik nominal')
  assert.match(w.run('dist/reconcile.js'), /Semua cocok/)
})
test('akun yang diblokir langsung kehilangan sesinya', async () => {
  const b = await w.browser().login('agenmandiri')
  await who.admin.load()
  await who.admin.run('account.active', { ids: [4], active: false, note: 'Pemeriksaan data' })
  await rejects(() => b.load(), 401)
  await rejects(() => w.browser().login('agenmandiri'), 403, /tidak aktif/)
  await who.admin.run('account.active', { ids: [4], active: true, note: 'Sudah diperiksa' })
  await who.agenmandiri.login('agenmandiri')
})
test('nomor rekening tersegel, dan perubahan jejak audit ketahuan', async () => {
  for (const table of ['entities', 'audit_events']) {
    const text = JSON.stringify(await w.sql('SELECT * FROM ' + table))
    assert(!/00000000[1-9]\D/.test(text.replace(/08120000000\d|kasir-offline-\d+/g, '')), table)
  }
  assert.equal((await w.sql("SELECT number_enc n FROM bank_accounts")).every((x) => /^v1\./.test(x.n)), true)
  await assert.rejects(() => w.sql("UPDATE audit_events SET operation='x' WHERE id=1"), /Jurnal hanya menerima/)
  const report = w.run('dist/reconcile.js')
  assert.match(report, /Semua cocok/)
})
test('data hanya dikirim bila berubah', async () => {
  const b = who.leader
  await b.load()
  assert.deepEqual((await b.load()).isi, {})
  await b.run('profile.hide', { hide: true })
  const changed = await who.supplier.load()
  assert(!Object.keys(changed.isi).some((k) => k.startsWith('orders')))
})
test('server lain yang memakai database sama melihat perubahan yang sama', async () => {
  const store = w.load('server/store.js')
  await who.admin.load()
  const seq = who.admin.state.orders.length
  store.forget()
  await who.admin.load()
  assert.equal(who.admin.state.orders.length, seq)
  await who.admin.run('expense.add', { note: 'Listrik', amount: 50000n, from: 'Kas' })
  store.forget()
  await who.admin.load()
  assert.equal(who.admin.state.expenses[0].note, 'Listrik')
})
test('kutipan hanya tampil setelah disetujui Admin', async () => {
  const admin = await w.browser().login('admin'),
    agent = await w.browser().login('agen')
  const all = await admin.call('renungan/semua')
  assert(all.length >= 60)
  for (const x of all) assert(x.arab && x.teks && x.sumber && x.tautan.startsWith('https://'), x.rujukan)
  await assert.rejects(agent.call('renungan/semua'), /Hanya Admin/)
  await assert.rejects(agent.call('renungan/semua', { id: all[0].id, tampil: false }), /Hanya Admin/)
  await admin.call('renungan/semua', { id: all[0].id, tampil: false })
  const shown = await agent.call('renungan')
  assert.equal(shown.length, all.length - 1)
  assert(!shown.some((x) => x.rujukan === all[0].rujukan))
})
// Terakhir, karena kata sandi Admin berganti.
test('D34 · Admin yang kehilangan akses dipulihkan dari server', async () => {
  const old = who.admin
  await rejects(async () => { try { w.run('dist/pulihkan.js', ['agen@example.com']) } catch (e) { throw Object.assign(e, { status: 1 }) } }, 1, /dipakai akun lain/)
  const said = w.run('dist/pulihkan.js', ['admin.baru@example.com']),
    value = /reset#([\w-]{43})/.exec(said)[1]
  await rejects(() => old.load(), 401)
  const b = w.browser()
  await b.call('auth/sandi', { token: value, sandi: 'kebun teh pagi berkabut' })
  await b.load()
  assert.equal(b.id, 0)
  assert.equal(b.a.email, 'admin.baru@example.com')
  assert(b.state.audit.some((x) => x.action === 'Pulihkan akses Admin'))
  await rejects(() => w.browser().login('admin'), 401)
  await who.admin.login('admin', 'kebun teh pagi berkabut')
})
// Selalu paling akhir: isi database sesudah ini memang tidak lagi utuh.
test('database yang dikembalikan ke salinan lama tidak tercampur dengan ingatan server', async () => {
  const { admin } = who
  await admin.load()
  const before = admin.state.expenses.length
  const saved = await w.sql('SELECT kind,ref,pos,rev,data FROM entities'),
    [clock] = await w.sql('SELECT rev,pos FROM clock WHERE id=1')
  await admin.run('expense.add', { note: 'Sesudah cadangan', amount: 10000n, from: 'Kas' })
  await w.sql('DELETE FROM entities')
  for (const x of saved) await w.sql('INSERT INTO entities(kind,ref,pos,rev,data) VALUES(?,?,?,?,?)', Object.values(x))
  await w.sql('UPDATE clock SET rev=?,pos=? WHERE id=1', [clock.rev, clock.pos])
  await admin.load()
  assert.equal(admin.state.expenses.length, before)
  await admin.run('expense.add', { note: 'Sesudah pemulihan', amount: 10000n, from: 'Kas' })
  assert.deepEqual([admin.state.expenses.length, admin.state.expenses[0].note], [before + 1, 'Sesudah pemulihan'])
})
test('D36 · harga XANARA mengikuti role pembeli', async () => {
  const unit = { cabang: 209000n, leader: 239000n, agen: 254000n, agenmandiri: 269000n, pelanggan: 299000n }
  for (const [name, value] of Object.entries(unit)) {
    const b = who[name]
    await b.load()
    const before = structuredClone(b.a.cart)
    await b.run('cart.set', { items: [{ id: 3, qty: 1 }] })
    assert.equal(b.a.cart[3].price, value, name)
    await b.run('cart.set', { items: [{ id: 3, qty: before[3]?.qty ?? 0 }] })
  }
})
test('D36 · pembaruan database lama: lihat dulu, lalu simpan, dan boleh diulang', async () => {
  const { change } = w.load('server/store.js'),
    { renew } = w.load('server/showcase.js')
  // Database dari sebelum D36: tiga parfum tanpa brand, harganya sudah diubah Admin.
  const old = () =>
    change((s) => {
      s.goods.length = 3
      for (const g of s.goods) delete g.brand
      s.goods[0].prices = [410000n, 300000n, 320000n, 340000n, 360000n]
      s.company = 'ARASS & Co'
      s.contact = 'CS pilihan Admin, 0811 0000 0000'
      return structuredClone(s)
    }).catch((e) => e)
  const read = () => change((s) => structuredClone({ goods: s.goods, company: s.company, contact: s.contact, stock: s.stock, audit: s.audit.length }))
  const past = await old()
  assert(!(past instanceof Error), past.message)
  const first = await change((s) => renew(s, true)),
    after = await read()
  assert.equal(first.length, 3 + 4 + 1)
  assert.equal(after.goods.length, 7)
  assert.deepEqual(after.goods[0].prices, past.goods[0].prices, 'harga Admin tidak ditimpa')
  assert.equal(after.goods[0].brand, 'ARASS & Co')
  assert.equal(after.company, 'ARA Innovation')
  assert.equal(after.contact, past.contact, 'kontak yang diubah Admin dibiarkan')
  assert.deepEqual(await change((s) => renew(s, true)), [])
  assert.deepEqual(await read(), after, 'ulangan tidak mengubah apa pun')
})
