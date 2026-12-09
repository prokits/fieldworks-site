import { memo, Suspense, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA } from '@react-three/postprocessing'
import type { DepthOfFieldEffect } from 'postprocessing'
import * as THREE from 'three'
import { COL } from './kit'
import { Building, Crane } from './Building'
import { Upstairs } from './Upstairs'
import { Yard } from './Yard'
import { B, CELL_POS } from './layout'
import { Palletizing } from './cells/Palletizing'
import { MachineTending } from './cells/MachineTending'
import { VisionPick } from './cells/VisionPick'
import { Logistics } from './cells/Logistics'
import { CELLS, sim, type CellId } from './sim'
import { LOOKS, LookEffect, type LookName } from './look'

/* ------------------------------------------------------------------ */
/* framing                                                              */
/* ------------------------------------------------------------------ */

interface Shot {
  box: [number, number, number, number, number, number] // x0 y0 z0 x1 y1 z1
  az: number
  el: number
  pad: number
  /** slow orbit amplitude while holding the shot */
  sway: number
}

/*
 * Every shot looks into the section from the front (az ≈ 0) — an elevation with
 * a little perspective.
 */
const OVERVIEW: Shot = {
  box: [-16.6, -3.2, B.zb, 16.6, 10.0, B.zf],
  az: 0,
  el: 0.12,
  pad: 1.0,
  sway: 0.035,
}
// `?cell=` holds one of these: a ~13 m slice of the section that keeps the neighbours in view, floor in the lower third
const slice = (x0: number, x1: number): Shot['box'] => [x0, -2.0, B.zb, x1, 5.6, B.zf]
const SHOTS: Record<CellId, Shot> = {
  palletizing: { box: slice(-16.2, -3.4), az: 0.1, el: 0.13, pad: 1.0, sway: 0.05 },
  tending: { box: slice(-9.6, 3.2), az: 0.06, el: 0.13, pad: 1.0, sway: 0.05 },
  vision: { box: slice(-1.8, 11.0), az: -0.04, el: 0.14, pad: 1.0, sway: 0.05 },
  logistics: { box: slice(4.6, 17.4), az: -0.1, el: 0.13, pad: 1.0, sway: 0.05 },
}

/** how far the overview leans toward a hovered cell: a share of the way to its centre, and a little closer */
const LEAN = { pan: 0.14, zoom: 0.05 }

/** vertical framing offset in NDC (positive lifts the subject); the shots are framed directly */
const LIFT_NDC = 0

const _fwd = new THREE.Vector3()
const _right = new THREE.Vector3()
const _up = new THREE.Vector3()
const _v = new THREE.Vector3()
const Y = new THREE.Vector3(0, 1, 0)

/** distance along `dir` at which every corner of `box` fits the (vertically offset) frustum */
function fitDistance(cam: THREE.PerspectiveCamera, dir: THREE.Vector3, target: THREE.Vector3, box: Shot['box'], pad: number) {
  _fwd.copy(dir).negate()
  _right.crossVectors(_fwd, Y).normalize()
  _up.crossVectors(_right, _fwd).normalize()
  const tv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
  const th = tv * cam.aspect
  const lim = 1 / pad
  let D = 0
  for (let i = 0; i < 8; i++) {
    _v.set(i & 1 ? box[3] : box[0], i & 2 ? box[4] : box[1], i & 4 ? box[5] : box[2]).sub(target)
    const along = _v.dot(dir)
    const x = _v.dot(_right)
    const y = _v.dot(_up)
    const hy = tv * (y >= 0 ? lim - LIFT_NDC : lim + LIFT_NDC)
    D = Math.max(D, along + Math.abs(x) / (th * lim), along + Math.abs(y) / hy)
  }
  return D
}

const dirOf = (az: number, el: number, out = new THREE.Vector3()) =>
  out.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))

// narrower screens crop into the middle of the plant rather than shrinking it to a strip
const narrowOf = (s: Shot, aspect: number) =>
  s === OVERVIEW ? THREE.MathUtils.clamp(aspect / 1.9, 0.45, 1) : THREE.MathUtils.clamp(aspect / 1.6, 0.6, 1)

const centreOf = (s: Shot, out: THREE.Vector3) => out.set((s.box[0] + s.box[3]) / 2, (s.box[1] + s.box[4]) / 2, (s.box[2] + s.box[5]) / 2)

