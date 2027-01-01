import { blocked, canMonitor, canRead, type Account, type State, type Message, type Order, type Role } from './domain.ts'
export const labels: Record<string, string> = {
  home: 'Beranda',
  activity: 'Aktivitas',
  orders: 'Pesanan Saya',
  incoming: 'Pesanan Masuk',
  pos: 'POS',
  inventory: 'Inventori',
  team: 'Tim Saya',
  products: 'Produk',
  suppliers: 'Supplier',
  finance: 'Keuangan',
  promo: 'Promo',
  communication: 'Komunikasi',
  reports: 'Laporan',
  all: 'Semua Menu',
  account: 'Akun Saya',
  catalog: 'Katalog',
  basket: 'Keranjang',
  alerts: 'Notifikasi',
  invite: 'Undangan Saya',
  aff: 'Ajukan Afiliasi',
  packs: 'Penawaran Paket',
  mail: 'Kotak Masuk',
  supply: 'Katalog Saya',
  offers: 'Penawaran',
  po: 'Pesanan Masuk',
  help: 'Bantuan',
  detail: 'Detail produk',
  product: 'Data produk',
  stock: 'Detail stok',
  checkout: 'Checkout',
  order: 'Detail pesanan',
  proof: 'Bukti transfer',
  return: 'Ajukan retur',
  sale: 'Pembayaran POS',
  receipt: 'Struk penjualan',
  history: 'Riwayat POS',
  moves: 'Mutasi stok',
  count: 'Stok opname',
  cost: 'Catat biaya',
  newInvite: 'Ajukan calon',
  pack: 'Susun paket',
  newOffer: 'Ajukan Penawaran',
  edit: 'Produk pasokan',
  sdetail: 'Detail penawaran',
  podetail: 'Pesanan pembelian',
  profile: 'Kontak dan alamat',
  security: 'Keamanan',
  move: 'Perpindahan',
  member: 'Aktivitas anggota',
  potential: 'Potensi keuntungan',
  voucher: 'Voucher restok',
  send: 'Serahkan pesanan',
  message: 'Isi pesan',
  review: 'Verifikasi transfer',
  packdetail: 'Rincian paket',
  import: 'Impor katalog',
  bank: 'Rekening tujuan',
  branch: 'Detail cabang',
  application: 'Detail pengajuan',
  accounts: 'Kelola akun',
  importMembers: 'Impor mitra',
  ledger: 'Riwayat transaksi',
  journal: 'Jurnal',
  settings: 'Pengaturan perusahaan',
  vendor: 'Profil Supplier',
  access: 'Akses dan rekening',
  margin: 'HPP dan margin',
  reconcile: 'Rekonsiliasi bank',
  liability: 'Kewajiban Supplier',
  promolog: 'Riwayat promo',
  invoice: 'Invoice',
  new: 'POS',
  members: 'Mitra',
  addresses: 'Alamat',
  recovery: 'Pemulihan akses',
  newReturn: 'Penyelesaian retur',
  tracking: 'Pelacakan',
  user: 'Profil mitra',
}
export const icons: Record<string, string> = {
  home: 'House',
  activity: 'Bell',
  orders: 'ShoppingBag',
  incoming: 'Inbox',
  pos: 'ReceiptText',
  inventory: 'Boxes',
  team: 'Users',
  members: 'Users',
  products: 'Package',
  suppliers: 'Truck',
  finance: 'Wallet',
  promo: 'Bookmark',
  communication: 'Inbox',
  reports: 'ChartColumn',
  all: 'LayoutGrid',
  account: 'UserRound',
  catalog: 'Package',
  basket: 'ShoppingBag',
  alerts: 'Bell',
  invite: 'Users',
  aff: 'Users',
  packs: 'Bookmark',
  mail: 'Inbox',
  supply: 'Package',
  offers: 'Bookmark',
  po: 'ClipboardList',
  help: 'Headphones',
  journal: 'BookOpen',
}
/** Mitra membuka Keranjang dan Pesanan berdampingan, jadi ikonnya harus berbeda. */
export const iconFor = (role: Role, page: string) =>
  role && page === 'orders' ? 'ClipboardList' : (icons[page] ?? 'ClipboardList')
