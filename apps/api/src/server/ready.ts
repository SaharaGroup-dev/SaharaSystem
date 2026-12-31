import type { NextFunction, Request, Response } from 'express'
import { environment } from './config'
import { verifyPassword } from './crypto'
import { query, type Row } from './db'

let checked: Promise<string> | undefined
/** Produksi menolak bekerja bila databasenya milik lingkungan uji atau masih memuat akun uji. */
async function check() {
  const [clock] = await query<Row[]>('SELECT environment FROM clock WHERE id=1')
  if (!clock?.environment) return 'Database belum disiapkan.'
  if (clock.environment !== environment()) return 'Database ini milik lingkungan ' + clock.environment + '.'
  if (environment() === 'produksi') {
    const rows = await query<Row[]>(
      `SELECT password_hash FROM accounts WHERE username IN ('admin','cabang','leader','agen','agenmandiri','supplier','pelanggan')`,
    )
    for (const x of rows) if (await verifyPassword('123123', String(x.password_hash))) return 'Akun uji ditemukan di produksi.'
  }
  return ''
}
export function guardEnvironment(_request: Request, response: Response, next: NextFunction) {
  checked ??= check()
  checked.then(
    (issue) => {
      if (!issue) return next()
      checked = undefined
      console.error('Server ditahan:', issue)
      response.status(503).json({ pesan: 'Situs sedang disiapkan.' })
    },
    (error: unknown) => {
      checked = undefined
      next(error)
    },
  )
}
