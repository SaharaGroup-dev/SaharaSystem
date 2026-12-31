import 'reflect-metadata'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import compression from 'compression'
import express, { type NextFunction, type Request, type Response } from 'express'
import { AppModule } from './app.module'
import { installEffects } from './server/access'
import { environment, secure } from './server/config'
import { maxUpload } from './server/files'
import { guardEnvironment } from './server/ready'

/** Aturan bisnis melempar Error biasa berisi pesan untuk pengguna. Galat program dan database tidak boleh ikut tampil. */
@Catch()
class Problems implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>()
    if (response.headersSent) return response.end()
    if (error instanceof HttpException) {
      const content = error.getResponse() as { pesan?: string; status?: string }
      return response.status(error.getStatus()).json(content.pesan || content.status ? content : { pesan: 'Tidak ditemukan.' })
    }
    const rule = error instanceof Error && error.constructor === Error && !('code' in error) && !('errno' in error)
    if (rule) return response.status(400).json({ pesan: error.message })
    const status = (error as { status?: number }).status
    if (status === 413) return response.status(413).json({ pesan: 'Berkas terlalu besar. Batasnya 4 MB.' })
    // Hanya jenis dan kode, tanpa isi permintaan atau data orang.
    console.error('Galat server:', (error as Error)?.name, (error as { code?: string })?.code ?? '', stack(error))
    return response.status(500).json({ pesan: 'Ada gangguan di server. Coba lagi sebentar.' })
  }
}
const stack = (error: unknown) =>
  String((error as Error)?.stack ?? '').split('\n').filter((x) => /^\s+at /.test(x)).slice(0, 4).join(' ').slice(0, 600)

export const policy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "frame-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')
function headers(_request: Request, response: Response, next: NextFunction) {
  response.setHeader('Content-Security-Policy', policy)
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), payment=()')
  response.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  if (secure()) response.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains')
  if (environment() === 'uji') response.setHeader('X-Robots-Tag', 'noindex, nofollow')
  next()
}
/** Permintaan yang mengubah data harus datang dari halaman situs ini sendiri. */
function sameOrigin(request: Request, response: Response, next: NextFunction) {
  response.setHeader('Cache-Control', 'no-store')
  if (['GET', 'HEAD'].includes(request.method)) return next()
  const from = URL.parse(request.headers.origin ?? '')
  if (from?.host === request.headers.host && request.headers['x-ara'] === '1') return next()
  response.status(403).json({ pesan: 'Asal permintaan tidak diizinkan.' })
}

export async function createApp(options: { builtWeb?: boolean; quiet?: boolean } = {}) {
  environment()
  installEffects()
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: options.quiet ? false : ['error', 'warn'],
    bodyParser: false,
  })
  app.disable('x-powered-by')
  app.setGlobalPrefix('api')
  app.use(headers, compression())
  app.use('/api', sameOrigin, guardEnvironment)
  app.use('/api/v1/berkas', express.raw({ type: () => true, limit: maxUpload }))
  app.use('/api', express.text({ type: 'application/json', limit: '1mb' }))
  app.useGlobalFilters(new Problems())

  if (options.builtWeb) {
    const web = resolve(__dirname, '../../web/dist'),
      index = resolve(web, 'index.html')
    if (!existsSync(index)) throw new Error('Build web belum tersedia. Jalankan pnpm build.')
    const files = express.static(web, { index: false, redirect: false })
    const isApi = (path: string) => /^\/api(?:\/|$)/i.test(path)
    app.use((request: Request, response: Response, next: NextFunction) =>
      isApi(request.path) ? next() : files(request, response, next),
    )
    app.use((request: Request, response: Response, next: NextFunction) => {
      if (!['GET', 'HEAD'].includes(request.method) || isApi(request.path) || /\.[^/]+$/.test(request.path)) return next()
      response.sendFile(index)
    })
  }
  return app
}
