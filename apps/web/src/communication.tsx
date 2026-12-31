import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './chat.css'
import { currency, ensure, fmt, notify, personas, type Account, type Message } from './domain'
import { Entrance } from './entrance'
import {
  awaiting,
  isBroadcast,
  isPartner,
  lastMessages,
  readChat,
  removeChat,
  sendChat,
  shareable,
  thread,
  unreadChat,
} from './messaging'
import { permittedPage } from './navigation'
import { Empty, Face, Field, FilePreview, Filter, Form, Icon, Row, useFilter, useScreen } from './ui'

const zone = 'Asia/Jakarta'
const hour = (t: number) =>
  new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: zone })
const date = (t: number) => new Date(t).toLocaleDateString('en-CA', { timeZone: zone })
function dayName(t: number) {
  if (date(t) === date(Date.now())) return 'Hari ini'
  if (date(t) === date(Date.now() - 86400000)) return 'Kemarin'
  return new Date(t).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: date(t).slice(0, 4) === date(Date.now()).slice(0, 4) ? undefined : 'numeric',
    timeZone: zone,
  })
}
const when = (t: number) => (date(t) === date(Date.now()) ? hour(t) : fmt(t))
const plainTitle = (m: Message) => m.title.startsWith('Pesan dari ')
const preview = (m: Message) => m.text || (m.order ? 'Pesanan #' + m.order : 'Lampiran')

