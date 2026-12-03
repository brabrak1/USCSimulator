// The ground round everything sunk below the street: the Coliseum's bowl
// (12.5 m down) and the smaller cuts landmarks report (a sunken courtyard, a
// garage ramp). The painted ground layers are drawn first and write no depth,
// so on their own they cannot hide anything below the street. This invisible
// surface just under the street, with a hole the shape of each opening,
// writes depth only: from outside, what lies below is hidden by the "ground"
// except through its opening, the way real ground would hide it.
import * as THREE from 'three';
import { coliseumOpening } from './landmarks/coliseum.js';

const MARGIN = 420; // meters past the outermost opening that the mask covers

// cuts: further openings, each a ring of {x, z} scene points
export function createColiseumGroundMask(cuts = []) {
  const holes = [coliseumOpening().map(([x, z]) => ({ x, z })), ...cuts];
  const xs = holes.flat().map((p) => p.x), zs = holes.flat().map((p) => p.z);
  const x0 = Math.min(...xs) - MARGIN, x1 = Math.max(...xs) + MARGIN, z0 = Math.min(...zs) - MARGIN, z1 = Math.max(...zs) + MARGIN;
  // Shape coordinates (x, z); the geometry is then turned to lie flat
  const shape = new THREE.Shape([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => new THREE.Vector2(x, z)));
  for (const hole of holes) shape.holes.push(new THREE.Path(hole.map((p) => new THREE.Vector2(p.x, p.z))));
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateX(Math.PI / 2); // (x, y) -> (x, 0, y)
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, side: THREE.DoubleSide }));
  mesh.position.y = -0.05;
  mesh.renderOrder = -50; // after the painted ground, before everything else
  mesh.frustumCulled = false;
  mesh.name = 'sunken ground mask';
  return mesh;
}
