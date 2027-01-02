import { PrinterScope } from './local-printer'
import { Operations } from './cash-desk'
import { Skeleton, toTop, turnPage } from './turn'
import { useState, useEffect, useEffectEvent, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { useNavigate, useLocation, useNavigationType } from 'react-router'
import { Route } from './route'
import { account, available, personas, type Role } from '@ara/core/domain'
import { cartKey, countCart, intentKey, putCart, readCart, type GuestCart } from '@ara/core/cart'
import { current, keepFresh, onIssue, refresh, renumbered, run as command, sendSales, signOut, useServer, useShop } from './server'
import { Brand, GuestBasket, Paperwork, SiteContext, StoreHead, type Site } from './site'
import {
  menu,
  iconFor,
  permittedPage,
  messagesFor,
  title,
  shell,
  groupsFor,
  groupOf,
  parentPath,
  childOf,
  adminDetailParent,
  hasModuleHome,
  tabs,
} from '@ara/core/navigation'
import {
  Context,
  Icon,
  Modal,
  Tabs,
  Empty,
  Workspace,
  useScreen,
  type Panel,
  type Screen,
} from './ui'
import { ActionTray, Badge, BottomItem, PageEnd, ProfileMenu, MenuGrid, ModuleHome } from './admin'
import { Fault } from './fault'
import { Home, Latest } from './home'
import { authPages } from '@ara/core/access'
import { Login } from './login'
import { installPress } from './press'
import { AuditTrail, boot, Landing, moduleOf, Notifications, Office, People, Shop } from './modules'
// Semua gaya dimuat di awal dengan urutan tetap, jadi modul yang menyusul tidak mengubah tampilan.
import './operations.css'
import './ordering.css'
import './chat.css'
import './books.css'
import './transaction-documents.css'
import './styles.css'
import './admin.css'
import './workspace.css'
import './controls.css'
import './motion.css'
import './site.css'

/** Pengunjung tanpa sesi. */
const visitor = { ...account(-1, 6, ''), active: false }
const dividers: Partial<Record<Role, string[]>> = {
  0: ['products', 'members', 'promo'],
  1: ['pos', 'team', 'mail'],
  2: ['pos', 'team', 'mail'],
  3: ['pos', 'invite', 'mail'],
  4: ['pos', 'aff', 'mail'],
}
function Content() {
  const { p, a, tab, go, compact } = useScreen()
  if (p === 'invoice' && location.pathname.startsWith('/dokumen/')) return <Shop />
  if (!permittedPage(a, p)) return <Empty kind="denied">Akses ditolak. Pilih menu yang tersedia untuk akun ini.</Empty>
  if (compact && hasModuleHome(a.role, p) && !new URLSearchParams(location.search).has('tab')) return <ModuleHome />
  if (!a.role && (p === 'activity' || p === 'ledger'))
    return (
      <>
        <Tabs
          items={['Notifikasi', 'Aktivitas', 'Jejak audit']}
          index={p === 'ledger' ? 1 : Math.min(tab, 2)}
          on={(i) => go('activity?tab=' + i, true)}
        />
        {p === 'ledger' || tab === 1 ? <Latest full /> : tab === 2 ? <AuditTrail /> : <Notifications />}
      </>
    )
  if (p === 'home') return <Home />
  if (p === 'all') return <MenuGrid full />
  const part = moduleOf(p)
  if (part === 'shop') return <Shop />
  if (part === 'office') return <Office />
  return <People />
}
const quantities = (cart: Record<string, { qty: number }>): GuestCart =>
  Object.fromEntries(Object.entries(cart).map(([id, x]) => [id, x.qty]))
function App() {
  const loc = useLocation(),
    navigate = useNavigate(),
    moved = useNavigationType()
  const { phase, id: who, s: mine } = useServer()
  useEffect(() => keepFresh(), [])
  const [cart, setCart] = useState(() => readCart(localStorage.getItem(cartKey)))
  function keepCart(next: GuestCart) {
    localStorage.setItem(cartKey, JSON.stringify(next))
    setCart(next)
  }
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.storageArea === localStorage && e.key === cartKey) setCart(readCart(e.newValue))
    }
    addEventListener('storage', sync)
    return () => removeEventListener('storage', sync)
  }, [])
  const parts = loc.pathname.split('/').filter(Boolean)
  const signedOut = phase !== 'masuk' || !mine.accounts[who]
  const a = (!signedOut && mine.accounts[who]) || visitor
  /** Web utama terbuka untuk siapa saja, dengan atau tanpa sesi. */
  const front = !parts.length,
    guest = parts[0] === 'keranjang',
    paperwork = parts[0] === 'privasi' || parts[0] === 'syarat'
  // Akun kerja tidak menerima stok Pusat, jadi web utama selalu memakai katalog publik.
  const shop = useShop((front || guest) && !signedOut),
    s = (front || guest) && !signedOut ? shop : mine
  const inner = ['app', 'dokumen'].includes(parts[0] ?? '')
  // Tautan sandi dan pendaftaran mitra tetap terbuka walau ada sesi.
  const login = !front && !guest && !paperwork && (!inner || (signedOut && phase !== 'putus'))
  const outside = front || guest || paperwork || login
  const start = a.role === 6 ? 'catalog' : 'home'
  const requested = outside
    ? authPages.includes(parts[0] ?? '')
      ? parts[0]!
      : 'login'
    : parts[0] === 'dokumen'
      ? 'invoice'
      : (parts[1] ?? start)
  // Tata letak HP berlaku untuk semua peran. Izin dan isi tetap ditentukan oleh peran.
  const [compact, resize] = useState(() => matchMedia('(max-width:899px)').matches)
  useEffect(() => {
    const media = matchMedia('(max-width:899px)')
    const update = () => resize(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const trayOrigin = useRef<string | null>(null)
  const actionOpen = compact && !outside && loc.hash === '#aksi' && loc.state?.owner === who
  const p =
    !a.role && requested === 'orders' && new URLSearchParams(loc.search).get('tab') === '0'
      ? 'new'
      : requested === 'alerts'
        ? compact
          ? a.role
            ? 'alerts'
            : 'activity'
          : start
        : requested
  const id = Number(parts[2] ?? 0),
    rawTab = new URLSearchParams(loc.search).get('tab'),
    tab = !a.role && p === 'members' && rawTab === null ? 4 : Math.max(0, Number(rawTab) || 0)
  const unseen =
    !outside &&
    p === 'packdetail' &&
    s.packs.some((x) => x.id === id && x.to === who && !x.viewed && x.status === 'Baru')
  useEffect(() => {
    if (unseen) void command('pack.view', { id }).catch(() => undefined)
  }, [id, unseen])
  // Nota yang dibuat saat offline mendapat nomor asli begitu diterima server.
  const renamed = renumbered.get(id)
  useEffect(() => {
    // Struk yang sedang terbuka tetap terbuka.
    if (renamed !== undefined && !outside)
      navigate('/app/' + p + '/' + renamed + loc.hash, { replace: true, state: loc.state })
  }, [renamed, outside, p, navigate, loc.hash, loc.state])
  const [night, theme] = useState(() => localStorage.saharaNight === '1')
  const [panel, setPanel] = useState<Panel>(),
    [notice, setNotice] = useState({ text: '', bad: false })
  const [expanded, expand] = useState<string | null>(null)
  const [folded, fold] = useState(() => sessionStorage.getItem('admin:sidebar') === 'closed')
  const frame = shell(a.role)
  const groups = groupsFor(a.role)
  const group = groupOf(a.role, p)
  const opened = expanded ?? group
  const selected = childOf(a.role, p, tab)
  const hub = compact && hasModuleHome(a.role, p) && rawTab === null
  /** Tujuan utama yang dibuka dari halaman rincian tetap punya jalan pulang. */
  const from = loc.state?.from as string | undefined
  const strayed = !!from && from !== p && !frame.bottom.includes(from)
  const topMobile =
    !strayed && (p === 'inventory' ? hub : frame.bottom.includes(p) || (a.role === 1 && p === 'orders'))
  // Di layar lebar, halaman yang tidak punya baris di sidebar atau kepala toko mendapat tombol Kembali.
  const listed = Object.values(groups).flat()
  const inSidebar =
    !loc.search.includes('compose=') &&
    (selected
      ? listed.some((x) => x.path === selected.path)
      : (menu(a.role).includes(p) && !['alerts', 'account'].includes(p)) ||
        listed.some((x) => x.path.split('?')[0] === p))
  const chatDetail = p === 'communication' && new URLSearchParams(loc.search).has('to')
  const contact =
    compact && chatDetail
      ? s.accounts.find(
          (x) =>
            x.id === Number(new URLSearchParams(loc.search).get('to')) &&
            x.role > 0 &&
            x.role < 5 &&
            !x.archived,
        )
      : undefined
  const heading =
    a.role === 1 && ['orders', 'incoming'].includes(p)
      ? 'Pesanan'
      : a.role && p === 'inventory' && [1, 2, 4, 5].includes(tab)
      ? tabs.inventory![tab]!
      : p === 'finance' && !tab
      ? 'Keuangan'
      : !a.role && p === 'ledger'
        ? 'Aktivitas'
        : parts[0] === 'dokumen'
          ? 'Dokumen transaksi'
          : hub || (a.role && !selected)
            ? title(a.role, p)
            : chatDetail
              ? (contact?.name ?? 'Komunikasi')
              : p === 'communication' && tab === 1
                ? 'Riwayat siaran'
                : p === 'communication' && loc.search.includes('compose=')
                  ? 'Siaran baru'
                  : (selected?.label ?? title(a.role, p))
  // Pesan lama tidak ikut terbawa ke lembar yang baru dibuka.
  const show = (title: string, body: ReactNode) => {
      say('')
      setPanel({ title, body })
    },
    close = () => setPanel(undefined)
  function say(text: string, bad = false) {
    setNotice({ text, bad })
  }
  // Semua URL yang dibuka langsung memakai key 'default' dari router.
  // Pisahkan posisi tanpa menyimpan parameter pencarian atau token dokumen.
  const scrollEntry = outside
    ? loc.pathname + loc.hash
    : loc.key === 'default' ? [p, id, rawTab === null ? 'main' : tab].join(':') : loc.key
  const scrollKey = 'scroll:' + who + ':' + scrollEntry
  /** `root` untuk menu utama dan tombol Kembali: halaman tujuannya menjadi awal baru. */
  function go(path: string, replace = false, root = false) {
    expand(null)
    if (compact && !a.role && path === 'alerts') path = 'activity'
    if (!compact && path === 'alerts') {
      show('Notifikasi', <Notifications popup />)
      return
    }
    sessionStorage.setItem(scrollKey, String(scrollY))
    close()
    const auth = authPages.includes(path.split(/[?#]/)[0]!)
    navigate(auth ? '/' + path : '/app/' + path, {
      replace,
      state: {
        // Hasil Kembali menggantikan halaman ini, jadi tidak ada riwayat di belakangnya.
        owner: replace && root ? undefined : who,
        from: root ? undefined : replace && path.split('?')[0] === p ? from : p,
      },
    })
  }
  /** Menu yang sedang terbuka diklik lagi: kembali ke atas, tanpa menambah riwayat. */
  function visit(path: string) {
    if ('/app/' + path === loc.pathname + loc.search) return toTop()
    go(path, false, true)
  }
  async function leave(next = '/login') {
    try {
      await signOut()
    } catch (e) {
      say((e as Error).message, true)
      return
    }
    close()
    expand(null)
    navigate(next, { replace: true })
  }
  useEffect(() => onIssue((message) => say(message, true)), [])
  /**
   * Baru masuk, lewat sandi maupun Google. Keranjang web utama pindah ke akun pelanggan,
   * lalu pembeli yang sedang memesan langsung kembali ke pesanannya.
   */
  const arrive = useEffectEvent(async () => {
    if (signedOut) return
    const ordering = sessionStorage.getItem(intentKey) === '1'
    sessionStorage.removeItem(intentKey)
    const items = Object.entries(cart).map(([g, qty]) => ({ id: Number(g), qty }))
    let next = ''
    if (items.length && a.role !== 6) {
      if (ordering)
        say('Pesanan web utama memakai akun pelanggan. Isi keranjangnya tetap tersimpan di browser ini.')
    } else if (items.length) {
      keepCart({})
      try {
        await command('cart.merge', { items })
      } catch (e) {
        keepCart(cart)
        say((e as Error).message, true)
        return
      }
      const { s: now, id: me } = current(),
        mine = now.accounts[me]?.cart ?? {}
      if (ordering && Object.keys(mine).length)
        next = Object.entries(mine).some(([g, x]) => x.qty > available(now, 0, Number(g))) ? 'basket' : 'checkout'
    }
    if (next) navigate('/app/' + next, { replace: true })
    else if (guest && a.role === 6) navigate('/app/basket', { replace: true })
    else if (login && ['login', 'signup', 'forgot'].includes(requested)) navigate('/app/' + start, { replace: true })
  })
  const page = parts[0]
  useEffect(() => void arrive(), [phase, who, guest, page])
  const site: Site = {
    cart,
    count: !signedOut && a.role === 6 ? countCart(quantities(a.cart)) : countCart(cart),
    account: signedOut ? undefined : a,
    hash: loc.hash,
    enter() {
      sessionStorage.removeItem(intentKey)
      navigate(signedOut ? '/login' : '/app/' + (a.role === 6 ? 'account' : 'home'))
    },
    open(page) {
      if (page === 'keranjang' && !signedOut && a.role === 6) navigate('/app/basket')
      else navigate('/' + page)
    },
    buy(product, qty) {
      if (!signedOut && a.role === 6) {
        if (a.cart[product] && !qty) navigate('/app/basket')
        else
          void run(
            'cart.merge',
            { items: [{ id: product, qty: qty ?? 1 }] },
            s.goods[product]!.name + ' masuk ke keranjang.',
            'basket',
          )
        return
      }
      if (qty || !cart[product]) keepCart(putCart(cart, product, (cart[product] ?? 0) + (qty ?? 1)))
      navigate('/keranjang')
    },
    put: (product, qty) => keepCart(putCart(cart, product, qty)),
    checkout() {
      sessionStorage.setItem(intentKey, '1')
      if (signedOut) navigate('/login')
      else void leave().then(() => sessionStorage.setItem(intentKey, '1'))
    },
  }
  const run: Screen['run'] = async (name, input, text = 'Perubahan disimpan.', path, mode) => {
    try {
      const value = await command(name, input)
      if (!mode?.keep) close()
      say(text)
      if (path) go(typeof path === 'string' ? path : path(value), false, true)
      return { value }
    } catch (e) {
      if (mode?.raise) throw e
      say(e instanceof Error ? e.message : 'Periksa isian.', true)
      return undefined
    }
  }
  const back = () => {
    if (loc.state?.owner === who) {
      navigate(-1)
      return
    }
    const parent =
      (p === 'communication' && loc.search) || loc.search.includes('step=')
        ? p
        : p === 'order' && a.role === 1 && s.orders.some((o) => o.id === id && o.seller === who)
          ? 'incoming'
          : parentPath(a.role, p, id, rawTab, compact)
    go(parent ?? start, true, true)
  }
  useEffect(() => {
    if (!notice.text) return
    const timer = setTimeout(() => setNotice({ text: '', bad: false }), 3900)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    // Web utama dan halaman masuk selalu memakai suasana gelap. Pilihan tema berlaku setelah masuk.
    document.body.classList.toggle('night', night || outside)
    document.body.classList.toggle('public', outside)
    localStorage.saharaNight = night ? '1' : '0'
  }, [night, outside])
  const shortcut = useEffectEvent((e: KeyboardEvent) => {
    if (document.querySelector('dialog.doc-sheet[open]')) return
    if (!outside && e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      if (p !== 'all') go('all#cari')
      else document.getElementById('admin-find')?.focus()
    }
  })
  useEffect(() => {
    setPanel(
      requested === 'alerts' && !compact ? { title: 'Notifikasi', body: <Notifications popup /> } : undefined,
    )
    document.title = front
      ? 'ARA Innovation'
      : 'ARA Innovation · ' + (guest ? 'Keranjang' : paperwork ? (page === 'privasi' ? 'Kebijakan privasi' : 'Syarat dan ketentuan') : login ? 'Masuk' : personas[a.role])
    const saveScroll = () => sessionStorage.setItem(scrollKey, String(scrollY))
    // Tautan bagian pada web utama digulir oleh halaman itu sendiri. Kembali tetap ke tempat yang terakhir dibaca.
    if (front && loc.hash) {
      const seen = sessionStorage.getItem(scrollKey)
      if (moved === 'POP' && loc.key !== 'default' && seen) window.scrollTo(0, Number(seen))
      window.addEventListener('scroll', saveScroll)
      return () => window.removeEventListener('scroll', saveScroll)
    }
    if (actionOpen || loc.state?.documentOwner === who) return
    const node =
      trayOrigin.current === loc.key
        ? document.querySelector<HTMLButtonElement>('.quick-action')
        : document.querySelector('main')
    trayOrigin.current = null
    if (!document.activeElement?.closest('.transaction-buttons,.order-history,dialog'))
      node?.focus({ preventScroll: true })
    window.scrollTo(0, Number(sessionStorage.getItem(scrollKey) ?? 0))
    window.addEventListener('scroll', saveScroll)
    if (p === 'all' && loc.hash === '#cari') document.getElementById('admin-find')?.focus()
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('scroll', saveScroll)
      window.removeEventListener('keydown', shortcut)
    }
  }, [
    loc.key,
    loc.hash,
    loc.state?.documentOwner,
    who,
    a.role,
    front,
    guest,
    paperwork,
    page,
    login,
    requested,
    compact,
    actionOpen,
    p,
    scrollKey,
    moved,
  ])
  // Langkah kasir memakai layar yang sama, jadi isian tidak hilang saat berpindah langkah.
  const view = who + ':' + loc.pathname + ':' + loc.search.replace(/[?&]step=\w+/, '')
  const last = useRef<{ path: string; idx: number }>(undefined)
  const arriveAt = useEffectEvent(() => {
    const before = last.current,
      now = Number((history.state as { idx?: number } | null)?.idx ?? 0)
    last.current = { path: outside ? '' : loc.pathname, idx: now }
    if (outside || !before) return
    // Halaman yang baru saja dilihat tidak perlu kerangka lagi.
    const returned = now < before.idx || (!!loc.state && loc.state.owner === undefined)
    turnPage(returned || before.path === loc.pathname ? 'fade' : 'page')
  })
  useLayoutEffect(() => arriveAt(), [view, outside])
  const list = menu(a.role).filter((x) => permittedPage(a, x)),
    top = list.filter((x) => !['alerts', 'account'].includes(x))
  function openGroup(page: string) {
    const first = groups[page]?.find((item) => permittedPage(a, item.path))
    if (!first) return
    if (selected?.path === first.path && !(p === 'members' && tab !== 4)) expand(opened === page ? '' : page)
    else visit(first.path)
  }
  function nav(x: string) {
    // Kepala Cabang punya dua daftar pesanan, jadi nama lengkap dipakai di sidebar.
    const label =
      x === 'supply' ? 'Katalog' : x === 'orders' && a.role !== 1 ? 'Pesanan' : title(a.role, x)
    // Halaman detail menyalakan induknya. Halaman yang punya baris sendiri menyalakan barisnya.
    // Belanja cabang ke Pusat menyalakan Pesanan Saya, bukan Pesanan Masuk.
    const parent = group === 'incoming' && s.orders.some((o) => o.id === id && o.buyer === who) ? 'orders' : group
    const current = x === p || (parent === x && !menu(a.role).includes(p))
    return (
      <button key={x} aria-current={current ? 'page' : undefined} onClick={() => visit(x)}>
        <Icon name={iconFor(a.role, x)} />
        {label}
      </button>
    )
  }
  const news = messagesFor(s, a).filter((m) => !a.read.includes(m.id))
  const bell = (
    <button
      className="square"
      aria-label="Notifikasi"
      aria-describedby={news.length ? 'lonceng' : undefined}
      aria-current={p === 'alerts' ? 'page' : undefined}
      onClick={() => go('alerts')}
    >
      <Icon name="Bell" />
      {!!news.length && <Badge id="lonceng" count={news.length} unit="belum dibaca" />}
    </button>
  )
  const shade = (
    <button className="square" aria-label="Ganti tema" onClick={() => theme(!night)}>
      <Icon name={night ? 'Day' : 'Night'} />
    </button>
  )
  const isHome = p === 'home'
  /** Pembeli di layar lebar memakai kepala toko, bukan sidebar kerja. */
  const store = a.role === 6 && !compact
  const popup = news.find((x) => x.popup && !a.dismissed?.includes(x.id))
  const dismiss = (open: boolean) => {
    if (!popup) return
    if (open) void run('message.read', { id: popup.id }, 'Pesan dibuka.', 'message/' + popup.id)
    else void run('message.dismiss', { id: popup.id }, 'Pesan tetap tersedia di kotak masuk.')
  }
  return (
    <Context.Provider value={{ s, a, p, compact, id, tab, go, back, run, show, close, say, leave }}>
      <SiteContext.Provider value={site}>
      <PrinterScope key={outside ? 'login' : a.id} owner={outside ? 'login' : String(a.id)}>
        {!outside && <Operations />}
        {front ? (
          <Landing />
        ) : guest ? (
          <GuestBasket />
        ) : paperwork ? (
          <Paperwork page={parts[0] === 'privasi' ? 'privasi' : 'syarat'} />
        ) : inner && phase === 'memuat' ? (
          <Skeleton />
        ) : signedOut && phase === 'putus' ? (
          <div className="part-state" role="alert">
            <p>Tidak ada koneksi internet.</p>
            <button className="btn" onClick={() => void refresh()}>
              Coba lagi
            </button>
          </div>
        ) : login ? (
          <Login />
        ) : (
          <div
            className={
              'portal d20' +
              (store ? ' store' : '') +
              (!compact && !store && folded ? ' sidebar-hidden' : '')
            }
          >
            <Workspace />
            <a className="skip" href="#main">
              Lewati navigasi
            </a>
            {store && (
              <StoreHead page={group ?? p} visit={visit} />
            )}
            {!compact && !store && (
              <button
                className="sidebar-toggle"
                aria-controls="portal-nav"
                aria-expanded={!folded}
                aria-label={folded ? 'Buka sidebar' : 'Tutup sidebar'}
                onClick={() => {
                  fold(!folded)
                  sessionStorage.setItem('admin:sidebar', folded ? 'open' : 'closed')
                }}
              >
                <Icon name="PanelLeft" size={20} />
              </button>
            )}
            {!store && <aside id="portal-nav">
              <Brand />
              {!!a.role && <small>{personas[a.role]}</small>}
              {top.map((x) => (
                <div
                  key={x}
                  className={dividers[a.role]?.includes(x) ? 'divider' : ''}
                >
                  <div className="navline">
                    {groups[x] ? (
                      <button
                        className="nav-group"
                        data-selected={group === x}
                        aria-expanded={opened === x}
                        onClick={() => openGroup(x)}
                      >
                        <Icon name={iconFor(a.role, x)} />
                        {title(a.role, x)}
                        <Icon name="ChevronDown" size={15} />
                      </button>
                    ) : (
                      nav(x)
                    )}
                  </div>
                  {opened === x &&
                    groups[x]
                      ?.filter((item) => permittedPage(a, item.path))
                      .map((item) => (
                        <button
                          key={item.path}
                          className="sub"
                          aria-current={
                            item.path === selected?.path || (!selected && item.path === p)
                              ? 'page'
                              : (!a.role && item.path === adminDetailParent[p]) ||
                                  (p === 'inventory' &&
                                    tab >= 4 &&
                                    item.path === (a.role ? 'moves' : 'inventory?tab=1')) ||
                                  (!a.role && p === 'suppliers' && tab === 2 && item.path === 'suppliers?tab=3')
                                ? 'location'
                                : undefined
                          }
                          onClick={() => visit(item.path)}
                        >
                          {item.label}
                        </button>
                      ))}
                </div>
              ))}
              {!compact && (
                <div className="side-foot">
                  <ProfileMenu />
                  {shade}
                </div>
              )}
            </aside>}
            <main data-view={p} data-tab={tab} id="main" tabIndex={-1}>
              <div className="page">
                <header>
                  <div className="identity">
                    {isHome || (compact ? topMobile : inSidebar) ? null : (
                      <button className="square" aria-label="Kembali" onClick={back}>
                        <Icon name="ChevronLeft" />
                      </button>
                    )}
                    <div key={who + ':' + loc.pathname}>
                      <h1>
                        {isHome
                          ? 'Assalamu’alaikum' +
                            (a.nickname.trim() || a.name.trim()
                              ? ', ' + (a.nickname.trim() || a.name.trim().split(' ')[0])
                              : '') +
                            '!'
                          : heading}
                      </h1>
                      {isHome && (
                        <small>
                          {new Date().toLocaleDateString('id-ID', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                            timeZone: 'Asia/Jakarta',
                          })}
                        </small>
                      )}
                    </div>
                  </div>
                  {!a.role &&
                    !compact &&
                    p === 'members' &&
                    tab >= 1 &&
                    tab <= 4 &&
                    permittedPage(a, 'newInvite') && (
                      <button className="primary invite-action" onClick={() => go('newInvite')}>
                        <Icon name="Users" />
                        Ajukan Mitra
                      </button>
                    )}
                  {compact && (
                    <div className="admin-account">
                      {/* Admin membuka notifikasi dari menu bawah. */}
                      {!!a.role && bell}
                      <ProfileMenu night={night} toggle={() => theme(!night)} />
                    </div>
                  )}
                  {!compact && (
                    <div className="tools">
                      {store && shade}
                      {bell}
                    </div>
                  )}
                </header>
                <Fault key={view}>
                  <Content />
                </Fault>
                {p !== 'communication' && (
                  <PageEnd />
                )}
              </div>
            </main>
            <nav className={p === 'all' ? 'lower' : ''} inert={p === 'all'}>
              {frame.bottom.map((x) =>
                x === 'action' ? (
                  <button
                    key={x}
                    className="quick-action"
                    aria-controls={compact ? 'quick-menu' : undefined}
                    aria-expanded={actionOpen}
                    aria-haspopup="dialog"
                    onClick={() => {
                      sessionStorage.setItem(scrollKey, String(scrollY))
                      trayOrigin.current = loc.key
                      navigate(
                        { hash: '#aksi', search: loc.search },
                        { state: { ...loc.state, owner: who } },
                      )
                    }}
                  >
                    <span>
                      <Icon name="Plus" size={23} />
                    </span>
                    Cepat
                  </button>
                ) : permittedPage(a, x) ? (
                  <BottomItem
                    key={x}
                    path={x}
                    count={
                      x === 'activity' ? news.length : x === 'basket' ? Object.keys(a.cart).length : 0
                    }
                    active={x === group}
                    on={() => visit(x)}
                  />
                ) : null,
              )}
            </nav>
            {compact && !!frame.quick.length && <ActionTray open={actionOpen} close={() => navigate(-1)} />}
          </div>
        )}
        {!outside && !panel && popup && (
          <Modal
            close={() => dismiss(false)}
            panel={{
              title: popup.title,
              body: (
                <>
                  <p>{popup.text}</p>
                  <button className="primary" onClick={() => dismiss(true)}>
                    Buka pesan
                  </button>
                </>
              ),
            }}
          />
        )}
        {panel && (
          <Modal
            key={panel.title}
            panel={{
              ...panel,
              body: (
                <>
                  <Fault>{panel.body}</Fault>
                  {notice.text && (
                    <div role="status" className={notice.bad ? 'bad' : undefined}>
                      {notice.text}
                    </div>
                  )}
                </>
              ),
            }}
            close={close}
          />
        )}
        {!panel && notice.text && (
          <div role="status" className="toast">
            {notice.text}
          </div>
        )}
      </PrinterScope>
      </SiteContext.Provider>
    </Context.Provider>
  )
}
installPress()
// Alamat toko lama dan tautan bagian web utama yang lama tetap berlaku.
if (/^\/(toko|catalog)\/?$/.test(location.pathname)) history.replaceState(null, '', '/#brand')
else if (location.pathname === '/' && /^#(aroma|jam|cerita)$/.test(location.hash)) history.replaceState(null, '', '/#brand')
const [area, opened] = location.pathname.split('/').filter(Boolean)
// Web utama dan halaman masuk gelap sejak tampilan pertama, jadi latarnya tidak berkedip.
if (!['app', 'dokumen'].includes(area ?? '')) document.body.classList.add('night')
const ready = refresh().then(sendSales).catch(() => undefined)
void Promise.all([
  // Web utama tampil tanpa menunggu server. Ruang kerja menunggu datanya sebentar supaya tidak berkedip.
  area === 'app' || area === 'dokumen' ? Promise.race([ready, new Promise((done) => setTimeout(done, 2500))]) : undefined,
]).then(() =>
  boot(!area ? 'landing' : area === 'dokumen' ? 'invoice' : area === 'app' ? opened : undefined, () =>
    createRoot(document.getElementById('root')!).render(
      <Route>
        <Fault>
          <App />
        </Fault>
      </Route>,
    ),
  ),
)

if (import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker
    .register('/offline.js')
    .catch(() => console.warn('Mode offline tidak tersedia.'))
