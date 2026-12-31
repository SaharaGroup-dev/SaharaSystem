import { setActive } from './accounts'
import { Accounts, ImportMembers } from './accounts-page'
import { dateText } from './controls'
import { auditChange, log, searchTrail } from './audit'
import { Packs } from './packs'
import { setPayHours } from './orders'
import { VerifyLink } from './verifier'
import { QrisSettings } from './payments'
import { ResetDemo } from './reset'
import { BankForm } from './readiness'
import { Entrance } from './entrance'
import { changePassword, inviters } from './auth'
import { useState, type ReactNode } from 'react'
import { Broadcast, Communication, PartnerChat } from './communication'
import { awaiting, isBroadcast, isChat } from './messaging'
import {
  place,
  requestRecovery,
  recoverIdentity,
  monitored,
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
  notify,
  markRead,
  personas,
  rupiah,
  type Account,
} from './domain'
import { branches } from './fixtures'
import { Directory, Branches } from './directory'
import { messagesFor, permittedPage, tabs } from './navigation'
import { Card, Face, Empty, Field, FilePreview, Form, Icon, Link, Row, Tabs, useScreen } from './ui'

function Profile() {
  const { s, a, p, apply, go, show } = useScreen()
  if (p === 'account')
    return (
      <>
        <Card title={a.name}>
          <Row name={personas[a.role]} sub={a.email} />
          {!a.role && <h3>Pribadi</h3>}
          <Row icon="UserRound" name="Kontak dan alamat" to="profile" />
          <Row icon="ShieldCheck" name="Keamanan" to="security" />
          <VerifyLink />
          {a.role !== 6 && <Row icon="Landmark" name="Rekening tujuan" to="bank" />}
          {a.role === 6 && <Row name="Alamat pengiriman" to="addresses" />}
          {a.role === 0 && (
            <>
              <h3>Perusahaan</h3>
              {permittedPage(a, 'settings') && <Row name="Pengaturan perusahaan" to="settings" />}
              {permittedPage(a, 'access') && <Row name="Akses dan rekening" to="access" />}
              {permittedPage(a, 'recovery') && <Row name="Pemulihan akses" to="recovery" />}
              <ResetDemo />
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
      <>
        <div className="access-cards">
          <Card title="Rekening penerima" extra={<Link to="bank">Ubah</Link>}>
            <Row name="Bank" side={a.bank.split(' · ')[0] || 'Belum diisi'} />
            <Row
              name="Nomor rekening"
              side={a.bank.replace(/\D/g, '').replace(/\d(?=\d{4})/g, '•') || 'Belum diisi'}
            />
            <Row name="Nama" side={s.company} />
          </Card>
          <Card title="Akses petugas">
            <Row name="Admin Pusat" />
            <Row name="Akses" side="Pengelola utama" />
            <Row name="Pemulihan akun" side="Tautan sekali pakai melalui email" />
            <button className="btn" onClick={() => go('settings')}>
              Pengaturan perusahaan
            </button>
          </Card>
        </div>
        {permittedPage(a, 'accounts') && (
          <Card>
            <Row
              icon="Users"
              name="Kelola akun"
              sub={s.accounts.length + ' akun terdaftar, status, dan impor Excel'}
              to="accounts"
            />
          </Card>
        )}
      </>
    )
  if (p === 'security')
    return (
      <Card title="Keamanan akun">
        <p>Masuk dengan {[a.username, a.email, a.phone].filter(Boolean).join(', ')}.</p>
        <Form
          submit="Ubah kata sandi"
          on={async (d) => {
            ensure(d.pass === d.repeat, 'Kedua kata sandi baru harus sama.')
            await changePassword(s, a, d.current!, d.pass!, (change) =>
              apply(change, 'Kata sandi diubah. Tautan lama dicabut.'),
            )
          }}
        >
          <Field
            type="password"
            label="Kata sandi sekarang"
            name="current"
            autoComplete="current-password"
          />
          <Field
            type="password"
            label="Kata sandi baru"
            name="pass"
            autoComplete="new-password"
            hint="Minimal 15 karakter. Kalimat pendek lebih mudah diingat."
          />
          <Field
            type="password"
            label="Ulangi kata sandi baru"
            name="repeat"
            autoComplete="new-password"
          />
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
              setPayHours(draft, draft.accounts[a.id]!, Number(d.payHours))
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
          <Field type="money" name="rate" value={s.rate} label="Tarif kirim simulasi" />
          <Field
            type="number"
            name="payHours"
            min={24}
            value={s.payHours ?? 72}
            label="Batas bayar pesanan (jam)"
            hint="Pesanan yang belum dibayar batal otomatis."
          />
          <Field
            name="zone"
            label="Wilayah baru atau yang diperbarui"
            placeholder="Kota, kecamatan"
            optional
          />
          <Field name="zoneRate" label="Ongkir wilayah" type="money" min={0} optional />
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
  if (p === 'bank' && a.role <= 4) return <QrisSettings />
  if (p === 'bank')
    return (
      <Card title="Rekening tujuan">
        <BankForm />
      </Card>
    )
  return (
    <Card title={a.name}>
      <Form
        submit="Simpan"
        on={(d) => {
          apply((draft, x) => {
            ensure(
              !draft.accounts.some((v) => v.id !== x.id && normalize(v.phone) === normalize(d.phone!)),
              'Nomor sudah digunakan.',
            )
            x.phone = d.phone!
            x.nickname = d.nickname ?? ''
            if (d.name) x.name = d.name
            x.address = d.address!
          })
        }}
      >
        {/* Akun pusat dipakai bersama, jadi tidak memakai nama orang. */}
        {!!a.role && <Field name="name" label="Nama lengkap" value={a.name} />}
        {!!a.role && <Field name="nickname" label="Nama panggilan" value={a.nickname} optional />}
        <Field name="phone" label="Nomor HP simulasi" value={a.phone} />
        <Field name="address" label="Alamat" type="textarea" value={a.address} />
      </Form>
    </Card>
  )
}
function ApplicationQueue() {
  const { s, a, go } = useScreen()
  const params = new URLSearchParams(location.search)
  const done = params.get('done') === '1'
  const kinds = [...new Set(s.requests.map((r) => r.kind))]
  const requestedKind = params.get('kind')
  const kind = requestedKind && kinds.includes(requestedKind) ? requestedKind : ''
  const requests = s.requests.filter((r) => !kind || r.kind === kind)
  const pending = requests.filter((r) => r.status === 'Menunggu')
  const rows = done ? requests.filter((r) => r.status !== 'Menunggu') : pending
  function change(completed: boolean, category: string) {
    const query = new URLSearchParams({ tab: '5' })
    if (completed) query.set('done', '1')
    if (category) query.set('kind', category)
    go('members?' + query, true)
  }
  return (
    <>
      <div className="spread application-tools">
        <div className="member-choices" role="group" aria-label="Status pengajuan">
          <button aria-pressed={!done} onClick={() => change(false, kind)}>
            Menunggu ({pending.length})
          </button>
          <button aria-pressed={done} onClick={() => change(true, kind)}>
            Selesai
          </button>
        </div>
        {permittedPage(a, 'newInvite') && (
          <Link primary to="newInvite">
            Ajukan Mitra
          </Link>
        )}
      </div>
      {kinds.length > 1 && (
        <select
          aria-label="Jenis pengajuan"
          className="request-kind"
          value={kind}
          onChange={(e) => change(done, e.target.value)}
        >
          <option value="">Semua jenis</option>
          {kinds.map((label) => (
            <option key={label}>{label}</option>
          ))}
        </select>
      )}
      <Card>
        {rows.map((x) => (
          <Row key={x.id} name={x.name} sub={x.kind} side={x.status} to={'application/' + x.id} />
        ))}
        {!rows.length && (
          <Empty>{done ? 'Belum ada pengajuan yang selesai.' : 'Tidak ada pengajuan yang menunggu.'}</Empty>
        )}
      </Card>
    </>
  )
}

function Applications() {
  const { p, a, s, id, apply, show } = useScreen()
  if (['newInvite', 'move', 'aff'].includes(p)) {
    const invite = p === 'newInvite',
      kind = invite ? 'Pengajuan mitra' : p === 'move' ? 'Perpindahan' : 'Afiliasi'
    return (
      <Card title={kind} extra={!a.role && <Link to="members?tab=5">Lihat Pengajuan Masuk</Link>}>
        {invite && permittedPage(a, 'importMembers') && (
          <Row
            icon="Upload"
            name="Banyak mitra sekaligus"
            sub="Unggah Excel dari template"
            to="importMembers"
          />
        )}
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
                    !draft.requests.some((y) => y.by === x.id && y.kind === kind && y.status === 'Menunggu'),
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
              a.role ? 'Pengajuan diterima.' : 'Pengajuan terkirim dan menunggu tinjauan.',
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
        {req.web && (
          <>
            <Row name="Asal pendaftaran" side="Web utama" />
            <Row name="Kota domisili" side={req.web.city} />
            <Row
              name="Nomor pengundang"
              sub={
                req.web.referral
                  ? s.accounts[req.leader]
                    ? 'Milik ' + s.accounts[req.leader]!.name
                    : 'Tidak cocok dengan mitra aktif'
                  : undefined
              }
              side={req.web.referral || 'Tidak diisi'}
            />
          </>
        )}
        <p>{req.note}</p>
        {req.status !== 'Menunggu' && permittedPage(a, 'members') && (
          <Link to="members?tab=5&done=1">Lihat pengajuan selesai</Link>
        )}
        {req.status === 'Menunggu' && (
          <>
            <Form
              submit="Setujui pengajuan"
              on={(d) => {
                apply((draft, admin) => {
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
                      if (r.web && d.affiliation === 'Terafiliasi') {
                        ensure(d.leader, 'Pilih pengundang untuk mitra terafiliasi.')
                        r.leader = Number(d.leader)
                      }
                      activate(draft, draft.accounts[0]!, r, email, d.affiliation === 'Independen', d.file)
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
                  log(draft, admin, 'Setujui ' + r.kind.toLowerCase(), r.name)
                  if (r.kind !== 'Pengajuan mitra') notify(draft, [r.by], r.kind, r.status, 'account')
                }, 'Persetujuan dicatat. Akses lanjutan melalui simulasi.')
              }}
            >
              {req.kind === 'Pengajuan mitra' && (
                <>
                  <Field
                    label="Penempatan"
                    name="affiliation"
                    options={
                      req.web && req.leader < 0 ? ['Independen', 'Terafiliasi'] : ['Terafiliasi', 'Independen']
                    }
                  />
                  {req.web && (
                    <Field
                      label="Pengundang untuk mitra terafiliasi"
                      name="leader"
                      optional
                      value={req.leader < 0 ? '' : req.leader}
                      options={[
                        ['', 'Belum dipilih'],
                        ...inviters(s).map((x): [string, string] => [String(x.id), x.name + ' · ' + x.branch]),
                      ]}
                    />
                  )}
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
                  <Field name="email" label="Email terverifikasi (simulasi)" type="email" value={req.email} />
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
      <Empty kind="search">Pengajuan tidak ditemukan.</Empty>
    )
  if (!a.role && p === 'members') return <ApplicationQueue />
  const rows = s.requests.filter((r) => (a.role ? r.by === a.id : r.kind === 'Pemulihan'))
  return (
    <Card
      title={p === 'recovery' ? 'Pemulihan' : 'Pengajuan'}
      extra={
        permittedPage(a, 'newInvite') && (
          <Link primary to="newInvite">
            {a.role ? 'Ajukan calon' : 'Ajukan Mitra'}
          </Link>
        )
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
      {!rows.length && <Empty>Belum ada pengajuan.</Empty>}
    </Card>
  )
}
function Team() {
  const { s, a, p, id, tab, show, apply } = useScreen()
  const allowed = (x: Account) => canMonitor(a, x)
  const team = s.accounts.filter((x) => allowed(x) && x.id !== a.id && x.role > 0 && x.role <= 4)
  const target = s.accounts[id]
  if (p === 'member' || p === 'user') {
    if (!target || !allowed(target)) return <Empty kind="denied">Akses ditolak.</Empty>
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
            <Entrance as="section" className="branch-summary">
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
            </Entrance>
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
                {searchTrail(s, { q: target.name }).map((x, i) => (
                  <Row
                    key={i}
                    name={x.action + ' · ' + x.who}
                    sub={[auditChange(x), x.reason].filter(Boolean).join('. ')}
                    side={x.at ? fmt(x.at) : undefined}
                  />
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
                                    (!mentor.role || (mentor.role === 2 && mentor.branch === member.branch)),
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
                                log(draft, admin, 'Tentukan pemantau', member.name, {
                                  to: 'member/' + member.id,
                                  after: mentor.name,
                                  reason: d.note,
                                })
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
                                apply((draft, admin) => {
                                  if (action === 'Aktifkan' || action === 'Tangguhkan')
                                    return setActive(draft, admin, id, action === 'Aktifkan', d.note!)
                                  const x = draft.accounts[id]!
                                  ensure(!x.replacedBy, 'Penugasan sudah berakhir.')
                                  if (action === 'Arsipkan') {
                                    x.archived = true
                                    x.active = false
                                  } else {
                                    x.archived = false
                                    x.active = true
                                  }
                                  recomputeLeader(draft, x.assigned ?? x.inviter)
                                  x.epoch++
                                  log(draft, admin, action + ' akun', x.name, {
                                    to: 'member/' + x.id,
                                    reason: d.note,
                                  })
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
              Nilai ini tidak dapat dicairkan.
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
            {!history.length && <Empty>Belum ada transaksi.</Empty>}
          </Card>
        )}
      </>
    )
  }
  if (p === 'branch') return <Branches />
  return (
    <>
      {!a.role && tab === 5 ? (
        <Applications />
      ) : !a.role && !tab ? (
        <Branches />
      ) : (
        <Directory members={team} />
      )}
    </>
  )
}
export function Notifications({ popup = false }: { popup?: boolean }) {
  return <Messages alerts popup={popup} />
}
function Messages({ alerts = false, popup = false }: { alerts?: boolean; popup?: boolean }) {
  const { p: current, id, s, a, tab, go, apply, show } = useScreen()
  const p = alerts ? 'alerts' : current
  const authorized = messagesFor(s, a)
  const m = authorized.find((x) => x.id === id)
  const [unread, onlyUnread] = useState(false)
  if (p === 'message' && m?.route !== 'mail')
    return m ? (
      <Card title={m.title}>
        <p>{m.text}</p>
        <FilePreview src={m.file} />
        <button
          className="primary"
          onClick={() =>
            apply(
              (_, x) => {
                markRead(x, id)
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
      <Empty kind="denied">Pesan tidak tersedia.</Empty>
    )
  if (p === 'communication') return <Communication />
  const inbox = (body: ReactNode, index: number) => (
    <>
      <Tabs items={tabs.mail!} index={index} on={(i) => go('mail?tab=' + i, true)} />
      {body}
    </>
  )
  if ((p === 'mail' && !tab) || (p === 'message' && m && isChat(s, m))) return inbox(<PartnerChat />, 0)
  if (p === 'mail' || (p === 'message' && m?.route === 'mail'))
    return inbox(
      <Card>
        <div className="transcript">
          {authorized
            .filter((x) => isBroadcast(s, x) && (p === 'mail' || x.id === id))
            .map((x) => (
              <div key={x.id}>
                <Broadcast m={x} />
                {!a.read.includes(x.id) && (
                  <button
                    className="btn"
                    onClick={() => apply((_, actor) => markRead(actor, x.id), 'Pesan dibaca.')}
                  >
                    Mengerti
                  </button>
                )}
              </div>
            ))}
          {!authorized.some((x) => isBroadcast(s, x)) && <Empty>Belum ada siaran.</Empty>}
        </div>
        {s.contact ? (
          <button
            className="btn"
            onClick={() =>
              show(
                'Hubungi Customer Service',
                <>
                  <p>{s.contact}</p>
                  <small>Pratinjau simulasi. Tidak ada pesan yang dikirim.</small>
                </>,
              )
            }
          >
            Hubungi Customer Service
          </button>
        ) : (
          <p>Kontak belum diisi di pengaturan perusahaan.</p>
        )}
      </Card>,
      1,
    )
  const jobs = p === 'alerts' ? reminders(s, a).filter((x) => permittedPage(a, x.to)) : []
  if (p === 'alerts' && !a.role && permittedPage(a, 'communication'))
    for (const n of awaiting(s))
      jobs.unshift({
        title: 'Balas ' + s.accounts[n]!.name,
        detail: 'Pesan belum dibalas',
        to: 'communication?to=' + n,
      })
  const messages = authorized.filter((x) => !unread || !a.read.includes(x.id))
  const openMessage = (messageId: number) =>
    apply(
      (_, actor) => {
        markRead(actor, messageId)
      },
      'Pesan dibaca.',
      chatPath(messageId) ?? 'message/' + messageId,
    )
  function chatPath(messageId: number) {
    const x = authorized.find((v) => v.id === messageId)
    return x && isChat(s, x) ? (a.role ? 'mail' : 'communication?to=' + x.sender) : undefined
  }
  const tasks = jobs.length > 0 && (
    <details>
      <summary>
        {popup && <Icon name="ClipboardList" size={17} />} Pekerjaan terbuka · {jobs.length}
        {popup && <Icon name="ChevronDown" size={16} />}
      </summary>
      {jobs.map((x) => (
        <Row key={x.title + x.to + x.detail} name={x.title} sub={x.detail} to={x.to} />
      ))}
    </details>
  )
  if (popup) {
    const unreadCount = authorized.filter((x) => !a.read.includes(x.id)).length
    return (
      <>
        <div className="notification-filters" role="group" aria-label="Filter notifikasi">
          <button aria-pressed={!unread} onClick={() => onlyUnread(false)}>
            Semua
          </button>
          <button aria-pressed={unread} onClick={() => onlyUnread(true)}>
            Belum dibaca <span>{unreadCount}</span>
          </button>
        </div>
        <section className="notification-feed" aria-label="Pemberitahuan" key={String(unread)}>
          {tasks}
          {messages.map((x) => {
            const fresh = !a.read.includes(x.id)
            return (
              <button
                key={x.id}
                className="notification-item"
                data-unread={fresh}
                onClick={() => openMessage(x.id)}
              >
                <span className="notification-dot">
                  <span className="sr-only">{fresh ? 'Baru' : 'Dibaca'}</span>
                </span>
                <span>
                  <strong>{x.title}</strong>
                  <span>{x.text}</span>
                </span>
                <time dateTime={new Date(x.time).toISOString()}>{fmt(x.time)}</time>
                <Icon name="ChevronRight" size={16} />
              </button>
            )
          })}
          {!messages.length && (
            <p role="status">{unread ? 'Semua notifikasi sudah dibaca.' : 'Belum ada notifikasi.'}</p>
          )}
        </section>
      </>
    )
  }
  return (
    <>
      {tasks}
      <Card
        title="Pemberitahuan"
        extra={
          <button className="btn" aria-pressed={unread} onClick={() => onlyUnread(!unread)}>
            {unread ? 'Semua' : 'Belum dibaca'}
          </button>
        }
      >
        {messages.map((x) => (
          <Row
            key={x.id}
            name={x.title}
            sub={fmt(x.time) + ' · ' + x.text}
            icon="Bell"
            side={a.read.includes(x.id) ? 'Dibaca' : <span className="tag">Baru</span>}
            on={() => openMessage(x.id)}
          />
        ))}
        {!messages.length && <Empty>{unread ? 'Semua sudah dibaca.' : 'Belum ada notifikasi.'}</Empty>}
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
  if (p === 'accounts') return <Accounts />
  if (p === 'importMembers') return <ImportMembers />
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
        side={target.link ? 'Menunggu pemilik' : target.verified === false ? 'Belum dibuat' : 'Sudah dibuat'}
      />
      <div className="inline">
        <button
          className="btn"
          onClick={() =>
            show(
              label,
              <>
                <p>
                  Assalamualaikum, Kak {name}. Akun ARASS & Co sudah dibuat dengan username {target.username}. Buat
                  kata sandi lewat tautan sekali pakai di email Anda. Tautan berlaku 30 menit.
                </p>
                <button
                  className="btn"
                  onClick={() =>
                    navigator.clipboard
                      ? navigator.clipboard
                          .writeText(
                            'Aktivasi simulasi untuk ' + name + '. Buka kotak simulasi melalui portal lokal.',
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
                    apply((draft, admin) => {
                      issueLink(draft, draft.accounts[target.id]!, 'Aktivasi')
                      log(draft, admin, 'Kirim tautan aktivasi', name)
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
                      d.reason + ' · ' + dateText(d.from!) + ' – ' + dateText(d.until!),
                      'account',
                    )
                    log(draft, admin, rights.length ? 'Batasi akun' : 'Peringatkan akun', name, {
                      to: 'member/' + x.id,
                      after: rights.join(', '),
                      reason: d.reason,
                    })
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
          sub={dateText(r.from) + ' – ' + dateText(r.until)}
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
