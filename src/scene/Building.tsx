import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Bx, Cy, G, M, MX, Static, TX } from './kit'
import { B } from './layout'
import { sim } from './sim'
import { smooth01 } from './kinematics'
import { Model, SKIN } from './models'

/*
 * The plant in section. The front wall is cut away at z = B.zf and every cut
 * face is capped in ink, like an architectural section model. Left: a high bay
 * with a sawtooth roof and an overhead crane. Right: two storeys, with the
 * Foreman control room and the integration lab upstairs.
 */

const ZC = (B.zb + B.zf) / 2
const DEPTH = B.zf - B.zb
/** back wall centre line */
const ZW = B.zb - B.w / 2
/** cut caps sit a hair in front of the section plane */
const ZCAP = B.zf + 0.006
const RISE = B.ridge - B.eave
const XL = B.x0 - B.w
const XR = B.x1 + B.w
const TOP2 = B.eave + B.roofT

const cladCache = new Map<string, THREE.MeshStandardMaterial>()
/** ribbed cladding with a rib every 0.55 m, whatever the panel width */
function clad(width: number) {
  const key = width.toFixed(2)
  let m = cladCache.get(key)
  if (!m) {
    const t = TX.cladding.clone()
    t.repeat.set(Math.max(1, width / 0.55), 1)
    t.needsUpdate = true
    m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, metalness: 0.04 })
    cladCache.set(key, m)
  }
  return m
}
const cladMetre = (() => {
  const t = TX.cladding.clone()
  t.repeat.set(1 / 0.55, 1)
  t.needsUpdate = true
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, metalness: 0.04 })
})()

/* ------------------------------ primitives ------------------------------ */

/** wall slab running along X (the back wall) */
function WallX({ x0, x1, y0, y1, z = ZW }: { x0: number; x1: number; y0: number; y1: number; z?: number }) {
  return (
    <mesh
      geometry={G.box}
      material={clad(x1 - x0)}
      scale={[x1 - x0, y1 - y0, B.w]}
      position={[(x0 + x1) / 2, (y0 + y1) / 2, z]}
      castShadow
      receiveShadow
    />
  )
}

/** wall slab running along Z (the gable walls) */
function WallZ({ z0, z1, y0, y1, x }: { z0: number; z1: number; y0: number; y1: number; x: number }) {
  return (
    <mesh
      geometry={G.box}
      material={clad(z1 - z0)}
      scale={[B.w, y1 - y0, z1 - z0]}
      position={[x, (y0 + y1) / 2, (z0 + z1) / 2]}
      castShadow
      receiveShadow
    />
  )
}

/** ink-filled cut face on the section plane */
function Cap({ x0, x1, y0, y1 }: { x0: number; x1: number; y0: number; y1: number }) {
  return <Bx s={[x1 - x0, y1 - y0, 0.012]} p={[(x0 + x1) / 2, (y0 + y1) / 2, ZCAP]} m={M.ink} cast={false} recv={false} />
}

/** a straight member between two points in the XY plane */
export function Strut({
  a,
  b,
  z,
  t = 0.08,
  d = t,
  m = M.graphite,
}: {
  a: [number, number]
  b: [number, number]
  z: number
  t?: number
  d?: number
  m?: THREE.Material
}) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  return (
    <mesh
      geometry={G.box}
      material={m}
      scale={[Math.hypot(dx, dy), t, d]}
      position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z]}
      rotation={[0, 0, Math.atan2(dy, dx)]}
      castShadow
      receiveShadow
    />
  )
}

/** guard rail along X */
export function RailX({ x0, x1, y, z, h = 1.05, toe = true }: { x0: number; x1: number; y: number; z: number; h?: number; toe?: boolean }) {
  const n = Math.max(1, Math.round((x1 - x0) / 1.6))
  const cx = (x0 + x1) / 2
  const w = x1 - x0
  return (
    <group>
      {Array.from({ length: n + 1 }, (_, i) => (
        <Bx key={i} s={[0.045, h, 0.045]} p={[x0 + (w * i) / n, y + h / 2, z]} m={M.graphite} />
      ))}
      <Bx s={[w, 0.045, 0.05]} p={[cx, y + h, z]} m={M.graphite} />
      <Bx s={[w, 0.028, 0.028]} p={[cx, y + h * 0.52, z]} m={M.graphite} />
      {toe && <Bx s={[w, 0.1, 0.015]} p={[cx, y + 0.05, z]} m={M.hazard} />}
    </group>
  )
}

