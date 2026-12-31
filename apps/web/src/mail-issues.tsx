import { useEffect, useState } from 'react'
import { fmt } from '@ara/core/domain'
import { Notice } from './readiness'
import { ask, tell } from './server'
import { Row, useScreen } from './ui'

type Lost = { siap: boolean; gagal: { id: number; kepada: string; perihal: string; sejak: number }[] }
/** Surat aktivasi atau pemulihan yang tidak sampai. Tidak tampil selama semuanya terkirim. */
export function MailIssues() {
  const { show, close, say } = useScreen()
  const [lost, set] = useState<Lost>()
  const load = () => ask<Lost>('surat').then(set, () => undefined)
  useEffect(() => void load(), [])
  if (!lost || (lost.siap && !lost.gagal.length)) return null
  async function again(id: number) {
    try {
      const { terkirim } = await tell<{ terkirim: boolean }>('surat', { id })
      close()
      say(terkirim ? 'Email dikirim ulang.' : 'Akun ini tidak memerlukan email itu lagi.')
    } catch (e) {
      say((e as Error).message, true)
    }
    void load()
  }
  if (!lost.gagal.length) return <Notice>Pengiriman email belum diatur di server.</Notice>
  return (
    <Notice
      action="Lihat"
      on={() =>
        show(
          'Email belum terkirim',
          <>
            {!lost.siap && <p>Pengiriman email belum diatur di server.</p>}
            {lost.gagal.map((x) => (
              <Row
                key={x.id}
                name={x.kepada}
                sub={x.perihal + ' · ' + fmt(x.sejak)}
                side={
                  <button className="btn" onClick={() => void again(x.id)}>
                    Kirim ulang
                  </button>
                }
              />
            ))}
          </>,
        )
      }
    >
      {lost.gagal.length} email belum terkirim.
    </Notice>
  )
}
