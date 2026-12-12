import type { ReactNode } from 'react'
import { Icon } from './ui'

type Action = { href: string; label: string }

export function PageHead({
  title,
  lead,
  children,
  image,
}: {
  title: string
  lead?: ReactNode
  children?: ReactNode
  image?: string
}) {
  return (
    <header className={`page-head${image ? ' page-head--illustrated' : ''}`}>
      <div className="wrap page-head__grid">
        <h1 className="display page-head__title">{title}</h1>
        <div className="page-head__copy">
          {lead && <p className="lead">{lead}</p>}
          {children && <div className="page-head__extra">{children}</div>}
        </div>
        {image && <img src={`/cells/${image}.webp`} alt="" className="page-head__image" />}
      </div>
    </header>
  )
}

export function CtaBand({
  title,
  body,
  primary,
  secondary,
}: {
  title: string
  body: string
  primary: Action
  secondary?: Action
}) {
  return (
    <section className="cta-band">
      <div className="wrap cta-band__inner">
        <div>
          <h2 className="h2">{title}</h2>
          <p className="lead">{body}</p>
        </div>
        <div className="page-head__actions">
          <a className="btn btn--ink btn--lg" href={primary.href}>
            {primary.label} <Icon.Arrow />
          </a>
          {secondary && (
            <a className="btn btn--ghost btn--lg" href={secondary.href}>
              {secondary.label}
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