/** wide-flange steel column, flange towards the camera */
export function Column({ x, z, y0 = 0, y1 = B.eave }: { x: number; z: number; y0?: number; y1?: number }) {
  const h = y1 - y0
  return (
    <group position={[x, y0 + h / 2, z]}>
      <Bx s={[0.3, h, 0.035]} p={[0, 0, 0.13]} m={M.graphite} />
      <Bx s={[0.3, h, 0.035]} p={[0, 0, -0.13]} m={M.graphite} />
      <Bx s={[0.03, h, 0.26]} m={M.graphite} />
      <Bx s={[0.46, 0.04, 0.46]} p={[0, -h / 2 + 0.02, 0]} m={M.graphite} />
    </group>
  )
}

function Window({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <group position={[x, y, ZW]}>
      <mesh geometry={G.box} material={M.glass} scale={[w, h, 0.02]} />
      <Bx s={[w, 0.07, 0.12]} p={[0, h / 2 - 0.035, 0]} m={M.graphite} />
      <Bx s={[w, 0.07, 0.12]} p={[0, -h / 2 + 0.035, 0]} m={M.graphite} />
      <Bx s={[w, 0.04, 0.08]} p={[0, h * 0.18, 0]} m={M.graphite} />
      {[-1, 1].map((k) => (
        <Bx key={k} s={[0.04, h, 0.08]} p={[(k * w) / 6, 0, 0]} m={M.graphite} />
      ))}
      <Bx s={[w + 0.08, 0.05, 0.26]} p={[0, -h / 2, 0.13]} m={M.paintShade} />
    </group>
  )
}

/** a band of `n` windows with piers between them */
function Glazing({ x0, x1, y0, y1, n, pier }: { x0: number; x1: number; y0: number; y1: number; n: number; pier: number }) {
  const mod = (x1 - x0) / n
  return (
    <group>
      {Array.from({ length: n + 1 }, (_, i) => (
        <WallX key={i} x0={i === 0 ? x0 : x0 + i * mod - pier / 2} x1={i === n ? x1 : x0 + i * mod + pier / 2} y0={y0} y1={y1} />
      ))}
      {Array.from({ length: n }, (_, i) => (
        <Window key={`w${i}`} x={x0 + (i + 0.5) * mod} y={(y0 + y1) / 2} w={mod - pier} h={y1 - y0} />
      ))}
    </group>
  )
}

/* ------------------------------ assemblies ------------------------------ */

function BackWall() {
  const gable = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, 0)
    s.lineTo(B.tooth, 0)
    s.lineTo(B.tooth, RISE)
    s.closePath()
    return new THREE.ExtrudeGeometry(s, { depth: B.w, bevelEnabled: false })
  }, [])
  return (
    <group>
      {/* high bay */}
      <WallX x0={XL} x1={0} y0={0} y1={1.6} />
      <Glazing x0={XL} x1={0} y0={1.6} y1={3.6} n={6} pier={0.9} />
      <WallX x0={XL} x1={0} y0={3.6} y1={5.2} />
      <Glazing x0={XL} x1={0} y0={5.2} y1={7.2} n={6} pier={0.55} />
      <WallX x0={XL} x1={0} y0={7.2} y1={B.eave} />
      {[0, 1, 2].map((i) => (
        <mesh key={i} geometry={gable} material={cladMetre} position={[B.x0 + i * B.tooth, B.eave, B.zb - B.w]} castShadow receiveShadow />
      ))}
      {/* two storeys */}
      <WallX x0={0} x1={XR} y0={0} y1={1.2} />
      <Glazing x0={0} x1={XR} y0={1.2} y1={3.0} n={5} pier={0.8} />
      <WallX x0={0} x1={XR} y0={3.0} y1={5.4} />
      <Glazing x0={0} x1={XR} y0={5.4} y1={7.4} n={5} pier={0.8} />
      <WallX x0={0} x1={XR} y0={7.4} y1={TOP2 + 0.4} />
    </group>
  )
}

