import { toTop } from './turn'
import { branchNames } from '@ara/core/catalog'
import { available, stock, key, canMonitor, personas, type Role } from '@ara/core/domain'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { unreadChats } from '@ara/core/messaging'
import {
  groupOf,
  groupsFor,
  iconFor,
  messagesFor,
  permittedPage,
  sections,
  shell,
  shortTitle,
  title,
} from '@ara/core/navigation'
import { useSite } from './site'
import { Empty, Face, Icon, useFilter, useScreen } from './ui'

const pictures: Record<string, number> = {
  home: 7,
  all: 7,
  orders: 5,
  new: 2,
  newInvite: 13,
  accounts: 17,
  importMembers: 10,
  packs: 3,
  members: 12,
  products: 3,
  inventory: 10,
  'finance?tab=1': 6,
  cost: 6,
  'members?tab=0': 1,
  'members?tab=4': 12,
  'products?tab=0': 3,
  'inventory?tab=0': 3,
  'suppliers?tab=0': 4,
  finance: 0,
  journal: 9,
  margin: 6,
  liability: 2,
  suppliers: 4,
  promo: 15,
  reports: 14,
  history: 9,
  ledger: 9,
  settings: 17,
  access: 17,
  account: 17,
  activity: 9,
  recovery: 17,
  voucher: 15,
  reconcile: 1,
  import: 10,
  promolog: 9,
  'orders?tab=5&queue=proof': 1,
  'orders?tab=1&queue=review': 9,
  'orders?tab=1': 10,
  'orders?tab=2': 10,
  'orders?tab=3': 16,
  'orders?tab=4': 4,
  'orders?tab=5': 1,
  'orders?tab=6': 4,
  'orders?tab=7': 15,
  'orders?tab=8': 9,
  'inventory?tab=1': 9,
  'inventory?tab=2': 2,
  'inventory?tab=3': 8,
  'inventory?tab=4': 10,
  'inventory?tab=5': 4,
  'members?tab=5': 2,
  'suppliers?tab=1': 15,
  'suppliers?tab=2': 5,
  'suppliers?tab=3': 2,
  'suppliers?tab=4': 9,
  'activity?tab=0': 8,
  'activity?tab=2': 17,
  'products?tab=1': 9,
  catalog: 3,
  basket: 5,
  incoming: 4,
  potential: 14,
  team: 12,
  invite: 13,
  aff: 13,
  move: 4,
  alerts: 9,
  help: 11,
  addresses: 4,
  bank: 1,
  security: 17,
  moves: 9,
  count: 2,
  supply: 3,
  offers: 9,
  newOffer: 9,
  po: 4,
  edit: 3,
}
// Mitra membeli dan menjual, jadi pesanan pembelian dan paket butuh gambar yang berbeda dari Admin.
const partnerPictures: Record<string, number> = { orders: 2, packs: 10 }
export function Picture({ path }: { path: string }) {
  const { a } = useScreen()
  const base = path.split('?')[0]!
  if (base === 'pos') return <img width={40} height={40} alt="" src="/aset/kasir.svg" />
  if (base === 'communication' || base === 'mail')
    return (
      <span className="d20-chat" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    )
  return (
    <img
      alt=""
      width={40}
      height={40}
      src={
        '/aset/icon' +
        ((a.role ? partnerPictures[base] : undefined) ?? pictures[path] ?? pictures[base] ?? 2) +
        '.webp'
      }
    />
  )
}
const shortNames: Record<string, string> = {
  'orders?tab=5&queue=proof': 'Cek pembayaran',
  'orders?tab=1&queue=review': 'Tinjau pesanan',
  packs: 'Paket mitra',

  'inventory?tab=4': 'Stok masuk',
  'inventory?tab=5': 'Stok keluar',
  'suppliers?tab=3': 'Pesanan PO',
  'suppliers?tab=4': 'Riwayat PO',
  'orders?tab=5': 'Bukti bayar',
  'members?tab=1': 'Kepala cabang',
  reconcile: 'Cek mutasi',
  settings: 'Pengaturan',
  liability: 'Tagihan supplier',
  promolog: 'Riwayat promo',
  recovery: 'Pulihkan akses',
  access: 'Hak akses',
  voucher: 'Voucher restok',
  orders: 'Pesanan',
  'orders?tab=8': 'Riwayat pesanan',
  history: 'Riwayat POS',
  margin: 'HPP & margin',
  'communication?tab=1': 'Riwayat siaran',
}
const keywords: Record<string, string[]> = {
  'activity?tab=1': ['riwayat', 'riwayat transaksi', 'riwayat aktivitas'],
  'activity?tab=2': ['log', 'riwayat perubahan', 'audit'],
  journal: ['neraca saldo', 'tutup bulan', 'akuntansi', 'debit kredit'],
  'suppliers?tab=3': ['pembelian', 'po aktif'],
  'suppliers?tab=4': ['po selesai', 'pembelian selesai'],
  finance: ['uang'],
  'finance?tab=1': ['biaya operasional'],
  'communication?tab=1': ['riwayat komunikasi'],
  'orders?tab=8': ['riwayat'],
  'inventory?tab=4': ['barang masuk', 'catat masuk'],
  'inventory?tab=5': ['barang keluar', 'catat keluar'],
  reconcile: ['cek mutasi bank'],
  'members?tab=4': ['mitra', 'daftar mitra', 'cari mitra', 'direktori', 'anggota', 'jaringan'],
  'members?tab=0': ['daftar cabang', 'tim cabang'],
  'members?tab=5': ['pengajuan mitra', 'persetujuan', 'tinjau pengajuan'],
  newInvite: ['mitra baru', 'tambah agen', 'tambah mitra', 'ajukan agen', 'undang', 'daftar agen baru'],
  accounts: ['akun', 'status akun', 'aktifkan akun', 'nonaktifkan', 'tangguhkan', 'daftar akun', 'pengguna'],
  importMembers: ['excel', 'upload mitra', 'unggah mitra', 'buat akun', 'template mitra', 'impor akun'],
  packs: ['pantau paket'],
  'inventory?tab=0': ['inventori', 'stok barang', 'gudang'],
  'suppliers?tab=0': ['supplier', 'pemasok'],
  'products?tab=0': ['produk', 'barang'],
  'suppliers?tab=2': ['buat po', 'buat pesanan supplier'],
}
const partnerKeywords: Record<string, string[]> = {
  catalog: ['belanja stok', 'restok', 'produk', 'beli'],
  incoming: ['pesanan agen', 'tinjau'],
  pos: ['kasir', 'jual'],
  moves: ['riwayat stok', 'barang masuk', 'barang keluar'],
  count: ['hitung stok', 'opname'],
  cost: ['pengeluaran', 'biaya operasional'],
  finance: ['uang', 'kas', 'laba'],
  potential: ['margin', 'untung'],
  journal: ['neraca saldo', 'tutup bulan', 'akuntansi'],
  newInvite: ['undang', 'tambah agen', 'mitra baru', 'daftar agen'],
  team: ['anggota', 'jaringan', 'mitra'],
  packs: ['paket'],
  mail: ['pesan', 'chat', 'admin pusat', 'siaran'],
  bank: ['rekening'],
  security: ['sandi', 'kata sandi', 'password'],
  profile: ['profil', 'alamat', 'nomor hp'],
  history: ['struk', 'nota', 'penjualan'],
  supply: ['barang', 'harga pasokan'],
  po: ['pesanan pusat', 'kirim'],
  help: ['customer service', 'bantuan'],
}
const searchShortcuts = [
  { path: 'members?tab=1', label: 'Kepala Cabang' },
  { path: 'members?tab=2', label: 'Leader' },
  { path: 'members?tab=3', label: 'Agen' },
  { path: 'pack', label: 'Tawarkan paket' },
  { path: 'finance?tab=1', label: 'Pengeluaran' },
  { path: 'cost', label: 'Catat biaya' },
  { path: 'communication?compose=1', label: 'Siaran baru' },
  { path: 'profile', label: 'Kontak dan alamat' },
  { path: 'security', label: 'Keamanan' },
  { path: 'bank', label: 'Rekening tujuan' },
]
function searchRank(role: Role, path: string, label: string, term: string) {
  const aliases = role ? partnerKeywords[path] : [shortNames[path], ...(keywords[path] ?? [])]
  const names = [label, ...(aliases ?? [])].map((s) => s?.toLowerCase())
  if (names.includes(term)) return 0
  if (names.some((s) => s?.startsWith(term))) return 1
  return names.some((s) => s?.includes(term)) ? 2 : 3
}

