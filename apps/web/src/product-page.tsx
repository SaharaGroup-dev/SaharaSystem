import { FileInput } from './controls'
import { readRows } from './spreadsheet'
import { useState } from 'react'
import { brands, currency, integer, rupiah } from '@ara/core/domain'
import { tiers } from '@ara/core/catalog'
import { importIssues, productIssues } from '@ara/core/products'
import { Card, Download, Empty, Field, Form, Row, useScreen, type Data } from './ui'
import './catalog.css'

/** Tambah atau ubah produk. `?edit=nomor` membuka produk yang sudah ada. */
export function ProductPage() {
  const { s, run, go } = useScreen()
  const asked = new URLSearchParams(location.search).get('edit'),
    g = asked === null ? undefined : s.goods[Number(asked)]
  const [issues, setIssues] = useState<Data>({})
  if (asked !== null && !g) return <Empty kind="search">Produk tidak ditemukan.</Empty>
  const categories = [...new Set(s.goods.map((x) => x.category))]
  async function send(d: Data) {
    const found = productIssues(s, d, g?.id)
    setIssues(found)
    const first = Object.keys(found)[0]
    if (first) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLInputElement>('.product-form [name="' + first + '"]')?.focus(),
      )
      throw Error(
        Object.keys(found).length === 1
          ? 'Satu isian perlu diperbaiki.'
          : Object.keys(found).length + ' isian perlu diperbaiki.',
      )
    }
    const done = await run(
      'product.save',
      {
        id: g?.id,
        sku: d.sku!,
        name: d.name!,
        category: d.category,
        brand: brands.find((x) => x === d.brand),
        unit: d.unit!,
        photo: d.file,
        active: d.visibility === 'Tayang',
        limit: integer(d.limit || 0, 0),
        prices: tiers.map((_, i) => rupiah(d['t' + i])),
        reason: d.priceReason,
        opening: Number(d.openQty) ? { qty: integer(d.openQty), cost: rupiah(d.openCost) } : undefined,
        story: g?.story && {
          tagline: d.tagline!,
          text: d.story!,
          notes: g.story.notes.map((_, i) => d['note' + i]!),
        },
      },
      'Produk disimpan.',
      undefined,
      { raise: true },
    )
    if (done) go('detail/' + done.value, true)
  }
  return (
    <section
      className="card product-form"
      onInput={(e) => {
        const name = (e.target as HTMLInputElement).name
        if (issues[name]) setIssues({ ...issues, [name]: '' })
      }}
    >
      <Form noValidate submit="Simpan produk" footer={<></>} on={send}>
        <section>
          <h2>Info</h2>
          <div className="pair">
            <div className="cell">
              <Field name="name" label="Nama produk" value={g?.name} issue={issues.name} />
            </div>
            <div className="cell">
              <Field name="sku" label="SKU" value={g?.sku} issue={issues.sku} />
            </div>
            <div className="cell">
              <Field name="category" label="Kategori" value={g?.category} suggestions={categories} optional />
            </div>
            <div className="cell">
              <Field name="unit" label="Satuan" value={g?.unit ?? 'pcs'} issue={issues.unit} />
            </div>
          </div>
          <Field
            name="brand"
            label="Brand"
            options={[['', 'Tanpa brand'], ...brands.map((x): [string, string] => [x, x])]}
            value={g?.brand ?? ''}
          />
          <Field
            name="visibility"
            label="Visibilitas"
            options={[
              ['Tayang', 'Tayang di katalog'],
              ['Draf', 'Draf, hanya terlihat Admin'],
            ]}
            value={g && !g.active ? 'Draf' : 'Tayang'}
          />
        </section>
        <section>
          <h2>Foto</h2>
          <Field type="file" name="file" accept="image/*" label="Foto produk" preview={g?.photo} optional />
        </section>
        {g?.story && (
          <section>
            <h2>Cerita di halaman utama</h2>
            <Field name="tagline" label="Kalimat pembuka" value={g.story.tagline} />
            <Field name="story" type="textarea" label="Cerita" value={g.story.text} />
            <div className="pair">
              {g.story.notes.map(([note, text], i) => (
                <div className="cell" key={note}>
                  <Field
                    name={'note' + i}
                    label={['Top', 'Heart', 'Base'].includes(note) ? note + ' notes' : note}
                    value={text}
                  />
                </div>
              ))}
            </div>
          </section>
        )}
        <section>
          <h2>Harga per role</h2>
          <div className="pair">
            {tiers.map((t, i) => (
              <div className="cell" key={t}>
                <Field
                  type="money"
                  min={1}
                  name={'t' + i}
                  label={t}
                  value={g?.prices[i]}
                  issue={issues['t' + i]}
                />
              </div>
            ))}
          </div>
          {g && (
            <Field
              name="priceReason"
              label="Alasan mengubah harga"
              issue={issues.priceReason}
              hint="Wajib bila ada harga yang berubah."
              optional
            />
          )}
        </section>
        <section>
          <h2>Stok</h2>
          <div className="pair">
            <div className="cell">
              <Field
                name="limit"
                type="number"
                label="Batas menipis"
                value={g?.limit ?? 20}
              />
            </div>
            {!g && (
              <>
                <div className="cell">
                  <Field name="openQty" type="number" label="Stok awal di Pusat" optional />
                </div>
                <div className="cell">
                  <Field
                    name="openCost"
                    type="money"
                    label="Biaya per unit"
                    issue={issues.openCost}
                    hint="Wajib bila stok awal diisi."
                    optional
                  />
                </div>
              </>
            )}
          </div>
        </section>
      </Form>
    </section>
  )
}

