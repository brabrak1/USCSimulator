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
- **Ride Traveler.** Press **E** by his statue on Hahn Plaza and he comes to life under you, rears and leaps off the pedestal. **W** canters (13 m/s), with **Shift** he gallops (20 m/s), **Space** jumps hedges, benches and low walls, and he takes stairs. **E** lets him go: he vanishes and is a statue again. Other players on the shared campus see you on him; each player has their own, and students you knock over fly only on your own screen.
- **Hear the campus.** Footsteps (yours, the students' and other players') change with the ground (concrete, brick, asphalt, dirt, planting beds and grass), fading and moving to the side with distance. The scooter's low electric hum climbs with its speed and shifts gear like a car, and the drone hums quietly. The footsteps were made from code by `scripts/make-step-sounds.py`. The opening screen loops a recording, Albert Hammond's "It Never Rains in Southern California", until you press Explore campus.
- **Read the orientation pamphlet.** The first time you are put down on campus a folded leaflet opens over it: controls, a map with where you are, things to do, landmarks and facts. Any key closes it; it is in the help panel (**Esc**) afterwards. Development: `?debug` leaves it out, `?debug&pamphlet` shows it.
- **Keep your bearings.** A map in the top right corner shows nearby buildings, paths, lawns, and plazas with your position and facing, and the name of each building or place appears briefly as you reach it.
- **Watch a short intro tour** while the campus loads.

Everything works with a laptop keyboard and trackpad. On a phone or tablet, touch controls appear once you are on campus (see Controls). They have been checked in an emulated phone browser but not yet on real devices.

## Controls

| | Walk mode | Drone |
|---|---|---|
| Move | W A S D or arrow keys | W A S D or arrow keys (level, the way you look) |
| Faster | Shift (sprint) | Shift |
| Up / down | Space (jump) | E up, Q down |
| Look | Click to capture the pointer, then move a finger | The same |
| Other | Scrolling moves the camera closer or farther, all the way in for first person; V switches third and first person; E gets on the scooter or asks the student you face where they are going; Esc frees the pointer and opens help and settings | Scrolling works as on foot; V switches third and first person; B lands and summons the scooter |

**Tab** switches between walking and the drone. **B** summons the electric scooter (see below). **M** hides or shows the corner map and **N** makes it larger or smaller; its tiny white doors are entrances you can use (**E**). **Esc** shows the controls and, under Settings, a switch that turns all sound off or on and a choice of lighting: Golden Contrast (standard), Cinematic Haze or Trojan Sunset (both remembered in this browser); the campus clock stops while they are open.

