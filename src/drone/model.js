// The drone's look: a generic quadcopter (no maker's design or name). A
// dark body with a cardinal shell, four arms in an X, motors, two-bladed
// propellers that spin (with a faint blur disc at speed), a camera on a
// gimbal under the nose, white lights at the front and red at the back, and
// two landing skids. Built in meters around its middle, +z forward. No
// input, no physics: drone.js says where it is, how it tilts, how fast the
// propellers turn.
import * as THREE from 'three';
import { CARDINAL, GOLD } from '../config.js';

const ARM = 0.21; // meters from the middle to each motor, along each axis
const PROP = 0.12; // propeller radius

let materials = null;
function getMaterials() {
  if (materials) return materials;
  const standard = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  materials = {
    body: standard('#23262b', 0.5, 0.3),
    shell: standard(CARDINAL, 0.45, 0.15),
    gold: standard(GOLD, 0.4, 0.4),
    metal: standard('#8a9097', 0.35, 0.8),
    blade: standard('#16181b', 0.6, 0.1),
    lens: standard('#0b0d10', 0.15, 0.6),
    front: standard('#ffffff', 0.3, 0, { emissive: '#fff4d6', emissiveIntensity: 1.4 }),
    back: standard('#ff2a1a', 0.3, 0, { emissive: '#ff1a0a', emissiveIntensity: 1.2 }),
    blur: new THREE.MeshBasicMaterial({ color: '#c9ced6', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
  };
  return materials;
}

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

export function createDroneModel() {
  const m = getMaterials();
  const group = new THREE.Group(); // placed and turned by drone.js
  group.name = 'drone';
  const tilt = new THREE.Group(); // leans with the flight
  group.add(tilt);

  // Body: a low core, a cardinal shell on top with a gold stripe, a battery behind
  tilt.add(box(0.13, 0.06, 0.24, m.body));
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), m.shell);
  shell.scale.set(0.7, 0.45, 1.25);
  shell.position.y = 0.025;
  tilt.add(shell);
  tilt.add(box(0.012, 0.008, 0.2, m.gold, 0, 0.068, 0));
  tilt.add(box(0.09, 0.035, 0.1, m.body, 0, 0.045, -0.085));

  // Arms, motors, propellers, lights
  const props = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, Math.hypot(ARM, ARM), 8), m.body);
    arm.position.set((sx * ARM) / 2, 0.005, (sz * ARM) / 2);
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(sx, 0, sz).normalize());
    tilt.add(arm);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.04, 14), m.metal);
    motor.position.set(sx * ARM, 0.025, sz * ARM);
    tilt.add(motor);
    const light = box(0.018, 0.012, 0.018, sz > 0 ? m.front : m.back, sx * ARM, -0.006, sz * ARM);
    tilt.add(light);
    const prop = new THREE.Group();
    prop.position.set(sx * ARM, 0.05, sz * ARM);
    for (let k = 0; k < 2; k++) {
      const blade = box(PROP * 2, 0.004, 0.022, m.blade);
      blade.rotation.y = k * Math.PI;
      blade.rotation.x = 0.12 * (k ? -1 : 1);
      prop.add(blade);
    }
    prop.add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 8), m.gold));
    tilt.add(prop);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(PROP, 24), m.blur);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(sx * ARM, 0.052, sz * ARM);
    tilt.add(disc);
    props.push({ prop, spin: sx * sz > 0 ? 1 : -1 }); // neighbours turn opposite ways
  }

  // Camera on its gimbal under the nose
  const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 10), m.body);
  gimbal.position.set(0, -0.045, 0.1);
  tilt.add(gimbal);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 14), m.lens);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, -0.045, 0.127);
  tilt.add(lens);

  // Landing skids
  for (const side of [-1, 1]) {
    tilt.add(box(0.008, 0.008, 0.2, m.body, side * 0.075, -0.12, 0));
    for (const end of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.09, 6), m.body);
      leg.position.set(side * 0.065, -0.078, end * 0.06);
      leg.rotation.z = side * 0.25;
      tilt.add(leg);
    }
  }

  group.traverse((child) => { if (child.isMesh && child.material !== m.blur) { child.castShadow = true; child.receiveShadow = true; } });
  let turned = 0;
  return {
    group,
    // pitch: nose down (positive) when speeding forward; roll: leaning toward the side it moves to (positive = right)
    setTilt(pitch, roll) { tilt.rotation.set(pitch, 0, roll, 'YXZ'); },
    // rate: propeller turns a second (blur shows from about 15)
    spin(dt, rate) {
      turned += dt * rate * Math.PI * 2;
      for (const { prop, spin } of props) prop.rotation.y = turned * spin;
      m.blur.opacity = Math.min(0.28, Math.max(0, (rate - 12) / 40));
    },
    dispose() { group.traverse((child) => { if (child.isMesh) child.geometry.dispose(); }); },
  };
}
