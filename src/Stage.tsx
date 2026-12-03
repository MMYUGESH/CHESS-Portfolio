import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { PieceSymbol } from 'chess.js'
import { Body, GRADIENT } from './Pieces'
import { TUNE, pose } from './anim'
import type { Anim, Pose } from './anim'
import { REDUCE } from './motion'
import type { Theme } from './theme'

/**
 * The fight reel. Each beat is one duel on one of the six stages around the board:
 * `attacker` hits `target` at time `at` (seconds into the loop) and the scene lasts `dur`.
 * Add or edit beats freely. Two beats on the same slot must not overlap, and every
 * beat must end before LOOP seconds. The attack style follows the attacker's piece type.
 */
export interface Beat { slot: number; at: number; dur: number; attacker: PieceSymbol; target: PieceSymbol; by?: 'w' | 'b' }
export const LOOP = 21
export const BEATS: Beat[] = [
  { slot: 0, at: 0, dur: 3.6, attacker: 'q', target: 'r' },
  { slot: 2, at: 1.5, dur: 3.6, attacker: 'p', target: 'b' },
  { slot: 4, at: 3, dur: 3.6, attacker: 'n', target: 'p', by: 'b' },
  { slot: 1, at: 5, dur: 3.6, attacker: 'r', target: 'n', by: 'b' },
  { slot: 3, at: 7, dur: 3.6, attacker: 'b', target: 'q' },
  { slot: 5, at: 9, dur: 3.6, attacker: 'q', target: 'b', by: 'b' },
  { slot: 0, at: 10.5, dur: 3.6, attacker: 'p', target: 'q', by: 'b' },
  { slot: 2, at: 12, dur: 3.6, attacker: 'r', target: 'p' },
  { slot: 4, at: 14, dur: 3.6, attacker: 'b', target: 'r', by: 'b' },
  { slot: 1, at: 15.5, dur: 3.6, attacker: 'n', target: 'b' },
  { slot: 3, at: 17, dur: 3.6, attacker: 'q', target: 'n', by: 'b' },
]

const SLOTS = 6, RADIUS = 17, SCALE = 3, MOBILE = typeof window !== 'undefined' && window.innerWidth < 700
const matW = new THREE.MeshToonMaterial({ color: '#f4ead2', gradientMap: GRADIENT, emissive: '#2a1a08' })
const matB = new THREE.MeshToonMaterial({ color: '#3d3752', gradientMap: GRADIENT, emissive: '#1a1030' })
const P: Pose = { x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1, ry: 0 }
const GAP = 1.4
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const pop = (u: number) => { const c = 1.7; const x = u - 1; return 1 + (c + 1) * x * x * x + c * x * x }

const makeAnim = (b: Beat): Anim => {
  const knight = b.attacker === 'n'
  const travel = knight ? TUNE.knight * 1.2 : 0, windup = knight ? 0 : .55, strike = .16, hitStop = .12
  const impactT = travel + windup + strike
  return {
    id: '', type: b.attacker, pts: [[-GAP - .1, 0], [GAP, 0]], travelN: knight ? 2 : 1, knight, start: 0,
    travel, windup, strike, hitStop, impactT, total: impactT + hitStop + TUNE.settle, dir: [1, 0],
  }
}

