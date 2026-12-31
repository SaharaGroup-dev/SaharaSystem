import {
  appoint,
  ensure,
  place,
  recomputeLeader,
  type Account,
  type State,
} from './domain.ts'

export const parent = (x: Account) => x.assigned ?? x.inviter
export const available = (x: Account) => x.active && !x.archived
export const team = (s: State, x: Account) =>
  s.accounts.filter(
    (m) => !m.archived && parent(m) === x.id && m.branch === x.branch && [2, 3].includes(m.role),
  )
export const group = (x: Account) => (x.role === 4 ? 'Independen' : x.branch || 'Belum ditempatkan')
/** Perubahan penempatan yang sah untuk satu mitra. Layar dan server memakai daftar yang sama. */
export function choices(s: State, x: Account) {
  const options: {
    title: string
    impact: string
    run: (s: State, a: Account, m: Account, note: string) => void
  }[] = []
  const prev = s.accounts[parent(x) ?? 0]
  const loss =
    prev?.role === 2
      ? prev.name + ' · ' + team(s, prev).length + ' → ' + (team(s, prev).length - 1) + '. '
      : ''
  if (x.archived || x.replacedBy) return options
  if (x.role === 1)
    options.push({
      title: x.active ? 'Kelola sementara di pusat' : 'Kembalikan penugasan',
      impact: x.active
        ? 'Akses kepala cabang ditangguhkan. Stok dan rekening tetap pada pemiliknya.'
        : 'Akses kepala cabang dipulihkan.',
      run: (_s, _a, m) => {
        m.active = !m.active
        m.epoch++
      },
    })
  if (!available(x) && x.role !== 1) return options
  if (x.role === 3)
    options.push({
      title: 'Jadikan agen independen',
      impact: loss + 'Pesanan baru dilayani pusat. Keranjang dikosongkan.',
      run: (d, _a, m) => {
        const old = parent(m)
        ensure(!team(d, m).length, 'Alihkan anggota terlebih dahulu.')
        m.role = 4
        m.branch = ''
        m.branchOwner = undefined
        m.assigned = 0
        m.placed = Date.now()
        m.epoch++
        m.cart = {}
        for (const pack of d.packs) if (pack.to === m.id && pack.status === 'Baru') pack.status = 'Dibatalkan'
        recomputeLeader(d, old)
      },
    })
  for (const h of s.accounts.filter((y) => y.role === 1 && !y.replacedBy && !y.archived)) {
    const leaders = s.accounts.filter((y) => y.role === 2 && available(y) && y.branch === h.branch)
    // Cabang baru belum punya Leader, jadi anggota pertamanya dipantau pusat.
    if (h.active && x.role >= 3 && !leaders.length && x.branch !== h.branch)
      options.push({
        title: h.branch + ' · Dipantau pusat',
        impact: loss + 'Belum ada Leader di ' + h.branch + '. Keranjang dikosongkan.',
        run: (d, a, m) => place(d, a, m, h.branch, 0),
      })
    if (h.active && x.role >= 3)
      for (const leader of leaders.filter((y) => y.id !== parent(x))) {
        const n = team(s, leader).length
        options.push({
          title: h.branch + ' · ' + leader.name,
          impact: loss + leader.name + ' · ' + n + ' → ' + (n + 1) + '. Keranjang dikosongkan.',
          run: (d, a, m) => place(d, a, m, h.branch, leader.id),
        })
      }
    if (x.role === 2 && h.active && h.branch !== x.branch) {
      const followers = team(s, x).filter((y) => y.role === 3)
      options.push({
        title: 'Pindahkan ke ' + h.branch,
        impact:
          followers.length +
          ' agen ikut pindah. Leader binaan tetap di cabang asal. Keranjang pihak yang pindah dikosongkan.',
        run: (d, a, m) =>
          place(
            d,
            a,
            m,
            h.branch,
            0,
            followers.map((y) => y.id),
          ),
      })
    }
    if (h.branch !== x.branch || !(x.id === h.id || x.role === 2)) continue
    for (const leader of leaders.filter((y) => y.bank && (x.role === 1 || x.id === y.id))) {
      const next = leaders.find((y) => y.id !== leader.id && parent(y) !== leader.id)
      options.push({
        title: 'Angkat ' + leader.name + ' sebagai Kepala Cabang',
        impact:
          h.name +
          ' dinonaktifkan. ' +
          team(s, leader).length +
          ' anggota dialihkan ke ' +
          (next?.name ?? 'pemantauan pusat') +
          '. Stok dan dokumen lama tetap di akun asal.',
        run: (d, a, _m, note) => {
          const old = d.accounts[h.id]!,
            head = d.accounts[leader.id]!,
            children = team(d, head)
          old.active = false
          appoint(d, a, old, head, note)
          for (const child of children) child.assigned = child.role === 2 ? 0 : (next?.id ?? 0)
          if (next) recomputeLeader(d, next.id)
        },
      })
    }
  }
  return options
}

