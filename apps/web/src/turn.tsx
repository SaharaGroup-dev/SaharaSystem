/** Kerangka saat data atau modul benar-benar masih dimuat. */
export function Skeleton({ cards = [3, 5] }: { cards?: number[] }) {
  return (
    <div className="skeleton-page" role="status">
      <span className="sr-only">Memuat…</span>
      {cards.map((rows) => (
        <div key={rows} className="card" aria-hidden="true">
          {Array.from({ length: rows }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      ))}
    </div>
  )
}

const hold = 200,
  fade = 180
/**
 * Pindah halaman. Kartu halaman baru langsung tampil di tempatnya, isinya berupa bilah sebentar
 * lalu memudar menjadi isi asli. Isi sudah bisa diklik sejak awal, bilahnya tidak menghalangi.
 */
export function turnPage(turn: 'page' | 'fade') {
  document.querySelector('.skeleton')?.remove()
  const page = document.querySelector('main > .page')
  if (!page || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const blocks = page.querySelectorAll<HTMLElement>(':scope > :not(header, footer)')
  if (turn === 'fade') {
    for (const block of blocks) block.animate({ opacity: [0, 1] }, { duration: 150, easing: 'ease-out' })
    return
  }
  // Halaman baru selalu dimulai dari atas, jadi cukup layar pertamanya.
  const end = innerHeight * 1.1,
    edge = document.documentElement.clientWidth,
    hidden = new Set<Element>(),
    bars: { x: number; y: number; w: number; h: number; r: string; slim: boolean }[] = []
  // Isi baris geser yang masih di luar layar dilewati. Bilahnya akan melebarkan halaman di HP.
  const visible = (box: DOMRect) =>
    box.width > 2 && box.height > 2 && box.top + scrollY < end && box.right > 0 && box.left < edge - 2
  const add = (box: DOMRect, slim: boolean, r = '6px') => {
    const h = slim ? Math.min(box.height * 0.6, 22) : box.height
    const x = box.left + scrollX,
      y = box.top + scrollY + (box.height - h) / 2,
      last = bars.at(-1)
    // Potongan teks yang bersambung di satu baris menjadi satu bilah.
    if (slim && last?.slim && Math.abs(last.y - y) < 2 && x >= last.x && x - last.x - last.w < 8) {
      last.w = Math.min(Math.max(last.w, x + box.width - last.x), edge - last.x)
      return
    }
    bars.push({ x, y, w: Math.min(box.width, edge - x), h, r, slim })
  }
  for (const block of blocks) {
    if (bars.length > 220) break
    // Baris di bawah layar pertama dilewati beserta isinya, jadi daftar panjang tidak ikut diukur.
    const walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, (node) =>
        node instanceof Element && node.getBoundingClientRect().top + scrollY >= end
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
      ),
      range = document.createRange()
    while (walk.nextNode()) {
      const text = walk.currentNode
      if (text instanceof Element) {
        if (!text.matches('img, svg')) continue
        const box = text.getBoundingClientRect()
        if (!visible(box)) continue
        hidden.add(text)
        add(box, false, getComputedStyle(text).borderRadius)
        continue
      }
      if (!text.textContent?.trim() || text.parentElement!.closest('svg, option, .sr-only')) continue
      range.selectNodeContents(text)
      const lines = [...range.getClientRects()].filter(visible)
      if (!lines.length) continue
      hidden.add(text.parentElement!)
      for (const line of lines) add(line, true)
    }
  }
  const cover = document.createElement('div')
  cover.className = 'skeleton'
  cover.setAttribute('aria-hidden', 'true')
  for (const b of bars) {
    const bar = document.createElement('i')
    bar.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;border-radius:${b.r}`
    cover.append(bar)
  }
  document.body.append(cover)
  const timing = { duration: hold + fade, easing: 'ease-out' },
    turnAt = hold / (hold + fade)
  for (const node of hidden)
    node.animate([{ opacity: 0 }, { opacity: 0, offset: turnAt }, { opacity: 1 }], timing)
  const leaving = cover.animate([{ opacity: 1 }, { opacity: 1, offset: turnAt }, { opacity: 0 }], timing)
  leaving.onfinish = leaving.oncancel = () => cover.remove()
}
export const toTop = () =>
  scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
