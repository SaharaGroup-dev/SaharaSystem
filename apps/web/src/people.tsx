import { Skeleton } from './turn'
import { settled } from './member-panel'
import { Accounts, ImportMembers } from './accounts-page'
import { dateText } from './controls'
import { auditChange, searchTrail } from '@ara/core/audit'
import { Packs } from './packs'
import { VerifyLink } from './verifier'
import { QrisSettings } from './payments'
import { BankForm } from './readiness'
import { inviters } from '@ara/core/access'
import { useEffect, useState, type ReactNode } from 'react'
import { Broadcast, Communication, PartnerChat } from './communication'
import { awaiting, isBroadcast, isChat } from '@ara/core/messaging'
import {
  monitored,
  currency,
  potential,
  canRead,
  canMonitor,
  reminders,
  ensure,
  fmt,
  personas,
  rupiah,
  type Account,
} from '@ara/core/domain'
import { branchNames } from '@ara/core/catalog'
import { entered, ask, tell } from './server'
import { GoogleButton } from './login'
import { QuoteReview } from './quote-review'
import { Directory, Branches } from './directory'
import { messagesFor, permittedPage, tabs } from '@ara/core/navigation'
import { Card, Face, Empty, Field, FilePreview, Form, Icon, Link, More, Row, Tabs, useScreen, whatsapp } from './ui'

