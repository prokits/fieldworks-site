import { useRef } from 'react'
import { motion, useScroll, useSpring } from 'motion/react'
import { Icon, Reveal } from '../components/ui'
import { APPLICATIONS, appHref } from '../content/applications'
import { Link } from '../router'

/* ------------------------------------------------------------------ */
/* 01 — the gap                                                         */
/* ------------------------------------------------------------------ */

export function Gap() {
  return (
    <section className="section gap" id="gap">
      <div className="wrap">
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
    d: 'Off-the-shelf models where they’re proven. Our own software where they aren’t. You get one cell that works — you never have to care which is which.',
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

export function Applications() {
  return (
    <section className="section applications" id="applications">
      <div className="wrap">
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
          {APPLICATIONS.map((a, i) => (
            <Reveal key={a.slug} delay={(i % 3) * 0.07} className="app app--link">
              <div className="app__art">{a.art}</div>
              <div className="app__body">
                <h3 className="h3">
                  <Link href={appHref(a.slug)} className="app__link">
                    {a.t}
                  </Link>
                </h3>
                <p>{a.d}</p>
              </div>
              <div className="app__spec mono">
                {a.spec}
                <Icon.Arrow width={14} height={14} />
              </div>
            </Reveal>
          ))}
          <Reveal delay={0.14} className="app app--ask">
            <div className="app__body">
              <span className="mono">Something else?</span>
              <h3 className="h3">If it repeats, ask us.</h3>
              <p>Welding, dispensing, sanding, line-side assembly. We’ll tell you straight if it won’t pencil out.</p>
            </div>
            <Link className="btn btn--ink" href="/book-visit?app=other">
              Describe The Job
            </Link>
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
    d: 'We watch every cycle. Most faults are fixed remotely in minutes; when they aren’t, we’re on site. Then we do the next line.',
  },
]

export function Process() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] })
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 })
  return (
    <section className="section process" id="process">
      <div className="wrap">
        <div className="process__grid">
          <div className="process__aside">
            <Reveal>
              <h2 className="h2">Site walk to rate in about ten weeks.</h2>
              <p className="lead">
                The deployment is the product. Every step is a checklist we’ve run before — which is why our timelines are
                commitments, not estimates.
              </p>
              <Link className="btn btn--ink btn--lg" href="/book-visit">
                Book A Site Walk <Icon.Arrow width={16} height={16} />
              </Link>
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
