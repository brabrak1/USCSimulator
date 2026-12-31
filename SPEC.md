# USC Simulator: Campus Build Spec

## 1. Overview

**Goal:** A browser-based 3D model of USC's University Park campus that is recognizably USC and that you can **walk around at street level**, as well as view from above.

**In scope, built:** buildings, ground (roads, paths, grass, plazas), trees, lighting, detailed landmarks, a map for choosing where to begin and a drone for flying over campus (Phase 17d; they replaced the overhead map view), **walking with collision** (third-person, with a first-person option), jumping and some stairs, and deployment. Area covers main campus, **USC Village**, and **the Coliseum**.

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
    ├── landmarks/row-house*.js, moon.js  # the West 28th Street houses and The Moon apartments
    ├── coliseum-ground.js   # the ground round the Coliseum's sunken bowl (depth only)
    ├── canopies.js          # open-sided roofs (OSM building=roof): a slab on posts, open underneath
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
    ├── lighting.js          # sun, shadows, sky, fog; applies the light of the moment
    ├── clouds.js            # slow low-poly clouds, shaded by the light of the moment
    ├── clock.js             # the campus clock (Phase 12): shared, no drawing
    ├── daylight.js          # what the light is like at a campus time (pure arithmetic)
    ├── lighting-looks.js    # the lighting looks a player can choose (pure arithmetic); lighting-choice.js remembers the choice
    ├── light-effects.js     # rays and bloom for the richer looks
    ├── day-night.js         # keeps lighting, tree shadows, and the on-screen clock in step with the clock
    ├── surroundings.js      # connects the minimap and place names to the game (Phase 14)
    ├── discovery.js         # when a place's name is announced (rules only); discovery-places.js lists the places
    ├── minimap-features.js  # what the corner map draws, from the saved map files
    ├── character/          # the 3D student: model.js, animator.js, character.js; catalog.js and appearance.js (student looks, Phase 16b); recipes-*.js (hair, clothes, extras); dev/ holds the ?students preview
    ├── nav/                 # walking network, doors, and routes for campus characters (Phase 16a); dev/ holds the ?nav overlay
    ├── campus-students.js   # starts the campus students once the campus and walking network are ready
    ├── npc/                 # the campus students (Phase 16c): population.js, agent.js (what one student decides), choices.js (tastes and memory), destinations.js (where they may go), waiting.js (waiting spots), follower.js (walking a route), spacing.js (personal space), random.js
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
    │   ├── walk-controls.js # third-/first-person walking
    │   ├── input.js # keyboard as named actions (forward, sprint, jump...)
    │   ├── follow-camera.js # keeps the camera on a character
    │   ├── collision.js     # height-aware collision: prisms with a bottom and top (Phase 8l)
    └── ui/
        ├── hud.js           # mode button, campus clock, attribution, help overlay
        ├── start-map.js     # the starting map: "Where would you like to begin?" (Phase 17d)
        ├── drone-hud.js, scooter-hud.js   # the drone's and the scooter's panels (Phases 17d, 17c)
        ├── minimap.js       # the corner map (Phase 14)
        └── place-title.js   # the name of a place just reached (Phase 14)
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
*Phase 17d replaced map view: exploring now begins on a 2D starting map, and Tab turns the player into a drone instead of the overhead camera. The description below is kept as built at the time.*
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
- **Collision:** the ground is flat, so walls are tested in 2D (heights for stairs and terraces were added in Phase 8h; since Phase 8l every collision shape has a bottom and a top, see there). The character is a circle (radius 0.3 m) tested against building outline segments. On contact, slide along the wall instead of stopping dead. Use a simple grid so only nearby buildings are checked.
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
- **Hand-built landmarks** keep their photo-based dimensions. The survey's numbers for them (for example Heritage Hall roof 11.1 m against the model's 9.3 m above its floor, USC Village main roofs about 19.4 m against 21.3 m) are recorded in `LANDMARKS.md` as evidence to weigh, not applied.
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
- **Camera tour** (`src/tour.js`, shots in `src/tour-shots.js`): eleven slow moves with a short fade between places. Tree detail is chosen once per shot. With "reduce motion" set, one still view is shown.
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
- **What can be stood on** is listed explicitly (`walk-surfaces.js`); a landmark hands over its platforms and stairs as `walk` in what its builder returns. Nothing else supports a character. Walls still block at every height, so low walls and planters cannot be jumped onto. *(Superseded by Phase 8l: collision now has heights, and the tops of low solids can be landed on.)*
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
| 9 | Optional map labels, polish | none | Partial (loading screen only). Landmark fast-travel buttons were dropped at your request |
| 10 | Important stairs and raised areas walkable | 8h movement | **Implemented and tested** for the stairs the game draws (Tutor, Dauterive, Alumni House, Doheny) |
| 11 | Grass overhaul | none | **Implemented** |
| 12 | Campus clock and day/night | none | **Implemented and tested**; lamps are Phase 13 |
| 13 | Night fixtures (lamps) | 12, and an approved lamp-source decision | **Blocked on your decision**; research done (`LAMP-RESEARCH.md`) |
| 14 | Minimap and discovery titles | none (night readability needs 12) | **Implemented and tested** |
| 15 | Equippable bicycle | 8h movement; 14 for minimap zoom | Planned |
| 16a | Navigation foundation (network, doors, routes) | 8h movement | **Implemented and tested** |
| 16b | Student appearance catalog and generator | 8h character | **Implemented and tested** |
| 16c | Visible students walking routes | 16a, 16b | **Implemented and tested**: 40 students across the campus and the Village |
| 17 | NPC routines driven by the clock | 12, 16c | **Implemented and tested**: 150 students with daily schedules, seats, and contact |
| 17b | Larger population drawn by distance; asking a student where they are going | 17 | **Implemented, tested, and measured**: 400 students by default (600 as a stress setting), distance bands, E to ask |
| 18 | Multiplayer | 12 (shared clock), 15 (equipment state) | Built, verified locally; not deployed |

Still open from earlier phases and kept on the list: the Coliseum, Mudd Hall, and the remaining landmark gaps (Phase 8 and section 6), sloping terrain (Phase 8b), the Tutor plaza lamp posts (to be re-placed under Phase 13's rule), and the open points listed per landmark in `LANDMARKS.md`.

### Phase 8k: The Coliseum, the track stadium, and Rawlinson Stadium
**Status: implemented; checked in the browser from above, the streets, the peristyle, and across the bowl, by day, at sunset, and at night.** Details, measurements, and approximations in `LANDMARKS.md`.
- **The Los Angeles Memorial Coliseum** (`src/landmarks/coliseum*.js`, `src/coliseum-ground.js`): the seating bowl built from the 2023-24 LiDAR (`survey/export_coliseum.py` writes `coliseum-shape.js`) with the field at its measured 12.55 m below the street, the outer wall, the Scholarship Tower, the peristyle with its 15 arches, gateway and cauldron, end blocks, video boards and light towers, dimensions from the venue's technical guide. An invisible surface under the street with a hole for the bowl hides the sunken bowl from outside except through its opening. Walkable: the peristyle deck, through the arches, to a railing over the seats; the bowl is not. *(Superseded by Phase 8l: 28 tunnels, the field tunnel, and the deck's aisle gaps lead into the bowl and down to the field.)*
- **Allyson Felix Field**: the oval re-measured from the 2024 aerial (middle, curve radius, straights), the grandstand to its measured height with its lettered front wall, SC tower and light poles, the steeplechase water jump; the **Colich Track & Field Center** built from its photographs at its measured 12.8 m.
- **Rawlinson Stadium** (opened August 2025): grandstand, press box with winged roof, LED ribbon, the east building with its roof deck, video board, entrance arch, soccer field, all from post-opening photographs on USC's footprint; the pre-construction survey was used only for the surroundings.
- Navigation regenerated; no surveyed door lost its route.

### Phase 8j: West 28th Street houses and The Moon
**Status: implemented; each house checked in the browser against its photographs and street views.** Details, sources and approximations in `LANDMARKS.md`.
- The 17 houses on both sides of West 28th Street inside the map, and The Moon apartments (738 W 27th St), are hand-built (`src/landmarks/row-house.js`, `row-house-parts.js`, `row-houses.js`, `moon.js`). Shapes and heights come from the footprints and the 2023-24 LiDAR (`survey/export_row_houses.py` writes `row-house-blocks.js`); each house's porch, columns, balconies, windows, materials, roof, fence and lettering come from its photographs and the supplied Street View reference pack.
- Occupants were checked against the county assessor and the chapters' council pages before any letters were drawn; three houses whose occupants could not be confirmed carry no letters, and their arrival titles give the address.
- Map boundaries unchanged. Collision follows the visible structures; navigation regenerated (no door changed). `scripts/check-exteriors.mjs` covers every house.

### Phase 9: Camera and polish
**Status: partial.** Implemented: loading screen and intro (Phase 8c). Not built: optional map labels.
- **Landmark fast travel is no longer wanted and has been removed from the requirements** (the buttons that flew the camera to a landmark or moved the walker in front of it). `fly-to.js` was never written and will not be.
- **North indicator:** provided by the minimap (Phase 14).
- **Optional map labels** ("CODE · Name", e.g. "THH · Taper Hall", from the USC Facilities data): a switchable layer for **map view** only, off by default. Labels are a reference layer; **discovery titles (Phase 14) are a different thing**: brief, screen-space, and shown on arrival. The two would share one name table (`discovery-places.js`). Not requested at present.
- ✅ **Done when:** a first-time visitor can tour the campus on foot and from above without instructions

### Phase 8i: Exterior pass on three buildings; two corrections
**Status: implemented; each checked in the browser against the reference photographs.** Details and sources in `LANDMARKS.md`.
- **Wallis Annenberg Hall (ANN), the Annenberg School for Communication (ASC), and Michelson Hall (MCB)** are hand-built landmarks now (`src/landmarks/annenberg-hall.js`, `annenberg-school.js`, `michelson.js`). Heights, placement, and footprints were unchanged then (Annenberg Hall was corrected in December 2026, see `LANDMARKS.md`); collision is unchanged except for the piers of Michelson Hall's entrance screen, which block walking (the arches are open; the navigation data was regenerated and did not change).
- **The Village's Cowlings and Ilium block** was drawn two floors taller than its neighbors because USC's "7 floors" counts the two garage floors under it. It is now the same 21.3 m as the other Village blocks. Pictures before and after: `reference/screenshots/village-fix/`.
- **The giant gray mass beside the Village plaza** (found afterward; that first correction did not reach it) was two things. (1) An open-sided roof over the approach to the Village's underground garage, mapped in OpenStreetMap as `building=roof` with no height, which the game drew as a solid 10 m concrete block. It is now a canopy on posts at its LiDAR-measured 6.9 m (`src/canopies.js`, `heights.json`), open underneath; every other `building=roof` on campus (bus shelters, covered walks) is drawn the same way, 3.5 m when no height is known. (2) The garage's stair and lift kiosk, a 49 m² piece of Cowlings and Ilium's footprint, which the Village courtyard export turned into a five-story brick tower because it was too small to count as a courtyard deck. The LiDAR shows it about 7 m high, under the canopy; it is now one story (`survey/export_village.py` leaves small low pieces out of the upper floors). Nothing else in the Village moved. Collision changed (the canopy is walkable underneath); the navigation data was regenerated: the two garage kiosk doors (CRC 2468, 2469) and three Alumni House doors are now reached, nothing was lost.
- **Parking structures** recorded by USC as such (the Jefferson Boulevard Structure beside the Lyon Center among them) were drawn as brick office blocks with windows, because the check for a parking structure only read the OpenStreetMap tags that replace USC's. They are plain concrete now. The Jefferson Boulevard Structure's footprint (79 by 94 m) is the same in USC's and OpenStreetMap's data and was left as it is.
- **Construction repairs to ASC, ANN, and MCB** (holes, loose pieces, walls that vanished from some angles; details in `LANDMARKS.md`). The main causes: walls built round an outline judged "outside" from the outline's center, so walls on the inner side of an L or a notch faced inward and disappeared (`kit.js` now uses the outline's direction, which fixes this for every landmark); ASC's glass bands were set back with nothing joining them to the wall, leaving slits and open corners; the wall direction used for string courses and gables on ANN and MCB was reversed, so those were drawn inside the walls; ANN's parapet had no inner face and its corner pyramid no underside; MCB's eave had no underside and its arched screen stood alone in front of an open court. MCB's arcade piers now block walking where they are drawn (they were on the wrong side of the screen).
- **Tested:** `scripts/check-exteriors.mjs` (41 checks, part of `npm run check`): rays from all round each of the three buildings, at walking height and above, seeing only what the screen shows, must meet the building within a recess's depth (a deliberately removed wall makes it fail); canopies block walking only at their posts; the Village kiosk has no upper floors; MCB's piers block where drawn and the arches are open; walls round an L-shaped outline face out either way round.
- *Not verified:* the sides of ANN and ASC that no photograph shows; MCB's west service side; where the Village canopy's posts really stand.

