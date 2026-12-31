import { DateInput } from './controls'
import { useMemo } from 'react'
import { auditChange, searchTrail, trail } from './audit'
import { currency, day, fmt, rupiah } from './domain'
import {
  chart,
  closeMonth,
  closingDrift,
  journal,
  ledger,
  nextClosing,
  setOpening,
  trialBalance,
  type Entry,
} from './journal'
import { Notice } from './readiness'
import { Card, Download, Empty, Field, Filter, Form, Icon, Link, Row, Tabs, useFilter, useScreen } from './ui'
import './books.css'

export const monthName = (period: string) =>
  period
    ? new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(period + '-01T12:00:00'))
    : 'Semua periode'
const money = (x: bigint) => (x ? currency(x) : '')
const clock = (at: number) =>
  fmt(at) +
  ', ' +
  new Date(at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })

export function PeriodPicker({ value, on }: { value: string; on: (v: string) => void }) {
  return (
    <details className="finance-period">
      <summary className="btn">{monthName(value)}</summary>
      <div className="inline">
        <label htmlFor="money-period">Pilih bulan</label>
        <DateInput
          id="money-period"
          type="month"
          empty="Semua periode"
          aria-label="Periode"
          value={value}
          onChange={(e) => on(e.target.value)}
        />
        {value && (
          <button className="link" onClick={() => on('')}>
            Semua periode
          </button>
        )}
      </div>
    </details>
  )
}