function Sawtooth() {
  const len = Math.hypot(B.tooth, RISE)
  const ang = Math.atan2(RISE, B.tooth)
  const t = 0.26
  const z0 = B.zb - B.w
  const d = B.zf - z0
  const zc = (z0 + B.zf) / 2
  const mullions = useMemo(() => Array.from({ length: 7 }, (_, i) => z0 + 0.05 + (i * (d - 0.1)) / 6), [z0, d])
  return (
    <group>
      {[0, 1, 2].map((i) => {
        const xa = B.x0 + i * B.tooth
        const xb = xa + B.tooth
        const cx = (xa + xb) / 2 - (Math.sin(ang) * t) / 2
        const cy = B.eave + RISE / 2 + (Math.cos(ang) * t) / 2
        return (
          <group key={i}>
            <mesh
              geometry={G.box}
              material={M.roofTop}
              scale={[len + 0.03, t, d]}
              position={[cx, cy, zc]}
              rotation={[0, 0, ang]}
              castShadow
              receiveShadow
            />
            <mesh geometry={G.box} material={M.ink} scale={[len + 0.03, t, 0.012]} position={[cx, cy, ZCAP]} rotation={[0, 0, ang]} />
            {/* north-light glazing */}
            <group position={[xb - 0.04, B.eave + RISE / 2, zc]}>
              <mesh geometry={G.box} material={M.glass} scale={[0.03, RISE, d]} />
              {mullions.map((z) => (
                <Bx key={z} s={[0.07, RISE, 0.06]} p={[0, 0, z - zc]} m={M.graphite} />
              ))}
              <Bx s={[0.12, 0.08, d]} p={[0, -RISE / 2 + 0.04, 0]} m={M.graphite} />
            </group>
            {/* trusses under each tooth: one on the cut, two deeper in */}
            {[B.zf - 0.25, -0.85, B.zb + 0.3].map((z) => (
              <Truss key={z} xa={xa} z={z} />
            ))}
          </group>
        )
      })}
      {/* parapet over the west gable */}
      <Bx s={[B.w, 0.3, d]} p={[B.x0 - B.w / 2, B.eave + 0.15, zc]} m={M.roofTop} />
      <Cap x0={XL} x1={B.x0} y0={B.eave} y1={B.eave + 0.3} />
    </group>
  )
}

function Truss({ xa, z }: { xa: number; z: number }) {
  const xb = xa + B.tooth
  const under = (u: number): [number, number] => [xa + u * B.tooth, B.eave + u * RISE - 0.04]
  const low = (k: number): [number, number] => [xa + (k / 4) * B.tooth, B.eave - 0.04]
  return (
    <group>
      <Strut a={[xa, B.eave - 0.04]} b={[xb, B.eave - 0.04]} z={z} t={0.1} />
      <Strut a={[xb - 0.05, B.eave]} b={[xb - 0.05, B.ridge]} z={z} t={0.08} />
      {[0, 1, 2, 3].map((k) => (
        <group key={k}>
          <Strut a={low(k)} b={under((k + 0.5) / 4)} z={z} t={0.055} />
          <Strut a={under((k + 0.5) / 4)} b={low(k + 1)} z={z} t={0.055} />
        </group>
      ))}
    </group>
  )
}

function GableWalls() {
  const z0 = B.zb - B.w
  const door = { z0: -2.25, z1: 0.25, h: 3.4 }
  return (
    <group>
      {/* west */}
      <WallZ x={B.x0 - B.w / 2} z0={z0} z1={B.zf} y0={0} y1={B.eave} />
      <Cap x0={XL} x1={B.x0} y0={0} y1={B.eave} />
      {/* east, with the dock door the truck backs onto */}
      <WallZ x={B.x1 + B.w / 2} z0={z0} z1={door.z0} y0={0} y1={TOP2 + 0.4} />
      <WallZ x={B.x1 + B.w / 2} z0={door.z0} z1={door.z1} y0={door.h} y1={TOP2 + 0.4} />
      <WallZ x={B.x1 + B.w / 2} z0={door.z1} z1={B.zf} y0={0} y1={TOP2 + 0.4} />
      <Cap x0={B.x1} x1={XR} y0={0} y1={TOP2 + 0.4} />
      <group position={[B.x1 - 0.05, 0, (door.z0 + door.z1) / 2]}>
        <Bx s={[0.4, 0.4, door.z1 - door.z0 + 0.3]} p={[-0.1, door.h + 0.2, 0]} m={M.graphite} />
        <Bx s={[0.12, door.h, 0.1]} p={[0, door.h / 2, (door.z0 - door.z1) / 2 - 0.05]} m={M.hazard} />
        <Bx s={[0.12, door.h, 0.1]} p={[0, door.h / 2, (door.z1 - door.z0) / 2 + 0.05]} m={M.hazard} />
      </group>
    </group>
  )
}

