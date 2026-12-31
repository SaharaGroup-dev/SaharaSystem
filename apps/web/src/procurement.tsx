import { addSupplier, currency, ensure, integer, notify, rupiah } from './domain'
import { ContactForm, CreatePO, PurchasePage } from './purchase-order'
import { createPO, poLines, purchaseStatus } from './purchasing'
import { Card, Empty, Field, Form, Link, Row, Tabs, useScreen } from './ui'

/** Harga paling sering berubah, jadi bisa diubah tanpa membuka seluruh isian produk. */
function PriceForm({ item }: { item: number }) {
  const { s, a, apply } = useScreen()
  const g = s.supply[item]!
  return (
    <Form
      submit="Simpan harga"
      on={(d) => {
        apply(
          (draft) => {
            const v = draft.supply[item]!
            ensure(v.supplier === a.id, 'Akses ditolak.')
            const next = rupiah(d.price)
            if (next !== v.price)
              notify(draft, [0], 'Katalog Supplier', v.name + ' menjadi ' + currency(next), 'vendor/' + a.id)
            v.price = next
          },
          'Harga disimpan.',
          undefined,
          { raise: true },
        )
      }}
    >
      <Field name="price" type="money" min={1} label={'Harga per ' + g.unit} value={g.price} />
      <Link to={'edit/' + item}>Ubah data lengkap</Link>
    </Form>
  )
}
export function Procurement() {
  const { s, a, p, tab, id, show, apply, go, compact } = useScreen()
  const central = !a.role,
    vendor = central ? s.accounts[id || 5]! : a,
    items = s.supply
      .filter((x) => central || x.supplier === a.id)
      .map(
        (x) =>
          [String(x.id), (central ? s.accounts[x.supplier]!.name + ' · ' : '') + x.name] as [string, string],
      )
  const link = (
    <Field
      name="link"
      label="Padanan untuk produk baru"
      options={s.goods.map((g) => [String(g.id), g.name])}
    />
  )
  if (p === 'podetail') return <PurchasePage />
  if (p === 'edit' && !central) {
    const g = s.supply[id]
    if (g && g.supplier !== a.id) return <Empty kind="denied">Akses ditolak.</Empty>
    return (
      <Card title="Produk pasokan">
        <Form
          submit="Simpan"
          on={(data) => {
            apply(
              (d) => {
                ensure(
                  !d.supply.some(
                    (v) =>
                      v.supplier === a.id && v.id !== id && v.sku.toLowerCase() === data.sku!.toLowerCase(),
                  ),
                  'SKU sudah ada.',
                )
                const i = g?.id ?? d.supply.length
                if (!g || g.price !== rupiah(data.price))
                  notify(d, [0], 'Katalog Supplier', data.name!, 'vendor/' + a.id)
                d.supply[i] = {
                  supplier: a.id,
                  id: i,
                  sku: data.sku!,
                  name: data.name!,
                  unit: data.unit!,
                  price: rupiah(data.price),
                  product: g?.product ?? -1,
                  photo: data.file ?? g?.photo,
                }
              },
              'Produk disimpan.',
              location.search.includes('return=offer') ? 'newOffer' : 'supply',
            )
          }}
        >
          <Field name="sku" label="SKU" value={g?.sku} />
          <Field name="name" label="Nama" value={g?.name} />
          <Field name="unit" label="Satuan" value={g?.unit} />
          <Field name="price" type="money" label="Harga pasokan" min={1} value={g?.price} />
          <Field type="file" name="file" accept="image/*" label="Foto produk" optional />
        </Form>
      </Card>
    )
  }
  if (p === 'newOffer')
    return (
      <Card extra={<Link to="edit/new?return=offer">Tambah produk</Link>}>
        <Form
          submit="Kirim penawaran"
          on={(data) => {
            apply(
              (d) => {
                const item = Number(data.item)
                ensure(d.supply[item]?.supplier === a.id, 'Pilih produk sendiri.')
                d.offers.unshift({
                  id: ++d.seq,
                  item,
                  qty: integer(data.qty),
                  price: d.supply[item]!.price,
                  note: data.note ?? '',
                  status: 'Menunggu',
                })
                notify(d, [0], 'Penawaran Supplier', d.supply[item]!.name, 'sdetail/' + d.seq)
              },
              'Penawaran dikirim.',
              'offers',
            )
          }}
        >
          <Field name="item" label="Produk" options={items} />
          <Field name="qty" type="number" label="Jumlah" min={1} />
          <Field name="note" label="Catatan" optional />
        </Form>
      </Card>
    )
  if (p === 'sdetail') {
    const v = s.offers.find((x) => x.id === id && (central || s.supply[x.item]?.supplier === a.id))
    if (!v) return <Empty kind="denied">Penawaran ini tidak tersedia untuk akun Anda.</Empty>
    return (
      <Card title={s.supply[v.item]!.name}>
        <Row name={v.qty + ' × ' + currency(v.price)} sub={v.note} side={v.status} />
        {central && v.status === 'Menunggu' && (
          <>
            <Form
              submit="Terima dan buat PO"
              on={(d) => {
                let made = 0
                apply(
                  (draft, x) => {
                    const offer = draft.offers.find((o) => o.id === id)!
                    ensure(offer.status === 'Menunggu', 'Penawaran sudah ditinjau.')
                    const { item, qty, price } = offer
                    createPO(draft, x, {
                      lines: [{ item, qty, price, link: d.link ? integer(d.link, 0) : undefined }],
                    })
                    offer.status = 'Diterima'
                    made = draft.purchases[0]!.id
                  },
                  'PO dibuat.',
                  undefined,
                  { raise: true },
                )
                go('podetail/' + made)
              }}
            >
              {s.supply[v.item]!.product < 0 && link}
            </Form>
            <button
              className="btn"
              onClick={() =>
                apply((d) => {
                  d.offers.find((x) => x.id === id)!.status = 'Ditolak'
                  notify(d, [d.supply[v.item]!.supplier], 'Penawaran ditolak', v.note, 'sdetail/' + id)
                })
              }
            >
              Tolak
            </button>
          </>
        )}
      </Card>
    )
  }
  if (p === 'vendor' && vendor?.role !== 5) return <Empty kind="search">Supplier tidak ditemukan.</Empty>
  const supplierList = s.accounts.filter((x) => x.role === 5)
  const offers = s.offers.filter((o) => central || s.supply[o.item]?.supplier === a.id)
  const orders = s.purchases.filter((o) => (central ? o.closed === (tab === 4) : o.supplier === a.id))
  const area = p === 'suppliers' ? ['list', 'offers', 'create', 'po', 'po'][tab] : p
  return (
    <>
      {central && p === 'suppliers' && area !== 'create' && (!compact || area === 'po') && (
        <div className="spread purchasing-tools">
          {area === 'po' && (
            <Tabs
              items={['Aktif', 'Selesai']}
              index={tab === 4 ? 1 : 0}
              on={(i) => go('suppliers?tab=' + (i + 3), true)}
            />
          )}
          <Link primary to="suppliers?tab=2">
            Buat PO
          </Link>
        </div>
      )}
      {area === 'list' ? (
        <Card
          title={supplierList.length + ' supplier'}
          extra={
            <button
              className="primary"
              onClick={() =>
                show(
                  'Tambah Supplier',
                  <Form
                    submit="Buat akun Supplier"
                    on={(d) => {
                      apply((draft, x) => {
                        addSupplier(draft, x, {
                          name: d.name!,
                          email: d.email!,
                          address: d.address!,
                          bank: d.bank!,
                          phone: d.phone ?? '',
                        })
                      }, 'Akun dibuat. Buka email simulasi di halaman login untuk aktivasi.')
                    }}
                  >
                    <Field label="Nama Supplier" name="name" />
                    <Field label="Email simulasi" name="email" type="email" />
                    <Field label="Nomor WhatsApp" name="phone" optional />
                    <Field label="Alamat" name="address" />
                    <Field label="Rekening simulasi" name="bank" />
                  </Form>,
                )
              }
            >
              Tambah Supplier
            </button>
          }
        >
          {!supplierList.length && <Empty>Belum ada supplier.</Empty>}
          {supplierList.map((x) => (
            <Row key={x.id} name={x.name} sub={x.address} to={'vendor/' + x.id} />
          ))}
        </Card>
      ) : area === 'offers' ? (
        <Card
          title={central ? offers.length + ' penawaran' : 'Penawaran'}
          extra={
            !central && (
              <Link primary to="newOffer">
                Ajukan Penawaran
              </Link>
            )
          }
        >
          {!offers.length && <Empty>Belum ada penawaran.</Empty>}
          {offers.map((o) => (
            <Row
              key={o.id}
              name={s.supply[o.item]!.name}
              side={<span className={'tag' + (o.status === 'Menunggu' ? ' warn' : '')}>{o.status}</span>}
              sub={(central ? s.accounts[s.supply[o.item]!.supplier]!.name + ' · ' : '') + o.qty + ' unit'}
              to={'sdetail/' + o.id}
            />
          ))}
        </Card>
      ) : area === 'create' ? (
        <CreatePO />
      ) : area === 'po' ? (
        <Card title={central ? orders.length + ' pesanan' : 'Pesanan pembelian'}>
          {!orders.length && <Empty>Belum ada pesanan di sini.</Empty>}
          {orders.map((o) => (
            <Row
              key={o.id}
              name={'PO #' + o.id}
              img={s.supply[o.item]!.photo ?? s.goods[s.supply[o.item]!.product]?.photo ?? '/aset/p0.webp'}
              sub={
                s.supply[o.item]!.name +
                (poLines(o).length > 1 ? ' dan ' + (poLines(o).length - 1) + ' produk lain' : '') +
                ' · ' +
                o.got +
                ' dari ' +
                o.qty +
                ' diterima'
              }
              side={<span className={'tag' + (o.closed ? '' : ' warn')}>{purchaseStatus(o)}</span>}
              to={'podetail/' + o.id}
            />
          ))}
        </Card>
      ) : (
        <Card title={vendor.name}>
          {central ? (
            <>
              <Row name="Kontak" side={vendor.email} to={'member/' + vendor.id} />
              <Row name="Alamat" side={vendor.address} />
              <Row
                name="WhatsApp"
                side={vendor.phone || 'Belum tersedia'}
                on={() => show('Kontak Supplier', <ContactForm id={vendor.id} />)}
              />
              <Row name="Rekening" side={vendor.bank} />
              <details>
                <summary>Rekam Jejak</summary>
                {s.purchases
                  .filter((x) => x.supplier === vendor.id)
                  .map((x) => (
                    <Row
                      key={x.id}
                      name={'PO #' + x.id}
                      sub={[...x.versions, ...(x.reviews ?? []).map((r) => r.reason + ' · ' + r.note)].join(
                        ' · ',
                      )}
                      side={x.closed ? 'Ditutup' : 'Aktif'}
                      to={'podetail/' + x.id}
                    />
                  ))}
              </details>
            </>
          ) : (
            <div className="inline">
              <Link primary to="edit/new">
                Tambah produk
              </Link>
              <Link to="import">Impor katalog</Link>
            </div>
          )}
          {s.supply
            .filter((g) => g.supplier === vendor.id)
            .map((g) => (
              <Row
                key={g.id}
                img={g.photo ?? s.goods[g.product]?.photo ?? '/aset/p0.webp'}
                name={g.name}
                sub={g.sku + ' · ' + g.unit}
                side={currency(g.price)}
                on={central ? undefined : () => show(g.name, <PriceForm item={g.id} />)}
              />
            ))}
        </Card>
      )}
    </>
  )
}
