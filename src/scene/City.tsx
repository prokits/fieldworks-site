import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { COL } from './kit'
import { AERIAL_AZ, reveal } from './reveal'

/*
 * The neighbourhood round the plant, for the opening aerial shot: a low-poly town on an 11 m street grid
 * (Kenney's CC0 city, road, suburban and car kits, packed into city.glb). Its colours are thrown away and
 * it's lifted toward white, so the drawing pass inks it as a grey context model. Shops and workshops by the
 * plant, offices and the odd tower further out, and nothing tall between the camera and the plant. Street
 * lights and trees line the pavements, cars drive the long streets and park in lots by the plant.
 *
 * The plant itself is wrapped in a signal-orange massing shell, so the aerial reads it as the one building
 * that matters, and the section's open front isn't seen yet.
 *
 * When the camera dives in, the shell drops into the base board and the town sinks into the ground, nearest
 * first; then the ground falls away from the board, and the camera lands on the section with nothing left
 * round it. Everything here is on layer 1, which the contact-shadow bake and the pointer rays don't see.
 */

const URL = `${import.meta.env.BASE_URL}models/city.glb`

/** the plant's own lot: two rows of five city cells, streets on every side */
export const SITE = { x0: -27.5, x1: 27.5, z0: -12.4, z1: 9.6 }
/** the haze: where it starts, and where the town has faded out, measured from the plant */
export const HAZE: [number, number] = [46, 132]
/** the middle of the plant, in plan */
export const PLANT: [number, number] = [0, -1.4]

/** one city cell, in metres; a Kenney tile is one unit */
const T = 11
/** z of the row of cells the plant stands on */
const Z0 = -6.9
/** cells out from the plant, each way */
const N = 12
/** nothing placed past this (it'd be lost in the haze) */
const RADIUS = 140
/** how long each thing takes to sink, as a share of the dive */
const SINK = 0.28
/** Kenney draws its cars bigger than its buildings: metres per car-kit unit */
const CAR = 1.6
/** the plant's base board (Building.tsx); the ground has a hole cut for it */
const BOARD = { x0: -24.5, x1: 24.5, z0: -6.2, z1: 3.4 }
/** the ground sits just under the board's top, and falls away at the end of the dive */
const GROUND = -0.03
const GROUND_FALL: [number, number] = [0.76, 0.92]
/** the shell drops into the board early in the dive */
const SHELL_SINK: [number, number] = [0.1, 0.4]

const SHOPS = ['building-a', 'building-b', 'building-c', 'building-d', 'building-f', 'building-g', 'building-h'] as const
const TOWERS = ['skyscraper-a', 'skyscraper-c', 'skyscraper-e'] as const
const SLIMS = ['tower-a', 'tower-b', 'tower-d', 'tower-e', 'tower-h', 'tower-k'] as const
const WIDES = ['wide-a', 'wide-b'] as const
const TREES = ['tree-large', 'tree-small'] as const
/** sedans most often */
const CARS = ['car-sedan', 'car-sedan', 'car-van', 'car-delivery'] as const
const ROADS = ['road-straight', 'road-crossroad', 'road-intersection', 'road-crossing'] as const

const KEYS = [...SHOPS, 'building-e', ...TOWERS, ...SLIMS, ...WIDES, ...ROADS, 'light', ...TREES, 'car-sedan', 'car-van', 'car-delivery'] as const
type Key = (typeof KEYS)[number]

/** each kit's greys, as [floor, range]: the town is lifted toward white, the streets kept darker so they read */
const toneOf = (key: Key): [number, number] =>
  key.startsWith('road') || key === 'light' ? [0.04, 0.5] : key.startsWith('tree') ? [0.42, 0.58] : [0.5, 0.5]

/* ------------------------------------------------------------------ */
/* models                                                             */
/* ------------------------------------------------------------------ */

interface Model {
  geometry: THREE.BufferGeometry
  material: THREE.Material
  size: THREE.Vector3
}

const _m = new THREE.Matrix4()
const _v = new THREE.Vector3()

