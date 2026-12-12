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
| `src/router.tsx` | A tiny History-API router: `usePath`, `navigate`, `<Link>` (`/#pricing` jumps to a home section) |
| `src/pages/` | Applications, Book Visit, About, Careers, Privacy Policy / Terms & Conditions (`Legal.tsx`), 404 |
| `src/components/page.tsx` | `PageHead` (headline + lead + ruler) and `CtaBand`, shared by every inner page |
| `src/content/applications.tsx` | The five cells, used by the home cards, the Applications page, the visit form and the footer |
| `src/styles/pages.css` | Styles for the inner pages |
| `src/components/Hero.tsx` | Centred headline, the plant from the air on load; the first scroll dives the camera down into the section while the page holds still (hover a cell to bring it forward) |
| `src/sections/Story.tsx` | 01 The gap, 02 Approach, 03 Applications, 04 Process |
| `src/sections/Business.tsx` | 05 Pricing, 06 Cost curve, 07 Long game, Contact, Footer |
| `src/site.ts` | Contact email + social links |
| `src/styles/` | Design tokens (`global.css`) and section styles (`sections.css`) |
| `src/scene/` | The 3D floor |

### The 3D floor (`src/scene/`)

The hero is a client plant seen **in section**: the front wall is cut away and every cut face is capped in
ink, like an architectural section model, and the camera looks straight in (a near-elevation with a little
perspective), the way Glide's hero shows its building.

It opens **from the air** instead: the plant from high up and off to the front right, on a long lens, in a
low-poly town drawn in grey (hatched streets, zebra crossings, street lights, trees, traffic) that fades into
haze with distance. The plant is wrapped in a signal-orange massing shell, so it's the one thing in colour and
its open front isn't seen yet. The page holds still at first. The first scroll (wheel, swipe or arrow key)
plays a 1.7 s dive in place of moving the page: the shell drops into the base board, the town sinks into the
ground from the plant outward, then the ground falls away and the camera levels out onto the section. Then the page scrolls normally; the rest of that gesture (a trackpad's momentum) is swallowed so the
page doesn't run on by itself. A fresh scroll up at the top flies back out. If the page moves anyway (a link to
a section, the scrollbar, a restored scroll on reload), or the scene hasn't loaded yet, it just lands on the
section. With reduced motion (or `?cell=`) it starts on the section and nothing is held.

- `layout.ts` — the floor plan in one place: building dimensions and where each cell sits.
- `Building.tsx` — the shell: a high bay with a sawtooth roof and an overhead crane on the left, two storeys on
  the right, steel frame, glazing, rooftop plant and solar.
- `Upstairs.tsx` — the control room (video wall, ops console) and the integration lab, where a white
  IRB 2600 runs a demo cycle.
- `Yard.tsx` — outside the walls: the Fieldworks site office (stacked containers + stair) and the deployment
  truck backed onto the dock.
- `City.tsx` — the town for the aerial shot, from `city.glb`: a seeded 11 m street grid with road tiles picked by
  how each one joins its neighbours, shops and offices facing the street, towers and parks further out, parking
  by the plant, nothing tall between the camera and the plant, and cars driving the long streets. The kit's
  colours are swapped for greys (the streets kept darkest). One instanced mesh per model; each thing sinks
  through a paper ground plane on its own cue, nearest first. Also the plant's orange shell. All of it is on
  layer 1, so the contact-shadow bake and the pointer don't see it.
- `FactoryScene.tsx` — canvas, lights, camera rig (follows the dive from the aerial shot to the section, framed
  for any aspect ratio; narrow screens crop into the middle), the hover picker, post FX (AO, depth of field that
  follows the subject, bloom, then the drawing pass).
- `reveal.ts` — the dive's clock, from the aerial shot (0) to the section (1), and the part of the stage on
  screen with the page at the top (the aerial shot is framed in it). `Hero.tsx` runs the clock; the camera,
  the town and the drawing pass read it every frame.
