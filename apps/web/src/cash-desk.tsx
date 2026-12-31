import { useState, useEffect, useEffectEvent } from 'react'
import { set, del, get } from 'idb-keyval'
import {
  closeShift,
  currency,
  ensure,
  fmt,
  rupiah,
  totals,
  cancelQr,
  available,
  type Order,
  type State,
} from './domain'
import { Row, Field, Form, useScreen, Link } from './ui'
import './operations.css'
import { log } from './audit'
import { expireOrders } from './orders'
import { ReadyChip } from './readiness'

export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}
export function Operations() {
  const { s, a, p, apply, say } = useScreen()
  const commit = useEffectEvent(apply)
  const warn = useEffectEvent(say)
  const [session] = useState(() => {
    const value = sessionStorage.getItem('pos-session') ?? crypto.randomUUID()
    sessionStorage.setItem('pos-session', value)
    return value
  })
  const scope = 'pos/' + session + '/' + a.id + '/'
  useEffect(() => {
    if ((p === 'pos' || p === 'sale') && a.role <= 4 && navigator.onLine) {
      const catalog = s.goods.map((item, id) => ({
        id,
        price: item.prices[0],
        available: available(s, a.id, id),
      }))
      void set(scope + 'catalog', {
        catalog,
        shift: a.shifts?.find((x) => !x.report)?.id,
        at: Date.now(),
      }).catch(() => warn('Katalog offline belum tersimpan.'))
    }
  }, [s, a, p, scope])
  const online = useOnline()
  useEffect(() => {
    const pending = s.orders.filter((o) => o.seller === a.id && o.queue === 'pending')
    if (!pending.length) return
    let active = true
    async function sync() {
      const entries = await Promise.all(
        pending.map(async (o) => {
          const key = scope + o.saleKey
          const saved = await get<Order>(key)
          if (!saved) await set(key, o)
          return saved ?? o
        }),
      )
      if (!active || !online) return
      if (
        commit((draft: State) => {
          for (const item of entries) {
            const o = draft.orders.find((i) => i.saleKey === item.saleKey && i.seller === a.id)
            if (!o || o.queue !== 'pending') continue
            const ok =
              item.total === o.total &&
              item.id === o.id &&
              item.seller === a.id &&
              o.lines.every((l) =>
                draft.moves.some(
                  (m) =>
                    m.owner === a.id &&
                    m.product === l.product &&
                    m.reason === 'Penjualan #' + o.id &&
                    m.qty === -l.qty,
                ),
              )
            o.queue = ok ? 'done' : 'conflict'
            log(draft, draft.accounts[a.id], ok ? 'Sinkron nota' : 'Konflik stok', 'Nota #' + o.id, { to: 'order/' + o.id })
          }
        }, 'Antrean diperiksa di simulasi lokal.')
      )
        for (const o of pending) await del(scope + o.saleKey)
    }
    void sync().catch(() => {
      if (active) warn('IndexedDB tidak tersedia. Transaksi tetap di sesi ini.')
    })
    return () => {
      active = false
    }
  }, [s, a.id, online, scope])
  useEffect(() => {
    const times = s.orders.flatMap((o) =>
      o.charge && !o.paid && o.stage === 'Verifikasi' ? [o.charge.expires] : [],
    )
    if (!times.length) return
    const t = setTimeout(
      () =>
        commit((d) => {
          for (const o of d.orders)
            if (o.charge && !o.paid && o.stage === 'Verifikasi' && o.charge.expires <= Date.now())
              cancelQr(d, o)
        }, 'Waktu pembayaran QRIS berakhir.'),
      Math.max(1, Math.min(...times) - Date.now() + 10),
    )
    return () => clearTimeout(t)
  }, [s])
  // Batas bayar diperiksa saat portal terbuka. Di server ini menjadi pekerjaan terjadwal.
  const release = useEffectEvent(() => {
    const late = expireOrders(structuredClone(s))
    if (late.length)
      commit(
        (draft) => void expireOrders(draft),
        'Pesanan ' + late.map((x) => '#' + x).join(', ') + ' batal karena melewati batas bayar.',
        undefined,
        { keep: true },
      )
  })
  useEffect(() => {
    release()
    const timer = setInterval(release, 30000)
    return () => clearInterval(timer)
  }, [])
  return null
}
function useShift() {
  const { s, a, apply, show } = useScreen()
  const active = a.shifts?.find((i) => !i.report)
  const summary = active && totals(s, a, active)
  function enter(mode: 'Buka shift' | 'Kas masuk' | 'Kas keluar' | 'Tutup shift') {
    show(
      mode,
      <Form
        submit={mode}
        on={(d) => {
          apply((draft, x) => {
            const value = rupiah(d.value),
              note = d.note?.trim() ?? ''
            const shift = x.shifts?.find((i) => !i.report)
            ensure(x.role <= 4 && x.active && !x.archived && shift?.id === active?.id, 'Shift berubah.')
            if (mode === 'Buka shift') {
              ensure(!shift, 'Shift masih aktif.')
              ;(x.shifts ??= []).unshift({
                id: ++draft.seq,
                opening: value,
                entries: [],
                started: Date.now(),
              })
            } else {
              ensure(shift, 'Buka shift terlebih dahulu.')
              if (mode === 'Tutup shift') return closeShift(draft, x, shift.id, value, note)
              ensure(value > 0n && note, 'Isi nominal dan alasan.')
              ensure(mode === 'Kas masuk' || value <= totals(draft, x, shift).expected, 'Kas tidak cukup.')
              shift.entries.push({
                at: Date.now(),
                value: mode === 'Kas masuk' ? value : -value,
                reason: note,
              })
            }
            log(draft, x, mode, 'Kas kasir', { after: currency(value), reason: note })
          })
        }}
      >
        {summary && <Row name="Kas seharusnya" side={currency(summary.expected)} />}
        <Field
          name="value"
          label={
            mode === 'Buka shift'
              ? 'Modal awal (Rp)'
              : mode === 'Tutup shift'
                ? 'Uang di laci (Rp)'
                : 'Nominal (Rp)'
          }
        />
        {mode === 'Tutup shift' ? (
          <label>
            Catatan jika ada selisih
            <textarea name="note" />
          </label>
        ) : (
          mode !== 'Buka shift' && <Field name="note" label="Alasan" />
        )}
      </Form>,
    )
  }
  return { active, summary, enter }
}
/** Buka shift dari layar lain, misalnya saat menerima pembayaran. */
export function useShiftSheet() {
  const { enter } = useShift()
  return () => enter('Buka shift')
}
export function CashDesk() {
  const { s, a, show } = useScreen()
  const online = useOnline()
  const { active, summary, enter } = useShift()
  const queue = s.orders.filter((o) => o.seller === a.id && (o.queue === 'pending' || o.queue === 'conflict'))
  return (
    <ReadyChip
      icon="Clock"
      name={'Shift' + (queue.length ? ' · ' + queue.length + ' antrean' : '')}
      status={active ? 'aktif' : 'belum dibuka'}
      ready={!!active && !queue.length}
      on={() =>
        show(
          'Shift kasir',
          <div className="shift-tools">
            {!online && <p>Offline · Hanya tunai</p>}
            {queue.map((o) => (
              <Row
                key={o.id}
                name={'Nota #' + o.id}
                sub={o.queue === 'pending' ? 'Menunggu koneksi' : 'Konflik stok · Periksa mutasi'}
                side={<Link to={'receipt/' + o.id}>Periksa</Link>}
              />
            ))}
            {active && summary && (
              <>
                <Row name={'Shift #' + active.id} sub={fmt(active.started)} side={currency(active.opening)} />
                <Row name={summary.count + ' transaksi'} side={currency(summary.gross)} />
                {active.entries.map((i) => (
                  <Row key={i.at} name={i.reason} side={currency(i.value)} />
                ))}
              </>
            )}
            <div className="inline">
              {active ? (
                <>
                  <button className="btn" onClick={() => enter('Kas masuk')}>
                    Kas masuk
                  </button>
                  <button className="btn" onClick={() => enter('Kas keluar')}>
                    Kas keluar
                  </button>
                  <button className="primary" onClick={() => enter('Tutup shift')}>
                    Tutup shift
                  </button>
                </>
              ) : (
                <button className="btn" onClick={() => enter('Buka shift')}>
                  Buka shift
                </button>
              )}
            </div>
            {a.shifts?.map(
              (i) =>
                i.report && (
                  <details key={i.id}>
                    <summary>
                      Laporan Z #{i.id} · {fmt(i.report.at)}
                    </summary>
                    <Row name="Modal awal" side={currency(i.opening)} />
                    <Row name={i.report.count + ' transaksi'} side={currency(i.report.gross)} />
                    {i.entries.map((e) => (
                      <Row key={e.at} name={e.reason} side={currency(e.value)} />
                    ))}
                    <Row name="Kas seharusnya" side={currency(i.report.expected)} />
                    <Row name="Kas fisik" side={currency(i.report.actual)} />
                    <Row
                      name="Selisih"
                      sub={i.report.note}
                      side={currency(i.report.actual - i.report.expected)}
                    />
                  </details>
                ),
            )}
          </div>,
        )
      }
    />
  )
}
