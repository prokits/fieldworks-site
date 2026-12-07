import { lazy, Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { CELLS, sim, telemetry, type CellId, type Telemetry } from '../scene/sim'
import { Icon, LogoMark } from './ui'

const FactoryScene = lazy(() => import('../scene/FactoryScene'))

const CYCLE_MS = 7000
const INTRO_MS = 3800

/** `?cell=palletizing` (or `all`) deep-links a view and stops the tour. */
function initialView(): { focus: CellId | null; auto: boolean } {
  if (typeof window === 'undefined') return { focus: null, auto: true }
  const q = new URLSearchParams(window.location.search).get('cell')
  if (q === 'all') return { focus: null, auto: false }
  const hit = CELLS.find((c) => c.id === q)
  return hit ? { focus: hit.id, auto: false } : { focus: null, auto: true }
}

export function Hero({ onTask }: { onTask: (text: string) => void }) {
  const [view] = useState(initialView)
  const [focus, setFocus] = useState<CellId | null>(view.focus)
  const [auto, setAuto] = useState(view.auto)
  const [inView, setInView] = useState(true)
  const stage = useRef<HTMLDivElement>(null)
  const float = useRef<HTMLDivElement>(null)

  // pause the WebGL loop when the hero is off-screen
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // overview first, then tour the cells
  useEffect(() => {
    if (!auto || !inView) return
    const id = window.setTimeout(
      () => {
        setFocus((f) => {
          const i = f ? CELLS.findIndex((c) => c.id === f) : -1
          return CELLS[(i + 1) % CELLS.length].id
        })
      },
      focus === null ? INTRO_MS : CYCLE_MS,
    )
    return () => window.clearTimeout(id)
  }, [auto, focus, inView])

  const select = useCallback((id: CellId | null) => {
    setAuto(false)
    setFocus((f) => (f === id ? null : id))
  }, [])

  return (
    <section className="hero" id="top">
      <div className="wrap hero__head">
        <motion.a
          href="#applications"
          className="pill-link"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="pill-link__dot" />
          <span>
            Now deploying palletizing<span className="pill-link__long"> &amp; machine-tending cells</span>
          </span>
          <Icon.Arrow width={14} height={14} />
        </motion.a>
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
          We design, deploy and run robotic cells inside real factories — and stay on your floor until the line hits rate.
        </motion.p>
      </div>

      <div className="hero__stage" ref={stage}>
        <div className="hero__canvas">
          <Suspense fallback={null}>
            <FactoryScene focus={focus} onSelect={select} active={inView} avoid={float} />
          </Suspense>
        </div>
        <motion.div
          className="hero__float"
          ref={float}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <TaskPrompt onSubmit={onTask} />
        </motion.div>
        <CellTabs focus={focus} auto={auto} onSelect={select} />
      </div>

      <div className="wrap hero__panel-wrap">
        <ForemanPanel focus={focus} />
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */

const EXAMPLES = [
  'Palletize 1,200 cases an hour off line 3…',
  'Load and unload two VMCs through second shift…',
  'Check caps and fill levels at 60 jars a minute…',
  'Move WIP totes between assembly and the dock…',
]

function useTypedPlaceholder(enabled: boolean) {
  const [text, setText] = useState('')
  useEffect(() => {
    if (!enabled) return
    let i = 0
    let c = 0
    let dir = 1
    let hold = 0
    const id = window.setInterval(() => {
      const target = EXAMPLES[i]
      if (hold > 0) {
        hold--
        return
      }
      c += dir
      if (c > target.length) {
        dir = -1
        hold = 40
        c = target.length
      } else if (c < 0) {
        dir = 1
        c = 0
        i = (i + 1) % EXAMPLES.length
        hold = 6
      }
      setText(target.slice(0, c))
    }, 38)
    return () => window.clearInterval(id)
  }, [enabled])
  return text
}

function TaskPrompt({ onSubmit }: { onSubmit: (text: string) => void }) {
  const [value, setValue] = useState('')
  const [file, setFile] = useState<string | null>(null)
  const [focused, setFocused] = useState(false)
  const typed = useTypedPlaceholder(!value && !focused)
  const area = useRef<HTMLTextAreaElement>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const text = [value.trim(), file ? `(Attached: ${file})` : ''].filter(Boolean).join('\n')
    if (!text) {
      area.current?.focus()
      return
    }
    onSubmit(text)
  }

  return (
    <form className="prompt" onSubmit={submit}>
      <label className="sr-only" htmlFor="task">
        Describe the job you want automated
      </label>
      <textarea
        id="task"
        ref={area}
        rows={2}
        value={value}
        placeholder={focused ? 'Describe the job you want automated…' : typed || ' '}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) submit(e)
        }}
      />
      <div className="prompt__row">
        <label className="prompt__attach">
          <Icon.Clip width={15} height={15} />
          <span>{file ? file : 'Attach a floor plan or line video'}</span>
          <input type="file" hidden accept="image/*,video/*,.pdf,.dwg,.dxf" onChange={(e) => setFile(e.target.files?.[0]?.name ?? null)} />
        </label>
        <button className="prompt__send" type="submit" aria-label="Send to an engineer">
          <Icon.ArrowUp width={16} height={16} />
        </button>
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */

function CellTabs({ focus, auto, onSelect }: { focus: CellId | null; auto: boolean; onSelect: (id: CellId) => void }) {
  return (
    <div className="cell-tabs" role="tablist" aria-label="Cells on the demo floor">
      {CELLS.map((c) => {
        const active = focus === c.id
        return (
          <button
            key={c.id}
            role="tab"
            aria-selected={active}
            className={`cell-tabs__tab${active ? ' is-active' : ''}`}
            onClick={() => onSelect(c.id)}
          >
            {active && auto ? (
              <svg className="cell-tabs__ring" viewBox="0 0 16 16" aria-hidden="true" key={c.id}>
                <circle cx="8" cy="8" r="6" />
                <circle cx="8" cy="8" r="6" className="cell-tabs__ring-fill" style={{ animationDuration: `${CYCLE_MS}ms` }} />
              </svg>
            ) : (
              <span className="cell-tabs__n">{c.n}</span>
            )}
            <span>{c.label}</span>
          </button>
        )
      })}
    </div>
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
