// Buka semua halaman semua peran, terang dan gelap.
//   node tests/audit/halaman.mjs <hp|pc> [port] [peran,peran|semua] [contoh|kosong|besar]
import { enter, guestPages, launch, listen, names, pagesOf, pool, report, serve } from './bantu.mjs'

const [size = 'hp', port = size === 'hp' ? 5141 : 5142, only, state = 'contoh'] = process.argv.slice(2)
const found = []
/** Dijalankan di dalam halaman. */
function check([size, first]) {
  const vis = (e) => {
    const r = e.getBoundingClientRect()
    return r.width > 1 && r.height > 1 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })
  }
  const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const rgb = (c) => {
    paint.clearRect(0, 0, 1, 1)
    paint.fillStyle = c
    paint.fillRect(0, 0, 1, 1)
    const d = paint.getImageData(0, 0, 1, 1).data
    return [d[0], d[1], d[2], d[3] / 255]
  }
  const light = ([r, g, b]) => {
    const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  const mix = (t, u) => [0, 1, 2].map((i) => t[i] * t[3] + u[i] * (1 - t[3])).concat(1)
  const ratio = (x, y) => (Math.max(light(x), light(y)) + 0.05) / (Math.min(light(x), light(y)) + 0.05)
  /** Warna di belakang elemen. Kosong bila ada gambar, karena tidak bisa dihitung dari gaya. */
  const behind = (e) => {
    const layers = []
    for (let n = e; n; n = n.parentElement) {
      const s = getComputedStyle(n)
      if (s.backgroundImage !== 'none') return null
      const c = rgb(s.backgroundColor)
      if (c[3] > 0) layers.push(c)
      if (c[3] >= 0.999) break
    }
    return layers.reverse().reduce((r, c) => mix(c, r), [255, 255, 255, 1])
  }
  const out = [],
    note = (kind, text) => out.push([kind, String(text).slice(0, 160)]),
    tag = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '')
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) {
    const text = walk.currentNode.textContent.trim(),
      e = walk.currentNode.parentElement
    if (!text || !e || !vis(e) || e.closest('script,style,.sr-only')) continue
    if (/\b(undefined|NaN|\[object \w+\]|Invalid Date|null)\b/.test(text)) note('teks rusak', text)
    const s = getComputedStyle(e),
      px = parseFloat(s.fontSize)
    if (px < 12 && !e.closest('.paper')) note('teks kecil', px + 'px ' + tag(e))
    if (e.closest('[disabled],[aria-disabled=true],[aria-hidden=true]')) continue
    const u = behind(e)
    if (!u) continue
    const r = ratio(mix(rgb(s.color), u), u)
    if (r < (px >= 24 || (px >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5)) note('kontras teks', r.toFixed(2) + ' ' + tag(e) + ' "' + text.slice(0, 30) + '"')
  }
  for (const e of document.querySelectorAll('input:not([type=checkbox],[type=radio],[type=file],[type=hidden],[type=range]),select,textarea')) {
    const u = vis(e) && e.parentElement && behind(e.parentElement)
    if (!u) continue
    const s = getComputedStyle(e),
      inner = behind(e) ?? u,
      edge = parseFloat(s.borderTopWidth) > 0 ? ratio(mix(rgb(s.borderTopColor), u), u) : 1
    if (Math.max(edge, ratio(inner, u)) < 3) note('garis isian', edge.toFixed(2) + ' ' + (e.name || e.placeholder || tag(e)))
  }
  if (!first) return out
  if (document.documentElement.scrollWidth > innerWidth + 1) note('gulir samping', '+' + (document.documentElement.scrollWidth - innerWidth))
  for (const e of document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=switch]')) {
    if (!vis(e) || e.closest('.skip,.sr-only,svg')) continue
    const name = e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') && 'x') || e.labels?.[0]?.textContent || e.textContent || e.title || [...e.querySelectorAll('img')].map((i) => i.alt).join('')
    if (!name?.trim()) note('tanpa nama', e.outerHTML.slice(0, 110))
    if (size !== 'hp') continue
    // Kotak centang dan pilihan dinilai dari labelnya. Tautan di tengah kalimat dikecualikan WCAG 2.5.8.
    const box = (e.matches('[type=checkbox],[type=radio],[type=file]') ? (e.closest('label') ?? e.labels?.[0] ?? e) : e).getBoundingClientRect()
    if (getComputedStyle(e).display === 'inline' && e.closest('p')) continue
    if (box.height < 43.5 || box.width < 43.5) note('target kecil', Math.round(box.width) + 'x' + Math.round(box.height) + ' ' + tag(e) + ' "' + name.trim().slice(0, 24) + '"')
  }
  const ids = {}
  for (const e of document.querySelectorAll('[id]')) ids[e.id] = (ids[e.id] ?? 0) + 1
  for (const [id, n] of Object.entries(ids)) if (n > 1) note('id ganda', id)
  const heads = [...document.querySelectorAll('h1,h2,h3,h4,h5')].filter(vis).map((e) => +e.tagName[1])
  if (heads.filter((x) => x === 1).length !== 1) note('judul utama', heads.filter((x) => x === 1).length + ' h1')
  if (heads.some((x, i) => i && x - heads[i - 1] > 1)) note('lompat judul', heads.join(''))
  for (const i of document.images) {
    if (!i.hasAttribute('alt')) note('gambar tanpa alt', i.src)
    if (i.complete && !i.naturalWidth && vis(i)) note('gambar rusak', new URL(i.src).pathname.replace(/[a-f0-9]{32}/, '…'))
  }
  if (document.querySelector('.part-state')) note('gagal tampil', document.querySelector('.part-state').textContent)
  const main = document.querySelector('main')
  if (main && main.innerText.trim().length < 15) note('layar kosong', main.innerText.trim())
  return out
}

