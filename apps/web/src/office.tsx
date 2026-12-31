import { DateInput, dateText } from './controls'
import { poDue } from './purchasing'
import { Procurement } from './procurement'
import { Inventory } from './inventory'
import { Import } from './product-page'
import { Entrance } from './entrance'
import { ModuleLinks } from './admin'
import { log } from './audit'
import { Books, PeriodPicker } from './books'
import { financials, sale, reportOrders, cashIn } from './finance'
import { Trends } from './directory'
import { Latest } from './home'
import {
  consumesPromo,
  allocate,
  currency,
  day,
  ensure,
  fmt,
  integer,
  key,
  personas,
  potentialEntries,
  outstanding,
  pendingCentralRefund,
  refundDue,
  rupiah,
  voucherBalance,
  type Role,
} from './domain'
import {
  Card,
  Download,
  Empty,
  Field,
  Form,
  Link,
  Print,
  Row,
  Tabs,
  useFilter,
  useScreen,
} from './ui'
import { tabs, permittedPage } from './navigation'

function Vouchers() {
  const { s, a, show, apply } = useScreen()
  const lots = s.vouchers.filter((v) => !a.role || v.owner === a.id)
  const usage = s.allocations.filter((v) => lots.some((l) => l.source === v.source))
  const invoices = s.orders.filter(
    (o) => s.accounts[o.buyer]?.role === 1 && o.seller === 0 && o.stage === 'Tinjau pesanan',
  )
  return (
    <>
      <Card title="Voucher restok cabang">
        <b className="big">{currency(voucherBalance(s, a.role ? a.id : undefined))}</b>
        <small>Tanpa kedaluwarsa</small>
        {s.orders
          .filter(
            (o) =>
              o.paid &&
              !o.received &&
              o.discount &&
              s.accounts[o.seller]?.role === 1 &&
              (!a.role || o.seller === a.id) &&
              !o.refund,
          )
          .map((o) => (
            <Row
              key={o.id}
              name={'Kompensasi menunggu #' + o.id}
              sub="Diterbitkan setelah barang diterima"
              side={currency(o.discount)}
              to={'order/' + o.id}
            />
          ))}
        {lots.map((v) => {
          const held = usage
            .filter(
              (x) => !x.released && x.source === v.source && !s.orders.find((o) => o.id === x.order)?.paid,
            )
            .reduce((n, x) => n + x.value, 0n)
          const initial = s.orders.find((o) => o.id === v.source)?.discount ?? v.amount
          return (
            <details key={v.source}>
              <summary>
                {s.accounts[v.owner]!.branch} · #{v.source} ·{' '}
                {currency(v.amount > v.used ? v.amount - v.used : 0n)}
              </summary>
              <Row name="Hak awal" side={currency(initial)} to={'order/' + v.source} />
              <Row name="Ditahan" side={currency(held)} />
              <Row name="Terpakai" side={currency(v.used - held)} />
              <Row name="Dibalik" side={currency(initial - v.amount)} />
              {s.accounts[v.owner]!.replacedBy && <small>Pemakaian dibekukan selama serah terima.</small>}
            </details>
          )
        })}
        {lots
          .filter((v) => v.amount < v.used)
          .map((v) => (
            <Row
              key={v.source}
              name={'Selisih perlu ditinjau pusat #' + v.source}
              side={currency(v.used - v.amount)}
              to={'order/' + v.source}
            />
          ))}
        {!lots.length && <Empty>Belum ada voucher restok.</Empty>}
      </Card>
      {!a.role && (
        <Card title="Pilih invoice restok">
          {invoices.map((o) => (
            <Row
              key={o.id}
              name={'#' + o.id}
              sub={s.accounts[o.buyer]!.branch + ' · ' + currency(voucherBalance(s, o.buyer))}
              side={currency(o.total)}
              on={() =>
                show(
                  'Alokasikan voucher',
                  <Form
                    submit="Terapkan"
                    on={(d) => {
                      apply((draft, x) =>
                        allocate(
                          draft,
                          x,
                          draft.orders.find((z) => z.id === o.id)!,
                          rupiah(d.amount),
                          'alokasi-' + o.id + '-' + o.revision,
                          o.revision,
                        ),
                      )
                    }}
                  >
                    <Field name="amount" label="Nominal" type="money" min={1} />
                  </Form>,
                )
              }
            />
          ))}
          {!invoices.length && <Empty>Belum ada tagihan pada periode ini.</Empty>}
        </Card>
      )}
      <Card title="Riwayat pemakaian">
        {usage.map((v, i) => (
          <Row
            key={i}
            name={'Restok #' + v.order}
            sub={
              'Sumber #' +
              v.source +
              ' · ' +
              (v.released ? 'Dilepas' : s.orders.find((o) => o.id === v.order)?.paid ? 'Terpakai' : 'Ditahan')
            }
            side={currency(v.value)}
            to={'order/' + v.order}
          />
        ))}
        {!usage.length && <Empty>Voucher belum pernah dipakai.</Empty>}
      </Card>
    </>
  )
}
function Money() {
  const { s, a, p, tab, go, apply, compact } = useScreen()
  const sharedPeriod =
    !a.role && (p === 'finance' || p === 'cost')
      ? 'finance:0'
      : !a.role && p === 'margin'
        ? 'reports:0'
        : undefined
  const [period, select] = useFilter('period', a.role ? day().slice(0, 7) : '', sharedPeriod),
    valid = (v: number) => !period || day(v).startsWith(period)
  const sells = s.orders.filter((o) => o.seller === a.id && o.paid && valid(o.paid))
  const buys = s.orders.filter((o) => o.buyer === a.id && o.paid && valid(o.paid))
  const costs = s.expenses.filter((x) => x.owner === a.id && valid(x.time))
  const expenses = costs.reduce((n, x) => n + x.amount, 0n)
  const values = financials(s, a.id, period)
  if (p === 'ledger') return <Latest full />
  if (p === 'reports' || p === 'margin') {
    const margin = p === 'margin'
    const docs = reportOrders(s, a.id, period)
    const scope = (a.role ? a.name : 'Pusat') + ' · ' + (period || 'Semua periode')
    const summary: [string, bigint][] = margin
      ? [
          ['Penjualan neto', values.net],
          ['HPP', values.cost],
          ['Margin kotor', values.gross],
          ['Pengeluaran', expenses],
        ]
      : [
          ['Produk diserahkan', values.net],
          ['Kas masuk neto', values.cash],
          ['Biaya dicatat', expenses],
          ['Belum diserahkan', values.advance],
        ]
    return (
      <>
        <div className="inline">
          <DateInput
            type="month"
            empty="Semua periode"
            aria-label="Periode laporan"
            value={period}
            onChange={(e) => select(e.target.value)}
          />
          {period && (
            <button className="btn" onClick={() => select('')}>
              Semua periode
            </button>
          )}
        </div>
        {!margin && (
          <>
            <div className="inline report-actions">
              <Download
                name="Laporan"
                rows={[
                  [
                    'Pesanan',
                    'Kanal',
                    'Penjual',
                    'Status',
                    'Nilai produk diserahkan',
                    'Ongkir',
                    'Total invoice',
                  ],
                  ...docs.map((o) => [
                    o.id,
                    o.source,
                    s.accounts[o.seller]!.name,
                    o.stage,
                    sale(o, period).net.toString(),
                    o.fee.toString(),
                    o.total.toString(),
                  ]),
                  [],
                  ['Lingkup', scope],
                  ['Dasar', 'Serah produk dan koreksi pada periode terkait'],
                  ...summary.map(([t, x]) => [t, x.toString()]),
                  [],
                  ['Pesanan', 'Kas masuk neto'],
                  ...docs.map((o) => [o.id, cashIn(o, period).toString()]),
                ]}
              />
              {(a.role || compact) && permittedPage(a, 'margin') && (
                <Link primary to="margin">
                  HPP dan margin
                </Link>
              )}
              <Print />
            </div>
            <h2>Keuangan simulasi</h2>
          </>
        )}
        <Entrance as="section" className="branch-summary">
          {summary.map(([t, v]) => (
            <div key={t}>
              {t}
              <b>{currency(v)}</b>
            </div>
          ))}
        </Entrance>
        {margin ? (
          <Card title="Biaya rata-rata per unit" extra={<Print />}>
            {s.goods.map((g) => (
              <Row key={g.id} name={g.name} side={currency(s.costs[key(a.id, g.id)] ?? 0n)} />
            ))}
          </Card>
        ) : (
          <>
            <Card title={'Produk diserahkan · ' + scope}>
              {docs.map((o) => (
                <Row
                  key={o.id}
                  name={'#' + o.id + ' · ' + (s.accounts[o.buyer]?.name ?? 'POS')}
                  sub={o.stage + ' · ' + o.source}
                  side={currency(sale(o, period).net)}
                  img={s.goods[o.lines[0]!.product]?.photo}
                  to={'order/' + o.id}
                />
              ))}
              {!docs.length && <Empty>Belum ada transaksi pada periode ini.</Empty>}
            </Card>
            <h2>Tren jaringan</h2>
            <Trends report />
          </>
        )}
      </>
    )
  }
  const proofs = s.orders.filter((o) => o.seller === a.id && o.stage === 'Verifikasi')
  if (p === 'cost')
    return (
      <Card title="Pengeluaran">
        <Form
          submit="Simpan biaya"
          on={(d) => {
            const outsidePeriod = !a.role && !valid(Date.now())
            const saved = apply(
              (draft, x) => {
                draft.expenses.unshift({
                  owner: x.id,
                  note: d.note!,
                  time: Date.now(),
                  amount: rupiah(d.amount),
                  from: d.from === 'Kas' ? 'Kas' : 'Bank',
                })
                log(draft, x, 'Catat biaya', d.note!, { after: currency(rupiah(d.amount)), to: 'finance?tab=1' })
              },
              outsidePeriod ? 'Biaya dicatat. Menampilkan bulan ini.' : 'Biaya dicatat.',
              a.role ? 'finance' : 'finance?tab=1',
            )
            if (saved && outsidePeriod) select(day().slice(0, 7))
          }}
        >
          <Field name="note" label="Keterangan" />
          <Field name="amount" type="money" min={1} label="Nominal" />
          <Field name="from" label="Dibayar dari" options={['Bank', 'Kas']} />
        </Form>
      </Card>
    )
  if (p === 'reconcile') {
    const late = s.orders.filter((o) => o.seller === a.id && o.latePayment && !o.latePayment.refundRef)
    const entries =
      tab === 2
        ? sells.filter((o) => ['Transfer', 'QRIS'].includes(o.method))
        : proofs.filter((o) => Boolean(o.amount !== outstanding(o)) === (tab === 1))
    return (
      <>
        <Tabs items={tabs.reconcile!} index={tab} on={(i) => go('reconcile?tab=' + i)} />
        <Card title={a.role ? 'Mutasi cabang' : 'Mutasi pusat'}>
          {entries.map((o) => (
            <Row
              key={o.id}
              icon="Landmark"
              name={(o.pos ? 'POS-' : 'INV-') + o.id + ' · ' + (s.accounts[o.buyer]?.name ?? o.method)}
              to={'order/' + o.id}
              side={currency(o.deposit ?? o.amount ?? o.total)}
              sub={
                o.cancelRequest
                  ? 'Periksa pembatalan'
                  : (o.reference ??
                    (tab === 1 ? 'Selisih · Tagihan ' + currency(outstanding(o)) : 'Belum diperiksa'))
              }
            />
          ))}
          {!entries.length && (tab !== 0 || !late.length) && <Empty>Tidak ada pembayaran di kelompok ini.</Empty>}
          {tab === 0 &&
            late.map((o) => (
              <Row
                key={o.id}
                name={'Refund dana terlambat #' + o.id}
                sub={o.latePayment!.reference}
                side={currency(o.latePayment!.amount)}
                to={'order/' + o.id}
              />
            ))}
        </Card>
      </>
    )
  }
  if (a.role === 5 || p === 'liability') {
    const invoices = s.purchases.filter((x) => !a.role || x.supplier === a.id)
    return (
      <>
        <Card title={a.role ? 'Pasokan saya' : 'Tagihan dan pembayaran'}>
          {a.role === 5 && (
            <Row name="Pembayaran diterima" side={currency(invoices.reduce((n, x) => n + x.paid, 0n))} />
          )}
          {invoices.map((po) => (
            <Row
              key={po.id}
              name={'PO #' + po.id + (a.role ? '' : ' · ' + s.accounts[po.supplier]!.name)}
              img={s.goods[s.supply[po.item]!.product]?.photo}
              side={currency(poDue(po))}
              sub={
                po.refund
                  ? 'Refund tertunda ' + currency(po.refund)
                  : 'Diterima ' +
                    po.got +
                    ' dari ' +
                    po.qty +
                    ' · ' +
                    (po.paid >= poDue(po) ? 'Lunas' : 'Sisa ' + currency(poDue(po) - po.paid))
              }
              to={'podetail/' + po.id}
            />
          ))}
          {!invoices.length && <Empty>Belum ada tagihan pada periode ini.</Empty>}
        </Card>
        {!a.role && (
          <Card title="Rekam jejak internal">
            {s.accounts
              .filter((x) => x.role === 5)
              .map((x) => (
                <Row
                  key={x.id}
                  name={x.name}
                  sub={
                    invoices.filter((po) => po.supplier === x.id).flatMap((po) => po.reviews ?? []).length +
                    ' catatan'
                  }
                  to={'vendor/' + x.id}
                />
              ))}
          </Card>
        )}
      </>
    )
  }
  if (p === 'potential') {
    const month = period || day().slice(0, 7)
    const delivered = potentialEntries(s, a.id, month)
    const total = delivered.reduce((n, x) => n + x.amount, 0n)
    return (
      <Card
        title={month === day().slice(0, 7) ? 'Potensi bulan ini' : 'Riwayat potensi'}
        extra={
          <button
            className="link"
            onClick={() =>
              apply((_, x) => {
                x.hide = !x.hide
              })
            }
          >
            {a.hide ? 'Tampilkan' : 'Sembunyikan'}
          </button>
        }
      >
        <Row name="Harga standar dikurangi biaya produk" side={a.hide ? '••••' : currency(total)} />
        <small>
          Nilai ini tidak dapat dicairkan.
        </small>
        <DateInput aria-label="Periode" type="month" empty="Semua periode" value={month} onChange={(e) => select(e.target.value)} />
        {total < 0n && !a.hide && <p>Koreksi retur melebihi potensi stok yang diterima pada periode ini.</p>}
        {delivered.map((entry, i) => (
          <Row
            name={entry.label + ' #' + entry.order}
            key={i}
            sub={fmt(entry.at) + (month !== entry.origin ? ' · Pembelian ' + entry.origin : '')}
            to={'order/' + entry.order}
            side={a.hide ? '••••' : currency(entry.amount)}
          />
        ))}
        {!delivered.length && <Empty>Belum ada barang diterima pada periode ini.</Empty>}
      </Card>
    )
  }
  const rows: [string, bigint][] = [
    ['Penerimaan', values.cash],
    ['Pembelian', s.orders.filter((o) => o.buyer === a.id).reduce((n, x) => n + cashIn(x, period), 0n)],
    ['Pengeluaran', expenses],
    ['Produk diserahkan', values.net],
    ['HPP', values.cost],
    ['Ongkir pelanggan', values.freight],
    ['Belum diserahkan', values.advance],
    ...(a.role === 1 ? [['Kompensasi promo', values.credit] as [string, bigint]] : []),
    ['Margin penjualan pribadi', values.personal],
    ...(a.role <= 1
      ? [[a.role ? 'Margin distribusi' : 'Margin restok', values.distribution] as [string, bigint]]
      : []),
  ]
  const periodPicker = <PeriodPicker value={period} on={select} />
  const utilities = (
    <div className="inline">
      <Download name="Keuangan" rows={[['Metrik', 'Rupiah'], ...rows.map(([t, v]) => [t, v.toString()])]} />
      <Print />
    </div>
  )
  const outlays = (
    <Card
      title={a.role ? 'Biaya operasional' : 'Pengeluaran'}
      extra={
        <Link primary to="cost">
          Catat biaya
        </Link>
      }
    >
      {costs.map((x, i) => (
        <Row key={i} name={x.note} sub={fmt(x.time)} side={currency(x.amount)} />
      ))}
      {!costs.length && <Empty>Belum ada pengeluaran pada periode ini.</Empty>}
    </Card>
  )
  const detail = (
    <details className="finance-details">
      <summary>Rincian dan ekspor</summary>
      {!a.role && permittedPage(a, 'margin') && <Link to="margin">HPP dan margin</Link>}
      {utilities}
      <Card title="Ringkasan">
        {rows.map(([t, v]) => (
          <Row name={t} key={t} side={currency(v)} />
        ))}
      </Card>
      <Card title="Riwayat transaksi">
        {[...sells, ...buys]
          .sort((a, b) => b.paid! - a.paid!)
          .map((o) => (
            <Row
              key={o.id}
              name={'#' + o.id}
              sub={fmt(o.paid!) + ' · ' + o.source}
              side={currency(o.total - (o.refunded ?? 0n))}
              to={'order/' + o.id}
            />
          ))}
        {!sells.length && !buys.length && <Empty>Belum ada transaksi pada periode ini.</Empty>}
      </Card>
    </details>
  )
  if (!a.role) {
    if (tab === 1)
      return (
        <>
          {periodPicker}
          {outlays}
        </>
      )
    const refunds = s.orders.filter(pendingCentralRefund)
    const amount = refunds.reduce((n, o) => n + refundDue(o), 0n)
    return (
      <>
        <div className="spread finance-controls">
          {periodPicker}
          {permittedPage(a, 'cost') && (
            <Link primary to="cost">
              Catat biaya
            </Link>
          )}
        </div>
        <Entrance as="section" className="branch-summary finance-summary">
          <div>
            Dana terverifikasi<b>{currency(values.cash)}</b>
          </div>
          <div>
            Pengeluaran<b>{currency(expenses)}</b>
          </div>
          <div>
            Refund tertunda saat ini<b>{currency(amount)}</b>
          </div>
        </Entrance>
        {compact && <ModuleLinks bankCount={proofs.length} />}
        {((!compact && proofs.length > 0 && permittedPage(a, 'reconcile')) ||
          (refunds.length > 0 && permittedPage(a, 'orders'))) && (
          <Entrance as="section" className="finance-tasks" aria-label="Perlu perhatian">
            {!compact && proofs.length > 0 && permittedPage(a, 'reconcile') && (
              <Row name="Periksa mutasi bank" side={proofs.length} to="reconcile" />
            )}
            {refunds.length > 0 && permittedPage(a, 'orders') && (
              <Row name="Refund tertunda" side={refunds.length} to="orders?tab=7&queue=refund" />
            )}
          </Entrance>
        )}
        {detail}
      </>
    )
  }
  const personal = sells.filter((o) => o.pos).reduce((n, o) => n + o.total - (o.refunded ?? 0n), 0n)
  return (
    <>
      <div className="spread finance-controls">
        {periodPicker}
        {a.role === 1 && <Link to="journal">Jurnal</Link>}
      </div>
      <Card title="Ringkasan">
        <Row name="Penerimaan POS" side={currency(personal)} />
        <Row name="Pembelian" side={currency(rows[1]![1])} />
        <Row name="Biaya" side={currency(expenses)} />
        <Row name="Margin pribadi setelah biaya" side={currency(values.personal - expenses)} />
        {a.role === 1 && (
          <>
            <Row name="Penerimaan tim" side={currency(values.cash - personal)} />
            <Row name="Margin distribusi" side={currency(values.distribution)} />
          </>
        )}
        <Row name="Potensi keuntungan" icon="ReceiptText" to="potential" />
        <Row name="Riwayat POS" icon="ReceiptText" to="history" />
        {a.role === 1 && <Row name="Voucher restok" icon="ReceiptText" to="voucher" />}
      </Card>
      {outlays}
      {detail}
    </>
  )
}
function Promos() {
  const { s, p, show, apply } = useScreen()
  return (
    <Card
      title="Promo pusat"
      extra={
        <button
          className="primary"
          onClick={() =>
            show(
              'Buat promo',
              <Form
                submit="Simpan promo"
                on={(d) => {
                  apply((draft) => {
                    const code = d.code!.trim().toUpperCase(),
                      pct = integer(d.pct)
                    ensure(
                      code && pct <= 100 && d.start! <= d.end! && !draft.promos.some((v) => v.code === code),
                      'Periksa kode, periode, atau persentase.',
                    )
                    draft.promos.unshift({
                      code,
                      pct,
                      min: rupiah(d.min),
                      cap: rupiah(d.cap),
                      quota: integer(d.quota),
                      active: true,
                      role: Number(d.role) as Role,
                      start: d.start!,
                      end: d.end!,
                      sku: d.sku === 'all' ? undefined : Number(d.sku),
                    })
                  })
                }}
              >
                <Field name="code" label="Kode" />
                <Field
                  name="role"
                  label="Penerima"
                  options={[1, 2, 3, 4, 6].map((i) => [String(i), personas[i]!])}
                />
                <Field
                  name="sku"
                  label="Produk"
                  options={[
                    ['all', 'Semua produk'] as [string, string],
                    ...s.goods.map((g) => [String(g.id), g.name] as [string, string]),
                  ]}
                  value="all"
                />
                <Field name="pct" type="number" label="Persentase" value={10} />
                <Field name="min" type="money" label="Minimum" value={0} />
                <Field name="cap" type="money" label="Batas potongan (0 tanpa batas)" value={0} />
                <Field name="quota" type="number" label="Kuota" value={100} />
                <Field name="start" type="date" label="Mulai" value={day()} />
                <Field name="end" type="date" label="Berakhir" />
              </Form>,
            )
          }
        >
          Buat promo
        </button>
      }
    >
      {p === 'promo' && <Link to="promolog">Riwayat promo</Link>}
      {s.promos.map((x) => (
        <Row
          key={x.code}
          name={x.code + ' · ' + x.pct + '%'}
          sub={personas[x.role] + ' · ' + dateText(x.start) + ' – ' + dateText(x.end)}
          side={
            x.active ? (x.end < day() ? 'Berakhir' : x.start > day() ? 'Terjadwal' : 'Aktif') : 'Nonaktif'
          }
          on={() =>
            show(
              x.code,
              <>
                <Row
                  name="Sisa kuota"
                  side={x.quota - s.orders.filter((o) => o.promo === x.code && consumesPromo(o)).length}
                />
                <Row name="Minimum" side={currency(x.min)} />
                <Form
                  submit="Simulasikan"
                  on={(d) => {
                    const base = rupiah(d.base)
                    ensure(base >= x.min, 'Belum mencapai minimum pembelian.')
                    const raw = (base * BigInt(x.pct)) / 100n,
                      part = x.cap > 0n && raw > x.cap ? x.cap : raw
                    show(
                      'Simulasi ' + x.code,
                      <>
                        <Row name="Potongan" side={currency(part)} />
                        <Row name="Setelah promo" side={currency(base - part)} />
                      </>,
                    )
                  }}
                >
                  <Field name="base" type="money" label="Subtotal produk yang memenuhi syarat" min={1} />
                </Form>
                {x.active && (
                  <button
                    className="btn"
                    onClick={() =>
                      apply((draft) => {
                        draft.promos.find((v) => v.code === x.code)!.active = false
                      })
                    }
                  >
                    Nonaktifkan
                  </button>
                )}
              </>,
            )
          }
        />
      ))}
    </Card>
  )
}
export function Office() {
  const { p } = useScreen()
  if (['inventory', 'moves', 'count', 'stock'].includes(p)) return <Inventory />
  if (p === 'voucher') return <Vouchers />
  if (p === 'journal') return <Books />
  if (p === 'import') return <Import />
  if (['promo', 'promolog'].includes(p)) return <Promos />
  if (['finance', 'cost', 'margin', 'reconcile', 'reports', 'ledger', 'liability', 'potential'].includes(p))
    return <Money />
  return <Procurement />
}
