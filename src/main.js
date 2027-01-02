// Starts everything and runs the one render loop. The app is always in
// exactly one state, and each state has one thing steering the camera:
//   loading     the loading screen is up; nothing is drawn for the visitor
//   intro       the camera tour plays behind the menu (tour.js steers)
//   connecting  joining the shared campus after Explore campus (the tour goes on behind; multiplayer only)
//   transition  from the menu to the starting map (nothing steers)
//   choosing    the starting map asks where to begin (ui/start-map.js; nothing steers)
//   deploying   the player is put down at the chosen spot behind the map, which then fades away (deploy.js)
//   exploring   walk mode or drone mode (walk-controls.js or drone/drone.js steers)
//   error       loading failed; the visitor can retry
import * as THREE from 'three';
import { START, WALK_NEAR, DRONE } from './config.js';
import { createLighting } from './lighting.js';
import { createTextures } from './textures.js';
import { loadCampus } from './loading.js';
import { addAerialOverlay } from './aerial-overlay.js';
import { createWalkControls } from './controls/walk-controls.js';
import { actionsFor, suspendInput, clearInput, isHeld } from './controls/input.js';
import { createHud } from './ui/hud.js';
import { createIntro } from './ui/intro.js';
import { createPamphlet, pamphletSeen } from './ui/pamphlet.js';
import { createTouchControls } from './ui/touch-controls.js';
import { createTour } from './tour.js';
import { TOUR_SHOTS } from './tour-shots.js';
import { createStats } from './ui/stats.js';
import { createCampusStudents } from './campus-students.js';
import { createClock } from './clock.js';
import { createDayNight } from './day-night.js';
import { savedLookChoice, saveLookChoice } from './lighting-choice.js';
import { createSurroundings } from './surroundings.js';
import { TIME, SCOOTER, LOOK } from './config.js';
import { createScooter } from './scooter/scooter.js';
import { createDrone } from './drone/drone.js';
import { createMinigames } from './minigames/index.js';
import { createSpawnFinder, messageFor } from './spawn.js';
import { createStartMap } from './ui/start-map.js';
import { buildStartLabels, cleanName } from './start-map-labels.js';
import { buildMinimapFeatures } from './minimap-features.js';
import { createDeployment } from './deploy.js';
import { createColiseumCrowd } from './coliseum-crowd.js';
import { BOUNDS, project } from './projection.js';
import { createLocalCharacter } from './multiplayer/local-character.js';
import { createMultiplayer, statusUrl } from './multiplayer/session.js';
import { createGuestStore } from './net/identity.js';
import { resolveAppearance } from './character/appearance.js';
import { MODE } from './net/protocol.js';
import { createSound } from './audio/sound.js';
import { groundMaterial } from './ground-material.js';
import { createInteriors } from './interiors/interiors.js';

const query = new URLSearchParams(window.location.search);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let state = 'loading';
// Multiplayer (src/multiplayer/): one shared public campus. ?offline plays alone (as before multiplayer), and so
// do development and automated runs (?debug) unless they add ?online. The menu also offers "Play offline".
const multiplayerWanted = !query.has('offline') && (!query.has('debug') || query.has('online'));
// While developing: what to do when the campus server is not there (npm run dev starts it; see vite.config.js)
const DEV_HINT = import.meta.env.DEV ? ' (Developing: restart npm run dev, or run npm run server.)' : '';
let playingOnline = false; // chosen at Explore campus: on the shared campus, or alone

// ---------- campus time (clock.js) ----------
// One clock for the whole campus. It runs only while the visitor is exploring:
// not behind the loading screen or the menu, not while help is open, and not
// while the browser tab is hidden. Development: ?time=21.5 and ?timescale=60.
const clock = createClock({
  startHour: query.has('time') ? Number(query.get('time')) || 0 : TIME.startHour,
  rate: query.has('timescale') ? Number(query.get('timescale')) || TIME.rate : TIME.rate,
});
clock.pause('screen');
if (document.hidden) clock.pause('hidden');
document.addEventListener('visibilitychange', () => (document.hidden ? clock.pause('hidden') : clock.resume('hidden')));

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();
// Camera (1 unit = 1 meter; Tommy Trojan is at 0, 0, 0; north is -z)
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 8000);
const lighting = createLighting(scene, camera, renderer); // sun, shadows, fog, sky
const coliseumCrowd = createColiseumCrowd(scene, lighting); // stadium spectators and warmups, built on first approach
const textures = createTextures(renderer);
let campus = null; // everything loading.js loads: ground, buildings, trees, collision...

// The character stays hidden until exploring. Its look is the appearance this browser was last given on the
// shared campus (the server's; see multiplayer/session.js), else the default USC look. Online, the server's
// appearance replaces it on joining.
function savedLook() {
  try { const ap = createGuestStore().appearance; return ap?.record ? resolveAppearance(ap.record).look : {}; } catch { return {}; }
}
const character = createLocalCharacter(savedLook(), { prepare: (group) => lighting.addShadows(group) });
character.group.position.set(START.x, 0, START.z);
character.group.visible = false;
scene.add(character.group);

// Controls (switched off until exploring)
const walkControls = createWalkControls(camera, canvas, character);
let mode = 'walk'; // 'walk' (on foot or riding the scooter) or 'drone'

