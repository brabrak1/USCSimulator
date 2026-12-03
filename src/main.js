// Starts everything and runs the one render loop. The app is always in
// exactly one state, and each state has one thing steering the camera:
//   loading     the loading screen is up; nothing is drawn for the visitor
//   intro       the camera tour plays behind the menu (tour.js steers)
//   transition  fading from the intro into exploration (nothing steers)
//   exploring   map view or walk mode (map-controls.js or walk-controls.js steers)
//   error       loading failed; the visitor can retry
import * as THREE from 'three';
import { START, GOLD, CARDINAL, WALK_NEAR, MAP_NEAR_PER_ALTITUDE } from './config.js';
import { createLighting } from './lighting.js';
import { createTextures } from './textures.js';
import { loadCampus } from './loading.js';
import { addAerialOverlay } from './aerial-overlay.js';
import { createCharacter } from './character/character.js';
import { createMapControls } from './controls/map-controls.js';
import { createWalkControls } from './controls/walk-controls.js';
import { actionsFor, suspendInput, clearInput } from './controls/input.js';
import { createHud } from './ui/hud.js';
import { createIntro } from './ui/intro.js';
import { createTour } from './tour.js';
import { TOUR_SHOTS } from './tour-shots.js';
import { createStats } from './ui/stats.js';
import { createCampusStudents } from './campus-students.js';
import { createClock } from './clock.js';
import { createDayNight } from './day-night.js';
import { createSurroundings } from './surroundings.js';
import { TIME } from './config.js';

const query = new URLSearchParams(window.location.search);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let state = 'loading';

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
const textures = createTextures(renderer);
let campus = null; // everything loading.js loads: ground, buildings, trees, collision...

// Character and the "you are here" pin; both stay hidden until exploring.
// The look can be changed here, e.g. createCharacter({ backpack: null, hair: '#6B4A2B' }).
const character = createCharacter();
character.group.position.set(START.x, 0, START.z);
character.group.visible = false;
scene.add(character.group);
lighting.addShadows(character.group);
const marker = new THREE.Group();
const pin = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 16), new THREE.MeshBasicMaterial({ color: CARDINAL }));
pin.rotation.x = Math.PI; // point down
pin.position.y = 0.7;
const pinTop = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), new THREE.MeshBasicMaterial({ color: GOLD }));
pinTop.position.y = 1.6;
marker.add(pin, pinTop);
marker.visible = false;
scene.add(marker);

// Controls (both switched off until exploring)
const mapControls = createMapControls(camera, canvas);
const walkControls = createWalkControls(camera, canvas, character);
mapControls.enabled = false;
let mode = 'map';

