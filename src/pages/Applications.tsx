import { AppIndex } from '../components/AppIndex'
import { CtaBand, PageHead } from '../components/page'
import { Icon, Reveal } from '../components/ui'
import { APPLICATIONS, ON_REQUEST, appHref, titleCase } from '../content/applications'
import { Link, useTitle } from '../router'

const KIT = [
  {
    t: 'A Reference Design',
    d: 'The cell layout, hardware list, safety concept and wiring are drawn once and reused. Your site gets a tuned copy, not a blank sheet.',
  },
  {
    t: 'A Tested Skill Library',
    d: 'Grasps, patterns, recovery moves and machine handshakes that have already run thousands of hours on other floors.',
  },
  {
    t: 'A Deployment Playbook',
    d: 'The same checklist from site walk to rate, so the install takes weeks, not quarters, and the timeline is a commitment.',
  },
]

export default function ApplicationsPage() {
  useTitle('Applications — Fieldworks Engineering')
  return (
    <>
      <PageHead
        title="Applications"
        lead="Five jobs, done properly. Each one is a productized cell we’ve built before. Pick the job, and we tune the cell to your parts, your rate and your floor."
      />

      <section className="app-index-section">
        <div className="wrap">
          <AppIndex apps={APPLICATIONS} />
        </div>
      </section>

      {APPLICATIONS.map((a, i) => (
        <section className="section app-sheet" id={a.slug} key={a.slug}>
          <div className="wrap app-sheet__grid">
            <Reveal className="app-sheet__copy">
              <span className="mono app-sheet__n">0{i + 1} / 0{APPLICATIONS.length}</span>
              <h2 className="h2">{titleCase(a.t)}</h2>
              <p className="lead">{a.long}</p>
              <div className="page-head__actions">
                <Link className="btn btn--ink btn--lg" href={appHref(a.slug)}>
                  View Application <Icon.Arrow width={16} height={16} />
                </Link>
                <Link className="btn btn--ghost btn--lg" href={`/book-visit?app=${a.slug}`}>
                  Book A Visit
                </Link>
              </div>
            </Reveal>

            <Reveal className="app-sheet__panel" delay={0.08}>
              <div className="app-sheet__art app__art">{a.art}</div>
              <dl className="specs">
                {a.sheet.map((s) => (
                  <div key={s.k}>
                    <dt className="mono">{s.k}</dt>
                    <dd>{s.v}</dd>
                  </div>
                ))}
              </dl>
              <div className="app-sheet__lists">
                <div>
                  <h3 className="mono app-sheet__label">Where It Fits</h3>
                  <ul className="ticks">
                    {a.fits.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="mono app-sheet__label">What’s In The Cell</h3>
                  <ul className="ticks">
                    {a.includes.map((f) => (
                      <li key={f}>
                        <Icon.Check width={15} height={15} />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      ))}

      <section className="section on-request">
        <div className="wrap">
          <div className="split">
            <Reveal>
              <h2 className="h2">If It Repeats, Ask Us.</h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="lead">
                These aren’t standard cells yet, but we take them on when the job is repeatable and the payback is real.
                If it won’t pencil out, we’ll tell you on the first call.
              </p>
            </Reveal>
          </div>
          <div className="principles">
            {ON_REQUEST.map((r, i) => (
              <Reveal key={r.t} delay={i * 0.07} className="principle">
                <span className="mono muted">On Request</span>
                <h3 className="h3">{r.t}</h3>
                <p>{r.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="split">
            <Reveal>
              <h2 className="h2">What Every Cell Ships With.</h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="lead">
                A cell is more than a robot on a base. These three things are why the tenth install of a job is faster
                and cheaper than the first.
              </p>
            </Reveal>
          </div>
          <div className="trio">
            {KIT.map((k, i) => (
              <Reveal key={k.t} delay={i * 0.08} className="card">
                <span className="mono signal">0{i + 1}</span>
                <h3 className="h3">{k.t}</h3>
                <p>{k.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title="Show Us The Job Nobody Wants To Staff."
        body="An engineer, not a sales rep, will look at it and tell you which cell fits and what it should pay back."
        primary={{ href: '/book-visit', label: 'Book A Visit' }}
        secondary={{ href: '/#pricing', label: 'See Pricing' }}
      />
    </>
  )
}