const hud = createHud({
  onSound: (yes) => { sound.mute(!yes); intro.setSound(yes); }, // the Sound switch in the help panel
  onLook: (id) => { lighting.setLook(id); saveLookChoice(id); dayNight.refresh(); }, // the Lighting choice there
  onChat: (yes) => multiplayer?.chat.setHidden(!yes), // the Chat switch there
  onPamphlet: () => pamphlet.show(mode === 'drone' ? drone.position : walkControls.position), // the button there
  onToggleMode: () => state === 'exploring' && toggleMode(),
  // While help is open nothing moves: held keys are forgotten and the pointer is handed back
  onHelpChange(open) {
    // (online, the shared clock does not stop for one player's help: clock.js ignores the pause while shared)
    if (open) { clock.pause('help'); students.quiet(); } else clock.resume('help');
    suspendInput(open);
    if (open && document.pointerLockElement === canvas) document.exitPointerLock();
    updateHint();
  },
});
// The orientation pamphlet (ui/pamphlet.js): shown on a player's first visit, once they are on campus (deployment
// below), and from the help panel. The game holds still under it. Not with ?debug (automated checks) unless ?pamphlet too.
const firstVisit = query.has('pamphlet') || (!query.has('debug') && !pamphletSeen());
const pamphlet = createPamphlet({ onChange(open) {
  hud.setCovered(open);
  if (!open) { exploredFor = 0; canvas.focus({ preventScroll: true }); } // the "Press B" message waits until it has been read
} });
// Drone mode (src/drone/): Tab turns the walker into a drone and back
const drone = createDrone({ scene, lighting, camera, domElement: canvas, character, hud });
// Touch controls (ui/touch-controls.js): on phones and tablets only, during play. They hold the same actions as the
// keys (controls/input.js), run the same shortcuts as their keys, and turn the view as the mouse does.
const touch = createTouchControls({
  onAction: (action) => { if (state === 'exploring') shortcut([action]); },
  onLook: (dx, dy) => (mode === 'drone' ? drone.turnBy(dx, dy) : walkControls.turnBy(dx, dy)),
  onZoom: (factor) => zoomView(factor),
  onChange: () => updateHint(),
  force: query.has('touch'),
});
hud.setVisible(false);
hud.hideHelp();
const stats = query.has('stats') ? createStats(renderer) : null; // development readout: add ?stats to the address
if (query.has('aerial')) { // inspection aid: lay the 2024 aerial photo over the ground
  addAerialOverlay(scene);
  hud.addCredit({ text: 'Aerial photo: USDA NAIP 2024' });
}

// ---------- the light of the day, the corner map, place names ----------
const dayNight = createDayNight({ clock, lighting, hud });
lighting.setLook(query.get('look') ?? savedLookChoice()); // Golden Contrast unless this player chose another
const gameLook = lighting.look;
hud.setLook(gameLook);
lighting.setLook(LOOK.welcome); // the opening screen always has its own; the game's comes with the starting map
// The corner map and the names of places reached (surroundings.js)
const surroundings = createSurroundings({ hud });

// ---------- where a player may be put down (spawn.js), and the starting map ----------
let spawn = null; // made once the campus has loaded; remade with the water once the map files are read
let placeNames = new Map(); // building id -> its readable name
const nameOf = (id) => placeNames.get(id) ?? null;
// Someone standing at (x, z) (a student, outdoors): nobody is put down on top of them
// (a student, outdoors, or another player on the shared campus)
const someoneAt = (x, z) => !!students.population?.agents.some((a) => !a.hidden && a.state !== 'inside' && Math.hypot(a.body.x - x, a.body.z - z) < 0.65) || !!(playingOnline && multiplayer?.someoneAt(x, z, 0.65));
const startMap = createStartMap({
  bounds: BOUNDS,
  check: (x, z) => (spawn ? spawn.find(x, z) : { ok: false, why: 'blocked', message: 'The campus is still loading.' }),
  nameAt,
  onChoose: beginAt,
});
const waterRings = (features) => features
  .flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map((p) => p[0]) : []))
  .map((ring) => ring.map(([lon, lat]) => project(lon, lat)));
// The name shown when pointing at the starting map: the building there, else a named lawn, plaza or area
let namedAreas = [];
function nameAt(x, z) {
  const building = campus?.collision.buildingAt(x, z, 0, 60);
  if (building && placeNames.has(building)) return placeNames.get(building);
  if (building) return 'A building';
  for (const area of namedAreas) if (area.contains(x, z)) return area.name;
  return null;
}
function ringArea(ring) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
  return Math.abs(a) / 2;
}
function inRing(ring, x, z) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}
// Called when a campus has loaded: the finder now, the map's drawing and names when the map files are read
function prepareStart(loaded) {
  const world = { collision: loaded.collision, surfaces: loaded.surfaces, bounds: BOUNDS };
  spawn = createSpawnFinder(world, { nameOf, people: someoneAt });
  surroundings.ready.then((data) => {
    if (campus !== loaded) return;
    if (!data) { // the map files could not be read: the buildings alone, no names
      startMap.setData(buildMinimapFeatures({ mapFiles: {}, outlines: loaded.buildingOutlines }), { places: [], streets: [] });
      return;
    }
    placeNames = new Map(data.places.filter((p) => p.id && !p.ring && !p.circle).map((p) => [p.id, cleanName(p.name)]));
    namedAreas = data.places.filter((p) => p.ring || p.circle).map((p) => ({
      name: p.name,
      size: p.circle ? Math.PI * p.circle.radius ** 2 : ringArea(p.ring),
      contains: p.circle ? (x, z) => Math.hypot(x - p.circle.x, z - p.circle.z) < p.circle.radius : (x, z) => inRing(p.ring, x, z),
    })).sort((a, b) => a.size - b.size); // the most particular (smallest) area that holds the point names it
    spawn = createSpawnFinder(world, { water: waterRings(data.mapFiles['water.geojson'] ?? []), nameOf, people: someoneAt });
    startMap.setData(data.features, buildStartLabels({ places: data.places, outlines: loaded.buildingOutlines, mapFiles: data.mapFiles }));
  });
}

