import { Deployment } from '../components/Deployment'
import { CtaBand, PageHead } from '../components/page'
import { Icon } from '../components/ui'

export default function ApproachPage() {
  return (
    <>
      <PageHead
        title="Our Approach"
        lead="We start with one repeatable job. Together we agree on the rate your line needs, then prove the cell can hit it with your parts in our shop."
      >
        <a className="more" href="#process">
          See The Timeline <Icon.Arrow />
        </a>
      </PageHead>
      <div className="wrap">
        <img
          className="panorama"
          src="/cells/line.webp"
          alt="A palletizing cell and a machine tending cell side by side on the shop floor."
        />
        <section className="section split">
          <h2 className="h2">What Makes A Good First Job?</h2>
          <div className="copy">
            <p className="lead">
              Look for the part of the line that slows down every shift. A pallet pattern, a fixture or an inspection standard
              gives us a place to start.
            </p>
            <p>
              On the first walk, we look at the slow cycles as well as the fast ones. We check how often parts change, how
              much space operators need and what happens when the next machine stops.
            </p>
            <p>
              Then we choose the arm, tooling, sensors and software for that job. If the expected output won’t cover
              installation and upkeep, we’ll tell you before you buy equipment.
            </p>
          </div>
        </section>
      </div>
      <Deployment full />
      <section className="section wrap feature">
        <img
          className="feature__art"
          src="/cells/floor.webp"
          loading="lazy"
          alt="An articulated arm transferring a carton from the belt to a pallet."
        />
        <div>
          <h2 className="h2">After The First Shift</h2>
          <p className="lead">
            Our engineers track cycle times and faults. We keep spares on site and bring a field engineer in when a problem
            needs a hands-on fix.
          </p>
          <p>When you’re ready to add a second line, we reuse the layout, recipes and operator training from the first.</p>
          <a className="more" href="/about">
            Meet The Team <Icon.Arrow />
          </a>
        </div>
      </section>
      <CtaBand
        title="Start With One Job"
        body="Bring a short video of the line and a typical shift count. We’ll work through the rest together."
        primary={{ href: '/book-visit', label: 'Book A Visit' }}
        secondary={{ href: '/applications', label: 'Explore Applications' }}
      />
    </>
  )
}
