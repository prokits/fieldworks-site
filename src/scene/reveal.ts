/**
 * The hero's opening move, shared by the page and the 3D floor. No three.js here, so the hero can import
 * it without pulling in the 3D bundle.
 *
 * `p` runs from 0, the aerial shot (the plant from high up, among the blocks of its neighbourhood), to 1,
 * the section. It's a clock, linear in time: Hero.tsx runs it from 0 to 1 over `DIVE_MS` on the first
 * scroll, and the scene times every part of the dive (the camera, the blocks sinking away) against it.
 *
 * `top` and `bottom` are the part of the stage that's on screen with the page at the top, in NDC. The
 * aerial shot is framed inside that band, so it sits under the headline on load; the section fills the stage.
 *
 * `ready` is set once the scene has drawn its first complete frame. Until then a scroll just scrolls the page.
 */
export const reveal = {
  p: 0,
  top: 1,
  bottom: -1,
  ready: false,
}

/** how long the dive from the aerial shot down to the section takes */
export const DIVE_MS = 1700

/**
 * The heading the aerial shot looks in from, in plan (radians from the front, positive toward +x). From the
 * front right the sun (front left) lights the fronts of the blocks and leaves their right sides in shade.
 * The neighbourhood keeps the blocks on this side low, so nothing stands between the camera and the plant.
 */
export const AERIAL_AZ = 0.45

/** `?reveal=0…1` pins the move at one point; handy for reviewing the frames in between */
export function pinnedReveal(): number | null {
  if (typeof window === 'undefined') return null
  const q = new URLSearchParams(window.location.search).get('reveal')
  if (q === null || q === '' || Number.isNaN(+q)) return null
  return Math.min(1, Math.max(0, +q))
}
