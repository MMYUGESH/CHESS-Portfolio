import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { Move, Square } from 'chess.js'
import { PieceMesh } from './Pieces'
import { toXZ } from './game'
import type { Finale, PieceState } from './game'
import { REDUCE } from './motion'
import type { Anim } from './anim'
import type { Theme } from './theme'
import { Stage } from './Stage'

export interface Burst { k: number; x: number; z: number; kind: string }
interface Props {
  pieces: PieceState[]
  gen: number
  selected: Square | null
  targets: Move[]
  last: { from: Square; to: Square } | null
  hint: Square[]
  impact: number
  burst: Burst | null
  finale: Finale | null
  anim: Anim | null
  theme: Theme
  onSquare: (sq: Square) => void
}

const files = 'abcdefgh'

/** Soft amber light pooled under the board. */
function Glow() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const x = c.getContext('2d')!
    const g = x.createRadialGradient(128, 128, 40, 128, 128, 128)
    g.addColorStop(0, 'rgba(224,164,88,.9)'); g.addColorStop(1, 'rgba(224,164,88,0)')
    x.fillStyle = g; x.fillRect(0, 0, 256, 256)
    return new THREE.CanvasTexture(c)
  }, [])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.42, 0]}>
      <planeGeometry args={[15, 15]} />
      <meshBasicMaterial map={tex} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={.55} />
    </mesh>
  )
}

function Rig() {
  const t = useRef(0)
  useFrame(({ camera }, dt) => {
    if (t.current >= 1) return
    t.current = Math.min(1, t.current + dt / 2.8)
    const e = 1 - Math.pow(1 - t.current, 3)
    const a = (1 - e) * 1.7, r = 13.5
    camera.position.set(Math.sin(a) * r, 3 + e * 3, Math.cos(a) * r)
    camera.lookAt(0, 1.6, 0)
  })
  return null
}

function Sparks({ burst }: { burst: Burst | null }) {
  const refs = useRef<THREE.Mesh[]>([])
  const vel = useRef<THREE.Vector3[]>([])
  const t = useRef(9)
  useEffect(() => {
    if (!burst) return
    t.current = 0
    vel.current = Array.from({ length: 20 }, () => new THREE.Vector3((Math.random() - .5) * 4.5, Math.random() * 4 + 1, (Math.random() - .5) * 4.5))
    refs.current.forEach((m) => m && m.position.set(burst.x, .6, burst.z))
  }, [burst])
  useFrame((_, dt) => {
    t.current += dt
    refs.current.forEach((m, i) => {
      const v = vel.current[i]
      if (!m || !v || t.current > 1) { if (m) m.visible = false; return }
      v.y -= 9 * dt
      m.visible = true
      m.position.addScaledVector(v, dt)
      m.scale.setScalar(Math.max(0, 1 - t.current))
    })
  })
  return (
    <group>
      {Array.from({ length: 20 }, (_, i) => (
        <mesh key={i} visible={false} ref={(el) => { if (el) refs.current[i] = el }}>
          <sphereGeometry args={[.07, 8, 8]} />
          <meshBasicMaterial color="#e0a458" />
        </mesh>
      ))}
    </group>
  )
}

const COL = {
  gold: new THREE.Color('#e0a458'), red: new THREE.Color('#ff4d3d'), ice: new THREE.Color('#7fb4c8'),
  trail: new THREE.Color('#8a6a3a'), hot: new THREE.Color('#fff2c0'), none: new THREE.Color('#000000'),
}
const sin = (v: number) => (REDUCE ? 0 : Math.sin(v))

