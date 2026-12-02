// Widney Alumni House (USC code ALM), the university's first building
// (1880), now on Childs Way. Built from the three photographs in
// "Additional Source Imagery/Alumni House images" (see LANDMARKS.md), USC's
// footprint, and LiDAR heights.
//   * A square two-story house of white painted wood siding on a low brick
//     base, five windows wide at the front and back, four at the sides.
//   * The front faces south (the footprint's recess is the doorway): a
//     paneled door under a flat hood lettered ALUMNI HOUSE, brick steps, and
//     a low pediment in the roof above the middle bays.
//   * A bracketed cornice, a low grey hipped roof cut off flat at the top,
//     a white railing round the flat, and a small gabled dormer on each side.
// Wall height (9.6 m) and roof top (12.3 m) follow the survey. The side
// walls are only glimpsed in one small photograph; their windows are a guess.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';

const PLACE = { x: 240.05, z: 120.11, angle: 1.0814 }; // local x runs north, z east
const X0 = -4.9, X1 = 10.5, Z0 = -8.5, Z1 = 6.9; // the footprint
const BASE = 0.9, WALL = 9.6, EAVE = 10.1, DECK = 12.3, INSET = 4.3;
const DOOR = (Z0 + Z1) / 2;

const windowAt = (at, y, h) => ({ at, y, w: 1.05, h, depth: 0.22, reveal: 'white', frame: 0.14, frameLayer: 'white', bars: { across: 2, up: 2 }, barLayer: 'white' });
const bays = (length, n) => Array.from({ length: n }, (_, i) => 1.9 + ((length - 3.8) * i) / (n - 1));

function face(b, from, to, n, door = false) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const spots = bays(length, n);
  const openings = [
    ...spots.map((at) => windowAt(at, 5.9, 2.6)),
    ...spots.filter((_, i) => !(door && i === (n - 1) / 2)).map((at) => windowAt(at, 1.9, 2.7)),
  ];
  if (door) openings.push({ at: length / 2, y: BASE, w: 2.2, h: 3.0, depth: 0.5, reveal: 'white', fill: 'white', bars: { across: 3, up: 3 }, barLayer: 'clapboard' });
  wall(b, 'brick', from, to, 0, BASE);
  wall(b, 'clapboard', from, to, BASE, WALL, openings);
  // Flat hoods over the upper windows
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  for (const at of spots) {
    const p = (s, y, out) => [from[0] + dx * s - dz * out, y, from[1] + dz * s + dx * out];
    b.quad('white', p(at - 0.8, 8.75, 0.2), p(at + 0.8, 8.75, 0.2), p(at + 0.8, 8.95, 0.2), p(at - 0.8, 8.95, 0.2), [-dz, 0, dx]);
  }
}