/** float32, non-quantised copy of a mesh's geometry with `matrix` applied */
function bake(src: THREE.BufferGeometry, matrix: THREE.Matrix4) {
  const g = new THREE.BufferGeometry()
  for (const name of ['position', 'normal', 'uv']) {
    const a = src.getAttribute(name)
    if (!a) continue
    const n = a.itemSize
    const out = new Float32Array(a.count * n)
    for (let i = 0; i < a.count; i++) {
      out[i * n] = a.getX(i)
      if (n > 1) out[i * n + 1] = a.getY(i)
      if (n > 2) out[i * n + 2] = a.getZ(i)
    }
    g.setAttribute(name, new THREE.BufferAttribute(out, n))
  }
  if (src.index) g.setIndex(new THREE.BufferAttribute(src.index.array.slice(), 1))
  g.applyMatrix4(matrix)
  if (!g.getAttribute('normal')) g.computeVertexNormals()
  return g
}

/** the kit's palette texture, kept for its light and dark, with the colour taken out and lifted toward white */
function grey(src: THREE.Material, [floor, range]: [number, number]) {
  const m = new THREE.MeshStandardMaterial({ map: (src as THREE.MeshStandardMaterial).map, roughness: 0.9, metalness: 0 })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTone = { value: new THREE.Vector2(floor, range) }
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec2 uTone;\nvoid main() {').replace(
      '#include <map_fragment>',
      `#include <map_fragment>
  diffuseColor.rgb = vec3(uTone.x + uTone.y * sqrt(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))));`,
    )
  }
  // the tone is a uniform, so every kit shares one program
  m.customProgramCacheKey = () => 'city-grey'
  return m
}

/** one model as a single geometry, centred in plan and stood on the ground (a street light keeps its pole on the origin) */
function extract(scene: THREE.Object3D, key: Key, materials: Map<THREE.Material, THREE.Material>): Model {
  const root = scene.getObjectByName(key)
  if (!root) throw new Error(`city.glb has no "${key}"`)
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  const parts: THREE.BufferGeometry[] = []
  let source = null as THREE.Material | null
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh || Array.isArray(mesh.material)) return
    _m.multiplyMatrices(inv, mesh.matrixWorld)
    parts.push(bake(mesh.geometry, _m))
    source = mesh.material
  })
  if (!source || !parts.length) throw new Error(`city.glb "${key}" has no mesh`)
  const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts)
  if (!geometry) throw new Error(`city.glb "${key}" won't merge`)
  if (parts.length > 1) for (const p of parts) p.dispose()

  geometry.computeBoundingBox()
  const box = geometry.boundingBox!
  const c = box.getCenter(new THREE.Vector3())
  const keep = key === 'light'
  geometry.translate(keep ? 0 : -c.x, -box.min.y, keep ? 0 : -c.z)
  const size = box.getSize(new THREE.Vector3())

  let material = materials.get(source)
  if (!material) {
    material = grey(source, toneOf(key))
    materials.set(source, material)
  }
  return { geometry, material, size }
}

/* ------------------------------------------------------------------ */
/* layout                                                             */
/* ------------------------------------------------------------------ */

/** small, fast, seeded: the same town on every load */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** one placed model: where, which way it faces (its front is +z), its scale, how far to sink it, and when */
interface Item {
  key: Key
  x: number
  z: number
  y: number
  rot: number
  s: number
  h: number
  at: number
}

/** a car driving one lane of a long street: along x (axis 0) or z (axis 1), on the line at `line` */
interface Car {
  key: Key
  axis: 0 | 1
  line: number
  dir: 1 | -1
  v: number
  o: number
  h: number
}

const DIRS: [number, number][] = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
]

/** half the length of a street: cars wrap round from one end to the other, out in the haze */
const REACH = (N + 0.5) * T

const distOf = (x: number, z: number) => Math.hypot(x - PLANT[0], z - PLANT[1])
/** nearest first, so the camera has room to come down */
const sinkAt = (d: number) => 0.02 + 0.42 * Math.pow(Math.min(d / RADIUS, 1), 0.85)

