import { useMemo } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { M, type V3 } from './kit'

/* ================================================================== */
/* Low-poly prop models                                                 */
/*                                                                     */
/* public/models/props.glb packs one root node per prop (see           */
/* scripts/pack-props.mjs and NOTICE.txt for sources). The source      */
/* models keep their own units, origins and colours; here each one is  */
/* baked to plain float geometry, stood on the floor at its centre and */
/* sized to the dimensions the scene asks for, and its material names  */
/* are mapped onto the scene palette so it reads as part of the same   */
/* architectural model. Baked float geometry also lets <Static> merge  */
/* the props with everything else.                                     */
/* ================================================================== */

const URL = `${import.meta.env.BASE_URL}models/props.glb`
useGLTF.preload(URL, false, true)

export type PropKey =
  | 'plantTall'
  | 'plantBush'
  | 'plantSnake'
  | 'monitor'
  | 'laptop'
  | 'locker'
  | 'desk'
  | 'pallet'
  | 'carton'
  | 'crate'
  | 'cone'
  | 'truck'
  | 'container'
  | 'extinguisher'
  | 'tote'
  | 'planter'
  | 'tree'

interface Part {
  geometry: THREE.BufferGeometry
  /** material name in the source model */
  name: string
  source: THREE.Material
}
interface Prop {
  parts: Part[]
  /** bounding box size in the source model's units */
  size: THREE.Vector3
}

/** material name -> scene material; names left out keep the model's own material (e.g. Kenney's colormap) */
export type Skin = Record<string, THREE.Material>

const std = (color: string, roughness = 0.8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness })

const PM = {
  leaf: std('#56704A', 0.9),
  leafLight: std('#6F8A57', 0.9),
  pot: std('#D8D2C7', 0.7),
  potDark: std('#3A3B3E', 0.75),
  soil: std('#4A3D30', 1),
  lockerBody: std('#BDB8AE', 0.6, 0.15),
  lockerDoor: std('#D6D1C8', 0.55, 0.15),
}

export const SKIN = {
  plantTall: { PlantFlowerPot4: PM.leaf, VaseFlowerPot4: PM.pot, GroundFlowerPot4: PM.soil },
  plantHouse: { Plant_Green: PM.leafLight, Black: PM.potDark, Brown: PM.soil },
  monitor: { Plastic1Monitor1: M.graphite, Screen1Monitor1: M.darkGlass },
  laptop: { DarkGray: M.graphite, Gray2: M.graphite, lighterGray: M.steelDark, Screen: M.darkGlass },
  locker: { Main: PM.lockerBody, Door: PM.lockerDoor, Screws: M.steel },
  desk: { MetalComputerDesk1: M.graphite },
  pallet: { Wood: M.wood },
  carton: { Cardboard: M.cardboard, Tape: M.tape },
  crate: { 'Wood.001': M.wood, 'WoodDark.001': M.woodDark },
  truck: {
    truck_base_colour: M.paint,
    truck_bc_colour2: M.paintShade,
    truck_metal_colour: M.graphite,
    truck_metal_light: M.steelDark,
    truck_black_colour: M.rubber,
    truck_windows: M.darkGlass,
    truck_headlight: M.glowWhite,
    truck_backlight: M.offRed,
  },
  /** body colour (mat14) is per container */
  container: { mat23: M.graphite, mat15: M.steel, mat16: M.steelDark, mat12: M.hazard },
  extinguisher: { mat8: M.red, mat15: M.steel, mat23: M.graphite, mat19: M.hazard, mat21: M.paint },
} satisfies Record<string, Skin>

const _m = new THREE.Matrix4()
const _box = new THREE.Box3()
const _c = new THREE.Vector3()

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

const cache = new WeakMap<THREE.Object3D, Map<PropKey, Prop>>()

function extract(scene: THREE.Object3D, key: PropKey): Prop {
  const root = scene.getObjectByName(key)
  if (!root) throw new Error(`props.glb has no "${key}"`)
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  const parts: Part[] = []
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh || Array.isArray(mesh.material)) return
    _m.multiplyMatrices(inv, mesh.matrixWorld)
    parts.push({ geometry: bake(mesh.geometry, _m), name: mesh.material.name, source: mesh.material })
  })
  // stand it on the floor, centred
  _box.makeEmpty()
  for (const p of parts) {
    p.geometry.computeBoundingBox()
    _box.union(p.geometry.boundingBox!)
  }
  _box.getCenter(_c)
  for (const p of parts) p.geometry.translate(-_c.x, -_box.min.y, -_c.z)
  return { parts, size: _box.getSize(new THREE.Vector3()) }
}

export function useProp(key: PropKey): Prop {
  const { scene } = useGLTF(URL, false, true)
  let byKey = cache.get(scene)
  if (!byKey) cache.set(scene, (byKey = new Map()))
  let prop = byKey.get(key)
  if (!prop) byKey.set(key, (prop = extract(scene, key)))
  return prop
}

export interface ModelProps {
  k: PropKey
  /** exact size along the model's own x, y, z (it is stretched to fit) */
  size?: V3
  /** uniform scale to this height (ignored when `size` is given) */
  height?: number
  position?: V3
  rotationY?: number
  skin?: Skin
  cast?: boolean
}

/** A prop standing on its base at `position`, centred, yawed by `rotationY`. */
export function Model({ k, size, height, position, rotationY = 0, skin, cast = true }: ModelProps) {
  const prop = useProp(k)
  const scale = useMemo<V3>(() => {
    const s = prop.size
    if (size) return [size[0] / s.x, size[1] / s.y, size[2] / s.z]
    const u = height ? height / s.y : 1
    return [u, u, u]
  }, [prop, size, height])
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group scale={scale}>
        {prop.parts.map((p, i) => (
          <mesh key={i} geometry={p.geometry} material={skin?.[p.name] ?? p.source} castShadow={cast} receiveShadow />
        ))}
      </group>
    </group>
  )
}

/** carton with its tape, sized `size`, sitting on `position` */
export function Carton({
  size,
  position,
  rotationY,
  card = M.cardboard,
  tape = M.tape,
}: {
  size: V3
  position?: V3
  rotationY?: number
  card?: THREE.Material
  tape?: THREE.Material
}) {
  const skin = useMemo(() => ({ Cardboard: card, Tape: tape }), [card, tape])
  return <Model k="carton" size={size} position={position} rotationY={rotationY} skin={skin} />
}
