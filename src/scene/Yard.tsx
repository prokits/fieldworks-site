import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Bx, Cy, G, M, MX, Static, TX, type V3 } from './kit'
import { B } from './layout'
import { Strut } from './Building'
import { Crate, LoadedPallet, Person } from './props'

/*
 * Outside the walls: the Fieldworks site office (two stacked containers with an
 * outside stair) on the west apron, and the deployment truck backed onto the
 * east dock with the next robot still in its crate.
 */

const ribs = (color: string, len: number) => {
  const t = TX.cladding.clone()
  t.repeat.set(len / 0.28, 1)
  t.needsUpdate = true
  return new THREE.MeshStandardMaterial({ map: t, color, roughness: 0.62, metalness: 0.1 })
}

const CL = 6.06
const CH = 2.59
const CD = 2.44

function Container({
  position,
  body,
  trim,
  door,
  windows,
}: {
  position: V3
  body: THREE.Material
  trim: THREE.Material
  door?: number
  windows: number[]
}) {
  return (
    <group position={position}>
      <mesh geometry={G.box} material={body} scale={[CL - 0.1, CH - 0.16, CD - 0.06]} position={[0, CH / 2, 0]} castShadow receiveShadow />
      {/* corner posts + rails */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <Bx key={`${sx}${sz}`} s={[0.16, CH, 0.16]} p={[(sx * (CL - 0.16)) / 2, CH / 2, (sz * (CD - 0.16)) / 2]} m={trim} />
        )),
      )}
      {[0.06, CH - 0.06].map((y) => (
        <group key={y}>
          <Bx s={[CL, 0.12, 0.12]} p={[0, y, CD / 2 - 0.06]} m={trim} />
          <Bx s={[CL, 0.12, 0.12]} p={[0, y, -CD / 2 + 0.06]} m={trim} />
        </group>
      ))}
      {/* lit windows on the long side */}
      {windows.map((x) => (
        <group key={x} position={[x, 1.45, CD / 2 + 0.005]}>
          <Bx s={[1.12, 0.86, 0.05]} m={M.graphite} />
          <mesh geometry={G.plane} material={M.glowWarm} position={[0, 0, 0.028]} scale={[1.0, 0.74, 1]} />
          <Bx s={[0.03, 0.74, 0.03]} p={[0, 0, 0.04]} m={M.graphite} cast={false} />
          <Bx s={[1.2, 0.05, 0.12]} p={[0, -0.46, 0.04]} m={trim} />
        </group>
      ))}
      {door !== undefined && (
        <group position={[door, 1.08, CD / 2 + 0.01]}>
          <Bx s={[0.96, 2.06, 0.06]} m={M.graphite} />
          <Bx s={[0.86, 1.98, 0.04]} p={[0, -0.02, 0.02]} m={M.signal} />
          <Bx s={[0.04, 0.16, 0.05]} p={[0.32, 0, 0.05]} m={M.steel} />
        </group>
      )}
      {/* split AC unit on the end wall */}
      <Bx s={[0.3, 0.55, 0.8]} p={[-CL / 2 - 0.15, 1.6, 0]} m={M.paint} />
    </group>
  )
}

/** steel stair climbing towards -X, with a landing at the top */
function Stair({
  x0,
  rise,
  run,
  z,
  w = 0.95,
  landing = 1.7,
}: {
  x0: number
  rise: number
  run: number
  z: number
  w?: number
  landing?: number
}) {
  const n = Math.round(rise / 0.18)
  const x1 = x0 - run
  const rail = 0.95
  return (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <Bx
          key={i}
          s={[run / n + 0.02, 0.035, w - 0.06]}
          p={[x0 - (i + 0.5) * (run / n), (rise * (i + 1)) / n - 0.02, z]}
          m={M.steelDark}
        />
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Strut a={[x0, 0]} b={[x1, rise]} z={z + (s * w) / 2} t={0.2} d={0.04} />
          <Strut a={[x0, rail]} b={[x1, rise + rail]} z={z + (s * w) / 2} t={0.04} d={0.04} />
          {[0.15, 0.5, 0.85].map((u) => (
            <Bx key={u} s={[0.035, rail, 0.035]} p={[x0 - u * run, rise * u + rail / 2, z + (s * w) / 2]} m={M.graphite} />
          ))}
        </group>
      ))}
      {/* landing */}
      <Bx s={[landing, 0.08, w + 0.2]} p={[x1 - landing / 2, rise - 0.04, z]} m={M.steelDark} />
      <Bx s={[landing, 0.04, 0.04]} p={[x1 - landing / 2, rise + rail, z + w / 2 + 0.08]} m={M.graphite} />
      <Bx s={[0.04, rail, 0.04]} p={[x1 - landing, rise + rail / 2, z + w / 2 + 0.08]} m={M.graphite} />
      <Bx s={[0.04, rail, 0.04]} p={[x1 - landing / 2, rise + rail / 2, z + w / 2 + 0.08]} m={M.graphite} />
      {[x1 - 0.1, x1 - landing + 0.1].map((x) => (
        <Bx key={x} s={[0.09, rise, 0.09]} p={[x, rise / 2, z + w / 2]} m={M.graphite} />
      ))}
    </group>
  )
}

const cabGeo = new RoundedBoxGeometry(2.05, 2.45, 2.42, 3, 0.2)

