// Umpan balik ketukan untuk seluruh portal. Satu pendengar di dokumen, tanpa menunda aksi tombol.
// Tampilannya ada di motion.css. Berkas ini hanya mencatat fase dan dalamnya tekanan.

const targets = 'button, summary, a[href]'
/** Tekanan tetap terlihat pada ketukan tercepat. */
const shortest = 120
/** Jari yang mulai menggulir tidak boleh menyalakan tombol yang dilewatinya. */
const settle = 70
const fade = 460

/**
 * Seberapa kecil tombol mengecil. Pergeseran tepinya dibatasi sekitar 4 px, jadi kartu lebar tidak
 * melompat, dan titik yang ditekan selalu tetap berada di dalam tombol supaya klik di pinggir tidak hilang.
 */
export function depth(width: number, height: number, x: number, y: number) {
  const reach = (point: number, size: number) => (Math.abs(point - size / 2) + 1) / (size / 2)
  const base = Math.max(0.94, 1 - 8 / Math.max(width, height))
  return Math.min(1, Math.max(base, reach(x, width), reach(y, height)))
}

export function installPress() {
  let current: { node: HTMLElement; since: number } | undefined
  let waiting: { node: HTMLElement; x: number; y: number; timer: number } | undefined
  const timers = new WeakMap<HTMLElement, number>()

  function find(target: EventTarget | null) {
    const node = target instanceof Element ? target.closest<HTMLElement>(targets) : null
    return node && !node.matches(':disabled, [aria-disabled="true"]') ? node : undefined
  }
  function clear(node: HTMLElement) {
    delete node.dataset.press
    node.style.removeProperty('--press')
  }
  function down(node: HTMLElement, clientX?: number, clientY?: number) {
    if (current) up()
    window.clearTimeout(timers.get(node))
    const box = node.getBoundingClientRect()
    const x = clientX === undefined ? box.width / 2 : clientX - box.left
    const y = clientY === undefined ? box.height / 2 : clientY - box.top
    node.style.setProperty('--press', depth(box.width, box.height, x, y).toFixed(4))
    node.dataset.press = 'down'
    current = { node, since: performance.now() }
  }
  function up() {
    if (!current) return
    const { node, since } = current
    current = undefined
    const release = () => {
      node.dataset.press = 'up'
      timers.set(node, window.setTimeout(clear, fade, node))
    }
    timers.set(node, window.setTimeout(release, Math.max(0, shortest - (performance.now() - since))))
  }
  function drop() {
    window.clearTimeout(waiting?.timer)
    waiting = undefined
  }

  const options = { capture: true, passive: true }
  document.addEventListener(
    'pointerdown',
    (event) => {
      drop()
      const node = event.button || !event.isPrimary ? undefined : find(event.target)
      if (!node) return
      const { clientX: x, clientY: y } = event
      if (event.pointerType === 'mouse') return down(node, x, y)
      const timer = window.setTimeout(() => {
        waiting = undefined
        down(node, x, y)
      }, settle)
      waiting = { node, x, y, timer }
    },
    options,
  )
  document.addEventListener(
    'pointerup',
    () => {
      if (waiting) {
        const { node, x, y } = waiting
        drop()
        down(node, x, y)
      }
      up()
    },
    options,
  )
  for (const type of ['pointercancel', 'dragstart', 'visibilitychange'])
    document.addEventListener(
      type,
      () => {
        drop()
        up()
      },
      options,
    )
  // Penunjuk yang keluar sebelum dilepas membatalkan klik, jadi tombol ikut kembali.
  document.addEventListener(
    'pointerout',
    (event) => {
      const node = current?.node
      if (node?.contains(event.target as Node) && !node.contains(event.relatedTarget as Node | null)) up()
    },
    options,
  )
  // Enter dan Spasi mendapat umpan balik yang sama dari tengah tombol.
  document.addEventListener(
    'click',
    (event) => {
      const node = event.isTrusted && event.detail === 0 ? find(event.target) : undefined
      if (!node) return
      down(node)
      up()
    },
    options,
  )
}
