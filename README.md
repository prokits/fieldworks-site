# Fieldworks Engineering — website

Marketing site for Fieldworks Engineering, a robotics systems integrator. Vite + React + TypeScript, with a
live 3D factory floor in the hero built in react-three-fiber.

```bash
npm install
npm run dev       # http://localhost:5173 (5174 if that port is taken)
npm run build     # type-check + production build to dist/
npm run preview   # serve dist/
```

## What's where

| Path | What it is |
| --- | --- |
| `src/components/Hero.tsx` | Centred headline, then the plant in section pinned while you scroll the camera through the cells, Foreman telemetry panel |
| `src/sections/Story.tsx` | Hardware marquee, 01 The gap, 02 Approach, 03 Applications, 04 Process |
| `src/sections/Business.tsx` | 05 Foreman, 06 Pricing, 07 Cost curve, 08 Long game, Contact, Footer |
| `src/site.ts` | Contact email + social links |
| `src/styles/` | Design tokens (`global.css`) and section styles (`sections.css`) |
| `src/scene/` | The 3D floor |

### The 3D floor (`src/scene/`)

The hero is a client plant seen **in section**: the front wall is cut away and every cut face is capped in
ink, like an architectural section model, and the camera looks straight in (a near-elevation with a little
perspective), the way Glide's hero shows its building.

- `layout.ts` — the floor plan in one place: building dimensions and where each cell sits.
- `Building.tsx` — the shell: a high bay with a sawtooth roof and an overhead crane on the left, two storeys on
  the right, steel frame, glazing, rooftop plant and solar.
- `Upstairs.tsx` — the Foreman control room (video wall, ops console) and the integration lab, where a white
  IRB 2600 runs a demo cycle.
- `Yard.tsx` — outside the walls: the Fieldworks site office (stacked containers + stair) and the deployment
  truck backed onto the dock.
- `FactoryScene.tsx` — canvas, lights, camera rig (follows the page scroll from an overview through a slice per
  cell, lifting a little between cells, framed for any aspect ratio; narrow screens crop into the middle), post
  FX (AO, depth of field that follows the subject, bloom, then the drawing pass).
- `look.ts` — the house look: one post pass that redraws the render as a section drawing. Paper → graphite
  marker bands, ink outlines from the depth buffer, world-space pen hatching in the shadows, a 45° poché on
  the slab, and signal orange as the only colour, kept on the cell in focus while the rest of the plant
  ghosts back. `?look=dither`, `?look=model` and `?look=color` (the plain render) to compare.
- `RobotArm.tsx` — real-CAD arms (ABB IRB 6700 palletizer, IRB 2600 machine tender) on their URDF joint chains,
  driven by a spherical-wrist IK so the grippers actually reach the parts; plus the Epson GX8 SCARA (2-link IK
  and quill stroke from its URDF).
- `livery.ts` — Fieldworks paint for the arms (signal orange on graphite; `?livery=white` to compare).
- `cells/*` — the four cells: palletizing (fed by a case packer), CNC machine tending, vision pick, and
  intralogistics (the front aisle and the racking bay).
- `sim.ts` — shared clock. Everything on the floor is a pure function of `sim.t`, and the hero
  telemetry reads the same numbers, so the counters tick in step with the robots. It also holds `tour.p`, the
  camera's place on the scroll tour, which `Hero.tsx` writes on scroll and the camera reads every frame.
- `kit.tsx` — palette, shared materials/geometry, generated textures, and `<Static>`, which bakes fixed props
  (shell, fences, racking, conveyors…) into one mesh per material.
- `models.tsx` — the low-poly prop models (plants, furniture, pallets, cartons, crates, truck, containers…) from
  `public/models/props.glb`, stood on the floor, sized to what each spot needs and recoloured to the palette.

The stage pins while the page scrolls through `.hero__tour` (its height sets how much scroll the tour takes),
holding on the overview and then on each cell before moving to the next. With reduced motion the camera cuts
between stops instead of travelling. The WebGL loop pauses when the hero scrolls out of view. On slow devices
it first lowers the pixel ratio, then drops post-processing.

### Robot models (`public/models/`)

`irb6700.glb` and `irb2600.glb` come from the ROS-Industrial ABB support packages
(github.com/ros-industrial/abb, Apache-2.0): STL link meshes decimated and meshopt-compressed with
`scripts/stl-to-glb.mjs`. Keep `NOTICE.txt` and `LICENSE-Apache-2.0.txt` next to them when you deploy. Each
mesh stays in its URDF link frame, so swapping in another ROS-Industrial arm means converting its links and
adding its joint origins to `RobotArm.tsx`.

`gx8.glb` is the Epson GX8-C652S from Epson's ROS 2 package (github.com/Epson-Robots/epson-robot-ros2,
Apache-2.0), built the same way:
`node scripts/stl-to-glb.mjs public/models/gx8.glb 0.3 base=…/base.stl arm1=…/j1.stl arm2=…/j2.stl quill=…/j4.stl`.
Epson's link meshes all share one CAD frame (millimetres, Y up) instead of URDF link frames; `Scara` in
`RobotArm.tsx` maps them onto its joints.

`props.glb` packs the low-poly props (poly.pizza, Kenney, OpenGameArt; several are CC-BY, credited in
`NOTICE.txt`) with `node scripts/pack-props.mjs public/models/props.glb key=model.glb …`, one root node per key.
`models.tsx` finds each prop by that key and maps its material names onto the scene palette (`SKIN`), so
swapping a model means re-packing it under the same key and updating its skin.

Handy URL params for reviewing the scene:

- `?cell=palletizing|tending|vision|logistics|all` — hold the camera on one view and ignore the scroll
- `?t=50&pause=1` — pin the simulation at a given second

## Before launch — placeholders to replace

- `src/site.ts` — `hello@fieldworks.example` and the LinkedIn URL.
- **01 The gap** — the 74% / 0.3% figures came from a tweet citing Anthropic research. Confirm the
  primary source and link it (`TODO(fieldworks)` in `Story.tsx`).
- **07 Cost curve** — the "first cells → next target" numbers are illustrative (`TODO` in `Business.tsx`).
- **05 Foreman console** — fleet rows, event log and the 1:12 / 94% / <4 min stats are mock data.
- Application specs (e.g. "Up to 20 kg"), the "~10 weeks" timeline and plan details — adjust to what you actually offer.
- The contact form only confirms locally — wire `Contact` in `Business.tsx` to your CRM/form endpoint.
