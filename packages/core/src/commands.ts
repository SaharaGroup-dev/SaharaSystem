import { askHelp } from './access.ts'
import { createBranch, importMembers, resendLinks, setActive, setArchived } from './accounts.ts'
import { log } from './audit.ts'
import { mergeCart } from './cart.ts'
import { tiers } from './catalog.ts'
import {
  allocate,
  addSupplier,
  activate,
  appoint,
  available,
  blocked,
  cancelQr,
  canMonitor,
  change,
  charge,
  checkout,
  closeShift,
  currency,
  day,
  ensure,
  holdSale,
  integer,
  issueLink,
  markRead,
  normalizedPhone,
  notify,
  offerPack,
  place,
  price,
  recipients,
  recomputeLeader,
  recoverIdentity,
  requestRecovery,
  rupiah,
  seller,
  shareDocument,
  takeSale,
  totals,
  validEmail,
  voidSale,
  type Account,
  type Order,
  type Role,
  type State,
} from './domain.ts'
import { closeMonth, setOpening } from './journal.ts'
import { readChat, removeChat, sendChat } from './messaging.ts'
import { permittedPage } from './navigation.ts'
import { reorder, saveAddress, setPayHours } from './orders.ts'
import { choices } from './placement.ts'
import { saveProduct } from './products.ts'
import {
  closePO,
  createPO,
  payPO,
  poDue,
  poLines,
  purchaseLetter,
  receiveLines,
  recordBill,
  revisePO,
  settlePO,
  voidBill,
} from './purchasing.ts'
import { dynamicQr, parseQr } from './qris.ts'
import { backdate, dropSale, lateSale, remindBank, reopenSale, returnSale, saveBank } from './sales.ts'
import {
  bool,
  cash,
  file,
  form,
  id,
  list,
  num,
  one,
  opt,
  read,
  row,
  str,
  type Input,
  type Shape,
} from './shape.ts'
import { issueStock, receiveStock, releaseQuarantine, saveCount } from './stock.ts'

type Command<S extends Shape = Shape, R = unknown> = {
  shape: S
  run: (s: State, a: Account, d: Input<S>) => R
  /** Browser menampilkan hasilnya dulu, lalu server memastikan. Hanya untuk isian pribadi seperti keranjang. */
  instant?: boolean
}
const cmd = <S extends Shape, R>(
  shape: S,
  run: (s: State, a: Account, d: Input<S>) => R,
  instant = false,
): Command<S, R> => ({ shape, run, instant })

const denied = 'Akses ditolak.'
const central = (a: Account) => ensure(a.role === 0, 'Hanya Admin Pusat.')
/** Halaman tempat perintah ini berada harus terbuka untuk akun tersebut. */
const page = (a: Account, path: string) => ensure(permittedPage(a, path), denied)
const cashier = (a: Account) => ensure(a.role <= 4 && !blocked(a, 'pos'), 'Akses kasir ditolak.')
/** Buku kas dimiliki pemegang stok. Halaman Keuangan milik Supplier hanya berisi tagihannya ke pusat. */
const keeper = (a: Account) => {
  page(a, 'finance')
  ensure(a.role <= 4, denied)
}
/** Tagihan QRIS dibuat atau dibatalkan oleh penjual atau pembeli pesanan itu. */
const party = (a: Account, o: Order) => {
  ensure(o.buyer === a.id || o.seller === a.id, 'Akses pesanan ditolak.')
  ensure(!blocked(a, o.pos ? 'pos' : 'orders'), 'Akses transaksi dibatasi.')
}
const buyer = (a: Account) => ensure(![0, 5].includes(a.role) && !blocked(a, 'orders'), 'Akses pesanan ditolak.')
function find<T extends { id: number }>(items: T[], n: number, name: string) {
  const x = items.find((v) => v.id === n)
  ensure(x, name + ' tidak ditemukan.')
  return x
}
const orderOf = (s: State, n: number) => find(s.orders, n, 'Pesanan')
const poOf = (s: State, n: number) => find(s.purchases, n, 'PO')
const accountOf = (s: State, n: number) => {
  const x = s.accounts[n]
  ensure(x, 'Akun tidak ditemukan.')
  return x
}
const reason = str(500)
const text = str(2000)
const date: ReturnType<typeof str> = (v, name) => {
  const x = str(10)(v, name)
  ensure(/^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x)), 'Tanggal tidak valid.')
  return x
}
function setCart(x: Account, s: State, product: number, qty: number) {
  if (qty <= 0) {
    delete x.cart[product]
    if (!Object.keys(x.cart).length) x.cartRevision = (x.cartRevision ?? 0) + 1
    return
  }
  const g = s.goods[product]
  ensure(g?.active && price(g, x.role) > 0n, 'Produk tidak tersedia.')
  x.cart[product] = { ...x.cart[product], qty: integer(qty), price: price(g, x.role) }
}

