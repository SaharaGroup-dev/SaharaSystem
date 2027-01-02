import type { Request, Response } from 'express'
import {
  acceptLink,
  applyPartner,
  identify,
  linkOwner,
  passwordChanged,
  passwordRule,
  register,
  startRecovery,
} from '@ara/core/access'
import { log } from '@ara/core/audit'
import { execute } from '@ara/core/commands'
import { blocked, ensure, issueLink, normalizedPhone, validEmail, type Account, type State } from '@ara/core/domain'
import { environment, secure } from './config'
import { digest, hashPassword, token, verifyPassword } from './crypto'
import { query, type Link, type Row } from './db'
import { limit, release } from './limits'
import { deliver, later, mailReady, queue, undelivered, withdraw } from './mail'
import { problem } from './problem'
import { change, onChange, read, type Change } from './store'

const row = (n: number) => n + 1
const hour = 3600
export const cookieName = () => (secure() ? '__Host-ara' : 'ara')
export const cookieOptions = () => ({ httpOnly: true, secure: secure(), sameSite: 'lax' as const, path: '/' })
export const cookie = (request: Request, name: string) =>
  request.headers.cookie
    ?.split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith(name + '='))
    ?.slice(name.length + 1)
export const address = (request: Request) =>
  (process.env.VERCEL ? String(request.headers['x-real-ip'] ?? '') : '') || request.socket.remoteAddress || '-'

/* Sesi */
export async function startSession(response: Pick<Response, 'cookie'>, x: Pick<Account, 'id' | 'epoch' | 'role'>) {
  const value = token(),
    hours = x.role === 0 ? 24 : 24 * 7
  await query(
    `INSERT INTO sessions(account_id,digest,epoch,expires_at,last_seen_at)
     VALUES(?,?,?,CURRENT_TIMESTAMP(3)+INTERVAL ? HOUR,CURRENT_TIMESTAMP(3))`,
    [row(x.id), digest(value), x.epoch, hours],
  )
  response.cookie(cookieName(), value, { ...cookieOptions(), maxAge: hours * hour * 1000 })
}
export async function endSession(request: Request, response: Response) {
  const value = cookie(request, cookieName())
  if (value) await query('UPDATE sessions SET revoked_at=CURRENT_TIMESTAMP(3) WHERE digest=?', [digest(value)])
  response.clearCookie(cookieName(), cookieOptions())
}
export type Session = { id: number; epoch: number }
export async function session(request: Request): Promise<Session | undefined> {
  const value = cookie(request, cookieName())
  if (!value || !/^[\w-]{43}$/.test(value)) return
  const [found] = await query<Row[]>(
    'SELECT account_id,epoch FROM sessions WHERE digest=? AND revoked_at IS NULL AND expires_at>CURRENT_TIMESTAMP(3)',
    [digest(value)],
  )
  return found && { id: Number(found.account_id) - 1, epoch: Number(found.epoch) }
}
/** Sesi mati begitu jabatan, sandi, atau status akunnya berubah. */
export function owner(s: State, who: Session | undefined): Account {
  const a = who && s.accounts[who.id]
  if (!a || a.epoch !== who.epoch || !a.active || a.archived || a.pendingRecovery || blocked(a, 'login'))
    throw problem(401, 'Sesi berakhir. Silakan masuk kembali.')
  return a
}

