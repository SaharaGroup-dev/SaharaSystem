import { useState, useEffect } from 'react'
import { currency, fmt, fmtTime, rupiah, totals } from '@ara/core/domain'
import { Row, Field, Form, useScreen, Link } from './ui'
import './operations.css'
import { ReadyChip } from './readiness'
import { dropSale, offlineSales, refresh, sendSales, type Sale } from './server'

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
/** QRIS yang lewat waktu dibatalkan server, layar cukup mengambil keadaan terbaru. */
export function Operations() {
  const { s } = useScreen()
  useEffect(() => {
    const times = s.orders.flatMap((o) =>
      o.charge && !o.paid && o.charge.expires > Date.now() ? [o.charge.expires] : [],
    )
    if (!times.length) return
    const timer = setTimeout(() => void refresh().catch(() => undefined), Math.min(...times) - Date.now() + 500)
    return () => clearTimeout(timer)
  }, [s])
  return null
}
function useShift() {
  const { s, a, run, show } = useScreen()
  const active = a.shifts?.find((i) => !i.report)
  const summary = active && totals(s, a, active)
  function enter(mode: 'Buka shift' | 'Kas masuk' | 'Kas keluar' | 'Tutup shift') {
    show(
      mode,
      <Form
        submit={mode}
        on={(d) =>
          run('shift.act', { mode, shift: active?.id, value: rupiah(d.value), note: d.note }, mode + ' dicatat.', undefined, {
            raise: true,
          })
        }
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
            <textarea name="note" maxLength={500} />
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
/** Nota tunai yang dibuat tanpa koneksi. Yang ditolak server dicocokkan dulu dengan uang di laci. */
function Queue() {
  const { say, show, close } = useScreen()
  const drop = (x: Sale) =>
    show(
      'Hapus nota offline',
      <Form
        submit="Hapus nota"
        draftScope={'hapus-nota-' + x.local}
        on={async (d) => {
          await dropSale(x.local, d.note!)
          close()
          say('Nota dihapus dan dicatat.')
        }}
      >
        <Row name={currency(x.input.total)} sub={fmtTime(x.input.at!)} />
        <Field name="note" label="Alasan" placeholder="Minimal 5 karakter" />
      </Form>,
    )
  return offlineSales().map((x) => (
    <div key={x.local} className="queue-item">
      <Row
        name={'Nota offline ' + currency(x.input.total)}
        sub={fmtTime(x.input.at!) + ' · ' + (x.issue ?? 'Menunggu koneksi')}
        side={<Link to={'receipt/' + x.local}>Periksa</Link>}
      />
      {x.issue && (
        <div className="inline">
          <button className="btn" onClick={() => void sendSales().catch((e: Error) => say(e.message, true))}>
            Coba kirim lagi
          </button>
          <button className="link danger" onClick={() => drop(x)}>
            Hapus
          </button>
        </div>
      )}
    </div>
  ))
}
export function CashDesk() {
  const { a, show, say } = useScreen()
  const online = useOnline()
  const { active, summary, enter } = useShift()
  const queue = offlineSales()
  return (
    <ReadyChip
      icon="Clock"
      name={'Shift' + (queue.length ? ' · ' + queue.length : '')}
      status={(active ? 'aktif' : 'belum dibuka') + (queue.length ? ', ' + queue.length + ' nota belum terkirim' : '')}
      ready={!!active && !queue.length}
      on={() =>
        show(
          'Shift kasir',
          <div className="shift-tools">
            {!online && <p>Offline · Hanya tunai</p>}
            <Queue />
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
                  <button className="primary" onClick={() =>
                      offlineSales().length
                        ? say('Kirim atau hapus nota offline sebelum menutup shift.', true)
                        : enter('Tutup shift')
                    }
                  >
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
