// Packs the low-poly prop models into public/models/props.glb, one named root node per prop.
// One-off tool, not part of the build. Needs: npm i --no-save @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer
// Example: node scripts/pack-props.mjs public/models/props.glb crate=dl/crate.glb "cone=dl/kenney/GLB format/cone.glb" ...
// Models keep their own units, origins and materials: src/scene/models.tsx measures each one, sits it on the
// floor and maps its material names onto the scene palette, so a source model can be swapped without touching
// this script.
import fs from 'node:fs'
import { Document, NodeIO, PropertyType } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, mergeDocuments, meshopt, prune, reorder, unpartition } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'

const [, , outFile, ...parts] = process.argv
await MeshoptEncoder.ready
await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
})

const doc = new Document()
doc.createBuffer()
const scene = doc.createScene('props')

for (const spec of parts) {
  const at = spec.indexOf('=')
  const key = spec.slice(0, at)
  const file = spec.slice(at + 1)
  const src = await io.read(file)
  const srcScene = src.getRoot().getDefaultScene() ?? src.getRoot().listScenes()[0]
  const map = mergeDocuments(doc, src)
  const merged = map.get(srcScene)
  const root = doc.createNode(key)
  for (const child of merged.listChildren()) {
    merged.removeChild(child)
    root.addChild(child)
  }
  merged.dispose()
  scene.addChild(root)
  let tris = 0
  root.traverse((n) => {
    for (const p of n.getMesh()?.listPrimitives() ?? []) tris += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3
  })
  console.log(`${key.padEnd(13)} ${String(tris).padStart(6)} tris  <- ${file}`)
}

for (const s of doc.getRoot().listScenes()) if (s !== scene) s.dispose()
doc.getRoot().setDefaultScene(scene)

await doc.transform(
  unpartition(),
  // materials stay distinct: the app looks them up by name per prop
  dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH, PropertyType.TEXTURE] }),
  prune(),
  reorder({ encoder: MeshoptEncoder }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
)
await io.write(outFile, doc)
console.log(`${(fs.statSync(outFile).size / 1024).toFixed(0)} KB -> ${outFile}`)