export const tabs: Record<string, string[]> = {
  orders: [
    'Semua pesanan',
    'Pesanan Masuk',
    'Restok Cabang',
    'Retur',
    'Pengalihan',
    'Bukti pembayaran',
    'Pengiriman',
    'Refund',
    'Riwayat',
  ],
  members: ['Cabang', 'Kepala Cabang', 'Leader', 'Agen', 'Semua Mitra', 'Pengajuan Masuk'],
  suppliers: [
    'Daftar Supplier',
    'Penawaran Masuk',
    'Buat pesanan pembelian',
    'Pesanan Pembelian',
    'Riwayat Pembelian',
  ],
  inventory: ['Persediaan', 'Mutasi stok', 'Stok opname', 'Karantina', 'Penerimaan', 'Pengeluaran'],
  communication: ['Pesan', 'Riwayat Siaran'],
  mail: ['Percakapan', 'Siaran'],
  reconcile: ['Belum diperiksa', 'Selisih', 'Terverifikasi'],
}
export function menu(r: Role): string[] {
  if (!r)
    return 'home orders pos products inventory suppliers members communication promo finance reports'.split(
      ' ',
    )
  if (r === 5) return 'home supply offers po finance alerts account'.split(' ')
  if (r === 6) return 'catalog basket orders help alerts account'.split(' ')
  return [
    'home',
    'catalog',
    'basket',
    'orders',
    ...(r === 1 ? ['incoming'] : []),
    'pos',
    'inventory',
    'finance',
    ...(r < 3 ? ['team'] : []),
    r === 4 ? 'aff' : 'invite',
    ...([1, 3, 4].includes(r) ? ['packs'] : []),
    'mail',
    'alerts',
    'account',
  ]
}
export function routes(r: Role) {
  const list = [...menu(r), 'all', 'account', 'profile', 'security', 'alerts', 'message']
  if (r !== 6) list.push('bank')
  if (r !== 5) list.push('detail', 'checkout', 'order', 'proof', 'return', 'invoice', 'tracking', 'basket')
  if (r < 5) list.push('history', 'moves', 'count', 'stock', 'cost', 'receipt', 'sale')
  if (r > 0 && r < 5) list.push('potential')
  if (r <= 3) list.push('newInvite')
  if (r <= 2) list.push('member')
  if (r === 2 || r === 3) list.push('move')
  if (r <= 1) list.push('journal', 'voucher', 'packs', 'packdetail', 'pack', 'review', 'send', 'newReturn')
  if (r === 3 || r === 4) list.push('packdetail')
  if (r === 5 || r === 0) list.push('sdetail', 'podetail', 'import', 'edit')
  if (r === 5) list.push('newOffer')
  if (r === 6) list.push('addresses')
  if (!r)
    list.push(
      'activity',
      'product',
      'new',
      'branch',
      'application',
      'accounts',
      'importMembers',
      'ledger',
      'settings',
      'vendor',
      'access',
      'margin',
      'reconcile',
      'liability',
      'promolog',
      'recovery',
      'user',
    )
  return new Set(list)
}
/** Judul halaman Admin sama dengan nama menunya, supaya orang tahu ia tiba di tempat yang benar. */
const adminTitles: Record<string, string> = {
  import: 'Impor produk',
  packs: 'Paket mitra',
  reconcile: 'Cek mutasi bank',
  liability: 'Tagihan supplier',
  voucher: 'Voucher restok',
}
export const title = (r: Role, p: string) =>
  !r && p === 'member'
    ? 'Profil mitra'
    : !r && p === 'orders'
      ? 'Pesanan'
      : !r && p === 'newInvite'
        ? 'Ajukan Mitra'
        : (!r && adminTitles[p]) || (labels[p] ?? 'Akses ditolak')