function layout(size: (key: Key) => THREE.Vector3, seed: number) {
  const r = mulberry32(seed)
  const pick = <V,>(a: readonly V[]) => a[Math.floor(r() * a.length)]

  // the street grid: a street right round the plant's lot, one up to its front and back, then blocks of
  // two to four cells across and two or three deep
  const cols = new Set([-3, 3])
  const rows = new Set([-1, 2])
  for (let i = 3; i < N + 2; ) cols.add((i += 3 + Math.floor(r() * 3)))
  for (let i = -3; i > -N - 2; ) cols.add((i -= 3 + Math.floor(r() * 3)))
  for (let j = 2; j < N + 2; ) rows.add((j += 3 + Math.floor(r() * 2)))
  for (let j = -1; j > -N - 2; ) rows.add((j -= 3 + Math.floor(r() * 2)))

  const site = (i: number, j: number) => i >= -2 && i <= 2 && j >= 0 && j <= 1
  const road = (i: number, j: number) => !site(i, j) && (cols.has(i) || rows.has(j) || (i === 0 && (j < -1 || j > 2)))
  const degree = (i: number, j: number) => +road(i, j + 1) + +road(i, j - 1) + +road(i + 1, j) + +road(i - 1, j)
  const junction = (i: number, j: number) => road(i, j) && degree(i, j) > 2
  const cx = (i: number) => i * T
  const cz = (j: number) => Z0 + j * T
  const inRange = (i: number, j: number) => Math.abs(i) <= N && Math.abs(j - 0.5) <= N && distOf(cx(i), cz(j)) < RADIUS

  // the camera's heading in plan, partway through its opening move; anything on that side of the plant is
  // kept low enough to see over
  const vx = Math.sin(AERIAL_AZ + 0.15)
  const vz = Math.cos(AERIAL_AZ + 0.15)
  const capOf = (x: number, z: number) => {
    const dx = x - PLANT[0]
    const dz = z - PLANT[1]
    const d = Math.hypot(dx, dz)
    const along = dx * vx + dz * vz
    const across = Math.abs(dx * vz - dz * vx)
    let cap = d < 40 ? 15 : d < 75 ? 26 : Infinity
    if (along > 0 && across < 26 + 0.5 * along) cap = Math.min(cap, 8 + 0.5 * along)
    return cap
  }

  const items: Item[] = []
  const add = (key: Key, x: number, z: number, rot: number, s: number, y = 0) => {
    const at = sinkAt(distOf(x, z)) + r() * 0.04
    items.push({ key, x, z, y, rot, s, h: size(key).y * s + y, at })
  }
  /** a model's footprint scale to fit `room` units, and its height at that scale */
  const fit = (key: Key, room: number) => {
    const z = size(key)
    return Math.min(1, room / Math.max(z.x, z.z)) * (0.94 + r() * 0.06)
  }

  /* streets, with lights and trees on the pavements */
  const PAVE = 0.45 * T
  const KERB = 0.02 * T
  for (let j = -N; j <= N + 1; j++) {
    for (let i = -N; i <= N; i++) {
      if (!road(i, j) || !inRange(i, j)) continue
      const x = cx(i)
      const z = cz(j)
      const n = road(i, j + 1)
      const s = road(i, j - 1)
      const e = road(i + 1, j)
      const w = road(i - 1, j)
      const deg = +n + +s + +e + +w
      if (deg > 3) {
        add('road-crossroad', x, z, 0, T)
        continue
      }
      if (deg === 3) {
        // the T tile is closed on its +z side: turn that side to the missing street
        const [fx, fz] = !n ? [0, 1] : !s ? [0, -1] : !e ? [1, 0] : [-1, 0]
        add('road-intersection', x, z, Math.atan2(fx, fz), T)
        continue
      }
      const alongX = e || w
      const rot = alongX ? 0 : Math.PI / 2
      const byJunction = alongX ? junction(i + 1, j) || junction(i - 1, j) : junction(i, j + 1) || junction(i, j - 1)
      if (byJunction && distOf(x, z) < 80 && r() < 0.7) {
        add('road-crossing', x, z, rot, T)
        continue
      }
      add('road-straight', x, z, rot, T)

      // a light on one pavement, alternating down the street, its arm out over the road; trees opposite
      const side = ((i + j) & 1) === 0 ? 1 : -1
      if (r() < 0.6) {
        if (alongX) add('light', x, z + side * PAVE, side > 0 ? 0 : Math.PI, T, KERB)
        else add('light', x + side * PAVE, z, (side * Math.PI) / 2, T, KERB)
      }
      for (const k of [-1, 1]) {
        if (r() > (k === side ? 0.25 : 0.7)) continue
        const a = (r() - 0.5) * 0.6 * T
        const tree = pick(TREES)
        if (alongX) add(tree, x + a, z - k * PAVE, r() * 6.28, T * (0.8 + r() * 0.25), KERB)
        else add(tree, x - k * PAVE, z + a, r() * 6.28, T * (0.8 + r() * 0.25), KERB)
      }
    }
  }

  /* blocks */
  const used = new Set<string>()
  const id = (i: number, j: number) => `${i},${j}`
  const free = (i: number, j: number) => inRange(i, j) && !road(i, j) && !site(i, j) && !used.has(id(i, j))

  const park = (x: number, z: number, n: number) => {
    for (let k = 0; k < n; k++) {
      const tree = pick(TREES)
      add(tree, x + (r() - 0.5) * 0.7 * T, z + (r() - 0.5) * 0.7 * T, r() * 6.28, T * (0.85 + r() * 0.3))
    }
  }
  /** two rows of bays at right angles to the street, some empty */
  const lot = (x: number, z: number, fx: number, fz: number) => {
    const px = fz
    const pz = -fx
    for (const row of [-1, 1]) {
      for (let k = -1.5; k <= 1.5; k++) {
        if (r() < 0.3) continue
        const along = row * 0.2 * T
        const across = k * 2.7
        const key = pick(CARS)
        const nose = r() < 0.5 ? 1 : -1
        add(key, x + fx * along + px * across, z + fz * along + pz * across, Math.atan2(fx * nose, fz * nose), CAR)
      }
    }
    if (r() < 0.6) park(x - fx * 0.42 * T, z - fz * 0.42 * T, 1)
  }

  for (let j = -N; j <= N + 1; j++) {
    for (let i = -N; i <= N; i++) {
      if (!free(i, j)) continue
      used.add(id(i, j))
      const x = cx(i)
      const z = cz(j)
      const d = distOf(x, z)
      const cap = capOf(x, z)
      const streets = DIRS.filter(([fx, fz]) => road(i + fx, j + fz))
      const [fx, fz] = streets.length ? pick(streets) : pick(DIRS)
      const rot = Math.atan2(fx, fz)
      const u = r()

      // a tower on four cells
      if (cap > 46 && d > 62 && u < 0.3 && free(i + 1, j) && free(i, j + 1) && free(i + 1, j + 1)) {
        used.add(id(i + 1, j)).add(id(i, j + 1)).add(id(i + 1, j + 1))
        const key = pick(TOWERS)
        add(key, x + T / 2, z + T / 2, rot, T * fit(key, 1.8))
        continue
      }
      // a pocket park, more of them in the middle of a block
      if (u < (streets.length ? 0.36 : 0.6)) {
        park(x, z, 3 + Math.floor(r() * 3))
        continue
      }
      // parking by the plant, and wherever a building would block the view
      if (cap < 9.5 || (d < 70 && u < 0.5)) {
        lot(x, z, fx, fz)
        continue
      }
      // out at the edge, slim towers in fours, or wide slabs in pairs
      if (d > 92 && u < 0.78) {
        if (u < 0.62) {
          for (const [ox, oz] of [
            [-1, -1],
            [-1, 1],
            [1, -1],
            [1, 1],
          ]) {
            const key = pick(SLIMS)
            const s = Math.min(T * 0.92, cap / size(key).y)
            add(key, x + ox * 0.24 * T, z + oz * 0.24 * T, rot, s)
          }
        } else {
          const key = pick(WIDES)
          const s = Math.min(T * 0.92, cap / size(key).y)
          add(key, x + fx * 0.24 * T, z + fz * 0.24 * T, rot, s)
          add(pick(WIDES), x - fx * 0.24 * T, z - fz * 0.24 * T, rot + Math.PI, s)
        }
        continue
      }
      // a long shop front over two cells, facing the same street
      const [ni, nj] = fz !== 0 ? [i + 1, j] : [i, j + 1]
      if (u < 0.52 && cap >= 10.5 && free(ni, nj) && road(ni + fx, nj + fz)) {
        used.add(id(ni, nj))
        add('building-e', (x + cx(ni)) / 2, (z + cz(nj)) / 2, rot, T * fit('building-e', 1.9))
        continue
      }
      // a shop or office, as tall as it's allowed to be
      const room = SHOPS.filter((k) => size(k).y * T * 0.95 <= cap)
      if (room.length) {
        const key = pick(room)
        add(key, x, z, rot, T * fit(key, 0.94))
        continue
      }
      const s = cap / (size('building-c').y * T)
      if (s > 0.62) add('building-c', x, z, rot, T * Math.min(s, fit('building-c', 0.94)))
      else lot(x, z, fx, fz)
    }
  }

  /* traffic: a few cars each way down every long street, driving on the right */
  const cars: Car[] = []
  const lane = 0.2 * T
  const drive = (axis: 0 | 1, at: number) => {
    for (const dir of [1, -1] as const) {
      const n = 2 + Math.floor(r() * 3)
      const v = 7 + r() * 4
      const line = axis === 0 ? at + dir * lane : at - dir * lane
      for (let k = 0; k < n; k++) {
        const key = pick(CARS)
        cars.push({ key, axis, line, dir, v, o: ((k + r() * 0.6) / n) * 2 * REACH, h: size(key).y * CAR })
      }
    }
  }
  for (const j of rows) if (Math.abs(j - 0.5) <= N) drive(0, cz(j))
  for (const i of cols) if (Math.abs(i) <= N) drive(1, cx(i))

  return { items, cars }
}

