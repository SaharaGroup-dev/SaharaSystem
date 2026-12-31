import { resetDemo } from './store'
import { useScreen } from './ui'

/** Kembalikan data contoh. Berlaku untuk semua tab di browser ini. */
export function ResetDemo() {
  const { show, close } = useScreen()
  return (
    <button
      className="link"
      onClick={() =>
        show(
          'Atur ulang data simulasi',
          <>
            <p>
              Semua pesanan, akun baru, produk, dan perubahan lain di browser ini dihapus, lalu data contoh
              dipasang kembali. Tindakan ini tidak bisa dibatalkan.
            </p>
            <button className="primary" onClick={resetDemo}>
              Hapus dan atur ulang
            </button>
            <button className="btn" onClick={close}>
              Batal
            </button>
          </>,
        )
      }
    >
      Atur ulang data simulasi
    </button>
  )
}
