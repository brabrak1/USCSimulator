# USC Simulator: Campus Build Spec

## 1. Overview

**Goal:** A browser-based 3D model of USC's University Park campus that is recognizably USC and that you can **walk around at street level**, as well as view from above.

**In scope, built:** buildings, ground (roads, paths, grass, plazas), trees, lighting, detailed landmarks, an overhead map view, **walking with collision** (third-person, with a first-person option), jumping and some stairs, and deployment. Area covers main campus, **USC Village**, and **the Coliseum**.

**In scope, planned** (see the roadmap in section 4): more walkable stairs, fuller grass, a campus clock with day and night, lamps at their real locations, a minimap, discovery titles, a rideable bicycle, then other people on campus (NPCs) and multiplayer.

**Still out of scope:** building interiors, mobile/touch support, scored gameplay or quests, clickable buildings (see Stretch list).

**Status words used in this document:** *planned* (not built); *partial*; *implemented* (the code exists); *tested* (an automated check covers it); *visually verified* (looked at in the running app and compared with the requirement). A phase's "Done when" line is the requirement, not evidence that it has been met.

**Input devices:** must be fully usable with **a laptop trackpad and keyboard only**. No mouse, right-click, or scroll wheel required.

**Definition of done:** a public URL where someone who knows USC can walk from Tommy Trojan down Trousdale Parkway to Doheny, and fly over to the Coliseum, recognizing everything without being told.

## 2. Tech stack and structure

- **Node.js** (LTS) and **Git** installed locally
- **Vite** for project setup and the local dev server
- **Three.js** for 3D, in plain JavaScript (no React)
- **osmtogeojson** (npm) to convert OSM data, including buildings with courtyards
- **OpenStreetMap** data via the Overpass API, downloaded once and saved as files
- **Cloudflare Pages** for free hosting
- **@gltf-transform/cli** (npm) to shrink downloaded 3D models
- **No Blender.** Landmarks are built in code from a shared kit of parts (towers, arches, pitched roofs, stone bands, columns). The exception is statues: six are model files made from the supplied `source-assets/usc-models.glb` (see Phase 8f).

```
usc-sim/
├── SPEC.md
├── LANDMARKS.md             # evidence and open points for every hand-built landmark
├── LAMP-RESEARCH.md         # streetlamp data sources compared (Phase 13); no lamps placed yet
├── index.html
├── .env                     # Mapillary API token (git-ignored, NEVER committed); does not exist yet
├── reference/               # photos of each landmark, one folder each (git-ignored, NOT deployed)
├── scripts/
│   ├── fetch-osm.js           # one-time download of campus data
│   ├── fetch-usc-gis.js       # one-time download of USC Facilities GIS layers (buildings, trees, fountains, landscape)
│   ├── check-vegetation.js    # checks the tree and planting data rules (npm run check)
│   ├── build-statues.mjs      # makes the statue files from the supplied model
│   ├── check-movement.mjs     # movement checks (npm run check)
│   ├── build-nav.mjs          # makes public/data/nav.json (npm run nav)
│   ├── check-nav.mjs          # navigation checks (npm run check)
│   ├── check-appearance.mjs   # student appearance checks (npm run check)
│   └── fetch-mapillary.js     # planned, never written
├── public/
│   ├── data/                # saved GeoJSON files (OSM + usc-*.geojson), heights.json, building-overrides.geojson
│   ├── textures/            # brick, stone, grass, asphalt, concrete
│   │   └── cc-by-sa/        # Mapillary-derived facade textures (CC BY-SA 4.0) + README
│   └── models/              # downloaded, compressed .glb files (Tommy Trojan)
└── src/
    ├── main.js              # scene, renderer, loop, mode switching
    ├── config.js            # bounding box, colors, speeds, landmark camera spots
    ├── projection.js        # lat/lon → meters
    ├── building-sources.js  # picks footprints and heights: overrides > USC > OSM
    ├── buildings.js         # turns the chosen footprints into walls, trim bands, and roofs
    ├── roofs.js             # flat, hipped, and gabled roof shapes
    ├── mesh-data.js         # collects triangles into one mesh per material
    ├── textures.js          # generic tiling textures, painted in code
    ├── ground.js
    ├── grass.js, grass-patches.js, grass-shader.js, grass-blades.js, grass-lawn-map.js   # 3D grass around the player: patches, distance detail, blade shapes, where lawn is
    ├── trees.js             # loads trees, draws them with instancing, near/far detail
    ├── vegetation/
    │   ├── tree-data.js       # which records are trees, sizes, de-duplication (no drawing)
    │   ├── tree-species.js    # species -> shape family table
    │   ├── tree-forms.js      # the shared tree shapes
    │   ├── tree-material.js   # shared tree material
    │   ├── landscape.js       # loads USC lawns and planting beds
    │   ├── planting.js        # 3D shrubs and flowers
    │   ├── planting-points.js # where plants go inside a bed (no drawing)
    │   └── polygon-math.js    # inside/outside and distance tests for outlines
    ├── lighting.js
    ├── character/          # the 3D student: model.js, animator.js, character.js; catalog.js and appearance.js (student looks, Phase 16b); recipes-*.js (hair, clothes, extras); dev/ holds the ?students preview
    ├── nav/                 # walking network, doors, and routes for campus characters (Phase 16a); dev/ holds the ?nav overlay
    ├── campus-students.js   # starts the campus students once the campus and walking network are ready
    ├── npc/                 # the campus students (Phase 16c): population.js, agent.js (what one student decides), follower.js (walking a route), spacing.js (personal space), destinations.js (where they may go), random.js
    ├── player/              # mover.js (walking, gravity, jumping, stairs), walk-surfaces.js (where one can stand above the ground)
    ├── landmarks/
    │   ├── index.js         # which building records are hand-built landmarks
    │   ├── kit.js           # shared parts: boxes, columns, domes, spires, tile roofs, stairs
    │   ├── kit-walls.js     # walls with recessed round/pointed/flat openings, striped walls
    │   ├── palette.js       # flat colors for glass, doors, bronze, stone
    │   ├── signs.js         # lettering on buildings (one shared mesh)
    │   ├── doheny.js, bovard.js, tutor.js, heritage.js   # one file per building
    │   ├── village.js, village-tower.js                  # USC Village plaza buildings and clock tower
    │   ├── monuments.js     # statue pedestals and the Trojan Sword
    │   ├── statue-spots.js  # where each statue stands and which .glb file it loads
    │   └── statues.js       # loads statue .glb files that exist in public/models/
    ├── walls.js             # brick walls with windows and stone bands, for one outline
    ├── survey-buildings.js  # draws buildings from survey-measured roof levels
    ├── aerial-overlay.js    # optional aerial photo over the ground (?aerial)
    ├── credits.js           # list of all attributions (OSM, models, textures)
    ├── controls/
    │   ├── map-controls.js  # free-flying overhead camera
    │   ├── walk-controls.js # third-/first-person walking
    │   ├── input.js # keyboard as named actions (forward, sprint, jump...)
    │   ├── follow-camera.js # keeps the camera on a character
    │   ├── collision.js     # 2D collision against building outlines
    │   └── fly-to.js        # planned (Phase 9), not written
    └── ui/
        ├── hud.js           # landmark buttons, attribution, help overlay
        └── compass.js       # planned; replaced by the minimap's north mark (Phase 14)
```

**Rule:** each file does one job. If a file passes about 300 lines, split it.

## 3. Data

**Sources:** OSM via Overpass, fetched once by `scripts/fetch-osm.js`, plus USC Facilities GIS layers, fetched once by `scripts/fetch-usc-gis.js` (see below). Both are saved to `public/data/`. The site loads these local files and never calls Overpass live.

**Bounding box** (approximate; check against a map and adjust before Phase 1):

| Edge  | Value      | Roughly                                 |
|-------|------------|-----------------------------------------|
| North | 34.0290    | just north of USC Village (30th St)     |
| South | 34.0125    | south side of the Coliseum              |
| West  | −118.2920  | Vermont Ave                             |
| East  | −118.2800  | Figueroa St                             |

That's roughly 1.1 km × 1.8 km.

**Layers to fetch:**

| File | OSM query |
|---|---|
| buildings.geojson | `way["building"]`, `relation["building"]` |
| building-parts.geojson | `way["building:part"]`, `relation["building:part"]` (towers and wings with their own height) |
| roads.geojson | `way["highway"~"primary\|secondary\|tertiary\|residential\|service"]` |
| paths.geojson | `way["highway"~"footway\|pedestrian\|path\|cycleway\|steps"]` |
| green.geojson | `landuse=grass`, `leisure=park\|garden\|pitch`, `natural=wood` |
| plazas.geojson | `area:highway`, `place=square`, `highway=pedestrian` areas |
| trees.geojson | `node["natural"="tree"]` |
| water.geojson | `natural=water`, `amenity=fountain` |

Convert all of it with `osmtogeojson` so buildings with courtyards (multipolygon relations) come out correctly.

**Projection:** local meters around a **fixed origin** $(\phi_0, \lambda_0)$ at the Tommy Trojan statue (OSM node 2305853438: $\phi_0 = 34.0205678$, $\lambda_0 = -118.2854346$), stored as `ORIGIN` in `src/config.js`. The origin is independent of the bounding box, so changing the bounding box later never moves anything:

$$x = (\lambda - \lambda_0)\cdot 111{,}320 \cdot \cos\phi_0, \qquad z = -(\phi - \phi_0)\cdot 110{,}540$$

Tommy Trojan is at $(0, 0, 0)$. 1 scene unit = 1 meter. North is $-z$.

**Building height rules,** in priority order:

1. An override in `public/data/heights.json`, keyed by building ID: `"way/123456"` or `"relation/123456"` for OSM, `"usc/THH"` for USC. Measure heights with the ruler tool in Google Earth's 3D view.
2. For override footprints: the `height` property
3. For USC footprints: OSM's measured `height` tag when the same building exists in OSM; otherwise USC's floors × 12 ft estimate
4. For OSM footprints: the `height` tag, then `building:levels` × 3.5 m
5. Default: 10 m

**USC Facilities data:** `scripts/fetch-usc-gis.js` downloads public layers from USC Facilities Planning & Management's GIS server (`fpmgis.usc.edu`) once, one request at a time, paging through results, and saves them to `public/data/`. The site loads the saved files and never calls USC live.

| File | USC layer | Used |
|---|---|---|
| usc-buildings.geojson | Building: footprint, code, name, floors, height | Now (buildings, collision, labels) |
| usc-trees.geojson | Tree: location, species, height class (feet), trunk class (inches) | Now (Phase 7 trees) |
| usc-fountains.geojson | Fountain: outline, name | Later |
| usc-landscape.geojson | LandscapeArea: outline, type | Now (Phase 7 lawns and planting beds) |
| usc-entrances.geojson | BuildingEntrance: one point per door, building code, floor level, notes | Navigation only (Phase 16a); never drawn |

