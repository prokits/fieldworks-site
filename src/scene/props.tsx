import { useImperativeHandle, useMemo, useRef, type Ref } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Bx, Cy, G, M, MX, Static, TX, rand, type V3 } from './kit'
import { sim } from './sim'

/* ------------------------------ conveyor ------------------------------ */

export function Conveyor({
  length,
  width = 0.5,
  height = 0.78,
  position,
  rotationY = 0,
  speed = 1,
}: {
  length: number
  width?: number
  height?: number
  position: V3
  rotationY?: number
  speed?: number
}) {
  const tile = 0.5
  const mat = useMemo(() => {
    const t = TX.belt.clone()
    t.repeat.set(length / tile, 1)
    t.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.78 })
  }, [length])
  useFrame(() => {
    const t = mat.map!
    t.offset.x = -((sim.t * speed) / tile) % 1
  })
  const legs = Math.max(2, Math.round(length / 1.3) + 1)
  return (
    <Static>
      <group position={position} rotation={[0, rotationY, 0]}>
        <mesh geometry={G.box} material={mat} scale={[length, 0.02, width]} position={[0, height - 0.01, 0]} receiveShadow />
        <Bx s={[length, 0.1, width + 0.02]} p={[0, height - 0.07, 0]} m={M.graphite} />
        <Bx s={[length + 0.04, 0.05, 0.035]} p={[0, height + 0.02, width / 2 + 0.03]} m={M.aluminium} />
        <Bx s={[length + 0.04, 0.05, 0.035]} p={[0, height + 0.02, -width / 2 - 0.03]} m={M.aluminium} />
        <Cy rad={0.055} h={width + 0.02} axis="z" p={[length / 2, height - 0.06, 0]} m={M.steel} />
        <Cy rad={0.055} h={width + 0.02} axis="z" p={[-length / 2, height - 0.06, 0]} m={M.steel} />
        {Array.from({ length: legs }, (_, i) => {
          const x = -length / 2 + 0.15 + (i * (length - 0.3)) / (legs - 1)
          return (
            <group key={i} position={[x, 0, 0]}>
              <Bx s={[0.05, height - 0.12, 0.05]} p={[0, (height - 0.12) / 2, width / 2 - 0.04]} m={M.aluminium} />
              <Bx s={[0.05, height - 0.12, 0.05]} p={[0, (height - 0.12) / 2, -width / 2 + 0.04]} m={M.aluminium} />
              <Bx s={[0.04, 0.04, width - 0.06]} p={[0, 0.22, 0]} m={M.aluminium} />
              <Bx s={[0.09, 0.015, 0.09]} p={[0, 0.008, width / 2 - 0.04]} m={M.graphite} />
              <Bx s={[0.09, 0.015, 0.09]} p={[0, 0.008, -width / 2 + 0.04]} m={M.graphite} />
            </group>
          )
        })}
      </group>
    </Static>
  )
}

/* ------------------------------ pallet ------------------------------ */

export function Pallet({ position, rotationY = 0 }: { position: V3; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[-0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54].map((x) => (
        <Bx key={x} s={[0.12, 0.022, 1.0]} p={[x, 0.133, 0]} m={M.wood} />
      ))}
      {[-0.44, 0, 0.44].map((z) => (
        <Bx key={z} s={[1.2, 0.1, 0.1]} p={[0, 0.072, z]} m={M.woodDark} />
      ))}
      {[-0.54, 0, 0.54].map((x) => (
        <Bx key={x} s={[0.14, 0.022, 1.0]} p={[x, 0.011, 0]} m={M.wood} />
      ))}
    </group>
  )
}

/** Static, stretch-wrapped pallet load (staging area & racking). */
export function LoadedPallet({
  position,
  layers = 3,
  rotationY = 0,
  wrap = true,
}: {
  position: V3
  layers?: number
  rotationY?: number
  wrap?: boolean
}) {
  const h = layers * 0.26
  return (
    <Static>
      <group position={position} rotation={[0, rotationY, 0]}>
        <Pallet position={[0, 0, 0]} />
        {Array.from({ length: layers * 9 }, (_, i) => {
          const l = Math.floor(i / 9)
          const j = i % 9
          return (
            <mesh
              key={i}
              geometry={G.carton}
              material={M.cardboard}
              position={[((j % 3) - 1) * 0.4, 0.144 + 0.13 + l * 0.26, (Math.floor(j / 3) - 1) * 0.32]}
              castShadow
              receiveShadow
            />
          )
        })}
        {wrap && <Bx s={[1.23, h * 0.92, 0.99]} p={[0, 0.144 + h * 0.48, 0]} m={M.poly} cast={false} recv={false} />}
      </group>
    </Static>
  )
}