/** what the rig is looking at right now — the depth of field follows it */
interface Lens {
  target: THREE.Vector3
  distance: number
}

/** the cell the scene is pointing at: the one under the pointer, or the one `?cell=` holds */
interface Aim {
  cell: CellId | null
}

/** the pointer over the canvas, in NDC; `on` while a mouse hovers it, or after a tap */
interface Pointer {
  on: boolean
  x: number
  y: number
}

/**
 * Damped orbit rig. The camera state is (target, azimuth, elevation, distance), each eased on its own.
 * It holds the overview and leans a little toward the hovered cell, or holds the slice `?cell=` asks for.
 */
function CameraRig({ hold, aim, reduced, lens }: { hold: CellId | null; aim: Aim; reduced: boolean; lens: Lens }) {
  const { camera, pointer, size, clock } = useThree()
  const cam = camera as THREE.PerspectiveCamera
  const st = useRef<{
    t: THREE.Vector3
    az: number
    el: number
    d: number
  } | null>(null)
  const goal = useMemo(() => new THREE.Vector3(), [])
  const dir = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    cam.setViewOffset(size.width, size.height, 0, size.height * LIFT_NDC * 0.5, size.width, size.height)
    cam.updateProjectionMatrix()
    return () => cam.clearViewOffset()
  }, [cam, size.width, size.height])

  useFrame((_, dt) => {
    const s = hold ? SHOTS[hold] : OVERVIEW
    const step = Math.min(dt, 0.1)
    const sway = reduced ? 0 : Math.sin(clock.elapsedTime * 0.16) * s.sway
    const az = s.az + sway + (reduced ? 0 : pointer.x * 0.035)
    const el = s.el + (reduced ? 0 : pointer.y * 0.018)
    centreOf(s, goal)
    let d = fitDistance(cam, dirOf(az, el, dir), goal, s.box, s.pad * narrowOf(s, cam.aspect))
    if (!hold && aim.cell && !reduced) {
      goal.x += (CELL_POS[aim.cell][0] - goal.x) * LEAN.pan
      d *= 1 - LEAN.zoom
    }

    if (!st.current) {
      // opening move: start high and wide, settle onto the shot
      st.current = {
        t: goal.clone(),
        az: az + (reduced ? 0 : -0.32),
        el: reduced ? el : el + 0.22,
        d: reduced ? d : d * 1.45,
      }
    }
    const c = st.current
    const k = 1 - Math.exp(-step * 1.7)
    c.t.lerp(goal, k)
    c.az += (az - c.az) * k
    c.el += (el - c.el) * k
    c.d += (d - c.d) * k
    cam.position.copy(c.t).addScaledVector(dirOf(c.az, c.el, dir), c.d)
    cam.lookAt(c.t)
    lens.target.copy(c.t)
    lens.distance = c.d
  })
  return null
}

/** a vertical plane through the cells, facing the camera */
const PICK_PLANE = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1.5)

/*
 * Finds the cell under the pointer: a ray onto the plane through the cells, then which cell's window
 * that x falls in. It casts from the overview at rest (no sway, parallax or lean), so the camera
 * leaning toward a cell can't move the pointer onto its neighbour. Only the ground floor counts.
 */
function Picker({ pointer, aim, onAim }: { pointer: Pointer; aim: Aim; onAim: (id: CellId | null) => void }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const rest = useMemo(() => new THREE.PerspectiveCamera(), [])
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])
  const target = useMemo(() => new THREE.Vector3(), [])
  const dir = useMemo(() => new THREE.Vector3(), [])
  const hit = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    let id: CellId | null = null
    if (pointer.on) {
      rest.fov = camera.fov
      rest.aspect = camera.aspect
      rest.near = camera.near
      rest.far = camera.far
      rest.updateProjectionMatrix()
      centreOf(OVERVIEW, target)
      dirOf(OVERVIEW.az, OVERVIEW.el, dir)
      const d = fitDistance(rest, dir, target, OVERVIEW.box, OVERVIEW.pad * narrowOf(OVERVIEW, rest.aspect))
      rest.position.copy(target).addScaledVector(dir, d)
      rest.lookAt(target)
      rest.updateMatrixWorld()
      ray.setFromCamera(ndc.set(pointer.x, pointer.y), rest)
      if (ray.ray.intersectPlane(PICK_PLANE, hit) && hit.y > -1.5 && hit.y < B.floor2 + 0.3) {
        id = CELLS.find((c) => hit.x >= WINDOWS[c.id][0] && hit.x < WINDOWS[c.id][1])?.id ?? null
      }
    }
    if (id !== aim.cell) {
      aim.cell = id
      onAim(id)
    }
  })
  return null
}

