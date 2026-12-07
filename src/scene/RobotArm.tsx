import { useImperativeHandle, useMemo, useRef, type Ref } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { Bx, Cy, M, type V3 } from './kit'
import { solveScara, clamp, type ScaraDims } from './kinematics'

/* ================================================================== */
/* 6-axis industrial arms from real CAD                                 */
/*                                                                     */
/* Meshes: ABB IRB 6700-200/2.60 and IRB 2600-12/1.85 visual meshes    */
/* from ROS-Industrial (github.com/ros-industrial/abb, Apache-2.0),     */
/* simplified and meshopt-compressed into public/models/*.glb.          */
/* Each link mesh sits in its URDF link frame (metres, Z up), so the    */
/* joint chain below is the URDF chain and the IK is the textbook       */
/* spherical-wrist solve with the tool held vertical.                   */
/* ================================================================== */

export interface ArmModel {
  url: string
  /** URDF joint origins for joint_1..joint_6 (parent link frame) */
  joints: [V3, V3, V3, V3, V3, V3]
  /** IRB 6700 counterbalance: cylinder pivots on link_1, piston slides out of it (URDF mimic joints) */
  balancer?: { origin: V3; pistonRpy: V3; cylK: number; pistonK: number }
}

export const IRB6700: ArmModel = {
  url: `${import.meta.env.BASE_URL}models/irb6700.glb`,
  joints: [
    [0, 0, 0.78],
    [0.32, 0, 0],
    [0, 0, 1.125],
    [0, 0, 0.2],
    [1.1425, 0, 0],
    [0.2, 0, 0],
  ],
  balancer: { origin: [-0.349, -0.194, -0.142], pistonRpy: [0.20897, 0, -Math.PI / 2], cylK: -0.25, pistonK: 0.15 },
}

export const IRB2600: ArmModel = {
  url: `${import.meta.env.BASE_URL}models/irb2600.glb`,
  joints: [
    [0, 0, 0.445],
    [0.15, 0, 0],
    [0, 0, 0.9],
    [0, 0, 0.115],
    [0.795, 0, 0],
    [0.085, 0, 0],
  ],
}

useGLTF.preload(IRB6700.url, false, true)
useGLTF.preload(IRB2600.url, false, true)

export interface ArmHandle {
  /** tool center point in the parent (cell) frame, tool yaw about +Y in the same frame, grip 0..1 */
  apply(x: number, y: number, z: number, yaw: number, grip: number): void
}

export type ToolKind = 'vacuum' | 'fingers'
export const TOOL_LENGTH: Record<ToolKind, number> = { vacuum: 0.36, fingers: 0.215 }

export type Livery = Partial<Record<string, THREE.Material>> & { default: THREE.Material }

interface ArmProps {
  model: ArmModel
  tool: ToolKind
  position: V3
  /** base yaw in the cell frame */
  rotationY?: number
  livery: Livery
  ref?: Ref<ArmHandle>
}

interface Kin {
  d1: number
  a1: number
  a2: number
  L3: number
  phi: number
  d6: number
}

function kin(m: ArmModel): Kin {
  const j = m.joints
  const a3 = j[3][2]
  const d4 = j[3][0] + j[4][0]
  return { d1: j[0][2] + j[1][2], a1: j[1][0], a2: j[2][2], L3: Math.hypot(d4, a3), phi: Math.atan2(a3, d4), d6: j[5][0] }
}

const HALF_PI = Math.PI / 2

/**
 * Elbow-up IK, tool pointing straight down. Input is the TCP in the arm's own
 * frame (three.js axes, Y up). Returns false when the target was clamped to reach.
 */
