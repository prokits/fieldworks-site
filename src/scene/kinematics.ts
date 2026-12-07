import type { V3 } from './kit'

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
export const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3)
export const smooth01 = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
export const wrapAngle = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

/* ------------------------------------------------------------------ */
/* SCARA: planar 2-link IK + vertical quill                             */
/* ------------------------------------------------------------------ */

export interface ScaraDims {
  H: number
  a1: number
  a2: number
  /** +1 / -1 elbow configuration */
  elbow: 1 | -1
}

export function solveScara(d: ScaraDims, x: number, z: number, out: { q1: number; q2: number }) {
  const u = x
  const v = -z
  const r0 = Math.hypot(u, v)
  const r = clamp(r0, Math.abs(d.a1 - d.a2) + 1e-3, d.a1 + d.a2 - 1e-3)
  const c2 = clamp((r * r - d.a1 * d.a1 - d.a2 * d.a2) / (2 * d.a1 * d.a2), -1, 1)
  const q2 = d.elbow * Math.acos(c2)
  out.q1 = Math.atan2(v, u) - Math.atan2(d.a2 * Math.sin(q2), d.a1 + d.a2 * Math.cos(q2))
  out.q2 = q2
}

/* ------------------------------------------------------------------ */
/* Waypoint programs                                                    */
/* ------------------------------------------------------------------ */

export interface Waypoint {
  t: number
  p: V3
  /** tool yaw in world/cell frame */
  yaw?: number
  /** 0 open / 1 gripping */
  grip: number
  /** interpolate this segment in cylindrical coords around the arm base (joint-like swing) */
  arc?: boolean
}

export interface Pose {
  x: number
  y: number
  z: number
  yaw: number
  grip: number
}

export const newPose = (): Pose => ({ x: 0, y: 0, z: 0, yaw: 0, grip: 0 })

export function samplePath(wps: Waypoint[], tau: number, base: V3, out: Pose) {
  let i = 0
  while (i < wps.length - 2 && tau >= wps[i + 1].t) i++
  const a = wps[i]
  const b = wps[i + 1]
  const span = b.t - a.t
  const u = span > 0 ? clamp((tau - a.t) / span, 0, 1) : 1
  const e = b.arc ? easeInOutCubic(u) : easeInOutSine(u)
  if (b.arc) {
    const ax = a.p[0] - base[0]
    const az = a.p[2] - base[2]
    const bx = b.p[0] - base[0]
    const bz = b.p[2] - base[2]
    const ra = Math.hypot(ax, az)
    const rb = Math.hypot(bx, bz)
    const ta = Math.atan2(az, ax)
    const tb = Math.atan2(bz, bx)
    const th = ta + wrapAngle(tb - ta) * e
    const rr = lerp(ra, rb, e)
    out.x = base[0] + rr * Math.cos(th)
    out.z = base[2] + rr * Math.sin(th)
    // a gentle lift through the middle of long swings keeps payloads clear
    out.y = lerp(a.p[1], b.p[1], e) + Math.sin(Math.PI * e) * 0.08
  } else {
    out.x = lerp(a.p[0], b.p[0], e)
    out.y = lerp(a.p[1], b.p[1], e)
    out.z = lerp(a.p[2], b.p[2], e)
  }
  const ya = a.yaw ?? 0
  const yb = b.yaw ?? 0
  out.yaw = ya + wrapAngle(yb - ya) * e
  out.grip = lerp(a.grip, b.grip, u)
}

export const up = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]]
