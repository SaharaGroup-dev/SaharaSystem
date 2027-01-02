/**
 * Gulir halus web utama. Halaman bergerak bebas mengikuti roda, trackpad, jari, dan papan ketik, tanpa batas bagian.
 * Bila perlambatannya memang akan habis di dekat awal atau ujung sebuah bagian, titik berhentinya dibelokkan ke sana
 * selagi halaman masih bergerak. Kecepatannya selalu bersambung, jadi tidak ada gerakan kedua yang terasa menarik.
 * Halaman tidak pernah ditarik mundur, dan berhenti jauh dari bagian mana pun dibiarkan apa adanya.
 * Bila perangkat meminta gerakan dikurangi, gulirnya dikembalikan ke bawaan browser.
 */
export function installGlide(root: HTMLElement, media: MediaQueryList, visit: (hash: string) => void) {
  const listeners = new AbortController(),
    options = { signal: listeners.signal },
    page = document.documentElement,
    parts = [...root.querySelectorAll<HTMLElement>(':scope > section')],
    /** Tangan dianggap selesai setelah diam selama ini. Halaman masih bergerak, jadi beloknya tidak terlihat. */
    quiet = 120
  let goal = 0,
    place = 0,
    speed = 0,
    last = 0,
    usual = 0,
    loop = 0,
    /** Kekuatan pegas. Makin kecil makin lembut. */
    pull = 9,
    // Gerakan roda atau trackpad yang sedang berjalan.
    way = 0,
    beat = 0,
    travel = 0,
    peak = 0,
    low = 0,
    timer = 0,
    // Sedang menuju bagian. Sisa putaran yang tipis diserap sampai batas ini.
    held = false,
    extra = 0,
    slack = 0,
    drag: Drag | undefined
  const stop = () => {
    cancelAnimationFrame(loop)
    clearTimeout(timer)
    loop = speed = 0
    held = false
  }
  /** Lembar di atas halaman bergulir sendiri. */
  const above = (e: Event) => !!(e.target as Element).closest('dialog')
  const clamp = (to: number) => Math.round(Math.max(0, Math.min(to, page.scrollHeight - window.innerHeight)))

  /** Tempat berhenti yang pas: awal setiap bagian, dan ujung bagian yang lebih tinggi dari layar. */
  const stops = () =>
    parts.flatMap((part) => {
      const box = part.getBoundingClientRect(),
        top = window.scrollY + box.top,
        over = box.height - window.innerHeight
      return over > window.innerHeight * 0.15 ? [clamp(top), clamp(top + over)] : [clamp(top)]
    })
  /** Tempat pas di dekat titik berhenti `free`, hanya yang masih ada di depan. Makin pendek gerakannya, makin kecil bantuannya. */
  function near(free: number, turn: number, moved: number) {
    const view = window.innerHeight,
      from = loop ? place : window.scrollY,
      reach = Math.min(view * 0.28, view * 0.12 + moved * 0.5)
    let best: number | undefined
    for (const to of stops()) {
      const more = (to - free) * turn
      if ((to - from) * turn < 2 || more > reach || more < view * -0.2) continue
      if (best === undefined || Math.abs(to - free) < Math.abs(best - free)) best = to
    }
    return best
  }
  /** Belokkan perlambatan ke bagian terdekat. `rest` adalah sisa luncuran yang masih akan datang. */
  function settle(rest: number, notched: boolean) {
    if (held || !loop) return
    const to = near(goal + way * rest, way, travel)
    if (to === undefined) return
    held = true
    extra = 0
    slack = notched ? Math.max(window.innerHeight * 0.12, 110) : window.innerHeight * 0.12 + rest
    glide(to, 6)
  }
  // Pegas teredam: kecepatan selalu bersambung, jadi pergantian tujuan tidak pernah terasa menyentak.
  function step(now: number) {
    // Posisi berubah bukan karena kita, misalnya bilah gulir ditarik.
    if (Math.abs(window.scrollY - place) > 2) return stop()
    // Satu bingkai yang terlambat tidak membuat halaman melompat. Perangkat yang selalu lambat tetap sampai tepat waktu.
    const took = Math.max(now - last, 0),
      t = Math.min(took, Math.max(34, usual * 1.5), 200) / 1000,
      away = place - goal
    last = now
    usual = took
    // Tarikan dinaikkan bila perlu supaya tidak melewati tujuan lalu mundur.
    const force = away && speed / -away > pull ? Math.min(speed / -away, 40) : pull,
      drive = (speed + force * away) * t,
      fade = Math.exp(-force * t)
    speed = (speed - force * drive) * fade
    place = goal + (away + drive) * fade
    if (Math.abs(place - goal) < 0.4 && Math.abs(speed) < 8) {
      place = goal
      speed = 0
    }
    window.scrollTo(0, place)
    loop = place === goal ? 0 : requestAnimationFrame(step)
  }
  function glide(to: number, force: number, push = 0) {
    goal = clamp(to)
    pull = force
    if (media.matches) return window.scrollTo(0, goal)
    if (loop) return
    place = window.scrollY
    speed = push
    last = performance.now()
    loop = requestAnimationFrame(step)
  }
  /** Gerakan baru berangkat dari tujuan yang searah, atau dari tempat sekarang bila berbalik arah. */
  function begin(turn: number) {
    if (!loop || (goal - place) * turn < 0) goal = loop ? place : window.scrollY
    way = turn
    travel = peak = 0
    low = Infinity
    held = false
  }

  root.addEventListener(
    'wheel',
    (e) => {
      if (media.matches || above(e) || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      e.preventDefault()
      const delta = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1)
      if (!delta) return
      const size = Math.abs(delta),
        turn = Math.sign(delta),
        notched = e.deltaMode !== 0 || size % 100 === 0 || (e as { wheelDeltaY?: number }).wheelDeltaY! % 120 === 0,
        // Luncuran trackpad terus mengecil setelah jari lepas. Yang membesar lagi berarti sapuan baru.
        swiped = !notched && size > low * 1.8 + 6
      if (turn !== way || e.timeStamp - beat > 250 || (held && swiped)) begin(turn)
      beat = e.timeStamp
      const before = low
      peak = Math.max(peak, size)
      low = swiped ? size : Math.min(low, size)
      travel += size
      clearTimeout(timer)
      if (held) {
        extra += size
        if (extra <= slack) return
        held = false
      }
      glide(goal + delta, notched ? 9 : 18)
      // Luncuran yang mereda sudah bisa ditebak ujungnya, jadi dibelokkan sebelum habis.
      if (!notched && peak > 30 && size < peak * 0.4 && size <= before) settle(size * 10, false)
      if (!held) timer = window.setTimeout(() => settle(0, notched), quiet)
    },
    { ...options, passive: false },
  )
  window.addEventListener(
    'keydown',
    (e) => {
      const target = e.target as Element,
        view = window.innerHeight * 0.9,
        move = { ArrowDown: 90, PageDown: view, ArrowUp: -90, PageUp: -view, ' ': e.shiftKey ? -view : view }[e.key]
      if (
        !move ||
        media.matches ||
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        target.closest('input, select, textarea, dialog, [role="dialog"]') ||
        (e.key === ' ' && target.closest('a, button, summary'))
      )
        return stop()
      e.preventDefault()
      clearTimeout(timer)
      if (held || Math.sign(move) !== way || !loop) begin(Math.sign(move))
      travel += Math.abs(move)
      glide(goal + move, 9)
      if (Math.abs(move) === view) settle(0, true)
      else timer = window.setTimeout(() => settle(0, true), quiet)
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
      stop()
      glide(window.scrollY + target.getBoundingClientRect().top, 6)
    },
    options,
  )
  root.addEventListener(
    'touchstart',
    (e) => {
      const finger = e.touches[0]
      stop()
      drag =
        !above(e) &&
        e.touches.length === 1 && finger && !media.matches
          ? { x: finger.clientX, y: finger.clientY, at: window.scrollY, own: false, trail: [] }
          : undefined
    },
    { ...options, passive: true },
  )
  root.addEventListener(
    'touchmove',
    (e) => {
      const finger = e.touches[0]
      if (!drag || !finger) return
      // Cubitan untuk memperbesar tetap milik browser.
      if (e.touches.length > 1 || !e.cancelable) return void (drag = undefined)
      const across = finger.clientX - drag.x,
        down = finger.clientY - drag.y
      if (!drag.own) {
        if (Math.hypot(across, down) < 8) return
        // Geseran mendatar mengganti botol, dan tarikan di paling atas memuat ulang halaman.
        if (Math.abs(across) > Math.abs(down) || (drag.at <= 0 && down > 0)) return void (drag = undefined)
        drag.own = true
      }
      e.preventDefault()
      // Titik terakhir selalu disimpan, supaya kecepatannya tetap terbaca di HP yang lambat.
      const old = drag.trail.filter((x, i, all) => i === all.length - 1 || e.timeStamp - x.t < 100)
      drag.trail = [...old, { t: e.timeStamp, y: finger.clientY }]
      window.scrollTo(0, drag.at - down)
    },
    { ...options, passive: false },
  )
  for (const kind of ['touchend', 'touchcancel'] as const)
    root.addEventListener(
      kind,
      (e) => {
        const done = drag
        drag = undefined
        if (!done?.own) return
        const at = window.scrollY,
          a = done.trail[0],
          b = done.trail.at(-1),
          // HP yang lambat mengirim sentuhan lebih jarang, jadi batas diamnya mengikuti jarak sentuhan terakhir.
          pause = b ? Math.max(80, 2 * (b.t - (done.trail.at(-2)?.t ?? b.t))) : 0,
          // Kecepatan jari saat lepas, dalam px per detik. Jari yang diam dulu berarti ingin berhenti di situ.
          flick = a && b && b.t > a.t && e.timeStamp - b.t < pause ? ((a.y - b.y) / (b.t - a.t)) * 1000 : 0,
          push = Math.sign(flick) * Math.min(Math.abs(flick), 6000),
          turn = Math.sign(push || at - done.at)
        if (!turn) return
        const free = at + push * 0.33,
          to = near(free, turn, Math.abs(push) < 60 ? 0 : Math.abs(free - done.at)) ?? free
        if (Math.abs(to - at) < 2) return
        // Pegas disetel supaya luncurannya melambat wajar dari kecepatan jari dan habis tepat di tujuan.
        glide(to, Math.max(3, Math.min(Math.abs(push / (to - at)), 9)), push)
      },
      { ...options, passive: true },
    )
  return () => {
    listeners.abort()
    stop()
  }
}
type Drag = {
  x: number
  y: number
  /** Letak halaman saat jari menyentuh. */
  at: number
  own: boolean
  trail: { t: number; y: number }[]
}