export function solveIrb(k: Kin, toolLen: number, x: number, y: number, z: number, yaw: number, q: number[]) {
  const xu = x
  const yu = -z
  const j1 = Math.atan2(yu, xu)
  const r = Math.hypot(xu, yu) - k.a1
  const h = y + k.d6 + toolLen - k.d1
  const D0 = Math.hypot(r, h)
  const D = clamp(D0, Math.abs(k.a2 - k.L3) + 1e-4, k.a2 + k.L3 - 1e-4)
  const alpha = Math.atan2(r, h)
  const beta = Math.acos(clamp((k.a2 * k.a2 + D * D - k.L3 * k.L3) / (2 * k.a2 * D), -1, 1))
  const j2 = alpha - beta
  // wrist centre on the (possibly clamped) circle, then the forearm direction from the elbow
  const wr = Math.sin(alpha) * D
  const wh = Math.cos(alpha) * D
  const psi = Math.atan2(wr - k.a2 * Math.sin(j2), wh - k.a2 * Math.cos(j2))
  const j3 = psi - j2 - HALF_PI + k.phi
  q[0] = j1
  q[1] = j2
  q[2] = j3
  q[3] = 0
  q[4] = HALF_PI - j2 - j3
  q[5] = j1 - yaw
  return D0 === D
}

// URDF link_6 frame (x along the flange normal) -> a three.js-style tool frame:
// -Y along the tool, X/Z matching the cell axes when the tool yaw is 0.
const TOOL_FRAME = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -1, 0)),
)

export function IndustrialArm({ model, tool, position, rotationY = 0, livery, ref }: ArmProps) {
  const { nodes } = useGLTF(model.url, false, true) as unknown as { nodes: Record<string, THREE.Mesh> }
  const L = useRef<(THREE.Group | null)[]>([])
  const cyl = useRef<THREE.Group>(null)
  const piston = useRef<THREE.Group>(null)
  const fl = useRef<THREE.Mesh>(null)
  const fr = useRef<THREE.Mesh>(null)
  const k = useMemo(() => kin(model), [model])
  const q = useMemo(() => [0, 0, 0, 0, 0, 0], [])
  const warned = useRef(false)
  const led = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#000', emissive: '#41D37E', emissiveIntensity: 0, toneMapped: false }),
    [],
  )
  const toolLen = TOOL_LENGTH[tool]

  useImperativeHandle(
    ref,
    () => ({
      apply(x, y, z, yaw, grip) {
        // into the arm frame
        const dx = x - position[0]
        const dz = z - position[2]
        const c = Math.cos(rotationY)
        const s = Math.sin(rotationY)
        const ok = solveIrb(k, toolLen, c * dx - s * dz, y - position[1], s * dx + c * dz, yaw - rotationY, q)
        if (import.meta.env.DEV && !ok && !warned.current) {
          warned.current = true
          console.warn(`[arm] ${model.url}: target out of reach`, x.toFixed(2), y.toFixed(2), z.toFixed(2))
        }
        const l = L.current
        l[1]!.rotation.z = q[0]
        l[2]!.rotation.y = q[1]
        l[3]!.rotation.y = q[2]
        l[4]!.rotation.x = q[3]
        l[5]!.rotation.y = q[4]
        l[6]!.rotation.x = q[5]
        if (model.balancer && cyl.current && piston.current) {
          cyl.current.rotation.y = model.balancer.cylK * q[1]
          piston.current.position.y = model.balancer.pistonK * q[1]
        }
        if (tool === 'fingers' && fl.current && fr.current) {
          const o = 0.032 + 0.03 * (1 - clamp(grip, 0, 1))
          fl.current.position.x = -o
          fr.current.position.x = o
        } else {
          led.emissiveIntensity = grip > 0.5 ? 3 : 0
        }
      },
    }),
    [k, toolLen, position, rotationY, q, model, tool, led],
  )

  const part = (name: string) => {
    const n = nodes[name]
    if (!n) return null
    return (
      <mesh
        geometry={n.geometry}
        material={livery[name] ?? livery.default}
        position={n.position}
        quaternion={n.quaternion}
        scale={n.scale}
        castShadow
        receiveShadow
      />
    )
  }

  const j = model.joints
  const b = model.balancer
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* URDF is Z-up */}
      <group rotation={[-HALF_PI, 0, 0]}>
        {part('base_link')}
        <group ref={(g) => void (L.current[1] = g)} position={j[0]}>
          {part('link_1')}
          {b && (
            <group ref={cyl} position={b.origin}>
              {part('cylinder')}
              <group rotation={[b.pistonRpy[0], b.pistonRpy[1], b.pistonRpy[2], 'ZYX']}>
                <group ref={piston}>{part('piston')}</group>
              </group>
            </group>
          )}
          <group ref={(g) => void (L.current[2] = g)} position={j[1]}>
            {part('link_2')}
            <group ref={(g) => void (L.current[3] = g)} position={j[2]}>
              {part('link_3')}
              <group ref={(g) => void (L.current[4] = g)} position={j[3]}>
                {part('link_4')}
                <group ref={(g) => void (L.current[5] = g)} position={j[4]}>
                  {part('link_5')}
                  <group ref={(g) => void (L.current[6] = g)} position={j[5]}>
                    {part('link_6')}
                    <group quaternion={TOOL_FRAME}>
                      {tool === 'vacuum' ? <VacuumTool led={led} /> : <FingerTool fl={fl} fr={fr} />}
                    </group>
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}

