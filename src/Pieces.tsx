import { useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject, ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { PieceSymbol } from 'chess.js'
import { toXZ } from './game'
import { REDUCE } from './motion'
import { pose } from './anim'
import type { Anim, Pose } from './anim'
import type { PieceState } from './game'

type Pts = [number, number][]
const PROFILE: Record<PieceSymbol, Pts> = {
  p: [[0, 0], [.34, 0], [.34, .07], [.22, .13], [.13, .3], [.13, .42], [.22, .46], [.22, .5], [0, .5]],
  r: [[0, 0], [.37, 0], [.37, .1], [.25, .16], [.21, .66], [.31, .72], [.31, .88], [0, .88]],
  n: [[0, 0], [.35, 0], [.35, .1], [.23, .18], [.2, .42], [0, .42]],
  b: [[0, 0], [.35, 0], [.35, .1], [.21, .18], [.14, .62], [.23, .68], [0, .68]],
  q: [[0, 0], [.39, 0], [.39, .1], [.26, .18], [.16, .9], [.31, 1.04], [.31, 1.1], [0, 1.1]],
  k: [[0, 0], [.4, 0], [.4, .1], [.28, .18], [.18, 1], [.33, 1.14], [0, 1.14]],
}

// Cel-shading: a 4-step light ramp, and ink outlines drawn as an inflated back-face copy of each mesh.
export const GRADIENT = new THREE.DataTexture(new Uint8Array([70, 130, 200, 255]), 4, 1, THREE.RedFormat)
GRADIENT.minFilter = GRADIENT.magFilter = THREE.NearestFilter
GRADIENT.needsUpdate = true
const OUTLINE = new THREE.MeshBasicMaterial({ color: '#06070b', side: THREE.BackSide })
OUTLINE.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.028;')
}

type PartProps = { mat: THREE.Material; children?: ReactNode } & JSX.IntrinsicElements['mesh']
function Part({ mat, children, ...rest }: PartProps) {
  return (
    <>
      <mesh castShadow material={mat} {...rest}>{children}</mesh>
      <mesh material={OUTLINE} {...rest}>{children}</mesh>
    </>
  )
}

// [height, depth of front surface, eye spread, eye size]
const FACE: Record<PieceSymbol, [number, number, number, number]> = {
  p: [.62, -.185, .08, .045], r: [.55, -.21, .07, .04], n: [.72, -.17, .09, .04],
  b: [.9, -.175, .07, .04], q: [.8, -.175, .065, .04], k: [.82, -.2, .07, .042],
}
function Eyes({ type, white, refs }: { type: PieceSymbol; white: boolean; refs: MutableRefObject<THREE.Group[]> }) {
  const [y, z, sp, r] = FACE[type]
  return (
    <group position={[0, y, z]}>
      {[-1, 1].map((sd, i) => (
        <group key={sd} position={[sd * sp, 0, 0]} ref={(g) => { if (g) refs.current[i] = g }}>
          <mesh scale={[1, 1.5, .5]}><sphereGeometry args={[r, 12, 12]} /><meshBasicMaterial color={white ? '#1b1620' : '#ffcf6b'} /></mesh>
          <mesh position={[r * .3, r * .55, -r * .4]}><sphereGeometry args={[r * .32, 8, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
        </group>
      ))}
    </group>
  )
}

export function Body({ type, mat }: { type: PieceSymbol; mat: THREE.Material }) {
  const geo = useMemo(
    () => new THREE.LatheGeometry(PROFILE[type].map(([r, y]) => new THREE.Vector2(r, y)), 36),
    [type],
  )
  return (
    <group>
      <Part mat={mat} geometry={geo} />
      {type === 'p' && <Part mat={mat} position={[0, .62, 0]}><sphereGeometry args={[.2, 24, 24]} /></Part>}
      {type === 'r' && [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b], i) => (
        <Part mat={mat} key={i} position={[a * .21, .95, b * .21]}><boxGeometry args={[.13, .14, .13]} /></Part>
      ))}
      {type === 'b' && <>
        <Part mat={mat} position={[0, .9, 0]} scale={[1, 1.35, 1]}><sphereGeometry args={[.19, 24, 24]} /></Part>
        <Part mat={mat} position={[0, 1.2, 0]}><sphereGeometry args={[.06, 12, 12]} /></Part>
      </>}
      {type === 'n' && <>
        <Part mat={mat} position={[0, .68, .02]} rotation={[.25, 0, 0]}><boxGeometry args={[.28, .58, .34]} /></Part>
        <Part mat={mat} position={[0, .88, -.22]} rotation={[-.3, 0, 0]}><boxGeometry args={[.24, .2, .32]} /></Part>
        <Part mat={mat} position={[0, 1.02, .08]}><coneGeometry args={[.1, .18, 4]} /></Part>
      </>}
      {type === 'q' && <>
        <Part mat={mat} position={[0, 1.1, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.25, .05, 12, 32]} /></Part>
        <Part mat={mat} position={[0, 1.26, 0]}><sphereGeometry args={[.12, 20, 20]} /></Part>
      </>}
      {type === 'k' && <>
        <Part mat={mat} position={[0, 1.36, 0]}><boxGeometry args={[.11, .34, .11]} /></Part>
        <Part mat={mat} position={[0, 1.4, 0]}><boxGeometry args={[.3, .1, .11]} /></Part>
      </>}
    </group>
  )
}

