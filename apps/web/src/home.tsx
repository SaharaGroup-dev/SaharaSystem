import { Entrance } from './entrance'
import { MenuGrid } from './admin'
import { financials, sale } from './finance'
import { Trends } from './directory'
import {
  canMonitor,
  reflectionIndex,
  available,
  centralReview,
  centralProof,
  currency,
  fmt,
  potential,
  sellerLabel,
  voucherBalance,
} from './domain'
import { permittedPage, messagesFor } from './navigation'
import { Card, Icon, Row, Link, Empty, useScreen } from './ui'
type Stat = [path: string, value: number, label: string]
export function Home() {
  const { s, a, go, show } = useScreen(),
    r = a.role
  const orders = s.orders.filter(
    (o) => permittedPage(a, 'orders') && (r === 1 ? o.seller === a.id && !o.pos : o.buyer === a.id),
  )
  const unpaid = s.orders.filter((o) => o.buyer === a.id && o.stage === 'Menunggu pembayaran').length
  const low = s.goods.filter((g) => available(s, a.id, g.id) < g.limit).length
  const todo = s.orders
  const pending = s.requests.filter((x) => x.kind === 'Pengajuan mitra' && x.status === 'Menunggu')
  const stats: Stat[] = !r
    ? [
        ['orders?tab=1&queue=review', todo.filter(centralReview).length, 'Tinjau pesanan'],
        ['members?tab=5&kind=Pengajuan+mitra', pending.length, 'Pengajuan mitra'],
        ['orders?tab=5&queue=proof', todo.filter(centralProof).length, 'Cek pembayaran'],
      ]
    : r === 5
      ? [
          ['po', s.purchases.filter((x) => x.supplier === a.id && !x.closed).length, 'Perlu dikirim'],
          ['offers', s.offers.filter((x) => s.supply[x.item]?.supplier === a.id).length, 'Penawaran'],
          ['supply', s.supply.filter((g) => g.supplier === a.id).length, 'Produk'],
        ]
      : [
          ...(r === 1
            ? ([
                [
                  'incoming',
                  orders.filter((o) => !o.shipped && !['Batal', 'Refund selesai'].includes(o.stage)).length,
                  'Pesanan Masuk',
                ],
              ] satisfies Stat[])
            : []),
          ['orders?status=Menunggu+pembayaran', unpaid, 'Perlu dibayar'],
          ...(r === 2
            ? ([
                [
                  'orders?status=Dikirim',
                  orders.filter((o) => o.stage === 'Dikirim').length,
                  'Perlu diterima',
                ],
              ] satisfies Stat[])
            : []),
          ['inventory', low, 'Stok menipis'],
          ...(r > 2
            ? ([
                [
                  'packs',
                  s.packs.filter(
                    (x) => x.to === a.id && x.status === 'Baru' && !x.viewed && x.expires > Date.now(),
                  ).length,
                  'Paket baru',
                ],
              ] satisfies Stat[])
            : []),
        ]
  const reflections = [
    ['Sesungguhnya beserta kesulitan ada kemudahan.', 'QS. Al-Insyirah · 6'],
    ['Sesungguhnya Allah beserta orang-orang yang sabar.', 'QS. Al-Baqarah · 153, penggalan'],
    ['Dan bahwa manusia hanya memperoleh apa yang telah diusahakannya.', 'QS. An-Najm · 39'],
  ]
  const [text, source] = reflections[reflectionIndex(Date.now(), a.id, reflections.length)]!
  return (
    <>
      <Entrance as="button"
        className="reflection"
        onClick={() =>
          show(
            'Renungan hari ini',
            <>
              <p>“{text}”</p>
              <small>{source}</small>
            </>,
          )
        }
      >
        <span>
          <Icon name="BookOpen" size={17} />
          Renungan hari ini
        </span>
        <b>“{text}”</b>
        <small>{source}</small>
      </Entrance>
      <Entrance as="section" className="attention">
        <div className="inline">
          <Icon name="ClipboardList" size={17} />
          <strong>Perlu perhatian</strong>
        </div>
        <img src="/aset/tray.webp" alt="" />
        <div className="counters">
          {stats
            .filter(([path]) => permittedPage(a, path))
            .map(([path, value, label]) => (
              <button key={path} onClick={() => go(path)}>
                <b>{value}</b>
                <span>
                  {label}
                  <Icon name="ChevronRight" size={14} />
                </span>
              </button>
            ))}
        </div>
      </Entrance>
      <MenuGrid />
      {!r ? (
        <>
          <Trends />
          <div className="desktop-latest">
            <Latest />
          </div>
        </>
      ) : r === 5 ? (
        <Card
          title="Stok pusat"
          extra={
            <Link primary to="newOffer">
              Ajukan Penawaran
            </Link>
          }
        >
          {s.supply
            .filter((g) => g.supplier === a.id && g.product >= 0)
            .sort((x, y) => x.product - y.product)
            .map((g) => (
              <Row key={g.id} name={g.name} side={String(s.stock['0:' + g.product] ?? 0) + ' ' + g.unit} />
            ))}
        </Card>
      ) : (
        <div className="columns">
          {permittedPage(a, 'orders') && (
            <Card
              title={r === 1 ? 'Pesanan Masuk terbaru' : 'Pesanan terbaru'}
              extra={<Link to={r === 1 ? 'incoming' : 'orders'}>Lihat semua</Link>}
            >
              {orders.slice(0, 3).map((o) => (
                <Row
                  key={o.id}
                  name={'#' + o.id + ' · ' + (r === 1 ? s.accounts[o.buyer]!.name : sellerLabel(s, o))}
                  img={s.goods[o.lines[0]!.product]!.photo}
                  sub={fmt(o.time) + ' · ' + o.stage}
                  side={<strong>{currency(o.total)}</strong>}
                  to={'order/' + o.id}
                />
              ))}
              {!orders.length && <Empty>Belum ada pesanan.</Empty>}
            </Card>
          )}
          <Figures />
        </div>
      )}
    </>
  )
}

