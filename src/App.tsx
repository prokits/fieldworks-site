import { useCallback, useState } from 'react'
import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { Applications, Approach, Gap, Platforms, Process } from './sections/Story'
import { Contact, CostCurve, Footer, Foreman, LongGame, Pricing } from './sections/Business'

export default function App() {
  const [task, setTask] = useState('')
  const handoff = useCallback((text: string) => {
    setTask(text)
    requestAnimationFrame(() => {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      window.setTimeout(() => document.querySelector<HTMLInputElement>('#contact input[name="name"]')?.focus({ preventScroll: true }), 900)
    })
  }, [])

  return (
    <>
      <Nav />
      <main>
        <Hero onTask={handoff} />
        <Platforms />
        <Gap />
        <Approach />
        <Applications />
        <Process />
        <Foreman />
        <Pricing />
        <CostCurve />
        <LongGame />
        <Contact task={task} setTask={setTask} />
      </main>
      <Footer />
    </>
  )
}
