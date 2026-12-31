import { useState, type ReactNode } from 'react'
import { currency, integer, price } from './domain'
import { bankParts, saveBank, suggestedQty } from './sales'
import { Field, Form, Icon, useScreen } from './ui'
import './readiness.css'

/** Status satu perlengkapan. Titik kuning hanya muncul bila masih perlu disiapkan. */
export function ReadyChip({
  icon,
  name,
  status,
  ready,
  disabled,
  on,
}: {
  icon: string
  name: string
  status: string
  ready: boolean
  disabled?: boolean
  on: () => void
}) {
  return (
    <button type="button" className="ready-chip" title={name + ' ' + status} disabled={disabled} onClick={on}>
      <Icon name={icon} size={18} />
      <span className="ready-name">
        {name}
        <span className="sr-only"> {status}</span>
      </span>
      {!ready && <i aria-hidden="true" />}
    </button>
  )
}
/** Satu baris peringatan dengan jalan keluarnya. */
export function Notice({
  children,
  action = 'Atur sekarang',
  on,
}: {
  children: ReactNode
  action?: string
  on?: () => void
}) {
  return (
    <div className="ready-notice">
      <Icon name="TriangleAlert" size={18} />
      <span>{children}</span>
      {on && (
        <button type="button" onClick={on}>
          {action}
        </button>
      )}
    </div>
  )
}

const banks = ['BCA', 'BNI', 'BRI', 'BSI', 'BTN', 'CIMB Niaga', 'Danamon', 'Mandiri', 'Permata', 'SeaBank']
export function BankForm({ keep = false, done }: { keep?: boolean; done?: () => void }) {
  const { a, apply } = useScreen()
  const now = bankParts(a.bank)
  return (
    <Form
      submit="Simpan rekening"
      on={(d) => {
        apply(
          (draft, x) =>
            saveBank(draft, x, { name: d.bankName!, number: d.bankNumber!, owner: d.bankOwner! }, d.bankReason),
          'Rekening tujuan disimpan.',
          undefined,
          { keep, raise: true },
        )
        done?.()
      }}
    >
      <Field name="bankName" label="Nama bank" value={now.name} suggestions={banks} />
      <Field name="bankNumber" label="Nomor rekening" value={now.number} inputMode="numeric" />
      <Field
        name="bankOwner"
        label="Nama pemilik"
        value={now.owner || (a.role ? a.name : '')}
        hint="Sama persis dengan nama di buku rekening. Simulasi: jangan isi rekening asli."
      />
      {a.bank.trim() && (
        <Field name="bankReason" label="Alasan mengganti" placeholder="Contoh, rekening lama ditutup" />
      )}
    </Form>
  )
}
export function BankLine({ bank, copy = true }: { bank: string; copy?: boolean }) {
  const { say } = useScreen()
  const { name, number, owner } = bankParts(bank)
  return (
    <div className="bank-to">
      <span>
        <small>Transfer ke {name}</small>
        <strong>{number}</strong>
        {owner && <small>a.n. {owner}</small>}
      </span>
      {copy && (
        <button
          type="button"
          className="btn"
          aria-label="Salin nomor rekening"
          onClick={() =>
            void Promise.resolve(navigator.clipboard?.writeText(number)).then(
              () => say(navigator.clipboard ? 'Nomor rekening disalin.' : 'Salin nomor secara manual.'),
              () => say('Salin nomor secara manual.'),
            )
          }
        >
          Salin
        </button>
      )}
    </div>
  )
}

/** Tambah barang yang habis ke keranjang belanja tanpa meninggalkan kasir. */
export function StockSheet({ product }: { product: number }) {
  const { s, a, apply } = useScreen()
  const g = s.goods[product]!,
    unit = price(g, a.role)
  const [qty, set] = useState(() => String(suggestedQty(s, a.id, product)))
  const count = /^\d{1,5}$/.test(qty) ? Number(qty) : 0
  return (
    <Form
      submit="Tambah ke keranjang belanja"
      on={() => {
        apply(
          (_, x) => {
            const old = x.cart[product]
            x.cart[product] = { ...old, qty: integer((old?.qty ?? 0) + integer(count)), price: unit }
          },
          g.name + ' masuk keranjang belanja.',
          undefined,
          { raise: true },
        )
      }}
    >
      <div className="stock-line">
        <img src={g.photo} alt="" />
        <span>
          <strong>{g.name}</strong>
          <small>{currency(unit)} per unit untuk Anda</small>
        </span>
      </div>
      <label>
        Jumlah
        <input required inputMode="numeric" pattern="[1-9][0-9]{0,4}" value={qty} onChange={(e) => set(e.target.value)} />
      </label>
      <small>Cukup untuk dua minggu penjualan</small>
      <div className="spread">
        <span>Perkiraan belanja</span>
        <b>{currency(unit * BigInt(count))}</b>
      </div>
    </Form>
  )
}
