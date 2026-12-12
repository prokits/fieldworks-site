import { useEffect, useState } from 'react'
import { Link, usePath } from '../router'
import { Icon, LogoMark } from './ui'

const LINKS = [
  { href: '/applications', label: 'Applications' },
  { href: '/#approach', label: 'Approach' },
  { href: '/#pricing', label: 'Pricing' },
  { href: '/about', label: 'About' },
  { href: '/careers', label: 'Careers' },
]

export function Nav() {
  const path = usePath()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  // close the mobile sheet whenever the page changes
  useEffect(() => setOpen(false), [path])

  const current = (href: string) => (href === path || path.startsWith(`${href}/`) ? 'page' : undefined)

  return (
    <header className={`nav${scrolled || open ? ' is-scrolled' : ''}`}>
      <div className="wrap nav__inner">
        <Link className="brand" href="/" aria-label="Fieldworks Engineering home">
          <LogoMark className="brand__mark" />
          <span>
            Fieldworks <span className="brand__sub">Engineering</span>
          </span>
        </Link>
        <nav className="nav__links" aria-label="Primary">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={current(l.href)}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="nav__cta">
          <Link className="btn btn--ink" href="/book-visit">
            Book Visit
          </Link>
        </div>
        <button className="nav__menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? <Icon.Close /> : <Icon.Menu />}
        </button>
      </div>
      <div className="nav__sheet" hidden={!open}>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={current(l.href)} onClick={() => setOpen(false)}>
            {l.label}
          </Link>
        ))}
        <Link className="btn btn--ink btn--lg" href="/book-visit" onClick={() => setOpen(false)}>
          Book Visit
        </Link>
      </div>
    </header>
  )
}
