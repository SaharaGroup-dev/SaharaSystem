import { type DesignVersion, type Persona } from '../data/network'
import { Icon, type IconName } from './Icons'

const VERSION_ICONS: Record<DesignVersion, IconName> = {
  v4: 'PanelLeft',
  v5: 'Network',
  mobile: 'Smartphone',
}

const VERSION_LABELS: Record<DesignVersion, string> = {
  v4: 'V4 · 2-Panel',
  v5: 'V5 · Bagan Visual',
  mobile: 'Khusus HP (390px)',
}

interface StudioBarProps {
  version: DesignVersion
  persona: Persona
  dark: boolean
  isNarrowViewport: boolean
  onChangeVersion: (v: DesignVersion) => void
  onChangePersona: (p: Persona) => void
  onChangeDark: (dark: boolean) => void
}

export function StudioBar({
  version,
  persona,
  dark,
  isNarrowViewport,
  onChangeVersion,
  onChangePersona,
  onChangeDark,
}: StudioBarProps) {
  return (
    <header className="studio-bar" aria-label="Bilah perbandingan desain ACC">
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        {!isNarrowViewport ? (
          <nav className="studio-seg" aria-label="Pilih versi tampilan">
            {(['v4', 'v5', 'mobile'] as DesignVersion[]).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={version === v}
                onClick={() => onChangeVersion(v)}
              >
                <Icon name={VERSION_ICONS[v]} size={13.5} />
                <span>{VERSION_LABELS[v]}</span>
              </button>
            ))}
          </nav>
        ) : (
          <span className="text-[12.5px] font-bold tracking-tight" style={{ color: '#dff7f0' }}>
            Hierarki Mitra
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="studio-persona" className="sr-only">
          Simulasi peran akses PRD 3.2
        </label>
        <select
          id="studio-persona"
          className="studio-select"
          value={persona}
          onChange={(e) => onChangePersona(e.target.value as Persona)}
        >
          <option value="admin">Admin Pusat</option>
          <option value="kc">Kepala Cabang · Solo</option>
          <option value="leader">Leader · Amelia Rani</option>
        </select>

        <div className="studio-seg" role="group" aria-label="Tema tampilan">
          <button type="button" aria-pressed={!dark} onClick={() => onChangeDark(false)}>
            <Icon name="Sun" size={13} />
            <span>Terang</span>
          </button>
          <button type="button" aria-pressed={dark} onClick={() => onChangeDark(true)}>
            <Icon name="Moon" size={13} />
            <span>Gelap</span>
          </button>
        </div>
      </div>
    </header>
  )
}
