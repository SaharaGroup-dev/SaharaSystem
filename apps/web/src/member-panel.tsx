import { useEffect, useEffectEvent, useState } from 'react'
import { canMonitor, currency, day, fmt, monitored, personas, type Account, type State } from '@ara/core/domain'
import { choices, group, parent } from '@ara/core/placement'
import { dateText } from './controls'
import { Face, Field, Form, Icon, useMark, useScreen } from './ui'

/** Bergabung dalam tujuh hari terakhir. */
export const newcomer = (x: Account) => !!x.joined && Date.now() - x.joined < 604800000
/** Pembelian lunas yang tidak batal dan tidak dikembalikan sebelum dikirim. */
export const settled = (s: State, a: Account, x: Account) =>
  monitored(s, a, x).filter((o) => o.paid && o.stage !== 'Batal' && !(o.refund && !o.shipped))

export function marks(x: Account) {
  const today = new Date().toISOString().slice(0, 10)
  return [
    x.archived ? 'Arsip' : x.active ? 'Aktif' : x.role === 1 ? 'Dikelola pusat' : 'Ditangguhkan',
    x.verified === false && 'Belum buat sandi',
    x.restrictions?.some((r) => !r.revoked && r.from <= today && r.until >= today) && 'Sanksi aktif',
    newcomer(x) && 'Baru',
  ].filter((tag) => typeof tag === 'string')
}
export function Marks({ list }: { list: string[] }) {
  return list.map((tag) => (
    <span key={tag} className={'tag' + (['Baru', 'Aktif'].includes(tag) ? '' : ' warn')}>
      {tag}
    </span>
  ))
}

function Placement({ member: x }: { member: Account }) {
  const { s, run } = useScreen()
  const [index, choose] = useState(0)
  const options = choices(s, x)
  const current = options[index]
  if (!current) return null
  return (
    <Form
      submit="Simpan perubahan"
      on={(d) =>
        run(
          'account.placement',
          { id: x.id, epoch: x.epoch, role: x.role, title: current.title, impact: current.impact, reason: d.reason! },
          'Penempatan diperbarui.', undefined, { raise: true },
        )
      }
    >
      <label>
        Penugasan {x.name}
        <select value={index} onChange={(e) => choose(Number(e.target.value))}>
          {options.map((o, i) => (
            <option key={i} value={i}>
              {o.title}
            </option>
          ))}
        </select>
      </label>
      <p>{current.impact}</p>
      <Field name="reason" label="Alasan perubahan" />
    </Form>
  )
}

function Brief({ member }: { member: Account }) {
  const { s, a, go, show } = useScreen()
  const x = s.accounts[member.id]!
  const bought = settled(s, a, x)
  const last = Math.max(0, ...bought.map((o) => o.paid!))
  const above = x.role === 2 || x.role === 3 ? s.accounts[parent(x) ?? -1] : undefined
  const below = s.accounts.filter(
    (m) =>
      m.id !== x.id &&
      !m.archived &&
      canMonitor(a, m) &&
      (x.role === 1 ? [2, 3].includes(m.role) && m.branch === x.branch : m.role === 3 && parent(m) === x.id),
  )
  const leaders = below.filter((m) => m.role === 2).length
  const facts: [string, string | number | false | undefined][] = [
    ['Nomor HP', a.role !== 2 && x.phone],
    ['Email', !a.role && x.email],
    ['Penanggung jawab', above && (above.role ? above.name : 'Pusat')],
    [
      'Anggota',
      (x.role === 1 || x.role === 2) &&
        [x.role === 1 && leaders + ' leader', below.length - leaders + ' agen'].filter(Boolean).join(' · '),
    ],
    ['Bergabung', !!x.joined && dateText(day(x.joined))],
    ['Terakhir aktif', last ? fmt(last) : 'Belum bertransaksi'],
    ['Transaksi', bought.length],
    ['Total transaksi', a.role !== 2 && currency(bought.reduce((n, o) => n + o.total - (o.refunded ?? 0n), 0n))],
  ]
  return (
    <div className="member-brief">
      <div className="member-who">
        <Face name={x.name} />
        <div>
          <h3>{x.name}</h3>
          <small>
            {personas[x.role]}
            {x.role < 4 && ' · ' + group(x)}
          </small>
        </div>
      </div>
      <div className="member-marks">
        <Marks list={marks(x)} />
      </div>
      <dl>
        {facts.map(
          ([label, value]) =>
            value !== false &&
            value !== undefined &&
            value !== '' && (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ),
        )}
      </dl>
      <div className="member-do">
        {!a.role && !!choices(s, x).length && (
          <button className="btn" onClick={() => show('Ubah penempatan', <Placement member={x} />)}>
            Ubah jabatan / pindah
          </button>
        )}
        <button className="primary" onClick={() => go('member/' + x.id)}>
          Buka profil
        </button>
      </div>
    </div>
  )
}

/** Ringkasan mitra: panel kanan di layar lebar, lembar dari bawah di HP. */
export function useMember() {
  const { s, a, compact, show } = useScreen()
  // Pilihan ikut entri riwayat, jadi panelnya masih terbuka saat kembali dari profil.
  const [id, set] = useState(() => (history.state as { mitra?: number } | null)?.mitra)
  const shown = compact || id === undefined ? undefined : s.accounts[id]
  const member = shown && canMonitor(a, shown) ? shown : undefined
  function keep(next?: number) {
    history.replaceState({ ...history.state, mitra: next }, '')
    set(next)
  }
  useMark('member', !!member)
  const escape = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === 'Escape' && !document.querySelector('dialog[open], :popover-open')) keep()
  })
  useEffect(() => {
    if (!member) return
    const close = (e: KeyboardEvent) => escape(e)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [member])
  return {
    current: member?.id,
    select: (x: Account) =>
      compact ? show('Profil mitra', <Brief member={x} />) : keep(x.id === member?.id ? undefined : x.id),
    panel: member && (
      <div className="member-side" role="complementary" aria-label="Profil mitra">
        <div className="spread">
          <h2>Profil mitra</h2>
          <button className="square" aria-label="Tutup" onClick={() => keep()}>
            <Icon name="X" />
          </button>
        </div>
        <Brief key={member.id} member={member} />
      </div>
    ),
  }
}