/** keeps the focal plane on the rig's subject; the in-focus band scales with distance */
function FocusPuller({ lens, dof }: { lens: Lens; dof: RefObject<DepthOfFieldEffect | null> }) {
  useFrame(() => {
    const e = dof.current
    if (!e) return
    if (!e.target) e.target = new THREE.Vector3()
    e.target.copy(lens.target)
    e.cocMaterial.focusRange = lens.distance * 0.42
  })
  return null
}

/*
 * The drawing's focus window, in world x. The cell in focus is drawn in full ink with its orange;
 * the rest of the plant fades back to a ghosted context drawing. The overview keeps the whole
 * building and ghosts only the yard outside the walls.
 */
const WINDOWS: Record<CellId, [number, number]> = {
  palletizing: [-15.2, -6.6],
  tending: [-6.6, 0],
  vision: [0, 9],
  logistics: [9, 17.5],
}
const OVERVIEW_WINDOW: [number, number] = [-15.4, 15.4]

function Look({ name, aim }: { name: Exclude<LookName, 'color'>; aim: Aim }) {
  const camera = useThree((s) => s.camera)
  const dpr = useThree((s) => s.viewport.dpr)
  const effect = useMemo(() => new LookEffect(), [])
  const win = useRef<[number, number, number] | null>(null)
  useEffect(() => effect.setLook(name), [effect, name])
  useEffect(() => () => effect.dispose(), [effect])
  effect.camera = camera
  effect.uniforms.get('uPx')!.value = dpr
  useFrame((_, dt) => {
    const focus = aim.cell
    const [x0, x1] = focus ? WINDOWS[focus] : OVERVIEW_WINDOW
    const g = focus ? 1 : 0.55
    if (!win.current) win.current = [x0, x1, g]
    const w = win.current
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 3.2)
    w[0] += (x0 - w[0]) * k
    w[1] += (x1 - w[1]) * k
    w[2] += (g - w[2]) * k
    effect.uniforms.get('uFocus')!.value.set(w[0], w[1], 0.9, w[2])
  })
  return <primitive object={effect} dispose={null} />
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const id = requestAnimationFrame(() => onReady())
    return () => cancelAnimationFrame(id)
  }, [onReady])
  return null
}

function SimClock({ paused }: { paused: boolean }) {
  useFrame((_, dt) => {
    if (!paused) sim.t += Math.min(dt, 0.1)
  })
  return null
}

function Lights() {
  const light = useRef<THREE.DirectionalLight>(null!)
  useEffect(() => {
    const l = light.current
    l.target.position.set(0, 3, -1)
    l.target.updateMatrixWorld()
  }, [])
  return (
    <>
      <hemisphereLight args={['#fffaf2', '#b9ae9e', 0.3]} />
      <directionalLight
        ref={light}
        position={[-15, 17, 27]}
        intensity={3.0}
        color="#fff3e4"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-27}
        shadow-camera-right={27}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={2}
        shadow-camera-far={80}
        shadow-bias={-0.0003}
        shadow-normalBias={0.025}
        shadow-radius={3}
      />
      <Environment resolution={256} frames={1} environmentIntensity={0.62}>
        <color attach="background" args={['#cfcac2']} />
        <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[0, 12, 2]} rotation-x={Math.PI / 2} scale={[30, 16, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#fff3e2" position={[-14, 5, 8]} rotation-y={Math.PI / 2} scale={[22, 6, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#eef2f8" position={[14, 4, -4]} rotation-y={-Math.PI / 2} scale={[18, 5, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[2, 4, 18]} rotation-y={Math.PI} scale={[44, 8, 1]} />
      </Environment>
    </>
  )
}

export interface FactorySceneProps {
  active: boolean
  /** hold the camera on one cell (or the overview, `'all'`) and ignore the pointer */
  hold: CellId | 'all' | null
  /** the cell the scene is pointing at changed */
  onFocus: (id: CellId | null) => void
}

