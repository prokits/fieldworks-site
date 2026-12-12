import { CtaBand, PageHead } from '../components/page'
import { Icon } from '../components/ui'
import { APPLICATIONS, appHref, titleCase } from '../content/applications'

export default function ApplicationPage({ path }: { path: string }) {
  const i = APPLICATIONS.findIndex((app) => appHref(app.slug) === path)
  const app = APPLICATIONS[i]
  const next = APPLICATIONS[(i + 1) % APPLICATIONS.length]

  return (
    <>
      <PageHead title={titleCase(app.t)} lead={app.d} image={app.slug}>
        <div className="page-head__actions">
          <a className="btn btn--ink" href={`/book-visit?app=${app.slug}`}>
            Book A Visit <Icon.Arrow />
          </a>
          <a className="btn btn--ghost" href="/applications">
            All Applications
          </a>
        </div>
      </PageHead>
      <div className="wrap">
        <dl className="cell-specs">
          {app.sheet.map((s) => (
            <div key={s.k}>
              <dt className="mono">{s.k}</dt>
              <dd>{s.v}</dd>
            </div>
          ))}
        </dl>
        <section className="section">
          <div className="split">
            <h2 className="h2">What The Cell Does</h2>
            <p className="lead">{app.long}</p>
          </div>
          <div className="app-detail__lists">
            <div>
              <h3 className="h3">Where It Fits</h3>
              <ul className="ticks">
                {app.fits.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="h3">What’s In The Cell</h3>
              <ul className="ticks">
                {app.includes.map((f) => (
                  <li key={f}>
                    <Icon.Check />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>
      <section className="app-next">
        <div className="wrap">
          <a className="app-next__link" href={appHref(next.slug)}>
            <span className="mono app-next__label">Next Application</span>
            <span className="app-next__t">{titleCase(next.t)}</span>
            <Icon.Arrow className="app-next__arrow" width={28} height={28} />
          </a>
        </div>
      </section>
      <CtaBand
        title="Put This Cell On Your Floor"
        body="An engineer will walk your line, check the parts and the rate, and estimate the payback."
        primary={{ href: `/book-visit?app=${app.slug}`, label: 'Book A Visit' }}
        secondary={{ href: '/pricing', label: 'Compare Pricing' }}
      />
    </>
  )
}