/* ------------------------------ stack light ------------------------------ */

export function StackLight({ position, mode }: { position: V3; mode: (t: number) => 'run' | 'wait' | 'fault' }) {
  const g = useMemo(() => M.glowGreen.clone(), [])
  const a = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#000', emissive: '#FFB020', emissiveIntensity: 0, toneMapped: false }),
    [],
  )
  const gm = useRef<THREE.Mesh>(null!)
  const am = useRef<THREE.Mesh>(null!)
  useFrame(() => {
    const s = mode(sim.t)
    const on = s === 'run'
    gm.current.material = on ? g : M.offGreen
    am.current.material = s === 'wait' ? a : M.offAmber
    a.emissiveIntensity = s === 'wait' ? (Math.sin(sim.t * 8) > 0 ? 3.2 : 0.6) : 0
  })
  return (
    <group position={position}>
      <Cy rad={0.018} h={0.25} p={[0, 0.125, 0]} m={M.graphite} lo />
      <Cy rad={0.045} h={0.07} p={[0, 0.29, 0]} m={M.offRed} />
      <mesh ref={am} geometry={G.cyl} material={M.offAmber} scale={[0.045, 0.07, 0.045]} position={[0, 0.362, 0]} />
      <mesh ref={gm} geometry={G.cyl} material={M.offGreen} scale={[0.045, 0.07, 0.045]} position={[0, 0.434, 0]} />
      <Cy rad={0.047} h={0.02} p={[0, 0.48, 0]} m={M.graphite} />
    </group>
  )
}

/* ------------------------------ guarding ------------------------------ */

/** Machine guarding along a polyline of [x, z] points. `gaps` = segment indices left open. */
export function Fence({ pts, h = 1.5, gaps = [] as number[] }: { pts: [number, number][]; h?: number; gaps?: number[] }) {
  const items = useMemo(() => {
    const out: { kind: 'post' | 'panel'; x: number; z: number; len?: number; rot?: number }[] = []
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i]
      const [x1, z1] = pts[i + 1]
      const len = Math.hypot(x1 - x0, z1 - z0)
      const n = Math.max(1, Math.round(len / 1.4))
      const rot = -Math.atan2(z1 - z0, x1 - x0)
      for (let k = 0; k <= n; k++) {
        const u = k / n
        out.push({ kind: 'post', x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u })
      }
      if (gaps.includes(i)) continue
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n
        out.push({ kind: 'panel', x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u, len: len / n - 0.07, rot })
      }
    }
    return out
  }, [pts, gaps])
  return (
    <Static>
      <group>
        {items.map((it, i) =>
          it.kind === 'post' ? (
            <group key={i}>
              <Bx s={[0.055, h, 0.055]} p={[it.x, h / 2, it.z]} m={M.graphite} />
              <Bx s={[0.12, 0.012, 0.12]} p={[it.x, 0.006, it.z]} m={M.graphite} />
            </group>
          ) : (
            <group key={i} position={[it.x, 0, it.z]} rotation={[0, it.rot!, 0]}>
              <mesh geometry={G.box} material={M.poly} scale={[it.len!, h - 0.26, 0.01]} position={[0, h / 2 + 0.06, 0]} />
              <Bx s={[it.len!, 0.035, 0.03]} p={[0, h - 0.04, 0]} m={M.graphite} />
              <Bx s={[it.len!, 0.035, 0.03]} p={[0, 0.2, 0]} m={M.graphite} />
              <Bx s={[it.len!, 0.012, 0.012]} p={[0, h - 0.075, 0.018]} m={M.hazard} cast={false} />
            </group>
          ),
        )}
      </group>
    </Static>
  )
}

/* ------------------------------ furniture ------------------------------ */

export function Table({ position, w = 0.8, d = 0.8, h = 0.78 }: { position: V3; w?: number; d?: number; h?: number }) {
  return (
    <group position={position}>
      <Bx s={[w, 0.04, d]} p={[0, h - 0.02, 0]} m={M.aluminium} />
      <Bx s={[w - 0.04, 0.03, d - 0.04]} p={[0, 0.18, 0]} m={M.graphite} />
      {[
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ].map(([sx, sz], i) => (
        <Bx key={i} s={[0.04, h - 0.04, 0.04]} p={[sx * (w / 2 - 0.04), (h - 0.04) / 2, sz * (d / 2 - 0.04)]} m={M.graphite} />
      ))}
    </group>
  )
}

