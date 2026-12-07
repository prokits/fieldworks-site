import * as THREE from 'three'
import { M } from './kit'
import type { Livery } from './RobotArm'

/*
 * Fieldworks paint for real-CAD arms: the vendor geometry stays, the colour
 * scheme is ours. Signal-orange arms on graphite pedestals read instantly
 * against the warm floor; the SCARAs and fixtures stay neutral.
 */

const orange = new THREE.MeshPhysicalMaterial({
  color: '#F4581C',
  roughness: 0.34,
  metalness: 0,
  clearcoat: 0.8,
  clearcoatRoughness: 0.16,
})

const white = new THREE.MeshPhysicalMaterial({
  color: '#EEEBE4',
  roughness: 0.32,
  clearcoat: 0.7,
  clearcoatRoughness: 0.18,
})

const pedestal = new THREE.MeshPhysicalMaterial({
  color: '#232427',
  roughness: 0.42,
  metalness: 0.2,
  clearcoat: 0.4,
  clearcoatRoughness: 0.3,
})

const scheme = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('livery') : null
const body = scheme === 'white' ? white : orange

export const LIVERY: Record<'heavy' | 'medium' | 'lab', Livery> = {
  heavy: { default: body, base_link: pedestal, cylinder: pedestal, piston: M.steel },
  medium: { default: body, base_link: pedestal },
  /** the integration-lab arm upstairs stays white, so the client cells own the orange */
  lab: { default: scheme === 'white' ? orange : white, base_link: pedestal },
}
