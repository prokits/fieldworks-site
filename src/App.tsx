import { lazy, Suspense, type ComponentType } from 'react'
import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { Applications, Approach, Gap, Process } from './sections/Story'
import { Contact, CostCurve, Footer, LongGame, Pricing } from './sections/Business'
import { usePath, useScrollOnRouteChange, useTitle } from './router'

const ROUTES: Record<string, ComponentType> = {
  '/': Home,
  '/applications': lazy(() => import('./pages/Applications')),
  '/book-visit': lazy(() => import('./pages/BookVisit')),
  '/about': lazy(() => import('./pages/About')),
  '/careers': lazy(() => import('./pages/Careers')),
  '/privacy': lazy(() => import('./pages/Legal').then((m) => ({ default: m.PrivacyPage }))),
  '/terms': lazy(() => import('./pages/Legal').then((m) => ({ default: m.TermsPage }))),
}
const NotFound = lazy(() => import('./pages/NotFound'))
const ApplicationDetail = lazy(() => import('./pages/ApplicationDetail'))

/** `/applications/<slug>` is the one route with a parameter; the page itself handles an unknown slug. */
const route = (path: string) =>
  ROUTES[path] ?? (/^\/applications\/[^/]+$/.test(path) ? ApplicationDetail : NotFound)

export default function App() {
  const path = usePath()
  useScrollOnRouteChange(path)
  const Page = route(path)
  return (
    <>
      <Nav />
      <main>
        <Suspense fallback={<div className="page-loading" />}>
          <Page key={path} />
        </Suspense>
      </main>
      <Footer />
    </>
  )
}

function Home() {
  useTitle('Fieldworks Engineering — We put robots to work')
  return (
    <>
      <Hero />
      <Gap />
      <Approach />
      <Applications />
      <Process />
      <Pricing />
      <CostCurve />
      <LongGame />
      <Contact />
    </>
  )
}
