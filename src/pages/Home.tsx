import { Hero } from '../components/Hero'
import { Clients } from '../components/Clients'
import { AppIndex } from '../components/AppIndex'
import { Icon } from '../components/ui'
import { CtaBand } from '../components/page'
import { Deployment } from '../components/Deployment'

export default function Home() {
  return (
    <>
      <Hero />
      <Clients />
      <section className="wrap section" id="applications">
        <div className="section-bar">
          <h2 className="h2">On The Factory Floor</h2>
          <a className="more" href="/applications">
            All Applications <Icon.Arrow />
          </a>
        </div>
        <AppIndex />
      </section>
      <Deployment />
      <section className="wrap section feature">
        <img
          className="feature__art"
          loading="lazy"
          src="/cells/lab.webp"
          alt="Inside the integration lab, a robot lifts a part from the workbench."
        />
        <div>
          <h2 className="h2">What Does A Cell Cost?</h2>
          <p className="lead">
            For a line that runs in seasonal bursts, you can pay by the pallet, part or pick. For steady production, compare a
            flat monthly fee with buying the cell outright.
          </p>
          <a className="btn btn--ink btn--lg" href="/pricing">
            Compare Pricing <Icon.Arrow />
          </a>
        </div>
      </section>
      <CtaBand
        title="Show Us Your Line"
        body="Walk us through one shift. An engineer will look at your parts, cycle times and floor space with you."
        primary={{ href: '/book-visit', label: 'Book A Visit' }}
        secondary={{ href: '/about', label: 'About Fieldworks' }}
      />
    </>
  )
}
