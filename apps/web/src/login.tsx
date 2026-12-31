import { useEffect, useRef, useState } from 'react'
import {
  acceptPassword,
  applyPartner,
  askHelp,
  checkSignIn,
  demoPassword,
  linkOwner,
  register,
  startRecovery,
} from './auth'
import { intentKey } from './cart'
import { ensure, personas } from './domain'
import { Entrance } from './entrance'
import { preload } from './modules'
import { Brand, useSite } from './site'
import { ResetDemo } from './reset'
import { Field, Form, Row, useScreen } from './ui'

const identity = 'Email, username, atau nomor HP'
const passwordHint = 'Minimal 15 karakter. Kalimat pendek lebih mudah diingat.'
// Diisi setelah sandi baru dibuat, supaya pemilik tidak mengetik ulang identitasnya.
let lastIdentity = ''

export function Login() {
  const { p } = useScreen()
  const { open, count } = useSite()
  useEffect(() => void preload(), [])
  const [title, note, Body] = {
    signup: ['Daftar pelanggan', '', SignUp] as const,
    'daftar-mitra': ['Daftar sebagai mitra', '', Partner] as const,
    forgot: ['Lupa kata sandi', '', Forgot] as const,
    reset: ['Buat kata sandi', '', Reset] as const,
  }[p] ?? (['Selamat datang', '', SignIn] as const)
  // Diisi oleh tombol Checkout di keranjang web utama.
  const ordering = count > 0 && sessionStorage.getItem(intentKey) === '1'
  return (
    <main className="login">
      <Entrance as="section" key={p} effect="hero" className="card">
        <Brand />
        <h1>{title}</h1>
        {note && <p>{note}</p>}
        {ordering && ['login', 'signup'].includes(p) && (
          <p className="login-order">
            {count} botol menunggu di keranjang. Masuk atau daftar untuk checkout.
          </p>
        )}
        <Body />
        <Simulation />
      </Entrance>
      <button className="link login-home" onClick={() => open('')}>
        Kembali ke web utama
      </button>
    </main>
  )
}
function SignIn() {
  const { s, go, apply, show, switchTo } = useScreen()
  return (
    <>
      <Form
        submit="Masuk"
        on={async (d) => {
          const { id } = await checkSignIn(s, d.identity!, d.password!, Date.now(), (change) => apply(change, ''))
          lastIdentity = ''
          switchTo(id)
        }}
      >
        <Field name="identity" label={identity} autoComplete="username" value={lastIdentity} />
        <Field name="password" label="Kata sandi" type="password" autoComplete="current-password" />
        <button type="button" className="link forgot" onClick={() => go('forgot')}>
          Lupa kata sandi?
        </button>
      </Form>
      <button
        className="btn"
        onClick={() =>
          show(
            'Google · Simulasi',
            <>
              {[1, 2, 3, 4, 6].map((id) => (
                <Row key={id} name={s.accounts[id]!.name} sub={s.accounts[id]!.email} on={() => switchTo(id)} />
              ))}
            </>,
          )
        }
      >
        Lanjutkan dengan Google · Demo
      </button>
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
function SignUp() {
  const { s, go, apply, switchTo } = useScreen()
  return (
    <>
      <Form
        submit="Daftar"
        on={async (d) => {
          let saved = false
          const id = await register(
            s,
            { name: d.name!, phone: d.phone!, email: d.email!, password: d.password! },
            (change) => (saved = apply(change, 'Pendaftaran simulasi berhasil.')),
          )
          if (saved) switchTo(id)
        }}
      >
        <Field name="name" label="Nama lengkap" autoComplete="name" />
        <Field name="phone" label="Nomor HP" type="tel" autoComplete="tel" />
        <Field
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          hint="Simulasi memakai alamat contoh .test atau .invalid."
        />
        <Field
          name="password"
          label="Kata sandi"
          type="password"
          autoComplete="new-password"
          hint={passwordHint}
        />
      </Form>
      <button className="link" onClick={() => go('login')}>
        Sudah punya akun? Masuk
      </button>
    </>
  )
}
function Partner() {
  const { go, apply } = useScreen()
  const { open, account } = useSite()
  const [sent, send] = useState('')
  const answer = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (sent) answer.current?.focus()
  }, [sent])
  if (sent)
    return (
      <>
        <div className="login-answer">
          <h2 ref={answer} tabIndex={-1}>
            Pendaftaran terkirim
          </h2>
          <p>
            Setelah disetujui, tautan aktivasi dikirim ke {sent}.
          </p>
        </div>
        <button className="primary" onClick={() => open('')}>
          Selesai
        </button>
      </>
    )
  return (
    <>
      <Form
        submit="Kirim pendaftaran"
        on={(d) => {
          if (
            apply(
              (draft) =>
                applyPartner(draft, {
                  name: d.name!,
                  phone: d.phone!,
                  email: d.email!,
                  city: d.city!,
                  referral: d.referral,
                  note: d.note,
                }),
              'Pendaftaran terkirim.',
              undefined,
              { raise: true },
            )
          )
            send(d.email!.trim().toLowerCase())
        }}
      >
        <Field name="name" label="Nama lengkap" autoComplete="name" />
        <Field name="phone" label="Nomor WhatsApp" type="tel" autoComplete="tel" />
        <Field
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          hint="Simulasi memakai alamat contoh .test atau .invalid."
        />
        <Field name="city" label="Kota domisili" autoComplete="address-level2" />
        <Field name="referral" label="Nomor HP pengundang" type="tel" optional />
        <Field name="note" label="Catatan" type="textarea" optional />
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
  const { go, apply, show } = useScreen()
  const [sent, send] = useState('')
  const [wait, countdown] = useState(0)
  const answer = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!wait) return
    const timer = setTimeout(() => countdown(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])
  useEffect(() => {
    if (sent) answer.current?.focus()
  }, [sent])
  const deliver = (who: string) => {
    if (apply((draft) => startRecovery(draft, who), '')) {
      send(who)
      countdown(60)
    }
  }
  if (sent)
    return (
      <>
        <div className="login-answer">
          <h2 ref={answer} tabIndex={-1}>
            Periksa email Anda
          </h2>
          <p>
            Jika akun terdaftar, tautan sudah dikirim ke emailnya. Tautan berlaku 30 menit dan hanya bisa
            dipakai sekali. Periksa juga folder spam.
          </p>
        </div>
        <button className="primary" onClick={() => go('login')}>
          Kembali ke login
        </button>
        <button className="btn" disabled={wait > 0} onClick={() => deliver(sent)}>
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
              on={(d) => {
                apply(
                  (draft) => askHelp(draft, d.account!, d.email!, d.note!),
                  'Jika akun ditemukan, permintaan diteruskan ke Admin Pusat.',
                  undefined,
                  { raise: true },
                )
              }}
            >
              <Field name="account" label={identity} autoComplete="username" />
              <Field name="email" label="Email simulasi baru" type="email" autoComplete="email" />
              <Field name="note" label="Keterangan identitas fiktif" />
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
function Reset() {
  const { s, go, apply } = useScreen()
  const link = Number(new URLSearchParams(location.search).get('kode') ?? 0)
  const owner = linkOwner(s, link)
  if (!owner)
    return (
      <>
        <div className="login-answer">
          <h2>Tautan tidak berlaku</h2>
          <p>Tautan sudah dipakai, diganti yang lebih baru, atau lewat 30 menit.</p>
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
        await acceptPassword(s, link, d.password!, (change) => {
          lastIdentity = owner.email
          apply(change, 'Kata sandi disimpan. Silakan masuk.', 'login')
        })
      }}
    >
      <label>
        Akun
        <input type="email" name="account" value={owner.email} readOnly autoComplete="username" />
      </label>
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
/** Alat uji untuk web simulasi. Hapus saat login tersambung ke server. */
function Simulation() {
  const { s, p, go } = useScreen()
  const mail = s.accounts.filter((x) => linkOwner(s, x.link?.id ?? 0) === x)
  function fill(identity: string) {
    const form = document.querySelector<HTMLFormElement>('.login form')
    const [who, password] = ['identity', 'password'].map((name) =>
      form?.querySelector<HTMLInputElement>('input[name="' + name + '"]'),
    )
    if (who) who.value = identity
    if (password) password.value = demoPassword
    form?.querySelector<HTMLButtonElement>('.primary')?.focus()
  }
  const sample = (from: number, to?: number) =>
    s.accounts
      .slice(from, to)
      .filter((x) => x.active && !x.archived && x.verified !== false && !x.pendingRecovery)
      .map((x) => (
        <Row
          key={x.id}
          name={from ? x.name : personas[x.role]}
          sub={from ? personas[x.role] + ' · ' + x.branch : (x.username ?? x.email)}
          on={() => fill(x.username ?? x.email)}
        />
      ))
  if (!['login', 'forgot'].includes(p)) return null
  return (
    <div className="login-demo">
      {p === 'login' && (
        <details>
          <summary>Akun contoh</summary>
          <p>
            Kata sandi <b>{demoPassword}</b>. Jangan masukkan kata sandi asli.
          </p>
          {sample(0, 7)}
          <details>
            <summary>Akun contoh lainnya</summary>
            {sample(7)}
          </details>
        </details>
      )}
      <details>
        <summary>Kotak email simulasi · {mail.length}</summary>
        {mail.map((x) => (
          <Row
            key={x.id}
            name={x.link!.kind === 'Aktivasi' ? 'Aktifkan akun' : 'Buat kata sandi baru'}
            sub={x.email}
            on={() => go('reset?kode=' + x.link!.id)}
          />
        ))}
        {!mail.length && <p>Belum ada email.</p>}
      </details>
      <ResetDemo />
    </div>
  )
}
