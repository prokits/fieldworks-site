import { useMemo } from 'react'
import * as THREE from 'three'
import { Bx, Cy, G, M, MX, Static, type V3 } from './kit'
import { B } from './layout'
import { Strut } from './Building'
import { Crate, LoadedPallet } from './props'
import { Model, SKIN } from './models'

/*
 * Outside the walls: the Fieldworks site office (two stacked containers with an
 * outside stair) on the west apron, and the deployment truck backed onto the
 * east dock with the next robot still in its crate.
 */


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
  const skin = useMemo(() => ({ ...SKIN.container, mat14: body }), [body])
  return (
    <group position={position}>
      {/* the model runs along its z; turned to run along x */}
      <Model k="container" size={[CD, CH, CL]} skin={skin} rotationY={Math.PI / 2} />
      {/* lit windows on the long side */}
      {windows.map((x) => (
        <group key={x} position={[x, 1.45, CD / 2 + 0.02]}>
          <Bx s={[1.12, 0.86, 0.05]} m={M.graphite} />
          <mesh geometry={G.plane} material={M.glowWarm} position={[0, 0, 0.028]} scale={[1.0, 0.74, 1]} />
          <Bx s={[0.03, 0.74, 0.03]} p={[0, 0, 0.04]} m={M.graphite} cast={false} />
          <Bx s={[1.2, 0.05, 0.12]} p={[0, -0.46, 0.04]} m={trim} />
        </group>
      ))}
      {door !== undefined && (
        <group position={[door, 1.08, CD / 2 + 0.025]}>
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

/** Box truck backed onto the east dock, rear at x = 0, facing +X. */
function Truck({ position }: { position: V3 }) {
  return (
    <group position={position}>
      {/* the model faces its +z; turned to face +X */}
      <Model k="truck" size={[2.3, 2.95, 8.0]} skin={SKIN.truck} position={[4.0, 0, 0]} rotationY={Math.PI / 2} />
      {/* livery on the cargo box side facing the street */}
      <Bx s={[6.0, 0.12, 0.01]} p={[3.15, 1.18, 1.165]} m={M.signal} cast={false} />
      <mesh geometry={G.plane} material={MX.label} position={[3.1, 2.25, 1.168]} scale={[3.0, 0.375, 1]} />
    </group>
  )
}

export function Yard() {
  const mats = useMemo(
    () => ({
      slate: new THREE.MeshStandardMaterial({ color: '#7D8EA3', roughness: 0.62, metalness: 0.1 }),
      sand: new THREE.MeshStandardMaterial({ color: '#F2EEE6', roughness: 0.62, metalness: 0.1 }),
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
        {/* trees and a planter on the apron, like an architect's model */}
        {[
          [xo - 4.2, -2.7, 3.6],
          [xo - 3.1, -3.7, 3.0],
          [xo + 3.9, -3.9, 3.3],
        ].map(([x, z, h]) => (
          <Model key={x} k="tree" height={h} position={[x, 0, z]} />
        ))}
        <Model k="planter" size={[1.3, 0.55, 0.95]} position={[xo - 1.2, 0, 1.25]} />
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
          <Model key={x} k="cone" size={[0.38, 0.66, 0.38]} position={[x, 0, z]} />
        ))}
        <Truck position={[B.x1 + B.w + 0.35, 0, -1.0]} />
        <Crate position={[B.x1 + 4.2, 0, 1.55]} w={1.3} d={1.05} h={1.15} rotationY={-0.08} />
      </Static>
    </group>
  )
}
