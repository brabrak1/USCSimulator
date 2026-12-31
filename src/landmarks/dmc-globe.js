// The open metal globe on top of the Medicine Crow Center's tower: rings of
// latitude and longitude round a tilted axis, on a short pole. From a CC0
// photograph (reference/mccarthy-quad/west-edge-vkc-wph-05.jpg): its width
// against the tower's is measured there, the number of rings and the color are
// by eye, and the outlines of countries, if it has any, are not modeled.
import * as THREE from 'three';
import { Builder } from './kit.js';
import { CAMPUS_GRID } from './campus-grid.js';

const AT = { north: 117.76, east: 73.68 }; // the middle of the tower (way/442277391)
const ROOF = 51, RADIUS = 2.3, CENTER = ROOF + 1.15 + RADIUS;
const TILT = (23.5 * Math.PI) / 180;
const THICK = 0.055; // half the width of a ring's bar

function buildGlobe({ layers, index }) {
  const b = new Builder(layers, { ...CAMPUS_GRID, ...new Builder(layers, CAMPUS_GRID, index).toScene(AT.north, AT.east) }, index);
  const turn = new THREE.Matrix4().makeRotationZ(TILT);
  const place = (v) => { const p = v.clone().applyMatrix4(turn); return [p.x, p.y + CENTER, p.z]; };
  const dir = (v) => v.clone().transformDirection(turn).toArray();
  // A ring as a square bar: `spot(a)` its middle at angle a, `out(a)` and `side(a)` the two ways across the bar
  const ring = (spot, out, side, half, sides) => {
    const corner = (a, i) => spot(a).addScaledVector(out(a), i === 0 || i === 3 ? half : -half).addScaledVector(side(a), i < 2 ? half : -half);
    const face = [(a) => side(a), (a) => out(a).negate(), (a) => side(a).negate(), (a) => out(a)];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2, c = ((k + 1) / sides) * Math.PI * 2;
      for (let i = 0; i < 4; i++) b.quad('globeCopper', place(corner(a, i)), place(corner(c, i)), place(corner(c, (i + 1) % 4)), place(corner(a, (i + 1) % 4)), dir(face[i]((a + c) / 2)));
    }
  };
  const up = new THREE.Vector3(0, 1, 0);
  for (let m = 0; m < 6; m++) { // longitude
    const l = (m / 6) * Math.PI, flat = new THREE.Vector3(Math.cos(l), 0, Math.sin(l)), across = new THREE.Vector3(-Math.sin(l), 0, Math.cos(l));
    const out = (a) => flat.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
    ring((a) => out(a).multiplyScalar(RADIUS), out, () => across.clone(), THICK, 32);
  }
  for (const latitude of [-60, -30, 0, 30, 60]) {
    const t = (latitude * Math.PI) / 180, r = Math.cos(t) * RADIUS, y = Math.sin(t) * RADIUS;
    const out = (a) => new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    ring((a) => out(a).multiplyScalar(r).setY(y), out, () => up.clone(), latitude ? THICK : THICK * 1.4, 32);
  }
  b.cylinder('globeCopper', 0, 0, 0.3, ROOF - 0.05, ROOF + 0.15, { sides: 10 });
  b.cylinder('globeCopper', 0, 0, 0.11, ROOF, CENTER - RADIUS + 0.12, { sides: 8 });
  return { height: CENTER + RADIUS };
}

export const DMC_GLOBE_SITES = [{ id: 'landmark/dmc-globe', name: "Globe on the Medicine Crow Center's tower", build: buildGlobe }];
