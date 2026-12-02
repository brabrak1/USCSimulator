# USC Simulator

A 3D model of the University of Southern California's University Park campus that runs in a web browser. You can fly over it like a map or drop in and walk around at street level as a student.

It is an unofficial fan project, not affiliated with or endorsed by USC.

## What you can do

- **Fly over campus** in map view, covering the main campus, USC Village, and the Coliseum area (about 1.1 km by 1.8 km).
- **Walk around** in third or first person. Buildings block you, you can jump, and you can climb the steps of Doheny Library.
- **See real places.** Buildings stand on their real footprints, and trees stand where USC's tree inventory records them, in the recorded species.
- **Recognize landmarks.** About twenty buildings are modeled by hand from photographs, including Doheny Library, Bovard, Tutor Campus Center, Heritage Hall, USC Village, Fertitta Hall, Leavey Library, Cinematic Arts, and the Bloom Football Performance Center. Six statues stand on their pedestals, Tommy Trojan among them.
- **Meet a few students.** Eight generated students walk between buildings and plazas around Hahn Plaza, each with their own look and pace.
- **Watch a short intro tour** while the campus loads.

Everything works with a laptop keyboard and trackpad. Phones and tablets are not supported.

## Controls

| | Map view | Walk mode |
|---|---|---|
| Move | W A S D or arrow keys | W A S D or arrow keys |
| Faster | Shift | Shift (sprint) |
| Up / down | E / Q | Space (jump) |
| Look | Click and drag | Click to capture the pointer, then move a finger |
| Zoom | Two-finger scroll or pinch | |
| Other | Double-click the ground to walk there | V switches third and first person; Esc releases the pointer |

**Tab** switches between map view and walk mode. **H** shows the controls.

## Run it on your computer

You need [Node.js](https://nodejs.org) (a recent LTS version).

```sh
npm install
npm run dev
```

Then open the address it prints, usually http://localhost:5173.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the local development server |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves the built site locally |
| `npm run check` | Runs the automated checks (tree data, movement, survey) |
| `npm run check-movement` | Runs only the movement checks |
| `npm run nav` | Rebuilds the walking network for future characters (`public/data/nav.json`) |
| `npm run check-nav` | Runs only the navigation checks and lists the routes walked |
| `npm run check-appearance` | Runs only the student appearance checks |
| `npm run check-npc` | Runs only the campus student checks, with a summary |

Adding `?stats` to the page address shows frame rate, `?debug` exposes developer tools in the browser console, `?aerial` lays an aerial photo over the ground, `?nav` shows the walking network, building doors, and a route tester, `?students` opens a preview of twenty generated students instead of the campus, and `?npc=0` turns off the students who walk around campus (`?npc=5` sets how many).

### Commands that need extra files

- `npm run fetch-osm` and `npm run fetch-usc-gis` download the map data again. The data is already saved in `public/data/`, so you only need these to refresh it.
- `npm run statues` and `npm run survey` need source files that are not in this repository (a supplied statue model and a USGS LiDAR survey). The survey step also needs Python. Their results that the app uses are already in `public/`.
- The survey part of `npm run check` is skipped, with a message, until the survey tools have been set up. The other two checks run anywhere.

## How it is built

- [Vite](https://vite.dev) and [Three.js](https://threejs.org) in plain JavaScript. No framework and no 3D modeling program.
- Map data is downloaded once and saved as files. The running site never calls an outside map service.
- Ordinary buildings are raised from their footprints with brick walls, windows, and roofs. Landmarks are built in code from a shared kit of parts (walls with openings, columns, tile roofs, towers, stairs).
- Each source file does one job.

```
index.html          loading screen and menu
src/                the app
  landmarks/        hand-built buildings, statues, and the kit they share
  character/        the student: shape, look, and animation; the catalog and generator for other students' looks
  player/           movement: walking, gravity, jumping, stairs
  nav/              walking network, doors, and routes for campus characters
  npc/              the students who walk around campus: decisions, route following, personal space
  controls/         keyboard, cameras, collision
  vegetation/       trees, lawns, and planting beds
  ui/               on-screen controls and the intro
public/data/        saved map data
public/models/      statue files
scripts/            data downloads and checks
survey/             offline LiDAR processing (reference only)
```

## Documentation

- [SPEC.md](SPEC.md): the full specification, what each phase built, and the roadmap.
- [LANDMARKS.md](LANDMARKS.md): the evidence behind every hand-built landmark, reference photo sources and licenses, and what is still estimated.
- [LAMP-RESEARCH.md](LAMP-RESEARCH.md): research into where campus lamps really stand, for the planned night lighting.
- [survey/README.md](survey/README.md): how the LiDAR survey was processed.

## Status and roadmap

Built so far: buildings, ground, lighting, trees and planting, hand-built landmarks, fountains, statues, the intro, the walking character with jumping, a tested walking network with surveyed building doors, and a first small group of eight students walking around Hahn Plaza.

Known gaps: the Coliseum and Mudd Hall are not yet modeled by hand, the ground is flat, and most stairs other than Doheny's are solid rather than climbable.

Planned, in order: more walkable stairs, fuller grass, a campus clock with day and night, lamps at their real locations, a minimap and place-name titles, a rideable bicycle, more students with daily routines, and multiplayer. Details are in [SPEC.md](SPEC.md).

## Data and credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the Open Database License.
- Building footprints, door locations, trees, fountains, and landscape areas from USC Facilities Planning & Management's public GIS layers.
- Roof-height reference measurements from the USGS 3D Elevation Program (LiDAR) and a USDA NAIP aerial photo. These are used for checking only and are not drawn by default.
- Statue figures are derived from a supplied 3D model whose license is not stated. Their provenance is recorded as unknown in [LANDMARKS.md](LANDMARKS.md).
- Reference photographs were used to model landmarks and are not included in this repository or the published site.

No license has been chosen for this project's own code yet.
