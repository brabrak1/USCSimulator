// Widney Alumni House (USC code ALM), the university's first building
// (1880), now on Childs Way. Built from the photographs in "Additional Source
// Imagery/Alumni House images" and reference/building-photos/usc-ALM (see
// LANDMARKS.md), USC's footprint, and LiDAR heights.
//   * A square two-story house of white painted wood siding, white down to the
//     ground, five windows wide on every side, with a belt course between the
//     floors, corner boards, and two flat pilasters on each wall.
//   * The front faces south (the footprint's recess is the doorway): a paneled
//     double door with a glazed transom, the name on two lines above it, a flat
//     hood on consoles, brick steps, and a low pediment over the middle.
//   * A bracketed cornice, a low grey hipped roof cut off flat at the top,
//     a white railing round the flat, and two small gabled dormers on each side.
// Wall height (9.6 m) and roof top (12.3 m) follow the survey.
// Guesses:
//   * the whole east side, copied from the others: no photograph shows it;
//   * window sizes and heights, scaled from photographs (about 0.2 m either way);
//   * the spacing of the siding lines (wider than the real boards, so they do
//     not shimmer from far away), the number of brackets, the balusters' pattern;
//   * how far the hood, frieze and consoles stand out, and the door's panels;
//   * the louvers in the north and east dormers (seen only in the west ones).
// Left out: a pale roof projection near the middle of the east side (seen from
// above only) and the brick planter walls beside the front steps.
import { Builder, rectangle, spread } from './kit.js';
import { wall, stripes } from './kit-walls.js';

const PLACE = { x: 240.05, z: 120.11, angle: 1.0814 }; // local x runs north, z east
const X0 = -4.9, X1 = 10.5, Z0 = -8.5, Z1 = 6.9; // the footprint
const BASE = 0.9, WALL = 9.6, EAVE = 10.1, DECK = 12.3, INSET = 4.3;
const DOOR = (Z0 + Z1) / 2;
const MIDDLE = (Z1 - Z0) / 2; // of any wall, from its left end: the house is square

const BELT = { y0: 5.3, y1: 5.5, out: 0.1 };
const SIDING = { layer: 'castStone', first: 1.18, last: 9.2, step: 0.45, thickness: 0.03 };
const PILASTER = { off: 1.45, half: 0.14, out: 0.08, top: 9.32 }; // ends 2 cm up inside the brackets
const BRACKET = { count: 11, inset: 0.45, half: 0.08, y: 9.3, out: 0.42 };
const FRIEZE = { half: 1.5, y0: 4.35, y1: 5.25, out: 0.15 };
const PEDIMENT = { half: 2.6, rise: 1.15, out: 0.55, overhang: 0.25 };
const DORMER = { off: 2.4, half: 0.6, front: -1.2, back: -4.0, y0: EAVE + 0.5, y1: EAVE + 1.6 };

const windowAt = (at, y, h) => ({ at, y, w: 0.9, h, depth: 0.22, reveal: 'white', frame: 0.14, frameLayer: 'white', bars: { across: 2, up: 4 }, barWidth: 0.03, barLayer: 'white' });
const bays = (length, n) => Array.from({ length: n }, (_, i) => 1.9 + ((length - 3.8) * i) / (n - 1));

// A wall's own axes: x along it from its left end, z out of it
const onWall = (b, from, to) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// In a wall's own axes: a flat rectangle facing out, and a border `w` wide round one
const plate = (f, layer, s0, s1, y0, y1, out) => f.quad(layer, [s0, y0, out], [s1, y0, out], [s1, y1, out], [s0, y1, out], [0, 0, 1]);
function border(f, layer, s0, s1, y0, y1, w, out) {
  plate(f, layer, s0 - w, s0, y0 - w, y1 + w, out);
  plate(f, layer, s1, s1 + w, y0 - w, y1 + w, out);
  plate(f, layer, s0, s1, y0 - w, y0, out);
  plate(f, layer, s0, s1, y1, y1 + w, out);
}

