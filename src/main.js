// Scene, renderer, and render loop.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BBOX } from './config.js';
import { project } from './projection.js';
import { loadBuildings } from './buildings.js';

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Scene and sky color
const scene = new THREE.Scene();
scene.background = new THREE.Color('#BFD9F2');

// Camera (1 unit = 1 meter; Tommy Trojan is at 0, 0, 0; north is -z)
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 8000);
camera.position.set(250, 350, 500);

// Lights
scene.add(new THREE.HemisphereLight('#ffffff', '#7FAF5F', 1.2));
const sun = new THREE.DirectionalLight('#ffffff', 2);
sun.position.set(-300, 400, 200);
scene.add(sun);

// Ground: a large flat plane
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(6000, 6000),
  new THREE.MeshStandardMaterial({ color: '#7FAF5F' })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// Buildings. The outlines are kept for collision in Phase 3.
let buildingOutlines = [];
loadBuildings().then(({ mesh, outlines, count }) => {
  scene.add(mesh);
  buildingOutlines = outlines;
  console.log(`Loaded ${count} buildings`);
});

// Temporary controls until Phase 3:
//   one-finger click-drag = orbit, two-finger scroll/pinch = zoom,
//   Shift + click-drag or arrow keys = pan
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.05; // never look from below the ground
controls.minDistance = 20;
controls.maxDistance = 3000;
controls.keyPanSpeed = 20;
controls.listenToKeyEvents(window);

// TEMPORARY (Phase 2 check): press T for a straight-down view of the whole
// area with north up, to compare against Google Maps.
const boxNW = project(BBOX.west, BBOX.north);
const boxSE = project(BBOX.east, BBOX.south);
const boxCenter = { x: (boxNW.x + boxSE.x) / 2, z: (boxNW.z + boxSE.z) / 2 };
window.addEventListener('keydown', (event) => {
  if (event.code !== 'KeyT') return;
  controls.target.set(boxCenter.x, 0, boxCenter.z);
  // The tiny z offset keeps north at the top of the screen
  camera.position.set(boxCenter.x, 1900, boxCenter.z + 0.01);
  controls.update();
});

// TEMPORARY (Phase 2 check): fps and draw call readout in the top-left corner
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
});

// Render loop
renderer.setAnimationLoop(() => {
  controls.update();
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
