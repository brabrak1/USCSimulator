# USC Simulator

A 3D model of the University of Southern California's University Park campus that runs in a web browser. You can fly over it like a map or drop in and walk around at street level as a student.

It is an unofficial fan project, not affiliated with or endorsed by USC.

## What you can do

- **Choose where to begin.** After **Explore campus**, a full-screen map of USC and the streets around it asks *Where would you like to begin?* Drag to move it, scroll or pinch to zoom, and click open ground to start there. The playable area (the main campus, USC Village, and the Coliseum area, about 1.1 km by 1.8 km) is outlined in gold.
- **Fly a drone.** Press **Tab** and you turn into a small quadcopter that flies over the rooftops; Tab again lands it and you are back on your feet.
- **Walk around** in third or first person. Buildings block you and you can jump. You can climb the grand stair of the Tutor Campus Center to its terrace and upper arcade, the courtyard stairs of Dauterive Hall, and the steps of Doheny Library and the Alumni House, and walk under Dauterive's arcade.
- **See real places.** Buildings stand on their real footprints, and trees stand where USC's tree inventory records them, in the recorded species.
- **Recognize landmarks.** About twenty buildings are modeled by hand from photographs, including Doheny Library, Bovard, Tutor Campus Center, Heritage Hall, USC Village, Fertitta Hall, Leavey Library, Cinematic Arts, and the Bloom Football Performance Center. Six statues stand on their pedestals, Tommy Trojan among them.
- **Share the campus with students.** 400 generated students each live their own day on the campus clock: classes in real buildings, lunch at the Tutor and Village tables, study periods, breaks on the benches, an evening out, and home again. They head off between classes at their own brisk pace (2.7 to 4.0 m/s, most about 3.4, so that they keep up with the fast campus clock), sit down to eat, study or check their phones, step round each other, and give way (or stagger) when you walk or run into them. Nearby students are drawn in full; farther away they become simpler figures, and beyond 180 m they are not drawn but still keep to their day.
- **Ask a student where they are going.** Walk up to a student (within about 2.5 m, facing them) and press **E**: they stop somewhere safe, turn to you, and say where they are really headed ("I'm going to Leavey Library.") or what they are doing ("I'm studying here.").
- **Ride an electric scooter.** Press **B** and an electric scooter appears on open ground beside you; **E** gets on and off. It has three modes, Eco, Sport, and Sports +, with top speeds of 12, 20, and 30 m/s (about 27, 45, and 67 mph).
- **Watch the day go by.** A campus clock runs eight times as fast as real time, starting at 4 p.m.: a campus hour is seven and a half real minutes, and a whole day three hours. (Walking and animation always run at real speed.) The sun sets, the sky turns through twilight to a moonlit night with stars, and dawn comes round again. Slow clouds drift overhead, white by day, warm at sunset, and dim at night.
- **Keep your bearings.** A map in the top right corner shows nearby buildings, paths, lawns, and plazas with your position and facing, and the name of each building or place appears briefly as you reach it.
- **Watch a short intro tour** while the campus loads.

Everything works with a laptop keyboard and trackpad. Phones and tablets are not supported.

## Controls

| | Walk mode | Drone |
|---|---|---|
| Move | W A S D or arrow keys | W A S D or arrow keys (level, the way you look) |
| Faster | Shift (sprint) | Shift |
| Up / down | Space (jump) | E up, Q down |
| Look | Click to capture the pointer, then move a finger | The same |
| Other | V switches third and first person; E gets on the scooter or asks the student you face where they are going; Esc releases the pointer | V switches third and first person; B lands and summons the scooter |

**Tab** switches between walking and the drone. **B** summons the electric scooter (see below). **M** hides or shows the corner map and **N** makes it larger or smaller. **H** shows the controls; the campus clock stops while they are open.

## Choosing where to begin

**Explore campus** on the menu opens a top-down map of USC and the surrounding neighborhood, drawn from the same saved map data as the corner map: buildings, lawns, plazas, water, streets, and paths, with the names of buildings, residence halls (in blue), lawns and plazas, USC Village, Exposition Park, and the major streets. More names appear as you zoom in. The surroundings are dimmed; the playable area is lit and outlined in gold.