/** Jurnal, neraca saldo, dan tutup bulan untuk pemilik buku yang sedang masuk. */
export function Books() {
  const { s, a, tab, go } = useScreen()
  const [period, select] = useFilter('period', day().slice(0, 7), 'jurnal')
  const entries = useMemo(() => ledger(s, a.id), [s, a.id])
  const balance = trialBalance(entries, period)
  return (
    <>
      <Tabs
        items={['Transaksi', 'Neraca saldo', 'Tutup bulan']}
        index={tab}
        on={(i) => go('journal?tab=' + i, true)}
      />
      {tab === 2 ? (
        <Closings entries={entries} />
      ) : (
        <>
          <div className="spread finance-controls">
            <PeriodPicker value={period} on={select} />
            {tab === 1 ? (
              <Download
                name={'Neraca saldo ' + monthName(period)}
                rows={[
                  ['Kode', 'Akun', 'Saldo awal', 'Debit', 'Kredit', 'Saldo akhir'],
                  ...balance.rows.map((r) => [
                    r.code,
                    r.name,
                    ...[r.opening, r.debit, r.credit, r.closing].map(String),
                  ]),
                  [],
                  ['Total debit', balance.debit.toString()],
                  ['Total kredit', balance.credit.toString()],
                  ['Saldo positif berarti debit. Belum termasuk pajak.'],
                ]}
              />
            ) : (
              <Download
                name={'Jurnal ' + monthName(period)}
                rows={[
                  ['Tanggal', 'Transaksi', 'Kode', 'Akun', 'Debit', 'Kredit'],
                  ...journal(entries, period).flatMap((x) =>
                    x.legs.map(([id, v]) => [
                      day(x.at),
                      x.title,
                      ...chart[id],
                      v > 0n ? v.toString() : '',
                      v < 0n ? (-v).toString() : '',
                    ]),
                  ),
                ]}
              />
            )}
          </div>
          <p className="balance-mark" data-ok={balance.balanced}>
            <Icon name={balance.balanced ? 'CircleCheck' : 'TriangleAlert'} />
            {balance.balanced
              ? 'Seimbang. Debit dan kredit sama, ' + currency(balance.debit) + '.'
              : 'Tidak seimbang. Laporkan ke Admin Pusat.'}
          </p>
          {tab === 1 ? <Balance {...balance} /> : <Entries list={journal(entries, period)} />}
        </>
      )}
    </>
  )
}
function Entries({ list }: { list: Entry[] }) {
  const [q, set] = useFilter('q', '', 'jurnal'),
    [size, grow] = useFilter('size', '20', 'jurnal')
  const term = q.trim().toLowerCase()
  const found = list
    .filter(
      (x) =>
        !term || (x.title + ' ' + x.legs.map(([id]) => chart[id].join(' ')).join(' ')).toLowerCase().includes(term),
    )
    .reverse()
  return (
    <Card>
      <Filter value={q} on={set} placeholder="Cari transaksi, nomor, atau akun" />
      {found.slice(0, +size).map((x, i) => (
        <article className="entry" key={i}>
          <header>
            <strong>{x.title}</strong>
            <small>{fmt(x.at)}</small>
            {x.to && <Link to={x.to}>Buka</Link>}
          </header>
          <table>
            <thead className="hush">
              <tr>
                <th>Akun</th>
                <th>Debit</th>
                <th>Kredit</th>
              </tr>
            </thead>
            <tbody>
              {x.legs.map(([id, v]) => (
                <tr key={id} data-credit={v < 0n || undefined}>
                  <th scope="row">{chart[id][1]}</th>
                  <td>{v > 0n && currency(v)}</td>
                  <td>{v < 0n && currency(-v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
      ))}
      {found.length > +size && (
        <button className="btn" onClick={() => grow(String(+size + 20))}>
          Tampilkan lagi
        </button>
      )}
      {!found.length && <Empty kind={term ? 'search' : 'none'}>{term ? 'Tidak ada jurnal yang cocok.' : 'Belum ada transaksi pada periode ini.'}</Empty>}
    </Card>
  )
}
function Balance({ rows, debit, credit }: ReturnType<typeof trialBalance>) {
  if (!rows.length) return <Empty>Belum ada transaksi sampai periode ini.</Empty>
  return (
    <Card>
      <table className="trial">
        <thead>
          <tr>
            <th>Akun</th>
            <th className="wide">Saldo awal</th>
            <th className="wide">Mutasi debit</th>
            <th className="wide">Mutasi kredit</th>
            <th>Debit</th>
            <th>Kredit</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row">
                {r.name}
                <small>{r.code}</small>
              </th>
              <td className="wide">{money(r.opening)}</td>
              <td className="wide">{money(r.debit)}</td>
              <td className="wide">{money(r.credit)}</td>
              <td>{r.closing > 0n && currency(r.closing)}</td>
              <td>{r.closing < 0n && currency(-r.closing)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td className="wide" />
            <td className="wide" />
            <td className="wide" />
            <td>{currency(debit)}</td>
            <td>{currency(credit)}</td>
          </tr>
        </tfoot>
      </table>
      <small>Belum termasuk pajak.</small>
    </Card>
  )
}
function Closings({ entries }: { entries: Entry[] }) {
  const { s, a, apply, show } = useScreen()
  const next = nextClosing(s, a.id, entries),
    done = (s.closings ?? []).filter((x) => x.owner === a.id).sort((x, y) => (x.period < y.period ? 1 : -1)),
    opening = s.openings?.[a.id]
  // Pekerjaan yang belum selesai tetap bisa dicatat sesudahnya, jadi hanya mengingatkan.
  const pending = s.orders.filter((o) => o.seller === a.id && o.stage === 'Verifikasi').length,
    shifts = (a.shifts ?? []).filter((x) => !x.report).length
  return (
    <>
      <Card title={next ? 'Tutup ' + monthName(next) : 'Belum ada bulan yang bisa ditutup'}>
        <p>
          {next
            ? 'Saldo bulan ini akan dikunci. Koreksi setelahnya tercatat di bulan berjalan.'
            : monthName(day().slice(0, 7)) + ' bisa ditutup setelah bulannya berakhir.'}
        </p>
        {next && !!(pending || shifts) && (
          <Notice>
            {[
              pending && pending + ' pembayaran belum diverifikasi',
              shifts && 'shift kasir masih terbuka',
            ]
              .filter(Boolean)
              .join(' dan ')}
            . Selesaikan dulu bila milik bulan itu.
          </Notice>
        )}
        {next && (
          <button
            className="primary"
            onClick={() =>
              apply((d, x) => closeMonth(d, x, next), monthName(next) + ' ditutup.', undefined, { keep: true })
            }
          >
            Tutup {monthName(next)}
          </button>
        )}
      </Card>
      <Card
        title="Saldo awal kas dan bank"
        extra={
          !done.length && (
            <button
              className="btn"
              onClick={() =>
                show(
                  'Saldo awal',
                  <Form
                    submit="Simpan saldo awal"
                    on={(d) => {
                      apply(
                        (draft, x) => setOpening(draft, x, rupiah(d.cash || 0), rupiah(d.bank || 0)),
                        'Saldo awal disimpan.',
                        undefined,
                        { raise: true },
                      )
                    }}
                  >
                    <p>Uang yang sudah ada sebelum memakai sistem.</p>
                    <Field name="cash" type="money" label="Kas" value={opening?.cash ?? 0} />
                    <Field name="bank" type="money" label="Bank" value={opening?.bank ?? 0} />
                  </Form>,
                )
              }
            >
              {opening ? 'Ubah' : 'Isi'}
            </button>
          )
        }
      >
        {opening ? (
          <>
            <Row name="Kas" side={currency(opening.cash)} />
            <Row name="Bank" side={currency(opening.bank)} />
          </>
        ) : (
          <p>Belum diisi.</p>
        )}
        {!!done.length && <small>Terkunci sejak bulan pertama ditutup.</small>}
      </Card>
      {!!done.length && (
        <Card title="Bulan yang sudah ditutup">
          {done.map((x) => {
            const drift = closingDrift(s, a.id, x.period, entries)
            return (
              <Row
                key={x.period}
                icon={drift.length ? 'TriangleAlert' : 'LockKeyhole'}
                name={monthName(x.period)}
                sub={'Ditutup ' + x.by + ', ' + clock(x.at)}
                side={drift.length ? 'Berbeda: ' + drift.join(', ') : 'Sesuai'}
              />
            )
          })}
        </Card>
      )}
    </>
  )
}
/** Siapa melakukan apa, kapan, dan mengapa. Tidak bisa diubah dari layar mana pun. */
export function AuditTrail() {
  const { s, compact } = useScreen()
  const [q, set] = useFilter('q', '', 'audit'),
    [month, pick] = useFilter('month', '', 'audit'),
    [who, choose] = useFilter('who', '', 'audit'),
    [size, grow] = useFilter('size', '30', 'audit')
  const people = [...new Map(trail(s).map((x) => [x.by, x.who])).entries()].filter(([, name]) => name)
  const found = searchTrail(s, { q, month, who: who === '' ? undefined : Number(who) })
  return (
    <Card>
      <div className="audit-tools">
        <Filter value={q} on={set} placeholder="Cari tindakan, nomor, atau alasan" />
        <label>
          Pelaku
          <select value={who} onChange={(e) => choose(e.target.value)}>
            <option value="">Semua</option>
            {people.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Bulan
          <DateInput type="month" aria-label="Bulan" empty="Semua bulan" value={month} onChange={(e) => pick(e.target.value)} />
        </label>
        <Download
          name="Jejak audit"
          rows={[
            ['Waktu', 'Pelaku', 'Tindakan', 'Objek', 'Sebelum', 'Sesudah', 'Alasan'],
            ...found.map((x) => [
              x.at ? new Date(x.at + 25200000).toISOString().slice(0, 19).replace('T', ' ') : '',
              x.who,
              x.action,
              x.object,
              x.before ?? '',
              x.after ?? '',
              x.reason ?? '',
            ]),
          ]}
        />
      </div>
      <small>{found.length} catatan</small>
      <ol className="audit">
        {found.slice(0, +size).map((x, i) => (
          <li key={i}>
            <strong>
              {x.action}
              {x.object && ' · ' + x.object}
            </strong>
            <span>{auditChange(x)}</span>
            {x.reason && <q>{x.reason}</q>}
            <small>
              {x.who}
              {!!x.at && ', ' + clock(x.at)}
            </small>
            {x.to && <Link to={x.to}>{compact ? 'Buka' : 'Buka objek'}</Link>}
          </li>
        ))}
      </ol>
      {found.length > +size && (
        <button className="btn" onClick={() => grow(String(+size + 30))}>
          Tampilkan lagi
        </button>
      )}
      {!found.length && <Empty kind="search">Tidak ada catatan yang cocok.</Empty>}
    </Card>
  )
}
