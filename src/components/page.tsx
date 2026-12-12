import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { Link } from '../router'
import { Icon, Reveal } from './ui'

const EASE = [0.22, 1, 0.36, 1] as const

/**
 * The top of every inner page: the page name, oversized and left-aligned, with the lead stacked under it.
 */
export function PageHead({ title, lead, children }: { title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-head">
      <div className="wrap">
        <div className="page-head__grid">
          <motion.h1
            className="display page-head__title"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.06, ease: EASE }}
          >
            {title}
          </motion.h1>
          {lead && (
            <motion.p
              className="lead page-head__lead"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.18, ease: EASE }}
            >
              {lead}
            </motion.p>
          )}
        </div>
        {children && (
          <motion.div
            className="page-head__extra"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.28, ease: EASE }}
          >
            {children}
          </motion.div>
        )}
      </div>
    </header>
  )
}

/** The dark closing card at the foot of a page: one headline, one line, one or two buttons. */
export function CtaBand({
  title,
  body,
  primary,
  secondary,
}: {
  title: ReactNode
  body: ReactNode
  primary: { href: string; label: string }
  secondary?: { href: string; label: string }
}) {
  return (
    <section className="section cta-band">
      <div className="wrap">
        <Reveal className="cta-band__card">
          <div>
            <h2 className="h2 cta-band__title">{title}</h2>
            <p className="cta-band__body">{body}</p>
          </div>
          <div className="cta-band__actions">
            <Link className="btn btn--signal btn--lg" href={primary.href}>
              {primary.label} <Icon.Arrow width={16} height={16} />
            </Link>
            {secondary && (
              <Link className="btn btn--lg cta-band__ghost" href={secondary.href}>
                {secondary.label}
              </Link>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