/* ------------------------------------------------------------------ */
/* the plant's shell and the ground                                   */
/* ------------------------------------------------------------------ */

/**
 * The plant's outline, proud of it all round: the sawtooth high bay and the flat-roofed block beside it. The
 * roofs carry the most margin (the roof sheets and the block's parapet stand above the frame lines), so only
 * the plant on the roof shows through.
 */
function shellGeometry() {
  const o = 0.12
  const top = 0.45
  const s = new THREE.Shape()
  s.moveTo(-15.3 - o, 0)
  s.lineTo(15.3 + o, 0)
  s.lineTo(15.3 + o, 8.9 + 0.15)
  s.lineTo(o, 8.9 + 0.15)
  // three north lights: each rises from the eave on its left to the ridge, then drops at its glazing
  for (const xb of [0, -5, -10]) {
    s.lineTo(xb + o, 9.8 + top)
    s.lineTo(xb === -10 ? -15.3 - o : xb - 5 + o, 8.2 + top)
  }
  s.lineTo(-15.3 - o, 0)
  const g = new THREE.ExtrudeGeometry(s, { depth: 3.2 + 4.9 + 2 * o, bevelEnabled: false })
  g.translate(0, 0, -4.9 - o)
  return g
}

/** the ground: one sheet of paper with the board's footprint cut out, so the town can sink through it */
function groundGeometry() {
  const e = 400
  const s = new THREE.Shape().moveTo(-e, -e).lineTo(e, -e).lineTo(e, e).lineTo(-e, e).closePath()
  // a little inside the board, so its edge sits on the paper with no gap; shape y is world -z
  const m = 0.1
  s.holes.push(
    new THREE.Path()
      .moveTo(BOARD.x0 + m, -(BOARD.z1 - m))
      .lineTo(BOARD.x1 - m, -(BOARD.z1 - m))
      .lineTo(BOARD.x1 - m, -(BOARD.z0 + m))
      .lineTo(BOARD.x0 + m, -(BOARD.z0 + m))
      .closePath(),
  )
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2)
}