function Destination({ m }: { m: Message }) {
  const { a, go } = useScreen()
  const path = m.destination
  if (!path || !a.role || !permittedPage(a, path)) return null
  return (
    <button className="btn" onClick={() => go(path)}>
      Buka {path === 'catalog' ? 'katalog' : path === 'orders' ? 'pesanan' : 'akun'}
    </button>
  )
}
/** Satu siaran beserta bukti baca penerimanya. */
export function Broadcast({ m }: { m: Message }) {
  const { s, a, show } = useScreen()
  const read = m.to.filter((i) => s.accounts[i]?.read.includes(m.id))
  return (
    <article className="bubble">
      {!plainTitle(m) && <strong>{m.title}</strong>}
      <p>{m.text}</p>
      <FilePreview src={m.file} />
      <Destination m={m} />
      <small>
        {fmt(m.time)}, {hour(m.time)} ·{' '}
        {a.role ? 'Admin Pusat' : read.length + ' / ' + m.to.length + ' dibaca'}
      </small>
      {!a.role && (
        <button
          className="link"
          onClick={() =>
            show(
              'Bukti baca',
              <>
                {m.to.map((i) => (
                  <Row
                    key={i}
                    name={s.accounts[i]?.name ?? 'Akun ' + i}
                    sub={s.accounts[i]?.readAt?.[m.id] ? fmt(s.accounts[i]!.readAt![m.id]!) : undefined}
                    side={read.includes(i) ? 'Dibaca' : 'Belum dibaca'}
                  />
                ))}
              </>,
            )
          }
        >
          Lihat penerima
        </button>
      )}
    </article>
  )
}
function Bubble({ m }: { m: Message }) {
  const { s, a, show, go, apply } = useScreen()
  const mine = m.sender === a.id || (!a.role && !isPartner(s.accounts[m.sender ?? 0]))
  const side = 'bubble' + (mine ? '' : ' theirs')
  if (m.removedAt)
    return (
      <article className={side}>
        <small>Pesan dihapus</small>
      </article>
    )
  const read = m.to.some((i) => s.accounts[i]?.read.includes(m.id))
  const order = s.orders.find((o) => o.id === m.order)
  return (
    <article className={side}>
      {!plainTitle(m) && <strong>{m.title}</strong>}
      {m.text && <p>{m.text}</p>}
      <FilePreview src={m.file} />
      {order && (
        <button className="chat-order" onClick={() => go('order/' + order.id)}>
          <Icon name="Package" size={18} />
          <span>
            <strong>Pesanan #{order.id}</strong>
            <small>
              {order.stage}, {currency(order.total)}
            </small>
          </span>
          <Icon name="ChevronRight" size={16} />
        </button>
      )}
      <Destination m={m} />
      <small>
        {hour(m.time)}
        {mine && (read ? ' · Dibaca' : ' · Terkirim')}
      </small>
      {mine && (
        <button
          className="link"
          onClick={() =>
            show(
              'Hapus pesan?',
              <>
                <p>Isi pesan dan lampiran akan dihapus dari percakapan kedua pihak.</p>
                <button
                  className="primary"
                  onClick={() => apply((d, actor) => removeChat(d, actor, m.id), 'Pesan dihapus.')}
                >
                  Hapus untuk semua
                </button>
              </>,
            )
          }
        >
          Hapus
        </button>
      )}
    </article>
  )
}
const replies = {
  central: [
    'Baik, kami cek dulu.',
    'Pesanan sudah kami proses.',
    'Mohon kirim ulang bukti transfer yang lebih jelas.',
    'Barang sudah dikirim. Mohon konfirmasi setelah diterima.',
  ],
  partner: ['Baik, terima kasih.', 'Mohon cek pesanan saya.', 'Pembayaran sudah saya kirim.', 'Kapan barang dikirim?'],
}
/** Riwayat dan kolom tulis satu mitra. Dipakai Admin Pusat maupun mitranya sendiri. */
function Chat({ partner }: { partner: Account }) {
  const { s, a, apply } = useScreen()
  const list = thread(s, partner.id),
    last = list.at(-1),
    unread = unreadChat(s, a, partner.id)
  // Datang dari halaman pesanan: pesanan itu sudah terlampir.
  const asked = new URLSearchParams(location.search).get('order') ?? ''
  const [order, attach] = useFilter('attach', asked, 'chat:' + partner.id + ':' + asked)
  const pane = useRef<HTMLDivElement>(null),
    composer = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (pane.current) pane.current.scrollTop = pane.current.scrollHeight
  }, [partner.id, list.length])
  const marked = useRef(0)
  useEffect(() => {
    // Sekali per pesan, supaya kegagalan menyimpan tidak berulang terus.
    if (!unread || marked.current === last!.id) return
    marked.current = last!.id
    apply((d, x) => readChat(d, x, partner.id), '', undefined, { keep: true })
  }, [unread, last, partner.id, apply])
  const orders = s.orders.filter((o) => !o.pos && shareable(s, partner, o)).slice(0, 20)
  const attached = orders.find((o) => String(o.id) === order)
  const draftKey = ['draft', a.id, location.pathname + location.search, 'Pesan'].join(':')
  function insert(text: string) {
    const box = composer.current?.querySelector('textarea')
    if (!box) return
    box.value = box.value.trim() ? box.value.trimEnd() + ' ' + text : text
    // Form menyimpan draf dari peristiwa ini.
    box.dispatchEvent(new Event('input', { bubbles: true }))
    box.focus()
  }
  return (
    <>
      <div ref={pane} className="transcript" role="log" aria-label="Pesan" tabIndex={0}>
        {list.map((m, i) => (
          <div className="chat-line" key={m.id}>
            {(!i || date(list[i - 1]!.time) !== date(m.time)) && (
              <time className="chat-day" dateTime={date(m.time)}>
                {dayName(m.time)}
              </time>
            )}
            <Bubble m={m} />
          </div>
        ))}
        {!list.length && (
          <p className="chat-empty">
            {a.role
              ? 'Belum ada pesan. Tanyakan pesanan, pembayaran, atau stok ke Admin Pusat.'
              : 'Belum ada pesan.'}
          </p>
        )}
      </div>
      {!partner.active ? (
        <p className="chat-closed">Akun ditangguhkan. Pengiriman tidak tersedia.</p>
      ) : (
        <div className="composer" ref={composer}>
          {/* Hanya saat giliran akun ini menjawab, jadi kolom tulis tidak selalu ramai. */}
          {(!last || last.sender !== a.id) && (
            <div className="chat-replies" role="group" aria-label="Balasan cepat">
              {replies[a.role ? 'partner' : 'central'].map((text) => (
                <button type="button" key={text} onClick={() => insert(text)}>
                  {text}
                </button>
              ))}
            </div>
          )}
          {attached && (
            <div className="chat-attached">
              <Icon name="Package" size={18} />
              <span>Pesanan #{attached.id} ikut dikirim</span>
              <button type="button" className="link" onClick={() => attach('')}>
                Lepas
              </button>
            </div>
          )}
          <Form
            key={partner.id + '-' + (last?.id ?? 0)}
            submit="Kirim"
            draftScope="Pesan"
            keepDraft
            on={(d) => {
              const sent = apply(
                (draft, x) =>
                  sendChat(draft, x, {
                    ...d,
                    to: partner.id,
                    order: Number(order) || undefined,
                    popup: !!d.popup,
                  }),
                '',
                undefined,
                { raise: true },
              )
              if (!sent) return
              sessionStorage.removeItem(draftKey)
              attach('')
            }}
          >
            <textarea
              name="text"
              aria-label="Isi"
              rows={1}
              maxLength={2000}
              placeholder="Ketik pesan"
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing &&
                  window.matchMedia('(pointer:fine)').matches
                ) {
                  e.preventDefault()
                  e.currentTarget.form?.requestSubmit()
                }
              }}
            />
            <details className="message-options">
              <summary aria-label="Lampiran dan tujuan">
                <Icon name="Plus" />
              </summary>
              <Field name="file" type="file" label="Lampiran" optional />
              {!!orders.length && (
                <label>
                  Lampirkan pesanan
                  <select value={attached ? order : ''} onChange={(e) => attach(e.target.value)}>
                    <option value="">Tidak ada</option>
                    {orders.map((o) => (
                      <option key={o.id} value={o.id}>
                        #{o.id}, {o.stage}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {!a.role && (
                <>
                  <label>
                    Judul (opsional)
                    <input aria-label="Judul" name="title" maxLength={120} />
                  </label>
                  <Destinations />
                  <label className="check">
                    <input name="popup" type="checkbox" data-draft-choice />
                    Tampilkan saat dibuka
                  </label>
                </>
              )}
            </details>
          </Form>
        </div>
      )}
    </>
  )
}
const Destinations = () => (
  <Field
    name="destination"
    label="Tombol tujuan"
    optional
    options={[
      ['', 'Tanpa tombol'],
      ['catalog', 'Katalog'],
      ['orders', 'Pesanan'],
      ['account', 'Akun'],
    ]}
  />
)
/** Sisi mitra: hanya percakapannya sendiri dengan Admin Pusat. */
export function PartnerChat() {
  const { s, a, go } = useScreen()
  const news = s.messages.filter(
    (m) => isBroadcast(s, m) && m.to.includes(a.id) && !a.read.includes(m.id),
  ).length
  return (
    <>
      {!!news && (
        <Row icon="Bell" name={news + ' siaran belum dibaca'} on={() => go('mail?tab=1', true)} />
      )}
      <div className="chat-layout messenger direct viewing solo">
        <section className="conversation">
          <div className="chat-title">
            <Face name="Admin Pusat" />
            <h2>Admin Pusat</h2>
          </div>
          <Chat partner={a} />
        </section>
      </div>
    </>
  )
}