export const commands = {
  /* Akun mitra */
  'account.active': cmd({ ids: list(id, 200, 1), active: bool, note: reason }, (s, a, d) => {
    for (const n of new Set(d.ids)) setActive(s, a, n, d.active, d.note)
  }),
  'account.resend': cmd({ ids: list(id, 500, 1) }, (s, a, d) => resendLinks(s, a, d.ids)),
  'account.import': cmd({ rows: list(list(str(300), 6), 500, 1), file: str(200) }, (s, a, d) =>
    importMembers(s, a, d.rows, d.file),
  ),
  'account.archive': cmd({ id, archived: bool, note: reason }, (s, a, d) =>
    setArchived(s, a, d.id, d.archived, d.note),
  ),
  'account.monitor': cmd({ id, leader: id, note: reason }, (s, a, d) => {
    const member = accountOf(s, d.id),
      mentor = accountOf(s, d.leader),
      previous = member.assigned ?? member.inviter
    ensure(
      !a.role &&
        [2, 3].includes(member.role) &&
        !member.archived &&
        mentor !== member &&
        mentor.active &&
        !mentor.archived &&
        (!mentor.role || (mentor.role === 2 && mentor.branch === member.branch)),
      'Periksa pemantau.',
    )
    for (let m: Account | undefined = mentor; m && m.role; m = s.accounts[m.assigned ?? m.inviter ?? 0])
      ensure(m.id !== member.id, 'Hubungan berulang tidak diperbolehkan.')
    member.assigned = mentor.id
    member.placed = Date.now()
    member.epoch++
    recomputeLeader(s, previous)
    recomputeLeader(s, mentor.id)
    log(s, a, 'Tentukan pemantau', member.name, {
      to: 'member/' + member.id,
      after: mentor.name,
      reason: d.note,
    })
  }),
  'account.remind': cmd({ id }, (s, a, d) => {
    const member = accountOf(s, d.id),
      title = 'Pengingat dari ' + a.name
    ensure(member !== a && canMonitor(a, member), 'Akses anggota berubah.')
    ensure(
      !s.messages.some((m) => m.title === title && m.to.includes(d.id) && Date.now() - m.time < 86400000),
      'Pengingat sudah dikirim hari ini.',
    )
    notify(s, [d.id], title, 'Periksa persediaan sebelum memesan kembali.', 'catalog')
  }),
  'account.link': cmd({ id }, (s, a, d) => {
    central(a)
    const x = accountOf(s, d.id)
    ensure(x.role && x.active, 'Akun tidak aktif.')
    issueLink(s, x, x.verified === false ? 'Aktivasi' : 'Pemulihan')
    log(s, a, 'Kirim tautan aktivasi', x.name, { to: 'member/' + x.id })
  }),
  'account.restrict': cmd(
    {
      id,
      reason,
      from: date,
      until: date,
      rights: list(one('login', 'orders', 'pos', 'invite', 'promo', 'team'), 6),
    },
    (s, a, d) => {
      const x = accountOf(s, d.id)
      ensure(a.role === 0 && x.role && d.from <= d.until && d.reason.trim(), 'Periksa masa berlaku dan alasan.')
      const rights = [...new Set(d.rights)],
        wib = (v: string) => v.split('-').reverse().join('/')
      ;(x.restrictions ??= []).push({ id: ++s.seq, reason: d.reason, from: d.from, until: d.until, rights })
      if (rights.length) x.epoch++
      notify(
        s,
        [x.id],
        rights.length ? 'Pembatasan akun' : 'Peringatan',
        d.reason + ' · ' + wib(d.from) + ' – ' + wib(d.until),
        'account',
      )
      log(s, a, rights.length ? 'Batasi akun' : 'Peringatkan akun', x.name, {
        to: 'member/' + x.id,
        after: rights.join(', '),
        reason: d.reason,
      })
    },
  ),
  'account.unrestrict': cmd({ id, restriction: id }, (s, a, d) => {
    central(a)
    const x = accountOf(s, d.id),
      r = find(x.restrictions ?? [], d.restriction, 'Pembatasan')
    ensure(!r.revoked, 'Pembatasan sudah dicabut.')
    r.revoked = Date.now()
    log(s, a, 'Cabut pembatasan', x.name, { to: 'member/' + x.id, before: r.reason })
  }),
  'account.placement': cmd(
    { id, epoch: id, role: num(0, 6), title: str(300), impact: str(1000), reason },
    (s, a, d) => {
      const m = accountOf(s, d.id)
      ensure(
        a.role === 0 && canMonitor(a, m) && m.epoch === d.epoch && m.role === d.role && d.reason.trim(),
        'Periksa akses, alasan dan versi profil.',
      )
      const action = choices(s, m).find((x) => x.title === d.title && x.impact === d.impact)
      ensure(action, 'Penempatan berubah. Tinjau ulang.')
      action.run(s, a, m, d.reason.trim())
      log(s, a, action.title, m.name, { to: 'member/' + m.id, reason: d.reason })
    },
  ),
  /* Cabang */
  'branch.create': cmd(
    { branch: str(60), name: str(120), phone: str(30), email: str(190), address: str(500) },
    createBranch,
  ),
  'branch.toggle': cmd({ id, active: bool, note: reason }, (s, a, d) => {
    const h = accountOf(s, d.id)
    ensure(
      a.role === 0 && h.role === 1 && h.active !== d.active && !h.archived && !h.replacedBy && d.note.trim(),
      'Periksa alasan dan status penugasan.',
    )
    h.active = d.active
    h.epoch++
    log(s, a, 'Alih pengelolaan', h.name, {
      to: 'member/' + h.id,
      after: h.active ? 'Penugasan aktif' : 'Dikelola pusat',
      reason: d.note,
    })
    notify(s, [a.id], 'Perubahan penugasan', h.name, 'member/' + h.id)
  }),
  'branch.appoint': cmd({ former: id, head: id, note: reason }, (s, a, d) =>
    appoint(s, a, accountOf(s, d.former), accountOf(s, d.head), d.note),
  ),

  /* Akun sendiri */
  'profile.save': cmd(
    { name: opt(str(120)), nickname: opt(str(60)), phone: str(30), address: str(500) },
    (s, a, d) => {
      const phone = normalizedPhone(d.phone)
      ensure(/^62\d{8,13}$/.test(phone), 'Periksa nomor HP. Contoh: 0812 3456 7890.')
      ensure(!s.accounts.some((v) => v !== a && normalizedPhone(v.phone) === phone), 'Nomor sudah digunakan.')
      a.phone = d.phone.trim()
      a.nickname = d.nickname?.trim() ?? ''
      if (d.name?.trim() && a.role) a.name = d.name.trim()
      a.address = d.address.trim()
    },
  ),
  'profile.hide': cmd(
    { hide: bool },
    (_, a, d) => {
      a.hide = d.hide
    },
    true,
  ),
  'profile.bank': cmd(
    { name: str(60), number: str(40), owner: str(120), reason: opt(reason) },
    (s, a, d) => {
      ensure(a.role <= 5, denied)
      saveBank(s, a, d, d.reason)
    },
  ),
  'profile.recovery': cmd({ email: str(190), note: str(1000) }, (s, a, d) =>
    requestRecovery(s, a, d.email, d.note),
  ),
  'qris.save': cmd({ raw: str(500) }, (s, a, d) => {
    ensure(a.role <= 4 && a.bank.trim(), 'Simpan rekening terlebih dahulu.')
    const data = parseQr(d.raw)
    dynamicQr(d.raw.trim(), 10000n)
    log(s, a, 'Ubah QRIS', a.name, { before: a.qris?.name, after: data.name })
    a.qris = { ...data, active: true }
  }),
  'qris.active': cmd({ active: bool }, (s, a, d) => {
    ensure(a.role <= 4 && a.qris && a.bank.trim(), 'Periksa profil dan rekening.')
    a.qris.active = d.active
    log(s, a, d.active ? 'Aktifkan QRIS' : 'Matikan QRIS', a.name)
  }),

  /* Pengaturan */
  'settings.save': cmd(
    {
      name: str(120),
      contact: str(120),
      evidence: bool,
      tariff: one('Tarif tetap', 'Tarif wilayah', 'Konfirmasi manual'),
      rate: cash,
      payHours: num(24, 336),
      zone: opt(str(120)),
      zoneRate: opt(cash),
      holidays: opt(list(date, 60)),
    },
    (s, a, d) => {
      central(a)
      page(a, 'settings')
      ensure(d.name.trim(), 'Isi nama perusahaan.')
      s.regional = d.tariff === 'Tarif wilayah'
      if (d.zone?.trim()) {
        ensure(d.zone.trim().length > 2 && d.zoneRate !== undefined, 'Isi wilayah dan nominal ongkir.')
        s.zoneRates = { ...s.zoneRates, [d.zone.trim()]: d.zoneRate }
      }
      setPayHours(s, a, d.payHours)
      s.rate = d.rate
      s.needsQuote = d.tariff === 'Konfirmasi manual'
      s.contact = d.contact.trim()
      s.company = d.name.trim()
      s.evidenceRequired = d.evidence
      if (d.holidays) s.holidays = [...new Set(d.holidays)].sort()
      log(s, a, 'Ubah pengaturan', s.company, { to: 'settings', after: d.tariff + ' ' + currency(d.rate) })
    },
  ),
  'settings.zone.remove': cmd({ zone: str(120) }, (s, a, d) => {
    central(a)
    ensure(s.zoneRates?.[d.zone] !== undefined, 'Tarif sudah dihapus.')
    log(s, a, 'Hapus tarif wilayah', d.zone, { to: 'settings', before: currency(s.zoneRates[d.zone]!) })
    delete s.zoneRates[d.zone]
  }),

  /* Pengajuan */
  'request.create': cmd(
    {
      kind: one('Pengajuan mitra', 'Afiliasi', 'Perpindahan'),
      name: opt(str(120)),
      phone: opt(str(30)),
      email: opt(str(190)),
      branch: opt(str(60)),
      note: opt(str(1000)),
      leader: opt(id),
    },
    (s, a, d) => {
      const invite = d.kind === 'Pengajuan mitra',
        phone = normalizedPhone(d.phone ?? a.phone)
      if (invite) {
        page(a, 'newInvite')
        ensure(
          !blocked(a, 'invite') &&
            d.name?.trim() &&
            /^62\d{8,13}$/.test(phone) &&
            (!d.email || validEmail(d.email)) &&
            !s.accounts.some((y) => normalizedPhone(y.phone) === phone) &&
            !s.requests.some((y) => y.status === 'Menunggu' && normalizedPhone(y.phone) === phone),
          'Nomor tidak valid atau sudah terdaftar.',
        )
      } else {
        ensure([2, 3, 4].includes(a.role), denied)
        ensure(
          !s.requests.some((y) => y.by === a.id && y.kind === d.kind && y.status === 'Menunggu'),
          'Permintaan masih diproses.',
        )
        ensure(
          s.accounts.some((x) => x.role === 1 && x.branch === d.branch && x.active),
          'Pilih cabang tujuan.',
        )
      }
      const n = ++s.seq
      s.requests.unshift({
        id: n,
        name: invite ? d.name!.trim() : a.name,
        phone,
        email: d.email?.trim().toLowerCase() ?? '',
        by: a.id,
        kind: d.kind,
        note: d.branch ?? d.note ?? '',
        status: 'Menunggu',
        leader: d.leader ?? -1,
      })
      notify(s, [0], d.kind, invite ? d.name!.trim() : a.name, 'application/' + n)
      return n
    },
  ),
  'request.approve': cmd(
    {
      id,
      email: opt(str(190)),
      affiliation: opt(one('Terafiliasi', 'Independen')),
      leader: opt(id),
      file: opt(file),
      follow: opt(list(id, 200)),
    },
    (s, a, d) => {
      central(a)
      const r = find(s.requests, d.id, 'Pengajuan')
      ensure(r.status === 'Menunggu', 'Sudah ditinjau.')
      const email = d.email?.trim().toLowerCase() ?? ''
      if (r.kind === 'Pengajuan mitra') {
        if ((r.web || r.leader < 0) && d.affiliation === 'Terafiliasi') {
          ensure(d.leader !== undefined, 'Pilih pengundang untuk mitra terafiliasi.')
          r.leader = d.leader
        }
        activate(s, a, r, email, d.affiliation === 'Independen', d.file)
      } else if (r.kind === 'Pemulihan') recoverIdentity(s, a, r, email)
      else place(s, a, accountOf(s, r.by), r.note, d.leader ?? 0, d.follow)
      r.status = 'Disetujui'
      log(s, a, 'Setujui ' + r.kind.toLowerCase(), r.name)
      if (r.kind !== 'Pengajuan mitra') notify(s, [r.by], r.kind, r.status, 'account')
    },
  ),
  'request.reject': cmd({ id, note: reason }, (s, a, d) => {
    central(a)
    const r = find(s.requests, d.id, 'Pengajuan')
    ensure(r.status === 'Menunggu' && d.note.trim(), 'Sudah ditinjau atau alasan kosong.')
    r.status = 'Ditolak'
    r.note = d.note
    log(s, a, 'Tolak ' + r.kind.toLowerCase(), r.name, { reason: d.note })
    if (r.kind !== 'Pengajuan mitra') notify(s, [r.by], r.kind, r.status, 'account')
  }),

  /* Keranjang dan pesanan */
  'cart.set': cmd(
    { items: list(row({ id, qty: num(0, 99999) }), 200, 1) },
    (s, a, d) => {
      buyer(a)
      for (const x of d.items) setCart(a, s, x.id, x.qty)
    },
    true,
  ),
  'cart.merge': cmd({ items: list(row({ id, qty: num(1, 999) }), 50, 1) }, (s, a, d) => {
    mergeCart(s, a, Object.fromEntries(d.items.map((x) => [x.id, x.qty])))
  }),
  'order.place': cmd(
    {
      ship: one('Kirim', 'Ambil sendiri'),
      code: opt(str(40)),
      region: opt(str(120)),
      fee: cash,
      redirect: bool,
      note: opt(str(300)),
      save: bool,
      to: opt(
        row({
          recipient: str(120),
          phone: str(30),
          address: str(500),
          district: str(120),
          region: opt(str(120)),
          postcode: str(5),
          extra: opt(str(200)),
        }),
      ),
    },
    (s, a, d) => {
      buyer(a)
      const store = accountOf(s, seller(a))
      if (d.ship === 'Kirim')
        ensure(
          d.to?.recipient.trim() &&
            /^62\d{8,13}$/.test(normalizedPhone(d.to.phone)) &&
            d.to.address.trim() &&
            d.to.district.trim() &&
            /^\d{5}$/.test(d.to.postcode),
          'Periksa kembali tujuan pengiriman.',
        )
      else ensure(store.address.trim(), 'Alamat pengambilan belum tersedia. Hubungi penjual.')
      const o = checkout(s, a, {
        ship: d.ship,
        pos: false,
        method: 'Transfer',
        code: d.code ?? '',
        region: d.region,
        address: d.to && d.ship === 'Kirim'
          ? [d.to.recipient, d.to.phone, d.to.address, d.to.district, d.to.postcode, d.to.extra, d.note]
              .filter(Boolean)
              .join(' · ')
          : store.address,
        cash: 0n,
        redirect: d.redirect,
        acceptedFee: d.fee,
      })
      if (d.ship === 'Kirim' && d.to && d.save)
        saveAddress(a, { ...d.to, region: d.to.region ?? '', extra: d.to.extra ?? '' })
      return o.id
    },
  ),
  'order.act': cmd({ id, action: str(60), data: form, qr: opt(num(1)) }, (s, a, d) => {
    const o = orderOf(s, d.id)
    ensure(!blocked(a, o.pos ? 'pos' : 'orders'), 'Akses transaksi dibatasi.')
    if (d.qr !== undefined) ensure(o.charge?.expires === d.qr, 'Tagihan berubah.')
    change(s, a, o, d.action, d.data)
  }),
  'order.reorder': cmd({ id }, (s, a, d) => reorder(s, a, orderOf(s, d.id))),
  'order.bank': cmd({ id }, (s, a, d) => remindBank(s, a, orderOf(s, d.id))),
  'order.qr': cmd({ id }, (s, a, d) => {
    const o = orderOf(s, d.id)
    party(a, o)
    charge(s, o)
  }),
  'order.qr.cancel': cmd({ id }, (s, a, d) => {
    const o = orderOf(s, d.id)
    party(a, o)
    cancelQr(s, o)
  }),
  'order.voucher': cmd({ id, amount: cash, revision: num(1) }, (s, a, d) => {
    const o = orderOf(s, d.id)
    allocate(s, a, o, d.amount, 'alokasi-' + o.id + '-' + d.revision, d.revision)
  }),
  'document.share': cmd(
    { order: id, revision: num(1), kind: one('invoice', 'receipt'), renew: bool },
    (s, a, d) => {
      const o = orderOf(s, d.order)
      ensure(o.revision === d.revision, 'Revisi berubah. Buka kembali pesanan.')
      return shareDocument(s, a, o, d.kind, d.renew)
    },
  ),

  /* Paket perkenalan */
  'pack.offer': cmd(
    { title: str(120), to: list(id, 200, 1), items: list(row({ id, qty: num(1, 99999) }), 100, 1) },
    (s, a, d) => {
      ensure(a.role <= 1 && !blocked(a, 'team'), denied)
      offerPack(s, a, d.title, d.to, d.items.map((x) => [x.id, x.qty]))
    },
  ),
  'pack.view': cmd({ id }, (s, a, d) => {
    const pack = find(s.packs, d.id, 'Penawaran')
    if (pack.to === a.id && !pack.viewed && pack.status === 'Baru' && pack.expires > Date.now())
      pack.viewed = Date.now()
  }),
  'pack.answer': cmd({ id, accept: bool }, (s, a, d) => {
    const pack = find(s.packs, d.id, 'Penawaran'),
      answer = d.accept ? 'Terima' : 'Tolak'
    ensure(
      pack.to === a.id &&
        recipients(s, accountOf(s, pack.by)).includes(a) &&
        pack.status === 'Baru' &&
        pack.expires > Date.now(),
      'Penawaran sudah berakhir.',
    )
    pack.status = answer
    if (d.accept)
      for (const [product, line] of Object.entries(pack.cart)) {
        const old = a.cart[+product]
        a.cart[+product] = {
          qty: integer((old?.qty ?? 0) + line.qty),
          price: line.price,
          packs: [...(old?.packs ?? []), pack.id],
        }
      }
    notify(s, [pack.by], pack.title, answer, pack.by === 0 ? 'members' : 'packs')
  }),

  /* Kasir */
  'pos.till': cmd(
    { id, qty: num(0, 99999), raw: opt(str(20)) },
    (s, a, d) => {
      cashier(a)
      if (a.tillInvalid) delete a.tillInvalid[d.id]
      if (d.raw !== undefined) {
        ;(a.tillInvalid ??= {})[d.id] = d.raw
        return
      }
      if (!d.qty) {
        delete a.till[d.id]
        return
      }
      const g = s.goods[d.id]
      ensure(g?.active && price(g, 0) > 0n, 'Produk tidak tersedia.')
      const left = available(s, a.id, d.id)
      ensure(d.qty <= left, 'Stok ' + g.name + ' tersisa ' + left + '. Kurangi jumlahnya.')
      a.till[d.id] = { qty: d.qty, price: price(g, 0) }
    },
    true,
  ),
  'pos.label': cmd(
    { label: str(80) },
    (_, a, d) => {
      cashier(a)
      a.tillLabel = d.label
    },
    true,
  ),
  'pos.clear': cmd(
    {},
    (_, a) => {
      cashier(a)
      a.till = {}
      a.tillInvalid = undefined
      a.tillLabel = undefined
    },
    true,
  ),
  'pos.hold': cmd({}, (s, a) => holdSale(s, a)),
  'pos.take': cmd({ id, mode: one('cancel', 'resume', 'swap', 'discard') }, (s, a, d) =>
    takeSale(s, a, d.id, d.mode),
  ),
  /** Nota kasir. `lines` hanya diisi untuk nota yang dibuat saat offline, lengkap dengan harga waktu itu. */
  'pos.sell': cmd(
    {
      key: str(60),
      method: one('Tunai', 'Transfer', 'QRIS'),
      cash,
      total: cash,
      at: opt(num(1)),
      label: opt(str(80)),
      lines: opt(list(row({ id, qty: num(1, 99999), price: cash }), 200, 1)),
    },
    (s, a, d) => {
      cashier(a)
      ensure(/^[\w-]{16,60}$/.test(d.key), 'Nomor nota tidak valid.')
      const known = s.orders.find((o) => o.pos && o.seller === a.id && o.saleKey === d.key)
      if (known) {
        ensure(known.total === d.total, 'Nomor nota sudah dipakai.')
        return known.id
      }
      const kept = { till: a.till, label: a.tillLabel, invalid: a.tillInvalid }
      if (d.lines) {
        ensure(d.method === 'Tunai', 'Nota offline hanya menerima tunai.')
        a.till = Object.fromEntries(d.lines.map((l) => [l.id, { qty: l.qty, price: l.price }]))
        a.tillLabel = d.label
        a.tillInvalid = undefined
      }
      const o = checkout(s, a, {
        pos: true,
        ship: 'Serah langsung',
        method: d.method,
        code: '',
        address: '',
        cash: d.cash,
        saleKey: d.key,
        late: !!d.lines && lateSale(d.at),
      })
      ensure(o.total === d.total, 'Total berubah. Tinjau kembali keranjang.')
      if (d.lines) {
        a.till = kept.till
        a.tillLabel = kept.label
        a.tillInvalid = kept.invalid
        o.queue = 'done'
        o.offerPrint = false
        backdate(s, a, o, d.at)
        o.notes.push('Dibuat saat offline ' + new Date(d.at ?? o.time).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }))
        log(s, a, 'Sinkron nota', 'Nota #' + o.id, { to: 'order/' + o.id })
      }
      return o.id
    },
  ),
  'pos.drop': cmd({ key: str(60), total: cash, at: num(1), note: reason }, (s, a, d) => {
    cashier(a)
    dropSale(s, a, d)
  }),
  'pos.reopen': cmd({ id, mode: one('qris', 'cart') }, (s, a, d) => reopenSale(s, a, orderOf(s, d.id), d.mode)),
  'pos.return': cmd(
    {
      id,
      items: list(row({ index: id, qty: num(0, 99999), damaged: bool }), 200, 1),
      reason,
      resolution: one('Refund', 'Tukar'),
      via: opt(one('Tunai', 'Transfer')),
      reference: opt(str(120)),
    },
    (s, a, { id: n, ...d }) => returnSale(s, a, orderOf(s, n), d),
  ),
  'pos.void': cmd({ id, reason }, (s, a, d) => voidSale(s, a, orderOf(s, d.id), d.reason)),
  'shift.act': cmd(
    {
      mode: one('Buka shift', 'Kas masuk', 'Kas keluar', 'Tutup shift'),
      shift: opt(id),
      value: cash,
      note: opt(reason),
    },
    (s, a, d) => {
      cashier(a)
      const shift = a.shifts?.find((i) => !i.report),
        note = d.note?.trim() ?? ''
      ensure(shift?.id === d.shift, 'Shift berubah.')
      if (d.mode === 'Buka shift') {
        ensure(!shift, 'Shift masih aktif.')
        ;(a.shifts ??= []).unshift({ id: ++s.seq, opening: d.value, entries: [], started: Date.now() })
      } else {
        ensure(shift, 'Buka shift terlebih dahulu.')
        if (d.mode === 'Tutup shift') return closeShift(s, a, shift.id, d.value, note)
        ensure(d.value > 0n && note, 'Isi nominal dan alasan.')
        ensure(d.mode === 'Kas masuk' || d.value <= totals(s, a, shift).expected, 'Kas tidak cukup.')
        shift.entries.push({ at: Date.now(), value: d.mode === 'Kas masuk' ? d.value : -d.value, reason: note })
      }
      log(s, a, d.mode, 'Kas kasir', { after: currency(d.value), reason: note })
    },
  ),

  /* Persediaan */
  'stock.in': cmd({ product: id, origin: str(60), qty: num(1, 1e8), cost: cash, note: reason }, (s, a, d) => {
    page(a, 'inventory')
    receiveStock(s, a, d.product, d)
  }),
  'stock.out': cmd({ product: id, reason: str(60), qty: num(1, 1e8), note: reason }, (s, a, d) => {
    page(a, 'inventory')
    issueStock(s, a, d.product, d)
  }),
  'stock.release': cmd({ product: id, qty: num(1, 1e8), sellable: bool, note: reason }, (s, a, d) => {
    page(a, 'inventory')
    releaseQuarantine(s, a, d.product, d)
  }),
  'stock.count': cmd(
    {
      lines: list(row({ product: id, expected: id, actual: id, sale: opt(bool) }), 500, 1),
      note: opt(reason),
    },
    (s, a, d) => {
      page(a, 'count')
      return saveCount(s, a, d.lines, d.note ?? '')
    },
  ),

  /* Produk dan promo */
  'product.save': cmd(
    {
      id: opt(id),
      sku: str(60),
      name: str(120),
      category: opt(str(60)),
      unit: str(30),
      photo: opt(file),
      active: bool,
      limit: num(0, 1e8),
      prices: list(cash, 5, 5),
      reason: opt(reason),
      opening: opt(row({ qty: num(1, 1e8), cost: cash })),
      story: opt(
        row({ tagline: str(120), text: str(600), top: str(160), heart: str(160), base: str(160) }),
      ),
    },
    (s, a, d) => {
      page(a, 'products')
      const n = saveProduct(s, a, { ...d, category: d.category ?? '' }),
        g = s.goods[n]!
      if (d.story && g.story) {
        const { tagline, text: body, top, heart, base } = d.story
        g.story = {
          key: g.story.key,
          tagline: tagline.trim(),
          text: body.trim(),
          notes: [
            ['Top', top.trim()],
            ['Heart', heart.trim()],
            ['Base', base.trim()],
          ],
        }
      }
      return n
    },
  ),
  'product.import': cmd({ rows: list(list(str(120), 8, 4), 500, 1) }, (s, a, d) => {
    if (a.role) {
      ensure(a.role === 5, denied)
      for (const [sku = '', name = '', unit = '', cost] of d.rows) {
        ensure(
          sku && name && unit && !s.supply.some((v) => v.supplier === a.id && v.sku.toLowerCase() === sku.toLowerCase()),
          'SKU ' + sku + ' sudah ada atau belum lengkap.',
        )
        s.supply.push({ supplier: a.id, sku, name, unit, id: s.supply.length, price: rupiah(cost), product: -1 })
      }
      return
    }
    for (const [sku = '', name = '', unit = '', ...amounts] of d.rows) {
      ensure(amounts.length === tiers.length, 'Lengkapi lima harga.')
      saveProduct(s, a, {
        sku,
        name,
        unit,
        category: 'Lainnya',
        active: true,
        limit: 20,
        prices: amounts.map(rupiah),
      })
    }
  }),
  'promo.create': cmd(
    {
      code: str(40),
      role: num(1, 6),
      product: opt(id),
      pct: num(1, 100),
      min: cash,
      cap: cash,
      quota: num(1, 1e6),
      start: date,
      end: date,
    },
    (s, a, d) => {
      central(a)
      page(a, 'promo')
      const code = d.code.trim().toUpperCase()
      ensure(
        code && d.role !== 5 && d.start <= d.end && !s.promos.some((v) => v.code === code),
        'Periksa kode, periode, atau persentase.',
      )
      ensure(d.product === undefined || s.goods[d.product], 'Produk tidak ditemukan.')
      s.promos.unshift({
        code,
        pct: d.pct,
        min: d.min,
        cap: d.cap,
        quota: d.quota,
        active: true,
        role: d.role as Role,
        start: d.start,
        end: d.end,
        sku: d.product,
      })
      log(s, a, 'Buat promo', code, { to: 'promo', after: d.pct + '%' })
    },
  ),
  'promo.stop': cmd({ code: str(40) }, (s, a, d) => {
    central(a)
    const promo = s.promos.find((v) => v.code === d.code)
    ensure(promo?.active, 'Promo sudah tidak aktif.')
    promo.active = false
    log(s, a, 'Nonaktifkan promo', promo.code, { to: 'promo' })
  }),

  /* Keuangan */
  'expense.add': cmd({ note: str(300), amount: cash, from: one('Kas', 'Bank') }, (s, a, d) => {
    keeper(a)
    ensure(d.amount > 0n && d.note.trim(), 'Isi keterangan dan nominal.')
    s.expenses.unshift({ owner: a.id, note: d.note.trim(), time: Date.now(), amount: d.amount, from: d.from })
    log(s, a, 'Catat biaya', d.note.trim(), { after: currency(d.amount), to: 'finance?tab=1' })
  }),
  'expense.void': cmd({ time: num(1), note: reason }, (s, a, d) => {
    keeper(a)
    const x = s.expenses.find((e) => e.owner === a.id && e.time === d.time),
      note = d.note.trim()
    ensure(x, 'Biaya ini tidak ditemukan.')
    ensure(!x.void, 'Biaya ini sudah dibatalkan.')
    ensure(note.length >= 5, 'Tuliskan alasan minimal 5 karakter.')
    x.void = { at: Date.now(), reason: note }
    log(s, a, 'Batalkan biaya', x.note, { before: currency(x.amount), reason: note, to: 'finance?tab=1' })
  }),
  'book.close': cmd({ month: str(7) }, (s, a, d) => closeMonth(s, a, d.month)),
  'book.opening': cmd({ cash, bank: cash }, (s, a, d) => setOpening(s, a, d.cash, d.bank)),

  /* Supplier dan pembelian */
  'supplier.create': cmd(
    { name: str(120), email: str(190), phone: opt(str(30)), address: str(500), bank: str(200) },
    (s, a, d) => addSupplier(s, a, { ...d, phone: d.phone ?? '' }).id,
  ),
  'supplier.phone': cmd({ id, phone: opt(str(30)) }, (s, a, d) => {
    const x = accountOf(s, d.id),
      phone = d.phone?.trim() ?? ''
    ensure(
      !a.role &&
        x.role === 5 &&
        (!phone ||
          (/^62\d{8,13}$/.test(normalizedPhone(phone)) &&
            !s.accounts.some((v) => v !== x && normalizedPhone(v.phone) === normalizedPhone(phone)))),
      'Periksa nomor WhatsApp.',
    )
    x.phone = phone
    log(s, a, 'Ubah kontak Supplier', x.name, { to: 'vendor/' + x.id })
  }),
  'supply.save': cmd(
    { id: opt(id), sku: str(60), name: str(120), unit: str(30), price: cash, photo: opt(file) },
    (s, a, d) => {
      ensure(a.role === 5, denied)
      const old = d.id === undefined ? undefined : s.supply[d.id]
      ensure(d.id === undefined || old?.supplier === a.id, denied)
      ensure(d.sku.trim() && d.name.trim() && d.unit.trim() && d.price > 0n, 'Lengkapi data produk.')
      ensure(
        !s.supply.some(
          (v) => v.supplier === a.id && v !== old && v.sku.toLowerCase() === d.sku.trim().toLowerCase(),
        ),
        'SKU sudah ada.',
      )
      const n = old?.id ?? s.supply.length
      if (!old || old.price !== d.price) notify(s, [0], 'Katalog Supplier', d.name, 'vendor/' + a.id)
      s.supply[n] = {
        supplier: a.id,
        id: n,
        sku: d.sku.trim(),
        name: d.name.trim(),
        unit: d.unit.trim(),
        price: d.price,
        product: old?.product ?? -1,
        photo: d.photo ?? old?.photo,
      }
      return n
    },
  ),
  'supply.price': cmd({ id, price: cash }, (s, a, d) => {
    const v = s.supply[d.id]
    ensure(v && a.role === 5 && v.supplier === a.id && d.price > 0n, denied)
    if (d.price !== v.price)
      notify(s, [0], 'Katalog Supplier', v.name + ' menjadi ' + currency(d.price), 'vendor/' + a.id)
    v.price = d.price
  }),
  'offer.create': cmd({ item: id, qty: num(1, 1e8), note: opt(str(500)) }, (s, a, d) => {
    const v = s.supply[d.item]
    ensure(a.role === 5 && v?.supplier === a.id, 'Pilih produk sendiri.')
    s.offers.unshift({
      id: ++s.seq,
      item: d.item,
      qty: d.qty,
      price: v.price,
      note: d.note ?? '',
      status: 'Menunggu',
    })
    notify(s, [0], 'Penawaran Supplier', v.name, 'sdetail/' + s.seq)
  }),
  'offer.accept': cmd({ id, link: opt(id) }, (s, a, d) => {
    central(a)
    const offer = find(s.offers, d.id, 'Penawaran')
    ensure(offer.status === 'Menunggu', 'Penawaran sudah ditinjau.')
    const { item, qty, price: unit } = offer
    const po = createPO(s, a, { lines: [{ item, qty, price: unit, link: d.link }] })
    offer.status = 'Diterima'
    return po.id
  }),
  'offer.reject': cmd({ id }, (s, a, d) => {
    central(a)
    const offer = find(s.offers, d.id, 'Penawaran')
    ensure(offer.status === 'Menunggu', 'Penawaran sudah ditinjau.')
    offer.status = 'Ditolak'
    notify(s, [s.supply[offer.item]!.supplier], 'Penawaran ditolak', offer.note, 'sdetail/' + offer.id)
  }),
  'po.create': cmd(
    { lines: list(row({ item: id, qty: num(1, 1e8), link: opt(id) }), 200, 1) },
    (s, a, d) => createPO(s, a, d).id,
  ),
  'po.receive': cmd(
    {
      id,
      lines: list(row({ item: id, good: id, bad: id }), 200, 1),
      freight: cash,
      reference: str(120),
      note: opt(reason),
      photo: opt(file),
    },
    (s, a, { id: n, ...d }) => receiveLines(s, a, poOf(s, n), d),
  ),
  'po.bill': cmd(
    { id, number: str(120), date, amount: cash, file: opt(file) },
    (s, a, { id: n, ...d }) => recordBill(s, a, poOf(s, n), d),
  ),
  'po.bill.void': cmd({ id, number: str(120), note: reason }, (s, a, d) => voidBill(s, a, poOf(s, d.id), d.number, d.note)),
  'po.pay': cmd(
    { id, amount: cash, date, reference: str(120), proof: opt(file), reason: opt(reason) },
    (s, a, { id: n, ...d }) => payPO(s, a, poOf(s, n), d),
  ),
  'po.revise': cmd({ id, item: id, qty: num(1, 1e8), price: cash, note: reason }, (s, a, d) => {
    const po = poOf(s, d.id),
      before = currency(poDue(po))
    revisePO(a, po, d.qty, d.price, d.note, d.item)
    log(s, a, 'Revisi PO', 'PO #' + po.id, {
      to: 'podetail/' + po.id,
      before,
      after: currency(poDue(po)),
      reason: d.note,
    })
  }),
  'po.finish': cmd({ id, act: one('Terima refund', 'Tutup sisa'), note: reason }, (s, a, d) => {
    const po = poOf(s, d.id),
      before = currency(poDue(po))
    if (d.act === 'Tutup sisa') closePO(a, po, d.note)
    else settlePO(a, po, d.note)
    log(s, a, d.act, 'PO #' + po.id, {
      to: 'podetail/' + po.id,
      before,
      after: currency(poDue(po)),
      reason: d.note,
    })
  }),
  'po.review': cmd({ id, reason: str(60), note: text }, (s, a, d) => {
    central(a)
    const po = poOf(s, d.id)
    ;(po.reviews ??= []).unshift({ reason: d.reason, note: d.note, at: Date.now() })
    log(s, a, 'Evaluasi pasokan', 'PO #' + po.id, {
      to: 'podetail/' + po.id,
      reason: d.reason + '. ' + d.note,
    })
  }),
  'po.letter': cmd({ id, version: num(0) }, (s, a, d) => {
    central(a)
    const po = poOf(s, d.id)
    ensure(po.versions.length === d.version, 'PO berubah. Buka kembali pesanan.')
    const known = po.letters?.find((x) => x.version === d.version)
    if (known) return known
    const letter = purchaseLetter(s, po, poLines(po))
    ;(po.letters ??= []).push(letter)
    return letter
  }),

  /* Pesan */
  'chat.read': cmd({ partner: id }, (s, a, d) => readChat(s, a, d.partner), true),
  'chat.send': cmd(
    {
      to: opt(id),
      text: opt(text),
      title: opt(str(120)),
      file: opt(file),
      order: opt(id),
      destination: opt(str(60)),
      popup: opt(bool),
    },
    (s, a, d) => sendChat(s, a, d),
  ),
  'chat.remove': cmd({ id }, (s, a, d) => removeChat(s, a, d.id)),
  'chat.broadcast': cmd(
    {
      to: list(id, 2000, 1),
      title: str(120),
      text,
      file: opt(file),
      destination: opt(str(60)),
      popup: bool,
    },
    (s, a, d) => {
      ensure(
        !a.role &&
          d.title.trim() &&
          d.text.trim() &&
          d.to.every((i) => {
            const x = s.accounts[i]
            return (
              x?.active &&
              !x.archived &&
              x.role > 0 &&
              x.role < 5 &&
              (!d.destination || permittedPage(x, d.destination))
            )
          }),
        'Penerima berubah. Periksa kembali daftar mitra.',
      )
      notify(s, d.to, d.title, d.text, 'mail', d.file, d.popup)
      Object.assign(s.messages[0]!, { destination: d.destination, broadcast: true, sender: a.id })
      log(s, a, 'Kirim siaran', d.title, { after: d.to.length + ' penerima' })
    },
  ),
  'message.read': cmd(
    { id },
    (s, a, d) => {
      ensure(find(s.messages, d.id, 'Pesan').to.includes(a.id), 'Pesan tidak tersedia.')
      markRead(a, d.id)
    },
    true,
  ),
  'message.dismiss': cmd(
    { id },
    (_, a, d) => {
      if (!a.dismissed?.includes(d.id)) (a.dismissed ??= []).push(d.id)
    },
    true,
  ),
}

export type Commands = typeof commands
export type CommandName = keyof Commands
export type CommandInput<K extends CommandName> = Parameters<Commands[K]['run']>[2]
export type CommandResult<K extends CommandName> = ReturnType<Commands[K]['run']>

/** Satu pintu untuk semua perubahan. Pelaku berasal dari sesi, tidak pernah dari masukan. */
export function execute<K extends CommandName>(s: State, actor: number, name: K, input: unknown): CommandResult<K> {
  ensure(Object.hasOwn(commands, name), 'Perintah tidak dikenal.')
  const a = s.accounts[actor]
  ensure(a && a.active && !a.archived && !a.pendingRecovery && !blocked(a, 'login', day()), denied)
  const c = commands[name] as unknown as Command
  ensure(input && typeof input === 'object' && !Array.isArray(input), 'Isian tidak valid.')
  return c.run(s, a, read(c.shape, input as Record<string, unknown>)) as CommandResult<K>
}
export { askHelp }