export function buildAlumniHouse({ layers, record, index }) {
  const b = new Builder(layers, PLACE, index);
  face(b, [X0, Z0], [X0, Z1], 5, true); // south: the front
  face(b, [X1, Z1], [X1, Z0], 5); // north
  face(b, [X0, Z1], [X1, Z1], 4); // east
  face(b, [X1, Z0], [X0, Z0], 4); // west
  // The door's hood with the name, and brick steps down to the walk
  b.box('white', X0 - 0.45, X0, 4.0, 4.6, DOOR - 1.7, DOOR + 1.7, { bottom: true });
  b.sign('ALUMNI HOUSE', [X0 - 0.45, DOOR - 1.2], [X0 - 0.45, DOOR + 1.2], 4.14, 4.46, '#3F3F3F');
  for (let i = 0; i < 5; i++) b.box('brick', X0 - 0.5 - (i + 1) * 0.32, X0 - 0.5 - i * 0.32, 0, BASE - i * 0.18, DOOR - 1.9, DOOR + 1.9, { skip: 'right' });
  b.box('brick', X0 - 0.5, X0, 0, BASE, DOOR - 1.9, DOOR + 1.9, { skip: 'right' });

  // Cornice, then the low hipped roof cut off flat, with its railing
  b.box('white', X0 - 0.5, X1 + 0.5, WALL, EAVE, Z0 - 0.5, Z1 + 0.5, { bottom: true });
  const e = { x0: X0 - 0.6, x1: X1 + 0.6, z0: Z0 - 0.6, z1: Z1 + 0.6 }, d = { x0: X0 + INSET, x1: X1 - INSET, z0: Z0 + INSET, z1: Z1 - INSET };
  b.quad('slateRoof', [e.x0, EAVE, e.z0], [e.x0, EAVE, e.z1], [d.x0, DECK, d.z1], [d.x0, DECK, d.z0], [-1, 1, 0]);
  b.quad('slateRoof', [e.x1, EAVE, e.z1], [e.x1, EAVE, e.z0], [d.x1, DECK, d.z0], [d.x1, DECK, d.z1], [1, 1, 0]);
  b.quad('slateRoof', [e.x0, EAVE, e.z1], [e.x1, EAVE, e.z1], [d.x1, DECK, d.z1], [d.x0, DECK, d.z1], [0, 1, 1]);
  b.quad('slateRoof', [e.x1, EAVE, e.z0], [e.x0, EAVE, e.z0], [d.x0, DECK, d.z0], [d.x1, DECK, d.z0], [0, 1, -1]);
  b.flat('slateRoof', rectangle(d.x0, d.x1, d.z0, d.z1), DECK);
  for (const [x0, x1, z0, z1] of [[d.x0, d.x1, d.z0, d.z0 + 0.08], [d.x0, d.x1, d.z1 - 0.08, d.z1], [d.x0, d.x0 + 0.08, d.z0, d.z1], [d.x1 - 0.08, d.x1, d.z0, d.z1]]) {
    b.box('white', x0, x1, DECK + 0.55, DECK + 0.65, z0, z1, { bottom: true });
    b.box('white', x0, x1, DECK, DECK + 0.1, z0, z1);
  }
  for (const x of [d.x0, d.x1]) for (const z of [d.z0, d.z1]) b.box('white', x - 0.09, x + 0.09, DECK, DECK + 0.75, z - 0.09, z + 0.09);
  // The low pediment over the front's middle bays, and a dormer on each of the other sides
  b.gableRoof(X0 - 0.55, X0 + 2.6, DOOR - 4.1, DOOR + 4.1, EAVE, 1.5, { ridge: 'x', layer: 'slateRoof', gable: 'clapboard', overhang: 0.25 });
  const mid = (X0 + X1) / 2;
  const dormer = (x0, x1, z0, z1, ridge) => {
    b.box('clapboard', x0, x1, EAVE + 0.5, EAVE + 1.6, z0, z1);
    b.gableRoof(x0, x1, z0, z1, EAVE + 1.6, 0.6, { ridge, layer: 'slateRoof', gable: 'clapboard', overhang: 0.15 });
  };
  dormer(X1 - 2.6, X1 - 1.2, DOOR - 0.8, DOOR + 0.8, 'x');
  dormer(mid - 0.8, mid + 0.8, Z1 - 2.6, Z1 - 1.2, 'z');
  dormer(mid - 0.8, mid + 0.8, Z0 + 1.2, Z0 + 2.6, 'z');
  // Walking: the five brick steps and the doorstep can be climbed (a slope
  // touching the front edge of every step, then the level doorstep).
  const ring = (x0, x1) => rectangle(x0, x1, DOOR - 1.9, DOOR + 1.9).map(([x, z]) => b.toScene(x, z));
  const walk = [
    { ring: ring(X0 - 2.42, X0 - 0.5), ramp: { from: b.toScene(X0 - 2.42, DOOR), to: b.toScene(X0 - 0.82, DOOR), y0: 0, y1: BASE } },
    { ring: ring(X0 - 0.82, X0), y: BASE },
  ];
  // USC's footprint is recessed at the door; the wall is drawn flush, so the recess is closed to walking
  const recess = rectangle(X0 + 0.02, X0 + 2.2, DOOR - 1.9, DOOR + 1.9).map(([x, z]) => b.toScene(x, z));
  return { height: DECK + 0.7, collision: [...record.polygons.flat(), recess], walk };
}
