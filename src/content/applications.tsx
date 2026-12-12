// TODO(fieldworks): verify typical payloads, rates and footprints before launch.
export type Application = {
  slug: string
  t: string
  d: string
  spec: string
  long: string
  sheet: { k: string; v: string }[]
  fits: string[]
  includes: string[]
}

export const APPLICATIONS: Application[] = [
  {
    slug: 'palletizing',
    t: 'Palletizing & depalletizing',
    d: 'Build mixed loads from incoming cases or unload a pallet one layer at a time.',
    spec: 'Up to 20 kg · 3D carton vision',
    long: 'The robot picks cartons from a conveyor, turns labels outward and stacks each layer to your pallet pattern. It can add slip sheets between layers. For unloading, a 3D camera locates each carton even when a stack shifts in transit.',
    sheet: [
      { k: 'Payload', v: 'Up to 20 kg per pick' },
      { k: 'Rate', v: '8–14 cases / min' },
      { k: 'Patterns', v: 'Unlimited, built in software' },
      { k: 'Footprint', v: '≈ 4 × 5 m, two pallet stations' },
    ],
    fits: ['Food & beverage', 'Consumer goods', 'Building materials', 'Third-party logistics'],
    includes: ['Arm, gripper and 3D carton vision', 'Pallet dispenser and slip-sheet station', 'Fencing or scanner-based safety', 'Pattern editor your team can use'],
  },
  {
    slug: 'machine-tending',
    t: 'Machine tending',
    d: 'Load and unload CNC mills, lathes, molding machines and presses between cycles.',
    spec: 'VMC · lathe · IMM · press',
    long: 'A dual gripper takes out the finished part and inserts a blank in the same visit to the machine. Operators can refill drawers of blanks while the machine runs. A fixture change and a saved recipe switch production to the next part.',
    sheet: [
      { k: 'Payload', v: 'Up to 35 kg incl. gripper' },
      { k: 'Machines', v: '1–2 per cell' },
      { k: 'Changeover', v: 'Under 15 min, recipe-driven' },
      { k: 'Autonomy', v: '6–10 h unattended' },
    ],
    fits: ['Job shops', 'Automotive tier suppliers', 'Medical device', 'Plastics & molding'],
    includes: ['Arm with dual gripper', 'Blank and finished-part drawers', 'Machine interface (door, chuck, vise)', 'In-cell gauging on request'],
  },
  {
    slug: 'case-packing',
    t: 'Case packing & kitting',
    d: 'Pick from trays, totes or a moving belt and pack each order to a saved recipe.',
    spec: 'Pick-to-box · tray · kit',
    long: 'The robot uses a camera to find items on the belt, places them in the case and checks the count before handing it to the sealer. Your team can change the item mix, quantity and inserts in the recipe editor.',
    sheet: [
      { k: 'Items', v: '5 g – 5 kg' },
      { k: 'Rate', v: '20–40 picks / min' },
      { k: 'SKU mix', v: 'Hundreds, recipe-driven' },
      { k: 'Footprint', v: '≈ 3 × 4 m' },
    ],
    fits: ['E-commerce fulfilment', 'Personal care', 'Electronics', 'Contract packaging'],
    includes: ['SCARA or arm with vacuum EOAT', '2D/3D vision for unoriented parts', 'Case erector and sealer hand-off', 'Recipe editor and count verification'],
  },
  {
    slug: 'vision-inspection',
    t: 'Vision inspection',
    d: 'Check caps, fill levels, labels and surface defects at line speed.',
    spec: 'Line-scan · 3D · AI defect models',
    long: 'We set up cameras and lighting around the features that matter on your product. We test against samples of good and defective parts. The cell diverts rejects and saves the image so your team can review what triggered the decision.',
    sheet: [
      { k: 'Speed', v: 'Full line rate, every part' },
      { k: 'Checks', v: 'Presence, dimension, surface, OCR' },
      { k: 'Imaging', v: 'Area-scan, line-scan, 3D' },
      { k: 'Traceability', v: 'Image log per reject' },
    ],
    fits: ['Food & beverage', 'Pharma packaging', 'Metal fabrication', 'Electronics assembly'],
    includes: ['Cameras, optics and lighting', 'Reject mechanism and confirmation', 'Defect models trained on your parts', 'Dashboard with reject images and trends'],
  },
  {
    slug: 'intralogistics',
    t: 'Intralogistics',
    d: 'Move totes and pallets between cells, storage racks and the loading dock.',
    spec: 'AMR fleets · tote & pallet',
    long: 'A finished pallet can call for its own pickup. Fleet software assigns a mobile robot and coordinates traffic through shared aisles. When you move a station, we update the route in software.',
    sheet: [
      { k: 'Loads', v: 'Totes, carts, pallets to 1,000 kg' },
      { k: 'Fleet', v: '2–30 robots' },
      { k: 'Routing', v: 'Natural navigation, no floor tape' },
      { k: 'Integration', v: 'WMS / MES, doors, lifts' },
    ],
    fits: ['Discrete manufacturing', 'Warehousing & 3PL', 'Hospital logistics', 'Electronics'],
    includes: ['AMR fleet and fleet manager', 'Charging and hand-off stations', 'Site mapping and traffic rules', 'Calls from other cells and the WMS'],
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
