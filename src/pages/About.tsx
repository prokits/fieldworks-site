import { CtaBand, PageHead } from '../components/page'

const teams = [
  ['Applications Engineering', 'Walk the floor with operators, simulate the cell and estimate the payback.'],
  ['Mechanical Design', 'Design the grippers, fixtures, guarding and frame around the parts you make.'],
  ['Controls & Safety', 'Connect the cell to the machines on either side and test the safety circuits.'],
  ['Robotics Software', 'Program how the robot sees, picks and places each part.'],
  ['Field Service', 'Install the cell, train your operators and handle repairs on site.'],
  ['Remote Operations', 'Track cycle times, investigate faults and help operators restart production.'],
]

export default function AboutPage() {
  return (
    <>
      <PageHead
        title="About Us"
        lead="Fieldworks Engineering builds robotic cells for factories and warehouses. The engineers who plan the job stay involved through installation and into production."
      />
      <div className="wrap">
        <img
          className="panorama"
          src="/cells/plant.webp"
          alt="A cross section of the Fieldworks plant with the integration shop, operations room, lab and loading dock."
        />
        <section className="section split">
          <h2 className="h2">Why We Started</h2>
          <div className="copy">
            <p className="lead">
              When a cell stops at two in the morning, the people running the line need someone who knows how it was built.
            </p>
            <p>
              We started Fieldworks to keep that knowledge close to the floor. We build and test each cell in our integration
              shop, train operators at their own stations and keep watching the line from our operations room.
            </p>
            <p>
              We record what went wrong and how we fixed it. That history travels with the cell and shapes the next one we
              build.
            </p>
          </div>
        </section>
        <section className="section team">
          <h2 className="h2">Who Builds Your Cell</h2>
          <div className="disciplines">
            {teams.map(([name, description]) => (
              <div key={name}>
                <h3 className="h3">{name}</h3>
                <p>{description}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
      <CtaBand
        title="Join The Team"
        body="Work on the same cell from its first simulation to its first shift on a customer’s floor."
        primary={{ href: '/careers', label: 'See Open Roles' }}
        secondary={{ href: '/approach', label: 'Our Approach' }}
      />
    </>
  )
}
