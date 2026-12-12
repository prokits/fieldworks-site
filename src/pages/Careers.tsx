import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CtaBand, PageHead } from '../components/page'
import { Icon, Reveal } from '../components/ui'
import { useTitle } from '../router'
import { SITE } from '../site'

/*
 * TODO(fieldworks): roles, locations and benefits are a starting set. Replace them with what you're actually
 * hiring for, or point `apply` at your ATS instead of email.
 */

type Team = 'Engineering' | 'Software' | 'Field' | 'Commercial'

type Role = {
  id: string
  t: string
  team: Team
  where: string
  type: string
  about: string
  do: string[]
  bring: string[]
}

const ROLES: Role[] = [
  {
    id: 'field-robotics-engineer',
    t: 'Field Robotics Engineer',
    team: 'Field',
    where: 'Customer sites · 50% travel',
    type: 'Full-time',
    about: 'You’ll take cells from our shop to a customer’s floor and stay until the line hits rate. Install, commission, tune and train, then hand it to remote ops in a state they can run.',
    do: [
      'Install and commission palletizing, tending and vision cells on site',
      'Tune paths, cycle times and recovery moves on live production',
      'Train operators and maintenance at the cell',
      'Feed every fix back into the deployment playbook',
    ],
    bring: [
      '3+ years commissioning industrial robots (ABB, FANUC, KUKA, Yaskawa or similar)',
      'Comfort with PLCs, safety circuits and reading electrical drawings',
      'Calm on a plant floor when production is waiting',
      'A valid driver’s license and willingness to travel',
    ],
  },
  {
    id: 'controls-engineer',
    t: 'Controls Engineer, PLC & Safety',
    team: 'Engineering',
    where: 'Integration shop · On site',
    type: 'Full-time',
    about: 'You’ll own the controls design for our standard cells: PLC logic, safety concept and the handshakes with customers’ machines, written once and reused on every install.',
    do: [
      'Design and program PLC and safety PLC logic for standard cells',
      'Lead risk assessments and validate safety functions',
      'Build machine interfaces for CNCs, presses and conveyors',
      'Maintain the controls templates every project starts from',
    ],
    bring: [
      '4+ years in industrial controls (Rockwell or Siemens)',
      'Hands-on experience with ISO 13849 / ISO 10218 safety design',
      'Fieldbus experience: EtherNet/IP, PROFINET or EtherCAT',
      'Clear documentation habits',
    ],
  },
  {
    id: 'robotics-software-engineer',
    t: 'Robotics Software Engineer, Perception',
    team: 'Software',
    where: 'Hybrid · Integration shop',
    type: 'Full-time',
    about: 'You’ll build the vision and grasping skills our cells share: finding cartons on a messy layer, picking unoriented parts, and catching defects at line speed.',
    do: [
      'Develop 2D/3D perception for picking and inspection',
      'Train and deploy defect models on customer data',
      'Harden skills so they recover from faults without a person',
      'Ship to real cells and measure how they do in production',
    ],
    bring: [
      'Strong Python and C++',
      'Experience with point clouds, calibration and classical CV as well as learned models',
      'Have deployed software to physical robots, not just simulation',
      'Bonus: ROS 2, industrial cameras, GPU inference at the edge',
    ],
  },
  {
    id: 'mechanical-design-engineer',
    t: 'Mechanical Design Engineer, EOAT & Fixtures',
    team: 'Engineering',
    where: 'Integration shop · On site',
    type: 'Full-time',
    about: 'You’ll design the grippers, fixtures, guarding and frames that turn a robot into a cell, and turn one-off designs into standard parts we can build again.',
    do: [
      'Design end-of-arm tooling, fixtures and cell structures',
      'Size pneumatics, vacuum and actuators',
      'Release drawings and BOMs, and support the build in the shop',
      'Standardize designs across job families',
    ],
    bring: [
      '3+ years of machine or automation design',
      'SolidWorks or Inventor, GD&T and DFM',
      'Experience in a shop, not only at a desk',
      'Bonus: designing for food-grade or cleanroom environments',
    ],
  },
  {
    id: 'field-service-technician',
    t: 'Field Service Technician',
    team: 'Field',
    where: 'Regional · Driving distance of customer sites',
    type: 'Full-time',
    about: 'You’ll be the person who shows up when a cell needs hands: preventive maintenance, swapping spares, and fixing what remote ops can’t fix from a screen.',
    do: [
      'Respond to service calls across your region',
      'Run preventive maintenance and keep on-site spares stocked',
      'Diagnose mechanical, electrical and pneumatic faults',
      'Log every fault so the next one is faster to fix',
    ],
    bring: [
      '2+ years servicing industrial equipment or robots',
      'Electrical and mechanical troubleshooting skills',
      'Comfort with on-call rotation',
      'A valid driver’s license',
    ],
  },
  {
    id: 'applications-engineer',
    t: 'Applications Engineer',
    team: 'Commercial',
    where: 'Hybrid · Customer sites',
    type: 'Full-time',
    about: 'You’ll be the first engineer a customer meets. Walk the floor, simulate the cell, size the payback, and tell them straight if it won’t work.',
    do: [
      'Run site walks and gather cycle and downtime data',
      'Build simulations that prove reach, rate and payback',
      'Scope projects and write fixed-price proposals',
      'Hand off cleanly to the build team',
    ],
    bring: [
      '3+ years in robotics integration, pre-sales or applications',
      'Simulation experience (RobotStudio, ROBOGUIDE, Process Simulate or similar)',
      'Can explain an ROI to a CFO and a cycle time to a maintenance lead',
      'Willingness to travel for site visits',
    ],
  },
]

