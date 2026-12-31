import assert from 'node:assert/strict'
import test from 'node:test'
import { notify } from '../src/domain.ts'
import { initial } from '../src/fixtures.ts'
import {
  awaiting,
  isBroadcast,
  lastMessages,
  readChat,
  removeChat,
  sendChat,
  thread,
  unreadChat,
  unreadChats,
} from '../src/messaging.ts'
import { messagesFor, permittedPage } from '../src/navigation.ts'

test('mitra membaca dan membalas percakapannya sendiri', () => {
  const s = initial(),
    [admin, head, leader] = s.accounts
  sendChat(s, admin, { to: 1, text: 'Mohon cek pesanan.' })
  assert.equal(unreadChat(s, head, 1), 1)
  assert.equal(messagesFor(s, leader).filter((m) => m.route === 'mail').length, 0)
  assert.throws(() => readChat(s, leader, 1), /tidak tersedia/)
  readChat(s, head, 1)
  assert.equal(unreadChat(s, head, 1), 0)
  assert.deepEqual(awaiting(s), [])
  sendChat(s, head, { to: 2, text: ' Siap, sudah dicek. ' })
  // Tujuan dari mitra diabaikan: pesannya selalu ke Admin Pusat.
  assert.deepEqual(s.messages[0].to, [0])
  assert.deepEqual(
    thread(s, 1).map((m) => m.text),
    ['Mohon cek pesanan.', 'Siap, sudah dicek.'],
  )
  assert.equal(thread(s, 2).length, 0)
  assert.deepEqual([awaiting(s), unreadChats(s, admin)], [[1], 1])
  assert.ok(messagesFor(s, admin).some((m) => m.sender === 1))
  readChat(s, admin, 1)
  assert.deepEqual([awaiting(s), unreadChats(s, admin)], [[1], 0])
  sendChat(s, admin, { to: 1, text: 'Terima kasih.' })
  assert.deepEqual(awaiting(s), [])
  assert.equal(lastMessages(s).get(1).text, 'Terima kasih.')
})
test('siaran terpisah dan tidak masuk percakapan', () => {
  const s = initial()
  notify(s, [1, 2], 'Libur', 'Kantor tutup besok.', 'mail')
  notify(s, [3], 'Satu penerima', 'Siaran', 'mail')
  s.messages[0].broadcast = true
  assert.ok(isBroadcast(s, s.messages[0]) && isBroadcast(s, s.messages[1]))
  assert.equal([1, 2, 3].flatMap((i) => thread(s, i)).length, 0)
})
test('supplier, pelanggan, akun nonaktif, dan pesan kosong ditolak', () => {
  const s = initial(),
    [admin, head] = s.accounts
  for (const id of [5, 6]) {
    assert.throws(() => sendChat(s, s.accounts[id], { text: 'Halo' }), /tidak tersedia/)
    assert.throws(() => sendChat(s, admin, { to: id, text: 'Halo' }), /tidak tersedia/)
    assert.equal(permittedPage(s.accounts[id], 'mail'), false)
  }
  assert.throws(() => sendChat(s, head, { text: '  ' }), /Tulis pesan/)
  assert.throws(() => sendChat(s, head, { text: 'a'.repeat(2001) }), /2.000/)
  head.active = false
  assert.throws(() => sendChat(s, admin, { to: 1, text: 'Halo' }), /tidak tersedia/)
})
test('lampiran pesanan hanya milik percakapan itu, dan pesan sendiri bisa dihapus', () => {
  const s = initial(),
    [admin, , , agent] = s.accounts,
    own = s.orders.find((o) => o.id === 1115),
    other = s.orders.find((o) => o.id === 1112)
  assert.equal(own.buyer, 3)
  sendChat(s, agent, { order: own.id })
  assert.equal(s.messages[0].order, own.id)
  assert.throws(() => sendChat(s, agent, { order: other.id }), /tidak bisa dilampirkan/)
  assert.throws(() => sendChat(s, admin, { to: 3, order: other.id }), /tidak bisa dilampirkan/)
  const id = s.messages[0].id
  assert.throws(() => removeChat(s, admin, id), /tidak bisa dihapus/)
  removeChat(s, agent, id)
  assert.equal(s.messages[0].order, undefined)
  assert.equal(unreadChats(s, admin), 0)
  assert.ok(s.audit.some((x) => x.action === 'Hapus pesan'))
})
