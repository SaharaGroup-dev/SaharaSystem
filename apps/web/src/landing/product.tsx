import { useEffect, useRef, useState, type ImgHTMLAttributes, type ReactNode } from 'react'
import { showcase } from '@ara/core/catalog'
import { currency, price, type Product } from '@ara/core/domain'
import { stockFor } from '@ara/core/cart'
import { useScreen } from '../ui'
import { useSite } from '../site'
import { image, type Key, type Mood } from './canvas'
import { bottles, lines } from './content'

/** Isi katalog untuk satu produk. Sebelum katalog tiba, cerita bawaannya sudah bisa dibaca. */
export function useProduct(key: Key) {
  const { s } = useScreen()
  const g: Product | undefined = s.goods.find((x) => x.story?.key === key && x.active),
    first = showcase.find((x) => x.story.key === key)!,
    arrived = s.goods.some((x) => !!x.prices[0]),
    unit = g ? price(g, 6) : 0n
  return {
    g,
    arrived,
    unit,
    name: g?.name ?? first.name,
    photo: g?.photo ?? first.photo,
    story: g?.story ?? first.story,
    left: g && unit > 0n ? stockFor(s, g) : 0,
  }
}
export function Bottle({
  name,
  plain,
  lazy,
  ...rest
}: { name: Key; plain?: boolean; lazy?: boolean } & ImgHTMLAttributes<HTMLImageElement>) {
  const { w, small, h, alt } = bottles[name]
  return (
    <img
      src={image(name)}
      srcSet={`${image(name + '-m')} ${small}w, ${image(name)} ${w}w`}
      width={w}
      height={h}
      alt={plain ? '' : alt}
      loading={lazy ? 'lazy' : undefined}
      data-key={name}
      draggable={false}
      {...rest}
    />
  )
}
/** Harga dan ketersediaan mengikuti katalog, jadi perubahan Admin langsung terlihat di sini. */
export function Order({ name: key, className, qty }: { name: Key; className: string; qty?: number }) {
  const { buy } = useSite()
  const { g, arrived, name, left } = useProduct(key)
  const ready = !!g && left >= (qty ?? 1),
    // Sebelum katalog tiba, tombolnya tetap bernama Pesan supaya tidak tampak habis.
    text = ready || !arrived ? 'Pesan' : g ? 'Sedang habis' : 'Belum tersedia'
  return (
    <button
      type="button"
      className={className}
      aria-label={text === 'Pesan' ? 'Pesan ' + name : name + ' ' + text.toLowerCase()}
      disabled={!ready}
      onClick={() => g && buy(g.id, qty)}
    >
      {text}
    </button>
  )
}
/** Keterangan satu produk, dipakai di layar lebar dan di perjalanan geser. */
export function Facts({ name: key, view, button }: { name: Key; view: (key: Key) => void; button?: boolean }) {
  const { name, story, unit } = useProduct(key)
  return (
    <>
      <h3>{name}</h3>
      <p className="ar-ital">{story.tagline}</p>
      <p>{bottles[key].brief ?? story.text}</p>
      <p className="ar-harga">{unit > 0n ? currency(unit) : '\u00a0'}</p>
      <div className="ar-aksi">
        <button type="button" className={button ? 'ar-garis-tipis' : 'ar-tautan'} aria-label={'Rincian ' + name} onClick={() => view(key)}>
          Rincian
        </button>
        <Order name={key} className={button ? 'ar-btn' : 'ar-tautan'} />
      </div>
    </>
  )
}
/** Lapisan di atas halaman. Halaman di belakangnya tidak ikut bergulir. */
export function Overlay({
  label,
  className,
  mood,
  close,
  children,
}: {
  label: string
  className: string
  mood?: Mood
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!,
      trigger = document.activeElement
    d.showModal()
    document.documentElement.classList.add('ar-kunci')
    return () => {
      document.documentElement.classList.remove('ar-kunci')
      d.close()
      // Browser melepas fokus saat tombol Kembali mengganti alamat bagian, jadi dikembalikan sesudahnya.
      setTimeout(() => {
        const free = !document.activeElement || document.activeElement === document.body
        if (free && trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
      }, 60)
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      data-mood={mood}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => e.target === ref.current && close()}
    >
      {children}
    </dialog>
  )
}
export function Detail({ name: key, close }: { name: Key; close: () => void }) {
  const { name, photo, story, unit, left, arrived } = useProduct(key)
  const mood: Mood = lines.ARASS.keys.includes(key) ? 'ARASS' : 'XANARA'
  const [qty, count] = useState(1)
  const most = Math.max(1, Math.min(left, 999))
  return (
    <Overlay label={name} className="ar-rinci" mood={mood} close={close}>
      <div className="ar-rinci-isi">
        <img className="ar-rinci-foto" src={photo} alt={bottles[key].alt} />
        <div className="ar-rinci-teks">
          <p className="ar-rinci-brand">{lines[mood].name}</p>
          <h2 className="ar-disp">{name}</h2>
          <p className="ar-ital">{story.tagline}</p>
          <p>{story.text}</p>
          <dl>
            {[...story.notes, ...(mood === 'ARASS' ? [['Ukuran', 'Extrait de parfum, 50 ml'] as const] : [])].map(
              ([label, text]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{text}</dd>
                </div>
              ),
            )}
          </dl>
        </div>
        <div className="ar-rinci-beli">
          <p>
            <strong>{unit > 0n ? currency(unit) : '\u00a0'}</strong>
            {arrived && left > 0 && <span>Stok {left}</span>}
          </p>
          <div>
            {left > 0 && (
              <div className="ar-jumlah" role="group" aria-label="Jumlah">
                <button type="button" aria-label="Kurangi jumlah" disabled={qty <= 1} onClick={() => count(qty - 1)}>
                  −
                </button>
                <output aria-live="polite">{Math.min(qty, most)}</output>
                <button type="button" aria-label="Tambah jumlah" disabled={qty >= most} onClick={() => count(qty + 1)}>
                  +
                </button>
              </div>
            )}
            <Order name={key} className="ar-btn" qty={Math.min(qty, most)} />
          </div>
        </div>
        <button type="button" className="ar-tutup" onClick={close}>
          Tutup
        </button>
      </div>
    </Overlay>
  )
}
