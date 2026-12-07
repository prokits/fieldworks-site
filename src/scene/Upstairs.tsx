import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Bx, Cy, G, M, MX, Static, type V3 } from './kit'
import { B } from './layout'
import { IndustrialArm, IRB2600, type ArmHandle } from './RobotArm'
import { LIVERY } from './livery'
import { Crate, Person, Table } from './props'
import { newPose, samplePath, up, type Waypoint } from './kinematics'
import { sim } from './sim'

/*
 * Upstairs in the two-storey block: the Foreman control room (left) watching the
 * floor on a video wall, and the integration lab (right) where a white test arm
 * runs a demo cycle while the engineers tune it.
 */

const Y = B.floor2
const ZW = B.zb + 0.06

/* ------------------------------ screens ------------------------------ */

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

function screenTex(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** six video-wall dashboards: trends, a floor map, KPIs, bars */
function dashboards() {
  const out: THREE.Texture[] = []
  for (let k = 0; k < 6; k++) {
    const [c, x] = canvas(320, 180)
    x.fillStyle = '#0F1113'
    x.fillRect(0, 0, 320, 180)
    x.fillStyle = 'rgba(255,255,255,0.06)'
    x.fillRect(0, 0, 320, 24)
    x.fillStyle = '#FF5B1F'
    x.fillRect(10, 8, 8, 8)
    x.fillStyle = 'rgba(255,255,255,0.72)'
    x.fillRect(24, 10, 54 + ((k * 17) % 30), 4)
    x.fillStyle = 'rgba(65,211,126,0.9)'
    x.fillRect(282, 9, 28, 6)
    const kind = k % 4
    if (kind === 0) {
      x.strokeStyle = 'rgba(255,255,255,0.08)'
      for (let i = 0; i < 5; i++) {
        x.beginPath()
        x.moveTo(14, 46 + i * 28)
        x.lineTo(306, 46 + i * 28)
        x.stroke()
      }
      const line = (col: string, amp: number, ph: number, base: number) => {
        x.strokeStyle = col
        x.lineWidth = 3
        x.beginPath()
        for (let i = 0; i <= 29; i++) x.lineTo(14 + i * 10, base - Math.sin(i * 0.42 + ph) * amp - i * 0.9 + ((i * 37 + k) % 7))
        x.stroke()
      }
      line('#FF5B1F', 16, k, 120)
      line('rgba(255,255,255,0.45)', 9, k + 2, 150)
    } else if (kind === 1) {
      x.strokeStyle = 'rgba(255,255,255,0.3)'
      x.lineWidth = 2
      const cells: [number, number, number, number][] = [
        [16, 40, 92, 58],
        [118, 40, 66, 58],
        [194, 40, 110, 58],
        [16, 110, 288, 54],
      ]
      cells.forEach(([a, b, w, h], i) => {
        x.strokeRect(a, b, w, h)
        x.fillStyle = i === 3 ? 'rgba(255,91,31,0.14)' : 'rgba(255,255,255,0.05)'
        x.fillRect(a, b, w, h)
      })
      for (let i = 0; i < 9; i++) {
        x.fillStyle = i % 3 === 0 ? '#FF5B1F' : '#41D37E'
        x.beginPath()
        x.arc(26 + ((i * 71) % 270), 60 + ((i * 47) % 96), 4, 0, Math.PI * 2)
        x.fill()
      }
    } else if (kind === 2) {
      const tiles = ['99.2', '1,184', '0', '4/4']
      tiles.forEach((v, i) => {
        const a = 14 + (i % 2) * 150
        const b = 36 + Math.floor(i / 2) * 70
        x.fillStyle = 'rgba(255,255,255,0.05)'
        x.fillRect(a, b, 142, 62)
        x.fillStyle = 'rgba(255,255,255,0.5)'
        x.fillRect(a + 10, b + 10, 50, 4)
        x.fillStyle = i === 1 ? '#FF5B1F' : '#F3F1EC'
        x.font = '600 30px "Archivo", "Helvetica Neue", Arial, sans-serif'
        x.fillText(v, a + 10, b + 50)
      })
    } else {
      for (let i = 0; i < 12; i++) {
        const h = 30 + ((i * 53 + k * 11) % 90)
        x.fillStyle = i === 9 ? '#FF5B1F' : 'rgba(255,255,255,0.55)'
        x.fillRect(18 + i * 24, 166 - h, 14, h)
      }
    }
    out.push(screenTex(c))
  }
  return out
}

function signTex() {
  const [c, x] = canvas(512, 96)
  x.fillStyle = '#26272A'
  x.fillRect(8, 22, 52, 52)
  x.fillStyle = '#FF5B1F'
  x.fillRect(38, 52, 16, 16)
  x.fillStyle = '#26272A'
  x.font = '600 50px "Archivo", "Helvetica Neue", Arial, sans-serif'
  x.textBaseline = 'middle'
  x.fillText('Foreman  ops', 80, 50)
  const t = screenTex(c)
  return t
}

function whiteboardTex() {
  const [c, x] = canvas(256, 140)
  x.fillStyle = '#F8F7F3'
  x.fillRect(0, 0, 256, 140)
  x.strokeStyle = '#2A2B2E'
  x.lineWidth = 3
  x.strokeRect(20, 24, 56, 34)
  x.strokeRect(110, 24, 56, 34)
  x.strokeRect(110, 84, 56, 34)
  x.beginPath()
  x.moveTo(76, 41)
  x.lineTo(110, 41)
  x.moveTo(138, 58)
  x.lineTo(138, 84)
  x.stroke()
  x.strokeStyle = '#FF5B1F'
  x.beginPath()
  x.moveTo(190, 110)
  for (let i = 0; i < 6; i++) x.lineTo(190 + i * 10, 110 - i * i * 2.4)
  x.stroke()
  x.fillStyle = '#2A2B2E'
  for (let i = 0; i < 3; i++) x.fillRect(186, 28 + i * 14, 46 - i * 8, 4)
  return screenTex(c)
}

const monitorGeo = new RoundedBoxGeometry(0.62, 0.38, 0.04, 2, 0.012)

/* ------------------------------ control room ------------------------------ */

function ControlRoom() {
  const screens = useMemo(
    () =>
      dashboards().map(
        (t) =>
          new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.05, roughness: 0.3 }),
      ),
    [],
  )
  const sign = useMemo(
    () =>
      new THREE.MeshStandardMaterial({ map: signTex(), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }),
    [],
  )
  const sw = 1.42
  const sh = 0.8
  return (
    <group>
      {/* video wall */}
      <group position={[3.65, Y + 2.05, ZW + 0.05]}>
        <Bx s={[3 * sw + 0.2, 2 * sh + 0.2, 0.08]} m={M.graphite} />
        {screens.map((m, i) => (
          <mesh
            key={i}
            geometry={G.plane}
            material={m}
            position={[((i % 3) - 1) * (sw + 0.025), (Math.floor(i / 3) - 0.5) * -(sh + 0.025), 0.042]}
            scale={[sw, sh, 1]}
          />
        ))}
      </group>
      <mesh geometry={G.plane} material={sign} position={[3.65, Y + 3.25, ZW + 0.02]} scale={[2.2, 0.41, 1]} />

      {/* stand-up ops console, facing the wall */}
      <Static>
        <group position={[3.65, Y, -1.25]}>
          <Bx s={[4.6, 0.05, 0.8]} p={[0, 1.02, 0]} m={M.paint} />
          <Bx s={[4.5, 0.85, 0.04]} p={[0, 0.5, 0.36]} m={M.graphite} />
          <Bx s={[0.05, 1.0, 0.72]} p={[-2.25, 0.5, 0]} m={M.graphite} />
          <Bx s={[0.05, 1.0, 0.72]} p={[2.25, 0.5, 0]} m={M.graphite} />
          {[-1.6, -0.55, 0.55, 1.6].map((x, i) => (
            <group key={x} position={[x, 1.05, -0.18]} rotation={[0, (i - 1.5) * 0.12, 0]}>
              <Bx s={[0.05, 0.26, 0.05]} p={[0, 0.13, 0.04]} m={M.graphite} />
              <mesh geometry={monitorGeo} material={M.graphite} position={[0, 0.44, 0]} castShadow />
            </group>
          ))}
        </group>
        {/* plant + lounge corner */}
        <group position={[0.75, Y, -3.85]}>
          <Cy rad={0.22} h={0.45} p={[0, 0.225, 0]} m={M.paintShade} />
          <mesh geometry={G.sphere} material={leaf} scale={[0.42, 0.55, 0.42]} position={[0, 0.85, 0]} castShadow />
          <mesh geometry={G.sphere} material={leaf} scale={[0.3, 0.36, 0.3]} position={[0.18, 1.25, 0.08]} castShadow />
        </group>
        <group position={[6.2, Y, -3.9]}>
          <Bx s={[0.9, 1.8, 0.45]} p={[0, 0.9, 0]} m={M.paintShade} />
          <Bx s={[0.01, 1.7, 0.02]} p={[0, 0.9, 0.23]} m={M.graphite} cast={false} />
        </group>
        <Person position={[2.4, Y, -0.55]} rotationY={Math.PI} skin={3} />
        <Person position={[4.5, Y, -0.6]} rotationY={Math.PI + 0.15} skin={1} hat="hazard" />
        <Person position={[6.1, Y, 1.35]} rotationY={-0.35} skin={2} tablet />
        <Person position={[1.3, Y, 1.0]} rotationY={0.55} skin={0} />
      </Static>
    </group>
  )
}

