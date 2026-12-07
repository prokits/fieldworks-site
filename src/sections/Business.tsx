import { useEffect, useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Icon, LogoMark, Reveal, SecHead } from '../components/ui'
import { SITE } from '../site'

/* ------------------------------------------------------------------ */
/* 05 — Foreman                                                         */
/* ------------------------------------------------------------------ */

const FEATURES = [
  {
    t: 'Perception',
    d: 'Vision models fine-tuned per SKU and per site, so a new carton or part is an afternoon’s work — not a re-integration.',
  },
  {
    t: 'Skills',
    d: 'Pick, place, tend, pack, inspect. Reusable behaviors that carry from one site to the next instead of being re-taught.',
  },
  {
    t: 'Remote ops',
    d: 'Exceptions route to a Fieldworks engineer in seconds. Most are resolved over the wire, without a truck roll.',
  },
  {
    t: 'Fleet learning',
    d: 'Every fault gets a root cause. Every fix ships to every cell running the same skill, overnight.',
  },
]

const FLEET = [
  { id: '01', name: 'Palletizing · Line 3', site: 'Plant A', state: 'Running', oee: 92 },
  { id: '02', name: 'VMC tending · Bay 2', site: 'Plant A', state: 'Running', oee: 88 },
  { id: '03', name: 'Vision pick · Fill line', site: 'Plant B', state: 'Assist', oee: 81 },
  { id: '04', name: 'AMR fleet · 4 units', site: 'Plant B', state: 'Running', oee: 95 },
  { id: '05', name: 'Palletizing · Line 1', site: 'Plant C', state: 'Running', oee: 90 },
  { id: '06', name: 'Case packing · Kit 2', site: 'Plant C', state: 'Commissioning', oee: 0 },
]

const EVENTS = [
  ['Cell 01', 'Carton skew detected — re-grip succeeded', '0.8 s'],
  ['Cell 03', 'Cap missing on jar #48211 — rejected', 'auto'],
  ['Fleet', 'Skill pick.carton v3.4 rolled out to 6 cells', 'ok'],
  ['Cell 03', 'Vacuum drop on SCARA B — remote re-teach', '3 m 12 s'],
  ['Cell 02', 'Tool wear 82% — swap scheduled 14:30', 'plan'],
  ['Cell 04', 'Aisle B blocked by pallet jack — rerouted', '+11 s'],
  ['Cell 05', 'Pattern change to SKU 2231-B, no stop', '0 s'],
  ['Remote', 'Light curtain muting fault cleared by engineer', '1 m 40 s'],
] as const

function stamp(offsetSec: number) {
  const d = new Date(Date.now() - offsetSec * 1000)
  return d.toTimeString().slice(0, 8)
}

