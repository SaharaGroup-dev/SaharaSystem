import { useState } from 'react'
import { FileInput } from './controls'
import { personas, type Account } from './domain'
import {
  importMembers,
  lockedStatus,
  memberHeaders,
  memberIssues,
  resendLinks,
  setActive,
  standing,
  type Standing,
} from './accounts'
import { memberTemplate, readRows, saveFile } from './spreadsheet'
import { Card, Chips, Download, Empty, Face, Field, Filter, Form, Icon, Link, Row, useFilter, useScreen } from './ui'

const groups: Record<string, (x: Account) => boolean> = {
  Semua: () => true,
  'Kepala Cabang': (x) => x.role === 1,
  Leader: (x) => x.role === 2,
  'Agen Terafiliasi': (x) => x.role === 3,
  'Agen Independen': (x) => x.role === 4,
  Supplier: (x) => x.role === 5,
  Pelanggan: (x) => x.role === 6,
  Admin: (x) => !x.role,
}
const states: Standing[] = ['Aktif', 'Nonaktif', 'Belum aktivasi', 'Arsip']
const reasons = {
  off: ['Permintaan pemilik akun', 'Lama tidak aktif', 'Melanggar aturan mitra', 'Dugaan akun disalahgunakan'],
  on: ['Permintaan pemilik akun', 'Masalah sudah selesai', 'Kembali bergabung'],
}
const place = (x: Account) => x.branch || (x.role === 4 ? 'Pusat' : '')

/** Ubah status satu akun: pilih alasan, langsung tersimpan. */
function Toggle({ id }: { id: number }) {
  const { s, apply } = useScreen()
  const x = s.accounts[id]!,
    on = !x.active
  const open = s.orders.filter(
    (o) => (o.buyer === id || o.seller === id) && !o.pos && !['Selesai', 'Batal', 'Refund selesai'].includes(o.stage),
  ).length
  const save = (reason: string) =>
    apply((d, admin) => setActive(d, admin, id, on, reason), x.name + (on ? ' aktif kembali.' : ' dinonaktifkan.'))
  return (
    <div className="status-sheet">
      <p>
        {on
          ? 'Pemilik bisa masuk dan bertransaksi lagi.'
          : 'Pemilik langsung keluar dan tidak bisa masuk. Riwayat, stok, dan rekeningnya tetap tersimpan.'}
        {!on && x.role === 1 && ' Cabang ' + x.branch + ' dikelola pusat sampai diaktifkan lagi.'}
      </p>
      {!on && open > 0 && (
        <p className="status-note">
          Masih ada {open} pesanan berjalan. Selesaikan atau alihkan setelah akun dinonaktifkan.
        </p>
      )}
      <h3>Pilih alasan</h3>
      <div className="status-reasons">
        {reasons[on ? 'on' : 'off'].map((text) => (
          <button key={text} className="btn" onClick={() => save(text)}>
            {text}
          </button>
        ))}
      </div>
      <details>
        <summary>Alasan lain</summary>
        <Form submit={on ? 'Aktifkan' : 'Nonaktifkan'} on={(d) => void save(d.note!)}>
          <Field name="note" label="Alasan" placeholder="Minimal 5 karakter" />
        </Form>
      </details>
    </div>
  )
}