// ---------- intro ----------
const intro = createIntro({
  onExplore: () => startExploring(multiplayerWanted), onOffline: () => startExploring(false), onRetry: load,
  onPauseChange: (paused) => (tour.paused = paused),
  onSound: (yes) => { sound.mute(!yes); hud.setSound(yes); }, online: multiplayerWanted,
});
const shadowReachFor = (height) => THREE.MathUtils.clamp(height * 4, 450, 6000);
const tour = createTour(camera, TOUR_SHOTS, {
  fadeOut: (seconds) => intro.fadeOut(seconds),
  fadeIn: (seconds) => intro.fadeIn(seconds),
  setCaption: (text) => intro.setCaption(text),
  // Tree detail is chosen once per shot, around the middle of its path, so
  // no tree changes shape while the shot is on screen
  prepareShot(shot) {
    const middle = new THREE.Vector3().fromArray(shot.from).add(new THREE.Vector3().fromArray(shot.to)).multiplyScalar(0.5);
    setCameraNear(1);
    campus?.trees?.regroup(middle);
    students.newView(); // people for this place
  },
}, { still: reducedMotion });

// The near plane is the closest distance the camera can see. Keeping it as
// far out as we can get away with makes distant depth much more precise.
function setCameraNear(near) {
  if (Math.abs(near - camera.near) < camera.near * 0.1) return; // close enough already
  camera.near = near;
  camera.updateProjectionMatrix();
}

function drawFrame() {
  lighting.update((state === 'exploring' || state === 'deploying') && mode === 'walk' ? 450 : shadowReachFor(camera.position.y));
  if (state === 'choosing') return; // the starting map covers the view: nothing to draw
  interiors.draw(() => renderer.render(scene, camera));
  if (!interiors.inside) lighting.finish(); // the richer lighting looks' rays and bloom
}

// Loads the campus, draws every tour view once behind the loading screen (so
// shaders, shadow maps, and tree batches are ready), then shows the menu.
async function load() {
  state = 'loading';
  intro.showLoading();
  intro.setProgress(null, 'Preparing campus');
  campus?.dispose();
  campus = null;
  try {
    campus = await loadCampus({ scene, lighting, textures, onProgress: (fraction, text) => intro.setProgress(fraction, text) });
  } catch (error) {
    console.error('The campus could not be loaded.', error);
    state = 'error';
    intro.showError('The campus could not be loaded. Check your connection and try again.');
    return;
  }
  walkControls.setWorld(campus.collision, campus.surfaces);
  scooter.setWorld(campus.collision, campus.surfaces);
  minigames.setWorld(campus.collision, campus.surfaces);
  drone.setWorld(campus.collision, campus.surfaces);
  dayNight.setTrees(campus.trees);
  surroundings.start(campus); // not waited for: the campus is explorable without the map and the names
  prepareStart(campus);
  students.start(campus, () => walkControls.position); // not waited for: the campus is explorable with or without them
  for (const { spot } of campus.statues) if (spot.credit) hud.addCredit(spot.credit);
  await renderer.compileAsync(scene, camera).catch(() => {}); // build the shaders without freezing the page
  for (let i = TOUR_SHOTS.length - 1; i >= 0; i--) { // ends on the first shot
    tour.pose(TOUR_SHOTS[i], reducedMotion ? 0.5 : 0);
    campus.trees?.regroup(camera.position);
    drawFrame();
  }
  tour.start();
  students.preview(); // people on campus behind the menu
  drawFrame();
  campus.warmedUp();
  state = 'intro';
  intro.showMenu();
  showCampusStatus();
  if (query.has('debug') && query.has('explore')) startExploring(multiplayerWanted); // for automated tests
}

// The menu says how many are on the shared campus (or that it cannot be reached)
async function showCampusStatus() {
  if (!multiplayer) return;
  try {
    const response = await fetch(statusUrl(multiplayer.url), { cache: 'no-store' });
    const info = await response.json();
    intro.setOnlineInfo(info.online >= info.capacity ? `The shared campus is full (${info.capacity} players)` : `Shared campus · ${info.online} of ${info.capacity} here now`);
  } catch {
    intro.setOnlineInfo(`The shared campus cannot be reached right now. You can still explore offline.${DEV_HINT}`);
  }
}

// The campus students, each keeping to their own day on the campus clock (campus-students.js).
// Development switches: ?npc=0 turns them off, ?npc=250 sets how many (up to 600), ?npc=off / light / medium / default / stress use a preset.
const students = createCampusStudents({ scene, camera, lighting, clock, hud, renderer, count: query.has('npc') ? query.get('npc') : undefined });
walkControls.setPeople((player, before, dt, running) => {
  if (interiors.inside) return interiors.contact(player, before, dt);
  const back = minigames.moved(player); // first: a scooter at speed sends students flying (minigames/bowling.js), and they are then not in the way
  const contact = students.contact(player, before, dt, running);
  return back ? { x: back.x + (contact?.x ?? 0), z: back.z + (contact?.z ?? 0) } : contact;
});
// A drone flying low goes round people (each a post about 1.85 m tall) rather than through them
drone.setPeople((x, z, low, high, radius) => {
  let moved = false;
  for (const a of students.population?.agents ?? []) {
    if (a.hidden || a.state === 'inside') continue;
    const b = a.body, dx = x - b.x, dz = z - b.z, reach = radius + 0.3;
    if (Math.abs(dx) > reach || Math.abs(dz) > reach || high < b.y || low > b.y + 1.85) continue;
    const d = Math.hypot(dx, dz);
    if (d >= reach) continue;
    const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0;
    x = b.x + ux * reach; z = b.z + uz * reach; moved = true;
  }
  return moved ? { x, z } : null;
});

// The electric scooter (src/scooter/): B summons it, E gets on and off, R changes mode while riding.
// "Press B for electric scooter." shows for the first SCOOTER.announce real seconds of exploring.
const scooter = createScooter({
  scene, lighting, hud, walkControls,
  busy: (x, z) => !!students.population?.agents.some((a) => !a.hidden && a.state !== 'inside' && Math.hypot(a.body.x - x, a.body.z - z) < 1.3) || !!(playingOnline && multiplayer?.someoneAt(x, z, 1.3)),
});

