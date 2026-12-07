import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Bx, Cy, FloorQuad, FloorRect, G, M, MX, Static, floorNumber, type V3 } from '../kit'
import { IndustrialArm, IRB2600, type ArmHandle } from '../RobotArm'
import { LIVERY } from '../livery'
import { Fence, Person, StackLight, Table, Tote } from '../props'
import { newPose, samplePath, smooth01, up, type Waypoint } from '../kinematics'
import { TEND, sim } from '../sim'

/*
 * Cell 02 — CNC machine tending.
 * An ABB IRB 2600 pulls raw billets from the right table, loads the vise through the
 * sliding door, waits out the cut, then unloads the finished part to the left.
 */

const BASE: V3 = [0, 0, -0.1]
const T = TEND.T
const VISE_Z = -1.42
const V: V3 = [0, 0.985, VISE_Z]
const VH: V3 = [0, 1.2, VISE_Z]
const S: V3 = [0, 1.3, -0.85]
const RAW_C: V3 = [1.1, 0, 0.15]
const FIN_C: V3 = [-1.1, 0, 0.15]
const PART_Y = 0.78 + 0.065
const POOL = 24
const HOV = 0.3
const PITCH = 0.17

const rawSlot = (i: number): V3 => [RAW_C[0] + ((i % 3) - 1) * PITCH, PART_Y, RAW_C[2] + (Math.floor(i / 3) - 1) * PITCH]
const finSlot = (i: number): V3 => [FIN_C[0] + ((i % 3) - 1) * PITCH, PART_Y, FIN_C[2] + (Math.floor(i / 3) - 1) * PITCH]

function program(n: number): Waypoint[] {
  const i = ((n % 9) + 9) % 9
  const r = rawSlot(i)
  const f = finSlot(i)
  const fp = finSlot((i + 8) % 9)
  return [
    { t: 0, p: up(fp, HOV), grip: 0 },
    { t: 1.0, p: up(r, HOV), grip: 0, arc: true },
    { t: 1.35, p: r, grip: 0 },
    { t: 1.55, p: r, grip: 1 },
    { t: 1.9, p: up(r, HOV), grip: 1 },
    { t: 3.0, p: S, grip: 1, arc: true },
    { t: 3.6, p: VH, grip: 1 },
    { t: 3.9, p: V, grip: 1 },
    { t: 4.1, p: V, grip: 0 },
    { t: 4.4, p: VH, grip: 0 },
    { t: 4.95, p: S, grip: 0 },
    { t: 7.2, p: [S[0] + 0.12, S[1] + 0.06, S[2] + 0.15], grip: 0 },
    { t: 9.6, p: S, grip: 0 },
    { t: 10.2, p: VH, grip: 0 },
    { t: 10.5, p: V, grip: 0 },
    { t: 10.7, p: V, grip: 1 },
    { t: 11.0, p: VH, grip: 1 },
    { t: 11.55, p: S, grip: 1 },
    { t: 12.65, p: up(f, HOV), grip: 1, arc: true },
    { t: 13.0, p: f, grip: 1 },
    { t: 13.2, p: f, grip: 0 },
    { t: 13.55, p: up(f, HOV), grip: 0 },
    { t: T, p: up(f, HOV), grip: 0 },
  ]
}

const doorOpen = (tau: number) => smooth01(2.4, 3.0, tau) - smooth01(5.0, 5.6, tau) + smooth01(9.0, 9.6, tau) - smooth01(11.6, 12.2, tau)

const rawMat = new THREE.MeshStandardMaterial({ color: '#8C9196', roughness: 0.55, metalness: 0.65 })
const finMat = new THREE.MeshStandardMaterial({ color: '#E4E7EA', roughness: 0.16, metalness: 0.92 })

