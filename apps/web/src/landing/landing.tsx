import {
  Fragment,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type RefObject,
} from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Icon, phoneIn, useScreen, whatsapp } from '../ui'
import { useSite } from '../site'
import { calm, image, moods, narrow, type Key, type Mood } from './canvas'
import { bottles, gallery, lines, shelf, shortScenes, stand, story, type Part } from './content'
import { installGlide } from './glide'
import { Bottle, Detail, Facts, Overlay } from './product'
import { followCursor, installHero, installJourney, installReveal, installStory, installTable } from './scenes'
import './landing.css'

const places = [
  ['#tentang', 'Tentang'],
  ['#founder', 'Founder'],
  ['#brand', 'Brand'],
  ['#galeri', 'Galeri'],
] as const
const address = (key: Key) => '#produk-' + key.toLowerCase()
const keyAt = (hash: string) => (Object.keys(bottles) as Key[]).find((x) => address(x) === hash)
function useMedia(query: string) {
  return useSyncExternalStore(
    (on) => {
      const media = matchMedia(query)
      media.addEventListener('change', on)
      return () => media.removeEventListener('change', on)
    },
    () => matchMedia(query).matches,
  )
}
/** Nama pintu masuk menurut akun yang sedang dipakai. */
function useDoor() {
  const { account, enter } = useSite()
  return { enter, label: account ? (account.role === 6 ? 'Akun saya' : 'Buka dashboard') : 'Masuk' }
}
/** Tautan WhatsApp CS dari Kontak bantuan di Pengaturan perusahaan. Kosong bila belum memuat nomor. */
function useHelp() {
  const { s } = useScreen()
  const phone = phoneIn(s.contact)
  return phone && whatsapp(phone, 'Assalamualaikum, saya ingin bertanya tentang produk ARA Innovation.')
}

export function Landing() {
  const { hash } = useSite()
  const root = useRef<HTMLElement>(null),
    label = useRef<HTMLDivElement>(null)
  const navigate = useNavigate(),
    here = useLocation(),
    chosen = useRef('')
  const slim = useMedia(narrow),
    still = useMedia(calm)
  const [menu, setMenu] = useState(false)
  const product = keyAt(hash)
  const visit = useEffectEvent((next: string) => {
    if (next === hash) return
    chosen.current = next
    void navigate(next)
  })
  useEffect(
    () => installGlide(root.current!, matchMedia(calm), (next) => visit(next)),
    [],
  )
  useEffect(() => installReveal(root.current!), [])
  useEffect(() => {
    // Tautan yang diketuk di halaman ini sudah digulir dengan halus.
    const glided = chosen.current === hash
    chosen.current = ''
    // Alamat produk dibuka dari bagian kedua brand, kecuali halamannya memang sudah terbuka.
    const shared = keyAt(hash) && window.scrollY < 8
    if (hash && !glided) document.getElementById(shared ? 'brand' : hash.slice(1))?.scrollIntoView()
  }, [hash])
  const view = (key: Key) => void navigate(address(key), { state: { rincian: true } })
  const closeProduct = () =>
    (here.state as { rincian?: boolean } | null)?.rincian ? navigate(-1) : navigate('/#brand', { replace: true })
  return (
    <main className="ar" ref={root} tabIndex={-1}>
      <TopBar openMenu={() => setMenu(true)} />
      <Hero />
      <section id="tentang" className="ar-tentang">
        <img
          className="ar-ph"
          data-par="50"
          src={image('laut')}
          alt="Tangan menyentuh permukaan laut keemasan saat senja"
          width={1350}
          height={1438}
        />
        <div className="ar-wrap">
          <h2 className="ar-disp" data-words>
            <span>Built</span> <span>on</span> <span className="ar-ital">Trust.</span>
          </h2>
          <div className="ar-vm">
            <div className="ar-visi" data-in>
              <h3>Visi</h3>
              <p className="ar-ital">
                Menjadi perusahaan Indonesia yang membawa nilai keberkahan, membangun ekosistem bisnis berkelas dunia,
                dan tetap berakar kuat pada nilai-nilai Nusantara.
              </p>
            </div>
            <div className="ar-misi" data-in>
              <h3>Misi</h3>
              <p>Mengembangkan Produk Berkualitas dan Kaya Manfaat.</p>
              <p>Membangun Ekosistem Bisnis yang Terstruktur dan Berkelanjutan.</p>
            </div>
          </div>
        </div>
      </section>
      {/* Susunan adegan berbeda di HP dan saat gerakan dikurangi, jadi kisahnya disusun ulang. */}
      <Story key={String(slim) + still} slim={slim} still={still} label={label} />
      <section id="brand" className="ar-brand" aria-label="ARASS & Co dan XANARA">
        {slim ? <Journey view={view} /> : <Duo view={view} still={still} label={label} />}
      </section>
      <section id="galeri" className="ar-film" aria-label="Galeri foto dari Instagram">
        <div className="ar-wrap">
          <h2 className="ar-disp">
            Dari keseharian <span className="ar-ital">dua brand kami</span>
          </h2>
        </div>
        {gallery.map((row, i) => (
          <div key={i} className={'ar-row' + (i ? ' ar-balik' : '')}>
            {/* Deretan kedua membuat putarannya tidak terputus. */}
            {(still ? [false] : [false, true]).map((copy) => (
              <Fragment key={String(copy)}>
                {row.map(([name, alt]) => (
                  <figure key={name} aria-hidden={copy || undefined}>
                    <img loading="lazy" src={image(name)} alt={copy ? '' : alt} />
                  </figure>
                ))}
              </Fragment>
            ))}
          </div>
        ))}
        <div className="ar-wrap ar-akhir">
          {moods.map((x) => (
            <a key={x} href={lines[x].link} target="_blank" rel="noopener noreferrer">
              {lines[x].handle}
            </a>
          ))}
        </div>
      </section>
      <Closing />
      <Rise />
      <div className="ar-kursor" ref={label} aria-hidden="true" />
      {menu && slim && <Menu close={() => setMenu(false)} />}
      {product && <Detail key={product} name={product} close={() => void closeProduct()} />}
    </main>
  )
}

