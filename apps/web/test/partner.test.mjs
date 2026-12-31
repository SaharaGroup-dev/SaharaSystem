import assert from 'node:assert/strict'
import test from 'node:test'
import { acceptPassword, applyPartner, checkSignIn, inviters } from '../src/auth.ts'
import { activate } from '../src/domain.ts'
import { initial } from '../src/fixtures.ts'

const calon = { name: 'Calon Web', phone: '0812 7777 8888', email: 'Calon@Example.test', city: 'Solo' }
const cari = (s, id) => s.requests.find((r) => r.id === id)

test('D32 · calon mitra dari web utama masuk antrean Admin tanpa membuat akun', () => {
  const s = initial(),
    total = s.accounts.length
  const r = cari(s, applyPartner(s, calon))
  assert.equal(s.accounts.length, total)
  assert.deepEqual(
    [r.kind, r.status, r.phone, r.email, r.leader, r.web],
    ['Pengajuan mitra', 'Menunggu', '6281277778888', 'calon@example.test', -1, { city: 'Solo', referral: '' }],
  )
  const pesan = s.messages.find((m) => m.route === 'application/' + r.id)
  assert.deepEqual(pesan.to, [0])
})

test('D32 · data yang salah, akun yang sudah ada, dan pendaftaran ganda ditolak', () => {
  const s = initial(),
    lama = s.accounts[3]
  assert.throws(() => applyPartner(s, { ...calon, name: ' ' }), /nama dan kota/)
  assert.throws(() => applyPartner(s, { ...calon, phone: '123' }), /nomor HP/)
  assert.throws(() => applyPartner(s, { ...calon, referral: '12' }), /pengundang/)
  assert.throws(() => applyPartner(s, { ...calon, email: 'asli@gmail.com' }), /simulasi/)
  assert.throws(() => applyPartner(s, { ...calon, email: lama.email }), /tidak dapat dipakai/)
  assert.throws(() => applyPartner(s, { ...calon, phone: lama.phone }), /tidak dapat dipakai/)
  applyPartner(s, calon)
  assert.throws(() => applyPartner(s, { ...calon, email: 'lain@example.test' }), /tidak dapat dipakai/)
  assert.throws(() => applyPartner(s, { ...calon, phone: '081277779999' }), /tidak dapat dipakai/)
})

test('D32 · nomor pengundang hanya cocok dengan Leader atau Agen Terafiliasi yang aktif', () => {
  const s = initial(),
    mentor = inviters(s)[0]
  assert.equal(cari(s, applyPartner(s, { ...calon, referral: mentor.phone })).leader, mentor.id)
  const supplier = s.accounts.find((x) => x.role === 5)
  const beda = { ...calon, phone: '081277770001', email: 'dua@example.test' }
  assert.equal(cari(s, applyPartner(s, { ...beda, referral: supplier.phone })).leader, -1)
  mentor.active = false
  const lain = { ...calon, phone: '081277770002', email: 'tiga@example.test' }
  assert.equal(cari(s, applyPartner(s, { ...lain, referral: mentor.phone })).leader, -1)
})

test('D32 · tanpa pengundang tidak bisa menjadi mitra terafiliasi, tetapi bisa independen', async () => {
  const s = initial(),
    r = cari(s, applyPartner(s, calon))
  assert.throws(() => activate(s, s.accounts[0], r, r.email, false, 'bukti'), /penanggung jawab/)
  assert.throws(() => activate(s, s.accounts[1], r, r.email, true, 'bukti'), /ditolak/)
  const baru = activate(s, s.accounts[0], r, r.email, true, 'bukti')
  assert.deepEqual([baru.role, baru.inviter, baru.verified], [4, undefined, false])
  await assert.rejects(checkSignIn(s, r.email, 'kebun mawar pagi hari'))
  await acceptPassword(s, baru.link.id, 'kebun mawar pagi hari')
  assert.deepEqual(await checkSignIn(s, r.email, 'kebun mawar pagi hari'), { id: baru.id })
})