function face(b, from, to, n, door = false) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const spots = bays(length, n);
  const openings = [
    ...spots.map((at) => windowAt(at, 6.35, 2.25)),
    ...spots.filter((_, i) => !(door && i === (n - 1) / 2)).map((at) => windowAt(at, 1.8, 2.55)),
  ];
  if (door) openings.push({ at: length / 2, y: BASE, w: 2.2, h: 3.4, depth: 0.5, reveal: 'white', fill: 'white' });
  wall(b, 'white', from, to, -0.02, BASE);
  wall(b, 'clapboard', from, to, BASE, WALL, openings);
  // Flat hoods over the upper windows
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  for (const at of spots) {
    const p = (s, y, out) => [from[0] + dx * s - dz * out, y, from[1] + dz * s + dx * out];
    b.quad('white', p(at - 0.8, 8.75, 0.2), p(at + 0.8, 8.75, 0.2), p(at + 0.8, 8.95, 0.2), p(at - 0.8, 8.95, 0.2), [-dz, 0, dx]);
  }

  // Siding: a thin line every few boards
  const lines = [];
  for (let y = SIDING.first; y <= SIDING.last; y += SIDING.step) if (y + SIDING.thickness < BELT.y0 || y > BELT.y1) lines.push(y);
  stripes(b, SIDING.layer, from, to, lines, SIDING.thickness, openings);

  // Pilasters either side of the middle, below and above the belt course (beside the door, only up to the frieze)
  const f = onWall(b, from, to);
  for (const s of [length / 2 - PILASTER.off, length / 2 + PILASTER.off]) {
    const s0 = s - PILASTER.half, s1 = s + PILASTER.half;
    f.box('white', s0, s1, BASE, door ? FRIEZE.y0 + 0.02 : BELT.y0, 0, PILASTER.out, { skip: door ? 'back' : 'back top', bottom: !door });
    f.box('white', s0, s1, BELT.y1, PILASTER.top, 0, PILASTER.out, { skip: 'back' });
  }
  // Brackets under the cornice
  for (let i = 0; i < BRACKET.count; i++) {
    const s = BRACKET.inset + ((length - 2 * BRACKET.inset) * i) / (BRACKET.count - 1);
    f.box('white', s - BRACKET.half, s + BRACKET.half, BRACKET.y, WALL, 0, BRACKET.out, { skip: 'back top', bottom: true });
  }
  dormers(f, door);
}

// Two gabled dormers on the roof above a wall, running back into the slope:
// glazed at the front, louvered on the other sides
function dormers(f, glazed) {
  const D = DORMER, y0 = 11.05, y1 = 11.6;
  for (const s of [MIDDLE - D.off, MIDDLE + D.off]) {
    f.box('clapboard', s - D.half, s + D.half, D.y0, D.y1, D.back, D.front);
    f.gableRoof(s - D.half, s + D.half, D.back, D.front, D.y1, 0.5, { ridge: 'z', layer: 'slateRoof', gable: 'clapboard', overhang: 0.15 });
    const s0 = s - 0.35, s1 = s + 0.35, trim = D.front + 0.04;
    plate(f, glazed ? 'glass' : 'charcoal', s0, s1, y0, y1, D.front + 0.02);
    border(f, 'white', s0, s1, y0, y1, 0.08, trim);
    if (glazed) plate(f, 'white', s - 0.02, s + 0.02, y0, y1, trim);
    else for (const y of spread(4, y0, y1)) plate(f, 'white', s0, s1, y - 0.035, y + 0.035, trim);
  }
}

// The door's glass and panels, and the frieze, hood and consoles over it (f: the front wall's axes)
function doorway(f) {
  const m = MIDDLE, floor = BASE + 0.02, set = -0.48; // 2 cm in front of the door, which stands 0.5 back
  plate(f, 'glass', m - 1.0, m + 1.0, 3.65, 4.2, set);
  for (const s of [m - 0.5, m, m + 0.5]) plate(f, 'white', s - 0.025, s + 0.025, 3.65, 4.2, set + 0.02);
  plate(f, 'stuccoPale', m - 0.015, m + 0.015, floor, 3.6, set);
  for (const s of [m - 0.55, m + 0.55]) for (const [y0, y1] of [[1.15, 2.0], [2.2, 3.4]]) border(f, 'stuccoPale', s - 0.35, s + 0.35, y0, y1, 0.03, set);

  f.box('white', m - FRIEZE.half, m + FRIEZE.half, FRIEZE.y0, FRIEZE.y1, 0, FRIEZE.out, { skip: 'back top', bottom: true });
  f.box('white', m - 2.0, m + 2.0, FRIEZE.y1, 5.65, 0, 0.9, { skip: 'back', bottom: true });
  for (const [s0, s1] of [[m - 1.8, m - 1.52], [m + 1.52, m + 1.8]]) f.box('white', s0, s1, 4.5, FRIEZE.y1, 0, 0.6, { skip: 'back top', bottom: true });
  f.sign('WIDNEY', [m - 0.5, FRIEZE.out], [m + 0.5, FRIEZE.out], 4.86, 5.08, '#3F3F3F');
  f.sign('ALUMNI HOUSE', [m - 1.0, FRIEZE.out], [m + 1.0, FRIEZE.out], 4.52, 4.74, '#3F3F3F');
  f.quad('white', [m - 1.1, floor, -0.5], [m + 1.1, floor, -0.5], [m + 1.1, floor, 0], [m - 1.1, floor, 0], [0, 1, 0]); // the recess's floor
}