export function MachineTending({ position }: { position: V3 }) {
  const arm = useRef<ArmHandle>(null)
  const pose = useMemo(newPose, [])
  const cache = useRef<{ n: number; w: Waypoint[] }>({ n: -1, w: [] })
  const parts = useRef<(THREE.Mesh | null)[]>([])
  const door = useRef<THREE.Group>(null!)
  const spindle = useRef<THREE.Group>(null!)
  const tool = useRef<THREE.Mesh>(null!)
  const glowMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#000', emissive: '#FFF1DA', emissiveIntensity: 0.6, toneMapped: false }),
    [],
  )
  const num = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: floorNumber('02'),
        transparent: true,
        roughness: 0.7,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    [],
  )

  useFrame(() => {
    const t = sim.t
    const k = Math.floor(t / T)
    const tau = t - k * T
    if (cache.current.n !== k) cache.current = { n: k, w: program(k) }
    samplePath(cache.current.w, tau, BASE, pose)
    arm.current?.apply(pose.x, pose.y, pose.z, 0, pose.grip)

    door.current.position.x = doorOpen(tau) * 1.12
    const sp = smooth01(5.7, 6.2, tau) - smooth01(8.6, 9.0, tau)
    const plunge = smooth01(6.2, 6.4, tau) - smooth01(8.3, 8.5, tau)
    spindle.current.position.z = -2.35 + sp * (2.35 + VISE_Z)
    spindle.current.position.y = -plunge * 0.06
    tool.current.rotation.y += sp > 0.5 ? 0.9 : 0.02
    glowMat.emissiveIntensity = 0.5 + 2.2 * sp

    for (const p of parts.current) if (p) p.visible = false
    for (let n = Math.max(0, k - 10); n <= k + 9; n++) {
      const mesh = parts.current[n % POOL]
      if (!mesh) continue
      const start = n * T
      const i = n % 9
      const b = Math.floor(n / 9)
      const batchStart = 9 * b * T
      const nextBatch = 9 * (b + 1) * T
      let scale = 1
      if (t < start + 1.5) {
        const appear = batchStart - 1.2 + i * 0.08
        if (t < appear) continue
        scale = smooth01(appear, appear + 0.35, t)
        mesh.position.set(...rawSlot(i))
        mesh.material = rawMat
      } else if (t < start + 4.0) {
        mesh.position.set(pose.x, pose.y, pose.z)
        mesh.material = rawMat
      } else if (t < start + 10.6) {
        mesh.position.set(...V)
        mesh.material = t < start + 7.4 ? rawMat : finMat
      } else if (t < start + TEND.RELEASE_FIN) {
        mesh.position.set(pose.x, pose.y, pose.z)
        mesh.material = finMat
      } else {
        const gone = nextBatch + 3 + i * 0.06
        if (t > gone) continue
        scale = 1 - smooth01(gone - 0.35, gone, t)
        mesh.position.set(...finSlot(i))
        mesh.material = finMat
      }
      mesh.scale.setScalar(Math.max(0.001, scale))
      mesh.visible = true
    }
  })

  const fence: [number, number][] = [
    [-1.3, -1.1],
    [-2.3, -1.1],
    [-2.3, 1.75],
    [2.3, 1.75],
    [2.3, -1.1],
    [1.3, -1.1],
  ]

  return (
    <group position={position}>
      <IndustrialArm ref={arm} model={IRB2600} tool="fingers" position={BASE} livery={LIVERY.medium} />
      <Static>
        <Table position={[RAW_C[0], 0, RAW_C[2]]} w={0.66} d={0.66} />
        <Table position={[FIN_C[0], 0, FIN_C[2]]} w={0.66} d={0.66} />
        <Bx s={[0.58, 0.012, 0.58]} p={[RAW_C[0], 0.786, RAW_C[2]]} m={M.graphite} />
        <Bx s={[0.58, 0.012, 0.58]} p={[FIN_C[0], 0.786, FIN_C[2]]} m={M.paintShade} />
        <FloorRect x0={-2.55} z0={-1.0} x1={2.55} z1={2.0} />
        <FloorQuad x={0} z={1.3} w={0.75} d={0.75} m={num} y={0.005} />
        <FloorQuad x={1.8} z={-0.75} w={0.9} d={0.45} m={MX.hatch} />
      </Static>

      {Array.from({ length: POOL }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => void (parts.current[i] = m)}
          geometry={G.billet}
          material={rawMat}
          visible={false}
          castShadow
          receiveShadow
        />
      ))}

      <Vmc door={door} spindle={spindle} tool={tool} glow={glowMat} />
      <StackLight position={[0.95, 2.15, -1.75]} mode={(tt) => (doorOpen(tt % T) > 0.05 ? 'wait' : 'run')} />
      <Static>
        <Person position={[1.9, 0, -1.55]} rotationY={-Math.PI / 2} skin={1} hat="hazard" />
      </Static>
      <Fence pts={fence} />
    </group>
  )
}

