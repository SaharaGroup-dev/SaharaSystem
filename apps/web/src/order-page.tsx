import { useState } from 'react'
import {
  blocked,
  canRead,
  change,
  currency,
  fmt,
  outstanding,
  paidIn,
  sellerLabel,
  sentAt,
  closeAfterDays,
  subtotal,
  type Order,
} from './domain'
import { PrinterStatus } from './local-printer'
import { isPartner } from './messaging'
import { nextStep, reorder, timeline } from './orders'
import { PaymentTools } from './payments'
import { BankForm, BankLine, Notice } from './readiness'
import { remindBank } from './sales'
import { DocumentActions } from './transaction-documents'
import { Card, Empty, Field, FilePreview, Form, Icon, Link, Row, useScreen, type Data } from './ui'
import './ordering.css'

/** Label tombol berubah mengikuti selisih, jadi penjual tahu akibatnya sebelum menekan. */
function VerifyTransfer({ o, perform }: { o: Order; perform: (label: string, d: Data) => void }) {
  const due = outstanding(o),
    [value, type] = useState(String(o.amount ?? due))
  const got = /^\d+$/.test(value) ? BigInt(value) : 0n,
    gap = o.pos ? 0n : got - due
  return (
    <Form
      submit={
        o.pos
          ? 'Dana ' + currency(o.total) + ' masuk, serahkan barang'
          : !gap || !got
            ? 'Verifikasi transfer'
            : gap < 0n
              ? 'Catat dan tagih sisa ' + currency(-gap)
              : 'Lunas, kembalikan kelebihan ' + currency(gap)
      }
      on={(d) => {
        perform('Verifikasi transfer', {
          ...d,
          ...(gap ? { difference: gap < 0n ? 'tagih' : 'kembalikan' } : {}),
        })
      }}
    >
      <Row
        name={paidIn(o) ? 'Sisa tagihan' : 'Tagihan'}
        side={<strong>{currency(o.pos ? o.total : due)}</strong>}
      />
      <label>
        Nominal transfer
        <input
          name="amount"
          type="number"
          min={0}
          required
          value={value}
          onChange={(e) => type(e.target.value)}
        />
      </label>
      <Field
        label="Referensi mutasi"
        name="reference"
        hint="Nomor referensi pada mutasi bank. Satu mutasi hanya bisa dipakai sekali."
      />
      {gap < 0n && !!got && (
        <Notice>Dana kurang {currency(-gap)}. Pembeli akan diminta membayar sisanya.</Notice>
      )}
      {gap > 0n && (
        <Notice>Dana lebih {currency(gap)}. Pesanan tetap lunas dan kelebihannya masuk daftar refund.</Notice>
      )}
    </Form>
  )
}
/** Langkah berikutnya, siapa yang bertindak, dan sampai mana pesanan berjalan. */
function OrderStatus({ o }: { o: Order }) {
  const { s, a } = useScreen()
  const step = nextStep(s, o, a.id)
  const closed =
    ['Selesai', 'Batal', 'Refund selesai'].includes(o.stage) && !step.text.startsWith('Menunggu')
  return (
    <div className="order-status">
      <p className="order-next" data-mine={step.mine || undefined}>
        <Icon name={step.mine ? 'ListChecks' : 'Clock'} />
        <span>
          <strong>{step.mine ? 'Giliran Anda' : closed ? 'Sudah ditutup' : 'Sedang ditunggu'}</strong>
          {step.text}
          {step.until && <small>Batal otomatis {fmt(step.until)} bila belum dibayar.</small>}
        </span>
      </p>
      <ol className="order-track" aria-label="Perjalanan pesanan">
        {timeline(o).map((x) => (
          <li key={x.name} data-state={x.state} aria-current={x.state === 'now' ? 'step' : undefined}>
            <b>{x.name}</b>
            <small>{x.at ? fmt(x.at) : ''}</small>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function OrderPage() {
  const [opened] = useState(() => Date.now())
  const { s, a, id, p, compact, apply, show, go, say } = useScreen(),
    o = s.orders.find((x) => x.id === id && canRead(a, x))
  if (!o) return <Empty kind="denied">Pesanan tidak tersedia untuk akun ini.</Empty>
  const own = o.seller === a.id,
    buyer = o.buyer === a.id
  const queue: number[] = JSON.parse(sessionStorage.getItem('review:' + a.id) ?? '[]'),
    at = queue.indexOf(id)
  const next = () => {
    if (at + 1 >= queue.length) {
      sessionStorage.removeItem('review:' + a.id)
      go(a.role ? 'incoming' : 'orders?tab=1')
    } else go('order/' + queue[at + 1])
  }
  const perform = (label: string, d: Data = {}) =>
    apply(
      (draft, x) => {
        change(draft, x, draft.orders.find((v) => v.id === id)!, label, d)
      },
      'Status pesanan diperbarui.',
      'order/' + id,
      { raise: true },
    )
  function proposal(order: Order) {
    const q = order.proposal
    if (!q || order.stage !== 'Konfirmasi ongkir') return null
    const delta = order.total - q.previousTotal
    return (
      <section className="order-note">
        <strong>Usulan dari {order.redirected ? 'Pusat' : sellerLabel(s, order)}</strong>
        <p>{q.reason}</p>
        <Row name={q.initial ? 'Subtotal sebelumnya' : 'Total sebelumnya'} side={currency(q.previousTotal)} />
        <Row name="Ongkir" side={(q.initial ? '' : currency(q.previousFee) + ' → ') + currency(order.fee)} />
        <Row name="Selisih" side={(delta > 0n ? '+' : '') + currency(delta)} />
        <Row name="Total jika disetujui" side={<strong>{currency(order.total)}</strong>} />
        {buyer && (
          <small>
            Tutup untuk meninjau nanti. Pilih Batalkan pada detail jika tidak ingin melanjutkan pesanan.
          </small>
        )}
      </section>
    )
  }
  if (
    p === 'proof' &&
    (!o.charge || o.paid !== undefined) &&
    !o.cancelRequest &&
    buyer &&
    ['Menunggu pembayaran', 'Verifikasi'].includes(o.stage)
  ) {
    return (
      <Card title={'Pesanan #' + id}>
        <Row name="Total" side={<strong>{currency(outstanding(o))}</strong>} />
        <Form
          submit="Simpan"
          on={(d) => {
            perform('Kirim bukti', d)
          }}
        >
          <Field name="file" type="file" label="Foto bukti transfer" />
          <Field name="amount" type="money" label="Nominal transfer" value={outstanding(o)} />
        </Form>
      </Card>
    )
  }
  function panel(label: string) {
    if (label === 'Verifikasi transfer') return <VerifyTransfer o={o!} perform={perform} />
    return (
      <Form
        submit={label}
        on={(d) => {
          perform(label, d)
        }}
      >
        {label === 'Kirim bukti' && <Field label="Foto atau PDF bukti" type="file" name="file" />}
        {label === 'Kirim bukti' && (
          <Field type="money" label="Nominal transfer" name="amount" value={outstanding(o!)} />
        )}
        {label === 'Selesaikan pengiriman' && (
          <>
            <p>
              Pembeli belum mengonfirmasi selama {closeAfterDays} hari. Tutup hanya bila kurir sudah menyerahkan
              barang.
            </p>
            <Field label="Diterima oleh" name="note" hint="Nama penerima pada bukti kurir." />
            <Field label="Bukti terima" name="file" type="file" />
          </>
        )}
        {label === 'Catat serah terima' && (
          <>
            <Field label="Nama pengambil" name="recipient" value={s.accounts[o!.buyer]?.name} />
            <Field label="Foto serah terima" name="file" type="file" />
          </>
        )}
        {label === 'Kembalikan kelebihan' && (
          <>
            <p>Kembalikan {currency(o!.overpaid!.amount)} ke rekening pembeli, lalu simpan buktinya.</p>
            <Field name="note" label="Referensi refund" />
            <Field name="file" label="Bukti refund simulasi" type="file" />
          </>
        )}
        {label === 'Setujui ongkir' && (
          <>
            {proposal(o!)}
            <input type="hidden" name="proposal" value={o!.proposal?.at ?? ''} />
          </>
        )}
        {label === 'Batalkan' && o!.proof && !o!.paid && (
          <p>
            Penjual akan memeriksa mutasi sebelum membatalkan pesanan. Stok tetap dipesan selama pemeriksaan.
          </p>
        )}
        {['Dana masuk', 'Catat dana terlambat'].includes(label) && (
          <>
            <p>
              Masukkan dana yang benar-benar diterima. Pesanan tidak akan dikirim dan dana harus dikembalikan.
            </p>
            <Field name="amount" type="money" label="Dana diterima (Rp)" min={1} />
            <Field name="reference" label="Referensi mutasi" />
          </>
        )}
        {label === 'Dana tidak masuk' && (
          <p>Pastikan mutasi sudah diperiksa. Pesanan akan dibatalkan dan stok dilepas.</p>
        )}
        {label === 'Refund dana terlambat' && (
          <>
            <p>Kembalikan {currency(o!.latePayment!.amount)} untuk pesanan batal.</p>
            <Field name="note" label="Referensi refund" />
            <Field name="file" label="Bukti refund simulasi" type="file" />
          </>
        )}
        {['Kirim barang', 'Kirim ulang'].includes(label) && (
          <>
            {label === 'Kirim ulang' && (
              <p>Gunakan untuk paket yang masih dibawa kurir. Stok tidak dipotong lagi.</p>
            )}
            <Field label="Kurir" name="courier" />
            <Field label="Nomor resi" name="tracking" />
            <Field label="Bukti serah ke kurir" type="file" name="file" />
          </>
        )}
        {label === 'Terima kembali' && (
          <>
            <p>
              Catat barang setelah diterima secara fisik. Pisahkan barang rusak ke karantina. Setelah semua
              kembali, lanjutkan refund.
            </p>
            <Field label="Kondisi barang" name="condition" options={['Layak jual', 'Karantina']} />
            <Field
              name="index"
              label="Produk"
              options={o!.lines.flatMap((l, i): [string, string][] =>
                l.qty > l.returned ? [[String(i), l.name + ' · sisa ' + (l.qty - l.returned)]] : [],
              )}
            />
            <Field label="Jumlah kembali" name="qty" type="number" min={1} />
            <Field label="Referensi penerimaan" name="reference" />
            <Field label="Bukti penerimaan" type="file" name="file" />
          </>
        )}
        {label === 'Terima barang' && <p>Saya, {a.name}, mengonfirmasi seluruh barang telah saya terima.</p>}
        {['Setujui pengalihan', 'Ajukan ongkir'].includes(label) && (
          <>
            <Field label="Ongkir baru" name="fee" type="money" value={o!.fee} />
            {o!.stage === 'Tinjau pesanan' && <Field label="Alasan koreksi" name="note" />}
          </>
        )}
        {[
          'Selesaikan refund',
          'Minta perbaikan',
          'Tolak retur',
          'Batalkan',
          'Laporkan gagal antar',
          'Dana tidak masuk',
        ].includes(label) && <Field label="Catatan" name="note" />}
        {label === 'Selesaikan refund' && (
          <>
            <p>Nilai refund {currency(o!.refund ?? 0n)}</p>
            <Field label="Bukti refund simulasi" type="file" name="file" optional={!o!.refund} />
          </>
        )}
        {label === 'Ajukan retur' && (
          <>
            <Field label="Produk" name="index" options={o!.lines.map((l, i) => [String(i), l.name])} />
            <Field label="Jumlah" name="qty" type="number" min={1} />
            <Field label="Alasan" name="reason" options={['Rusak', 'Salah kirim']} />
            <Field label="Bukti" type="file" name="file" />
          </>
        )}
        {label === 'Setujui retur' && (
          <>
            <p>Ongkir retur ditanggung penjual. Pastikan barang sudah diterima untuk dikarantina.</p>
            <Field name="returnFee" label="Ongkir retur (Rp)" type="money" optional />
            <label className="check">
              <input required type="checkbox" />
              Barang retur sudah diterima.
            </label>
            <Field label="Penyelesaian" name="resolution" options={['Refund', 'Penggantian']} />
          </>
        )}
        {label !== 'Setujui ongkir' && (
          <small>
            Simulasi pesanan #{id} · {currency(o!.total)}
          </small>
        )}
      </Form>
    )
  }
  // Satu tindakan utama. Laporan masalah tidak pernah menjadi tombol utama.
  function action(label: string, look = 'btn') {
    return (
      <button className={look} key={label} onClick={() => show(label, panel(label))}>
        {label}
      </button>
    )
  }
  const sent = sentAt(o),
    late = !!sent && opened - sent >= closeAfterDays * 86400000
  const commands: Partial<Record<Order['stage'], string[]>> = own
    ? {
        'Persetujuan cabang': ['Teruskan ke pusat'],
        'Perlu tarif': ['Ajukan ongkir'],
        'Tinjau pesanan': o.ship === 'Kirim' ? ['Terbitkan invoice', 'Ajukan ongkir'] : ['Terbitkan invoice'],
        Dikirim: late ? ['Selesaikan pengiriman', 'Laporkan gagal antar'] : ['Laporkan gagal antar'],
        'Pengganti dikirim': late ? ['Selesaikan pengiriman'] : [],
        'Siap diambil': ['Catat serah terima'],
        'Gagal antar': o.recovered?.length ? ['Terima kembali'] : ['Kirim ulang', 'Terima kembali'],
        Batal: o.latePayment
          ? o.latePayment.refundRef
            ? []
            : ['Refund dana terlambat']
          : !o.pos && o.issued && o.method === 'Transfer'
            ? ['Catat dana terlambat']
            : [],
        Verifikasi: o.cancelRequest
          ? ['Dana masuk', 'Dana tidak masuk']
          : o.pos
            ? ['Verifikasi transfer']
            : ['Verifikasi transfer', 'Minta perbaikan'],
        Lunas: [o.ship === 'Kirim' ? 'Kirim barang' : 'Siap diambil'],
        'Retur diajukan': ['Setujui retur', 'Tolak retur'],
        'Menunggu refund': ['Selesaikan refund'],
        Penggantian: ['Kirim pengganti'],
      }
    : buyer
      ? {
          Verifikasi: o.cancelRequest ? [] : ['Kirim bukti'],
          'Menunggu pembayaran': ['Kirim bukti'],
          'Konfirmasi ongkir': ['Setujui ongkir'],
          Dikirim: ['Terima barang', 'Laporkan gagal antar'],
          'Siap diambil': ['Terima barang'],
          Selesai: ['Ajukan retur'],
          'Pengganti dikirim': ['Terima pengganti'],
        }
      : { 'Persetujuan pusat': ['Setujui pengalihan'] }
  const open = !(o.charge && o.stage === 'Verifikasi') ? (commands[o.stage] ?? []) : []
  const first = open.find((x) => !['Laporkan gagal antar', 'Ajukan retur'].includes(x))
  const cancel =
    (!o.charge || o.paid !== undefined) &&
    !o.cancelRequest &&
    (own || buyer || o.stage === 'Persetujuan pusat') &&
    [
      'Perlu tarif',
      'Tinjau pesanan',
      'Menunggu pembayaran',
      'Verifikasi',
      'Lunas',
      'Siap diambil',
      'Persetujuan cabang',
      'Persetujuan pusat',
      'Konfirmasi ongkir',
    ].includes(o.stage)
  const again =
    buyer && !o.pos && ['Selesai', 'Batal', 'Refund selesai'].includes(o.stage) && !blocked(a, 'orders')
  const actions = !!(open.length || cancel || again) && (
    <div className={'order-actions' + (first ? ' has-main' : '')}>
      {cancel && action('Batalkan', 'link danger')}
      {again && (
        <button
          className="btn"
          onClick={() => {
            let missing: string[] = []
            apply(
              (draft, x) => {
                missing = reorder(draft, x, draft.orders.find((v) => v.id === id)!)
              },
              'Barang masuk ke keranjang dengan harga terbaru.',
              'basket',
            )
            if (missing.length) say(missing.join(', ') + ' tidak dijual lagi, sisanya masuk ke keranjang.')
          }}
        >
          Pesan lagi
        </button>
      )}
      {open.filter((x) => x !== first).map((x) => action(x))}
      {first && action(first, 'primary')}
    </div>
  )
  return (
    <Card
      title={
        (o.pos ? (o.received ? 'Struk ' : o.method + ' POS ') : 'Invoice ') + '#' + id + ' · v' + o.revision
      }
      extra={<span className="tag">{o.stage}</span>}
    >
      {o.cancelRequest && (
        <section className="order-note">
          <strong>Pembatalan menunggu pemeriksaan dana</strong>
          <p>{o.cancelRequest.reason}</p>
          <small>
            {own
              ? 'Periksa mutasi bank lalu pilih hasilnya.'
              : 'Penjual akan memeriksa mutasi. Jika dana masuk, penjual harus melakukan refund.'}
          </small>
        </section>
      )}
      {o.stage === 'Gagal antar' && (
        <section className="order-note">
          <strong>Penjual menangani gagal antar</strong>
          <p>{[...o.notes].reverse().find((x) => x.includes('Laporkan gagal antar'))}</p>
          <small>
            {o.recovered?.length
              ? 'Menunggu seluruh barang kembali sebelum refund.'
              : 'Tunggu pengiriman ulang atau pengembalian fisik ke penjual.'}
          </small>
        </section>
      )}
      {!o.pos && <OrderStatus o={o} />}
      {proposal(o)}
      {at >= 0 && (
        <div className="inline">
          <span>
            Pesanan {at + 1} dari {queue.length}
          </span>
          <button className="link" onClick={next}>
            {['Verifikasi', 'Tinjau pesanan'].includes(o.stage) ? 'Lewati' : 'Berikutnya'}
          </button>
          <button
            className="link"
            onClick={() => {
              sessionStorage.removeItem('review:' + a.id)
              go(a.role ? 'incoming' : 'orders?tab=1')
            }}
          >
            Akhiri tinjauan
          </button>
        </div>
      )}
      {o.pos && o.customerLabel && <Row name="Pelanggan" side={o.customerLabel} />}
      {own && <PrinterStatus />}
      <div className="inline transaction-buttons">
        <DocumentActions order={o} history={false} />
        {o.pos && o.received && own && (
          <Link primary to="pos">
            Transaksi Baru
          </Link>
        )}
      </div>
      {!compact && actions}
      {own && o.overpaid && !o.overpaid.refundRef && (
        <Notice
          action="Kembalikan"
          on={() => show('Kembalikan kelebihan', panel('Kembalikan kelebihan'))}
        >
          Pembeli kelebihan bayar {currency(o.overpaid.amount)}.
        </Notice>
      )}
      <PaymentTools o={o} />
      <Row name={sellerLabel(s, o)} sub={fmt(o.time) + ' · ' + o.source} side={o.method} />
      {o.lines.map((l) => (
        <Row
          img={s.goods[l.product]?.photo}
          name={l.name}
          key={l.product}
          sub={l.qty + ' × ' + currency(l.price)}
          side={currency(l.price * BigInt(l.qty))}
        />
      ))}
      <Row name="Subtotal" side={currency(subtotal(o.lines))} />
      {o.discount + o.credit > 0n && <Row name="Potongan" side={'-' + currency(o.discount + o.credit)} />}
      {!o.pos && <Row name={o.ship} sub={buyer || own ? o.address : ''} side={currency(o.fee)} />}
      <Row name={o.proposal ? 'Total usulan' : 'Total'} side={<b>{currency(o.total)}</b>} />
      {!o.paid &&
        o.payments?.map((x) => (
          <Row key={x.reference} name="Dana masuk" sub={fmt(x.at)} side={'-' + currency(x.amount)} />
        ))}
      {!o.paid && !!paidIn(o) && (
        <Row name="Sisa tagihan" side={<b>{currency(outstanding(o))}</b>} />
      )}
      {o.method === 'Tunai' && <Row name="Kembalian" side={currency((o.cash ?? 0n) - o.total)} />}
      {(buyer || own) &&
        o.method === 'Transfer' &&
        o.stage !== 'Perlu tarif' &&
        o.stage !== 'Tinjau pesanan' &&
        !o.stage.startsWith('Persetujuan') &&
        o.stage !== 'Konfirmasi ongkir' &&
        (o.bank.trim() ? (
          <BankLine bank={o.bank} copy={buyer || o.pos} />
        ) : own ? (
          <Notice on={() => show('Rekening tujuan', <BankForm />)}>Pembeli belum bisa membayar. Isi rekening tujuan.</Notice>
        ) : (
          <Notice
            action="Ingatkan"
            on={() =>
              apply(
                (draft, x) => remindBank(draft, x, draft.orders.find((v) => v.id === id)!),
                'Penjual sudah diberi tahu.',
              )
            }
          >
            Penjual belum mengisi rekening tujuan.
          </Notice>
        ))}
      {o.tracking && <Row name="Resi" side={o.tracking} />}
      {!o.pos && o.seller === 0 && (own || buyer) && isPartner(s.accounts[o.buyer]) && (
        <Link to={own ? 'communication?to=' + o.buyer + '&order=' + id : 'mail?order=' + id}>
          {own ? 'Kirim pesan ke pembeli' : 'Tanya Admin Pusat'}
        </Link>
      )}
      {o.pickupBy && <Row name="Diambil oleh" side={o.pickupBy} sub={fmt(o.received!)} />}
      {o.readyAt && <Row name="Siap diambil" side={fmt(o.readyAt)} />}
      {(own || buyer) && o.closedBySeller && (
        <Row
          name="Bukti terima dari penjual"
          sub={fmt(o.closedBySeller.at) + ' · ' + o.closedBySeller.note}
          on={() => show('Bukti terima', <FilePreview src={o.closedBySeller!.proof} />)}
        />
      )}
      {(own || buyer) && o.overpaid && (
        <Row
          name={o.overpaid.refundRef ? 'Kelebihan bayar dikembalikan' : 'Kelebihan bayar menunggu refund'}
          side={currency(o.overpaid.amount)}
          sub={o.overpaid.refundRef ?? fmt(o.overpaid.at)}
          on={
            o.overpaid.proof
              ? () => show('Bukti refund', <FilePreview src={o.overpaid!.proof!} />)
              : undefined
          }
        />
      )}
      {(own || buyer) &&
        o.shipments?.map((x) => (
          <Row
            key={x.tracking}
            name={'Bukti serah · ' + x.courier}
            sub={fmt(x.at) + (o.tracking === x.tracking ? '' : ' · ' + x.tracking)}
            on={() => show('Bukti serah', <FilePreview src={x.proof} />)}
          />
        ))}
      {(own || buyer) &&
        o.recovered?.map((x) => (
          <Row
            key={x.reference}
            name={'Kembali · ' + o.lines[x.index]!.name}
            side={x.qty}
            sub={x.reference + ' · ' + fmt(x.at) + (x.damaged ? ' · Karantina' : '')}
            on={() => show('Bukti penerimaan', <FilePreview src={x.proof} />)}
          />
        ))}
      {(own || buyer) && o.latePayment && (
        <Row
          name={o.latePayment.refundRef ? 'Dana terlambat dikembalikan' : 'Dana terlambat · menunggu refund'}
          side={currency(o.latePayment.amount)}
          sub={o.latePayment.refundRef ?? fmt(o.latePayment.at)}
          on={
            o.latePayment.proof
              ? () => show('Bukti refund', <FilePreview src={o.latePayment!.proof!} />)
              : undefined
          }
        />
      )}
      {(buyer || own) && o.proof && (
        <Row
          name="Bukti pembayaran"
          side={currency(o.amount ?? 0n)}
          on={() => show('Bukti pembayaran', <FilePreview src={o.proof} />)}
        />
      )}
      {(buyer || own) &&
        o.returnLog?.map((r, i) => (
          <Row
            key={i}
            name={r.decision + ' · ' + r.name + ' × ' + r.qty}
            sub={
              fmt(r.at) +
              ' · ' +
              r.reason +
              (r.decision.startsWith('Ditolak')
                ? ''
                : ' · Ongkir ditanggung penjual' +
                  (r.shipping !== undefined ? ' ' + currency(r.shipping) : ''))
            }
            on={() => show('Bukti retur', <FilePreview src={r.proof} />)}
          />
        ))}
      {(buyer || own) && o.requested && o.stage === 'Retur diajukan' && (
        <Row
          name={o.requested.reason}
          side={o.requested.qty + ' pcs'}
          on={() => show('Bukti retur', <FilePreview src={o.requested?.proof} />)}
        />
      )}
      {o.stage === 'Menunggu refund' && <Row name="Refund tertunda" side={currency(o.refund ?? 0n)} />}
      {(buyer || own) &&
        o.refunds?.map((r) => (
          <Row
            key={r.reference}
            name="Refund selesai"
            sub={fmt(r.at) + ' · ' + r.reference}
            side={currency(r.amount)}
            on={r.proof ? () => show('Bukti refund', <FilePreview src={r.proof} />) : undefined}
          />
        ))}
      {compact && actions}
      <details className="order-history">
        <summary>Riwayat pesanan</summary>
        <DocumentActions order={o} history />
        {o.notes.map((x, i) => (
          <p key={i}>{x}</p>
        ))}
      </details>
    </Card>
  )
}
