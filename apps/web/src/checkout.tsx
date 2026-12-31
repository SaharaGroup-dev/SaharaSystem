import { useState } from 'react'
import {
  available,
  basket,
  checkout,
  currency,
  ensure,
  normalizedPhone,
  quote,
  seller,
  shippingRate,
  subtotal,
  type Address,
} from './domain'
import { promoOptions, saveAddress } from './orders'
import { Notice } from './readiness'
import { Card, Field, Form, Icon, Link, Row, useFilter, useScreen, type Data } from './ui'
import './ordering.css'

const steps = [
  ['', 'Penerimaan'],
  ['promo', 'Promo'],
  ['tinjau', 'Tinjau'],
] as const
const lines = (x: Address) => [x.address, x.district, x.postcode].filter(Boolean).join(', ')

export function Checkout() {
  const { a, s, p, compact, apply, go } = useScreen()
  const scope = 'checkout-' + a.epoch + '-' + (a.cartRevision ?? 0)
  const [issues, setIssues] = useState<Data>({})
  const zones = Object.keys(s.zoneRates ?? {})
  const [typed, setRegion] = useFilter(scope + '-region', zones[0] ?? 'Lainnya')
  const [ship, setShip] = useFilter(scope + '-receive', 'Kirim'),
    [code, setCode] = useFilter(scope + '-promo')
  const saved = a.addresses ?? []
  const [pick, choose] = useFilter(scope + '-address', saved.length ? '0' : 'baru')
  const known = saved[Number(pick)],
    delivery = ship === 'Kirim'
  const region = known ? (zones.includes(known.region) ? known.region : 'Lainnya') : typed
  // Pada HP satu layar berisi satu urusan. Pada desktop semuanya terlihat sekaligus.
  const wanted = new URLSearchParams(location.search).get('step') ?? ''
  const step = compact ? Math.max(0, steps.findIndex(([key]) => key === wanted)) : -1
  const to = (index: number) => go(p + (steps[index]![0] ? '?step=' + steps[index]![0] : ''))
  let items: ReturnType<typeof basket> = [],
    discount = 0n,
    error = ''
  try {
    items = basket(s, a)
    discount = quote(s, a, items, code)
  } catch (e) {
    error = (e as Error).message
  }
  if (!items.length)
    return (
      <Card>
        <p>{error || 'Keranjang kosong.'}</p>
        <Link to="basket">Kembali ke keranjang</Link>
      </Card>
    )
  const owner = seller(a),
    store = s.accounts[owner]!
  const tariff = shippingRate(s, region)
  const shortage = owner !== 0 && items.some((l) => l.qty > available(s, owner, l.product))
  const fee = delivery && !shortage ? (tariff ?? 0n) : 0n,
    open = delivery && (tariff === undefined || shortage),
    total = subtotal(items) - discount + fee
  const promos = promoOptions(s, a)

  function check(d: Data) {
    if (!delivery) {
      ensure(store.address.trim(), 'Alamat pengambilan belum tersedia. Hubungi penjual.')
      return
    }
    if (known) return
    const invalid: Data = {}
    if (!d.recipient) invalid.recipient = 'Tuliskan nama penerima.'
    if (!/^62\d{8,13}$/.test(normalizedPhone(d.phone ?? '')))
      invalid.phone = 'Gunakan nomor Indonesia, misalnya 081234567890.'
    if (!d.address) invalid.address = 'Tuliskan alamat tujuan.'
    if (!(s.regional && region !== 'Lainnya') && !d.district)
      invalid.district = 'Lengkapi kota dan kecamatan.'
    if (!/^\d{5}$/.test(d.postcode ?? '')) invalid.postcode = 'Kode pos harus berisi lima angka.'
    setIssues(invalid)
    const first = Object.keys(invalid)[0]
    if (!first) return
    if (step > 0) to(0)
    requestAnimationFrame(() =>
      document.querySelector<HTMLInputElement>('.delivery-fields [name="' + first + '"]')?.focus(),
    )
    throw Error('Periksa kembali tujuan pengiriman.')
  }
  function send(d: Data) {
    check(d)
    if (step >= 0 && step < 2) {
      to(step + 1)
      return
    }
    const target: Address = known ?? {
      recipient: d.recipient!,
      phone: d.phone!,
      address: d.address!,
      district: s.regional && region !== 'Lainnya' ? region : d.district!,
      region,
      postcode: d.postcode!,
      extra: d.extra ?? '',
    }
    let dest = ''
    apply(
      (draft, x) => {
        const o = checkout(draft, x, {
          ship,
          pos: false,
          method: 'Transfer',
          code,
          region,
          address: delivery
            ? [
                target.recipient,
                target.phone,
                target.address,
                target.district,
                target.postcode,
                target.extra,
                d.deliveryNote,
              ]
                .filter(Boolean)
                .join(' · ')
            : store.address,
          cash: 0n,
          redirect: shortage,
          // Tombol menyebut total ini. Bila tarif berubah sesudahnya, pesanan ditolak.
          acceptedFee: fee,
        })
        if (delivery && (known || d.saveAddress)) saveAddress(x, target)
        dest = 'order/' + o.id
      },
      'Pesanan dibuat.',
      undefined,
      { raise: true },
    )
    go(dest)
  }
  const costs = (
    <>
      <Row name={'Subtotal ' + items.reduce((n, l) => n + l.qty, 0) + ' barang'} side={currency(subtotal(items))} />
      {!!discount && <Row name={'Promo ' + code.toUpperCase()} side={'-' + currency(discount)} />}
      {delivery && <Row name="Ongkir" side={open ? 'Menunggu penjual' : currency(fee)} />}
    </>
  )
  return (
    <section className="card checkout">
      {step >= 0 && (
        <ol className="checkout-steps" aria-label="Langkah checkout">
          {steps.map(([, name], i) => (
            <li key={name} aria-current={i === step ? 'step' : undefined} data-done={i < step || undefined}>
              {name}
            </li>
          ))}
        </ol>
      )}
      <Form
        noValidate
        keepDraft={step >= 0 && step < 2}
        draftScope={scope}
        submit={
          step === 0
            ? 'Lanjut ke promo'
            : step === 1
              ? 'Tinjau pesanan'
              : shortage
                ? 'Ajukan pengalihan ' + currency(total)
                : 'Buat pesanan ' + currency(total)
        }
        footer={
          <>
            {step < 0 && (
              <>
                <h2>Ringkasan</h2>
                {items.map((l) => (
                  <Row
                    key={l.product}
                    img={s.goods[l.product]!.photo}
                    name={l.name}
                    sub={l.qty + ' × ' + currency(l.price)}
                    side={currency(l.price * BigInt(l.qty))}
                  />
                ))}
                {costs}
              </>
            )}
            <div className="checkout-total">
              <span>{open ? 'Total sementara tanpa ongkir' : 'Total'}</span>
              <strong>{currency(total)}</strong>
            </div>
          </>
        }
        on={send}
      >
        <section hidden={step > 0} aria-labelledby="receive-title">
          <h2 id="receive-title">Penerimaan</h2>
          {a.role !== 6 && (
            <fieldset className="segment">
              <legend>Metode penerimaan</legend>
              {['Kirim', 'Ambil sendiri'].map((x) => (
                <button key={x} type="button" aria-pressed={ship === x} onClick={() => setShip(x)}>
                  {x}
                </button>
              ))}
            </fieldset>
          )}
          {delivery && !!saved.length && (
            <div className="choice-list" role="radiogroup" aria-label="Alamat tersimpan">
              {saved.map((x, i) => (
                <button
                  key={x.address + x.postcode}
                  type="button"
                  role="radio"
                  aria-checked={pick === String(i)}
                  onClick={() => choose(String(i))}
                >
                  <strong>
                    {x.recipient} · {x.phone}
                  </strong>
                  <small>{lines(x)}</small>
                </button>
              ))}
              <button
                type="button"
                role="radio"
                aria-checked={!known}
                onClick={() => {
                  choose('baru')
                }}
              >
                <strong>Alamat lain</strong>
              </button>
            </div>
          )}
          <fieldset
            className="delivery-fields"
            hidden={!delivery || !!known}
            disabled={!delivery || !!known}
            onInput={(e) => {
              const name = (e.target as HTMLInputElement).name
              if (issues[name]) setIssues({ ...issues, [name]: '' })
            }}
          >
            <div className="cell">
              <Field issue={issues.recipient} label="Nama penerima" name="recipient" value={a.name} />
            </div>
            <div className="cell">
              <Field issue={issues.phone} label="Nomor kontak" name="phone" value={a.phone} inputMode="tel" />
            </div>
            <div className="cell wide">
              <Field
                issue={issues.address}
                label="Alamat"
                name="address"
                value={saved.length ? '' : a.address}
                placeholder="Jalan, nomor, RT/RW"
              />
            </div>
            {s.regional && (
              <label>
                Wilayah kirim
                <select value={region} onChange={(e) => setRegion(e.target.value)}>
                  {[...zones, 'Lainnya'].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            )}
            {(!s.regional || region === 'Lainnya') && (
              <div className="cell">
                <Field issue={issues.district} name="district" label="Kota dan kecamatan" />
              </div>
            )}
            <div className="cell">
              <Field
                issue={issues.postcode}
                name="postcode"
                label="Kode pos"
                placeholder="5 angka"
                inputMode="numeric"
              />
            </div>
            <div className="cell wide">
              <Field name="extra" label="Detail alamat" optional placeholder="Patokan atau warna pagar" />
            </div>
            <label className="check">
              <input type="checkbox" name="saveAddress" data-draft-choice defaultChecked />
              Simpan alamat ini untuk pesanan berikutnya
            </label>
          </fieldset>
          {/* Tetap terpasang supaya catatannya tidak hilang saat metode ditukar. */}
          <fieldset className="delivery-fields" hidden={!delivery} disabled={!delivery}>
            <Field name="deliveryNote" label="Catatan pengiriman" optional />
          </fieldset>
          {!delivery && (
            <Row icon="Store" name="Lokasi pengambilan" sub={store.address || 'Alamat belum tersedia'} />
          )}
        </section>
        <section hidden={step >= 0 && step !== 1} aria-labelledby="promo-title">
          <h2 id="promo-title">Promo</h2>
          {promos.map((x) => {
            const on = code.toUpperCase().trim() === x.code
            return (
              <button
                key={x.code}
                type="button"
                className="promo-card"
                aria-pressed={on}
                disabled={!!x.reason && !on}
                onClick={() => setCode(on ? '' : x.code)}
              >
                <Icon name="Bookmark" />
                <span>
                  <strong>{x.code}</strong>
                  <small>
                    Potongan {x.pct}%{x.cap ? ', paling banyak ' + currency(x.cap) : ''}
                    {x.min > 1n ? '. Minimal belanja ' + currency(x.min) : ''}
                  </small>
                </span>
                <b>{x.reason || 'Hemat ' + currency(x.saving)}</b>
              </button>
            )
          })}
          <label>
            Kode promo
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={promos.length ? 'Atau ketik kode lain' : 'Opsional'}
              autoCapitalize="characters"
            />
          </label>
          {error && (
            <p role="alert">
              {error}
              {code && ' Potongan belum diterapkan. Perbaiki atau hapus kode untuk melanjutkan.'}
            </p>
          )}
        </section>
        <section hidden={step >= 0 && step !== 2} aria-labelledby="review-title">
          <h2 id="review-title">{step < 0 ? 'Penjual' : 'Tinjau pesanan'}</h2>
          <Row icon="Store" name={owner ? 'Cabang ' + a.branch : 'ARASS & Co Pusat'} sub="Penjual" />
          {step === 2 && (
            <>
              <Row
                icon={delivery ? 'Truck' : 'Package'}
                name={delivery ? 'Kirim ke' : 'Ambil sendiri'}
                sub={delivery ? <Destination known={known} scope={scope} /> : store.address}
                side={
                  <button type="button" className="link" onClick={() => to(0)}>
                    Ubah
                  </button>
                }
              />
              {items.map((l) => (
                <Row
                  key={l.product}
                  img={s.goods[l.product]!.photo}
                  name={l.name}
                  sub={l.qty + ' × ' + currency(l.price)}
                  side={currency(l.price * BigInt(l.qty))}
                />
              ))}
              {costs}
            </>
          )}
          {shortage && (
            <Notice>
              Stok cabang tidak cukup. Seluruh pesanan perlu persetujuan cabang dan Pusat, lalu Anda menyetujui
              ongkirnya.
            </Notice>
          )}
          {!shortage && open && (
            <small>Penjual menentukan ongkir untuk wilayah ini. Anda menyetujuinya sebelum membayar.</small>
          )}
        </section>
      </Form>
    </section>
  )
}
/** Isian alamat berada pada langkah lain, jadi dibaca dari formulirnya. */
function Destination({ known, scope }: { known?: Address; scope: string }) {
  const [text] = useState(() => {
    if (known) return known.recipient + ', ' + lines(known)
    const read = (name: string) =>
      document.querySelector<HTMLInputElement>('.delivery-fields [name="' + name + '"]')?.value.trim() ?? ''
    return ['recipient', 'address', 'district', 'postcode'].map(read).filter(Boolean).join(', ')
  })
  return <span key={scope}>{text}</span>
}
