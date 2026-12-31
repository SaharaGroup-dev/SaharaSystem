import { Controller, Get, HttpCode, Param, Post, Query, Req, Res } from '@nestjs/common'
import type { Request, Response } from 'express'
import { askHelp } from '@ara/core/access'
import { decode, encode } from '@ara/core/codec'
import { ensure } from '@ara/core/domain'
import { storefront } from '@ara/core/view'
import * as access from './server/access'
import * as data from './server/data'
import { query, type Row } from './server/db'
import * as files from './server/files'
import * as google from './server/google'
import { limit } from './server/limits'
import { deliver } from './server/mail'
import { problem } from './server/problem'
import { reflections, review, reviewList } from './server/reflections'
import * as seals from './server/seals'
import { change, read } from './server/store'

type Body = Record<string, unknown>
function body(request: Request): Body {
  try {
    const value = decode<unknown>(typeof request.body === 'string' ? request.body : '')
    if (value && typeof value === 'object' && !Array.isArray(value)) return value as Body
  } catch {
    /* dijawab di bawah */
  }
  throw problem(400, 'Permintaan tidak valid.')
}
function text(from: Body, name: string, max = 300, optional = false) {
  const value = from[name] ?? ''
  if (typeof value !== 'string' || value.length > max || (!optional && !value.trim()))
    throw problem(400, 'Periksa isian ' + name + '.')
  return value
}
async function signedIn(request: Request) {
  const who = await access.session(request)
  if (!who) throw problem(401, 'Sesi berakhir. Silakan masuk kembali.')
  return who
}
const send = (response: Response, json: string) =>
  response.setHeader('Content-Type', 'application/json; charset=utf-8').send(json)

@Controller('v1')
export class ApiController {
  /* Tanpa akun */
  @Get('public/katalog')
  async catalog(@Res() response: Response) {
    const json = await read((s) => encode(storefront(s)))
    response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=15')
    send(response, json)
  }
  @Get('public/pengaturan')
  options() {
    return { google: google.googleReady() }
  }
  @Post('public/mitra')
  @HttpCode(200)
  async partner(@Req() request: Request) {
    const d = body(request)
    await limit('mitra-ip/' + access.address(request), 5, 3600)
    if (d.setuju !== true) throw problem(400, 'Centang persetujuan untuk dihubungi.')
    const fields = {
      name: text(d, 'name', 120), phone: text(d, 'phone', 30), email: text(d, 'email', 190), city: text(d, 'city', 120),
      referral: text(d, 'referral', 30, true), note: text(d, 'note', 1000, true),
    }
    await access.apply(fields)
    return { ok: true }
  }

  /* Masuk */
  @Post('auth/masuk')
  @HttpCode(200)
  async signIn(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const d = body(request)
    await access.signIn(request, response, text(d, 'identitas', 190), text(d, 'sandi', 200))
    return { ok: true }
  }
  @Post('auth/keluar')
  @HttpCode(200)
  async signOut(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await access.endSession(request, response)
    return { ok: true }
  }
  @Post('auth/daftar')
  @HttpCode(200)
  async signUp(@Req() request: Request) {
    const d = body(request)
    if (d.setuju !== true) throw problem(400, 'Setujui Syarat dan Kebijakan Privasi untuk mendaftar.')
    const path = await access.signUp(request, {
      name: text(d, 'name', 120), phone: text(d, 'phone', 30), email: text(d, 'email', 190),
    })
    return { ok: true, ...(path && { tautan: path }) }
  }
  @Post('auth/lupa')
  @HttpCode(200)
  async forgot(@Req() request: Request) {
    await access.forgot(request, text(body(request), 'identitas', 190))
    return { ok: true }
  }
  @Post('auth/bantuan')
  @HttpCode(200)
  async help(@Req() request: Request) {
    const d = body(request)
    await limit('bantuan-ip/' + access.address(request), 5, 3600)
    const [who, email, note] = [text(d, 'identitas', 190), text(d, 'email', 190), text(d, 'note', 1000)]
    await change((s) => askHelp(s, who, email, note))
    return { ok: true }
  }
  @Post('auth/tautan')
  @HttpCode(200)
  async link(@Req() request: Request) {
    await limit('tautan-ip/' + access.address(request), 60, 600)
    return access.inspectLink(text(body(request), 'token', 60))
  }
  @Post('auth/sandi')
  @HttpCode(200)
  async password(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const d = body(request)
    await limit('tautan-ip/' + access.address(request), 60, 600)
    await access.acceptPassword(response, text(d, 'token', 60), text(d, 'sandi', 200))
    return { ok: true }
  }
  @Post('auth/ganti')
  @HttpCode(200)
  async change(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const d = body(request)
    await access.changePassword(response, await signedIn(request), text(d, 'lama', 200, true), text(d, 'sandi', 200))
    return { ok: true }
  }
  @Post('auth/salin-tautan')
  @HttpCode(200)
  async copy(@Req() request: Request) {
    const id = body(request).id
    ensure(Number.isSafeInteger(id), 'Akun tidak ditemukan.')
    return { tautan: await access.copyLink(await signedIn(request), id as number) }
  }
  @Get('surat')
  async mail(@Req() request: Request) {
    return access.lostMail(await signedIn(request))
  }
  @Post('surat')
  @HttpCode(200)
  async resend(@Req() request: Request) {
    const id = body(request).id
    ensure(Number.isSafeInteger(id), 'Surat tidak ditemukan.')
    return { terkirim: await access.resend(await signedIn(request), id as number) }
  }
  @Get('auth/google')
  async google(@Req() request: Request, @Res() response: Response, @Query('tujuan') next: unknown, @Query('taut') bind: unknown) {
    if (!google.googleReady()) return response.redirect(302, '/login?google=belum')
    return google.begin(request, response, next, bind === '1')
  }
  @Get('auth/google/kembali')
  async googleBack(@Req() request: Request, @Res() response: Response) {
    if (!google.googleReady()) return response.redirect(302, '/login?google=belum')
    return google.finish(request, response)
  }
  @Get('auth/keamanan')
  async security(@Req() request: Request) {
    const who = await signedIn(request)
    await read((s) => access.owner(s, who).id)
    const [x] = await query<Row[]>(
      `SELECT password_hash IS NOT NULL sandi,password_set_at,(SELECT COUNT(*) FROM login_identities WHERE account_id=a.id) taut
       FROM accounts a WHERE id=?`,
      [who.id + 1],
    )
    return { sandi: Boolean(x?.sandi), diganti: x?.password_set_at ?? null, google: Number(x?.taut) > 0 }
  }