- The script skips demolished buildings, records USC marks as not shown as a building, and gates.
- USC's height (`HeightCalc`) is in **feet** and is always floors × 12 ft, so it is an estimate, not a measurement. The script converts it to meters.
- USC outlines trace the **ground-floor walls**, with every free-standing column as its own tiny piece. Pieces under 4 m² are left out (`USC_MIN_PART_AREA`). Buildings with arcades or overhangs therefore come out smaller than OSM's roof outline; list a code in `USC_SKIP_CODES` to use OSM's outline for that building instead.

**Which footprint wins,** in priority order:

1. `public/data/building-overrides.geojson`, edited by hand. Each feature is a footprint with optional `code`, `name`, `height` (meters), `building:levels`, and `roof:shape` properties, or `"remove": true` to just delete what is under it. **Overrides always win.**
2. **USC footprints** (when `USE_USC_BUILDINGS` in `config.js` is `true`). A USC footprint replaces any OSM building it overlaps (at least 25% of the OSM building lies under USC footprints).
3. **OSM** everywhere else (Exposition Park, the Coliseum, off-campus). With `USE_USC_BUILDINGS = false`, OSM is used for everything.

**Towers and parts.** The footprint chosen above stays the outline (collision, code, name). On top of it, pieces with their own height are drawn but never used for collision:

- OSM `building:part` pieces (with `height` and `min_height`), unless a piece is lower than its building and fully inside it
- An OSM building with at least 70% of its area inside one USC footprint and taller than it (a tower mapped as its own building, like the DMC tower)
- An OSM building mostly covered by its parts is drawn as its parts only
- The console lists every case where OSM is more than 5 m taller than the USC outline, including ones the rule could not apply

Collision uses whatever footprints are rendered. USC codes and names are attached to each building for the Phase 9 labels; every USC footprint has both, so no separate building-codes download is needed. When a USC footprint and an OSM building are clearly the same building (each covers at least 70% of the other), the USC building also keeps OSM's shorter name and tags.

**Attribution:** show "© OpenStreetMap contributors" in a corner of the screen at all times, "Building data: USC Facilities Planning & Management", plus a credit line for every outside 3D model (see section 6) and every Mapillary-derived texture (see Phase 6). All credits live in `src/credits.js`. Never add an outside model or texture without checking its license first.

## 4. Build phases

Do these in order. Don't start the next phase until the current one meets its acceptance criteria. Commit to Git after each phase.

**Where things stand:** Phases 0 to 8h are implemented, with the exceptions each phase lists (for example the Coliseum, Mudd Hall, and sloping ground). Automated checks (`npm run check`) cover vegetation data, the survey pipeline, movement, navigation, and student appearance. Landmarks and the character were visually verified as recorded in `LANDMARKS.md`. Phase 9 onward is the roadmap near the end of this section.

### Phase 0: Setup
- Install Node.js and Git; create the Vite project; create a GitHub repo
- Blank Three.js scene with sky color, a ground plane, and a few test boxes
- Deploy to Cloudflare Pages (connected to the GitHub repo so every push redeploys)
- ✅ **Done when:** the live URL shows sky and ground, and you can look around with the trackpad

### Phase 1: Data download
- `fetch-osm.js` saves all layers from section 3
- ✅ **Done when:** the files exist in `public/data/` and the script prints how many items each layer has

### Phase 2: Buildings
- Extrude every building footprint, handling holes (courtyards)
- One plain material for now
- Merge all buildings into as few meshes as possible, **but keep each building's identity** as a `buildingIndex` vertex attribute pointing into a list of buildings (ID, USC code, name), so clickable buildings can be added later cheaply
- Save building outlines in a form `collision.js` can use in Phase 3
- ✅ **Done when:** a top-down view matches Google Maps' layout for campus, the Village, and the Coliseum area, with no missing or inside-out buildings

### Phase 3: Walking and map view (the core experience)
Two modes. Press **Tab** (or click the mode button) to switch.

**Map view** (a free-flying camera above campus):
- **WASD / arrow keys:** fly across the map relative to where the camera faces, keeping altitude
- **Q / E:** fly down / up
- **Shift:** fly faster
- **Click-drag:** rotate and tilt the camera (look around)
- **Two-finger scroll or pinch:** zoom (move toward or away from what the camera is looking at)
- Limits: the camera never looks above the horizon and never goes below the ground, can't leave the bounding box, altitude between ~10 m and ~2,000 m
- **Double-click on the ground: drop into walk mode at that spot**

**Walk mode** (third-person by default; **V** switches between third-person and first-person):
- Click to capture the pointer (Pointer Lock API); moving a finger on the trackpad orbits the camera around the character (third-person) or looks around (first-person)
- **WASD or arrow keys** move the character relative to where the camera faces (W forward, S back, A/D sideways); **Shift** to sprint
- Walk 3 m/s; sprint 8 m/s (`WALK_SPEED` and `RUN_SPEED` in `config.js`)
- **Character:** a stylized 3D student built in code (`src/character/`), about 1.75 m tall; see Phase 8h. The character turns smoothly to face the direction it's moving. **Space** jumps.
- **Third-person camera:** behind and slightly above the character (about 4 m back, 2 m up). If a building would come between the camera and the character, the camera pulls in closer so it never goes inside a wall.
- **First-person camera:** eye height 1.7 m; the character is hidden
- **Esc** releases the pointer; **Tab** returns to map view above your current position
- **Collision:** the ground is flat, so walls are tested in 2D (heights for stairs and terraces were added in Phase 8h). The character is a circle (radius 0.3 m) tested against building outline segments. On contact, slide along the wall instead of stopping dead. Use a simple grid so only nearby buildings are checked.
- Can't walk outside the bounding box
- Walk mode starts at a "you are here" spot on Trousdale Parkway near Tommy Trojan (set in `config.js`), shown as a marker in map view

**Both modes:**
- A help overlay listing the controls, shown on first load and on **H**. Its text:
  - *Map view:* **W A S D / arrows** fly · **Q / E** down / up · **Shift** fly faster · **Click-drag** look around · **Two-finger scroll, pinch** zoom · **Double-click ground** walk there
  - *Walk mode:* **Click** capture pointer · **Move finger** look around · **W A S D / arrows** move · **Shift** sprint · **Space** jump · **V** third / first person · **Esc** release pointer
  - *Both:* **Tab** switch map / walk · **H** show or hide help
- ✅ **Done when:** using only a trackpad and keyboard, you can drop onto Trousdale, walk to the end without passing through any building, slide smoothly along walls, and switch back to map view

### Phase 4: Ground
- Flat layers: grass ($y=0$), plazas ($y=0.02$), USC lawns and planting beds ($y=0.03$, see Phase 7), roads ($y=0.04$), paths ($y=0.06$), water ($y=0.08$). The height gaps are too small to prevent flickering from far away, so the layers are **painted in a fixed order** (base, OSM grass, plazas, USC lawns, USC planting beds, roads, paths, water), each over the one below, without depth testing; buildings and everything else are drawn afterwards.
- The camera's near plane scales with altitude in map view (altitude × 0.05, between 0.5 m and 100 m) to keep depth precise when flying high
- Roads and paths become strips with widths based on type (primary 14 m, secondary 11 m, tertiary 9 m, residential 7 m, service 4 m, footway/path 3 m, pedestrian 6 m)
- Water and fountains as a separate blue layer
- ✅ **Done when:** Trousdale Parkway and Alumni Park are clearly readable from above, and paths look right underfoot in walk mode

### Phase 5: Lighting and atmosphere
- Directional sun with soft shadows, hemisphere fill light, light fog toward the edges
- **Shadows must look sharp at street level:** use cascaded shadow maps (`three/addons/csm/CSM.js`), or a shadow area that follows the player. One shadow map over the whole area will be too blurry.
- Tone mapping (ACES Filmic) and sRGB output color space
- Gradient sky
- ✅ **Done when:** the scene reads as a sunny LA afternoon, buildings cast crisp shadows when you're walking, and fps stays at target

### Phase 6: Materials and roofs
- Tiling textures: red brick, cream stone trim band, asphalt, grass, concrete
- **Texture sources:**
  - *Landmark facades:* my own photos when available; otherwise the cleanest straight-on Mapillary photo, perspective-corrected
  - *All other buildings:* generic brick and window textures
  - *Generic textures are painted in code* (`src/textures.js`), not loaded from image files: nothing to download and no licenses to track. `public/textures/` is only for photo-based landmark textures later.
- Walls: a stone band at the base and top, brick in between, with rows of windows on whole floors. The window pattern is centered on each wall so windows aren't cut off at one end. Walls shorter than 3 m get plain brick.
- Stadiums, grandstands, parking structures, sheds, and similar get plain concrete walls and tops instead of brick and roof tiles
  - *Mapillary-derived textures are CC BY-SA 4.0.* Keep them in `public/textures/cc-by-sa/` with a README saying so, and credit each one in `src/credits.js` as: "Title" (link to image) by username (link to profile), licensed under CC BY-SA 4.0
- **Textures sized in real meters,** so bricks are the same size on every building: each wall's horizontal texture coordinate = running distance along the footprint edge in meters; vertical = height in meters
- Simple window pattern on walls (texture only; no real geometry)
- Roofs: flat by default; use `roof:shape` (hipped, gabled) when tagged. Roughly rectangular buildings get a true hipped or gabled roof; other hipped outlines slope inward from every wall to a smaller flat top. Add `roof:shape` to a building in `building-overrides.geojson` to give it a pitched roof.
- ✅ **Done when:** it reads as USC's brick campus, not gray boxes, both from above and at eye level

### Phase 7: Trees and greenery
Trees stand where they are recorded, in the species recorded. Nothing is scattered at random across lawns, fields, or plazas.

**Tree positions**
- **USC's tree inventory (`usc-trees.geojson`) is the main source.** Each record has a position, common name, scientific name, a height class, and a trunk class.
- Rows that are not trees are left out: `VACANT SITE`, `UNSUITABLE SITE`, `STUMP` (matched in either name field, ignoring capitalization and spacing). Also left out: a repeated ID, the same species entered twice at one spot (the taller class is kept), anything outside the bounding box, and a trunk 1 m or more inside a building outline.
- **OSM tree points (`trees.geojson`) only fill gaps.** An OSM tree within 5 m of a USC tree is the same tree (`VEGETATION.osmDedupeDistance`); its OSM details are kept on the USC record. Each USC tree can absorb only one OSM tree, so distinct neighbours are never merged.
- Trees are **not** collision objects (keeps walking smooth).

**Species and shapes** (`src/vegetation/tree-species.js`)
- Each species maps to one of ten shape families: tall fan palm, feather/date palm, spreading broadleaf, upright/oval broadleaf, gum, pine, conical conifer (cedar, redwood), narrow cypress-like, small ornamental, shrub-like/succulent.
- Matched by scientific name (genus, with a few species exceptions), then by common name, then a documented generic fallback (upright broadleaf).
- Families have one or two shared shapes (`src/vegetation/tree-forms.js`), built in code from lumpy foliage balls, tapered limbs, and flat palm fronds. Pines are tiered, not cones; palms have separate trunk and crown so the crown keeps its shape at any height.