- `look.ts` — the house look: one post pass that redraws the render as a section drawing. Paper → graphite
  marker bands, ink outlines from the depth buffer, world-space pen hatching in the shadows, a 45° poché on
  the slab, and signal orange as the only colour, kept on the cell in focus while the rest of the plant
  ghosts back (and, from the air, the neighbourhood with it, fading into haze). `?look=dither`, `?look=model` and `?look=color` (the plain render) to compare.
- `RobotArm.tsx` — real-CAD arms (ABB IRB 6700 palletizer, IRB 2600 machine tender) on their URDF joint chains,
  driven by a spherical-wrist IK so the grippers actually reach the parts; plus the Epson GX8 SCARA (2-link IK
  and quill stroke from its URDF).
- `livery.ts` — Fieldworks paint for the arms (signal orange on graphite; `?livery=white` to compare).
- `cells/*` — the four cells: palletizing (fed by a case packer), CNC machine tending, vision pick, and
  intralogistics (the front aisle and the racking bay).
- `sim.ts` — shared clock. Everything on the floor is a pure function of `sim.t`, and the hero
  telemetry reads the same numbers, so the counters tick in step with the robots.
- `kit.tsx` — palette, shared materials/geometry, generated textures, and `<Static>`, which bakes fixed props
  (shell, fences, racking, conveyors…) into one mesh per material.
- `models.tsx` — the low-poly prop models (plants, furniture, pallets, cartons, crates, truck, containers…) from
  `public/models/props.glb`, stood on the floor, sized to what each spot needs and recoloured to the palette.

Hovering a cell on the ground floor (once the camera is down in the section) brings it forward: it's drawn in full ink and orange while the rest of the
plant ghosts back, the camera leans slightly toward it (not with reduced motion). On touch screens a tap picks a cell, and it stays picked until the next tap. The WebGL
loop pauses when the hero scrolls out of view. On slow devices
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

`city.glb` packs the town (Kenney's CC0 City Kit Commercial, City Kit Roads, City Kit Suburban and Car Kit) the
same way: `node scripts/pack-props.mjs public/models/city.glb building-a=…/building-a.glb road-straight=…/road-straight.glb …`.
`City.tsx` reads the keys listed in its `KEYS`; road tiles must stay one unit square and run along x.

Handy URL params for reviewing the scene:

- `?cell=palletizing|tending|vision|logistics|all` — hold the camera on one view and ignore the pointer
- `?t=50&pause=1` — pin the simulation at a given second
- `?reveal=0.5` — pin the dive from the aerial shot (0) to the section (1) at one point; nothing is held

### Pages

`/applications`, `/book-visit`, `/about`, `/careers`, `/privacy`, `/terms`. Routes live in `src/App.tsx` and each page
is lazy-loaded. The host has to serve `index.html` for every path (an SPA fallback); Vite's dev and preview servers
already do. `/book-visit?app=palletizing&plan=output` pre-selects an application and a pricing model. The Applications
page and the pricing cards link there that way.

## Before launch — placeholders to replace

- `src/site.ts` — the contact, careers and privacy emails, the LinkedIn URL, and the legal entity, registered address
  and governing law used on the Privacy Policy and Terms pages. Have counsel review both pages.
- **01 The gap** — the 74% / 0.3% figures came from a tweet citing Anthropic research. Confirm the
  primary source and link it (`TODO(fieldworks)` in `Story.tsx`).
- **06 Cost curve** — the "first cells → next target" numbers are illustrative (`TODO` in `Business.tsx`).
- Application specs (e.g. "Up to 20 kg"), the "~10 weeks" timeline and plan details — adjust to what you actually offer.
- The contact form and the Book Visit form only confirm locally. Wire `Contact` in `Business.tsx` and `submit` in
  `pages/BookVisit.tsx` to your CRM or form endpoint.
- Careers roles, locations, benefits and hiring steps (`pages/Careers.tsx`) are a starting set. Apply buttons open an
  email to the careers address.
- Application sheet figures (payload, rate, footprint) in `content/applications.tsx` are typical values.
