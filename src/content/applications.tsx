import type { ReactNode } from 'react'

/**
 * The five productized cells. The home page shows the short card (t, d, spec, art); the Applications page
 * shows the full sheet.
 *
 * TODO(fieldworks): payloads, rates and footprints are typical figures. Adjust them to what you actually offer.
 * TODO(fieldworks): `video` is placeholder stock footage from Mixkit. Swap in footage of your own cells.
 */

const mixkit = (id: number) => `https://assets.mixkit.co/videos/${id}/${id}-720.mp4`
export type Application = {
  slug: string
  t: string
  d: string
  spec: string
  /** Hover preview on the Applications index. */
  video: string
  art: ReactNode
  long: string
  sheet: { k: string; v: string }[]
  fits: string[]
  includes: string[]
}

export const APPLICATIONS: Application[] = [
  {
    slug: 'palletizing',
    t: 'Palletizing & depalletizing',
    d: 'Mixed-SKU patterns, slip sheets, label-out. Built for the end of line where people burn out fastest.',
    spec: 'Up to 20 kg · 3D carton vision',
    video: mixkit(47257),
    long: 'End of line is where the heaviest, most repetitive lifting in the plant happens, usually on the shift that’s hardest to staff. Our palletizing cell builds stable mixed-SKU loads from your pattern library, handles slip sheets and tier sheets, and hands off a labelled, wrapped pallet. Depalletizing runs the same cell in reverse, with 3D vision finding each carton on a layer nobody stacked neatly.',
    sheet: [
      { k: 'Payload', v: 'Up to 20 kg per pick' },
      { k: 'Rate', v: '8–14 cases / min' },
      { k: 'Patterns', v: 'Unlimited, built in software' },
      { k: 'Footprint', v: '≈ 4 × 5 m, two pallet stations' },
    ],
    fits: ['Food & beverage', 'Consumer goods', 'Building materials', 'Third-party logistics'],
    includes: ['Arm, gripper and 3D carton vision', 'Pallet dispenser and slip-sheet station', 'Fencing or scanner-based safety', 'Pattern editor your team can use'],
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <rect x="58" y="52" width="16" height="12" />
        <rect x="76" y="52" width="16" height="12" />
        <rect x="58" y="38" width="16" height="12" />
        <rect x="76" y="38" width="16" height="12" className="fill" />
        <path d="M54 66h42" />
        <path d="M22 70V56 M22 56 L30 28 L48 32 L48 40" />
        <rect x="42" y="40" width="12" height="3" className="fill" />
      </svg>
    ),
  },
  {
    slug: 'machine-tending',
    t: 'Machine tending',
    d: 'CNC, injection molding and presses. Keep spindles cutting through second and third shift, lights-out.',
    spec: 'VMC · lathe · IMM · press',
    video: mixkit(17675),
    long: 'A machine that waits for a person is capacity you already paid for and aren’t using. We load and unload CNC mills, lathes, molding machines and presses from drawers or racks of blanks, so the spindle keeps cutting through breaks, shift changes and the night. Changing to a new part number is a fixture swap and a recipe, not a reprogram.',
    sheet: [
      { k: 'Payload', v: 'Up to 35 kg incl. gripper' },
      { k: 'Machines', v: '1–2 per cell' },
      { k: 'Changeover', v: 'Under 15 min, recipe-driven' },
      { k: 'Autonomy', v: '6–10 h unattended' },
    ],
    fits: ['Job shops', 'Automotive tier suppliers', 'Medical device', 'Plastics & molding'],
    includes: ['Arm with dual gripper', 'Blank and finished-part drawers', 'Machine interface (door, chuck, vise)', 'In-cell gauging on request'],
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <rect x="62" y="22" width="46" height="48" rx="2" />
        <rect x="70" y="34" width="24" height="22" />
        <path d="M20 70V58 M20 58 L28 34 L52 40 L62 44" />
        <circle cx="64" cy="45" r="2.5" className="fill" />
        <circle cx="102" cy="28" r="2" className="fill" />
      </svg>
    ),
  },
  {
    slug: 'case-packing',
    t: 'Case packing & kitting',
    d: 'Pick-to-box, kit assembly, insert and seal. Repetitive, high-mix work that never gets a stable crew.',
    spec: 'Pick-to-box · tray · kit',
    video: mixkit(47266),
    long: 'Kitting and case packing change every week: new SKUs, new counts, new boxes. That’s exactly why they never get a stable crew. Our cell picks from totes, trays or a conveyor, packs to a recipe, adds inserts and hands off to your sealer. A new kit is a new recipe, not a new project.',
    sheet: [
      { k: 'Items', v: '5 g – 5 kg' },
      { k: 'Rate', v: '20–40 picks / min' },
      { k: 'SKU mix', v: 'Hundreds, recipe-driven' },
      { k: 'Footprint', v: '≈ 3 × 4 m' },
    ],
    fits: ['E-commerce fulfilment', 'Personal care', 'Electronics', 'Contract packaging'],
    includes: ['SCARA or arm with vacuum EOAT', '2D/3D vision for unoriented parts', 'Case erector and sealer hand-off', 'Recipe editor and count verification'],
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <path d="M60 42h44v24H60z" />
        <path d="M60 42l8-8h44l-8 8" />
        <rect x="66" y="48" width="10" height="10" className="fill" />
        <rect x="80" y="48" width="10" height="10" />
        <path d="M22 70V50 M22 50 L36 26 L52 30 L52 38" />
      </svg>
    ),
  },
  {
    slug: 'vision-inspection',
    t: 'Vision inspection',
    d: 'Caps, fill levels, labels, welds and surface defects at line speed — with a reject you can actually trust.',
    spec: 'Line-scan · 3D · AI defect models',
    video: mixkit(34612),
    long: 'Manual inspection catches what a tired person catches at the end of a shift. We put cameras, lighting and models on the line that check every part at full speed, log an image of each reject, and only kick out what’s actually wrong. We tune the models on your good and bad parts, then keep tuning them as your product changes.',
    sheet: [
      { k: 'Speed', v: 'Full line rate, every part' },
      { k: 'Checks', v: 'Presence, dimension, surface, OCR' },
      { k: 'Imaging', v: 'Area-scan, line-scan, 3D' },
      { k: 'Traceability', v: 'Image log per reject' },
    ],
    fits: ['Food & beverage', 'Pharma packaging', 'Metal fabrication', 'Electronics assembly'],
    includes: ['Cameras, optics and lighting', 'Reject mechanism and confirmation', 'Defect models trained on your parts', 'Dashboard with reject images and trends'],
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <path d="M14 58h92" />
        <rect x="24" y="48" width="8" height="10" />
        <rect x="44" y="48" width="8" height="10" />
        <rect x="84" y="48" width="8" height="10" />
        <rect x="64" y="50" width="8" height="8" className="fill" />
        <path d="M68 14v8 M60 22h16v8H60z" />
        <path d="M62 30 L54 56 M74 30 L82 56" className="dash" />
      </svg>
    ),
  },
  {
    slug: 'intralogistics',
    t: 'Intralogistics',
    d: 'AMRs moving WIP between cells, racking and the dock. No fixed conveyors, re-routable in an afternoon.',
    spec: 'AMR fleets · tote & pallet',
    video: mixkit(45848),
    long: 'Every plant has people whose whole job is pushing carts. Autonomous mobile robots take over those runs between cells, the warehouse and the dock without fixed conveyors bolted to your floor. When the layout changes, we re-map the route, usually in an afternoon. We connect the fleet to your other cells so a full pallet calls its own pickup.',
    sheet: [
      { k: 'Loads', v: 'Totes, carts, pallets to 1,000 kg' },
      { k: 'Fleet', v: '2–30 robots' },
      { k: 'Routing', v: 'Natural navigation, no floor tape' },
      { k: 'Integration', v: 'WMS / MES, doors, lifts' },
    ],
    fits: ['Discrete manufacturing', 'Warehousing & 3PL', 'Hospital logistics', 'Electronics'],
    includes: ['AMR fleet and fleet manager', 'Charging and hand-off stations', 'Site mapping and traffic rules', 'Calls from other cells and the WMS'],
    art: (
      <svg viewBox="0 0 120 80" aria-hidden="true">
        <path d="M10 70h100" className="base" />
        <rect x="22" y="56" width="40" height="10" rx="3" />
        <rect x="28" y="44" width="28" height="12" className="fill" />
        <circle cx="30" cy="68" r="2" />
        <circle cx="54" cy="68" r="2" />
        <path d="M72 61h30" className="dash" />
        <path d="M96 55l6 6-6 6" />
      </svg>
    ),
  },
]

/** Jobs we take on case by case, outside the five standard cells. */
export const ON_REQUEST = [
  { t: 'Welding', d: 'MIG/TIG on repeat assemblies with fixtures we can standardize.' },
  { t: 'Dispensing', d: 'Adhesive, sealant and gasket beads on a fixed path.' },
  { t: 'Sanding & Finishing', d: 'Force-controlled sanding, deburring and polishing.' },
  { t: 'Line-Side Assembly', d: 'Screwdriving, press-fits and insertions at a station.' },
]

/** Each application's own page. */
export const appHref = (slug: string) => `/applications/${slug}`

/** Headings and buttons on this site are title case; the card titles above are written in sentence case. */
export function titleCase(s: string) {
  return s.replace(/(^|[\s-])([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase())
}
