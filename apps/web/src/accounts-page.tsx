import { useRef, useState } from 'react'
import { FileInput } from './controls'
import { personas, type Account } from '@ara/core/domain'
import {
  lockedStatus,
  memberHeaders,
  memberIssues,
  standing,
  type Standing,
} from '@ara/core/accounts'
import { useMember } from './member-panel'
import { MailIssues } from './mail-issues'
import { memberTemplate, readRows, saveFile } from './spreadsheet'
import { Card, Download, Empty, Face, Field, Filter, Form, Icon, Link, Row, useFilter, useScreen } from './ui'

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
  const { s, run } = useScreen()
  const x = s.accounts[id]!,
    on = !x.active
  const open = s.orders.filter(
    (o) => (o.buyer === id || o.seller === id) && !o.pos && !['Selesai', 'Batal', 'Refund selesai'].includes(o.stage),
  ).length
  const save = (reason: string) =>
    run('account.active', { ids: [id], active: on, note: reason }, x.name + (on ? ' aktif kembali.' : ' dinonaktifkan.'))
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
          <button key={text} className="btn" onClick={() => void save(text)}>
            {text}
          </button>
        ))}
      </div>
      <details>
        <summary>Alasan lain</summary>
        <Form submit={on ? 'Aktifkan' : 'Nonaktifkan'} on={(d) => save(d.note!)}>
          <Field name="note" label="Alasan" placeholder="Minimal 5 karakter" />
        </Form>
      </details>
    </div>
  )
}

export function Accounts() {
  const { s, a, go, show, compact } = useScreen()
  const { current, select: pickMember, panel } = useMember()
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
  const trigger = useRef<HTMLButtonElement>(null)
  const choice = (label: string, on: boolean, use: () => void, count?: number) => (
    <button
      key={label}
      className="btn"
      aria-pressed={on}
      onClick={() => {
        more(30)
        use()
      }}
    >
      {label}
      {count !== undefined && ' · ' + count}
    </button>
  )
  const used = [group !== 'Semua' && group, state].filter(Boolean)
  const filter = (
    <>
      <button
        ref={trigger}
        className="square"
        aria-label={used.length ? 'Filter aktif' : 'Filter'}
        title="Filter"
        data-on={!!used.length || undefined}
        popoverTarget="account-filter"
      >
        <Icon name="ListFilter" size={19} />
      </button>
      <div
        id="account-filter"
        popover="auto"
        className="filter-pop"
        onBeforeToggle={(e) => {
          if (e.newState !== 'open') return
          const box = trigger.current!.getBoundingClientRect()
          e.currentTarget.style.top = box.bottom + 6 + 'px'
          e.currentTarget.style.right = Math.max(12, Math.min(innerWidth - box.right, innerWidth - 372)) + 'px'
        }}
      >
        <h3>Peran</h3>
        <div role="group" aria-label="Peran akun">
          {Object.entries(groups).map(([name, test]) =>
            choice(name, name === group, () => pick(name), matches.filter(test).length),
          )}
        </div>
        <h3>Status</h3>
        <div role="group" aria-label="Status akun">
          {choice('Semua status', !state, () => narrow(''))}
          {states.map((x) => choice(x, x === state, () => narrow(x)))}
        </div>
        {!!used.length && (
          <button
            className="link"
            onClick={() => {
              more(30)
              pick('Semua')
              narrow('')
            }}
          >
            Hapus filter
          </button>
        )}
      </div>
    </>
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
      {panel}
      <MailIssues />
      <div className="list-head accounts-head">
        <div className="head-row">
          {search}
          {filter}
          {add}
        </div>
      </div>
      <Card
        title={[list.length + ' akun', ...used].join(' · ')}
        extra={!compact && exported}
      >
        {list.slice(0, shown).map((x) => {
          const lock = lockedStatus(s, x),
            now = standing(x)
          return (
            <div className="account-line" key={x.id}>
              <button
                className="account-open"
                aria-current={x.id === current || undefined}
                onClick={() => (x.role ? pickMember(x) : go('account'))}
              >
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
  const { s, run, say } = useScreen()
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
          Setiap pemilik membuat kata sandinya lewat tautan aktivasi di email. Tautan berlaku 3 hari dan bisa
          dikirim ulang.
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
                void run('account.resend', { ids: made }, 'Tautan aktivasi dikirim ulang ke ' + waiting.length + ' akun.')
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
              on={async () => {
                const done = await run(
                  'account.import',
                  { rows, file },
                  rows.length + ' akun mitra dibuat.',
                  undefined,
                  { raise: true },
                )
                if (done) finish(done.value)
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
