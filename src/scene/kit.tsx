import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useLayoutEffect, useRef, type ReactNode } from 'react'

export type V3 = [number, number, number]

/* ------------------------------------------------------------------ */
/* Palette — the floor is a warm architectural model: paper, concrete, */
/* off-white machines, graphite joints and one signal-orange accent.   */
/* ------------------------------------------------------------------ */

export const COL = {
  paper: '#F3F1EC',
  paint: '#F1EFEA',
  paintShade: '#DEDAD2',
  graphite: '#2A2B2E',
  signal: '#FF5B1F',
  hazard: '#EDBE2C',
  steel: '#B9BDC1',
  concrete: '#C9C2B6',
  floor: '#D3CDC2',
  wall: '#DCD7CE',
  cardboard: '#C79E70',
  wood: '#CDAE86',
}

const std = (color: string, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra })

const glow = (color: string, intensity = 3) =>
  new THREE.MeshStandardMaterial({ color: '#000000', emissive: color, emissiveIntensity: intensity, toneMapped: false })

export const M = {
  paint: new THREE.MeshPhysicalMaterial({
    color: COL.paint,
    roughness: 0.36,
    clearcoat: 0.5,
    clearcoatRoughness: 0.28,
  }),
  paintShade: std(COL.paintShade, 0.55),
  graphite: std(COL.graphite, 0.5, 0.25),
  graphiteMatte: std('#232427', 0.85, 0.05),
  rubber: std('#141416', 0.92),
  signal: std(COL.signal, 0.4),
  hazard: std(COL.hazard, 0.55),
  steel: std(COL.steel, 0.3, 0.8),
  steelDark: std('#73787E', 0.38, 0.7),
  aluminium: std('#CED1D4', 0.32, 0.55),
  cardboard: std(COL.cardboard, 0.82),
  tape: std('#DCC29B', 0.42),
  wood: std(COL.wood, 0.86),
  woodDark: std('#AF9069', 0.86),
  concrete: std(COL.concrete, 0.95),
  slabSide: std('#B3AB9E', 0.95),
  wall: std(COL.wall, 0.92),
  wallDark: std('#CFCAC0', 0.92),
  interior: std('#2E3034', 0.85),
  darkGlass: new THREE.MeshPhysicalMaterial({ color: '#2b3135', roughness: 0.08, metalness: 0.1, clearcoat: 1 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: '#C9D6DC',
    roughness: 0.05,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  }),
  poly: new THREE.MeshStandardMaterial({
    color: '#E4ECEE',
    roughness: 0.12,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
  tote: std('#59636D', 0.62),
  toteSignal: std('#E8541E', 0.55),
  jar: std('#F6F5F1', 0.3),
  jarCap: std(COL.signal, 0.35),
  pants: std('#2F3542', 0.85),
  sleeve: std('#3A3F4A', 0.8),
  vest: std('#FF6A2B', 0.62),
  reflective: std('#EDEDED', 0.25, 0.2),
  helmet: std('#F7F6F2', 0.3),
  helmetHazard: std(COL.hazard, 0.38),
  skin: [std('#C89A7A', 0.6), std('#8D5F43', 0.6), std('#E2BC9C', 0.6), std('#A8765A', 0.6)],
  glowSignal: glow(COL.signal, 4),
  glowWhite: glow('#FFF4E2', 2.2),
  glowGreen: glow('#41D37E', 3),
  offRed: std('#5E2A24', 0.4),
  offAmber: std('#6B5420', 0.4),
  offGreen: std('#24533A', 0.4),
  /* section-model shell */
  ink: std('#26272A', 0.8, 0.05),
  roofTop: std('#B9B3A8', 0.92),
  ceiling: std('#E4DFD6', 0.92),
  upperFloor: std('#D2CBBF', 0.78),
  glowWarm: glow('#FFD2A1', 1.25),
  glowLamp: glow('#FFF1DC', 2.4),
  solar: new THREE.MeshPhysicalMaterial({ color: '#1E2733', roughness: 0.22, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 }),
  whiteboard: std('#F8F7F3', 0.28),
  red: std('#C9382C', 0.45),
  cone: std('#FF6A2B', 0.62),
}

/* ------------------------------ geometry ------------------------------ */

export const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 32),
  cyl12: new THREE.CylinderGeometry(1, 1, 1, 12),
  sphere: new THREE.SphereGeometry(1, 28, 18),
  hemi: new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  plane: new THREE.PlaneGeometry(1, 1),
  capsule: new THREE.CapsuleGeometry(1, 1, 6, 14),
  cone: new THREE.ConeGeometry(1, 1, 24),
  carton: new RoundedBoxGeometry(0.38, 0.26, 0.3, 2, 0.014),
  billet: new THREE.CylinderGeometry(0.055, 0.055, 0.13, 24),
  jar: new THREE.CylinderGeometry(0.062, 0.062, 0.13, 22),
  jarCap: new THREE.CylinderGeometry(0.052, 0.052, 0.035, 22),
}

