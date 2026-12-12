import { createRoot, hydrateRoot } from 'react-dom/client'
import './styles/global.css'
import './styles/sections.css'
import './styles/pages.css'
import { getPage } from './App'

const legacy: Record<string, string> = {
  '#approach': '/approach',
  '#process': '/approach#process',
  '#pricing': '/pricing',
  '#cost': '/pricing',
  '#contact': '/book-visit',
  '#gap': '/about',
}
const redirect = location.pathname === '/' && legacy[location.hash]
if (redirect) {
  location.replace(redirect)
} else {
  const root = document.getElementById('root')!
  const { title, description, content } = await getPage(location.pathname)
  document.title = title
  document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  if (root.hasChildNodes()) {
    hydrateRoot(root, content)
  } else {
    // Vite dev serves the empty template. Production already has the complete page.
    createRoot(root).render(content)
    requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }))
  }
}
