// The ground round the Coliseum's bowl. The painted ground layers are drawn
// first and write no depth, so on their own they cannot hide anything below
// the street; the bowl lies 12.5 m below it. This invisible surface just
// under the street, with a hole the shape of the bowl's opening, writes depth
// only: from outside, the bowl is hidden by the "ground" except through its
// opening, the way real ground would hide it.
import * as THREE from 'three';
import { coliseumOpening } from './landmarks/coliseum.js';

const REACH = 420; // meters round the bowl's middle that the mask covers

export function createColiseumGroundMask() {
  const hole = coliseumOpening();
  const cx = hole.reduce((s, p) => s + p[0], 0) / hole.length, cz = hole.reduce((s, p) => s + p[1], 0) / hole.length;
  // Shape coordinates (x, z); the geometry is then turned to lie flat
  const shape = new THREE.Shape([[cx - REACH, cz - REACH], [cx + REACH, cz - REACH], [cx + REACH, cz + REACH], [cx - REACH, cz + REACH]].map(([x, z]) => new THREE.Vector2(x, z)));
  shape.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, z))));
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateX(Math.PI / 2); // (x, y) -> (x, 0, y)
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, side: THREE.DoubleSide }));
  mesh.position.y = -0.05;
  mesh.renderOrder = -50; // after the painted ground, before everything else
  mesh.frustumCulled = false;
  mesh.name = 'coliseum ground mask';
  return mesh;
}
