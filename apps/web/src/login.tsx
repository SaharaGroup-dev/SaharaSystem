import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { intentKey } from '@ara/core/cart'
import { ensure } from '@ara/core/domain'
import { Entrance } from './entrance'
import { preload } from './modules'
import { Refused, ask, entered, tell } from './server'
import { Brand, useSite } from './site'
import { Field, Form, useScreen } from './ui'

const identity = 'Email, username, atau nomor HP'
const passwordHint = 'Minimal 15 karakter. Kalimat pendek lebih mudah diingat.'

export function Login() {
  const { p } = useScreen()
  const { open, count } = useSite()
  useEffect(() => void preload(), [])
  const [title, Body] = {
    signup: ['Daftar pelanggan', SignUp] as const,
    'daftar-mitra': ['Daftar sebagai mitra', Partner] as const,
    forgot: ['Lupa kata sandi', Forgot] as const,
    reset: ['Buat kata sandi', Reset] as const,
  }[p] ?? (['Selamat datang', SignIn] as const)
  // Diisi oleh tombol Checkout di keranjang web utama.
  const ordering = count > 0 && sessionStorage.getItem(intentKey) === '1'
  return (
    <main className="login">
      <Entrance as="section" key={p} effect="hero" className="card">
        <Brand />
        <h1>{title}</h1>
        {ordering && ['login', 'signup'].includes(p) && (
          <p className="login-order">
            {count} botol menunggu di keranjang. Masuk atau daftar untuk checkout.
          </p>
        )}
        <Body />
      </Entrance>
      <button className="link login-home" onClick={() => open('')}>
        Kembali ke web utama
      </button>
    </main>
  )
}
const answers: Record<string, string> = {
  gagal: 'Google belum berhasil dihubungkan. Coba lagi.',
  mitra: 'Google hanya untuk pelanggan. Mitra masuk dengan kata sandi.',
  nonaktif: 'Akun ini sedang tidak aktif. Hubungi Customer Service.',
  tautkan: 'Email ini sudah memakai kata sandi. Masuk dulu, lalu hubungkan Google di halaman Keamanan.',
  belum: 'Login Google belum tersedia.',
}
let options: Promise<{ google: boolean }> | undefined
/** Tombol Google hanya muncul bila kunci Google sudah dipasang di server. */
export function GoogleButton({ label, bind }: { label: string; bind?: boolean }) {
  const [ready, show] = useState(false)
  useEffect(() => {
    options ??= ask<{ google: boolean }>('public/pengaturan')
    options.then(
      (x) => show(x.google),
      () => (options = undefined),
    )
  }, [])
  if (!ready) return null
  return (
    <button
      type="button"
      className="btn google"
      onClick={() => location.assign('/api/v1/auth/google?' + (bind ? 'taut=1' : 'tujuan=/app'))}
    >
      <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      {label}
    </button>
  )
}
function Consent() {
  const { open } = useSite()
  return (
    <div className="consent">
      <label className="check">
        <input type="checkbox" name="setuju" value="1" required aria-label="Saya setuju dengan Syarat dan Kebijakan Privasi" />
        <span>Saya setuju dengan Syarat dan Kebijakan Privasi</span>
      </label>
      <small>
        <button type="button" className="link" onClick={() => open('syarat')}>
          Baca syarat
        </button>{' '}
        <button type="button" className="link" onClick={() => open('privasi')}>
          Baca kebijakan privasi
        </button>
      </small>
    </div>
  )
}
function SignIn() {
  const { go } = useScreen()
  const reason = answers[new URLSearchParams(useLocation().search).get('google') ?? '']
  return (
    <>
      {reason && <p role="alert">{reason}</p>}
      <Form
        submit="Masuk"
        on={async (d) => {
          await tell('auth/masuk', { identitas: d.identity, sandi: d.password })
          await entered()
        }}
      >
        <Field name="identity" label={identity} autoComplete="username" />
        <Field name="password" label="Kata sandi" type="password" autoComplete="current-password" />
        <button type="button" className="link forgot" onClick={() => go('forgot')}>
          Lupa kata sandi?
        </button>
      </Form>
      <GoogleButton label="Lanjutkan dengan Google" />
      <p className="login-foot">
        Pelanggan baru?{' '}
        <button className="link" onClick={() => go('signup')}>
          Daftar pelanggan
        </button>
      </p>
      <p className="login-foot">
        Ingin ikut menjual?{' '}
        <button className="link" onClick={() => go('daftar-mitra')}>
          Daftar sebagai mitra
        </button>
      </p>
    </>
  )
}
/** Jawaban setelah formulir terkirim. Fokus pindah ke sini supaya terbaca pembaca layar. */
function Answer({ title, children }: { title: string; children: React.ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  return (
    <div className="login-answer">
      <h2 ref={heading} tabIndex={-1}>
        {title}
      </h2>
      <p>{children}</p>
    </div>
  )
}
function SignUp() {
  const { go } = useScreen()
  const [sent, send] = useState('')
  if (sent)
    return (
      <>
        <Answer title="Periksa email Anda">
          Buka tautan yang dikirim ke {sent} untuk membuat kata sandi. Periksa juga folder spam.
        </Answer>
        <button className="primary" onClick={() => go('login')}>
          Ke halaman masuk
        </button>
      </>
    )
  return (
    <>
      <Form
        submit="Daftar"
        on={async (d) => {
          const { tautan } = await tell<{ tautan?: string }>('auth/daftar', {
            name: d.name, phone: d.phone, email: d.email, setuju: d.setuju === '1',
          })
          // Server uji tanpa pengirim email memberikan tautannya langsung.
          if (tautan) go(tautan.slice(1))
          else send(d.email!.toLowerCase())
        }}
      >
        <Field name="name" label="Nama lengkap" autoComplete="name" />
        <Field name="phone" label="Nomor HP" type="tel" autoComplete="tel" />
        <Field name="email" label="Email" type="email" autoComplete="email" />
        <Consent />
      </Form>
      <GoogleButton label="Daftar dengan Google" />
      <button className="link" onClick={() => go('login')}>
        Sudah punya akun? Masuk
      </button>
    </>
  )
}
function Partner() {
  const { go } = useScreen()
  const { open, account } = useSite()
  const [sent, send] = useState('')
  if (sent)
    return (
      <>
        <Answer title="Pendaftaran terkirim">Setelah disetujui, tautan aktivasi dikirim ke {sent}.</Answer>
        <button className="primary" onClick={() => open('')}>
          Selesai
        </button>
      </>
    )
  return (
    <>
      <Form
        submit="Kirim pendaftaran"
        on={async (d) => {
          await tell('public/mitra', {
            name: d.name, phone: d.phone, email: d.email, city: d.city, referral: d.referral, note: d.note, setuju: d.setuju === '1',
          })
          send(d.email!.toLowerCase())
        }}
      >
        <Field name="name" label="Nama lengkap" autoComplete="name" />
        <Field name="phone" label="Nomor WhatsApp" type="tel" autoComplete="tel" />
        <Field name="email" label="Email" type="email" autoComplete="email" />
        <Field name="city" label="Kota domisili" autoComplete="address-level2" />
        <Field name="referral" label="Nomor HP pengundang" type="tel" optional />
        <Field name="note" label="Catatan" type="textarea" optional />
        <div className="consent">
          <label className="check">
            <input
              type="checkbox"
              name="setuju"
              value="1"
              required
              aria-label="Saya bersedia dihubungi dan setuju dengan Kebijakan Privasi"
            />
            <span>Saya bersedia dihubungi dan setuju dengan Kebijakan Privasi</span>
          </label>
          <small>
            <button type="button" className="link" onClick={() => open('privasi')}>
              Baca kebijakan privasi
            </button>
          </small>
        </div>
      </Form>
      {!account && (
        <button className="link" onClick={() => go('login')}>
          Sudah punya akun? Masuk
        </button>
      )}
    </>
  )
}
function Forgot() {
  const { go, show, close, say } = useScreen()
  const [sent, send] = useState('')
  const [wait, countdown] = useState(0)
  useEffect(() => {
    if (!wait) return
    const timer = setTimeout(() => countdown(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])
  const deliver = async (who: string) => {
    await tell('auth/lupa', { identitas: who })
    send(who)
    countdown(60)
  }
  if (sent)
    return (
      <>
        <Answer title="Periksa email Anda">
          Jika akun terdaftar, tautan sudah dikirim ke emailnya. Tautan berlaku 30 menit dan hanya bisa dipakai
          sekali. Periksa juga folder spam.
        </Answer>
        <button className="primary" onClick={() => go('login')}>
          Kembali ke login
        </button>
        <button
          className="btn"
          disabled={wait > 0}
          onClick={() => void deliver(sent).catch((e: Error) => say(e.message, true))}
        >
          {wait ? 'Kirim ulang dalam ' + wait + ' detik' : 'Kirim ulang'}
        </button>
        <button className="link" onClick={() => send('')}>
          Pakai akun lain
        </button>
      </>
    )
  return (
    <>
      <Form submit="Kirim tautan" on={(d) => deliver(d.identity!)}>
        <Field name="identity" label={identity} autoComplete="username" />
      </Form>
      <button
        className="btn"
        onClick={() =>
          show(
            'Kehilangan akses email',
            <Form
              submit="Ajukan pemulihan"
              on={async (d) => {
                await tell('auth/bantuan', { identitas: d.account, email: d.email, note: d.note })
                close()
                say('Jika akun ditemukan, permintaan diteruskan ke Admin Pusat.')
              }}
            >
              <Field name="account" label={identity} autoComplete="username" />
              <Field name="email" label="Email baru" type="email" autoComplete="email" />
              <Field name="note" label="Keterangan untuk pemeriksaan" type="textarea" />
            </Form>,
          )
        }
      >
        Tidak bisa mengakses email
      </button>
      <button className="link" onClick={() => go('login')}>
        Kembali ke login
      </button>
    </>
  )
}
/** Token hanya ada di belakang tanda pagar, jadi tidak pernah ikut tercatat di server mana pun. */
function Reset() {
  const { go, say } = useScreen()
  const token = useLocation().hash.slice(1)
  const [owner, know] = useState<{ name: string; first: boolean } | 'putus' | null>()
  useEffect(() => {
    let alive = true
    tell<{ name: string; first: boolean }>('auth/tautan', { token: token || '-' }).then(
      (x) => alive && know(x),
      (e) => alive && know(e instanceof Refused ? null : 'putus'),
    )
    return () => {
      alive = false
    }
  }, [token])
  if (owner === undefined) return <p role="status">Memeriksa tautan…</p>
  if (owner === null || owner === 'putus')
    return (
      <>
        <div className="login-answer">
          <h2>{owner ? 'Tidak ada koneksi' : 'Tautan tidak berlaku'}</h2>
          <p>
            {owner
              ? 'Sambungkan internet, lalu buka lagi tautannya.'
              : 'Tautan sudah dipakai, diganti yang lebih baru, atau lewat masa berlakunya.'}
          </p>
        </div>
        <button className="primary" onClick={() => go('forgot')}>
          Minta tautan baru
        </button>
        <button className="link" onClick={() => go('login')}>
          Kembali ke login
        </button>
      </>
    )
  return (
    <Form
      submit="Simpan kata sandi"
      on={async (d) => {
        ensure(d.password === d.repeat, 'Kedua kata sandi harus sama.')
        await tell('auth/sandi', { token, sandi: d.password })
        const { s, id } = await entered()
        go(s.accounts[id]?.role === 6 ? 'catalog' : 'home')
        say(owner.first ? 'Akun aktif. Selamat datang.' : 'Kata sandi disimpan.')
      }}
    >
      <p>{owner.name}</p>
      <Field
        name="password"
        label="Kata sandi baru"
        type="password"
        autoComplete="new-password"
        hint={passwordHint}
      />
      <Field name="repeat" label="Ulangi kata sandi baru" type="password" autoComplete="new-password" />
    </Form>
  )
}