// Angka usaha dipisah dari Perlu perhatian supaya antrean kerja tidak bercampur dengan nominal.
function Figures() {
  const { s, a, apply, go } = useScreen()
  const sales = s.orders.filter((o) => o.seller === a.id && o.shipped && !o.pos)
  const tills = s.orders.filter((o) => o.seller === a.id && o.pos && o.paid).length
  return (
    <Card
      title="Ringkasan usaha"
      extra={
        <button
          className="square"
          aria-label="Sembunyikan nominal"
          aria-pressed={!!a.hide}
          onClick={() =>
            apply(
              (_, x) => {
                x.hide = !x.hide
              },
              a.hide ? 'Nominal ditampilkan.' : 'Nominal disembunyikan.',
            )
          }
        >
          <Icon name="Eye" />
        </button>
      }
    >
      <button className="figure-main" onClick={() => go('potential')}>
        <span>Potensi bulan ini</span>
        <b>{a.hide ? '••••••' : currency(potential(s, a.id))}</b>
      </button>
      {a.role === 1 && (
        <>
          <Row name="Transaksi tim" side={currency(sales.reduce((n, o) => n + sale(o).net, 0n))} />
          <Row name="Margin distribusi" side={currency(financials(s, a.id).distribution)} />
          <Row name="Voucher restok" to="voucher" side={currency(voucherBalance(s, a.id))} />
        </>
      )}
      <Row name="Penjualan POS" to="history" side={tills + ' transaksi'} />
      {a.role === 2 && permittedPage(a, 'team') && (
        <Row
          name="Anggota langsung"
          to="team"
          side={s.accounts.filter((x) => canMonitor(a, x)).length + ' orang'}
        />
      )}
    </Card>
  )
}

export function Latest({ full = false }: { full?: boolean }) {
  const { s, a } = useScreen()
  if (a.role !== 0) return null
  const activity = [
    ...messagesFor(s, a)
      .filter((m) => /^(order|application|member|podetail|sdetail|review)\//.test(m.route))
      .map((m) => ({
        name:
          m.text === 'Verifikasi' ? 'Bukti diterima · #' + m.route.split('/')[1] : m.title + ' · ' + m.text,
        at: m.time,
        to: m.route,
      })),
    ...s.moves
      .filter((m) => m.owner === a.id && permittedPage(a, 'inventory'))
      .map((m) => ({
        name: m.reason + ' · ' + s.goods[m.product]!.name + ' (' + (m.qty > 0 ? '+' : '') + m.qty + ')',
        at: m.time,
        to: 'inventory?tab=1',
      })),
    ...s.expenses
      .filter((e) => e.owner === a.id && permittedPage(a, 'finance'))
      .map((e) => ({ name: 'Pengeluaran · ' + e.note, at: e.time, to: 'finance' })),
    ...s.purchases.flatMap((o) =>
      permittedPage(a, 'podetail')
        ? (o.history ?? []).map((h) => ({
            name: 'PO #' + o.id + ' · ' + h.event,
            at: h.at,
            to: 'podetail/' + o.id,
          }))
        : [],
    ),
  ].sort((a, b) => b.at - a.at)
  return (
    <Card
      title={full ? undefined : 'Aktivitas terbaru'}
      extra={full ? undefined : <Link to="ledger">Riwayat</Link>}
    >
      {activity.slice(0, full ? activity.length : 3).map((entry, i) => (
        <Row
          key={i}
          icon={full ? 'History' : undefined}
          name={entry.name}
          to={entry.to}
          sub={
            fmt(entry.at) +
            ' · ' +
            new Date(entry.at).toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
              timeZone: 'Asia/Jakarta',
            }) +
            ' WIB'
          }
        />
      ))}
      {!activity.length && <Empty>Belum ada aktivitas.</Empty>}
    </Card>
  )
}
