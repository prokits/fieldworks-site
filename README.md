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
| `src/App.tsx` | Page paths, metadata, shared navigation and footer |
| `scripts/prerender.mjs` | Generates separate HTML documents at build time |
| `src/pages/` | Home, Applications, application details, Approach, Pricing, About, Careers, Book Visit, legal pages and 404 |
| `src/components/page.tsx` | Shared page headings and calls to action |
| `src/components/Clients.tsx` | Pausable logo marquee with a static layout for reduced motion |
| `src/components/Deployment.tsx` | Homepage accordion and full deployment timeline |
| `src/content/applications.tsx` | The five cells shared by the homepage, catalog, visit form and footer |
| `public/cells/` | WebP illustrations rendered from the factory models |
| `src/components/Hero.tsx` | Interactive factory with a still illustration during loading and on devices without WebGL 2 |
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

Run `npm run build` to generate HTML for every page. Deploy `dist/` at the domain root with directory
indexes enabled and use `404.html` for missing paths. Remove any catch-all rewrite to the homepage.
The development server uses a shared template. Use `npm run preview` to test the built pages.

Open Graph and X previews use `https://tryfieldworks.com` by default. Set `SITE_URL` at build
time to override the public origin. Each page uses its own title and description with the shared
1200 × 630 conveyor image in `public/og.png`.

Each page uses normal links. React hydrates the current document and loads the 3D scene only on the homepage.
Old links such as `/#pricing` and `/#approach` redirect to the new pages. The visit form accepts
`/book-visit?app=palletizing&plan=output` to preselect an application and payment model.

## Before launch

- Verify the client relationships and logo permissions. The 15 logos in `public/clients/` come from
  [TRC’s clients and partners page](https://www.theroboticscompany.in/clients). The marquee applies a monochrome filter in CSS.
- Update email addresses, LinkedIn and legal details in `src/site.ts`. Have counsel review the legal pages.
- Book Visit prepares a downloadable request locally. A real contact address also enables an email draft.
  Connect a form endpoint to receive submissions automatically.
- Confirm the application specifications, deployment timeline, pricing terms, job descriptions and benefits.
  Careers links use the configured email address.
