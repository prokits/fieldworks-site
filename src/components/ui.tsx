import { motion, type HTMLMotionProps } from 'motion/react'
import type { ReactNode, SVGProps } from 'react'

/* ------------------------------ brand ------------------------------ */

export function LogoMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" {...props}>
      <rect width="32" height="32" rx="8" fill="currentColor" />
      <path d="M8 24 L12.5 12 L22 14 L22 20" fill="none" stroke="var(--paper)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.5 25h7" stroke="var(--paper)" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="22" cy="23.2" r="2.2" fill="#FF5B1F" />
    </svg>
  )
}

/* ------------------------------ icons ------------------------------ */

const base = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export const Icon = {
  Arrow: (p: SVGProps<SVGSVGElement>) => (
    <svg {...base} className="arrow" {...p}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  ArrowUp: (p: SVGProps<SVGSVGElement>) => (
    <svg {...base} {...p}>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  ),
  Clip: (p: SVGProps<SVGSVGElement>) => (
    <svg {...base} {...p}>
      <path d="M20.5 11.5l-8.2 8.2a5 5 0 01-7.1-7.1l8.5-8.5a3.3 3.3 0 014.7 4.7l-8.5 8.5a1.6 1.6 0 01-2.3-2.3l7.8-7.8" />
    </svg>
  ),
  Menu: (p: SVGProps<SVGSVGElement>) => (
    <svg {...base} {...p}>
      <path d="M4 8h16M4 16h16" />
    </svg>
  ),
  Close: (p: SVGProps<SVGSVGElement>) => (
    <svg {...base} {...p}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  Check: (p: SVGProps<SVGSVGElement>) => (
    <svg {...base} {...p}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
}

/* ------------------------------ motion ------------------------------ */

export function Reveal({
  children,
  delay = 0,
  y = 22,
  as = 'div',
  ...rest
}: { children: ReactNode; delay?: number; y?: number; as?: 'div' | 'li' | 'section' } & Omit<HTMLMotionProps<'div'>, 'children'>) {
  const Comp = as === 'li' ? motion.li : as === 'section' ? motion.section : motion.div
  return (
    <Comp
      initial={{ opacity: 0, y, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
      {...(rest as object)}
    >
      {children}
    </Comp>
  )
}

export function SecHead({ n, label, dark = false }: { n: string; label: string; dark?: boolean }) {
  return (
    <div className={`sec-head mono${dark ? ' sec-head--dark' : ''}`}>
      <span className="sec-head__n">{n}</span>
      <span>{label}</span>
      <span className="sec-head__rule" aria-hidden="true" />
    </div>
  )
}
