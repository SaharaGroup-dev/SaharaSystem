import { createElement, useLayoutEffect, type ComponentPropsWithoutRef } from 'react'
import { useAnimate } from 'motion/react-mini'

type Tag = 'section' | 'div' | 'dl' | 'button' | 'img'
type Props<T extends Tag> = ComponentPropsWithoutRef<T> & {
  as: T
  effect?: 'hero' | 'content' | 'media'
}

// Satu efek per kelompok. Kartu di dalam koleksi ikut bergerak bersama induknya.
export function Entrance<T extends Tag>({ as, effect = 'content', ...props }: Props<T>) {
  const [scope, animate] = useAnimate<HTMLElement>()
  useLayoutEffect(() => {
    const node = scope.current!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    if (
      reduce.matches ||
      node.parentElement?.closest('[data-entrance], dialog') ||
      node.closest('[data-navigation]') ||
      node.matches(':focus-within') ||
      !window.IntersectionObserver ||
      !window.ResizeObserver
    )
      return

    // Sapaan HP berbagi grid dengan profil melalui display: contents.
    // Gerakkan judul dan tanggal bersama tanpa membuat kotak tambahan.
    const targets =
      getComputedStyle(node).display === 'contents'
        ? Array.from(node.querySelectorAll<HTMLElement>(':scope > *'))
        : [node]
    const anchor = targets[0]
    if (!anchor) return
    let view: IntersectionObserver | undefined
    let animation: ReturnType<typeof animate> | undefined
    let threshold: number | undefined
    let finished = false
    const size = new ResizeObserver(measure)

    function disconnect() {
      view?.disconnect()
      size.disconnect()
      window.removeEventListener('resize', measure)
    }
    function focus() {
      // Saat ditekan, posisi target harus tetap sama sampai pointer dilepas.
      if (!node.matches(':active, :has(:active)')) finish()
    }
    function finish() {
      if (finished) return
      finished = true
      disconnect()
      reduce.removeEventListener('change', finish)
      window.removeEventListener('beforeprint', finish)
      node.removeEventListener('focusin', focus)
      node.removeAttribute('data-waiting')
      if (animation) {
        animation.cancel()
        for (const element of targets) {
          element.style.removeProperty('opacity')
          element.style.removeProperty('transform')
        }
      }
    }
    function play() {
      if (finished || animation) return
      disconnect()
      node.removeAttribute('data-waiting')
      const phone = node.closest('.handset') || matchMedia('(max-width: 899px)').matches
      const start = effect === 'media' ? 'scale(0.98)' : phone ? 'translateY(8px)' : 'translateY(12px)'
      animation = animate(
        targets,
        { opacity: [0, 1], transform: [start, 'none'] },
        {
          duration: effect === 'hero' ? 0.8 : 1,
          delay: effect === 'hero' ? 0 : 0.1,
          ease: [0.22, 1, 0.36, 1],
        },
      )
      void animation.then(finish)
    }
    function measure() {
      if (finished || animation) return
      const { height, width } = anchor!.getBoundingClientRect()
      if (!height || !width) {
        view?.disconnect()
        node.removeAttribute('data-waiting')
        threshold = undefined
        return
      }
      if (effect === 'hero') return play()
      const amount = height > window.innerHeight ? 0 : 0.15
      if (threshold === amount) return
      node.setAttribute('data-waiting', '')
      threshold = amount
      view?.disconnect()
      view = new IntersectionObserver(
        ([entry], observer) => {
          if (observer !== view || !entry?.isIntersecting || !node.offsetHeight) return
          if (entry.intersectionRatio >= amount) play()
        },
        { threshold: amount },
      )
      view.observe(node)
    }

    node.addEventListener('focusin', focus)
    window.addEventListener('beforeprint', finish)
    reduce.addEventListener('change', finish)
    window.addEventListener('resize', measure)
    size.observe(anchor)
    measure()
    return finish
  }, [animate, effect, scope])
  return createElement(as, { ...props, ref: scope, 'data-entrance': effect })
}
