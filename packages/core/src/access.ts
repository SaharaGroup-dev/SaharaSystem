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
  validEmail,
  type Account,
  type State,
} from './domain.ts'

/** Halaman yang terbuka tanpa sesi. */
export const authPages = ['login', 'signup', 'forgot', 'reset', 'daftar-mitra']
const minLength = 15,
  maxLength = 128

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
/** Tautan sudah dibuktikan server. Sandi barunya disimpan server, di luar data aplikasi. */
export function acceptLink(s: State, link: number) {
  const x = linkOwner(s, link)
  ensure(x, 'Tautan tidak berlaku. Minta tautan baru.')
  const first = x.verified === false
  takeLink(x, link)
  log(s, x, first ? 'Aktifkan akun' : 'Atur ulang kata sandi', x.name)
  return x
}
export function passwordChanged(s: State, x: Account) {
  x.epoch++
  x.link = undefined
  log(s, x, 'Ganti kata sandi', x.name)
}

/** Teruskan kehilangan email ke Admin Pusat. Akun yang tidak cocok tidak diberi tahu. */
export function askHelp(s: State, identifier: string, email: string, note: string) {
  const next = email.trim().toLowerCase()
  ensure(validEmail(next), 'Periksa alamat email baru.')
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
  ensure(validEmail(email), 'Periksa alamat email.')
  const same = (x: { email: string; phone: string }) =>
    x.email.toLowerCase() === email || normalizedPhone(x.phone) === phone
  // Diam bila sudah terdaftar. Jawaban server sama, jadi orang luar tidak bisa menebak siapa yang punya akun.
  if (
    s.accounts.some(same) ||
    s.requests.some((r) => r.kind === 'Pengajuan mitra' && r.status === 'Menunggu' && same(r))
  )
    return undefined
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

/** Pelanggan baru, atau kosong bila email atau nomornya sudah dipakai. Emailnya dibuktikan lewat tautan sebelum akun bisa dipakai, kecuali Google sudah membuktikannya. */
export function register(
  s: State,
  fields: { name: string; phone: string; email: string },
  verified = false,
) {
  const email = fields.email.trim().toLowerCase(),
    name = fields.name.trim(),
    phone = fields.phone.trim()
  ensure(name && name.length <= 120, 'Tulis nama lengkap.')
  ensure((verified && !phone) || /^62\d{8,13}$/.test(normalizedPhone(phone)), 'Periksa nomor HP. Contoh: 0812 3456 7890.')
  ensure(validEmail(email), 'Periksa alamat email.')
  if (
    s.accounts.some(
      (x) =>
        x.email.toLowerCase() === email || (phone && normalizedPhone(x.phone) === normalizedPhone(phone)),
    )
  )
    return undefined
  const x = { ...account(s.accounts.length, 6, name), email, phone, verified }
  s.accounts.push(x)
  if (!verified) issueLink(s, x, 'Aktivasi')
  log(s, x, 'Daftar pelanggan', name)
  return x
}