/** Palletizing EOAT: ISO adapter, swivel mast, aluminium frame with four cups. TCP = cup faces. */
function VacuumTool({ led }: { led: THREE.Material }) {
  const Lt = TOOL_LENGTH.vacuum
  return (
    <group>
      <Cy rad={0.1} h={0.05} p={[0, -0.025, 0]} m={M.graphite} />
      <Bx s={[0.12, 0.16, 0.12]} p={[0, -0.13, 0]} m={M.graphite} />
      <Bx s={[0.44, 0.04, 0.34]} p={[0, -0.23, 0]} m={M.aluminium} />
      <Bx s={[0.5, 0.05, 0.05]} p={[0, -0.27, 0.13]} m={M.signal} />
      <Bx s={[0.5, 0.05, 0.05]} p={[0, -0.27, -0.13]} m={M.signal} />
      <Bx s={[0.03, 0.02, 0.03]} p={[0.18, -0.2, 0]} m={led} cast={false} />
      {[
        [-0.15, -0.09],
        [0.15, -0.09],
        [-0.15, 0.09],
        [0.15, 0.09],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Cy rad={0.012} h={0.06} p={[0, -0.28, 0]} m={M.steel} lo />
          <Cy rad={0.034} h={0.03} p={[0, -(Lt - 0.015), 0]} m={M.rubber} lo />
        </group>
      ))}
    </group>
  )
}

/** Machine-tending EOAT: parallel gripper with aluminium fingers. TCP = part centre between the fingers. */
function FingerTool({ fl, fr }: { fl: Ref<THREE.Mesh>; fr: Ref<THREE.Mesh> }) {
  return (
    <group>
      <Cy rad={0.042} h={0.05} p={[0, 0.025, 0]} m={M.graphite} />
      <Cy rad={0.06} h={0.03} p={[0, -0.015, 0]} m={M.graphite} />
      <Bx s={[0.17, 0.09, 0.1]} p={[0, -0.075, 0]} m={M.graphite} />
      <Bx s={[0.18, 0.012, 0.075]} p={[0, -0.12, 0]} m={M.signal} />
      <Bx s={[0.2, 0.02, 0.06]} p={[0, -0.135, 0]} m={M.aluminium} />
      <mesh ref={fl} geometry={FINGER} material={M.aluminium} position={[-0.06, -0.2, 0]} castShadow />
      <mesh ref={fr} geometry={FINGER} material={M.aluminium} position={[0.06, -0.2, 0]} castShadow />
    </group>
  )
}
const FINGER = new THREE.BoxGeometry(0.018, 0.12, 0.05)

