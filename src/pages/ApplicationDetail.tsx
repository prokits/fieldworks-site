import { CtaBand, PageHead } from '../components/page'
import { Icon, Reveal } from '../components/ui'
import { APPLICATIONS, appHref, titleCase } from '../content/applications'
import { Link, usePath, useTitle } from '../router'
import NotFoundPage from './NotFound'

/** One application on its own page: `/applications/<slug>`. */
export default function ApplicationPage() {
  const slug = usePath().split('/')[2]
  const i = APPLICATIONS.findIndex((a) => a.slug === slug)
  const a = APPLICATIONS[i]
  useTitle(a ? `${titleCase(a.t)} — Fieldworks Engineering` : 'Page Not Found — Fieldworks Engineering')
  if (!a) return <NotFoundPage />

  const next = APPLICATIONS[(i + 1) % APPLICATIONS.length]

  return (
    <>
      <PageHead title={titleCase(a.t)} lead={a.d}>
        <div className="page-head__actions">
          <Link className="btn btn--ghost btn--lg app-back" href="/applications">
            <Icon.Arrow width={16} height={16} /> All Applications
          </Link>
          <Link className="btn btn--ink btn--lg" href={`/book-visit?app=${a.slug}`}>
            Book A Visit For This Cell <Icon.Arrow width={16} height={16} />
          </Link>
        </div>
      </PageHead>

      <section className="app-film">
        <div className="wrap">
          <Reveal className="app-film__frame">
            <video src={a.video} autoPlay muted loop playsInline preload="auto" aria-label={`${titleCase(a.t)} cell running`} />
            <span className="mono app-film__n">
              0{i + 1} / 0{APPLICATIONS.length}
            </span>
          </Reveal>
          <Reveal delay={0.06}>
            <dl className="app-film__specs">
              {a.sheet.map((s) => (
                <div key={s.k}>
                  <dt className="mono">{s.k}</dt>
                  <dd>{s.v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="split">
            <Reveal>
              <h2 className="h2">What The Cell Does</h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="lead">{a.long}</p>
            </Reveal>
          </div>
          <div className="app-detail__lists">
            <Reveal className="card">
              <h3 className="mono app-sheet__label">Where It Fits</h3>
              <ul className="ticks">
                {a.fits.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.08} className="card">
              <h3 className="mono app-sheet__label">What’s In The Cell</h3>
              <ul className="ticks">
                {a.includes.map((f) => (
                  <li key={f}>
                    <Icon.Check width={15} height={15} />
                    {f}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="app-next">
        <div className="wrap">
          <Link className="app-next__link" href={appHref(next.slug)}>
            <span className="mono app-next__label">Next Application</span>
            <span className="app-next__t">{titleCase(next.t)}</span>
            <Icon.Arrow className="app-next__arrow" width={28} height={28} />
          </Link>
        </div>
      </section>

      <CtaBand
        title="Put This Cell On Your Floor."
        body="An engineer will walk your line, check the parts and the rate, and tell you what this cell should pay back."
        primary={{ href: `/book-visit?app=${a.slug}`, label: 'Book A Visit' }}
        secondary={{ href: '/applications', label: 'See All Applications' }}
      />
    </>
  )
}
