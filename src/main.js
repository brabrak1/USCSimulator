// Phase 0: blank scene with sky, ground, a few test boxes, and simple
// trackpad + keyboard controls. Replaced by the real setup in later phases.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Scene and sky color
const scene = new THREE.Scene();
scene.background = new THREE.Color('#BFD9F2');

// Camera (1 unit = 1 meter)
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 5000);
camera.position.set(40, 30, 60);

// Lights
scene.add(new THREE.HemisphereLight('#ffffff', '#7FAF5F', 1.2));
const sun = new THREE.DirectionalLight('#ffffff', 2);
sun.position.set(-50, 80, 30);
scene.add(sun);

// Ground: a large flat plane (2 km x 2 km)
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(2000, 2000),
  new THREE.MeshStandardMaterial({ color: '#7FAF5F' })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// A few test boxes: [x, z, width, height, depth, color]
const boxes = [
  [0, 0, 10, 10, 10, '#B5563C'],
  [25, -10, 8, 20, 8, '#E8DCC4'],
  [-20, 15, 15, 6, 12, '#8C4A32'],
  [10, 30, 6, 14, 6, '#990000'],
  [-30, -25, 12, 30, 12, '#FFCC00'],
];
for (const [x, z, w, h, d, color] of boxes) {
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color })
  );
  box.position.set(x, h / 2, z);
  scene.add(box);
}

// Controls, all usable with trackpad + keyboard:
//   one-finger click-drag  = look around (orbit)
//   two-finger scroll/pinch = zoom
//   Shift + click-drag or arrow keys = pan
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 5, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.05; // never look from below the ground
controls.minDistance = 5;
controls.maxDistance = 1000;
controls.keyPanSpeed = 20;
controls.listenToKeyEvents(window);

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
});
