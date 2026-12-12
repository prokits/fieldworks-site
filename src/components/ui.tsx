import type { SVGProps } from 'react'

/* ------------------------------ brand ------------------------------ */

export function LogoMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M10 83V50H2V36H10V33Q10 12 32 12H46V26H34Q26 26 26 34V36H49V64Q49 70 54 70T59 64V36H74V64Q74 70 79 70T84 64V36H99V64Q99 84 80 84Q72 84 66.5 78Q61 84 53 84Q34 84 34 64V50H26V83Z" />
      <path fill="var(--signal)" d="M84 12H99V27H84Z" />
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
