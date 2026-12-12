import { LogoMark } from './ui'
import { APPLICATIONS, appHref } from '../content/applications'
import { SITE } from '../site'

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__top">
          <div className="footer__brand">
            <a href="/" aria-label="Fieldworks Engineering home">
              <LogoMark className="footer__mark" />
            </a>
            <p>Fieldworks Engineering</p>
          </div>
          <nav className="footer__cols" aria-label="Footer">
            <div>
              <span className="mono">Applications</span>
              {APPLICATIONS.map((a) => (
                <a key={a.slug} href={appHref(a.slug)}>
                  {a.t}
                </a>
              ))}
            </div>
            <div>
              <span className="mono">Company</span>
              <a href="/about">About</a>
              <a href="/careers">Careers</a>
              <a href="/approach">Approach</a>
              <a href="/applications">Applications</a>
              <a href="/pricing">Pricing</a>
            </div>
            <div>
              <span className="mono">Contact</span>
              {!SITE.email.endsWith('.example') && <a href={`mailto:${SITE.email}`}>{SITE.email}</a>}
              <a href="/book-visit">Book A Visit</a>
              <a href="/approach#process">Deployment Timeline</a>
              {SITE.linkedin !== 'https://www.linkedin.com/' && (
                <a href={SITE.linkedin} target="_blank" rel="noreferrer">
                  LinkedIn
                </a>
              )}
            </div>
          </nav>
        </div>
        <div className="footer__word" aria-hidden="true">
          Fieldworks
        </div>
        <div className="footer__bottom mono">
          <span>© {new Date().getFullYear()} Fieldworks Engineering</span>
          <span className="footer__legal">
            <a href="/privacy">Privacy Policy</a>
            <a href="/terms">Terms &amp; Conditions</a>
          </span>
        </div>
      </div>
    </footer>
  )
}
