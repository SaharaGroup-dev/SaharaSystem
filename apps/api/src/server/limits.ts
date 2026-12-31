import { digest } from './crypto'
import { query, type Row } from './db'
import { problem } from './problem'

const id = (key: string) => digest('batas/' + key)
/** Hitung satu percobaan di database, jadi batasnya sama di semua server. */
export async function limit(key: string, max: number, seconds: number) {
  await query(
    `INSERT INTO rate_limits(id,hits,resets_at) VALUES(?,1,CURRENT_TIMESTAMP(3)+INTERVAL ? SECOND)
     ON DUPLICATE KEY UPDATE hits=IF(resets_at<=CURRENT_TIMESTAMP(3),1,hits+1),
       resets_at=IF(resets_at<=CURRENT_TIMESTAMP(3),VALUES(resets_at),resets_at)`,
    [id(key), seconds],
  )
  const [row] = await query<Row[]>(
    'SELECT hits,TIMESTAMPDIFF(SECOND,CURRENT_TIMESTAMP(3),resets_at) wait FROM rate_limits WHERE id=?',
    [id(key)],
  )
  if (row && Number(row.hits) > max) {
    const wait = Math.max(1, Number(row.wait))
    throw problem(
      429,
      'Terlalu banyak percobaan. Coba lagi dalam ' + (wait < 90 ? wait + ' detik.' : Math.ceil(wait / 60) + ' menit.'),
    )
  }
}
export const release = (key: string) => query('DELETE FROM rate_limits WHERE id=?', [id(key)])
