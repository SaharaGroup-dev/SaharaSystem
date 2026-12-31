import { createHash, createPublicKey, verify, type JsonWebKey } from 'node:crypto'
import type { Request, Response } from 'express'
import { register } from '@ara/core/access'
import { blocked, takeLink, type Account } from '@ara/core/domain'
import { address, cookie, cookieOptions, owner, session, startSession } from './access'
import { origin, secure } from './config'
import { open, seal, token } from './crypto'
import { query, type Row } from './db'
import { limit } from './limits'
import { change, read } from './store'

/** Hanya untuk pelanggan. Uji mengganti alamat ini dengan penyedia tiruan di komputer sendiri. */
export const provider = {
  authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
  token: 'https://oauth2.googleapis.com/token',
  keys: 'https://www.googleapis.com/oauth2/v3/certs',
  issuers: ['https://accounts.google.com', 'accounts.google.com'],
}
export const googleReady = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
const jar = () => (secure() ? '__Host-ara-google' : 'ara-google')
const callback = () => origin() + '/api/v1/auth/google/kembali'
type Trip = { state: string; nonce: string; verifier: string; next: string; bind: boolean; until: number }
/** Hanya alamat di situs ini sendiri. */
export const inside = (path: unknown) =>
  typeof path === 'string' && /^\/(?![/\\])[\w\-./?=&%]{0,200}$/.test(path) ? path : '/app'

export async function begin(request: Request, response: Response, next: unknown, bind: boolean) {
  await limit('google-ip/' + address(request), 30, 600)
  const trip: Trip = {
    state: token(), nonce: token(), verifier: token(), next: inside(next), bind, until: Date.now() + 600_000,
  }
  response.cookie(jar(), seal(JSON.stringify(trip), 'google'), { ...cookieOptions(), maxAge: 600_000 })
  const url = new URL(provider.authorize)
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: callback(),
    response_type: 'code',
    scope: 'openid email profile',
    state: trip.state,
    nonce: trip.nonce,
    code_challenge: createHash('sha256').update(trip.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString()
  response.redirect(302, url.toString())
}

type Claims = { iss: string; aud: string; sub: string; exp: number; nonce: string; email: string; email_verified: boolean; name?: string }
async function claims(code: string, trip: Trip): Promise<Claims> {
  const answer = await fetch(provider.token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: callback(),
      grant_type: 'authorization_code',
      code_verifier: trip.verifier,
    }),
    signal: AbortSignal.timeout(8000),
  })
  if (!answer.ok) throw new Error('Google menolak kode masuk.')
  const { id_token: idToken } = (await answer.json()) as { id_token: string }
  const [head = '', body = '', signature = ''] = idToken.split('.')
  const header = JSON.parse(Buffer.from(head, 'base64url').toString()) as { alg: string; kid: string }
  const { keys } = (await (await fetch(provider.keys, { signal: AbortSignal.timeout(8000) })).json()) as {
    keys: (JsonWebKey & { kid: string })[]
  }
  const jwk = keys.find((k) => k.kid === header.kid)
  if (header.alg !== 'RS256' || !jwk) throw new Error('Kunci Google tidak dikenal.')
  const valid = verify(
    'RSA-SHA256', Buffer.from(head + '.' + body), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(signature, 'base64url'),
  )
  const data = JSON.parse(Buffer.from(body, 'base64url').toString()) as Claims
  if (
    !valid ||
    !provider.issuers.includes(data.iss) ||
    data.aud !== process.env.GOOGLE_CLIENT_ID ||
    data.exp * 1000 < Date.now() ||
    data.nonce !== trip.nonce ||
    !data.sub ||
    !data.email ||
    data.email_verified !== true
  )
    throw new Error('Bukti dari Google tidak sah.')
  return data
}

const row = (n: number) => n + 1
const back = (response: Response, reason: string) => response.redirect(302, '/login?google=' + reason)
export async function finish(request: Request, response: Response) {
  const raw = cookie(request, jar())
  response.clearCookie(jar(), cookieOptions())
  let trip: Trip, who: Claims
  try {
    trip = JSON.parse(open(raw ?? '', 'google')) as Trip
    const { state, code } = request.query
    if (trip.until < Date.now() || typeof code !== 'string' || state !== trip.state) throw new Error('state')
    who = await claims(code, trip)
  } catch {
    return back(response, 'gagal')
  }
  const email = who.email.trim().toLowerCase()
  const [linked] = await query<Row[]>(`SELECT account_id FROM login_identities WHERE provider='GOOGLE' AND subject=?`, [who.sub])
  const usable = (x: Account | undefined) =>
    x?.role === 6 && x.active && !x.archived && !x.pendingRecovery && !blocked(x, 'login')
  const bindTo = async (id: number) =>
    query(`INSERT INTO login_identities(account_id,provider,subject,verified_at) VALUES(?,'GOOGLE',?,CURRENT_TIMESTAMP(3))`, [row(id), who.sub])

  if (trip.bind) {
    // Menautkan dari halaman Keamanan. Sesi yang masih berlaku membuktikan pemilik akunnya.
    const now = await session(request)
    const id = await read((s) => {
      try {
        const x = owner(s, now)
        return usable(x) ? x.id : undefined
      } catch {
        return undefined
      }
    })
    if (id === undefined || linked) return back(response, 'gagal')
    try {
      await bindTo(id)
    } catch {
      return back(response, 'gagal')
    }
    return response.redirect(302, '/app/security?google=tertaut')
  }

  const known = await read((s) => {
    const x = linked ? s.accounts[Number(linked.account_id) - 1] : s.accounts.find((y) => y.email.toLowerCase() === email)
    return x && { id: x.id, epoch: x.epoch, role: x.role, usable: usable(x) }
  })
  if (known && known.role !== 6) return back(response, 'mitra')
  if (known && !known.usable) return back(response, 'nonaktif')
  if (known && linked) {
    await startSession(response, known)
    return response.redirect(302, trip.next)
  }
  if (known) {
    const [account] = await query<Row[]>('SELECT password_hash FROM accounts WHERE id=?', [row(known.id)])
    // Akun yang sudah bersandi harus masuk dulu, supaya tidak ada yang mengambil alih lewat email.
    if (account?.password_hash) return back(response, 'tautkan')
  }
  const x = await change((s) => {
    let y = known ? s.accounts[known.id] : undefined
    if (y?.link) takeLink(y, y.link.id)
    if (y) y.verified = true
    y ??= register(s, { name: who.name?.trim().slice(0, 120) || email.split('@')[0]!, email, phone: '' }, true)
    if (!y || y.role !== 6) return
    return { id: y.id, epoch: y.epoch, role: y.role }
  })
  if (!x) return back(response, 'gagal')
  await bindTo(x.id)
  await startSession(response, x)
  return response.redirect(302, trip.next)
}
