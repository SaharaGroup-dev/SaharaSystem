import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createTransport } from 'nodemailer'
import { open, seal, token } from './crypto'
import { query, type Link, type Row } from './db'
import { origin } from './config'

export type Letter = { to: string; subject: string; text: string; action?: { label: string; path: string } }
export const mailReady = () => Boolean(process.env.SMTP_URL && process.env.MAIL_FROM)

/** Surat dicatat dalam transaksi yang sama dengan perubahannya. Isinya disegel karena memuat tautan masuk. */
export const queue = (link: Link, letter: Letter) =>
  link.query(`INSERT INTO outbox(event_key,topic,payload,status,attempts,next_at) VALUES(?,'email',?,'PENDING',0,CURRENT_TIMESTAMP(3))`, [
    token(),
    JSON.stringify({ surat: seal(JSON.stringify(letter), 'surat') }),
  ])

const escape = (x: string) => x.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
function compose(letter: Letter) {
  const url = letter.action && origin() + letter.action.path
  return {
    text: [letter.text, url && letter.action!.label + ': ' + url, 'ARA Innovation'].filter(Boolean).join('\n\n'),
    html:
      '<div style="font:16px/1.6 Arial,sans-serif;color:#222;max-width:520px;margin:auto;padding:24px">' +
      letter.text.split('\n').map((x) => '<p>' + escape(x) + '</p>').join('') +
      (url
        ? `<p><a href="${escape(url)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#4a2a1a;color:#fff;text-decoration:none">${escape(letter.action!.label)}</a></p><p style="font-size:13px;color:#666;word-break:break-all">${escape(url)}</p>`
        : '') +
      '<p style="color:#666">ARA Innovation</p></div>',
  }
}
async function send(letter: Letter) {
  const body = compose(letter)
  if (mailReady()) {
    const transport = createTransport(process.env.SMTP_URL, { from: process.env.MAIL_FROM })
    // Alamat sebagai objek dikirim apa adanya, tidak diurai menjadi beberapa penerima.
    await transport.sendMail({ to: { name: '', address: letter.to }, subject: letter.subject, ...body })
    return
  }
  if (process.env.VERCEL) throw new Error('SMTP belum diatur.')
  // Di komputer pengembang surat ditulis ke berkas, tidak dikirim ke siapa pun.
  const folder = resolve(__dirname, '../../../../.ara-local/surat')
  await mkdir(folder, { recursive: true })
  await writeFile(resolve(folder, Date.now() + '-' + token().slice(0, 6) + '.json'), JSON.stringify({ ...letter, ...body }, null, 2))
}
/** Kirim surat yang menunggu. Yang gagal dicoba lagi dengan jeda makin panjang, paling banyak delapan kali. */
export async function deliver(max = 10) {
  let sent = 0
  for (let i = 0; i < max; i++) {
    const claim = token()
    const { affectedRows } = await query<{ affectedRows: number }>(
      `UPDATE outbox SET locked_until=CURRENT_TIMESTAMP(3)+INTERVAL 2 MINUTE,attempts=attempts+1,last_error=?
       WHERE topic='email' AND status='PENDING' AND next_at<=CURRENT_TIMESTAMP(3)
         AND (locked_until IS NULL OR locked_until<CURRENT_TIMESTAMP(3)) ORDER BY id LIMIT 1`,
      [claim],
    )
    if (!affectedRows) break
    const [row] = await query<Row[]>('SELECT id,payload,attempts FROM outbox WHERE last_error=?', [claim])
    if (!row) continue
    try {
      await send(letterOf(row.payload))
      // Isi surat dihapus begitu terkirim.
      await query(`UPDATE outbox SET status='SENT',payload='{}',locked_until=NULL,last_error=NULL WHERE id=?`, [row.id])
      sent++
    } catch (error) {
      const tries = Number(row.attempts)
      await query(
        `UPDATE outbox SET status=?,locked_until=NULL,last_error=?,next_at=CURRENT_TIMESTAMP(3)+INTERVAL ? MINUTE WHERE id=?`,
        [tries >= 8 ? 'FAILED' : 'PENDING', String((error as Error).message).slice(0, 180), 2 ** tries, row.id],
      )
    }
  }
  return sent
}
type Stored = { surat: string }
const letterOf = (payload: unknown) =>
  JSON.parse(open(((typeof payload === 'string' ? JSON.parse(payload) : payload) as Stored).surat, 'surat')) as Letter
/** Surat yang menyerah, atau sudah tiga kali gagal dan masih dicoba. Isinya tidak ikut keluar. */
export async function undelivered() {
  const rows = await query<Row[]>(
    `SELECT id,payload,created_at FROM outbox
     WHERE topic='email' AND (status='FAILED' OR (status='PENDING' AND attempts>=3)) ORDER BY id DESC LIMIT 50`,
  )
  return rows.map((x) => {
    const { to, subject } = letterOf(x.payload)
    return { id: Number(x.id), kepada: to, perihal: subject, sejak: new Date(x.created_at as string).getTime() }
  })
}
/** Tarik satu surat yang gagal supaya bisa diganti. Kosong bila sudah terkirim atau sedang dikirim. */
export async function withdraw(link: Link, id: number) {
  const [x] = await link.query<Row[]>(
    `SELECT payload FROM outbox WHERE id=? AND topic='email' AND status IN ('FAILED','PENDING')
       AND (locked_until IS NULL OR locked_until<CURRENT_TIMESTAMP(3)) FOR UPDATE`,
    [id],
  )
  if (!x) return
  await link.query(`UPDATE outbox SET status='REPLACED',payload='{}',locked_until=NULL,last_error=NULL WHERE id=?`, [id])
  return letterOf(x.payload)
}
/** Teruskan pekerjaan setelah jawaban dikirim. Vercel membekukan proses kecuali diminta menunggu. */
export function later(work: Promise<unknown>) {
  const quiet = work.catch((e: unknown) => console.error('Tugas lanjutan gagal:', (e as Error).message))
  const context = (globalThis as Record<symbol, { get?: () => { waitUntil?: (p: Promise<unknown>) => void } }>)[
    Symbol.for('@vercel/request-context')
  ]
  context?.get?.()?.waitUntil?.(quiet)
}
