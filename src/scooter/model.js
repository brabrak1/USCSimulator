// The electric scooter's look: a stand-up kick-scooter shape with a battery
// deck, small solid wheels, a folding stem, T handlebar with grips, a
// headlight and a red tail light. Generic, no maker's design or name.
// Built in meters around the spot where the rider stands: +z is forward,
// y = 0 the ground, the deck's top SCOOTER.deck above it. No input, no
// physics: ride.js says where it is, setSteer turns the bar, roll spins the wheels.
import * as THREE from 'three';
import { CARDINAL, GOLD, SCOOTER } from '../config.js';

const WHEEL = 0.11; // wheel radius (about 8.5 inches across)
const REAR_Z = -0.43, FRONT_Z = 0.47; // axles
const BAR_Y = 1.1, BAR_Z = 0.37; // the middle of the handlebar
const BAR_WIDTH = 0.5;

// Materials are shared by every scooter (there is only ever one, but it may be rebuilt)
let materials = null;
function getMaterials() {
  if (materials) return materials;
  const standard = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  materials = {
    body: standard('#24272c', 0.45, 0.35), // the deck and stem: dark graphite
    tape: standard('#151515', 0.95), // grip tape on the deck
    tire: standard('#111111', 0.85),
    hub: standard('#9aa0a6', 0.35, 0.8),
    metal: standard('#5d636a', 0.35, 0.7), // fork, folding latch, kickstand
    accent: standard(CARDINAL, 0.5, 0.15), // stripe along the deck, stem collar, fenders
    gold: standard(GOLD, 0.4, 0.3),
    grip: standard('#1c1c1c', 0.9),
    light: standard('#fff6dd', 0.3, 0, { emissive: '#fff1c4', emissiveIntensity: 1.2 }),
    tail: standard('#ff2a1a', 0.4, 0, { emissive: '#ff1a0a', emissiveIntensity: 0.9 }),
    screen: standard('#0d1a22', 0.2, 0, { emissive: '#3bb3ff', emissiveIntensity: 0.35 }),
  };
  return materials;
}

// A round bar from a to b ([x, y, z])
function tube(a, b, radius, material, segments = 10) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
  const length = from.distanceTo(to);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, segments), material);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
  return mesh;
}
function box(w, h, d, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

// A wheel turning about the x axis: tire, hub, and a few spokes so the spin shows
function wheel(m) {
  const group = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.TorusGeometry(WHEEL - 0.025, 0.025, 10, 24), m.tire);
  tire.rotation.y = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL - 0.045, WHEEL - 0.045, 0.036, 18), m.hub);
  hub.rotation.z = Math.PI / 2;
  group.add(tire, hub);
  for (let i = 0; i < 3; i++) {
    const spoke = box(0.042, (WHEEL - 0.04) * 2, 0.018, m.metal, 0, 0, 0);
    spoke.rotation.x = (i * Math.PI) / 3;
    group.add(spoke);
  }
  return group;
}

// A fender: part of a ring over the wheel, open underneath
function fender(m, from, to) {
  const geometry = new THREE.CylinderGeometry(WHEEL + 0.03, WHEEL + 0.03, 0.062, 16, 1, true, from, to - from);
  const mesh = new THREE.Mesh(geometry, m.accent);
  mesh.rotation.z = Math.PI / 2;
  return mesh;
}