const TEAMS: ('All' | Team)[] = ['All', 'Engineering', 'Software', 'Field', 'Commercial']

const WORK = [
  { t: 'You’ll Ship Hardware', d: 'What you build runs on a real floor within weeks, and you’ll see it make pallets, parts or picks on a real shift.' },
  { t: 'Small Teams, Whole Cells', d: 'Each project is a handful of people who own it end to end, from the site walk to the line hitting rate.' },
  { t: 'Floor Time Is Honest Time', d: 'Most roles spend time on customer sites. We tell you how much up front, and we pay for travel properly.' },
  { t: 'Fix It Once', d: 'Every fault, workaround and lesson goes into the playbook, so nobody solves the same problem twice.' },
]

const OFFER = [
  'Competitive salary and equity',
  'Health, dental and vision cover',
  'Paid time off, plus comp days after travel',
  'Robot OEM training and certifications, paid',
  'Tools, PPE and boots on us',
  'Travel booked and paid properly, with per diem',
]

const HIRING = [
  { t: 'Intro Call', d: '30 minutes with the hiring manager about the role and what you’ve built.' },
  { t: 'Technical Conversation', d: 'Walk us through a real project. No whiteboard puzzles.' },
  { t: 'Shop Day', d: 'Half a day in the integration shop with the team you’d join. Paid.' },
  { t: 'Offer', d: 'Usually within a week of the shop day, with references by then.' },
]

function applyHref(r: Role) {
  return `mailto:${SITE.careersEmail}?subject=${encodeURIComponent(`Application: ${r.t}`)}`
}

