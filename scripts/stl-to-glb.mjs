// Regenerates public/models/*.glb from ROS-Industrial STL link meshes.
// One-off tool, not part of the build. Needs: npm i -D @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer
// Example: node scripts/stl-to-glb.mjs public/models/irb2600.glb 0.45 base_link=dl/base_link.stl link_1=dl/link_1.stl ...
// Geometry stays in URDF coordinates (metres, Z up); kinematics live in app code.
import fs from 'node:fs'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt as meshoptFn, reorder } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import * as THREE from 'three'
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const [, , outFile, ratioArg, ...parts] = process.argv
const ratio = Number(ratioArg)
await MeshoptSimplifier.ready
await MeshoptEncoder.ready

function readStl(file) {
  const buf = fs.readFileSync(file)
  const n = buf.readUInt32LE(80)
  if (84 + n * 50 !== buf.length) throw new Error(`${file}: not a binary STL`)
  const pos = new Float32Array(n * 9)
  for (let i = 0; i < n; i++) {
    const o = 84 + i * 50 + 12
    for (let k = 0; k < 9; k++) pos[i * 9 + k] = buf.readFloatLE(o + k * 4)
  }
  return pos
}

const doc = new Document()
const buffer = doc.createBuffer()
const scene = doc.createScene('robot')
const mat = doc.createMaterial('paint').setBaseColorFactor([0.9, 0.9, 0.88, 1]).setRoughnessFactor(0.4)
let total0 = 0
let total1 = 0

for (const spec of parts) {
  const [name, file] = spec.split('=')
  const raw = readStl(file)
  let g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(raw, 3))
  g = mergeVertices(g, 1e-5)
  const idx = g.index.array
  const P = g.attributes.position.array
  const target = Math.floor((idx.length * ratio) / 3) * 3
  const [simp, err] = MeshoptSimplifier.simplify(new Uint32Array(idx), new Float32Array(P), 3, target, 0.004, [])
  // back to a soup so creased normals can split hard edges, then re-index
  let s = new THREE.BufferGeometry()
  s.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3))
  s.setIndex(new THREE.BufferAttribute(simp, 1))
  s = s.toNonIndexed()
  s = toCreasedNormals(s, THREE.MathUtils.degToRad(34))
  s = mergeVertices(s, 1e-5)
  s.computeBoundingBox()
  const bb = s.boundingBox
  total0 += raw.length / 9
  total1 += s.index.count / 3
  console.log(
    `${name.padEnd(10)} ${String(raw.length / 9).padStart(6)} -> ${String(s.index.count / 3).padStart(6)} tris  err ${err.toFixed(4)}  bbox [${bb.min.toArray().map((v) => v.toFixed(3))}] .. [${bb.max.toArray().map((v) => v.toFixed(3))}]`,
  )

  const prim = doc
    .createPrimitive()
    .setMaterial(mat)
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(s.attributes.position.array)).setBuffer(buffer))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(s.attributes.normal.array)).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(s.index.array)).setBuffer(buffer))
  const mesh = doc.createMesh(name).addPrimitive(prim)
  scene.addChild(doc.createNode(name).setMesh(mesh))
}

await doc.transform(reorder({ encoder: MeshoptEncoder }), meshoptFn({ encoder: MeshoptEncoder, level: 'medium' }))
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
})
await io.write(outFile, doc)
console.log(`total ${total0} -> ${total1} tris, ${(fs.statSync(outFile).size / 1024).toFixed(0)} KB -> ${outFile}`)
