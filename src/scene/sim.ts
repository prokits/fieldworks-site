/**
 * Shared simulation clock + cell metadata.
 *
 * Everything on the 3D floor is a pure function of `sim.t`, so the scene never
 * drifts, survives tab switches, and the DOM telemetry can read the exact same
 * numbers the robots are producing. No three.js imports here on purpose — the
 * hero UI imports this without pulling the 3D bundle.
 */

export const sim = {
  /** seconds of simulated time — starts mid-shift so the floor looks lived-in */
  t: 52,
}

/**
 * Where the camera is on its tour of the floor: 0 is the overview, 1…4 are the cells in `CELLS` order,
 * and fractions sit between two stops. The hero writes it from the page scroll; the camera reads it every frame.
 */
export const tour = {
  p: 0,
}

export type CellId = 'palletizing' | 'tending' | 'vision' | 'logistics'

export interface CellMeta {
  id: CellId
  n: string
  label: string
  line: string
}

export const CELLS: CellMeta[] = [
  { id: 'palletizing', n: '01', label: 'Palletizing', line: 'End of line 3 · 6-axis + vacuum EOAT' },
  { id: 'tending', n: '02', label: 'Machine Tending', line: 'VMC load / unload · lights-out 2nd shift' },
  { id: 'vision', n: '03', label: 'Vision Pick', line: 'Inline inspection · 2× SCARA' },
  { id: 'logistics', n: '04', label: 'Intralogistics', line: 'AMR fleet · cells ↔ racking ↔ dock' },
]

/* ---------- timing constants shared by the 3D cells and the telemetry ---------- */

export const PAL = { T: 4.4, PER_PALLET: 18, RELEASE: 2.8 }
export const TEND = { T: 14, RELEASE_FIN: 13.1 }
export const VIS = { DT: 1.0, SPEED: 0.75, X0: -3.5, CAM_X: -2.0, DEFECT: (n: number) => n % 7 === 3 }
export const AMR = { COUNT: 6, SPEED: 1.15 }

/* ---------- telemetry derived from sim time ---------- */

export type Status = 'running' | 'cycling' | 'assist'
export interface Kpi {
  label: string
  value: string
  unit?: string
  live?: boolean
}
export interface Telemetry {
  status: Status
  statusLabel: string
  kpis: Kpi[]
  /** last 24 readings of the headline rate, for the sparkline */
  series: number[]
}

const fmt = (n: number) => Math.max(0, Math.floor(n)).toLocaleString('en-US')

function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A slowly-shifting series: one new bucket every 6s of sim time. */
function series(seed: number, t: number, base: number, wobble: number) {
  const bucket = Math.floor(t / 6)
  const out: number[] = []
  for (let i = bucket - 23; i <= bucket; i++) {
    const r = seeded(seed * 9973 + i)
    out.push(base + (r() - 0.5) * wobble + Math.sin(i * 0.45) * wobble * 0.35)
  }
  return out
}

export function telemetry(id: CellId, t: number): Telemetry {
  switch (id) {
    case 'palletizing': {
      const placed = Math.floor((t - PAL.RELEASE) / PAL.T) + 1
      return {
        status: 'running',
        statusLabel: 'Running',
        kpis: [
          { label: 'Cases today', value: fmt(6240 + placed), live: true },
          { label: 'Pallets', value: fmt(346 + Math.floor(placed / PAL.PER_PALLET)) },
          { label: 'Rate', value: fmt(3600 / PAL.T), unit: 'cs/hr' },
          { label: 'Interventions', value: '0' },
        ],
        series: series(1, t, 818, 60),
      }
    }
    case 'tending': {
      const done = Math.floor((t - TEND.RELEASE_FIN) / TEND.T) + 1
      return {
        status: 'running',
        statusLabel: 'Machining',
        kpis: [
          { label: 'Parts today', value: fmt(182 + done), live: true },
          { label: 'Cycle', value: TEND.T.toFixed(1), unit: 's' },
          { label: 'Spindle uptime', value: '96.1', unit: '%' },
          { label: 'Interventions', value: '0' },
        ],
        series: series(2, t, 94, 5),
      }
    }
    case 'vision': {
      const inspected = Math.floor((t - 2) / VIS.DT)
      const rejects = Math.floor((inspected + 4) / 7)
      return {
        status: 'running',
        statusLabel: 'Inspecting',
        kpis: [
          { label: 'Inspected', value: fmt(14820 + inspected), live: true },
          { label: 'Rejects caught', value: fmt(212 + rejects), live: true },
          { label: 'Pick rate', value: '60', unit: '/min' },
          { label: 'False rejects', value: '0.02', unit: '%' },
        ],
        series: series(3, t, 60, 6),
      }
    }
    case 'logistics': {
      const moves = Math.floor(t / 9.5)
      return {
        status: 'running',
        statusLabel: 'Routing',
        kpis: [
          { label: 'Moves today', value: fmt(1284 + moves), live: true },
          { label: 'Fleet', value: String(AMR.COUNT), unit: 'AMRs' },
          { label: 'Avg. trip', value: '1:48', unit: 'min' },
          { label: 'Blocked aisles', value: '0' },
        ],
        series: series(4, t, 42, 9),
      }
    }
  }
}