function searchParent(role: Role, path: string) {
  const page = path.split('?')[0]!
  if (!role && page === 'activity') return path.endsWith('=0') ? 'Aktivitas' : 'Riwayat'
  if (shell(role).menu.includes(page)) return path === page ? '' : title(role, page)
  const group = groupOf(role, page)
  return group === page ? '' : group === 'account' ? 'Akun' : title(role, group)
}

export function MenuGrid({ full = false }: { full?: boolean }) {
  const { s, a, go, compact } = useScreen()
  const frame = shell(a.role)
  const [query, search] = useFilter('menuQuery')
  // Angka hanya untuk hal yang menunggu dibuka oleh pemilik akun ini.
  const waiting: Record<string, number> = a.role
    ? {
        basket: Object.keys(a.cart).length,
        mail: messagesFor(s, a).filter((m) => m.route === 'mail' && !a.read.includes(m.id)).length,
        packs: s.packs.filter(
          (x) => x.to === a.id && x.status === 'Baru' && !x.viewed && x.expires > Date.now(),
        ).length,
      }
    : { communication: unreadChats(s, a) }
  const term = full ? query.trim().toLowerCase().replace(/\s+/g, ' ') : ''
  const entries = term
    ? [...sections(a.role).flatMap((group) => group.entries), ...(a.role ? [] : searchShortcuts)]
        .filter(({ path }) => path !== 'ledger' && permittedPage(a, path))
        .map((item) => ({ ...item, rank: searchRank(a.role, item.path, item.label, term) }))
        .filter(({ rank }) => rank < 3)
        .sort((a, b) => a.rank - b.rank)
    : (full ? frame.menu : frame.pins)
        // Di layar lebar semua tujuan sudah ada di sidebar.
        .filter((path) => permittedPage(a, path) && (compact || path !== 'all'))
        .map((path) => ({ path, label: path === 'account' ? 'Akun' : title(a.role, path) }))
  return (
    <div className={full ? 'd20-all' : 'd20-pins'}>
      {full && (
        <div className="d20-find">
          <label>
            <Icon name="Search" size={18} />
            <input
              type="search"
              id="admin-find"
              aria-label="Cari menu"
              placeholder="Cari menu atau fitur"
              value={query}
              onChange={(e) => {
                search(e.target.value)
                const menu = e.currentTarget.closest('.d20-all')
                if (menu && menu.getBoundingClientRect().top < 0) menu.scrollIntoView({ behavior: 'instant' })
              }}
            />
          </label>
        </div>
      )}
      {!!entries.length && (
        <section className="d20-group" aria-label={term ? 'Hasil pencarian' : 'Menu utama'}>
          {term && <h2>Hasil pencarian</h2>}
          <div className={'d20-grid' + (term ? ' menu-results' : '')}>
            {entries.map(({ path, label }) => {
              const name = a.role ? label : (shortNames[path] ?? label)
              const parent = term ? searchParent(a.role, path) : ''
              const count = waiting[path] ?? 0
              return (
                <button
                  key={path}
                  aria-label={name}
                  aria-describedby={count ? 'tunggu-' + path : undefined}
                  onClick={() => go(path)}
                  title={label}
                >
                  <Picture path={path} />
                  {count > 0 && <Badge id={'tunggu-' + path} count={count} />}
                  <span>{name}</span>
                  {parent && <small>{parent}</small>}
                </button>
              )
            })}
          </div>
        </section>
      )}
      {!entries.length && (
        <Empty kind="search">
          Menu tidak ditemukan.{' '}
          <button className="link" onClick={() => search('')}>
            Hapus pencarian
          </button>
        </Empty>
      )}
    </div>
  )
}