  /* Data dan perintah */
  @Post('data')
  @HttpCode(200)
  async data(@Req() request: Request, @Res() response: Response) {
    send(response, await data.load(await signedIn(request), data.marks(body(request).tanda)))
  }
  @Post('perintah')
  @HttpCode(200)
  async command(@Req() request: Request, @Res() response: Response) {
    const d = body(request)
    send(response, await data.run(await signedIn(request), text(d, 'nama', 60), d.isi, d.kunci, data.marks(d.tanda)))
  }
  @Post('berkas')
  async upload(@Req() request: Request) {
    return { berkas: await files.upload(request) }
  }
  @Get('berkas/:name')
  async download(@Req() request: Request, @Res() response: Response, @Param('name') name: string) {
    await files.download(request, response, name)
  }
  @Get('renungan')
  async reflections(@Res({ passthrough: true }) response: Response) {
    response.setHeader('Cache-Control', 'public, max-age=60')
    return reflections()
  }
  @Get('renungan/semua')
  async reviewList(@Req() request: Request) {
    return reviewList(await signedIn(request))
  }
  @Post('renungan/semua')
  @HttpCode(200)
  async review(@Req() request: Request) {
    const d = body(request)
    ensure(Number.isSafeInteger(d.id) && typeof d.tampil === 'boolean', 'Kutipan tidak ditemukan.')
    await review(await signedIn(request), d.id as number, d.tampil)
    return { ok: true }
  }

  /* Segel */
  @Post('segel')
  @HttpCode(200)
  async seal(@Req() request: Request) {
    const d = body(request)
    ensure(Number.isSafeInteger(d.order) && (d.kind === 'invoice' || d.kind === 'receipt'), 'Dokumen tidak tersedia.')
    return seals.issueSeal(await signedIn(request), d.order as number, d.kind as 'invoice' | 'receipt')
  }
  @Post('segel/periksa')
  @HttpCode(200)
  async verify(@Req() request: Request, @Res() response: Response) {
    const d = body(request),
      who = await signedIn(request)
    await limit('segel/' + who.id, 120, 600)
    send(response, encode(await seals.verifySeal(who, text(d, 'token', 1200), d.rusak === true)))
  }
  @Get('segel/kunci')
  async keys(@Req() request: Request) {
    return seals.trust(await signedIn(request))
  }
  @Post('segel/kunci')
  @HttpCode(200)
  async manage(@Req() request: Request) {
    const d = body(request)
    ensure(Number.isSafeInteger(d.kid) && (d.aksi === 'rotate' || d.aksi === 'revoke'), 'Kunci tidak tersedia.')
    return seals.manageTrust(await signedIn(request), d.kid as number, d.aksi as 'rotate' | 'revoke')
  }
  @Post('segel/gambar')
  @HttpCode(200)
  async picture(@Req() request: Request) {
    const d = body(request),
      who = await signedIn(request)
    if (d.tanda === undefined) return seals.signPicture(who, text(d, 'dokumen', 64), text(d, 'sidik', 64))
    return { sah: await seals.checkPicture(who, Number(d.kid), text(d, 'tanda', 100), text(d, 'sidik', 64)) }
  }

  /* Sekali sehari */
  @Get('cron')
  async cron(@Req() request: Request) {
    const secret = process.env.CRON_SECRET
    if (!secret || request.headers.authorization !== 'Bearer ' + secret) throw problem(404, 'Tidak ditemukan.')
    await read(() => undefined)
    const surat = await deliver(100)
    for (const sql of [
      'DELETE FROM rate_limits WHERE resets_at<CURRENT_TIMESTAMP(3)',
      'DELETE FROM request_keys WHERE expires_at<CURRENT_TIMESTAMP(3)',
      'DELETE FROM sessions WHERE expires_at<CURRENT_TIMESTAMP(3)-INTERVAL 30 DAY',
      'DELETE FROM entities WHERE data IS NULL AND rev+100000<(SELECT rev FROM clock)',
    ])
      await query(sql)
    return { surat }
  }
}