const leaf = new THREE.MeshStandardMaterial({ color: '#56704A', roughness: 0.9 })

/* ------------------------------ integration lab ------------------------------ */

const BASE: V3 = [11.2, Y + 0.5, -1.7]
const PART_Y = Y + 0.85 + 0.07
const FIX_A: V3 = [10.35, PART_Y, -0.85]
const FIX_B: V3 = [12.05, PART_Y, -0.85]
const HOME: V3 = [11.2, Y + 1.95, -0.85]
const T = 10
const HOV = 0.28

function program(n: number): Waypoint[] {
  const from = n % 2 === 0 ? FIX_A : FIX_B
  const to = n % 2 === 0 ? FIX_B : FIX_A
  return [
    { t: 0, p: HOME, grip: 0 },
    { t: 1.4, p: up(from, HOV), grip: 0, arc: true },
    { t: 2.0, p: from, grip: 0 },
    { t: 2.25, p: from, grip: 1 },
    { t: 2.8, p: up(from, HOV), grip: 1 },
    { t: 4.6, p: up(to, HOV), grip: 1, arc: true },
    { t: 5.2, p: to, grip: 1 },
    { t: 5.45, p: to, grip: 0 },
    { t: 6.0, p: up(to, HOV), grip: 0 },
    { t: 7.4, p: HOME, grip: 0, arc: true },
    { t: T, p: HOME, grip: 0 },
  ]
}

