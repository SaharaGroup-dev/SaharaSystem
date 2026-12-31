import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { loadEnvFile } from 'node:process'
import { fileURLToPath } from 'node:url'
import mariadb from 'mariadb'

const root = fileURLToPath(new URL('../../../', import.meta.url)),
  api = fileURLToPath(new URL('../', import.meta.url))
if (existsSync(root + '.env')) loadEnvFile(root + '.env')
const require = createRequire(import.meta.url)

/** Satu database baru per berkas uji, dihapus lagi di akhir. */
export async function start(name, env = {}, { port = 0, builtWeb = false } = {}) {
  const url = new URL(process.env.DATABASE_URL)
  if (url.hostname !== '127.0.0.1') throw new Error('Uji hanya berjalan pada database lokal.')
  const database = 'ara_uji_' + name + '_' + process.pid
  const admin = await mariadb.createConnection({
    host: url.hostname, port: +url.port, user: url.username, password: url.password, bigIntAsNumber: true, decimalAsNumber: true,
  })
  // Proses uji yang dihentikan paksa meninggalkan databasenya. Server web hanya satu per port, jadi aman dihapus.
  if (builtWeb)
    for (const x of await admin.query('SELECT schema_name name FROM information_schema.schemata WHERE schema_name LIKE ?', ['ara\\_uji\\_' + name + '\\_%']))
      await admin.query('DROP DATABASE `' + x.name + '`')
  await admin.query('CREATE DATABASE `' + database + '` CHARACTER SET utf8mb4')
  url.pathname = '/' + database
  Object.assign(process.env, {
    DATABASE_URL: url.toString(), SHADOW_DATABASE_URL: '', APP_ENV: 'uji', PUBLIC_ORIGIN: '', SMTP_URL: '', CRON_SECRET: 'rahasia-cron',
    APP_KEY: 'v1:' + 'u'.repeat(43), ...env,
  })
  const run = (file, args = []) => {
    try {
      return execFileSync(process.execPath, [file, ...args], { cwd: api, env: process.env, stdio: 'pipe' }).toString()
    } catch (error) {
      throw new Error(String(error.stderr || error.message), { cause: error })
    }
  }
  let seeded
  try {
    run(api + 'node_modules/prisma/build/index.js', ['migrate', 'deploy'])
    seeded = run(api + 'dist/seed.js')
  } catch (error) {
    await admin.query('DROP DATABASE `' + database + '`')
    await admin.end()
    throw error
  }
  await admin.query('USE `' + database + '`')
  const load = (path) => require(api + 'dist/' + path)
  const app = await load('app.js').createApp({ quiet: !builtWeb, builtWeb })
  await app.listen(port, '127.0.0.1')
  const base = 'http://127.0.0.1:' + app.getHttpServer().address().port
  const { encode, decode } = await import('@ara/core/codec')
  const { expand } = await import('@ara/core/view')

  /** Satu browser: menyimpan cookie dan potongan data seperti web. */
  function browser(site = base) {
    const jar = new Map()
    let parts = {},
      marks = {}
    const me = {
      jar,
      async raw(path, options = {}) {
        const answer = await fetch(site + path, {
          redirect: 'manual', ...options,
          headers: { Origin: site, 'X-ARA': '1', Cookie: [...jar].map((x) => x.join('=')).join('; '), ...options.headers },
        })
        for (const line of answer.headers.getSetCookie()) {
          const [, key, value] = /^([^=]+)=([^;]*)/.exec(line)
          if (!value || /Expires=Thu, 01 Jan 1970/.test(line)) jar.delete(key)
          else jar.set(key, value)
        }
        return answer
      },
      async call(path, data) {
        const answer = await me.raw('/api/v1/' + path, data === undefined ? {} : {
          method: 'POST', body: encode(data), headers: { 'Content-Type': 'application/json' },
        })
        const text = await answer.text(),
          result = text ? decode(text) : undefined
        if (!answer.ok) throw Object.assign(new Error(result?.pesan ?? 'HTTP ' + answer.status), { status: answer.status })
        return result
      },
      take(answer) {
        for (const [k, v] of Object.entries(answer.isi ?? {})) parts[k] = v
        for (const k of Object.keys(parts)) if (!(k in answer.tanda)) delete parts[k]
        marks = answer.tanda
        me.id = answer.akun
        const state = { ...parts.lain }
        for (const k of Object.keys(parts).filter((x) => x !== 'lain').sort((a, b) => +a.split('.')[1] - +b.split('.')[1]))
          (state[k.split('.')[0]] ??= []).push(...parts[k])
        for (const k of ['orders', 'promos', 'holds', 'moves', 'messages', 'requests', 'offers', 'purchases', 'expenses', 'packs', 'audit', 'shares'])
          state[k]?.reverse()
        me.state = expand(state)
        me.a = me.state.accounts[me.id]
        return answer
      },
      load: async () => me.take(await me.call('data', { tanda: marks })),
      async login(identitas, sandi = '123123') {
        await me.call('auth/masuk', { identitas, sandi })
        parts = marks = {}
        await me.load()
        return me
      },
      async run(nama, isi = {}, kunci) {
        const answer = await me.call('perintah', { nama, isi, kunci, tanda: marks })
        if (answer.isi) me.take(answer)
        return answer.hasil
      },
      async upload(bytes) {
        const answer = await me.raw('/api/v1/berkas', { method: 'POST', body: bytes, headers: { 'Content-Type': 'application/octet-stream' } })
        const result = await answer.json()
        if (!answer.ok) throw Object.assign(new Error(result.pesan), { status: answer.status })
        return result.berkas
      },
    }
    return me
  }
  return {
    base, browser, load, seeded, database, run,
    sql: (text, values) => admin.query(text, values),
    async stop() {
      await app.close()
      await load('server/db.js').closeDb()
      await admin.query('DROP DATABASE `' + database + '`')
      await admin.end()
    },
  }
}
