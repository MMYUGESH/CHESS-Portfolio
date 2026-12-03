import { useEffect, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import type { Move, Square } from 'chess.js'
import { Scene } from './Scene'
import type { Burst } from './Scene'
import { Dossier } from './Dossier'
import { Reveal } from './Reveal'
import { ThemePanel } from './ThemePanel'
import { PRESETS } from './theme'
import type { Theme } from './theme'
import { applyMove, buildFinale, initialPieces, toXZ } from './game'
import type { Finale } from './game'
import { makeAnim } from './anim'
import type { Anim } from './anim'
import { REDUCE } from './motion'
import { sfx } from './sound'
import { ITEMS } from './data'

const KEY = 'yugesh-chess-unlocked'
const MUTE = 'yugesh-chess-muted'
const THEME = 'yugesh-chess-theme'
const load = (): string[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}
const START = 'Your move. Any move reveals something. Captures reveal the big work.'
const NAME: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }
const ALL = ITEMS.map((i) => i.id)

export default function App() {
  const chess = useRef(new Chess())
  const pieces = useRef(initialPieces())
  const busy = useRef(false)
  const genRef = useRef(0)
  const [, force] = useState(0)
  const [gen, setGen] = useState(0)
  const [selected, setSelected] = useState<Square | null>(null)
  const [targets, setTargets] = useState<Move[]>([])
  const [last, setLast] = useState<{ from: Square; to: Square } | null>(null)
  const [hint, setHint] = useState<Square[]>([])
  const [turn, setTurn] = useState<'w' | 'b'>('w')
  const [over, setOver] = useState(false)
  const [status, setStatus] = useState(START)
  const [unlocked, setUnlocked] = useState<string[]>(load)
  const unlockedRef = useRef(unlocked)
  const [openId, setOpenId] = useState<string | null>(null)
  const [impact, setImpact] = useState(0)
  const [finale, setFinale] = useState<Finale | null>(null)
  const [banner, setBanner] = useState(false)
  const [burst, setBurst] = useState<Burst | null>(null)
  const [anim, setAnim] = useState<Anim | null>(null)
  const [queue, setQueue] = useState<string[]>([])
  const [fresh, setFresh] = useState<string[]>([])
  const [themeOpen, setThemeOpen] = useState(false)
  const [theme, setTheme] = useState<Theme>(() => {
    try { return { ...PRESETS[0].theme, ...JSON.parse(localStorage.getItem(THEME) ?? '{}') } } catch { return PRESETS[0].theme }
  })
  const [panel, setPanel] = useState(() => window.innerWidth > 900)
  const [muted, setMuted] = useState(() => { try { return localStorage.getItem(MUTE) === '1' } catch { return false } })

  useEffect(() => { try { localStorage.setItem(THEME, JSON.stringify(theme)) } catch { /* ignore */ } }, [theme])
  useEffect(() => { sfx.setMuted(muted); try { localStorage.setItem(MUTE, muted ? '1' : '0') } catch { /* ignore */ } }, [muted])
  useEffect(() => {
    unlockedRef.current = unlocked
    try { localStorage.setItem(KEY, JSON.stringify(unlocked)) } catch { /* storage unavailable */ }
  }, [unlocked])

  /** Runs fn after ms, unless the board was reset meanwhile. */
  const later = (ms: number, fn: () => void) => {
    const g = genRef.current
    setTimeout(() => { if (g === genRef.current) fn() }, ms)
  }

  const unlock = (ids: string[]) => {
    const fresh = ids.filter((id) => !unlockedRef.current.includes(id))
    if (!fresh.length) return
    unlockedRef.current = [...unlockedRef.current, ...fresh]
    setUnlocked(unlockedRef.current)
    setQueue((q) => [...q, ...fresh]); setFresh((f) => [...f, ...fresh]); sfx.unlock()
  }

  const openItem = (id: string | null) => { setOpenId(id); if (id) setFresh((f) => f.filter((x) => x !== id)) }

  const finish = () => {
    const c = chess.current
    if (!c.isGameOver()) return false
    const f = buildFinale(c, pieces.current)
    setFinale(f); setBanner(true); setOver(true); setStatus(f.title)
    setSelected(null); setTargets([]); setHint([])
    if (f.outcome === 'win') { unlockedRef.current = ALL; setUnlocked(ALL); sfx.win() }
    if (f.outcome === 'loss') sfx.lose()
    return true
  }

  /** Applies a move, starts its animation and schedules the sounds and impact effects. */
  const play = (m: Move) => {
    const mover = pieces.current.find((p) => p.alive && p.square === m.from)
    const { pieces: next, victim } = applyMove(pieces.current, m)
    pieces.current = next
    setLast({ from: m.from, to: m.to }); setSelected(null); setTargets([]); setHint([])
    const a = !mover || REDUCE ? null : makeAnim(m, mover.id, victim?.id)
    setAnim(a); busy.current = true; force((n) => n + 1)
    const wait = a ? a.total * 1000 : 200
    if (!victim) {
      if (a && a.travel > .3) sfx.whoosh()
      later(a ? a.travel * 1000 : 0, sfx.move)
    } else {
      if (a) later(a.travel * 1000, sfx.charge)
      later(a ? (a.impactT + a.hitStop) * 1000 : 0, () => {
        const [x, z] = toXZ(m.to)
        setImpact((n) => n + 1); setBurst({ k: Date.now(), x, z, kind: m.piece }); sfx.hit(m.piece)
      })
    }
    return { victim, wait }
  }

  const mine = (m: Move) => {
    const check = chess.current.inCheck()
    const { victim, wait } = play(m)
    later(wait, () => {
      busy.current = false
      const ids: string[] = []
      const it = victim && ITEMS.find((i) => i.trigger.type === 'capture' && i.trigger.square === victim.origin)
      if (it) ids.push(it.id)
      if (check) { ids.push('contact'); sfx.check() }
      if (!victim && !ids.length) {
        const next = ITEMS.find((i) => i.trigger.type === 'bonus' && !unlockedRef.current.includes(i.id))
        if (next) ids.push(next.id)
      }
      setStatus(victim ? `You took the ${NAME[victim.type]} on ${m.to}.` : check ? 'Check!' : 'Quiet move. The opponent thinks.')
      unlock(ids)
      if (!finish()) setTurn('b')
    })
  }

  useEffect(() => {
    if (turn !== 'b' || over) return
    const t = setTimeout(() => {
      const all = chess.current.moves({ verbose: true })
      if (!all.length) return
      const quiet = all.filter((m) => !m.captured)
      const pool = quiet.length && Math.random() > .3 ? quiet : all
      const pick = pool[Math.floor(Math.random() * pool.length)]
      const done = chess.current.move({ from: pick.from, to: pick.to, promotion: 'q' })
      const { victim, wait } = play(done)
      later(wait, () => {
        busy.current = false
        if (!finish()) {
          setStatus(victim ? 'They took one of yours. Keep going.' : START)
          setTurn('w')
        }
      })
    }, 700)
    return () => clearTimeout(t)
  }, [turn, over]) // eslint-disable-line react-hooks/exhaustive-deps

  const onSquare = (sq: Square) => {
    sfx.resume()
    if (turn !== 'w' || over || busy.current) return
    const c = chess.current
    const go = targets.find((m) => m.to === sq)
    if (go) { mine(c.move({ from: go.from, to: go.to, promotion: 'q' })); return }
    const own = pieces.current.find((p) => p.alive && p.square === sq && p.color === 'w')
    if (own) { setSelected(sq); setTargets(c.moves({ square: sq, verbose: true })); setHint([]); sfx.select() }
    else { setSelected(null); setTargets([]) }
  }

  const showHint = () => {
    if (turn !== 'w' || over || busy.current) return
    const all = chess.current.moves({ verbose: true })
    const m = all.find((x) => x.captured) ?? all[Math.floor(Math.random() * all.length)]
    setHint([m.from, m.to]); setSelected(m.from)
    setTargets(chess.current.moves({ square: m.from, verbose: true }))
  }

  const reset = () => {
    genRef.current++; busy.current = false
    chess.current = new Chess(); pieces.current = initialPieces()
    setGen((g) => g + 1); setSelected(null); setTargets([]); setLast(null); setHint([]); setAnim(null)
    setTurn('w'); setOver(false); setStatus(START); setFinale(null); setBanner(false)
  }

  return (
    <div className="app">
      <Scene pieces={pieces.current} gen={gen} selected={selected} targets={targets} last={last}
        hint={hint} impact={impact} burst={burst} finale={finale} anim={anim} theme={theme} onSquare={onSquare} />

      <div className="vignette" aria-hidden />

      <header className="id">
        <h1>Yugesh M M</h1>
        <p>AI product engineer and full-stack developer</p>
      </header>

      <footer className="hud">
        {themeOpen && <ThemePanel theme={theme} setTheme={setTheme} onClose={() => setThemeOpen(false)} />}
        <p className="status" aria-live="polite">{turn === 'b' && !over ? 'Opponent is thinking…' : status}</p>
        <div className="btns">
          <button onClick={() => setThemeOpen((o) => !o)} aria-expanded={themeOpen}>Colors</button>
          <button onClick={showHint}>Hint</button>
          <button onClick={reset}>Reset board</button>
          <button onClick={() => { unlockedRef.current = ALL; setUnlocked(ALL); setPanel(true) }}>Unlock all</button>
          <button onClick={() => setMuted((m) => !m)} aria-pressed={!muted}>Sound {muted ? 'off' : 'on'}</button>
        </div>
      </footer>

      {finale && banner && (
        <section className={`banner ${finale.outcome}`} role="status">
          <h2>{finale.outcome === 'win' ? 'Victory' : finale.outcome === 'loss' ? 'Defeat' : 'Draw'}</h2>
          <p>{finale.reason}</p>
          <p className="stats">{finale.moves} moves · {finale.captures} pieces captured</p>
          {finale.outcome === 'win' && <p className="stats">Every item in the dossier is now unlocked.</p>}
          <div className="btns">
            <button onClick={reset}>Play again</button>
            <button onClick={() => { setPanel(true); setBanner(false) }}>Review the board and dossier</button>
          </div>
        </section>
      )}

      <Reveal item={ITEMS.find((i) => i.id === queue[0])} count={unlocked.length} total={ITEMS.length}
        onClose={() => setQueue((q) => q.slice(1))}
        onOpen={() => { openItem(queue[0]); setPanel(true); setQueue((q) => q.slice(1)) }} />

      <Dossier unlocked={unlocked} fresh={fresh} openId={openId} setOpenId={openItem} open={panel} setOpen={setPanel} />
    </div>
  )
}