/** Menempel di atas di semua bagian. Warnanya mengikuti bagian yang sedang lewat di belakangnya. */
function TopBar({ openMenu }: { openMenu: () => void }) {
  const { count, open } = useSite()
  const door = useDoor()
  const bar = useRef<HTMLElement>(null)
  const [stuck, stick] = useState(() => window.scrollY > 24),
    [light, lighten] = useState(false)
  useEffect(() => {
    const page = bar.current!.parentElement!
    const look = () => {
      stick(window.scrollY > 24)
      const line = bar.current!.offsetHeight / 2
      lighten(
        [...page.querySelectorAll('[data-light]')].some((x) => {
          const box = x.getBoundingClientRect()
          return box.top <= line && box.bottom > line
        }),
      )
    }
    look()
    const turned = new MutationObserver(look)
    turned.observe(page, { attributes: true, attributeFilter: ['data-light'], subtree: true })
    window.addEventListener('scroll', look, { passive: true })
    window.addEventListener('resize', look)
    return () => {
      turned.disconnect()
      window.removeEventListener('scroll', look)
      window.removeEventListener('resize', look)
    }
  }, [])
  return (
    <header className="ar-nav" ref={bar} data-stuck={stuck || undefined} data-terang={light || undefined}>
      <div className="ar-wrap">
        <nav aria-label="Utama">
          {places.map(([to, name]) => (
            <a key={to} className="ar-l" href={to}>
              {name}
            </a>
          ))}
        </nav>
        <a className="ar-logo" href="#atas" aria-label="ARA Innovation">
          <img src={image('logo')} alt="" width={420} height={212} />
          <img src={image('logo-gelap')} alt="" width={420} height={212} />
        </a>
        <div className="ar-entry">
          <button
            type="button"
            className="ar-l"
            aria-label={count ? 'Keranjang, ' + count + ' barang' : 'Keranjang'}
            onClick={() => open('keranjang')}
          >
            Keranjang{!!count && <b>{count}</b>}
          </button>
          <button type="button" className="ar-door" onClick={door.enter}>
            {door.label}
          </button>
          <button type="button" className="ar-l ar-tombolmenu" aria-haspopup="dialog" onClick={openMenu}>
            Menu
          </button>
        </div>
      </div>
    </header>
  )
}
/** Menu layar penuh, khusus HP. */
function Menu({ close }: { close: () => void }) {
  const door = useDoor(),
    help = useHelp()
  return (
    <Overlay label="Menu" className="ar-menu" close={close}>
      <button type="button" className="ar-tutup" onClick={close}>
        Tutup
      </button>
      <nav className="ar-disp" aria-label="Menu utama">
        {places.map(([to, name]) => (
          <a key={to} href={to} onClick={close}>
            {name}
          </a>
        ))}
      </nav>
      <div className="ar-menu-bawah">
        <button type="button" className="ar-btn" onClick={door.enter}>
          {door.label}
        </button>
        {help && (
          <a href={help} target="_blank" rel="noopener noreferrer">
            WhatsApp CS
          </a>
        )}
        {moods.map((x) => (
          <a key={x} href={lines[x].link} target="_blank" rel="noopener noreferrer">
            {lines[x].handle}
          </a>
        ))}
      </div>
    </Overlay>
  )
}

