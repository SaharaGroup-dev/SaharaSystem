import { financials, sale } from './finance'
import { Trends } from './directory'
import { useState } from 'react'
import {
  canMonitor,
  available,
  centralReview,
  centralProof,
  currency,
  fmt,
  personas,
  potential,
  sellerLabel,
  voucherBalance,
} from './domain'
import { permittedPage, messagesFor, sections, menu, title } from './navigation'
import { Card, Icon, Row, Filter, Link, Empty, useScreen } from './ui'
const shortcutIcons = [3, 0, 4, 2, 13, 14, 1, 7]
const pictures: Record<string, number> = {
  catalog: 3,
  basket: 15,
  orders: 1,
  incoming: 11,
  team: 2,
  invite: 2,
  packs: 10,
  pos: 7,
  inventory: 4,
  finance: 5,
  mail: 11,
  supply: 3,
  offers: 10,
  po: 1,
  all: 8,
  aff: 2,
}
export function MenuGrid({ full = false }: { full?: boolean }) {
  const { a, go } = useScreen(),
    [q, search] = useState('')
  if (full) {
    const groups = sections(a.role)
      .map((group) => ({
        ...group,
        entries: group.entries.filter(
          (e) => permittedPage(a, e.path) && e.label.toLowerCase().includes(q.trim().toLowerCase()),
        ),
      }))
      .filter((g) => g.entries.length)
    return (
      <>
        <div className={a.role ? 'menu-search' : 'inline'}>
          <button
            className={a.role ? 'btn' : 'link return-home'}
            onClick={() => go(a.role === 6 ? 'catalog' : 'home')}
          >
            {a.role === 6 ? 'Kembali ke Katalog' : 'Kembali ke Beranda'}
          </button>
          {!!a.role && <Filter value={q} on={search} placeholder="Cari menu" />}
        </div>
        {groups.map((group) => (
          <Card key={group.heading} title={group.heading}>
            {group.entries
              .filter((x) => !a.role || q.trim() || menu(a.role).includes(x.path))
              .map((x) => (
                <Row key={x.path} name={x.label} icon={x.icon} to={x.path} />
              ))}
            {!!a.role && !q.trim() && (
              <details className="more-tools">
                <summary>Tindakan lainnya</summary>
                {group.entries
                  .filter((x) => !menu(a.role).includes(x.path))
                  .map((x) => (
                    <Row key={x.path} name={x.label} icon={x.icon} to={x.path} />
                  ))}
              </details>
            )}
          </Card>
        ))}
        {!groups.length && <Empty>Menu tidak ditemukan.</Empty>}
      </>
    )
  }
  const items =
    a.role === 5
      ? ['supply', 'offers', 'po', 'finance']
      : a.role
        ? [
            ...menu(a.role)
              .filter((x) => !['home', 'alerts', 'account'].includes(x))
              .slice(0, 7),
            'all',
          ]
        : ['products', 'finance', 'suppliers', 'promo', 'communication', 'reports', 'ledger', 'all']
  return (
    <div className={a.role ? 'partner-menu' : 'short-only'}>
      <Card title="Menu">
        <div className="shortcuts">
          {items
            .filter((x) => permittedPage(a, x))
            .map((x, i) => (
              <button key={x} onClick={() => go(x)}>
                <img
                  alt=""
                  src={'/aset/icon' + ((a.role ? pictures[x] : shortcutIcons[i]) ?? i % 18) + '.webp'}
                />
                {x === 'ledger' ? 'Riwayat' : title(a.role, x)}
              </button>
            ))}
        </div>
      </Card>
    </div>
  )
}
export function Home() {
  const { s, a, apply, go, show } = useScreen(),
    r = a.role
  const my = s.orders.filter((o) => permittedPage(a, 'orders') && o.buyer === a.id)
  const todo = s.orders
  const pending = s.requests.filter((x) => x.kind === 'Pengajuan mitra' && x.status === 'Menunggu')
  const stats: [string, string | number, string][] = !r
    ? [
        ['orders?tab=1&queue=review', todo.filter(centralReview).length, 'Pesanan Perlu Ditinjau'],
        ['newInvite', pending.length, 'Pengajuan Mitra'],
        ['orders?tab=5&queue=proof', todo.filter(centralProof).length, 'Bukti Bayar Perlu Diverifikasi'],
      ]
    : r === 5
      ? [
          ['po', s.purchases.filter((x) => x.supplier === a.id && !x.closed).length, 'PO aktif'],
          ['offers', s.offers.filter((x) => s.supply[x.item]?.supplier === a.id).length, 'Penawaran'],
          ['supply', s.supply.filter((g) => g.supplier === a.id).length, 'Produk'],
        ]
      : [
          ['potential', a.hide ? '••••' : currency(potential(s, a.id)), 'Potensi bulan ini'],
          r === 1
            ? [
                'incoming',
                s.orders.filter(
                  (o) =>
                    o.seller === a.id &&
                    !o.pos &&
                    !o.shipped &&
                    !['Batal', 'Refund selesai'].includes(o.stage),
                ).length,
                'Pesanan masuk',
              ]
            : [
                'orders',
                my.filter((o) => !o.received && !['Batal', 'Refund selesai'].includes(o.stage)).length,
                'Pesanan aktif',
              ],
          r === 1
            ? [
                'inventory',
                s.goods.filter((g) => available(s, a.id, g.id) < g.limit).length,
                'Stok menipis',
              ]
            : r === 2
              ? ['team', s.accounts.filter((x) => canMonitor(a, x)).length, 'Anggota langsung']
              : [
                  'packs',
                  s.packs.filter(
                    (x) => x.to === a.id && x.status === 'Baru' && !x.viewed && x.expires > Date.now(),
                  ).length,
                  'Paket baru',
                ],
        ]
  const messages = messagesFor(s, a)
  const reflections = [
    ['Sesungguhnya beserta kesulitan ada kemudahan.', 'QS. Al-Insyirah · 6'],
    ['Sesungguhnya Allah beserta orang-orang yang sabar.', 'QS. Al-Baqarah · 153, penggalan'],
    ['Dan bahwa manusia hanya memperoleh apa yang telah diusahakannya.', 'QS. An-Najm · 39'],
  ]
  const wib = new Date(Date.now() + 25200000)
  const slot = Math.floor(wib.getTime() / 18000000)
  const [text, source] = reflections[(slot + (wib.getUTCDay() === 5 ? 0 : r)) % 3]!
  const sales = s.orders.filter((o) => o.seller === a.id && o.shipped && !o.pos)
  return (
    <>
      <button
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
      </button>
      <section className={'attention' + (r ? ' partner' : '') + (r === 5 ? ' supply-summary' : '')}>
        <div className="inline">
          <Icon name="ClipboardList" size={17} />
          <strong>{r ? personas[r] : 'Perlu perhatian'}</strong>
          {r > 0 && r < 5 && (
            <button
              onClick={() =>
                apply((_, x) => {
                  x.hide = !x.hide
                }, 'Tampilan potensi diperbarui.')
              }
            >
              {a.hide ? 'Tampilkan' : 'Sembunyikan'}
            </button>
          )}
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
      </section>
      {!r ? (
        <>
          <Trends />
          <Latest />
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
            <Card title="Pesanan terbaru" extra={<Link to="orders">Lihat semua</Link>}>
              {my.slice(0, 3).map((o) => (
                <Row
                  key={o.id}
                  name={'#' + o.id + ' · ' + sellerLabel(s, o)}
                  img={s.goods[o.lines[0]!.product]!.photo}
                  sub={fmt(o.time) + ' · ' + o.stage}
                  side={<strong>{currency(o.total)}</strong>}
                  to={'order/' + o.id}
                />
              ))}
              {!my.length && <Empty />}
            </Card>
          )}
          {r === 1 ? (
            <Card title={'Cabang ' + a.branch}>
              <Row name="Transaksi tim" side={currency(sales.reduce((n, o) => n + sale(o).net, 0n))} />
              <Row name="Margin distribusi" side={currency(financials(s, a.id).distribution)} />
              <Row name="Voucher restok" to="voucher" side={currency(voucherBalance(s, a.id))} />
              {permittedPage(a, 'incoming') && (
                <Link primary to="incoming">
                  Pesanan Masuk
                </Link>
              )}
            </Card>
          ) : r === 2 && permittedPage(a, 'team') ? (
            <Card title="Tim Saya">
              <Row name="Anggota langsung" side={s.accounts.filter((x) => canMonitor(a, x)).length} />
              <Row
                name="Penjualan pribadi"
                side={s.orders.filter((o) => o.seller === a.id && o.pos && o.paid).length + ' transaksi'}
              />
              <Link primary to="team">
                Tim Saya
              </Link>
            </Card>
          ) : (
            <Card title="Aktivitas">
              {messages.slice(0, 4).map((m) => (
                <Row
                  icon="Bell"
                  name={m.title}
                  sub={m.text}
                  key={m.id}
                  side={!a.read.includes(m.id) && <span className="tag">Baru</span>}
                  to={'message/' + m.id}
                />
              ))}
              {!messages.length && <Empty />}
            </Card>
          )}
        </div>
      )}
      <MenuGrid />
    </>
  )
}

export function Latest({ full = false }: { full?: boolean }) {
  const { s, a } = useScreen()
  if (a.role !== 0) return null
  const activity = s.messages
    .filter((m) => m.to.includes(a.id) && m.id > 1200)
    .map((m) => ({ name: m.title + ' · ' + m.text, sub: fmt(m.time), to: m.route }))
  activity.push(
    { name: 'Bukti diterima · #1108', sub: '8 menit lalu', to: 'order/1108' },
    { name: 'Dimas Putra bergabung', sub: '25 menit lalu', to: 'member/3' },
    { name: 'Penerimaan sebagian · Bumi Botanika', sub: '1 jam lalu', to: 'podetail/1' },
    { name: 'Pesanan #1103 dibuat', sub: '2 jam lalu', to: 'order/1103' },
  )
  return (
    <Card
      title={full ? undefined : 'Aktivitas terbaru'}
      extra={full ? undefined : <Link to="ledger">Riwayat</Link>}
    >
      {activity.slice(0, full ? activity.length : 3).map((entry, i) => (
        <Row key={i} icon="History" {...entry} />
      ))}
      {full && s.audit.slice(0, -1).map((entry, i) => <Row icon="History" key={i} name={entry} />)}
    </Card>
  )
}
