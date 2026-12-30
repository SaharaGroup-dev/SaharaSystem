import { useState, useEffect, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, useNavigate, useLocation } from 'react-router'
import {
  requestRecovery,
  normalizedPhone,
  account,
  blocked,
  ensure,
  issueLink,
  takeLink,
  personas,
  type State,
} from './domain'
import { initial } from './fixtures'
import { sections, menu, icons, permittedPage, messagesFor, title, tabs } from './navigation'
import {
  Context,
  Icon,
  Modal,
  Face,
  Row,
  Filter,
  Field,
  Form,
  Tabs,
  Empty,
  useScreen,
  type Panel,
  type Screen,
} from './ui'
import { Home, MenuGrid } from './home'
import { Shop } from './shop'
import { Office } from './office'
import { People } from './people'
import './styles.css'

const storeKey = 'sahara.demo.v11.5'
const params = new URLSearchParams(location.search)
const compare = import.meta.env.MODE === 'parity' && params.has('qa')
const encode = (s: State) =>
  JSON.stringify(s, (_, v) => (typeof v === 'bigint' ? { $rupiah: v.toString() } : v))
function load(): State {
  try {
    const raw = sessionStorage.getItem(storeKey)
    if (raw && !compare) {
      const state: State = JSON.parse(raw, (_, v) => (v?.$rupiah !== undefined ? BigInt(v.$rupiah) : v))
      for (const item of state.supply) item.supplier ??= 5
      for (const v of state.vouchers) v.owner ??= state.orders.find((o) => o.id === v.source)?.seller ?? 1
      return state
    }
  } catch {
    /* Data sesi tidak tersedia. */
  }
  const s = initial()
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
          sub={x.name}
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
function Search({ drawer = false }: { drawer?: boolean }) {
  const { a, go } = useScreen(),
    [q, set] = useState('')
  const items = [
    ...sections(a.role).flatMap((group) => group.entries),
    { path: 'all', label: 'Semua Menu', icon: icons.all },
    ...(!a.role
      ? [
          { path: 'orders?tab=1', label: 'Pesanan Masuk', icon: icons.orders },
          { path: 'orders?tab=5', label: 'Bukti pembayaran', icon: icons.orders },
        ]
      : []),
  ].filter((x) => permittedPage(a, x.path) && x.label.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <Filter value={q} on={set} placeholder="Cari menu" />
      {items.map((x) => (
        <Row key={x.path} name={x.label} icon={x.icon} on={() => go(x.path)} />
      ))}
      {!items.length && <Empty>Menu tidak ditemukan.</Empty>}
      {drawer && <Row name="Keluar" icon="LockKeyhole" on={() => go('login')} />}
    </>
  )
}
function Login() {
  const { p, s, go, apply, switchTo, show, say } = useScreen()
  const [r, set] = useState(p === 'signup' ? 6 : params.get('portal') === '6' ? 6 : 2)
  const customer = r === 6,
    signup = p === 'signup',
    forgot = p === 'forgot'
  return (
    <main className="login">
      <section className="card">
        <Brand />
        <h1>{signup ? 'Daftar pelanggan' : forgot ? 'Pulihkan akun' : 'Selamat datang'}</h1>
        <p>{customer ? 'Portal pelanggan' : 'Portal mitra dan operasional'}</p>
        <Tabs
          items={['Internal', 'Pelanggan']}
          index={customer ? 1 : 0}
          on={(i) => {
            set(i ? 6 : 2)
            if (signup && !i) go('login')
          }}
        />
        <Form
          key={p + r}
          submit={signup ? 'Daftar' : forgot ? 'Kirim tautan pemulihan' : 'Masuk'}
          on={(d) => {
            const email = d.email!.toLowerCase(),
              existing = s.accounts.find(
                (x) =>
                  x.email.toLowerCase() === email ||
                  (!forgot && !customer && (x.phone === email || ('mitra.demo' === email && x.id === r))),
              )
            if (forgot) {
              const confirmation = 'Jika akun terdaftar, tautan pemulihan dikirim melalui simulasi.'
              let issued = 0
              if (
                existing &&
                existing.role === r &&
                existing.active &&
                existing.verified !== false &&
                !existing.archived
              )
                apply((draft) => {
                  issued = issueLink(draft, draft.accounts[existing.id]!, 'Pemulihan')
                }, confirmation)
              show(
                'Pemulihan akses',
                <>
                  <p>{confirmation}</p>
                  <button
                    className="btn"
                    onClick={() => {
                      if (!existing || !issued) {
                        say('Tidak ada pesan di kotak simulasi.')
                        return
                      }
                      show(
                        'Email simulasi',
                        <Form
                          submit="Buat sandi"
                          on={(values) => {
                            ensure(
                              values.demo && values.demo.length >= 8,
                              'Minimal delapan karakter simulasi.',
                            )
                            apply(
                              (draft) => takeLink(draft.accounts[existing.id]!, issued),
                              'Tautan digunakan. Sandi simulasi tidak disimpan.',
                              'login',
                            )
                          }}
                        >
                          <small>Ini adalah simulasi tautan sekali pakai milik penerima.</small>
                          <Field name="demo" label="Sandi demo baru" type="password" />
                        </Form>,
                      )
                    }}
                  >
                    Buka kotak simulasi
                  </button>
                  <button className="primary" onClick={() => go('login')}>
                    Kembali ke login
                  </button>
                </>,
              )
              return
            }
            if (signup) {
              ensure(!existing, 'Email sudah digunakan.')
              ensure(
                /^62\d{8,13}$/.test(normalizedPhone(d.phone!)) &&
                  !s.accounts.some((x) => normalizedPhone(x.phone) === normalizedPhone(d.phone!)),
                'Periksa nomor HP simulasi.',
              )
              ensure(
                email.endsWith('.invalid') || email.endsWith('.test'),
                'Gunakan alamat simulasi .invalid atau .test.',
              )
              const id = s.accounts.length
              if (
                apply((draft) => {
                  draft.accounts.push({ ...account(id, 6, d.name!), email, phone: d.phone! })
                }, 'Pendaftaran simulasi berhasil.')
              )
                switchTo(id)
              return
            }
            ensure(existing?.role === r, 'Periksa akun dan portal demo.')
            if (existing.link && (existing.link.kind === 'Aktivasi' || existing.pendingRecovery)) {
              const link = existing.link
              show(
                existing.pendingRecovery ? 'Pemulihan akun' : 'Aktivasi akun',
                <Form
                  submit={existing.pendingRecovery ? 'Buat sandi' : 'Aktifkan'}
                  on={(data) => {
                    ensure(data.confirm && data.confirm.length >= 8, 'Minimal delapan karakter simulasi.')
                    if (apply((d) => takeLink(d.accounts[existing.id]!, link.id))) switchTo(existing.id)
                  }}
                >
                  <p>Buka tautan sekali pakai untuk {existing.email} di kotak simulasi.</p>
                  <Field label="Sandi demo baru" name="confirm" type="password" />
                </Form>,
              )
              return
            }
            switchTo(existing.id)
          }}
        >
          <small>Simulasi lokal. Gunakan data contoh, tanpa sandi asli.</small>
          {!customer && (
            <label>
              Akun demo
              <select value={r} onChange={(e) => set(+e.target.value)}>
                {personas.slice(0, 6).map((n, i) => (
                  <option value={i} key={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          )}
          {signup && (
            <>
              <Field label="Nama lengkap" name="name" />
              <Field label="Nomor HP" type="tel" name="phone" />
            </>
          )}
          <Field
            name="email"
            type={customer || forgot ? 'email' : 'text'}
            label={customer || forgot ? 'Email' : 'Username atau nomor HP'}
            value={signup ? '' : customer || forgot ? s.accounts[r]?.email : 'mitra.demo'}
          />
          {!forgot && <Field name="demo" label="Kata sandi" type="password" value="simulasi!" />}
        </Form>
        {!signup && !forgot && (
          <>
            <button className="link" onClick={() => go('forgot')}>
              Lupa kata sandi?
            </button>
            {[1, 2, 3, 4, 6].includes(r) && (
              <button
                className="btn"
                onClick={() =>
                  show(
                    'Google · Simulasi',
                    <Row name={s.accounts[r]!.name} sub={s.accounts[r]!.email} on={() => switchTo(r)} />,
                  )
                }
              >
                Lanjutkan dengan Google · Demo
              </button>
            )}
          </>
        )}
        {customer && !signup && !forgot && (
          <button className="link" onClick={() => go('signup')}>
            Daftar pelanggan
          </button>
        )}
        {(forgot || signup) && (
          <button className="link" onClick={() => go('login')}>
            Kembali ke login
          </button>
        )}
        {forgot && (
          <button
            className="link"
            onClick={() =>
              show(
                'Kehilangan akses email',
                <Form
                  submit="Ajukan pemulihan"
                  on={(d) => {
                    const owner = s.accounts.find(
                      (x) =>
                        x.role === r &&
                        (x.email.toLowerCase() === d.account!.toLowerCase() ||
                          (x.phone && normalizedPhone(x.phone) === normalizedPhone(d.account!))),
                    )
                    ensure(owner, 'Periksa identitas akun dan portal demo.')
                    apply(
                      (draft) => requestRecovery(draft, draft.accounts[owner.id]!, d.email!, d.note!),
                      'Pengajuan diteruskan ke Admin Pusat.',
                    )
                  }}
                >
                  <Field name="account" label="Email lama atau nomor HP" />
                  <Field name="email" label="Email simulasi baru" type="email" />
                  <Field name="note" label="Keterangan identitas fiktif" />
                  <small>Hanya gunakan data simulasi. Tidak ada pesan yang dikirim.</small>
                </Form>,
              )
            }
          >
            Tidak bisa mengakses email
          </button>
        )}
        <button className="role" onClick={() => show('Ganti peran', <Roles />)}>
          <Icon name="Users" /> Ganti peran
        </button>
      </section>
    </main>
  )
}
function Brand() {
  return (
    <div className="brand">
      <b>S</b>Sahara<span>System</span>
    </div>
  )
}
function Content() {
  const { p, a } = useScreen()
  if (!permittedPage(a, p)) return <Empty>Akses ditolak. Pilih menu yang tersedia untuk akun ini.</Empty>
  if (p === 'home') return <Home />
  if (p === 'all') return <MenuGrid full />
  if (
    'new catalog products detail basket checkout orders incoming order review proof return sale pos receipt history invoice tracking send newReturn'
      .split(' ')
      .includes(p)
  )
    return <Shop />
  if (
    'inventory count moves finance potential cost reports margin reconcile voucher liability ledger suppliers supply offers po sdetail podetail vendor newOffer edit import promo promolog'
      .split(' ')
      .includes(p)
  )
    return <Office />
  return <People />
}
function App() {
  const loc = useLocation(),
    navigate = useNavigate()
  const [s, save] = useState(load),
    live = useRef(s)
  const parts = loc.pathname.split('/').filter(Boolean)
  const [who, setWho] = useState(() =>
    compare ? Number(params.get('qa')) : Number(sessionStorage.getItem('persona') ?? 0),
  )
  const a = s.accounts[who] ?? s.accounts[0]!
  const login =
    ['login', 'signup', 'forgot'].includes(parts[0] ?? '') ||
    who < 0 ||
    !s.accounts[who] ||
    !a.active ||
    !!a.pendingRecovery ||
    a.archived ||
    !!blocked(a, 'login')
  const start = a.role === 6 ? 'catalog' : 'home'
  const wrong = parts[0] === 'demo' && Number(parts[1]) !== who
  const p = login
    ? ['signup', 'forgot'].includes(parts[0] ?? '')
      ? parts[0]!
      : 'login'
    : wrong
      ? start
      : (parts[2] ?? start)
  const id = wrong ? 0 : Number(parts[3] ?? 0),
    rawTab = new URLSearchParams(loc.search).get('tab'),
    tab = wrong ? 0 : p === 'orders' && !a.role && rawTab === null ? 1 : Math.max(0, Number(rawTab) || 0)
  useEffect(() => {
    if (login || p !== 'packdetail' || compare) return
    const item = live.current.packs.find(
      (x) => x.id === id && x.to === who && !x.viewed && x.status === 'Baru' && x.expires > Date.now(),
    )
    if (!item) return
    const next = structuredClone(live.current)
    next.packs.find((x) => x.id === id)!.viewed = Date.now()
    sessionStorage.setItem(storeKey, encode(next))
    live.current = next
    save(next)
  }, [id, login, p, who])
  const [night, theme] = useState(() => localStorage.saharaNight === '1'),
    [phone, mode] = useState(false)
  const [panel, setPanel] = useState<Panel>(),
    [notice, setNotice] = useState('')
  const [expanded, expand] = useState<string | null>(null)
  const submenus: Record<string, string[]> = {
    finance: ['reconcile', 'voucher', 'liability', 'margin'],
    promo: ['promolog'],
    products: ['import', 'products?tab=1'],
    reports: ['ledger'],
    pos: ['history'],
  }
  const children = (x: string) =>
    submenus[x]?.map((path) => (path === 'products?tab=1' ? 'Riwayat harga' : title(a.role, path))) ??
    tabs[x]
  const group =
    p === 'new' ? 'orders' : (!a.role && Object.keys(submenus).find((x) => submenus[x]?.includes(p))) || p
  const opened = expanded ?? group
  const show = (title: string, body: ReactNode) => setPanel({ title, body }),
    close = () => setPanel(undefined)
  function say(t: string) {
    setNotice(t)
  }
  function go(path: string, replace = false) {
    close()
    const auth = ['login', 'forgot', 'signup'].includes(path)
    if (path === 'login') {
      sessionStorage.setItem('persona', '-1')
      setWho(-1)
    }
    navigate(auth ? '/' + path : '/demo/' + who + '/' + path, { replace, state: { owner: who } })
  }
  function switchTo(next: number) {
    const x = live.current.accounts[next]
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
    setNotice('')
    sessionStorage.setItem('persona', String(next))
    setWho(next)
    navigate(next < 0 ? '/login' : '/demo/' + next + '/' + (x!.role === 6 ? 'catalog' : 'home'), {
      replace: true,
    })
  }
  const apply: Screen['apply'] = (fn, text = 'Perubahan disimpan.', path) => {
    try {
      const copy = structuredClone(live.current),
        actor = copy.accounts[who] ?? copy.accounts[0]!
      ensure(login || (actor.active && !actor.archived), 'Akses ditolak.')
      fn(copy, actor)
      sessionStorage.setItem(storeKey, encode(copy))
      live.current = copy
      save(copy)
      close()
      say(text)
      if (path) go(path)
      return true
    } catch (e) {
      say(
        e instanceof DOMException
          ? 'Penyimpanan sesi penuh. Kurangi ukuran lampiran.'
          : e instanceof Error
            ? e.message
            : 'Periksa isian.',
      )
      return false
    }
  }
  const back = () => {
    if (loc.state?.owner === who) navigate(-1)
    else go(start, true)
  }
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3900)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    document.body.classList.toggle('night', night)
    localStorage.saharaNight = night ? '1' : '0'
  }, [night])
  useEffect(() => {
    setPanel(undefined)
    document.title = 'SaharaSystem · ' + (login ? 'Masuk' : personas[a.role])
    const k = 'scroll:' + who + ':' + loc.key
    const node = document.querySelector('main')
    node?.focus({ preventScroll: true })
    window.scrollTo(0, Number(sessionStorage.getItem(k) ?? 0))
    const saveScroll = () => sessionStorage.setItem(k, String(scrollY))
    window.addEventListener('scroll', saveScroll)
    function shortcut(e: KeyboardEvent) {
      if (!login && e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        setPanel({ title: 'Cari menu', body: <Search /> })
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('scroll', saveScroll)
      window.removeEventListener('keydown', shortcut)
    }
  }, [loc.key, who, a.role, login])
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
  const bottom = !a.role
    ? top.slice(0, 5)
    : a.role === 6
      ? ['catalog', 'basket', 'orders', 'account', 'all']
      : a.role === 5
        ? ['home', 'supply', 'offers', 'po', 'all']
        : ['home', 'catalog', 'orders', 'pos', 'all']
  function nav(x: string) {
    const label =
      x === 'orders' ? 'Pesanan' : x === 'supply' ? 'Katalog' : x === 'po' ? 'PO' : title(a.role, x)
    return (
      <button
        key={x}
        aria-current={group === x ? 'page' : undefined}
        onClick={() => {
          expand(null)
          go(x)
        }}
      >
        <Icon name={icons[x] ?? 'House'} />
        {label}
      </button>
    )
  }
  const role = (
    <button className="role" onClick={() => show('Ganti peran', <Roles />)}>
      <Icon name="Users" size={17} />
      Ganti peran
    </button>
  )
  const news = messagesFor(s, a).filter((m) => !a.read.includes(m.id))
  const isHome = p === 'home'
  const popup = news.find((x) => x.popup)
  const dismiss = (open: boolean) => {
    if (!popup) return
    apply((_, x) => x.read.push(popup.id), 'Pesan dibaca.', open ? 'message/' + popup.id : undefined)
  }
  return (
    <Context.Provider value={{ s, a, p, id, tab, go, back, apply, show, close, say, switchTo }}>
      {login ? (
        <Login />
      ) : (
        <div className={'portal' + (phone ? ' handset' : '')}>
          <a className="skip" href="#main">
            Lewati navigasi
          </a>
          <aside>
            <Brand />
            {!!a.role && <small>{personas[a.role]}</small>}
            {top.map((x, i) => (
              <div key={x} className={!a.role && i === 5 ? 'divider' : ''}>
                <div className="navline">
                  {nav(x)}
                  {!a.role && children(x) && (
                    <button
                      aria-label={'Submenu ' + title(a.role, x)}
                      aria-expanded={opened === x}
                      onClick={() => expand(opened === x ? '' : x)}
                    >
                      <Icon name="ChevronDown" size={14} />
                    </button>
                  )}
                </div>
                {!a.role &&
                  opened === x &&
                  children(x)?.map((t, j) => (
                    <button
                      className="sub"
                      aria-current={
                        (submenus[x] ? submenus[x]?.[j] === p : group === x && tab === j)
                          ? 'page'
                          : undefined
                      }
                      key={t}
                      onClick={() =>
                        go(submenus[x]?.[j] ?? (x === 'orders' && !j ? 'new' : x + '?tab=' + j))
                      }
                    >
                      {t}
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
              <button onClick={() => go('account')}>
                <Face name={a.name} />
                {a.name}
              </button>
            </div>
          </aside>
          <main data-view={p} data-tab={tab} id="main" tabIndex={-1}>
            <div className="page">
              <div className="mobile">
                <button
                  aria-label="Buka menu"
                  className="square"
                  onClick={() => show('Menu', <Search drawer />)}
                >
                  <Icon name="Menu" />
                </button>
                <strong className="grow">{a.role ? personas[a.role] : 'SaharaSystem'}</strong>
                {role}
                <button aria-label="Akun Saya" onClick={() => go('account')}>
                  <Face name={a.name} />
                </button>
              </div>
              <header>
                <div className="identity">
                  {isHome ? (
                    <button onClick={() => go('account')}>
                      <Face name={a.name} />
                    </button>
                  ) : (
                    <button className="square" aria-label="Kembali" onClick={back}>
                      <Icon name="ChevronLeft" />
                    </button>
                  )}
                  <div>
                    <h1>
                      {isHome
                        ? 'Assalamu’alaikum' +
                          (a.nickname.trim() || a.name.trim()
                            ? ', ' + (a.nickname.trim() || a.name.trim().split(' ')[0])
                            : '') +
                          '!'
                        : title(a.role, p)}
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
                {!a.role && p === 'members' && (
                  <button className="primary invite-action" onClick={() => go('newInvite')}>
                    <Icon name="Users" />
                    Pengajuan Mitra
                  </button>
                )}
                <div className={a.role ? 'tools personal' : 'tools'}>
                  <button
                    className="square"
                    aria-label="Cari menu"
                    onClick={() => show('Cari menu', <Search />)}
                  >
                    <Icon name="Search" />
                    {!a.role && <span>Cari menu</span>}
                  </button>
                  <button className="square" aria-label="Ganti tema" onClick={() => theme(!night)}>
                    <Icon name={night ? 'Day' : 'Night'} />
                  </button>
                  <button className="square" aria-label="Notifikasi" onClick={() => go('alerts')}>
                    <Icon name="Bell" />
                    {!!news.length && (
                      <i>
                        {!a.role
                          ? news.length + s.requests.filter((r) => r.status === 'Menunggu').length
                          : ''}
                      </i>
                    )}
                  </button>
                </div>
              </header>
              <Content key={who + ':' + loc.pathname + ':' + loc.search} />
              <footer>
                SaharaSystem ·{' '}
                {a.role
                  ? 'Simulasi ' + personas[a.role] + ' · Data sesi'
                  : 'Simulasi lokal · Data tersimpan selama sesi'}
              </footer>
            </div>
          </main>
          <nav className={p === 'all' ? 'lower' : ''} inert={p === 'all'}>
            {bottom.filter((x) => permittedPage(a, x)).map(nav)}
          </nav>
          {phone && (
            <button className="desktop-mode btn" onClick={() => mode(false)}>
              <Icon name="Monitor" />
              Desktop
            </button>
          )}
        </div>
      )}
      {!login && !panel && popup && (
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
                {notice && <div role="status">{notice}</div>}
              </>
            ),
          }}
          close={close}
        />
      )}
      {!panel && notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