// ---------- inside buildings (src/interiors/) ----------
// E at a building's door goes in (interiors/index.js lists them). The interior has walls and floors of its own, and hides the campus.
const interiors = createInteriors({
  scene, lighting, hud, character, clock, someoneAt: (x, z, radius) => !!(playingOnline && multiplayer?.someoneAt(x, z, radius)), people: query.get('npc') !== '0' && query.get('npc') !== 'off',
  outdoors: () => ({ collision: campus.collision, surfaces: campus.surfaces }),
  place(at, world) {
    walkControls.setWorld(world.collision, world.surfaces);
    if (at) enterWalk(at.x, at.z, at.yaw, { capture: false, from: at.y + 0.05 }); // (updates the hint too)
  },
});

// The minigames (src/minigames/): scooter bowling, the marching band, the DPS chase, guard duty
const minigames = createMinigames({ scene, camera, lighting, hud, walkControls, character, scooter, students, minimap: () => surroundings.minimap, muted: () => sound.muted });

// ---------- multiplayer (src/multiplayer/) ----------
// This player's state for the network: where they are, which way they face, and what they are doing
// (protocol.js MODE), plus their scooter. null while not on campus.
function localState() {
  if (state !== 'exploring' && state !== 'deploying') return null;
  const ride = scooter.ride, out = { x: 0, y: 0, z: 0, h: 0, m: MODE.walk, g: true, vy: 0, l: 0, sc: scooter.placed ? [ride.state.x, ride.state.y, ride.state.z, ride.heading] : null };
  let at;
  if (mode === 'drone' && drone.active) {
    at = drone.position;
    out.m = drone.phase === 'rising' ? MODE.droneUp : drone.phase === 'landing' ? MODE.droneDown : MODE.drone;
    out.h = drone.model?.group.rotation.y ?? drone.yaw + Math.PI;
  } else {
    at = walkControls.position;
    out.h = character.group.rotation.y;
    if (drone.active) out.m = MODE.droneVanish; // growing back after a landing
    else if (walkControls.ride?.horse) { out.m = MODE.horse; out.h = walkControls.ride.heading; out.l = walkControls.ride.lean; out.g = at.grounded; out.vy = at.vy; }
    else if (walkControls.riding) { out.m = MODE.ride; out.h = ride.heading; out.l = ride.lean; }
    else { out.g = at.grounded; out.vy = at.vy; }
  }
  out.x = at.x; out.y = at.y; out.z = at.z;
  return out;
}
// The server refused this player's movement (too fast, out of order): carry on from exactly the state it sends,
// at once. The next report is then that same state, which the server believes; anything else (a landing glide,
// a take-off, the highest floor, a scooter summoned again) is refused again, and enough refusals end in a kick.
// The server only ever corrects to walking, riding or flying (game.mjs correct()).
function applyCorrection(c) {
  if (state !== 'exploring' && state !== 'deploying') return;
  interiors.release(c.x, c.z, c.m === MODE.droneUp || c.m === MODE.drone || c.m === MODE.droneDown);
  summonOnLanding = false; toggleWanted = false; // a Tab or B waiting on a take-off or landing no longer applies
  if (c.m === MODE.droneUp || c.m === MODE.drone || c.m === MODE.droneDown) {
    // Flying, at the server's place: a walker or rider turns into the drone there and then (no take-off)
    if (mode !== 'drone') enterDrone();
    drone.fly(c.x, c.y, c.z);
    updateHint();
  } else {
    // On foot (or riding): a drone, or a person growing back after a landing, is put down there and then (no glide)
    if (drone.active) {
      const wasFlying = mode === 'drone', view = { yaw: drone.yaw, pitch: drone.pitch, firstPerson: drone.firstPerson, zoom: drone.zoom };
      drone.stop();
      if (wasFlying) {
        if (view.firstPerson !== walkControls.firstPerson) walkControls.toggleFirstPerson();
        enterWalk(c.x, c.z, view.yaw, { from: c.y + 0.05, pitch: view.pitch, zoom: view.zoom });
      }
    }
    if (walkControls.riding && c.m !== (walkControls.ride.horse ? MODE.horse : MODE.ride)) walkControls.dismount();
    // Riding: the scooter (and its rider) on the server's floor. Corrected to riding while not on it: walking
    // there instead, which the server believes (riding to walking is in the game's order)
    if (walkControls.riding) walkControls.ride.place(c.x, c.z, c.h, c.y); // (or Traveler, the same way)
    else walkControls.mover.teleport(c.x, c.z, c.y + 0.05);
  }
  // The scooter as the server has it, on the server's floor; none: taken away (B summons it again)
  if (!scooter.riding) {
    if (Array.isArray(c.sc)) scooter.place(c.sc[0], c.sc[1], c.sc[2], c.sc[3]);
    else if (c.sc === 0) scooter.remove();
  }
}
const multiplayer = multiplayerWanted ? createMultiplayer({
  query, env: import.meta.env, scene, camera, lighting, hud, clock, students, character,
  localState, onCorrection: applyCorrection, onWentIn: (m) => interiors.wentIn(m),
  blocked: (from, to) => !!campus?.collision && (interiors.inside?.world.collision ?? campus.collision).raycast(from.x, from.z, to.x, to.z, from.y, to.y) < 0.98,
  chat: {
    ownHead: (out) => (mode === 'walk' && !drone.active && character.group.visible ? out.set(walkControls.position.x, walkControls.position.y + 2.15 + (walkControls.ride?.horse ? 1.1 : 0), walkControls.position.z) : null),
    canOpen: () => state === 'exploring' && !hud.helpOpen && !minigames.busy,
    onOpen() { chatHadPointer = document.pointerLockElement === canvas; clearInput(); if (chatHadPointer) document.exitPointerLock(); },
    // After sending (or Enter on nothing) the mouse looks around again at once; after Esc the browser wants a click first
    onClose(sent) { clearInput(); canvas.focus({ preventScroll: true }); if (sent && chatHadPointer) walkControls.capturePointer(); chatHadPointer = false; },
  },
}) : null;
let chatHadPointer = false; // the pointer was captured when the chat opened

