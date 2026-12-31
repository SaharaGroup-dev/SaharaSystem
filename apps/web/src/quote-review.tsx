import { Skeleton } from './turn'
import { useEffect, useState } from 'react'
import { ask, tell } from './server'
import { useScreen } from './ui'

type Item = {
  id: number
  tampil: boolean
  rujukan: string
  teks: string
  arab: string
  sumber: string
  tautan: string
  derajat: string | null
}
/** Kutipan baru tampil di Beranda setelah pemeriksa menyetujuinya satu per satu. */
export function QuoteReview() {
  const { say } = useScreen()
  const [list, fill] = useState<Item[]>()
  useEffect(() => {
    let live = true
    ask<Item[]>('renungan/semua').then(
      (x) => live && fill(x),
      (e: Error) => live && say(e.message, true),
    )
    return () => {
      live = false
    }
    // Cukup sekali saat lembar dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (!list) return <Skeleton cards={[3]} />
  async function mark(item: Item) {
    try {
      await tell('renungan/semua', { id: item.id, tampil: !item.tampil })
      fill((old) => old!.map((x) => (x.id === item.id ? { ...x, tampil: !item.tampil } : x)))
    } catch (e) {
      say((e as Error).message, true)
    }
  }
  return (
    <div className="quote-list">
      <p role="status">
        {list.filter((x) => x.tampil).length} dari {list.length} disetujui
      </p>
      {list.map((x) => (
        <article key={x.id}>
          <strong>{x.rujukan}</strong>
          <p lang="ar" dir="rtl" className="arabic">
            {x.arab}
          </p>
          <p>{x.teks}</p>
          <small>
            {x.derajat ? x.derajat + ' · ' : ''}
            <a href={x.tautan} target="_blank" rel="noopener noreferrer">
              {x.sumber}
            </a>
          </small>
          <button className={x.tampil ? 'link' : 'btn'} onClick={() => void mark(x)}>
            {x.tampil ? 'Batalkan persetujuan' : 'Setujui'}
          </button>
        </article>
      ))}
    </div>
  )
}
