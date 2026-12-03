import { PRESETS, randomTheme } from './theme'
import type { Theme } from './theme'

const FIELDS: [keyof Theme, string][] = [
  ['white', 'White pieces'], ['black', 'Black pieces'], ['light', 'Light squares'], ['dark', 'Dark squares'],
]

export function ThemePanel({ theme, setTheme, onClose }: { theme: Theme; setTheme: (t: Theme) => void; onClose: () => void }) {
  return (
    <div className="themes" role="dialog" aria-label="Piece and board colors">
      <div className="themes-head">
        <strong>Colors</strong>
        <button className="ghost" onClick={onClose}>Close</button>
      </div>
      <div className="presets">
        {PRESETS.map((p) => (
          <button key={p.name} onClick={() => setTheme(p.theme)} title={p.name}>
            <span className="sw" style={{ background: `linear-gradient(90deg, ${p.theme.light} 50%, ${p.theme.dark} 50%)` }}>
              <i style={{ background: p.theme.white }} /><i style={{ background: p.theme.black }} />
            </span>
            {p.name}
          </button>
        ))}
      </div>
      <button className="surprise" onClick={() => setTheme(randomTheme())}>Surprise me</button>
      <div className="pickers">
        {FIELDS.map(([k, label]) => (
          <label key={k}>
            <input type="color" value={theme[k]} onChange={(e) => setTheme({ ...theme, [k]: e.target.value })} />
            {label}
          </label>
        ))}
      </div>
    </div>
  )
}