/* ------------------------------ textures ------------------------------ */

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

function tex(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

function rand(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export { rand }

export const TX = (() => {
  // conveyor belt: dark rubber with faint cleats
  const [bc, b] = canvas(256, 64)
  b.fillStyle = '#26272a'
  b.fillRect(0, 0, 256, 64)
  b.fillStyle = 'rgba(255,255,255,0.055)'
  for (let x = 0; x < 256; x += 32) b.fillRect(x, 0, 3, 64)
  const belt = tex(bc)

  // epoxy concrete floor with saw-cut joints every 3m (texture maps 30m x 8m)
  const FW = 30
  const FD = 8
  const W = 2048
  const H = Math.round((W * FD) / FW)
  const [fc, f] = canvas(W, H)
  f.fillStyle = COL.floor
  f.fillRect(0, 0, W, H)
  const r = rand(7)
  for (let i = 0; i < 16000; i++) {
    const g = r() > 0.5 ? 255 : 120
    f.fillStyle = `rgba(${g},${g - 6},${g - 14},${0.025 + r() * 0.035})`
    f.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3)
  }
  for (let i = 0; i < 40; i++) {
    f.fillStyle = `rgba(150,140,125,${0.015 + r() * 0.02})`
    f.beginPath()
    f.ellipse(r() * W, r() * H, 30 + r() * 120, 20 + r() * 80, r() * 3, 0, Math.PI * 2)
    f.fill()
  }
  f.strokeStyle = 'rgba(100,92,80,0.28)'
  f.lineWidth = 1.5
  const ppm = W / FW
  for (let x = 3; x < FW; x += 3) {
    f.beginPath()
    f.moveTo(x * ppm, 0)
    f.lineTo(x * ppm, H)
    f.stroke()
  }
  for (let z = 1; z < FD; z += 3) {
    f.beginPath()
    f.moveTo(0, z * ppm)
    f.lineTo(W, z * ppm)
    f.stroke()
  }
  const floor = tex(fc)
  floor.wrapS = floor.wrapT = THREE.ClampToEdgeWrapping

  // ribbed metal cladding for walls
  const [cc, c] = canvas(64, 8)
  const grd = c.createLinearGradient(0, 0, 64, 0)
  grd.addColorStop(0, '#dcd7ce')
  grd.addColorStop(0.42, '#e6e2da')
  grd.addColorStop(0.5, '#c4beb3')
  grd.addColorStop(0.62, '#d5d0c6')
  grd.addColorStop(1, '#dcd7ce')
  c.fillStyle = grd
  c.fillRect(0, 0, 64, 8)
  const cladding = tex(cc)

  // safety hatch (yellow / graphite diagonals)
  const [hc, h] = canvas(128, 128)
  h.fillStyle = COL.hazard
  h.fillRect(0, 0, 128, 128)
  h.fillStyle = '#2a2b2e'
  for (let i = -128; i < 256; i += 48) {
    h.beginPath()
    h.moveTo(i, 0)
    h.lineTo(i + 22, 0)
    h.lineTo(i + 22 - 128, 128)
    h.lineTo(i - 128, 128)
    h.closePath()
    h.fill()
  }
  const hatch = tex(hc)

  // dashed lane line
  const [dc, d] = canvas(64, 8)
  d.fillStyle = '#ffffff'
  d.fillRect(0, 0, 36, 8)
  const dash = tex(dc)

  // FIELDWORKS wordmark for arm decals
  const [lc, l] = canvas(512, 64)
  l.fillStyle = '#2a2b2e'
  l.font = '600 44px "Archivo", "Helvetica Neue", Arial, sans-serif'
  l.textBaseline = 'middle'
  l.fillText('FIELDWORKS', 8, 34)
  l.fillStyle = COL.signal
  l.fillRect(400, 18, 30, 30)
  const label = tex(lc)

  // little HMI screen
  const [sc, s] = canvas(256, 160)
  s.fillStyle = '#121416'
  s.fillRect(0, 0, 256, 160)
  s.fillStyle = '#ff5b1f'
  s.fillRect(14, 14, 60, 8)
  s.fillStyle = 'rgba(255,255,255,0.75)'
  for (let i = 0; i < 4; i++) s.fillRect(14, 36 + i * 16, 90 + ((i * 37) % 60), 5)
  s.strokeStyle = '#41d37e'
  s.lineWidth = 3
  s.beginPath()
  for (let x = 0; x <= 110; x += 10) s.lineTo(132 + x, 110 - Math.sin(x * 0.09) * 18 - x * 0.25)
  s.stroke()
  s.fillStyle = 'rgba(255,255,255,0.12)'
  s.fillRect(14, 128, 228, 16)
  s.fillStyle = '#41d37e'
  s.fillRect(14, 128, 170, 16)
  const screen = tex(sc)

  return { belt, floor, cladding, hatch, dash, label, screen }
})()

export const floorNumber = (txt: string) => {
  const [c, x] = canvas(256, 256)
  x.fillStyle = 'rgba(42,43,46,0.85)'
  x.font = '700 150px "Archivo", "Helvetica Neue", Arial, sans-serif'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillText(txt, 128, 140)
  const t = tex(c)
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
  return t
}

export const MX = {
  floor: new THREE.MeshStandardMaterial({ map: TX.floor, roughness: 0.82 }),
  cladding: (() => {
    const t = TX.cladding.clone()
    t.repeat.set(26 / 0.6, 1)
    t.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0.05 })
  })(),
  claddingSide: (() => {
    const t = TX.cladding.clone()
    t.repeat.set(10 / 0.6, 1)
    t.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0.05 })
  })(),
  hatch: new THREE.MeshStandardMaterial({ map: TX.hatch, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }),
  label: new THREE.MeshStandardMaterial({ map: TX.label, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }),
  screen: new THREE.MeshStandardMaterial({
    color: '#000',
    emissive: '#ffffff',
    emissiveMap: TX.screen,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  }),
  lineYellow: new THREE.MeshStandardMaterial({ color: COL.hazard, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1 }),
  lineWhite: new THREE.MeshStandardMaterial({ color: '#FBFAF7', roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1 }),
}

