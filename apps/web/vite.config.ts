import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'ara-alamat',
      transformIndexHtml: (html) => {
        // Pratinjau tautan butuh alamat lengkap. Situs uji tidak boleh masuk mesin pencari.
        const site =
            process.env.PUBLIC_ORIGIN ||
            (process.env.VERCEL_PROJECT_PRODUCTION_URL && 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
            '',
          page = html.replace('content="/aset/', `content="${site.replace(/\/$/, '')}/aset/`)
        return process.env.APP_ENV === 'produksi'
          ? page
          : page.replace('<meta name="referrer"', '<meta name="robots" content="noindex, nofollow" />\n    <meta name="referrer"')
      },
    },
    {
      name: 'ara-offline',
      apply: 'build',
      generateBundle(_, bundle) {
        const files = Object.keys(bundle)
          .filter((p) => p.startsWith('assets/'))
          .map((p) => '/' + p)
        const version =
          files.find(
            (p) => p.endsWith('.js') && bundle[p.slice(1)]?.type === 'chunk' && p.includes('/index-'),
          ) ?? Date.now()
        this.emitFile({
          type: 'asset',
          fileName: 'offline.js',
          source: `
 const cacheName='ara-web-'+${JSON.stringify(version)}
 const files=${JSON.stringify(files)}
 self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(['/index.html',...files]))))
 self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key!==cacheName)await caches.delete(key)
 await self.clients.claim()
 })()))
 self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(url.origin!==location.origin||event.request.method!=='GET')return
 if(event.request.mode==='navigate'&&(url.pathname==='/app'||url.pathname.startsWith('/app/')||['/','/keranjang','/login','/signup','/forgot','/daftar-mitra','/privasi','/syarat'].includes(url.pathname))){
 event.respondWith(fetch(event.request).catch(async()=> (await caches.open(cacheName)).match('/index.html')))
 }else if(files.includes(url.pathname)){
 event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(url.pathname))||fetch(event.request)))
 }
 })
 `,
        })
      },
    },
  ],
  server: {
    host: '127.0.0.1',
    port: Number(process.env.WEB_PORT ?? 5173),
    strictPort: true,
    proxy: { '/api': { target: 'http://127.0.0.1:' + (process.env.API_PORT ?? 3000), changeOrigin: false } },
    fs: {
      allow: [
        fileURLToPath(new URL('.', import.meta.url)),
        fileURLToPath(new URL('../../node_modules', import.meta.url)),
      ],
      deny: [
        '**/.env*',
        '**/*.key',
        '**/*.pem',
        '**/.git/**',
        '**/.agents/**',
        '**/.ara-local/**',
        '**/FULL-RENOVASI/**',
        '**/Sahara-V11/**',
      ],
    },
  },
  preview: {
    host: '127.0.0.1',
    strictPort: true,
    proxy: { '/api': { target: 'http://127.0.0.1:' + (process.env.API_PORT ?? 3000), changeOrigin: false } },
  },
})
