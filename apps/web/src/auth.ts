import { log } from './audit.ts'
import {
  account,
  blocked,
  ensure,
  issueLink,
  normalizedPhone,
  notify,
  requestRecovery,
  takeLink,
  type Account,
  type State,
} from './domain.ts'

/** Halaman yang terbuka tanpa sesi. */
export const authPages = ['login', 'signup', 'forgot', 'reset', 'daftar-mitra']
/** Sandi semua akun contoh. Hanya ada di web simulasi. */
export const demoPassword = 'simulasi-sahara'
const demoSecret =
  'pbkdf2-sha512$210000$c2FoYXJhLXNpbXVsYXNpIQ==$favk0BhVXxmMNhgCgnw12kwqtWaFuwfXePgbjD3PIXE='

const minLength = 15,
  maxLength = 128,
  maxFailures = 5,
  pause = 60_000,
  rounds = 210_000
const mismatch = 'Akun atau kata sandi tidak cocok.'
const badLink = 'Tautan tidak berlaku. Minta tautan baru.'

type Commit = (change: (s: State) => void) => unknown

const bytes = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
const text64 = (value: Uint8Array) => btoa(String.fromCharCode(...value))
function vault() {
  ensure(globalThis.crypto?.subtle, 'Buka portal lewat HTTPS atau localhost agar kata sandi dapat diperiksa.')
  return crypto.subtle
}
async function derive(password: string, salt: Uint8Array, iterations: number) {
  const key = await vault().importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const options = { name: 'PBKDF2', hash: 'SHA-512', salt: new Uint8Array(salt), iterations }
  return new Uint8Array(await vault().deriveBits(options, key, 256))
}
export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return ['pbkdf2-sha512', rounds, text64(salt), text64(await derive(password, salt, rounds))].join('$')
}
export async function verifyPassword(password: string, secret: string) {
  // Akun tanpa sandi tetap dihitung agar lamanya jawaban tidak membedakan akun.
  const [, iterations, salt, expected] = (secret || demoSecret).split('$')
  const actual = await derive(password, bytes(salt!), Number(iterations)),
    known = bytes(expected!)
  let difference = secret ? 0 : 1
  for (let i = 0; i < known.length; i++) difference |= known[i]! ^ actual[i]!
  return difference === 0
}
/** Akun yang belum aktif atau sedang dipulihkan tidak mempunyai sandi yang berlaku. */
const secretOf = (x?: Account) =>
  !x || x.verified === false || x.pendingRecovery ? '' : (x.secret ?? demoSecret)

export function identify(s: State, identifier: string) {
  const value = identifier.trim().toLowerCase()
  if (!value) return undefined
  const phone = /^[+\d][\d\s().-]*$/.test(value) ? normalizedPhone(value) : ''
  const found = s.accounts.filter(
    (x) =>
      x.email.toLowerCase() === value || x.username === value || (phone && normalizedPhone(x.phone) === phone),
  )
  return found.length === 1 ? found[0] : undefined
}

export function passwordRule(password: string, owner: Pick<Account, 'name' | 'email' | 'phone' | 'username'>) {
  ensure([...password].length >= minLength, 'Gunakan minimal ' + minLength + ' karakter.')
  ensure([...password].length <= maxLength, 'Gunakan paling banyak ' + maxLength + ' karakter.')
  const plain = password.trim().toLowerCase()
  ensure(
    new Set(plain).size >= 5 &&
      ![owner.name, owner.email, owner.phone, owner.username].some((v) => v && v.toLowerCase() === plain),
    'Kata sandi terlalu mudah ditebak. Jangan pakai nama, email, atau huruf yang diulang.',
  )
  return password
}

/** Semua identitas milik satu akun memakai hitungan yang sama. */
async function attemptKey(identifier: string, x?: Account) {
  const data = new TextEncoder().encode(x ? 'akun:' + x.id : identifier.trim().toLowerCase())
  return text64(new Uint8Array(await vault().digest('SHA-256', data)))
}
const run =
  (s: State): Commit =>
  (change) =>
    change(s)