- **Drag** to move the map (a press that moves more than a few pixels is a drag, never a choice). **Scroll** or **pinch** zooms about the pointer; the **+**, **−**, and whole-campus buttons and the + − 0 and arrow keys do the same.
- **Pointing** at the map shows what is there and whether you can start there.
- **Clicking** open ground starts you there at once, standing, facing the longest clear view; the map fades away into the campus. A spot inside a building, in water, against a wall or on a piece of furniture moves to the nearest open ground within 3 m. Farther than that, or outside the playable area, a message says why and you choose again.

After the click the map stays up until the campus has been drawn at your spot, then fades straight into play; the opening menu is not seen again. The **Press B for electric scooter** message's 45 seconds start once you are standing on campus and in control.

## Drone

**Tab** in walk mode turns you into a drone: a gold ring, you shrink away, and the drone rises to about head height. If you are riding the scooter, you step off first and it stays parked.

| Key | What it does |
|---|---|
| W A S D / arrows | Fly level, relative to where you look. The drone speeds up and slows down smoothly (9 m/s; 24 m/s with Shift). |
| E / Q | Climb and descend (4 m/s; 9 m/s with Shift). As a drone, E only climbs: it never gets on the scooter or talks to a student. |
| Mouse | Look around (click first to capture the pointer). |
| V | Third person (behind the drone) or first person (its camera). |
| Tab | Land: the drone settles onto safe ground below it (or within 3 m, with nothing in the way) and you grow back, standing still where it came down, the camera carrying on from the drone's. Over a roof, water, someone standing, or under an overhang it stays a drone and says why. Pressed during a take-off or landing, Tab is done once that finishes. |
| B | Lands, then summons the scooter beside you. |

Walls and buildings stop the drone at its own height; high enough, it passes over them. It never goes below what is under it (ground, a terrace, a roof), never through anything overhead, never higher than 120 m, and never off the map. Flying below head height it goes round students, not through them. A panel at the bottom left shows the height above what is below, the speed, and the 120 m limit. The corner map widens while flying, and place names are announced only when flying low.

## Electric scooter

For the first 45 seconds after you are put down on campus, a message at the bottom of the screen says **Press B for electric scooter.** B works at any time after that too.

| Key | What it does |
|---|---|
| B | Summons the scooter onto safe, open ground near you: level, clear of walls and people, in sight. As a drone, the drone lands first. Pressing B again brings the same scooter to you. |
| E | Gets on when you are within about 1.8 m of it. Riding, E gets off: the scooter stops and stays parked, and you step down beside it. When the scooter is in reach, E is for the scooter, not for asking a student. |
| W / S | Go and brake. Holding S after a stop backs up slowly. Acceleration and braking are gradual. |
| A / D | Steer: tight at low speed, wide at high speed. Stopped, it turns on the spot. |
| R | Changes mode: Eco (12 m/s), Sport (20 m/s), Sports + (30 m/s), then Eco again. Each reaches 90% of its top speed in about 2.4, 2.7, and 2.9 seconds. Changing down while moving slows gently to the new top speed. The first ride is in Eco, and the scooter keeps the last mode chosen. |
| Space | Jumps off with the normal jump. The scooter rolls on and stops by itself. |

While riding, a small panel at the bottom left shows the mode, the speed in mph and m/s, and **R** to change mode. Walls, buildings, and the map's edge stop the scooter, and it loses its speed when it hits them (head on it stops; at a glancing angle it scrapes along). It rides up curbs and gentle ramps but not stairs or steep ramps, and it does not drop off ledges; jump off instead. Running into a student pushes them aside (they stagger); someone who cannot move stops it. V switches first and third person as usual. Opening help freezes the ride, and turning into the drone gets you off first and leaves the scooter parked. At full speed the scooter brakes from 30 m/s to a stop in about 3 seconds (47 m). Its moves are checked in pieces of at most 25 cm and the ground ahead is sampled every 30 cm, so it cannot pass through a wall, a building, a student, or the map's edge even at 20 frames a second.

**Limitations.** The parked scooter does not block you or the students: anyone can walk through it. Students do not notice a scooter coming and step aside early as they do for a walker; it pushes past them instead. It cannot be ridden onto upper terraces that are reached only by stairs.

## Campus students

**How many.** 400 by default. Add `?npc=` to the address to change it: `off` (0), `light` (100), `medium` (200), `default` (400), `stress` (600, for testing), or any number up to 600. Student number *n* is always the same person with the same look and day, whatever the number.

**What is drawn, by distance from you** (walk mode):

