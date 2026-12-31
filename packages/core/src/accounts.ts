import { log } from './audit.ts'
import {
  account,
  day,
  blocked,
  ensure,
  issueLink,
  normalizedPhone,
  notify,
  recomputeLeader,
  seller,
  validEmail,
  type Account,
  type State,
} from './domain.ts'

/* Status akun */
export type Standing = 'Aktif' | 'Nonaktif' | 'Belum aktivasi' | 'Arsip'
export const standing = (x: Account): Standing =>
  x.archived ? 'Arsip' : !x.active ? 'Nonaktif' : x.verified === false ? 'Belum aktivasi' : 'Aktif'

/** Alasan sakelar tidak bisa dipakai. Kosong berarti boleh. */
export function lockedStatus(s: State, x: Account, active = !x.active) {
  if (!x.role) return 'Akun pusat selalu aktif'
  if (x.archived) return 'Pulihkan dari arsip lebih dulu'
  if (x.replacedBy !== undefined) return 'Penugasan sudah berakhir'
  if (active && x.role === 1 && s.accounts.some((v) => v !== x && v.role === 1 && v.branch === x.branch && v.active))
    return 'Cabang ini sudah punya kepala cabang aktif'
  return ''
}
/** Hidupkan atau matikan akun. Sesi yang sedang terbuka ikut berakhir. */
export function setActive(s: State, admin: Account, id: number, active: boolean, reason: string) {
  const x = s.accounts[id]
  ensure(admin.role === 0 && admin.active && x, 'Hanya Admin Pusat yang mengubah status akun.')
  ensure(reason.trim().length >= 5, 'Tuliskan alasan, minimal 5 karakter.')
  ensure(x!.active !== active, 'Status akun sudah berubah. Muat ulang daftar.')
  const lock = lockedStatus(s, x!, active)
  ensure(!lock, lock + '.')
  x!.active = active
  x!.epoch++
  recomputeLeader(s, x!.assigned ?? x!.inviter)
  log(s, admin, active ? 'Aktifkan akun' : 'Tangguhkan akun', x!.name, {
    to: 'member/' + id,
    before: active ? 'Nonaktif' : 'Aktif',
    after: active ? 'Aktif' : 'Nonaktif',
    reason: reason.trim(),
  })
}

/* Impor mitra */
export const memberHeaders = [
  'Nama lengkap',
  'Nomor WhatsApp',
  'Email',
  'Jenis mitra',
  'Nomor pengundang',
  'Alamat',
] as const
export const memberKinds = ['Terafiliasi', 'Independen'] as const
/** Excel sering membuang angka nol di depan, jadi 812… dibaca sama dengan 0812…. */
export const sheetPhone = (text: string) => normalizedPhone(text.replace(/[^\d+]/g, '')).replace(/^8/, '628')
const canInvite = (x: Account | undefined) => !!x && [2, 3].includes(x.role) && x.active && !x.archived

