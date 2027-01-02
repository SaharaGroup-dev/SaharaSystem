import { randomBytes } from 'node:crypto'
import { saveBank } from '@ara/core/sales'
import { account, type Account, type Role, type State } from '@ara/core/domain'
import { installEffects, storePassword } from './server/access'
import { environment } from './server/config'
import { hashPassword } from './server/crypto'
import { closeDb, query, type Row } from './server/db'
import { importQuotes } from './server/reflections'
import { addShowcase, company, contact } from './server/showcase'
import { change } from './server/store'

function base(s: State) {
  Object.assign(s, {
    company, contact, rate: 15000n, payHours: 72, seq: 1000, evidenceRequired: true, zoneRates: {},
  })
}
/** Satu akun per peran dengan sandi 123123. Hanya untuk lingkungan uji. */
const testers: [string, Role, string, Partial<Account>?][] = [
  ['admin', 0, 'Admin Pusat'],
  ['cabang', 1, 'Kepala Cabang', { branch: 'Solo' }],
  ['leader', 2, 'Leader', { branch: 'Solo', branchOwner: 1 }],
  ['agen', 3, 'Agen', { branch: 'Solo', branchOwner: 1, inviter: 2 }],
  ['agenmandiri', 4, 'Agen Mandiri'],
  ['supplier', 5, 'Supplier'],
  ['pelanggan', 6, 'Pelanggan'],
]
async function seedTest() {
  const hash = await hashPassword('123123')
  await change((s) => {
    base(s)
    for (const [i, [username, role, name, more]] of testers.entries())
      s.accounts.push({
        ...account(i, role, name), username, email: username + '@example.com', phone: '08120000000' + (i + 1),
        address: 'Alamat uji, Solo', ...more,
      })
    addShowcase(s, s.accounts[0]!, true)
    for (const x of s.accounts) if (x.role <= 4) saveBank(s, x, { name: 'BANK UJI', number: '000000000' + (x.id + 1), owner: x.name })
    s.supply.push({ supplier: 5, id: 0, sku: 'BTL-50', name: 'Botol kaca 50 ml', unit: 'pcs', price: 8500n, product: -1 })
  })
  await change(async (_, link) => {
    for (const i of testers.keys()) await storePassword(link, i, hash)
  })
  console.log('Akun uji dibuat: ' + testers.map(([x]) => x).join(', ') + '.')
}
async function seedProduction() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase(),
    phone = process.env.ADMIN_PHONE?.trim() ?? ''
  if (!email) throw new Error('Isi ADMIN_EMAIL dengan email Admin yang asli.')
  const password = randomBytes(15).toString('base64url'),
    hash = await hashPassword(password)
  await change((s) => {
    base(s)
    s.accounts.push({ ...account(0, 0, 'Admin'), username: 'admin-' + randomBytes(2).toString('hex'), email, phone })
    // Produk mati sampai Admin mengisi lima harganya.
    addShowcase(s, s.accounts[0]!, false)
  })
  const user = await change(async (s, link) => {
    await storePassword(link, 0, hash)
    return s.accounts[0]!.username
  })
  console.log(`Admin: ${user}\nSandi: ${password}\nCatat sekarang. Sandi ini tidak ditampilkan lagi.`)
}
async function main() {
  installEffects()
  const [clock] = await query<Row[]>('SELECT rev,environment FROM clock WHERE id=1')
  if (!clock) throw new Error('Jalankan migrasi lebih dulu.')
  // Di produksi kutipan baru tampil setelah diperiksa di Pengaturan perusahaan.
  await importQuotes(environment() === 'uji')
  if (Number(clock.rev) || clock.environment) {
    console.log('Database sudah berisi data ' + String(clock.environment) + '. Tidak ada yang diubah.')
    return
  }
  await (environment() === 'uji' ? seedTest() : seedProduction())
  await query('UPDATE clock SET environment=? WHERE id=1', [environment()])
}
void main()
  .catch((error: unknown) => {
    console.error((error as Error).message)
    process.exitCode = 1
  })
  .finally(() => closeDb())