/** Lencana angka. Pembaca layar mendengar kalimat utuh, bukan angka saja. */
export function Badge({ id, count, unit = 'menunggu' }: { id: string; count: number; unit?: string }) {
  return (
    <i className="badge">
      <span aria-hidden="true">{count > 99 ? '99+' : count}</span>
      <span id={id} className="sr-only">
        {count} {unit}
      </span>
    </i>
  )
}

/** Satu pintu untuk akun dan keluar. Tema ikut masuk ke sini hanya di layar HP. */
export function ProfileMenu({ night, toggle }: { night?: boolean; toggle?: () => void }) {
  const { a, go, leave } = useScreen()
  const { open } = useSite()
  const popup = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <div className="d20-avatar">
      <button ref={trigger} aria-label="Menu profil" popoverTarget="profile-short">
        <Face name={a.name} />
      </button>
      <div
        id="profile-short"
        ref={popup}
        popover="auto"
        className="d20-profile"
        onBeforeToggle={(e) => {
          if (e.newState === 'open') {
            const box = trigger.current!.getBoundingClientRect(),
              { style } = e.currentTarget
            // Di kaki sidebar menunya membuka ke atas, di kepala halaman ke bawah.
            const low = box.top > innerHeight / 2
            style.top = low ? 'auto' : box.bottom + 6 + 'px'
            style.bottom = low ? innerHeight - box.top + 6 + 'px' : 'auto'
            style.left = low ? Math.max(12, box.left) + 'px' : 'auto'
            style.right = low ? 'auto' : Math.max(12, innerWidth - box.right) + 'px'
          }
        }}
      >
        <strong>
          {a.name}
          {!!a.role && <small>{personas[a.role]}</small>}
        </strong>
        <button
          onClick={() => {
            popup.current?.hidePopover()
            go('account')
          }}
        >
          <Icon name="UserRound" />
          Akun
        </button>
        {toggle && <button aria-label="Ganti tema" role="switch" aria-checked={night} onClick={toggle}>
          <svg
            aria-hidden="true"
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M20.9 13a9 9 0 0 1-10-10A9 9 0 1 0 20.9 13Z" />
          </svg>
          Tema gelap
          <span className="d20-switch" />
        </button>}
        <button
          onClick={() => {
            popup.current?.hidePopover()
            open('')
          }}
        >
          <Icon name="Store" />
          Lihat web utama
        </button>
        <button
          onClick={() => {
            popup.current?.hidePopover()
            void leave()
          }}
        >
          <Icon name="LogOut" />
          Keluar
        </button>
      </div>
    </div>
  )
}

