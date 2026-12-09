import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { CELLS, sim, telemetry, type CellId, type Telemetry } from '../scene/sim'
import { Icon, LogoMark } from './ui'

const FactoryScene = lazy(() => import('../scene/FactoryScene'))

/** `?cell=palletizing` (or `all`) holds the camera on one view and ignores the pointer. */
function heldView(): CellId | 'all' | null {
  if (typeof window === 'undefined') return null
  const q = new URLSearchParams(window.location.search).get('cell')
  if (q === 'all') return 'all'
  return CELLS.find((c) => c.id === q)?.id ?? null
}

export function Hero() {
  const [hold] = useState(heldView)
  // the cell under the pointer (or held); the Foreman panel follows it
  const [focus, setFocus] = useState<CellId | null>(hold === 'all' ? null : hold)
  const [inView, setInView] = useState(true)
  const stage = useRef<HTMLDivElement>(null)

  // pause the WebGL loop when the hero is off-screen
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section className="hero" id="top">
      <div className="wrap hero__head">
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
        <motion.div
          className="hero__cta"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          <a className="btn btn--ink btn--lg" href="#applications">
            See our solutions <Icon.Arrow width={16} height={16} />
          </a>
        </motion.div>
      </div>

      <div className="hero__stage" ref={stage}>
        <div className="hero__canvas">
          <Suspense fallback={null}>
            <FactoryScene active={inView} hold={hold} onFocus={setFocus} />
          </Suspense>
        </div>
      </div>

      <div className="wrap hero__panel-wrap">
        <ForemanPanel focus={focus} />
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