type MenuItem = { path: string; label: string; icon: string }
export function sections(role: Role) {
  const permitted = routes(role)
  function item(path: string, label?: string): MenuItem {
    const page = path.split('?')[0]!
    return { path, label: label ?? title(role, page), icon: icons[page] ?? 'ClipboardList' }
  }
  if (role !== 0) {
    const extra =
      role === 6
        ? ['addresses', 'profile', 'security']
        : role === 5
          ? ['newOffer', 'import', 'profile', 'bank', 'security']
          : [
              'history',
              'moves',
              'count',
              'cost',
              'potential',
              'journal',
              'voucher',
              'newInvite',
              'pack',
              'move',
              'bank',
              'profile',
              'security',
            ]
    return [
      {
        heading: '',
        entries: [...new Set([...menu(role), ...extra])].filter((x) => permitted.has(x)).map((x) => item(x)),
      },
    ]
  }
  const group = (heading: string, entries: MenuItem[]) => ({
    heading,
    entries: entries.filter((x) => permitted.has(x.path.split('?')[0]!)),
  })
  const section = (key: string, idx: number, label?: string) =>
    item(key + '?tab=' + idx, label ?? tabs[key]![idx])
  return [
    group('Perlu perhatian', [
      item('orders?tab=5&queue=proof', 'Bukti Bayar Perlu Diverifikasi'),
      item('orders?tab=1&queue=review', 'Pesanan Perlu Ditinjau'),
      section('members', 5),
    ]),
    group('Penjualan', [
      item('home'),
      item('orders'),
      section('orders', 1),
      item('pos'),

      item('ledger'),
      item('history'),
      section('orders', 4),
      section('orders', 6),
      section('orders', 7),
      section('orders', 8),
    ]),
    group('Mitra', [
      section('members', 4),
      section('members', 0),
      item('newInvite', 'Ajukan Mitra'),
      item('accounts'),
      item('importMembers'),
      item('packs', 'Paket mitra'),
    ]),
    group('Produk dan stok', [
      item('products?tab=0', 'Daftar produk'),
      section('inventory', 0),
      section('inventory', 1),
      section('inventory', 2),
      section('inventory', 3),
      section('inventory', 4, 'Penerimaan stok'),
      section('inventory', 5, 'Pengeluaran stok'),
      section('orders', 2),
      section('orders', 3),
      item('import', 'Impor produk'),
      item('products?tab=1', 'Riwayat harga'),
    ]),
    group(
      'Supplier',
      [0, 1, 2, 3, 4].map((i) => section('suppliers', i)),
    ),
    group('Komunikasi', [
      item('communication'),
      section('communication', 1),
      item('activity?tab=0', 'Notifikasi'),
      item('activity?tab=1', 'Aktivitas'),
      item('activity?tab=2', 'Jejak audit'),
    ]),
    group('Promo', [item('promo'), item('promolog')]),
    group(
      'Keuangan dan laporan',
      ['finance', 'journal', 'reports', 'voucher', 'margin', 'reconcile', 'liability'].map((x) => item(x)),
    ),
    group(
      'Akun dan akses',
      ['account', 'settings', 'access', 'recovery'].map((x) => item(x)),
    ),
  ]
}

// Pertahankan nomor tab lama pada tautan pesan, ekspor dan pintasan.
export type AdminChild = { path: string; label: string }
const childrenFor = (page: string, indexes: number[]): AdminChild[] =>
  indexes.map((i) => ({ path: page + '?tab=' + i, label: tabs[page]![i]! }))
