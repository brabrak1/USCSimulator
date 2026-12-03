# USC Simulator

A 3D model of the University of Southern California's University Park campus that runs in a web browser. You can fly over it like a map or drop in and walk around at street level as a student.

It is an unofficial fan project, not affiliated with or endorsed by USC.

## What you can do

- **Fly over campus** in map view, covering the main campus, USC Village, and the Coliseum area (about 1.1 km by 1.8 km).
- **Walk around** in third or first person. Buildings block you and you can jump. You can climb the grand stair of the Tutor Campus Center to its terrace and upper arcade, the courtyard stairs of Dauterive Hall, and the steps of Doheny Library and the Alumni House, and walk under Dauterive's arcade.
- **See real places.** Buildings stand on their real footprints, and trees stand where USC's tree inventory records them, in the recorded species.
- **Recognize landmarks.** About twenty buildings are modeled by hand from photographs, including Doheny Library, Bovard, Tutor Campus Center, Heritage Hall, USC Village, Fertitta Hall, Leavey Library, Cinematic Arts, and the Bloom Football Performance Center. Six statues stand on their pedestals, Tommy Trojan among them.
- **Share the campus with students.** 400 generated students each live their own day on the campus clock: classes in real buildings, lunch at the Tutor and Village tables, study periods, breaks on the benches, an evening out, and home again. They head off between classes at their own pace (1.7 to 2.5 m/s, most about 2.1), sit down to eat, study or check their phones, step round each other, and give way (or stagger) when you walk or run into them. Nearby students are drawn in full; farther away they become simpler figures, and beyond 180 m they are not drawn but still keep to their day.
- **Ask a student where they are going.** Walk up to a student (within about 2.5 m, facing them) and press **E**: they stop somewhere safe, turn to you, and say where they are really headed ("I'm going to Leavey Library.") or what they are doing ("I'm studying here.").
- **Watch the day go by.** A campus clock runs five times as fast as real time, starting at 4 p.m.: a campus hour is twelve real minutes, and a whole day about two hours. (Walking and animation always run at real speed.) The sun sets, the sky turns through twilight to a moonlit night with stars, and dawn comes round again. Slow clouds drift overhead, white by day, warm at sunset, and dim at night.
- **Keep your bearings.** A map in the top right corner shows nearby buildings, paths, lawns, and plazas with your position and facing, and the name of each building or place appears briefly as you reach it.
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
| Other | Double-click the ground to walk there | V switches third and first person; E asks the student you face where they are going; Esc releases the pointer |

**Tab** switches between map view and walk mode. **M** hides or shows the corner map and **N** makes it larger or smaller. **H** shows the controls; the campus clock stops while they are open.

## Campus students

**How many.** 400 by default. Add `?npc=` to the address to change it: `off` (0), `light` (100), `medium` (200), `default` (400), `stress` (600, for testing), or any number up to 600. Student number *n* is always the same person with the same look and day, whatever the number.

**What is drawn, by distance from you** (walk mode):

| Distance | What you see | How they are simulated |
|---|---|---|
| Under 45 m | The full figure, animated every frame, with shadows for the nearest | In full: steering round people, stairs, collisions |
| 45 to 100 m | The same figure, animated less often, no shadow | In full |
| 100 to 180 m | A simple figure in the student's own colors, all of them drawn together | Along their route, checked less often (beyond 115 m) |
| Over 180 m | Nothing | Along their route, keeping to their day |

Each band is left a few meters farther out than it is entered, so nobody flickers at a boundary; distant figures fade in, and full figures are made before a student comes close. Map view uses its own, smaller distances measured from the camera.

**Asking.** In walk mode, face a student within about 2.5 m and press **E**. They stop where it is safe (not on a stair or in a doorway), turn to you, and answer for five seconds. Walk more than 4 m away and they carry on at once; either way they carry on after eight seconds at most, on the same trip, keeping any seat they were heading for.

**Speed.** Each student has their own walking pace for life, from 1.7 to 2.5 m/s, most of them 2.0 to 2.2. Their stride lengthens with their pace, and they slow down for corners, stairs, seats, doors, crowds, and when you stop them.

**Performance.** Measured on an Apple M5 MacBook Pro in headless Chrome against the previous version (150 students) on the same views: plugged in, walking about campus with 400 is as fast as before (frame median 5.0 ms against 5.1, p95 6.3 against 6.4), and the busiest plaza is 8 to 10% slower. With the laptop in Low Power Mode, walking is still as fast, but standing in the busiest plaza is about 21% slower at 400 and 50% slower at 600. Details are in `SPEC.md`, Phase 17b.

**Limitations.** Students in the middle distance use the same detailed figure as nearby ones; distant students glide along their routes without steering round each other (too far away to see); 600 is for testing, and busy places cost noticeably more on slow processors; students only say where they are going next; measured on one computer.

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
| `npm run check-npc` | Runs only the campus student checks, with a summary of a ten-hour simulated campus day |
| `npm run check-stairs` | Runs only the stair and raised-area checks |
| `npm run check-time` | Runs only the clock, day/night, and place-name checks |
| `npm run check-exteriors` | Runs only the checks that the rebuilt building exteriors are solid and open roofs are open |

Adding `?stats` to the page address shows frame rate, `?debug` exposes developer tools in the browser console, `?aerial` lays an aerial photo over the ground, `?nav` shows the walking network, building doors, and a route tester, `?students` opens a preview of twenty generated students instead of the campus (`?students=new` shows every clothing option added in Phase 17, `?students=campus&n=150` the first 150 campus students themselves, with sitting, studying, eating, and phone poses), `?time=21.5` starts the campus clock at 9:30 p.m. and `?timescale=60` runs it at a campus minute per real second, and `?npc=0` turns off the campus students (`?npc=250` sets how many, up to 600; `?npc=off`, `light`, `medium`, `default`, and `stress` are presets of 0, 100, 200, 400, and 600; 600 is a stress setting for testing).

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
  npc/              the campus students: who they are, their daily schedules, trips, seats, route following, personal space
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

Built so far: buildings, ground, lighting, trees and planting, hand-built landmarks, fountains, statues, the intro, the walking character with jumping, walkable stairs at the Tutor Campus Center, Dauterive Hall, Doheny Library, and the Alumni House, a tested walking network with surveyed building doors, 400 students with daily schedules who use it, sit at the tables and benches, and say where they are going when asked, a campus clock with day and night and drifting clouds, the fraternity and sorority houses along West 28th Street, the Coliseum with its sunken bowl, peristyle, and tower, the track stadium, Rawlinson Stadium, a corner map, and place names shown on arrival.

Known gaps: the Coliseum and Mudd Hall are not yet modeled by hand, the ground is flat, bridges and upper-level walkways cannot be walked, students only go indoors at verified doors and are not shown inside, and there are no lamps or lit windows at night yet (the night is moonlit).

Planned, in order: lamps at their real locations, a rideable bicycle, and multiplayer. Details are in [SPEC.md](SPEC.md).

## Data and credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the Open Database License.
- Building footprints, door locations, trees, fountains, and landscape areas from USC Facilities Planning & Management's public GIS layers.
- Roof-height reference measurements from the USGS 3D Elevation Program (LiDAR) and a USDA NAIP aerial photo. These are used for checking only and are not drawn by default.
- Statue figures are derived from a supplied 3D model whose license is not stated. Their provenance is recorded as unknown in [LANDMARKS.md](LANDMARKS.md).
- Reference photographs were used to model landmarks and are not included in this repository or the published site.

No license has been chosen for this project's own code yet.