function UpperDeck() {
  const xm = B.x1 / 2
  return (
    <group>
      {/* slab, ceiling, edge beams */}
      <Bx s={[B.x1, B.slab2, DEPTH]} p={[xm, B.floor2 - B.slab2 / 2, ZC]} m={M.concrete} />
      <mesh
        geometry={G.plane}
        material={M.upperFloor}
        rotation-x={-Math.PI / 2}
        position={[xm, B.floor2 + 0.002, ZC]}
        scale={[B.x1, DEPTH, 1]}
        receiveShadow
      />
      <Bx s={[B.x1, 0.4, 0.22]} p={[xm, B.floor2 - B.slab2 - 0.2, B.zf - 0.13]} m={M.graphite} />
      <Bx s={[0.22, 0.4, DEPTH]} p={[0.11, B.floor2 - B.slab2 - 0.2, ZC]} m={M.graphite} />
      <Cap x0={0} x1={B.x1} y0={B.floor2 - B.slab2} y1={B.floor2} />
      <RailX x0={0.2} x1={B.x1 - 0.1} y={B.floor2} z={B.zf - 0.12} />

      {/* glass wall over the high bay, and the partition between the control room and the lab */}
      {[0.08, 7.25].map((x) => (
        <group key={x} position={[x, B.floor2 + (B.eave - B.floor2) / 2, ZC]}>
          <mesh geometry={G.box} material={M.glass} scale={[0.03, B.eave - B.floor2, DEPTH]} />
          {Array.from({ length: 5 }, (_, i) => (
            <Bx key={i} s={[0.06, B.eave - B.floor2, 0.06]} p={[0, 0, -DEPTH / 2 + 0.05 + (i * (DEPTH - 0.1)) / 4]} m={M.graphite} />
          ))}
          <Bx s={[0.08, 0.06, DEPTH]} p={[0, -(B.eave - B.floor2) / 2 + 1.05, 0]} m={M.graphite} />
        </group>
      ))}

      {/* flat roof */}
      <Bx s={[XR, B.roofT, DEPTH + B.w]} p={[XR / 2, B.eave + B.roofT / 2, ZC - B.w / 2]} m={M.roofTop} />
      <Cap x0={0} x1={XR} y0={B.eave} y1={TOP2} />
      <RailX x0={0.4} x1={B.x1 - 0.1} y={TOP2} z={B.zf - 0.15} h={1.0} toe={false} />
    </group>
  )
}

function Roof() {
  return (
    <group>
      {/* rooftop unit */}
      <group position={[3.3, TOP2, -2.7]}>
        <Bx s={[3.3, 0.1, 1.85]} p={[0, 0.05, 0]} m={M.graphite} />
        <Bx s={[3.2, 1.2, 1.75]} p={[0, 0.7, 0]} m={M.paintShade} />
        {[-0.8, 0.8].map((x) => (
          <group key={x}>
            <Cy rad={0.56} h={0.14} p={[x, 1.37, 0]} m={M.graphite} />
            <Cy rad={0.5} h={0.02} p={[x, 1.45, 0]} m={M.steelDark} />
          </group>
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <Bx key={i} s={[2.6, 0.03, 0.02]} p={[0, 0.3 + i * 0.12, 0.885]} m={M.graphite} cast={false} />
        ))}
        <Bx s={[0.7, 0.7, 1.4]} p={[-1.9, 0.45, 0.6]} m={M.steel} />
      </group>
      {/* solar rows */}
      {[-3.3, -1.5, 0.3].map((z) => (
        <group key={z} position={[11.2, TOP2, z]}>
          <mesh
            geometry={G.box}
            material={M.solar}
            scale={[6.6, 0.05, 1.35]}
            position={[0, 0.55, 0]}
            rotation={[0.42, 0, 0]}
            castShadow
            receiveShadow
          />
          {[-3, -1, 1, 3].map((x) => (
            <group key={x}>
              <Bx s={[0.05, 0.8, 0.05]} p={[x, 0.4, -0.5]} m={M.steelDark} />
              <Bx s={[0.05, 0.3, 0.05]} p={[x, 0.15, 0.5]} m={M.steelDark} />
            </group>
          ))}
        </group>
      ))}
      {/* vents on the sawtooth */}
      {[-11.6, -6.4].map((x) => (
        <group key={x} position={[x, B.eave + 0.3 + (x - B.x0 - (x < -10 ? 0 : B.tooth)) * (RISE / B.tooth), -2.4]}>
          <Cy rad={0.16} h={0.9} p={[0, 0.3, 0]} m={M.steel} />
          <Cy rad={0.26} h={0.06} p={[0, 0.8, 0]} m={M.steelDark} />
        </group>
      ))}
    </group>
  )
}

