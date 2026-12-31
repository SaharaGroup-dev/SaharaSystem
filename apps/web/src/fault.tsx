import { Component, type ReactNode } from 'react'

/** Galat tampilan berhenti di sini. Bagian lain tetap bisa dipakai, dan pindah halaman mencoba lagi. */
export class Fault extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false }
  static getDerivedStateFromError = () => ({ broken: true })
  override render() {
    if (!this.state.broken) return this.props.children
    return (
      <div className="part-state" role="alert">
        <p>Bagian ini gagal ditampilkan. Data yang sudah tersimpan tetap aman.</p>
        <div className="inline">
          <button className="btn" onClick={() => location.reload()}>
            Muat ulang
          </button>
          <a className="btn" href={location.pathname.startsWith('/app') ? '/app' : '/'}>
            Beranda
          </a>
        </div>
      </div>
    )
  }
}
