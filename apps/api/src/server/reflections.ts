import { log } from '@ara/core/audit'
import { ensure } from '@ara/core/domain'
import { owner, type Session } from './access'
import { query, type Row } from './db'
import { quotes } from './kutipan'
import { change, read } from './store'

const columns = 'id,kind,reference,text_value,arabic,source,source_url,grade,verified_at'
const shape = (x: Row) => ({
  jenis: x.kind, rujukan: x.reference, teks: x.text_value, arab: x.arabic, sumber: x.source, tautan: x.source_url, derajat: x.grade,
})
let cache: { until: number; list: unknown[] } | undefined
/** Hanya kutipan yang sudah disetujui pemeriksa. */
export async function reflections() {
  if (cache && cache.until > Date.now()) return cache.list
  const rows = await query<Row[]>(`SELECT ${columns} FROM reflections WHERE enabled=1 AND verified_at IS NOT NULL ORDER BY id`)
  cache = { until: Date.now() + 60_000, list: rows.map(shape) }
  return cache.list
}
const admin = (who: Session) => read((s) => ensure(owner(s, who).role === 0, 'Hanya Admin Pusat.'))
export async function reviewList(who: Session) {
  await admin(who)
  const rows = await query<Row[]>(`SELECT ${columns} FROM reflections WHERE enabled=1 ORDER BY verified_at IS NOT NULL,id`)
  return rows.map((x) => ({ id: Number(x.id), tampil: x.verified_at !== null, ...shape(x) }))
}
export async function review(who: Session, id: number, visible: boolean) {
  await change(async (s, link) => {
    const a = owner(s, who)
    ensure(a.role === 0, 'Hanya Admin Pusat.')
    const [x] = await link.query<Row[]>('SELECT reference FROM reflections WHERE id=? AND enabled=1', [id])
    ensure(x, 'Kutipan tidak ditemukan.')
    await link.query('UPDATE reflections SET verified_at=IF(?,CURRENT_TIMESTAMP(3),NULL) WHERE id=?', [visible, id])
    log(s, a, visible ? 'Setujui kutipan' : 'Sembunyikan kutipan', String(x.reference))
  })
  cache = undefined
}
/** Kutipan baru masuk sebagai belum diperiksa. Yang sudah ada tidak disentuh. */
export async function importQuotes(verified: boolean) {
  for (const x of quotes)
    await query(
      `INSERT IGNORE INTO reflections(kind,reference,text_value,arabic,source,source_url,grade,theme,audience,enabled,verified_at)
       VALUES(?,?,?,?,?,?,?,'Usaha','Semua',1,IF(?,CURRENT_TIMESTAMP(3),NULL))`,
      [x.kind, x.reference, x.text, x.arabic, x.source, x.url, x.grade, verified],
    )
}