function Frame() {
  return (
    <group>
      {/* front columns sit between the cells */}
      <Column x={-6.6} z={B.zf - 0.2} />
      <Column x={0} z={B.zf - 0.2} />
      <Column x={9.18} z={B.zf - 0.2} y0={0} y1={B.floor2 - B.slab2 - 0.4} />
      <Column x={9.18} z={B.zf - 0.2} y0={B.floor2} y1={B.eave} />
      {/* back columns on the window piers */}
      {[-10.2, -5.1, 0, 6.12, 12.24].map((x) => (
        <Column key={x} x={x} z={B.zb + 0.18} />
      ))}
      {/* crane runway on brackets */}
      {[2.65, -4.12].map((z) => (
        <group key={z}>
          <Bx s={[-B.x0 - 0.15, 0.34, 0.22]} p={[(B.x0 - 0.15) / 2, 6.78, z]} m={M.graphite} />
          <Bx s={[-B.x0 - 0.15, 0.04, 0.06]} p={[(B.x0 - 0.15) / 2, 6.97, z]} m={M.steel} />
        </group>
      ))}
      {[-6.6, 0].map((x) => (
        <Bx key={x} s={[0.24, 0.3, 0.5]} p={[x, 6.46, 2.8]} m={M.graphite} />
      ))}
    </group>
  )
}

/** bridge crane that shuttles along the high bay */
export function Crane() {
  const bridge = useRef<THREE.Group>(null!)
  const hook = useRef<THREE.Group>(null!)
  const zf = 2.65
  const zb = -4.12
  useFrame(() => {
    const P = 48
    const u = ((((sim.t + 10) % P) + P) % P) / P
    const k = smooth01(0.06, 0.42, u) - smooth01(0.56, 0.92, u)
    bridge.current.position.x = -12.4 + k * 9.6
    // the hook drops a little while the bridge is parked
    const drop = smooth01(0.44, 0.5, u) - smooth01(0.5, 0.55, u) + smooth01(0.93, 0.98, u)
    hook.current.position.y = -drop * 0.5
  })
  return (
    <group ref={bridge} position={[-12.4, 0, 0]}>
      <Bx s={[0.46, 0.55, zf - zb + 0.3]} p={[0, 7.27, (zf + zb) / 2]} m={M.hazard} />
      <Bx s={[0.95, 0.3, 0.4]} p={[0, 7.1, zf]} m={M.hazard} />
      <Bx s={[0.95, 0.3, 0.4]} p={[0, 7.1, zb]} m={M.hazard} />
      <Bx s={[0.48, 0.05, zf - zb]} p={[0, 7.0, (zf + zb) / 2]} m={M.graphite} />
      <group position={[0, 0, -0.6]}>
        <Bx s={[0.8, 0.36, 0.72]} p={[0, 7.73, 0]} m={M.graphite} />
        <Cy rad={0.17} h={0.62} axis="z" p={[0, 7.73, 0]} m={M.steelDark} />
        <group ref={hook}>
          {[-0.06, 0.06].map((x) => (
            <Bx key={x} s={[0.014, 1.75, 0.014]} p={[x, 6.1, 0]} m={M.graphite} cast={false} />
          ))}
          <Bx s={[0.24, 0.3, 0.16]} p={[0, 5.12, 0]} m={M.hazard} />
          <Cy rad={0.035} h={0.2} p={[0, 4.88, 0]} m={M.graphite} />
        </group>
      </group>
    </group>
  )
}

function WallDressing() {
  return (
    <group>
      {/* electrical cabinets, extinguisher */}
      <group position={[-5.9, 0, B.zb + 0.22]}>
        <Bx s={[0.82, 1.95, 0.4]} p={[0, 0.975, 0]} m={M.paintShade} />
        <Bx s={[0.01, 1.85, 0.02]} p={[0, 0.975, 0.205]} m={M.graphite} cast={false} />
        <Bx s={[0.12, 0.12, 0.02]} p={[0.24, 1.55, 0.205]} m={M.signal} cast={false} />
      </group>
      <group position={[-0.65, 0, B.zb + 0.12]}>
        <Model k="extinguisher" height={0.6} skin={SKIN.extinguisher} position={[0, 0.4, 0]} rotationY={Math.PI / 2} />
        <Bx s={[0.3, 0.3, 0.01]} p={[0, 1.2, -0.07]} m={M.red} cast={false} />
      </group>
    </group>
  )
}

export function Building() {
  return (
    <Static>
      {/* base slab, floating like a model on a sheet of paper */}
      <Bx s={[49, 0.78, 9.6]} p={[0, -0.41, -1.4]} m={M.slabSide} />
      <Bx s={[49.04, 0.04, 9.64]} p={[0, -0.02, -1.4]} m={M.concrete} />
      <mesh
        geometry={G.plane}
        material={MX.floor}
        position={[0, 0.003, ZC]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[B.x1 - B.x0, DEPTH, 1]}
        receiveShadow
      />

      <BackWall />
      <GableWalls />
      <Sawtooth />
      <UpperDeck />
      <Roof />
      <Frame />
      <WallDressing />
    </Static>
  )
}