export function Import() {
  const { s, a, run, say } = useScreen(),
    [rows, set] = useState<string[][]>([]),
    [file, setFile] = useState('')
  const headers = ['SKU', 'Nama', 'Satuan', ...(a.role ? ['Harga pasokan'] : tiers)]
  const taken = new Set(
    (a.role ? s.supply.filter((g) => g.supplier === a.id) : s.goods).map((g) => g.sku.toLowerCase()),
  )
  const issues = importIssues(headers, rows, taken),
    wrong = issues.filter((x) => x.length).length
  async function read(file?: File) {
    set([])
    setFile(file?.name ?? '')
    if (!file) return
    try {
      set(await readRows(file, headers, 'Berkas belum berisi produk.'))
    } catch (e) {
      say((e as Error).message, true)
    }
  }
  return (
    <Card title="Impor Excel" extra={<Download name="Template" rows={[headers]} />}>
      <p>Unduh template, isi satu produk per baris, lalu pilih berkasnya di sini.</p>
      <FileInput
        aria-label="Pilih berkas Excel"
        accept=".xlsx"
        onChange={(e) => void read(e.target.files?.[0])}
      />
      {!!rows.length && (
        <p role="status">
          <strong>{file}</strong>: {rows.length} baris,{' '}
          {wrong ? wrong + ' perlu diperbaiki di Excel lalu dipilih lagi.' : 'semua siap diimpor.'}
        </p>
      )}
      {rows
        .map((r, i) => ({ r, i, problems: issues[i]! }))
        .sort((x, y) => +!!y.problems.length - +!!x.problems.length)
        .slice(0, 50)
        .map(({ r, i, problems }) => (
          <Row
            key={i}
            name={(r[0] || 'Tanpa SKU') + ' · ' + (r[1] || 'Tanpa nama')}
            sub={
              problems.length ? (
                <span className="warn-text">{problems.join('. ')}</span>
              ) : (
                currency(BigInt(r[3]!)) + ' per ' + r[2]
              )
            }
            side={<span className={'tag' + (problems.length ? ' warn' : '')}>Baris {i + 2}</span>}
          />
        ))}
      {rows.length > 50 && <small>Menampilkan 50 baris pertama, yang bermasalah didahulukan.</small>}
      <button
        className="primary"
        disabled={!rows.length || !!wrong}
        onClick={() =>
          void run(
            'product.import',
            { rows },
            rows.length + ' produk diimpor.',
            a.role ? 'supply' : 'products?tab=0',
          )
        }
      >
        Terapkan impor
      </button>
    </Card>
  )
}
