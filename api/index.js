// Pintu masuk API di Vercel. Halaman web dikirim langsung oleh Vercel, bukan oleh berkas ini.
const { createApp } = require('../apps/api/dist/app.js')

let ready
const start = async () => {
  const app = await createApp()
  await app.init()
  return app.getHttpAdapter().getInstance()
}
module.exports = async (request, response) => {
  // Bila gagal menyala, permintaan berikutnya mencoba lagi.
  ready ??= start().catch((error) => {
    ready = undefined
    throw error
  })
  try {
    ;(await ready)(request, response)
  } catch (error) {
    console.error('API gagal menyala:', error instanceof Error ? error.message : 'tidak diketahui')
    response.statusCode = 503
    response.setHeader('Content-Type', 'application/json; charset=utf-8')
    response.end(JSON.stringify({ pesan: 'Situs sedang disiapkan.' }))
  }
}
// Isi permintaan dibaca oleh Express sendiri, termasuk unggahan berkas.
module.exports.config = { api: { bodyParser: false } }
