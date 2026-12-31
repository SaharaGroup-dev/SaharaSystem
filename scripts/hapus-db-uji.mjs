// Hapus sisa database uji otomatis (ara_uji_*) yang tertinggal saat pengujian dihentikan paksa.
import { createRequire } from 'node:module'
import { loadEnvFile } from 'node:process'
import { fileURLToPath } from 'node:url'
loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)))
const mariadb = createRequire(new URL('../apps/api/package.json', import.meta.url))('mariadb'),
  url = new URL(process.env.DATABASE_URL)
if (url.hostname !== '127.0.0.1') throw new Error('Hanya untuk database lokal.')
const link = await mariadb.createConnection({ host: url.hostname, port: +url.port, user: url.username, password: url.password })
for (const { name } of await link.query("SELECT schema_name name FROM information_schema.schemata WHERE schema_name LIKE 'ara\\_uji\\_%'")) {
  await link.query('DROP DATABASE `' + name + '`')
  console.log('Dihapus: ' + name)
}
await link.end()