function Impact({ burst }: { burst: Burst | null }) {
  const ring = useRef<THREE.Mesh>(null!)
  const rm = useRef<THREE.MeshBasicMaterial>(null!)
  const lines = useRef<THREE.Group>(null!)
  const t = useRef(9)
  useEffect(() => { if (burst && !REDUCE) t.current = 0 }, [burst])
  useFrame((_, dt) => {
    t.current += dt
    const u = t.current / .5
    const on = !!burst && u < 1
    ring.current.visible = lines.current.visible = on
    if (!on || !burst) return
    const big = burst.kind === 'r' ? 2.4 : burst.kind === 'q' ? 1.9 : 1.4
    ring.current.position.set(burst.x, .03, burst.z)
    ring.current.scale.setScalar(.3 + u * big * 2)
    rm.current.opacity = 1 - u
    lines.current.position.set(burst.x, .5, burst.z)
    lines.current.scale.setScalar(.4 + u * 2.2)
  })
  return (
    <group>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[.8, 1, 48]} />
        <meshBasicMaterial ref={rm} color="#ffe3a8" transparent depthWrite={false} />
      </mesh>
      <group ref={lines} visible={false}>
        {Array.from({ length: 10 }, (_, i) => (
          <group key={i} rotation={[0, (i / 10) * Math.PI * 2, 0]}>
            <mesh position={[0, 0, .8]}><boxGeometry args={[.03, .03, .7]} /><meshBasicMaterial color="#ffffff" /></mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

/** Short camera zoom-in on every hit. */
function Punch({ impact }: { impact: number }) {
  const z = useRef(0)
  useEffect(() => { if (impact && !REDUCE) z.current = 1 }, [impact])
  useFrame(({ camera }, dt) => {
    const cam = camera as THREE.PerspectiveCamera
    z.current = Math.max(0, z.current - dt * 4)
    const f = 42 - Math.sin(z.current * Math.PI) * 4
    if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix() }
  })
  return null
}

function Board({ pieces, selected, targets, last, hint, impact, finale, theme, onSquare }: Omit<Props, 'gen' | 'burst' | 'anim'>) {
  const g = useRef<THREE.Group>(null!)
  const shake = useRef(0)
  const mats = useRef<THREE.MeshStandardMaterial[]>([])
  const t0 = useRef(0)
  useEffect(() => { shake.current = REDUCE ? 0 : 1 }, [impact])
  useEffect(() => { t0.current = performance.now() / 1000 }, [finale])
  const winSq = useMemo(
    () => new Set(finale?.winner ? pieces.filter((p) => p.alive && p.color === finale.winner).map((p) => p.square) : []),
    [pieces, finale],
  )
  const att = useMemo(() => new Set(finale?.attackers ?? []), [finale])
  const cov = useMemo(() => new Set(finale?.covered ?? []), [finale])

  useFrame((_, dt) => {
    shake.current = Math.max(0, shake.current - dt * 3.5)
    g.current.position.y = -Math.sin(shake.current * Math.PI) * .12
    const ft = performance.now() / 1000 - t0.current
    const base = !finale ? COL.gold : finale.outcome === 'win' ? COL.gold : finale.outcome === 'loss' ? COL.red : COL.ice
    const [kx, kz] = finale ? toXZ(finale.kingSq) : [0, 0]
    for (let i = 0; i < 64; i++) {
      const m = mats.current[i]
      if (!m) continue
      const sq = (files[i % 8] + (Math.floor(i / 8) + 1)) as Square
      let c = COL.none, k = 0
      if (finale) {
        const [x, z] = toXZ(sq)
        const wave = REDUCE ? .3 : Math.max(0, Math.sin(ft * 4 - Math.hypot(x - kx, z - kz) * 1.3)) * Math.min(1, ft * 2)
        c = base; k = wave * .5
        if (winSq.has(sq)) k = .5 + wave * .4
        if (cov.has(sq)) { c = COL.red; k = .32 + .2 * sin(ft * 5) }
        if (att.has(sq)) { c = COL.hot; k = .8 + .2 * sin(ft * 8) }
        if (sq === finale.kingSq) { c = COL.red; k = .7 + .5 * sin(ft * 6) }
      } else if (selected === sq || hint.includes(sq)) { c = COL.gold; k = .7 }
      else if (last && (last.from === sq || last.to === sq)) { c = COL.trail; k = .35 }
      m.emissive.copy(c)
      m.emissiveIntensity = k
    }
  })
  const moveTo = new Map(targets.map((m) => [m.to, m]))
  return (
    <group ref={g}>
      <mesh position={[0, -.26, 0]} receiveShadow>
        <boxGeometry args={[9, .3, 9]} />
        <meshStandardMaterial color="#14262b" roughness={.5} metalness={.3} />
      </mesh>
      {Array.from({ length: 64 }, (_, i) => {
        const f = i % 8, r = Math.floor(i / 8) + 1
        const sq = (files[f] + r) as Square
        const [x, z] = toXZ(sq)
        return (
          <group key={sq}>
            <mesh position={[x, -.1, z]} receiveShadow onClick={() => onSquare(sq)}>
              <boxGeometry args={[1, .2, 1]} />
              <meshStandardMaterial ref={(m) => { if (m) mats.current[i] = m }} color={(f + r) % 2 === 0 ? theme.light : theme.dark} roughness={.55} />
            </mesh>
            {moveTo.has(sq) && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, .015, z]} raycast={() => null}>
                {moveTo.get(sq)!.captured
                  ? <ringGeometry args={[.34, .46, 40]} />
                  : <circleGeometry args={[.14, 24]} />}
                <meshBasicMaterial color={moveTo.get(sq)!.captured ? '#ff7a59' : '#e0a458'} />
              </mesh>
            )}
          </group>
        )
      })}
    </group>
  )
}

export function Scene(p: Props) {
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 3, 13.5], fov: 42 }}>
      <color attach="background" args={['#0b0e13']} />
      <fog attach="fog" args={['#0b0e13', 28, 95]} />
      <ambientLight intensity={.55} />
      <hemisphereLight args={['#9fb8c0', '#1a1410', .4]} />
      <directionalLight position={[5, 11, 6]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} />
      <pointLight position={[-6, 3, -6]} intensity={30} color="#e0a458" />
      <pointLight position={[7, 5, -11]} intensity={45} color="#7fb4c8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.45, 0]} receiveShadow>
        <circleGeometry args={[45, 64]} />
        <meshStandardMaterial color="#151c28" roughness={.9} />
      </mesh>
      {[7, 11, 15, 19].map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, -.44, 0]}>
          <ringGeometry args={[r, r + .06, 96]} />
          <meshBasicMaterial color="#e0a458" transparent opacity={.16} />
        </mesh>
      ))}
      <Board pieces={p.pieces} selected={p.selected} targets={p.targets} last={p.last} hint={p.hint} impact={p.impact} finale={p.finale} theme={p.theme} onSquare={p.onSquare} />
      {p.pieces.map((pc) => (
        <PieceMesh key={`${p.gen}-${pc.id}`} piece={pc} selected={p.selected === pc.square && pc.alive} onPick={p.onSquare} anim={p.anim} tint={pc.color === 'w' ? p.theme.white : p.theme.black}
          mood={p.finale?.winner ? (pc.type === 'k' && pc.color === p.finale.loser ? 'tip' : pc.color === p.finale.winner ? 'cheer' : undefined) : undefined} />
      ))}
      <Stage theme={p.theme} />
      <Glow />
      <Sparks burst={p.burst} />
      <Impact burst={p.burst} />
      <Punch impact={p.impact} />
      <Rig />
      <OrbitControls makeDefault enablePan={false} enableDamping autoRotate={!!p.finale && !REDUCE} autoRotateSpeed={1.3} minDistance={7} maxDistance={16} target={[0, 1.6, 0]}
        minPolarAngle={.25} maxPolarAngle={1.38} />
    </Canvas>
  )
}
