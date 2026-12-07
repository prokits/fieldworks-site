import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Bx, Cy, FloorQuad, FloorRect, G, M, Static, decal, floorNumber, type V3 } from '../kit'
import { GX8, SCARA_TOOL, Scara, type ScaraHandle } from '../RobotArm'
import { Conveyor, Tote } from '../props'
import { clamp, easeInOutCubic, easeInOutSine, lerp, newPose, wrapAngle, type Pose } from '../kinematics'
import { VIS, sim } from '../sim'

/*
 * Cell 03 — inline vision inspection + SCARA pick.
 * Jars stream past a line-scan camera; anything missing a cap is flagged and
 * rides on into the reject bin. Two Epson GX8 SCARAs on pedestals beside the
 * belt track and pick the good ones.
 */

const CONV_Y = 0.85
const JAR_H = 0.165
/** pedestal top: the GX8's 200 mm quill stroke spans hover down to the jar tops */
const PED = 0.94
const HOVER_Y = PED + GX8.tip - SCARA_TOOL - 0.02
const PICK_Y = CONV_Y + JAR_H
const DROP_Y = 1.12
const POOL = 16
const END_X = 3.55

interface Bot {
  x: number
  z: number
  elbow: 1 | -1
  tote: V3
}
// 0.5 m back from the belt centreline and a tote beside each robot keeps every target inside the 0.65 m reach
const BOTS: Bot[] = [
  { x: -0.2, z: -0.5, elbow: -1, tote: [-0.82, DROP_Y, -0.55] },
  { x: 1.5, z: -0.5, elbow: 1, tote: [2.12, DROP_Y, -0.55] },
]

const xItem = (n: number, t: number) => VIS.X0 + VIS.SPEED * (t - n * VIS.DT)
const tPick = (n: number, b: Bot) => n * VIS.DT + (b.x - VIS.X0) / VIS.SPEED

function arc(b: Bot, a: V3, c: V3, e: number, out: Pose) {
  const ax = a[0] - b.x
  const az = a[2] - b.z
  const cx = c[0] - b.x
  const cz = c[2] - b.z
  const ta = Math.atan2(az, ax)
  const tb = Math.atan2(cz, cx)
  const th = ta + wrapAngle(tb - ta) * e
  const r = lerp(Math.hypot(ax, az), Math.hypot(cx, cz), e)
  out.x = b.x + r * Math.cos(th)
  out.z = b.z + r * Math.sin(th)
  out.y = lerp(a[1], c[1], e)
}

/** Pose of SCARA `ri` at time t; returns the item index it is serving (or -1). */
function scaraPose(ri: number, t: number, out: Pose): number {
  const b = BOTS[ri]
  const c = (b.x - VIS.X0) / VIS.SPEED
  const m = Math.floor((t - ri - c + 0.9) / 2)
  const n = ri + 2 * m
  const tp = tPick(n, b)
  const tau = t - tp
  out.grip = 0
  if (n < 0 || VIS.DEFECT(n)) {
    out.x = b.tote[0]
    out.y = b.tote[1] + 0.04 * Math.sin(t * 2)
    out.z = b.tote[2]
    return -1
  }
  if (tau < -0.35) {
    const a: V3 = [xItem(n, tp - 0.35), HOVER_Y, 0]
    arc(b, b.tote, a, easeInOutCubic((tau + 0.9) / 0.55), out)
  } else if (tau < 0) {
    out.x = xItem(n, t)
    out.y = lerp(HOVER_Y, PICK_Y, easeInOutSine((tau + 0.35) / 0.35))
    out.z = 0
  } else if (tau < 0.1) {
    out.x = xItem(n, t)
    out.y = PICK_Y
    out.z = 0
    out.grip = tau / 0.1
  } else if (tau < 0.4) {
    out.x = xItem(n, t)
    out.y = lerp(PICK_Y, HOVER_Y, easeInOutSine((tau - 0.1) / 0.3))
    out.z = 0
    out.grip = 1
  } else if (tau < 1.0) {
    const a: V3 = [xItem(n, tp + 0.4), HOVER_Y, 0]
    arc(b, a, b.tote, easeInOutCubic((tau - 0.4) / 0.6), out)
    out.grip = 1
  } else {
    out.x = b.tote[0]
    out.y = b.tote[1]
    out.z = b.tote[2]
    out.grip = tau < 1.05 ? 1 : 0
  }
  return n
}