export function ActionTray({ open, close }: { open: boolean; close: () => void }) {
  const { go, a } = useScreen()
  const actions = shell(a.role).quick.filter(([path]) => permittedPage(a, path))
  const box = useRef<HTMLDialogElement>(null)
  const island = useRef<HTMLDivElement>(null)
  const choices = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const motion = useRef({ position: 0, velocity: 0 })
  useLayoutEffect(() => () => void delete document.body.dataset.tray, [])
  useLayoutEffect(() => {
    const node = box.current!
    if (!open && !node.open) return
    if (!node.open) node.showModal()
    document.body.dataset.tray = ''
    const surface = island.current!
    const content = choices.current!
    const size = trigger.current!.offsetWidth
    const width = surface.offsetWidth
    const height = surface.offsetHeight
    const state = motion.current
    const target = open ? 1 : 0
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const start = performance.now()
    const offset = state.position - target
    const speed = state.velocity
    const damping = 15
    const frequency = 10
    const amplitude = (speed + damping * offset) / frequency
    // Menutup tidak memantul, jadi kapsul menyusut lurus ke tombolnya.
    const pull = 17
    const drift = speed + pull * offset
    let frame = 0

    function draw(progress: number) {
      const p = Math.max(0, progress)
      const remaining = 1 - p
      const sx = p + (remaining * size) / width
      const sy = p + (remaining * size) / height
      const radius = (size / 2) * remaining + 29 * p
      surface.style.transform =
        p === 1 ? 'none' : `translateY(calc(var(--lift) * ${remaining})) scale(${sx},${sy})`
      surface.style.borderRadius = `${radius / sx}px / ${radius / sy}px`
      node.style.setProperty('--progress', String(Math.min(1, p)))
      // Label ikut bergerak setelah ada ruang, tanpa meregangkan teks dan ikon.
      const reveal = Math.max(0, Math.min(1, (p - 0.64) / 0.36))
      content.style.opacity = String(reveal * reveal * (3 - 2 * reveal))
      content.style.transform = p === 1 ? 'none' : `translateY(${remaining * 45}px) scale(${0.54 + 0.46 * p})`
    }
    function tick(now: number) {
      // Solusi pegas teredam mempertahankan kecepatan ketika arah dibalik di tengah gerak.
      const t = Math.max(0, now - start) / 1000
      let distance: number, velocity: number
      if (open) {
        const cos = Math.cos(frequency * t)
        const sin = Math.sin(frequency * t)
        const decay = Math.exp(-damping * t)
        distance = decay * (offset * cos + amplitude * sin)
        velocity = frequency * decay * (amplitude * cos - offset * sin) - damping * distance
      } else {
        const decay = Math.exp(-pull * t)
        distance = decay * (offset + drift * t)
        velocity = decay * drift - pull * distance
      }
      if (!reduced.matches && t < 0.7 && (Math.abs(distance) > 0.002 || Math.abs(velocity) > 0.045)) {
        state.position = target + distance
        state.velocity = velocity
        draw(state.position)
        frame = requestAnimationFrame(tick)
        return
      }
      state.position = target
      state.velocity = 0
      draw(target)
      if (!open) {
        node.close()
        delete document.body.dataset.tray
        const selector = node.dataset.chosen ? 'main' : '.quick-action'
        document.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
        delete node.dataset.chosen
      }
    }
    tick(start)
    return () => cancelAnimationFrame(frame)
  }, [open])
  return (
    <dialog
      ref={box}
      id="quick-menu"
      data-open={open}
      className="d20-tray"
      aria-label="Menu Cepat"
      onCancel={(e) => {
        e.preventDefault()
        if (open) close()
      }}
      onClick={(e) => {
        if (open && e.target === box.current) close()
      }}
    >
      <div ref={island} className="d20-island" aria-hidden="true" />
      <div ref={choices} className="d20-actions" data-count={a.role ? actions.length : undefined}>
        {actions.map(([path, label]) => (
          <button
            key={path}
            aria-label={label}
            onClick={() => {
              if (!open) return
              box.current!.dataset.chosen = path
              go(path, true)
            }}
          >
            <Picture path={path} />
            <span aria-hidden="true">{label}</span>
          </button>
        ))}
      </div>
      <button
        ref={trigger}
        className="d20-close"
        aria-label="Tutup Cepat"
        onClick={() => {
          if (open) close()
        }}
      >
        <Icon name="Plus" size={23} />
        <span>Cepat</span>
      </button>
    </dialog>
  )
}