const site = await serve(Number(port), state),
  browser = await launch()
let screens = 0
try {
  const jobs = []
  const roles = only && only !== 'semua' ? only.split(',').map(Number) : [-1, 0, 1, 2, 3, 4, 5, 6]
  for (const who of roles) {
    const pages = who < 0 ? guestPages : pagesOf(who, state).map((p) => '/app/' + p)
    for (let i = 0; i < pages.length; i += 12) jobs.push({ who, pages: pages.slice(i, i + 12) })
  }
  await pool(jobs, 3, async ({ who, pages }) => {
    const context = await enter(browser, site, who, size),
      page = await context.newPage()
    let where = ''
    listen(page, (kind, text) => {
      // Tamu memang ditanya sesinya sekali, dan alamat yang tidak ada memang 404.
      if (who < 0 && text === '401 POST /api/v1/data') return
      found.push({ kind, text, where })
    })
    for (const path of pages) {
      where = (who < 0 ? 'Tamu' : names[who]) + ' ' + path
      try {
        await page.goto(site.url + path, { timeout: 20_000 })
        await page.waitForFunction(() => document.querySelector('h1') && !document.querySelector('.skeleton,[aria-busy=true]'), null, { timeout: 10_000 })
        await page.waitForTimeout(250)
        for (const night of [false, true]) {
          if (night && who < 0) break
          await page.evaluate((x) => document.body.classList.toggle('night', x), night || who < 0)
          if (night) await page.waitForTimeout(60)
          for (const [kind, text] of await page.evaluate(check, [size, !night])) found.push({ kind, text, where: where + (night ? ' gelap' : '') })
          screens++
        }
      } catch (e) {
        found.push({ kind: 'tidak terbuka', text: e.message.split('\n')[0].slice(0, 160), where })
      }
    }
    await context.close()
  })
} finally {
  await browser.close()
  site.stop()
}
const total = report(found)
console.log(`${size} ${state}: ${screens} layar, ${total} jenis temuan`)
if (/Galat server/.test(site.errors())) console.log(site.errors())
process.exitCode = total ? 1 : 0
