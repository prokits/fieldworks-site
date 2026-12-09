import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { Applications, Approach, Gap, Platforms, Process } from './sections/Story'
import { Contact, CostCurve, Footer, Foreman, LongGame, Pricing } from './sections/Business'

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Platforms />
        <Gap />
        <Approach />
        <Applications />
        <Process />
        <Foreman />
        <Pricing />
        <CostCurve />
        <LongGame />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