/** Ujung halaman. Halaman panjang menawarkan jalan kembali ke atas. */
export function PageEnd() {
  const end = useRef<HTMLElement>(null)
  const [long, set] = useState(false)
  useEffect(() => {
    const page = end.current!.parentElement!
    const measure = () => set(page.offsetHeight > innerHeight * 1.8)
    const observer = new ResizeObserver(measure)
    observer.observe(page)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])
  return (
    <footer ref={end}>
      {long && (
        <button
          className="btn to-top"
          onClick={() => {
            toTop()
            document.getElementById('main')?.focus({ preventScroll: true })
          }}
        >
          <Icon name="ChevronDown" size={16} />
          Ke atas
        </button>
      )}
      ARASS &amp; Co
    </footer>
  )
}
export function BottomItem({
  path,
  count,
  active,
  on,
}: {
  path: string
  count: number
  active: boolean
  on: () => void
}) {
  const { a } = useScreen()
  const label = shortTitle(a.role, path)
  return (
    <button
      onClick={on}
      aria-current={active ? 'page' : undefined}
      aria-label={label}
      aria-describedby={count ? 'nav-' + path : undefined}
    >
      <Icon name={iconFor(a.role, path)} size={21} />
      {count > 0 && (
        <Badge id={'nav-' + path} count={count} unit={path === 'basket' ? 'produk' : 'belum dibaca'} />
      )}
      {label}
    </button>
  )
}

