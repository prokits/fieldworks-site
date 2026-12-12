import type { ComponentType } from 'react'
import { Nav } from './components/Nav'
import { Footer } from './components/Footer'
import { APPLICATIONS, appHref, titleCase } from './content/applications'

type Route = {
  title: string
  description: string
  load: () => Promise<{ default: ComponentType<{ path: string }> }>
}

const routes = new Map<string, Route>([
  [
    '/',
    {
      title: 'Fieldworks Engineering — We put robots to work',
      description: 'Fieldworks Engineering designs, builds and supports robotic automation for factories and warehouses.',
      load: () => import('./pages/Home'),
    },
  ],
  [
    '/applications',
    {
      title: 'Applications',
      description: 'Explore robotic cells for palletizing, machine tending, case packing, inspection and intralogistics.',
      load: () => import('./pages/Applications'),
    },
  ],
  [
    '/approach',
    {
      title: 'Approach',
      description:
        'Follow a robotic cell from the first site walk through simulation, factory testing, installation and ongoing support.',
      load: () => import('./pages/Approach'),
    },
  ],
  [
    '/pricing',
    {
      title: 'Pricing',
      description: 'Compare output-based pricing, a monthly subscription and outright purchase for your robotic cell.',
      load: () => import('./pages/Pricing'),
    },
  ],
  [
    '/about',
    {
      title: 'About Us',
      description: 'Meet the engineering disciplines behind Fieldworks and see how our shop and field teams work together.',
      load: () => import('./pages/About'),
    },
  ],
  [
    '/careers',
    {
      title: 'Careers',
      description: 'Explore open roles at Fieldworks Engineering, our benefits and how we hire.',
      load: () => import('./pages/Careers'),
    },
  ],
  [
    '/book-visit',
    {
      title: 'Book A Visit',
      description: 'Tell a Fieldworks engineer about your production line and prepare a site visit request.',
      load: () => import('./pages/BookVisit'),
    },
  ],
  [
    '/privacy',
    {
      title: 'Privacy Policy',
      description: 'How Fieldworks Engineering handles your personal information.',
      load: () => import('./pages/Legal').then((m) => ({ default: m.PrivacyPage })),
    },
  ],
  [
    '/terms',
    {
      title: 'Terms & Conditions',
      description: 'Terms of use for the Fieldworks Engineering website.',
      load: () => import('./pages/Legal').then((m) => ({ default: m.TermsPage })),
    },
  ],
  [
    '/404',
    {
      title: 'Page Not Found',
      description: 'Find your way back to Fieldworks Engineering.',
      load: () => import('./pages/NotFound'),
    },
  ],
])

for (const app of APPLICATIONS) {
  routes.set(appHref(app.slug), {
    title: titleCase(app.t),
    description: app.d,
    load: () => import('./pages/ApplicationDetail'),
  })
}

export const paths = [...routes.keys()]

export async function getPage(pathname: string) {
  const requested = pathname.replace(/\/index\.html$|\/+$/g, '') || '/'
  const path = routes.has(requested) ? requested : '/404'
  const route = routes.get(path)!
  const { default: Page } = await route.load()
  const title = path === '/' ? route.title : `${route.title} — Fieldworks Engineering`
  const content = (
    <>
      <a className="skip" href="#main">
        Skip To Content
      </a>
      <Nav path={path} />
      <main id="main">
        <Page path={path} />
      </main>
      <Footer />
    </>
  )
  return { title, description: route.description, content }
}
