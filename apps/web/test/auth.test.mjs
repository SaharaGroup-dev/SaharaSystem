import assert from 'node:assert/strict'
import test from 'node:test'
import { initial } from '../src/fixtures.ts'
import { account, issueLink } from '../src/domain.ts'
import {
  acceptPassword,
  askHelp,
  checkSignIn,
  demoPassword,
  hashPassword,
  identify,
  passwordRule,
  startRecovery,
  verifyPassword,
} from '../src/auth.ts'

const at = 1_800_000_000_000
const kalimat = 'pasar pagi kota solo'

test('D29 login · email, username, dan nomor HP menunjuk akun yang sama', () => {
  const s = initial()
  for (const x of s.accounts.slice(0, 7)) {
    assert.equal(identify(s, ' ' + x.email.toUpperCase() + ' ')?.id, x.id)
    assert.equal(identify(s, x.phone)?.id, x.id)
    assert.equal(identify(s, '+62' + x.phone.slice(1))?.id, x.id)
    if (x.role < 6) assert.equal(identify(s, x.username.toUpperCase())?.id, x.id)
  }
  assert.equal(new Set(s.accounts.map((x) => x.username).filter(Boolean)).size, s.accounts.filter((x) => x.username).length)
  assert.equal(identify(s, ''), undefined)
  assert.equal(identify(s, 'tidak-ada'), undefined)
})

test('D29 login · identitas ganda tidak memilih salah satu akun', () => {
  const s = initial()
  s.accounts[4].phone = s.accounts[3].phone
  assert.equal(identify(s, s.accounts[3].phone), undefined)
})

test('D29 login · sandi diperiksa dan setiap kegagalan berbunyi sama', async () => {
  const s = initial(),
    x = s.accounts[2]
  assert.deepEqual(await checkSignIn(s, x.email, demoPassword, at), { id: 2 })
  const messages = []
  x.verified = true
  s.accounts[3].verified = false
  s.accounts[4].pendingRecovery = true
  for (const [who, pass] of [
    [x.email, 'salah-total'],
    ['tidak.ada@example.test', demoPassword],
    [s.accounts[3].email, demoPassword],
    [s.accounts[4].email, demoPassword],
  ])
    await checkSignIn(s, who, pass, at).then(
      () => assert.fail('Harus ditolak: ' + who),
      (e) => messages.push(e.message),
    )
  assert.equal(new Set(messages).size, 1)
})

test('D29 login · jeda setelah lima kegagalan berlaku untuk akun ada maupun tidak ada', async () => {
  const s = initial()
  for (const who of [s.accounts[2].email, 'tidak.ada@example.test']) {
    for (let i = 0; i < 5; i++) await assert.rejects(checkSignIn(s, who, 'salah-total', at))
    await assert.rejects(checkSignIn(s, who, demoPassword, at + 1000), /Terlalu banyak percobaan/)
  }
  assert.deepEqual(await checkSignIn(s, s.accounts[2].email, demoPassword, at + 61_000), { id: 2 })
  assert(!JSON.stringify(s.attempts).includes('tidak.ada'))
  // Keberhasilan mengembalikan hitungan ke nol.
  for (let i = 0; i < 4; i++) await assert.rejects(checkSignIn(s, s.accounts[2].email, 'x', at + 62_000))
  await checkSignIn(s, s.accounts[2].email, demoPassword, at + 62_000)
  await assert.rejects(checkSignIn(s, s.accounts[2].email, 'x', at + 62_000), /tidak cocok/)
})

test('D29 login · berganti email, username, dan nomor HP tidak menghindari jeda', async () => {
  const s = initial(),
    x = s.accounts[2]
  for (const who of [x.email, x.username, x.phone, '+62 ' + x.phone.slice(1), x.email.toUpperCase()])
    await assert.rejects(checkSignIn(s, who, 'salah-total', at))
  await assert.rejects(checkSignIn(s, x.username, demoPassword, at + 1000), /Terlalu banyak percobaan/)
})