| Distance | What you see | How they are simulated |
|---|---|---|
| Under 45 m | The full figure, animated every frame, with shadows for the nearest | In full: steering round people, stairs, collisions |
| 45 to 100 m | The same figure, animated less often, no shadow | In full |
| 100 to 180 m | A simple figure in the student's own colors, all of them drawn together | Along their route, checked less often (beyond 115 m) |
| Over 180 m | Nothing | Along their route, keeping to their day |

Each band is left a few meters farther out than it is entered, so nobody flickers at a boundary; distant figures fade in, and full figures are made before a student comes close. As a drone, the distances are measured from the camera instead.

**Asking.** In walk mode, face a student within about 2.5 m and press **E**. They stop where it is safe (not on a stair or in a doorway), turn to you, and answer for five seconds. Walk more than 4 m away and they carry on at once; either way they carry on after eight seconds at most, on the same trip, keeping any seat they were heading for.

**Speed.** Each student has their own walking pace for life, from 2.72 to 4.0 m/s, most of them 3.2 to 3.52. That is 1.6 times the pace of Phase 17b, matching the clock's change from five to eight times real time, so every student still takes the same campus time to get between buildings and keeps the same timetable. The order of paces is unchanged too: student *n* is still faster or slower than student *m* exactly as before. Their stride lengthens with their pace (2.25 m at the slowest, 2.6 m at the fastest), and they slow down for corners, stairs, seats, doors, crowds, and when you stop them.

**Performance.** Measured on an Apple M5 MacBook Pro in headless Chrome against the previous version (150 students) on the same views: plugged in, walking about campus with 400 is as fast as before (frame median 5.0 ms against 5.1, p95 6.3 against 6.4), and the busiest plaza is 8 to 10% slower. With the laptop in Low Power Mode, walking is still as fast, but standing in the busiest plaza is about 21% slower at 400 and 50% slower at 600. Details are in `SPEC.md`, Phase 17b. (These were measured before the move to 8x; with faster walkers the plaza figures may differ a little.)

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
| `npm run check-scooter` | Runs only the electric scooter checks (speeds, braking, walls, stairs, summoning), with a summary |
| `npm run check-drone` | Runs only the drone, landing, and starting-spot checks, with a summary |
| `npm run check-deploy` | Runs only the start-of-play checks (the order of the transition from the starting map, no return of the opening screen) |
| `npm run check-browser` | Plays the real game in headless Chrome: the start of play frame by frame (also with the CPU slowed six times) and the drone landing in many places. Needs `npm run dev` running and [Playwright](https://playwright.dev) (set `PLAYWRIGHT_DIR` to a folder whose `node_modules` has it); not part of `npm run check` |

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
  scooter/          the electric scooter: how it rides, how it looks
  drone/            drone mode: how it flies, how it looks, the transformation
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

Built so far: buildings, ground, lighting, trees and planting, hand-built landmarks, fountains, statues, the intro, the walking character with jumping, walkable stairs at the Tutor Campus Center, Dauterive Hall, Doheny Library, and the Alumni House, a tested walking network with surveyed building doors, 400 students with daily schedules who use it, sit at the tables and benches, and say where they are going when asked, a campus clock with day and night and drifting clouds, the fraternity and sorority houses along West 28th Street, the Coliseum with its sunken bowl, peristyle, and tower, the track stadium, Rawlinson Stadium, a corner map, place names shown on arrival, an electric scooter, a map for choosing where to begin, and a drone.

Known gaps: the Coliseum and Mudd Hall are not yet modeled by hand, the ground is flat, bridges and upper-level walkways cannot be walked, students only go indoors at verified doors and are not shown inside, and there are no lamps or lit windows at night yet (the night is moonlit).

Planned, in order: lamps at their real locations, a rideable bicycle, and multiplayer. Details are in [SPEC.md](SPEC.md).

## Data and credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the Open Database License.
- Building footprints, door locations, trees, fountains, and landscape areas from USC Facilities Planning & Management's public GIS layers.
- Roof-height reference measurements from the USGS 3D Elevation Program (LiDAR) and a USDA NAIP aerial photo. These are used for checking only and are not drawn by default.
- Statue figures are derived from a supplied 3D model whose license is not stated. Their provenance is recorded as unknown in [LANDMARKS.md](LANDMARKS.md).
- Reference photographs were used to model landmarks and are not included in this repository or the published site.

No license has been chosen for this project's own code yet.