export function Accounts() {
  const { s, a, go, show, compact } = useScreen()
  const [q, find] = useFilter('q'),
    [group, pick] = useFilter('role', 'Semua'),
    [state, narrow] = useFilter('state'),
    [shown, more] = useState(30)
  const text = q.trim().toLowerCase()
  const matches = s.accounts.filter(
    (x) =>
      (!state || standing(x) === state) &&
      [x.name, x.username, x.email, x.phone, x.branch, 'ID ' + x.id].join(' ').toLowerCase().includes(text),
  )
  const list = matches
    .filter(groups[group] ?? groups.Semua!)
    .sort((x, y) => x.role - y.role || x.name.localeCompare(y.name, 'id'))
  const search = <Filter value={q} on={find} placeholder={compact ? 'Cari nama, HP, atau email' : 'Nama, username, HP, atau email'} />
  const status = (
    <select aria-label="Status akun" value={state} onChange={(e) => narrow(e.target.value)}>
      <option value="">Semua status</option>
      {states.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  )
  const exported = (
    <Download
      name="Akun"
      rows={[
        ['ID', 'Nama', 'Username', 'Peran', 'Cabang', 'Nomor HP', 'Email', 'Status'],
        ...list.map((x) => [
          x.id,
          x.name,
          x.username ?? '',
          personas[x.role]!,
          place(x),
          x.phone,
          x.email,
          standing(x),
        ]),
      ]}
    />
  )
  const add = (
    <button className={compact ? 'square' : 'primary'} aria-label="Impor mitra" onClick={() => go('importMembers')}>
      <Icon name="Upload" size={18} />
      {!compact && 'Impor mitra'}
    </button>
  )
  return (
    <>
      <div className="list-head accounts-head">
        <div className="head-row">
          {search}
          {!compact && status}
          {add}
        </div>
        <Chips
          label="Peran akun"
          items={Object.entries(groups).map(([name, test]) => ({ name, count: matches.filter(test).length }))}
          value={group}
          on={(name) => {
            more(30)
            pick(name)
          }}
        />
      </div>
      <Card
        title={list.length + ' akun'}
        extra={compact ? status : exported}
      >
        {list.slice(0, shown).map((x) => {
          const lock = lockedStatus(s, x),
            now = standing(x)
          return (
            <div className="account-line" key={x.id}>
              <button className="account-open" onClick={() => go(x.role ? 'member/' + x.id : 'account')}>
                <Face name={x.name} />
                <span className="grow">
                  <strong>{x.name}</strong>
                  <small>{[personas[x.role], place(x)].filter(Boolean).join(' · ')}</small>
                </span>
              </button>
              {now !== 'Aktif' && <span className={'tag' + (now === 'Arsip' ? '' : ' warn')}>{now}</span>}
              {x.role > 0 && !x.archived && (
                <button
                  className="account-switch"
                  role="switch"
                  aria-checked={x.active}
                  aria-label={'Akun ' + x.name + ' aktif'}
                  title={lock || undefined}
                  disabled={!!lock}
                  onClick={() =>
                    show((x.active ? 'Nonaktifkan ' : 'Aktifkan ') + x.name + '?', <Toggle id={x.id} />)
                  }
                >
                  <span className="d20-switch" />
                </button>
              )}
              {x.id === a.id && <small>Akun Anda</small>}
            </div>
          )
        })}
        {!list.length && <Empty kind="search">Tidak ada akun yang cocok.</Empty>}
        {list.length > shown && (
          <button className="btn" onClick={() => more(shown + 30)}>
            Tampilkan {Math.min(30, list.length - shown)} akun lagi
          </button>
        )}
        {compact && !!list.length && exported}
      </Card>
    </>
  )
}

/** Banyak akun mitra sekaligus dari satu berkas Excel. */
export function ImportMembers() {
  const { s, apply, say } = useScreen()
  const [rows, set] = useState<string[][]>([]),
    [file, name] = useState(''),
    [made, finish] = useState<number[]>([]),
    [attempt, retry] = useState(0)
  const issues = memberIssues(s, rows),
    wrong = issues.filter((x) => x.length).length
  async function read(chosen?: File) {
    set([])
    name(chosen?.name ?? '')
    if (!chosen) return
    try {
      set(await readRows(chosen, memberHeaders, 'Berkas belum berisi mitra. Isi mulai baris 2 di lembar Mitra.'))
    } catch (e) {
      say((e as Error).message, true)
    }
  }
  if (made.length) {
    const people = made.map((id) => s.accounts[id]!)
    const waiting = people.filter((x) => standing(x) === 'Belum aktivasi')
    return (
      <Card
        title={people.length + ' akun dibuat'}
        extra={
          <Download
            name="Akun mitra baru"
            rows={[
              ['Nama', 'Username', 'Peran', 'Cabang', 'Nomor HP', 'Email'],
              ...people.map((x) => [x.name, x.username ?? '', personas[x.role]!, place(x), x.phone, x.email]),
            ]}
          />
        }
      >
        <p>
          Setiap pemilik membuat kata sandinya lewat tautan aktivasi di email (simulasi). Tautan berlaku 30 menit dan
          bisa dikirim ulang.
        </p>
        {people.map((x) => (
          <Row
            key={x.id}
            avatar={x.name}
            name={x.name}
            sub={x.username + ' · ' + [personas[x.role], place(x)].filter(Boolean).join(' · ')}
            side={<span className={'tag' + (standing(x) === 'Aktif' ? '' : ' warn')}>{standing(x)}</span>}
            to={'member/' + x.id}
          />
        ))}
        <div className="inline">
          <Link primary to="accounts">
            Buka Kelola akun
          </Link>
          {!!waiting.length && (
            <button
              className="btn"
              onClick={() =>
                apply((d, admin) => {
                  resendLinks(d, admin, made)
                }, 'Tautan aktivasi disiapkan ulang untuk ' + waiting.length + ' akun.')
              }
            >
              Kirim ulang tautan
            </button>
          )}
          <button
            className="link"
            onClick={() => {
              finish([])
              set([])
              name('')
              retry(attempt + 1)
            }}
          >
            Impor berkas lain
          </button>
        </div>
      </Card>
    )
  }
  return (
    <Card
      title="Impor mitra dari Excel"
      extra={
        <button
          className="btn"
          onClick={() =>
            memberTemplate(s).then(
              (content) => saveFile('Template mitra.xlsx', content),
              () => say('Template gagal dibuat. Coba lagi.', true),
            )
          }
        >
          <Icon name="Download" size={17} />
          Unduh template
        </button>
      }
    >
      <p className="import-guide">
        Isi satu mitra per baris di template, lalu pilih berkasnya di sini. Petunjuk dan nomor pengundang ada di lembar
        berikutnya.
      </p>
      <FileInput
        key={attempt}
        aria-label="Pilih berkas Excel"
        accept=".xlsx"
        onChange={(e) => void read(e.target.files?.[0])}
      />
      {!!rows.length && (
        <>
          <p role="status">
            <strong>{rows.length} mitra terbaca.</strong>{' '}
            {wrong ? wrong + ' baris perlu diperbaiki di Excel, lalu pilih berkasnya lagi.' : 'Semua siap dibuat.'}
          </p>
          {rows
            .map((r, i) => ({ r, i, problems: issues[i]! }))
            .sort((x, y) => +!!y.problems.length - +!!x.problems.length)
            .slice(0, 50)
            .map(({ r, i, problems }) => (
              <Row
                key={i}
                name={r[0] || 'Tanpa nama'}
                sub={
                  problems.length ? (
                    <span className="warn-text">{problems.join('. ')}</span>
                  ) : (
                    [r[3], r[1], r[2]].join(' · ')
                  )
                }
                side={<span className={'tag' + (problems.length ? ' warn' : '')}>Baris {i + 2}</span>}
              />
            ))}
          {rows.length > 50 && <small>Menampilkan 50 baris, yang bermasalah didahulukan.</small>}
          {!wrong && (
            <Form
              submit={'Buat ' + rows.length + ' akun'}
              on={() => {
                let ids: number[] = []
                apply(
                  (d, admin) => {
                    ids = importMembers(d, admin, rows, file)
                  },
                  rows.length + ' akun mitra dibuat.',
                  undefined,
                  { raise: true },
                )
                finish(ids)
              }}
            >
              {s.evidenceRequired !== false && (
                <label className="check">
                  <input required type="checkbox" />
                  Identitas dan bukti pendaftaran sudah diperiksa
                </label>
              )}
            </Form>
          )}
        </>
      )}
    </Card>
  )
}