// ---------- sound (src/audio/sound.js) ----------
// Everyone's footsteps. What is underfoot: ground-material.js
const sound = createSound({ surface: (feet) => (interiors.inside ? 'concrete' : groundMaterial(campus, feet)) });
hud.setSound(!sound.muted); // as it was left last time
intro.setSound(!sound.muted);
function updateSound(dt) {
  const flying = mode === 'drone', playing = state === 'exploring' && (!hud.helpOpen || playingOnline); // offline, help stops the world
  sound.update(playing, flying ? drone.position : walkControls.position, flying ? drone.yaw : walkControls.yaw);
  if (!playing) return;
  const me = walkControls.position;
  if (flying || drone.active || walkControls.riding) sound.lift(me); else sound.walk(me, character.status.phase);
  for (const s of students.population?.visuals?.shown ?? []) if (s.figure) sound.walk(s.agent.body, s.figure.character.status.phase);
  // The scooter whirrs while it rolls (also on its own, after jumping off); the drone hums from take-off until it is down
  if (scooter.ride.placed) sound.motor(scooter, 'scooter', scooter.ride.state, scooter.ride.speed, 0, dt);
  if (flying) sound.motor(drone, 'drone', drone.position, drone.flight.speed, drone.position.vy, dt);
  if (playingOnline) {
    multiplayer.remotes.eachWalker(sound.walk, sound.lift);
    multiplayer.remotes.eachMotor((key, kind, at, speed, climb) => sound.motor(key, kind, at, speed, climb, dt));
  }
}
let exploredFor = 0; // real seconds since the player was put down (for the "Press B" message)
let wasRiding = false;
let summonOnLanding = false; // B pressed as a drone: the scooter comes once the drone has landed

// B: the scooter, near the player. As a drone, it lands first (where it can) and the scooter comes then.
function summonScooter() {
  if (interiors.inside) { interiors.notify('The scooter stays outside.'); return; }
  if (mode === 'drone') {
    if (drone.flying && landDrone()) summonOnLanding = true;
    return;
  }
  scooter.summon();
}

// ---------- exploring ----------
// Walking (or riding) at a spot. facing: a yaw; from: the height to stand at (a landing), else the highest ground there
function enterWalk(x, z, facing, { capture = true, from = Infinity, pitch = null, zoom = null } = {}) {
  mode = 'walk';
  setCameraNear(WALK_NEAR);
  walkControls.enter(x, z, facing, capture && document.pointerLockElement !== canvas, from, pitch === null ? null : { pitch, zoom });
  surroundings.minimap?.setZoom(walkControls.riding ? 'bike' : 'walk');
  hud.setMode('walk');
  updateHint();
}

// Walk -> drone, where the player stands. Riding: stepped off first, the scooter parked where it stopped.
function enterDrone() {
  if (walkControls.riding) walkControls.dismount();
  const view = { yaw: walkControls.yaw, pitch: walkControls.pitch, firstPerson: walkControls.firstPerson, zoom: walkControls.zoom };
  walkControls.exit({ keepPointer: true });
  students.quiet(); // no question prompt or speech bubble for a drone
  mode = 'drone';
  drone.start(walkControls.position, view);
  surroundings.minimap?.setZoom('bike');
  hud.setMode('drone');
  updateHint();
}

// Drone -> walk: down onto good ground under it (or within DRONE.landingReach meters). None: it stays a drone and says why.
// -> true when it is landing
function landDrone() {
  if (!drone.flying || !spawn) return false;
  const { x, z } = drone.position;
  // Good ground right below, or within DRONE.landingReach, with nothing between it and the drone (spawn.js)
  const spot = spawn.landing(x, z, { underside: drone.underside, reach: DRONE.landingReach });
  if (!spot.ok) {
    drone.notify(landingMessage(spot));
    summonOnLanding = false;
    return false;
  }
  drone.land(spot, (at) => {
    if (drone.firstPerson !== walkControls.firstPerson) walkControls.toggleFirstPerson(); // the view carries over
    // Standing still at the spot (no speed carried over), looking where the drone looked, the camera where the drone's ended
    enterWalk(at.x, at.z, drone.yaw, { from: at.y + 0.05, pitch: drone.pitch, zoom: drone.zoom });
    if (summonOnLanding) { summonOnLanding = false; scooter.summon(); }
  });
  updateHint();
  return true;
}
function landingMessage(spot) {
  if (spot.why === 'outside') return 'No landing here: this is the edge of the campus. Fly back in, then press <kbd>Tab</kbd>.';
  if (spot.why === 'water') return 'No landing on water. Fly over dry ground, then press <kbd>Tab</kbd>.';
  if (spot.why === 'building') return `No safe ground below${spot.name ? ` (over ${escapeHtml(spot.name)})` : ''}. Fly over a path, lawn or plaza, then press <kbd>Tab</kbd>.`;
  if (spot.why === 'covered') return 'Something overhead is between the drone and the ground. Fly out into the open, then press <kbd>Tab</kbd>.';
  if (spot.why === 'people') return 'Someone is standing below. Move a little, then press <kbd>Tab</kbd>.';
  return 'No room to land here. Fly over open ground, then press <kbd>Tab</kbd>.';
}
const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Tab. In the middle of a change (taking off, landing, growing back) it is remembered and done once the change ends.
let toggleWanted = false;
function toggleMode() {
  if (interiors.inside) { interiors.notify('No drones indoors.'); return; }
  if (mode === 'drone' && drone.flying) landDrone();
  else if (mode === 'walk' && !drone.active) { if (minigames.allowDrone()) enterDrone(); }
  else toggleWanted = !toggleWanted; // a second Tab during the change cancels the first
}
// Every frame: a Tab remembered from the middle of a change
function settleToggle() {
  if (!toggleWanted || hud.helpOpen) return;
  if ((mode === 'drone' && drone.flying) || (mode === 'walk' && !drone.active)) { toggleWanted = false; toggleMode(); }
}