const hud = createHud({
  onToggleMode: () => state === 'exploring' && toggleMode(),
  // While help is open nothing moves: held keys are forgotten and the pointer is handed back
  onHelpChange(open) {
    if (open) { clock.pause('help'); students.quiet(); } else clock.resume('help');
    suspendInput(open);
    if (open && document.pointerLockElement === canvas) document.exitPointerLock();
    updateHint();
  },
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
// The corner map and the names of places reached (surroundings.js)
const surroundings = createSurroundings({ hud });

// ---------- intro ----------
const intro = createIntro({ onExplore: startExploring, onRetry: load, onPauseChange: (paused) => (tour.paused = paused) });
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
  lighting.update(state === 'exploring' && mode === 'walk' ? 450 : shadowReachFor(camera.position.y));
  renderer.render(scene, camera);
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
  dayNight.setTrees(campus.trees);
  surroundings.start(campus); // not waited for: the campus is explorable without the map and the names
  students.start(campus, () => walkControls.position); // not waited for: the campus is explorable with or without them
  for (const { spot } of campus.statues) if (spot.credit) hud.addCredit(spot.credit);
  await renderer.compileAsync(scene, camera).catch(() => {}); // build the shaders without freezing the page
  for (let i = TOUR_SHOTS.length - 1; i >= 0; i--) { // ends on the first shot
    tour.pose(TOUR_SHOTS[i], reducedMotion ? 0.5 : 0);
    campus.trees?.regroup(camera.position);
    drawFrame();
  }
  tour.start();
  drawFrame();
  campus.warmedUp();
  state = 'intro';
  intro.showMenu();
  if (query.has('debug') && query.has('explore')) startExploring(); // for automated tests
}

// The campus students, each keeping to their own day on the campus clock (campus-students.js).
// Development switches: ?npc=0 turns them off, ?npc=250 sets how many (up to 600), ?npc=off / light / medium / default / stress use a preset.
const students = createCampusStudents({ scene, camera, lighting, clock, hud, renderer, count: query.has('npc') ? query.get('npc') : undefined });
walkControls.setPeople((player, before, dt, running) => students.contact(player, before, dt, running));

// ---------- exploring ----------
function enterMap() {
  const { x, z } = walkControls.position;
  const rotation = walkControls.yaw; // keep facing the same way
  walkControls.exit();
  students.quiet(); // no prompt or bubble in map view
  mode = 'map';
  mapControls.enabled = true;
  mapControls.lookAt(x, z, 150, rotation, 0.9); // above your current position
  marker.visible = true;
  hud.setMode('map');
  updateHint();
}

function enterWalk(x, z, facing) {
  mode = 'walk';
  mapControls.enabled = false;
  setCameraNear(WALK_NEAR);
  marker.visible = false;
  walkControls.enter(x, z, facing);
  hud.setMode('walk');
  updateHint();
}

function toggleMode() {
  if (mode === 'map') {
    const { x, z } = walkControls.position;
    enterWalk(x, z, walkControls.yaw); // back to where you last stood
  } else {
    enterMap();
  }
}

function updateHint() {
  if (state !== 'exploring' || hud.helpOpen) hud.setHint('');
  else if (mode === 'map') hud.setHint('Double-click the ground to walk there, or press Tab to walk from the pin');
  else if (document.pointerLockElement !== canvas) hud.setHint('Click to look around  ·  W A S D to move  ·  Space to jump  ·  H for help');
  else hud.setHint('');
}
// Releasing the pointer (Esc, or switching windows) also lets go of every held key, so nobody keeps running
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== canvas) clearInput();
  updateHint();
});

// "Explore campus": fade to dark, move to the starting view, fade back in,
// and only then hand the controls to the visitor. Accepted once.
async function startExploring() {
  if (state !== 'intro') return;
  state = 'transition';
  tour.stop();
  const fade = reducedMotion ? 0.01 : 0.45;
  await intro.fadeOut(fade);
  // Start in map view above the "you are here" spot, standing still
  walkControls.enter(START.x, START.z, START.yaw, false);
  enterMap();
  mapControls.enabled = false; // not yet: wait for the fade
  mapControls.update(0);
  campus.trees?.regroup(camera.position);
  students.show(); // they first appear behind the fade
  drawFrame();
  await intro.leave(reducedMotion ? 0.01 : 0.7);
  hud.setVisible(true);
  mapControls.enabled = true;
  lastFrame = performance.now(); // no time jump on the first exploring frame
  state = 'exploring';
  clock.resume('screen'); // campus time starts now
  updateHint();
  canvas.tabIndex = -1;
  canvas.focus({ preventScroll: true }); // keys now go to the campus, not a hidden button
}

// Walk mode: click to capture the pointer
canvas.addEventListener('click', () => {
  if (state === 'exploring' && mode === 'walk' && !hud.helpOpen) walkControls.capturePointer();
});

// Map view: double-click the ground to drop into walk mode there
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const pointer = new THREE.Vector2();
const dropPoint = new THREE.Vector3();
canvas.addEventListener('dblclick', (event) => {
  if (state !== 'exploring' || mode !== 'map') return;
  pointer.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  if (!raycaster.ray.intersectPlane(groundPlane, dropPoint)) return;
  const buildings = scene.getObjectByName('buildings');
  const onBuilding = buildings && raycaster.intersectObject(buildings).length > 0;
  if (onBuilding || campus.collision.isInsideBuilding(dropPoint.x, dropPoint.z)) {
    hud.setHint("Can't walk on a building. Double-click open ground instead.");
    return;
  }
  enterWalk(dropPoint.x, dropPoint.z, mapControls.yaw); // face the way the map camera faced
});