/* ------------------------------ primitives ------------------------------ */

interface PrimProps {
  p?: V3
  r?: V3
  m: THREE.Material
  cast?: boolean
  recv?: boolean
}

/** Box of size `s` centered at `p`. */
export function Bx({ s, p, r, m, cast = true, recv = true }: PrimProps & { s: V3 }) {
  return <mesh geometry={G.box} material={m} scale={s} position={p} rotation={r} castShadow={cast} receiveShadow={recv} />
}

/** Cylinder (Y axis) radius `rad`, height `h`. Pass axis to lay it along X or Z. */
export function Cy({
  rad,
  h,
  p,
  r,
  m,
  axis = 'y',
  lo = false,
  cast = true,
  recv = true,
}: PrimProps & { rad: number; h: number; axis?: 'x' | 'y' | 'z'; lo?: boolean }) {
  const rot: V3 = r ?? (axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0])
  return (
    <mesh
      geometry={lo ? G.cyl12 : G.cyl}
      material={m}
      scale={[rad, h, rad]}
      position={p}
      rotation={rot}
      castShadow={cast}
      receiveShadow={recv}
    />
  )
}

/** Flat decal lying on the floor. */
export function FloorQuad({
  x,
  z,
  w,
  d,
  m,
  y = 0.004,
  rot = 0,
}: {
  x: number
  z: number
  w: number
  d: number
  m: THREE.Material
  y?: number
  rot?: number
}) {
  return (
    <mesh geometry={G.plane} material={m} position={[x, y, z]} rotation={[-Math.PI / 2, 0, rot]} scale={[w, d, 1]} receiveShadow />
  )
}

