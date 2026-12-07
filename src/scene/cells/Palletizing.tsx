import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Bx, FloorQuad, FloorRect, G, M, MX, Static, floorNumber, type V3 } from '../kit'
import { IndustrialArm, IRB6700, type ArmHandle } from '../RobotArm'
import { LIVERY } from '../livery'
import { Conveyor, Fence, Hmi, Pallet, StackLight, Person } from '../props'
import { newPose, samplePath, up, clamp, type Waypoint } from '../kinematics'
import { PAL, sim } from '../sim'

/*
 * Cell 01 — end-of-line palletizing.
 * Cartons leave the case packer on a belt, an ABB IRB 6700 with a vacuum EOAT
 * stacks them 3×3×2 on a pallet. Every object is a pure function of sim time.
 */

const BOX = { w: 0.38, h: 0.26, d: 0.3 }
const BASE: V3 = [0, 0, 0]
const CONV_Y = 0.78
const CONV_X0 = -5.35
const CONV_X1 = -1.25
const PICK: V3 = [-1.5, CONV_Y + BOX.h, 0]
const SPAWN_X = -5.05
const TRAVEL = 3.4
const BELT_SPEED = (PICK[0] - SPAWN_X) / TRAVEL
const PALLET: V3 = [0.15, 0, 1.75]
const PALLET_TOP = 0.144
const POOL = 24
const HOVER = 0.42

const slot = (i: number): V3 => {
  const layer = Math.floor(i / 9)
  const j = i % 9
  return [PALLET[0] + ((j % 3) - 1) * 0.4, PALLET_TOP + layer * BOX.h, PALLET[2] + (Math.floor(j / 3) - 1) * 0.32]
}
const placeTip = (i: number): V3 => {
  const s = slot(i)
  return [s[0], s[1] + BOX.h, s[2]]
}

function program(n: number): Waypoint[] {
  const pl = placeTip(n % PAL.PER_PALLET)
  const hp = up(PICK, HOVER)
  return [
    { t: 0, p: hp, grip: 0 },
    { t: 0.45, p: PICK, grip: 0 },
    { t: 0.62, p: PICK, grip: 1 },
    { t: 1.02, p: up(PICK, HOVER + 0.1), grip: 1 },
    { t: 2.25, p: up(pl, HOVER), grip: 1, arc: true },
    { t: 2.7, p: pl, grip: 1 },
    { t: 2.86, p: pl, grip: 0 },
    { t: 3.24, p: up(pl, HOVER), grip: 0 },
    { t: PAL.T, p: hp, grip: 0, arc: true },
  ]
}

export function Palletizing({ position }: { position: V3 }) {
  const arm = useRef<ArmHandle>(null)
  const pose = useMemo(newPose, [])
  const progCache = useRef<{ n: number; w: Waypoint[] }>({ n: -1, w: [] })
  const boxes = useRef<(THREE.Group | null)[]>([])
  const mats = useMemo(
    () =>
      Array.from({ length: POOL }, () => ({
        card: M.cardboard.clone(),
        tape: M.tape.clone(),
      })),
    [],
  )
  const num = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: floorNumber('01'),
        transparent: true,
        roughness: 0.7,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    [],
  )

  useFrame(() => {
    const t = sim.t
    const k = Math.floor(t / PAL.T)
    const tau = t - k * PAL.T
    if (progCache.current.n !== k) progCache.current = { n: k, w: program(k) }
    samplePath(progCache.current.w, tau, BASE, pose)
    arm.current?.apply(pose.x, pose.y, pose.z, 0, pose.grip)

    for (let s = 0; s < POOL; s++) {
      const g = boxes.current[s]
      if (g) g.visible = false
    }
    for (let n = Math.max(0, k - 21); n <= k + 1; n++) {
      const g = boxes.current[n % POOL]
      if (!g) continue
      const start = n * PAL.T
      const spawn = start - TRAVEL - 0.2
      if (t < spawn) continue
      const m = mats[n % POOL]
      let opacity = 1
      let lift = 0
      if (t < start + 0.55) {
        const u = clamp((t - spawn) / TRAVEL, 0, 1)
        g.position.set(SPAWN_X + (PICK[0] - SPAWN_X) * (1 - Math.pow(1 - u, 1.35)), CONV_Y, 0)
      } else if (t < start + PAL.RELEASE) {
        // carried: the attach window always sits inside its own cycle, so `pose` is this box's pose
        g.position.set(pose.x, pose.y - BOX.h, pose.z)
      } else {
        const sl = slot(n % PAL.PER_PALLET)
        const batch = Math.floor(n / PAL.PER_PALLET)
        const done = (batch * PAL.PER_PALLET + PAL.PER_PALLET - 1) * PAL.T + PAL.RELEASE
        const f = clamp((t - done - 0.9 - (sl[1] > 0.3 ? 0 : 0.25)) / 1.0, 0, 1)
        if (f >= 1) continue
        opacity = 1 - f
        lift = f * 0.12
        g.position.set(sl[0], sl[1] + lift, sl[2])
      }
      const fading = opacity < 0.999
      m.card.transparent = fading
      m.tape.transparent = fading
      m.card.opacity = opacity
      m.tape.opacity = opacity
      m.card.depthWrite = !fading
      g.visible = true
    }
  })

  const fence: [number, number][] = [
    [-2.4, -0.45],
    [-2.4, -1.15],
    [2.3, -1.15],
    [2.3, 2.9],
    [0.95, 2.9],
    [-0.65, 2.9],
    [-2.4, 2.9],
    [-2.4, 0.45],
  ]

  return (
    <group position={position}>
      <IndustrialArm ref={arm} model={IRB6700} tool="vacuum" position={BASE} livery={LIVERY.heavy} />
      <Conveyor length={CONV_X1 - CONV_X0} position={[(CONV_X0 + CONV_X1) / 2, 0, 0]} height={CONV_Y} speed={BELT_SPEED} />
      <Static>
        <CasePacker />
        {/* end stop + photo eye */}
        <Bx s={[0.04, 0.12, 0.56]} p={[CONV_X1 - 0.02, CONV_Y + 0.06, 0]} m={M.hazard} />
        <Bx s={[0.05, 0.36, 0.05]} p={[-2.1, CONV_Y + 0.1, 0.34]} m={M.graphite} />
        <Bx s={[0.05, 0.36, 0.05]} p={[-2.1, CONV_Y + 0.1, -0.34]} m={M.graphite} />
        <Pallet position={PALLET} />
        <Hmi position={[2.75, 0, 2.2]} rotationY={Math.PI / 2} />
        {/* light curtain at the pallet exit */}
        <Bx s={[0.07, 1.6, 0.07]} p={[0.95, 0.8, 2.9]} m={M.graphite} />
        <Bx s={[0.07, 1.6, 0.07]} p={[-0.65, 0.8, 2.9]} m={M.graphite} />
        <Bx s={[0.012, 1.4, 0.012]} p={[0.91, 0.8, 2.9]} m={M.glowSignal} cast={false} />
        <Bx s={[0.012, 1.4, 0.012]} p={[-0.61, 0.8, 2.9]} m={M.glowSignal} cast={false} />
        {/* floor paint */}
        <FloorRect x0={-2.65} z0={-1.4} x1={2.55} z1={3.15} />
        <FloorQuad x={0.15} z={3.6} w={1.6} d={0.7} m={MX.hatch} />
        <FloorQuad x={-1.5} z={2.15} w={0.9} d={0.9} m={num} y={0.005} />
      </Static>

      {Array.from({ length: POOL }, (_, i) => (
        <group key={i} ref={(g) => void (boxes.current[i] = g)} visible={false}>
          <mesh geometry={G.carton} material={mats[i].card} position={[0, BOX.h / 2, 0]} castShadow receiveShadow />
          <mesh geometry={G.box} material={mats[i].tape} scale={[BOX.w + 0.004, 0.004, 0.06]} position={[0, BOX.h + 0.001, 0]} />
        </group>
      ))}

      <Fence pts={fence} />
      <StackLight position={[2.3, 1.5, -1.15]} mode={() => 'run'} />
      <StackLight position={[-3.95, 2.14, 0.6]} mode={() => 'run'} />
      <Static>
        <Person position={[3.35, 0, 2.15]} rotationY={-Math.PI / 2} skin={0} />
      </Static>
    </group>
  )
}