/** Galat setiap baris, supaya berkas bisa diperbaiki sekali jalan. */
export function memberIssues(s: State, rows: string[][]) {
  const phones = new Map(s.accounts.map((x) => [normalizedPhone(x.phone), x]))
  const emails = new Set(s.accounts.map((x) => x.email.toLowerCase()))
  const waiting = new Set(s.requests.filter((r) => r.status === 'Menunggu').map((r) => normalizedPhone(r.phone)))
  const byPhone = new Map<string, number>(),
    byEmail = new Map<string, number>()
  // Baris pertama berkas berisi judul kolom.
  rows.forEach((r, i) => {
    const phone = sheetPhone(r[1] ?? '')
    if (phone && !byPhone.has(phone)) byPhone.set(phone, i)
    const email = (r[2] ?? '').toLowerCase()
    if (email && !byEmail.has(email)) byEmail.set(email, i)
  })
  /** Pengundang di berkas yang sama harus berujung pada mitra yang sudah terdaftar. */
  function rooted(i: number) {
    const seen = new Set<number>()
    for (let at: number | undefined = i; at !== undefined; ) {
      if (seen.has(at)) return false
      seen.add(at)
      const up: string = sheetPhone(rows[at]![4] ?? '')
      if (phones.has(up)) return true
      at = byPhone.get(up)
    }
    return false
  }
  return rows.map((r, i) => {
    const [name = '', rawPhone = '', email = '', kind = '', rawUp = '', address = ''] = r
    const issues: string[] = [],
      phone = sheetPhone(rawPhone),
      up = sheetPhone(rawUp)
    if (name.length < 3) issues.push('Nama lengkap kosong')
    if (!/^628\d{7,12}$/.test(phone)) issues.push('Nomor WhatsApp tidak valid')
    else if (phones.has(phone)) issues.push('Nomor sudah dipakai ' + phones.get(phone)!.name)
    else if (waiting.has(phone)) issues.push('Nomor masih ada di Pengajuan Masuk')
    else if (byPhone.get(phone) !== i) issues.push('Nomor sama dengan baris ' + (byPhone.get(phone)! + 2))
    if (!validEmail(email)) issues.push('Email tidak valid')
    else if (emails.has(email.toLowerCase())) issues.push('Email sudah dipakai')
    else if (byEmail.get(email.toLowerCase()) !== i)
      issues.push('Email sama dengan baris ' + (byEmail.get(email.toLowerCase())! + 2))
    if (!(memberKinds as readonly string[]).includes(kind)) issues.push('Jenis mitra harus Terafiliasi atau Independen')
    else if (kind === 'Independen' && rawUp) issues.push('Agen independen tidak memakai nomor pengundang')
    else if (kind === 'Terafiliasi') {
      const known = phones.get(up),
        row = byPhone.get(up)
      if (!up) issues.push('Nomor pengundang kosong')
      else if (known) {
        if (!canInvite(known)) issues.push('Pengundang harus Leader atau Agen Terafiliasi yang aktif')
      } else if (row === undefined) issues.push('Nomor pengundang tidak ditemukan')
      else if (rows[row]![3] !== 'Terafiliasi') issues.push('Pengundang di baris ' + (row + 2) + ' bukan Terafiliasi')
      else if (!rooted(i)) issues.push('Rantai pengundang tidak sampai ke mitra yang terdaftar')
    }
    if (address.length < 5) issues.push('Alamat kosong')
    return issues
  })
}
/** Buat semua akun sekaligus atau tidak sama sekali. Pemilik membuat kata sandinya sendiri. */
export function importMembers(s: State, admin: Account, rows: string[][], file: string) {
  ensure(admin.role === 0 && admin.active && !admin.archived, 'Hanya Admin Pusat yang mengimpor mitra.')
  ensure(rows.length, 'Berkas belum berisi mitra.')
  ensure(!memberIssues(s, rows).some((x) => x.length), 'Data berubah. Pilih ulang berkasnya.')
  const made: Account[] = [],
    inviters = new Set<number>()
  let left = rows
  while (left.length) {
    const next: string[][] = []
    for (const row of left) {
      const [name, phone, email, kind, up, address] = row as [string, string, string, string, string, string]
      const mentor =
        kind === 'Terafiliasi'
          ? s.accounts.find((x) => normalizedPhone(x.phone) === sheetPhone(up) && !x.archived)
          : undefined
      if (kind === 'Terafiliasi' && !mentor) {
        // Pengundangnya ada di baris lain yang belum dibuat.
        next.push(row)
        continue
      }
      const x = account(s.accounts.length, mentor ? 3 : 4, name)
      x.phone = sheetPhone(phone)
      x.email = email
      x.address = address
      x.bank = ''
      x.verified = false
      if (mentor) {
        x.inviter = mentor.id
        x.branch = mentor.branch
        x.branchOwner = seller(mentor)
        inviters.add(mentor.id)
      }
      issueLink(s, x, 'Aktivasi')
      s.accounts.push(x)
      made.push(x)
    }
    ensure(next.length < left.length, 'Periksa nomor pengundang.')
    left = next
  }
  for (const id of inviters) recomputeLeader(s, id)
  for (const head of new Set(made.filter((x) => x.branchOwner !== undefined).map((x) => x.branchOwner!)))
    notify(s, [head], 'Mitra baru di cabang', made.filter((x) => x.branchOwner === head).length + ' akun dibuat pusat', 'team')
  log(s, admin, 'Impor mitra', made.length + ' akun', {
    to: 'accounts',
    after: file,
    reason: s.evidenceRequired === false ? undefined : 'Identitas dan bukti pendaftaran sudah diperiksa',
  })
  return made.map((x) => x.id)
}
/** Tautan aktivasi berlaku tiga hari, jadi yang terlewat bisa dikirim ulang sekaligus. */
export function resendLinks(s: State, admin: Account, ids: number[]) {
  ensure(admin.role === 0 && admin.active, 'Hanya Admin Pusat yang mengirim tautan aktivasi.')
  const due = ids.map((id) => s.accounts[id]!).filter((x) => standing(x) === 'Belum aktivasi' && !blocked(x, 'login', day()))
  ensure(due.length, 'Semua akun sudah aktif.')
  for (const x of due) issueLink(s, x, 'Aktivasi')
  log(s, admin, 'Kirim ulang aktivasi', due.length + ' akun', { to: 'accounts' })
  return due.length
}

