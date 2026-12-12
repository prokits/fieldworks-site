import { useEffect, useRef, useState } from 'react'
import { Icon, LogoMark } from './ui'

const LINKS = [
  { href: '/applications', label: 'Applications' },
  { href: '/approach', label: 'Approach' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/about', label: 'About' },
  { href: '/careers', label: 'Careers' },
]

export function Nav({ path }: { path: string }) {
  const menu = useRef<HTMLButtonElement>(null)
  const header = useRef<HTMLElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) setOpen(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        menu.current?.focus()
      }
    }
    const desktop = matchMedia('(min-width: 981px)')
    const close = () => setOpen(false)
    desktop.addEventListener('change', close)
    window.addEventListener('pageshow', close)
    document.addEventListener('keydown', escape)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      desktop.removeEventListener('change', close)
      window.removeEventListener('pageshow', close)
      document.removeEventListener('keydown', escape)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])

  const current = (href: string) => (href === path || path.startsWith(`${href}/`) ? 'page' : undefined)

  return (
    <header ref={header} className={`nav${scrolled || open ? ' is-scrolled' : ''}`}>
      <div className="wrap nav__inner">
        <a className="brand" href="/" aria-label="Fieldworks Engineering home">
          <LogoMark className="brand__mark" />
          <span>
            Fieldworks <span className="brand__sub">Engineering</span>
          </span>
        </a>
        <nav className="nav__links" aria-label="Primary">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} aria-current={current(l.href)}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="nav__cta">
          <a className="btn btn--ink" href="/book-visit" aria-current={current('/book-visit')}>
            Book Visit
          </a>
        </div>
        <button
          ref={menu}
          aria-controls="mobile-nav"
          className="nav__menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <Icon.Close /> : <Icon.Menu />}
        </button>
      </div>
      <nav id="mobile-nav" aria-label="Mobile" className="nav__sheet" hidden={!open}>
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} aria-current={current(l.href)} onClick={() => setOpen(false)}>
            {l.label}
          </a>
        ))}
      </nav>
    </header>
  )
}
