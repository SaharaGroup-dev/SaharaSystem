import { log } from '../src/audit.ts'
import { handover } from '../src/finance.ts'
import {
  account as blank,
  key,
  price,
  seller,
  type State,
  type Role,
  type Product,
  type Stage,
  type Order,
  type MoveKind,
} from '../src/domain.ts'
/** Akun contoh berisi kontak buatan supaya aturan yang membutuhkannya bisa diuji. */
export const account = (id: number, role: Role, name: string) => ({
  ...blank(id, role, name),
  email: 'demo' + id + '@example.invalid',
  phone: '0812000010' + id,
  address: 'Jl. Melati 12, Solo',
  branch: role >= 1 && role <= 3 ? 'Solo' : '',
  bank: 'BSI · 000100' + id,
})
export const names = [
  // Akun pusat dipakai bersama, jadi tidak memakai nama orang.
  'Admin',
  'Nina Marlina',
  'Amelia Rani',
  'Dimas Putra',
  'Indri Maulida',
  'Bumi Botanika',
  'Nisa Amalia',
]
export { tiers } from '../src/catalog.ts'
const scents: ['MATARA' | 'MAJES' | 'SEVRA', string, string, string, ...string[]][] = [
  [
    'MATARA',
    'Floral',
    'A soft floral embrace',
    'Ylang ylang di semprotan pertama, lalu peony, mawar, dan muguet yang lembut. Musk dan sandalwood menutupnya dengan hangat di kulit.',
    'Ylang ylang',
    'Peony, cyclamen, rose, muguet',
    'Musk, sandalwood',
  ],
  [
    'MAJES',
    'Woody',
    'Bold. Warm. Luxurious.',
    'Saffron dan bergamot membuka, oud dan mawar mengambil alih, lalu amber, musk, dan caramel tinggal paling lama. Untuk malam ketika kamu ingin diingat.',
    'Saffron, fir, berries, bergamot, nagarmotha',
    'Oud, white floral, tageta, rose',
    'Amber, musk, mossy, caramel, cedarwood',
  ],
  [
    'SEVRA',
    'Fresh',
    'Fresh. Floral. Refined.',
    'Bergamot dan green tea yang bersih, mawar dan melati yang anggun, lalu musk dan vetiver yang tenang. Ringan dipakai dari pagi sampai malam.',
    'Bergamot, green tea, thyme',
    'Rose, jasmine, clary sage, nutmeg',
    'Musk, vetiver',
  ],
]
export const pricing = (standard: bigint) => [100n, 70n, 80n, 85n, 90n].map((p) => (standard * p) / 100n)
export function initial(): State {
  const now = Date.now()
  const families = ['Putra', 'Sari', 'Dewi', 'Laras', 'Hadi', 'Asri']
  const alternate = ['Putri', 'Kusuma', 'Ayu', 'Jaya', 'Pratiwi', 'Anjani']
  const accounts = names.map((n, i) => account(i, i as Role, n))
  accounts[3]!.inviter = 2
  accounts[2]!.branchOwner = accounts[3]!.branchOwner = 1
  for (const [i, branch] of branches.entries()) {
    if (!i) continue
    const head = account(accounts.length, 1, heads[i]!)
    head.branch = branch
    head.address = 'Jl. Melati 12, ' + branch
    const mentor = account(
      accounts.length + 1,
      2,
      ['Amelia Rani', 'Fajar Putra', 'Elma Zahra', 'Riri Ratna', 'Tya Sari', 'Hana Asri'][i]!,
    )
    const member = account(accounts.length + 2, 3, 'Dimas ' + families[i])
    for (const person of [mentor, member]) {
      person.branch = branch
      person.branchOwner = head.id
      person.address = head.address
    }
    member.inviter = mentor.id
    accounts.push(head, mentor, member)
  }
  const second = account(accounts.length, 5, 'Laras Natura')
  accounts.push(second)
  // Dua tim per cabang untuk menguji batas jaringan dan halaman berikutnya.
  for (const [i, branch] of branches.entries()) {
    const head = accounts.find((x) => x.branch === branch && x.role === 1)!
    const mentor = accounts.find((x) => x.branch === branch && x.role === 2)!
    const peer = account(
      accounts.length,
      2,
      ['Dian Sari', 'Desi Kirana', 'Nanda Dewi', 'Dian Eka', 'Nur Aini', 'Ayu Asri'][i]!,
    )
    accounts.push(peer)
    const existing = [peer]
    for (const [j, name] of ['Salma', 'Rahma', 'Dimas', 'Salma', 'Rahma'].entries()) {
      const person = account(accounts.length, 3, name + ' ' + (j < 2 ? families[i] : alternate[i]))
      person.inviter = j < 2 ? mentor.id : peer.id
      accounts.push(person)
      existing.push(person)
    }
    for (const person of existing) {
      person.branch = branch
      person.branchOwner = head.id
      person.address = head.address
      person.joined = now - 10 * 86400000
    }
  }
  accounts[6]!.email = 'pelanggan@example.com'
  const goods: Product[] = scents.map(([name, category, tagline, text, ...notes], id) => ({
    id,
    sku: 'ARASS-00' + (id + 1),
    name,
    unit: 'botol',
    category,
    photo: '/aset/landing/s' + name + '.webp',
    active: true,
    // Harga mitra memakai persentase contoh. Admin bisa menggantinya di halaman produk.
    prices: pricing(399000n),
    history: [],
    limit: 20,
    story: { key: name, tagline, text, notes: notes.map((x, i) => [['Top', 'Heart', 'Base'][i]!, x]) },
  }))
  const s: State = {
    accounts,
    goods,
    seq: 1200,
    company: 'ARASS & Co',
    contact: 'CS ARASS & Co, 0812 0000 0999',
    rate: 15000n,
    stock: {},
    bad: {},
    costs: {},
    moves: [],
    expenses: [],
    vouchers: [],
    allocations: [],
    audit: [],
    promos: [
      {
        code: 'HEMAT10',
        pct: 10,
        role: 6,
        min: 100000n,
        cap: 0n,
        active: true,
        start: '2020-01-01',
        end: '2035-12-31',
        quota: 100,
      },
      {
        code: 'MITRA10',
        pct: 10,
        role: 3,
        min: 1n,
        cap: 0n,
        active: true,
        start: '2020-01-01',
        end: '2035-12-31',
        quota: 100,
      },
    ],
    orders: [],
    requests: ['Rina Sari', 'Arman Putra', 'Salsa Putri', 'Riki Hadi'].map((name, i) => ({
      id: 200 + i,
      name,
      kind: 'Pengajuan mitra',
      by: 2,
      status: 'Menunggu',
      note: 'Solo',
      phone: '0812000021' + i,
      email: 'calon' + i + '@example.invalid',
      leader: 2,
    })),
    messages: [
      { id: 1, to: [3], text: 'Tawaran baru', title: 'Paket perkenalan', time: now, route: 'packdetail/1' },
    ],
    packs: [
      {
        id: 1,
        by: 1,
        to: 3,
        title: 'Paket perkenalan',
        cart: { 1: { qty: 2, price: 339150n }, 2: { qty: 1, price: 339150n } },
        expires: now + 604800000,
        status: 'Baru',
      },
    ],
    supply: [
      { id: 0, supplier: 5, sku: 'BB-01', name: 'SEVRA', product: 2, unit: 'botol', price: 185000n },
      {
        id: 1,
        supplier: 5,
        sku: 'BB-02',
        name: 'MAJES',
        product: 1,
        unit: 'botol',
        price: 190000n,
      },
      {
        id: 2,
        supplier: second.id,
        sku: 'BB-01',
        name: 'SEVRA',
        product: 2,
        unit: 'botol',
        price: 192000n,
      },
    ],
    offers: [{ id: 1, item: 0, qty: 20, price: 185000n, status: 'Menunggu', note: 'Stok siap' }],
    purchases: [
      {
        anchor: now,
        history: [{ event: 'awal', at: now, unit: 190000n, qty: 12, freight: 0n }],
        id: 1,
        item: 1,
        qty: 40,
        cost: 190000n,
        got: 12,
        paid: 7600000n,
        refund: 0n,
        closed: false,
        supplier: 5,
        versions: ['Versi 1 · 40 botol'],
        events: ['Penerimaan awal 12 botol'],
      },
    ],
  }
  for (const a of accounts.filter((x) => x.role < 5))
    for (const g of goods) {
      const k = key(a.id, g.id)
      s.stock[k] = (a.id ? [10, 15, 3] : [48, 73, 36])[g.id]!
      s.costs[k] = (price(g, 0) * (a.role === 0 ? 50n : 70n)) / 100n
    }
  const add = (id: number, buyer: number, stage: Stage, p: number, qty = 1) => {
    const a = accounts[buyer]!,
      owner = seller(a),
      g = goods[p]!,
      unit = price(g, a.role)
    const o: Order = {
      id,
      buyer,
      seller: owner,
      stage,
      lines: [
        {
          product: p,
          name: g.name,
          qty,
          price: unit,
          standard: price(g, 0),
          cost: s.costs[key(owner, p)]!,
          discount: 0n,
          returned: 0,
        },
      ],
      method: 'Transfer',
      fee: 15000n,
      ship: 'Kirim',
      source: a.role === 6 ? 'Web' : 'Restok',
      origin: owner,
      sellerLabel: owner ? 'Cabang ' + a.branch : 'Pusat',
      address: a.address,
      discount: 0n,
      credit: 0n,
      total: unit * BigInt(qty) + 15000n,
      time: now,
      signedRole: a.role,
      bank: accounts[owner]!.bank,
      notes: [],
      pos: false,
      revision: 1,
    }
    // Saldo awal sudah mencakup kiriman dan penerimaan historis.
    if (stage === 'Persetujuan cabang') o.redirected = true
    if (['Menunggu pembayaran', 'Verifikasi', 'Lunas', 'Dikirim', 'Selesai'].includes(stage)) o.issued = now
    if (['Lunas', 'Dikirim', 'Selesai'].includes(stage)) {
      o.paid = now
      o.reference = 'DEMO-' + id
      if (stage !== 'Lunas') {
        o.shipped = true
        o.tracking = 'RESI-DEMO-' + id
      }
      if (stage === 'Selesai') o.received = now
    }
    if (['Verifikasi', 'Lunas', 'Dikirim', 'Selesai'].includes(stage)) {
      o.proof = '/aset/tanpa-foto.webp'
      o.amount = o.total
    }
    s.orders.unshift(o)
    s.messages.unshift({
      id: id + 10,
      to: [buyer, owner],
      title: 'Pesanan #' + id,
      text: stage,
      route: 'order/' + id,
      time: now,
    })
  }
  add(1101, 1, 'Selesai', 0, 2)
  add(1102, 6, 'Selesai', 1)
  add(1103, 6, 'Tinjau pesanan', 2)
  add(1104, 6, 'Tinjau pesanan', 0)
  add(1105, 4, 'Tinjau pesanan', 1)
  add(1106, 1, 'Tinjau pesanan', 1)
  add(1107, 6, 'Verifikasi', 0)
  add(1108, 6, 'Verifikasi', 1, 2)
  add(1109, 7, 'Lunas', 0, 2)
  add(1110, 8, 'Persetujuan cabang', 2, 5)
  add(1111, 6, 'Dikirim', 1)
  add(1112, 4, 'Menunggu pembayaran', 2, 2)
  add(1113, 1, 'Menunggu pembayaran', 1, 2)
  add(1114, 2, 'Verifikasi', 0, 2)
  add(1115, 3, 'Tinjau pesanan', 0, 2)
  add(1116, 4, 'Menunggu pembayaran', 1, 2)
  add(1117, 6, 'Menunggu pembayaran', 0, 2)
  for (const po of s.purchases) {
    s.messages.push({
      id: 900 + po.id,
      to: [po.supplier],
      title: 'PO #' + po.id,
      text: po.got + ' dari ' + po.qty + ' diterima',
      route: 'podetail/' + po.id,
      time: now,
    })
  }
  for (const offer of s.offers) {
    const item = s.supply[offer.item]!
    s.messages.push({
      id: 950 + offer.id,
      to: [item.supplier],
      title: 'Penawaran ' + item.name,
      text: offer.status,
      route: 'sdetail/' + offer.id,
      time: now,
    })
  }
  record(s)
  log(s, undefined, 'Siapkan data simulasi', 'Sistem')
  return s
}
/** Mutasi untuk pesanan contoh yang sudah selesai. Di aplikasi, mutasi ini dicatat saat barang bergerak. */
function record(s: State) {
  const add = (owner: number, kind: MoveKind, ref: number, product: number, qty: number, time: number, value: bigint) =>
    s.moves.push({ owner, product, qty, reason: (kind === 'jual' ? 'Pesanan #' : 'Terima #') + ref, time, kind, ref, value, basis: value })
  for (const o of s.orders) {
    const out = handover(o)
    for (const l of o.lines) {
      if (out) add(o.seller, 'jual', o.id, l.product, -l.qty, out, -l.cost * BigInt(l.qty))
      if (o.received && s.accounts[o.buyer]!.role < 5)
        add(o.buyer, 'beli', o.id, l.product, l.qty, o.received, l.price * BigInt(l.qty) - l.discount)
    }
  }
  for (const p of s.purchases)
    for (const h of p.history ?? [])
      add(0, 'po', p.id, s.supply[h.item ?? p.item]!.product, h.qty, h.at, h.unit * BigInt(h.qty))
  s.moves.sort((a, b) => a.time - b.time)
}
export const branches = ['Solo', 'Semarang', 'Yogyakarta', 'Bandung', 'Surabaya', 'Malang']
export const heads = [
  'Nina Marlina',
  'Arif Rahman',
  'Naufal Hadi',
  'Ayu Pratiwi',
  'Indah Lestari',
  'Raka Mahendra',
]
