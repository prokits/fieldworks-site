import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { Bloom, DepthOfField, EffectComposer, N8AO } from '@react-three/postprocessing'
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
 * a little perspective — so moving between cells reads as a dolly along a track.
 */
const OVERVIEW: Shot = {
  box: [-16.6, -3.2, B.zb, 16.6, 10.0, B.zf],
  az: 0,
  el: 0.12,
  pad: 1.0,
  sway: 0.035,
}
// cell shots keep the neighbours in view: a ~13 m slice of the section, floor in the lower third
const slice = (x0: number, x1: number): Shot['box'] => [x0, -2.0, B.zb, x1, 5.6, B.zf]
const SHOTS: Record<CellId, Shot> = {
  palletizing: { box: slice(-16.2, -3.4), az: 0.1, el: 0.13, pad: 1.0, sway: 0.05 },
  tending: { box: slice(-9.6, 3.2), az: 0.06, el: 0.13, pad: 1.0, sway: 0.05 },
  vision: { box: slice(-1.8, 11.0), az: -0.04, el: 0.14, pad: 1.0, sway: 0.05 },
  logistics: { box: slice(4.6, 17.4), az: -0.1, el: 0.13, pad: 1.0, sway: 0.05 },
}

const TAG_POS: Record<CellId, [number, number, number]> = {
  palletizing: [CELL_POS.palletizing[0], 4.3, CELL_POS.palletizing[2]],
  tending: [CELL_POS.tending[0], 3.1, CELL_POS.tending[2]],
  vision: [CELL_POS.vision[0], 2.35, CELL_POS.vision[2]],
  logistics: [CELL_POS.logistics[0], 3.55, -2.2],
}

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

/**
 * Damped orbit rig. The camera state is (target, azimuth, elevation, distance),
 * each eased on its own, so moving between cells reads as a crane move instead
 * of a straight-line slide — and it rises a little while it travels.
 */
/** what the rig is looking at right now — the depth of field follows it */
interface Lens {
  target: THREE.Vector3
  distance: number
}