### Phase 8l: Height-aware collision, open passages, and the Coliseum's entrances
**Status: implemented; checked with the real mover (`scripts/check-collision.mjs`, 391 checks, part of `npm run check`) and in the browser in first and third person.** Building details, the Coliseum entrance inventory and sources are in `LANDMARKS.md` ("Collision follows the drawing", and the Coliseum's "Entrances" section).

**How collision works now** (`src/controls/collision.js`)
- Every collision shape is a vertical prism: an outline on the ground plan between a bottom `y0` and a top `y1`. A landmark tags each ring with `solid(ring, y0, y1)` (`landmarks/kit-solids.js`); defaults are `-Infinity` (down through sunken ground) and the building's height. Plain buildings keep their footprints, full height.
- A body is a circle (radius 0.3 m) from its feet to its head (1.75 m). A prism stops it only if their height ranges overlap: a lintel over an arch is walked under, a low wall stops a person standing beside it, and the same wall is passed once the feet are above its top. This holds while walking, jumping, falling, and on raised surfaces.
- The tops of solids can be stood on (the body's middle within 0.15 m of the edge): jump onto a 0.42 m seating tier, land on a rail top, walk off it. The undersides of solids are ceilings: a jump under a lintel, a carport or a tunnel roof bumps its head.
- **Unchanged:** player size, the 1.05 m jump, 0.4 m step, 0.45 m step down, gravity, landing. No vaulting, climbing, or automatic stepping onto anything taller than a step. Map boundaries are unchanged.
- **One fix to the jump itself:** the fall was integrated in a way that peaked about 6 cm short of the configured 1.05 m at 60 frames a second (less at lower frame rates). It is now exact for constant gravity, so a jump peaks at 1.05 m at any frame rate. The configured height was not raised.
- **Sprinting:** movement is still cut into steps of at most 0.15 m, horizontally and vertically, so a 12 cm rail or a 12 cm tunnel wall cannot be skipped at a sprint or on a slow frame (checked at 60 and 15 frames a second).
- **What a jump clears:** about 1.0 m above the feet. Rails of 1.0-1.03 m (the Tutor arcade's, the Dauterive deck's) can be jumped from a run with good timing; the Coliseum deck railing (1.06 m), the Rawlinson fence (2 m) and the Doheny terrace wall from the street (2.75 m) cannot.
- **Levels over one another** (`player/walk-surfaces.js`): a surface can be a function `levels(x, z)` returning several `{ top, bottom }` floors at one spot, each open underneath down to its slab. The level stood on is chosen from where the body comes from: the highest at most a step above the feet. So a person walks through a tunnel under a row of seats while another walks along that row, and no one is lifted from below onto a deck.
- **Camera:** follows the same rules (only things that block at the camera's own height stop it), so it ignores low obstacles below it and passes through open arches.

**What changed on the ground.** Where a landmark used USC's footprint for collision, its collision is now built from the drawing's own measurements and opening lists (`wallSolids`, `boxSolid`, `railSolids`), so a wall's openings are cut from its collision by the same list that cuts them from the drawn wall. The six places reported as invisible barriers are open, each checked both ways: **Bovard** (both arcades, the tower doorway and its side arches), **Heritage Hall** (every arch of both loggias, and along each loggia), **Tutor Campus Center** (the arches onto the terrace, the arcade walkway, under the entrance porch between its piers), **Fertitta Hall** (into the doorway recess as far as the door), **Dauterive Hall** (the strip in front of the south front, past the tower; the east arcade's arches), **New North** (the link wing was collision with no wall drawn: its walls are now drawn). Also corrected: Birnkrant, Doheny (pavilion recess), BMO Stadium, Rawlinson Stadium, The Moon (the carport under the west building), Leavey (piers, porch lintel, parapet). Closed doors, glass, and interiors still block.

**Developer overlay:** add `?collision` to the address (development only; never loaded otherwise; `src/controls/collision-dev.js`). Around the player it draws every collision prism as a wire box from its bottom to its top, colored by what it does to a person beside it (full height, too tall to jump, jumpable, stepped onto, overhead), the walkable surfaces and decks, ceilings, every passage the landmarks name (open, rail, must stay blocked), and the Coliseum's entrance routes. A panel lists the solids nearest the player with their height ranges, the ground under the feet and the nearest ceiling.

**Verification**
- *Automated* (`node scripts/check-collision.mjs`, also in `npm run check`): each landmark hands over its passages, made from the same opening lists that draw and block them (169 in all). 62 open crossings walked both ways with the game's mover (124 walks; ends on clear ground, never inside a solid on the way; 11 arches facing a neighbor's wall are skipped); 141 checks that walls, doors, glass, piers and columns beside them stop the body at the first solid (walked into where wider than a body, tested for solid where narrower); rails across arches stop walking; low rails block walking and a running jump clears them (Leavey parapet, Doheny terrace wall from the terrace, Dauterive deck rail, Tutor arcade rail) and lands at the ground beyond; tall ones do not (Doheny wall from the street, Rawlinson fence, Coliseum deck railing); a seating tier blocks walking and a jump lands on top; a jump in The Moon's carport bumps its 2.5 m ceiling; a jump on open ground peaks at 1.05 m and lands where it began; walking off the Coliseum's front row falls 2.3 m and lands on the field; in a tunnel under seats the body keeps to the floor and a jump comes back down to it, while a body along the row above stays on the row; sprinting and jumping at a fence, a railing, a wall and a tunnel wall at 60 and 15 frames a second never passes through; every Coliseum entrance (28 tunnels and the field tunnel) is walked in from the street, out again, and on into the bowl and down to the field; the peristyle route through the arch, the deck's aisle gap and down an aisle to the field; the deck railing still blocks between aisles; from the field out through the field tunnel.
- *Other checks re-run:* movement 20, stairs 107, exteriors 226, navigation 59, students 116, appearance 80, time 52, vegetation 16, survey 19: all pass. Production build passes.
- *Navigation regenerated* (`npm run nav`): 862 doors verified reachable (847 before), 146 buildings with a verified door (unchanged), no connection changed status. Finding a door's outside spot now treats a landmark's collision as overlapping pieces (inside any piece, seams skipped, lintels and low rails left out), and steps past a neighbor drawn proud of a footprint (Sample Hall's front). Three doors got overrides with reasons (`src/nav/overrides.js`): Dauterive's south entrance (behind the tower's arched doorway), Heritage Hall's glass doors (out through the arch beside the pier in front of them), and a Bovard door in an inner corner. One Tutor door (1098) is now reached only across planting, so it is provisional.
- *Performance:* 1,562 solids, 26,832 wall segments. A mover step costs 2-25 microseconds in the browser (open campus 2.4, Tutor plaza 14.6, Coliseum bowl 8.9, Coliseum tunnel 24.8); the bowl's levels cost 0.2 microseconds per lookup. The game holds 60 frames a second at Tommy Trojan, the Tutor plaza, in the Coliseum bowl and in a tunnel (headless Chrome, frame-locked).
- *In the browser* (the real game, first and third person; pictures in `reference/screenshots/collision/`, not published): running jumps over the Leavey terrace parapet and off the Doheny terrace over its wall (a 1.8 m drop), each in both views, and over the Dauterive deck rail (a 5 m drop; a first-person attempt with later timing was stopped by the rail, as it should be); through a Heritage loggia arch, a Bovard arcade arch and the tower doorway, a Tutor terrace arch, into The Moon's carport and Fertitta's doorway recess; Coliseum tunnels T5 (tower side, both views), T14 (first person), T20 (under the seats, both views), T28 (end block), the field tunnel (both views, down to the field), the peristyle arch and aisle gap, and the drop from the front row onto the field; the overlay at Bovard, Heritage Hall and the Coliseum deck.

**Remaining limitations**
- Small stretches of footprint collision with nothing drawn remain where a landmark still uses USC's footprint: Rawlinson Stadium (9 m in 5 pieces behind the stands), Leavey (four corners of about 1-2 m), Bloom (4 m), Fertitta (2.4 m), Dauterive (1.4 m at the tower corner). The Coliseum audit lists 30.6 m in 18 short pieces, all inside the tower's footprint with structure on both sides (`node scripts/audit-collision.mjs`).
- Eleven arches of the Dauterive east arcade open onto the neighboring building's wall (the arcade is drawn from its map outline, which touches it); there is nothing to walk through to.
- The Coliseum's concourses are not modeled, only the tunnels through them; see LANDMARKS.md for every approximation.
- Rails of 1.0-1.03 m are jumpable only with a well-timed running jump, because the jump peaks at 1.05 m.

### Phase 10: Walkable stairs and raised areas
**Status: implemented and tested for every pedestrian stair the game draws; each walked up and down in the browser.**

**How a stair works.** A landmark lists where a character can stand (`walk` in its builder's result; `player/walk-surfaces.js`). A flight of steps is one slope touching the front edge of every step, so a body rises smoothly (the camera follows without bobbing) and feet never sink into a step. Landings and terraces are level platforms that meet the slopes without a gap. Walls stay walls: a wall blocks at every height, so nobody enters a stair through its side, and a ledge too tall to step onto (0.4 m) acts as a wall from below. *(Since Phase 8l walls block over their own height range; a stair's side walls are full height, so this still holds.)* Nothing new was added to the movement code itself.

**Inventory of stepped and raised things** (what the game draws, the map's stair lines, and what was decided)

| Place | What it is | Decision |
|---|---|---|
| **Tutor Campus Center grand stair** (`tutor-plaza.js`, `tutor.js`) | Two flights of 13 steps with a landing, 4.2 m up to a terrace, and the arcade walkway behind the arches on the same level | **Walkable.** Flights, landing, terrace, and the whole arcade walkway. The stair's plaza-side wall, the building, and the piers between arches block. Arches that look out over the plaza or the stair are closed by their rail; the three that open onto the terrace are open (their rails were removed). USC's footprint counts the arcade as indoors, so that strip is cut out of the blocking outline (`landmarks/outline-cut.js`). The surveyed upper door (BuildingEntrance 2183) is in the arcade and is now reached. |
| **Dauterive Hall courtyard** (`dauterive.js`) | A stair of 28 steps up each side of the entrance block to a deck 5 m up | **Walkable:** both stairs and the deck. The courtyard, which USC's footprint counts as building, is cut out; its walls still block. A guard rail was added along the deck's front edge and blocks (the images do not show that edge; a rail is assumed). The deck leads to no surveyed door. |
| **Dauterive Hall east arcade** (`way/442277392`) | One-story brick arcade with a tile roof; the map draws a footpath along its length | **Corrected:** it was a solid block. The arches are now real openings, the inside is drawn (inner wall faces, ceiling), and only the wall between arches blocks. The opening in each end wall stands where the mapped path passes through. No tree stands under the roof any more. |
| **Alumni House front steps** (`alumni-house.js`) | Five brick steps to a doorstep 0.9 m up | **Walkable.** The recess USC's footprint has at the door is closed, because the wall is drawn flush. |
| **Doheny Library steps and terrace** | 11 steps, 1.8 m | Unchanged (Phase 8h); now a regression check. |
| Tutor plaza seating steps (by the Student Union) | Three broad tiers for sitting | **Stay solid:** seating, not a way up to anything. |
| Fountain copings, Leavey's pool edge, statue pedestals and drums | Rims and bases | **Stay solid:** not pedestrian routes. |
| Track stands | Seating | **Stay solid.** |
| Bovard, Heritage Hall | No steps are drawn on either (their ground-floor arcades were already open to walk through) | Nothing to make walkable. |
| Glass bridge from the Campus Center to Sample Hall; other bridges and tunnels on the map | Upper-level crossings over open passages | **Unsupported, on purpose:** the game's surfaces are solid down to the ground, and making a bridge walkable would close the passage under it. |
| About 40 short flights the map marks where the game's ground is level | Nothing is drawn; the whole campus is flat | Treated as ordinary level paths (see Phase 16a). No stair is claimed. |

**What still blocks, deliberately**
- From a stair's lower steps a body can step off the open side where the drop is under 0.45 m, and falls (as the player always could) from higher open edges such as the lower part of Dauterive's stairs, where no rail is drawn. No landing, terrace, or deck has an unguarded drop.
- The space under the Tutor terrace and stair is solid; the fountain niche in its wall cannot be entered.

**Verification**
- *Tested* (`scripts/check-stairs.mjs`, 99 checks, part of `npm run check`): each stair climbed and descended at a walk and at a sprint with the game's mover at 60 frames a second, feet on a surface throughout (never airborne), height changing by no more than 12 cm in a frame; landings level; flights rising steadily and level across; 17 ways that must stay shut (through the stair wall, onto the landing from the plaza, off the terrace, out of a railed arch, through a pier, into the building under the arcade, into the space under the terrace, off the deck's front, into the entrance block, through an arcade wall, into the Alumni House); ceilings over both arcades with room to jump; the passage under the bridge still open ground.
- *Walked in the browser* (headless Chrome, the real game, third person): the Tutor stair up both flights, across the terrace, through an arch, along the arcade and back down (heights 0, 1.09, 2.1, 3.21, 4.2 and back to 0); both Dauterive stairs and the deck; the Alumni House steps; into the Dauterive arcade by its south arch and along it. Pictures: `reference/screenshots/stairs/` (not published).
- *Not checked by eye:* every arch of the Dauterive arcade from outside; the stairs in first person.
- ✅ **Done when:** each listed stair can be climbed and descended on foot without sticking or falling through, a movement check covers each one, and the Tutor stair is confirmed in the browser from bottom to top. Met.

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
**Status: implemented and tested; a full day watched in the browser.** Lamps are not part of this phase (Phase 13).

**Clock** (`src/clock.js`: one module, no drawing; everything else reads it)
- **Campus time runs eight times as fast as real time** (Phase 17c; five times from Phase 17, one campus minute per real second before that), so a campus hour is seven and a half real minutes and a day three hours. Exploring begins at 4:00 p.m. Both are settings (`TIME` in `config.js`).
- The time is worked out from an anchor (a campus time, the real moment it was set, and the speed), never added up frame by frame. It cannot drift, and a second clock given the same anchor tells the same time, which is what a server will later hand to every player.
- **It runs only while the visitor is exploring.** It is stopped behind the loading screen, the intro and its menu, and an error screen; while help is open; and while the browser tab is hidden. Each is a separate reason, and time resumes exactly where it stopped once every reason has gone. The students seen behind the menu run on a time of their own from the clock's stopped time, and are placed afresh by the clock when the menu goes. At each tour stop students who are indoors are put on walks through the view (`src/npc/gathering.js`, `NPC.tour`), so no stop is empty.
- **Separate from movement time.** Walking, jumping, animation, students, water, and grass use real frame time. Changing the clock's speed changes none of them.
- It offers: the campus time, the day count, how dark it is (0 to 1), the part of the day (dawn, day, sunset, twilight, night), whether lamps should be lit, and notices when the hour, the part of the day, or the lamps signal changes. The lamps signal turns on at 0.4 dark and off at 0.3, so it cannot flicker at the boundary. The students (Phase 17) read the campus time and its rate every frame; the notices are there for Phase 13.
- **On-screen clock:** a small pill in the top left with 12-hour campus time and a dot that is sun-gold by day and moon-blue at night, on its own dark background so it reads at any hour.
- Development: `?time=21.5` starts at 9:30 p.m.; `?timescale=60` runs at a campus minute per real second; with `?debug`, `__debug.clock.setHour(6.5)` and `.setRate(900)`.

**Day and night** (`src/daylight.js` works out the light for a campus time; `src/lighting.js` applies it; `src/day-night.js` connects them to the clock)
- Everything is a smooth function of how high the sun is, so dawn, day, sunset, twilight, and night run into each other without steps: sun direction, color, and strength; sky colors; fog color; fill light from sky and ground; exposure; stars; and the moon.
- **The starting afternoon is unchanged.** At 4:00 p.m. the sun is exactly where it always was (southwest, 35 degrees up) and every color and strength is the original value; the same look holds whenever the sun is more than 22 degrees up. A check compares each value.
- **The sun's path** is a true one for the campus's latitude, set so that 4:00 p.m. gives that sun. That makes it the path of late March or September: sunrise about 6:45 a.m., sunset about 6:50 p.m., the sun 58 degrees up at noon. **This departs from the "early summer" season of the trees** (Phase 7), where the sun would set after 8 p.m. and stand higher at 4 p.m.; keeping the look you approved at the starting time was put first. The numbers are in `TIME` and can be changed.
- **Sunset and dawn:** the sky warms at the horizon, the sun reddens and weakens, and its light is never allowed lower than 8 degrees, so shadows fade out instead of stretching across the campus and flickering. The sun's light is gone by the time it is 2.5 degrees under the horizon.
- **Twilight:** no moving light at all, only the sky's fill, turning from mauve to deep blue.
- **Stars and the moon** are drawn with the depth test on, so buildings, trees, and people hide them (at first they were drawn as transparent objects without a depth test and showed through every roofline). A check in the browser found no star pixel over anything solid from street level, under trees, in map view, or while turning.
- **Night:** a full moon opposite the sun gives cool light and soft shadows (never from lower than 28 degrees), with a blue fill from the sky, slightly raised exposure, about 650 stars, and a moon disc. The moon takes over only after the sun's light is completely gone, so the one moving light never jumps while lit. Night is clearly darker than day (less than a third of the light) and never black: buildings, paths, and people stay readable without lamps.
- **Things that carry their own color** (lettering on buildings, fountain spray) are dimmed to a fifth at night so they do not glow.
- **Painted shadows of far-off trees** now follow the sun, are re-aimed when it has moved more than about a degree (at most four times a second), fade out before sunset, and are off by moonlight.
- Windows do not light up at night and there are no lamps: both belong to Phase 13.

**Verification**
- *Tested* (`scripts/check-time.mjs`, 52 checks with the place-name rules of Phase 14; part of `npm run check`): one real second is one campus minute; pausing for several reasons at once and resuming with no jump; a change of speed keeps the present time; a second clock on the same anchor agrees; midnight roll-over; hour, part-of-day, and lamps notices, each once and in order over a day; no lamp flicker when the light hovers at the boundary; the 4:00 p.m. sun and every starting color and strength; sunrise, noon, and sunset; **a whole day stepped a campus minute at a time with nothing about the light changing by more than 5% in a minute and the lit sun or moon never turning more than a degree**; night moonlit, readable, and under 35% of day.
- *Measured in the browser* (headless Chrome, the real game): 30.00 real seconds advanced campus time by 30.00 minutes; with help open for 4 s it advanced 0; with the page reporting itself hidden for 5 s it advanced 0 and resumed without a jump; the player walked 2.86 m/s at clock speed 60 and 2.85 m/s at 600 (10 m in 3.5 s either way), and students kept their own pace.
- *Watched:* a full day at 900 times real speed in walking view, 196 pictures 7.5 campus minutes apart. The largest change between two pictures was 19 of 255 in the sky at twilight and 17 on the ground where a building's shadow crossed it; no step or flash. Six times of day in map view. Pictures: `reference/screenshots/day-night/` (not published).
- *Cost:* walking view in Hahn Plaza 4.38 ms a frame by day and 4.47 ms at night; map view 4.79 ms and 4.66 ms; with the clock at 900 times (light re-applied every frame, tree shadows re-aimed four times a second) 4.15 ms. No measurable cost. Same machine and method as Phase 16c.
- *Not checked:* a real backgrounded tab (the page was told it was hidden, which is the same signal); the look from every part of campus at every hour; night with first-person view.
- ✅ **Done when:** 60 unpaused real seconds advance campus time by one hour; time does not advance while help is open or the tab is hidden; walking speed over 10 m is the same at multiplier 60 and 600; and a full day watched at high speed shows no popping in sky, light, or shadows. Met.

### Phase 12b: Clouds, and a little more contrast
**Status: implemented; checked in the browser in afternoon light, at sunset, and at night from the same camera spots.**
- **Clouds** (`src/clouds.js`, settings `CLOUDS` in `config.js`): 42 soft, flattened low-poly puffs (the trees' faceted look) between 600 and 950 m up, spread over a 7 km square of sky that follows the camera and wraps round, drifting from the west-southwest at 6 m/s of real time (the campus clock does not hurry them). Six shapes drawn as instances: 6 draw calls, about 18,000 triangles.
- **They take their colors from the light of the moment:** white tops and soft grey-blue undersides by day, a warm peach glow from a low sun around sunset and dawn, dim blue-grey at night. No distance haze on them (it washed them out to the horizon's color).
- **Stars and the moon:** clouds are drawn after them and in front of them, so a cloud hides the stars behind it; buildings, trees, and people still hide clouds. A check in the browser (stars, clouds, and open sky each painted a flat color in turn) found no star pixel over anything solid, no cloud pixel over anything solid, and no star inside a cloud, from street level, under the Village canopy, at the three rebuilt buildings, in map view, and while turning on the spot.
- **Map view stays clear:** clouds fade out as the camera climbs from 380 to 600 m.
- **Shading:** the afternoon sun is a little warmer and stronger (`#FFDFB8`, 3.25), the sky's fill light lower and cooler (`#DCE7F7`, 1.6), so shadows are deeper and shade reads cool against warm sunlight; the 8-degree and 1-degree sunset keys were adjusted the same way. Night is unchanged and stays readable. No bloom, saturation, or post-processing.
- *Cost:* walking and map views with and without clouds differed by 0.0 to 0.2 ms a frame in headless Chrome (0.5 to 0.8 ms GPU time for the scene there).
- *Not checked:* how the clouds look at dawn from every direction; a cloud passing in front of the moon while it is low.

### Phase 12c: Lighting looks, and a sun in the sky
- **Three looks** (`src/lighting-looks.js`, settings `LOOK` in `config.js`), chosen in the help panel under Settings and remembered in the browser: **Golden Contrast** (standard: stronger sun, deeper cool shade), **Cinematic Haze** (adds haze toward the sun, rays, bloom, darker edges) and **Trojan Sunset** (the same, with a red-orange sun and violet shade). The opening screen always uses Trojan Sunset (`LOOK.welcome`); the player's own look takes over as the starting map covers the view. `daylight.js` is unchanged; a look is a layer over it. Only the last two draw a finishing pass (`src/light-effects.js`), worked out at a quarter of the screen's width and height.
- **The sun is visible** and crosses the sky with the campus clock: up in the east, over the south at midday, down in the west. Sunlight and shadows come from where it is seen.
- **Windows are lit after dark:** about half of them on buildings with a photo facade, patches of rooms on hand-built landmarks, and iron lanterns. Plain textured brick buildings stay dark. Lamps are still Phase 13.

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
**Status: implemented and tested; both checked in the browser.**

**Minimap** (`src/ui/minimap.js`, `src/minimap-features.js`)
- Top right, 176 pixels square, showing 150 m across: building outlines, paths, roads, lawns, plazas, and water; a gold arrow for the player's position and facing; an N mark.
- **North-up by default.** A button turns it to "the way you face is up" (the N mark then moves round the edge).
- **Controls:** buttons on the map to turn it, enlarge it, and hide it; **M** hides or shows it and **N** makes it larger or smaller. Enlarged, it is 344 pixels and shows twice as far at the same scale. Hidden, a small "Map (M)" button stays in the corner.
- In map view it is centered on the camera, the arrow shows the way the camera faces, and a gold dot marks where the player stands.
- **Drawn from the saved map files with the app's own projection; no outside map service.** Building outlines are the same ones that block walking.
- **Its own colors**, on a dark panel, so it reads the same by day and by night.
- **Cost:** the map round the player is drawn once into an image 2.2 times the size of the window that shows it; each frame only slides that image and turns the arrow (two style changes, none when nothing moved). It is redrawn only when the player has moved more than a third of the window's width from where it was drawn.
- **Ready for later:** `setZoom('bike')` gives a wider view (320 m) for Phase 15; `setMarkers([...])` places dots for other players or a destination.

**Discovery titles** (`src/discovery.js` holds the rules; `src/discovery-places.js` the places; `src/ui/place-title.js` the display)
- On reaching a place its name appears near the top of the screen in a serif face, with a short gold rule and the USC code beneath when it has one ("Doheny Memorial Library" over "DML"). It fades in over half a second, holds, and fades out; 4.2 seconds in all. It never takes the pointer. Persistent floating labels are not part of this.
- **Places:** 252 buildings with names (from the building identities already loaded: USC code and name) and 14 outdoor areas. The hand-edited table holds better names for about twenty buildings (for example "Doheny Memorial Library" for "Edward L Doheny Junior Memorial Library"), three sheds and trailers to skip, and the areas: McCarthy Quad, Alumni Park, Associates Park, Hahn Plaza, Pardee Plaza, the Great Lawn, Hutton Park, Brewer Park, the Rose Garden, Dedeaux Field, Queen's Courtyard, Herbert Plaza, Bogardus Courtyard (all from their outlines on the saved map), and USC Village (55 m round its fountain, because the plaza has no outline on the map).
- **A building is reached** within 14 m of one of its surveyed doors (`usc-entrances.geojson`) or of its walls. Never by its center point.
- **An area is reached** by walking into its outline. Inside an area the area is named first; a building is then named only within 8 m.
- **Between buildings** the nearest wins, with 3 m in favor of one ahead of the player and 4 m in favor of a landmark.
- **One title at a time:** the next is allowed 5.2 seconds after the last began.
- **No repeats and no flicker:** a place that has been named is not named again until the player has gone 30 m from it (12 m outside an area) **and** 90 seconds have passed. Standing or pacing between two close buildings names each once.
- **Only on foot.** Nothing is named in map view; dropping into walk mode names the place arrived at. Nothing is named during loading, the intro, or while help is open, and opening help puts away a title that is showing.
- The player's position is looked at five times a second, which is enough for a later bicycle (9 m/s was tested: the first building is named at once, the second is not stacked on it, and an arrival is not missed).

**Verification**
- *Tested* (`scripts/check-time.mjs`): a building named once at its door; two buildings 16 m apart, standing between them for five minutes and pacing between them for five minutes (each named once); stepping back and returning; leaving and returning too soon and after the wait; never repeating while staying put; areas by outline and by circle; buildings inside and outside an area; ahead before behind; landmark before ordinary; arrival at 9 m/s.
- *In the browser:* walking the network's own route from Tommy Trojan to Doheny showed "Hahn Plaza", "Alumni Park", and "Doheny Memorial Library / DML", each once. Standing in the Tutor plaza between the Campus Center, Sample Hall, and the Student Union for 75 seconds showed one title, and pacing there showed one more. A title on screen was put away when help opened; nothing appeared in map view; dropping into Alumni Park named it. The intro showed no clock, map, or title.
- *Minimap:* compared by eye with a straight-down view of the same ground (same layout: Hahn Plaza, Alumni Park and its fountain, the buildings round them). Of 3,000 random spots, 96.8% were drawn the same as the game has them (building or not); most of the rest are building edges. The arrow turned to north, west, south, and east as the player did. Large, hidden, turned, and night views checked. Pictures: `reference/screenshots/minimap-titles/` (not published).
- *Cost:* walking and turning with the map shown 4.30 ms a frame, hidden 4.31 ms. No measurable cost.
- *Not checked:* every building's name by eye (the names come from USC's records with about twenty corrections; odd ones may remain); the minimap on a small or very large window.

**Limitations**
- Courtyards and passages inside a building's outline are drawn as building. Hand-built landmarks are drawn from their walk-blocking outlines, so Dauterive's arcade shows as a row of piers.
- The enlarged map covers the top right quarter of a small window.
- Everything on the right-hand side is one column: the map, then under it the clock and the mode button in a row, so nothing overlaps whatever size the map is.
- Names shown come from the data: a building recorded under an old or a formal name is announced that way unless corrected in `discovery-places.js`.
- An area is announced before the buildings in it, so walking through Hahn Plaza does not name Bovard unless the player goes within 8 m of it.
- ✅ **Done when:** walking from Tommy Trojan to Doheny shows each place's title once, standing between two close buildings does not flicker between them, the intro shows none, the minimap matches the scene's layout and heading in both modes, and its cost per frame is measured. Met.

### Phase 15: Equippable bicycle
**Status: planned.** *Phase 17c's electric scooter now uses B (and R for its modes); a bicycle would need another key, and could reuse the scooter's riding code (`src/scooter/ride.js`) and the rider hook in `walk-controls.js`.*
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
- **Corrections** (`overrides.js`): blocked connections, confirmed missing links, door corrections, curated categories, and the list of outdoor places, kept apart from the map data and each with its reason. Today it holds one rule, two links, one door correction, one curated category (Tutor Campus Center: dining), and six places.
- **Generated file:** `npm run nav` (`scripts/build-nav.mjs`) builds the game's real collision world without a browser and writes `public/data/nav.json`. Running it again gives the same file. Re-run it after changing buildings, landmarks, or map data; `npm run check` fails if the saved file is stale.

**Classrooms and dorm rooms.** No saved data has room numbers, floors, or indoor routes, and interiors are not modeled. So a future classroom belongs to its academic building and a future dorm room to its residential building, as a label only: `navigation.room('usc/THH', '101')`. A route to it ends at one of that building's verified doors and says the interior is not modeled. Going inside is a later feature and must not be an unexplained jump. Outdoor routing and indoor navigation are separate; only the first exists.

**Numbers today** (from `npm run nav`)
| | |
|---|---|
| Mapped network | 1,298 junctions, 71.7 km |
| Usable in the game | 52.6 km; 1,550 connections walkable, 24 blocked, 31 unsupported, 86 outside the map |
| Doors | 847 verified, 323 provisional, 393 unresolved, 232 excluded |
| Buildings with a verified door | 146 of 176 listed: 62 of 67 academic, 23 of 41 residential, all 3 libraries, both dining |
| Places | McCarthy Quad, Alumni Park, Hahn Plaza, Associates Park, Pardee Plaza, USC Village fountain plaza |

**Changed with the stairs (Phase 10) and the larger student population (Phase 16c)**
- **A stair counts only when walked.** A connection is a stair if the game's mover walks all of it, both ways, with its feet on a surface throughout; the walk test now fails any line on which the body drops off an edge. One raised point proves nothing. Four connections are stairs today: the Tutor grand stair (4.2 m), the Alumni House steps (0.9 m), and Doheny's steps (1.8 m, two connections).
- **Every line is walked at three gaits:** the player's walk, and the slowest and fastest student's pace in the smaller steps students take. For the student gaits the walker must also keep within 1.2 m of the line and not take much longer than the distance needs, so a line that can only be crept along pressed against a wall is not usable. The spot outside a door must be one a body can stand on (not squeezed between walls). These rules removed 10 doors that had been counted verified.
- **Level steps are paths** (`RULES.levelSteps` in `overrides.js`): 40 short flights the map marks where the game's ground is level and open are walked like any connection and counted as ordinary paths. Nothing is climbed. Setting the rule to `'unsupported'` leaves them out again.
- **Overrides in use** (`overrides.js`, each with its reason): two links for the Tutor grand stair as the game models it (the map draws the same stair about 9 m north on a diagonal, through the stair wall and a table; that mapped line stays blocked), and the arrival spot of the Alumni House front door (the doorstep at the top of its steps). A link's end may now join a mapped connection part-way, or stand free where the override says so (a stair top serving one door).
- **Route variety:** a route request may carry a per-walker weight so that different walkers choose different routes among those of nearly the same length (Phase 16c). Reported distances are always true meters.
- **Newly reachable:** the Tutor Campus Center's upper door (by the grand stair), the Alumni House (its first verified door), and two doors on the Dauterive arcade (Dauterive Hall 1518, Lewis Hall 1526).

**Reviewed and kept blocked**
- **Dauterive arcade, the cross path at its middle:** the mapped path meets the arcade's east wall exactly at a corner of its outline, where the game has a pier. Kept blocked: nothing shows an opening there.
- **Dick Wolf Drama Center:** three mapped paths run 1 to 4 m inside USC's footprint of the building (the map's paths and USC's outline disagree; the outline is the newer survey). Nothing shows a passage through the building, so the footprint stands and the paths stay blocked.
- **Tutor plaza table:** the blocked stub is the map's approach to its own line for the grand stair, which the game models elsewhere. The table is a real obstacle in the game; the stair is reached by the override link instead.

**Unresolved** (reported, not patched)
- **Steps:** of the map's 46 flights, 40 are level paths (above), 2 are stairs the game models, and 4 stay unusable (two blocked by a building, one by another outline, one on a lower level).
- **Other levels:** 27 bridge, tunnel, and raised or sunken connections have no surface in the game.
- **Blocked by the game's own shapes:** 26 connections. Listed by `npm run nav -- --report`.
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
*Extended in Phase 17: catalog version 2 adds 16 modeled options, 28 palettes, and headwear and bag slots; generator 1 still makes exactly the looks described here.*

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
*Superseded by Phase 17 for what students do and how many there are: they now keep daily schedules on the campus clock, 150 by default. The appearance records, merged figures, route follower, and walking sides described here are kept. The measurements below are of the Phase 16c wandering model.*

**Status: implemented and tested.** Forty generated students walk between verified places and building doors across the University Park campus and the USC Village in normal exploration. They are a sparse population on a large campus (a few in sight at a time), not a crowd.

**What is there**
- **Who:** 40 students by default (`NPC.count`), `student-01` to `student-40`. Each keeps one appearance record (Phase 16b, seed `trojans-2026/look/N`) and one built figure for as long as they exist. The same seed gives the same students; fewer students are the first few of the same list.
- **Where:** 148 destinations: every verified outdoor place and every building with a verified door that the walking network joins to Hahn Plaza, within 760 m of the campus middle (Exposition Park to the south is left out). By kind: 62 academic, 23 residential, 3 libraries, 2 dining, 6 outdoor gathering places, 52 other. Buildings without a verified door are not in the list. A classroom or dorm room is still only a label on its building; every trip ends outside a door.
- **Starting places** are spread over the whole area: each student starts on a verified arrival point at least 110 m from the others where the campus has room (never less than 6 m), and 12 m from the player.
- **What they do:** stand a moment, choose somewhere, walk there at their own pace (1.45 to 1.95 m/s), wait 6 to 24 seconds, choose again. Trips are 45 to 950 m.
- **Everyone is simulated all the time**, wherever the player is. Nobody is created, removed, or moved to follow the player; there is no streaming or recycling. Only drawing is saved on students who are far away (below).
- **They are only shown while exploring**, first appearing behind the fade into exploration.

**How it is built** (`src/npc/`; each part has one job)

| File | Job |
|---|---|
| `population.js` | Makes the students, spreads them out, runs them each frame, hands out route searches one at a time, draws far ones more cheaply, removes them |
| `agent.js` | One student's decisions: idle, choosing, walking, waiting, blocked, resting |
| `choices.js` | One student's lasting tastes and short memory, and how they rank places to go |
| `destinations.js` | The pool of places and doors, how busy each is, and route checks |
| `waiting.js` | Waiting spots round each arrival point |
| `follower.js` | Walks a route with the game's mover (`player/mover.js`), so walls, steps, and ramps behave as for the player |
| `spacing.js` | Personal space and which side of a path to walk |
| `random.js` | Repeatable random numbers from a text seed |

- `src/campus-students.js` connects them to the game. None of the files in `src/npc/` reads the keyboard, the pointer, the camera, or the page; a check confirms it. The game passes in two plain positions: the player's (for personal space) and the viewpoint's (for drawing cost).
- **Randomness is kept apart:** looks use `seed/look/N`, pace and pauses `seed/behavior/N`, tastes `seed/student/N/taste`, destination choices `seed/trips/student-NN`, starting places `seed/places`. Changing behavior settings never changes anyone's look.

**Choosing where to go** (no clock and no timetable; this only makes choices personal and varied)
- **Tastes, fixed per student:** a weight for each kind of place (libraries, dining, and gathering places are favored a little over academic and residential buildings, and "other" least, each scaled by the student's own factor), the share of their trips that go far (8 to 32%), and the side of a path they keep to.
- **Each request** scores every destination: the student's weight for its kind, times how well its distance suits the trip (most trips are local, up to about 210 m; the rest go as far as 950 m), then reduced for: the place they just came from (almost never), places in their memory of the last 6 (less the more recent), the same kind of place as last time, places several students are already at or heading for, and places the whole population has visited more than average. Up to 4 are drawn by weight and tried in turn.
- **Doors:** a building with several verified doors is usually entered by the nearest, about a third of the time by another door that is not much farther, and by another door when the nearest one's waiting spots are full.
- **Routes:** each student has a small lasting like or dislike for each connection (up to 22% of its length), so students going between the same two buildings take different routes among those of nearly the same length, and the same student takes the same one each time. No extra searches are made, and no route is more than 22% longer than the shortest.
- Routes come only from the navigation service: verified doors and places, public ways, stairs only where the mover walked them (Phase 10).
- The whole population makes at most one route request every 0.25 s; first departures are spread over 25 seconds.

**Following a route** (`follower.js`)
- Progress is meters covered along the line. The body aims at a spot 0.9 m ahead on the line, eases down at the end, and stops within 0.12 m of its waiting spot.
- Where the line runs within a body's width of a wall, or the body comes to rest against something, it heads straight for the next point of the route and slides along the wall, which is how the network's own walk test proved that stretch. If it stops dead it steps back onto the line and tries again, twice at most; after that it counts as blocked.
- Every usable connection in the students' area is walked by a follower in both directions as a check (6,104 walks, none failing).

**When something is in the way** (unchanged from the first version)
1. No progress for 4 seconds: stop and record why ("waiting for student-03, who is in the way", or "no progress at (x, z): something solid is in the way").
2. After 2 to 4 seconds, carry on once.
3. On a second failure, walk back the way they came to where the trip began; that destination is avoided for the next choices.
4. If that fails too, one more try; then stand still for 30 seconds before starting over.
- No usable destination: stay put, report "no route (reason)", ask again after 5 to 9 seconds, then less often.
- A student is never moved except by walking. Checks confirm nobody ever moves faster than their own pace in one frame.
- `__debug.students.info()` (address `?debug`) shows every student's state, latest reason, and counts.

**Personal space and where across a path people walk** (simple on purpose; not a crowd simulation)
- **Own side:** each student walks up to 0.75 m to one side of the path's middle, most of them to the right, so people going opposite ways mostly miss each other without doing anything, and students on the same route are not in single file. The side is used only where the game's collision shows the ground open and level with the path for the next 3.5 m, with a little to spare; otherwise the student moves back to the line. It fades to nothing over the first and last 5 m of every route, at doors and waiting spots.
- **Meeting someone** coming the other way or standing in the way: move over by the smallest amount that leaves 0.9 m between body centers (up to 1.3 m from the line), keeping right by preference and keeping to the side once chosen.
- **A slower student ahead** is overtaken where there is room, and followed where there is not. Someone at the same pace is followed.
- **Crossing paths:** one of the two slows to let the other go first. Between two students it is always the same one who gives way, so two never both freeze. Students always give way to the player.
- **No room:** the one who gives way waits; the other passes slowly. With the player in a gap too narrow to pass, the student waits short of them, then turns back.
- **Waiting spots** (`waiting.js`): an arrival point has up to 6: the point itself and spots 1.3 and 2.6 m along each path that leaves it, in the middle and 0.85 m to either side. Each is at least a meter from the others and from anyone standing at a neighboring door, on the same level as the arrival point (never on a stair), and the straight line to it from the arrival point is checked against the game's collision. Spots fill from the outside in, so the doorway is the last place stood on. Waiting students turn to face roughly toward the others there, each a little differently, instead of standing in a row facing the door.

**Drawing cost** (`character/merged.js`)
- **One object per student.** A student's body parts are merged into a single shape with a 13-joint skeleton. Every part still turns rigidly with its own joint, so the figure looks and animates exactly as before (a check compares every joint angle with the separate-parts figure). A student is 1 draw call instead of about 14. The player's figure is untouched and still made of separate parts.
- **Shadows:** within 12 m of the viewpoint a student casts their own shadow; from 12 to 45 m a stand-in of one plain box per body part on the same skeleton casts it; beyond 45 m none. A shadow is drawn once for each shadow range, so a full figure's shadow cost almost four times the figure itself.
- **Far away:** beyond 70 m joints are posed every other frame (time and ground covered are carried over, so strides still match); beyond 320 m a student is not drawn.
- Each student's merged shape is their own (about 1 MB) and is freed when they are removed. Looks are never rebuilt during play.

**Settings and switches**
- `NPC` in `src/config.js`: count, presets, seed, area, trip lengths, tastes, pace, pauses, waiting spots, personal space, recovery, and drawing distances. `mergedFigures: false` brings back the separate-parts figures for comparison.
- **`?npc=0`** turns students off. **`?npc=25`** sets how many (up to 80). **`?npc=few`**, **`some`**, **`default`**, **`busy`** are presets of 15, 25, 40, and 60.
- With `?debug`: `__debug.restartStudents(25)` replaces the population, and `__debug.students.send('student-01', 'usc/BuildingEntrance/2183')` gives a standing student one particular trip (found and checked like any other route).
- They hold still while help is open and carry on afterward. A frame never advances more than 0.05 s, so returning from a hidden tab causes no jump.
- If the walking network cannot be loaded, the campus is explored without students and the console says so. `?nav` and `?students` work as before.

**Measured cost** (MacBook Pro M5, Chrome 158 headless, 1280 by 800, frame rate uncapped; one machine only)

*Staged worst case:* every student standing in view within 45 m of the camera in Hahn Plaza, all casting shadows. Students were switched between shown and hidden four times in one session and the frame times compared, because separate runs differed by more than the students cost.

| Students in view | Old figures (separate parts) | Merged, own shadows | Merged, stand-in shadows (as shipped) |
|---|---|---|---|
| 8 | +0.9 ms, 723 draw calls | +0.3 ms, 243 | |
| 12 | +0.7 ms, 987 | +0.8 ms, 267 | |
| 15 | | +1.0 ms, 282 | +0.45 ms, 297 |
| 25 | +1.8 ms, 1,834 | +1.5 ms, 334 | **+0.7 ms, 359** |
| 40 | | +2.4 ms, 415; 4.34 M triangles | **+1.3 ms, 455; 3.22 M triangles** |
| 60 | | | +2.35 ms, 579 |

With no students the same view is 201 draw calls, 2.91 M triangles, about 4.6 ms a frame. The small differences at 8 and 12 are within the noise of the method (about 0.3 ms).

*Ordinary play with 40* (students wherever they are, after a minute of walking): map view over Hahn Plaza 4.44 ms with students and 4.35 ms with them hidden (180 and 174 draw calls); walking view in Hahn Plaza with 4 students within 100 m, 4.53 ms and 4.39 ms (215 and 201 draw calls). No slow frames could be tied to students: the slowest frames (10 to 22 ms) occur as often with students hidden.

*Thinking and steering* (measured without drawing): 0.03, 0.05, 0.09, and 0.15 ms a frame for 15, 25, 40, and 60 students. The slowest single frame, when a route is searched, was 3.7 ms at 40 and 12.5 ms at 60. About 13 route searches a minute at 40.

*Memory:* about 1 MB per student. Replacing the population of 40 six times left the page at 168 to 170 MB after collection each time, with the same number of shapes and images on the graphics card; with no students, 127 MB. Four minutes of travel grew nothing.

- **Default 40:** the largest of the three sizes tried that keeps the staged worst case near one millisecond on this machine and ordinary play unmeasurably different. Sixty works here but doubles the worst case. Slower computers, integrated graphics, and other browsers were not tested, and 40 students over this area is sparse: 1 to 4 were within 150 m of each part of campus when looked at.
- This is not a crowd renderer. Hundreds of students would need instanced bodies and simpler distant figures.

**Verification**
- *Tested* (`scripts/check-npc.mjs`, 116 checks, part of `npm run check`; `npm run check-npc` prints the summary). On small made-up maps: the order of states, arrival, no drift while waiting, pauses, smooth turning, no-route handling, a wall across the path (stop, carry on, turn back, avoid, never cross; spots and head counts given back), being shut in, pausing, head-on passing, a player in the open and in a narrow gap, walking sides and their fading at each end, never taking a side into a wall, waiting spots (number, spacing, not in a line, not behind a wall, doorway last), tastes from seeds, 400 consecutive choices by one student (straight back at most 6 times, every kind of place, a mix of near and far), balancing away from a busy place, route variety between Taper Hall and Tutor Hall (at least 3 distinct routes among 12 students, none more than 22% longer), merged figures (one drawn object, same corners, same joints, identical animation, bounds, stand-in shadow), stable appearances, and removal (own shapes freed, shared ones kept, nothing left after five rounds of making and removing).
- *Extended run on the real campus:* 40 students, 45 simulated minutes, player standing at the start.

| | |
|---|---|
| Trips | 533 begun; 494 completed; 38 still under way at the end; 1 turned back and ended where it began |
| Trouble | 3 blockages, all recovered; no long rests; no student stalled for 20 seconds; no request without a usable destination |
| Close passes | two students within 0.5 m 5 times (0.5% of frames) |
| Route requests | 533, never closer than 0.27 s apart; queue 0.01 on average, 3 at most |
| Trip lengths | median 296 m, longest 928 m; 18% chosen as long trips; nobody went straight back to the place they had just left |
| Arrivals by kind | academic 237, other 132, residential 68, gathering 35, library 14, dining 9 |
| Coverage | 147 of 148 destinations visited; the busiest took 7 arrivals |
| By part of campus | Hahn Plaza and Trousdale 60, McCarthy Quad and Leavey 44, USC Village 31, Engineering 29, Cinematic Arts 21, Parkside 8 |
| Heights | 0 to 1.8 m; 8 arrivals above ground level (Doheny Library, Alumni House) |
| Always true | every arrival at a verified door of the right building or a mapped arrival point; nobody inside a building; nobody faster than their pace |

- *Stairs with students (tested):* a student sent to the Campus Center's upper door climbs the grand stair with feet on the steps throughout, waits on the terrace level, leaves on their own, and walks back down.
- *Observed in the browser* (headless Chrome, the real game): three students sent to the upper door climbing the Tutor stair, waiting at the top, and coming down by themselves (three blockages among them on the stair and terrace, each recovered); merged and separate-parts figures side by side, indistinguishable; 40 students staged in one view; ordinary play for about four minutes with nobody inside a building in 68,240 position samples, the closest two walking students 0.90 m apart, four encounters within 2.5 m; students present in the Village, McCarthy Quad and Leavey, Cinematic Arts, Engineering, Parkside, and Trousdale; `?npc=0`, `few`, `busy`, `17`, `?nav`, `?students`, and a blocked `nav.json`. Pictures: `reference/screenshots/students-walking/` (not published).
- *Not observed in the browser:* students crossing paths or overtaking; two or more waiting at one arrival point (none coincided while watching); a student turning back; students on the Alumni House or Doheny steps; returning from a hidden tab. These rest on the checks.

**Limitations**
- **Bodies do not physically block each other.** Students steer round people; where there is no room one waits and the other passes through the same space briefly. In the extended run two students came within half a meter five times. The player can walk through a student.
- On stairs and the Tutor terrace there is little room: students meeting there sometimes stop, and recover by the blocked-state rules.
- Students walk beside the line of a mapped path, not across open plazas, and never side by side as a group.
- Waiting students stand near the arrival point and turn a little; they do not sit, talk, or use benches and tables.
- A student who cannot pass and cannot turn back stands for 30 seconds at a time until the way clears.
- Choices have no time of day: a student may go from a residence hall to a library to another residence hall at any hour.
- Only two buildings are known as dining and three as libraries, so those few take a larger share of arrivals each.
- The Tutor Campus Center's upper door is one of ten verified doors there and is used only now and then; the Dauterive deck has no surveyed door and no student goes up to it.
- Forty students over this area is sparse. Not shown during the intro tour (since December 2026 they are: `preview` in `src/campus-students.js`); not drawn from more than 320 m away.
- Measured on one computer only.

**Next bounded step** (at the time): instanced bodies for distant students, then a larger default, then Phase 17 routines. Phase 17 raised the default to 150 without instancing (see its measurements).
- ✅ **Done when:** about ten students walk sensible routes between named buildings without passing through walls, with frame rate inside budget. Met, and extended to 40 across the campus.

### Phase 17: NPC routines on the clock
**Status: implemented and tested; watched in the browser at lunchtime with 150 students.** *Phase 17b raised the default to 400, changed the walking pace to 1.7 to 2.5 m/s, and replaced the drawing and thinking distances in the Performance paragraph below with distance bands; the rest stands.* 150 students by default, each with a persistent identity, an appearance from the extended catalog, and a repeatable day of their own on the campus clock. They walk to classes and go in at verified doors, eat and study at the Tutor, Village, and Fertitta tables, rest on the Hecuba benches, use their phones, keep out of each other's way, and react when the player walks or runs into them.

**Who** (`src/npc/roster.js`)
- `NPC.count` 150. Presets for `?npc=`: off 0, few 40, some 80, default 150, busy 200; any number up to `NPC.maxCount` 200.
- Ids `student-01` to `student-150` (`student-100` and up have three digits). Student *n* is the same person, with the same look and the same day, whatever the population size, on every reload, and from any camera position: fewer students are always the first *n* of the same list.
- Students 1 to 40 are the original Phase 16c students. Their looks are made by appearance generator 1, so the catalog additions cannot change them; `scripts/fixtures/students-v1.json` holds their records saved before the catalog grew, and the checks compare against it. Students 41 and up use generator 2, with every option.

**Appearance** (catalog version 2, `src/character/`)
- **16 new modeled options, each its own recipe and silhouette:** tops: polo (collar and placket), long-sleeve tee, oversized tee (dropped shoulders, long hem), quarter-zip (stand collar and zip), open overshirt over a tee (open front, collar, pockets), varsity jacket (contrast sleeves, ribbed trim); bottoms: cargo trousers (thigh pockets), athletic shorts (side splits, piping), pleated skirt (flared panels), wide-leg trousers; footwear: running shoes (raised heel, contrast sole), chunky sneakers, slides; headwear: knit beanie, bucket hat; bags: crossbody bag (strap across the chest).
- Joggers, high-tops, ankle boots, and the baseball cap were asked for but already existed in version 1. They are kept, the cap moved into the new headwear slot with the same recipe, and wide-leg trousers, chunky sneakers, slides, and the bucket hat were added in their place.
- **28 new palettes:** 13 for tops (four polo colors, mustard, dusty rose, red and green flannel, chambray, tan corduroy, three varsity colorways), 9 for bottoms (three cargo colors, navy athletic, five skirt colors), and 6 for shoes (four running-shoe colorways, two slide colors).
- **Slots and rules:** headwear and bag are slots of their own, so a cap and a crossbody bag can be worn together. New exclusions: no hats on big hair, no crossbody with a full backpack, no slides with long trousers, no ankle boots with athletic shorts, no headphones over a quarter-zip or varsity collar.
- **Versioning:** each entry carries `since` (and the old accessory-slot caps `until: 1`); a generator only picks entries of its version, and its random draws are named by version, so generator 1's draws are exactly as before. Record schema 2 adds the two slots; `migrateAppearance` upgrades a schema 1 record with both empty and nothing else changed.
- Seen in the preview (`?students=new`) walking and sitting, every new option on its own figure, and a sample of the 150 (`?students=campus&n=150`).

**Redrawn figures** (December 2026, `src/character/`)
- The player and all students share a new drawn look, taken from the in-game figures of the DestroyUCLA project: bigger heads with drawn faces (`face.js`: irises, brows, nose, mouth), clothes shaped in one piece round the body, hands with thumbs, three flat tones of light instead of smooth shading, and a dark outline.
- The catalog, saved looks, skeleton and animation are unchanged: the same student record gives the same outfit in the new style.
- `parts.js` holds the shaping helpers and the shading; `merged.js` puts the outline at the end of each student's shape so it can be left out. Outlines and lettering are drawn only for students in the nearest band.
- **Cost:** 11,000 to 17,000 triangles for a figure with its outline (5,400 to 9,500 before), the same number of draw calls. With 60 students around Tommy Trojan: 4.73 million triangles a frame against 4.56 million, 60 frames a second in both (Apple M5, headless Chrome).

**Signs of life** (December 2026, `src/character/animator.js`): everyone, the player and other players included, breathes (the chest swells about 6 mm, a breath every 3.2 to 4.3 s) and blinks (a sixth of a second, every 2 to 6.5 s). Both run to a number worked out from the person's own look, so no two keep time. The chest and the eyelids are small joints of their own (`ribs`, `lids`).

**The Coliseum's crowd** (December 2026, `src/coliseum-fans.js`, `src/coliseum-crowd-model.js`)
- About 37,000 spectators in the characters' own style: skin and hair from the catalog, cardinal, gold, white, gray and black tops, caps and hats, on cardinal seats. They sit, clap, jump up to cheer, or stand, each at their own times.
- By distance from the viewer: the nearest 40 within 10 m are whole characters (eight outfits, in anyone's colors) that breathe and blink; to 20 m a simpler outlined figure; beyond, plain blocks in 24 parts of the stands, plainer still in parts over 70 m away. All poses are worked out on the graphics card, so the crowd costs next to nothing between frames.
- Two squads of eleven in uniform (`src/character/recipes-football.js`: helmet with a cage, pads, numbered jersey, striped pants, long socks, cleats) run the same warm-up lanes as before.
- **Cost** (Apple M5, headless Chrome, 1280 by 760, median frame before / after): from the field 7.1 / 6.5 ms, sitting among the crowd 6.8 / 8.8 ms, from the top rows 6.9 / 9.3 ms, from the air 8.5 / 9.1 ms.
- *Tested* by `scripts/check-coliseum-crowd.mjs`, part of `npm run check`.

**Schedules** (`src/npc/schedule.js`)
- Each day is a list of blocks: `{ kind, start, end, where, activity }`, where `where` is a building, a seat group (`tutor-plaza`, `village-plaza`, `fertitta-terrace`, `hecuba-benches`), or an outdoor place. Made from the student's own seed and the same every day.
- Every day has: home (a residence hall, or a parking structure for commuters) at both ends; 2 to 4 classes at USC section times (on the hour for 50 minutes, on the half hour for 80, a few labs of 110, some starting ten past) in academic buildings clustered round a "major"; one meal; one or two study periods; at least one break; and an evening (gym, library, dinner, or sitting out) or a commuter's drive home. Long empty stretches get a break outside, at least 75 minutes from another.
- Lasting preferences shape the flexible parts: where they eat (home, a dining hall, or the plaza tables), where they study (library, home, the benches, a table), where they take breaks, which plaza they favor, whether they like company at a table, how much they use their phone, and how early they like to arrive.
- Gaps between places are long enough for the walk: the straight line stretched by 60% plus 15 m at the student's own pace on the campus clock, plus their margin. The checks confirm this against the real route on the network for every gap between two buildings or places (449 in 150 days; home is excluded, being no appointment).
- No two of 200 days are the same, and no day is another moved by some minutes (block lengths, places, and the spacing of starts all differ).

**The clock** (`TIME.rate` and `NPC.rate` 5)
- Students take the campus time from the clock each frame. Movement and animation use real frame time, so a walk takes the same real seconds at any clock speed; at 5x a 500 m walk is about 28 campus minutes.
- **Planning ahead:** a student asks for their next trip when the next block is within a generous estimate of the walk (the straight line stretched by 80% at 90% of their pace) plus twelve minutes. **Leaving:** the trip's real route length at their pace, plus the scripted doorway and sitting moves, plus their own margin, counted back from the block's start, but never before the current block ends (a break or class is not cut short).
- A student who arrives early (or left early) counts as doing the next block. A student who is somewhere else when a block is already over goes on to the next one rather than back to it.
- **Midnight:** the night's home block runs to midnight and the morning's from it; nobody sets off at midnight. **Pausing:** nothing moves or changes while paused (help open, tab hidden, behind the menu), and the first frame afterwards is an ordinary one. **Clock moved by hand** (more than ten campus minutes in a frame): plans made for the old time are dropped and seats released, and everyone walks to where they should be now. Nobody is moved.
- **Starting:** at whatever time the clock shows (4 p.m. by default), each student is put where their day has them: indoors at a door of their building, on a seat, at a waiting spot, or part of the way along the walk to their next block, clear of the player and, if already exploring, out of view.

**Seats** (`src/furniture.js` makes them; `src/npc/seats.js` runs them)
- 268 seats from the same placements the furniture is drawn with: 144 at the Tutor plaza tables, 100 at the Village tables, 16 on the Fertitta terrace, 8 on the Hecuba benches. Each has a stable id (`furniture/table-12/chair-3`, `village/bench-2/place-1`), position, seat height (0.475 m chairs, 0.48 m benches), facing, an approach point, the activities it supports (chairs: sit, study, eat, phone; benches: sit, phone), and the table it belongs to.
- Benches have two places, one at each end: strangers leave the middle free, and three blocky figures do not fit abreast. Hips are set forward of the chair's or bench's middle so a backpack clears the backrest.
- Each seat's approach is planned once (in quiet frames, a few each second): a path on a 25 cm grid from the nearest network point to the approach point over open, level ground, at least 0.36 m from walls and clear of every chair. If the approach point itself is blocked (a planter, a fountain rim), points turned to either side are tried. 21 seats are not offered because they lie within 0.7 m of a walking route, where whoever sat there would be in everyone's way; every other seat's approach is walked both ways by the route follower in the checks.
- **Reservations:** one holder per seat, released only by the holder. A student may hold two (the one they sit on and the one they are walking to). Released when they stand up and walk off, when a trip is dropped (plans changed, clock moved), and when the population is removed. If a group's seats are full, the student tries the next group, and then stands at the nearest outdoor place instead.
- **Sitting:** walk to the approach point, turn and step to the seat over 1.1 s while sitting down, do the activity, stand and step back to the approach point, walk on. Leaving or reaching a seat, a straight clear line to a later point of the route replaces the detour to the network point.

**Activities and poses** (`src/character/animator.js`)
- Sit, study (leaning in, hands on a book or laptop), eat (one hand moving from the tray to the mouth), phone (standing, phone in hand), and phone while sitting. Hips rest on the seat and the legs are solved so the feet reach the ground at every height (0.92 to 1.08). Changes blend over about a third of a second; a stagger when bumped blends in faster.
- Books, laptops, trays, and cups on the tables are instanced (four draw calls for all of them) and only shown in front of students seated at tables; the phone is one shared shape held in the right hand.

**Indoors and stairs**
- Students enter and leave buildings only at verified doors, walking from the door-front point to just short of the door, and are hidden inside; they keep their identity, schedule, and seat-free state while inside. Routes never pass through interiors. The Tutor upper terrace and the other walkable stairs are used as before (a student sent to the upper door climbs the grand stair, goes in on the terrace level, and comes down again, feet on the steps throughout).

**Keeping out of each other's way** (`src/npc/spacing.js`, `population.js`)
- A 4 m neighbor grid, rebuilt each frame, gives each walker the people within about 8 m.
- Walkers anticipate crossing paths (the one who yields slows and lets the other go first), keep their own side of the path, pass slower people where there is room, and drop back to a few meters behind someone going their way at their own pace rather than walk on their heels. Who yields is fixed by id, so two students meeting in a passage too narrow to pass never both wait. Nobody waits for someone sitting down or standing about: they are walked round, or squeezed past.
- Students who still overlap (a squeeze) are eased apart by at most 4 cm a frame, only over open, level ground.

**The player walking into students** (`population.contact`, `walk-controls.js setPeople`, `mover.nudge`)
- The player and students are solid to each other. Walking into a standing or walking student pushes them back and they stagger briefly (stronger at a run), then carry on. One shove moves a student at most 1 m (2 m at a run) from where it began, however long the player keeps at it; after that they brace.
- A student is only ever moved over open ground on the same level: never into a wall or furniture, never down a step, stair, or terrace edge, never into another person. What they cannot give, the player cannot take: the player is pushed back through the mover, so walls still stop the player too.
- Seated students, and students in a doorway, are not moved. Bumped into three times within two campus minutes, a seated student gets up and goes on with their day early.

**Performance**
- Thinking: students more than 160 m from the camera think every third frame, those indoors every eighth (with the time carried over); route searches are handed out one at a time 0.12 s apart; seat approaches are planned ahead in frames without a search. Drawing: own shadows for the nearest 6 within 12 m, a box stand-in shadow for up to 30 within 45 m, none beyond; nobody drawn beyond 320 m. The merged figure stores normals in bytes and colors in 16 bits (690 KB of geometry each including the skeleton weights, down from 1 MB). Nothing pops: the same figure is kept from the start, only shadows change with distance.

**Measured** (the real game in headless Chrome on an Apple silicon Mac, frame-rate limits off, 1280 by 760, lunchtime at 12:18 when the most students are out; "explore" walks a path in the east of campus, "crowd" stands at the Tutor plaza tables; 8 s each after 2.5 s to settle). Frame times are the time between frames; "students" is the CPU time of the students' update in a frame; heap is measured separately after forced garbage collection.

| Students | Scene | Frame avg / p95 / worst (ms) | Students avg / p99 / worst (ms) | Draw calls | Shown / outdoors / thinking | Heap (MB) |
|---|---|---|---|---|---|---|
| 0 | explore | 3.5 / 4.8 / 7.8 | 0 | 211 | | 263 |
| 0 | crowd | 3.1 / 3.9 / 4.4 | 0 | 195 | | |
| 40 | explore | 3.6 / 4.3 / 8.3 | 0.11 / 0.30 / 0.4 | 218 | 13 / 23 / 16 | 306 |
| 40 | crowd | 3.2 / 4.0 / 6.6 | 0.08 / 0.20 / 0.3 | 207 | 14 / 21 / 12 | |
| 80 | explore | 3.8 / 4.8 / 8.6 | 0.19 / 0.40 / 0.7 | 227 | 25 / 48 / 32 | 341 |
| 80 | crowd | 3.4 / 4.1 / 4.7 | 0.19 / 0.40 / 2.1 | 240 | 26 / 46 / 21 | |
| **150** | explore | 4.1 / 5.1 / 8.5 | 0.35 / 0.70 / 1.8 | 246 | 47 / 91 / 43 | 400 |
| **150** | crowd | 3.9 / 4.4 / 6.8 | 0.40 / 0.60 / 1.9 | 301 | 50 / 89 / 50 | |
| 200 | explore | 4.3 / 5.4 / 7.2 | 0.47 / 1.20 / 2.5 | 258 | 62 / 116 / 61 | 440 |
| 200 | crowd | 4.1 / 4.6 / 5.9 | 0.55 / 1.00 / 2.0 | 349 | 64 / 114 / 75 | |

- About 0.9 MB of heap per student (each figure's own shape is 0.69 MB; the rest is the student's day, route, and body). Two fixes found while measuring halved it: a merged figure no longer keeps the separate part shapes it was made from, and parts made only to be merged are not kept in the shared cache.
- Route searches: the slowest single search in any run was 2.5 ms in the browser (7 ms in the headless day runs); one is handed out every 0.12 s at most.
- Figures are made 8 ms at a time between frames while the intro plays, so starting with 150 does not stall it (longest intro frame 27 ms; making all 150 at once took 650 ms).
- Headless (no drawing), the whole population costs 0.08 ms a frame on average for 150 and 0.11 ms for 200 over a campus day.
- **Measured** above; **assumed** (not measured): slower computers scale these numbers; integrated graphics would be limited by drawing (the render CPU time and draw calls) rather than by the students' thinking.

**Verification**
- *Tested* (`scripts/check-npc.mjs`, 88 checks, part of `npm run check`, about 30 s): who the students are (count, presets, ids, stable looks, generator by number); 200 schedules (shape, distinctness, no shifted copies, reproducibility, preferences, every gap walkable on the real route); seats (count, ids, made from the drawn placements, no two closer than 0.75 m, facing, activities, reachability with reasons, walkway exclusion, every approach walked both ways, reservations and release, never handing out a held seat); the seated figure at three heights and five activities (hips on the seat, feet on the ground, phone shown and put away); walking sides, walls beside the path, one waiter in a narrow passage, never waiting for the seated, hanging back behind same-pace walkers, route variety; starting at 4 p.m. and at 2 a.m., forty as the first forty, pausing; the clock moved forward three hours (no teleporting, one departure each, no stray seat holds) and past midnight; ten campus hours with 150 students (below); the Tutor stair; the player walking and running into students in the open, against a wall, at the Tutor terrace edge, and into a seated student; merged figures, props, and clean removal; every walking connection followed both ways. `scripts/check-appearance.mjs` (118 checks) adds the catalog version 2 checks, including the original 40 against the saved fixture and every new option building a differently shaped figure.
- *Ten campus hours in the checks* (150 students, 8 a.m. to 6 p.m.): 777 trips, 2 late, no student stranded, no state loops, nobody on another's heels for a minute (5 s at most), no seat with two people, nobody through a building or teleported, 37 close passes under 0.45 m in 36,000 per-second samples; walking at the ten minutes before the hour 36.9 on average against 20.8 mid-class; 26.8 seated at lunch against 11.1 at 8 a.m.
- *Extended runs (scratch scripts):* a full day from 4 p.m. with 150 students: 1,258 trips (median 8, at most 11 per student), 1 late, nothing stranded, no following, no double-booked seats, worst simulation frame 16 ms; the same with 200: 1,671 trips, 1 late, same results. Three campus days with 150: the heap rises from 44 to 69.5 MB over the first day as route and seat caches fill, then stays between 69.5 and 69.8 MB; each day repeats the last (the same trips and states at the same hour).
- *Observed in the game* (headless Chrome, `?npc=150&time=12.3`): lunch at the Tutor and Village tables with students eating, studying, and on their phones, props on the tables; two strangers at the ends of a Hecuba bench, backpacks clear of the backrest; students leaving the benches together after a break (which first showed them converging on one network point and turning back; fixed by the straight-line exit); a student staggering when run into, the player held 0.6 m off once they braced, then the student walking on; first-person and third-person views. Pictures are in the session's scratch folder, not in the repository.

**Limitations and what is not done**
- Every student is still a full merged figure: there are no instanced or simplified distant figures. At 150 to 200 this measured within budget (above), so it was not needed, but it is the next step for more. *(Done in Phase 17b.)*
- Classes and indoor blocks are not shown: students go in at a verified door and are hidden until they come out.
- Every day is the same weekday; there are no weekends, events, or weather.
- Students do not walk in groups or talk; "company" only steers someone toward a table where others already sit.
- At 5x, walks take long on the campus clock, so between a fifth and a quarter of students are walking at most hours; the class-change rush is visible but broad.
- A student who has finished a break stays seated until it is time to walk to their next block, holding the seat.
- Moving the clock by hand sends many students walking at once.
- Seats in walkways are left unused rather than the furniture or walkways being moved.
- Measured on one computer (an Apple silicon Mac, headless Chrome with frame-rate limits off).
- ✅ **Done when:** the same campus hour always produces the same kind of activity, and pausing the clock pauses routines. Met: days repeat exactly, and nothing moves while the clock is stopped.

### Phase 17b: A larger population, drawn by distance, and asking where they are going
**Status: implemented and tested; measured against the Phase 17 game on the same views.** 400 students by default (up from 150). Every student is still simulated all day, but only those near the player get a full figure; farther out they are drawn as one instanced crowd, and beyond 180 m not at all. The player can ask a student where they are going (E). Students walk faster (1.7 to 2.5 m/s) and leave on their own. *Phase 17c later moved the clock to 8x and every pace up by 1.6 times, to 2.72 to 4.0 m/s; the figures below are as measured at 5x.*

**Population** (`NPC` in `src/config.js`)
- `NPC.count` 400. Presets for `?npc=`: off 0, light 100, medium 200, default 400, stress 600 (an optional stress setting); any number up to `NPC.maxCount` 600.
- Students 1 to 150 keep their Phase 17 ids, looks, and preferences; 151 to 600 come from the same seeded generators (looks from generator 2, days from `makeSchedule`). Student *n* is the same person, with the same day, at any population size and on every reload.
- Days are made with the student's pace (a slot is only used if the walk to it fits), so the faster paces remade them: for students 1 to 150 the classes are the same for 136, and the flexible blocks (meal, study, breaks) moved for all.
- 600 schedules are distinct, none is another shifted by some minutes, and every gap between two places (1,906 in 600 days) is long enough to walk the real route at the student's own pace.
- Students are placed a few milliseconds at a time between frames (`spawnSteps`), so 400 or 600 do not stall the intro.

**Records and figures are separate** (`src/npc/population.js`, `src/npc/visuals.js`)
- The student record (identity, look, day, trip, body) is kept for everyone. Figures are made only for students close enough to need them, a few body parts at a time (about 6 ms in 12 steps, at most 1.6 ms of making a frame, 8 ms for 0.6 s after the player jumps across campus), nearest first, starting at 125 m so the figure is ready before the student is clearly visible.
- Figures are kept, out of the scene, after their student walks away (up to 110), and used again when they come back; a student's look never changes, so a kept figure is always the right one. Figures are made ahead of time only while there is room to keep them, so a crowd cannot push the number past the limit.
- A figure's first drawing sets it up on the graphics card, and being in the scene is not enough: one behind the camera waits until the player turns round. So at most two new figures join the scene a frame, each drawn that frame wherever it is; until their turn they are drawn as part of the crowd. (Before this fix, turning round after a jump drew 33 figures for the first time in one 150 ms frame.)

**Distance bands in walking mode** (`NPC.detail.walk`, measured from the player)

| Band | Distance | Figure | Animation | Shadows | Simulation |
|---|---|---|---|---|---|
| Near | under 45 m | full merged figure with lettering | every frame | own shadow for the nearest 6 within 12 m, a box stand-in for up to 30 | full: mover, collision, avoidance, every frame |
| Middle | 45 to 100 m | the same figure, no lettering | every other frame, none while off screen (strides carried over) | none | full, every other frame |
| Far | 100 to 180 m | one instanced low-poly figure per student in their own skin, hair, top, trousers, and shoe colors | limbs swung in the shader from the ground actually covered; seated students folded | none | light beyond 115 m (below), every third frame |
| Beyond | over 180 m | nothing drawn | | | light, every sixth frame |

- Each band is left a few meters farther out than it is entered (50, 110, 192 m), so a student walking along a boundary never flickers. Plain figures fade in and out over 0.6 s (dithered) at the far edge; a student who goes indoors disappears at once, as before.
- Caps: at most 40 near figures and 90 full figures in all; past those, the nearest keep theirs and the rest are drawn plainly.
- **Map view** has its own numbers, measured from the camera: near under 30 m, middle under 75 m, far under 650 m, at most 16 near and 40 full figures. The plain crowd stays visible from altitude.
- All far figures together are one draw call (`src/npc/crowd.js`). The crowd's shader, the table props, and a throwaway figure holding a phone (with both kinds of shadow) are compiled behind the menu.

**Simulation by distance** (`NPC.sim`)
- Within 115 m of the player (left at 130 m), and whenever a student is being asked something, students are simulated in full as in Phase 17: mover, collision, steering round each other, stairs.
- Beyond that they glide along their checked route polyline at their own pace (`follower.glide`, `mover.glideTo`): the same route, the same arrival, the ground height followed, their lane offset easing back to the line. They keep their schedule, trips, seats, and doors; the neighbor grid and separation skip them.
- Coming back into range is seamless: the same trip, further along, on the ground, never inside a building (checked in `check-npc`).
- Route searches are shared out one every 0.08 s, with more in the same frame while many are waiting and the frame's searching is under 0.75 ms. Plans are cached per student, start and end (4,000 at most): every day repeats, so on the second day most trips are found in the cache.

**Leaving on their own** (`agent.js assign`)
- When a block ends with time to spare, each student takes their own while to pack up and go: up to 150 campus seconds (`NPC.linger`), the same for a student and block every day, never so long that it makes them late. In the ten-hour check, at most 3 students leave one place within the same real second (9 before this), and nobody walks on another's heels for more than 6 s.

**Walking pace** (`studentPace` in `src/npc/roster.js`, `studentStride` in `src/character/character.js`)
- 1.7 to 2.5 m/s (Phase 17: 1.45 to 1.95). Each student's pace is fixed for life: a bell around 2.1 m/s mixed with a little of the whole range, so 55% walk at 2.0 to 2.2 m/s, about 2% under 1.8, and 2.5% over 2.4 (600 students, mean 2.10).
- Stride lengthens with pace (0.62 + 0.6 × speed m, 1.64 m at 1.7 and 2.12 m at 2.5), so steps stay at 2.1 to 2.4 a second; the legs swing wider at a faster pace. The figure's legs cover the ground it moves over at every pace (measured against the stride to within 2%).
- Students slow for sharp corners within 2.5 m, to 80% on stairs and ramps, as they come to a seat or door, in crowds (as before), and when stopping for the player. Trip timing uses each student's own pace.
- The clock still runs at 5x; nothing in the change needed it to move.

**Asking a student where they are going** (`src/npc/conversation.js`, `src/npc/intent.js`, `src/ui/speech.js`)
- Walking mode only. Within 2.5 m, the nearest student the player faces (within about 49° of the view), on the same level, with no wall between, gets the prompt "E — Ask where they're going". One at a time; never in map view, menus, or help.
- Pressing E: a walking student walks on to a safe place to stop (not within 3 m of a door they are leaving or entering, not stepping in among chairs, level ground a step either way, room to get round them on one side), eases to a halt over half a second, and turns to face the player. If no safe place comes within 6 m (a long stair), they answer on the way.
- The answer is one sentence from fixed patterns, made from what the simulation has them doing: "I'm going to Leavey Library." (the real place, by its readable name), "I'm finding another way to Taper Hall." (rerouting), "I'm trying to get to …" (held up), "I'm about to head to …" (planning), "I'm studying here.", "I'm eating here.", "I'm taking a break.", "I'm hanging out here."
- The bubble sits above the student's head, follows them, and is hidden while they are behind a wall or off screen. It lasts 5 s. Walking more than 4 m away ends the conversation at once; either way the student carries on after 8 s at most, on the same trip from where they stopped, keeping any seat they were walking to. Asking again while they answer does nothing (no second bubble, no longer pause); asking someone else lets the first go; the same student is not offered again for 4 s. Switching to map view or opening help ends any conversation.

**Performance**

**Measured** on an Apple M5 MacBook Pro (16 GB), the real game in headless Chrome 158 with Metal (ANGLE), frame-rate limits off, 1280 by 760, at 12:18 (lunch, the busiest hour). The Phase 17 game (150 by default) was served from a copy of the previous commit and run alternately with this one on the same views and routes (`perf2.mjs` in the session's scratch folder): **walk** follows the real route from McCarthy Quad toward Pardee Plaza for 35 s; **plaza** walks from Associates Park to the Tutor plaza tables for 28 s, crossing every band; **crowd** stands among the Tutor tables for 10 s; **map** zooms map view from 120 m to 900 m and back over 12 s; **stress** sends everyone free within 160 m to Alumni Park and stands in the middle for 40 s (reported separately). Frame times are the time between frames; "students" is the CPU time of the students' whole update (thinking, route searches, figures, crowd) in a frame.

*Plugged in* (the target comparison: Phase 17 at its default of 150 against this phase's default of 400):

| Scene | Phase 17, 150: frame median / p95 / worst (ms) | Phase 17b, 400: frame median / p95 / worst (ms) | Change in median / p95 | Students' update avg (ms), 150 → 400 | Draw calls, 150 → 400 |
|---|---|---|---|---|---|
| walk | 5.10 / 6.40 / 12.1 | 5.00 / 6.30 / 12.0 | −2% / −2% | 0.32 → 0.30 | 254 → 224 |
| plaza | 4.10 / 5.30 / 11.3 | 4.50 / 5.50 / 10.0 | +10% / +4% | 0.32 → 0.47 | 267 → 318 |
| crowd | 4.00 / 4.30 / 7.9 | 4.30 / 4.70 / 7.9 | +8% / +9% | 0.32 → 0.50 | 284 → 384 |
| map | 4.70 / 5.30 / 9.8 | 3.90 / 5.00 / 9.1 | −17% / −6% | 0.31 → 0.23 | 191 → 185 |
| stress | 5.80 / 6.50 / 19.7 (23 gathered) | 5.20 / 6.30 / 19.3 (58 gathered) | −10% / −3% | 0.50 → 0.52 | 248 → 273 |

- **The target is met for ordinary walking** (at most +10% median and p95 at 400 over the old default): walking is 2% faster in both, because only 17 to 60 full figures are drawn instead of all 150. Approaching and standing in the busiest plaza come to +8 to +10% in the median and +4 to +9% at p95, inside the target but close to it: there the near band is full (40 near and up to 90 full figures), and the 120 or so students around are drawn and thought about.
- **On battery in Low Power Mode** (the laptop switched to it partway through the runs; every count of both versions was then run again under it, so these compare with each other but not with the table above; frame pacing is uneven in this mode and single runs vary by about 10%). Frame median / p95 in ms:

  | Scene | 17: 100 | 17: 150 | 17: 200 | 17b: 100 | 17b: 200 | 17b: 400 | 17b: 600 (stress) |
  |---|---|---|---|---|---|---|---|
  | walk | 11.2 / 14.6 | 12.0 / 15.3 | 12.9 / 15.8 | 11.5 / 14.4 | 11.7 / 14.7 | 11.0 / 14.1 | 11.8 / 14.8 |
  | plaza | 9.0 / 11.0 | 9.8 / 12.0 | 10.9 / 12.8 | 5.6 / 6.8 | 6.2 / 12.7 | 10.8 / 13.3 | 12.3 / 17.1 |
  | crowd | 8.9 / 10.2 | 9.2 / 11.3 | 10.9 / 12.5 | 6.6 / 8.5 | 8.9 / 10.8 | 11.1 / 13.7 | 14.0 / 17.8 |
  | map | 6.2 / 10.4 | 6.8 / 11.2 | 6.5 / 11.5 | 11.2 / 12.9 | 11.2 / 13.1 | 6.3 / 10.4 | 5.7 / 10.3 |
  | stress | 12.7 / 14.1 | 6.8 / 13.9 | 13.2 / 15.3 | 13.2 / 14.8 | 13.1 / 14.8 | 12.9 / 14.7 | 13.1 / 16.2 |

  With the processor slowed, walking at 400 still matches or beats the old default (11.0 / 14.1 against 12.0 / 15.3), but **standing in the Tutor plaza crowd at 400 is 21% slower in both median and p95 (11.1 / 13.7 against 9.2 / 11.3): the target is not met there on a slowed processor.** The students' update is what grows (4.2 ms a frame at 400 in the crowd against 1.9 ms at 150): about 110 students are thought about in full around the plaza. At 600 the crowd scene is 52% slower than the old default (14.0 / 17.8). The 17b map runs at 100 and 200 came out slower than at 400 and 600, which points to the mode's frame pacing rather than the students (their update was 0.5 to 1.0 ms there).
- **Spikes:** worst frames are the same as Phase 17's. The two fixed while measuring: a 138 ms frame when a student holding a phone was first drawn (the phone's shader is now compiled behind the menu), and a 155 ms frame on turning round after a jump, when 33 figures were drawn for the first time together (now two a frame). The slowest route search in the browser was 2.1 ms (one every 0.08 s; more only while each is quick); making figures takes at most 1.6 ms a frame (2.9 ms worst measured, after a jump).
- **Memory and churn:** figures are kept and reused (110 at most), so walking back and forth makes none; in the 40 s gathering 130 figures were made in all for 110 kept. Headless, the heap grows over the first campus day as plans are cached and stays flat on the second (above).
- Headless (no drawing), 400 students cost 0.18 ms a frame with the player standing on campus (most students light), 0.46 ms with everyone in full.

**Verification**
- *Tested* (`scripts/check-npc.mjs`, 129 checks, part of `npm run check`, about 80 s): defaults and presets; 600 stable, distinct looks; the pace distribution, stride and steps a second, the figure's legs against the stride, a wider swing when faster; 600 distinct, unshifted, walkable days; a ten-hour campus day with 400 students (2,143 trips, 2 late, nobody stranded, no seat with two people, nobody through a building or teleported, the longest heel-following 6 s, at most 3 leaving one place within a real second, memory levelling off apart from the bounded route cache); figures only near the player, kept and following their body; bands by distance with stand-in students, hysteresis at every boundary, no figure made only to be hidden, a figure prepared before the middle band, kept figures reused, the far fade, indoors at once, the caps in a crowd of 120, at most two new figures a frame, the figure limit, map view's limits, nothing drawn when hidden, clean removal; distant students walking their route at exactly their pace on the ground, and returning to full detail without a jump; asking (who is offered, nobody behind, farther, in map view, or through a wall; the truthful answer by name; a safe stop within half a second, facing the player; the 5 s bubble and 8 s pause; asking again; going on with the same trip and seat; walking away; switching; leaving walking mode; a seated student's answer; readable names); 600 students at noon. The other checks (`npm run check`) all pass, including the navigation checks at the new speeds.
- *Two campus days with 400 (scratch script):* the heap rises from 83 to 123 MB over the first day as the route cache fills, then stays between 123.2 and 124.0 MB over the whole second day.
- *Observed in the game* (headless Chrome, `?npc=400&time=12.3`): the prompt and the bubble ("I'm going to McCarthy Quad.") on a student who stopped and turned to the player, then walked on after 8 s; a sightline with full, middle, and plain figures; plain figures at the Tutor plaza from about 135 m; map view at 140 m with the crowd at the tables and no prompt. Pictures are in the session's scratch folder, not in the repository.

**Limitations and what is not done**
- **Busy places on a slow processor:** in the Tutor plaza crowd at 400 the students' update takes 0.5 ms a frame plugged in but 4.2 ms in Low Power Mode, and the frame time rises 21% over Phase 17's default there (8 to 10% plugged in). Thinking less often for middle-band students who are seated or standing would be the next saving.
- **600 (stress):** in Low Power Mode, crowds at 600 cost about 50% more than Phase 17's default; it is a stress setting, not a recommended one.
- Middle-band figures are the same detailed figures as near ones (about 21,000 vertices each) with cheaper animation and no shadow or lettering; a simplified middle figure would cut drawing further.
- Distant students glide along their route without steering round each other, so two far-off walkers can overlap until they come within 115 m. Nobody can see this: plain figures beyond 100 m are a few pixels high.
- Answers are about the next place only; students do not explain their day or talk to each other.
- The route cache is per student (routes differ by preference), so it rarely helps on the first day; it takes 4 to 8 kB a plan.
- Measured on one computer, an Apple M5 MacBook Pro with 16 GB, in headless Chrome with frame-rate limits off; slower computers and integrated graphics were not tested.

### Phase 17c: Faster campus time, and the electric scooter
**Status: implemented and tested; tried in the browser (headless Chrome, with and without students).** *Phase 17d raised the scooter's top speeds to 12, 20 and 30 m/s and replaced map view; the figures below are as built in 17c.* The campus clock runs at 8x (was 5x) and students walk 1.6 times as fast, so their days are unchanged. The player can summon an electric scooter with B and ride it in three modes.

**Clock and students** (`TIME`, `NPC` in `src/config.js`)
- `TIME.rate` and `NPC.rate` 8: a campus hour is 7.5 real minutes, a day three hours. `NPC.linger` 240 campus seconds (still 30 real seconds).
- `NPC.speed` 2.72 to 4.0 m/s and `paceShape` { typical 3.36, spread 0.192 }: exactly 1.6 times each student's Phase 17b pace (checked to 1e-6), so the order of paces and each student's identity are kept. 55% walk at 3.2 to 3.52 m/s, 2.0% under 2.88, 2.5% over 3.84, mean 3.37.
- Days: a walk's campus time is (route / pace) x rate, and pace and rate both grew by 1.6, so every one of the 600 days is identical to its 5x day (a check compares them all). Every gap still fits the real route.
- Stride `studentStride(v) = clamp(0.62 + 0.6v, 1.3, 2.6)`: 2.25 m at 2.72 m/s, 2.6 m at 4.0, about 2.4 to 3.1 steps a second. The leg swing widens more gently with stride (it had reached its cap below the new speeds).
- Following routes at speed (`src/npc/follower.js`): corners are eased from `max(2.5 m, 0.9 s of walking)` ahead; on stairs a student keeps 80% of their pace and never more than 2.4 m/s. "Going nowhere" is under 5% of the pace but never above 0.125 m/s, so creeping round a corner is progress for a fast walker too. When sliding along something that stands across the line, the second try walks round that side instead of going back to the line. Before this, a ten-hour day at 8x had 235 blockages and 116 students turning back; after it, none (the change was driven by one route piece through a picnic table that only slow walkers crept past).
- The walking network was rebuilt (`npm run nav`) because its walk test uses the slowest and fastest student pace: one connection more is usable.
- The player still walks at 3 m/s and runs at 8.

**Electric scooter** (`src/scooter/`, `src/ui/scooter-hud.js`, `SCOOTER` in `src/config.js`)
- `ride.js`: position, summoning, riding physics, modes; no drawing or keys, so it is checked in Node. `model.js`: the look. `scooter.js`: connects the ride, the model, the HUD and the rider. `walk-controls.js` gained `mount`, `dismount`, `riding`, and a riding frame; `main.js` routes B, E and R.
- **Summoning (B):** tries 1.6 to 8 m from the player, ahead of the view first, for a spot that is inside the map, not in a building, clear of walls by its radius plus 0.1 m, level under both wheels and both sides (within 6 cm), in sight of the player at knee height, and with no visible student within 1.3 m. It points the way the player looks. B again moves the same scooter. No spot: "No open ground for the scooter here". From map view, B first enters walk mode where the pin stands.
- **Mount and dismount:** E within 1.8 m, at about the same height, with nothing between. E has the scooter first; the student "Ask" prompt is hidden while the scooter's prompt is up. E while riding stops the scooter and steps the rider off to the left, right, back or front, wherever is open (else onto the deck's spot). Space dismounts with the player's normal jump, carrying the scooter's speed up to a running jump's 8 m/s; the scooter rolls on and stops at 3.5 m/s². Switching to map view dismounts first.
- **Modes:** Eco 6 m/s (2.2 m/s²), Sport 10 (3.2), Sports + 14 (4.2); 90% of the top speed after 2.8, 3.2 and 3.4 s. R cycles; the first ride is Eco and the choice is kept for the session. Changing down at speed slows at 3 m/s² to the new top.
- **Handling:** one speed along the heading. The acceleration eases toward what is asked (rate 9/s), so nothing jolts. S brakes at 7 m/s² (14 m/s to a stop in 2.1 s, 15 m) and after 0.35 s at rest backs up at up to 1.6 m/s. Letting go coasts at 0.9 m/s². Steering turns (1.2 + 2.2·min(1, v/1.5)) / (1 + v/5) rad/s: 1.2 on the spot, about 1.6 at 6 m/s, 0.9 at 14. The rider and scooter lean into turns.
- **The world:** the ordinary mover with radius 0.35, height 1.95, step up 0.15 (a curb), so walls, buildings, overhead things and the map's edge work as for the player. Ground 0.6 m ahead (plus a frame's travel) that rises or falls more than 0.3 m per meter (about 17 degrees), and more than a curb, is a wall: stairs (drawn as slopes) and ledges stop it; curbs and gentle ramps do not. Only the part of the move that got through keeps its speed: head on it stops, at a glancing angle it scrapes along and turns with the wall. Moves are cut into pieces of 0.25 m at most, and contact with students (`population.contact`, as running) is checked after each, so nobody is passed through at 14 m/s even at the 20 fps frame cap.
- **View:** the camera turns with the scooter and, 1.5 s after the last look around, swings back behind the rider. First person works. Help freezes the ride.
- **Looks:** a generic stand-up scooter: battery deck with grip tape and cardinal side stripes, small solid wheels with fenders, folding stem with cardinal and gold bands, T bar with grips, brake levers and a small display, headlight and tail light, kickstand when parked (it leans onto it). Wheels turn with the ground covered; the bar turns with the steering. The rider stands one foot ahead of the other, hands on the grips, leaning in a little (`scooter` activity in `src/character/animator.js`). It pops into place when summoned.
- **On screen:** "Press B for electric scooter." at the bottom for the first 45 real seconds of exploring (hidden early once the scooter is summoned); "E Ride scooter" in reach; "E Get off  Space Jump off" while riding; a panel at the bottom left with the mode, three pips, mph and m/s, and "R change mode"; the hint line shows the riding keys when the pointer is free. Help lists B, E, W/S, A/D, R, Space.

**Verification**
- *Tested* (`scripts/check-scooter.mjs`, 49 checks, part of `npm run check`): modes and top speeds, never exceeded; smooth acceleration; changing mode both ways at speed; braking, no rolling back, the wait before reversing, coasting; steering by speed and on the spot; 14 m/s into a wall (stopped at it), at a glancing angle (scrapes along), into a building from 16 directions (never inside); a stair and a 1 m ledge refused; a 12 cm curb up and down at a crawl and at speed; a 1 in 12 ramp; the map's edge; someone who cannot move, head on and to one side, at 60 and 20 fps; summoning (ahead, in reach, again moves it, never through a wall, refused inside a building or onto people, refused while riding); stepping off on the open side; mode kept; jumping off and rolling to a stop. On campus: summoned at the start; every steep stair surface ridden at from below (15) and none climbed; four minutes at full speed with patterned steering, never in a building or off the map.
- `scripts/check-npc.mjs` (131 checks) checks the 8x paces and the same days, the follower on every connection at both ends of the pace range, and a ten-hour day at 8x: 2,142 trips, 2 late, 0 blockages, 0 turned back. `check-time` checks 8x; `check-nav` passes with the rebuilt network.
- *In the browser* (21 + 8 scripted steps, all passing, no page errors): the message in map view; B from map view into walk mode with the scooter 1.6 m away; B again moves it; E on, prompts and panel; Eco to 6.0 m/s, R while moving to Sport 10.0 and Sports + 14.0; down to Eco from 14 eased (at most 3.2 m/s²); braking from 11.2 m/s stopped in 1.65 s and reversed only after; mode kept; 14 m/s into steps by a building: stopped, never inside; E off, parked, rider 0.65 m away; Space off with a 1.05 m jump, the scooter stopping 3.1 s later; help froze the ride; first person; Tab to map view got off. With 400 students: the message gone at 45 s and B still working; facing a seated student with the scooter in reach only "Ride scooter" showed and E got on without asking; with only the student in reach E asked. A scratch run into 30 real students at full speed: none passed through (closest 0.60 m, the contact distance), 66 pushed aside.

**Limitations**
- The parked scooter is not solid: the player and students walk through it. Students do not see a scooter coming and step aside early; they are pushed past.
- Terraces reached only by stairs cannot be ridden onto. The 45-second message counts real time while exploring (including time with help open).
- The Phase 17b performance figures were not remeasured at 8x; faster walkers mean slightly more route following per second near the player.

### Phase 17d: Faster scooter, a starting map, and the drone
**Status: implemented and tested; tried in the browser (headless Chrome).** The scooter's modes are about twice as fast. Exploring begins on a full-screen 2D map that asks where to begin. Tab turns the player into a drone instead of the old overhead map view (`src/controls/map-controls.js` is gone).

**Scooter speeds** (`SCOOTER` in `src/config.js`, `src/scooter/ride.js`)
- Eco 12 m/s (accel 5 m/s²), Sport 20 (7.5), Sports + 30 (10.5): 90% of top speed after about 2.4, 2.7 and 2.9 s. Brake 10 m/s² (30 m/s to a stop in 3.1 s, 47.5 m); coasting 1.4; changing down at speed eases at 5 m/s² (Sports + to Eco in 3.7 s). R, mode memory, B, E and Space are unchanged; the panel shows mph and m/s (30 m/s reads 67 mph).
- Steering fades more slowly with speed (`turnFade` 8) so the faster modes still corner.
- Stairs and ledges at speed: the ground ahead is sampled every 0.3 m out to 0.6 m plus a frame's travel, and any 0.6 m stretch that rises or falls more than a curb (and more than 0.3 m per meter) stops the scooter. The single look-ahead probe it replaced could step over a short stair at 30 m/s. Moves are still cut into 0.25 m pieces with a contact check after each, so walls, buildings, students and the map's edge are never passed through, checked at 60 and 20 fps (the frame cap).
- Walking and running (3 and 8 m/s) and the students' paces are unchanged.

**Starting map** (`src/ui/start-map.js`, `src/start-map-labels.js`, `src/spawn.js`)
- Flow: menu → **Explore campus** → fade to dark → the starting map → click → the player stands there in walk mode → the map fades (0.35 s) and the intro screen dissolves (0.7 s). No confirmation step. The clock and the scooter message's 45 s start only once the player is standing on campus.
- Drawn on a 2D canvas from the files the corner map uses (`surroundings.js` now keeps them: `ready`, `data`), in the corner map's colors: lawns, plazas, water, streets and paths by their width, buildings. Everything outside the playable bounds is dimmed; the bounds have a dashed gold outline. North arrow, scale bar, legend, credits.
- Names: buildings from `discovery-places.js` (USC's names; statue bases named for the statue), residence halls in blue, named lawns, plazas and areas in green italics, USC Village and Exposition Park in gold, street names along their longest straight stretch in view. Names are placed most important first, never overlapping; a crowded name may move a little above or below its place. Small buildings are named only when zoomed in.
- Pan by dragging (more than 5 px of movement makes a press a drag, never a choice); zoom with the wheel or pinch about the pointer (0.12 to 6 pixels a meter), the + / − / whole-campus buttons, or + − 0 and the arrow keys. The view can be moved up to 900 m past the bounds.
- Pointing shows a tooltip with what is there and whether a start works ("Click to start here", "…just beside this spot", or the reason not).
- **Validation** (`spawn.js`, the game's own checks): outside the bounds (or within 3 m of them), in a water polygon from `water.geojson`, inside a building (`collision.buildingAt` at standing height), or where the ordinary walker would be pushed aside (a wall, rail, bench, table, statue or fountain edge) is refused. A refused spot is moved to the nearest good one on rings of 0.4 to 3 m; farther than that a message says why ("That is inside Doheny Memorial Library. Choose open ground: a path, lawn or plaza.") and the map stays open. The player faces the direction with the longest clear view (16 directions, up to 40 m).

**Drone** (`src/drone/`, `src/ui/drone-hud.js`, `DRONE` in `src/config.js`)
- `flight.js`: how it flies, no drawing or keys (checked in Node). `model.js`: a generic quadcopter (cardinal shell with a gold stripe, X arms, motors, spinning two-blade props with a blur disc, white front and red rear lights, a camera gimbal, skids). `drone.js`: the transformation, the camera, mouse look and the HUD. `main.js` decides when.
- **Tab** in walk mode: riding, the player steps off and the scooter stays parked. A gold ring expands, the person shrinks away and the drone rises from chest height to 2.6 m above the feet (0.7 s). The pointer stays captured.
- **Flying:** W A S D level, relative to the view; E up, Q down; Shift faster. Level speed 9 m/s (24 with Shift), climb 4 m/s (9). The velocity eases toward what is asked (rate 2.4 per second speeding up, 4 slowing, 4 vertically): 90% of speed in 0.95 s, slowing to 10% in 0.57 s. It tilts into its motion. Mouse look while the pointer is captured; V switches the camera behind it (3.2 m back) and its own first-person camera.
- **Collision:** a body 0.4 m in radius and 0.3 m tall, moved in steps of at most 0.2 m, using the walker's height-aware collision at its own height: walls and buildings stop it unless it is above their top, raised surfaces' sides stop it, it rests on whatever is below (ground, terraces, roofs) with 0.25 m of air, never passes through anything overhead, never goes above 120 m (about 400 feet), and stays 1 m inside the map's edge. Velocity a wall took away is removed. Below head height it is pushed round students (each a post 1.85 m tall) rather than through them.
- **Landing (Tab):** `spawn.js` looks for good ground below the drone's underside, or within 3 m. Found: the drone glides there (0.5 to 2.6 s), the person grows back as it shrinks away, and walk mode resumes facing the same way, keeping first or third person. Not found (a roof, water, the map's edge): it stays a drone and says why ("No safe ground below (over Doheny Memorial Library). Fly over a path, lawn or plaza, then press Tab.").
- **Keys as a drone:** E only climbs (never gets on the scooter or asks a student); R does nothing; B lands and then summons the scooter; H opens help, which freezes the drone. The help overlay, the intro's controls panel, the mode button ("Drone (Tab)" / "Land (Tab)") and the hint line describe the drone; nothing mentions map view.
- **Around it:** the corner map follows the drone, wider (320 m) while flying and on the scooter; place names are announced while flying below 25 m. Students are drawn by their distance from the camera. The camera's near plane moves out a little with height (0.1 to 0.8 m).

**Verification**
- *Tested* (`scripts/check-drone.mjs`, 44 checks, part of `npm run check`): level speed and smooth easing, Shift, W following the view, slowing quicker than speeding up, E and Q, resting just above the ground; a 6 m wall stops it at 3 m and at full speed at 60, 20 and 10 fps; at 8 m it clears the wall and the 12 m hall stops it; at 14 m it flies over; it settles on a roof and a terrace; a terrace's side stops it low; it flies under a lintel and cannot climb through it; never above 120 m; never off the map in four directions at full speed and 20 fps; one 0.25 s frame at full speed against a wall; a person stops it low and it passes over above head height. Spawn finder on the yard: open ground, inside a building (with its name), beside a building, a click just inside a wall snapped out, water refused and its edge snapped, a bench, outside the map, at the edge, onto a terrace from above, on a wall. On campus: the usual start is good; a 23 m grid over the whole map (3,792 clicks) never put anyone inside a building, in water, or more than 3 m from the click (3,079 accepted, 378 of them snapped; 712 refused as buildings, 1 as water); two minutes of low, fast flight at 20 fps never inside a building.
- `scripts/check-scooter.mjs` (53 checks) at the new speeds: top speeds, never exceeded, 90% times, mode changes both ways, braking from 30 m/s, walls and buildings head on and at an angle at 60 and 20 fps, a short stair at full speed and 20 fps, the map's edge, people.
- *In the browser* (`?npc=60`, 11 + 30 scripted steps, all passing, no page errors): Explore campus opens the map with the prompt; the wheel zooms about the pointer; a drag pans and does not choose; pointing at Doheny names it and says it cannot be used, and clicking it (with a 3 px wobble) is refused with its message; clicking outside the bounds is refused; pointing at open ground says it can be chosen; one click put the player exactly there in walk mode 1.5 s later, with the scooter message on and its time at zero; the message was still up at 44 s and gone at 45.4 s. Tab started the transformation, then the drone flew with the person hidden and the panel and button changed; held E climbed 5.9 m, held Q descended; W flew toward the view, speeding up and slowing smoothly; Shift reached 23.7 m/s; with help open the drone held still; flying low and fast at Doheny it stopped at the wall (z 74.2; the wall is at 73.8); at 50 m it flew over; it settled on Doheny's roof and Tab there refused with the message; 120 m held with the panel showing the limit; the east edge held at 500.0; Tab over open ground landed and the player stood on safe ground. E as a drone beside the scooter only climbed; beside a student it asked nothing; B as a drone landed and summoned the scooter. Sports + reached 30.0 m/s (90% in 2.9 s; panel "67 mph 30.0 m/s") and braked to a stop in 3.1 s; riding into Doheny at speed never went inside; Tab while riding stepped off, parked the scooter and flew.

**Limitations**
- Pointer lock could not be exercised in headless Chrome (it refuses it); the code keeps the lock when turning into the drone and does not ask for it again on landing if it is still held, but this was not observed in a real window.
- The drone does not collide with trees (they have no collision for anyone) and can fly through their crowns.
- A refused landing over a large roof needs the player to fly off it; the drone does not search farther than 3 m.
- There is no way back from the starting map to the menu; reload the page.
- The water check uses the map's water polygons (22 of them); water drawn without one is not refused as water.

### Phase 17e: Glass HUD, a clean start, and safer landings
**Status: implemented and tested; tried in the browser (headless Chrome).** Three fixes after Phase 17d.

**Liquid-glass HUD** (`src/ui/glass.js`, `hud.js`, `scooter-hud.js`, `drone-hud.js`)
- One shared look for the gameplay HUD's panels: a translucent neutral tint (rgba(18,20,26,.5)) under a soft white sheen, backdrop blur 18 px with a little saturation and darkening, a thin light rim brighter on top, a soft shadow, 16 px corners on panels, 12 px on notices, pills for the hint line, the E/Space strip, the clock and the mode button. Without backdrop blur the tint becomes nearly solid (rgba(24,26,32,.86)). Text has a faint shadow so it reads on bright pavement and at night.
- Keys are quiet glass keycaps (thin rim, deeper bottom edge, no hover, no pointer), not bright yellow, so they read as hints rather than buttons. The hint line shows its keys as keycaps (W A S D, Space, Tab, E / Q…) with small dots between phrases.
- Muted accents instead of gold: the scooter's mode name and pips take a calm color per mode (sage for Eco, sand for Sport, rose for Sports +), which also tells the modes apart; the drone's height bar is white, rose at the limit; a rose dot marks the drone's notices and the mode button. Only the mode button and the corner map's buttons are clickable; the mode button lightens on hover and presses in.
- The hint, the scooter's prompt and message, and the drone's notices are stacked in one bottom-middle column, so they never overlap. Below 880 px wide the column keeps clear of the bottom-left panel and wraps (each phrase of the hint kept whole); below 700 px it moves above the panel and the credits move beside it.

**No flash of the opening screen** (`src/deploy.js`, `ui/intro.js`, `ui/start-map.js`, `index.html`, `main.js`)
- *Cause:* the starting map faded in over the opening screen, which stayed in its menu state with only its dark fade layer (which sits under the title and buttons) darkened. After a click, the map faded away first, uncovering the menu (title, Explore campus, credits) at full strength for about 0.35 s, and only then did the opening screen fade out over the game for 0.7 s.
- *Fix:* Explore campus now puts the opening screen in a new `covered` state (title, buttons, credits and caption fade out as the dark fade comes up), the starting map fades in, and once the map actually covers the screen (its real opacity, not a timer) the opening screen is removed for good. A choice then runs `deploy.js` in order: the player, camera, grass (built at once for the spot), trees and students are put at the spot behind the map; two frames are drawn there; the map fades away onto the world (the HUD fading in with it); only then does play begin, with the clock and the scooter message's 45 seconds. One deployment at a time: extra clicks are ignored; an invalid spot is refused with its message; a failure hands the map back. A click while the map is still fading in waits until it covers the screen. The map's fade-out also waits on its real opacity.

**Landings** (`src/spawn.js` `landing()`, `drone/drone.js`, `drone/flight.js`, `main.js`)
- Found by testing: the drone could choose ground under an arcade or overhang it was flying above (and glide through it); a spot was not checked for head room under decks; at the map's edge, where the drone stops, landing was refused instead of moving inward; it could put the player on a student; the take-off rose to head height even under a low ceiling; the camera jumped about a meter as the walker took over (the drone's camera lagged its glide in height and distance, and the first frame used the default pitch); a Tab during the take-off was lost; and (in the new start-of-play code, caught by its check) a step that failed at once left the deployment stuck.
- Rules now (also for starting spots where they apply): inside the bounds by 3 m (a point just past the margin is moved inward if that is within reach), not in water, not in a building at standing height, not pushed by a wall or furniture, at least the player's height of head room under any surface, nobody standing within 0.65 m; for a landing also at or below the drone's underside, nothing overhead between the spot and the drone (surfaces and solids), and a clear way across at the drone's own height to a spot to one side. Within 3 m; otherwise it stays a drone with the reason (building, water, edge, something overhead, someone standing, no room).
- The glide moves across first (if the spot is to one side), then down, starting and ending at rest; the drone's speed is dropped at once and the walker starts still. The camera eases from the drone's framing to the walker's (distance, aim, pitch within the walker's limits) and follows the glide exactly, so the walker's camera starts where the drone's ended. The take-off rises only as far as anything overhead allows. A Tab during a take-off, landing or growing back is done when it ends (a second cancels it). V is ignored while the drone takes off or lands.

**Verification**
- *Automated (Node):* `scripts/check-deploy.mjs` (19 checks, in `npm run check`): the order place, settle, reveal, begin; the world revealed only after placing and drawing; play only once uncovered; a second click ignored, ten clicks during a slow settle give one deployment, after it more clicks do nothing; invalid choices do nothing; a failure in place or settle hands back and a new choice works; `index.html` has the covered state hiding title, buttons, credits and caption under the fade; main.js covers, shows the map, then dismisses the opening screen, never brings it back during deployment, and starts play only in begin. `scripts/check-drone.mjs` (64 checks) adds landings on the test yard (just above ground, 110 m, roof middle refused with its name, roof edge down beside, under and over an arch, a terrace and beside it, a bench, water and its edge, the edge and a corner of the map, someone standing, a wall's top, and an 11,618-landing sweep at three heights all standing on good ground) and a campus grid of 21,060 drone positions at three heights: 16,182 landings, every one standing still on good ground with head room, below the drone, within 3 m, nothing overhead between; refused 4,845 over buildings, 19 covered, 10 water, 4 no room.
- *Automated (browser):* `scripts/check-browser.mjs` (77 checks; `npm run check-browser`, not in `npm run check`; passed three runs in a row): at normal speed and with the CPU slowed 6 times, the opening screen is removed once the map covers, an invalid click is refused, three quick clicks deploy once at the spot, the opening menu shows in no frame after the click, no frame uncovers the world before the camera is at the spot, and the scooter message starts with play. Landings: just above open ground, from 100 m, flying fast, climbing, descending, over a tree, over a table, over stairs, onto a terrace, at the east edge (moved inward), each standing on good ground with head room, within 3 m and below the drone, still half a second later, with the person shown, the drone hidden, one drone and one scooter in the scene, and the flight panel gone; resting on Doheny's roof and deep under a Coliseum overhang refused with the reason; six quick Tabs settle cleanly; first person carries over with the camera at eye height; the camera moves under 0.35 m as the walker takes over; Tab while riding parks the scooter, and after landing E rides again; help during a landing freezes it and closing it lets it finish; no page errors.
- *Observed in the browser* (screenshots in the session's scratch folder): the glass HUD riding in daylight and at 10:30 p.m. at 1280 by 800, walking and riding at 760 and 640 px wide, and the drone panel with a notice over a bright roof; no overlaps measured between the panel, the prompt, the hint, the message and the credits at any of these sizes; no console errors. A frame-by-frame probe of the old start showed the menu fully visible for about 0.35 s and fading for 0.7 s after the click; after the fix, 0 in every frame, also when clicking the instant the map appears.

**Limitations**
- Pointer lock still cannot be exercised in headless Chrome; losing it around a transition was checked only in that it releases held keys (unchanged).
- The glass look relies on `backdrop-filter` and `color-mix()`; browsers without them get the nearly solid tint, and the accents without their soft glow.
- A Tab pressed during a take-off is carried out when the drone is ready, which can surprise someone who pressed it by accident.

### Phase 17f: Clearer glass, a shorter scooter message, and the Cinematic Arts complex
**Status: implemented and tested.**
- **Glass HUD more translucent** (`src/ui/glass.js`): the tint drops from rgba(18,20,26,.5) to .24, with a lighter sheen, a 12 px blur that darkens the background less (brightness .9, saturation 140%), a slightly brighter rim, and a stronger text shadow (a 1 px shadow plus an 8 px halo) to keep text readable on bright pavement. The no-blur fallback drops from .86 to .74.
- **"Press B for electric scooter."** shows for 10 real seconds after play begins, down from 45 (`SCOOTER.announce` in `src/config.js`).
- **School of Cinematic Arts** (`src/landmarks/cinema.js`), from Look Around stops around the complex (reference only), USC's footprints and column outlines, the aerial photo and the LiDAR. Details are in LANDMARKS.md, "School of Cinematic Arts".
  - Every building now has eaves with rafter tails, a frieze, string courses and blind arches.
  - The courtyard's south side is closed by a wing over a vaulted, lantern-lit passage.
  - One-storey arcades with a balustrade run along both sides of the courtyard.
  - The entrance pavilion moved onto the courtyard's axis and is now an open hall, between gated screens.
  - The plaza in front has its banded paving and the star the Hollywood Chamber of Commerce gave the school in 2009.
  - Three lettered gateways close the lanes.
  - About 31,000 more triangles in the buildings (398,685 to 429,987).
- **Verification**
  - *Automated (Node):* the full `npm run check` passes. `check-collision` has 405 checks (was 391); the 14 new ones walk the real mover through the pavilion's three arches, both aisles of the south passage, along a courtyard arcade and in through an arch, and through the three gateways, and confirm that the gated screens, an arcade pier and a shut side gate block. `npm run nav` was rebuilt: no walkway changed, and nine SCA courtyard doors became unresolved (see LANDMARKS.md).
  - *Observed in the browser:* the model was rendered beside the photographs from stops 87, 277, 154, 85 and 30. The star lands where both photographs show it. The glass HUD was checked by day and at night at 1280, 760 and 640 px wide: no overlaps and no console errors.

### Phase 18: Multiplayer
**Status: built and verified locally; not deployed.** One shared public campus on one server, for up to 100 players. Full description, settings, deployment and measurements: README, *Multiplayer*.

- **Server** (`server/`): one Node process using `ws`. Protocol version 2 (`src/net/protocol.js`) sends compact integer arrays. The server issues signed guest credentials (HMAC; `MP_SECRET`); if the same guest connects twice, the newest connection wins; a dropped player is kept for 60 s. It enforces capacity, origins, message size and rate limits, and closes stale connections.
- **Who decides what:** browsers move their own player and report 15 times a second. The server checks map bounds, height range, speed (an allowance that refills, per mode, horizontally, up and down), the order of mode changes, mounting a scooter (within reach) and summoning one (near its owner), and corrects reports it cannot believe. Corrections carry an id; a browser that ignores them is disconnected. Walls are not checked, as documented.
- **Looks:** generated by the existing student generator, versioned, and assigned or checked by the server. No two connected players share a visible look; conflicts are resolved and saved to the browser. **New appearance** is broadcast to everyone.
- **Interest:** a 50 m grid, bands at 60, 150 and 300 m with a 25 m margin, update rates of every 1, 3 and 8 broadcasts, crowd caps (the nearest 24 at the full rate, the nearest 60 at the middle rate), and each browser's set worked out again every 3 broadcasts. Each player's update is encoded once per broadcast.
- **Shared campus students** (`server/students.mjs`): the server runs the game's own population (`src/npc/population.js`, unchanged rules) once, headless, on the shared clock, over a plain campus world precomputed with the spawn grid (`server/data/campus.json.gz`: outlines, walkable surfaces and ceilings, no meshes). Detail is spent near any player, and students keep their distance from every player. Each browser gets the outdoor students within 200 m (650 m from the drone; a 20 m margin before removal; at most 160), every 2, 5 or 10 broadcasts within 45, 100 and 200 m, and only when an entry changed. An entry is `[number, x, y, z (cm), heading (mrad), state + 16 × activity, seat + 1]`. The seat is an index into `furnitureSeats()`, which is the same on both sides, and each entry is encoded once per broadcast. Browsers draw them with the usual figures, bands and table things (`src/multiplayer/remote-students.js`), interpolated like players, with the state changing when its update is reached. Asking (`ask` → `said`) is checked on the server (reach, level, one question a second) and the student listens for everyone. With `MP_NPC=0`, or offline, or after a lost connection, each browser runs its own students as before.
- **Spawning:** the game's own spawn finder decides where players may be put down. It is either precomputed into a grid at build time (`npm run spawn-grid`: 0.5 m cells, lower levels under decks kept, checked against the finder: no grid spot is one the finder refuses) or run over the full campus world. Nobody is put down within 0.7 m of another player.
- **Browser** (`src/net/`, `src/multiplayer/`): a connection that reconnects by itself, with the same server clock and offset as before; other players shown about a tenth of a second behind; merged, skinned figures built within a per-frame time budget; simple figures beyond 160 m; name tags; pooled scooter and drone models with parts joined by material; shadows only for the nearest few. The campus clock follows the server online. Students: the server's while online; a browser's own (placed afresh when the time jumps) otherwise.
- **Small server (Fly.io, 512 MB):** the Dockerfile and fly.toml set up one machine. The spawn grid replaces the 280 MB world build. The memory sizes are capped, slow browsers have a per-connection send limit of 128 KB (closed at 512 KB), and gzip copies of the site's files are sent.
- **Checks:** `npm run check-multiplayer` (169 checks, also in `npm run check`), `npm run check-browser-multiplayer` (46 checks in real browsers, including two players seeing the same 20 students in the same places, a median of 0.00 m apart, and asking one), `npm run load-test` (100 simulated players), `scripts/check-render-crowd.mjs` (frame times in a crowd).
- **Measured** (Apple M5): with 100 players, the server's memory peaked at 87 to 125 MB, CPU was 9% of one core, and each update round took 3.5 ms on average; each browser received at most 21 KB/s. With the 400 students on the server: memory 174 to 194 MB, CPU 32% of one core, update rounds 17 ms on average (25 ms p99), each browser 20 KB/s on average and 25 KB/s at most. A browser with 99 players around it and 400 students kept 60 fps (4.2 ms of the game's work per frame, 930 draw calls).
- **Not yet:** markers on the minimap, server-side wall checks, testing on a deployed server.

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
- **Lighting:** the default look is sun from the southwest around 4 p.m. for long, warm shadows. This is the starting time of the campus clock (Phase 12); the rest of the day and night keep the same warm, slightly stylized feel.
- **UI:** minimal. The minimap with its north mark top right, with the small campus clock and the mode toggle in a row under it; attribution bottom right; and brief place names near the top as places are reached. Planned: a Bike toggle. Landmark buttons were dropped.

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
