// Scene, renderer, render loop, and switching between map view and walk mode.
import * as THREE from 'three';
import { START, GOLD, CARDINAL, WALK_NEAR, MAP_NEAR_PER_ALTITUDE } from './config.js';
import { loadBuildings } from './buildings.js';
import { loadGround } from './ground.js';
import { createLighting } from './lighting.js';
import { createTextures } from './textures.js';
import { loadTrees } from './trees.js';
import { loadPlanting } from './vegetation/planting.js';
import { loadStatues } from './landmarks/statues.js';
import { addAerialOverlay } from './aerial-overlay.js';
import { createCharacter } from './character.js';
import { createCollision } from './controls/collision.js';
import { createMapControls } from './controls/map-controls.js';
import { createWalkControls } from './controls/walk-controls.js';
import { createHud } from './ui/hud.js';

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();

// Camera (1 unit = 1 meter; Tommy Trojan is at 0, 0, 0; north is -z)
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 8000);

// Sun, shadows, fog, and sky
const lighting = createLighting(scene, camera, renderer);

// Ground layers: grass, plazas, roads, paths, water
const textures = createTextures(renderer);
loadGround(textures).then((ground) => {
  scene.add(ground);
  lighting.addShadows(ground, { cast: false });
});

// Character, standing at the "you are here" spot until walk mode moves it
const character = createCharacter();
character.group.position.set(START.x, 0, START.z);
scene.add(character.group);
lighting.addShadows(character.group);

// "You are here" marker: a pin above the character, only shown in map view
const marker = new THREE.Group();
const pin = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 16), new THREE.MeshBasicMaterial({ color: CARDINAL }));
pin.rotation.x = Math.PI; // point down
pin.position.y = 0.7;
const pinTop = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), new THREE.MeshBasicMaterial({ color: GOLD }));
pinTop.position.y = 1.6;
marker.add(pin, pinTop);
scene.add(marker);

// Controls
const mapControls = createMapControls(camera, canvas);
const walkControls = createWalkControls(camera, canvas, character);
let mode = 'map';
let collision = null;

const hud = createHud({ onToggleMode: toggleMode });

// The near plane is the closest distance the camera can see. Keeping it as
// far out as we can get away with makes distant depth much more precise.
function setCameraNear(near) {
  if (Math.abs(near - camera.near) < camera.near * 0.1) return; // close enough already
  camera.near = near;
  camera.updateProjectionMatrix();
}

function enterMap() {
  const { x, z } = walkControls.position;
  const rotation = walkControls.yaw; // keep facing the same way
  walkControls.exit();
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
  if (mode === 'map') hud.setHint('Double-click the ground to walk there, or press Tab to walk from the pin');
  else if (document.pointerLockElement !== canvas) hud.setHint('Click to look around');
  else hud.setHint('');
}
document.addEventListener('pointerlockchange', updateHint);

// Walk mode: click to capture the pointer
canvas.addEventListener('click', () => {
  if (mode === 'walk') walkControls.capturePointer();
});

// Map view: double-click the ground to drop into walk mode there
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const pointer = new THREE.Vector2();
const dropPoint = new THREE.Vector3();
canvas.addEventListener('dblclick', (event) => {
  if (mode !== 'map') return;
  pointer.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  if (!raycaster.ray.intersectPlane(groundPlane, dropPoint)) return;
  const buildings = scene.getObjectByName('buildings');
  const onBuilding = buildings && raycaster.intersectObject(buildings).length > 0;
  if (onBuilding || (collision && collision.isInsideBuilding(dropPoint.x, dropPoint.z))) {
    hud.setHint("Can't walk on a building. Double-click open ground instead.");
    return;
  }
  // Face the same way the map camera was facing
  enterWalk(dropPoint.x, dropPoint.z, mapControls.yaw);
});

// Keys: Tab switches mode, H shows help, V switches third/first person
window.addEventListener('keydown', (event) => {
  if (event.code === 'Tab') {
    event.preventDefault(); // stop Tab from moving browser focus
    if (!event.repeat) {
      hud.hideHelp();
      toggleMode();
    }
  } else if (event.code === 'KeyH' && !event.repeat) {
    hud.toggleHelp();
  } else if (event.code === 'KeyV' && !event.repeat && mode === 'walk') {
    walkControls.toggleFirstPerson();
  }
});

