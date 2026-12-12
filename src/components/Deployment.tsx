import { useState } from 'react'
import { Icon } from './ui'

const phases = [
  {
    when: 'Week 0',
    name: 'Site Walk',
    detail: 'We watch a full cycle with your operators, measure the space around the line and record where time is lost.',
  },
  {
    when: 'Weeks 1–2',
    name: 'Simulation & Quote',
    detail: 'We model the cell around your equipment, check reach and cycle time, then agree on a target rate and a price.',
  },
  {
    when: 'Weeks 3–6',
    name: 'Build & Test',
    detail:
      'We assemble the cell in our shop and run your parts through it. You see it meet the agreed rate before it ships.',
  },
  {
    when: 'Weeks 7–8',
    name: 'Installation',
    detail:
      'We install around your production schedule, connect the cell to your line and train each shift on changeovers and recovery.',
  },
  {
    when: 'Week 9 Onward',
    name: 'Ongoing Support',
    detail:
      'We monitor cycles and investigate faults remotely. When a repair needs someone on site, a field engineer takes over.',
  },
]

export function Deployment({ full = false }: { full?: boolean }) {
  const [active, setActive] = useState(0)
  return (
    <section className="deployment section" id="process">
      <div className="wrap deployment__grid">
        <div>
          <h2 className="h2">From Site Walk To Production</h2>
          <p className="lead">
            A typical deployment takes about ten weeks. We set the schedule with your team around planned stops and shift
            changes.
          </p>
          <a className="more" href={full ? '/book-visit' : '/approach'}>
            {full ? 'Book A Site Walk' : 'Our Approach'} <Icon.Arrow />
          </a>
        </div>
        <ol>
          {phases.map((phase, i) => (
            <li key={phase.name}>
              {full ? (
                <h3>
                  <span className="mono">{phase.when}</span>
                  {phase.name}
                </h3>
              ) : (
                <button
                  type="button"
                  aria-expanded={i === active}
                  aria-controls={`phase-${i}`}
                  onClick={() => setActive(i === active ? -1 : i)}
                >
                  <span className="mono">{phase.when}</span>
                  {phase.name}
                  <svg viewBox="0 0 20 20" width="20" height="20" stroke="currentColor" aria-hidden="true">
                    <path d="M2 10H18" />
                    {i !== active && <path d="M10 2V18" />}
                  </svg>
                </button>
              )}
              <p id={`phase-${i}`} hidden={!full && i !== active}>
                {phase.detail}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