export function createScooterModel() {
  const m = getMaterials();
  const group = new THREE.Group();
  group.name = 'scooter';
  const top = SCOOTER.deck;

  // The deck (the battery is inside it): grip tape on top, a cardinal stripe along each side
  const deckLength = 0.6, deckZ = -0.03;
  group.add(box(0.17, 0.055, deckLength, m.body, 0, top - 0.03, deckZ));
  group.add(box(0.15, 0.006, deckLength - 0.06, m.tape, 0, top + 0.001, deckZ - 0.01));
  for (const side of [-1, 1]) group.add(box(0.004, 0.014, deckLength - 0.08, m.accent, side * 0.0865, top - 0.022, deckZ));
  // The rear: arms from the deck to the back axle, a fender with a tail light
  for (const side of [-1, 1]) group.add(tube([side * 0.04, top - 0.03, deckZ - deckLength / 2 + 0.02], [side * 0.04, WHEEL, REAR_Z], 0.012, m.body, 8));
  const rear = wheel(m);
  rear.position.set(0, WHEEL, REAR_Z);
  group.add(rear);
  const rearFender = fender(m, -0.1, Math.PI * 0.62);
  rearFender.position.set(0, WHEEL, REAR_Z);
  group.add(rearFender);
  group.add(box(0.05, 0.022, 0.012, m.tail, 0, WHEEL + 0.06, REAR_Z - 0.135));
  // The neck: the deck rises to the folding joint at the foot of the stem
  group.add(tube([0, top - 0.03, deckZ + deckLength / 2 - 0.03], [0, 0.24, 0.44], 0.03, m.body));
  group.add(box(0.07, 0.05, 0.06, m.metal, 0, 0.24, 0.44)); // folding latch

  // The front: stem, fork, wheel, bar and light turn together about the steering axis
  const front = new THREE.Group();
  front.position.set(0, 0, FRONT_Z);
  group.add(front);
  const at = (x, y, z) => [x, y, z - FRONT_Z]; // positions given in scooter space, placed in the steering group
  front.add(tube(at(0, 0.26, 0.445), at(0, BAR_Y - 0.03, BAR_Z), 0.022, m.body)); // the stem, raked back a little
  front.add(tube(at(0, 0.42, 0.43), at(0, 0.5, 0.425), 0.027, m.accent)); // a cardinal collar at the fold
  front.add(tube(at(0, 0.62, 0.413), at(0, 0.66, 0.41), 0.0235, m.gold)); // and a thin gold band
  for (const side of [-1, 1]) front.add(tube(at(side * 0.036, 0.27, 0.445), at(side * 0.036, WHEEL, FRONT_Z), 0.011, m.metal, 8)); // fork
  const frontWheel = wheel(m);
  frontWheel.position.set(0, WHEEL, 0);
  front.add(frontWheel);
  const frontFender = fender(m, Math.PI * 0.18, Math.PI * 0.95);
  frontFender.position.set(0, WHEEL, 0);
  front.add(frontFender);
  // T bar with grips, a small display, a brake lever
  front.add(tube(at(-BAR_WIDTH / 2, BAR_Y, BAR_Z), at(BAR_WIDTH / 2, BAR_Y, BAR_Z), 0.014, m.body));
  for (const side of [-1, 1]) {
    front.add(tube(at(side * (BAR_WIDTH / 2 - 0.115), BAR_Y, BAR_Z), at(side * (BAR_WIDTH / 2 + 0.006), BAR_Y, BAR_Z), 0.019, m.grip));
    front.add(tube(at(side * (BAR_WIDTH / 2 - 0.13), BAR_Y + 0.008, BAR_Z + 0.012), at(side * (BAR_WIDTH / 2 - 0.03), BAR_Y - 0.004, BAR_Z + 0.07), 0.005, m.metal, 6));
  }
  front.add(box(0.075, 0.022, 0.05, m.body, ...at(0, BAR_Y + 0.016, BAR_Z)));
  const screen = box(0.058, 0.003, 0.034, m.screen, ...at(0, BAR_Y + 0.028, BAR_Z));
  front.add(screen);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.03, 14), m.light);
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(...at(0, BAR_Y - 0.075, BAR_Z + 0.035));
  front.add(lamp);
  front.add(box(0.07, 0.04, 0.03, m.body, ...at(0, BAR_Y - 0.075, BAR_Z + 0.012)));

  // Kickstand on the left, folded up while riding
  const stand = new THREE.Group();
  stand.position.set(0.075, top - 0.05, 0.02);
  const leg = tube([0, 0, 0], [0.11, -(top - 0.06), -0.13], 0.008, m.metal, 6);
  stand.add(leg);
  group.add(stand);

  group.traverse((child) => { if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; } });

  let spin = 0, steer = 0;
  return {
    group,
    // The front turned by `angle` radians (positive = to the rider's right)
    setSteer(angle) { steer = angle; front.rotation.y = -angle; },
    // Wheels turned through `meters` more of ground (negative backing up)
    roll(meters) {
      spin += meters / WHEEL;
      rear.rotation.x = spin;
      frontWheel.rotation.x = spin;
    },
    // Parked: the kickstand down (scooter.js leans it onto the stand)
    setParked(parked) { stand.visible = parked; },
    get steer() { return steer; },
    dispose() {
      group.traverse((child) => { if (child.isMesh) child.geometry.dispose(); });
    },
  };
}

export const SCOOTER_SHAPE = { wheel: WHEEL, rearZ: REAR_Z, frontZ: FRONT_Z, barY: BAR_Y, barZ: BAR_Z, barWidth: BAR_WIDTH };