/* ------------------------------------------------------------------ */
/* the town                                                           */
/* ------------------------------------------------------------------ */

interface Batch {
  mesh: THREE.InstancedMesh
  items: Item[]
}

interface Traffic {
  mesh: THREE.InstancedMesh
  cars: Car[]
}

function build(scene: THREE.Object3D) {
  const materials = new Map<THREE.Material, THREE.Material>()
  const models = new Map<Key, Model>()
  for (const key of new Set(KEYS)) models.set(key, extract(scene, key, materials))
  const { items, cars } = layout((key) => models.get(key)!.size, 7)

  const group = new THREE.Group()
  group.name = 'city'
  const instanced = (key: Key, count: number) => {
    const { geometry, material } = models.get(key)!
    const mesh = new THREE.InstancedMesh(geometry, material, Math.max(count, 1))
    mesh.count = count
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  }

  const batches: Batch[] = []
  for (const key of models.keys()) {
    const mine = items.filter((it) => it.key === key)
    if (mine.length) batches.push({ mesh: instanced(key, mine.length), items: mine })
  }
  const traffic: Traffic[] = []
  for (const key of new Set(CARS)) {
    const mine = cars.filter((c) => c.key === key)
    if (mine.length) traffic.push({ mesh: instanced(key, mine.length), cars: mine })
  }

  const ground = new THREE.Mesh(groundGeometry(), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }))
  ground.position.y = GROUND
  group.add(ground)

  const shell = new THREE.Mesh(shellGeometry(), new THREE.MeshStandardMaterial({ color: COL.signal, roughness: 0.55 }))
  group.add(shell)

  group.traverse((o) => o.layers.set(1))

  const dispose = () => {
    for (const m of models.values()) m.geometry.dispose()
    for (const m of materials.values()) m.dispose()
    for (const b of [...batches, ...traffic]) b.mesh.dispose()
    for (const m of [ground, shell]) {
      m.geometry.dispose()
      ;(m.material as THREE.Material).dispose()
    }
  }
  return { group, batches, traffic, ground, shell, dispose }
}