export function Hmi({ position, rotationY = 0 }: { position: V3; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Bx s={[0.3, 0.02, 0.3]} p={[0, 0.01, 0]} m={M.graphite} />
      <Cy rad={0.03} h={1.15} p={[0, 0.58, 0]} m={M.graphite} lo />
      <group position={[0, 1.28, 0]} rotation={[-0.35, 0, 0]}>
        <Bx s={[0.46, 0.32, 0.06]} p={[0, 0, 0]} m={M.graphite} />
        <mesh geometry={G.plane} material={MX.screen} scale={[0.4, 0.26, 1]} position={[0, 0, 0.031]} />
      </group>
    </group>
  )
}

export function Tote({
  position,
  m = M.tote,
  w = 0.6,
  d = 0.4,
  h = 0.3,
  rotationY = 0,
}: {
  position: V3
  m?: THREE.Material
  w?: number
  d?: number
  h?: number
  rotationY?: number
}) {
  const t = 0.025
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Bx s={[w, t, d]} p={[0, t / 2, 0]} m={m} />
      <Bx s={[w, h, t]} p={[0, h / 2, d / 2 - t / 2]} m={m} />
      <Bx s={[w, h, t]} p={[0, h / 2, -d / 2 + t / 2]} m={m} />
      <Bx s={[t, h, d]} p={[w / 2 - t / 2, h / 2, 0]} m={m} />
      <Bx s={[t, h, d]} p={[-w / 2 + t / 2, h / 2, 0]} m={m} />
      <Bx s={[w * 0.9, 0.04, d * 0.86]} p={[0, h * 0.35, 0]} m={M.graphiteMatte} cast={false} />
    </group>
  )
}

/** Slatted shipping crate; `open` leaves the lid off and the front slats down. */
export function Crate({
  position,
  w = 1.2,
  d = 1.0,
  h = 0.95,
  rotationY = 0,
  open = false,
}: {
  position: V3
  w?: number
  d?: number
  h?: number
  rotationY?: number
  open?: boolean
}) {
  const s = 0.07
  const slats = [0.18, 0.5, 0.82].map((u) => u * h)
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Bx s={[w, 0.1, d]} p={[0, 0.05, 0]} m={M.woodDark} />
      {[
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ].map(([sx, sz], i) => (
        <Bx key={i} s={[s, h, s]} p={[sx * (w / 2 - s / 2), h / 2, sz * (d / 2 - s / 2)]} m={M.woodDark} />
      ))}
      {slats.map((y) => (
        <group key={y}>
          {!open && <Bx s={[w, 0.1, 0.02]} p={[0, y, d / 2]} m={M.wood} />}
          <Bx s={[w, 0.1, 0.02]} p={[0, y, -d / 2]} m={M.wood} />
          <Bx s={[0.02, 0.1, d]} p={[w / 2, y, 0]} m={M.wood} />
          <Bx s={[0.02, 0.1, d]} p={[-w / 2, y, 0]} m={M.wood} />
        </group>
      ))}
      {!open && <Bx s={[w, 0.03, d]} p={[0, h, 0]} m={M.wood} />}
      {!open && <Bx s={[w * 0.32, 0.16, 0.005]} p={[w * 0.22, h * 0.66, d / 2 + 0.012]} m={M.signal} cast={false} />}
    </group>
  )
}

/* ------------------------------ people ------------------------------ */

export interface PersonHandle {
  root: THREE.Group
  legL: THREE.Group
  legR: THREE.Group
  armL: THREE.Group
  armR: THREE.Group
}