export const adminGroups: Record<string, AdminChild[]> = {
  products: [
    { path: 'products?tab=0', label: 'Daftar produk' },
    { path: 'import', label: 'Impor produk' },
    { path: 'products?tab=1', label: 'Riwayat harga' },
  ],
  inventory: childrenFor('inventory', [0, 1, 2, 3]),
  suppliers: [...childrenFor('suppliers', [0, 1]), { path: 'suppliers?tab=3', label: 'Pembelian' }],
  members: [
    ...childrenFor('members', [4, 0, 5]),
    { path: 'accounts', label: 'Kelola akun' },
    { path: 'packs', label: 'Paket mitra' },
  ],
  finance: [
    { path: 'finance', label: 'Ringkasan' },
    { path: 'reconcile', label: 'Cek mutasi bank' },
    { path: 'liability', label: 'Tagihan supplier' },
    { path: 'voucher', label: 'Voucher restok' },
    { path: 'finance?tab=1', label: 'Pengeluaran' },
    { path: 'journal', label: 'Jurnal' },
  ],
  reports: [
    { path: 'reports', label: 'Laporan transaksi' },
    { path: 'margin', label: 'HPP dan margin' },
  ],
}
export function hasModuleHome(role: Role, page: string) {
  return role
    ? role < 5 && page === 'inventory'
    : ['members', 'inventory', 'products', 'suppliers'].includes(page)
}
export const adminDetailParent: Record<string, string> = {
  detail: 'products?tab=0',
  product: 'products?tab=0',
  stock: 'inventory?tab=0',
  branch: 'members?tab=0',
  pack: 'packs',
  cost: 'finance?tab=1',
  podetail: 'suppliers?tab=3',
  member: 'members?tab=4',
  application: 'members?tab=5',
  importMembers: 'accounts',
  vendor: 'suppliers?tab=0',
  sdetail: 'suppliers?tab=1',
}
export const adminParents: Record<string, string> = {
  ...Object.fromEntries(Object.entries(adminDetailParent).map(([key, path]) => [key, path.split('?')[0]!])),

  import: 'products',
  newInvite: 'members',
  accounts: 'members',
  importMembers: 'members',
  pack: 'members',
  packs: 'members',
  podetail: 'suppliers',
  moves: 'inventory',
  count: 'inventory',
  order: 'orders',
  review: 'orders',
  proof: 'orders',
  reconcile: 'finance',
  journal: 'finance',
  liability: 'finance',
  margin: 'reports',
  voucher: 'finance',
  ledger: 'activity',
  cost: 'finance',
  settings: 'account',
  access: 'account',
  recovery: 'account',
  promolog: 'promo',
  history: 'pos',
  receipt: 'pos',
  new: 'pos',
  profile: 'account',
  bank: 'account',
  security: 'account',
  message: 'activity',
}

// Kelompok sidebar mitra. Supplier dan Pelanggan cukup satu tingkat.
const partnerGroups: Record<string, AdminChild[]> = {
  inventory: [
    { path: 'inventory?tab=0', label: 'Persediaan' },
    { path: 'moves', label: 'Mutasi stok' },
    { path: 'count', label: 'Stok opname' },
  ],
  finance: [
    { path: 'finance', label: 'Ringkasan' },
    { path: 'potential', label: 'Potensi keuntungan' },
    { path: 'cost', label: 'Catat biaya' },
    { path: 'voucher', label: 'Voucher restok' },
    { path: 'journal', label: 'Jurnal' },
  ],
}
const partnerParents: Record<string, string> = {
  detail: 'catalog',
  basket: 'catalog',
  checkout: 'basket',
  order: 'orders',
  sale: 'pos',
  history: 'pos',
  receipt: 'history',
  moves: 'inventory',
  count: 'inventory',
  stock: 'inventory',
  cost: 'finance',
  potential: 'finance',
  journal: 'finance',
  voucher: 'finance',
  newInvite: 'invite',
  member: 'team',
  pack: 'packs',
  packdetail: 'packs',
  move: 'account',
  profile: 'account',
  bank: 'account',
  security: 'account',
  addresses: 'account',
  message: 'alerts',
  newOffer: 'offers',
  sdetail: 'offers',
  podetail: 'po',
  import: 'supply',
  edit: 'supply',
}
// Halaman anak pesanan memakai nomor pesanan yang sama di URL.
const orderPages = ['proof', 'return', 'tracking', 'invoice', 'review', 'send', 'newReturn']

