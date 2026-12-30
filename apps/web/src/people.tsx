import {
  place,
  requestRecovery,
  recoverIdentity,
  monitored,
  recipients,
  offerPack,
  available,
  currency,
  potential,
  canRead,
  activate,
  blocked,
  canMonitor,
  normalizedPhone as normalize,
  recomputeLeader,
  reminders,
  ensure,
  issueLink,
  fmt,
  integer,
  notify,
  personas,
  price,
  rupiah,
  type Account,
} from './domain'
import { branches } from './fixtures'
import { Directory, Branches } from './directory'
import { tabs, messagesFor, permittedPage } from './navigation'
import { Card, Face, Empty, Field, FilePreview, Form, Link, Row, Tabs, useScreen } from './ui'

function Profile() {
  const { s, a, p, apply, go, show } = useScreen()
  if (p === 'account')
    return (
      <>
        <Card title={a.name}>
          <Row name={personas[a.role]} sub={a.email} />
          <Row icon="UserRound" name="Kontak dan alamat" to="profile" />
          <Row icon="ShieldCheck" name="Keamanan" to="security" />
          {a.role !== 6 && <Row icon="Landmark" name="Rekening tujuan" to="bank" />}
          {a.role === 6 && <Row name="Alamat pengiriman" to="addresses" />}
          {a.role === 0 && (
            <>
              <Row name="Pengaturan perusahaan" to="settings" />
              <Row name="Akses dan rekening" to="access" />
              <Row name="Pemulihan akses" to="recovery" />
            </>
          )}
          {[2, 3].includes(a.role) && <Row name="Ajukan perpindahan" to="move" />}
          <Row name="Notifikasi" to="alerts" />
        </Card>
        <button className="btn" onClick={() => go('login')}>
          Keluar
        </button>
      </>
    )
  if (p === 'access')
    return (
      <Card title="Akses pengguna">
        {s.accounts.map((x) => (
          <Row
            key={x.id}
            name={x.name}
            sub={personas[x.role]}
            side={x.archived ? 'Arsip' : x.active ? 'Aktif' : 'Ditangguhkan'}
            to={'member/' + x.id}
          />
        ))}
      </Card>
    )
  if (p === 'security')
    return (
      <Card title="Keamanan akun">
        <p>Gunakan data fiktif untuk simulasi ini. Sandi tidak disimpan.</p>
        <Form
          submit="Ubah sandi"
          on={(d) => {
            ensure(d.pass && d.pass === d.repeat, 'Kedua isian harus sama.')
            apply((_, x) => {
              x.epoch++
              x.link = undefined
            }, 'Sandi simulasi diubah. Tautan lama dicabut.')
          }}
        >
          <Field type="password" label="Sandi demo baru" name="pass" />
          <Field type="password" label="Ulangi sandi" name="repeat" />
        </Form>
        <button
          className="btn"
          onClick={() =>
            show(
              'Kehilangan akses email',
              <Form
                submit="Ajukan verifikasi"
                on={(d) => {
                  apply((draft, x) => {
                    requestRecovery(draft, x, d.email!, d.note!)
                  })
                }}
              >
                <Field name="email" type="email" label="Email simulasi baru" />
                <Field name="note" label="Keterangan identitas fiktif" />
              </Form>,
            )
          }
        >
          Email tidak bisa diakses
        </button>
      </Card>
    )
  if (p === 'help')
    return (
      <Card title="Hubungi kami">
        <p>{s.contact}</p>
        <Form
          submit="Pratinjau WhatsApp"
          on={(d) =>
            show(
              'WhatsApp · Simulasi',
              <>
                <p>{d.message}</p>
                <small>Pesan tidak dikirim.</small>
              </>,
            )
          }
        >
          <Field name="message" label="Pesan" type="textarea" />
        </Form>
      </Card>
    )
  if (p === 'settings')
    return (
      <Card title="Perusahaan">
        <Form
          submit="Simpan"
          on={(d) => {
            apply((draft) => {
              draft.regional = d.tariff === 'Tarif wilayah'
              if (d.zone) {
                ensure(d.zone.trim().length > 2 && d.zoneRate, 'Isi wilayah dan nominal ongkir.')
                draft.zoneRates = { ...draft.zoneRates, [d.zone]: rupiah(d.zoneRate) }
              }
              draft.rate = rupiah(d.rate)
              draft.needsQuote = d.tariff === 'Konfirmasi manual'
              draft.contact = d.contact!
              draft.company = d.name!
              draft.evidenceRequired = d.evidence === 'Wajib'
            })
          }}
        >
          <Field name="name" value={s.company} label="Nama perusahaan" />
          <Field name="contact" value={s.contact} label="Kontak bantuan" />
          <Field
            name="evidence"
            label="Bukti pendaftaran"
            options={['Wajib', 'Opsional']}
            value={s.evidenceRequired === false ? 'Opsional' : 'Wajib'}
          />
          <Field
            label="Penentuan ongkir"
            name="tariff"
            value={s.needsQuote ? 'Konfirmasi manual' : s.regional ? 'Tarif wilayah' : 'Tarif tetap'}
            options={['Tarif tetap', 'Tarif wilayah', 'Konfirmasi manual']}
          />
          <Field type="number" name="rate" value={s.rate} label="Tarif kirim simulasi" />
          <Field
            name="zone"
            label="Wilayah baru atau yang diperbarui"
            placeholder="Kota, kecamatan"
            optional
          />
          <Field name="zoneRate" label="Ongkir wilayah" type="number" min={0} optional />
          <small>Wilayah tanpa tarif akan ditinjau penjual sebelum pembayaran.</small>
        </Form>
        {Object.entries(s.zoneRates ?? {}).map(([name, value]) => (
          <Row
            key={name}
            name={name}
            side={currency(value)}
            on={() =>
              show(
                'Hapus tarif wilayah',
                <button
                  className="btn"
                  onClick={() =>
                    apply((draft) => {
                      delete draft.zoneRates?.[name]
                    })
                  }
                >
                  Hapus tarif {name}
                </button>,
              )
            }
          />
        ))}
      </Card>
    )
  return (
    <Card title={a.name}>
      <Form
        submit="Simpan"
        on={(d) => {
          apply((draft, x) => {
            if (p === 'bank') x.bank = d.bank!
            else {
              ensure(
                !draft.accounts.some((v) => v.id !== x.id && normalize(v.phone) === normalize(d.phone!)),
                'Nomor sudah digunakan.',
              )
              x.phone = d.phone!
              x.nickname = d.nickname ?? ''
              x.name = d.name!
              x.address = d.address!
            }
          })
        }}
      >
        {p === 'bank' ? (
          <Field name="bank" label="Rekening simulasi" value={a.bank} />
        ) : (
          <>
            <Field name="name" label="Nama lengkap" value={a.name} />
            <Field name="nickname" label="Nama panggilan" value={a.nickname} optional />
            <Field name="phone" label="Nomor HP simulasi" value={a.phone} />
            <Field name="address" label="Alamat" type="textarea" value={a.address} />
          </>
        )}
      </Form>
    </Card>
  )
}
function Packs() {
  const { a, s, p, id, apply, show } = useScreen()
  if (p === 'pack') {
    const targets = recipients(s, a)
    return (
      <Card title={a.role ? 'Agen baru' : 'Agen Independen baru'}>
        <Form
          submit="Pratinjau penawaran"
          on={(d) => {
            const to = targets.filter((x) => d['to' + x.id])
            ensure(to.length, 'Pilih penerima.')
            const items = s.goods.filter((g) => g.active && integer(d['qty' + g.id], 0) > 0)
            ensure(items.length && d.title, 'Isi nama dan minimal satu produk.')
            const lines: [number, number][] = items.map((g) => [g.id, integer(d['qty' + g.id])])
            show(
              'Pratinjau penawaran',
              <>
                <h3>{d.title}</h3>
                {to.map((x) => (
                  <Card key={x.id} title={x.name}>
                    {items.map((g) => (
                      <Row
                        name={g.name}
                        key={g.id}
                        sub={d['qty' + g.id] + ' × ' + currency(price(g, x.role))}
                        side={currency(price(g, x.role) * BigInt(d['qty' + g.id]!))}
                      />
                    ))}
                    <Row
                      name="Total produk"
                      side={currency(
                        items.reduce((n, g) => n + price(g, x.role) * BigInt(d['qty' + g.id]!), 0n),
                      )}
                    />
                  </Card>
                ))}
                <small>Stok diperiksa lagi saat pemesanan. Berlaku tujuh hari.</small>
                <button
                  className="primary"
                  onClick={() =>
                    apply(
                      (draft, x) =>
                        offerPack(
                          draft,
                          x,
                          d.title!,
                          to.map((t) => t.id),
                          lines,
                        ),
                      'Paket dikirim.',
                      'packs',
                    )
                  }
                >
                  Kirim penawaran
                </button>
              </>,
            )
          }}
        >
          <Field name="title" label="Nama paket" />
          {!targets.length && <Empty>Belum ada penerima yang memenuhi syarat.</Empty>}
          {targets.map((t) => (
            <label className="check" key={t.id}>
              <input type="checkbox" data-draft-choice name={'to' + t.id} />
              {t.name}
            </label>
          ))}
          {s.goods
            .filter((g) => g.active)
            .map((g) => (
              <div key={g.id}>
                <Field name={'qty' + g.id} label={g.name} type="number" min={0} value={0} />
                <small>
                  Tersedia {available(s, a.id, g.id)} {g.unit}
                </small>
              </div>
            ))}
          <Row name="Masa tawaran" side="7 hari" />
        </Form>
      </Card>
    )
  }
  const mine = s.packs.filter((x) => x.to === a.id || x.by === a.id)
  const item = mine.find((x) => x.id === id)
  if (p === 'packdetail')
    return item ? (
      <Card title={item.title}>
        {Object.entries(item.cart).map(([i, c]) => (
          <Row key={i} name={s.goods[+i]!.name} side={c.qty} />
        ))}
        {item.to === a.id && item.status === 'Baru' && item.expires > Date.now() && (
          <div className="inline">
            {['Terima', 'Tolak'].map((t) => (
              <button
                key={t}
                className="btn"
                onClick={() =>
                  apply(
                    (d, x) => {
                      const pack = d.packs.find((v) => v.id === id)!
                      ensure(
                        pack.to === x.id &&
                          recipients(d, d.accounts[pack.by]!).includes(x) &&
                          pack.status === 'Baru' &&
                          pack.expires > Date.now(),
                        'Penawaran sudah berakhir.',
                      )
                      pack.status = t
                      if (t === 'Terima')
                        for (const [item, line] of Object.entries(pack.cart)) {
                          const old = x.cart[+item]
                          x.cart[+item] = {
                            qty: integer((old?.qty ?? 0) + line.qty),
                            price: line.price,
                            packs: [...(old?.packs ?? []), pack.id],
                          }
                        }
                      notify(d, [pack.by], pack.title, t, pack.by === 0 ? 'members' : 'packs')
                    },
                    'Respons dicatat.',
                    t === 'Terima' ? 'basket' : 'packs',
                  )
                }
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </Card>
    ) : (
      <Empty />
    )
  return (
    <Card
      title="Penawaran paket"
      extra={
        a.role <= 1 && (
          <Link primary to="pack">
            Susun paket
          </Link>
        )
      }
    >
      {mine.map((x) => (
        <Row
          key={x.id}
          name={x.title}
          sub={'Berlaku sampai ' + fmt(x.expires)}
          side={
            x.order
              ? '#' + x.order
              : x.status === 'Baru'
                ? x.expires < Date.now()
                  ? 'Berakhir'
                  : x.viewed
                    ? 'Dilihat'
                    : 'Baru'
                : x.status
          }
          to={
            x.order && s.orders.some((o) => o.id === x.order && canRead(a, o))
              ? 'order/' + x.order
              : 'packdetail/' + x.id
          }
        />
      ))}
      {!mine.length && <Empty />}
    </Card>
  )
}
function Applications() {
  const { p, a, s, id, apply, show } = useScreen()
  if (['newInvite', 'move', 'aff'].includes(p)) {
    const invite = p === 'newInvite',
      kind = invite ? 'Pengajuan mitra' : p === 'move' ? 'Perpindahan' : 'Afiliasi'
    return (
      <Card title={kind} extra={!a.role && <Link to="members?tab=5">Lihat Pengajuan Masuk</Link>}>
        <Form
          submit="Kirim pengajuan"
          on={(d) => {
            apply(
              (draft, x) => {
                const phone = normalize(d.phone ?? x.phone)
                if (invite)
                  ensure(
                    !blocked(x, 'invite') &&
                      /^62\d{8,13}$/.test(phone) &&
                      !draft.accounts.some((y) => normalize(y.phone) === phone) &&
                      !draft.requests.some((y) => y.status === 'Menunggu' && normalize(y.phone) === phone),
                    'Nomor tidak valid atau sudah terdaftar.',
                  )
                else
                  ensure(
                    !draft.requests.some(
                      (y) => y.by === x.id && y.kind === kind && y.status === 'Menunggu',
                    ),
                    'Permintaan masih diproses.',
                  )
                const id = ++draft.seq
                draft.requests.unshift({
                  id,
                  name: d.name ?? x.name,
                  phone,
                  email: d.email ?? '',
                  by: x.id,
                  kind,
                  note: d.branch ?? d.note ?? '',
                  status: 'Menunggu',
                  leader: Number(d.leader ?? 2),
                })
                notify(draft, [0], kind, d.name ?? x.name, 'application/' + id)
              },
              'Pengajuan diterima.',
              a.role ? (invite ? 'invite' : 'account') : 'members?tab=5',
            )
          }}
        >
          {invite ? (
            <>
              <Field name="name" label="Nama lengkap" />
              <Field name="phone" label="WhatsApp simulasi" />
              <Field type="email" name="email" label="Email untuk aktivasi" optional />
              {a.role <= 1 && (
                <Field
                  name="leader"
                  label="Leader"
                  options={s.accounts
                    .filter(
                      (x) =>
                        x.role === 2 && x.active && !x.archived && (a.role === 0 || x.branch === a.branch),
                    )
                    .map((x) => [String(x.id), x.name])}
                />
              )}
              <Field name="note" label="Catatan" optional />
            </>
          ) : (
            <Field name="branch" label="Cabang tujuan" options={branches.filter((x) => x !== a.branch)} />
          )}
        </Form>
      </Card>
    )
  }
  const req = s.requests.find((r) => r.id === id)
  if (p === 'application')
    return req ? (
      <Card title={req.kind}>
        <Row name={req.name} sub={req.phone} side={req.status} />
        <p>{req.note}</p>
        {req.status === 'Menunggu' && (
          <>
            <Form
              submit="Setujui pengajuan"
              on={(d) => {
                apply(
                  (draft) => {
                    const r = draft.requests.find((x) => x.id === id)!
                    ensure(r.status === 'Menunggu', 'Sudah ditinjau.')
                    const email = d.email?.toLowerCase(),
                      source = draft.accounts[r.by]!
                    if (r.kind === 'Pengajuan mitra' || r.kind === 'Pemulihan') {
                      ensure(
                        email &&
                          /\.(invalid|test)$/.test(email) &&
                          !draft.accounts.some((x) => x.email.toLowerCase() === email),
                        'Gunakan email simulasi unik .test atau .invalid.',
                      )
                      if (r.kind === 'Pengajuan mitra') {
                        activate(
                          draft,
                          draft.accounts[0]!,
                          r,
                          email,
                          d.affiliation === 'Independen',
                          d.file,
                        )
                      } else {
                        recoverIdentity(draft, draft.accounts[0]!, r, email)
                      }
                    } else {
                      place(
                        draft,
                        draft.accounts[0]!,
                        source,
                        r.note,
                        Number(d.leader),
                        draft.accounts.filter((c) => d['follow' + c.id]).map((c) => c.id),
                      )
                    }
                    r.status = 'Disetujui'
                    draft.audit.unshift(r.kind + ' · ' + r.name)
                    if (r.kind !== 'Pengajuan mitra') notify(draft, [r.by], r.kind, r.status, 'account')
                  },
                  'Persetujuan dicatat. Akses lanjutan melalui simulasi.',
                  'members?tab=5',
                )
              }}
            >
              {req.kind === 'Pengajuan mitra' && (
                <>
                  <Field label="Penempatan" name="affiliation" options={['Terafiliasi', 'Independen']} />
                  <Field
                    name="file"
                    label="Bukti pendaftaran"
                    type="file"
                    optional={s.evidenceRequired === false}
                  />
                </>
              )}
              {['Perpindahan', 'Afiliasi'].includes(req.kind) && (
                <Field
                  label="Penanggung jawab baru"
                  name="leader"
                  options={s.accounts
                    .filter((x) => x.active && (x.role === 0 || (x.branch === req.note && x.role === 2)))
                    .map((x) => [String(x.id), x.name])}
                />
              )}
              {req.kind === 'Perpindahan' && (
                <>
                  <small>
                    Perpindahan berlaku sejak disetujui. Anggota yang tetap di cabang asal akan dipantau
                    pusat.
                  </small>
                  {s.accounts
                    .filter((x) => canMonitor(s.accounts[req.by]!, x))
                    .map((x) => (
                      <label key={x.id} className="check">
                        <input type="checkbox" name={'follow' + x.id} />
                        {x.name} ikut pindah
                      </label>
                    ))}
                </>
              )}
              {['Pengajuan mitra', 'Pemulihan'].includes(req.kind) && (
                <>
                  <Field
                    name="email"
                    label="Email terverifikasi (simulasi)"
                    type="email"
                    value={req.email}
                  />
                  <label className="check">
                    <input required type="checkbox" />
                    Identitas dan alamat telah diperiksa
                  </label>
                </>
              )}
            </Form>
            <button
              className="btn"
              onClick={() =>
                show(
                  'Tolak pengajuan',
                  <Form
                    submit="Tolak"
                    on={(d) => {
                      apply((draft) => {
                        const r = draft.requests.find((x) => x.id === id)!
                        r.status = 'Ditolak'
                        r.note = d.note!
                        if (r.kind !== 'Pengajuan mitra') notify(draft, [r.by], r.kind, r.status, 'account')
                      })
                    }}
                  >
                    <Field label="Alasan" name="note" />
                  </Form>,
                )
              }
            >
              Tolak pengajuan
            </button>
          </>
        )}
      </Card>
    ) : (
      <Empty />
    )
  const rows = s.requests.filter((r) =>
    a.role ? r.by === a.id : p === 'recovery' ? r.kind === 'Pemulihan' : true,
  )
  return (
    <Card
      title={p === 'recovery' ? 'Pemulihan' : 'Pengajuan'}
      extra={
        <Link primary to="newInvite">
          {a.role ? 'Ajukan calon' : 'Form Pengajuan Mitra'}
        </Link>
      }
    >
      {rows.map((x) => (
        <Row
          key={x.id}
          name={x.name}
          sub={x.kind}
          side={x.status}
          to={!a.role ? 'application/' + x.id : undefined}
        />
      ))}
      {!rows.length && <Empty />}
    </Card>
  )
}
function Team() {
  const { s, a, p, id, tab, go, show, apply } = useScreen()
  const allowed = (x: Account) => canMonitor(a, x)
  const team = s.accounts.filter((x) => allowed(x) && x.id !== a.id && x.role > 0 && x.role <= 4)
  const visible = team.filter(
    (x) => a.role || tab === 4 || (tab === 3 ? x.role === 3 || x.role === 4 : x.role === tab),
  )
  const target = s.accounts[id]
  if (p === 'member' || p === 'user') {
    if (!target || !allowed(target)) return <Empty>Akses ditolak.</Empty>
    const history = monitored(s, a, target)
    const transactions = history.filter((o) => o.paid && o.stage !== 'Batal' && !(o.refund && !o.shipped))
    const last = Math.max(0, ...transactions.map((o) => o.paid!))
    const children = s.accounts.filter(
      (x) =>
        x.id !== id &&
        x.branch === target.branch &&
        !x.archived &&
        allowed(x) &&
        ((target.role === 1 && x.role === 2) ||
          ([2, 3].includes(target.role) && (x.assigned ?? x.inviter) === id)),
    )
    const accountStatus = target.archived ? 'Arsip' : target.active ? 'Aktif' : 'Nonaktif'
    return (
      <>
        {!a.role && (
          <>
            <Card>
              <div className="spread">
                <Face name={target.name} />
                <span className="grow">
                  <small>
                    {personas[target.role]} · ID {id}
                  </small>
                  <h2>{target.name}</h2>
                  <small>
                    {target.phone} · {target.branch || 'Independen'}
                  </small>
                </span>
                <button
                  className="primary"
                  onClick={() => show('Kelola akun', <AccountActions target={target} />)}
                >
                  Kelola akun
                </button>
              </div>
            </Card>
            <section className="branch-summary">
              {[
                [
                  'Pembelian lunas',
                  currency(transactions.reduce((n, o) => n + o.total - (o.refunded ?? 0n), 0n)),
                ],
                ['Pesanan', history.length],
                ['Anggota langsung', children.length],
                ['Akun', accountStatus],
              ].map(([label, value]) => (
                <div key={label}>
                  {label}
                  <b>{value}</b>
                </div>
              ))}
            </section>
          </>
        )}
        <Card title={a.role ? target.name : 'Akses & jaringan'}>
          <Row name={personas[target.role]} side={target.branch || 'Independen'} />
          <Row name="Terakhir aktif" side={last ? fmt(last) : 'Belum bertransaksi'} />
          <Row name="Transaksi terverifikasi" side={transactions.length} />
          <Row
            name="Jumlah produk"
            side={transactions.flatMap((o) => o.lines).reduce((n, x) => n + x.qty, 0)}
          />
          {a.role === 2 &&
            Date.now() - (last || target.placed || target.joined || Date.now()) >= 2592000000 && (
              <button
                className="btn"
                onClick={() =>
                  apply((draft, actor) => {
                    const member = draft.accounts[id]!
                    ensure(canMonitor(actor, member), 'Akses anggota berubah.')
                    ensure(
                      !draft.messages.some(
                        (m) =>
                          m.title === 'Pengingat dari ' + actor.name &&
                          m.to.includes(id) &&
                          Date.now() - m.time < 86400000,
                      ),
                      'Pengingat sudah dikirim hari ini.',
                    )
                    notify(
                      draft,
                      [id],
                      'Pengingat dari ' + actor.name,
                      'Periksa persediaan sebelum memesan kembali.',
                      'catalog',
                    )
                  }, 'Pengingat simulasi dicatat.')
                }
              >
                Kirim pengingat
              </button>
            )}
          {a.role !== 2 && (
            <Row
              name="Total transaksi"
              side={'Rp' + transactions.reduce((n, x) => n + x.total, 0n).toLocaleString('id-ID')}
            />
          )}
          {!a.role && (
            <>
              <Row name="Email" side={target.email} />
              <Row
                name="Pengundang"
                side={target.inviter === undefined ? 'Tidak ada' : s.accounts[target.inviter]?.name}
              />
              <details>
                <summary>Riwayat perubahan</summary>
                {s.audit
                  .filter((t) => t.includes(target.name))
                  .map((t, i) => (
                    <p key={i}>{t}</p>
                  ))}
              </details>
              <Row
                name="Status"
                side={target.archived ? 'Arsip' : target.active ? 'Aktif' : 'Ditangguhkan'}
              />
              {target.id !== 0 && (
                <>
                  {target.joined && <Row name="Bergabung" side={fmt(target.joined)} />}
                  {target.placed && <Row name="Penempatan terakhir" side={fmt(target.placed)} />}
                  {target.branch && (
                    <Link to={'branch/' + branches.indexOf(target.branch)}>Cabang {target.branch}</Link>
                  )}
                  {[2, 3].includes(target.role) && target.active && (
                    <button
                      className="btn"
                      onClick={() =>
                        show(
                          'Tentukan pemantau',
                          <Form
                            submit="Simpan penempatan"
                            on={(d) => {
                              apply((draft, admin) => {
                                const member = draft.accounts[id]!,
                                  mentor = draft.accounts[Number(d.leader)]!,
                                  previous = member.assigned ?? member.inviter
                                ensure(
                                  !admin.role &&
                                    mentor.id !== member.id &&
                                    mentor.active &&
                                    !mentor.archived &&
                                    (!mentor.role ||
                                      (mentor.role === 2 && mentor.branch === member.branch)),
                                  'Periksa pemantau.',
                                )
                                for (
                                  let m: Account | undefined = mentor;
                                  m && m.role;
                                  m = draft.accounts[m.assigned ?? m.inviter ?? 0]
                                )
                                  ensure(m.id !== id, 'Hubungan berulang tidak diperbolehkan.')
                                member.assigned = mentor.id
                                member.placed = Date.now()
                                member.epoch++
                                recomputeLeader(draft, previous)
                                recomputeLeader(draft, mentor.id)
                                draft.audit.unshift(member.name + ' · ' + mentor.name + ' · ' + d.note)
                              })
                            }}
                          >
                            <Field
                              label="Penanggung jawab"
                              name="leader"
                              options={s.accounts
                                .filter(
                                  (x) =>
                                    x.active &&
                                    !x.archived &&
                                    x.id !== target.id &&
                                    (!x.role || (x.role === 2 && x.branch === target.branch)),
                                )
                                .map((x) => [String(x.id), x.name])}
                            />
                            <Field name="note" label="Alasan" />
                          </Form>,
                        )
                      }
                    >
                      Tentukan pemantau
                    </button>
                  )}
                  <div className="inline">
                    {[
                      target.active ? 'Tangguhkan' : 'Aktifkan',
                      target.archived ? 'Pulihkan' : 'Arsipkan',
                    ].map((action) => (
                      <button
                        className="btn"
                        key={action}
                        onClick={() =>
                          show(
                            action,
                            <Form
                              submit={action}
                              on={(d) => {
                                apply((draft) => {
                                  const x = draft.accounts[id]!
                                  ensure(!x.replacedBy, 'Penugasan sudah berakhir.')
                                  if (action === 'Arsipkan') {
                                    x.archived = true
                                    x.active = false
                                  } else if (action === 'Pulihkan') {
                                    x.archived = false
                                    x.active = true
                                  } else x.active = action === 'Aktifkan' && !x.archived
                                  recomputeLeader(draft, x.assigned ?? x.inviter)
                                  x.epoch++
                                  draft.audit.unshift(x.name + ' · ' + action + ' · ' + d.note)
                                })
                              }}
                            >
                              <Field name="note" label="Alasan" />
                            </Form>,
                          )
                        }
                      >
                        {action}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </Card>
        {!a.role && (
          <Card title="Potensi keuntungan bulan ini">
            <b className="big">{currency(potential(s, id))}</b>
            <small>
              Dihitung dari selisih harga beli stok dan harga jual standar. Nilai ini tidak dapat dicairkan.
            </small>
          </Card>
        )}
        {a.role !== 2 && children.length > 0 && (
          <Card title="Anggota langsung">
            {children.map((x) => (
              <Row
                key={x.id}
                name={x.name}
                sub={personas[x.role]}
                side={x.active ? 'Aktif' : 'Nonaktif'}
                to={'member/' + x.id}
              />
            ))}
          </Card>
        )}
        {a.role !== 2 && (
          <Card title="Transaksi & riwayat">
            {history.map((o) => (
              <Row
                key={o.id}
                name={'#' + o.id}
                sub={o.stage}
                side={currency(o.total)}
                img={s.goods[o.lines[0]!.product]?.photo}
                to={canRead(a, o) ? 'order/' + o.id : undefined}
              />
            ))}
            {!history.length && <Empty />}
          </Card>
        )}
      </>
    )
  }
  if (p === 'branch') return <Branches />
  return (
    <>
      {!a.role && <Tabs items={tabs.members!} index={tab} on={(n) => go('members?tab=' + n)} />}
      {!a.role && tab === 5 ? (
        <Applications />
      ) : !a.role && !tab ? (
        <Branches />
      ) : (
        <Directory members={visible} />
      )}
    </>
  )
}
function Messages() {
  const { p, id, s, a, apply, tab, go, show } = useScreen()
  const authorized = messagesFor(s, a)
  const m = authorized.find((x) => x.id === id)
  if (p === 'message')
    return m ? (
      <Card title={m.title}>
        <p>{m.text}</p>
        <FilePreview src={m.file} />
        <button
          className="primary"
          onClick={() =>
            apply(
              (_, x) => {
                if (!x.read.includes(id)) x.read.push(id)
              },
              'Pesan dibaca.',
              m.route,
            )
          }
        >
          Buka tujuan
        </button>
      </Card>
    ) : (
      <Empty>Pesan tidak tersedia.</Empty>
    )
  if (p === 'communication')
    return (
      <>
        <Tabs items={tabs.communication!} index={tab} on={(n) => go('communication?tab=' + n)} />
        <Card title={tab ? 'Riwayat Siaran' : 'Pesan'}>
          {tab ? (
            s.messages
              .filter((x) => x.route === 'mail')
              .map((x) => (
                <Row
                  key={x.id}
                  name={x.title}
                  sub={x.text}
                  side={
                    x.to.filter((i) => s.accounts[i]?.read.includes(x.id)).length +
                    ' / ' +
                    x.to.length +
                    ' dibaca'
                  }
                />
              ))
          ) : (
            <Form
              submit="Pratinjau"
              on={(d) => {
                const recipients = s.accounts.filter(
                  (x) =>
                    x.role > 0 &&
                    x.role < 5 &&
                    x.active &&
                    !x.archived &&
                    (d.all || d['role' + x.role] || d['account' + x.id]),
                )
                ensure(recipients.length, 'Tidak ada penerima yang aktif.')
                show(
                  'Pratinjau siaran',
                  <>
                    <h2>{d.title}</h2>
                    <p>{d.text}</p>
                    <FilePreview src={d.file} />
                    <button
                      className="primary"
                      onClick={() =>
                        apply(
                          (draft) =>
                            notify(
                              draft,
                              recipients.map((x) => x.id),
                              d.title!,
                              d.text!,
                              'mail',
                              d.file,
                              !!d.popup,
                            ),
                          'Siaran simulasi dikirim.',
                          'communication?tab=1',
                        )
                      }
                    >
                      Kirim ke {recipients.length} penerima
                    </button>
                  </>,
                )
              }}
            >
              <fieldset>
                <legend>Penerima</legend>
                {['Semua mitra', ...personas.slice(1, 5)].map((name, i) => (
                  <label className="check" key={name}>
                    <input type="checkbox" data-draft-choice name={i ? 'role' + i : 'all'} />
                    {name}
                  </label>
                ))}
              </fieldset>
              <details>
                <summary>Pilih akun</summary>
                {s.accounts
                  .filter((x) => x.active && !x.archived && x.role > 0 && x.role < 5)
                  .map((x) => (
                    <label key={x.id} className="check">
                      <input type="checkbox" data-draft-choice name={'account' + x.id} />
                      {x.name}
                    </label>
                  ))}
              </details>
              <Field label="Judul" name="title" />
              <Field label="Isi" name="text" type="textarea" />
              <Field name="file" label="Lampiran" type="file" optional />
              <label className="check">
                <input type="checkbox" data-draft-choice name="popup" />
                Tampilkan saat dibuka
              </label>
            </Form>
          )}
        </Card>
      </>
    )
  const jobs = p === 'alerts' ? reminders(s, a).filter((x) => permittedPage(a, x.to)) : []
  const messages = authorized.filter((x) => p !== 'mail' || x.route === 'mail')
  return (
    <>
      {jobs.length > 0 && (
        <Card title="Pekerjaan terbuka">
          {jobs.map((x) => (
            <Row key={x.title + x.to + x.detail} name={x.title} sub={x.detail} to={x.to} />
          ))}
        </Card>
      )}
      <Card title={p === 'mail' ? 'Kotak Masuk' : undefined}>
        {messages.map((x) => (
          <Row
            key={x.id}
            name={x.title}
            sub={fmt(x.time) + ' · ' + x.text}
            icon="Bell"
            side={a.read.includes(x.id) ? 'Dibaca' : <span className="tag">Baru</span>}
            on={() =>
              apply(
                (_, actor) => {
                  if (!actor.read.includes(x.id)) actor.read.push(x.id)
                },
                'Pesan dibaca.',
                'message/' + x.id,
              )
            }
          />
        ))}
        {!messages.length && <Empty />}
      </Card>
    </>
  )
}
export function People() {
  const { p } = useScreen()
  if (['communication', 'mail', 'message', 'alerts'].includes(p)) return <Messages />
  if (['members', 'team', 'member', 'user', 'branch'].includes(p)) return <Team />
  if (['newInvite', 'invite', 'aff', 'move', 'recovery', 'application'].includes(p)) return <Applications />
  if (['packs', 'pack', 'packdetail'].includes(p)) return <Packs />
  return <Profile />
}
function AccountActions({ target }: { target: Account }) {
  const { apply, show, say } = useScreen()
  const name = target.name
  const label = target.link ? 'Terbitkan ulang akses' : 'Kirim Akses Akun'
  return (
    <>
      <Row
        name="Status akses"
        side={
          target.link ? 'Menunggu pemilik' : target.verified === false ? 'Belum dibuat' : 'Sudah dibuat'
        }
      />
      <div className="inline">
        <button
          className="btn"
          onClick={() =>
            show(
              label,
              <>
                <p>
                  Assalamualaikum, Kak {name}. Akun ARA sudah aktif. Buat sandi melalui tautan sekali pakai
                  pada kotak masuk simulasi.
                </p>
                <button
                  className="btn"
                  onClick={() =>
                    navigator.clipboard
                      ? navigator.clipboard
                          .writeText(
                            'Aktivasi simulasi untuk ' +
                              name +
                              '. Buka kotak simulasi melalui portal lokal.',
                          )
                          .then(
                            () => say('Pesan aktivasi disalin.'),
                            () => say('Salin pesan secara manual.'),
                          )
                      : say('Silakan salin teks di atas.')
                  }
                >
                  Salin Pesan Aktivasi
                </button>
                <button
                  className="primary"
                  onClick={() =>
                    apply((draft) => {
                      issueLink(draft, draft.accounts[target.id]!, 'Aktivasi')
                      draft.audit.unshift('Tautan aktivasi · ' + name)
                    }, 'Pesan disiapkan di kotak simulasi. WhatsApp tidak dikirim.')
                  }
                >
                  Kirim via WhatsApp · Simulasi
                </button>
              </>,
            )
          }
        >
          {label}
        </button>
        <button
          className="btn"
          onClick={() =>
            show(
              'Pembatasan akun',
              <Form
                submit="Catat keputusan"
                on={(d) => {
                  apply((draft, admin) => {
                    const x = draft.accounts[target.id]!
                    ensure(
                      admin.role === 0 && d.from! <= d.until! && d.reason,
                      'Periksa masa berlaku dan alasan.',
                    )
                    const rights = ['login', 'orders', 'pos', 'invite', 'promo', 'team'].filter((k) => d[k])
                    ;(x.restrictions ??= []).push({
                      id: ++draft.seq,
                      reason: d.reason,
                      from: d.from!,
                      until: d.until!,
                      rights,
                    })
                    if (rights.length) x.epoch++
                    notify(
                      draft,
                      [x.id],
                      rights.length ? 'Pembatasan akun' : 'Peringatan',
                      d.reason + ' · ' + d.from + ' – ' + d.until,
                      'account',
                    )
                    draft.audit.unshift(admin.name + ' · ' + name + ' · ' + d.reason)
                  })
                }}
              >
                <Field name="reason" label="Alasan" />
                <Field type="date" label="Mulai" name="from" />
                <Field type="date" label="Berakhir" name="until" />
                <small>Tanpa pembatasan, pengguna menerima peringatan.</small>
                {Object.entries({
                  login: 'Masuk',
                  orders: 'Pesanan',
                  pos: 'POS',
                  invite: 'Undangan',
                  promo: 'Promo',
                  team: 'Pemantauan',
                }).map(([k, v]) => (
                  <label className="check" key={k}>
                    <input type="checkbox" name={k} />
                    {v}
                  </label>
                ))}
              </Form>,
            )
          }
        >
          Pembatasan akun
        </button>
      </div>
      {target.restrictions?.map((r) => (
        <Row
          key={r.id}
          name={r.reason}
          sub={r.from + ' – ' + r.until}
          side={r.revoked ? 'Dicabut' : 'Cabut'}
          on={
            r.revoked
              ? undefined
              : () =>
                  apply((d) => {
                    d.accounts[target.id]!.restrictions!.find((x) => x.id === r.id)!.revoked = Date.now()
                  })
          }
        />
      ))}
    </>
  )
}