let hintBusy = false; // whether the hint was last set during a minigame that takes the keys
function updateHint() {
  const locked = document.pointerLockElement === canvas;
  if (state !== 'exploring' || hud.helpOpen) hud.setHint('');
  else if (minigames.busy) hud.setHint('');
  else if (touch?.active) hud.setHint(touch.hint()); // touch controls: how the thumbs work, until they have been used
  else if (mode === 'drone' && !locked) hud.setHint('Click to look around  ·  W A S D fly  ·  E / Q up / down  ·  Tab to land  ·  Esc for help');
  else if (mode === 'drone') hud.setHint('');
  else if (!locked && walkControls.ride?.horse) hud.setHint('Click to look around  ·  W / S go and stop  ·  A / D steer  ·  Esc for help');
  else if (!locked && walkControls.riding) hud.setHint('Click to look around  ·  W / S speed and brake  ·  A / D steer  ·  Esc for help');
  else if (!locked && interiors.inside) hud.setHint('Click to look around  ·  W A S D to move  ·  E for doors and the elevator  ·  Esc for help');
  else if (!locked) hud.setHint('Click to look around  ·  W A S D to move  ·  Space to jump  ·  Tab for the drone  ·  Esc for help');
  else hud.setHint('');
}
// Releasing the pointer (Esc, or switching windows) also lets go of every held key, so nobody keeps running
// Esc opens help and settings. While the pointer is captured, the browser keeps that key press for itself and only
// lets go of the pointer, so letting go is taken as Esc, unless the player went to another window or a panel or
// minigame let go of it. A moment later, because some browsers send the key press as well (it then opens help first).
let wasCaptured = false;
function openHelpOnRelease() {
  const captured = document.pointerLockElement === canvas;
  if (wasCaptured && !captured) setTimeout(() => {
    if (state === 'exploring' && !hud.helpOpen && !minigames.busy && !touch.active && !multiplayer?.chat.isOpen && !document.pointerLockElement && document.hasFocus()) hud.toggleHelp();
  }, 60);
  wasCaptured = captured;
}
document.addEventListener('pointerlockchange', () => {
  openHelpOnRelease();
  if (document.pointerLockElement !== canvas) clearInput();
  updateHint();
});

// "Explore campus": the menu fades out as the view darkens, the starting map fades in over the dark, and
// once it covers the screen the opening screen is removed for good (so it can never show through later).
// online: join the shared campus first (the tour goes on behind "Connecting…"); else play alone, as before multiplayer.
async function startExploring(online = false) {
  if (state !== 'intro') return;
  sound.playSong(false); // fades out from the click
  if (online && multiplayer) {
    state = 'connecting';
    intro.showConnecting('Connecting to the shared campus');
    try {
      await multiplayer.join(intro.name);
    } catch (error) {
      state = 'intro';
      sound.playSong(true);
      intro.showNetError(`${error.message || 'The shared campus could not be reached.'}${error.code === 'unreachable' ? DEV_HINT : ''}`, { canRetry: error.code !== 'outdated' });
      return;
    }
    playingOnline = true;
  } else if (multiplayer) {
    multiplayer.leave(); // nothing shared: the clock is this browser's own again
  }
  state = 'transition';
  await intro.cover(reducedMotion ? 0.01 : 0.35);
  tour.stop();
  students.endPreview();
  state = 'choosing';
  if (firstVisit) pamphlet.prepare(); // its pictures load while they choose
  lighting.setLook(gameLook); dayNight.refresh(); // unseen: the view is dark, then covered by the map
  mapCovers = startMap.show(reducedMotion ? 0.01 : 0.45).then(() => intro.dismiss());
}
let mapCovers = null; // resolves once the starting map covers the screen and the opening screen is gone
// The starting map's dots for other players: asked for while the online starting map is open, and only then
let watchingMap = false;
function watchMapPlayers(on) {
  if (on === watchingMap) return;
  watchingMap = on;
  multiplayer.watchPlayers(on ? (list, status) => startMap.setPlayers(list, status) : null);
  if (!on) startMap.setPlayers(null);
}

// A spot chosen on the starting map ({ x, y, z } from spawn.js): see deploy.js for the order of things.
// The starting map covers the screen until the world behind it has been drawn at the spot.
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
const deployment = createDeployment({
  place(spot) {
    if (state !== 'choosing' || !spawn) throw new Error('not choosing');
    state = 'deploying';
    enterWalk(spot.x, spot.z, spawn.facing(spot.x, spot.z, spot.y), { capture: false, from: spot.y + 0.05 });
    campus.grass?.prepare(spot.x, spot.z); // the lawns round the spot, built now rather than in the first frames of play
    campus.trees?.regroup(camera.position);
    students.show(); // they first appear behind the cover
  },
  // Chosen while the map was still fading in: wait until it covers the screen (and the opening screen is gone).
  // Then two frames drawn at the spot (the render loop draws while deploying), so the first thing seen is the new place.
  async settle() { await mapCovers; await nextFrame(); await nextFrame(); },
  async reveal() {
    hud.setVisible(true); // under the map, fading in with the world
    if (playingOnline) multiplayer.show();
    await startMap.hide(reducedMotion ? 0.01 : 0.5);
  },
  begin() {
    lastFrame = performance.now(); // no time jump on the first exploring frame
    exploredFor = 0; // the "Press B" message's time starts now, with the player on the ground and in control
    state = 'exploring';
    sound.endSong();
    clock.resume('screen'); // campus time starts now
    updateHint();
    canvas.tabIndex = -1;
    canvas.focus({ preventScroll: true }); // keys now go to the campus, not a hidden button
    if (firstVisit) pamphlet.show(walkControls.position);
  },
  fail(error) {
    console.warn('Starting there failed; choose again.', error);
    hud.setVisible(false);
    if (state === 'deploying') state = 'choosing';
    startMap.release('Something went wrong starting there. Choose a spot again.');
  },
});
// Online, the server has the last word on where a player may be put down (the same spawn checks, and nobody
// on top of another player); it may move the spot a little
async function beginAt(spot) {
  if (playingOnline && multiplayer) {
    if (deployment.busy || deployment.done) return false;
    const answer = await multiplayer.spawn(spot, spawn?.facing(spot.x, spot.z, spot.y) ?? 0);
    if (!answer.ok) { startMap.release(answer.message); return false; }
    spot = { ...spot, x: answer.x, y: answer.y, z: answer.z };
  }
  return deployment.deploy(spot);
}