export const groupsFor = (role: Role) => (role === 0 ? adminGroups : role < 5 ? partnerGroups : {})

/** Tujuan utama yang harus menyala ketika sebuah halaman terbuka. */
export function groupOf(role: Role, page: string): string {
  if (!role) return adminParents[page] ?? page
  if (role === 1 && (page === 'orders' || page === 'order' || orderPages.includes(page))) return 'incoming'
  if (orderPages.includes(page)) return 'orders'
  if (page === 'receipt') return 'pos'
  if (page === 'basket' || page === 'checkout') return role === 6 ? 'basket' : 'catalog'
  return partnerParents[page] ?? page
}

/** Induk untuk tombol Kembali ketika halaman dibuka dari tautan langsung. */
export function parentPath(
  role: Role,
  page: string,
  id: number,
  tab: string | null,
  compact: boolean,
): string | undefined {
  if (page === 'inventory' && (tab === '4' || tab === '5')) return role ? 'moves' : 'inventory?tab=1'
  if (compact && tab !== null && (hasModuleHome(role, page) || page === 'finance')) return page
  if (!role) return adminDetailParent[page] ?? adminParents[page]
  if (orderPages.includes(page) && id) return 'order/' + id
  return role === 6 && page === 'basket' ? undefined : partnerParents[page]
}

type Shell = {
  /** Menu bawah HP. `action` adalah tombol Cepat. */
  bottom: string[]
  /** Isi tombol Cepat. Hanya untuk memulai pekerjaan baru. */
  quick: (readonly [path: string, label: string])[]
  /** Pintasan Beranda. */
  pins: string[]
  /** Tujuan di Semua Menu. */
  menu: string[]
}
const words = (text: string) => text.split(' ')
export function shell(role: Role): Shell {
  if (role === 0)
    return {
      bottom: words('home activity action inventory account'),
      quick: [
        ['finance', 'Keuangan'],
        ['newInvite', 'Ajukan Mitra'],
        ['pos', 'POS'],
        ['members?tab=0', 'Cabang'],
      ],
      pins: words('products finance suppliers promo communication reports members all'),
      menu: words(
        'orders pos members communication products inventory suppliers promo finance reports activity account',
      ),
    }
  if (role === 5)
    return {
      bottom: words('home supply action po account'),
      quick: [
        ['newOffer', 'Ajukan Penawaran'],
        ['edit/new', 'Tambah barang'],
        ['import', 'Impor'],
      ],
      pins: words('offers import finance all'),
      menu: words('supply offers po import finance bank alerts account'),
    }
  if (role === 6)
    return {
      bottom: words('catalog basket orders account'),
      quick: [],
      pins: [],
      menu: words('catalog basket orders addresses help alerts security account'),
    }
  const branch = role === 1
  return {
    bottom: ['home', branch ? 'incoming' : 'orders', 'action', 'inventory', 'account'],
    quick: [
      ['pos', 'POS'],
      ['catalog', 'Belanja stok'],
      ['cost', 'Catat biaya'],
      role === 4 ? ['aff', 'Ajukan Afiliasi'] : ['newInvite', 'Ajukan calon'],
    ],
    pins: words(
      branch
        ? 'catalog basket finance team packs voucher mail all'
        : role === 2
          ? 'catalog basket finance potential team invite mail all'
          : 'catalog basket finance potential packs ' + (role === 3 ? 'invite' : 'history') + ' mail all',
    ),
    menu: words(
      (branch ? 'incoming ' : '') +
        'orders catalog basket pos history inventory finance potential ' +
        {
          1: 'voucher team invite packs',
          2: 'team invite move',
          3: 'invite packs move',
          4: 'aff packs',
        }[role as 1 | 2 | 3 | 4] +
        ' mail alerts account',
    ),
  }
}

