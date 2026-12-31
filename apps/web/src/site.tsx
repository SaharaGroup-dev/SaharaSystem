import { createContext, Fragment, useContext } from 'react'
import { iconFor } from '@ara/core/navigation'
import { countCart, guestLines, type GuestCart } from '@ara/core/cart'
import { currency, personas, type Account } from '@ara/core/domain'
import { Icon, Stepper, useScreen } from './ui'

/** Hubungan web utama dengan web kerja: siapa yang masuk, keranjangnya, dan pintu masuknya. */
export type Site = {
  cart: GuestCart
  count: number
  /** Akun yang sedang masuk di tab ini, kalau ada. */
  account?: Account
  hash: string
  /** Masuk, atau kembali ke halaman akun yang sedang dipakai. */
  enter: () => void
  open: (page: '' | 'keranjang' | 'daftar-mitra' | 'privasi' | 'syarat') => void
  buy: (product: number) => void
  put: (product: number, qty: number) => void
  checkout: () => void
}
export const SiteContext = createContext<Site>(null!)
export const useSite = () => useContext(SiteContext)

/** Logo dan nama. Dipakai di web utama, halaman masuk, dan sidebar semua peran. */
export function Brand() {
  return (
    <span className="brand">
      <b>
        <img src="/aset/landing/logo.webp" alt="" width={192} height={268} />
      </b>
      ARASS &amp; Co
    </span>
  )
}
/** Kepala halaman publik selain landing. */
export function SiteHead() {
  const { open, enter, account } = useSite()
  return (
    <header className="site-head">
      <a
        href="/"
        aria-label="ARASS & Co, kembali ke web utama"
        onClick={(e) => {
          if (e.ctrlKey || e.metaKey || e.shiftKey) return
          e.preventDefault()
          open('')
        }}
      >
        <Brand />
      </a>
      {location.pathname === '/keranjang' && (
        <button className="btn" onClick={enter}>
          {account ? 'Buka dashboard' : 'Masuk'}
        </button>
      )}
    </header>
  )
}
const aisles = [
  ['catalog', 'Toko'],
  ['orders', 'Pesanan'],
  ['basket', 'Keranjang'],
  ['account', 'Akun'],
] as const
/** Kepala toko untuk pelanggan di layar lebar, pengganti sidebar kerja. */
export function StoreHead({ page, leave, phone }: { page: string; leave: () => void; phone: () => void }) {
  const { a, go } = useScreen()
  const { open } = useSite()
  const kinds = Object.keys(a.cart).length
  return (
    <header className="store-head" id="portal-nav">
      <button className="store-home" aria-label="ARASS & Co, lihat web utama" onClick={() => open('')}>
        <Brand />
      </button>
      <div role="navigation" aria-label="Toko">
        {aisles.map(([path, label]) => (
          <button
            key={path}
            aria-label={label}
            aria-current={page === path ? 'page' : undefined}
            aria-describedby={path === 'basket' && kinds ? 'isi-keranjang' : undefined}
            onClick={() => go(path)}
          >
            <Icon name={iconFor(6, path)} size={18} />
            {label}
            {path === 'basket' && !!kinds && (
              <i className="badge">
                <span aria-hidden="true">{kinds}</span>
                <span id="isi-keranjang" className="sr-only">
                  {kinds} produk
                </span>
              </i>
            )}
          </button>
        ))}
      </div>
      <div>
        <button onClick={phone}>
          <Icon name="Smartphone" size={18} />
          Mode HP
        </button>
        <button className="role" onClick={leave}>
          <Icon name="LogOut" size={17} />
          Keluar
        </button>
      </div>
    </header>
  )
}
/** Keranjang sebelum masuk. Harga dan stok selalu dibaca dari katalog. */
export function GuestBasket() {
  const { s } = useScreen()
  const { cart, put, open, checkout, account } = useSite()
  const lines = guestLines(s, cart)
  const total = lines.reduce((n, x) => n + x.price * BigInt(x.qty), 0n)
  const short = lines.some((x) => x.qty > x.left)
  const waiting = countCart(cart) > 0 && s.goods.every((g) => !g.prices[0])
  return (
    <div className="site">
      <SiteHead />
      <main className="site-page" id="main" tabIndex={-1}>
        <h1>Keranjang</h1>
        {waiting ? (
          <p role="status">Memuat…</p>
        ) : !lines.length ? (
          <section className="card">
            <p>Keranjangmu masih kosong. Pilih dulu aroma yang paling cocok.</p>
            <button className="primary" onClick={() => open('')}>
              Lihat tiga aroma
            </button>
          </section>
        ) : (
          <section className="card basket">
            {lines.map(({ g, qty, price, left }) => (
              <div key={g.id} className="basket-line">
                <img className="thumb" alt="" src={g.photo} />
                <span>
                  <strong>{g.name}</strong>
                  <small>{currency(price)} per botol</small>
                  {qty > left && (
                    <small className="warn-text">{left > 0 ? 'Stok tinggal ' + left : 'Sedang habis'}</small>
                  )}
                </span>
                <b>{currency(price * BigInt(qty))}</b>
                <Stepper name={g.name} value={qty} min={1} max={999} on={(n) => put(g.id, n)} />
                <button className="link" aria-label={'Hapus ' + g.name} onClick={() => put(g.id, 0)}>
                  Hapus
                </button>
              </div>
            ))}
            <button className="link" onClick={() => open('')}>
              Tambah aroma lain
            </button>
            <div className="form-bar">
              <div className="checkout-total">
                <span>Subtotal, belum termasuk ongkir</span>
                <strong>{currency(total)}</strong>
              </div>
              <button className="primary" disabled={short} onClick={checkout}>
                {account ? 'Checkout dengan akun pelanggan' : 'Checkout'}
              </button>
            </div>
            {(account || short) && (
              <small>
                {account
                  ? 'Kamu sedang masuk sebagai ' +
                    personas[account.role] +
                    '. Masuk lagi dengan akun pelanggan untuk memesan.'
                  : 'Kurangi jumlahnya supaya sesuai stok.'}
              </small>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

const papers = {
  privasi: {
    title: 'Kebijakan Privasi',
    parts: [
      ['Data yang kami simpan', [
        'Nama, nomor HP, email, dan alamat kirim yang kamu isi.',
        'Pesanan, bukti pembayaran, retur, dan percakapan dengan penjual.',
        'Untuk mitra dan supplier: rekening tujuan pembayaran dan QRIS usaha.',
        'Bila masuk dengan Google: nama, email, dan nomor pengenal akun Google. Kami tidak menerima kata sandi Google.',
      ]],
      ['Untuk apa data dipakai', [
        'Memproses pesanan, pembayaran, pengiriman, dan retur.',
        'Mengirim tautan akun dan kabar pesanan.',
        'Memeriksa pendaftaran mitra dan menghubungi calon mitra.',
        'Mencegah penyalahgunaan dan memenuhi kewajiban pembukuan.',
      ]],
      ['Siapa yang bisa melihat', [
        'Penjual pesananmu dan Admin Pusat. Kurir menerima nama, nomor HP, dan alamat tujuan.',
        'Penyedia server, email, dan Google sebatas yang diperlukan agar layanan berjalan.',
        'Data tidak dijual dan tidak dipakai untuk iklan pihak lain.',
      ]],
      ['Penyimpanan dan keamanan', [
        'Kata sandi disimpan sebagai sidik satu arah. Nomor rekening disimpan terenkripsi.',
        'Situs memakai satu cookie untuk menjaga kamu tetap masuk. Tidak ada cookie iklan atau pelacak.',
        'Catatan transaksi disimpan selama diperlukan untuk pembukuan dan kewajiban hukum.',
      ]],
      ['Hak kamu', [
        'Meminta salinan, perbaikan, atau penghapusan data pribadi, dan menarik persetujuan.',
        'Data transaksi yang wajib disimpan menurut hukum tidak ikut dihapus.',
      ]],
    ],
  },
  syarat: {
    title: 'Syarat dan Ketentuan',
    parts: [
      ['Akun', [
        'Isi data yang benar dan jaga kerahasiaan kata sandimu.',
        'Akun mitra aktif setelah disetujui Admin Pusat. Akun bisa dibatasi bila disalahgunakan.',
      ]],
      ['Pesanan dan harga', [
        'Harga dan stok mengikuti katalog saat pesanan dibuat. Penjual meninjau pesanan sebelum invoice terbit.',
        'Pesanan yang belum dibayar sampai batas waktu pada invoice batal otomatis.',
      ]],
      ['Pembayaran', [
        'Bayar hanya ke rekening atau QRIS yang tampil di halaman pesanan.',
        'Pesanan dinyatakan lunas setelah penjual memastikan dananya masuk.',
      ]],
      ['Pengiriman dan pengambilan', [
        'Ongkir tampil sebelum kamu membayar. Lama perjalanan mengikuti jasa kirim.',
        'Periksa paket saat diterima dan simpan foto bila ada kerusakan.',
      ]],
      ['Retur dan pengembalian dana', [
        'Ajukan retur dari halaman pesanan dengan alasan dan foto. Penjual memeriksa lalu mengganti barang atau mengembalikan dana.',
        'Syarat ini tidak mengurangi hak kamu menurut undang-undang perlindungan konsumen.',
      ]],
    ],
  },
} satisfies Record<string, { title: string; parts: [string, string[]][] }>
export function Paperwork({ page }: { page: keyof typeof papers }) {
  const { s } = useScreen()
  const { title, parts } = papers[page]
  return (
    <div className="site">
      <SiteHead />
      <main className="site-page paperwork" id="main" tabIndex={-1}>
        <h1>{title}</h1>
        <section className="card">
          {parts.map(([heading, items]) => (
            <Fragment key={heading}>
              <h2>{heading}</h2>
              <ul>
                {items.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </Fragment>
          ))}
          <h2>Hubungi kami</h2>
          <p>{s.contact || 'Customer Service ARASS & Co'}</p>
        </section>
      </main>
    </div>
  )
}
