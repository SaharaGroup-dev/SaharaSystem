import assert from 'node:assert/strict'
import test from 'node:test'
import { initial } from './fixtures.ts'
import { commands, execute } from '../src/commands.ts'
import { encode } from '../src/codec.ts'
import { day } from '../src/domain.ts'

/**
 * Siapa yang boleh memakai setiap perintah, ditulis terpisah dari kodenya. Perintah baru tanpa baris di sini
 * membuat uji gagal, jadi hak aksesnya selalu diputuskan dengan sadar.
 * 0 Admin, 1 Kepala Cabang, 2 Leader, 3 Agen Terafiliasi, 4 Agen Independen, 5 Supplier, 6 Pelanggan.
 */
const semua = [0, 1, 2, 3, 4, 5, 6],
  kasir = [0, 1, 2, 3, 4],
  pembeli = [1, 2, 3, 4, 6],
  pusat = [0]
const nota = 'offline-0000-0000-0001'
const izin = {
  'account.active': [pusat, { ids: [3], active: false, note: 'alasan panjang' }],
  'account.resend': [pusat, { ids: [3] }],
  'account.import': [pusat, { rows: [['A', 'B', 'C', 'D', 'E', 'F']], file: 'x.xlsx' }],
  'account.archive': [pusat, { id: 3, archived: true, note: 'alasan panjang' }],
  'account.monitor': [pusat, { id: 3, leader: 0, note: 'alasan panjang' }],
  'account.remind': [[0, 1, 2], { id: 3 }],
  'account.link': [pusat, { id: 3 }],
  'account.restrict': [pusat, { id: 3, reason: 'x', from: '2027-01-01', until: '2027-02-01', rights: ['login'] }],
  'account.unrestrict': [pusat, { id: 3, restriction: 1 }],
  'account.placement': [pusat, { id: 3, epoch: 0, role: 3, title: 'x', impact: 'x', reason: 'x' }],
  'branch.create': [pusat, { branch: 'Kota Baru', name: 'A', phone: '081299990000', email: 'a@b.co', address: 'Jl. A' }],
  'branch.toggle': [pusat, { id: 1, active: false, note: 'alasan' }],
  'branch.appoint': [pusat, { former: 1, head: 2, note: 'alasan' }],
  'profile.save': [semua, { name: 'Nama Baru', phone: '081277770000', address: 'Jl. B' }],
  'profile.hide': [semua, { hide: true }],
  'profile.bank': [[0, 1, 2, 3, 4, 5], { name: 'BCA', number: '1234567890', owner: 'A', reason: 'ganti bank' }],
  'profile.recovery': [semua, { email: 'baru@toko.co.id', note: 'email lama hilang' }],
  'qris.save': [kasir, { raw: 'bukan qris' }],
  'qris.active': [kasir, { active: false }],
  'settings.save': [pusat, { name: 'X', contact: '', evidence: true, tariff: 'Tarif tetap', rate: 1n, payHours: 72 }],
  'settings.zone.remove': [pusat, { zone: 'Solo' }],
  // Agen Independen tidak mengundang, tetapi boleh meminta bergabung ke cabang.
  'request.create': [[0, 1, 2, 3], { kind: 'Pengajuan mitra', name: 'Calon', phone: '081266660000' }],
  'request.approve': [pusat, { id: 200 }],
  'request.reject': [pusat, { id: 200, note: 'x' }],
  'cart.set': [pembeli, { items: [{ id: 0, qty: 1 }] }],
  'cart.merge': [[6], { items: [{ id: 0, qty: 1 }] }],
  'order.place': [pembeli, { ship: 'Ambil sendiri', fee: 0n, redirect: false, save: false }],
  // Pesanan #1104 milik Pelanggan 6 dan dijual Admin.
  'order.act': [[0, 6], { id: 1104, action: 'Batalkan', data: { reason: 'berubah pikiran' } }],
  'order.reorder': [[6], { id: 1102 }],
  'order.bank': [[6], { id: 1117 }],
  'order.qr': [[0, 6], { id: 1117 }],
  'order.qr.cancel': [[0, 6], { id: 1117 }],
  'order.voucher': [pusat, { id: 1117, amount: 1000n, revision: 1 }],
  'document.share': [[0, 6], { order: 1102, revision: 1, kind: 'invoice', renew: false }],
  'pack.offer': [[0, 1], { title: 'Paket', to: [3], items: [{ id: 0, qty: 1 }] }],
  // Membuka paket milik orang lain tidak berbuat apa-apa dan tidak memberi tahu isinya.
  'pack.view': [semua, { id: 1 }],
  'pack.answer': [[3], { id: 1, accept: false }],
  'pos.till': [kasir, { id: 0, qty: 1 }],
  'pos.label': [kasir, { label: 'Meja 1' }],
  'pos.clear': [kasir, {}],
  'pos.hold': [kasir, {}],
  'pos.take': [kasir, { id: 1, mode: 'cancel' }],
  'pos.sell': [kasir, { key: nota, method: 'Tunai', cash: 399000n, total: 399000n, at: Date.now(), lines: [{ id: 0, qty: 1, price: 399000n }] }],
  'pos.drop': [kasir, { key: nota, total: 1n, at: Date.now(), note: 'salah hitung' }],
  'pos.reopen': [[], { id: 1102, mode: 'cart' }],
  'pos.return': [[], { id: 1102, items: [{ index: 0, qty: 1, damaged: false }], reason: 'rusak', resolution: 'Refund' }],
  'pos.void': [[], { id: 1102, reason: 'salah input' }],
  'shift.act': [kasir, { mode: 'Buka shift', value: 0n }],
  'stock.in': [kasir, { product: 0, origin: 'Saldo awal', qty: 1, cost: 1n, note: 'barang lama' }],
  'stock.out': [kasir, { product: 0, reason: 'Rusak', qty: 1, note: 'pecah' }],
  'stock.release': [kasir, { product: 0, qty: 1, sellable: true, note: 'diperiksa' }],
  'stock.count': [kasir, { lines: [{ product: 0, expected: 48, actual: 48 }] }],
  'product.save': [pusat, { sku: 'Z', name: 'Z', unit: 'pcs', active: true, limit: 1, prices: [5n, 4n, 3n, 2n, 1n] }],
  'product.import': [[0, 5], { rows: [['Z-1', 'Z', 'pcs', '1000', '900', '900', '900', '900']] }],
  'promo.create': [pusat, { code: 'A', role: 4, pct: 10, min: 0n, cap: 0n, quota: 1, start: '2027-01-01', end: '2027-02-01' }],
  'promo.stop': [pusat, { code: 'HEMAT10' }],
  'expense.add': [kasir, { note: 'Listrik', amount: 1000n, from: 'Kas' }],
  'expense.void': [kasir, { time: 1, note: 'salah ketik' }],
  'book.close': [[0, 1], { month: '2020-01' }],
  'book.opening': [[0, 1], { cash: 1n, bank: 1n }],
  'supplier.create': [pusat, { name: 'A', email: 'a@b.co', address: 'x', bank: 'x' }],
  'supplier.phone': [pusat, { id: 5 }],
  'supply.save': [[5], { sku: 'S-9', name: 'S', unit: 'botol', price: 1000n }],
  'supply.price': [[5], { id: 0, price: 1000n }],
  'offer.create': [[5], { item: 0, qty: 1 }],
  'offer.accept': [pusat, { id: 1 }],
  'offer.reject': [pusat, { id: 1 }],
  'po.create': [pusat, { lines: [{ item: 0, qty: 1 }] }],
  'po.receive': [pusat, { id: 1, lines: [{ item: 1, good: 1, bad: 0 }], freight: 0n, reference: 'SJ-1' }],
  'po.bill': [pusat, { id: 1, number: 'x', date: day(), amount: 1n }],
  'po.bill.void': [pusat, { id: 1, number: 'x', note: 'alasan panjang' }],
  'po.pay': [pusat, { id: 1, amount: 0n, date: day(), reference: 'x' }],
  'po.revise': [pusat, { id: 1, item: 1, qty: 20, price: 1000n, note: 'x' }],
  'po.finish': [pusat, { id: 1, act: 'Tutup sisa', note: 'x' }],
  'po.review': [pusat, { id: 1, reason: 'x', note: 'x' }],
  'po.letter': [pusat, { id: 1, version: 1 }],
  'chat.read': [[0, 3], { partner: 3 }],
  // Mitra selalu menulis ke Admin Pusat, jadi penerima yang diisi sendiri tidak dipakai.
  'chat.send': [kasir, { to: 3, text: 'halo' }],
  'chat.remove': [[], { id: 1 }],
  'chat.broadcast': [pusat, { to: [3], title: 'x', text: 'x', popup: false }],
  'message.read': [[3], { id: 1 }],
  'message.dismiss': [semua, { id: 1 }],
}
/** Penolakan karena data contoh, bukan karena akses. Role yang berhak boleh berhenti di sini. */
const bukanAkses = /keranjang|Keranjang|mencukupi|Nominal|Unggah|terlebih dahulu|QR|tidak tersedia\.$|tidak ditemukan|sudah|berubah|stok|Stok|Isi |Periksa |Tidak ada|belum|Pilih|template|Unduh|kolom/

