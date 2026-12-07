import { useEffect, useState } from 'react'
import { Icon, LogoMark } from './ui'

const LINKS = [
  { href: '#approach', label: 'Approach' },
  { href: '#applications', label: 'Applications' },
  { href: '#process', label: 'Deployment' },
  { href: '#foreman', label: 'Foreman' },
  { href: '#pricing', label: 'Pricing' },
]

export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  return (
    <header className={`nav${scrolled || open ? ' is-scrolled' : ''}`}>
      <div className="wrap nav__inner">
        <a className="brand" href="#top" aria-label="Fieldworks Engineering home">
          <LogoMark className="brand__mark" />
          <span>
            Fieldworks <span className="brand__sub">Engineering</span>
          </span>
        </a>
        <nav className="nav__links" aria-label="Primary">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="nav__cta">
          <a className="btn btn--ghost" href="#foreman">
            See Foreman
          </a>
          <a className="btn btn--ink" href="#contact">
            Book a site walk
          </a>
        </div>
        <button className="nav__menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? <Icon.Close /> : <Icon.Menu />}
        </button>
      </div>
      <div className="nav__sheet" hidden={!open}>
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
            {l.label}
          </a>
        ))}
        <a className="btn btn--ink btn--lg" href="#contact" onClick={() => setOpen(false)}>
          Book a site walk
        </a>
      </div>
    </header>
  )
}