const ease = THREE.MathUtils.smootherstep
const _q = new THREE.Quaternion()
const _s = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)

/** one instance: stood at (x, z) facing `rot`, sunk `k` of the way below the ground */
function place(mesh: THREE.InstancedMesh, i: number, x: number, z: number, y: number, rot: number, s: number, sink: number, k: number) {
  if (k >= 1) _m.makeScale(0, 0, 0)
  else _m.compose(_v.set(x, y - sink * k, z), _q.setFromAxisAngle(UP, rot), _s.setScalar(s))
  mesh.setMatrixAt(i, _m)
}

export function City() {
  const { scene } = useGLTF(URL, false, true)
  const camera = useThree((s) => s.camera)
  const city = useMemo(() => build(scene), [scene])
  const still = useMemo(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const clock = useMemo(() => ({ t: 0, drawn: -1 }), [])

  useLayoutEffect(() => {
    camera.layers.enable(1)
    return () => camera.layers.disable(1)
  }, [camera])
  useLayoutEffect(() => () => city.dispose(), [city])

  useFrame((_, dt) => {
    const p = reveal.p
    const on = p < 0.999
    city.group.visible = on
    if (!on) {
      clock.drawn = -1
      return
    }
    if (!still) clock.t += Math.min(dt, 0.1)

    if (p !== clock.drawn) {
      clock.drawn = p
      for (const { mesh, items } of city.batches) {
        for (let i = 0; i < items.length; i++) {
          const it = items[i]
          place(mesh, i, it.x, it.z, it.y, it.rot, it.s, it.h + 0.4, ease(p, it.at, it.at + SINK))
        }
        mesh.instanceMatrix.needsUpdate = true
      }
      const shell = ease(p, SHELL_SINK[0], SHELL_SINK[1])
      city.shell.position.y = -10.4 * shell
      city.shell.visible = shell < 1
      const fall = ease(p, GROUND_FALL[0], GROUND_FALL[1])
      city.ground.position.y = GROUND - 4 * fall
      city.ground.visible = fall < 1
    }

    for (const { mesh, cars } of city.traffic) {
      for (let i = 0; i < cars.length; i++) {
        const c = cars[i]
        const span = 2 * REACH
        const a = ((((c.o + c.dir * c.v * clock.t) % span) + span) % span) - REACH
        const x = c.axis === 0 ? a : c.line
        const z = c.axis === 0 ? c.line : a
        const rot = c.axis === 0 ? (c.dir * Math.PI) / 2 : c.dir > 0 ? 0 : Math.PI
        const at = sinkAt(distOf(x, z))
        place(mesh, i, x, z, 0, rot, CAR, c.h + 0.4, ease(p, at, at + SINK))
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  })

  return <primitive object={city.group} />
}

useGLTF.preload(URL, false, true)
