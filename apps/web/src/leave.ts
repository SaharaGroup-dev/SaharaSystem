/** Lembar yang sedang menghilang. Hanya gambar, tidak bisa disentuh atau dibaca pembaca layar. */
export function clearLeaving() {
  document.querySelectorAll('.leaving').forEach((node) => node.remove())
}
/**
 * React melepas dialog seketika, jadi lembar hilang tersentak. Salinannya memudar di tempat yang sama
 * sementara halaman di belakang sudah bisa dipakai. Panggil sebelum `close()`.
 */
export function leave(dialog: HTMLDialogElement) {
  if (!dialog.open || !dialog.showPopover || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const box = dialog.getBoundingClientRect()
  if (!box.width || !dialog.parentElement) return
  const ghost = dialog.cloneNode(true) as HTMLDialogElement
  const before = [dialog, ...dialog.querySelectorAll<HTMLElement>('*')]
  const after = [ghost, ...ghost.querySelectorAll<HTMLElement>('*')]
  after.forEach((node, i) => {
    const from = before[i]!
    for (const name of ['id', 'name', 'autofocus', 'aria-labelledby']) node.removeAttribute(name)
    if (from instanceof HTMLInputElement && node instanceof HTMLInputElement) {
      if (from.type !== 'file') node.value = from.value
      node.checked = from.checked
    }
    if (from instanceof HTMLTextAreaElement && node instanceof HTMLTextAreaElement) node.value = from.value
    if (from instanceof HTMLSelectElement && node instanceof HTMLSelectElement)
      node.selectedIndex = from.selectedIndex
  })
  ghost.removeAttribute('open')
  ghost.setAttribute('popover', 'manual')
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  ghost.classList.add('leaving')
  Object.assign(ghost.style, {
    left: box.left + 'px',
    top: box.top + 'px',
    width: box.width + 'px',
    height: box.height + 'px',
  })
  dialog.parentElement.append(ghost)
  ghost.showPopover()
  after.forEach((node, i) => {
    if (before[i]!.scrollTop) node.scrollTop = before[i]!.scrollTop
  })
  window.setTimeout(() => ghost.remove(), 190)
}