// Click to capture the pointer (looking around on foot and as a drone)
canvas.addEventListener('click', () => {
  if (touch.active) return; // touch controls look without a pointer to capture
  if (state === 'exploring' && !hud.helpOpen) walkControls.capturePointer();
});

// Scroll (or two fingers on a trackpad) to bring the camera nearer or farther; all the way in is first person.
// Works with or without the pointer captured. A trackpad pinch arrives as small scrolls with ctrlKey set.
const ZOOM_PER_PIXEL = 0.0025;
function zoomView(factor) {
  if (state !== 'exploring' || hud.helpOpen || minigames.busy) return;
  if (mode === 'drone') drone.zoomBy(factor); else walkControls.zoomBy(factor);
}
canvas.addEventListener('wheel', (event) => {
  event.preventDefault(); // a pinch must not zoom the page
  const pixels = event.deltaY * (event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? 400 : 1) * (event.ctrlKey ? 5 : 1);
  if (pixels) zoomView(Math.exp(THREE.MathUtils.clamp(pixels, -120, 120) * ZOOM_PER_PIXEL));
}, { passive: false });

// Shortcuts, by action name (see controls/input.js): switch mode, help, first/third person.
// Nothing here fires while typing in a text field.
window.addEventListener('keydown', (event) => {
  if (state !== 'exploring' || event.defaultPrevented) return; // the intro's own buttons handle keys until then; a minigame may have used the key (Esc leaves guard duty)
  shortcut(actionsFor(event), { repeat: event.repeat, event });
});
// One key press (or a touch button, ui/touch-controls.js) as the actions it stands for
function shortcut(actions, { repeat = false, event = null } = {}) {
  const action = actions[0];
  if (!action) return;
  if (minigames.busy) { event?.preventDefault(); return; } // playing with the band: the keys are the band's
  // E: a building's door or elevator first (interiors); on or off the scooter if it is in reach, else ask the student you face where they are going.
  // As a drone, E only climbs (held, read by drone.js) and Q descends: nothing else.
  if (actions.includes('interact') && mode === 'walk' && !drone.active && !hud.helpOpen && !repeat) { if (!interiors.interact() && !interiors.inside && !minigames.interact() && !scooter.interact()) students.ask(); updateHint(); return; }
  if (event && (action === 'toggleMode' || action === 'jump')) event.preventDefault(); // Tab must not move focus; Space must not scroll or press a button
  if (repeat) return;
  if (action === 'help') {
    hud.toggleHelp();
  } else if (hud.helpOpen) {
    // every other shortcut waits until help is closed
  } else if (action === 'toggleMode') {
    toggleMode();
  } else if (action === 'toggleView') {
    if (mode === 'drone') drone.toggleFirstPerson(); else walkControls.toggleFirstPerson();
  } else if (action === 'scooter') {
    summonScooter();
  } else if (action === 'scooterMode' && mode === 'walk') {
    scooter.cycleMode();
  } else if (action === 'chat' || action === 'players') {
    if (playingOnline && multiplayer.chat.open(action)) event?.preventDefault(); // (the browser’s own use of the key, as quick find)
  } else if (action === 'minimap') {
    surroundings.minimap?.toggleHidden();
  } else if (action === 'minimapSize') {
    surroundings.minimap?.toggleSize();
  }
}


// Keep the view sized to the window
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  lighting.onResize();
});

