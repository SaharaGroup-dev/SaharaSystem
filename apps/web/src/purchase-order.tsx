import { dateText } from './controls'
import { useState, type ReactNode } from 'react'
import { available, currency, day, ensure, fmt, integer, normalizedPhone, rupiah, type PO } from './domain'
import { PurchaseLetter } from './documents'
import { log } from './audit'
import { Notice } from './readiness'
import { isLow, toLimit } from './stock'
import {
  closePO,
  createPO,
  matchPO,
  needsReason,
  payPO,
  poDue,
  poLines,
  purchaseStatus,
  receiveLines,
  recordBill,
  revisePO,
  settlePO,
} from './purchasing'
import {
  Empty,
  Field,
  Filter,
  Form,
  Icon,
  Print,
  Row,
  Quantity,
  useFilter,
  useScreen,
  type Data,
} from './ui'
import './catalog.css'
import './ordering.css'

export function ContactForm({ id }: { id: number }) {
  const { s, apply } = useScreen()
  const vendor = s.accounts[id]!
  return (
    <Form
      submit="Simpan kontak"
      on={(d) => {
        apply((draft, x) => {
          const phone = d.phone ?? ''
          ensure(
            !x.role &&
              (!phone ||
                (/^62\d{8,13}$/.test(normalizedPhone(phone)) &&
                  !draft.accounts.some(
                    (v) => v.id !== id && normalizedPhone(v.phone) === normalizedPhone(phone),
                  ))),
            'Periksa nomor WhatsApp.',
          )
          draft.accounts[id]!.phone = phone
          log(draft, x, 'Ubah kontak Supplier', vendor.name, { to: 'vendor/' + vendor.id })
        })
      }}
    >
      <Field label="Nomor WhatsApp" name="phone" value={vendor.phone} optional inputMode="tel" />
      <small>Kosongkan nomor untuk menonaktifkan pratinjau WhatsApp.</small>
    </Form>
  )
}

