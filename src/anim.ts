import type { Move, PieceSymbol, Square } from 'chess.js'
import { toXZ } from './game'

/** Tweak the feel of the motion here (seconds). */
export const TUNE = { step: .17, maxTravel: .75, windup: .22, strike: .13, hitStop: .09, settle: .4, knight: .55 }

export interface Anim {
  id: string; type: PieceSymbol; pts: [number, number][]; travelN: number; knight: boolean
  victimId?: string; start: number; travel: number; windup: number; strike: number
  hitStop: number; impactT: number; total: number; dir: [number, number]
}
export interface Pose { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number }

export const pathFor = (m: Move): Square[] => {
  if (m.piece === 'n') return [m.from, m.to]
  const f0 = m.from.charCodeAt(0), r0 = +m.from[1], f1 = m.to.charCodeAt(0), r1 = +m.to[1]
  const n = Math.max(Math.abs(f1 - f0), Math.abs(r1 - r0)), df = Math.sign(f1 - f0), dr = Math.sign(r1 - r0)
  return Array.from({ length: n + 1 }, (_, i) => (String.fromCharCode(f0 + df * i) + (r0 + dr * i)) as Square)
}

export const makeAnim = (m: Move, id: string, victimId?: string): Anim => {
  const pts = pathFor(m).map(toXZ)
  const knight = m.piece === 'n', capture = !!m.captured
  const travelN = knight ? 2 : capture ? pts.length - 1 : pts.length
  const steps = knight ? 1 : travelN - 1
  const travel = knight ? TUNE.knight : steps ? steps * Math.min(TUNE.step, TUNE.maxTravel / steps) : 0
  const windup = capture && !knight ? TUNE.windup : 0
  const strike = capture && !knight ? TUNE.strike : 0
  const hitStop = capture ? TUNE.hitStop : 0
  const a = pts[Math.max(0, pts.length - 2)], b = pts[pts.length - 1]
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1
  const impactT = travel + windup + strike
  return {
    id, type: m.piece, pts, travelN, knight, victimId, start: performance.now() / 1000,
    travel, windup, strike, hitStop, impactT, total: impactT + hitStop + TUNE.settle, dir: [dx / l, dz / l],
  }
}

const ease = (u: number) => (u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2)

/** Writes the piece pose at time t (seconds since anim start). Squash and stretch, plus per-piece attack flair. */
export const pose = (A: Anim, t: number, o: Pose) => {
  o.sx = o.sy = o.sz = 1; o.ry = 0; o.y = 0
  const P = A.pts, last = P[P.length - 1]
  const t1 = A.travel, t2 = t1 + A.windup, t3 = t2 + A.strike, t4 = t3 + A.hitStop
  const at = (a: [number, number], b: [number, number], e: number) => { o.x = a[0] + (b[0] - a[0]) * e; o.z = a[1] + (b[1] - a[1]) * e }
  if (A.knight && t < t1) {
    const u = t / t1, s = Math.sin(Math.PI * u)
    at(P[0], last, ease(u)); o.y = s * 1.25; o.sy = 1 + s * .14; o.sx = o.sz = 1 - s * .06
  } else if (!A.knight && t < t1 && A.travelN > 1) {
    const n = A.travelN - 1, st = t1 / n, i = Math.min(n - 1, Math.floor(t / st)), f = (t - i * st) / st, s = Math.sin(Math.PI * f)
    at(P[i], P[i + 1], ease(f)); o.y = s * .2; o.sy = 1 + s * .1; o.sx = o.sz = 1 - s * .04
  } else if (t < t2) {
    const base = P[A.travelN - 1], w = ease((t - t1) / A.windup)
    o.x = base[0] - A.dir[0] * .3 * w; o.z = base[1] - A.dir[1] * .3 * w
    o.sy = 1 - .25 * w; o.sx = o.sz = 1 + .12 * w
    if (A.type === 'r') o.y = .45 * w
    if (A.type === 'q') o.ry = w * .6
  } else if (t < t3) {
    const base = P[A.travelN - 1], u = (t - t2) / A.strike, e = u * u * u
    const sx = base[0] - A.dir[0] * .3, sz = base[1] - A.dir[1] * .3
    o.x = sx + (last[0] - sx) * e; o.z = sz + (last[1] - sz) * e
    o.sy = 1.2; o.sx = o.sz = .86
    if (A.type === 'q') o.ry = .6 + u * Math.PI * 4
    if (A.type === 'r') o.y = .45 * (1 - u)
    if (A.type === 'b') o.sx = o.sz = (1 - Math.sin(Math.PI * u) * .7) * .86
  } else {
    o.x = last[0]; o.z = last[1]
    if (t < t4) { o.sy = .82; o.sx = o.sz = 1.12 }
    else { const r = t - t4, k = Math.exp(-r * 7) * Math.sin(r * 22) * .2; o.sy = 1 - k; o.sx = o.sz = 1 + k * .6 }
  }
}