/** Upstream case packer: cartons are formed inside and leave through the slot onto the belt. */
function CasePacker() {
  const w = 1.5
  const d = 1.5
  const h = 2.1
  const sz = 0.36
  const side = d / 2 - sz
  return (
    <group position={[CONV_X0 + w / 2, 0, 0]}>
      <Bx s={[w, 0.1, d]} p={[0, 0.05, 0]} m={M.graphite} />
      <Bx s={[w, h - 0.1, 0.05]} p={[0, h / 2, -d / 2]} m={M.paint} />
      <Bx s={[w - 0.1, h - 0.3, 0.02]} p={[0, h / 2, -d / 2 + 0.04]} m={M.interior} />
      <Bx s={[w + 0.04, 0.1, d + 0.04]} p={[0, h, 0]} m={M.paint} />
      <Bx s={[0.05, h, d]} p={[-w / 2, h / 2, 0]} m={M.paint} />
      {/* front: kick panel, header with the signal band, glazed door */}
      <Bx s={[w, 0.62, 0.05]} p={[0, 0.31, d / 2]} m={M.paint} />
      <Bx s={[w, 0.36, 0.05]} p={[0, h - 0.18, d / 2]} m={M.paint} />
      <Bx s={[w, 0.04, 0.02]} p={[0, h - 0.06, d / 2 + 0.03]} m={M.signal} cast={false} />
      {[-1, 1].map((k) => (
        <Bx key={k} s={[0.12, h - 0.98, 0.05]} p={[k * (w / 2 - 0.06), 0.62 + (h - 0.98) / 2, d / 2]} m={M.paint} />
      ))}
      <mesh geometry={G.box} material={M.glass} scale={[w - 0.24, h - 0.98, 0.01]} position={[0, 0.62 + (h - 0.98) / 2, d / 2]} />
      <Bx s={[0.03, 0.3, 0.05]} p={[w / 2 - 0.2, 1.15, d / 2 + 0.04]} m={M.graphite} />
      {/* outfeed side with the carton slot */}
      <Bx s={[0.05, h - 1.12, d]} p={[w / 2, 1.12 + (h - 1.12) / 2, 0]} m={M.paint} />
      <Bx s={[0.05, 0.55, d]} p={[w / 2, 0.275, 0]} m={M.paint} />
      {[-1, 1].map((k) => (
        <Bx key={k} s={[0.05, 0.57, side]} p={[w / 2, 0.835, k * (sz + side / 2)]} m={M.paint} />
      ))}
      {/* stack of flat carton blanks inside */}
      <Bx s={[0.5, 0.42, 0.62]} p={[-0.3, 1.25, -0.3]} m={M.cardboard} />
      <group position={[w / 2 + 0.02, 1.35, 0.52]} rotation={[0, Math.PI / 2, 0]}>
        <Bx s={[0.34, 0.24, 0.04]} m={M.graphite} />
        <mesh geometry={G.plane} material={MX.screen} position={[0, 0, 0.021]} scale={[0.3, 0.2, 1]} />
      </group>
    </group>
  )
}
