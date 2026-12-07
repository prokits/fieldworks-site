import { useRef } from 'react'
import { motion, useScroll, useSpring } from 'motion/react'
import { Reveal, SecHead } from '../components/ui'

/* ------------------------------------------------------------------ */
/* Capability marquee                                                  */
/* ------------------------------------------------------------------ */

const KIT = [
  '6-axis industrial arms',
  'Collaborative arms',
  'SCARA',
  'Delta pickers',
  'AMRs & AGVs',
  '2D / 3D vision',
  'Vacuum & soft EOAT',
  'Safety PLCs & light curtains',
  'Robot foundation models',
  'Foreman',
]

export function Platforms() {
  const row = [...KIT, ...KIT]
  return (
    <section className="platforms" aria-label="Hardware we deploy">
      <div className="wrap platforms__inner">
        <p className="platforms__label">
          <strong>Hardware-agnostic.</strong> <span className="muted">We spec what the job needs — not what we’re paid to push.</span>
        </p>
        <div className="marquee">
          <div className="marquee__track">
            {row.map((k, i) => (
              <span className="marquee__item mono" key={i} aria-hidden={i >= KIT.length}>
                <i />
                {k}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* 01 — the gap                                                         */
/* ------------------------------------------------------------------ */

export function Gap() {
  return (
    <section className="section gap" id="gap">
      <div className="wrap">
        <SecHead n="01" label="The gap" />
        <div className="gap__grid">
          <Reveal>
            <h2 className="h2">
              Robots can already do most of the work. <span className="muted">Almost none of it pencils out.</span>
            </h2>
            <p className="lead gap__lead">
              That gap isn’t a hardware problem. It’s a deployment problem — integration, change-overs, uptime, the 2 a.m.
              fault nobody is on site for. Closing it, one standardized job at a time, is the whole company.
            </p>
          </Reveal>
          <Reveal delay={0.1} className="gap__stats">
            <Meter value={74} label="of physical tasks a robot can technically perform today" caption="Technically possible" />
            <Meter value={0.3} label="of them where a robot is already cost-competitive with a person" caption="Economically sensible" accent />
            {/* TODO(fieldworks): confirm the source for these two figures and link it before launch. */}
            <p className="gap__source mono">Source: Anthropic research on physical-task automation, US, 2026.</p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

function Meter({ value, label, caption, accent = false }: { value: number; label: string; caption: string; accent?: boolean }) {
  return (
    <div className={`meter${accent ? ' meter--accent' : ''}`}>
      <div className="meter__top">
        <span className="meter__value">
          {value}
          <small>%</small>
        </span>
        <span className="mono muted">{caption}</span>
      </div>
      <div className="meter__track" role="img" aria-label={`${value} percent`}>
        <motion.div
          className="meter__fill"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          style={{ width: `max(${value}%, 3px)` }}
        />
      </div>
      <p className="meter__label">{label}</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 02 — approach                                                        */
/* ------------------------------------------------------------------ */

const PRINCIPLES = [
  {
    t: 'Standardized jobs only',
    d: 'If a task doesn’t repeat across sites, it doesn’t compound. We pass on one-off science projects — they earn services margins and teach us nothing we can reuse.',
    icon: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="6" y="6" width="14" height="14" rx="2" />
        <rect x="28" y="6" width="14" height="14" rx="2" />
        <rect x="6" y="28" width="14" height="14" rx="2" />
        <rect x="28" y="28" width="14" height="14" rx="2" className="fill" />
      </svg>
    ),
  },
  {
    t: 'Hardware-agnostic',
    d: 'Arms, cobots, SCARAs, AMRs, cameras. We spec what the job needs from whoever builds it best, and integrate it into one cell you can run.',
    icon: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="12" cy="36" r="5" />
        <path d="M12 31 L18 16 L32 19 L32 29" />
        <circle cx="32" cy="33" r="3" className="fill" />
        <path d="M4 42h16" />
      </svg>
    ),
  },
  {
    t: 'Their brain or ours',
    d: 'Off-the-shelf models where they’re proven. Our own Foreman stack where they aren’t. You get one cell that works — you never have to care which is which.',
    icon: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="8" y="10" width="32" height="28" rx="6" />
        <path d="M16 24h4l3-6 4 12 3-6h4" />
        <circle cx="24" cy="4" r="2" className="fill" />
        <path d="M24 6v4" />
      </svg>
    ),
  },
  {
    t: 'We stay on the floor',
    d: 'Commissioning is the start line. We own uptime with remote ops, spares staged on site and an engineer within driving distance.',
    icon: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M24 4l16 6v12c0 10-7 18-16 22C15 40 8 32 8 22V10z" />
        <path d="M17 24l5 5 9-10" className="stroke-signal" />
      </svg>
    ),
  },
]

export function Approach() {
  return (
    <section className="section approach" id="approach">
      <div className="wrap">
        <SecHead n="02" label="Narrow on purpose" />
        <div className="split">
          <Reveal>
            <h2 className="h2">We start narrow — where every site looks like the last one.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="lead">
              Pallet patterns, fixtures, takt times, inspection specs. We pick jobs bound by something your plant already
              standardizes, so every cell we install looks familiar to the robot — and the hundredth deployment is easier
              than the first.
            </p>
          </Reveal>
        </div>
        <div className="principles">
          {PRINCIPLES.map((p, i) => (
            <Reveal key={p.t} delay={i * 0.07} className="principle">
              <div className="principle__icon">{p.icon}</div>
              <span className="mono muted">0{i + 1}</span>
              <h3 className="h3">{p.t}</h3>
              <p>{p.d}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* 03 — applications                                                    */
/* ------------------------------------------------------------------ */

const APPS = [
  {
    t: 'Palletizing & depalletizing',
    d: 'Mixed-SKU patterns, slip sheets, label-out. Built for the end of line where people burn out fastest.',
    spec: 'Up to 20 kg · 3D carton vision',
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <rect x="58" y="52" width="16" height="12" />
        <rect x="76" y="52" width="16" height="12" />
        <rect x="58" y="38" width="16" height="12" />
        <rect x="76" y="38" width="16" height="12" className="fill" />
        <path d="M54 66h42" />
        <path d="M22 70V56 M22 56 L30 28 L48 32 L48 40" />
        <rect x="42" y="40" width="12" height="3" className="fill" />
      </svg>
    ),
  },
  {
    t: 'Machine tending',
    d: 'CNC, injection molding and presses. Keep spindles cutting through second and third shift, lights-out.',
    spec: 'VMC · lathe · IMM · press',
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <rect x="62" y="22" width="46" height="48" rx="2" />
        <rect x="70" y="34" width="24" height="22" />
        <path d="M20 70V58 M20 58 L28 34 L52 40 L62 44" />
        <circle cx="64" cy="45" r="2.5" className="fill" />
        <circle cx="102" cy="28" r="2" className="fill" />
      </svg>
    ),
  },
  {
    t: 'Case packing & kitting',
    d: 'Pick-to-box, kit assembly, insert and seal. Repetitive, high-mix work that never gets a stable crew.',
    spec: 'Pick-to-box · tray · kit',
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <path d="M60 42h44v24H60z" />
        <path d="M60 42l8-8h44l-8 8" />
        <rect x="66" y="48" width="10" height="10" className="fill" />
        <rect x="80" y="48" width="10" height="10" />
        <path d="M22 70V50 M22 50 L36 26 L52 30 L52 38" />
      </svg>
    ),
  },
  {
    t: 'Vision inspection',
    d: 'Caps, fill levels, labels, welds and surface defects at line speed — with a reject you can actually trust.',
    spec: 'Line-scan · 3D · AI defect models',
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <path d="M14 58h92" />
        <rect x="24" y="48" width="8" height="10" />
        <rect x="44" y="48" width="8" height="10" />
        <rect x="84" y="48" width="8" height="10" />
        <rect x="64" y="50" width="8" height="8" className="fill" />
        <path d="M68 14v8 M60 22h16v8H60z" />
        <path d="M62 30 L54 56 M74 30 L82 56" className="dash" />
      </svg>
    ),
  },
  {
    t: 'Intralogistics',
    d: 'AMRs moving WIP between cells, racking and the dock. No fixed conveyors, re-routable in an afternoon.',
    spec: 'AMR fleets · tote & pallet',
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <rect x="22" y="56" width="40" height="10" rx="3" />
        <rect x="28" y="44" width="28" height="12" className="fill" />
        <circle cx="30" cy="68" r="2" />
        <circle cx="54" cy="68" r="2" />
        <path d="M72 61h30" className="dash" />
        <path d="M96 55l6 6-6 6" />
      </svg>
    ),
  },
]

export function Applications() {
  return (
    <section className="section applications" id="applications">
      <div className="wrap">
        <SecHead n="03" label="What we deploy" />
        <div className="split">
          <Reveal>
            <h2 className="h2">Five jobs. Done properly, at every site.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="lead">
              Each application is a productized cell: a reference design, a tested skill library and a deployment playbook.
              Your site gets tuned to it, not reinvented for it.
            </p>
          </Reveal>
        </div>
        <div className="apps">
          {APPS.map((a, i) => (
            <Reveal key={a.t} delay={(i % 3) * 0.07} className="app">
              <div className="app__art">{a.art}</div>
              <div className="app__body">
                <h3 className="h3">{a.t}</h3>
                <p>{a.d}</p>
              </div>
              <div className="app__spec mono">{a.spec}</div>
            </Reveal>
          ))}
          <Reveal delay={0.14} className="app app--ask">
            <div className="app__body">
              <span className="mono">Something else?</span>
              <h3 className="h3">If it repeats, ask us.</h3>
              <p>Welding, dispensing, sanding, line-side assembly. We’ll tell you straight if it won’t pencil out.</p>
            </div>
            <a className="btn btn--ink" href="#contact">
              Describe the job
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* 04 — process                                                         */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    w: 'Week 0',
    t: 'Site walk',
    d: 'An engineer on your floor within a week. We film the job, measure the cell envelope and pull cycle and downtime data.',
  },
  {
    w: 'Weeks 1–2',
    t: 'Simulate & quote',
    d: 'A digital twin of your line proves reach, cycle time and payback before anything is bought. Fixed scope, fixed rate.',
  },
  {
    w: 'Weeks 3–6',
    t: 'Build & factory acceptance',
    d: 'We build the cell in our shop and run it against your real parts until it passes acceptance — on our time, not your production time.',
  },
  {
    w: 'Weeks 7–8',
    t: 'Install & commission',
    d: 'Installed around your schedule, usually over a weekend. Operators are trained at the cell, not in a conference room.',
  },
  {
    w: 'Week 9 →',
    t: 'Run, then expand',
    d: 'Foreman watches every cycle. Most faults are fixed remotely in minutes; when they aren’t, we’re on site. Then we do the next line.',
  },
]

export function Process() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] })
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 })
  return (
    <section className="section process" id="process">
      <div className="wrap">
        <SecHead n="04" label="How a deployment runs" />
        <div className="process__grid">
          <div className="process__aside">
            <Reveal>
              <h2 className="h2">Site walk to rate in about ten weeks.</h2>
              <p className="lead">
                The deployment is the product. Every step is a checklist we’ve run before — which is why our timelines are
                commitments, not estimates.
              </p>
              <a className="btn btn--ink btn--lg" href="#contact">
                Book a site walk <svg className="arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </a>
            </Reveal>
          </div>
          <div className="steps" ref={ref}>
            <div className="steps__rail" aria-hidden="true">
              <motion.div className="steps__rail-fill" style={{ scaleY: fill }} />
            </div>
            <ol className="steps__list">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.t} className="step" delay={0.05}>
                <span className="step__dot" aria-hidden="true" />
                <span className="mono step__week">{s.w}</span>
                <h3 className="h3">
                  <span className="muted">{String(i + 1).padStart(2, '0')}</span> {s.t}
                </h3>
                <p>{s.d}</p>
              </Reveal>
            ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
