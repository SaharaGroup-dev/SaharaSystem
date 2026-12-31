import { createPool, type Pool, type PoolConnection } from 'mariadb'
import { required } from './config'

export type Link = PoolConnection
export type Row = Record<string, unknown>
let pool: Pool | undefined

function connect() {
  const url = new URL(required('DATABASE_URL'))
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  const ca = process.env.DATABASE_CA
  return createPool({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    // Di luar komputer sendiri koneksi selalu TLS dan sertifikat server selalu diperiksa.
    ssl: local ? undefined : ca ? { ca: ca.replaceAll('\\n', '\n'), rejectUnauthorized: true } : { rejectUnauthorized: true },
    connectionLimit: Number(process.env.DATABASE_POOL || 4),
    minimumIdle: 0,
    idleTimeout: 60,
    acquireTimeout: 10_000,
    connectTimeout: 8_000,
    timezone: 'Z',
    charset: 'utf8mb4',
    bigIntAsNumber: true,
    insertIdAsNumber: true,
    decimalAsNumber: true,
    checkNumberRange: true,
    dateStrings: false,
  })
}
export const db = () => (pool ??= connect())
export async function closeDb() {
  await pool?.end()
  pool = undefined
}
export const query = <T = Row[]>(sql: string, values?: unknown[]): Promise<T> => db().query(sql, values)

/** Perubahan yang bertabrakan dengan server lain dicoba lagi. Galat lain langsung diteruskan. */
export async function transaction<T>(work: (link: Link) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const link = await db().getConnection()
    try {
      await link.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED')
      await link.beginTransaction()
      const result = await work(link)
      await link.commit()
      return result
    } catch (error) {
      await link.rollback().catch(() => undefined)
      const code = (error as { errno?: number }).errno
      if (attempt < 3 && (code === 1213 || code === 1205)) continue
      throw error
    } finally {
      await link.release()
    }
  }
}