test('D34 · setiap perintah punya aturan akses yang tertulis', () => {
  assert.deepEqual(Object.keys(izin).sort(), Object.keys(commands).sort())
})

test('D34 · 82 perintah dicoba ketujuh role: yang tidak berhak ditolak tanpa mengubah data', () => {
  const lubang = []
  for (const [name, [roles, input]] of Object.entries(izin))
    for (const actor of semua) {
      const s = initial(),
        before = encode(s)
      let galat
      try {
        execute(s, actor, name, input)
      } catch (e) {
        galat = e
      }
      if (galat && galat.name !== 'Error') lubang.push(name + ' oleh ' + actor + ' rusak: ' + galat)
      if (roles.includes(actor)) {
        if (galat && !bukanAkses.test(galat.message)) lubang.push(name + ' oleh ' + actor + ' harusnya boleh: ' + galat.message)
      } else {
        if (!galat) lubang.push(name + ' oleh ' + actor + ' LOLOS')
        // Perintah yang ditolak boleh mengubah salinan di memori, tetapi server hanya menyimpan bila tidak ada galat.
        else if (encode(s) !== before) lubang.push(name + ' oleh ' + actor + ' mengubah data')
      }
    }
  assert.deepEqual(lubang, [])
})

test('D34 · pembatasan akun berlaku untuk semua perintah pada bagiannya', () => {
  const bagian = {
    pos: ['pos.till', 'pos.label', 'pos.clear', 'pos.hold', 'pos.take', 'pos.sell', 'pos.drop', 'shift.act'],
    orders: ['cart.set', 'order.place', 'order.act', 'order.qr', 'order.qr.cancel', 'order.reorder'],
    invite: ['request.create'],
    team: ['pack.offer', 'account.remind'],
  }
  const milik = { 'order.act': 1112, 'order.qr': 1112, 'order.qr.cancel': 1112, 'order.reorder': 1112 }
  const lubang = []
  for (const [right, names] of Object.entries(bagian))
    for (const name of names) {
      const s = initial(),
        actor = right === 'orders' ? 4 : 1,
        input = { ...izin[name][1], ...(milik[name] ? { id: milik[name] } : {}) }
      s.accounts[actor].restrictions = [{ id: 1, reason: 'x', from: '2000-01-01', until: '2999-01-01', rights: [right] }]
      try {
        execute(s, actor, name, input)
        lubang.push(name + ' lolos walau ' + right + ' dibatasi')
      } catch (e) {
        if (!/ditolak|dibatasi|tidak tersedia|Nomor tidak valid|Akses|Periksa/.test(e.message)) lubang.push(name + ': ' + e.message)
      }
    }
  assert.deepEqual(lubang, [])
})

test('D34 · perintah instan hanya mengubah akun sendiri, jadi browser tidak perlu menyalin semua data', () => {
  const instan = Object.keys(commands).filter((x) => commands[x].instant)
  assert(instan.length >= 8, instan.join())
  for (const name of instan)
    for (const actor of izin[name][0]) {
      const s = initial(),
        rest = () => encode({ ...s, accounts: s.accounts.filter((x) => x.id !== actor) }),
        before = rest()
      try {
        execute(s, actor, name, izin[name][1])
      } catch {
        /* Penolakan sudah diperiksa di atas. */
      }
      assert.equal(rest(), before, name + ' oleh ' + actor)
    }
})