interface Props {
  piece: PieceState; selected: boolean; mood?: 'tip' | 'cheer'; anim: Anim | null; tint: string
  onPick: (sq: PieceState['square']) => void
}
const sin6 = (t: number) => (REDUCE ? 0 : Math.sin(t * 6))
const P: Pose = { x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1, ry: 0 }

export function PieceMesh({ piece, selected, mood, anim, tint, onPick }: Props) {
  const g = useRef<THREE.Group>(null!)
  const inner = useRef<THREE.Group>(null!)
  const ring = useRef<THREE.MeshBasicMaterial>(null!)
  const placed = useRef(false)
  const vel = useRef(new THREE.Vector3())
  const flown = useRef(false)
  const flyT = useRef(0)
  const eyes = useRef<THREE.Group[]>([])
  const eyeX = useRef(1), eyeY = useRef(1)
  const blink = useRef({ until: 0, next: 2 + Math.random() * 3 })
  const [tx, tz] = toXZ(piece.square)
  const white = piece.color === 'w'
  const mat = useMemo(
    () => new THREE.MeshToonMaterial({ color: tint, gradientMap: GRADIENT }),
    [white],
  )
  useEffect(() => { mat.color.set(tint) }, [mat, tint])

  useFrame(({ clock }, dt) => {
    const o = g.current
    if (!o || !o.visible) return
    if (!placed.current) { o.position.set(tx, 0, tz); placed.current = true }
    const now = performance.now() / 1000
    const mine = anim && anim.id === piece.id ? anim : null
    const victim = anim && anim.victimId === piece.id ? anim : null

    // Expressions: squint when attacking, wide when hit, blink otherwise.
    let ex = 1, ey = 1
    if (!piece.alive) { if (!victim || now >= victim.start + victim.impactT - .15) { ex = 1.25; ey = 1.35 } }
    else if (mine && mine.victimId && now - mine.start >= mine.travel && now - mine.start < mine.impactT + mine.hitStop + .2) ey = .25
    else if (mood === 'tip') ey = .2
    else if (now < blink.current.until) ey = .12
    else if (now > blink.current.next) { blink.current.until = now + .12; blink.current.next = now + 2.5 + Math.random() * 3 }
    const ke = Math.min(1, dt * 25)
    eyeX.current += (ex - eyeX.current) * ke
    eyeY.current += (ey - eyeY.current) * ke
    eyes.current.forEach((e) => e.scale.set(eyeX.current, eyeY.current, 1))

    if (!piece.alive) {
      const flyAt = victim ? victim.start + victim.impactT + victim.hitStop : 0
      if (now < flyAt) {
        if (victim && now > flyAt - victim.hitStop) o.position.x = tx + (Math.random() - .5) * .05
        return
      }
      if (!flown.current) {
        flown.current = true
        const d = victim ? victim.dir : [0, -1]
        vel.current.set(d[0] * 7, 5.5, d[1] * 7)
      }
      flyT.current += dt
      vel.current.y -= 16 * dt
      o.position.addScaledVector(vel.current, dt)
      o.rotation.x += dt * 11
      o.rotation.z += dt * 8
      if (flyT.current > .6) o.scale.multiplyScalar(1 - Math.min(.5, dt * 6))
      if (flyT.current > 1.2 || o.scale.x < .03) o.visible = false
      return
    }

    if (mine && !REDUCE) {
      const t = now - mine.start
      if (t >= 0 && t < mine.total) {
        pose(mine, t, P)
        o.position.set(P.x, P.y, P.z)
        o.scale.set(P.sx, P.sy, P.sz)
        inner.current.rotation.y = (white ? 0 : Math.PI) + P.ry
        inner.current.rotation.z = 0
        return
      }
    }
    const k = 1 - Math.exp(-dt * 9)
    o.position.x += (tx - o.position.x) * k
    o.position.z += (tz - o.position.z) * k
    const rem = Math.hypot(tx - o.position.x, tz - o.position.z)
    let targetY = Math.min(.9, rem * .35) + (selected ? .22 : 0)
    if (mood === 'cheer' && !REDUCE) targetY += Math.abs(Math.sin(clock.elapsedTime * 4 + tx * .9)) * .32
    if (mood === 'tip') targetY = .4
    o.position.y += (targetY - o.position.y) * k
    o.scale.set(1, REDUCE ? 1 : 1 + Math.sin(clock.elapsedTime * 2 + tx * 3) * .012, 1)
    const tipZ = mood === 'tip' ? 1.45 : 0
    inner.current.rotation.y = white ? 0 : Math.PI
    inner.current.rotation.z = REDUCE ? tipZ : inner.current.rotation.z + (tipZ - inner.current.rotation.z) * k * .5
    if (ring.current) ring.current.opacity = white ? (selected ? .6 + sin6(clock.elapsedTime) * .3 : 0) : .28 + Math.sin(clock.elapsedTime * 2 + tx) * .12
  })

  return (
    <group ref={g} onClick={(e) => { e.stopPropagation(); onPick(piece.square) }}>
      <group ref={inner} rotation={[0, white ? 0 : Math.PI, 0]} scale={1.08}>
        <Body type={piece.type} mat={mat} />
        <Eyes type={piece.type} white={white} refs={eyes} />
      </group>
      {(
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .02, 0]} raycast={() => null}>
          <ringGeometry args={[.38, .45, 40]} />
          <meshBasicMaterial ref={ring} color="#e0a458" transparent opacity={.3} />
        </mesh>
      )}
    </group>
  )
}
