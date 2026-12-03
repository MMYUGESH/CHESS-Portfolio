import { Chess } from 'chess.js'
import type { Move, PieceSymbol, Color, Square } from 'chess.js'

export interface PieceState {
  id: string
  type: PieceSymbol
  color: Color
  square: Square
  origin: Square
  alive: boolean
}

export const initialPieces = (): PieceState[] => {
  const out: PieceState[] = []
  for (const row of new Chess().board())
    for (const p of row)
      if (p) out.push({ id: p.square, type: p.type, color: p.color, square: p.square, origin: p.square, alive: true })
  return out
}

/** Applies a chess.js move to our tracked pieces so every piece keeps a stable identity. */
export const applyMove = (pieces: PieceState[], m: Move) => {
  const next = pieces.map((p) => ({ ...p }))
  const at = (sq: Square) => next.find((p) => p.alive && p.square === sq)
  const mover = at(m.from)
  const capSq = (m.flags.includes('e') ? m.to[0] + m.from[1] : m.to) as Square
  const victim = m.captured ? next.find((p) => p.alive && p.square === capSq && p !== mover) : undefined
  if (victim) victim.alive = false
  if (mover) {
    mover.square = m.to
    if (m.promotion) mover.type = m.promotion
  }
  const rank = m.from[1]
  if (m.flags.includes('k')) { const r = at(('h' + rank) as Square); if (r) r.square = ('f' + rank) as Square }
  if (m.flags.includes('q')) { const r = at(('a' + rank) as Square); if (r) r.square = ('d' + rank) as Square }
  return { pieces: next, victim: victim ? { ...victim } : undefined }
}

export const toXZ = (sq: Square): [number, number] => [sq.charCodeAt(0) - 97 - 3.5, 3.5 - (Number(sq[1]) - 1)]

export interface Finale {
  outcome: 'win' | 'loss' | 'draw'
  title: string
  reason: string
  winner: Color | null
  loser: Color | null
  kingSq: Square
  attackers: Square[]
  covered: Square[]
  moves: number
  captures: number
}

const around = (sq: Square): Square[] => {
  const out: Square[] = []
  for (let df = -1; df <= 1; df++)
    for (let dr = -1; dr <= 1; dr++) {
      const f = sq.charCodeAt(0) - 97 + df, r = Number(sq[1]) + dr
      if ((df || dr) && f >= 0 && f < 8 && r >= 1 && r <= 8) out.push((String.fromCharCode(97 + f) + r) as Square)
    }
  return out
}

/** Call once chess.isGameOver() is true. */
export const buildFinale = (c: Chess, pieces: PieceState[]): Finale => {
  const moves = Math.ceil(c.history().length / 2)
  const captures = pieces.filter((p) => p.color === 'b' && !p.alive).length
  const king = (col: Color) => pieces.find((p) => p.alive && p.type === 'k' && p.color === col)!.square
  if (c.isCheckmate()) {
    const loser = c.turn()
    const winner: Color = loser === 'w' ? 'b' : 'w'
    const kingSq = king(loser)
    const won = winner === 'w'
    return {
      outcome: won ? 'win' : 'loss', winner, loser, kingSq, moves, captures,
      title: won ? 'Checkmate. You win.' : 'Checkmate. You lost.',
      reason: won ? 'The black king has nowhere to go.' : 'Your king is trapped. Reset the board to try again.',
      attackers: c.attackers(kingSq, winner), covered: around(kingSq),
    }
  }
  const reason = c.isStalemate() ? 'Stalemate: no legal moves, no check.'
    : c.isInsufficientMaterial() ? 'Not enough pieces left to force a win.'
    : c.isThreefoldRepetition() ? 'The same position appeared three times.'
    : 'Fifty moves passed without a capture or pawn move.'
  return { outcome: 'draw', title: 'Draw.', reason, winner: null, loser: null, kingSq: king('w'), attackers: [], covered: [], moves, captures }
}