export function VisionPick({ position }: { position: V3 }) {
  const bots = [useRef<ScaraHandle>(null), useRef<ScaraHandle>(null)]
  const poses = useMemo(() => [newPose(), newPose()], [])
  const items = useRef<(THREE.Group | null)[]>([])
  const caps = useRef<(THREE.Mesh | null)[]>([])
  const bodyMats = useMemo(
    () =>
      Array.from({ length: POOL }, () => {
        const m = M.jar.clone()
        m.emissive.set('#FF5B1F')
        m.emissiveIntensity = 0
        return m
      }),
    [],
  )
  const num = useMemo(
    () =>
      decal({
        map: floorNumber('03'),
        roughness: 0.7,
      }),
    [],
  )
  const fan = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([VIS.CAM_X, 1.42, 0, VIS.CAM_X, CONV_Y + 0.005, -0.27, VIS.CAM_X, CONV_Y + 0.005, 0.27], 3),
    )
    g.computeVertexNormals()
    return g
  }, [])
  const fanMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#FF6A2B',
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [],
  )

  useFrame(() => {
    const t = sim.t
    for (let r = 0; r < 2; r++) {
      scaraPose(r, t, poses[r])
      bots[r].current?.apply(poses[r].x, poses[r].y, poses[r].z, poses[r].grip)
    }
    for (const g of items.current) if (g) g.visible = false
    const nNow = Math.floor(t / VIS.DT)
    for (let n = Math.max(0, nNow - 10); n <= nNow; n++) {
      const g = items.current[n % POOL]
      if (!g) continue
      const born = n * VIS.DT
      if (t < born) continue
      const defect = VIS.DEFECT(n)
      const x = xItem(n, t)
      const mat = bodyMats[n % POOL]
      const cap = caps.current[n % POOL]
      if (cap) cap.visible = !defect
      const scan = Math.max(0, 1 - Math.abs(x - VIS.CAM_X) / 0.09)
      mat.emissiveIntensity = scan * 1.4 + (defect && x > VIS.CAM_X ? 0.38 : 0)
      const grow = smoothIn(t - born)
      g.scale.setScalar(grow)
      if (defect) {
        const tEnd = n * VIS.DT + (END_X - VIS.X0) / VIS.SPEED
        if (t < tEnd) {
          g.position.set(x, CONV_Y, 0)
        } else {
          const dt = t - tEnd
          const y = CONV_Y - 4.9 * dt * dt
          if (y < 0.28) continue
          g.position.set(END_X + VIS.SPEED * dt, y, 0)
        }
      } else {
        const ri = n % 2
        const b = BOTS[ri]
        const tp = tPick(n, b)
        if (t < tp + 0.05) {
          g.position.set(x, CONV_Y, 0)
        } else if (t < tp + 1.05) {
          const p = poses[ri]
          g.position.set(p.x, p.y - JAR_H, p.z)
        } else {
          const dt = t - tp - 1.05
          const y = DROP_Y - JAR_H - 4.9 * dt * dt
          if (y < 0.62) continue
          g.position.set(b.tote[0], y, b.tote[2])
        }
      }
      g.visible = true
    }
  })

  return (
    <group position={position}>
      <Conveyor length={7.2} width={0.56} height={CONV_Y} position={[0, 0, 0]} speed={VIS.SPEED} />
      {/* robots face the belt (+Z); their cable side faces the wall */}
      {BOTS.map((b, i) => (
        <Scara key={i} ref={bots[i]} elbow={b.elbow} position={[b.x, PED, b.z]} rotationY={-Math.PI / 2} />
      ))}

      {Array.from({ length: POOL }, (_, i) => (
        <group key={i} ref={(g) => void (items.current[i] = g)} visible={false}>
          <mesh geometry={G.jar} material={bodyMats[i]} position={[0, 0.065, 0]} castShadow receiveShadow />
          <mesh ref={(m) => void (caps.current[i] = m)} geometry={G.jarCap} material={M.jarCap} position={[0, 0.1475, 0]} castShadow />
        </group>
      ))}

      {/* vision gantry */}
      <group>
        <Bx s={[0.07, 1.78, 0.07]} p={[VIS.CAM_X, 0.89, 0.55]} m={M.graphite} />
        <Bx s={[0.07, 1.78, 0.07]} p={[VIS.CAM_X, 0.89, -0.55]} m={M.graphite} />
        <Bx s={[0.1, 0.1, 1.24]} p={[VIS.CAM_X, 1.76, 0]} m={M.graphite} />
        <Bx s={[0.2, 0.16, 0.16]} p={[VIS.CAM_X, 1.62, 0]} m={M.paint} />
        <Bx s={[0.2, 0.02, 0.16]} p={[VIS.CAM_X, 1.705, 0]} m={M.signal} />
        <Cy rad={0.045} h={0.08} p={[VIS.CAM_X, 1.5, 0]} m={M.graphite} />
        <Cy rad={0.075} h={0.015} p={[VIS.CAM_X, 1.455, 0]} m={M.glowWhite} cast={false} />
        <mesh geometry={fan} material={fanMat} />
        <Bx s={[0.014, 0.003, 0.56]} p={[VIS.CAM_X, CONV_Y + 0.002, 0]} m={M.glowSignal} cast={false} recv={false} />
      </group>

      <Static>
        <FloorRect x0={-3.85} z0={-1.75} x1={4.35} z1={0.6} />
        <FloorQuad x={-3.2} z={-1.15} w={0.75} d={0.75} m={num} y={0.005} />
        <Tote position={[3.95, 0, 0]} w={0.5} d={0.66} h={0.5} m={M.toteSignal} />
        <Bx s={[0.3, 0.02, 0.56]} p={[3.68, CONV_Y - 0.06, 0]} r={[0, 0, -0.5]} m={M.steel} />
        {BOTS.map((b, i) => (
          <group key={i}>
            {/* pedestal under the robot (the GX8 base sits a little behind its J1 axis) */}
            <Bx s={[0.5, 0.03, 0.5]} p={[b.x, 0.015, b.z - 0.04]} m={M.steelDark} />
            <Bx s={[0.3, PED - 0.06, 0.36]} p={[b.x, 0.03 + (PED - 0.06) / 2, b.z - 0.04]} m={M.graphite} />
            <Bx s={[0.34, 0.03, 0.4]} p={[b.x, PED - 0.015, b.z - 0.04]} m={M.steelDark} />
            <Bx s={[0.7, 0.42, 0.5]} p={[b.tote[0], 0.21, b.tote[2]]} m={M.graphite} />
            <Tote position={[b.tote[0], 0.42, b.tote[2]]} w={0.6} d={0.42} h={0.3} m={M.tote} />
          </group>
        ))}
      </Static>
    </group>
  )
}

function smoothIn(dt: number) {
  const u = clamp(dt / 0.25, 0, 1)
  return Math.max(0.001, u * u * (3 - 2 * u))
}
