import type { V3 } from './kit'
import type { CellId } from './sim'

/*
 * One place for the floor plan, so the shell, the cells, the camera shots and
 * the labels agree. The building is seen in section: the camera looks down -Z
 * through a cut at z = ZF, like an architectural section model.
 *
 *   x  -15 ............ 0 ............ 15
 *      high bay (sawtooth, crane) | two storeys (Foreman room + lab over vision + logistics)
 */

export const B = {
  x0: -15,
  x1: 15,
  /** back wall, inner face */
  zb: -4.6,
  /** section cut */
  zf: 3.2,
  /** wall thickness */
  w: 0.3,
  /** underside of the roof (flat roof + low points of the sawtooth) */
  eave: 8.2,
  ridge: 9.8,
  tooth: 5,
  /** upper floor of the two-storey block, which starts at x = 0 */
  floor2: 4.45,
  slab2: 0.35,
  roofT: 0.3,
}

export const CELL_POS: Record<CellId, V3> = {
  palletizing: [-9.65, 0, -2.75],
  tending: [-3.2, 0, -1.6],
  vision: [4.4, 0, -1.4],
  logistics: [12, 0, -1.5],
}

/** front columns of the frame (they sit between the cells) */
export const FRONT_COLS = [-6.6, 0, 9]
