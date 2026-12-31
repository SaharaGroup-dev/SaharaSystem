import { PrinterScope } from './local-printer'
import { Operations } from './cash-desk'
import { Entrance } from './entrance'
import { useState, useEffect, useEffectEvent, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, useNavigate, useLocation } from 'react-router'
import {
  available,
  markRead,
  recordPayment,
  blocked,
  ensure,
  personas,
  usernameFor,
  type Role,
  type State,
} from './domain'
import { cartKey, countCart, intentKey, mergeCart, putCart, readCart, type GuestCart } from './cart'
import { initial } from './fixtures'
import { decode, encode, storeKey } from './store'
import { Brand, GuestBasket, SiteContext, StoreHead, type Site } from './site'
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
} from './navigation'
import {
  Context,
  Icon,
  Modal,
  Face,
  Row,
  Tabs,
  Empty,
  useScreen,
  type Panel,
  type Screen,
} from './ui'
import { ActionTray, Badge, BottomItem, ProfileMenu, MenuGrid, ModuleHome } from './admin'
import { Home, Latest } from './home'
import { authPages } from './auth'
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

const params = new URLSearchParams(location.search)
const compare = import.meta.env.MODE === 'parity' && params.has('qa')
function load(): State {
  try {
    const raw = localStorage.getItem(storeKey)
    if (raw && !compare) {
      const state = decode(raw)
      for (const item of state.supply) item.supplier ??= 5
      state.accounts[0]!.name = 'Admin'
      for (const x of state.accounts) if (x.role !== 6) x.username ??= usernameFor(x.id, x.name)
      for (const v of state.vouchers) v.owner ??= state.orders.find((o) => o.id === v.source)?.seller ?? 1
      for (const order of state.orders) recordPayment(state, order)
      return state
    }
  } catch {
    /* Data simulasi tidak tersedia. */
  }
  const s = initial()
  for (const order of s.orders) recordPayment(s, order)
  if (compare) {
    for (const a of s.accounts) {
      a.cart = { 0: { qty: 1, price: s.goods[0]!.prices[a.role] ?? 200000n } }
      a.till = { 0: { qty: 1, price: 200000n } }
    }
  }
  return s
}
function Roles() {
  const { a, s, switchTo } = useScreen()
  return (
    <>
      {s.accounts.slice(0, 7).map((x) => (
        <Row
          key={x.id}
          name={personas[x.role]}
          sub={x.role ? x.name : undefined}
          side={x.id === a.id ? <span className="tag">Aktif</span> : <Face name={x.name} />}
          on={() => switchTo(x.id)}
        />
      ))}
      <details>
        <summary>Akun demo lainnya</summary>
        {s.accounts
          .slice(7)
          .filter((x) => !x.archived && x.active && x.verified !== false)
          .map((x) => (
            <Row
              key={x.id}
              name={x.name}
              sub={personas[x.role] + ' · ' + x.branch}
              on={() => switchTo(x.id)}
            />
          ))}
      </details>
      <Row icon="UserRound" name="Halaman login" on={() => switchTo(-1)} />
    </>
  )
}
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
    navigate = useNavigate()
  const [s, save] = useState(load),
    live = useRef(s),
    stored = useRef<string | null>(null)
  /** Data terbaru, termasuk perubahan dari tab lain yang belum sempat tampil di sini. */
  function fresh() {
    const raw = localStorage.getItem(storeKey)
    if (raw && raw !== stored.current && !compare) {
      live.current = decode(raw)
      stored.current = raw
    }
    return live.current
  }
  function commit(next: State) {
    const raw = encode(next)
    localStorage.setItem(storeKey, raw)
    stored.current = raw
    live.current = next
    save(next)
  }
  const [cart, setCart] = useState(() => readCart(localStorage.getItem(cartKey)))
  function keepCart(next: GuestCart) {
    localStorage.setItem(cartKey, JSON.stringify(next))
    setCart(next)
  }
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.storageArea !== localStorage) return
      if (e.key === cartKey) setCart(readCart(e.newValue))
      if (e.key !== storeKey && e.key !== null) return
      // Data dikembalikan ke contoh awal di tab lain.
      if (!e.newValue) location.reload()
      else if (e.newValue !== stored.current) {
        stored.current = e.newValue
        live.current = decode(e.newValue)
        save(live.current)
      }
    }
    addEventListener('storage', sync)
    return () => removeEventListener('storage', sync)
  }, [])
  const parts = loc.pathname.split('/').filter(Boolean)
  const [who, setWho] = useState(() =>
    compare
      ? Number(params.get('qa'))
      : Number(sessionStorage.getItem('persona') ?? -1),
  )
  const a = s.accounts[who] ?? s.accounts[0]!
  const signedOut =
    who < 0 ||
    !s.accounts[who] ||
    !a.active ||
    !!a.pendingRecovery ||
    a.archived ||
    !!blocked(a, 'login')
  /** Web utama terbuka untuk siapa saja, dengan atau tanpa sesi. */
  const front = !parts.length && !compare,
    guest = parts[0] === 'keranjang'
  const login = !front && !guest && (authPages.includes(parts[0] ?? '') || signedOut)
  const outside = front || guest || login
  const start = a.role === 6 ? 'catalog' : 'home'
  const wrong = parts[0] === 'demo' && Number(parts[1]) !== who
  const requested = outside
    ? authPages.includes(parts[0] ?? '')
      ? parts[0]!
      : 'login'
    : parts[0] === 'dokumen'
      ? 'invoice'
      : wrong
        ? start
        : (parts[2] ?? start)
  const [small, resize] = useState(() => matchMedia('(max-width:899px)').matches)
  useEffect(() => {
    const media = matchMedia('(max-width:899px)')
    const update = () => resize(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const [phone, mode] = useState(false)
  // Tata letak HP berlaku untuk semua peran. Izin dan isi tetap ditentukan oleh peran.
  const compact = small || phone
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
  const id = wrong ? 0 : Number(parts[3] ?? 0),
    rawTab = new URLSearchParams(loc.search).get('tab'),
    tab = wrong ? 0 : !a.role && p === 'members' && rawTab === null ? 4 : Math.max(0, Number(rawTab) || 0)
  useEffect(() => {
    if (outside || p !== 'packdetail' || compare) return
    const item = fresh().packs.find(
      (x) => x.id === id && x.to === who && !x.viewed && x.status === 'Baru' && x.expires > Date.now(),
    )
    if (!item) return
    const next = structuredClone(live.current)
    next.packs.find((x) => x.id === id)!.viewed = Date.now()
    commit(next)
  }, [id, outside, p, who])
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
  const topMobile =
    loc.state?.from !== 'all' &&
    (p === 'inventory' ? hub : frame.bottom.includes(p) || (a.role === 1 && p === 'orders'))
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
  function go(path: string, replace = false) {
    expand(null)
    if (compact && !a.role && path === 'alerts') path = 'activity'
    if (!compact && path === 'alerts') {
      show('Notifikasi', <Notifications popup />)
      return
    }
    sessionStorage.setItem(scrollKey, String(scrollY))
    close()
    const auth = authPages.includes(path.split('?')[0]!)
    if (path === 'login') {
      sessionStorage.setItem('persona', '-1')
      setWho(-1)
    }
    navigate(auth ? '/' + path : '/demo/' + who + '/' + path, {
      replace,
      state: { owner: who, from: replace && path.split('?')[0] === p ? loc.state?.from : p },
    })
  }
  function switchTo(next: number) {
    const x = fresh().accounts[next]
    if (next >= 0 && x?.pendingRecovery) {
      say('Gunakan tautan pemulihan di email simulasi terbaru.')
      return
    }
    if (next >= 0 && x?.verified === false) {
      say('Aktifkan akun melalui email simulasi di halaman login.')
      return
    }
    const restriction = x && blocked(x, 'login')
    if (restriction) {
      say(
        'Akses akun sedang ditangguhkan hingga ' +
          restriction.until +
          '. ' +
          restriction.reason +
          '. Hubungi Customer Service.',
      )
      return
    }
    if (next >= 0 && (!x?.active || x.archived)) {
      say('Akun tidak aktif.')
      return
    }
    close()
    expand(null)
    say('')
    sessionStorage.setItem('persona', String(next))
    setWho(next)
    // Tautan yang dibuka sebelum masuk dilanjutkan bila memang milik akun ini.
    const wanted =
      login &&
      ((parts[0] === 'demo' && Number(parts[1]) === next && parts[2]) || (parts[0] === 'dokumen' && next >= 0))
    const ordering = next >= 0 && takeCart(next)
    navigate(
      next < 0
        ? '/login'
        : ordering
          ? '/demo/' + next + '/' + ordering
          : wanted
            ? loc.pathname + loc.search
            : '/demo/' + next + '/' + (x!.role === 6 ? 'catalog' : 'home'),
      { replace: true },
    )
  }
  /** Keranjang web utama pindah ke akun pelanggan. Hasilnya halaman yang dituju bila sedang memesan. */
  function takeCart(next: number) {
    const ordering = sessionStorage.getItem(intentKey) === '1'
    sessionStorage.removeItem(intentKey)
    if (!Object.keys(cart).length) return
    const state = structuredClone(fresh()),
      buyer = state.accounts[next]!
    if (buyer.role !== 6) {
      if (ordering)
        say('Pesanan web utama memakai akun pelanggan. Isi keranjangnya tetap tersimpan di browser ini.')
      return
    }
    mergeCart(state, buyer, cart)
    commit(state)
    keepCart({})
    if (!ordering || !Object.keys(buyer.cart).length) return
    const short = Object.entries(buyer.cart).some(([g, x]) => x.qty > available(state, 0, Number(g)))
    return short ? 'basket' : 'checkout'
  }
  const site: Site = {
    cart,
    count: !signedOut && a.role === 6 ? countCart(quantities(a.cart)) : countCart(cart),
    account: signedOut ? undefined : a,
    hash: loc.hash,
    enter() {
      sessionStorage.removeItem(intentKey)
      navigate(signedOut ? '/login' : '/demo/' + who + '/' + (a.role === 6 ? 'account' : 'home'))
    },
    open(page) {
      if (page === 'keranjang' && !signedOut && a.role === 6) navigate('/demo/' + who + '/basket')
      else navigate('/' + page)
    },
    buy(product) {
      if (!signedOut && a.role === 6) {
        if (a.cart[product]) navigate('/demo/' + who + '/basket')
        else
          apply(
            (draft, x) => mergeCart(draft, x, { [product]: 1 }),
            s.goods[product]!.name + ' masuk ke keranjang.',
            'basket',
          )
        return
      }
      if (!cart[product]) keepCart(putCart(cart, product, 1))
      navigate('/keranjang')
    },
    put: (product, qty) => keepCart(putCart(cart, product, qty)),
    checkout() {
      sessionStorage.setItem(intentKey, '1')
      if (signedOut) navigate('/login')
      else switchTo(-1)
    },
  }
  const apply: Screen['apply'] = (fn, text = 'Perubahan disimpan.', path, mode) => {
    try {
      const copy = structuredClone(fresh()),
        actor = copy.accounts[who] ?? copy.accounts[0]!
      ensure(login || (actor.active && !actor.archived), 'Akses ditolak.')
      fn(copy, actor)
      commit(copy)
      if (!mode?.keep) close()
      say(text)
      if (path) go(path)
      return true
    } catch (e) {
      const reason =
        e instanceof DOMException
          ? 'Penyimpanan browser penuh. Perubahan belum disimpan. Kecilkan foto atau lampiran, lalu coba lagi.'
          : e instanceof Error
            ? e.message
            : 'Periksa isian.'
      if (mode?.raise) throw Error(reason, { cause: e })
      say(reason, true)
      return false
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
    go(parent ?? start, true)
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
  // Pelanggan yang sudah masuk memakai keranjang akunnya.
  const claim = useEffectEvent(() => {
    if (!guest || signedOut || a.role !== 6) return
    takeCart(who)
    navigate('/demo/' + who + '/basket', { replace: true })
  })
  useEffect(() => claim(), [guest, who])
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
      ? 'ARASS & Co | Extrait de Parfum'
      : 'ARASS & Co · ' + (guest ? 'Keranjang' : login ? 'Masuk' : personas[a.role])
    // Tautan bagian pada web utama digulir oleh halaman itu sendiri.
    if (front && loc.hash) return
    if (actionOpen || loc.state?.documentOwner === who) return
    const node =
      trayOrigin.current === loc.key
        ? document.querySelector<HTMLButtonElement>('.quick-action')
        : document.querySelector('main')
    trayOrigin.current = null
    if (!document.activeElement?.closest('.transaction-buttons,.order-history,dialog'))
      node?.focus({ preventScroll: true })
    window.scrollTo(0, Number(sessionStorage.getItem(scrollKey) ?? 0))
    const saveScroll = () => sessionStorage.setItem(scrollKey, String(scrollY))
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
    login,
    requested,
    compact,
    actionOpen,
    p,
    scrollKey,
  ])
  useEffect(() => {
    if (!compare) return
    let alive = true
    Promise.all([document.fonts.ready, ...Array.from(document.images, (x) => x.decode())]).then(() =>
      requestAnimationFrame(() => {
        if (alive) document.body.dataset.qaReady = 'true'
      }),
    )
    return () => {
      alive = false
      delete document.body.dataset.qaReady
    }
  }, [loc.key])
  const list = menu(a.role).filter((x) => permittedPage(a, x)),
    top = list.filter((x) => !['alerts', 'account'].includes(x))
  function openGroup(page: string) {
    const first = groups[page]?.find((item) => permittedPage(a, item.path))
    if (!first) return
    if (selected?.path === first.path && !(p === 'members' && tab !== 4)) expand(opened === page ? '' : page)
    else go(first.path)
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
      <button key={x} aria-current={current ? 'page' : undefined} onClick={() => go(x)}>
        <Icon name={iconFor(a.role, x)} />
        {label}
      </button>
    )
  }
  const news = messagesFor(s, a).filter((m) => !a.read.includes(m.id))
  const chooseRole = () => show('Ganti peran', <Roles />)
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
  const role = (
    <button className="role" onClick={chooseRole}>
      <Icon name="Users" size={17} />
      Ganti peran
    </button>
  )
  const isHome = p === 'home'
  /** Pembeli di layar lebar memakai kepala toko, bukan sidebar kerja. */
  const store = a.role === 6 && !compact
  const popup = news.find((x) => x.popup && !a.dismissed?.includes(x.id))
  const dismiss = (open: boolean) => {
    if (!popup) return
    if (open) apply((_, x) => markRead(x, popup.id), 'Pesan dibuka.', 'message/' + popup.id)
    else
      apply((_, x) => {
        ;(x.dismissed ??= []).push(popup.id)
      }, 'Pesan tetap tersedia di kotak masuk.')
  }
  return (
    <Context.Provider value={{ s, a, p, compact, id, tab, go, back, apply, show, close, say, switchTo }}>
      <SiteContext.Provider value={site}>
      <PrinterScope key={outside ? 'login' : a.id} owner={outside ? 'login' : String(a.id)}>
        {!outside && <Operations />}
        {front ? (
          <Landing />
        ) : guest ? (
          <GuestBasket />
        ) : login ? (
          <Login />
        ) : (
          <div
            className={
              'portal d20' +
              (phone ? ' handset' : '') +
              (store ? ' store' : '') +
              (!compact && !store && folded ? ' sidebar-hidden' : '')
            }
          >
            <a className="skip" href="#main">
              Lewati navigasi
            </a>
            {store && (
              <StoreHead page={group ?? p} roles={chooseRole} phone={() => mode(true)} />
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
                                  (!a.role && p === 'inventory' && tab >= 4 && item.path === 'inventory?tab=1') ||
                                  (!a.role && p === 'suppliers' && tab === 2 && item.path === 'suppliers?tab=3')
                                ? 'location'
                                : undefined
                          }
                          onClick={() => go(item.path)}
                        >
                          {item.label}
                        </button>
                      ))}
                </div>
              ))}
              <div className="foot">
                {role}
                <button onClick={() => mode(true)}>
                  <Icon name="Smartphone" />
                  Mode HP
                </button>
                <button onClick={() => navigate('/')}>
                  <Icon name="Store" />
                  Lihat web utama
                </button>
                <button onClick={() => go('account')}>
                  <Face name={a.name} />
                  {a.name}
                </button>
              </div>
            </aside>}
            <main data-view={p} data-tab={tab} id="main" tabIndex={-1}>
              <div className="page">
                <header>
                  <div className="identity">
                    {isHome ? (
                      compact ? null : (
                        <button onClick={() => go('account')}>
                          <Face name={a.name} />
                        </button>
                      )
                    ) : (compact ? topMobile : !a.role || menu(a.role).includes(p)) ? null : (
                      <button className="square" aria-label="Kembali" onClick={back}>
                        <Icon name="ChevronLeft" />
                      </button>
                    )}
                    <Entrance as="div" key={who + ':' + loc.pathname} effect="hero">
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
                    </Entrance>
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
                      <ProfileMenu night={night} toggle={() => theme(!night)} roles={chooseRole} />
                    </div>
                  )}
                  {!compact && (
                    <div className="tools">
                      <button className="square" aria-label="Ganti tema" onClick={() => theme(!night)}>
                        <Icon name={night ? 'Day' : 'Night'} />
                      </button>
                      {bell}
                    </div>
                  )}
                </header>
                {/* Langkah kasir memakai layar yang sama, jadi isian tidak hilang saat berpindah langkah. */}
                <Content key={who + ':' + loc.pathname + ':' + loc.search.replace(/[?&]step=\w+/, '')} />
                {p !== 'communication' && (
                  <footer>
                    ARASS &amp; Co ·{' '}
                    Simulasi · Data tersimpan di browser ini
                  </footer>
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
                    on={() => go(x)}
                  />
                ) : null,
              )}
            </nav>
            {compact && !!frame.quick.length && <ActionTray open={actionOpen} close={() => navigate(-1)} />}
            {phone && (
              <button className="desktop-mode btn" onClick={() => mode(false)}>
                <Icon name="Monitor" />
                Desktop
              </button>
            )}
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
                  {panel.body}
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
// Alamat toko lama tetap berlaku.
if (/^\/(toko|catalog)\/?$/.test(location.pathname)) history.replaceState(null, '', '/#aroma')
const [area, , opened] = location.pathname.split('/').filter(Boolean)
// Web utama dan halaman masuk gelap sejak tampilan pertama, jadi latarnya tidak berkedip.
if (!compare && (!['demo', 'dokumen'].includes(area ?? '') || Number(sessionStorage.getItem('persona') ?? -1) < 0))
  document.body.classList.add('night')
void boot(!area ? 'landing' : area === 'dokumen' ? 'invoice' : area === 'demo' ? opened : undefined, () =>
  createRoot(document.getElementById('root')!).render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  ),
)

if (import.meta.env.PROD && 'serviceWorker' in navigator)
  void navigator.serviceWorker
    .register('/offline.js')
    .catch(() => console.warn('Mode offline tidak tersedia.'))
