import { Fragment, useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { currency, price, type Product } from '@ara/core/domain'
import { stockFor } from '@ara/core/cart'
import { Icon, useScreen } from '../ui'
import { useSite } from '../site'
import { scents, type Scent } from './sea'
import { installGlide } from './glide'
import { installStage, neighbour } from './stage'
import './landing.css'

const image = (name: string) => '/aset/landing/' + name + '.webp'
const photos = Object.fromEntries(scents.map((x) => [x, image(x)])) as Record<Scent, string>
const bottles: Record<Scent, string> = {
  MATARA: 'Botol parfum MATARA berwarna amber dengan tutup hitam dan leher emas',
  MAJES: 'Botol parfum MAJES berwarna hitam',
  SEVRA: 'Botol parfum SEVRA bening merah muda',
}
/** Setiap momen punya foto dan kalimat sendiri, juga saat parfumnya sama. */
const moments: { name: string; scent: Scent; photo: string; alt: string; text: string }[] = [
  {
    name: 'Kuliah',
    scent: 'SEVRA',
    photo: 'sSEVRA',
    alt: 'Botol SEVRA di atas mawar merah',
    text: 'Segar dan ringan, dengan bergamot dan green tea di semprotan pertama.',
  },
  {
    name: 'Kerja',
    scent: 'SEVRA',
    photo: 'f4',
    alt: 'Botol SEVRA di balik kain tulle',
    text: 'Bersih dan rapi, dengan musk dan vetiver yang lembut di akhir.',
  },
  {
    name: 'Sehari-hari',
    scent: 'MATARA',
    photo: 'sMATARA',
    alt: 'Botol MATARA di atas kayu, dengan ylang ylang dan mawar',
    text: 'Floral, lembut, dan tidak terlalu berat. Nyaman untuk siang maupun malam.',
  },
  {
    name: 'Kencan',
    scent: 'MATARA',
    photo: 'f1',
    alt: 'Botol MATARA dipegang tangan di antara cahaya senja',
    text: 'Peony dan mawar yang lembut, lalu musk dan sandalwood yang hangat di kulit.',
  },
  {
    name: 'Acara formal',
    scent: 'MAJES',
    photo: 'f2',
    alt: 'Tangan menggenggam botol MAJES',
    text: 'Oud dan mawar yang berkarakter, untuk tampil lebih percaya diri.',
  },
  {
    name: 'Pesta malam',
    scent: 'MAJES',
    photo: 'sMAJES',
    alt: 'Botol MAJES di antara kayu dan kelopak mawar',
    text: 'Intens dan hangat. Amber, musk, dan caramel tinggal paling lama.',
  },
]
const film = [
  'Botol MATARA dipegang tangan di antara cahaya senja',
  'Tangan menggenggam botol MAJES',
  'Botol MATARA di dalam kotak berlapis satin tembaga',
  'Botol SEVRA di balik kain tulle',
  'Botol MAJES di atas tumpukan batu',
  'Tulisan SEVRA pada botol merah muda dari dekat',
  'Botol MATARA di atas balok kayu hitam',
  'Botol MATARA rebah di permukaan gelap',
]
const petals: [number, string, number, number, number][] = [
  [1, '6%', 58, -2, 17],
  [2, '25%', 38, -9, 22],
  [3, '48%', 34, -14, 20],
  [1, '67%', 62, -6, 24],
  [3, '86%', 44, -11, 18],
]
const instagram = 'https://www.instagram.com/arassnco/'

const cell = (column: string, row: string, extra?: CSSProperties): CSSProperties => ({
  gridColumn: column,
  gridRow: row,
  ...extra,
})

export function Landing() {
  const { s } = useScreen()
  const { hash } = useSite()
  const root = useRef<HTMLDivElement>(null),
    stage = useRef<ReturnType<typeof installStage>>(null)
  const [scent, pick] = useState<Scent>('MATARA')
  const [moment, choose] = useState(0)
  const find = (name: Scent) => s.goods.find((g) => g.story?.key === name && g.active)
  const navigate = useNavigate(),
    chosen = useRef('')
  const turn = useEffectEvent((step: 1 | -1) => pick(neighbour(scent, step)))
  useEffect(() => {
    const running = installStage(root.current!, photos, (step) => turn(step))
    stage.current = running
    return () => {
      running.remove()
      stage.current = null
    }
  }, [])
  useEffect(() => stage.current?.show(scent), [scent])
  const visit = useEffectEvent((next: string) => {
    if (next === hash) return
    chosen.current = next
    void navigate(next)
  })
  useEffect(
    () => installGlide(root.current!, matchMedia('(prefers-reduced-motion: reduce)'), (next) => visit(next)),
    [],
  )
  useEffect(() => {
    // Tautan yang diketuk di halaman ini sudah digulir dengan halus.
    const glided = chosen.current === hash
    chosen.current = ''
    if (hash && !glided) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])
  const layers = (alt: boolean) =>
    scents.map((x) => (
      <img
        key={x}
        className={x === scent ? undefined : 'off'}
        src={photos[x]}
        alt={alt ? bottles[x] : ''}
        fetchPriority={alt && x === 'MATARA' ? 'high' : undefined}
        draggable={false}
      />
    ))
  return (
    <main className="ar" ref={root} tabIndex={-1}>
      <TopBar />
      <section className="ar-hero" id="atas" data-hero aria-label="ARASS & Co">
        <canvas className="ar-sea" data-sea aria-hidden="true" />
        <div className="ar-stage" data-stage>
          <div className="ar-mirror" data-mirror aria-hidden="true">
            {layers(false)}
          </div>
          {layers(true)}
        </div>
        <div className="ar-herotext">
          <h1 className="ar-h1 ar-disp" data-title>
            <span>Wear your </span>
            <span>throne.</span>
          </h1>
          <div className="ar-dock">
            <div className="ar-wrap">
              <p>Tiga extrait de parfum, untuk setiap sisi dirimu.</p>
              <div
                className="ar-pick"
                role="group"
                aria-label="Ganti parfum"
                style={{ '--i': scents.indexOf(scent) } as CSSProperties}
              >
                {scents.map((x) => (
                  <button
                    key={x}
                    type="button"
                    className={x === scent ? 'on' : undefined}
                    aria-pressed={x === scent}
                    onClick={() => {
                      stage.current?.hold()
                      pick(x)
                    }}
                  >
                    {x}
                  </button>
                ))}
              </div>
              <a href="#aroma">Temukan aromamu</a>
            </div>
          </div>
        </div>
      </section>

      <section className="ar-mani">
        <img
          className="ar-scene ar-near"
          data-par="46"
          src={image('notes')}
          alt="Botol MATARA di atas kayu, dengan bunga ylang ylang dan mawar merah"
          width={1386}
          height={1002}
        />
        <div className="ar-wrap">
          <h2 className="ar-disp" data-words>
            <span>Tiga</span> <span>sisi.</span>
            <br />
            <span className="ar-ital">Satu</span> <span className="ar-ital">kamu.</span>
          </h2>
          <p data-in>
            Dirancang bukan untuk mengubah siapa kamu, tapi untuk merayakan jati dirimu yang sesungguhnya. Karena
            takhta tertinggi adalah saat kamu berani menjadi dirimu sendiri.
          </p>
        </div>
      </section>

      <section id="aroma" className="ar-scent ar-mat" aria-label="MATARA">
        <div className="ar-bg" />
        <div className="ar-glow" />
        <div className="ar-wrap">
          <div style={cell('1 / 8', '1', { alignSelf: 'start', position: 'relative' })} data-in>
            <h3 className="ar-disp">MATARA</h3>
            <p className="ar-tag ar-ital">{find('MATARA')?.story?.tagline}</p>
          </div>
          <div
            className="ar-bot"
            style={cell('5 / 9', '1 / 3', { width: '82%', margin: '150px auto 0' })}
            data-par="40"
          >
            <Bottle name="MATARA" />
          </div>
          <div style={cell('1 / 5', '2')} data-in>
            <p className="ar-desc ar-firm">{find('MATARA')?.story?.text}</p>
          </div>
          <div style={cell('9 / 13', '1 / 3', { alignSelf: 'end' })} data-in>
            <Notes g={find('MATARA')} firm />
            <Buy g={find('MATARA')} name="MATARA" />
          </div>
        </div>
      </section>

      <section className="ar-scent ar-maj" aria-label="MAJES">
        <div className="ar-bg" />
        <div className="ar-beam" />
        <div className="ar-wrap">
          <div style={cell('1 / 6', '1')} data-in>
            <h3 className="ar-disp" style={{ position: 'relative', zIndex: 2 }}>
              MAJES
            </h3>
            <p className="ar-tag ar-ital">{find('MAJES')?.story?.tagline}</p>
            <p className="ar-desc">{find('MAJES')?.story?.text}</p>
          </div>
          <div className="ar-bot" style={cell('6 / 10', '1', { width: '94%', margin: '0 auto' })} data-par="-36">
            <Bottle name="MAJES" />
          </div>
          <div style={cell('10 / 13', '1', { alignSelf: 'end', position: 'relative', zIndex: 2 })} data-in>
            <Notes g={find('MAJES')} />
            <Buy g={find('MAJES')} name="MAJES" />
          </div>
        </div>
        <div className="ar-ribs" />
      </section>

      <section className="ar-scent ar-sev" aria-label="SEVRA">
        <div className="ar-bg" />
        <canvas className="ar-veil" data-veil width={36} height={22} aria-hidden="true" />
        <div className="ar-wrap">
          <div className="ar-bot" style={cell('1 / 6', '1', { width: '80%', margin: '0 auto' })} data-par="34">
            <Bottle name="SEVRA" />
          </div>
          <div style={cell('6 / 13', '1', { position: 'relative', zIndex: 3 })}>
            <div data-in>
              <h3 className="ar-disp">SEVRA</h3>
              <p className="ar-tag ar-ital">{find('SEVRA')?.story?.tagline}</p>
            </div>
            <div className="ar-halves" data-in>
              <div>
                <p className="ar-firm">{find('SEVRA')?.story?.text}</p>
                <Buy g={find('SEVRA')} name="SEVRA" />
              </div>
              <Notes g={find('SEVRA')} firm />
            </div>
          </div>
        </div>
      </section>

      <section id="jam" className="ar-jam">
        <div className="ar-wrap">
          <div>
            <h2 className="ar-disp" data-in>
              Parfum punya <span className="ar-ital ar-gold">jam tayang</span>
            </h2>
            <p className="ar-lead" data-in>
              Tiap momen punya kebutuhan yang beda, begitu juga wanginya. Kamu mau ke mana hari ini?
            </p>
            <div className="ar-moms" role="group" aria-label="Pilih momen">
              {moments.map(({ name }, i) => (
                <button
                  key={name}
                  type="button"
                  className={'ar-mom' + (i === moment ? ' on' : '')}
                  aria-pressed={i === moment}
                  onClick={() => choose(i)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="ar-frame ar-near-in">
              {moments.map(({ name, photo, alt }, i) => (
                <img
                  key={name}
                  className={i === moment ? undefined : 'off'}
                  src={image(photo)}
                  alt={i === moment ? alt : ''}
                />
              ))}
            </div>
            <div className="ar-txt" aria-live="polite">
              {moments.map(({ name, scent, text }, i) => (
                <div key={name} className={i === moment ? undefined : 'off'}>
                  <p>{text}</p>
                  <Order g={find(scent)} name={scent} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="cerita" className="ar-test">
        <img
          className="ar-ph ar-near"
          data-par="50"
          src={image('laut')}
          alt="Tangan menyentuh permukaan laut keemasan saat senja"
        />
        <div className="ar-wrap">
          <h2 className="ar-disp" data-in>
            ARASS doesn’t tell. <span className="ar-ital ar-pale">ARASS tests.</span>
          </h2>
          <p data-in>
            ARASS tidak lahir dalam satu malam. Ada formula yang dicoba, dievaluasi, diubah, lalu dicoba lagi.
            Berbulan-bulan, sampai kami menemukan yang benar-benar kami percaya. Sebelum meminta kamu mencoba, kami
            sudah lebih dulu mencobanya berkali-kali.
          </p>
        </div>
      </section>

      <section className="ar-film" aria-label="Foto dari Instagram">
        <div className="ar-wrap">
          <h2 className="ar-disp">
            Hadir dengan tenang, <span className="ar-ital ar-gold">tinggalkan kesan panjang</span>
          </h2>
          <a className="ar-more" href={instagram} target="_blank" rel="noopener noreferrer">
            @arassnco di Instagram
          </a>
        </div>
        <div className="ar-row">
          {/* Deretan kedua membuat putarannya tidak terputus. */}
          {[false, true].map((copy) => (
            <Fragment key={String(copy)}>
              {film.map((alt, i) => (
                <figure key={alt} aria-hidden={copy || undefined}>
                  <img loading="lazy" src={image('f' + (i + 1))} alt={copy ? '' : alt} />
                </figure>
              ))}
            </Fragment>
          ))}
        </div>
      </section>

      <section className="ar-end">
        <div className="ar-petals" aria-hidden="true">
          {petals.map(([n, left, width, delay, time], i) => (
            <img
              key={i}
              src={image('p' + n)}
              alt=""
              style={{ left, width, animationDelay: delay + 's', animationDuration: time + 's' }}
            />
          ))}
        </div>
        <div className="ar-wrap ar-above">
          <h2 className="ar-disp" data-in>
            Make them <span className="ar-ital ar-gold">look twice</span>
          </h2>
          <p className="ar-sub">
            Pilih aroma yang paling merepresentasikan dirimu, lalu pesan langsung di sini.
          </p>
          <a className="ar-btn" href="#aroma">
            Pesan sekarang
          </a>
        </div>
        <div className="ar-trio" aria-hidden="true">
          <img src={photos.MAJES} alt="" />
          <img src={photos.MATARA} alt="" />
          <img src={photos.SEVRA} alt="" />
        </div>
        <Foot />
      </section>
      <Rise />
    </main>
  )
}
function TopBar() {
  const { count, account, enter, open } = useSite()
  const [stuck, stick] = useState(() => window.scrollY > 24)
  useEffect(() => {
    const look = () => stick(window.scrollY > 24)
    look()
    window.addEventListener('scroll', look, { passive: true })
    return () => window.removeEventListener('scroll', look)
  }, [])
  return (
    <header className="ar-nav" data-stuck={stuck || undefined}>
      <div className="ar-wrap">
        <nav aria-label="Utama">
          <a className="ar-l" href="#aroma">
            Tiga aroma
          </a>
          <a className="ar-l" href="#jam">
            Jam tayang
          </a>
          <a className="ar-l" href="#cerita">
            Cerita
          </a>
        </nav>
        <a className="ar-logo" href="#atas" aria-label="ARASS & Co">
          <img src={image('logo')} alt="" width={192} height={268} />
        </a>
        <div className="ar-entry">
          <button
            type="button"
            className="ar-l"
            aria-label={count ? 'Keranjang, ' + count + ' botol' : 'Keranjang'}
            onClick={() => open('keranjang')}
          >
            Keranjang{!!count && <b>{count}</b>}
          </button>
          <button type="button" className="ar-door" onClick={enter}>
            {account ? (account.role === 6 ? 'Akun saya' : 'Buka dashboard') : 'Masuk'}
          </button>
        </div>
      </div>
    </header>
  )
}
/** Muncul setelah pembuka lewat, dan naik di atas kaki halaman bila bisa menutupi tombolnya. */
function Rise() {
  const link = useRef<HTMLAnchorElement>(null)
  const [shown, show] = useState(false)
  useEffect(() => {
    const page = link.current!.parentElement!,
      hero = page.querySelector('[data-hero]')!,
      foot = page.querySelector<HTMLElement>('.ar-foot')!
    const sight = new IntersectionObserver(
      (entries) => {
        for (const x of entries)
          if (x.target === hero) show(x.intersectionRatio < 0.5)
          else link.current!.style.setProperty('--lift', (x.isIntersecting ? -foot.offsetHeight : 0) + 'px')
      },
      { threshold: [0, 0.5] },
    )
    sight.observe(hero)
    sight.observe(foot)
    return () => sight.disconnect()
  }, [])
  return (
    <a ref={link} className="ar-rise" href="#atas" aria-label="Kembali ke atas" data-shown={shown || undefined}>
      <Icon name="ChevronLeft" />
    </a>
  )
}
function Foot() {
  const { account, enter, open } = useSite()
  return (
    <footer className="ar-foot">
      <div className="ar-wrap">
        <span>© 2026 ARASS &amp; Co. Fragrance for every side of you.</span>
        <nav aria-label="Kaki halaman">
          <a href="#aroma">Tiga aroma</a>
          <a href="#jam">Jam tayang</a>
          <a href="#cerita">Cerita</a>
          <a href={instagram} target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <button type="button" onClick={() => open('privasi')}>
            Privasi
          </button>
          <button type="button" onClick={() => open('syarat')}>
            Syarat
          </button>
          <button type="button" onClick={enter}>
            {account ? (account.role === 6 ? 'Akun saya' : 'Buka dashboard') : 'Masuk pelanggan dan mitra'}
          </button>
        </nav>
      </div>
      <div className="ar-wrap ar-join">
        <b className="ar-disp">Ikut menjual ARASS &amp; Co</b>
        <button type="button" className="ar-door" onClick={() => open('daftar-mitra')}>
          Daftar sebagai mitra
        </button>
      </div>
    </footer>
  )
}
function Bottle({ name }: { name: Scent }) {
  return (
    <img className="ar-fl" src={photos[name]} alt={name + ' Extrait de Parfum 50 ml'} width={800} height={1200} />
  )
}
function Notes({ g, firm }: { g?: Product; firm?: boolean }) {
  return (
    <dl className={'ar-notes' + (firm ? ' ar-firm' : '')}>
      {g?.story?.notes.map(([name, text]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  )
}
/** Harga dan ketersediaan mengikuti katalog, jadi perubahan Admin langsung terlihat di sini. */
function Buy({ g, name }: { g?: Product; name: Scent }) {
  return (
    <div className="ar-buy">
      {g && price(g, 6) > 0n && (
        <strong>
          {currency(price(g, 6))}
          <small>Extrait de parfum, 50 ml</small>
        </strong>
      )}
      <Order g={g} name={name} button />
    </div>
  )
}
function Order({ g, name, button }: { g?: Product; name: Scent; button?: boolean }): ReactNode {
  const { s } = useScreen()
  const { buy } = useSite()
  // Sebelum katalog tiba, tombol tetap bernama Pesan supaya tidak tampak habis.
  const known = !!g && price(g, 6) > 0n,
    ready = known && stockFor(s, g) > 0
  return (
    <button
      type="button"
      className={button ? 'ar-btn' : 'ar-order'}
      disabled={!ready}
      onClick={() => g && buy(g.id)}
    >
      {ready || !known ? 'Pesan ' + name : name + ' sedang habis'}
    </button>
  )
}