function Hero() {
  const hero = useRef<HTMLElement>(null),
    stage = useRef<ReturnType<typeof installHero>>(null)
  const [mood, show] = useState<Mood>('ARASS')
  useEffect(() => {
    const running = installHero(hero.current!, show)
    stage.current = running
    return () => running.remove()
  }, [])
  return (
    <section className="ar-hero" id="atas" ref={hero} data-hero data-mood="ARASS" aria-label="ARA Innovation">
      <canvas className="ar-sea" aria-hidden="true" />
      <Clouds />
      <div className="ar-stage" data-stage>
        {moods.map((x) => (
          <div key={x} className="ar-grup" data-g={x} style={x === 'ARASS' ? undefined : { opacity: 0 }}>
            {stand[x].map(({ key, d, ...at }) => (
              <Bottle
                key={key}
                name={key}
                sizes={`${narrow} calc(min(90vw, 42vh) * ${at.a}), calc(min(47vh, 28.5vw) * ${at.a})`}
                style={Object.fromEntries(Object.entries(at).map(([k, v]) => ['--' + k, v])) as CSSProperties}
                data-d={d}
                data-besar={at.mh === 100 || undefined}
                fetchPriority={x === 'ARASS' ? 'high' : 'low'}
              />
            ))}
          </div>
        ))}
      </div>
      <h1 className="ar-h1 ar-disp">
        <span>Wangi yang berkarakter, </span>
        <span>kulit yang terawat.</span>
      </h1>
      <div className="ar-dock">
        <div className="ar-wrap">
          <p>Parfum dan perawatan kulit</p>
          <div
            className="ar-pick"
            role="group"
            aria-label="Ganti brand"
            style={{ '--i': moods.indexOf(mood) } as CSSProperties}
          >
            {moods.map((x) => (
              <button
                key={x}
                type="button"
                className={x === mood ? 'ar-on' : undefined}
                aria-pressed={x === mood}
                onClick={() => stage.current?.pick(x, true)}
              >
                {lines[x].name}
              </button>
            ))}
          </div>
          <a href="#brand">Lihat produk</a>
        </div>
      </div>
    </section>
  )
}
const Clouds = () =>
  ['kiri', 'kanan'].map((side) => (
    <img
      key={side}
      className={'ar-lapis ar-' + side}
      data-lapis
      src={image('awan-tepi-' + side)}
      alt=""
      width={1400}
      height={360}
    />
  ))

