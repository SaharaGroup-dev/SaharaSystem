// Cadangan database terenkripsi (AES-256-GCM) dan latihan pemulihannya.
//   node scripts/cadangan.mjs simpan [folder]              dari DATABASE_URL
//   node scripts/cadangan.mjs pulihkan <berkas> <nama_db>  ke database lokal baru yang masih kosong
// BACKUP_KEY disimpan terpisah dari cadangannya. Buat dengan: node scripts/kunci.mjs
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { loadEnvFile } from 'node:process'
import { fileURLToPath } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'

const root = fileURLToPath(new URL('../', import.meta.url))
if (existsSync(root + '.env')) loadEnvFile(root + '.env')
const [action, target, name] = process.argv.slice(2),
  secret = process.env.BACKUP_KEY
if (!secret || secret.length < 40) throw new Error('Isi BACKUP_KEY. Buat dengan: node scripts/kunci.mjs')
const key = createHash('sha256').update(secret).digest(),
  url = new URL(process.env.DATABASE_URL),
  portable = root + '.ara-local/mariadb-11.4.10-winx64/bin/',
  bin = process.env.MARIADB_BIN || (existsSync(portable) ? portable : ''),
  login = ['-h', url.hostname, '-P', url.port || '3306', '-u', decodeURIComponent(url.username), '--default-character-set=utf8mb4'],
  local = ['127.0.0.1', 'localhost'].includes(url.hostname)
if (local) login.push('--skip-ssl')

function run(program, args, input) {
  return new Promise((done, fail) => {
    const child = spawn(bin + program, args, {
      env: { ...process.env, MYSQL_PWD: decodeURIComponent(url.password) },
      stdio: ['pipe', 'pipe', 'inherit'],
    })
    const parts = []
    child.stdout.on('data', (x) => parts.push(x))
    child.on('error', fail)
    child.on('close', (code) => (code ? fail(new Error(program + ' gagal dengan kode ' + code)) : done(Buffer.concat(parts))))
    child.stdin.on('error', () => {})
    child.stdin.end(input)
  })
}
const magic = Buffer.from('ARA1')

if (action === 'simpan') {
  const folder = target || root + '.ara-local/cadangan'
  mkdirSync(folder, { recursive: true })
  const sql = await run('mariadb-dump', [...login, '--single-transaction', '--triggers', '--hex-blob', '--no-tablespaces', url.pathname.slice(1)])
  if (!sql.subarray(-200).includes('Dump completed')) throw new Error('Cadangan tidak lengkap.')
  const iv = randomBytes(12),
    lock = createCipheriv('aes-256-gcm', key, iv),
    body = Buffer.concat([lock.update(gzipSync(sql)), lock.final()]),
    file = join(folder, 'ara-' + new Date().toISOString().replace(/[:.]/g, '-') + '.ara')
  writeFileSync(file, Buffer.concat([magic, iv, lock.getAuthTag(), body]), { flag: 'wx' })
  console.log(file)
} else if (action === 'pulihkan') {
  if (!local) throw new Error('Pemulihan lewat skrip ini hanya untuk database lokal.')
  if (!/^ara_uji_\w{1,40}$/.test(name ?? '')) throw new Error('Nama database harus diawali ara_uji_.')
  const data = readFileSync(target)
  if (!data.subarray(0, 4).equals(magic)) throw new Error('Ini bukan berkas cadangan ARA.')
  const open = createDecipheriv('aes-256-gcm', key, data.subarray(4, 16))
  open.setAuthTag(data.subarray(16, 32))
  const packed = open.update(data.subarray(32))
  open.final() // Berkas yang rusak atau diubah berhenti di sini.
  const link = await createRequire(root + 'apps/api/package.json')('mariadb').createConnection({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
  })
  // Gagal bila database sudah ada, supaya isinya tidak tertimpa.
  await link.query('CREATE DATABASE `' + name + '` CHARACTER SET utf8mb4 COLLATE utf8mb4_bin')
  const sql = gunzipSync(packed).toString('latin1').replace(/^(\/\*!50003 CREATE\*\/ )\/\*!50017 DEFINER=[^*]+\*\//gm, '$1')
  await run('mariadb', [...login, name], Buffer.from(sql, 'latin1'))
  const count = async (query) => Number(Object.values((await link.query(query, [name]))[0])[0])
  console.log(
    `${name}: ${await count('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=?')} tabel,`,
    `${await count('SELECT COUNT(*) FROM information_schema.triggers WHERE trigger_schema=?')} trigger`,
  )
  await link.end()
} else throw new Error('Pakai: simpan [folder] atau pulihkan <berkas> <nama_db>')