// Buildings, then collision built from their outlines
loadBuildings(textures).then(({ mesh, outlines, count }) => {
  scene.add(mesh);
  lighting.addShadows(mesh);
  collision = createCollision(outlines);
  walkControls.setCollision(collision);
  console.log(`Loaded ${count} buildings, ${collision.segmentCount} wall segments`);
  loadVegetation(outlines);
});

// Trees and planting come last: they need the building outlines so nothing
// is planted inside a building. If either fails, the rest of the scene is
// unaffected and the problem is reported in the console.
let trees = null;
function loadVegetation(outlines) {
  loadTrees({ outlines, lighting })
    .then((loaded) => {
      trees = loaded;
      scene.add(loaded.group);
    })
    .catch((error) => console.error('Trees could not be loaded; the campus is shown without them.', error));
  loadPlanting({ outlines, lighting })
    .then(({ mesh }) => scene.add(mesh))
    .catch((error) => console.error('Shrubs and flowers could not be loaded; the campus is shown without them.', error));
}

// Inspection aid: add ?aerial to the page address to lay the 2024 aerial photo over the ground
if (new URLSearchParams(window.location.search).has('aerial')) {
  addAerialOverlay(scene);
  hud.addCredit({ text: 'Aerial photo: USDA NAIP 2024' });
}

// Statue models, for any statue whose .glb file has been added to public/models/
loadStatues().then((statues) => {
  for (const { spot, object } of statues) {
    scene.add(object);
    lighting.addShadows(object);
    if (spot.credit) hud.addCredit(spot.credit);
  }
});

// Start in map view above the "you are here" spot
walkControls.enter(START.x, START.z, START.yaw, false);
enterMap();

// TEMPORARY: fps and draw call readout in the top-left corner
const readout = document.createElement('div');
readout.style.cssText =
  'position:fixed;top:8px;left:8px;padding:4px 8px;background:rgba(0,0,0,.6);color:#fff;font:12px monospace;border-radius:4px';
document.body.appendChild(readout);
let frames = 0;
let lastReadout = performance.now();

// Keep the view sized to the window
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  lighting.onResize();
});

// Render loop
let lastFrame = performance.now();
renderer.setAnimationLoop(() => {
  const frameStart = performance.now();
  const dt = Math.min((frameStart - lastFrame) / 1000, 0.05); // cap so a paused tab doesn't cause a huge jump
  lastFrame = frameStart;

  if (mode === 'map') {
    mapControls.update(dt);
    // Flying higher, nothing is close to the camera, so push the near plane out
    setCameraNear(THREE.MathUtils.clamp(mapControls.altitude * MAP_NEAR_PER_ALTITUDE, 0.5, 100));
    // Keep the pin a readable size however far the camera is
    const { x, z } = walkControls.position;
    marker.position.set(x, 2.2, z);
    marker.scale.setScalar(Math.max(1, camera.position.distanceTo(marker.position) / 45));
  } else {
    walkControls.update(dt);
  }
  trees?.update(camera.position); // cheap: only regroups after the camera has moved a fair way
  // Shadows reach further the higher the camera is
  lighting.update(mode === 'walk' ? 450 : THREE.MathUtils.clamp(mapControls.altitude * 4, 450, 6000));
  renderer.render(scene, camera);

  frames++;
  const now = performance.now();
  if (now - lastReadout >= 1000) {
    const fps = Math.round((frames * 1000) / (now - lastReadout));
    const { calls, triangles } = renderer.info.render;
    readout.textContent = `${fps} fps | ${calls} draw calls | ${triangles.toLocaleString()} triangles`;
    window.__stats = { fps, calls, triangles };
    frames = 0;
    lastReadout = now;
  }
});

// For checking things from the browser console
window.__debug = { scene, get trees() { return trees; }, buildings: () => scene.getObjectByName('buildings').userData.buildings, walkControls, mapControls, camera, get mode() { return mode; }, get collision() { return collision; } };