/** Periksa identitas dan sandi. Kegagalan dicatat lewat `commit`, lalu dilempar sebagai galat. */
export async function checkSignIn(
  s: State,
  identifier: string,
  password: string,
  now = Date.now(),
  commit: Commit = run(s),
) {
  const x = identify(s, identifier),
    key = await attemptKey(identifier, x),
    past = s.attempts?.[key]
  if (past && past.until > now)
    throw Error('Terlalu banyak percobaan. Coba lagi dalam ' + Math.ceil((past.until - now) / 1000) + ' detik.')
  if (!(await verifyPassword(password, secretOf(x))) || !x) {
    const count = (past?.count ?? 0) + 1
    commit((draft) => {
      draft.attempts = {
        ...draft.attempts,
        [key]: count >= maxFailures ? { count: 0, until: now + pause } : { count, until: 0 },
      }
      if (count >= maxFailures) log(draft, undefined, 'Percobaan masuk dijeda', x?.name ?? 'Akun tidak dikenal')
    })
    throw Error(mismatch)
  }
  if (past)
    commit((draft) => {
      delete draft.attempts?.[key]
    })
  const restriction = blocked(x, 'login')
  ensure(
    !restriction,
    'Akses ditangguhkan sampai ' + restriction?.until + '. ' + restriction?.reason + '. Hubungi Customer Service.',
  )
  ensure(x.active && !x.archived, 'Akun ini tidak aktif. Hubungi Customer Service.')
  return { id: x.id }
}

/** Kirim tautan bila akun memenuhi syarat. Pemanggil selalu menampilkan jawaban yang sama. */
export function startRecovery(s: State, identifier: string) {
  const x = identify(s, identifier)
  if (!x || !x.active || x.archived || blocked(x, 'login') || !x.email.trim()) return
  issueLink(s, x, x.verified === false ? 'Aktivasi' : 'Pemulihan')
}
export function linkOwner(s: State, link: number, now = Date.now()) {
  const x = s.accounts.find((v) => v.link?.id === link)
  return x && x.link!.deadline > now && x.active && !x.archived && !blocked(x, 'login') ? x : undefined
}
export async function acceptPassword(s: State, link: number, password: string, commit: Commit = run(s)) {
  const x = linkOwner(s, link)
  ensure(x, badLink)
  passwordRule(password, x)
  ensure(!(await verifyPassword(password, secretOf(x))), 'Gunakan kata sandi yang berbeda dari sebelumnya.')
  const secret = await hashPassword(password),
    key = await attemptKey('', x)
  commit((draft) => {
    const owner = draft.accounts[x.id]!
    takeLink(owner, link)
    owner.secret = secret
    delete draft.attempts?.[key]
    log(draft, owner, 'Atur ulang kata sandi', owner.name)
  })
  return x
}
export async function changePassword(
  s: State,
  owner: Account,
  current: string,
  next: string,
  commit: Commit = run(s),
) {
  ensure(await verifyPassword(current, secretOf(owner)), 'Kata sandi sekarang tidak cocok.')
  passwordRule(next, owner)
  ensure(current !== next, 'Gunakan kata sandi yang berbeda dari sebelumnya.')
  const secret = await hashPassword(next)
  commit((draft) => {
    const x = draft.accounts[owner.id]!
    x.secret = secret
    x.epoch++
    x.link = undefined
    log(draft, x, 'Ganti kata sandi', x.name)
  })
}