function CameraRig({ focus, reduced, lens }: { focus: CellId | null; reduced: boolean; lens: Lens }) {
  const { camera, pointer, size } = useThree()
  const cam = camera as THREE.PerspectiveCamera
  const st = useRef<{
    t: THREE.Vector3
    az: number
    el: number
    d: number
  } | null>(null)
  const goal = useMemo(() => new THREE.Vector3(), [])
  const dir = useMemo(() => new THREE.Vector3(), [])
  const held = useRef(0)

  useEffect(() => {
    cam.setViewOffset(size.width, size.height, 0, size.height * LIFT_NDC * 0.5, size.width, size.height)
    cam.updateProjectionMatrix()
    return () => cam.clearViewOffset()
  }, [cam, size.width, size.height])

  useEffect(() => {
    held.current = 0
  }, [focus])

  useFrame((_, dt) => {
    const s = focus ? SHOTS[focus] : OVERVIEW
    const step = Math.min(dt, 0.1)
    held.current += step
    // narrower screens crop into the middle of the plant rather than shrinking it to a strip
    const narrow = s === OVERVIEW ? THREE.MathUtils.clamp(cam.aspect / 1.9, 0.45, 1) : THREE.MathUtils.clamp(cam.aspect / 1.6, 0.6, 1)
    const sway = reduced ? 0 : Math.sin(held.current * 0.16) * s.sway
    const az = s.az + sway + (reduced ? 0 : pointer.x * 0.035)
    const el = s.el + (reduced ? 0 : pointer.y * 0.018)
    goal.set((s.box[0] + s.box[3]) / 2, (s.box[1] + s.box[4]) / 2, (s.box[2] + s.box[5]) / 2)
    const d = fitDistance(cam, dirOf(az, el, dir), goal, s.box, s.pad * narrow)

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
    const travel = c.t.distanceTo(goal)
    c.t.lerp(goal, k)
    c.az += (az - c.az) * k
    c.el += (el + Math.min(travel / 18, 1) * 0.08 - c.el) * k
    c.d += (d * (1 + Math.min(travel / 30, 0.3)) - c.d) * k
    cam.position.copy(c.t).addScaledVector(dirOf(c.az, c.el, dir), c.d)
    cam.lookAt(c.t)
    lens.target.copy(c.t)
    lens.distance = c.d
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

/** Projects each cell's anchor to screen space and moves the DOM labels (no nested React roots). */
function TagProjector({ els, avoid }: { els: RefObject<(HTMLButtonElement | null)[]>; avoid?: RefObject<HTMLElement | null> }) {
  const { camera, size, gl } = useThree()
  const v = useMemo(() => new THREE.Vector3(), [])
  // the prompt card floats over the scene; labels hide behind it instead of colliding
  const hole = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  useEffect(() => {
    const measure = () => {
      const el = avoid?.current
      if (!el || getComputedStyle(el).position !== 'absolute') return void (hole.current = null)
      const a = el.getBoundingClientRect()
      const c = gl.domElement.getBoundingClientRect()
      hole.current = { x0: a.left - c.left - 60, y0: a.top - c.top - 20, x1: a.right - c.left + 60, y1: a.bottom - c.top + 20 }
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(gl.domElement)
    if (avoid?.current) ro.observe(avoid.current)
    return () => ro.disconnect()
  }, [avoid, gl])
  useFrame(() => {
    const h = hole.current
    CELLS.forEach((c, i) => {
      const el = els.current[i]
      if (!el) return
      v.set(...TAG_POS[c.id]).project(camera)
      const x = (v.x * 0.5 + 0.5) * size.width
      const y = (-v.y * 0.5 + 0.5) * size.height
      const covered = !!h && x > h.x0 && x < h.x1 && y > h.y0 && y < h.y1
      const visible = v.z < 1 && !covered && x > 60 && x < size.width - 60 && y > size.height * 0.08 && y < size.height * 0.8
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`
      el.style.opacity = visible ? '1' : '0'
      el.style.pointerEvents = visible ? 'auto' : 'none'
    })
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
        shadow-mapSize={[4096, 4096]}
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
  focus: CellId | null
  onSelect: (id: CellId) => void
  active: boolean
  /** DOM element floating over the canvas that cell labels should not collide with */
  avoid?: RefObject<HTMLElement | null>
}

// `?t=<seconds>&pause=1` pins the simulation — handy for reviewing a specific moment.
const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
const pinnedT = params?.get('t')
if (pinnedT && !Number.isNaN(+pinnedT)) sim.t = +pinnedT
const pausedSim = params?.get('pause') === '1'

export default function FactoryScene({ focus, onSelect, active, avoid }: FactorySceneProps) {
  const reduced = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  // 2: full quality · 1: lower pixel ratio · 0: no post-processing
  const [level, setLevel] = useState(2)
  const hq = level > 0
  const [ready, setReady] = useState(false)
  const tagEls = useRef<(HTMLButtonElement | null)[]>([])
  const lens = useMemo<Lens>(() => ({ target: new THREE.Vector3(), distance: 40 }), [])
  const dof = useRef<DepthOfFieldEffect | null>(null)
  const dpr = useMemo(() => Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, level === 2 ? 1.75 : 1.25), [level])

  return (
    <>
      <Canvas
        className={`factory-canvas${ready ? ' is-ready' : ''}`}
        shadows="percentage"
        dpr={dpr}
        frameloop={active ? 'always' : 'never'}
        camera={{ fov: 18, near: 1, far: 300, position: [0, 14, 80] }}
        gl={{
          antialias: false,
          powerPreference: 'high-performance',
          stencil: false,
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NoToneMapping
        }}
      >
        <color attach="background" args={[COL.paper]} />
        <PerformanceMonitor
          bounds={() => [32, 1000]}
          flipflops={4}
          onDecline={() => setLevel((l) => Math.max(0, l - 1))}
          onFallback={() => setLevel(0)}
        />
        {/* everything waits for the arm meshes, so the floor fades in complete */}
        <Suspense fallback={null}>
          <Ready onReady={() => setReady(true)} />
          <SimClock paused={pausedSim} />
          <CameraRig focus={focus} reduced={reduced} lens={lens} />
          <Lights />

          <Building />
          <Crane />
          <Upstairs />
          <Yard />
          <Palletizing position={CELL_POS.palletizing} />
          <MachineTending position={CELL_POS.tending} />
          <VisionPick position={CELL_POS.vision} />
          <Logistics />
          <TagProjector els={tagEls} avoid={avoid} />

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
            <EffectComposer multisampling={4} enableNormalPass={false}>
              <N8AO halfRes aoRadius={1.1} distanceFalloff={0.8} intensity={3.4} quality="medium" color="#1d1915" />
              <DepthOfField ref={dof} target={[0, 0, 0]} focusRange={8} bokehScale={2.4} resolutionScale={0.75} />
              <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.15} intensity={0.55} />
            </EffectComposer>
          ) : (
            <></>
          )}
        </Suspense>
      </Canvas>
      <div className="cell-tags">
        {CELLS.map((c, i) => (
          <button
            key={c.id}
            ref={(el) => void (tagEls.current[i] = el)}
            type="button"
            className={`cell-tag${focus === c.id ? ' is-active' : ''}`}
            onClick={() => onSelect(c.id)}
            aria-label={`Focus the ${c.label} cell`}
            style={{ opacity: 0 }}
          >
            <span className="cell-tag__n">{c.n}</span>
            <span className="cell-tag__label">{c.label}</span>
          </button>
        ))}
      </div>
    </>
  )
}
