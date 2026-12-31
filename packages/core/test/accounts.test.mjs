import assert from 'node:assert/strict'
import test from 'node:test'
import { importMembers, lockedStatus, memberIssues, resendLinks, setActive, sheetPhone, standing } from '../src/accounts.ts'
import { takeLink } from '../src/domain.ts'
import { initial } from './fixtures.ts'

const setup = () => {
  const s = initial()
  const leader = s.accounts.find((x) => x.role === 2 && x.active)
  const agent = s.accounts.find((x) => x.role === 3 && x.active)
  return { s, admin: s.accounts[0], leader, agent }
}
const row = (n, kind = 'Independen', up = '') => [
  'Mitra Uji ' + n,
  '0899000' + String(n).padStart(4, '0'),
  'uji' + n + '@contoh.test',
  kind,
  up,
  'Jl. Uji ' + n + ', Solo',
]

test('Nomor dari Excel dibaca sama walau angka nol di depannya hilang', () => {
  for (const text of ['081234567890', '81234567890', '6281234567890', '+62 812-3456-7890'])
    assert.equal(sheetPhone(text), '6281234567890')
})

test('Impor membuat akun nonaktivasi di bawah pengundang dan menaikkan agen menjadi Leader', () => {
  const { s, admin, agent } = setup()
  const before = s.accounts.length
  // Baris kedua diundang baris ketiga, jadi urutan baris tidak boleh berpengaruh.
  const rows = [row(1), row(2, 'Terafiliasi', '08990000003'), row(3, 'Terafiliasi', agent.phone)]
  assert.deepEqual(memberIssues(s, rows), [[], [], []])
  const ids = importMembers(s, admin, rows, 'mitra.xlsx')
  assert.equal(s.accounts.length, before + 3)
  assert.ok(ids.every((id) => s.accounts[id].id === id && standing(s.accounts[id]) === 'Belum aktivasi'))
  const by = (n) => s.accounts.find((x) => x.name === 'Mitra Uji ' + n)
  assert.equal(by(1).role, 4)
  assert.equal(by(1).branch, '')
  assert.equal(by(3).inviter, agent.id)
  assert.equal(by(3).branch, agent.branch)
  assert.equal(by(2).inviter, by(3).id)
  assert.equal(s.accounts[agent.id].role, 2)
  assert.equal(by(3).role, 2)
  assert.equal(new Set(s.accounts.map((x) => x.username).filter(Boolean)).size, s.accounts.filter((x) => x.username).length)
  assert.equal(s.audit.filter((x) => x.action === 'Impor mitra').length, 1)
  takeLink(by(1), by(1).link.id)
  assert.equal(standing(by(1)), 'Aktif')
  assert.equal(resendLinks(s, admin, ids), 2)
})

test('Impor menolak baris salah dan tidak membuat sebagian akun', () => {
  const { s, admin, agent } = setup()
  const head = s.accounts.find((x) => x.role === 1)
  const check = (rows, at, text) => assert.match(memberIssues(s, rows)[at].join('. '), text)
  check([['', '', '', '', '', '']], 0, /Nama.*WhatsApp.*Email.*Jenis.*Alamat/)
  check([row(1), row(1)], 1, /baris 2.*baris 2/)
  check([row(1).with(1, agent.phone)], 0, /sudah dipakai/)
  check([row(1).with(2, agent.email)], 0, /Email sudah dipakai/)
  check([row(1).with(2, 'bukan-email')], 0, /email/i)
  assert.deepEqual(memberIssues(s, [row(1).with(2, 'orang@gmail.com')])[0], [])
  check([row(1, 'Independen', agent.phone)], 0, /tidak memakai/)
  check([row(1, 'Terafiliasi')], 0, /pengundang kosong/)
  check([row(1, 'Terafiliasi', head.phone)], 0, /Leader atau Agen/)
  check([row(1, 'Terafiliasi', '0899999999')], 0, /tidak ditemukan/)
  check([row(1), row(2, 'Terafiliasi', row(1)[1])], 1, /bukan Terafiliasi/)
  check([row(1, 'Terafiliasi', row(2)[1]), row(2, 'Terafiliasi', row(1)[1])], 0, /Rantai/)
  const before = s.accounts.length
  assert.throws(() => importMembers(s, admin, [row(1), row(1)], 'x'), /Data berubah/)
  assert.throws(() => importMembers(s, head, [row(1)], 'x'), /Admin Pusat/)
  assert.equal(s.accounts.length, before)
})

test('Sakelar akun wajib beralasan, mengakhiri sesi, dan tidak menyentuh akun terkunci', () => {
  const { s, admin, agent } = setup()
  const epoch = agent.epoch
  assert.throws(() => setActive(s, admin, agent.id, false, 'ya'), /alasan/)
  assert.throws(() => setActive(s, agent, agent.id, false, 'Permintaan pemilik'), /Admin Pusat/)
  assert.throws(() => setActive(s, admin, 0, false, 'Permintaan pemilik'), /selalu aktif/)
  setActive(s, admin, agent.id, false, 'Permintaan pemilik')
  assert.equal(agent.active, false)
  assert.equal(agent.epoch, epoch + 1)
  assert.equal(s.audit[0].reason, 'Permintaan pemilik')
  assert.throws(() => setActive(s, admin, agent.id, false, 'Permintaan pemilik'), /sudah berubah/)
  setActive(s, admin, agent.id, true, 'Masalah selesai')
  assert.equal(agent.active, true)
  agent.active = false
  agent.archived = true
  assert.match(lockedStatus(s, agent), /arsip/)
})

test('Satu cabang tidak boleh punya dua kepala cabang aktif', () => {
  const { s, admin } = setup()
  const [one, two] = s.accounts.filter((x) => x.role === 1)
  two.branch = one.branch
  two.active = false
  assert.throws(() => setActive(s, admin, two.id, true, 'Kembali bergabung'), /sudah punya/)
})