export function Person({
  position,
  rotationY = 0,
  skin = 0,
  hat = 'white',
  tablet = false,
  ref,
}: {
  position: V3
  rotationY?: number
  skin?: number
  hat?: 'white' | 'hazard'
  tablet?: boolean
  ref?: Ref<PersonHandle>
}) {
  const root = useRef<THREE.Group>(null!)
  const legL = useRef<THREE.Group>(null!)
  const legR = useRef<THREE.Group>(null!)
  const armL = useRef<THREE.Group>(null!)
  const armR = useRef<THREE.Group>(null!)
  useImperativeHandle(
    ref,
    () => ({ root: root.current, legL: legL.current, legR: legR.current, armL: armL.current, armR: armR.current }),
    [],
  )
  const skinM = M.skin[skin % M.skin.length]
  const hatM = hat === 'white' ? M.helmet : M.helmetHazard
  return (
    <group ref={root} position={position} rotation={[0, rotationY, 0]}>
      {/* legs (pivot at hip) */}
      {[
        [legL, -0.085],
        [legR, 0.085],
      ].map(([r, x]) => (
        <group key={x as number} ref={r as Ref<THREE.Group>} position={[x as number, 0.88, 0]}>
          <mesh geometry={PG.leg} material={M.pants} position={[0, -0.42, 0]} castShadow />
          <mesh geometry={PG.boot} material={M.graphiteMatte} position={[0, -0.835, 0.035]} castShadow />
        </group>
      ))}
      <mesh geometry={PG.pelvis} material={M.pants} position={[0, 0.92, 0]} castShadow />
      {/* torso: shirt under a hi-vis vest with reflective bands */}
      <mesh geometry={PG.torso} material={M.sleeve} position={[0, 1.2, -0.004]} castShadow />
      <mesh geometry={PG.vest} material={M.vest} position={[0, 1.18, 0]} castShadow />
      <Bx s={[0.368, 0.03, 0.232]} p={[0, 1.08, 0]} m={M.reflective} cast={false} />
      <Bx s={[0.368, 0.03, 0.232]} p={[0, 1.22, 0]} m={M.reflective} cast={false} />
      {/* arms (pivot at shoulder) */}
      {[
        [armL, -0.215, 0.07],
        [armR, 0.215, -0.07],
      ].map(([r, x, rz]) => (
        <group
          key={x as number}
          ref={r as Ref<THREE.Group>}
          position={[x as number, 1.39, 0]}
          rotation={[tablet ? -0.9 : 0, 0, rz as number]}
        >
          <mesh geometry={PG.arm} material={M.sleeve} position={[0, -0.27, 0]} castShadow />
          <mesh geometry={PG.hand} material={skinM} position={[0, -0.56, 0]} />
        </group>
      ))}
      {tablet && <Bx s={[0.26, 0.012, 0.18]} p={[0, 1.08, 0.36]} r={[0.5, 0, 0]} m={M.graphite} />}
      {/* neck, head, hard hat */}
      <Cy rad={0.045} h={0.08} p={[0, 1.49, 0]} m={skinM} lo />
      <mesh geometry={PG.head} material={skinM} position={[0, 1.6, 0.005]} castShadow />
      <mesh geometry={G.hemi} material={hatM} scale={[0.112, 0.1, 0.122]} position={[0, 1.64, 0]} castShadow />
      <mesh geometry={PG.brim} material={hatM} position={[0, 1.645, 0.02]} />
    </group>
  )
}

/** person parts: real proportions instead of squashed unit capsules */
const PG = {
  leg: new THREE.CapsuleGeometry(0.066, 0.7, 4, 12),
  boot: new RoundedBoxGeometry(0.11, 0.08, 0.24, 2, 0.03),
  pelvis: new RoundedBoxGeometry(0.33, 0.16, 0.2, 2, 0.07),
  torso: new RoundedBoxGeometry(0.35, 0.48, 0.2, 3, 0.09),
  vest: new RoundedBoxGeometry(0.36, 0.4, 0.226, 3, 0.09),
  arm: new THREE.CapsuleGeometry(0.046, 0.46, 4, 10),
  hand: new THREE.SphereGeometry(0.042, 12, 10),
  head: new THREE.SphereGeometry(0.098, 20, 14),
  brim: new THREE.CylinderGeometry(0.125, 0.125, 0.012, 24),
}

/* ------------------------------ AMR ------------------------------ */

const amrBody = new RoundedBoxGeometry(0.92, 0.26, 0.66, 3, 0.08)

