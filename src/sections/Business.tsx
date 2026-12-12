import { useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { Icon, LogoMark, Reveal } from '../components/ui'
import { APPLICATIONS, appHref } from '../content/applications'
import { Link } from '../router'
import { SITE } from '../site'

/* ------------------------------------------------------------------ */
/* 05 — pricing                                                         */
/* ------------------------------------------------------------------ */

const PLANS = [
  {
    name: 'Output-based',
    tag: 'Most chosen',
    price: 'Base + per unit',
    sub: 'A monthly base plus a rate per pallet, part or pick.',
    points: ['No capex — we own the robot', 'Integration, service and monitoring included', 'Uptime SLA with service credits', 'Add volume without a new contract'],
    cta: 'Price My Cell',
    plan: 'output',
    featured: true,
  },
  {
    name: 'Subscription',
    price: 'Flat monthly',
    sub: 'One fixed fee per cell, unlimited cycles.',
    points: ['Predictable opex', 'Same SLA, spares and support', 'Upgrade hardware mid-term', 'Ideal for steady volumes'],
    cta: 'Talk To Sales',
    plan: 'subscription',
  },
  {
    name: 'Turnkey',
    price: 'Buy the cell',
    sub: 'Own it outright, keep us on for care.',
    points: ['Capex-friendly for owned lines', 'Fieldworks Care: monitoring & spares', 'New skills as they ship', 'Full documentation & training'],
    cta: 'Request A Quote',
    plan: 'turnkey',
  },
]

export function Pricing() {
  return (
    <section className="section pricing" id="pricing">
      <div className="wrap">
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
              <Link className={`btn ${p.featured ? 'btn--signal' : 'btn--ghost'}`} href={`/book-visit?plan=${p.plan}`}>
                {p.cta}
                <Icon.Arrow width={15} height={15} />
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* 06 — cost curve                                                      */
/* ------------------------------------------------------------------ */

// TODO(fieldworks): replace with your real baseline numbers once the first cells are live.
const LEDGER = [
  { m: 'Weeks from site walk to rate', now: '14', next: '6', how: 'Pre-validated cell designs per job family' },
  { m: 'Cells per remote engineer', now: '3', next: '10', how: 'Auto-recovery for the five most common faults' },
  { m: 'Truck rolls per cell, per month', now: '1.8', next: '0.3', how: 'Remote re-teach, spares staged on site' },
  { m: 'Integration cost ÷ hardware cost', now: '2.6×', next: '1.2×', how: 'Standard EOAT + our skills library' },
]

export function CostCurve() {
  return (
    <section className="section costcurve" id="cost">
      <div className="wrap">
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
/* 07 — the long game                                                   */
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
    d: 'We see every cycle on your floor. That becomes OEE, bottleneck and scheduling insight your MES doesn’t have.',
  },
]

export function LongGame() {
  return (
    <section className="section longgame">
      <div className="wrap">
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

export function Contact() {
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
            Want to tell us more about the line?{' '}
            <Link href="/book-visit" className="link">
              Use the full visit form
            </Link>
            , or write to{' '}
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
                  Book A Site Walk <Icon.Arrow width={16} height={16} />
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
              {APPLICATIONS.map((a) => (
                <Link key={a.slug} href={appHref(a.slug)}>
                  {a.t}
                </Link>
              ))}
            </div>
            <div>
              <span className="mono">Company</span>
              <Link href="/about">About</Link>
              <Link href="/careers">Careers</Link>
              <Link href="/#approach">Approach</Link>
              <Link href="/#process">Deployment</Link>
              <Link href="/#pricing">Pricing</Link>
            </div>
            <div>
              <span className="mono">Contact</span>
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              <Link href="/book-visit">Book a site visit</Link>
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
          <span className="footer__legal">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms &amp; Conditions</Link>
          </span>
        </div>
      </div>
    </footer>
  )
}