/** Satu PO untuk satu Supplier, dengan banyak produk. */
export function CreatePO() {
  const { s, apply, go } = useScreen()
  const vendors = s.accounts.filter((x) => x.role === 5 && x.active && !x.archived && x.verified !== false)
  const [vendor, pick] = useFilter('po-supplier', String(vendors[0]?.id ?? '')),
    [raw, write] = useFilter('po-isi', '{}'),
    [q, set] = useFilter('po-cari')
  const items: Record<number, number> = JSON.parse(raw)
  const goods = s.supply.filter((g) => g.supplier === Number(vendor)),
    chosen = goods.filter((g) => items[g.id]),
    low = goods.filter((g) => s.goods[g.product] && isLow(s, 0, s.goods[g.product]!))
  const total = chosen.reduce((n, g) => n + g.price * BigInt(items[g.id]!), 0n)
  const warnings = s.purchases.filter((o) => o.supplier === Number(vendor)).flatMap((o) => o.reviews ?? [])
  const put = (next: Record<number, number>) => write(JSON.stringify(next))
  if (!vendors.length) return <Empty>Belum ada Supplier aktif.</Empty>
  return (
    <section className="card pack-form">
      <Form
        submit={chosen.length ? 'Buat PO ' + currency(total) : 'Pilih produk'}
        footer={
          <div className="checkout-total">
            <span>
              {chosen.length} produk, {chosen.reduce((n, g) => n + items[g.id]!, 0)} unit
            </span>
            <strong>{currency(total)}</strong>
          </div>
        }
        on={(d) => {
          ensure(chosen.length, 'Pilih minimal satu produk.')
          let id = 0
          apply(
            (draft, x) => {
              id = createPO(draft, x, {
                lines: chosen.map((g) => ({
                  item: g.id,
                  qty: items[g.id]!,
                  link: g.product < 0 ? integer(d['link' + g.id], 0) : undefined,
                })),
              }).id
            },
            'PO dibuat.',
            undefined,
            { raise: true },
          )
          put({})
          go('podetail/' + id)
        }}
      >
        <label>
          Supplier
          <select
            value={vendor}
            onChange={(e) => {
              pick(e.target.value)
              put({})
            }}
          >
            {vendors.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        {!!warnings.length && (
          <details>
            <summary>Catatan internal Supplier · {warnings.length}</summary>
            {warnings.map((w, i) => (
              <Row key={i} name={w.reason} sub={w.note} />
            ))}
          </details>
        )}
        {!!low.length && (
          <div className="spread">
            <span>{low.length} produk menipis di Pusat</span>
            <button
              type="button"
              className="btn"
              onClick={() =>
                put({
                  ...items,
                  ...Object.fromEntries(low.map((g) => [g.id, toLimit(s, 0, s.goods[g.product]!)])),
                })
              }
            >
              Isi jumlah usulan
            </button>
          </div>
        )}
        {goods.length > 8 && <Filter value={q} on={set} placeholder="Cari produk Supplier" />}
        <div className="pack-goods">
          {goods
            .filter((g) => (g.name + ' ' + g.sku).toLowerCase().includes(q.toLowerCase()))
            .map((g) => {
              const own = s.goods[g.product],
                n = items[g.id] ?? 0
              return (
                <div key={g.id} className="pack-item" data-on={n > 0 || undefined}>
                  <img src={g.photo ?? own?.photo ?? '/aset/p0.webp'} alt="" />
                  <span>
                    <strong>{g.name}</strong>
                    <small>
                      {currency(g.price)} per {g.unit}
                    </small>
                    <small className={own && isLow(s, 0, own) ? 'warn-text' : undefined}>
                      {own ? 'Stok Pusat ' + available(s, 0, own.id) : 'Belum ada di katalog Pusat'}
                    </small>
                  </span>
                  <Quantity
                    name={g.name}
                    value={n}
                    label={'Tambah ' + g.name}
                    on={(v) => put({ ...items, [g.id]: v })}
                  >
                    Tambah
                  </Quantity>
                </div>
              )
            })}
        </div>
        {!goods.length && <Empty>Supplier ini belum mengisi katalog.</Empty>}
        {chosen
          .filter((g) => g.product < 0)
          .map((g) => (
            <Field
              key={g.id}
              name={'link' + g.id}
              label={'Padanan ' + g.name + ' di katalog Pusat'}
              options={s.goods.map((x) => [String(x.id), x.name])}
            />
          ))}
      </Form>
    </section>
  )
}

function Receive({ po }: { po: PO }) {
  const { s, apply } = useScreen()
  const lines = poLines(po).filter((l) => l.qty > l.got)
  const [bad, count] = useState<Record<number, number>>({}),
    [good, take] = useState<Record<number, number>>({})
  const broken = Object.values(bad).some((n) => n > 0)
  const number = (e: { target: HTMLInputElement }, most: number) =>
    Math.min(most, Number(e.target.value.replace(/\D/g, '')))
  return (
    <Form
      submit="Terima barang"
      on={(d) => {
        apply(
          (draft, x) =>
            receiveLines(draft, x, draft.purchases.find((y) => y.id === po.id)!, {
              lines: lines.map((l) => ({
                item: l.item,
                good: integer(d['good' + l.item] || 0, 0),
                bad: integer(d['bad' + l.item] || 0, 0),
              })),
              freight: rupiah(d.fee || 0),
              reference: d.event!,
              note: d.note,
              photo: d.photo,
            }),
          'Barang diterima dan stok Pusat bertambah.',
          undefined,
          { raise: true },
        )
      }}
    >
      {lines.map((l) => {
        const g = s.supply[l.item]!,
          left = l.qty - l.got,
          broke = bad[l.item] ?? 0
        return (
          <fieldset className="arrival" key={l.item}>
            <legend>
              {g.name}, sisa {left} {g.unit}
            </legend>
            <label>
              Jumlah baik
              <input
                name={'good' + l.item}
                inputMode="numeric"
                value={Math.min(good[l.item] ?? left, left - broke)}
                onFocus={(e) => e.target.select()}
                onChange={(e) => take({ ...good, [l.item]: number(e, left - broke) })}
              />
            </label>
            <label>
              Jumlah rusak
              <input
                name={'bad' + l.item}
                inputMode="numeric"
                value={broke}
                onFocus={(e) => e.target.select()}
                onChange={(e) => count({ ...bad, [l.item]: number(e, left) })}
              />
            </label>
          </fieldset>
        )
      })}
      {broken && (
        <>
          <Notice>Barang rusak masuk karantina, tidak ditagih, dan tetap ditunggu gantinya.</Notice>
          <Field name="note" label="Kerusakan" placeholder="Contoh, botol pecah saat dibongkar" />
          <Field name="photo" type="file" accept="image/*" label="Foto kerusakan" optional />
        </>
      )}
      <Field name="event" label="Referensi penerimaan" hint="Nomor surat jalan." />
      <Field name="fee" type="money" label="Biaya angkut pembelian" value={0} />
    </Form>
  )
}
function Pay({ po }: { po: PO }) {
  const { apply } = useScreen()
  const m = matchPO(po),
    ready = m.received - m.paid
  const [amount, type] = useState(ready > 0n && ready <= m.open ? ready : m.open)
  const why = needsReason(po, amount)
  return (
    <Form
      submit="Catat pembayaran"
      on={(d) => {
        apply(
          (draft, x) =>
            payPO(draft, x, draft.purchases.find((y) => y.id === po.id)!, {
              amount: rupiah(d.amount),
              date: d.date!,
              reference: d.reference!,
              proof: d.file,
              reason: d.reason,
            }),
          'Pembayaran dicatat.',
          undefined,
          { raise: true },
        )
      }}
    >
      <Match po={po} />
      <div
        onInput={(e) => {
          const input = e.target as HTMLInputElement
          if (input.name === 'amount') type(BigInt(input.value.replace(/\D/g, '') || 0))
        }}
      >
        <Field name="amount" type="money" min={1} label="Dibayar" value={amount} />
      </div>
      <Field name="date" type="date" label="Tanggal transfer" value={day()} />
      <Field name="reference" label="Referensi mutasi" />
      <Field name="file" type="file" label="Bukti transfer" />
      {why && (
        <>
          <Notice>{why}</Notice>
          <Field name="reason" label="Alasan pembayaran" placeholder="Minimal 5 karakter" />
        </>
      )}
    </Form>
  )
}
/** Tiga angka yang harus cocok sebelum uang keluar. */
function Match({ po }: { po: PO }) {
  const m = matchPO(po)
  return (
    <dl className="match">
      {(
        [
          ['Dipesan', m.ordered],
          ['Diterima', m.received],
          ['Ditagih', m.billed],
          ['Dibayar', m.paid],
        ] as const
      ).map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{name === 'Ditagih' && !po.bills?.length ? 'Belum ada' : currency(value)}</dd>
        </div>
      ))}
    </dl>
  )
}