export function AmrModel({ load = 'tote', ref }: { load?: 'tote' | 'boxes' | 'none'; ref?: Ref<THREE.Group> }) {
  const lidar = useRef<THREE.Mesh>(null!)
  useFrame(() => {
    if (lidar.current) lidar.current.rotation.y = sim.t * 6
  })
  return (
    <group ref={ref}>
      <mesh geometry={amrBody} material={M.paint} position={[0, 0.17, 0]} castShadow receiveShadow />
      <Bx s={[0.94, 0.06, 0.68]} p={[0, 0.06, 0]} m={M.graphite} />
      <Bx s={[0.78, 0.02, 0.54]} p={[0, 0.31, 0]} m={M.graphite} />
      <Bx s={[0.012, 0.03, 0.5]} p={[0.465, 0.2, 0]} m={M.glowSignal} cast={false} />
      <Bx s={[0.6, 0.02, 0.012]} p={[0, 0.2, 0.334]} m={M.glowSignal} cast={false} />
      <Bx s={[0.6, 0.02, 0.012]} p={[0, 0.2, -0.334]} m={M.glowSignal} cast={false} />
      <mesh ref={lidar} geometry={G.cyl} material={M.graphite} scale={[0.055, 0.06, 0.055]} position={[0.36, 0.35, 0]} castShadow />
      {load === 'tote' && <Tote position={[0, 0.32, 0]} m={M.toteSignal} w={0.6} d={0.42} h={0.26} />}
      {load === 'boxes' && (
        <group position={[0, 0.32, 0]}>
          <mesh geometry={G.carton} material={M.cardboard} position={[-0.2, 0.13, 0]} castShadow />
          <mesh geometry={G.carton} material={M.cardboard} position={[0.2, 0.13, 0]} castShadow />
          <mesh geometry={G.carton} material={M.cardboard} position={[0, 0.39, 0]} castShadow />
        </group>
      )}
    </group>
  )
}

/* ------------------------------ racking ------------------------------ */

export function Rack({
  position,
  bays = 4,
  levels = 3,
  bayW = 1.5,
  depth = 1.0,
  levelH = 0.95,
  rotationY = 0,
  seed = 3,
}: {
  position: V3
  bays?: number
  levels?: number
  bayW?: number
  depth?: number
  levelH?: number
  rotationY?: number
  seed?: number
}) {
  const H = levels * levelH + 0.25
  const contents = useMemo(() => {
    const r = rand(seed)
    const out: { x: number; y: number; z: number; kind: number }[] = []
    for (let b = 0; b < bays; b++)
      for (let l = 0; l < levels; l++)
        for (let s = 0; s < 3; s++) {
          const v = r()
          if (v < 0.18) continue
          out.push({
            x: -((bays * bayW) / 2) + b * bayW + 0.28 + s * 0.47,
            y: 0.12 + l * levelH + 0.05,
            z: (r() - 0.5) * 0.12,
            kind: v < 0.62 ? 0 : 1,
          })
        }
    return out
  }, [bays, levels, bayW, levelH, seed])
  const W = bays * bayW
  return (
    <Static>
      <group position={position} rotation={[0, rotationY, 0]}>
        {Array.from({ length: bays + 1 }, (_, i) => {
          const x = -W / 2 + i * bayW
          return (
            <group key={i}>
              <Bx s={[0.07, H, 0.07]} p={[x, H / 2, depth / 2]} m={M.graphite} />
              <Bx s={[0.07, H, 0.07]} p={[x, H / 2, -depth / 2]} m={M.graphite} />
              <Bx s={[0.035, 0.035, depth]} p={[x, 0.4, 0]} m={M.graphite} />
              <Bx s={[0.035, 0.035, depth]} p={[x, H - 0.3, 0]} m={M.graphite} />
            </group>
          )
        })}
        {Array.from({ length: levels }, (_, l) => {
          const y = 0.12 + l * levelH
          return (
            <group key={l}>
              <Bx s={[W, 0.09, 0.05]} p={[0, y, depth / 2]} m={M.signal} />
              <Bx s={[W, 0.09, 0.05]} p={[0, y, -depth / 2]} m={M.signal} />
              <Bx s={[W, 0.02, depth]} p={[0, y + 0.045, 0]} m={M.steelDark} />
            </group>
          )
        })}
        {contents.map((c, i) =>
          c.kind === 0 ? (
            <mesh
              key={i}
              geometry={G.carton}
              material={M.cardboard}
              position={[c.x, c.y + 0.13 + 0.03, c.z]}
              rotation={[0, Math.PI / 2, 0]}
              castShadow
              receiveShadow
            />
          ) : (
            <Tote key={i} position={[c.x, c.y + 0.03, c.z]} w={0.42} d={0.6} h={0.24} m={M.tote} />
          ),
        )}
      </group>
    </Static>
  )
}