**Touch screens.** On a phone or tablet (or a laptop's touch screen, once it is touched), touch controls appear during play. The left thumb is a joystick. On foot it walks the way you push it, at walking speed (**Run** for more). On the scooter it is the throttle, brake and steering, and as a drone it flies; both follow how far you push. Dragging anywhere on the right turns the view (no pointer to capture). Buttons at the bottom right change with what you are doing: **Jump**, **Run** (stays on until tapped again), **Talk** or **Ride**, **Scooter**, **Drone** and **View** on foot; **Jump off**, **Get off**, **Mode**, **Drone** and **View** on the scooter; **Up** and **Down** (held), **Fast**, **Land**, **Scooter** and **View** as a drone. **?** opens the help. Movement, looking and the buttons work at the same time. The keyboard and mouse work exactly as before, and a mouse click hides the touch controls again. `?touch` in the address shows them on any computer.

## Choosing where to begin

**Explore campus** on the menu opens a top-down map of USC and the surrounding neighborhood, drawn from the same saved map data as the corner map: buildings, lawns, plazas, water, streets, and paths, with the names of buildings, residence halls (in blue), lawns and plazas, USC Village, Exposition Park, and the major streets. More names appear as you zoom in. The surroundings are dimmed; the playable area is lit and outlined in gold.

- **Online**, other players already exploring are shown as cyan dots where they are, updated about once a second (the legend says how many). Nobody still choosing a spot is shown, and neither are you.
- **Drag** to move the map (a press that moves more than a few pixels is a drag, never a choice). **Scroll** or **pinch** zooms about the pointer; the **+**, **−**, and whole-campus buttons and the + − 0 and arrow keys do the same.
- **Pointing** at the map shows what is there and whether you can start there.
- **Clicking** open ground starts you there at once, standing, facing the longest clear view; the map fades away into the campus. A spot inside a building, in water, against a wall or on a piece of furniture moves to the nearest open ground within 3 m. Farther than that, or outside the playable area, a message says why and you choose again.

After the click the map stays up until the campus has been drawn at your spot, then fades straight into play; the opening menu is not seen again. The **Press B for electric scooter** message's 10 seconds start once you are standing on campus and in control.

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

For the first 10 seconds after you are put down on campus, a message at the bottom of the screen says **Press B for electric scooter.** B works at any time after that too.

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

## Multiplayer

Everyone who chooses **Explore campus** joins one shared public campus on one server, up to 100 players at once. There are no rooms or invitations. **Play offline** on the menu plays alone, exactly as before.

- **Your name and look.** Type a display name on the menu; no account is needed. Each player gets their own generated student look, which everyone sees the same way, and no two players on campus look alike. Your browser remembers your name and look. **New appearance** (top right while playing) gives you a new look, which everyone sees at once.
- **What others see.** Walking, running, jumping, riding your scooter, flying the drone (taking off and landing too), and where you parked your scooter. Names float over nearby players. Players pass through each other.
- **The campus students are shared.** Online, the server runs the 400 campus students for everyone, so all players see the same students in the same places, doing the same things. Ask one where they are going and they stop and turn to you for everyone, and the answer comes from the server. If the connection is lost, your browser runs its own students again until it reconnects. Offline play is unchanged.
- **What stays yours.** Your camera, menus and help.
- **Time.** Online, the campus clock and day and night follow the server, so everyone has the same time. Opening help does not stop the clock online; offline it still does.
- **Chat (/).** Where the campus has it switched on, send a preset message ("Hi!", "Follow me!", "Race you there!") to players within 25 m in the same building (or outdoors). **/** opens the messages: press its number, click or tap to send one; **Q** and **E** (shown at either end of the groups) or a click change group; **/** or **Esc** closes. It floats over your head in a bubble for a few seconds and then is gone from the screen. Nobody can type their own words.
- **Mute and block (P).** The Players list shows who is near, nearest first, with the last thing each said. **Mute** hides what someone says. **Block** removes them from your campus completely: figure, name, scooter, drone, sounds, chat and map dot. Only you are affected, they are not told, it lasts over later visits in the same browser, and **Undo** is in the same list. It works with chat off too.
- **Connection.** The pill at the top right says *Online · N on campus*, or that it is reconnecting. If the connection drops you keep playing and it reconnects by itself, as the same player in the same place. Reloading the page brings you back to the starting map as the same player, never as a second copy. A full campus says so, with **Try again** and **Play offline**.

### Running it on your computer

```sh
npm run dev         # the game, and the campus server with it (port 8787)
```

Open http://localhost:5173 in two different browsers (or one normal and one private window, since each browser profile is one player) and choose **Explore campus** in both. `npm run dev` starts the campus server by itself, unless one is already running (for example `npm run server` in another terminal, which shows its log on its own). Vite reads its settings only when it starts, so **restart `npm run dev`** after pulling these changes. If the menu says the campus cannot be reached, the server is not running: restart `npm run dev`, or run `npm run server`; **Play offline** works either way.

`server/data/` holds two precomputed files, kept in the repository. `spawn-grid.bin` is a small map of where players may be put down. `campus.json.gz` is the plain campus world the students walk in: walls, walkable surfaces and ceilings, without anything drawn. With them the server starts in about a second and uses about 175 MB of memory with its 400 students. Without them it builds the whole campus world instead (a few seconds and about 280 MB more). After changing the map, buildings or furniture, run `npm run spawn-grid` (about 30 seconds), which writes both files, and commit them; the server warns when the grid looks older than the map data.

`npm start` runs the server as a host would: production settings, the built site from `dist` (run `npm run build` first), and the port from `PORT` if the host sets one.

### How it works

- **One server process** (`server/`) holds the campus: who is connected, their names and looks, where each one is, the shared clock. Browsers connect to it over a WebSocket at `/mp`. The messages are in `src/net/protocol.js` (protocol version 2); a browser with an older protocol is told to reload.
- **Who decides what.** Each browser moves its own player, so the controls respond at once, and reports where it got to 15 times a second. The server checks every report before accepting it: numbers must be valid, the player must stay on the map, speed must be possible for walking, riding or flying, mode changes must follow the game's order (for example, you can only get on your own scooter, within reach), and the scooter can only appear beside its owner. The server corrects a report it does not believe, sending the player back to the last believed place, and closes connections that keep sending refused messages. The server alone decides identity, names, looks, where players are put down, and the time.
- **Not checked by the server:** walls and buildings. The server does not run the game's physics, so a modified browser could walk through a wall at walking speed. Speed, map edges and the scooter and drone rules are enforced. This is the usual trade-off for a game like this; see the limitations below.
- **Identity.** On first joining, the server issues a signed guest credential that the browser keeps. Reconnecting proves identity with that credential; a player number sent by a browser proves nothing. If the same guest joins from a second tab, the newest connection wins and the older one is told why. After a dropped connection, the player's place and look are kept for 60 seconds.
- **Looks.** The server chooses or checks every look: a saved look is kept unless someone else on campus already looks the same (then a new one is chosen and saved), and a look a browser invented is refused. Looks are versioned with the generator, so a saved look stays the same after updates. A look is sent only when a player joins, changes it, or comes into someone's range.
- **Many players in one place.** Each browser is told only about players within 300 m, the farther ones less often (15, 5 and 2 updates a second within 60, 150 and 300 m). In a crowd, only the 24 nearest get the full rate, so 100 players in one plaza cost each browser at most about 600 small updates a second (about 21 KB/s). The browser draws the nearest 100 as full figures with names and shadows for the nearest few, and farther ones as simple figures. Updates are only sent when something changed.
- **The campus students** (`server/students.mjs`) are the game's own students (`src/npc/`, the same schedules, routes and seats), run once on the server on the shared clock, with full detail near any player. Each browser is told about the students outdoors within 200 m of its player (650 m from the drone), at most 160 of them, nearer ones more often (every 2, 5 or 10 updates within 45, 100 and 200 m). A student is sent only when something about them changed, so a seated student costs nothing until they get up. A student's look comes from their number, so only their place and what they are doing are sent. The browser draws them with the usual figures and moves them smoothly between updates (`src/multiplayer/remote-students.js`). Asking a student goes to the server, which checks that you are close enough.
- **Smooth movement.** Other players are shown about a tenth of a second in the past and moved smoothly between updates, with that delay adapting to the connection. They are not predicted ahead, so they stop exactly where they stopped.

### Chat and moderation

Chat is **off** unless the server is started with `MP_CHAT=1`. To try it on your computer: `MP_CHAT=1 npm run dev`.

**Only preset messages.** They are all in `src/net/chat-messages.js`; edit that list to add or change one (at most 9 in a group). A browser sends only a message's id, the server refuses anything that is not on the list, and the other browsers look the words up themselves, so even a changed browser cannot put its own words on someone's screen. One message every 2 seconds.

**Names are the only words players write.** They go through a word filter (`server/name-filter.mjs`), whether chat is on or not: slurs, including ones disguised with dots, spaces, digits, stretched or look-alike letters. A refused name becomes `Guest 1234`. The filter knows words, not meaning, so a nasty name in ordinary words can get through; players can block whoever has it.

**Chat is kept.** With a `DATA` folder (on Fly.io, the volume), every message is saved in `chat-log/`, one file a day, and survives restarts and deploys: the time, the player's name and public id, the message, and how many were sent it. No addresses. The message picker tells players so. Only past 500 MB in all (millions of messages) are the oldest days deleted. Without a `DATA` folder, as in `npm run dev`, nothing is kept; add `DATA=some-folder` to keep it.

**Freeze or nuke it.** Set `MP_ADMIN_KEY` (at least 32 characters: `fly secrets set MP_ADMIN_KEY=$(openssl rand -hex 32)`, after noting the key down), then open `/mp/admin` on the site, on a phone too, and enter the key once. Three buttons, which work at once for everyone and last over restarts:

- **Freeze**: nobody can send anything.
- **Nuke**: chat vanishes from every screen, bubbles and button included. The saved chat is not deleted.
- **Chat on**: back to normal.

The same page shows the saved chat, day by day.

### Settings

The server reads environment variables (all optional; full list at the top of `server/config.mjs`):

| Variable | Default | What it does |
|---|---|---|
| `MP_PORT`, `MP_HOST` | 8787, 0.0.0.0 | Where the server listens |
| `MP_CAPACITY` | 100 | Players at once |
| `MP_NPC` | 400 | Campus students the server runs for everyone (up to 600). `0`: none, and each browser runs its own as before |
| `MP_SECRET` | random per start | Signs guest credentials (at least 32 characters). Set it in production so reconnecting works across restarts. Never put it in a file in the repository |
| `MP_CHAT` | 0 | `1`: preset messages between players near each other (see Chat and moderation) |
| `MP_ADMIN_KEY` | none | Opens the owner's page, `/mp/admin`: freeze or nuke chat, read the saved chat (at least 32 characters). A secret |
| `MP_ALLOWED_ORIGINS` | see below | Web addresses whose pages may connect, comma-separated. Unset: any localhost page in development, and only the server's own address in production |
| `MP_STATIC_DIR` | none | Also serve the built site from this folder (for example `dist`), so one process does everything |
| `MP_WORLD` | auto | `grid` (the spawn grid only, for small servers), `full` (build the campus world), `auto` (grid if present), `0` (neither) |
| `MP_CLIENT_IP_HEADER` / `MP_TRUST_PROXY` | none | Behind a proxy: how to find a player's real address (Fly.io: `MP_CLIENT_IP_HEADER=fly-client-ip`) |
| `MP_MAX_PER_IP` | 0 (no limit) | Connections from one address |
| `MP_TICK_RATE`, `MP_SEND_RATE` | 15, 15 | Updates a second from the server, and from each browser |
| `MP_NEAR`, `MP_MID`, `MP_FAR` | 60, 150, 300 | Distances of the update bands, in meters |
| `MP_START_HOUR`, `MP_TIME_RATE` | 16, 8 | The shared clock: starting hour and speed |
| `MP_TLS_CERT`, `MP_TLS_KEY` | none | Serve secure connections directly (normally a proxy or host does this instead) |
| `NODE_ENV=production` | | Production defaults: strict origins, no connections without an origin |

The game finds the server at the same address as the page (`/mp`); `npm run dev` passes that on to port 8787. For a server elsewhere, build with `VITE_MULTIPLAYER_URL=wss://example.org/mp`, or add `?server=wss://example.org/mp` to the page address. `?offline` skips multiplayer.

`/mp/status` says how many are on campus. `/mp/metrics` gives the server's memory, CPU, tick times and traffic, but only to the same machine unless `MP_METRICS=1`.

### Deploying to Fly.io

The `Dockerfile` and `fly.toml` are set up for **one machine with two shared CPUs and 1 GB of memory in San Jose**, within the current Fly trial's two-CPU limit. Four shared CPUs are the recommended starting point for 50 players after enabling billing, followed by a sustained load test on Fly. The image builds the site, the spawn grid and gzip copies of the site's files, and runs the server with a capped memory size. A local 60-second test with 50 players and 400 students peaked at about 189 MB; CPU capacity still needs validation on Fly. Secure connections come from Fly (pages on https, so the campus connection is wss), so nothing in the game assumes localhost.

Deploy from this folder with `flyctl`, so that Fly uses this `Dockerfile` and `fly.toml`. If Fly sets the app up by itself (for example "Launch from GitHub" in the dashboard), it may treat the game as a plain static site: the page loads but no campus server runs, and the menu says the campus cannot be reached.

1. Install `flyctl` (`brew install flyctl`) and sign in (`fly auth login`).
2. Check that `app` in `fly.toml` is your app's name (it is `usc-simulator`).
3. `fly volumes create data --region sjc --size 1`, once: the volume that keeps the count of players.
4. `fly secrets set MP_SECRET=$(openssl rand -hex 32)` (kept by Fly, never in the repository).
5. `fly deploy --ha=false`, then `fly scale count 1`.
6. Check `https://usc-simulator.fly.dev/healthz` says `ok`, `https://usc-simulator.fly.dev/health` shows the players now and ever (see Counting players) and `https://usc-simulator.fly.dev/mp/status` shows the player count, then open the site.

Keep it at **exactly one machine**: the campus lives in one process, so two machines would make two separate campuses. With `auto_stop_machines`, Fly stops the machine when nobody is connected and starts it on the next visit; the campus clock then starts again at 4 p.m. Set `min_machines_running = 1` to keep it running. All players connect to one region (`primary_region`, San Jose); players far away will see others with more delay.

**Counting players.** `GET /health` answers `{ ok, players, everJoined }`: how many are online now and how many different browsers have ever played online. Each browser keeps a random id (`uscsim.browser.v1` in localStorage) and sends it when it joins; it is counted the first time it is put down on campus, not for opening the page or the starting map. Only a SHA-256 hash of the id and the date are kept, a line each in `players.txt` in the `DATA` folder (`/data` on the Fly volume; without `DATA`, in memory only). Playing offline does not reach the server and is not counted. Every line about a player in `fly logs` ends with the totals, for example `p1 is playing, new (1 online, 5 unique ever)`.

**CPU on a small machine.** Memory is not the limit at 512 MB; CPU may be. With 100 players and 400 students the server used about 32% of one core of an Apple M5 laptop (9% without the students). A Fly *shared* CPU is slower and is only guaranteed a fraction of a core over time, with short bursts allowed. Before relying on it for 100 players, run the load test against the deployed server and watch Fly's CPU and throttling graphs. If it is throttled, use `shared-cpu-2x` (still 512 MB), lower `MP_TICK_RATE` to 10 (about a third less work, slightly less smooth movement), or run fewer students with `MP_NPC`.

### Measuring

| Command | What it does |
|---|---|
| `npm run server` | Starts the campus server |
| `npm run spawn-grid` | Rebuilds the server's spawn grid and checks it against the game's own spawn finder |
| `npm run check-multiplayer` | Server and connection checks without a browser (part of `npm run check`) |
| `npm run check-chat` | That only preset messages can be sent, who gets them, blocking, freeze and nuke, the log, the name filter (part of `npm run check`) |
| `node scripts/check-browser-chat.mjs` | Chat, muting and blocking in two real browsers (how to start it is at the top of the file) |
| `npm run check-browser-multiplayer` | Several real browsers on one campus: seeing each other, looks, reloading, reconnecting, new appearance, a late joiner, walking to flying, leaving, the shared clock, a full campus. Needs the server and `npm run dev` running and Playwright, as `check-browser` |
| `npm run check-browser-recovery` | The real game recovering from a server correction with one correction and no kick: a server restart while flying with a scooter parked, taking off or landing while the connection is down, a drone told it has no scooter, and a correction while riding (or parked) in a Coliseum tunnel. Runs its own campus server; needs `npm run dev` running and Playwright, as `check-browser` |
| `npm run check-browser-controls` | The controls in the real game: on a desktop, keys and mouse behave as they always have (walking, sprinting, jumping, mouse look, the camera, the scooter, the drone, M / N / Esc) with no touch overlay; on a phone, the joystick and looking at once, each mode's buttons, cancelled touches, help opening over a held thumb, losing focus; and keys and touch together (letting go of one never lets go of the other). Needs `npm run dev` running and Playwright, as `check-browser` |
| `npm run check-browser-map-players` | The starting map's dots for other players, in real browsers on one campus: players far apart shown where the server has them and following them, the dots staying on them while the map is moved, zoomed, dragged and resized, a player joining and leaving, nobody still choosing and never yourself, a dropped connection clearing them and the reconnect bringing them back, none once put down, none offline. Runs its own campus server; needs `npm run dev` running and Playwright, as `check-browser` |
| `npm run check-browser-credits` | The Credits page on the opening menu: the button beside Controls and Play offline (styled like them), opening and closing it (Close, Escape), focus going in and back to the button, Tab staying inside it, sections opening from the keyboard, scrolling, links opening in a new tab, the reference list loading, unknown provenance marked, phone screens, and the attribution on the menu and the starting map unchanged. Runs its own campus server; needs `npm run dev` running and Playwright, as `check-browser` |
| `npm run load-test` | 100 simulated players for a minute (half gathered in one place, some riding and flying), then one more who must be refused. Reports traffic, corrections and the server's memory, CPU and tick time |
| `node scripts/check-render-crowd.mjs` | One browser's frame times and draw calls with the students alone, then with 99 players gathered around it |

Measured on an Apple M5 MacBook Pro (Node 24, the server started as in the Docker image):

- **Server, 100 players for 60 to 90 s**, 50 gathered in one place: all joined in about 3 seconds and the 101st was refused. Memory was 97 MB at start and at most 87 to 125 MB while playing, with about 11 MB in use after cleanup, which stayed flat over two minutes. CPU was 9% of one core. Each update round took 3.5 ms on average and 5.5 ms at worst for 99 in 100. Traffic was 1.6 MB/s out and 130 KB/s in. Each player received 16 KB/s on average (21 KB/s in the crowd) and sent 1.3 KB/s. There were no corrections and no skipped updates. With the full campus world instead of the grid, the server alone used 280 to 400 MB.
- **The same, with the 400 campus students on the server** (60 s, the Fly memory settings): memory 174 MB at start and at most 194 MB with 100 players (heap 66 MB). CPU 32% of one core. Each update round took 17 ms on average and 25 ms for 99 in 100, inside the 67 ms between updates. Traffic was 2.0 MB/s out. Each player received 20 KB/s on average (25 KB/s in the crowd). There were no corrections.
- **Browser, Chrome on the M5's GPU, 1280 x 720, 400 students**: 60 fps both alone and with 99 players gathered around (20 of them on scooters and 10 flying). The game's own work per frame went from 2.9 to 4.2 ms, and draw calls from 199 to 930. Slower computers will feel the crowd more; this was measured on one computer only.
- **First visit download**: 13.6 MB of site files are sent as 3.2 MB.

**Limitations and next steps.**
- **Not checked by the server.** Walls (see above) and the content of names beyond length, allowed characters and the word filter.
- **One process, one region.** The campus does not survive a server restart, apart from saved names and looks. Players reconnect by themselves after a restart, and are put back at the starting map if the server has no record of them.
- **Simulated load, local machine.** The load test uses simulated players on the same machine as the server, so real network delay, real browsers on slow computers, and a real 512 MB Fly machine still need testing.
- **Next steps:** test the deployed server with the load test and a few real players, add server-side wall checks if cheating becomes a problem, and add markers for players on the corner map.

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
| `npm run server` | Starts the multiplayer campus server (see Multiplayer) |
| `npm run check-browser` | Plays the real game in headless Chrome: the start of play frame by frame (also with the CPU slowed six times) and the drone landing in many places. Needs `npm run dev` running and [Playwright](https://playwright.dev) (set `PLAYWRIGHT_DIR` to a folder whose `node_modules` has it); not part of `npm run check` |

Adding `?stats` to the page address shows frame rate, `?debug` exposes developer tools in the browser console, `?aerial` lays an aerial photo over the ground, `?nav` shows the walking network, building doors, and a route tester, `?students` opens a preview of twenty generated students instead of the campus (`?students=new` shows every clothing option added in Phase 17, `?students=campus&n=150` the first 150 campus students themselves, with sitting, studying, eating, and phone poses), `?time=21.5` starts the campus clock at 9:30 p.m. `?look=golden`, `cinematic` or `sunset` picks a lighting look for that visit, and `?timescale=60` runs the clock at a campus minute per real second, and `?npc=0` turns off the campus students (`?npc=250` sets how many, up to 600; `?npc=off`, `light`, `medium`, `default`, and `stress` are presets of 0, 100, 200, 400, and 600; 600 is a stress setting for testing).

### Commands that need extra files

- `npm run fetch-osm` and `npm run fetch-usc-gis` download the map data again. The data is already saved in `public/data/`, so you only need these to refresh it.
- `npm run credits` rebuilds the Credits page's list of reference photographs from LANDMARKS.md and the reference packs in `Additional Source Imagery/` (not in this repository). Without the packs it keeps their entries as they were.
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
  interiors/        inside 108 buildings (E at their doors): New North, Taper Hall's first floor, the Village, Parkside and EVK dining halls, Bovard, Doheny, Tutor, Heritage Hall, Norris Cinema, the Lyon Center, and 100 more on generic layouts (classrooms, labs, offices, clinics, dorms), with the students in them (people.js). `node scripts/build-interiors.mjs` refits the generic ones
  character/        the student: shape, look, and animation; the catalog and generator for other students' looks
  player/           movement: walking, gravity, jumping, stairs
  nav/              walking network, doors, and routes for campus characters
  npc/              the campus students: who they are, their daily schedules, trips, seats, route following, personal space
  audio/            footsteps, and the scooter's and drone's motors
  controls/         keyboard, cameras, collision
  scooter/          the electric scooter: how it rides, how it looks
  drone/            drone mode: how it flies, how it looks, the transformation
  vegetation/       trees, lawns, and planting beds
  ui/               on-screen controls and the intro
  net/              multiplayer messages, settings, the connection, smoothing others' movement, player looks
  multiplayer/      other players drawn in the game, and the multiplayer session
server/             the multiplayer server (one shared campus)
public/data/        saved map data
public/models/      statue files
public/sounds/      footsteps and landings
scripts/            data downloads and checks
survey/             offline LiDAR processing (reference only)
```

## Documentation

- [SPEC.md](SPEC.md): the full specification, what each phase built, and the roadmap.
- [LANDMARKS.md](LANDMARKS.md): the evidence behind every hand-built landmark, reference photo sources and licenses, and what is still estimated.
- [LAMP-RESEARCH.md](LAMP-RESEARCH.md): research into where campus lamps really stand, for the planned night lighting.
- [survey/README.md](survey/README.md): how the LiDAR survey was processed.

## Status and roadmap

Built so far: buildings, ground, lighting, trees and planting, hand-built landmarks, fountains, statues, the intro, the walking character with jumping, walkable stairs at the Tutor Campus Center, Dauterive Hall, Doheny Library, and the Alumni House, a tested walking network with surveyed building doors, 400 students with daily schedules who use it, sit at the tables and benches, and say where they are going when asked, a campus clock with day and night and drifting clouds, the fraternity and sorority houses along West 28th Street, the Coliseum with its sunken bowl, peristyle, and tower, the track stadium, Rawlinson Stadium, a corner map, place names shown on arrival, an electric scooter, a map for choosing where to begin, a drone, and a shared online campus for up to 100 players.

Known gaps: the Coliseum and Mudd Hall are not yet modeled by hand, the ground is flat, bridges and upper-level walkways cannot be walked, most students seen inside buildings are not the ones who walked in from outside, most interiors are made-up generic layouts, and there are no lamps or lit windows at night yet (the night is moonlit).

Planned, in order: lamps at their real locations and a rideable bicycle. Multiplayer is built and tested locally but not yet deployed (see Multiplayer). Details are in [SPEC.md](SPEC.md).

## Data and credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the Open Database License.
- Building footprints, door locations, trees, fountains, and landscape areas from USC Facilities Planning & Management's public GIS layers.
- Elevation data from the U.S. Geological Survey 3D Elevation Program (LiDAR, 2023–24). Its measurements set the heights of 109 buildings and the generated shapes of the USC Village courtyards, the Coliseum bowl and the West 28th Street houses. The survey's automatic roof reconstruction is not drawn (see [survey/README.md](survey/README.md)).
- A USDA NAIP aerial photograph (2024), used to align and check the model; it is drawn only in the `?aerial` inspection view.
- The clock tower model and the Coliseum crowd come from a supplied package whose author and license are not recorded.
- Statue figures are derived from a supplied 3D model whose license is not stated. Their provenance is recorded as unknown in [LANDMARKS.md](LANDMARKS.md).
- Reference photographs and street-level imagery were used to model landmarks and are not included in this repository or the published site.

The **Credits** page on the opening menu lists every source with what it was used for, separating what is drawn in the game from what was only looked at. The sources and their licenses are recorded in `src/credits.js`. The per-image list of reference photographs (`src/credits-references.js`) is generated by `npm run credits` from LANDMARKS.md and the reference packs' own records; run it where those packs are, and again whenever they change.

No license has been chosen for this project's own code yet.
