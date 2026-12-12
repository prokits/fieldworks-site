import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { CELLS, type CellId } from '../scene/sim'
import { DIVE_MS, pinnedReveal, reveal } from '../scene/reveal'
import { Icon } from './ui'

const FactoryScene = lazy(() => import('../scene/FactoryScene'))

/** `?cell=palletizing` (or `all`) holds the camera on one view and ignores the pointer. */
function heldView(): CellId | 'all' | null {
  if (typeof window === 'undefined') return null
  const q = new URLSearchParams(window.location.search).get('cell')
  if (q === 'all') return 'all'
  return CELLS.find((c) => c.id === q)?.id ?? null
}

/**
 * Whether the hero opens on the aerial shot and dives down to the section on the first scroll, or holds one
 * point of that move. A held cell and reduced motion go straight to the section; `?reveal=` pins any point.
 */
function introMode(hold: CellId | 'all' | null): 'dive' | number {
  if (hold) return 1
  const pinned = pinnedReveal()
  if (pinned !== null) return pinned
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 1
  return 'dive'
}

type Phase = 'aerial' | 'in' | 'section' | 'out'

/** a trackpad's momentum keeps sending wheel events for a second or so; a gap this long means a new gesture */
const GESTURE_GAP = 220
/** how far a finger moves before it counts as a swipe */
const SWIPE = 12

const editable = (t: EventTarget | null) =>
  t instanceof Element && !!t.closest('input, textarea, select, button, [contenteditable]:not([contenteditable="false"])')

/**
 * The dive. With the page at the top it holds the page still: the first scroll (wheel, swipe or key) plays the
 * move from the aerial shot down to the section instead, and the page scrolls normally once the camera has
 * landed. The rest of that gesture is swallowed, so a trackpad's momentum doesn't carry the page on by itself.
 * A fresh scroll up at the top flies back out.
 *
 * The page is never locked: wheel and touch are only caught while it's at the top, and if it moves anyway
 * (a link to a section, the scrollbar, the browser restoring the scroll on reload) the dive just finishes.
 */
function useDive(on: boolean, onPhase: (phase: Phase) => void) {
  useEffect(() => {
    if (!on) return
    let phase: Phase = reveal.p >= 1 ? 'section' : 'aerial'
    let raf = 0
    let lastWheel = 0
    let lastDelta = 0
    // swallowing the tail of the gesture that set the dive off
    let tail = false
    let landed = 0
    let touch: { y: number; top: boolean; used: boolean } | null = null
    let caught = false

    const atTop = () => window.scrollY <= 0
    const set = (next: Phase) => {
      phase = next
      onPhase(next)
      catchInput()
    }

    const fly = (to: 0 | 1) => {
      cancelAnimationFrame(raf)
      set(to ? 'in' : 'out')
      const from = reveal.p
      const span = DIVE_MS * Math.abs(to - from)
      const t0 = performance.now()
      const tick = (now: number) => {
        const k = span > 0 ? Math.min(1, (now - t0) / span) : 1
        reveal.p = from + (to - from) * k
        if (k < 1) {
          raf = requestAnimationFrame(tick)
          return
        }
        landed = now
        tail = to === 1
        set(to ? 'section' : 'aerial')
      }
      raf = requestAnimationFrame(tick)
    }
    // the scene isn't up yet, so there's nothing to watch: let the page scroll, and be on the section later
    const skip = () => {
      cancelAnimationFrame(raf)
      reveal.p = 1
      set('section')
    }
    const dive = () => {
      if (phase !== 'aerial') return
      if (reveal.ready) fly(1)
      else skip()
    }
    const rise = () => {
      if (phase === 'section' && reveal.ready && atTop()) fly(0)
    }

    const onWheel = (e: WheelEvent) => {
      // pinch zoom, and sideways swipes (the browser's back and forward)
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      const now = performance.now()
      const fresh = now - lastWheel > GESTURE_GAP
      const delta = Math.abs(e.deltaY)
      // a new swipe on top of the old one's momentum
      const harder = delta > lastDelta * 1.6 + 4
      lastWheel = now
      lastDelta = delta
      if (phase === 'section') {
        if (tail) {
          if (!fresh && !harder && now - landed < 1500) {
            e.preventDefault()
            return
          }
          tail = false
          catchInput()
        }
        if (e.deltaY < 0 && fresh && atTop() && reveal.ready) {
          e.preventDefault()
          rise()
        }
        return
      }
      if (phase === 'aerial' && !reveal.ready) {
        if (e.deltaY > 0) skip()
        return
      }
      e.preventDefault()
      if (e.deltaY > 1) dive()
    }

    const onTouchStart = (e: TouchEvent) => {
      touch = e.touches.length === 1 ? { y: e.touches[0].clientY, top: atTop(), used: false } : null
    }
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) return
      // > 0: the finger has moved up, which scrolls the page down
      const dy = touch ? touch.y - e.touches[0].clientY : 0
      if (phase === 'section') {
        if (touch && touch.top && !touch.used && dy < -SWIPE && atTop() && reveal.ready) {
          touch.used = true
          if (e.cancelable) e.preventDefault()
          rise()
        }
        return
      }
      if (phase === 'aerial' && !reveal.ready) {
        if (dy > SWIPE) skip()
        return
      }
      if (e.cancelable) e.preventDefault()
      if (touch && !touch.used && dy > SWIPE) {
        touch.used = true
        dive()
      }
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || editable(e.target)) return
      const k = e.key
      const down = k === ' ' ? !e.shiftKey : k === 'ArrowDown' || k === 'PageDown' || k === 'End'
      const up = k === ' ' ? e.shiftKey : k === 'ArrowUp' || k === 'PageUp' || k === 'Home'
      if (!down && !up) return
      if (phase === 'section') {
        if (up && atTop() && reveal.ready) {
          e.preventDefault()
          rise()
        }
        return
      }
      if (phase === 'aerial' && !reveal.ready) {
        if (down) skip()
        return
      }
      e.preventDefault()
      if (down) dive()
    }

    const onScroll = () => {
      if (phase !== 'section' && window.scrollY > 2) skip()
      catchInput()
    }

    // wheel and touch listeners that can stop the scroll make the browser wait on them, so they're only
    // there while there's something to catch: before and during the dive, and while the page is at the top
    function catchInput() {
      const want = phase !== 'section' || tail || atTop()
      if (want === caught) return
      caught = want
      if (want) {
        // whatever wheel gesture brought the page up here may still be going
        lastWheel = performance.now()
        window.addEventListener('wheel', onWheel, { passive: false })
        window.addEventListener('touchmove', onTouchMove, { passive: false })
      } else {
        window.removeEventListener('wheel', onWheel)
        window.removeEventListener('touchmove', onTouchMove)
      }
    }

    catchInput()
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      if (caught) {
        window.removeEventListener('wheel', onWheel)
        window.removeEventListener('touchmove', onTouchMove)
      }
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll)
    }
  }, [on, onPhase])
}