/** Rectangle outline painted on the floor. */
export function FloorRect({
  x0,
  z0,
  x1,
  z1,
  w = 0.07,
  m = MX.lineYellow,
}: {
  x0: number
  z0: number
  x1: number
  z1: number
  w?: number
  m?: THREE.Material
}) {
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  const lx = Math.abs(x1 - x0)
  const lz = Math.abs(z1 - z0)
  return (
    <group>
      <FloorQuad x={cx} z={z0} w={lx + w} d={w} m={m} />
      <FloorQuad x={cx} z={z1} w={lx + w} d={w} m={m} />
      <FloorQuad x={x0} z={cz} w={w} d={lz} m={m} />
      <FloorQuad x={x1} z={cz} w={w} d={lz} m={m} />
    </group>
  )
}

export function Group({ children, p, r }: { children: ReactNode; p?: V3; r?: V3 }) {
  return (
    <group position={p} rotation={r}>
      {children}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Static: bakes a subtree of fixed props into one mesh per material.   */
/* The floor is ~1k little primitives; fences, racking and the shell    */
/* never move, so they shouldn't cost a draw call (and a shadow-pass    */
/* draw call) each. Children stay mounted but hidden, so React owns     */
/* them as usual and unmounting restores everything.                    */
/* ------------------------------------------------------------------ */

const KEEP = new Set(['position', 'normal', 'uv'])
const _m = new THREE.Matrix4()

export function Static({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null!)
  useLayoutEffect(() => {
    const root = ref.current
    root.updateWorldMatrix(true, true)
    const inv = root.matrixWorld.clone().invert()
    const buckets = new Map<string, { mat: THREE.Material; cast: boolean; recv: boolean; geos: THREE.BufferGeometry[] }>()
    const sources: THREE.Mesh[] = []
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh || !mesh.visible || Array.isArray(mesh.material)) return
      const geo = mesh.geometry.clone()
      for (const name of Object.keys(geo.attributes)) if (!KEEP.has(name)) geo.deleteAttribute(name)
      const n = geo.attributes.position.count
      if (!geo.attributes.normal) geo.computeVertexNormals()
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
      if (!geo.index) geo.setIndex(Array.from({ length: n }, (_, i) => i))
      geo.clearGroups()
      _m.multiplyMatrices(inv, mesh.matrixWorld)
      geo.applyMatrix4(_m)
      if (_m.determinant() < 0) {
        // mirrored transform: keep front faces facing out
        const idx = geo.index!
        for (let i = 0; i < idx.count; i += 3) {
          const a = idx.getX(i + 1)
          idx.setX(i + 1, idx.getX(i + 2))
          idx.setX(i + 2, a)
        }
      }
      const key = `${mesh.material.uuid}|${mesh.castShadow}|${mesh.receiveShadow}`
      let b = buckets.get(key)
      if (!b) buckets.set(key, (b = { mat: mesh.material, cast: mesh.castShadow, recv: mesh.receiveShadow, geos: [] }))
      b.geos.push(geo)
      sources.push(mesh)
    })
    const baked: THREE.Mesh[] = []
    for (const b of buckets.values()) {
      const g = mergeGeometries(b.geos, false)
      b.geos.forEach((x) => x.dispose())
      if (!g) continue
      const mesh = new THREE.Mesh(g, b.mat)
      mesh.castShadow = b.cast
      mesh.receiveShadow = b.recv
      baked.push(mesh)
    }
    if (baked.length !== buckets.size) {
      // something didn't merge — leave the originals alone rather than drop geometry
      baked.forEach((m) => m.geometry.dispose())
      return
    }
    sources.forEach((m) => (m.visible = false))
    baked.forEach((m) => root.add(m))
    return () => {
      baked.forEach((m) => {
        root.remove(m)
        m.geometry.dispose()
      })
      sources.forEach((m) => (m.visible = true))
    }
  }, [])
  return <group ref={ref}>{children}</group>
}