// Shortcuts, by action name (see controls/input.js): switch mode, help, first/third person.
// Nothing here fires while typing in a text field.
window.addEventListener('keydown', (event) => {
  if (state !== 'exploring') return; // the intro's own buttons handle keys until then
  const actions = actionsFor(event), action = actions[0];
  if (!action) return;
  if (actions.includes('interact') && mode === 'walk' && !hud.helpOpen && !event.repeat) { students.ask(); return; } // E: ask the student you face where they are going
  if (action === 'toggleMode' || action === 'jump') event.preventDefault(); // Tab must not move focus; Space must not scroll or press a button
  if (event.repeat) return;
  if (action === 'help') {
    hud.toggleHelp();
  } else if (hud.helpOpen) {
    // every other shortcut waits until help is closed
  } else if (action === 'toggleMode') {
    toggleMode();
  } else if (action === 'toggleView' && mode === 'walk') {
    walkControls.toggleFirstPerson();
  } else if (action === 'minimap') {
    surroundings.minimap?.toggleHidden();
  } else if (action === 'minimapSize') {
    surroundings.minimap?.toggleSize();
  }
});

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

  if (state === 'intro') {
    tour.update(dt);
  } else if (state === 'exploring') {
    if (mode === 'map') {
      mapControls.update(dt);
      // Flying higher, nothing is close to the camera, so push the near plane out
      setCameraNear(THREE.MathUtils.clamp(mapControls.altitude * MAP_NEAR_PER_ALTITUDE, 0.5, 100));
      // Keep the pin a readable size however far the camera is
      const { x, y, z } = walkControls.position;
      marker.position.set(x, y + 2.2, z);
      marker.scale.setScalar(Math.max(1, camera.position.distanceTo(marker.position) / 45));
    } else {
      walkControls.update(dt);
    }
    campus.trees?.update(camera.position); // cheap: only regroups after the camera has moved a fair way
    // Students carry on by themselves; like everything else they hold still while help is open
    if (!hud.helpOpen) students.update(dt, walkControls.position, mode);
    students.talk(dt, { walking: mode === 'walk' && !hud.helpOpen, player: walkControls.position, yaw: walkControls.yaw });
    surroundings.update(dt, { walking: mode === 'walk', player: walkControls.position, heading: walkControls.yaw, view: camera.position, viewHeading: mapControls.yaw, quiet: hud.helpOpen });
  }
  dayNight.update(); // the light of this moment of campus time (real frame time drives everything else)
  navDev?.update(dt); // development only (?nav); null in normal play
  collisionDev?.update(dt); // development only (?collision); null in normal play
  waterTime += dt;
  campus.updateWater(waterTime);
  // Grass detail is centered on the player when walking, on the camera otherwise
  const walking = state === 'exploring' && mode === 'walk';
  campus.grass?.update(walking ? walkControls.position : camera.position, waterTime, walking ? 'walk' : 'map');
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
    navDev = startNavDev({ scene, camera, mapControls, get campus() { return campus; } });
  });
}

// Development only: add ?collision to the address to see what blocks and
// holds up a walker around the player (src/controls/collision-dev.js).
let collisionDev = null;
if (query.has('collision')) {
  import('./controls/collision-dev.js').then(({ startCollisionDev }) => {
    collisionDev = startCollisionDev({ scene, camera, mapControls, walkControls, get campus() { return campus; }, get mode() { return mode; } });
  });
}

// For checking things from the browser console: add ?debug to the address
if (query.has('debug')) {
  import('./debug.js').then(({ createDebug }) => {
    window.__debug = createDebug({
      scene, camera, renderer, mapControls, walkControls, character, tour, startExploring,
      get campus() { return campus; }, get mode() { return mode; }, get state() { return state; }, get students() { return students.population; }, campusStudents: students, clock, dayNight, surroundings, restartStudents: (n) => students.restart(n),
      freeze() { tour.stop(); mapControls.enabled = false; state = 'frozen'; },
    });
  });
}