const partGeo = new RoundedBoxGeometry(0.17, 0.14, 0.17, 2, 0.02)

function Lab() {
  const arm = useRef<ArmHandle>(null)
  const part = useRef<THREE.Mesh>(null!)
  const pose = useMemo(newPose, [])
  const cache = useRef<{ n: number; w: Waypoint[] }>({ n: -1, w: [] })
  const board = useMemo(() => new THREE.MeshStandardMaterial({ map: whiteboardTex(), roughness: 0.3 }), [])
  const curtain = useMemo(() => M.glowSignal.clone(), [])

  useFrame(() => {
    const t = sim.t
    const k = Math.floor(t / T)
    const tau = t - k * T
    if (cache.current.n !== k) cache.current = { n: k, w: program(k) }
    samplePath(cache.current.w, tau, BASE, pose)
    arm.current?.apply(pose.x, pose.y, pose.z, 0, pose.grip)
    const from = k % 2 === 0 ? FIX_A : FIX_B
    const to = k % 2 === 0 ? FIX_B : FIX_A
    if (tau < 2.25) part.current.position.set(...from)
    else if (tau < 5.45) part.current.position.set(pose.x, pose.y, pose.z)
    else part.current.position.set(...to)
    curtain.emissiveIntensity = 2.2 + Math.sin(t * 3) * 0.6
  })

  return (
    <group>
      <IndustrialArm ref={arm} model={IRB2600} tool="fingers" position={BASE} livery={LIVERY.lab} />
      <mesh ref={part} geometry={partGeo} material={M.signal} castShadow receiveShadow />
      <Static>
        {/* test stand + fixtures */}
        <Bx s={[0.8, 0.5, 0.8]} p={[BASE[0], Y + 0.25, BASE[2]]} m={M.graphite} />
        <Bx s={[1.0, 0.03, 1.0]} p={[BASE[0], Y + 0.015, BASE[2]]} m={M.steelDark} />
        {[FIX_A, FIX_B].map((f, i) => (
          <group key={i}>
            <Table position={[f[0], Y, f[2]]} w={0.56} d={0.56} h={0.85} />
            <Bx s={[0.3, 0.02, 0.3]} p={[f[0], Y + 0.86, f[2]]} m={M.steelDark} />
          </group>
        ))}
        {/* light curtain at the front of the test cell */}
        {[9.75, 12.65].map((x) => (
          <group key={x}>
            <Bx s={[0.07, 1.45, 0.07]} p={[x, Y + 0.725, 0.35]} m={M.graphite} />
            <Bx s={[0.14, 0.02, 0.14]} p={[x, Y + 0.01, 0.35]} m={M.graphite} />
          </group>
        ))}
        {/* bench with a laptop, tool wall, whiteboard, crate */}
        <Table position={[8.45, Y, 0.95]} w={1.4} d={0.62} h={0.92} />
        <group position={[8.3, Y + 0.93, 0.98]}>
          <Bx s={[0.36, 0.02, 0.25]} m={M.graphite} />
          <group position={[0, 0.01, -0.12]} rotation={[-0.28, 0, 0]}>
            <Bx s={[0.36, 0.24, 0.012]} p={[0, 0.12, 0]} m={M.graphite} />
            <mesh geometry={G.plane} material={MX.screen} position={[0, 0.12, 0.007]} scale={[0.33, 0.2, 1]} />
          </group>
        </group>
        <Bx s={[0.5, 0.12, 0.34]} p={[8.95, Y + 0.98, 0.92]} m={M.tote} />
        <group position={[9.1, Y + 1.95, ZW + 0.03]}>
          <Bx s={[2.1, 1.15, 0.04]} m={M.graphite} />
          <mesh geometry={G.plane} material={board} position={[0, 0, 0.022]} scale={[2.0, 1.05, 1]} />
          <Bx s={[1.6, 0.04, 0.08]} p={[0, -0.6, 0.04]} m={M.aluminium} />
        </group>
        <group position={[13.55, Y + 1.75, ZW + 0.03]}>
          <Bx s={[1.9, 1.2, 0.03]} m={M.graphiteMatte} />
          {Array.from({ length: 10 }, (_, i) => (
            <Bx
              key={i}
              s={[0.05 + (i % 3) * 0.04, 0.22 + ((i * 7) % 4) * 0.06, 0.03]}
              p={[-0.75 + (i % 5) * 0.37, i < 5 ? 0.25 : -0.25, 0.03]}
              m={i % 4 === 0 ? M.signal : M.steel}
            />
          ))}
        </group>
        <Bx s={[2.2, 0.9, 0.6]} p={[13.6, Y + 0.45, ZW + 0.32]} m={M.paintShade} />
        <Crate position={[14.0, Y, 1.0]} rotationY={-0.12} open />
        <Person position={[8.3, Y, 1.62]} rotationY={Math.PI} skin={2} />
        <Person position={[13.3, Y, -0.2]} rotationY={-Math.PI / 2 - 0.4} skin={1} tablet />
      </Static>
      <group position={[10.25, Y, 0.35]}>
        <mesh geometry={G.box} material={curtain} scale={[0.012, 1.3, 0.012]} position={[-0.46, 0.72, 0.04]} />
      </group>
      <group position={[12.65, Y, 0.35]}>
        <mesh geometry={G.box} material={curtain} scale={[0.012, 1.3, 0.012]} position={[0, 0.72, 0.04]} />
      </group>
    </group>
  )
}

export function Upstairs() {
  return (
    <group>
      <ControlRoom />
      <Lab />
    </group>
  )
}