export default function CareersPage() {
  useTitle('Careers — Fieldworks Engineering')
  const [team, setTeam] = useState<(typeof TEAMS)[number]>('All')
  const [open, setOpen] = useState<string | null>(null)
  const roles = team === 'All' ? ROLES : ROLES.filter((r) => r.team === team)

  return (
    <>
      <PageHead
        title="Careers"
        lead="Do work that ships. We’re hiring engineers and technicians who’d rather be on a factory floor than in a slide deck. Every role here touches real cells running real shifts."
      >
        <a className="btn btn--ink btn--lg" href="#roles">
          See {ROLES.length} Open Roles <Icon.Arrow width={16} height={16} />
        </a>
      </PageHead>

      <section className="section">
        <div className="wrap">
          <div className="split">
            <Reveal>
              <h2 className="h2">What The Work Is Like.</h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="lead">
                We’re a systems integrator, so the job is putting robots to work in other people’s plants. Here’s what that
                means day to day.
              </p>
            </Reveal>
          </div>
          <div className="principles">
            {WORK.map((w, i) => (
              <Reveal key={w.t} delay={i * 0.07} className="principle">
                <span className="mono muted">0{i + 1}</span>
                <h3 className="h3">{w.t}</h3>
                <p>{w.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section roles" id="roles">
        <div className="wrap">
          <div className="split">
            <Reveal>
              <h2 className="h2">Open Roles.</h2>
            </Reveal>
            <Reveal delay={0.1} className="roles__filter-wrap">
              <div className="choices__row roles__filter" role="group" aria-label="Filter by team">
                {TEAMS.map((t) => {
                  const n = t === 'All' ? ROLES.length : ROLES.filter((r) => r.team === t).length
                  return (
                    <button key={t} type="button" className={`chip chip--btn${team === t ? ' is-on' : ''}`} aria-pressed={team === t} onClick={() => setTeam(t)}>
                      <span>
                        {t} <i className="mono">{n}</i>
                      </span>
                    </button>
                  )
                })}
              </div>
            </Reveal>
          </div>

          <Reveal className="role-list" y={30}>
            {roles.map((r) => {
              const isOpen = open === r.id
              return (
                <div className={`role${isOpen ? ' is-open' : ''}`} key={r.id} id={r.id}>
                  <button className="role__head" aria-expanded={isOpen} aria-controls={`${r.id}-body`} onClick={() => setOpen(isOpen ? null : r.id)}>
                    <span className="role__t">{r.t}</span>
                    <span className="mono role__team">{r.team}</span>
                    <span className="role__where">{r.where}</span>
                    <span className="role__toggle" aria-hidden="true">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M5 12h14" />
                        <path d="M12 5v14" className="role__plus" />
                      </svg>
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`${r.id}-body`}
                        className="role__body"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <div className="role__inner">
                          <p className="lead role__about">{r.about}</p>
                          <div className="role__cols">
                            <div>
                              <h3 className="mono app-sheet__label">What You’ll Do</h3>
                              <ul className="ticks">
                                {r.do.map((x) => (
                                  <li key={x}>
                                    <Icon.Check width={15} height={15} />
                                    {x}
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <h3 className="mono app-sheet__label">What You Bring</h3>
                              <ul className="ticks">
                                {r.bring.map((x) => (
                                  <li key={x}>{x}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                          <div className="role__foot">
                            <span className="mono muted">
                              {r.type} · {r.where}
                            </span>
                            <a className="btn btn--signal" href={applyHref(r)}>
                              Apply For This Role <Icon.Arrow width={15} height={15} />
                            </a>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </Reveal>
        </div>
      </section>

      <section className="section careers-offer">
        <div className="wrap careers-offer__grid">
          <div>
            <Reveal>
              <h2 className="h2">What We Offer.</h2>
            </Reveal>
            <Reveal delay={0.08}>
              <ul className="ticks ticks--big">
                {OFFER.map((o) => (
                  <li key={o}>
                    <Icon.Check width={16} height={16} />
                    {o}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
          <div>
            <Reveal>
              <h2 className="h2">How We Hire.</h2>
            </Reveal>
            <Reveal delay={0.08}>
              <ol className="next hire">
                {HIRING.map((h, i) => (
                  <li key={h.t}>
                    <span className="mono">0{i + 1}</span>
                    <div>
                      <h3 className="h3">{h.t}</h3>
                      <p>{h.d}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="muted hire__note">Usually two to three weeks from first call to offer.</p>
            </Reveal>
          </div>
        </div>
      </section>

      <CtaBand
        title="Don’t See Your Role?"
        body="If you’ve put robots to work, or want to, tell us what you’d build here. We read everything."
        primary={{ href: `mailto:${SITE.careersEmail}?subject=${encodeURIComponent('General application')}`, label: 'Introduce Yourself' }}
        secondary={{ href: '/about', label: 'About Fieldworks' }}
      />
    </>
  )
}