// The pediment's white raking boards and half-round window (f: the front wall's axes)
function pedimentTrim(f) {
  const P = PEDIMENT, m = MIDDLE, end = P.half + P.overhang, deep = 0.22;
  const front = P.out + P.overhang + 0.02, back = 0.5; // from just before the roof's edge back to the cornice
  const roof = (d) => EAVE + P.rise * (1 - d / P.half);
  for (const way of [-1, 1]) {
    const p = (d, below, out) => [m + way * d, roof(d) - below, out];
    f.quad('white', p(0, deep, front), p(end, deep, front), p(end, 0, front), p(0, 0, front), [0, 0, 1]);
    f.quad('white', p(0, deep, back), p(end, deep, back), p(end, deep, front), p(0, deep, front), [0, -1, 0]);
    f.quad('white', p(0, 0, front - 0.02), p(end, 0, front - 0.02), p(end, 0, front), p(0, 0, front), [0, 1, 0]);
    f.quad('white', p(end, deep, back), p(end, deep, front), p(end, 0, front), p(end, 0, back), [way, 0, 0]);
  }
  const sill = 10.25, steps = 10, trim = 0.08, glass = P.out + 0.02, frame = P.out + 0.04;
  const arc = (i, more, out) => [m + Math.cos((i / steps) * Math.PI) * (0.45 + more), sill + Math.sin((i / steps) * Math.PI) * (0.42 + more), out];
  for (let i = 0; i < steps; i++) {
    f.tri('glass', [m, sill, glass], arc(i, 0, glass), arc(i + 1, 0, glass), [0, 0, 1]);
    f.quad('white', arc(i, 0, frame), arc(i, trim, frame), arc(i + 1, trim, frame), arc(i + 1, 0, frame), [0, 0, 1]);
  }
  plate(f, 'white', m - 0.45 - trim, m + 0.45 + trim, sill - trim, sill, frame);
}

export function buildAlumniHouse({ layers, index }) {
  const b = new Builder(layers, PLACE, index);
  face(b, [X0, Z0], [X0, Z1], 5, true); // south: the front
  face(b, [X1, Z1], [X1, Z0], 5); // north
  face(b, [X0, Z1], [X1, Z1], 5); // east: a guess
  face(b, [X1, Z0], [X0, Z0], 5); // west
  // The belt course right round, and boards on the four corners
  b.box('white', X0 - BELT.out, X1 + BELT.out, BELT.y0, BELT.y1, Z0 - BELT.out, Z1 + BELT.out, { bottom: true });
  for (const [x0, x1] of [[X0 - 0.06, X0 + 0.3], [X1 - 0.3, X1 + 0.06]]) {
    for (const [z0, z1] of [[Z0 - 0.06, Z0 + 0.3], [Z1 - 0.3, Z1 + 0.06]]) b.box('white', x0, x1, BASE, WALL, z0, z1, { skip: 'top', bottom: true });
  }
  // The doorway, and brick steps down to the walk
  const front = onWall(b, [X0, Z0], [X0, Z1]);
  doorway(front);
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
  // Balusters between the rails, 30 a side (about 0.22 m apart), centered in the rails' width
  const baluster = (x, z) => b.box('white', x - 0.02, x + 0.02, DECK + 0.1, DECK + 0.55, z - 0.02, z + 0.02, { skip: 'top' });
  for (const x of spread(30, d.x0 + 0.09, d.x1 - 0.09)) for (const z of [d.z0 + 0.04, d.z1 - 0.04]) baluster(x, z);
  for (const z of spread(30, d.z0 + 0.09, d.z1 - 0.09)) for (const x of [d.x0 + 0.04, d.x1 - 0.04]) baluster(x, z);
  // The low pediment over the front's middle bay (the dormers are drawn with their walls)
  b.gableRoof(X0 - PEDIMENT.out, X0 + 2.6, DOOR - PEDIMENT.half, DOOR + PEDIMENT.half, EAVE, PEDIMENT.rise, { ridge: 'x', layer: 'slateRoof', gable: 'clapboard', overhang: PEDIMENT.overhang });
  pedimentTrim(front);

  // Walking: the five brick steps and the doorstep can be climbed (a slope
  // touching the front edge of every step, then the level doorstep).
  const ring = (x0, x1) => rectangle(x0, x1, DOOR - 1.9, DOOR + 1.9).map(([x, z]) => b.toScene(x, z));
  const walk = [
    { ring: ring(X0 - 2.42, X0 - 0.5), ramp: { from: b.toScene(X0 - 2.42, DOOR), to: b.toScene(X0 - 0.82, DOOR), y0: 0, y1: BASE } },
    { ring: ring(X0 - 0.82, X0), y: BASE },
  ];
  // One closed block at the walls' outer face. USC's footprint is recessed at
  // the door, but the wall is drawn flush and the door stays shut.
  return { height: DECK + 0.7, collision: [rectangle(X0, X1, Z0, Z1).map(([x, z]) => b.toScene(x, z))], walk };
}
