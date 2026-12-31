import { createRequire } from 'node:module'
// Server kedua pada database yang sama, dijalankan oleh uji.
const app = await createRequire(import.meta.url)('../dist/app.js').createApp({ quiet: true })
await app.listen(0, '127.0.0.1')
process.send(app.getHttpServer().address().port)