export function PurchasePage() {
  const { s, a, id, show, apply } = useScreen()
  const central = !a.role
  const po = s.purchases.find((v) => v.id === id && (central || v.supplier === a.id))
  if (!po) return <Empty kind="denied">Pesanan ini tidak tersedia untuk akun Anda.</Empty>
  const m = matchPO(po),
    lines = poLines(po),
    vendor = s.accounts[po.supplier]!,
    many = lines.length > 1
  const change = (label: string, run: (v: PO, d: Data) => void, fields: ReactNode) =>
    show(
      label,
      <Form
        submit={label}
        on={(d) => {
          apply(
            (draft, x) => {
              ensure(!x.role, 'Hanya pusat.')
              const target = draft.purchases.find((y) => y.id === id)!,
                before = currency(poDue(target))
              run(target, d)
              log(draft, x, label, 'PO #' + id, {
                to: 'podetail/' + id,
                before,
                after: currency(poDue(target)),
                reason: d.note,
              })
            },
            'PO diperbarui.',
            undefined,
            { raise: true },
          )
        }}
      >
        {fields}
      </Form>,
    )
  const reason = <Field label="Alasan atau referensi" name="note" />
  const acts: Record<string, () => void> = {}
  if (central) {
    if (!po.closed) acts['Terima barang'] = () => show('Terima barang', <Receive po={po} />)
    if (po.refund > 0n)
      acts['Terima refund'] = () => change('Terima refund', (v, d) => settlePO(a, v, d.note!), reason)
    if (m.gap < 0n || !po.bills?.length)
      acts['Catat tagihan'] = () =>
        show(
          'Catat tagihan',
          <Form
            submit="Catat tagihan"
            on={(d) => {
              apply(
                (draft, x) =>
                  recordBill(draft, x, draft.purchases.find((y) => y.id === id)!, {
                    number: d.number!,
                    date: d.date!,
                    amount: rupiah(d.amount),
                    file: d.file,
                  }),
                'Tagihan dicatat.',
                undefined,
                { raise: true },
              )
            }}
          >
            <Field name="number" label="Nomor tagihan" />
            <Field name="date" type="date" label="Tanggal tagihan" value={day()} />
            <Field
              name="amount"
              type="money"
              min={1}
              label="Nilai tagihan"
              value={m.received > m.billed ? m.received - m.billed : undefined}
              hint={'Barang yang sudah diterima senilai ' + currency(m.received) + '.'}
            />
            <Field name="file" type="file" label="Berkas tagihan" optional />
          </Form>,
        )
    if (m.open > 0n) acts['Catat pembayaran'] = () => show('Catat pembayaran', <Pay po={po} />)
  }
  // Setelah barang lengkap, urutannya: refund, tagihan, lalu pembayaran.
  const main = Object.keys(acts)[0]
  const step = !central
    ? po.closed
      ? 'Pesanan ini sudah ditutup.'
      : 'Kirim ' + (po.qty - po.got) + ' unit yang belum diterima Pusat.'
    : !po.closed
      ? 'Menunggu ' + vendor.name + ' mengirim ' + (po.qty - po.got) + ' unit.'
      : po.refund > 0n
        ? 'Supplier perlu mengembalikan ' + currency(po.refund) + '.'
        : m.open > 0n
          ? po.bills?.length
            ? 'Bayar sisa ' + currency(m.open) + '.'
            : 'Catat tagihan dari ' + vendor.name + '.'
          : 'Pesanan selesai dan lunas.'
  return (
    <section className="card po-page">
      <div className="spread">
        <h2>PO #{po.id}</h2>
        <span className={'tag' + (po.closed ? '' : ' warn')}>{purchaseStatus(po)}</span>
      </div>
      <p className="order-next" data-mine={(central ? po.closed && (m.open > 0n || po.refund > 0n) : !po.closed) || undefined}>
        <Icon name={po.closed ? 'ListChecks' : 'Truck'} />
        <span>
          <strong>{central ? vendor.name : 'Untuk ARASS & Co Pusat'}</strong>
          {step}
        </span>
      </p>
      {lines.map((l) => {
        const g = s.supply[l.item]!
        return (
          <Row
            key={l.item}
            img={g.photo ?? s.goods[g.product]?.photo ?? '/aset/p0.webp'}
            name={g.name}
            sub={
              <>
                {l.got} dari {l.qty} diterima
                {l.bad > 0 && ', ' + l.bad + ' rusak'} · {currency(l.cost)}
                {central && !po.closed && many && (
                  <button
                    className="link inline-link"
                    onClick={() =>
                      change(
                        'Revisi PO',
                        (v, d) => revisePO(a, v, integer(d.qty), rupiah(d.price), d.note!, l.item),
                        <>
                          <Row name={g.name} side={l.got + ' sudah diterima'} />
                          <Field name="qty" type="number" min={1} label="Jumlah" value={l.qty} />
                          <Field name="price" type="money" label="Harga satuan" value={l.cost} />
                          {reason}
                        </>,
                      )
                    }
                  >
                    Revisi
                  </button>
                )}
              </>
            }
            side={currency(l.cost * BigInt(l.qty))}
          />
        )
      })}
      <Match po={po} />
      {po.refund > 0n && <Row name="Refund tertunda" side={currency(po.refund)} />}
      {central && !!po.bills?.length && m.gap !== 0n && (
        <Notice>
          Tagihan {m.gap > 0n ? 'lebih' : 'kurang'} {currency(m.gap < 0n ? -m.gap : m.gap)} dari barang yang
          diterima.
        </Notice>
      )}
      {central && !vendor.phone && (
        <Notice action="Lengkapi kontak" on={() => show('Kontak Supplier', <ContactForm id={vendor.id} />)}>
          Nomor WhatsApp {vendor.name} belum ada.
        </Notice>
      )}
      {central && (
        <div className={'order-actions' + (main ? ' has-main' : '')}>
          {Object.entries(acts).map(([name, run]) => (
            <button key={name} className={name === main ? 'primary' : 'btn'} onClick={run}>
              {name}
            </button>
          ))}
          {!po.closed && (
            <>
              {!many && (
                <button
                  className="btn"
                  onClick={() =>
                    change(
                      'Revisi PO',
                      (v, d) => revisePO(a, v, integer(d.qty), rupiah(d.price), d.note!),
                      <>
                        <Field name="qty" type="number" min={1} label="Jumlah" value={po.qty} />
                        <Field name="price" type="money" label="Harga satuan" value={po.cost} />
                        {reason}
                      </>,
                    )
                  }
                >
                  Revisi PO
                </button>
              )}
            </>
          )}
        </div>
      )}
      <PurchaseLetter po={po} />
      {po.payments?.map((x) => (
        <Row
          key={x.reference}
          icon="Banknote"
          name={'Dibayar ' + currency(x.amount)}
          sub={x.date + ' · ' + x.reference + (central && x.reason ? ' · ' + x.reason : '')}
          on={
            x.proof.startsWith('data:image') || x.proof.startsWith('/')
              ? () => show('Bukti transfer', <img className="proof-image" src={x.proof} alt="Bukti transfer" />)
              : undefined
          }
        />
      ))}
      {po.bills?.map((x) => (
        <Row key={x.number} icon="FileText" name={'Tagihan ' + x.number} sub={dateText(x.date)} side={currency(x.amount)} />
      ))}
      {po.damages?.map((x, i) => (
        <Row
          key={i}
          icon="TriangleAlert"
          name={x.qty + ' ' + s.supply[x.item]!.name + ' rusak'}
          sub={fmt(x.at) + ' · ' + x.note}
          on={
            x.photo
              ? () => show('Foto kerusakan', <img className="proof-image" src={x.photo} alt={x.note} />)
              : undefined
          }
        />
      ))}
      {central && !po.closed && (
        <button
          className="link danger"
          onClick={() => change('Tutup sisa', (v, d) => closePO(a, v, d.note!), reason)}
        >
          Tutup sisa
        </button>
      )}
      {central && (
        <details>
          <summary>Catatan internal Supplier</summary>
          {po.reviews?.map((r, i) => (
            <Row name={r.reason} key={i} sub={r.note} side={fmt(r.at)} />
          ))}
          <Form
            submit="Catat evaluasi"
            on={(data) => {
              apply((d, x) => {
                const v = d.purchases.find((x) => x.id === id)!
                ;(v.reviews ??= []).unshift({ reason: data.reason!, note: data.note!, at: Date.now() })
                log(d, x, 'Evaluasi pasokan', 'PO #' + id, {
                  to: 'podetail/' + id,
                  reason: data.reason + '. ' + data.note,
                })
              })
            }}
          >
            <Field
              name="reason"
              label="Kategori"
              options={['Komunikasi', 'Keterlambatan', 'Kondisi barang', 'Lainnya']}
            />
            <Field label="Catatan khusus pusat" name="note" type="textarea" />
          </Form>
        </details>
      )}
      <details>
        <summary>Riwayat versi</summary>
        {po.history?.map((h, i) => (
          <Row
            key={i}
            name={h.event}
            sub={
              fmt(h.at) +
              ' · ' +
              (many ? s.supply[h.item ?? po.item]!.name + ' ' : '') +
              h.qty +
              ' × ' +
              currency(h.unit)
            }
            side={central ? 'Angkut ' + currency(h.freight) : currency(BigInt(h.qty) * h.unit)}
          />
        ))}
        {po.settlements?.map((t) => (
          <Row
            key={t.reference}
            name="Refund diterima"
            sub={fmt(t.at) + (central ? ' · ' + t.reference : '')}
            side={currency(t.amount)}
          />
        ))}
        {[...po.versions, ...(po.history?.length ? [] : po.events)].map((t, i) => (
          <p key={i}>{t}</p>
        ))}
      </details>
      <Print />
    </section>
  )
}
