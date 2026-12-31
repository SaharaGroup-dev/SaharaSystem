/**
 * Gulir web utama yang berhenti di setiap bagian.
 * Satu ayunan roda atau trackpad dan satu tekan tombol berarti satu bagian.
 * Layar sentuh memakai titik henti bawaan browser lewat kelas `ar-stops` (landing.css).
 */
export function installGlide(root: HTMLElement, media: MediaQueryList, visit: (hash: string) => void) {
  const listeners = new AbortController(),
    options = { signal: listeners.signal },
    page = document.documentElement,
    touch = matchMedia('(hover: none) and (pointer: coarse)'),
    parts = [...root.querySelectorAll<HTMLElement>(':scope > section')]
  let from = 0,
    goal = 0,
    place = 0,
    start = 0,
    span = 0,
    loop = 0,
    // Ayunan roda: waktu dan besar putaran terakhir, serta jumlah yang belum dipakai.
    beat = 0,
    force = 0,
    sum = 0
  const stop = () => {
    cancelAnimationFrame(loop)
    loop = 0
  }
  const clamp = (to: number) => Math.round(Math.max(0, Math.min(to, page.scrollHeight - window.innerHeight)))

  const isTall = (height: number) => height > window.innerHeight * 1.08

  /** Atas setiap bagian. Bagian yang lebih tinggi dari layar mendapat henti tambahan sampai ujung bawahnya. */
  function stops() {
    const view = window.innerHeight,
      list: number[] = []
    for (const part of parts) {
      const box = part.getBoundingClientRect(),
        top = window.scrollY + box.top,
        rest = box.height - view
      list.push(clamp(top))
      if (!isTall(box.height)) continue
      const steps = Math.ceil(rest / (view * 0.8))
      for (let i = 1; i <= steps; i++) list.push(clamp(top + (rest * i) / steps))
    }
    return list
  }
  function move(way: number) {
    const list = stops(),
      next = way > 0 ? list.find((y) => y > window.scrollY + 4) : list.filter((y) => y < window.scrollY - 4).pop()
    if (next !== undefined) glide(next)
  }
  function step(now: number) {
    // Posisi berubah bukan karena kita, misalnya bilah gulir ditarik.
    if (Math.abs(window.scrollY - place) > 2) return stop()
    // Waktu bingkai pertama bisa sedikit lebih awal daripada waktu klik.
    const t = Math.min(Math.max(now - start, 0) / span, 1)
    place = from + (goal - from) * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)
    window.scrollTo(0, place)
    loop = t === 1 ? 0 : requestAnimationFrame(step)
  }
  function glide(to: number) {
    stop()
    goal = clamp(to)
    if (media.matches) return window.scrollTo(0, goal)
    from = place = window.scrollY
    // Jarak jauh sedikit lebih lama, tetapi tidak pernah menunggu lama.
    span = Math.min(700 + Math.abs(goal - from) * 0.18, 1300)
    start = performance.now()
    loop = requestAnimationFrame(step)
  }

  root.addEventListener(
    'wheel',
    (e) => {
      if (media.matches || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      e.preventDefault()
      const delta = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1),
        size = Math.abs(delta),
        pause = e.timeStamp - beat > 160
      // Sisa dorongan trackpad selalu mengecil, jadi hanya jeda, putaran tetap, atau dorongan baru yang dihitung.
      const fresh = pause || (size >= 80 && size === force) || (size >= 30 && size > force * 1.3)
      if (pause || Math.sign(sum) !== Math.sign(delta)) sum = 0
      beat = e.timeStamp
      force = size
      if (loop) {
        sum = 0
        return
      }
      if (!fresh && !sum) return
      sum += delta
      if (Math.abs(sum) < 30) return
      sum = 0
      move(delta)
    },
    { ...options, passive: false },
  )
  window.addEventListener(
    'keydown',
    (e) => {
      const target = e.target as Element,
        way = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key]
      if (
        !way ||
        media.matches ||
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        target.closest('input, select, textarea, [role="dialog"]') ||
        (e.key === ' ' && target.closest('a, button, summary'))
      )
        return stop()
      e.preventDefault()
      if (!loop) move(way)
    },
    options,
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
      // Titik henti bawaan akan melawan gerakan buatan, jadi layar sentuh memakai gerakan bawaan juga.
      if (touch.matches && !media.matches) target.scrollIntoView({ behavior: 'smooth' })
      else glide(window.scrollY + target.getBoundingClientRect().top)
    },
    options,
  )
  for (const kind of ['pointerdown', 'touchstart'] as const)
    window.addEventListener(kind, stop, { ...options, passive: true })
  const mark = () => {
      for (const part of parts) part.toggleAttribute('data-tall', isTall(part.offsetHeight))
    },
    sizes = new ResizeObserver(mark)
  for (const part of parts) sizes.observe(part)
  window.addEventListener('resize', mark, options)
  page.classList.add('ar-stops')
  return () => {
    sizes.disconnect()
    page.classList.remove('ar-stops')
    listeners.abort()
    stop()
  }
}
