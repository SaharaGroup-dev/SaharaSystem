import {
  blocked,
  canMonitor,
  canRead,
  type Account,
  type State,
  type Message,
  type Role,
} from './domain.ts'
export const labels: Record<string, string> = {
  home: 'Beranda',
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
  ledger: 'Riwayat transaksi',
  settings: 'Pengaturan perusahaan',
  vendor: 'Profil Supplier',
  access: 'Akses dan rekening',
  margin: 'HPP dan margin',
  reconcile: 'Rekonsiliasi bank',
  liability: 'Kewajiban Supplier',
  promolog: 'Riwayat promo',
  invoice: 'Invoice',
  new: 'Pesanan Baru',
  members: 'Mitra',
  addresses: 'Alamat',
  recovery: 'Pemulihan akses',
  newReturn: 'Penyelesaian retur',
  tracking: 'Pelacakan',
  user: 'Profil mitra',
}
export const icons: Record<string, string> = {
  home: 'House',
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
}
export const tabs: Record<string, string[]> = {
  orders: [
    'Pesanan Baru',
    'Pesanan Masuk',
    'Restok Cabang',
    'Retur',
    'Pengalihan',
    'Bukti pembayaran',
    'Pengiriman',
    'Refund',
    'Riwayat',
  ],
  members: ['Cabang', 'Kepala Cabang', 'Leader', 'Agen', 'Semua Mitra', 'Pengajuan'],
  suppliers: [
    'Daftar Supplier',
    'Penawaran Masuk',
    'Buat Pesanan',
    'Pesanan Pembelian',
    'Riwayat Pembelian',
  ],
  inventory: ['Persediaan', 'Mutasi stok', 'Stok opname', 'Karantina', 'Penerimaan', 'Pengeluaran'],
  communication: ['Pesan', 'Riwayat Siaran'],
  reconcile: ['Belum diperiksa', 'Selisih', 'Terverifikasi'],
}
export function menu(r: Role): string[] {
  if (!r)
    return 'home orders pos inventory members products suppliers finance promo communication reports'.split(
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
  if (r < 5) list.push('history', 'moves', 'count', 'cost', 'receipt', 'sale')
  if (r > 0 && r < 5) list.push('potential')
  if (r <= 3) list.push('newInvite')
  if (r <= 2) list.push('member')
  if (r === 2 || r === 3) list.push('move')
  if (r <= 1) list.push('voucher', 'packs', 'packdetail', 'pack', 'review', 'send', 'newReturn')
  if (r === 3 || r === 4) list.push('packdetail')
  if (r === 5 || r === 0) list.push('sdetail', 'podetail', 'import', 'edit')
  if (r === 5) list.push('newOffer')
  if (r === 6) list.push('addresses')
  if (!r)
    list.push(
      'new',
      'branch',
      'application',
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
export const title = (r: Role, p: string) =>
  !r && p === 'member'
    ? 'Profil mitra'
    : !r && p === 'orders'
      ? 'Pesanan'
      : !r && p === 'newInvite'
        ? 'Form Pengajuan Mitra'
        : !r && p === 'voucher'
          ? 'Voucher restok cabang'
          : (labels[p] ?? 'Akses ditolak')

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
        entries: [...new Set([...menu(role), ...extra])]
          .filter((x) => permitted.has(x))
          .map((x) => item(x)),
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
      item('newInvite', 'Pengajuan Mitra'),
    ]),
    group('Penjualan', [
      item('home'),
      item('orders'),
      item('pos'),
      item('new'),
      item('ledger'),
      item('history'),
      section('orders', 4),
      section('orders', 6),
      section('orders', 7),
      section('orders', 8),
    ]),
    group('Produk dan pasokan', [
      item('products'),
      item('inventory'),
      item('suppliers'),
      item('promo'),
      section('orders', 2),
      section('orders', 3),
      section('inventory', 2),
      section('inventory', 1),
      section('inventory', 3),
      section('suppliers', 1),
      section('suppliers', 3),
      section('suppliers', 4),
      section('inventory', 4, 'Penerimaan stok'),
      section('inventory', 5, 'Pengeluaran stok'),
      item('promolog'),
      section('suppliers', 2, 'Buat pesanan Supplier'),
      item('import', 'Impor produk'),
      item('products?tab=1', 'Riwayat harga'),
    ]),
    group('Mitra dan komunikasi', [
      item('members'),
      item('communication'),
      ...tabs.members!.map((_, i) => section('members', i, i === 5 ? 'Pengajuan Masuk' : undefined)),
      section('communication', 1),
    ]),
    group(
      'Keuangan dan akun',
      [
        'finance',
        'account',
        'reports',
        'settings',
        'voucher',
        'margin',
        'access',
        'reconcile',
        'liability',
        'recovery',
        'alerts',
      ].map((x) => item(x)),
    ),
  ]
}

export function permittedPage(a: Account, path: string) {
  const p = path.split(/[/?]/)[0]!
  const right: Record<string, string> = {
    newInvite: 'invite',
    member: 'team',
    members: 'team',
    pack: 'team',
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
  if (!a.role && ['new', 'basket', 'checkout'].includes(p) && blocked(a, 'pos')) return false
  return routes(a.role).has(p) && !blocked(a, right[p] ?? p)
}
export function messagesFor(s: State, a: Account) {
  return s.messages.filter((m: Message) => {
    if (!m.to.includes(a.id) || !permittedPage(a, m.route)) return false
    const [p, id] = m.route.split(/[/?]/)
    const i = Number(id)
    if (p === 'member') return !!s.accounts[i] && canMonitor(a, s.accounts[i]!)
    if (p === 'order') return s.orders.some((o) => o.id === i && canRead(a, o))
    if (p === 'podetail') return s.purchases.some((o) => o.id === i && (!a.role || o.supplier === a.id))
    if (p === 'sdetail')
      return s.offers.some((o) => o.id === i && (!a.role || s.supply[o.item]?.supplier === a.id))
    if (p === 'packdetail')
      return s.packs.some((o) => o.id === i && o.to === a.id && o.status !== 'Dibatalkan')
    return true
  })
}
