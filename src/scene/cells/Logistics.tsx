import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Bx, FloorQuad, M, MX, Static } from '../kit'
import { AmrModel, LoadedPallet, Person, Rack, type PersonHandle } from '../props'
import { AMR, sim } from '../sim'

/*
 * Cell 04 — intralogistics. AMRs run the front aisle the length of the plant,
 * between the cells, the racking bay and the dock. Finished pallets from cell 01
 * wait in the bay; one robot sits on its charger.
 */

/** Rounded-rectangle loop along the front aisle (world coords). */
function loopCurve() {
  const x0 = -14.1
  const x1 = 14.3
  const z0 = 1.35
  const z1 = 2.75
  const r = 0.65
  const pts: THREE.Vector3[] = []
  const corner = (cx: number, cz: number, a0: number) => {
    for (let i = 0; i <= 6; i++) {
      const a = a0 + (i / 6) * (Math.PI / 2)
      pts.push(new THREE.Vector3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r))
    }
  }
  corner(x1 - r, z0 + r, -Math.PI / 2)
  corner(x1 - r, z1 - r, 0)
  corner(x0 + r, z1 - r, Math.PI / 2)
  corner(x0 + r, z0 + r, Math.PI)
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal')
}

const LOADS = ['tote', 'boxes', 'none', 'tote', 'boxes'] as const
/** one more sits on its charger in the bay */
const COUNT = AMR.COUNT - 1
const WALK = { x0: -4.8, span: 10.6, z: 0.85 }

export function Logistics() {
  const curve = useMemo(loopCurve, [])
  const len = useMemo(() => curve.getLength(), [curve])
  const amrs = useRef<(THREE.Group | null)[]>([])
  const walker = useRef<PersonHandle>(null)
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), d: new THREE.Vector3() }), [])
  const lane = useMemo(() => {
    const t = TX_DASH()
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1 })
  }, [])

  useFrame(() => {
    const t = sim.t
    for (let i = 0; i < COUNT; i++) {
      const g = amrs.current[i]
      if (!g) continue
      // gentle speed variation so the fleet doesn't look like a carousel
      const s = (t * AMR.SPEED + i * (len / COUNT) + Math.sin(t * 0.35 + i * 1.7) * 0.9) / len
      const u = ((s % 1) + 1) % 1
      curve.getPointAt(u, tmp.p)
      curve.getTangentAt(u, tmp.d)
      g.position.set(tmp.p.x, 0, tmp.p.z)
      g.rotation.y = Math.atan2(-tmp.d.z, tmp.d.x)
    }
    const w = walker.current
    if (w) {
      // ping-pong along the walkway in front of the cells
      const speed = 1.1
      const leg = WALK.span / speed
      const period = leg * 2 + 1.6
      const ph = ((t % period) + period) % period
      const half = leg + 0.8
      let x: number
      let facing: number
      if (ph < leg) {
        x = WALK.x0 + ph * speed
        facing = Math.PI / 2
      } else if (ph < half) {
        x = WALK.x0 + WALK.span
        facing = Math.PI / 2 + ((ph - leg) / 0.8) * Math.PI
      } else if (ph < half + leg) {
        x = WALK.x0 + WALK.span - (ph - half) * speed
        facing = -Math.PI / 2
      } else {
        x = WALK.x0
        facing = -Math.PI / 2 + ((ph - half - leg) / 0.8) * Math.PI
      }
      const moving = ph < leg || (ph >= half && ph < half + leg)
      const swing = moving ? Math.sin(t * 7.2) * 0.42 : 0
      w.root.position.x = x
      w.root.rotation.y = facing
      w.legL.rotation.x = swing
      w.legR.rotation.x = -swing
      w.armL.rotation.x = -swing * 0.7
      w.armR.rotation.x = swing * 0.7
      w.root.position.y = moving ? Math.abs(Math.cos(t * 7.2)) * 0.03 : 0
    }
  })

  return (
    <group>
      {Array.from({ length: COUNT }, (_, i) => (
        <AmrModel key={i} load={LOADS[i % LOADS.length]} ref={(g) => void (amrs.current[i] = g)} />
      ))}
      {/* one on its charger */}
      <group position={[13.75, 0, -1.55]} rotation={[0, Math.PI, 0]}>
        <AmrModel load="none" />
      </group>

      <Static>
        {/* aisle lane markings */}
        <FloorQuad x={0.1} z={1.0} w={29.4} d={0.07} m={MX.lineYellow} />
        <FloorQuad x={0.1} z={3.1} w={29.4} d={0.07} m={MX.lineYellow} />
        <FloorQuad x={0.1} z={2.05} w={27} d={0.05} m={lane} />

        {/* racking bay */}
        <Rack position={[12.0, 0, -3.85]} bays={3} levels={3} />
        <FloorQuad x={12.0} z={-3.25} w={4.6} d={0.06} m={MX.lineYellow} />
        <LoadedPallet position={[10.35, 0, -1.55]} layers={3} />
        <LoadedPallet position={[11.75, 0, -1.55]} layers={2} rotationY={0.03} />
        <group position={[14.55, 0, -1.55]}>
          <Bx s={[0.3, 0.6, 0.62]} p={[0, 0.3, 0]} m={M.graphite} />
          <Bx s={[0.02, 0.1, 0.3]} p={[-0.16, 0.42, 0]} m={M.glowGreen} cast={false} />
        </group>
        <FloorQuad x={13.9} z={-1.55} w={1.6} d={1.1} m={MX.hatch} />
        <Person position={[12.7, 0, -2.75]} rotationY={Math.PI} skin={3} hat="hazard" />
      </Static>

      {/* someone walking the walkway */}
      <Person ref={walker} position={[WALK.x0, 0, WALK.z]} skin={2} />
    </group>
  )
}

let dashTex: THREE.Texture | null = null
function TX_DASH() {
  if (dashTex) return dashTex
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 8
  const x = c.getContext('2d')!
  x.fillStyle = 'rgba(42,43,46,0.55)'
  x.fillRect(0, 0, 30, 8)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(27 / 0.7, 1)
  t.colorSpace = THREE.SRGBColorSpace
  dashTex = t
  return t
}