/**
 * Measures the band of the stage that's on screen with the page at the top (in NDC, inside the canvas's own
 * fade at the top and bottom), which the aerial shot is framed in.
 */
function useBand(stage: RefObject<HTMLDivElement | null>, on: boolean) {
  useLayoutEffect(() => {
    const st = stage.current
    if (!on || !st) {
      reveal.top = 1
      reveal.bottom = -1
      return
    }
    let raf = 0
    const measure = () => {
      raf = 0
      const r = st.getBoundingClientRect()
      const top = r.top + window.scrollY
      const y0 = Math.max(top + r.height * 0.07, 0)
      const y1 = Math.min(top + r.height * 0.87, window.innerHeight - 16)
      reveal.top = 1 - (2 * (y0 - top)) / r.height
      reveal.bottom = Math.min(reveal.top - 0.4, 1 - (2 * (y1 - top)) / r.height)
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('resize', queue)
    // the headline settling (web fonts, wrapping) moves the stage too
    const ro = new ResizeObserver(queue)
    if (st.parentElement) ro.observe(st.parentElement)
    void document.fonts?.ready.then(queue)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('resize', queue)
    }
  }, [stage, on])
}

// Keep the static illustration until the GPU has drawn the first frame.
function LiveFloor({ onReady }: { onReady: () => void }) {
  const [hold] = useState(heldView)
  // set before the scene mounts, so it starts on the right frame
  const [mode] = useState(() => {
    const m = introMode(hold)
    reveal.p = m === 'dive' ? (window.scrollY > 2 ? 1 : 0) : m
    return m
  })
  const [phase, setPhase] = useState<Phase>(() => (reveal.p >= 1 ? 'section' : 'aerial'))
  const [ready, setReady] = useState(false)
  const [inView, setInView] = useState(true)
  const stage = useRef<HTMLDivElement>(null)
  const handleReady = useCallback(() => {
    setReady(true)
    onReady()
  }, [onReady])

  useDive(mode === 'dive', setPhase)
  useBand(stage, mode !== 1)

  // pause the WebGL loop when the hero is off-screen
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <>
      <div className="hero__canvas" ref={stage}>
        <Suspense fallback={null}>
          <FactoryScene active={inView} hold={hold} onReady={handleReady} />
        </Suspense>
      </div>

      {mode === 'dive' && (
        <div className={`dive-cue${ready && phase === 'aerial' ? ' is-on' : ''}`} aria-hidden="true">
          Scroll To Look Inside
          <svg viewBox="0 0 12 12" width="12" height="12">
            <path d="M6 1.5v8M2.5 6.5 6 10l3.5-3.5" />
          </svg>
        </div>
      )}
    </>
  )
}

export function Hero() {
  const [supported, setSupported] = useState(false)
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  useEffect(() => {
    const gl = document.createElement('canvas').getContext('webgl2')
    setSupported(!!gl)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }, [])

  return (
    <section className="hero" id="top">
      <div className="wrap hero__head">
        <h1 className="display hero__title">
          {['We put robots', 'to work.'].map((line, i) => (
            <span className="hero__line" key={line}>
              <span>
                {i === 1 ? (
                  <>
                    to <em>work.</em>
                  </>
                ) : (
                  line
                )}
              </span>
            </span>
          ))}
        </h1>
        <p className="lead hero__sub">
          Fieldworks Engineering designs, builds and supports robotic automation for factories and warehouses. We stay on your
          floor until the line hits rate.
        </p>
        <div className="hero__cta">
          <a className="btn btn--ink btn--lg" href="#applications">
            See Our Solutions <Icon.Arrow width={16} height={16} />
          </a>
        </div>
      </div>

      <div className="hero__stage">
        <img
          className={`hero__poster${ready ? ' is-hidden' : ''}`}
          src="/cells/aerial.webp"
          alt="An orange factory surrounded by city blocks."
        />
        {supported && <LiveFloor onReady={onReady} />}
      </div>
    </section>
  )
}