/** Label pendek untuk ruang sempit. Judul halaman tetap memakai title(). */
export function shortTitle(role: Role, path: string) {
  if (path === 'account') return 'Akun'
  if (path === 'supply') return 'Katalog'
  if (['orders', 'incoming', 'po'].includes(path)) return 'Pesanan'
  return title(role, path)
}
export function childOf(role: Role, page: string, tab: number) {
  if (!role) return adminChild(page, tab)
  if (page === 'inventory' && (tab === 4 || tab === 5)) return childrenFor('inventory', [tab])[0]
  if (page === 'inventory') return groupsFor(role)[page]?.[tab === 1 ? 1 : tab === 2 ? 2 : 0]
  if (page === 'finance') return groupsFor(role)[page]?.[0]
  return undefined
}
export function adminChild(page: string, tab: number) {
  if (page === 'members' && tab >= 1 && tab <= 3) return adminGroups.members![0]
  if (page === 'finance' && !tab) return adminGroups.finance![0]
  if (page === 'reports') return adminGroups.reports![0]
  if (page === 'suppliers' && tab === 4) return adminGroups.suppliers![2]
  if (page === 'suppliers' && tab === 2) return { path: 'suppliers?tab=2', label: 'Buat pesanan pembelian' }
  if (page === 'inventory' && (tab === 4 || tab === 5)) return childrenFor('inventory', [tab])[0]
  return adminGroups[page]?.find((entry) => entry.path === page + '?tab=' + tab)
}

export function permittedPage(a: Account, path: string) {
  const p = path.split(/[/?]/)[0]!
  const right: Record<string, string> = {
    newInvite: 'invite',
    ...(!a.role
      ? { cost: 'finance', packs: 'team', branch: 'team', application: 'team', accounts: 'team', importMembers: 'invite', ledger: 'activity' }
      : {}),
    member: 'team',
    members: 'team',
    pack: 'team',
    stock: 'inventory',
    product: 'products',
    journal: 'finance',
    checkout: 'orders',
    basket: 'orders',
    buy: 'orders',
    new: 'orders',
    sale: 'pos',
    history: 'pos',
    receipt: 'pos',
    incoming: 'orders',
    review: 'orders',
    send: 'orders',
    order: 'orders',
    invoice: 'orders',
    proof: 'orders',
    tracking: 'orders',
    return: 'orders',
    newReturn: 'orders',
    promolog: 'promo',
  }
  if (!a.role && blocked(a, p)) return false
  if (!a.role && ['new', 'basket', 'checkout'].includes(p) && blocked(a, 'pos')) return false
  return routes(a.role).has(p) && !blocked(a, right[p] ?? p)
}
export function messagesFor(s: State, a: Account) {
  // Halaman yang sama ditanyakan ribuan kali, jadi jawabannya disimpan selama satu penyaringan.
  const known = new Map<string, boolean>()
  const may = (route: string) => {
    const page = route.split(/[/?]/)[0]!
    if (!known.has(page)) known.set(page, permittedPage(a, page))
    return known.get(page)!
  }
  let orders: Map<number, Order> | undefined
  return s.messages.filter((m: Message) => {
    // Pesan dari mitra dibuka Admin Pusat di Komunikasi.
    if (!a.role && m.route === 'mail') return m.to.includes(a.id) && !m.removedAt && may('communication')
    if (!m.to.includes(a.id) || !may(m.route)) return false
    const [p, id] = m.route.split(/[/?]/)
    const i = Number(id)
    if (p === 'member') return !!s.accounts[i] && canMonitor(a, s.accounts[i]!)
    if (p === 'order') {
      orders ??= new Map(s.orders.map((o) => [o.id, o]))
      const o = orders.get(i)
      return !!o && canRead(a, o)
    }
    if (p === 'podetail') return s.purchases.some((o) => o.id === i && (!a.role || o.supplier === a.id))
    if (p === 'sdetail')
      return s.offers.some((o) => o.id === i && (!a.role || s.supply[o.item]?.supplier === a.id))
    if (p === 'packdetail')
      return s.packs.some((o) => o.id === i && o.to === a.id && o.status !== 'Dibatalkan')
    return true
  })
}