/** Akun Google bisa belum punya kata sandi, jadi isian sandi lama hanya muncul bila memang ada. */
function Password() {
  const { a, say } = useScreen()
  const [now, set] = useState<{ sandi: boolean; google: boolean }>()
  useEffect(() => {
    let live = true
    ask<{ sandi: boolean; google: boolean }>('auth/keamanan')
      .then((x) => live && set(x))
      .catch((e: Error) => live && say(e.message, true))
    return () => {
      live = false
    }
    // Cukup sekali saat halaman dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a.id])
  if (!now) return <Skeleton cards={[3]} />
  return (
    <>
      <Form
        submit={now.sandi ? 'Ubah kata sandi' : 'Buat kata sandi'}
        on={async (d) => {
          ensure(d.pass === d.repeat, 'Kedua kata sandi baru harus sama.')
          await tell('auth/ganti', { lama: d.current ?? '', sandi: d.pass })
          await entered()
          set({ ...now, sandi: true })
          say('Kata sandi diubah. Perangkat lain sudah keluar.')
        }}
      >
        {now.sandi && (
          <Field type="password" label="Kata sandi sekarang" name="current" autoComplete="current-password" />
        )}
        <Field
          type="password"
          label="Kata sandi baru"
          name="pass"
          autoComplete="new-password"
          hint="Minimal 15 karakter. Kalimat pendek lebih mudah diingat."
        />
        <Field type="password" label="Ulangi kata sandi baru" name="repeat" autoComplete="new-password" />
      </Form>
      {a.role === 6 && (now.google ? <Row name="Google" side="Terhubung" /> : <GoogleButton bind label="Hubungkan Google" />)}
    </>
  )
}
function Profile() {
  const { s, a, p, run, go, show, compact, leave } = useScreen()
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
              <Row name="Kutipan renungan" on={() => show('Kutipan renungan', <QuoteReview />)} />
              {permittedPage(a, 'recovery') && <Row name="Pemulihan akses" to="recovery" />}
            </>
          )}
          {[2, 3].includes(a.role) && <Row name="Ajukan perpindahan" to="move" />}
          <Row name="Notifikasi" to="alerts" />
        </Card>
        {compact && (
          <button className="btn sign-out" onClick={() => void leave()}>
            <Icon name="LogOut" size={18} />
            Keluar
          </button>
        )}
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
          <Card title="Perusahaan">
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
        <Password />
        <button
          className="btn"
          onClick={() =>
            show(
              'Kehilangan akses email',
              <Form
                submit="Ajukan verifikasi"
                on={(d) => run('profile.recovery', { email: d.email!, note: d.note! }, 'Permintaan dikirim ke Admin Pusat.', undefined, { raise: true })}
              >
                <Field name="email" type="email" label="Email baru" />
                <Field name="note" label="Keterangan untuk pemeriksaan" />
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
        <Ask contact={s.contact} />
      </Card>
    )
  if (p === 'settings')
    return (
      <Card title="Perusahaan">
        <Form
          submit="Simpan"
          on={(d) =>
            run('settings.save', {
              name: d.name!,
              contact: d.contact!,
              evidence: d.evidence === 'Wajib',
              tariff: d.tariff as 'Tarif tetap',
              rate: rupiah(d.rate),
              payHours: Number(d.payHours),
              zone: d.zone,
              zoneRate: d.zoneRate ? rupiah(d.zoneRate) : undefined,
              holidays: d.holidays
                ? d.holidays.split(/[\s,]+/).filter(Boolean).map((x) => x.split('/').reverse().join('-'))
                : [],
            }, undefined, undefined, { raise: true })
          }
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
          <Field type="money" name="rate" value={s.rate} label="Tarif kirim" />
          <Field
            type="number"
            name="payHours"
            min={24}
            max={336}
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
          <Field
            name="holidays"
            label="Hari besar untuk renungan"
            type="textarea"
            value={s.holidays?.map((x) => x.split('-').reverse().join('/')).join(', ')}
            placeholder="10/03/2027, 17/05/2027"
            optional
          />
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
                  onClick={() => void run('settings.zone.remove', { zone: name })}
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
        on={(d) =>
          run('profile.save', { name: d.name, nickname: d.nickname, phone: d.phone!, address: d.address! }, undefined, undefined, { raise: true })
        }
      >
        {/* Akun pusat dipakai bersama, jadi tidak memakai nama orang. */}
        {!!a.role && <Field name="name" label="Nama lengkap" value={a.name} />}
        {!!a.role && <Field name="nickname" label="Nama panggilan" value={a.nickname} optional />}
        <Field name="phone" label="Nomor HP" value={a.phone} />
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
  const { p, a, s, id, run, show } = useScreen()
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
          on={(d) =>
            run(
              'request.create',
              {
                kind,
                name: d.name,
                phone: d.phone,
                email: d.email,
                branch: d.branch,
                note: d.note,
                leader: d.leader ? Number(d.leader) : undefined,
              },
              a.role ? 'Pengajuan terkirim dan menunggu tinjauan.' : 'Pengajuan diterima.',
              a.role ? (invite ? 'invite' : 'account') : 'members?tab=5', { raise: true },
            )
          }
        >
          {invite ? (
            <>
              <Field name="name" label="Nama lengkap" />
              <Field name="phone" label="Nomor WhatsApp" />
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
            <Field name="branch" label="Cabang tujuan" options={branchNames(s).filter((x) => x !== a.branch)} />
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
              on={(d) =>
                run(
                  'request.approve',
                  {
                    id,
                    email: d.email,
                    affiliation: d.affiliation as 'Independen' | undefined,
                    leader: d.leader ? Number(d.leader) : undefined,
                    file: d.file,
                    follow: s.accounts.filter((c) => d['follow' + c.id]).map((c) => c.id),
                  },
                  ['Pengajuan mitra', 'Pemulihan'].includes(req.kind)
                    ? 'Disetujui. Tautan akses dikirim ke emailnya.'
                    : 'Pengajuan disetujui.', undefined, { raise: true },
                )
              }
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
                  <Field name="email" label="Email" type="email" value={req.email} />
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
                    on={(d) => run('request.reject', { id, note: d.note! }, 'Pengajuan ditolak.', undefined, { raise: true })}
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
        p !== 'recovery' && permittedPage(a, 'newInvite') && (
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
      {!rows.length && <Empty>{p === 'recovery' ? 'Belum ada permintaan pemulihan.' : 'Belum ada pengajuan.'}</Empty>}
    </Card>
  )
}
function Team() {
  const { s, a, p, id, tab, show, run } = useScreen()
  const allowed = (x: Account) => canMonitor(a, x)
  const team = s.accounts.filter((x) => allowed(x) && x.id !== a.id && x.role > 0 && x.role <= 4)
  const target = s.accounts[id]
  if (p === 'member' || p === 'user') {
    if (!target || !allowed(target)) return <Empty kind="denied">Akses ditolak.</Empty>
    const history = monitored(s, a, target)
    const transactions = settled(s, a, target)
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
                  onClick={() => show('Atur akun ini', <AccountActions target={target} />)}
                >
                  Atur akun ini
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
                onClick={() => void run('account.remind', { id }, 'Pengingat terkirim.')}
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
                <More name="jejak" list={searchTrail(s, { q: target.name })}>
                  {(x, i) => (
                    <Row
                      key={i}
                      name={x.action + ' · ' + x.who}
                      sub={[auditChange(x), x.reason].filter(Boolean).join('. ')}
                      side={x.at ? fmt(x.at) : undefined}
                    />
                  )}
                </More>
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
                    <Link to={'branch/' + branchNames(s).indexOf(target.branch)}>Cabang {target.branch}</Link>
                  )}
                  {[2, 3].includes(target.role) && target.active && (
                    <button
                      className="btn"
                      onClick={() =>
                        show(
                          'Tentukan pemantau',
                          <Form
                            submit="Simpan penempatan"
                            on={(d) => run('account.monitor', { id, leader: Number(d.leader), note: d.note! }, undefined, undefined, { raise: true })}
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
                              on={(d) =>
                                action === 'Aktifkan' || action === 'Tangguhkan'
                                  ? run('account.active', { ids: [id], active: action === 'Aktifkan', note: d.note! }, undefined, undefined, { raise: true })
                                  : run('account.archive', { id, archived: action === 'Arsipkan', note: d.note! }, undefined, undefined, { raise: true })
                              }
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
            <More name="riwayat" list={history}>
              {(o) => (
                <Row
                  key={o.id}
                  name={'#' + o.id}
                  sub={o.stage}
                  side={currency(o.total)}
                  img={s.goods[o.lines[0]!.product]?.photo}
                  to={canRead(a, o) ? 'order/' + o.id : undefined}
                />
              )}
            </More>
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
  const { p: current, id, s, a, tab, go, run, show } = useScreen()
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
          onClick={() => void run('message.read', { id }, 'Pesan dibaca.', m.route)}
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
                    onClick={() => void run('message.read', { id: x.id }, 'Pesan dibaca.')}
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
                  <Ask contact={s.contact} />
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
    void run('message.read', { id: messageId }, '', chatPath(messageId) ?? 'message/' + messageId)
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
      <More name="kerja" list={jobs}>
        {(x) => <Row key={x.title + x.to + x.detail} name={x.title} sub={x.detail} to={x.to} />}
      </More>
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
          <More name="popup" list={messages}>
            {(x) => {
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
            }}
          </More>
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
        <More name="daftar" list={messages}>
          {(x) => (
            <Row
              key={x.id}
              name={x.title}
              sub={fmt(x.time) + ' · ' + x.text}
              icon="Bell"
              side={a.read.includes(x.id) ? 'Dibaca' : <span className="tag">Baru</span>}
              on={() => openMessage(x.id)}
            />
          )}
        </More>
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
/** Tulis pesan, lalu lanjutkan di WhatsApp bila kontak perusahaan memuat nomor. */
function Ask({ contact }: { contact: string }) {
  const [text, write] = useState('')
  const phone = contact.match(/(?:\+?62|0)8[\d\s-]{7,14}/)?.[0]
  if (!phone) return null
  return (
    <>
      <label>
        Pesan
        <textarea value={text} maxLength={1000} onChange={(e) => write(e.target.value)} />
      </label>
      <a className="btn" target="_blank" rel="noopener" href={whatsapp(phone, text)}>
        Buka WhatsApp
      </a>
    </>
  )
}
/** Tautan sekali pakai untuk pemilik akun. Dikirim ke emailnya, dan bisa diteruskan lewat WhatsApp. */
function Access({ target }: { target: Account }) {
  const { say } = useScreen()
  const [link, set] = useState(''),
    [busy, wait] = useState(false)
  const text =
    'Assalamualaikum, Kak ' + target.name + '. Akun ARASS & Co sudah siap' +
    (target.username ? ' dengan username ' + target.username : '') +
    '. Buat kata sandi lewat tautan sekali pakai ini: ' + link
  if (!link)
    return (
      <>
        <p>Tautan sebelumnya tidak berlaku lagi. Tautan baru juga dikirim ke {target.email}.</p>
        <button
          className="primary"
          disabled={busy}
          onClick={async () => {
            wait(true)
            try {
              const { tautan } = await tell<{ tautan: string }>('auth/salin-tautan', { id: target.id })
              set(location.origin + tautan)
            } catch (e) {
              say((e as Error).message, true)
            }
            wait(false)
          }}
        >
          Buat tautan
        </button>
      </>
    )
  return (
    <>
      <p style={{ overflowWrap: 'anywhere' }}>{text}</p>
      <a className="primary" target="_blank" rel="noopener" href={whatsapp(target.phone, text)}>
        Kirim lewat WhatsApp
      </a>
      <button
        className="btn"
        onClick={() =>
          navigator.clipboard.writeText(text).then(
            () => say('Pesan disalin.'),
            () => say('Salin pesan secara manual.', true),
          )
        }
      >
        Salin pesan
      </button>
    </>
  )
}
function AccountActions({ target }: { target: Account }) {
  const { run, show } = useScreen()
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
          onClick={() => show(label, <Access target={target} />)}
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
                on={(d) =>
                  run('account.restrict', {
                    id: target.id,
                    reason: d.reason!,
                    from: d.from!,
                    until: d.until!,
                    rights: (['login', 'orders', 'pos', 'invite', 'promo', 'team'] as const).filter((k) => d[k]),
                  }, undefined, undefined, { raise: true })
                }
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
                  void run('account.unrestrict', { id: target.id, restriction: r.id }, 'Pembatasan dicabut.')
          }
        />
      ))}
    </>
  )
}
