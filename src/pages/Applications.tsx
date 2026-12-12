import { CtaBand, PageHead } from '../components/page'
import { Icon } from '../components/ui'
import { APPLICATIONS, ON_REQUEST, appHref, titleCase } from '../content/applications'

export default function ApplicationsPage() {
  return (
    <>
      <PageHead
        title="Applications"
        lead="Choose a task to see how the cell works, what fits on your line and which equipment comes with it."
      />
      <section className="wrap catalog" aria-label="Standard applications">
        {APPLICATIONS.map((app, i) => (
          <a key={app.slug} id={app.slug} className="catalog__item" href={appHref(app.slug)}>
            <div className="drawing">
              <img src={`/cells/${app.slug}.webp`} alt="" loading={i < 2 ? 'eager' : 'lazy'} />
            </div>
            <h2>
              {titleCase(app.t)} <Icon.Arrow width={24} height={24} />
            </h2>
            <p>{app.d}</p>
          </a>
        ))}
      </section>
      <section className="wrap section">
        <h2 className="h2">Other Applications</h2>
        <div className="disciplines">
          {ON_REQUEST.map((r) => (
            <div key={r.t}>
              <h3 className="h3">{r.t}</h3>
              <p>{r.d}</p>
            </div>
          ))}
        </div>
      </section>
      <CtaBand
        title="Have Another Job In Mind?"
        body="Tell us how the task repeats and what changes from one batch to the next. We’ll check whether a cell makes sense."
        primary={{ href: '/book-visit?app=other', label: 'Describe The Job' }}
        secondary={{ href: '/pricing', label: 'See Pricing' }}
      />
    </>
  )
}