// `?t=<seconds>&pause=1` pins the simulation — handy for reviewing a specific moment.
const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
const pinnedT = params?.get('t')
if (pinnedT && !Number.isNaN(+pinnedT)) sim.t = +pinnedT
const pausedSim = params?.get('pause') === '1'
// `?look=ink|dither|model|color` compares the drawing styles; `color` is the plain render.
const lookParam = params?.get('look') as LookName | null
const look: LookName = lookParam && (lookParam === 'color' || lookParam in LOOKS) ? lookParam : 'ink'

function FactoryScene({ active, hold, onFocus }: FactorySceneProps) {
  const reduced = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  // 2: full quality · 1: lower pixel ratio · 0: no post-processing.
  // Post-processing is fill-rate bound, so the pixel ratio is the main cost: 1.5 with SMAA instead of
  // 4× MSAA looks the same next to the page's type and renders 2–3× faster than 1.75 with MSAA.
  const [level, setLevel] = useState(2)
  const hq = level > 0
  const [ready, setReady] = useState(false)
  const lens = useMemo<Lens>(() => ({ target: new THREE.Vector3(), distance: 40 }), [])
  const held = hold === 'all' ? null : hold
  const aim = useMemo<Aim>(() => ({ cell: held }), [held])
  const pointer = useMemo<Pointer>(() => ({ on: false, x: 0, y: 0 }), [])
  // hovering with a mouse aims at the cell under it; on touch a tap aims, and stays until the next tap
  const track = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1
    pointer.on = true
  }
  const dof = useRef<DepthOfFieldEffect | null>(null)
  const dpr = useMemo(() => Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, level === 2 ? 1.5 : 1.15), [level])

  return (
    <Canvas
      className={`factory-canvas${ready ? ' is-ready' : ''}`}
      shadows="percentage"
      dpr={dpr}
      frameloop={active ? 'always' : 'never'}
      camera={{ fov: 18, near: 5, far: 300, position: [0, 14, 80] }}
      gl={{
        antialias: false,
        powerPreference: 'high-performance',
        stencil: false,
      }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NoToneMapping
      }}
      onPointerMove={(e) => e.pointerType !== 'touch' && track(e)}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') pointer.on = false
      }}
      onPointerUp={(e) => e.pointerType === 'touch' && track(e)}
    >
      <color attach="background" args={[COL.paper]} />
      <PerformanceMonitor
        bounds={() => [45, 1000]}
        flipflops={4}
        onDecline={() => setLevel((l) => Math.max(0, l - 1))}
        onFallback={() => setLevel(0)}
      />
      {/* everything waits for the arm meshes, so the floor fades in complete */}
      <Suspense fallback={null}>
        <Ready onReady={() => setReady(true)} />
        <SimClock paused={pausedSim} />
        {!hold && <Picker pointer={pointer} aim={aim} onAim={onFocus} />}
        <CameraRig hold={held} aim={aim} reduced={reduced} lens={lens} />
        <Lights />

        <Building />
        <Crane />
        <Upstairs />
        <Yard />
        <Palletizing position={CELL_POS.palletizing} />
        <MachineTending position={CELL_POS.tending} />
        <VisionPick position={CELL_POS.vision} />
        <Logistics />

        <ContactShadows
          position={[0, -0.81, -1.4]}
          scale={[56, 16]}
          blur={2.8}
          opacity={0.38}
          far={6}
          frames={1}
          resolution={512}
          color="#4d443a"
        />

        {hq && <FocusPuller lens={lens} dof={dof} />}
        {hq ? (
          <EffectComposer multisampling={0} enableNormalPass={false}>
            <N8AO halfRes aoRadius={1.1} distanceFalloff={0.8} intensity={3.4} quality="low" color="#1d1915" />
            <DepthOfField ref={dof} target={[0, 0, 0]} focusRange={8} bokehScale={2.4} resolutionScale={0.5} />
            <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.15} intensity={0.55} />
            {look !== 'color' ? <Look name={look} aim={aim} /> : <></>}
            <SMAA />
          </EffectComposer>
        ) : look !== 'color' ? (
          // the drawing is the look, so it stays on even when the rest of the post stack is shed
          <EffectComposer multisampling={0} enableNormalPass={false}>
            <Look name={look} aim={aim} />
          </EffectComposer>
        ) : (
          <></>
        )}
      </Suspense>
    </Canvas>
  )
}

// the hero re-renders whenever the hovered cell changes; the scene's props don't, so skip the 3D tree
export default memo(FactoryScene)
