import { CtaBand, PageHead } from '../components/page'
import { Icon } from '../components/ui'

const plans = [
  {
    id: 'output',
    name: 'Output-Based',
    price: 'Base + Per Unit',
    fit: 'For seasonal lines or volumes that change week to week.',
    points: ['Fieldworks owns the equipment', 'Fixed base and a rate per unit', 'Monitoring, service and uptime credits'],
  },
  {
    id: 'subscription',
    name: 'Subscription',
    price: 'Flat Monthly Fee',
    fit: 'For steady production and a predictable monthly budget.',
    points: ['Fieldworks owns the equipment', 'Unlimited cycles per cell', 'Monitoring, spares and service included'],
  },
  {
    id: 'turnkey',
    name: 'Turnkey',
    price: 'One-Time Purchase',
    fit: 'For plants that buy and maintain their own equipment.',
    points: ['Your team owns the cell', 'Documentation and operator training', 'Optional monitoring and spare parts'],
  },
]

// Isometric views of the same carton, a batch and a loaded pallet.
function Load({ layers }: { layers: number }) {
  const size = layers === 1 ? 1 : 3
  return (
    <svg
      className="load"
      viewBox="-90 -95 180 150"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M-83 0L0 44L83 0L0 -44Z" strokeDasharray="3 4" strokeOpacity=".45" />
      {Array.from({ length: layers }, (_, z) =>
        Array.from({ length: size * size }, (_, i) => {
          const col = i % size
          const row = Math.floor(i / size)
          const x = 26 * (col - row)
          const y = 14 * (col + row - size + 1) - z * 18
          return (
            <g
              key={i}
              transform={`translate(${x} ${y})`}
              fill={i === size * size - 1 && z === layers - 1 ? 'var(--signal)' : 'var(--card)'}
            >
              <path d="M-12 0V-17L0 -23.5L12 -17V0L0 6.5Z" />
              <path d="M-12 -17L0 -10.5L12 -17M0 -10.5V6.5" />
              <path d="M0 -10.5L12 -17V0L0 6.5Z" fill="currentColor" opacity=".15" />
              <path d="M-6 -20.25L6 -13.75V-9" />
            </g>
          )
        }),
      )}
    </svg>
  )
}

export default function PricingPage() {
  return (
    <>
      <PageHead
        title="Pricing"
        lead="Pay for the work a cell does, reserve it for a flat monthly fee or buy it outright. We quote each job after a site walk."
      />
      <div className="wrap plans">
        {plans.map((plan, i) => (
          <section className="plan" key={plan.id}>
            <Load layers={i + 1} />
            <h2>{plan.name}</h2>
            <p>{plan.fit}</p>
            <h3 className="mono">{plan.price}</h3>
            <ul className="ticks">
              {plan.points.map((point) => (
                <li key={point}>
                  <Icon.Check />
                  {point}
                </li>
              ))}
            </ul>
            <a className="btn btn--ink" href={`/book-visit?plan=${plan.id}`}>
              Request A Quote <Icon.Arrow />
            </a>
          </section>
        ))}
      </div>
      <section className="section wrap split">
        <h2 className="h2">What Counts As A Unit?</h2>
        <div className="copy">
          <p className="lead">
            A finished pallet, a part out of a mill or a pick into a carton. We agree on what counts with your team before the
            cell goes live.
          </p>
          <p>
            With output-based pricing, the monthly bill is the base fee plus completed units multiplied by the agreed rate.
            Rates stay fixed for the term, and volume tiers apply automatically.
          </p>
          <p>
            To quote your line, we look at part weights, product changes, shift patterns and the equipment the cell will
            connect to.
          </p>
        </div>
      </section>
      <CtaBand
        title="Compare Costs For Your Line"
        body="Tell us how many units you run in a typical shift and how much that changes over the year."
        primary={{ href: '/book-visit?plan=unsure', label: 'Help Me Choose' }}
        secondary={{ href: '/approach', label: 'Our Approach' }}
      />
    </>
  )
}
