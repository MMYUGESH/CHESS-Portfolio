import { useState } from 'react'
import type { CSSProperties } from 'react'
import { ITEMS, LINKS, hintFor, kindColor, triggerNote } from './data'
import type { Item } from './data'

const groupOf = (i: Item) =>
  i.kind === 'Experience' ? 'Experience' : i.kind === 'Profile' ? 'Profile' : i.kind === 'AI project' || i.kind === 'Project' ? 'Projects' : 'Background'
const RANK: Record<string, number> = { Profile: 0, Experience: 1, Projects: 2, Background: 3 }
const SORTED = ITEMS.map((item, idx) => ({ item, idx, g: groupOf(item) }))
  .sort((a, b) => RANK[a.g] - RANK[b.g] || (a.g === 'Experience' ? b.idx - a.idx : a.idx - b.idx))
  .map((x) => x.item)
const TABS = ['All', 'Projects', 'Experience', 'Background']

interface Props { unlocked: string[]; fresh: string[]; openId: string | null; setOpenId: (id: string | null) => void; open: boolean; setOpen: (o: boolean) => void }

export function Dossier({ unlocked, fresh, openId, setOpenId, open, setOpen }: Props) {
  const [tab, setTab] = useState('All')
  const item = ITEMS.find((i) => i.id === openId)
  const have = SORTED.filter((i) => unlocked.includes(i.id))
  const pos = item ? have.findIndex((i) => i.id === item.id) : -1
  const shown = SORTED.filter((i) => tab === 'All' || groupOf(i) === tab || (tab === 'Background' && groupOf(i) === 'Profile'))
  const pct = Math.round((unlocked.length / ITEMS.length) * 100)
  const links = [['LinkedIn', LINKS.linkedin], ['GitHub', LINKS.github], ['Studio', LINKS.site]].filter(([, u]) => u)

  return (
    <aside className="dos" aria-label="Dossier">
      <header>
        <div>
          <h2>Dossier</h2>
          <p>{unlocked.length} of {ITEMS.length} unlocked</p>
        </div>
        <button className="ghost" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide' : 'Show'}</button>
      </header>
      <div className="bar" aria-hidden><i style={{ width: `${pct}%` }} /></div>

      {open && item && unlocked.includes(item.id) && (
        <article className="detail" key={item.id} style={{ '--c': kindColor(item.kind) } as CSSProperties}>
          <button className="ghost back" onClick={() => setOpenId(null)}>Back to all items</button>
          <p className="kind" style={{ color: kindColor(item.kind) }}>{item.kind}</p>
          <h3>{item.title}</h3>
          {item.meta && <p className="meta">{item.meta}</p>}
          {item.points ? (
            <>
              <h4>What I built</h4>
              <ul className="pts">{item.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </>
          ) : <p className="lead">{item.body}</p>}
          {item.rows && (
            <dl className="rows">{item.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          )}
          {item.tags && (
            <>
              <h4>Tech</h4>
              <ul className="tags">{item.tags.map((t) => <li key={t}>{t}</li>)}</ul>
            </>
          )}
          {item.id === 'contact' && links.length > 0 && (
            <p className="links">{links.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noreferrer">{n}</a>)}</p>
          )}
          <footer>
            <span>{triggerNote(item)}</span>
            <span className="nav">
              <button className="ghost" disabled={pos <= 0} onClick={() => setOpenId(have[pos - 1].id)}>Previous</button>
              <button className="ghost" disabled={pos >= have.length - 1} onClick={() => setOpenId(have[pos + 1].id)}>Next</button>
            </span>
          </footer>
        </article>
      )}

      {open && !(item && unlocked.includes(item.id)) && (
        <>
          <div className="tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
            ))}
          </div>
          <ul className="list">
            {shown.map((i, n) => {
              const ok = unlocked.includes(i.id)
              const head = tab === 'All' && (n === 0 || groupOf(shown[n - 1]) !== groupOf(i))
              return (
                <li key={i.id}>
                  {head && <h4 className="grp">{groupOf(i)}</h4>}
                  <button disabled={!ok} onClick={() => setOpenId(i.id)}>
                    <strong>{ok ? i.title : 'Locked'}{fresh.includes(i.id) && <b className="new">New</b>}</strong>
                    <span>{ok ? i.meta ?? i.kind : hintFor(i)}</span>
                    {ok && i.tags && <em>{i.tags.slice(0, 4).join(', ')}{i.tags.length > 4 ? ` +${i.tags.length - 4}` : ''}</em>}
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </aside>
  )
}
