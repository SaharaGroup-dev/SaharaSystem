/**
 * Gulir halus khusus web utama: roda mouse dan tautan bagian.
 * Layar sentuh, papan ketik, dan bilah gulir tetap memakai gulir bawaan browser.
 */
export function installGlide(root: HTMLElement, media: MediaQueryList, visit: (hash: string) => void) {
  const listeners = new AbortController(),
    options = { signal: listeners.signal }
  let goal = 0,
    place = 0,
    last = 0,
    ease = 0,
    loop = 0
  const stop = () => {
    cancelAnimationFrame(loop)
    loop = 0
  }
  function step(now: number) {
    // Posisi berubah bukan karena kita, misalnya bilah gulir ditarik.
    if (Math.abs(window.scrollY - place) > 2) return stop()
    // Waktu bingkai pertama bisa sedikit lebih awal daripada waktu klik.
    place += (goal - place) * (1 - Math.exp(-Math.min(Math.max(now - last, 0), 50) / ease))
    last = now
    if (Math.abs(goal - place) < 0.5) place = goal
    window.scrollTo(0, place)
    loop = place === goal ? 0 : requestAnimationFrame(step)
  }
  function glide(to: number, slow: number) {
    goal = Math.max(0, Math.min(to, document.documentElement.scrollHeight - window.innerHeight))
    ease = slow
    if (media.matches) {
      stop()
      window.scrollTo(0, goal)
      return
    }
    if (loop) return
    place = window.scrollY
    last = performance.now()
    loop = requestAnimationFrame(step)
  }
  root.addEventListener(
    'wheel',
    (e) => {
      if (media.matches || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      e.preventDefault()
      const size = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1
      glide((loop ? goal : window.scrollY) + e.deltaY * size, 110)
    },
    { ...options, passive: false },
  )
  root.addEventListener(
    'click',
    (e) => {
      const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      const target = document.getElementById(link.hash.slice(1))
      if (!target) return
      e.preventDefault()
      visit(link.hash)
      // Papan ketik melanjutkan dari bagian yang dituju, sama seperti tautan biasa.
      target.tabIndex = -1
      target.focus({ preventScroll: true })
      glide(window.scrollY + target.getBoundingClientRect().top, 240)
    },
    options,
  )
  for (const kind of ['keydown', 'pointerdown', 'touchstart'] as const)
    window.addEventListener(kind, stop, { ...options, passive: true })
  return () => {
    listeners.abort()
    stop()
  }
}