const simulated = /^[^@ ]+@[^@ ]+\.(test|invalid)$/
/** Teruskan kehilangan email ke Admin Pusat. Akun yang tidak cocok tidak diberi tahu. */
export function askHelp(s: State, identifier: string, email: string, note: string) {
  const next = email.trim().toLowerCase()
  ensure(simulated.test(next), 'Gunakan alamat simulasi .test atau .invalid.')
  ensure(note.trim(), 'Tulis keterangan untuk pemeriksaan.')
  const owner = identify(s, identifier)
  const allowed =
    owner &&
    owner.active &&
    !owner.archived &&
    owner.verified !== false &&
    !s.accounts.some((x) => x.email.toLowerCase() === next) &&
    !s.requests.some(
      (r) => r.kind === 'Pemulihan' && r.status === 'Menunggu' && (r.by === owner.id || r.email === next),
    )
  if (allowed) requestRecovery(s, owner, next, note)
}

/** Calon mitra mendaftar sendiri. Akun baru dibuat setelah Admin Pusat menyetujui. */
export function applyPartner(
  s: State,
  fields: { name: string; phone: string; email: string; city: string; referral?: string; note?: string },
) {
  const name = fields.name.trim(),
    city = fields.city.trim(),
    email = fields.email.trim().toLowerCase(),
    phone = normalizedPhone(fields.phone),
    referral = fields.referral?.trim() ? normalizedPhone(fields.referral) : ''
  ensure(name && city, 'Lengkapi nama dan kota domisili.')
  ensure(/^62\d{8,13}$/.test(phone), 'Periksa nomor HP. Contoh: 0812 3456 7890.')
  ensure(!referral || /^62\d{8,13}$/.test(referral), 'Periksa nomor HP pengundang, atau kosongkan.')
  ensure(simulated.test(email), 'Gunakan alamat simulasi .test atau .invalid.')
  const same = (x: { email: string; phone: string }) =>
    x.email.toLowerCase() === email || normalizedPhone(x.phone) === phone
  ensure(
    !s.accounts.some(same) &&
      !s.requests.some((r) => r.kind === 'Pengajuan mitra' && r.status === 'Menunggu' && same(r)),
    'Email atau nomor HP ini tidak dapat dipakai. Bila sudah pernah mendaftar, tunggu tinjauan Admin Pusat.',
  )
  const id = ++s.seq
  s.requests.unshift({
    id,
    name,
    phone,
    email,
    by: 0,
    kind: 'Pengajuan mitra',
    note: fields.note?.trim() ?? '',
    status: 'Menunggu',
    // Belum ada pengundang sampai Admin memilihnya, jadi tidak ada mitra yang mendapat anggota tanpa diperiksa.
    leader: referrer(s, referral)?.id ?? -1,
    web: { city, referral },
  })
  notify(s, [0], 'Pengajuan mitra', name + ' mendaftar dari web utama', 'application/' + id)
  return id
}
/** Leader dan Agen Terafiliasi aktif yang boleh menerima anggota baru. */
export const inviters = (s: State) => s.accounts.filter((x) => [2, 3].includes(x.role) && x.active && !x.archived)
const referrer = (s: State, phone: string) =>
  phone ? inviters(s).find((x) => normalizedPhone(x.phone) === phone) : undefined

export async function register(
  s: State,
  fields: { name: string; phone: string; email: string; password: string },
  commit: Commit = run(s),
) {
  const email = fields.email.trim().toLowerCase(),
    phone = normalizedPhone(fields.phone)
  ensure(/^62\d{8,13}$/.test(phone), 'Periksa nomor HP. Contoh: 0812 3456 7890.')
  ensure(simulated.test(email), 'Gunakan alamat simulasi .test atau .invalid.')
  ensure(
    !s.accounts.some((x) => x.email.toLowerCase() === email || normalizedPhone(x.phone) === phone),
    'Email atau nomor HP ini tidak dapat dipakai. Masuk atau pulihkan akses bila Anda sudah punya akun.',
  )
  const x = { ...account(s.accounts.length, 6, fields.name), email, phone: fields.phone, address: '' }
  passwordRule(fields.password, x)
  x.secret = await hashPassword(fields.password)
  commit((draft) => {
    ensure(draft.accounts.length === x.id, 'Coba daftar sekali lagi.')
    draft.accounts.push(x)
  })
  return x.id
}