/* Tautan akses. Setiap kali aturan bisnis menerbitkan tautan, server membuat rahasianya dan mengirimnya. */
const purposes: Record<string, { subject: string; text: (x: Account) => string; label: string }> = {
  Aktivasi: {
    subject: 'Aktifkan akun ARA Innovation',
    text: (x) => `Halo ${x.name},\nAkun Anda sudah siap. Buat kata sandi untuk mulai memakainya. Tautan berlaku 3 hari dan hanya bisa dipakai sekali.`,
    label: 'Buat kata sandi',
  },
  Pemulihan: {
    subject: 'Atur ulang kata sandi ARA Innovation',
    text: (x) => `Halo ${x.name},\nKami menerima permintaan mengatur ulang kata sandi. Tautan berlaku 30 menit. Abaikan pesan ini bila bukan Anda yang meminta.`,
    label: 'Atur ulang kata sandi',
  },
}
const pathOf = (value: string) => '/reset#' + value
/** Tautan yang baru dibuat dalam transaksi ini, untuk Admin yang menyalinnya sendiri. */
const issued = new WeakMap<Link, Map<number, string>>()
async function links(changes: Change[], s: State, link: Link) {
  for (const c of changes) {
    if (c.kind !== 'accounts' || c.json === null) continue
    const x = c.value as Account,
      before = c.before === undefined ? undefined : (JSON.parse(c.before) as Account).link?.id
    if (x.link?.id === before) continue
    await link.query(
      'UPDATE access_links SET revoked_at=CURRENT_TIMESTAMP(3) WHERE account_id=? AND used_at IS NULL AND revoked_at IS NULL',
      [row(x.id)],
    )
    if (!x.link) continue
    const value = token(),
      letter = purposes[x.link.kind] ?? purposes.Pemulihan!
    await link.query('INSERT INTO access_links(account_id,purpose,digest,expires_at,context) VALUES(?,?,?,?,?)', [
      row(x.id), x.link.kind.toUpperCase(), digest(value), new Date(x.link.deadline), JSON.stringify({ link: x.link.id }),
    ])
    const map = issued.get(link) ?? new Map<number, string>()
    issued.set(link, map.set(x.id, pathOf(value)))
    await queue(link, {
      to: x.email, subject: letter.subject, text: letter.text(x), action: { label: letter.label, path: pathOf(value) },
    })
  }
}
let ready = false
export function installEffects() {
  if (!ready) onChange(links)
  ready = true
}
const flush = () => later(deliver())

async function findLink(value: string) {
  if (!/^[\w-]{43}$/.test(value)) return
  const [found] = await query<Row[]>(
    'SELECT context FROM access_links WHERE digest=? AND used_at IS NULL AND revoked_at IS NULL AND expires_at>CURRENT_TIMESTAMP(3)',
    [digest(value)],
  )
  if (!found) return
  const context = (typeof found.context === 'string' ? JSON.parse(found.context) : found.context) as { link: number }
  return context.link
}
const expired = () => problem(410, 'Tautan tidak berlaku. Minta tautan baru.')
export async function inspectLink(value: string) {
  const link = await findLink(value)
  const x = link === undefined ? undefined : await read((s) => {
    const y = linkOwner(s, link)
    return y && { name: y.name, first: y.verified === false }
  })
  if (!x) throw expired()
  return x
}

const passwordOf = async (id: number) =>
  (await query<Row[]>('SELECT password_hash FROM accounts WHERE id=?', [row(id)]))[0]?.password_hash as
    | string
    | null
    | undefined
export const storePassword = (link: Link, id: number, hash: string) =>
  link.query('UPDATE accounts SET password_hash=?,password_set_at=CURRENT_TIMESTAMP(3) WHERE id=?', [hash, row(id)])