**Sizes** (recorded facts vs. estimates)
- *Recorded:* height class in **feet** (`01-15`, `15-30`, `30-45`, `45-60`, `60+`) and trunk-diameter class in **inches** (`0-6`, `07-12`, `13-18`, `19-24`, `25-30`, `31+`). The trunk unit is not stated in the data; inches of diameter is assumed because the classes are the standard 6-inch inventory steps.
- *Estimated:* the exact height inside the class, converted to meters; `60+` is assumed to run to 80 ft (95 ft for fan palms, 90 ft for gums and pines); the lowest class has a per-family floor so nothing is 1 ft tall. Crown width comes from the family's proportions, nudged wider for thicker recorded trunks. Palm trunks use the recorded diameter.
- Every estimate uses a random number seeded from the tree's **source ID**, so a tree looks the same on every load and does not change if the file is reordered. Variation is limited to rotation, modest size within the recorded class, and slight leaf color shifts.
- **Season:** early summer. Trees are in full leaf and jacarandas are in bloom (`SEASON_BLOOM` in `config.js`); no other species flowers.
- Every tree keeps its identity in a lookup table: source ID, source, species, common name, recorded classes, family, shape, and estimated sizes.

**Landscape** (`usc-landscape.geojson`, `src/vegetation/landscape.js`)
| USC category | Drawn as |
|---|---|
| Turf | lawn, same texture as other grass |
| Artificial Turf | lawn, slightly cooler and more even |
| Ground Cover | flat, darker leafy surface (not mown grass) |
| Shrubs | flat bed surface plus low 3D shrubs |
| Flowers | soil-colored bed plus small 3D clumps in cardinal, gold, or white, mostly one color per bed |
| Mulch, Dirt | flat brown surfaces |

- Polygon holes are preserved. Only Shrubs and Flowers beds get 3D plants. Plants are placed on a nudged grid inside the bed, outside its holes, a small margin in from the edge, and never inside a building.
- USC landscape is the detailed campus source; OSM green areas stay underneath as broader context and fill gaps (including Exposition Park).

**Drawing and performance** (`src/trees.js`)
- Instancing: one draw call per shape, not per tree. One shared material for all trees; each tree brings its own leaf color, which tints leaves but not trunks.
- Trees within about 170 m of the camera use the detailed shapes; beyond about 200 m they use five very simple shapes. The gap between the two distances stops trees flipping back and forth. The split is recomputed only after the camera moves 20 m.
- **Shadows:** nearby trees cast real shadows from their simple shapes (invisible stand-ins), which costs about a quarter of casting from the detailed shapes. Far trees get a soft painted ellipse where the crown's shadow would fall. Shrubs and flowers receive shadows but do not cast them.
- If vegetation data is missing or malformed, the bad records are skipped; if a whole file fails, the rest of the scene loads and the problem is reported in the console.
- `npm run check` verifies the data rules (size parsing, feet to meters, non-tree filtering, repeatability under reordering, OSM de-duplication, planting inside beds).
- ✅ **Done when:** campus looks leafy and performance stays at target

### Phase 8: Landmarks
What is built, the evidence for each shape and measurement, the reference photo list, and everything still estimated or missing are recorded in **`LANDMARKS.md`**. Summary of what exists:

- **Kit of parts** (`src/landmarks/kit.js`, `kit-walls.js`): walls with real recessed openings (round, pointed, or flat tops), striped stone-and-brick walls, columns, domes, spires, hipped and gabled tile roofs, stairs, lettering. Each landmark works in its own local meters (x along the front, z out of the front) and is placed with the normal map projection.
- **How a landmark replaces a building:** `src/landmarks/index.js` maps a building record id (for example `usc/DML`) to a builder. `src/buildings.js` gives that record to the builder instead of drawing automatic walls and skips any tower or part belonging to it, so nothing is drawn twice. The record keeps its id, code, and name.
- **Built by hand:** Doheny Memorial Library (`usc/DML`), Bovard and its tower (`usc/ADM`), Ronald Tutor Campus Center (`usc/TCC`, plus a stone plaza front on Sample Hall), Heritage Hall (`usc/HER`), the five USC Village buildings around the central plaza (`usc/MHC`, `CIC`, `CRC`, `NBC`, `MRC`) with the clock tower, and the Trojan Sword at the McKay Center.
- **Statues:** Tommy Trojan, Hecuba, and Neil Armstrong have their pedestals built in code. The figures are **not** built from simple shapes; each appears only when a real model file is added to `public/models/` (see `LANDMARKS.md`). Until then the pedestal stands empty.
- **McCarthy Quad** was checked against photos and needed no change.
- **Detail budget:** real 3D shapes for silhouettes, towers, stairs, entrances, and deep openings; flat colors and the existing painted textures for everything else. No photographs are used as textures. All landmark geometry goes into the existing building meshes plus one flat-colored mesh and one lettering mesh.
- **Heights** come from photos and published figures, not from "floors x 12 ft", which is wrong for these buildings (it made Doheny a 29 m block and Bovard a 34 m block).
- **Walking:** footprints still block walking, plus new terraces, stairs, and pedestals. Arcades and passages that are open in reality stay open.
- **Reference photos** are kept in `reference/<landmark>/` (git-ignored, never deployed) and listed with source, creator, and license in `LANDMARKS.md`. The planned Mapillary script was not needed and has not been written.
- **Not done yet from section 6:** the Coliseum, Mudd Hall, Leavey Library, and the Alumni Park fountain.
- ✅ **Done when:** a USC student can name each landmark on sight, and each one holds up next to a real photo from the same angle, both from above and standing in front of it

### Phase 8b: Survey measurements (reference, opt-in)
A 2023-24 USGS LiDAR survey has been processed into per-building roof levels and heights. **It is not drawn by default.** Drawing it campus-wide was tried and rolled back: the existing buildings looked more reliable (the automatic result removed the Medicine Crow Center's tower and cut stepped surfaces through Sample Hall's hand-built roof). Buildings are drawn from USC/OpenStreetMap data, tags, towers/parts, and hand-built landmarks exactly as in Phase 8. Full details: `survey/README.md` (pipeline, coordinates, limits), `survey/REPORT.md` (counts and findings), `survey/manifest.json` (inputs, checksums, settings, tool versions).

- **Sources** (two archives in the project folder, not committed): USGS 3DEP LiDAR point cloud (54.1 million points), USGS 0.5 m bare-earth terrain, USDA NAIP 2024 aerial photo (0.6 m), and Los Angeles County building outlines (2008-2020). Extracted to `source-data/` (git-ignored).
- **Processing happens offline** (`sh survey/run.sh`, Python). The result is one 0.55 MB file, `public/data/survey-buildings.json`, which the browser downloads only if some building is opted in.
- **Opt-in per building** in `src/config.js`: `SURVEY_HEIGHTS` (use the measured height only; shape, roof, and towers stay) and `SURVEY_ROOFS` (draw the measured roof levels; this replaces towers and parts on that building). Both lists are empty. Heights in `heights.json`, override outlines, and hand-built landmarks always win. Buildings are added only after a person has looked at the result, never from the pipeline's own confidence labels.
- **Coordinates:** survey points are converted with a real map-projection library through longitude/latitude, never by subtracting an origin, plus a measured 1.0 m datum correction. Alignment is checked in five separated areas and is within 0.5 m in each.
- **Heights are above the ground under each building** (LiDAR elevation minus terrain elevation), so they fit the flat scene.
- **What the survey produced (available, not drawn):**
  - *Measured roof levels* (391 buildings): the roof is split into regions that are each one flat or evenly tilted surface; each region becomes a block with its own height, a pale flat roof, or a tile roof on a measured slope. Towers, penthouses, wings, and setbacks appear where the survey shows them. Large open ground inside an outline becomes an open courtyard. Curved roofs (stadium bowls) use level terraces instead.
  - *Measured height, simple roof* (219 buildings): the existing shape with its height corrected.
  - *Unchanged* (34 buildings): too little roof evidence; flagged for review, never deleted.
- **Hand-built landmarks** keep their photo-based dimensions. The survey's numbers for them (for example Heritage Hall roof 11.1 m against the model's 13 m, USC Village main roofs about 19.4 m against 21.3 m) are recorded in `LANDMARKS.md` as evidence to weigh, not applied.
- **Identity and walking are unchanged:** each building keeps its id, code, name, and footprint for collision.
- **County outlines** are matched by overlap (one-to-one, one-to-many, many-to-one) only to compare and flag conflicts; none are copied into the app, and no building was added from them.
- **Terrain** is used for measurement only. The ground stays flat: elevation across the map changes by about 23 m over 2 km, and tilting the ground would mean reworking ground layers, roads, trees, collision, and the camera together. This is a remaining step.
- **Aerial photo:** used to check alignment and roofs. Add `?aerial` to the page address to lay it over the ground. It is not used as a texture: at 0.6 m per pixel it is blurry at walking distance and has trees, cars, and shadows baked in.
- **Trees** are unchanged. The survey check found 55% of inventory trees within their recorded height class, 41% taller, and 2% with no canopy.
- **Checks:** `npm run check` also runs 19 survey checks (projection constants, round trips, raster and point-cloud metadata, alignment, known heights, geometry validity, courtyards, fallbacks).
- **Cost:** none by default. With every building opted in it was about 300,000 more triangles per frame and roughly 15% lower uncapped frame rate.

