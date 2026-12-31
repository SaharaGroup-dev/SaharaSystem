import assert from 'node:assert/strict'
import test from 'node:test'
import { initial } from './fixtures.ts'
import { account, issueLink } from '../src/domain.ts'
import {
  acceptLink,
  askHelp,
  identify,
  passwordRule,
  startRecovery,
} from '../src/access.ts'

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

test('D29 sandi · minimal 15 karakter dan tidak mudah ditebak', () => {
  const x = account(99, 6, 'Dewi Lestari Kusuma')
  x.email = 'dewi.lestari@example.test'
  for (const bad of ['pendek', '12345678901234', 'aaaaaaaaaaaaaaaaaa', 'dewi.lestari@example.test', 'Dewi Lestari Kusuma'])
    assert.throws(() => passwordRule(bad, x), Error, bad)
  assert.equal(passwordRule(kalimat, x), kalimat)
})

test('D29 pemulihan · tautan sekali pakai mengganti sandi dan yang lama tidak berlaku', async () => {
  const s = initial(),
    x = s.accounts[3]
  startRecovery(s, x.username)
  const old = x.link.id
  startRecovery(s, x.email)
  const link = x.link.id
  assert.notEqual(old, link)
  assert.throws(() => acceptLink(s, old), /tidak berlaku/)
  const epoch = x.epoch
  assert.equal(acceptLink(s, link).id, 3)
  assert(x.epoch > epoch)
  assert.throws(() => acceptLink(s, link), /tidak berlaku/)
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
  assert.throws(() => acceptLink(s, x.link.id), /tidak berlaku/)
  startRecovery(s, x.email)
  assert.equal(x.link.kind, 'Aktivasi')
  acceptLink(s, x.link.id)
  assert.equal(x.verified, true)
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
