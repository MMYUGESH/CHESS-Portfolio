import { useEffect } from 'react'
import type { CSSProperties } from 'react'
import { kindColor } from './data'
import type { Item } from './data'

const HOLD = 9

/** Game-style unlock card: slash wipe, staggered text, auto-dismiss timer. */
export function Reveal({ item, count, total, onClose, onOpen }: { item?: Item; count: number; total: number; onClose: () => void; onOpen: () => void }) {
  const id = item?.id
  useEffect(() => {
    if (!id) return
    const t = setTimeout(onClose, HOLD * 1000)
    return () => clearTimeout(t)
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!item) return null
  const pts = (item.points ?? [item.body]).slice(0, 3)
  return (
    <section className="reveal" key={item.id} style={{ '--c': kindColor(item.kind) } as CSSProperties} role="status">
      <i className="slash" aria-hidden />
      <div className="top"><span className="chip">Unlocked · {item.kind}</span><span>{count}/{total}</span></div>
      <h2>{item.title.split(' ').map((w, i) => <span key={i} style={{ animationDelay: `${.2 + i * .06}s` }}>{w} </span>)}</h2>
      {item.meta && <p className="rmeta">{item.meta}</p>}
      <ul>{pts.map((p, i) => <li key={p} style={{ animationDelay: `${.55 + i * .15}s` }}>{p}</li>)}</ul>
      {item.tags && <div className="rtags">{item.tags.slice(0, 6).map((t, i) => <em key={t} style={{ animationDelay: `${1 + i * .06}s` }}>{t}</em>)}</div>}
      <div className="acts">
        <button onClick={onOpen}>Open full details</button>
        <button className="ghost" onClick={onClose}>Dismiss</button>
      </div>
      <b className="timer" style={{ animationDuration: `${HOLD}s` }} />
    </section>
  )
}