export function Foreman() {
  const [head, setHead] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setHead((h) => h + 1), 2600)
    return () => window.clearInterval(id)
  }, [])
  const rows = Array.from({ length: 6 }, (_, i) => {
    const k = head - i
    const e = EVENTS[((k % EVENTS.length) + EVENTS.length) % EVENTS.length]
    return { key: k, cell: e[0], msg: e[1], meta: e[2], time: stamp(i * 37 + 4) }
  })

  return (
    <section className="section foreman" id="foreman">
      <div className="wrap">
        <SecHead n="05" label="The robot brain" dark />
        <div className="split split--dark">
          <Reveal>
            <h2 className="h2">
              Foreman. <span className="foreman__dim">The brain that ships with every cell.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="lead">
              Perception, skills and fleet operations in one stack. It runs on the best off-the-shelf models available, tuned
              on what we see in the field — and it’s how one engineer can watch over a dozen cells across three plants.
            </p>
          </Reveal>
        </div>

        <Reveal className="console" y={40}>
          <div className="console__bar">
            <div className="console__dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <div className="console__title">
              <LogoMark className="console__logo" /> foreman <span>/ fleet</span>
            </div>
            <div className="console__tabs mono">
              <span className="is-active">Cells</span>
              <span>Events</span>
              <span>Skills</span>
            </div>
          </div>
          <div className="console__body">
            <div className="console__fleet">
              <div className="console__head mono">
                <span>Cell</span>
                <span>Site</span>
                <span>State</span>
                <span>OEE</span>
              </div>
              {FLEET.map((c) => (
                <div className="console__row" key={c.id}>
                  <span>
                    <b className="mono">{c.id}</b> {c.name}
                  </span>
                  <span className="console__muted">{c.site}</span>
                  <span className={`chip chip--${c.state.toLowerCase()}`}>
                    <i />
                    {c.state}
                  </span>
                  <span className="console__oee">
                    {c.oee ? (
                      <>
                        <span className="console__bar-track">
                          <span style={{ width: `${c.oee}%` }} />
                        </span>
                        <span className="mono">{c.oee}%</span>
                      </>
                    ) : (
                      <span className="mono console__muted">—</span>
                    )}
                  </span>
                </div>
              ))}
            </div>
            <div className="console__log">
              <div className="console__head mono">
                <span>Live events</span>
                <span className="console__live">
                  <i /> streaming
                </span>
              </div>
              <ul>
                <AnimatePresence initial={false}>
                  {rows.map((r) => (
                    <motion.li
                      key={r.key}
                      layout
                      initial={{ opacity: 0, y: -12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <span className="mono console__time">{r.time}</span>
                      <span>
                        <b>{r.cell}</b> {r.msg}
                      </span>
                      <span className="mono console__meta">{r.meta}</span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </div>
          </div>
          <div className="console__foot">
            <div>
              <span className="console__big">1 : 12</span>
              <span className="mono console__muted">Engineer-to-cell target</span>
            </div>
            <div>
              <span className="console__big">94%</span>
              <span className="mono console__muted">Faults resolved remotely</span>
            </div>
            <div>
              <span className="console__big">&lt; 4 min</span>
              <span className="mono console__muted">Median time to assist</span>
            </div>
          </div>
        </Reveal>

        <div className="features">
          {FEATURES.map((f, i) => (
            <Reveal key={f.t} delay={i * 0.07} className="feature">
              <span className="mono">0{i + 1}</span>
              <h3 className="h3">{f.t}</h3>
              <p>{f.d}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* 06 — pricing                                                         */
/* ------------------------------------------------------------------ */

const PLANS = [
  {
    name: 'Output-based',
    tag: 'Most chosen',
    price: 'Base + per unit',
    sub: 'A monthly base plus a rate per pallet, part or pick.',
    points: ['No capex — we own the robot', 'Integration, service and Foreman included', 'Uptime SLA with service credits', 'Add volume without a new contract'],
    cta: 'Price My Cell',
    featured: true,
  },
  {
    name: 'Subscription',
    price: 'Flat monthly',
    sub: 'One fixed fee per cell, unlimited cycles.',
    points: ['Predictable opex', 'Same SLA, spares and support', 'Upgrade hardware mid-term', 'Ideal for steady volumes'],
    cta: 'Talk to Sales',
  },
  {
    name: 'Turnkey',
    price: 'Buy the cell',
    sub: 'Own it outright, keep us on for care.',
    points: ['Capex-friendly for owned lines', 'Fieldworks Care: monitoring & spares', 'New skills as they ship', 'Full documentation & training'],
    cta: 'Request a Quote',
  },
]

export function Pricing() {
  return (
    <section className="section pricing" id="pricing">
      <div className="wrap">
        <SecHead n="06" label="Pricing" />
        <div className="split">
          <Reveal>
            <h2 className="h2">Pay per pallet. Not per robot.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="lead">
              We carry the hardware. You pay a monthly base plus a rate for each unit of work the cell does. When you give it
              more work, it simply earns more — no new integration, no new PO.
            </p>
          </Reveal>
        </div>

        <Reveal className="formula" delay={0.05}>
          <span className="mono muted">Your invoice</span>
          <code>
            monthly <b>=</b> base <b>+</b> units <b>×</b> rate
          </code>
          <span className="formula__note">Rates are fixed for the term. Volume tiers kick in automatically.</span>
        </Reveal>

        <div className="plans">
          {PLANS.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.08} className={`plan${p.featured ? ' plan--featured' : ''}`}>
              <div className="plan__top">
                <span className="mono">{p.name}</span>
                {p.tag && <span className="plan__tag mono">{p.tag}</span>}
              </div>
              <div className="plan__price">{p.price}</div>
              <p className="plan__sub">{p.sub}</p>
              <ul>
                {p.points.map((pt) => (
                  <li key={pt}>
                    <Icon.Check width={16} height={16} />
                    {pt}
                  </li>
                ))}
              </ul>
              <a className={`btn ${p.featured ? 'btn--signal' : 'btn--ghost'}`} href="#contact">
                {p.cta}
                <Icon.Arrow width={15} height={15} />
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* 07 — cost curve                                                      */
/* ------------------------------------------------------------------ */

// TODO(fieldworks): replace with your real baseline numbers once the first cells are live.
const LEDGER = [
  { m: 'Weeks from site walk to rate', now: '14', next: '6', how: 'Pre-validated cell designs per job family' },
  { m: 'Cells per remote engineer', now: '3', next: '10', how: 'Auto-recovery for the five most common faults' },
  { m: 'Truck rolls per cell, per month', now: '1.8', next: '0.3', how: 'Remote re-teach, spares staged on site' },
  { m: 'Integration cost ÷ hardware cost', now: '2.6×', next: '1.2×', how: 'Standard EOAT + the Foreman skills library' },
]

export function CostCurve() {
  return (
    <section className="section costcurve" id="cost">
      <div className="wrap">
        <SecHead n="07" label="Our cost curve" />
        <div className="split">
          <Reveal>
            <h2 className="h2">Hardware is the cheap part. We engineer the rest down.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="lead">
              Integration, commissioning and keeping a cell running cost more than the robot. So that’s what we measure, and
              every deployment has to move at least one of these numbers.
            </p>
          </Reveal>
        </div>
        <Reveal className="ledger" y={30}>
          <div className="ledger__head mono">
            <span>Choke point</span>
            <span>First cells</span>
            <span>Next target</span>
            <span>What unlocks it</span>
          </div>
          {LEDGER.map((r) => (
            <div className="ledger__row" key={r.m}>
              <span className="ledger__m">{r.m}</span>
              <span className="ledger__num muted">{r.now}</span>
              <span className="ledger__num">
                <svg width="18" height="10" viewBox="0 0 18 10" aria-hidden="true">
                  <path d="M0 5h15M11 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
                <b>{r.next}</b>
              </span>
              <span className="ledger__how">{r.how}</span>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* 08 — the long game                                                   */
/* ------------------------------------------------------------------ */

const ACTS = [
  {
    k: 'Act 1',
    t: 'One narrow job',
    d: 'We win a single standardized task, prove the rate, and keep it running. The deployment is the product.',
  },
  {
    k: 'Act 2',
    t: 'Every line like it',
    d: 'The second cell at a site reuses the first one’s design, data and training. Same job, next line, half the effort.',
  },
  {
    k: 'Act 3',
    t: 'Care for life',
    d: 'Like elevators, the install starts the relationship: monitoring, spares, retrofits and new skills for the life of the cell.',
  },
  {
    k: 'Act 4',
    t: 'Line intelligence',
    d: 'Foreman sees every cycle on your floor. That becomes OEE, bottleneck and scheduling insight your MES doesn’t have.',
  },
]

export function LongGame() {
  return (
    <section className="section longgame">
      <div className="wrap">
        <SecHead n="08" label="The long game" />
        <Reveal>
          <h2 className="h2 longgame__title">The first cell is how we earn the second.</h2>
        </Reveal>
        <div className="acts">
          {ACTS.map((a, i) => (
            <Reveal key={a.k} delay={i * 0.08} className="act">
              <div className="act__bar" style={{ ['--i' as string]: i }} aria-hidden="true" />
              <span className="mono act__k">{a.k}</span>
              <h3 className="h3">{a.t}</h3>
              <p>{a.d}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* contact                                                              */
/* ------------------------------------------------------------------ */

export function Contact({ task, setTask }: { task: string; setTask: (t: string) => void }) {
  const [sent, setSent] = useState(false)
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    // TODO(fieldworks): wire this to your CRM / form endpoint. For now it only confirms locally.
    setSent(true)
  }
  return (
    <section className="section contact" id="contact">
      <div className="wrap contact__grid">
        <div className="contact__copy">
          <SecHead n="09" label="Start here" />
          <Reveal>
            <h2 className="h2 contact__title">Show us the job nobody wants to staff.</h2>
            <p className="lead">Tell us what the job is and where it runs. An engineer — not a sales rep — will reply.</p>
          </Reveal>
          <ol className="next">
            {['An engineer replies within one business day.', 'A 30-minute call to size the job and the payback.', 'A site walk, usually within the week.'].map((s, i) => (
              <li key={s}>
                <span className="mono">0{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          <p className="contact__mail">
            Or write to{' '}
            <a href={`mailto:${SITE.email}`} className="link">
              {SITE.email}
            </a>
          </p>
        </div>

        <Reveal className="form-card" delay={0.1}>
          {sent ? (
            <div className="form-done">
              <div className="form-done__icon">
                <Icon.Check width={22} height={22} />
              </div>
              <h3 className="h3">Got it. An engineer will be in touch.</h3>
              <p className="muted">We usually reply within one business day. Feel free to send a line video in the meantime.</p>
              <button className="btn btn--ghost" onClick={() => setSent(false)}>
                Send Another
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="form">
              <div className="form__row">
                <Field label="Name" name="name" autoComplete="name" required />
                <Field label="Work email" name="email" type="email" autoComplete="email" required />
              </div>
              <div className="form__row">
                <Field label="Company" name="company" autoComplete="organization" required />
                <Field label="Plant location" name="location" placeholder="City, state" />
              </div>
              <label className="field">
                <span className="mono">The job</span>
                <textarea
                  name="job"
                  rows={4}
                  value={task}
                  onChange={(e) => setTask(e.target.value)}
                  placeholder="What’s the task, how many shifts, and what’s the rate today?"
                  required
                />
              </label>
              <div className="form__row form__row--end">
                <label className="field">
                  <span className="mono">Shifts</span>
                  <select name="shifts" defaultValue="2">
                    <option value="1">1 shift</option>
                    <option value="2">2 shifts</option>
                    <option value="3">3 shifts / 24×7</option>
                  </select>
                </label>
                <button className="btn btn--ink btn--lg" type="submit">
                  Book a Site Walk <Icon.Arrow width={16} height={16} />
                </button>
              </div>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  )
}

function Field({ label, ...rest }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field">
      <span className="mono">{label}</span>
      <input {...rest} />
    </label>
  )
}

/* ------------------------------------------------------------------ */
/* footer                                                               */
/* ------------------------------------------------------------------ */

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__top">
          <div className="footer__brand">
            <LogoMark className="footer__mark" />
            <p>Robots that clock in, every shift.</p>
          </div>
          <nav className="footer__cols" aria-label="Footer">
            <div>
              <span className="mono">Deploy</span>
              <a href="#applications">Palletizing</a>
              <a href="#applications">Machine tending</a>
              <a href="#applications">Vision inspection</a>
              <a href="#applications">Intralogistics</a>
            </div>
            <div>
              <span className="mono">Company</span>
              <a href="#approach">Approach</a>
              <a href="#process">Deployment</a>
              <a href="#foreman">Foreman</a>
              <a href="#pricing">Pricing</a>
            </div>
            <div>
              <span className="mono">Contact</span>
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              <a href="#contact">Book a site walk</a>
              <a href={SITE.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </div>
          </nav>
        </div>
        <div className="footer__word" aria-hidden="true">
          Fieldworks
        </div>
        <div className="footer__bottom mono">
          <span>© {new Date().getFullYear()} Fieldworks Engineering</span>
          <span>Systems integration · Robotics · Automation</span>
        </div>
      </div>
    </footer>
  )
}
