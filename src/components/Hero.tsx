import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { CELLS, sim, telemetry, tour, type CellId, type Telemetry } from '../scene/sim'
import { LogoMark } from './ui'

const FactoryScene = lazy(() => import('../scene/FactoryScene'))

/** the fixed nav's height; a pinned stage that fits below it is centred in the space left */
const NAV_H = 68

/** `?cell=palletizing` (or `all`) pins the camera on one view and ignores the scroll. */
function fixedView(): number | null {
  if (typeof window === 'undefined') return null
  const q = new URLSearchParams(window.location.search).get('cell')
  if (q === 'all') return 0
  const i = CELLS.findIndex((c) => c.id === q)
  return i >= 0 ? i + 1 : null
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

/**
 * Scroll progress through the pinned stage (0…1) to a tour position (0 = overview, 1…4 = the cells).
 * The camera holds at each stop for a stretch of scroll before travelling to the next, and the
 * first and last stops get a little extra so the tour starts and ends at rest.
 */
function tourPosition(u: number) {
  const n = CELLS.length
  const x = Math.min(Math.max(u * (n + 0.5) - 0.25, 0), n)
  const i = Math.min(Math.floor(x), n - 1)
  return i + smoothstep(0.2, 0.8, x - i)
}

export function Hero() {
  const [fixed] = useState(fixedView)
  const [focus, setFocus] = useState<CellId | null>(fixed ? CELLS[fixed - 1].id : null)
  const [inView, setInView] = useState(true)
  const [pinTop, setPinTop] = useState(0)
  const head = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)

  // pause the WebGL loop when the hero is off-screen
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // the stage pins while the page scrolls past it, and the scroll drives the camera along the floor
  useEffect(() => {
    if (fixed !== null) {
      tour.p = fixed
      return
    }
    const headEl = head.current
    const trackEl = track.current
    const pinEl = pin.current
    if (!headEl || !trackEl || !pinEl) return
    let natural = 0 // the stage's page offset when it isn't pinned
    let top = 0 // the stage's viewport offset while pinned
    let height = 0
    let fade = 1
    let raf = 0

    const update = () => {
      raf = 0
      const r = trackEl.getBoundingClientRect()
      // the headline fades as it scrolls up under the nav, gone by the time the stage pins
      headEl.style.opacity = String(Math.min(Math.max(1 - (natural - r.top) / fade, 0), 1))
      const range = r.height - height
      const u = range > 0 ? Math.min(Math.max((top - r.top) / range, 0), 1) : 0
      tour.p = tourPosition(u)
      const i = Math.round(tour.p)
      setFocus(i === 0 ? null : CELLS[i - 1].id)
    }
    // a stage that fits under the nav is centred there; a taller one pins with its bottom on the fold
    const measure = () => {
      const vh = window.innerHeight
      height = pinEl.offsetHeight
      natural = trackEl.getBoundingClientRect().top + window.scrollY
      top = height <= vh - NAV_H ? NAV_H + (vh - NAV_H - height) / 2 : vh - height
      // never pin lower than the stage already sits, or the tour would start before any scrolling
      top = Math.min(top, natural)
      fade = Math.max(natural - top, 120)
      setPinTop(top)
      update()
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    const ro = new ResizeObserver(measure)
    ro.observe(pinEl)
    ro.observe(headEl)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', onScroll, { passive: true })
    measure()
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [fixed])

  return (
    <section className="hero" id="top">
      <div className="wrap hero__head" ref={head}>
        <h1 className="display hero__title">
          {['We put robots', 'to work.'].map((line, i) => (
            <span className="hero__line" key={line}>
              <motion.span
                initial={{ y: '105%' }}
                animate={{ y: '0%' }}
                transition={{ duration: 1.1, delay: 0.08 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
              >
                {i === 1 ? (
                  <>
                    to <em>work.</em>
                  </>
                ) : (
                  line
                )}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p
          className="lead hero__sub"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          Fieldworks Engineering designs, builds and supports robotic automation for factories and warehouses. We stay on your floor until the line hits rate.
        </motion.p>
      </div>

      <div className="hero__track" ref={track}>
        <div className="hero__pin" ref={pin} style={{ top: pinTop }}>
          <div className="hero__stage" ref={stage}>
            <div className="hero__canvas">
              <Suspense fallback={null}>
                <FactoryScene active={inView} />
              </Suspense>
            </div>
          </div>
          <div className="wrap hero__panel-wrap">
            <ForemanPanel focus={focus} />
          </div>
        </div>
        {fixed === null && <div className="hero__tour" aria-hidden="true" />}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */

function overview(t: number): Telemetry {
  const s = CELLS.map((c) => telemetry(c.id, t))
  const sum = s[0].series.map((_, i) => s.reduce((a, x) => a + x.series[i] / x.series[x.series.length - 1], 0) * 25)
  return {
    status: 'running',
    statusLabel: '4 of 4 cells running',
    kpis: [
      { label: 'Cells online', value: '4', unit: '/ 4' },
      { label: 'Fleet uptime', value: '99.2', unit: '%' },
      { label: 'Units today', value: (6240 + 182 + 14820 + Math.floor(t / 2.1)).toLocaleString('en-US'), live: true },
      { label: 'Interventions', value: '0' },
    ],
    series: sum,
  }
}

function ForemanPanel({ focus }: { focus: CellId | null }) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setTick((x) => x + 1), 300)
    return () => window.clearInterval(id)
  }, [])
  const data = focus ? telemetry(focus, sim.t) : overview(sim.t)
  const cell = focus ? CELLS.find((c) => c.id === focus)! : null
  void tick

  return (
    <div className="foreman-panel">
      <div className="foreman-panel__bar">
        <div className="foreman-panel__crumbs">
          <LogoMark className="foreman-panel__logo" />
          <span className="foreman-panel__app">Foreman</span>
          <span className="foreman-panel__sep">/</span>
          <span className="foreman-panel__cell">{cell ? `Cell ${cell.n} · ${cell.label}` : 'Demo floor · all cells'}</span>
        </div>
        <div className="foreman-panel__meta">
          <span className="status">
            <span className="status__dot" />
            {data.statusLabel}
          </span>
          <span className="mono muted foreman-panel__note">Simulated demo data</span>
        </div>
      </div>
      <div className="foreman-panel__body">
        {data.kpis.map((k) => (
          <div className="kpi" key={k.label}>
            <div className="mono muted">{k.label}</div>
            <div className="kpi__value">
              {k.value}
              {k.unit && <span className="kpi__unit">{k.unit}</span>}
            </div>
          </div>
        ))}
        <div className="kpi kpi--spark">
          <div className="mono muted">{cell ? 'Throughput · last 2 h' : 'Fleet output · last 2 h'}</div>
          <Sparkline values={data.series} />
        </div>
      </div>
      <p className="foreman-panel__line muted">{cell ? cell.line : 'Palletizing · Machine tending · Vision pick · AMR fleet'}</p>
    </div>
  )
}

function Sparkline({ values }: { values: number[] }) {
  const w = 220
  const h = 44
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 4 - ((v - min) / span) * (h - 10)] as const)
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1]
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Throughput trend, steady">
      <defs>
        <linearGradient id="spark-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FF5B1F" stopOpacity="0.18" />
          <stop offset="1" stopColor="#FF5B1F" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${w} ${h} L0 ${h} Z`} fill="url(#spark-fill)" />
      <path d={d} fill="none" stroke="#FF5B1F" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="3" fill="#FF5B1F" />
    </svg>
  )
}