function Duel({ slot }: { slot: number }) {
  const a = ((-110 + slot * 44) * Math.PI) / 180
  const mine = useMemo(() => BEATS.filter((b) => b.slot === slot), [slot])
  const [beat, setBeat] = useState<Beat | null>(null)
  const A = useMemo(() => (beat ? makeAnim(beat) : null), [beat])
  const cur = useRef(-1)
  const root = useRef<THREE.Group>(null!)
  const atk = useRef<THREE.Group>(null!)
  const atkIn = useRef<THREE.Group>(null!)
  const tgt = useRef<THREE.Group>(null!)
  const ring = useRef<THREE.Mesh>(null!)
  const rm = useRef<THREE.MeshBasicMaterial>(null!)
  const lines = useRef<THREE.Group>(null!)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime % LOOP
    const live = mine.find((b) => t >= b.at && t < b.at + b.dur) ?? null
    const idx = live ? BEATS.indexOf(live) : -1
    if (idx !== cur.current) { cur.current = idx; setBeat(live) }
    if (!live || !A || beat !== live) { root.current.visible = false; return }
    root.current.visible = true
    const tt = t - live.at, ta = tt - .3
    const s = pop(clamp(tt / .3)) * (1 - clamp((tt - (live.dur - .4)) / .4))
    pose(A, Math.max(0, ta), P)
    atk.current.position.set(P.x, P.y, P.z)
    atk.current.scale.set(P.sx * s, P.sy * s, P.sz * s)
    atkIn.current.rotation.y = P.ry
    const fly = ta - (A.impactT + A.hitStop)
    const g = tgt.current
    g.visible = fly < 1.1
    if (fly < 0) {
      g.position.set(GAP + (ta > A.impactT ? (Math.random() - .5) * .08 : 0), 0, 0)
      g.rotation.set(0, 0, 0); g.scale.setScalar(s)
    } else {
      g.position.set(GAP + fly * 9, 6 * fly - 9 * fly * fly, 0)
      g.rotation.z = -fly * 12
      g.scale.setScalar(s * (1 - clamp((fly - .7) / .4)))
    }
    const u = (ta - A.impactT) / .55
    const on = u > 0 && u < 1
    ring.current.visible = lines.current.visible = on
    if (on) {
      ring.current.scale.setScalar(.3 + u * 4); rm.current.opacity = 1 - u
      lines.current.scale.setScalar(.5 + u * 3)
    }
  })

  const [am, tm] = beat?.by === 'b' ? [matB, matW] : [matW, matB]
  return (
    <group position={[Math.sin(a) * RADIUS, -.45, -Math.cos(a) * RADIUS]} rotation={[0, a * .35, 0]} scale={SCALE}>
      <group ref={root} visible={false}>
        <group ref={atk}>
          <group ref={atkIn} rotation={[0, -Math.PI / 2, 0]}><group rotation={[0, 0, 0]}>{beat && <Body type={beat.attacker} mat={am} />}</group></group>
        </group>
        <group ref={tgt} rotation={[0, Math.PI / 2, 0]}>{beat && <Body type={beat.target} mat={tm} />}</group>
        <mesh ref={ring} position={[GAP, .05, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[.8, 1, 40]} />
          <meshBasicMaterial ref={rm} color="#ffe3a8" transparent depthWrite={false} />
        </mesh>
        <group ref={lines} position={[GAP, .6, 0]} visible={false}>
          {Array.from({ length: 10 }, (_, i) => (
            <group key={i} rotation={[0, (i / 10) * Math.PI * 2, 0]}>
              <mesh position={[0, 0, .8]}><boxGeometry args={[.03, .03, .7]} /><meshBasicMaterial color="#ffffff" /></mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  )
}

function useGradient(stops: [number, string][]) {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 4; c.height = 256
    const x = c.getContext('2d')!
    const g = x.createLinearGradient(0, 0, 0, 256)
    stops.forEach(([o, col]) => g.addColorStop(o, col))
    x.fillStyle = g; x.fillRect(0, 0, 4, 256)
    return new THREE.CanvasTexture(c)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
}

function Embers() {
  const n = MOBILE ? 60 : 140
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * 56; pos[i * 3 + 1] = Math.random() * 14 - 1; pos[i * 3 + 2] = (Math.random() - .5) * 56 }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [n])
  useFrame(({ clock }, dt) => {
    if (REDUCE) return
    const p = geo.attributes.position.array as Float32Array
    for (let i = 0; i < n; i++) {
      p[i * 3 + 1] += dt * (.4 + (i % 5) * .12)
      p[i * 3] += Math.sin(clock.elapsedTime * .6 + i) * dt * .3
      if (p[i * 3 + 1] > 13) p[i * 3 + 1] = -1
    }
    geo.attributes.position.needsUpdate = true
  })
  return (
    <points geometry={geo}>
      <pointsMaterial color="#ffb45a" size={.14} transparent opacity={.8} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
    </points>
  )
}

const SHAFTS: [number, number, number][] = [[-14, 12, -16], [10, 12, -20], [-3, 12, -26], [19, 12, -6]]
function Shafts() {
  const mats = useRef<THREE.MeshBasicMaterial[]>([])
  useFrame(({ clock }) => {
    mats.current.forEach((m, i) => { m.opacity = .06 + (REDUCE ? 0 : Math.sin(clock.elapsedTime * .4 + i * 1.7) * .03) })
  })
  return (
    <group>
      {SHAFTS.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, i, .3]}>
          <planeGeometry args={[4, 34]} />
          <meshBasicMaterial ref={(m) => { if (m) mats.current[i] = m }} color="#e0a458" transparent opacity={.06}
            blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
    </group>
  )
}

/** Everything behind and around the board: sky, light shafts, embers and the fight reel. */
function Moon() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const x = c.getContext('2d')!
    const g = x.createRadialGradient(128, 128, 10, 128, 128, 128)
    g.addColorStop(0, 'rgba(255,225,170,1)'); g.addColorStop(.3, 'rgba(255,190,120,.55)'); g.addColorStop(1, 'rgba(255,150,90,0)')
    x.fillStyle = g; x.fillRect(0, 0, 256, 256)
    return new THREE.CanvasTexture(c)
  }, [])
  return (
    <mesh position={[10, 22, -70]}>
      <planeGeometry args={[34, 34]} />
      <meshBasicMaterial map={tex} transparent blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
    </mesh>
  )
}

export function Stage({ theme }: { theme: Theme }) {
  useEffect(() => { matW.color.set(theme.white); matB.color.set(theme.black) }, [theme])
  const g = useRef<THREE.Group>(null!)
  const sky = useGradient([[0, '#141c3a'], [.4, '#2a2650'], [.5, '#8a5232'], [.58, '#1d1a2c'], [1, '#0b0e13']])
  useFrame(({ pointer }, dt) => {
    if (REDUCE) return
    g.current.rotation.y += (pointer.x * .07 - g.current.rotation.y) * Math.min(1, dt * 2)
  })
  return (
    <group ref={g}>
      <mesh>
        <sphereGeometry args={[80, 24, 16]} />
        <meshBasicMaterial map={sky} side={THREE.BackSide} fog={false} />
      </mesh>
      <Moon />
      <Shafts />
      {!REDUCE && Array.from({ length: SLOTS }, (_, i) => <Duel key={i} slot={i} />)}
      <Embers />
    </group>
  )
}
