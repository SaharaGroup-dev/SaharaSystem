import { createSea, scents, tones, type Scent } from './sea'

const calm = 'cubic-bezier(.16,.8,.24,1)'
const slide = 8000

/** Gerak halaman utama: laut, botol mengapung, kain SEVRA, parallax, dan teks yang masuk. */
export function installStage(root: HTMLElement, photos: Record<Scent, string>, next: (step: 1 | -1) => void) {
  const find = <T extends Element>(selector: string) => root.querySelector<T>(selector)!
  const every = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector))
  const hero = find<HTMLElement>('[data-hero]'),
    stage = find<HTMLElement>('[data-stage]'),
    canvas = find<HTMLCanvasElement>('[data-sea]'),
    veil = find<HTMLCanvasElement>('[data-veil]')
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const listeners = new AbortController(),
    options = { signal: listeners.signal }
  let still = media.matches,
    seen = true,
    veilSeen = false,
    current: Scent = 'MATARA',
    previous: Scent = 'MATARA',
    mix = 1,
    chosen = false,
    loop = 0,
    scrolling = 0,
    turn = 0,
    moved = -1000,
    skip = 0
  const tone = structuredClone(tones.MATARA)
  const start = performance.now()
  let mouse: [number, number] = [0, 0],
    aim: [number, number] = [0, 0]
  const sea = createSea(canvas, photos, () => {
    find<HTMLElement>('[data-mirror]').style.display = 'none'
    kick()
  })

  // Digambar kecil lalu diregangkan, jadi lipatannya tetap lembut.
  function drawVeil(t: number) {
    const c = veil.getContext('2d')
    if (!c) return
    const strand = (u: number) => {
      const wave = (phase: number, size: number) => Math.sin(t * 0.42 + u * 1.15 + phase) * size
      return [
        330 + u * 22 + wave(0, 6),
        300 + u * 44 + wave(1.1, 34),
        60 + u * 112 + wave(2.3, 62),
        -120 + u * 178 + wave(3.4, 84),
      ] as const
    }
    c.setTransform(0.025, 0, 0, 0.0256, 0, 0)
    c.clearRect(0, 0, 1440, 860)
    for (let i = 0; i < 9; i++) {
      const a = strand(i),
        b = strand(i + 1)
      c.beginPath()
      c.moveTo(a[0], -20)
      c.bezierCurveTo(a[1], 240, a[2], 520, a[3], 900)
      c.lineTo(b[3], 900)
      c.bezierCurveTo(b[2], 520, b[1], 240, b[0], -20)
      c.closePath()
      c.fillStyle = i % 2 ? 'rgba(201,143,146,.12)' : 'rgba(255,251,248,.4)'
      c.fill()
    }
  }
  function drawSea(t: number) {
    const bob = still ? 0 : Math.sin(t * 0.9) * 7 + Math.sin(t * 0.53) * 4,
      tilt = still ? 0 : Math.sin(t * 0.6) * 1.1
    mouse = [mouse[0] + (aim[0] - mouse[0]) * 0.04, mouse[1] + (aim[1] - mouse[1]) * 0.04]
    stage.style.transform = `translate(${(mouse[0] * 16).toFixed(2)}px,${bob.toFixed(2)}px) rotate(${tilt.toFixed(3)}deg)`
    const target = tones[current]
    for (const part of ['top', 'low', 'sun', 'deep'] as const)
      target[part].forEach((v, i) => {
        tone[part][i]! += (v - tone[part][i]!) * (still ? 1 : 0.035)
      })
    mix = still ? 1 : Math.min(1, mix + 0.018)
    const { offsetWidth: width, offsetHeight: height, offsetTop: top } = stage
    sea?.draw({
      time: t,
      tone,
      from: previous,
      to: current,
      mix,
      mouse,
      bottle: { width, height, bottom: top + height * 0.957 + bob },
    })
  }
  function frame(now: number) {
    const t = still ? 6 : (now - start) / 1000 + 6
    // Laut digambar lebih jarang selama halaman bergerak, supaya gulirnya tetap lancar.
    if (seen && (now - moved > 160 || ++skip % 3 === 0)) drawSea(t)
    if (veilSeen) drawVeil(t)
    if (!still && (seen || veilSeen)) loop = requestAnimationFrame(frame)
  }
  function kick() {
    cancelAnimationFrame(loop)
    loop = requestAnimationFrame(frame)
  }
  function parallax() {
    const view = window.innerHeight
    if (root.scrollHeight < view * 1.6) return
    for (const el of every('[data-par]')) {
      const box = el.getBoundingClientRect()
      if (box.bottom < -200 || box.top > view + 200) continue
      const offset = (box.top + box.height / 2 - view / 2) / view
      el.style.translate = still ? '' : `0 ${(-offset * Number(el.dataset.par)).toFixed(1)}px`
    }
  }
  function autoplay() {
    window.clearInterval(turn)
    if (still || chosen) return
    turn = window.setInterval(() => {
      if (!document.hidden && seen) next(1)
    }, slide)
  }

  const reveal = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue
        reveal.unobserve(target)
        if (still) continue
        if (target.hasAttribute('data-words'))
          target.querySelectorAll('span').forEach((word, i) => {
            word.style.display = 'inline-block'
            word.animate(
              [
                { opacity: 0, transform: 'translateY(.5em) rotate(3deg)', filter: 'blur(12px)' },
                { opacity: 1, transform: 'none', filter: 'none' },
              ],
              { duration: 1500, delay: i * 170, easing: calm, fill: 'backwards' },
            )
          })
        else
          target.animate(
            [
              { opacity: 0, transform: 'translateY(38px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 1200, easing: calm },
          )
      }
    },
    { threshold: 0.12 },
  )
  for (const el of every('[data-in],[data-words]')) reveal.observe(el)
  if (!still)
    every('[data-title] span').forEach((word, i) =>
      word.animate(
        [
          { opacity: 0, transform: `translateX(${i ? -50 : 50}px)`, filter: 'blur(14px)' },
          { opacity: 1, transform: 'none', filter: 'none' },
        ],
        { duration: 1900, delay: 150, easing: calm, fill: 'backwards' },
      ),
    )
  const sight = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries)
      if (target === canvas) seen = isIntersecting
      else veilSeen = isIntersecting
    kick()
  })
  sight.observe(canvas)
  sight.observe(veil)

  let grabbed: { x: number; y: number } | undefined
  hero.addEventListener(
    'pointermove',
    (e) => {
      aim = [e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5]
    },
    options,
  )
  stage.addEventListener('pointerdown', (e) => (grabbed = { x: e.clientX, y: e.clientY }), options)
  window.addEventListener(
    'pointerup',
    (e) => {
      if (grabbed === undefined) return
      const moved = e.clientX - grabbed.x,
        down = e.clientY - grabbed.y
      grabbed = undefined
      if (Math.abs(moved) <= 40 || Math.abs(moved) < Math.abs(down)) return
      hold()
      next(moved < 0 ? 1 : -1)
    },
    options,
  )
  window.addEventListener('pointercancel', () => (grabbed = undefined), options)
  window.addEventListener('resize', kick, options)
  window.addEventListener(
    'scroll',
    () => {
      moved = performance.now()
      scrolling ||= requestAnimationFrame(() => {
        scrolling = 0
        parallax()
      })
    },
    { ...options, passive: true },
  )
  media.addEventListener(
    'change',
    () => {
      still = media.matches
      autoplay()
      kick()
      parallax()
    },
    options,
  )
  /** Pergantian otomatis berhenti begitu pengunjung memilih sendiri. */
  function hold() {
    chosen = true
    window.clearInterval(turn)
  }
  drawVeil(0)
  autoplay()
  kick()
  return {
    hold,
    show(name: Scent) {
      if (name === current) return
      previous = current
      current = name
      mix = 0
      kick()
    },
    remove() {
      listeners.abort()
      reveal.disconnect()
      sight.disconnect()
      window.clearInterval(turn)
      cancelAnimationFrame(loop)
      cancelAnimationFrame(scrolling)
      sea?.close()
    },
  }
}
export const neighbour = (name: Scent, step: 1 | -1) =>
  scents[(scents.indexOf(name) + step + scents.length) % scents.length]!