export function SwitchView({
  label,
  view,
  change,
}: {
  label: string
  view: string
  change: (value: string) => void
}) {
  return (
    <div role="group" aria-label={'Tampilan ' + label} className="view-pick">
      {(
        [
          ['list', 'Daftar', 'Table2'],
          ['grid', 'Grid', 'LayoutGrid'],
        ] as const
      ).map(([value, text, icon]) => (
        <button
          key={value}
          type="button"
          title={text}
          aria-label={text}
          aria-pressed={view === value}
          onClick={() => change(value)}
        >
          <Icon name={icon} size={17} />
        </button>
      ))}
    </div>
  )
}

export function ModuleLinks({ bankCount = 0 }: { bankCount?: number }) {
  const { p, a, go } = useScreen()
  return (
    <section className="module-home" aria-label="Pilihan halaman">
      {groupsFor(a.role)[p]!.filter((x) => x.path !== p && permittedPage(a, x.path)).map((x) => (
        <button key={x.path} onClick={() => go(x.path)}>
          <Picture path={x.path} />
          {x.label}
          {x.path === 'reconcile' && bankCount > 0 && (
            <small className="bank-count">{bankCount} perlu dicek</small>
          )}
        </button>
      ))}
    </section>
  )
}
export function ModuleHome() {
  const { s, a, p, go } = useScreen()
  const count = s.goods.length
  const live = s.goods.filter((g) => g.active).length
  const low = s.goods.filter((g) => available(s, a.id, g.id) < g.limit)
  const summary =
    p === 'inventory'
      ? [
          ['Stok fisik', s.goods.reduce((n, g) => n + stock(s, a.id, g.id), 0)],
          ['SKU menipis', low.length],
          ['Karantina', s.goods.reduce((n, g) => n + (s.bad[key(a.id, g.id)] ?? 0), 0)],
        ]
      : p === 'members'
        ? [
            [
              'Mitra aktif',
              s.accounts.filter(
                (x) => x.role > 0 && x.role < 5 && canMonitor(a, x) && x.active && !x.archived,
              ).length,
            ],
            ['Cabang', branchNames(s).length],
            ['Menunggu', s.requests.filter((r) => r.status === 'Menunggu').length],
          ]
        : p === 'products'
          ? [
              ['Produk', count],
              ['Tayang', live],
              ['Draf', count - live],
            ]
          : [
              ['Supplier', s.accounts.filter((x) => x.role === 5 && !x.archived).length],
              ['Penawaran', s.offers.length],
              ['PO aktif', s.purchases.filter((o) => !o.closed).length],
            ]
  return (
    <>
      <dl className="module-stats">
        {summary.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <ModuleLinks />
      {p === 'members' && permittedPage(a, 'newInvite') && (
        <button className="primary module-action" onClick={() => go('newInvite')}>
          Ajukan Mitra
        </button>
      )}
      {p === 'suppliers' && (
        <button className="primary module-action" onClick={() => go('suppliers?tab=2')}>
          Buat PO
        </button>
      )}
      {p === 'inventory' && (
        <section className="module-alerts">
          <h2>Stok menipis</h2>
          {low.length ? (
            low.map((g) => (
              <button key={g.id} onClick={() => go('stock/' + g.id)}>
                <img alt="" width={40} height={40} src={g.photo} />
                <span>
                  {g.name}
                  <small>{g.sku}</small>
                </span>
                <strong>{available(s, a.id, g.id)} tersedia</strong>
              </button>
            ))
          ) : (
            <p>Semua produk memenuhi batas stok.</p>
          )}
        </section>
      )}
    </>
  )
}