test('D29 login · alasan penangguhan hanya terlihat setelah sandi benar', async () => {
  const s = initial(),
    x = s.accounts[3]
  x.restrictions = [{ rights: ['login'], from: '2000-01-01', until: '2999-12-31', reason: 'Tunggakan setoran' }]
  await assert.rejects(checkSignIn(s, x.email, 'salah-total', at), (e) => !e.message.includes('Tunggakan'))
  await assert.rejects(checkSignIn(s, x.email, demoPassword, at), /Tunggakan setoran/)
  x.restrictions = []
  x.active = false
  await assert.rejects(checkSignIn(s, x.email, 'salah-total', at), /tidak cocok/)
  await assert.rejects(checkSignIn(s, x.email, demoPassword, at), /tidak aktif/)
})

test('D29 sandi · minimal 15 karakter, tidak mudah ditebak, dan disimpan sebagai hash', async () => {
  const x = account(99, 6, 'Dewi Lestari Kusuma')
  x.email = 'dewi.lestari@example.test'
  for (const bad of ['pendek', '12345678901234', 'aaaaaaaaaaaaaaaaaa', 'dewi.lestari@example.test', 'Dewi Lestari Kusuma'])
    assert.throws(() => passwordRule(bad, x), Error, bad)
  assert.equal(passwordRule(kalimat, x), kalimat)
  const one = await hashPassword(kalimat),
    two = await hashPassword(kalimat)
  assert.notEqual(one, two)
  assert(!one.includes(kalimat))
  assert(await verifyPassword(kalimat, one))
  assert(!(await verifyPassword(kalimat + ' ', one)))
  assert(!(await verifyPassword(kalimat, '')))
})

test('D29 pemulihan · tautan sekali pakai mengganti sandi dan yang lama tidak berlaku', async () => {
  const s = initial(),
    x = s.accounts[3]
  startRecovery(s, x.username)
  const old = x.link.id
  startRecovery(s, x.email)
  const link = x.link.id
  assert.notEqual(old, link)
  await assert.rejects(acceptPassword(s, old, kalimat))
  await assert.rejects(acceptPassword(s, link, 'pendek'))
  await assert.rejects(acceptPassword(s, link, demoPassword), /berbeda/)
  assert.equal(x.link.id, link)
  const epoch = x.epoch
  assert.equal((await acceptPassword(s, link, kalimat)).id, 3)
  assert(x.epoch > epoch)
  await assert.rejects(acceptPassword(s, link, 'pasar malam kota solo'))
  await assert.rejects(checkSignIn(s, x.email, demoPassword, at))
  assert.deepEqual(await checkSignIn(s, x.email, kalimat, at), { id: 3 })
  assert(!JSON.stringify(s, (_, v) => (typeof v === 'bigint' ? String(v) : v)).includes(kalimat))
})

test('D29 pemulihan · akun tidak dikenal tidak mengubah apa pun dan aktivasi bisa diminta ulang', async () => {
  const s = initial(),
    before = s.seq
  startRecovery(s, 'tidak.ada@example.test')
  assert.equal(s.seq, before)
  s.accounts[2].active = false
  startRecovery(s, s.accounts[2].email)
  assert.equal(s.accounts[2].link, undefined)
  const x = s.accounts[3]
  x.verified = false
  issueLink(s, x, 'Aktivasi')
  x.link.deadline = Date.now() - 1
  await assert.rejects(acceptPassword(s, x.link.id, kalimat), /tidak berlaku/)
  startRecovery(s, x.email)
  assert.equal(x.link.kind, 'Aktivasi')
  await acceptPassword(s, x.link.id, kalimat)
  assert.deepEqual(await checkSignIn(s, x.email, kalimat, at), { id: 3 })
})

test('D29 pemulihan · bantuan Admin Pusat tidak membocorkan apakah akun ada', () => {
  const s = initial(),
    before = s.requests.length
  askHelp(s, 'tidak.ada@example.test', 'baru@example.test', 'catatan')
  assert.equal(s.requests.length, before)
  // Email tujuan yang sudah dipakai akun lain juga dijawab sama, tanpa membuat pengajuan.
  askHelp(s, s.accounts[3].phone, s.accounts[2].email, 'catatan')
  assert.equal(s.requests.length, before)
  askHelp(s, s.accounts[3].phone, 'baru@example.test', 'catatan')
  assert.equal(s.requests.length, before + 1)
  askHelp(s, s.accounts[3].phone, 'baru@example.test', 'catatan')
  assert.equal(s.requests.length, before + 1)
  assert.throws(() => askHelp(s, 'siapa pun', 'bukan-email', 'catatan'))
})
