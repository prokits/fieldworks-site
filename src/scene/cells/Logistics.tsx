import { useMemo } from 'react'
import * as THREE from 'three'
import { FloorQuad, MX, Static, decal } from '../kit'
import { LoadedPallet, Rack } from '../props'

/*
 * Cell 04 — intralogistics. The front aisle runs the length of the plant,
 * between the cells, the racking bay and the dock. Finished pallets from cell 01
 * wait in the bay.
 */

export function Logistics() {
  const lane = useMemo(() => {
    const t = TX_DASH()
    return decal({ map: t, roughness: 0.6 })
  }, [])

  return (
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
    </Static>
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