/* ================================================================== */
/* SCARA: Epson GX8-C652S                                              */
/*                                                                     */
/* Link meshes from Epson's own ROS 2 description                      */
/* (github.com/Epson-Robots/epson-robot-ros2, Apache-2.0), simplified  */
/* into public/models/gx8.glb. Unlike the ABB meshes they all share    */
/* one CAD frame (millimetres, Y up, arm reaching along -Z, base       */
/* bottom at the origin), so each link is scaled, turned so the arm    */
/* reaches along +X, and shifted back by its joint's offset.           */
/* ================================================================== */

export const GX8 = {
  url: `${import.meta.env.BASE_URL}models/gx8.glb`,
  /** J1 -> J2 and J2 -> quill axis (m), from the URDF */
  a1: 0.4,
  a2: 0.25,
  /** quill tip above the base's bottom face when fully retracted */
  tip: 0.299,
  stroke: 0.2,
}

useGLTF.preload(GX8.url, false, true)

/** suction cup on the end of the quill */
export const SCARA_TOOL = 0.045

export interface ScaraHandle {
  /** tool tip in the parent (cell) frame, grip 0..1 */
  apply(x: number, y: number, z: number, grip: number): void
}

interface ScaraProps {
  /** +1 / -1 elbow configuration */
  elbow: 1 | -1
  position: V3
  /** base yaw in the cell frame; 0 reaches along +X */
  rotationY?: number
  ref?: Ref<ScaraHandle>
}

/** one link: the node's own (meshopt dequantisation) transform, inside the CAD -> joint frame transform */
function CadLink({ node, m, x = 0 }: { node: THREE.Mesh; m: THREE.Material; x?: number }) {
  return (
    <group position={[-x, 0, 0]} rotation={[0, -HALF_PI, 0]} scale={0.001}>
      <mesh
        geometry={node.geometry}
        material={m}
        position={node.position}
        quaternion={node.quaternion}
        scale={node.scale}
        castShadow
        receiveShadow
      />
    </group>
  )
}

export function Scara({ elbow, position, rotationY = 0, ref }: ScaraProps) {
  const { nodes } = useGLTF(GX8.url, false, true) as unknown as { nodes: Record<string, THREE.Mesh> }
  const j1 = useRef<THREE.Group>(null!)
  const j2 = useRef<THREE.Group>(null!)
  const quill = useRef<THREE.Group>(null!)
  const sol = useMemo(() => ({ q1: 0, q2: 0 }), [])
  const dims = useMemo<ScaraDims>(() => ({ a1: GX8.a1, a2: GX8.a2, elbow }), [elbow])

  useImperativeHandle(
    ref,
    () => ({
      apply(x, y, z) {
        // target into the robot's own frame
        const dx = x - position[0]
        const dz = z - position[2]
        const c = Math.cos(rotationY)
        const s = Math.sin(rotationY)
        solveScara(dims, c * dx - s * dz, s * dx + c * dz, sol)
        j1.current.rotation.y = sol.q1
        j2.current.rotation.y = sol.q2
        quill.current.position.y = -clamp(position[1] + GX8.tip - SCARA_TOOL - y, 0, GX8.stroke)
      },
    }),
    [dims, position, rotationY, sol],
  )

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <CadLink node={nodes.base} m={M.paint} />
      <group ref={j1}>
        <CadLink node={nodes.arm1} m={M.paint} />
        <group ref={j2} position={[GX8.a1, 0, 0]}>
          <CadLink node={nodes.arm2} m={M.paint} x={GX8.a1} />
          <group ref={quill} position={[GX8.a2, 0, 0]}>
            <CadLink node={nodes.quill} m={M.steel} x={GX8.a1 + GX8.a2} />
            <Cy rad={0.02} h={0.03} p={[0, GX8.tip - 0.015, 0]} m={M.graphite} />
            <Cy rad={0.026} h={0.015} p={[0, GX8.tip - 0.0375, 0]} m={M.rubber} lo />
          </group>
        </group>
      </group>
    </group>
  )
}
