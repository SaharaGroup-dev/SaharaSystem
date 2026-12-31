import { randomBytes } from 'node:crypto'
import type { Request, Response } from 'express'
import sharp from 'sharp'
import { encode } from '@ara/core/codec'
import { view } from '@ara/core/view'
import { owner, session } from './access'
import { digest } from './crypto'
import { query, transaction, type Row } from './db'
import { limit } from './limits'
import { problem } from './problem'
import { read } from './store'

export const base = '/api/v1/berkas/'
export const maxUpload = 4_000_000
const bad = () => problem(400, 'Gunakan foto JPG, PNG, WebP, atau dokumen PDF.')

/** Jenis dibaca dari isinya, bukan dari nama. Foto ditulis ulang, jadi lokasi dan data tersembunyi ikut hilang. */
async function clean(data: Buffer) {
  if (data.subarray(0, 5).toString('latin1') === '%PDF-') return { data, mime: 'application/pdf' }
  try {
    const picture = sharp(data, { limitInputPixels: 50_000_000, failOn: 'error' })
    const { format } = await picture.metadata()
    if (!['jpeg', 'png', 'webp'].includes(format ?? '')) throw bad()
    return {
      data: await picture.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer(),
      mime: 'image/webp',
    }
  } catch {
    throw bad()
  }
}
export async function upload(request: Request) {
  const who = await session(request)
  await read((s) => owner(s, who).id)
  await limit('unggah/' + who!.id, 120, 3600)
  const raw = request.body as unknown
  if (!Buffer.isBuffer(raw) || !raw.length) throw bad()
  const { data, mime } = await clean(raw),
    name = randomBytes(16).toString('hex')
  await transaction(async (link) => {
    const { insertId } = await link.query(
      `INSERT INTO files(storage_key,original_name,mime,byte_count,digest,status,uploader_id) VALUES(?,?,?,?,?,'READY',?)`,
      [name, name + (mime === 'application/pdf' ? '.pdf' : '.webp'), mime, data.length, digest(data), who!.id + 1],
    )
    await link.query('INSERT INTO file_bytes(file_id,data) VALUES(?,?)', [insertId, data])
  })
  return base + name
}
/** Foto produk aktif terbuka untuk umum. Berkas lain hanya untuk pengunggah dan akun yang datanya memuat berkas itu. */
export async function download(request: Request, response: Response, name: string) {
  if (!/^[a-f0-9]{32}$/.test(name)) throw problem(404, 'Berkas tidak ditemukan.')
  const path = base + name
  const open = await read((s) => s.goods.some((g) => g.active && g.photo === path))
  const [file] = await query<Row[]>('SELECT id,mime,digest,uploader_id FROM files WHERE storage_key=?', [name])
  if (!open) {
    const who = await session(request)
    const allowed = await read((s) => {
      const a = owner(s, who)
      return file && (Number(file.uploader_id) === a.id + 1 || encode(view(s, a)).includes(path))
    })
    if (!allowed) throw problem(404, 'Berkas tidak ditemukan.')
  }
  if (!file) throw problem(404, 'Berkas tidak ditemukan.')
  const tag = '"' + String(file.digest).slice(0, 32) + '"'
  response.setHeader('Cache-Control', open ? 'public, max-age=86400' : 'private, max-age=600')
  response.setHeader('ETag', tag)
  if (request.headers['if-none-match'] === tag) return response.status(304).end()
  const [content] = await query<Row[]>('SELECT data FROM file_bytes WHERE file_id=?', [file.id])
  response.setHeader('Content-Type', String(file.mime))
  response.setHeader('Content-Security-Policy', "default-src 'none'; sandbox")
  response.setHeader('Content-Disposition', 'inline')
  return response.end(content!.data as Buffer)
}