/** Box truck backed onto the east dock. Faces +X. */
function Truck({ position }: { position: V3 }) {
  const wheels: [number, number][] = [
    [1.35, 1],
    [2.4, 1],
    [6.95, 1],
  ]
  return (
    <group position={position}>
      {/* chassis */}
      <Bx s={[7.4, 0.32, 1.7]} p={[3.75, 0.86, 0]} m={M.graphite} />
      {/* box body */}
      <Bx s={[5.8, 2.85, 2.5]} p={[2.9, 2.6, 0]} m={M.paint} />
      <Bx s={[5.82, 0.14, 2.52]} p={[2.9, 1.24, 0]} m={M.graphite} />
      <Bx s={[5.8, 0.16, 0.01]} p={[2.9, 1.52, 1.256]} m={M.signal} cast={false} />
      <mesh geometry={G.plane} material={MX.label} position={[3.0, 3.25, 1.257]} scale={[3.4, 0.425, 1]} />
      <Bx s={[0.08, 2.85, 2.52]} p={[5.82, 2.6, 0]} m={M.paintShade} />
      {/* cab */}
      <mesh geometry={cabGeo} material={M.paint} position={[6.95, 2.05, 0]} castShadow receiveShadow />
      <Bx s={[0.06, 0.95, 2.1]} p={[7.97, 2.6, 0]} r={[0, 0, 0.12]} m={M.darkGlass} />
      <Bx s={[0.9, 0.72, 0.03]} p={[7.15, 2.65, 1.215]} m={M.darkGlass} />
      <Bx s={[0.02, 1.6, 0.02]} p={[6.55, 1.95, 1.222]} m={M.graphite} cast={false} />
      <Bx s={[0.12, 0.45, 0.06]} p={[7.6, 2.75, 1.32]} m={M.graphite} />
      <Bx s={[0.18, 0.5, 2.46]} p={[8.0, 0.98, 0]} m={M.graphite} />
      <Bx s={[0.04, 0.14, 0.4]} p={[8.0, 1.45, 0.86]} m={M.glowWhite} cast={false} />
      <Bx s={[0.04, 0.14, 0.4]} p={[8.0, 1.45, -0.86]} m={M.glowWhite} cast={false} />
      <Bx s={[0.08, 0.38, 2.3]} p={[7.98, 1.65, 0]} m={M.graphite} />
      {/* wheels */}
      {wheels.map(([x]) =>
        [-1, 1].map((s) => (
          <group key={`${x}${s}`} position={[x, 0.48, s * 1.02]}>
            <Cy rad={0.48} h={0.32} axis="z" m={M.rubber} />
            <Cy rad={0.26} h={0.34} axis="z" m={M.steel} />
          </group>
        )),
      )}
      {[1.87, 6.95].map((x) => (
        <Bx key={x} s={[x < 3 ? 2.2 : 1.15, 0.08, 2.5]} p={[x, 1.05, 0]} m={M.graphite} />
      ))}
    </group>
  )
}

export function Yard() {
  const mats = useMemo(
    () => ({
      slate: ribs('#7D8EA3', CL),
      sand: ribs('#F2EEE6', CL),
      slateTrim: new THREE.MeshStandardMaterial({ color: '#46546A', roughness: 0.6 }),
      sandTrim: new THREE.MeshStandardMaterial({ color: '#CFC9BE', roughness: 0.6 }),
    }),
    [],
  )
  const xo = B.x0 - 4.6
  return (
    <group>
      <Static>
        {/* site office */}
        <Container position={[xo, 0, -0.9]} body={mats.slate} trim={mats.slateTrim} windows={[-1.6, 0.2, 1.9]} door={-2.55} />
        <Container position={[xo - 0.4, CH, -0.9]} body={mats.sand} trim={mats.sandTrim} windows={[0.6, 2.05]} door={-1.0} />
        <Stair x0={xo + CL / 2 + 0.25} rise={CH} run={3.6} z={-0.9 + CD / 2 + 0.55} landing={2.6} />
        {/* pallets of kit waiting to go in */}
        <LoadedPallet position={[B.x0 - 0.9, 0, 2.5]} layers={2} />
        <Crate position={[xo - 3.9, 0, 1.3]} rotationY={0.18} />

        {/* dock: bollards, cones */}
        {[1.0, -3.4].map((z) => (
          <group key={z} position={[B.x1 + 0.75, 0, z]}>
            <Cy rad={0.11} h={1.0} p={[0, 0.5, 0]} m={M.hazard} />
            <Cy rad={0.115} h={0.08} p={[0, 0.7, 0]} m={M.graphite} />
          </group>
        ))}
        {[
          [B.x1 + 3.4, 1.9],
          [B.x1 + 6.6, 2.2],
          [B.x1 + 8.9, 1.6],
        ].map(([x, z]) => (
          <group key={x} position={[x, 0, z]}>
            <Bx s={[0.38, 0.03, 0.38]} p={[0, 0.015, 0]} m={M.graphite} />
            <mesh geometry={G.cone} material={M.cone} scale={[0.15, 0.62, 0.15]} position={[0, 0.34, 0]} castShadow />
            <Cy rad={0.105} h={0.07} p={[0, 0.36, 0]} m={M.reflective} />
          </group>
        ))}
        <Truck position={[B.x1 + B.w + 0.35, 0, -1.0]} />
        <Crate position={[B.x1 + 4.2, 0, 1.55]} w={1.3} d={1.05} h={1.15} rotationY={-0.08} />
        {/* people */}
        <Person position={[xo - 2.0, CH + 0.04, -0.9 + CD / 2 + 0.55]} rotationY={0.3} skin={1} />
        <Person position={[xo + 2.2, 0, 1.75]} rotationY={-0.4} skin={3} hat="hazard" />
        <Person position={[B.x1 + 5.6, 0, 1.75]} rotationY={-0.25} skin={0} tablet />
        <Person position={[B.x1 + 2.8, 0, 1.2]} rotationY={0.9} skin={2} hat="hazard" />
      </Static>
    </group>
  )
}