/** Cabang ada sejak kepala cabang pertamanya dibuat. Kepala cabang berikutnya lewat penunjukan. */
export function createBranch(
  s: State,
  admin: Account,
  d: { branch: string; name: string; phone: string; email: string; address: string },
) {
  const branch = d.branch.trim(),
    name = d.name.trim(),
    phone = normalizedPhone(d.phone),
    email = d.email.trim().toLowerCase()
  ensure(admin.role === 0 && admin.active, 'Hanya Admin Pusat yang membuat cabang.')
  ensure(branch.length >= 3 && name && d.address.trim(), 'Lengkapi nama cabang, kepala cabang, dan alamat.')
  ensure(!s.accounts.some((x) => x.branch.toLowerCase() === branch.toLowerCase()), 'Nama cabang sudah dipakai.')
  ensure(/^62\d{8,13}$/.test(phone), 'Periksa nomor HP. Contoh: 0812 3456 7890.')
  ensure(validEmail(email), 'Periksa alamat email.')
  ensure(
    !s.accounts.some((x) => x.email.toLowerCase() === email || normalizedPhone(x.phone) === phone),
    'Email atau nomor HP sudah dipakai akun lain.',
  )
  const x = {
    ...account(s.accounts.length, 1, name),
    branch,
    email,
    phone: d.phone.trim(),
    address: d.address.trim(),
    verified: false,
  }
  s.accounts.push(x)
  issueLink(s, x, 'Aktivasi')
  log(s, admin, 'Buat cabang', branch, { to: 'member/' + x.id, after: name })
  return x.id
}
export function setArchived(s: State, admin: Account, id: number, archived: boolean, reason: string) {
  const x = s.accounts[id]
  ensure(admin.role === 0 && x?.role, 'Akses ditolak.')
  ensure(!x.replacedBy, 'Penugasan sudah berakhir.')
  ensure(x.archived !== archived && reason.trim(), 'Status sudah berubah atau alasan kosong.')
  if (!archived) {
    const lock = lockedStatus(s, { ...x, archived: false, active: false }, true)
    ensure(!lock, lock + '.')
  }
  x.archived = archived
  x.active = !archived
  recomputeLeader(s, x.assigned ?? x.inviter)
  x.epoch++
  log(s, admin, archived ? 'Arsipkan akun' : 'Pulihkan akun', x.name, { to: 'member/' + x.id, reason })
}