/* Masuk */
const mismatch = 'Email, nomor HP, username, atau kata sandi tidak cocok.'
export async function signIn(request: Request, response: Response, identifier: string, password: string) {
  const ip = address(request)
  const found = await read((s) => {
    const x = identify(s, identifier)
    return x && { id: x.id }
  })
  // Semua identitas milik satu akun memakai hitungan yang sama.
  const who = found ? 'akun:' + found.id : 'asing:' + identifier.trim().toLowerCase(),
    near = 'masuk/' + who + '/' + ip,
    wide = 'masuk/' + who
  await limit(near, 5, 60)
  await limit(wide, 100, hour)
  await limit('masuk-ip/' + ip, 60, 600)
  const ok = await verifyPassword(password, found && (await passwordOf(found.id)))
  if (!found || !ok) throw problem(401, mismatch)
  const x = await read((s) => {
    const y = s.accounts[found.id]!
    if (y.pendingRecovery || y.verified === false) throw problem(401, mismatch)
    const hold = blocked(y, 'login')
    if (hold)
      throw problem(403, `Akses ditangguhkan sampai ${hold.until}. ${hold.reason}. Hubungi Customer Service.`)
    if (!y.active || y.archived) throw problem(403, 'Akun ini tidak aktif. Hubungi Customer Service.')
    return { id: y.id, epoch: y.epoch, role: y.role }
  })
  await release(near)
  await release(wide)
  await startSession(response, x)
}
export async function acceptPassword(response: Response, value: string, password: string) {
  const link = await findLink(value)
  if (link === undefined) throw expired()
  const target = await read((s) => {
    const x = linkOwner(s, link)
    if (!x) throw expired()
    passwordRule(password, x)
    return x.id
  })
  if (await verifyPassword(password, await passwordOf(target)))
    throw problem(400, 'Gunakan kata sandi yang berbeda dari sebelumnya.')
  const hash = await hashPassword(password)
  const x = await change(async (s, tx) => {
    const { affectedRows } = await tx.query(
      `UPDATE access_links SET used_at=CURRENT_TIMESTAMP(3) WHERE digest=? AND used_at IS NULL AND revoked_at IS NULL`,
      [digest(value)],
    )
    if (!affectedRows) throw expired()
    const y = acceptLink(s, link)
    await storePassword(tx, y.id, hash)
    return { id: y.id, epoch: y.epoch, role: y.role }
  })
  await startSession(response, x)
}
export async function changePassword(response: Response, who: Session, old: string, next: string) {
  await limit('ganti/' + who.id, 5, 300)
  await read((s) => passwordRule(next, owner(s, who)))
  const stored = await passwordOf(who.id)
  // Akun Google belum punya sandi. Sesinya sendiri sudah membuktikan pemiliknya.
  if (stored && !(await verifyPassword(old, stored))) throw problem(400, 'Kata sandi sekarang tidak cocok.')
  if (stored && old === next) throw problem(400, 'Gunakan kata sandi yang berbeda dari sebelumnya.')
  const hash = await hashPassword(next)
  const x = await change(async (s, tx) => {
    const y = owner(s, who)
    passwordChanged(s, y)
    await storePassword(tx, y.id, hash)
    return { id: y.id, epoch: y.epoch, role: y.role }
  })
  await startSession(response, x)
}
export async function forgot(request: Request, identifier: string) {
  await limit('lupa-ip/' + address(request), 10, hour)
  await limit('lupa/' + identifier.trim().toLowerCase(), 3, 900)
  await change((s) => startRecovery(s, identifier))
  flush()
}
/** Tanpa SMTP, lingkungan uji menyerahkan tautannya langsung supaya alurnya tetap bisa dicoba. */
const handOver = () => environment() === 'uji' && !mailReady()
type Applicant = { name: string; phone: string; email: string }
/** Layar menjawab sama untuk semua orang. Pemilik email yang diberi tahu bahwa datanya sudah dipakai. */
async function occupied(s: State, tx: Link, fields: Applicant, partner = false) {
  const email = fields.email.trim().toLowerCase(),
    phone = normalizedPhone(fields.phone),
    x = s.accounts.find((y) => y.email.toLowerCase() === email)
  if (!x && !s.accounts.some((y) => normalizedPhone(y.phone) === phone)) return
  if (x?.verified === false && x.active && !x.archived) return void issueLink(s, x, 'Aktivasi')
  await queue(tx, {
    to: x?.email ?? email,
    subject: 'Pendaftaran ARA Innovation',
    text:
      `Halo ${(x?.name ?? fields.name).trim()},\n` +
      (x ? 'Email ini sudah punya akun ARA Innovation, jadi akun baru tidak dibuat.' : 'Akun baru belum bisa dibuat karena email atau nomor HP yang diisi sudah dipakai.') +
      (partner
        ? ' Untuk menjadi mitra dengan data yang sama, hubungi Customer Service kami.'
        : ' Masuk dengan akun yang sudah ada, atau pilih Lupa kata sandi bila tidak ingat sandinya.') +
      ' Abaikan pesan ini bila bukan Anda yang mendaftar.',
    action: { label: 'Masuk', path: '/login' },
  })
}
export async function apply(fields: Parameters<typeof applyPartner>[1]) {
  await limit('mitra/' + fields.email.trim().toLowerCase(), 3, hour)
  await change(async (s, tx) => {
    if (applyPartner(s, fields) === undefined) await occupied(s, tx, fields, true)
  })
  flush()
}
export async function signUp(request: Request, fields: Applicant) {
  await limit('daftar-ip/' + address(request), 10, hour)
  await limit('daftar/' + fields.email.trim().toLowerCase(), 3, hour)
  const path = await change(async (s, tx) => {
    const x = register(s, fields)
    if (!x) await occupied(s, tx, fields)
    return () => (x ? issued.get(tx)?.get(x.id) : undefined)
  }).then((f) => f())
  flush()
  return handOver() ? path : undefined
}
/** Admin menyalin tautan akses untuk dikirim lewat WhatsApp. Tercatat di jejak audit oleh perintahnya. */
export async function copyLink(who: Session, id: number) {
  const path = await change((s, tx) => {
    owner(s, who)
    execute(s, who.id, 'account.link', { id })
    return () => issued.get(tx)?.get(id)
  })
  return path()
}
/* Surat yang tidak sampai */
const admin = (s: State, who: Session) => ensure(owner(s, who).role === 0, 'Hanya Admin Pusat.')
export async function lostMail(who: Session) {
  await read((s) => admin(s, who))
  return { siap: mailReady() || !process.env.VERCEL, gagal: await undelivered() }
}
/** Tautan lama bisa sudah kedaluwarsa, jadi surat berisi tautan akses diganti dengan tautan baru. */
export async function resend(who: Session, id: number) {
  const sent = await change(async (s, tx) => {
    admin(s, who)
    const letter = await withdraw(tx, id)
    if (!letter) throw problem(404, 'Surat ini sudah terkirim atau sudah diganti.')
    if (!letter.action?.path.startsWith(pathOf(''))) {
      await queue(tx, letter)
      return true
    }
    // Akun yang sudah aktif, dinonaktifkan, atau berganti email tidak perlu surat lama ini lagi.
    const x = s.accounts.find((y) => y.email === letter.to)
    if (!x?.active || x.archived || (!x.link && x.verified !== false)) return false
    if (x.role) execute(s, who.id, 'account.link', { id: x.id })
    else issueLink(s, x, 'Pemulihan')
    return true
  })
  flush()
  return sent
}
/** Hanya dari komputer yang memegang akses database. Dipakai bila Admin kehilangan email dan kata sandinya. */
export async function rescueAdmin(email: string) {
  const next = email.trim().toLowerCase()
  return (
    await change((s, tx) => {
      const x = s.accounts.find((y) => y.role === 0)
      ensure(x, 'Akun Admin tidak ditemukan.')
      ensure(!next || validEmail(next), 'Periksa alamat email.')
      ensure(!s.accounts.some((y) => y.id !== x.id && y.email.toLowerCase() === next), 'Email ini dipakai akun lain.')
      const before = x.email
      if (next) x.email = next
      x.epoch++
      x.active = true
      x.pendingRecovery = undefined
      issueLink(s, x, 'Pemulihan')
      log(s, x, 'Pulihkan akses Admin', x.name, { before, after: x.email, reason: 'Dijalankan dari server' })
      return () => issued.get(tx)?.get(x.id)
    })
  )()
}
export { flush }
