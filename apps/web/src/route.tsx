import { startTransition, useLayoutEffect, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Router, UNSAFE_createBrowserHistory as createBrowserHistory } from 'react-router'
import { ready } from './modules'

const inner = (path: string) => /^\/(app|dokumen)(\/|$)/.test(path)

/**
 * Pengganti BrowserRouter. Perpindahan yang menyentuh halaman luar (web utama, keranjang, masuk, daftar, dan dokumen
 * hukum) saling memudar, juga lewat tombol Kembali di browser. Halaman kerja punya geraknya sendiri di turn.tsx.
 */
export function Route({ children }: { children: ReactNode }) {
  const [history] = useState(() => createBrowserHistory({ v5Compat: true }))
  const [state, set] = useState({ action: history.action, location: history.location })
  useLayoutEffect(() => {
    let shown = history.location.pathname,
      latest = 0,
      swiped = false,
      running: ViewTransition | undefined
    // Geseran kembali di HP sudah dianimasikan oleh browsernya sendiri.
    const before = (e: PopStateEvent) => void (swiped = !!e.hasUAVisualTransition)
    // Sentuhan berikutnya tidak menunggu animasi selesai.
    const skip = () => running?.skipTransition()
    addEventListener('popstate', before, true)
    addEventListener('pointerdown', skip, true)
    const leave = history.listen(({ action, location }) => {
      const turn = ++latest,
        to = location.pathname,
        next = { action, location },
        still =
          to === shown ||
          (inner(to) && inner(shown)) ||
          swiped ||
          !document.startViewTransition ||
          matchMedia('(prefers-reduced-motion: reduce)').matches
      swiped = false
      if (still) {
        shown = to
        startTransition(() => set(next))
        return
      }
      void ready(to).then(() => {
        if (turn !== latest) return
        const change = document.startViewTransition(() => {
          if (turn !== latest) return
          shown = to
          flushSync(() => set(next))
        })
        running = change
        // Animasi yang dilewati bukan galat. Halamannya tetap berganti.
        change.ready.catch(() => undefined)
        void change.finished.catch(() => undefined).then(() => running === change && (running = undefined))
      })
    })
    return () => {
      leave()
      removeEventListener('popstate', before, true)
      removeEventListener('pointerdown', skip, true)
    }
  }, [history])
  return (
    <Router location={state.location} navigationType={state.action} navigator={history}>
      {children}
    </Router>
  )
}