function Words({ parts }: { parts: Part[] }) {
  let n = 0
  return parts.map(({ kind, text }) => {
    const Tag = kind === 'judul' ? 'h2' : 'p'
    return (
      <Tag
        key={text}
        className={kind === 'judul' ? 'ar-disp' : kind && kind.split(' ').map((x) => 'ar-' + x).join(' ')}
      >
        {/* Spasi dan tanda baca tidak diubah. */}
        {text.split(/(\s+)/).map((word, i) =>
          /^\s*$/.test(word) ? (
            word
          ) : (
            <span key={i} className="ar-k" style={{ '--n': n++ } as CSSProperties}>
              {word}
            </span>
          ),
        )}
      </Tag>
    )
  })
}
function Story({ slim, still, label }: { slim: boolean; still: boolean; label: RefObject<HTMLDivElement | null> }) {
  const el = useRef<HTMLElement>(null),
    film = useRef<ReturnType<typeof installStory>>(null)
  const [state, show] = useState({ scene: 0, playing: true, ended: false })
  const scenes = slim && !still ? shortScenes : story
  useEffect(() => {
    // Saat gerakan dikurangi, semua adegan tampil lengkap berurutan.
    if (still) return
    const running = installStory(el.current!, show),
      quiet = followCursor(label.current!, el.current!, running.hint)
    film.current = running
    return () => {
      quiet()
      running.remove()
      film.current = null
    }
  }, [still, label])
  return (
    <section
      id="founder"
      className={'ar-founder' + (still ? '' : ' ar-layar')}
      ref={el}
      aria-label="Founder story Bunda Ara"
    >
      <canvas className="ar-sea" aria-hidden="true" />
      <div className="ar-panggung">
        <div className="ar-potret">
          <div className="ar-foto">
            <img src={image('bunda-ara')} alt="Bunda Ara, pendiri ARA Innovation" width={1212} height={1891} />
          </div>
          <div className="ar-papan">
            <p className="ar-nama">Bunda Ara</p>
            {/* Nama PT hanya ada di papan nama ini, sama dengan company profile. */}
            <p className="ar-peran">
              FOUNDER &amp; CEO
              <br />
              <strong>PT ARAFAH GLOBAL NUSANTARA</strong>
            </p>
          </div>
        </div>
        <div className="ar-kisah">
          {scenes.map(({ kind, parts }, i) => (
            <div key={i} className={'ar-adegan' + (kind ? ' ar-' + kind : '')} data-adegan>
              <Words parts={parts} />
            </div>
          ))}
        </div>
        {!still && (
          <div className="ar-kendali" data-kendali>
            <div className="ar-garis" data-garis role="group" aria-label="Pilih adegan">
              {scenes.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Adegan ${i + 1} dari ${scenes.length}`}
                  aria-current={i === state.scene}
                  onClick={() => film.current?.go(i)}
                >
                  <i />
                </button>
              ))}
            </div>
            <button type="button" className="ar-jeda" onClick={() => film.current?.toggle()}>
              {state.ended ? 'Putar lagi' : state.playing ? 'Jeda' : 'Putar'}
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

/** Nama brand. XANARA memakai logonya sendiri. */
const BrandName = ({ mood, plain }: { mood: Mood; plain?: boolean }) =>
  mood === 'ARASS' ? (
    lines.ARASS.name
  ) : (
    <img className="ar-lx" src={image('logo-xanara')} alt={plain ? '' : 'XANARA'} width={1024} height={311} />
  )
/** Layar lebar: dua sisi, yang dipilih melebar. Sisi yang tertutup mengintip sendiri supaya terasa bisa dibuka. */
function Duo({
  view,
  still,
  label,
}: {
  view: (key: Key) => void
  still: boolean
  label: RefObject<HTMLDivElement | null>
}) {
  const el = useRef<HTMLDivElement>(null)
  const [mood, choose] = useState<Mood>('ARASS'),
    [peek, setPeek] = useState(false),
    [busy, rest] = useState(false),
    [known, learn] = useState(false)
  useEffect(() => {
    if (known || still) return
    let timer = 0,
      times = 0
    const look = () => {
      if (times++ >= 3) return
      setPeek(true)
      timer = window.setTimeout(() => {
        setPeek(false)
        timer = window.setTimeout(look, 6400)
      }, 1150)
    }
    const sight = new IntersectionObserver(
      (entries) => {
        clearTimeout(timer)
        setPeek(false)
        if (entries.at(-1)!.isIntersecting) timer = window.setTimeout(look, 900)
      },
      { threshold: 0.4 },
    )
    sight.observe(el.current!)
    return () => {
      clearTimeout(timer)
      sight.disconnect()
      setPeek(false)
    }
  }, [known, still])
  useEffect(() => {
    const leave = [...el.current!.querySelectorAll<HTMLButtonElement>('[data-buka]')].map((x) =>
      followCursor(
        label.current!,
        x,
        () => (x.closest('.ar-side.ar-on') ? '' : x.getAttribute('aria-label')!),
        x.dataset.buka === 'XANARA',
      ),
    )
    return () => leave.forEach((stop) => stop())
  }, [label])
  useEffect(() => {
    if (!busy) return
    const timer = setTimeout(() => rest(false), 1300)
    return () => clearTimeout(timer)
  }, [busy, mood])
  return (
    <div className={'ar-duo' + (busy ? ' ar-sibuk' : '')} ref={el} data-light={mood === 'XANARA' ? '' : undefined}>
      {moods.map((x) => {
        const { name, kind, intro, handle, link, keys, face } = lines[x],
          on = x === mood
        return (
          <div
            key={x}
            className={'ar-side ar-' + x.toLowerCase() + (on ? ' ar-on' : peek ? ' ar-intip' : '')}
            data-mood={x}
          >
            <div className="ar-full" inert={!on}>
              <div className="ar-kepala">
                <div>
                  <h2 className="ar-disp">
                    <BrandName mood={x} />
                  </h2>
                  <p className="ar-ital">{kind}</p>
                </div>
                <p className="ar-intro">{intro}</p>
              </div>
              <div className={'ar-barang ar-isi' + keys.length}>
                {keys.map((key) => (
                  <article key={key} aria-label={key}>
                    <button type="button" className="ar-lihat" tabIndex={-1} aria-hidden="true" onClick={() => view(key)}>
                      <Bottle name={key} sizes="calc(34vh * 0.668)" lazy />
                    </button>
                    <div>
                      <Facts name={key} view={view} />
                    </div>
                  </article>
                ))}
              </div>
              <div className="ar-ig">
                <a
                  className="ar-akun"
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={'Instagram ' + handle}
                >
                  {handle}
                </a>
              </div>
            </div>
            <button
              type="button"
              className="ar-lite"
              data-buka={x}
              aria-label={'Buka ' + name}
              inert={on}
              onPointerEnter={(e) => e.pointerType === 'mouse' && learn(true)}
              onClick={() => {
                learn(true)
                rest(true)
                choose(x)
                label.current?.classList.remove('ar-ada')
              }}
            >
              <span className="ar-disp">
                <BrandName mood={x} plain />
              </span>
              <Bottle name={face} sizes="calc(52vh * 0.668)" plain />
              <span className="ar-ajak">Buka {name}</span>
            </button>
          </div>
        )
      })}
    </div>
  )
}
const trip = moods.flatMap((mood) => lines[mood].keys.map((key) => ({ key, mood })))
/** HP: satu produk besar per geseran. */
function Journey({ view }: { view: (key: Key) => void }) {
  const el = useRef<HTMLDivElement>(null),
    ride = useRef<ReturnType<typeof installJourney>>(null)
  const [at, show] = useState(0)
  useEffect(() => {
    const running = installJourney(el.current!, show)
    ride.current = running
    return () => running.remove()
  }, [])
  return (
    <div className="ar-jelajah" ref={el} data-dunia="ARASS">
      <canvas className="ar-sea" aria-hidden="true" />
      <Clouds />
      <div className="ar-redup" />
      <div className="ar-terang" />
      <div
        className="ar-rel"
        data-rel
        tabIndex={0}
        role="group"
        aria-label="Geser untuk melihat tujuh produk"
        onClick={(e) => {
          const side = ride.current!.side(e.clientX)
          if (side) ride.current!.step(side)
          else view(trip[at]!.key)
        }}
      >
        {trip.map(({ key }) => (
          <div key={key} className="ar-slide" data-slide>
            <Bottle name={key} sizes="64vw" />
          </div>
        ))}
      </div>
      <div className="ar-teks" data-teks>
        {trip.map(({ key, mood }) => (
          <article key={key} aria-label={key} data-mood={mood} className={mood === 'XANARA' ? 'ar-gelap' : undefined}>
            <Facts name={key} view={view} button />
          </article>
        ))}
      </div>
      <div className="ar-jalur">
        {moods.map((mood) => (
          <button
            key={mood}
            type="button"
            aria-pressed={trip[at]!.mood === mood}
            aria-label={lines[mood].name}
            onClick={() => ride.current!.go(trip.findIndex((x) => x.mood === mood))}
          >
            {mood === 'ARASS' ? (
              lines.ARASS.name
            ) : (
              <>
                <img className="ar-lx" src={image('logo-xanara')} alt="" width={1024} height={311} />
                <img className="ar-lx-terang" src={image('logo-xanara-terang')} alt="" width={1024} height={311} />
              </>
            )}
          </button>
        ))}
      </div>
      <div className="ar-bawah" data-bawah>
        <button
          type="button"
          className="ar-panah ar-kiri"
          aria-label="Produk sebelumnya"
          disabled={!at}
          onClick={() => ride.current!.step(-1)}
        />
        <div className="ar-tengah">
          <span className="ar-geserlah">Geser ke samping</span>
          <div className="ar-titik" aria-hidden="true">
            {trip.map(({ key, mood }, i) => (
              <i
                key={key}
                className={(i === at ? 'ar-on' : '') + (mood !== trip[i - 1]?.mood && i ? ' ar-sela' : '')}
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          className="ar-panah"
          aria-label="Produk berikutnya"
          disabled={at === trip.length - 1}
          onClick={() => ride.current!.step(1)}
        />
      </div>
    </div>
  )
}

function Closing() {
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => installTable(el.current!), [])
  return (
    <section className="ar-end" aria-label="Penutup">
      <div className="ar-pentas" ref={el}>
        <canvas className="ar-meja" aria-hidden="true" />
        <div className="ar-wrap ar-pusat">
          <img className="ar-logobesar" src={image('logo-emas')} alt="ARA Innovation" width={900} height={455} data-in />
          {/* Belum ditautkan sampai domain ini dipastikan milik ARA Innovation. */}
          <p className="ar-situs ar-disp">arainnovation.com</p>
        </div>
        <div className="ar-barisan" aria-hidden="true">
          {shelf.map(([key, h]) => (
            <Bottle key={key} name={key} sizes="16vw" plain lazy style={{ '--h': h } as CSSProperties} />
          ))}
        </div>
      </div>
      <Foot />
    </section>
  )
}
/** Muncul mulai dari galeri, supaya tidak menutupi kendali cerita dan produk, dan naik di atas kaki halaman bila bisa menutupi tombolnya. */
function Rise() {
  const link = useRef<HTMLAnchorElement>(null)
  const [shown, show] = useState(false)
  useEffect(() => {
    const page = link.current!.parentElement!,
      gallery = page.querySelector('#galeri')!,
      foot = page.querySelector<HTMLElement>('.ar-foot')!
    // Bagian di atas layar tetap dihitung, jadi tombolnya bertahan sampai kaki halaman.
    const sight = new IntersectionObserver((entries) => show(entries.at(-1)!.isIntersecting), {
      rootMargin: '99999px 0px -40%',
    })
    const end = new IntersectionObserver((entries) =>
      link.current!.style.setProperty('--lift', (entries.at(-1)!.isIntersecting ? -foot.offsetHeight : 0) + 'px'),
    )
    sight.observe(gallery)
    end.observe(foot)
    return () => {
      sight.disconnect()
      end.disconnect()
    }
  }, [])
  return (
    <a ref={link} className="ar-rise" href="#atas" aria-label="Kembali ke atas" data-shown={shown || undefined}>
      <Icon name="ChevronLeft" />
    </a>
  )
}
function Foot() {
  const { account, open } = useSite()
  const door = useDoor(),
    help = useHelp()
  return (
    <footer className="ar-foot">
      <div className="ar-wrap">
        <span>© 2027 ARA Innovation</span>
        <nav aria-label="Kaki halaman">
          {help && (
            <a href={help} target="_blank" rel="noopener noreferrer">
              WhatsApp CS
            </a>
          )}
          {moods.map((x) => (
            <a key={x} href={lines[x].link} target="_blank" rel="noopener noreferrer">
              Instagram {lines[x].name}
            </a>
          ))}
          <button type="button" onClick={() => open('privasi')}>
            Privasi
          </button>
          <button type="button" onClick={() => open('syarat')}>
            Syarat
          </button>
          <button type="button" onClick={door.enter}>
            {account ? door.label : 'Masuk pelanggan dan mitra'}
          </button>
        </nav>
      </div>
      <div className="ar-wrap ar-join">
        <b className="ar-disp">Ikut menjual ARASS &amp; Co dan XANARA</b>
        <button type="button" className="ar-door" onClick={() => open('daftar-mitra')}>
          Daftar sebagai mitra
        </button>
      </div>
    </footer>
  )
}
