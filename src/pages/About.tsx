import { CtaBand, PageHead } from '../components/page'
import { Reveal } from '../components/ui'
import { Link, useTitle } from '../router'

/** The three places the work happens. They're the same rooms you see in the plant on the home page. */
const PLACES = [
  {
    t: 'The Integration Shop',
    d: 'Every cell is built here first and run against your real parts until it passes factory acceptance. Problems get found on our time, not your production time.',
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <path d="M14 70V30l24-12 24 12 24-12 24 12v40" />
        <path d="M40 70V56 M40 56 L48 40 L64 44 L64 50" />
        <rect x="70" y="52" width="22" height="18" />
        <rect x="60" y="48" width="8" height="4" className="fill" />
      </svg>
    ),
  },
  {
    t: 'The Ops Room',
    d: 'Every cell we run reports every cycle. Engineers here see faults as they happen, and most are fixed remotely before anyone on your floor has to call.',
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <rect x="22" y="16" width="34" height="22" rx="2" />
        <rect x="62" y="16" width="34" height="22" rx="2" />
        <path d="M28 30l6-6 6 4 10-8" className="dash" />
        <rect x="68" y="24" width="8" height="8" className="fill" />
        <path d="M30 70V54h60v16 M40 54v-6h40v6" />
      </svg>
    ),
  },
  {
    t: 'The Field',
    d: 'An engineer within driving distance of every site we run, with spares staged on the floor. When something needs hands, they’re hours away, not a flight.',
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <rect x="18" y="40" width="44" height="24" rx="2" />
        <path d="M62 48h18l10 10v6H62z" />
        <circle cx="30" cy="66" r="4" />
        <circle cx="78" cy="66" r="4" />
        <rect x="26" y="46" width="12" height="10" className="fill" />
        <path d="M94 40h12" className="dash" />
      </svg>
    ),
  },
]

const RULES = [
  { t: 'Engineers Answer The Phone', d: 'The person who scopes your job is the person who builds it. No hand-off from sales to delivery, no telephone game.' },
  { t: 'Say No Early', d: 'If a job won’t pay back, we say so on the first call. A cell that doesn’t pencil out is bad for you and worse for us.' },
  { t: 'Rate Is The Finish Line', d: 'Commissioning isn’t done. Done is the line running at the rate we agreed, on every shift, for weeks.' },
  { t: 'Write It Down Once', d: 'Every fault we fix and every site we learn from goes into the playbook, so the next install doesn’t repeat it.' },
  { t: 'Safety Isn’t A Line Item', d: 'Risk assessment comes before layout, and we never cut guarding, interlocks or training to hit a price.' },
]

const TEAMS = [
  { t: 'Applications Engineering', d: 'Walk the floor, simulate the cell, size the payback and write the quote.' },
  { t: 'Mechanical Design', d: 'Grippers, fixtures, guarding and the cell frame, designed once and reused.' },
  { t: 'Controls & Safety', d: 'PLCs, safety circuits and the handshakes with your machines and MES.' },
  { t: 'Robotics Software', d: 'Motion, vision and the skill library that every cell draws on.' },
  { t: 'Field Service', d: 'Install, commission, train your operators and keep the cells running.' },
  { t: 'Remote Operations', d: 'Watch every cycle, catch faults early and fix most of them without a truck roll.' },
]

export default function AboutPage() {
  useTitle('About Us — Fieldworks Engineering')
  return (
    <>
      <PageHead
        title="About Us"
        lead="Integrators who stay. Fieldworks Engineering designs, builds and runs automation cells for factories and warehouses, and we judge ourselves on one thing: whether the line hits rate and stays there."
      />

      <section className="section">
        <div className="wrap about-story">
          <Reveal>
            <h2 className="h2">Why We Started.</h2>
          </Reveal>
          <Reveal delay={0.1} className="about-story__body">
            <p className="lead">
              Robots can already do most of the physical work in a plant. Almost none of it pays back, and the robot isn’t
              the reason. Integration, change-overs and keeping a cell running cost more than the hardware does.
            </p>
            <p>
              Most integrators are paid to install and leave. The cell gets commissioned, the team flies home, and the first
              fault at 2 a.m. becomes the plant’s problem. Over time, operators stop trusting it and the robot ends up behind a
              fence doing half its job.
            </p>
            <p>
              We built Fieldworks the other way around. We start with narrow jobs that look the same from one site to the next,
              productize the cell for each one, and stay on the floor after go-live. Most of our customers pay per unit of work
              the cell does, so if it isn’t running, we aren’t earning. That keeps our incentives where yours are.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section about-places">
        <div className="wrap">
          <div className="split">
            <Reveal>
              <h2 className="h2">Where The Work Happens.</h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="lead">
                Three rooms, one job. If you scrolled past the plant on our <Link href="/" className="link">home page</Link>,
                you’ve already seen them.
              </p>
            </Reveal>
          </div>
          <div className="trio">
            {PLACES.map((p, i) => (
              <Reveal key={p.t} delay={i * 0.08} className="card card--art">
                <div className="app__art">{p.art}</div>
                <h3 className="h3">{p.t}</h3>
                <p>{p.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="split">
            <Reveal>
              <h2 className="h2">Rules We Run By.</h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="lead">Five things every person here agrees to, from the first site walk to the hundredth service call.</p>
            </Reveal>
          </div>
          <Reveal className="rules" y={30}>
            {RULES.map((r, i) => (
              <div className="rules__row" key={r.t}>
                <span className="mono signal">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="rules__t">{r.t}</h3>
                <p>{r.d}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section about-team">
        <div className="wrap">
          <div className="split">
            <Reveal>
              <h2 className="h2">One Team, Whole Cells.</h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="lead">
                Every discipline it takes to put a robot to work sits under one roof, so nothing gets lost between a
                subcontractor and the next one.
              </p>
            </Reveal>
          </div>
          <div className="teams">
            {TEAMS.map((t, i) => (
              <Reveal key={t.t} delay={(i % 3) * 0.07} className="principle">
                <h3 className="h3">{t.t}</h3>
                <p>{t.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title="Build The Next Cell With Us."
        body="We’re hiring engineers and technicians who’d rather be on a factory floor than in a slide deck."
        primary={{ href: '/careers', label: 'See Open Roles' }}
        secondary={{ href: '/book-visit', label: 'Book A Visit' }}
      />
    </>
  )
}