/** Vertical machining center: hollow enclosure, sliding door, travelling spindle. */
function Vmc({
  door,
  spindle,
  tool,
  glow,
}: {
  door: RefObject<THREE.Group>
  spindle: RefObject<THREE.Group>
  tool: RefObject<THREE.Mesh>
  glow: THREE.Material
}) {
  const zf = -1.13
  return (
    <group>
      {/* shell */}
      <Bx s={[2.6, 0.12, 1.7]} p={[0, 0.06, -1.95]} m={M.graphite} />
      <Bx s={[0.06, 2.03, 1.7]} p={[-1.27, 1.135, -1.95]} m={M.paint} />
      <Bx s={[0.06, 2.03, 1.7]} p={[1.27, 1.135, -1.95]} m={M.paint} />
      <Bx s={[2.6, 2.03, 0.06]} p={[0, 1.135, -2.77]} m={M.paint} />
      <Bx s={[2.62, 0.14, 1.72]} p={[0, 2.12, -1.95]} m={M.paint} />
      <Bx s={[2.6, 0.6, 0.06]} p={[0, 0.42, zf]} m={M.paint} />
      <Bx s={[2.6, 0.25, 0.06]} p={[0, 1.905, zf]} m={M.paint} />
      <Bx s={[0.75, 1.06, 0.06]} p={[-0.925, 1.25, zf]} m={M.paint} />
      <Bx s={[0.75, 1.06, 0.06]} p={[0.925, 1.25, zf]} m={M.paint} />
      <Bx s={[2.6, 0.035, 0.02]} p={[0, 2.0, zf + 0.035]} m={M.signal} cast={false} />
      <mesh geometry={G.plane} material={MX.label} position={[-0.75, 1.9, zf + 0.032]} scale={[0.72, 0.09, 1]} />
      {/* interior liners */}
      <Bx s={[2.46, 1.08, 0.02]} p={[0, 1.25, -2.72]} m={M.interior} />
      <Bx s={[0.02, 1.08, 1.56]} p={[-1.22, 1.25, -1.95]} m={M.interior} />
      <Bx s={[0.02, 1.08, 1.56]} p={[1.22, 1.25, -1.95]} m={M.interior} />
      <Bx s={[2.46, 0.02, 1.56]} p={[0, 1.79, -1.95]} m={M.interior} />
      <Bx s={[2.46, 0.04, 1.56]} p={[0, 0.72, -1.95]} m={M.interior} />
      <mesh geometry={G.box} material={glow} scale={[1.6, 0.02, 0.06]} position={[0, 1.77, -1.25]} />
      {/* machine table + vise */}
      <Bx s={[1.5, 0.1, 0.7]} p={[0, 0.79, VISE_Z - 0.2]} m={M.steelDark} />
      <Bx s={[0.34, 0.08, 0.18]} p={[0, 0.88, VISE_Z]} m={M.steel} />
      <Bx s={[0.04, 0.06, 0.18]} p={[-0.1, 0.95, VISE_Z]} m={M.graphite} />
      <Bx s={[0.04, 0.06, 0.18]} p={[0.1, 0.95, VISE_Z]} m={M.graphite} />
      {/* spindle head */}
      <group ref={spindle} position={[0, 0, -2.35]}>
        <Bx s={[0.36, 0.32, 0.42]} p={[0, 1.6, 0]} m={M.graphite} />
        <Cy rad={0.075} h={0.16} p={[0, 1.36, 0]} m={M.steel} />
        <mesh ref={tool} geometry={G.cyl12} material={M.steel} scale={[0.02, 0.16, 0.02]} position={[0, 1.2, 0]} castShadow />
      </group>
      {/* sliding door with window */}
      <group ref={door}>
        <group position={[0, 1.25, zf + 0.05]}>
          <Bx s={[1.2, 0.14, 0.04]} p={[0, 0.5, 0]} m={M.paintShade} />
          <Bx s={[1.2, 0.14, 0.04]} p={[0, -0.5, 0]} m={M.paintShade} />
          <Bx s={[0.14, 0.86, 0.04]} p={[-0.53, 0, 0]} m={M.paintShade} />
          <Bx s={[0.14, 0.86, 0.04]} p={[0.53, 0, 0]} m={M.paintShade} />
          <mesh geometry={G.box} material={M.glass} scale={[0.94, 0.88, 0.01]} />
          <Bx s={[0.03, 0.22, 0.05]} p={[-0.48, 0, 0.03]} m={M.graphite} />
        </group>
      </group>
      <Bx s={[2.6, 0.04, 0.06]} p={[0.6, 1.8, zf + 0.06]} m={M.graphite} />
      {/* operator pendant on the right flank */}
      <group position={[1.33, 1.35, -1.55]}>
        <Bx s={[0.06, 0.48, 0.38]} m={M.graphite} />
        <mesh geometry={G.plane} material={MX.screen} position={[0.032, 0.05, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.32, 0.22, 1]} />
      </group>
      {/* chip conveyor + bin */}
      <Bx s={[0.42, 0.55, 0.9]} p={[-1.55, 0.275, -2.25]} m={M.graphite} />
      <Tote position={[-1.55, 0, -1.55]} w={0.42} d={0.4} h={0.3} m={M.tote} />
    </group>
  )
}