export function Communication() {
  const { s, a, tab, go, show, apply, compact } = useScreen()
  const params = new URLSearchParams(location.search)
  const compose = params.has('compose')
  const [q, search] = useFilter('contact-search')
  const [role, group] = useFilter('group', 'Semua')
  const [region, area] = useFilter('region')
  const [branch, choose] = useFilter('branch')
  const [status, setStatus] = useFilter('state', 'Aktif')
  const [kind, setKind] = useFilter('kind', 'Semua')
  const [filtering, openFilters] = useState(false)
  const [reply, setReply] = useFilter('reply')
  const contacts = s.accounts.filter((x) => x.role > 0 && x.role < 5 && !x.archived)
  const target = !compose && !tab ? contacts.find((x) => x.id === Number(params.get('to'))) : undefined
  const matches = contacts.filter(
    (x) =>
      (status === 'Semua' || x.active === (status === 'Aktif')) &&
      (!branch || x.branch === branch) &&
      x.address.toLowerCase().includes(region.toLowerCase()) &&
      (x.name + ' ' + x.branch + ' ' + x.phone).toLowerCase().includes(q.toLowerCase()) &&
      (kind === 'Semua' ||
        (kind === 'Baru' && x.joined && Date.now() - x.joined < 30 * 86400000) ||
        (kind === 'Terafiliasi' && x.role === 3) ||
        (kind === 'Independen' && x.role === 4) ||
        (kind === 'Pernah memesan' && s.orders.some((o) => o.buyer === x.id && o.received))),
  )
  const groups = ['Semua', 'Kepala Cabang', 'Leader', 'Agen']
  const byRole = (x: Account, g: string) => g === 'Semua' || groups[Math.min(x.role, 3)] === g
  const recent = lastMessages(s)
  const waiting = awaiting(s)
  const list = matches
    .filter((x) => byRole(x, role) && (reply !== 'belum' || waiting.includes(x.id)))
    .sort((a, b) => (recent.get(b.id)?.time ?? 0) - (recent.get(a.id)?.time ?? 0))
  const broadcasts = s.messages.filter((m) => isBroadcast(s, m))
  const form = (
    <Form
      submit="Pratinjau"
      on={(d) => {
        ensure(d.title && d.text?.trim(), 'Isi judul dan pesan.')
        const audience = contacts.filter(
          (x) =>
            x.active && (d.all || d['role' + x.role] || d['account' + x.id]),
        )
        ensure(audience.length, 'Pilih setidaknya satu mitra aktif.')
        ensure(
          !d.destination || audience.every((x) => permittedPage(x, d.destination!)),
          'Tujuan tidak dapat diakses semua penerima.',
        )
        const ids = audience.map((x) => x.id)
        const draftKey = ['draft', a.id, location.pathname + location.search, 'Pratinjau'].join(':')
        function send() {
          if (
            apply(
              (state, actor) => {
                ensure(
                  !actor.role &&
                    ids.every((i) => {
                      const x = state.accounts[i]
                      return (
                        x?.active &&
                        !x.archived &&
                        x.role > 0 &&
                        x.role < 5 &&
                        (!d.destination || permittedPage(x, d.destination))
                      )
                    }),
                  'Penerima berubah. Periksa kembali daftar mitra.',
                )
                notify(state, ids, d.title!, d.text!, 'mail', d.file, !!d.popup)
                state.messages[0]!.destination = d.destination
                state.messages[0]!.broadcast = true
                state.messages[0]!.sender = actor.id
              },
              'Siaran simulasi dikirim.',
              'communication?tab=1',
            )
          )
            sessionStorage.removeItem(draftKey)
        }
        show(
          'Pratinjau siaran',
          <>
            <article className="bubble preview">
              <strong>{d.title}</strong>
              <p>{d.text}</p>
              <FilePreview src={d.file} />
              {d.destination && <small>Tujuan · {d.destination}</small>}
            </article>
            <details>
              <summary>{ids.length} penerima aktif</summary>
              {audience.map((x) => (
                <p key={x.id}>{x.name}</p>
              ))}
            </details>
            {d.popup && <small>Tampil saat dibuka</small>}
            <button
              className="primary"
              onClick={() => {
                send()
              }}
            >
              Kirim ke {ids.length} penerima
            </button>
          </>,
        )
      }}
      keepDraft
    >
      <details open>
        <summary>Penerima</summary>
        {['Semua mitra', ...personas.slice(1, 5)].map((name, i) => (
          <label key={i} className="check">
            <input type="checkbox" name={i ? 'role' + i : 'all'} data-draft-choice />
            {name}
          </label>
        ))}
        <details>
          <summary>Pilih akun</summary>
          {contacts
            .filter((x) => x.active)
            .map((x) => (
              <label className="check" key={x.id}>
                <input type="checkbox" name={'account' + x.id} data-draft-choice />
                {x.name}
              </label>
            ))}
        </details>
      </details>
      <Field name="title" label="Judul" />
      <Field name="text" label="Isi" type="textarea" />
      <details className="message-options">
        <summary aria-label="Lampiran dan tujuan">Lampiran dan tujuan</summary>
        <Field name="file" type="file" label="Lampiran" optional />
        <Destinations />
      </details>
      <label className="check">
        <input name="popup" type="checkbox" data-draft-choice />
        Tampilkan saat dibuka
      </label>
    </Form>
  )
  return (
    <>
      <div
        className={
          'chat-layout messenger' +
          (target || compose || tab ? ' viewing' : '') +
          (target ? ' direct' : '') +
          (compose ? ' composing' : '')
        }
      >
        <div className="contacts">
          {!compact && (
            <div className="chat-toolbar">
              <h2>Chat</h2>
              <button className="link" onClick={() => go('communication?tab=1')}>
                <Icon name="History" size={16} />
                Riwayat siaran
              </button>
              <button className="link" onClick={() => go('communication?compose=1')}>
                <Icon name="Plus" size={16} />
                Siaran baru
              </button>
            </div>
          )}
          <div className="contact-filter">
            <Filter value={q} on={search} placeholder="Cari mitra atau HP" />
            <select aria-label="Peran kontak" value={role} onChange={(e) => group(e.target.value)}>
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g} ({matches.filter((x) => byRole(x, g)).length})
                </option>
              ))}
            </select>
          </div>
          <div className="chat-state" role="group" aria-label="Status balasan">
            <button aria-pressed={reply !== 'belum'} onClick={() => setReply('')}>
              Semua
            </button>
            <button aria-pressed={reply === 'belum'} onClick={() => setReply('belum')}>
              Belum dibalas <span>{waiting.length}</span>
            </button>
            {compact && (
              <span className="desk-icons">
                <button
                  className="square"
                  aria-label="Filter kontak"
                  aria-expanded={filtering}
                  onClick={() => openFilters(!filtering)}
                >
                  <Icon name="ListFilter" size={19} />
                </button>
                <button
                  className="square"
                  aria-label="Riwayat siaran"
                  onClick={() => go('communication?tab=1')}
                >
                  <Icon name="History" size={19} />
                </button>
                <button
                  className="square"
                  aria-label="Siaran baru"
                  onClick={() => go('communication?compose=1')}
                >
                  <Icon name="Plus" size={19} />
                </button>
              </span>
            )}
          </div>
          <details
            open={filtering}
            hidden={compact && !filtering}
            onToggle={(e) => openFilters(e.currentTarget.open)}
          >
            <summary hidden={compact}>
              <Icon name="ListFilter" size={16} /> Filter kontak
            </summary>
            <label>
              Cabang
              <select value={branch} onChange={(e) => choose(e.target.value)}>
                <option value="">Semua</option>
                {[...new Set(contacts.map((x) => x.branch).filter(Boolean))].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <Filter value={region} on={area} placeholder="Wilayah alamat" />
            <label>
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option>Aktif</option>
                <option>Ditangguhkan</option>
                <option>Semua</option>
              </select>
            </label>
            <label>
              Afiliasi dan aktivitas
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                {['Semua', 'Baru', 'Terafiliasi', 'Independen', 'Pernah memesan'].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
          </details>
          <Entrance as="div" className="chat-list">
            {list.map((x) => {
              const last = recent.get(x.id),
                fresh = unreadChat(s, a, x.id)
              return (
                <button
                  className="row"
                  aria-pressed={target?.id === x.id}
                  key={x.id}
                  onClick={() => go('communication?to=' + x.id)}
                >
                  <Face name={x.name} />
                  <span className="grow">
                    <strong>{x.name}</strong>
                    <small>
                      {last
                        ? (last.sender === x.id ? '' : 'Anda: ') + preview(last)
                        : personas[x.role] + ' ' + x.branch}
                    </small>
                  </span>
                  <span className="chat-when">
                    {last && <time>{when(last.time)}</time>}
                    {!!fresh && (
                      <b>
                        {fresh}
                        <span className="sr-only"> pesan belum dibaca</span>
                      </b>
                    )}
                  </span>
                </button>
              )
            })}
            {!list.length && <Empty kind={reply === 'belum' ? 'none' : 'search'}>{reply === 'belum' ? 'Semua pesan sudah dibalas.' : 'Tidak ada mitra yang cocok.'}</Empty>}
          </Entrance>
        </div>
        <Entrance as="section" className="conversation">
          {target || compose || tab ? (
            <>
              <div className="chat-title">
                {target && <Face name={target.name} />}
                <div>
                  <h2>{target?.name ?? (compose ? 'Siaran baru' : 'Riwayat siaran')}</h2>
                  {target && (
                    <small>
                      {personas[target.role]}
                      {target.branch ? ' · ' + target.branch : ''}
                    </small>
                  )}
                </div>
                {!target && (
                  <button className="link desktop-return" onClick={() => go('communication')}>
                    Tutup
                  </button>
                )}
              </div>
              {target ? (
                <Chat key={target.id} partner={target} />
              ) : compose ? (
                form
              ) : (
                <div className="transcript" role="log" aria-label="Siaran">
                  {broadcasts.map((m) => (
                    <Broadcast key={m.id} m={m} />
                  ))}
                  {!broadcasts.length && <p className="chat-empty">Belum ada siaran.</p>}
                </div>
              )}
            </>
          ) : (
            <div className="chat-welcome">
              <Icon name="Users" size={34} />
              <h2>Pilih percakapan</h2>
              <p>Buka kontak mitra atau buat siaran untuk beberapa penerima.</p>
            </div>
          )}
        </Entrance>
      </div>
    </>
  )
}