// ---------- the one render loop ----------
let lastFrame = performance.now();
let waterTime = 0;
renderer.setAnimationLoop(() => {
  const now = performance.now();
  const dt = Math.min((now - lastFrame) / 1000, 0.05); // capped, so returning from a hidden tab causes no jump
  lastFrame = now;
  if (state === 'loading' || state === 'error' || !campus) return; // nothing to show yet
  // Online, the starting map shows where everyone else is (from the server, while it is open)
  if (multiplayer) watchMapPlayers(playingOnline && (state === 'choosing' || state === 'deploying') && startMap.open);
  // Touch controls: up only in play with nothing over it, with the buttons of the moment
  touch.update({ show: state === 'exploring' && !hud.helpOpen && !minigames.busy, mode: mode === 'drone' ? 'drone' : walkControls.ride?.horse ? 'horse' : walkControls.riding ? 'ride' : 'walk', offer: mode === 'walk' && !interiors.inside && scooter.offering });

  if (state === 'intro' || state === 'connecting') {
    tour.update(dt);
    if (!tour.paused) students.updatePreview(dt); // the menu's Pause holds them still too
  } else if (state === 'exploring') {
    const flying = mode === 'drone';
    if (flying) {
      drone.update(dt, { paused: hud.helpOpen });
      // Higher up, nothing comes close to the camera, so the near plane moves out a little (sharper distant depth)
      if (mode === 'drone') setCameraNear(THREE.MathUtils.clamp(drone.altitude * 0.008, WALK_NEAR, 0.8));
    } else {
      walkControls.update(dt, { paused: hud.helpOpen || interiors.busy });
      drone.update(dt, { paused: hud.helpOpen }); // the drone settling into the walker after a landing
    }
    settleToggle();
    interiors.update(dt, walkControls.position, mode === 'walk' && !drone.active && !walkControls.riding && !hud.helpOpen);
    exploredFor += dt;
    const scooterView = scooter.update(dt, { walking: mode === 'walk' && !interiors.inside && !interiors.offering && !minigames.offering && !minigames.busy, paused: hud.helpOpen, banner: exploredFor < SCOOTER.announce && !interiors.inside && !minigames.busy && !walkControls.ride?.horse });
    if (walkControls.riding !== wasRiding) { // e.g. Space jumped off
      wasRiding = walkControls.riding;
      surroundings.minimap?.setZoom(wasRiding ? 'bike' : 'walk');
      updateHint();
    }
    campus.trees?.update(camera.position); // cheap: only regroups after the camera has moved a fair way
    // Students carry on by themselves; offline, like everything else they hold still while help is open (online the
    // shared clock runs on, so they do too). A drone sees them by the camera (and does not bump into them as a walker does).
    if (students.population && students.population.visible === !!interiors.inside) students.population.setVisible(!interiors.inside); // out of sight from indoors
    if (!hud.helpOpen || playingOnline) students.update(dt, walkControls.position, flying ? 'map' : 'walk', !!interiors.inside);
    interiors.watch(dt, students.population, walkControls.position, !!students.remote);
    multiplayer?.setIndoors(interiors.inside?.id ?? null);
    students.talk(dt, { walking: mode === 'walk' && !interiors.inside && !interiors.offering && !drone.active && !hud.helpOpen && !walkControls.riding && !minigames.busy, player: walkControls.position, yaw: walkControls.yaw, offer: !scooterView.prompt && !minigames.offering });
    minigames.update(dt, { walking: mode === 'walk' && !drone.active && !interiors.inside, paused: hud.helpOpen });
    if (minigames.busy !== hintBusy) { hintBusy = minigames.busy; updateHint(); } // the band's keys replace the walking ones
    const me = flying ? drone.position : walkControls.position;
    surroundings.update(dt, { walking: true, player: me, heading: flying ? drone.yaw : walkControls.yaw, quiet: hud.helpOpen, announce: !flying || drone.altitude < 25 });
  }
  // Other players on the shared campus: this player's state goes out, theirs is drawn (src/multiplayer/)
  if (playingOnline && (state === 'exploring' || state === 'deploying')) multiplayer.frame(dt, mode === 'drone' ? camera.position : walkControls.position);
  updateSound(dt);
  dayNight.update(); // the light of this moment of campus time (real frame time drives everything else)
  navDev?.update(dt); // development only (?nav); null in normal play
  collisionDev?.update(dt); // development only (?collision); null in normal play
  waterTime += dt;
  campus.updateWater(waterTime);
  coliseumCrowd.update(dt, camera.position, { paused: hud.helpOpen || state === 'frozen' }); // the camera has no parent, so this is world space
  // Grass detail is centered on the player when walking, on the drone when flying (fine when low), on the camera otherwise
  const walking = (state === 'exploring' || state === 'deploying') && mode === 'walk';
  if (state === 'exploring' && mode === 'drone') campus.grass?.update(drone.position, waterTime, drone.altitude < 5 ? 'walk' : 'map');
  else campus.grass?.update(walking ? walkControls.position : camera.position, waterTime, walking ? 'walk' : 'map');
  drawFrame();
  stats?.frame();
});

// Development only: ?students opens the student appearance preview instead of
// the campus (src/character/dev/preview.js). The game itself never starts then.
if (query.has('students')) import('./character/dev/preview.js').then(({ startPreview }) => startPreview());
else load();

// Development only: add ?nav to the address to see the walking network that
// future campus characters will use (src/nav/). Nothing of it loads otherwise.
let navDev = null;
if (query.has('nav')) {
  import('./nav/dev/index.js').then(({ startNavDev }) => {
    navDev = startNavDev({ scene, camera, get campus() { return campus; } });
  });
}

// Development only: add ?collision to the address to see what blocks and
// holds up a walker around the player (src/controls/collision-dev.js).
let collisionDev = null;
if (query.has('collision')) {
  import('./controls/collision-dev.js').then(({ startCollisionDev }) => {
    collisionDev = startCollisionDev({ scene, camera, walkControls, drone, get campus() { return campus; }, get mode() { return mode; } });
  });
}

// For checking things from the browser console: add ?debug to the address
if (query.has('debug')) {
  import('./debug.js').then(({ createDebug }) => {
    window.__debug = createDebug({
      scene, camera, renderer, walkControls, character, tour, startExploring,
      get campus() { return campus; }, get mode() { return mode; }, get state() { return state; }, get students() { return students.population; }, campusStudents: students, clock, dayNight, surroundings, restartStudents: (n) => students.restart(n),
      interiors, sound, minigames, scooter, summonScooter, get exploredFor() { return exploredFor; },
      drone, enterDrone: () => mode === 'walk' && !drone.active && enterDrone(), landDrone, toggleMode, startMap, get spawn() { return spawn; },
      // Begin at a world point as if it were clicked on the starting map (-> the spot, or the reason it was refused)
      chooseStart(x, z) { const spot = spawn.find(x, z); startMap.choose(x, z); return spot; },
      deployment, intro, touch, isHeld, pamphlet,
      get multiplayer() { return multiplayer; }, get playingOnline() { return playingOnline; }, localState,
      freeze() { tour.stop(); state = 'frozen'; },
    });
  });
}