### Phase 8c: Map fixes, loading screen, and intro
- **Roofs meet their walls.** A building tagged with a pitched roof whose outline is too irregular for one used to get a flat roof 3 m above its walls (the Internationally Themed Residential College at Parkside). `addRoof` now reports how high the walls must go, and the walls are built to that height.
- **Medicine Crow Center (DMC):** its arcades are built on the 44 column positions in USC's footprint, with two arched links between the wings (`src/landmarks/dmc.js`). The three wings and the tower are unchanged and still come from their own records. Columns block walking; arches and passages are open.
- **USC Village:** the five plaza blocks now have their open courtyard decks, taken from the LiDAR survey for these buildings only (`survey/export_village.py` writes `src/landmarks/village-courtyards.js`). Roofs are a band of tile around a flat top. The clock tower sits where the survey's highest returns are. The plaza has brick paving with pale bands, umbrella tables, benches, and bins (now `src/furniture.js`, instanced).
- **Fountains** (`src/fountains.js`): the Village's Fubon Fountain and the Alumni Park fountain have raised rims, inset water with slow ripples, and jets. Their flat blue patches are no longer painted.
- **Grass:** a finer 6 m texture of blade strokes with slight relief, plus slow broad changes of tone across each lawn.
- **Trees:** placement and size were already repeatable (seeded by each tree's id). New: a crown that would push through a wall is narrowed (never moved, never below half its width); a tree under a low roof is left out (`src/vegetation/tree-clearance.js`).
- **One loading flow** (`src/loading.js`): ground, buildings, fountains, and statues load together; trees and planting follow the buildings. Ground and buildings are required (failure shows an error with Retry, after removing anything half-loaded); everything else is optional and skipped with a console message if it fails. Every tour view is drawn once behind the loading screen before anything is shown.
- **States** (`src/main.js`): loading, intro, transition, exploring, error. One render loop; exactly one thing steers the camera in each state.
- **Loading screen and menu** are plain HTML and CSS in `index.html`, so they appear before the app's code arrives; `src/ui/intro.js` drives them. The progress line follows real, weighted loading stages. Menu: EXPLORE CAMPUS, CONTROLS, and a Pause for the camera.
- **Camera tour** (`src/tour.js`, shots in `src/tour-shots.js`): five slow moves with a short fade between places. Tree detail is chosen once per shot. With "reduce motion" set, one still view is shown.
- **Development tools are opt-in:** `?stats` shows the fps readout, `?debug` exposes `window.__debug` (including `checkTour()`), `?aerial` lays the aerial photo over the ground. The help panel no longer opens by itself; press H.

### Phase 8d: Five buildings from added reference images
Evidence, image list, and open questions are in `LANDMARKS.md` ("Phase 8d").
- **Medicine Crow Center** (`src/landmarks/dmc.js`): the two long wings, one thin overhanging roof with a courtyard opening, and full-height arch screens on USC's 44 column positions. The tower is still drawn from its own record, unchanged. Columns block walking; arches stay open.
- **Birnkrant** (`birnkrant.js`): balcony-grid slab at its surveyed 23.6 m with end stair towers and a roof penthouse; front and back differ.
- **Leavey Library** (`leavey.js`): gabled main block, one-story base, tiled low wing, entrance porch, pergola.
- **New North** (`newnorth.js`): the south front from the photograph; surveyed heights for its wings.
- **USC Village** (`village.js`): pale roof tile, pointed windows facing the plaza, blue-grey spire, the bridge beside the tower, redrawn plaza paving.
- `src/landmarks/campus-grid.js` names the turned grid these builders work in.

### Phase 8e: Tutor Campus Center plaza, Fertitta Hall, grass blades, fountains
Evidence and open questions are in `LANDMARKS.md` ("Phase 8e").
- **Tutor Campus Center outdoor spaces** (`src/landmarks/tutor-plaza.js`): the grand stair (now climbing north, two flights and a landing), the fountain wall with its niche, the entrance porch, banded paving, seating steps and planter by the Student Union, lamp posts, bollards. The building itself is unchanged. The stair and terrace are solid and cannot be climbed.
- **Furniture** (`src/furniture.js`, was `village-furniture.js`): one instanced set of tables, umbrellas, benches, and bins for the Village, the Tutor plaza, and Fertitta Hall.
- **Fertitta Hall** (`src/landmarks/fertitta.js`): gabled main hall, corner tower with spire, diagonal wing, stone entrance.
- **Grass blades** (`src/grass.js`): first version, tufts of six straight blades. Replaced in Phase 11.
- **Fountains** (`src/fountains.js`, shapes in `src/fountain-parts.js`): Brunkow, Shumway, and the Leavey reflecting pool added; Fubon's jets now arc inward. Outlines come from OpenStreetMap or USC's fountain layer.

### Phase 8f: Alumni House, Cinematic Arts, track and football, statues
Evidence, image index, and open questions are in `LANDMARKS.md` ("Phase 8f" and "Statue models").
- **Widney Alumni House** (`src/landmarks/alumni-house.js`).
- **School of Cinematic Arts** (`cinema.js`): one shared look for its six buildings; the main courtyard with paving rings, pavilion, tower, and fountain.
- **Track, stands, football field** (`athletics.js`): surfaces are laid as side-by-side strips, never stacked, so they do not flicker.
- **Statues:** `npm run statues` (`scripts/build-statues.mjs`) makes six files in `public/models/` from the untouched `source-assets/usc-models.glb`. `src/landmarks/statue-spots.js` places them; three new plinths and the fountain pedestal carry the new ones.
- Reference photos stay in `Additional Source Imagery/`; the source model stays in `source-assets/`. Both are git-ignored and never shipped.

### Phase 8g: corrections
Details and evidence are in `LANDMARKS.md` ("Phase 8g").
- **Roofs seen from below:** `hipRoof` in `kit.js` can close its eaves (`soffit`). Fixes the Cinematic Arts pavilion roof that looked detached; also applied to New North and two towers.
- **Dauterive Hall** (`src/landmarks/dauterive.js`), with its east arcade.
- **Leavey Library:** the pool stands on two stone steps; the front frame is open beams on piers with planters.
- **Statue facing:** every statue file faces +z; `facing` in `statue-spots.js` alone decides direction. Tommy Trojan's chest side faces campus south-east across Hahn Plaza, and he strides toward campus north-east (corrected from photographs; see LANDMARKS.md).
- **Not added:** a "Hollywood-style sign" at Cinematic Arts. No reference for it was found.

### Phase 8h: Bloom Football Performance Center, the student character, jumping and stairs
- **Bloom Football Performance Center** (`usc/BFC`, `src/landmarks/bloom.js`): rebuilt from one block of ordinary walls into its real shape: a tall east block under one thin tilted roof slab with sharp corners, a glass lobby, two name panels, balconies and a roof deck facing the fields, and a lower west block with its own roof slab. Evidence and guesses are in LANDMARKS.md.
- **Character** (`src/character/`): a jointed student with a face (eyes, eyebrows, nose, ears, mouth), shaped hair, a cardinal hoodie lettered USC in gold, jeans, sneakers with soles, and a backpack. The look is set by a small options list (`DEFAULT_LOOK` in `model.js`): skin, hair, top, lettering, pants, shoes, soles, backpack (a color, or `null` for none; without it USC is also on the back). Pass changes to `createCharacter({ ... })` in `main.js`. About 7,000 triangles in 14 pieces; all but the lettering share one material.
- **Animation** (`animator.js`): idle (breathing, small head turns), walk, run, jump, fall, landing crouch, blended smoothly. The stride follows the ground actually covered, so pushing into a wall stops the legs. The hips are set each frame so the lower foot rests on the ground.
- **Movement** (`src/player/mover.js`, numbers in `PLAYER` in `config.js`): gravity, one jump per press (about 1.05 m), a jump pressed just before landing still counts (0.12 s), and so does one pressed just after walking off an edge (0.12 s). Steps up to 0.4 m and slopes up to 40 degrees are walked; taller ledges act as walls from below and as edges to fall from above. Movement is done in steps of at most 0.15 m so nothing is passed through.
- **What can be stood on** is listed explicitly (`walk-surfaces.js`); a landmark hands over its platforms and stairs as `walk` in what its builder returns. Nothing else supports a character. Walls still block at every height, so low walls and planters cannot be jumped onto.
- **Stairs that work:** the entrance steps and terrace of Doheny Library. **Still solid (decorative):** the Tutor Campus Center grand stair and seating steps, Bovard's and Heritage Hall's steps, Dauterive Hall's courtyard stairs, the Leavey pool steps, the track stands, and every other modeled step.
- **Overhead:** covered walks reported by landmarks count as ceilings. None on campus is low enough to reach with a jump today, so this is covered only by the automated check.
- **Separate jobs, reusable later:** look and animation (`character/`), movement (`player/`), keyboard (`controls/input.js`, named actions), camera (`controls/follow-camera.js`). `walk-controls.js` only connects them for the person at the keyboard. The character and mover never read keys or the camera.
- **Camera:** follows height smoothly so single steps do not jolt it; first person sits at eye height above wherever the character stands.
- **Input:** opening help stops movement, forgets held keys, and releases the pointer; other shortcuts wait until help is closed. Releasing the pointer (Esc) also forgets held keys; the hint then reads "Click to look around · W A S D to move · Space to jump · H for help". Keys typed into a text field are ignored.
- **Checks:** `npm run check` now also runs `scripts/check-movement.mjs` (20 checks: jump height, single jump, buffer, edge grace, walls, stairs up and down, ledges, steep ramps, ceilings, long frames).
- Character reference pictures: `reference/characters/` (not part of the built site). The pictures show another university's lettering; only proportions and style were used.
- ✅ **Done when:** you can walk up Doheny's steps to its door, jump, and run back down, and the character reads as a USC student from every side

### Roadmap after Phase 8 (reconciled 2026-12-01)

Everything from here down is **planned** unless a status line says otherwise. The acceptance lines are requirements to meet, not claims that they are met. Order and dependencies:

| Phase | What | Depends on | Status |
|---|---|---|---|
| 9 | Landmark buttons, optional map labels, polish | none | Partial (loading screen only) |
| 10 | Important stairs and raised areas walkable | 8h movement | Planned (Doheny done) |
| 11 | Grass overhaul | none | **Implemented**; night views pending Phase 12 |
| 12 | Campus clock and day/night | none | Planned |
| 13 | Night fixtures (lamps) | 12, and an approved lamp-source decision | **Blocked on your decision**; research done (`LAMP-RESEARCH.md`) |
| 14 | Minimap and discovery titles | none (night readability needs 12) | Planned |
| 15 | Equippable bicycle | 8h movement; 14 for minimap zoom | Planned |
| 16a | Navigation foundation (network, doors, routes) | 8h movement | **Implemented and tested** |
| 16b | Student appearance catalog and generator | 8h character | **Implemented and tested** |
| 16c | Visible students walking routes | 16a, 16b | **Implemented and tested** (first small group: 8 students around Hahn Plaza) |
| 17 | NPC routines driven by the clock | 12, 16c | Planned |
| 18 | Multiplayer | 12 (shared clock), 15 (equipment state) | Planned |

Still open from earlier phases and kept on the list: the Coliseum, Mudd Hall, and the remaining landmark gaps (Phase 8 and section 6), sloping terrain (Phase 8b), the Tutor plaza lamp posts (to be re-placed under Phase 13's rule), and the open points listed per landmark in `LANDMARKS.md`.

### Phase 9: Camera and polish
**Status: partial.** Implemented: loading screen and intro (Phase 8c). Not built: landmark buttons, compass, labels. `fly-to.js` and `compass.js` were never written.
- Landmark buttons along the bottom: in map view they fly the camera to a preset viewpoint over about 1.5 s with an ease-in-out curve (e.g. $t^2(3-2t)$); in walk mode they move you to stand in front of the landmark
- **North indicator:** provided by the minimap (Phase 14) rather than a separate compass
- **Optional map labels** ("CODE · Name", e.g. "THH · Taper Hall", from the USC Facilities data): a switchable layer for **map view** only, off by default. This replaces the earlier requirement that labels float above every building at all times. Labels are a reference layer; **discovery titles (Phase 14) are a different thing**: brief, screen-space, and shown once on arrival. The two share one name table.
- ✅ **Done when:** a first-time visitor can tour the campus on foot and from above without instructions

### Phase 10: Walkable stairs and raised areas
**Status: planned.** Implemented and visually verified so far: Doheny's entrance steps and terrace (Phase 8h).
- Make walkable, each by having its landmark list its surfaces (`walk` in the builder's result, Phase 8h): the Tutor Campus Center grand stair, landing, and upper terrace; Bovard's entrance steps; Heritage Hall's steps; Dauterive Hall's courtyard stairs; the Leavey pool steps; the track stands.
- Low walls and planter edges that people really sit or step on may get surfaces too; walls otherwise keep blocking at every height.
- Lead, not yet used: USC's basemap lists stairs, hand rails, and walls as layers (`LAMP-RESEARCH.md` section 3.1). Check them before hand-measuring more stairs.
- ✅ **Done when:** each listed stair can be climbed and descended on foot without sticking or falling through, a movement check covers each one, and the Tutor stair is confirmed in the browser from bottom to top.

### Phase 11: Grass overhaul
**Status: implemented; visually verified in daylight from fixed camera spots. Night views wait for Phase 12.** Target: the supplied reference picture (`Additional Source Imagery/Grass references/`, not shipped): a dense, soft carpet of broad, curved, stylized blades in cohesive medium greens. Maintained lawn, not meadow.

**How it works** (`src/grass.js`, `src/grass-blades.js`, `src/grass-lawn-map.js`; settings `GRASS` in `config.js`)
- **Blades:** each is a strip in three pieces narrowing to a point, a little narrower at the ground, widest a third of the way up, curving over toward its tip. A clump has 7 blades that differ in height, width, lean, curve, and facing and stand at uneven spots, so clumps overlap instead of reading as identical stars. 5 triangles a blade, 35 a clump.
- **One shared clump** drawn by instancing in a single draw call. Each clump gets its own place, height, turn, width, and tint from its position, so a lawn is the same on every visit. Height also varies gently across a lawn in patches several meters wide.
- **Size:** about 18 cm for the tallest blade of a clump (plus or minus 28%), 7 cm wide at most: above the shoe, well below the knee.
- **Where:** a lawn map at 0.5 m (was 1 m) built from the painted ground layers, cleared under paths, plazas, beds, water, artificial turf, buildings, fountains, and furniture. A clump needs lawn 0.3 m to every side, so the bare strip along edges is about 0.3 to 0.5 m instead of 1 m or more. Blades may lean a few centimeters over a path edge.
- **Color and light:** blades are lit like the lawn under them, darker at the base and lighter at the tip (no bright tips), and the same on both faces (the old blades went dark seen from behind). Each blade's lighting direction is mostly "up", tipped toward its bend, so blades differ slightly from each other. Blades carry the same slow light and dark patches as the lawn texture. They receive shadows and cast none.
- **Ground:** the lawn color and its texture strokes were deepened from `#7FAF5F` to `#62994E` so ground and blades read as one surface. This also makes lawns a richer green in map view.
- **Wind:** slow waves cross a lawn together, with each clump slightly out of step; tips sway about 9% of blade height.

**Range and detail (extended 2026-12-01)** (`src/grass-patches.js`, `src/grass-shader.js`)
- **Fixed patches.** Grass is kept in fixed 32 m squares of ground. A patch's clumps are worked out once from its position (about 1 ms) and handed to the graphics card once; moving around never repacks them, it only changes how many of a patch's clumps are drawn. Off-screen patches are skipped, with bounds that allow for blade height and sway. The lawns around the starting spot are prepared during loading, and around the destination of any teleport or map-to-walk switch before the next frame, so no lawn is shown bare; otherwise a ring one patch beyond the visible range is prepared a little each frame (at most 3 ms).
- **Three distances, centered on the player** (on the camera only in map view), so swinging the camera changes nothing:
  - *Near:* every clump, detailed (7 curved blades, 35 triangles).
  - *Middle:* fewer clumps, each a simple form (the first 3 blades of the same clump, one piece fewer, 45% wider: 9 triangles), spread wider and a little taller as they thin, so the lawn stays covered. Each clump changes from detailed to simple at its own distance within a 7 m band, and exactly one form of a clump is ever drawn, so nothing doubles and nothing swaps all at once.
  - *Far:* the lawn texture alone. The last clumps have already taken the lawn's color and fade out over the final sixth of the range.
- **Thinning:** every clump has a fixed rank; clumps leave one at a time as distance grows, each shrinking away over a broad band. There is no instance limit that could leave a bare sector: each patch holds all of its own clumps.
- **Map view:** simple clumps only, measured from the camera in three dimensions, so none are drawn from above the far distance.
- **Quality levels** (`GRASS.quality`, `GRASS.levels`):

| | Clumps per m² nearby | All clumps to | Detailed to about | Visible to | Blades (detailed / simple) | Patches remembered |
|---|---|---|---|---|---|---|
| low | 13 | 6 m | 11 m | 40 m | 6 / 2 | 36 |
| **medium (default)** | 20 | 8 m | 16 m | **70 m** | 7 / 3 | 64 |
| high | 26 | 10 m | 22 m | 90 m | 8 / 3 | 96 |

  At the detailed distance half the clumps remain (55% on high); at the far distance about a tenth.

**Measured** (MacBook Pro, Apple M5, 16 GB, Chrome 158 headless with the frame-rate cap off; McCarthy Quad; only this one machine)

*Range extension, same script before and after (frame time in milliseconds; "before" is the 28 m version, two runs):*
| | Before (28 m) | After (70 m) |
|---|---|---|
| Standing: average / 95th percentile / worst | 7.4 to 8.0 / 9.3 to 10.1 / 10.8 to 15.3 | 7.2 / 8.9 / 11.2 |
| Walking | 8.3 to 8.6 / 12.4 to 12.9 / 25 to 28 | 7.7 / 9.9 / 16.7 |
| Sprinting | 8.4 to 8.6 / 12.1 / 28 to 29 | 7.1 / 9.6 / 17.4 |
| Turning the camera | 8.3 to 8.4 / 11.1 to 12.6 / 29 to 38 | 7.3 / 9.0 / 15.3 |
| Map view from high up (no blades) | 6.8 to 8.1 | 5.5 |
| Map view at 30 m | no blades | 5.3 average, 31,600 simple clumps |
| Triangles sent, standing | 3.03 million | 3.32 million (up to 4.5 million in the heaviest view) |
| Draw calls, walking | 183 to 187 | 196 to 201 |
| Clumps drawn, standing | 18,900 | 39,000 detailed + 58,300 simple |
| Grass memory | one 20,000-clump list, refilled as you move | 7.5 MB for 64 patches |
| Worst frame after a teleport | not measured | 16.6 ms |

Sustained cost did not rise on this machine, and the movement spikes (which came from refilling the clump list every meter) are gone. Run-to-run variation here is around 10%, so "no slower" is the safe reading, not "faster". Earlier measurements of the first overhaul against the original spikes: triangles 2.47 to 3.03 million walking, frame rate 60 capped both.

**Limits**
- One clump shape: variety comes from turning, stretching, and tinting it. Very close up, repeated shapes can be picked out.
- Blades do not bend under the character or cast shadows on each other; depth between blades is suggested by the darker bases only.
- **Draw calls are at the 200 budget** (196 to 201 walking): each patch in view costs one or two. Larger patches would cut that but send more hidden clumps.
- **Hidden clumps still cost a little:** a patch near the player sends all its detailed clumps even though those past about 19 m are shrunk to nothing, so the triangle count overstates what is visible. Splitting near patches into quarters would trim this; not done.
- **Only tested on one fast laptop.** On a slower machine use `low`; that has not been measured.
- Clumps still shrink in and out one by one in the middle distance as you move. It is spread out and small on screen, but it is there.
- Colors are a little more saturated than the reference picture, to sit with the campus palette.
- Night appearance and the before/after views at night are not checked (no night yet). Motion was judged from still frames, not watched live.
- ✅ **Done when:** matching before/after views (walking on McCarthy Quad, looking down at the character, low across the lawn, a lawn edge, shade in Alumni Park, map view) show full lawn with no bare-soil pattern, no wide margin stripe, and no bright tips; and frame rate, draw calls, and triangles are recorded beside the "before" figures and stay inside section 6's budget. Night views to be added with Phase 12.

### Phase 12: Campus clock and day/night
**Status: planned.** Today the sun is fixed at one afternoon position (`SUN` in `config.js`).

**Clock** (one module, no drawing; everything else reads it)
- **One real second = one campus minute**, so a campus day lasts 24 real minutes. Starting time (default 4:00 p.m., today's look) and multiplier (default 60) are settings in `config.js`.
- The clock is defined by an anchor (a campus time, the real moment it was set, the multiplier, and whether it is paused), and "now" is computed from that. Nothing accumulates frame by frame, so it cannot drift and a server can later hand every player the same anchor.
- **Paused** while a blocking screen is open (loading, intro menu, help, error) and while the browser tab is hidden; on return it continues from where it stopped, with no jump.
- **Separate from movement time:** walking, physics, and animation keep using real frame time. Changing the multiplier never changes how fast anyone walks.
- Offers: current campus time, day count, a 0-to-1 "how dark is it" value, and notices when the hour or the part of day changes (for lamps now, NPC schedules and multiplayer later; neither is built in this phase).
- **HUD clock:** small, in a corner, 12-hour campus time; readable by day and night.

**Day and night**
- Parts of the day blend smoothly: dawn, day, sunset, twilight, night. No visible steps.
- Driven by the same clock: sun direction (a realistic path for Los Angeles in early summer, the season already fixed in Phase 7), sun color and strength, sky colors, fog color and distance, fill light, exposure, shadow strength, and the "lamps on" signal for Phase 13.
- **Night stays atmospheric and navigable:** a cool moonlit fill so buildings, paths, and the character are always readable without lamps; never black.
- Shadows soften and fade as the sun nears the horizon rather than stretching and flickering.
- ✅ **Done when:** 60 unpaused real seconds advance campus time by one hour (within a second or two of campus time); time does not advance while help is open or the tab is hidden; walking speed measured over 10 m is the same at multiplier 60 and 600; and a full day watched at high speed shows no popping in sky, light, or shadows.

### Phase 13: Night fixtures (lamps)
**Status: blocked on the lamp-source decision.** Research is done: **`LAMP-RESEARCH.md`**. Nothing has been placed. Night lighting is not complete until a placement strategy has been approved by you and carried out.

**Verified facts** (details in the note): `lit=yes` marks 125 path and 33 road segments as illuminated routes, not pole positions; there is no saved lamp layer; OpenStreetMap has no lamp points here; USC's public layers have none; the City of Los Angeles lists 872 lights on the surrounding public streets and none inside the main campus; the aerial photo and LiDAR cannot locate poles; the Tutor plaza's seven posts are decorative and were spaced by estimate.

**Placement rules** (independent of how lamps are drawn)
- **Real locations only.** No random scattering, no evenly spaced poles along a route as a stand-in. An area without adequate evidence stays unresolved and unlit by lamps.
- Fixture families are kept apart: campus pedestrian lamps, municipal streetlights, bollard lights, building-mounted fixtures, athletic floodlights.
- **Every placed fixture keeps:** its source, the observation date where known, the placement method, and a confidence level. Stored as a data file, not in code.
- The accuracy decision (which sources, what error is acceptable) is made first and separately from the drawing technique.

**Drawing and lighting** (after the decision)
- One shared shape per fixture type, drawn by instancing.
- A visible glow at the lantern, and **real light on the ground, walls, and people nearby**. A glowing lantern that lights nothing does not count.
- Lamps fade on through dusk and off through dawn, from the Phase 12 clock.
- Economy: only a limited number of the nearest lamps are real lights at once; few or none cast shadows; distant lamps are shown by cheaper means (glow plus a soft pool of light on the ground) that match the near look.
- ✅ **Done when:** a placement strategy is approved and recorded; every lamp in the app traces to a source record; unresolved areas are listed; walking Trousdale at night shows pools of light on the paving under lamps that are really there; and frame rate at night meets section 6.

### Phase 14: Minimap and discovery titles
**Status: planned.**

**Minimap**
- Compact, in a corner: nearby building footprints, paths and roads, lawn and plaza outlines; the player's position and facing; a clear north mark.
- North-up by default; optional rotate-with-player mode.
- Zoom levels suited to walking and to cycling (wider); Phase 15 switches between them.
- Hide and expand controls (expanded = a larger map of the surroundings).
- Drawn from the saved map files with the app's own projection; **no outside map service.** Drawn once into an image and moved or redrawn only when the player has moved enough, so it costs little per frame.
- Readable at night (its own colors, not the scene's light).
- Built so destination markers, NPC route lines for debugging, and other players' markers can be added later.

**Discovery titles**
- On approaching a building or entering a recognizable area, a brief title appears on screen, for example "Doheny Memorial Library" with "DML · University Park Campus" beneath. Gentle fade in, short hold, fade out. Tasteful and small enough not to block the view.
- Names come from the building identities already stored (USC code and name), with a hand-edited table of overrides for better names, areas that are not buildings (McCarthy Quad, Hahn Plaza, Alumni Park, USC Village), and places to skip.
- **Triggers:** entrances (USC's building-entrance layer, now saved as `usc-entrances.geojson`), footprints with a margin, or hand-drawn discovery zones. Never the building's center point alone.
- **Close neighbours:** the zone the player is inside wins; otherwise the nearest entrance ahead of the player; landmarks outrank ordinary buildings; one title at a time.
- **No repeats:** a larger distance to leave a place than to enter it, and a cooldown before the same place can be announced again.
- Works the same on foot and by bike (a faster arrival must not skip or stack titles). Arriving from map view announces the place once the drop finishes.
- **None during the intro tour**, loading, or while help is open.
- Distinct from Phase 9's optional map labels.
- ✅ **Done when:** walking from Tommy Trojan to Doheny shows each place's title once, standing between two close buildings does not flicker between them, the intro shows none, the minimap matches the scene's layout and heading in both modes, and its cost per frame is measured.

### Phase 15: Equippable bicycle
**Status: planned.**
- A visible **Bike** toggle on screen, plus a key: **B** (unused today; current keys are W A S D, arrows, Shift, Space, Q, E, Tab, V, H, Esc). Suggested with it: **M** hide/show minimap, **N** north-up/rotate.
- **The character visibly rides:** seated posture, hands on the handlebars, feet on turning pedals, wheels turning with distance covered, handlebars and a slight lean following the steering. A speed boost alone does not count.
- **Equipment state** is a small reusable record on the character ("on foot" or "riding a bike"), which animation, movement, camera, and minimap read. No inventory system. NPCs and other players can use the same record later.
- Configurable: top speed, acceleration, braking, turning rate (starting values to tune: cruise about 6 m/s, hard pedalling about 11 m/s; running is 8 m/s today).
- Camera sits further back when riding; the minimap switches to its wider zoom.
- Collision uses a footprint the bike's length, and movement steps stay small enough at speed that nothing is passed through.
- **Mounting and dismounting are safe:** only where there is room for the bike's footprint; dismounting places the character beside the bike in free space.
- **Predictable limits:** no mounting on stairs or in mid-air; riding into stairs or a slope too steep stops the bike (initially stairs always require dismounting); narrow gaps block the bike though a walker fits; no jumping while riding. When mounting is not possible the control is dimmed and says why ("Not on stairs", "Not enough room").
- Simple arcade handling, not a physical bicycle simulation. Does not depend on NPC routing.
- ✅ **Done when:** the toggle and key mount and dismount, the rider looks right from the side and behind, a lap of Trousdale is faster by bike than on foot, the bike cannot enter a building or climb stairs, and movement checks cover mounting space, stairs, slopes, and speed.

### Phase 16a: Navigation foundation for future characters
**Status: implemented and tested; a sample of routes visually verified.** This is groundwork only. Normal play looks and behaves exactly as before: no students were added, nothing on the map changed, and none of this loads unless asked for.

**Pieces** (`src/nav/`; none of it draws, reads keys, or knows the time)
- **Network** (`network.js`, `tags.js`): junctions and connections made from `paths.geojson`, plus the 32 service roads the map tags as open to walkers (`foot=yes` or `designated`). Ordinary vehicle roads are never used. Ways are joined only where they share a map point exactly; paths that run side by side, merely cross, or cross on different levels stay apart. Each connection keeps its map way id and useful tags. Ways tagged private or customers-only are kept but marked restricted and not used by default.
- **Checked against the game** (`validate.js`, `walk-test.js`): every connection is walked in both directions by the game's own mover against the game's own walls, fountains, furniture, and walkable surfaces. Result per connection: usable, blocked (with what stopped the walker), unsupported (steps, bridges, tunnels, other levels the game has no surface for), or outside the map. Nothing is repaired to make it connect.
- **Destinations** (`destinations.js`): a building is kept apart from its doors. Each building has categories with their source (residential, academic, library, study, dining); each door ("access point") has a source, a status, and a confidence. Outdoor gathering places arrive at mapped path junctions on or inside their outline.
- **Doors** come from USC Facilities' surveyed entrance points (`usc-entrances.geojson`, 1,795 doors for 167 buildings, fetched by `npm run fetch-usc-gis`). A door is **verified** only when a short approach from just outside it to a usable path has been walked both ways (`approach.js`). It is **provisional** (shown for inspection, never routed to) when USC records it on another floor level or when it can only be reached across planting. It is **unresolved** when no walkable line to a path was found, and **excluded** when USC marks it emergency exit, exit only, staff only, storage, or utility. No door is invented and none is joined through a wall.
- **Routes** (`route.js`, `navigation.js`): shortest by distance, from an arrival point to an arrival point, never to a building's middle or nearest wall. Failures carry a reason: unknown destination, no door data, no verified door, door not verified, place unresolved, or disconnected (with what separates the two ends).
- **Corrections** (`overrides.js`): blocked connections, confirmed missing links, door corrections, curated categories, and the list of outdoor places, kept apart from the map data and each with its reason. Today it holds one curated category (Tutor Campus Center: dining) and six places; no links or blocks were needed.
- **Generated file:** `npm run nav` (`scripts/build-nav.mjs`) builds the game's real collision world without a browser and writes `public/data/nav.json`. Running it again gives the same file. Re-run it after changing buildings, landmarks, or map data; `npm run check` fails if the saved file is stale.

**Classrooms and dorm rooms.** No saved data has room numbers, floors, or indoor routes, and interiors are not modeled. So a future classroom belongs to its academic building and a future dorm room to its residential building, as a label only: `navigation.room('usc/THH', '101')`. A route to it ends at one of that building's verified doors and says the interior is not modeled. Going inside is a later feature and must not be an unexplained jump. Outdoor routing and indoor navigation are separate; only the first exists.

**Numbers today** (from `npm run nav`)
| | |
|---|---|
| Mapped network | 1,296 junctions, 71.7 km |
| Usable in the game | 52.1 km; 1,501 connections walkable, 28 blocked, 73 unsupported, 86 outside the map |
| Doors | 849 verified, 325 provisional, 389 unresolved, 232 excluded |
| Buildings with a verified door | 146 of 176 listed: 62 of 67 academic, 23 of 41 residential, all 3 libraries, both dining |
| Places | McCarthy Quad, Alumni Park, Hahn Plaza, Associates Park, Pardee Plaza, USC Village fountain plaza |

**Unresolved** (reported, not patched)
- **Steps:** the map has 46 flights of steps. The game has a stair surface for none of them (Doheny's modeled steps are not a mapped way; its doors are reached by their own walked approach). 41 are level ground in the game and 5 are blocked; all are left unusable until Phase 10 gives them surfaces or an override confirms one.
- **Other levels:** 27 bridge, tunnel, and raised or sunken connections have no surface in the game.
- **Blocked by the game's own shapes:** 28 connections, including three under Dauterive Hall's arcade, three around the Dick Wolf Drama Center, and one through a Tutor plaza table. Listed by `npm run nav -- --report`.
- **Buildings with a category but no verified door:** 23, among them College Residence Hall, Cardinal 'n' Gold, Regent, Terrace, and Helena Apartments, Hedco Neurosciences, and Stauffer Hall; ten have no surveyed doors at all (for example Hoover Street Residence).
- **Three buildings** (Bing Theatre, Hebrew Union College, King Stoops Hall) have verified doors on small pieces of network cut off from the main area; routes to them fail as "disconnected".
- **Categories** are only as good as the map tags and building names. "Academic" means a university building that is not a service building; whether it holds classrooms is not in the data. Dining is known for two buildings only.
- **Not handled:** open plazas are crossed only along mapped paths; trees are not obstacles (they are not in the game either); routes ignore crowds, bikes, and time of day.

**Development tools** (off by default, absent from normal play)
- Add **`?nav`** to the page address. An overlay shows junctions, connections colored by status, doors by status, place arrivals, and names with categories; a panel picks two destinations, shows the route or the reason there is none, and can send one blue test character along it with the game's ordinary movement ("Walk it" / "Run it"). From the console: `__nav.route(a, b)`, `__nav.walk(a, b)`.
- `npm run check-nav` runs the navigation checks and lists the routes it walked.

**Verification**
- *Tested* (`scripts/check-nav.mjs`, 59 checks, part of `npm run check`): junction rules, levels staying apart, access rules, blocked paths, door approaches, repeatable generation, failure reasons, classroom handling, and 9 real routes walked end to end in both directions: Birnkrant to Taper Hall, Taper Hall to Doheny, Doheny to McCarthy Quad, Elisabeth von KleinSmid Residence Hall (EVK) to Seeley G. Mudd, McCarthy Honors College to Taper Hall, Parkside Apartments to Leavey, Leavey to Alumni Park, Tutor Campus Center to Hahn Plaza, Waite Phillips Hall to Tutor Campus Center.
- *Visually verified in the browser with the test character:* Doheny to McCarthy Quad and back (ending on the terrace at the door, 1.8 m up), Birnkrant to Taper Hall and back, McCarthy Honors College to Taper Hall, Taper Hall to Doheny. The other routes and the remaining 840-odd doors were checked by the automated walk only, not watched.
- ✅ **Done when:** routes between a verified residential door, academic door, library door, and gathering place are found, walked by the game's mover in both directions, and every failure names its reason; with `?nav` absent the game is unchanged.

### Phase 16b: Student appearance catalog and generator
**Status: implemented and tested; a 20-student sample visually verified in the preview.** Appearance only. No students walk the campus yet, and normal play is unchanged: the player looks and moves exactly as before, and nothing here loads unless the preview is opened.

**The mannequin.** Generated students are the player's own figure (`src/character/`): the same skeleton, joints, and animation (idle, walk, run, jump, fall, land). Hair, clothes, shoes, and extras are recipes laid over that skeleton, so every combination animates the same way. The player's default look (cardinal hoodie, gold USC, jeans, white sneakers, charcoal backpack) is the catalog's original recipes and is unchanged.

**Files**
- `catalog.js`: the versioned catalog (`CATALOG_VERSION` 1), plain data with stable ids. Each entry names the recipe it uses, how common it is, and what it cannot be combined with.
- `appearance.js`: makes, checks, saves, and reads student records. No drawing.
- `recipes-hair.js`, `recipes-clothes.js`, `recipes-extras.js`: the shapes. `parts.js`: shared helpers and everything shared between characters. `model.js`: assembles one figure. `student.js`: record in, character out.

**A student record** is plain data, separate from the catalog and from anything about schedules, routes, or identity:
`{ schema: 1, catalog: 1, id: "student-<seed>", seed, options: { presentation, height, build, skin, hairColor, hairstyle, top, topColors, bottom, bottomColors, shoes, shoeColors, backpack, backpackColors, accessory } }`
- `generateAppearance(seed, overrides)` makes one; the same seed always gives the same record. Each choice is drawn from the seed and that choice's own name, so a student never depends on how many others were made or in what order. `generateGroup(seed, n)` makes a group; student 7 is the same whether 8 or 80 are made.
- Overrides fix chosen options (`{ top: 'hoodie', topColors: 'usc-cardinal' }`); the rest stay seeded. Choices that cannot go together are refused with the reason.
- `exportAppearance` / `importAppearance` save and load. `createStudent(record)` rebuilds the same student. A saved record naming an option that no longer exists falls back to that slot's first catalog entry and reports it; `{ strict: true }` refuses instead.

**What is in the catalog**
| | Options |
|---|---|
| Skin tones | 8, light to deep |
| Hair colors | 9: black, soft black, dark brown, brown, light brown, auburn, dark blonde, blonde, gray |
| Hairstyles | 8: short swept, buzz, short curly, full curls, medium wavy, long straight, ponytail, top bun |
| Tops | 5: USC hoodie, crewneck sweatshirt, T-shirt, light jacket open over a shirt, quilted vest over long sleeves |
| Top colors | 20 sets: 5 USC merchandise (cardinal, gold, white, black, gray, each with contrasting USC lettering), 9 plain, 6 two-color sets for the jacket and vest |
| Bottoms | 4: jeans, trousers, shorts with socks, joggers; 12 colors |
| Shoes | 4: sneaker, high-top, slip-on, ankle boot; 7 colors |
| Backpacks | none, classic, slim; 6 colors |
| Accessories | none, glasses, baseball cap (cardinal or black), headphones round the neck |
| Height | 5 steps, 1.61 to 1.89 m |
| Build | slim, average, broad |
| Presentation | masculine, feminine, androgynous |

- **Presentation changes only shoulder and hip width.** It never chooses skin tone, hair, clothes, colors, or accessories, and it says nothing about a student's identity; a check confirms every presentation gets every hairstyle and top.
- **Outfits are chosen from curated color sets**, never random colors. Lettering appears only on merchandise colors on tops that carry it (hoodie, crewneck, T-shirt); about two students in five wear USC merchandise. Top and bottom are not the same color family (black and gray excepted).
- **Rules that prevent bad fits:** no cap over full curls, a bun, or the wavy bob; no headphones with a hood or the vest's high collar; no boots with shorts; boots take leather colors only.

**Fit and size**
- Height is the whole figure scaled uniformly, so joints stay in proportion and feet stay on the ground; the animation is told distances in the figure's own measure so taller and shorter students do not slide. Build widens torso and limbs; presentation moves the shoulders and hips slightly. Joint heights are identical for everyone.
- **Movement and collision are not changed and are the same for everyone:** radius 0.3 m, height 1.75 m (`PLAYER`). A 1.89 m student is a slightly taller picture on the common body. Future NPC code should use the common size for movement and may need the visual height only for head clearance and camera framing.
- Under a cap, hair on top of the head is left out so nothing pokes through.

**Cost** (measured in the preview and by the check)
- One student: 13 to 15 meshes (one per moving part, plus lettering), so about 14 draw calls, doubled when shadows are drawn; 5,400 to 9,500 triangles.
- Shared by all characters: one body material, one lettering image per lettering color (two in use), and one copy of each distinct part shape. Twenty students used 179 part shapes; 120 used 915, so sharing helps most for shoes, limbs, and popular outfits and less for heads.
- Twenty students with shadows: 535 draw calls, 299,000 triangles. That is fine for a preview and too much for a crowd inside the 200-draw-call budget: a crowd will need merged or instanced bodies and simpler distant figures. Not built.

**Preview (development only):** open the page with **`?students`** (optionally `&seed=anything`). It replaces the campus with a plain room, uses its own camera and drawing surface, and never starts the game, so it cannot conflict with play or with `?nav`. It shows 20 students from one seed; drag to turn, scroll to zoom, click a student to inspect it alone with its record; Front / Side / Rear views; Idle / Walk / Run in place; Regenerate or New seed; Export selected or all; paste a record and "Load record from box" to recreate a student. From the console: `__students.regenerate(seed)`, `.select(i)`, `.make(i, seed, overrides)`, `.export()`.

**Verification**
- *Tested* (`scripts/check-appearance.mjs`, 80 checks, part of `npm run check`): catalog references and compatibility, lettering contrast, repeatable generation, independence from creation order, overrides and refusals, saving and loading, unknown saved options, variety across a fixed sample of 20 and a survey of 400, and for 120 built students: full joint set, common joint heights, shoes on the ground, hair on the head.
- *Visually verified* in the preview: the 20 students of seed `usc-2026` from front and rear, all 8 hairstyles from three sides, glasses, caps, and headphones, walking and running in place, and a save-and-reload that recreated the same student. Pictures: `reference/screenshots/students/` (not published).
- *Not verified:* every one of the many possible combinations; jumping and landing on generated students (the animation is shared, but it was not watched); long hair against a backpack and the ponytail are stylized and can touch the collar or pack when the head turns.
- ✅ **Done when:** a seed or a saved record rebuilds the same student, the catalog checks pass, and the preview shows 20 visibly different, well-fitting students animating on the common skeleton, with normal play unchanged.

### Phase 16c: Visible students
**Status: implemented and tested** for a first small group. Eight generated students walk between verified places and building doors around Hahn Plaza and Trousdale Parkway in normal exploration. This is a demonstration of the pieces working together, not a campus population.

**What is there**
- **Who:** 8 students by default (`NPC.count` in `src/config.js`), named `student-01` to `student-08`. Each has an appearance record from Phase 16b, made from the seed `trojans-2026/look/N`; the record and the built figure are kept for as long as the student exists, through every trip and while hidden. The same seed always gives the same students, and fewer students are the first few of the same list.
- **Where:** the 28 destinations within 190 m of Hahn Plaza that the walking network joins to each other: 3 outdoor places (Hahn Plaza, Alumni Park, Associates Park) and 25 buildings with at least one verified door (among them Bovard, Tutor Campus Center, Student Union, Bookstore, Doheny Library, Taper Hall, Annenberg, Leventhal). Every pair of them has a route; a check confirms it.
- **What they do:** stand a moment, choose somewhere else, walk there, wait 6 to 24 seconds, choose again. A trip is between 45 and 420 m. They walk at their own pace, 1.45 to 1.95 m/s (the player walks at 3), turn smoothly, and animate from the ground actually covered.
- **At a building** a student stops outside, at the door-front the survey verified (or a waiting spot just short of it), waits, and leaves. Nobody goes inside or vanishes: interiors are not modeled.
- **They are only there while exploring.** They are placed behind the menu, at least 12 m from the starting spot and 6 m from each other, and first appear behind the fade into exploration. If the walking network arrives late, nobody is placed where the visitor is looking from within 80 m.

**How it is built** (`src/npc/`; each part has one job)

| File | Job |
|---|---|
| `population.js` | Makes the students, places them, runs them each frame, hands out route searches one at a time, removes them |
| `agent.js` | One student's decisions: idle, choosing, walking, waiting, blocked, resting |
| `follower.js` | Walks a route with the game's mover (`player/mover.js`), so walls, steps, and ramps behave as for the player |
| `spacing.js` | Personal space: slow down, give way, or step aside |
| `destinations.js` | The pool of places and doors, route checks, and waiting spots |
| `random.js` | Repeatable random numbers from a text seed |

- The figure and its animation come from `character/student.js`, unchanged. None of the files above reads the keyboard, the pointer, the camera, or the page; a check confirms it. The game passes in only two plain positions: the player's (for personal space) and the viewpoint's (for drawing cost).
- **Randomness is kept apart:** looks use `seed/look/N`, pace and pauses `seed/behavior/N`, destination choices `seed/trips/student-NN`, starting places `seed/places`. Changing behavior settings never changes anyone's look.
- **Routes** always come from the navigation service and are checked before use: only verified doors and verified places, public ways, no steps or levels the game does not support. A destination is skipped if it is where the student already is, the trip is too short or too long, or all its waiting spots are taken. Up to three candidates are tried per request, and the whole population makes at most one request every 0.25 s.
- **Following a route:** progress is measured in meters along the line rather than by touching each point. The body aims at a spot 0.9 m ahead on the line, eases down over the last stretch, and stops within 0.12 m of its stopping point, so it cannot overshoot or circle a point.
- **Waiting spots:** each arrival point has 4: the point itself, then 1, 2, and 3 m back along the route the student walked in on, which the network has already walk-tested. No untested spot beside a door is used. A student holds the spot they left until they arrive somewhere else, so there is always somewhere to turn back to.

**When something is in the way**
1. No progress for 4 seconds: the student stops and records why ("waiting for student-03, who is in the way", or "no progress at (x, z): something solid is in the way").
2. After 2 to 4 seconds they carry on once.
3. On a second failure they walk back the way they came, to where the trip began, and that destination is avoided for the next choices.
4. If that fails too, one more try; then they stand still for 30 seconds before starting over.
- If no destination can be routed, the student stays put, reports "no route (reason)", and asks again after 5 to 9 seconds, then less and less often (up to four times as long).
- A student is never moved except by walking: no teleporting, no switching collision off. Checks confirm no student ever moves faster than their own pace in one frame.
- Each student's state and latest reason can be read with `__debug.students.info()` (address `?debug`).

**Personal space** (simple on purpose; not a crowd simulation)
- Meeting someone coming the other way, or someone standing on the line: step aside by the smallest amount that leaves 0.9 m between body centers, up to 1.1 m off the line, keeping right by preference and keeping to the side once chosen.
- A sidestep is only taken where the game's collision says the ground is open and level here and for the next 2 m: never into a wall, a fountain, a planter, or over an edge.
- Following someone going the same way: hang back. Paths about to cross: one of the two slows to let the other go first. Between two students it is always the same one who gives way, so two never both freeze. Students always give way to the player.
- No room to step aside: the one who gives way waits; the other passes slowly. With the player in a gap too narrow to pass, the student waits short of them, then turns back.

**Changes to existing systems** (small, and documented here)
- `nav/route.js` accepts `{ node: 'j592' }` as a starting point, so a route can begin at the exact junction or door-front where an earlier route ended. Nothing else in navigation changed, and no map, building, or collision data was changed.
- `character/animator.js` takes the pace at which a character strides fully (`setWalkSpeed`), because students walk more slowly than the player and would otherwise shuffle. The player's animation is unchanged. No wardrobe or appearance change was needed.
- Normal play now downloads `nav.json` (2.1 MB, about 270 KB compressed) after the campus has loaded.

**Settings and switches**
- `NPC` in `src/config.js`: count, seed, area, trip lengths, pace, pauses, waiting spots, personal space, patience and recovery times, shadow and drawing distances.
- `src/campus-students.js` connects them to the game (when to place, show, and update them).
- **`?npc=0`** in the page address turns the students off; **`?npc=5`** sets how many (0 to 12).
- They hold still while help is open, like everything else, and carry on from the same place afterward. A frame never advances more than 0.05 s, so returning from a hidden tab causes no jump.
- If the walking network cannot be loaded, the campus is explored as before without students and the browser console says so.
- `?nav` and `?students` work as before. The `?nav` test character (blue top) is separate from the students.

**Cost** (MacBook Pro M5, Chrome 158 headless, 1280 by 800, frame rate uncapped; one machine only)

| | No students | 5 | 10 |
|---|---|---|---|
| Standing in Hahn Plaza, ordinary play: average frame | 4.8 ms | 4.9 ms | 4.8 ms |
| ... slowest 1% of frames | 6.4 ms | 8.8 ms | 6.1 ms |
| ... draw calls / triangles | 201 / 3.05 M | 227 / 3.06 M | 254 / 3.08 M |
| All students gathered in front of the camera (staged for measuring): average frame | 4.9 ms | 5.3 ms | 4.9 ms |
| ... draw calls / triangles | 201 / 3.05 M | 513 / 3.22 M | 625 / 3.28 M |
| Map view from 150 m: average frame / draw calls | 4.8 ms / 173 | 4.9 ms / 238 | 4.8 ms / 306 |

- Frame time did not measurably change on this machine. The differences between columns are within run-to-run noise, and no slow frames could be tied to students setting off or arriving (the slowest single frames, 11 to 28 ms, also occur with no students).
- **Draw calls are the real cost.** A student is 13 to 15 draw calls, and about 50 with a shadow, because the shadow is drawn once for each of three shadow ranges. At first all ten students cast shadows wherever they were: 677 draw calls in ordinary play. Now only students within 45 m of the viewpoint cast shadows, and none is drawn beyond 320 m: 254. The player's own shadow and drawing are untouched.
- Deciding and steering for ten students takes about 0.02 ms a frame. Figures are built once and never rebuilt.
- The gathered case shows what a crowd would cost: 625 draw calls against a budget of 200. **This does not show readiness for larger numbers.** More students need merged or instanced bodies and simpler distant figures first (see Phase 16b, Cost).
- The default is 8, the middle of the range asked for; ten measured the same here, but slower computers were not tested.

**Verification**
- *Tested* (`scripts/check-npc.mjs`, 65 checks, part of `npm run check`; `npm run check-npc` adds a summary). On small made-up maps: the order of states, arrival within 0.15 m, no drift while waiting, pause lengths, no trip to the present place, smooth turning at a right-angle corner, standing still with a reason when no route exists and asking less often, a wall across the path (stop, carry on, turn back on foot to the start, avoid that place, never cross the wall), being shut in (rest instead of pushing), pausing and resuming, two students head-on, a player in the open and in a gap too narrow to pass, waiting-spot limits, stable and repeatable appearances, and removal that frees nothing shared with other characters. On the real campus, ten generated students for twenty simulated minutes: 85 trips begun and 76 completed, each student at least 3; every arrival at a verified door of the right building or a mapped arrival point of the right place; nobody inside a building, below the ground, or on a roof (heights walked: 0 to 1.8 m, the Doheny Library steps); nobody faster than their pace; pairs closer than 0.5 m in 25 of 36,001 frames; 1 blockage, recovered.
- *Observed in the browser* (headless Chrome, the real game): 8 students for about three minutes, 6 arrivals and 6 second departures, none inside a building in 12,976 position samples, closest pair 0.74 m; walking gait and feet on the ground from the side; a shadow on open ground; three students each walking round the player standing on their route (closest 0.86 m) and carrying on; one waiting outside the Bookstore; students frozen while help was open and resuming without a jump; students keeping their own pace while the player sprinted and the view swung; `?npc=0`, `?npc=5`, `?npc=10`, `?nav` with its test character, `?students`, and a blocked `nav.json` (campus explorable, warning shown). Pictures: `reference/screenshots/students-walking/` (not published).
- *Not observed in the browser:* two students passing each other, crossing paths, sharing a destination, and a blocked student turning back. These are covered by the checks only. Returning from a hidden browser tab was not tried; it relies on the frame cap.

**Limitations**
- **Bodies do not physically block each other.** Students steer round people; where there is no room, one waits and the other passes through the same space briefly. The player can walk through a student.
- Everyone follows the middle of the mapped path, so students on the same route walk the same line, one behind another. No walking side by side, no groups.
- Waiting students stand in a line back from the door, facing the way they came. They do not turn to face anything, sit, talk, or use the benches and tables.
- A student who cannot pass and cannot turn back stands for 30 seconds at a time until the way clears.
- Some routes cross the Tutor Campus Center seating; students slide round the tables rather than choosing a clear line.
- Doors reached only by steps the game has no stair surface for are never chosen (a Phase 16a limit).
- No schedules: destinations are picked at random from the pool, whatever the building is for.
- Not shown during the intro tour. Not drawn from more than 320 m away.
- Measured on one computer only.

**Next bounded step:** a cheaper way to draw a student (one merged body per figure, or instanced parts), measured against the same three views, before raising the count or widening the area. After that: Phase 17 routines.
- ✅ **Done when:** about ten students walk sensible routes between named buildings without passing through walls, with frame rate inside budget. Met for 8 to 10 students on the test machine; the draw-call budget is exceeded only when most of them are close to the camera.

### Phase 17: NPC routines on the clock
**Status: planned.** Schedules (class times, meals, evenings) driven by the Phase 12 clock; population by time of day.
- ✅ **Done when:** the same campus hour always produces the same kind of activity, and pausing the clock pauses routines.

### Phase 18: Multiplayer
**Status: planned.** Other players shown with the same character, movement, and equipment state; one shared clock anchor; markers on the minimap. Design only until Phases 12 to 15 are done.

### Stretch list
- Hover/click a building to see its name (building identities are already stored from Phase 2)
- Street name labels
- Footstep sounds
- A menu for changing the character's look (the Phase 16b catalog could supply its options)
- Try AI image-to-3D tools (e.g. Meshy, Tripo) for other statues
- Swap the code-built character for an animated model file
- Clip the map to a polygon that follows the real streets instead of a rectangle
- Moved into the roadmap: minimap (Phase 14), day/night (Phase 12)

## 5. Visual style guide

- **Overall feel:** warm, sunny, slightly stylized. Clean, not photorealistic.
- **Palette:**
  - Brick walls `#B5563C`, stone trim `#E8DCC4`, roofs `#8C4A32`
  - Grass `#62994E` (deepened in Phase 11; was `#7FAF5F`), asphalt `#4A4A4E`, paths/plazas `#D8CFC0`
  - Sky `#BFD9F2`, water `#5FA8D3`
  - Accent (signage, UI): cardinal `#990000` and gold `#FFCC00`
- **Lighting:** the default look is sun from the southwest around 4 p.m. for long, warm shadows. Once the campus clock exists (Phase 12) this is the starting time, and the rest of the day and night keep the same warm, slightly stylized feel.
- **UI:** minimal. Landmark buttons along the bottom, mode toggle in a corner, attribution in a corner; planned additions are a small clock, a minimap with a north mark, a Bike toggle, and brief discovery titles.

## 6. Landmarks and performance

**Landmarks** (priority order):

1. Doheny Memorial Library
2. Bovard Auditorium (with its tower)
3. Tommy Trojan statue
4. Los Angeles Memorial Coliseum (bowl and peristyle arches; OSM gives only an outline, so this must be built in code)
5. Mudd Hall (with its tower)
6. USC Village (central plaza and Hecuba statue)
7. Leavey Library
8. Ronald Tutor Campus Center
9. Alumni Park fountain

**Outside 3D models:**

| Landmark | Source | License | Required credit |
|---|---|---|---|
| Statues (six) | Supplied file `source-assets/usc-models.glb`; made game-ready by `npm run statues` | Not stated by the supplier | None shown; provenance is recorded as unknown in `LANDMARKS.md` |

The original has about 1 million triangles, far too heavy. Download it as glTF/GLB, then shrink it before putting it in `public/models/`:

```
npx @gltf-transform/cli optimize tommy.glb public/models/tommy-trojan.glb --simplify-ratio 0.04 --texture-size 1024
```

**Every outside model must be under 2 MB after compression** and use the GLB format.

**Performance budget:**
- 60 fps on a normal laptop, **in walk mode at street level** as well as map view
- Under 200 draw calls (merge buildings by material, instance trees)
- Total download under 10 MB
- Initial load under 5 seconds on decent Wi-Fi
- The same targets apply at night with lamps lit (Phase 13) and with the fuller grass (Phase 11)

## 7. How to work with your AI coding tool

- Start each session with: *"Read SPEC.md. We are on Phase X. Only do Phase X."*
- I'm new to JavaScript and Three.js, so ask the AI to **tell me exactly what commands to run and what I should see** in the browser at the end.
- Ask for one phase at a time, and check its acceptance criteria yourself in the browser.
- When something looks wrong, describe what you see and paste a screenshot plus any red errors from the browser console (open with **Cmd+Option+J** in Chrome on Mac, **Ctrl+Shift+J** on Windows).
- Commit to Git every time something works, so you can always go back.
- If the AI wants to add something not in the spec, say no and add it to the Stretch list instead.

## Open questions to decide later

- Day/night: decided yes (Phase 12).
- **Which lamp placement strategy to approve** (Phase 13; options in `LAMP-RESEARCH.md`).
- Whether to ask USC Facilities for lighting records, and whether you can walk campus to map lamps.
- Bike, minimap, and rotate keys (B, M, N suggested).
- Is the long-term plan gameplay, or exploration with other people present?
- Should Exposition Park beyond the Coliseum (museums, rose garden) be included?
