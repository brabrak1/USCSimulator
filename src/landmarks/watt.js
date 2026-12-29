// Ray and Nadine Watt Hall of Architecture and Fine Arts (USC code WAH): two
// glazed lower floors under a wider concrete top floor that overhangs them by
// 3.2 m on every side, and two concrete bridges to Harris Hall. Built from USC's
// footprint and entrance points, LiDAR roof heights and street photographs (see
// LANDMARKS.md; every reading is in reference/building-specs/usc-WAH.json).
// Measured: the top floor's outline, the two east recesses, the 9.14 m pier grid,
// the west wall's line and the places of its doors, the roof heights (15.0 m
// and both penthouses). Read from photographs, to about 0.3 to 0.4 m: all other
// heights, the south balconies (east ones to 1 m), the bridges' underside, top
// and piers.
// Guesses:
//   * the overhang's 3.2 m on the north, east and south, inferred from the west;
//   * the coffers' depth (0.4 m), and their 1.52 m spacing, from the pier grid;
//   * the north balconies' spacing (the south's turned round), all of the west
//     ones, the balconies' depth (1.5 m) and rails, the number of panes;
//   * how far the band of fins stands out (0.5 m), and that it turns both west
//     corners; the whole lower west front, a copy of the north;
//   * the short ends of the east front; the recesses' plain walls and doors;
//   * the set-back parapet's place, height (16.0 m) and thickness;
//   * the bridges' deck, 4.3 m to meet Harris Hall's doors (photographs suggest
//     4.9 to 5.1 m), and their parapets' thickness.
// Everything stands at y = 0 and all doors are shut. Left out: the balconies'
// plants and wire screens, the steel stair up to the north bridge and that
// bridge's lettering, the glass pavilion to the northeast (its own record).
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const CONCRETE = 'lawConcrete', COFFER = 'bmoConcrete', BAR = 'darkFrame', ROOF = 'gravel';
const LOW_GLASS = 'glassLight', TOP_GLASS = 'glassLight', FROSTED = 'glassLight';
const GROUND = -0.02; // walls and doors start 2 cm down

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east.
const TOP = { x0: -274.28, x1: -228.25, z0: -154.62, z1: -117.64 }; // the top floor
const BODY = { x0: -271.08, x1: -231.45, z0: -151.42, z1: -120.84 }; // the two floors under it
const RECESSES = [{ name: 'south', x0: -264.84, x1: -261.99 }, { name: 'north', x0: -240.42, x1: -237.56 }]; // in the east front, one behind each bridge
const RECESS_BACK = -126.2;
const [SOUTH_RECESS, NORTH_RECESS] = RECESSES;
// The lower floors' outline, with the outside on its right
const BODY_RING = [
  [BODY.x0, BODY.z0], [BODY.x0, BODY.z1],
  ...RECESSES.flatMap(({ x0, x1 }) => [[x0, BODY.z1], [x0, RECESS_BACK], [x1, RECESS_BACK], [x1, BODY.z1]]),
  [BODY.x1, BODY.z1], [BODY.x1, BODY.z0],
];

// ---------- heights ----------
const SOFFIT = 9.8, COFFER_TOP = 10.2; // underside of the ribs, and the back of the coffers between them
const SILL = 11.3, HEAD = 13.6, FASCIA = 14.6; // the top floor's windows, and the top of its front
const MAIN_ROOF = 15.0, PARAPET = { top: 16.0, setback: 1.5, thick: 0.24 };
const HOUSE_A = { x0: -264.1, x1: -237.6, z0: -137.5, z1: -126.3, low: 17.3, high: 18.6 }; // rises from west to east
const HOUSE_B = { x0: -256.2, x1: -241.5, z0: -147.2, z1: -143.1, top: 18.2 };

// ---------- the lower fronts ----------
const PIER = 0.45, GLASS = 0.1; // piers' width; how far all glass lies behind the piers and the top floor's front
const CURB = 0.1; // the glass starts here
const EAST = { bar: 2.15, head: 4.23, sill: 5.08, upperBar: 7.46 };
const BAND = { y0: 3.2, y1: 5.4, out: 0.5, ledge: 0.15, fin: 0.12, pitch: 9.14 / 12, back: 0.05, upperBar: 7.5 }; // twelve fins to a full bay
const PIERS_Z = [-145.27, -136.13, -127.0], PIERS_X = [-264.91, -255.77, -246.63, -237.49];
const WEST_DOORS = [-263.33, -257.96, -243.41, -239.04]; // USC's entrances 73, 1428, 1429 and 1430
const DOOR = { w: 1.0, h: 2.12 };
// Every wall is given by its two ends, left to right as seen from outside.
// ends: how its band of fins stops: 'cap' (a closed end), 'corner' (it draws
// the corner, for itself and its neighbor) or 'join' (against such a corner)
const FIN_FRONTS = [
  { from: [BODY.x1, BODY.z1], to: [BODY.x1, BODY.z0], piers: PIERS_Z, ends: ['cap', 'join'] },
  { from: [BODY.x0, BODY.z0], to: [BODY.x0, BODY.z1], piers: PIERS_Z, ends: ['join', 'cap'] },
  { from: [BODY.x1, BODY.z0], to: [BODY.x0, BODY.z0], piers: PIERS_X, doors: WEST_DOORS, ends: ['corner', 'corner'] },
];
const EAST_FRONTS = [
  { x0: BODY.x0, x1: SOUTH_RECESS.x0, piers: [] },
  { x0: SOUTH_RECESS.x1, x1: NORTH_RECESS.x0, piers: [-255.77, -246.63] },
  { x0: NORTH_RECESS.x1, x1: BODY.x1, piers: [] },
];

// ---------- the top floor's fronts ----------
const BALCONY = 1.5, CHEEK = 0.15; // the balconies' depth, and the concrete edge between one and the glass beside it
const RAILS = [0.35, 0.7, 1.05];
const TOP_FRONTS = [
  { from: [TOP.x0, TOP.z0], to: [TOP.x0, TOP.z1], balconies: [[-148.27, -145.67], [-139.67, -137.07], [-131.07, -128.47], [-122.47, -119.87]] },
  { from: [TOP.x0, TOP.z1], to: [TOP.x1, TOP.z1], balconies: [[-261.8, -259.0], [-252.6, -249.8], [-246.7, -243.9]], plain: [[-249.8, -246.7]] },
  { from: [TOP.x1, TOP.z1], to: [TOP.x1, TOP.z0], balconies: [[-126.59, -123.99], [-135.19, -132.59], [-143.79, -141.19], [-152.39, -149.79]] },
  { from: [TOP.x1, TOP.z0], to: [TOP.x0, TOP.z0], balconies: [[-266.21, -263.61], [-257.07, -254.47], [-247.93, -245.33], [-238.79, -236.19]] },
];

// ---------- the bridges ----------
const BRIDGE = { under: 3.7, deck: 4.3, top: 6.0, wall: 0.2, end: -97.39 }; // end: 2 cm short of Harris Hall's wall
const BRIDGE_PIER = { size: 0.5, z: -100.6 };
// tongue: the narrower deck running on into Harris Hall's recess, up to its back wall
const BRIDGES = [
  { ...SOUTH_RECESS, tongue: { x0: -264.56, x1: -262.71, z0: BRIDGE.end, z1: -95.93 } },
  { ...NORTH_RECESS, tongue: { x0: -240.28, x1: -238.4, z0: BRIDGE.end, z1: -95.99 } },
];
const bridgePiers = ({ x0, x1 }) => [[x0, x0 + BRIDGE_PIER.size], [x1 - BRIDGE_PIER.size, x1]]
  .map(([a, c]) => ({ x0: a, x1: c, z0: BRIDGE_PIER.z - BRIDGE_PIER.size / 2, z1: BRIDGE_PIER.z + BRIDGE_PIER.size / 2 }));

// ---------- helpers ----------
const box = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);
const inset = ({ x0, x1, z0, z1 }, d) => ({ x0: x0 + d, x1: x1 - d, z0: z0 + d, z1: z1 - d });

// A wall's own axes: x along it from `from`, y up, z out of it. Also its
// length, and `along`: a grid coordinate on it -> meters from `from`
function front(b, from, to) {
  const f = new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
  const axis = from[0] === to[0] ? 1 : 0, way = Math.sign(to[axis] - from[axis]);
  return { f, length: Math.abs(to[axis] - from[axis]), along: (v) => (v - from[axis]) * way };
}
// In those axes: an upright face looking outward, t out of the wall; and a level one, looking up or down
const face = (f, layer, s0, s1, y0, y1, t = 0) => f.quad(layer, [s0, y0, t], [s1, y0, t], [s1, y1, t], [s0, y1, t], [0, 0, 1]);
const level = (f, layer, s0, s1, t0, t1, y, up) => f.quad(layer, [s0, y, t0], [s1, y, t0], [s1, y, t1], [s0, y, t1], [0, up, 0]);

// What is left between `lo` and `hi` beside some spans
function gaps(lo, hi, spans) {
  const out = [];
  let start = lo;
  for (const [a, c] of [...spans].sort((p, q) => p[0] - q[0])) {
    if (a - start > 1e-3) out.push([start, a]);
    start = c;
  }
  if (hi - start > 1e-3) out.push([start, hi]);
  return out;
}

// Dark bars over a sheet of glass, round its edge too. ys: its bottom, any bars between, its top
function bars(f, s0, s1, ys, across, half = 0.04) {
  const y0 = ys[0], y1 = ys.at(-1), t = -GLASS;
  for (const y of ys) {
    const middle = Math.min(Math.max(y, y0 + half), y1 - half);
    face(f, BAR, s0, s1, middle - half, middle + half, t + 0.02);
  }
  for (let i = 0; i <= across; i++) {
    const s = Math.min(Math.max(s0 + ((s1 - s0) * i) / across, s0 + half), s1 - half);
    face(f, BAR, s - half, s + half, y0, y1, t + 0.035);
  }
}

// ---------- the lower floors ----------
// Piers in the wall's plane, one at each end. Returns the bays between them.
function piers(f, length, centers) {
  const spans = [[0, PIER], ...centers.map((s) => [s - PIER / 2, s + PIER / 2]).sort((p, q) => p[0] - q[0]), [length - PIER, length]];
  spans.forEach(([s0, s1], i) => {
    const skip = `back top${i === 0 ? ' left' : ''}${i === spans.length - 1 ? ' right' : ''}`;
    f.box(CONCRETE, s0, s1, GROUND, SOFFIT, -GLASS, 0, { skip });
  });
  const bays = gaps(0, length, spans);
  for (const [s0, s1] of bays) {
    face(f, CONCRETE, s0, s1, GROUND, CURB, -GLASS + 0.04);
    level(f, CONCRETE, s0, s1, -GLASS, -GLASS + 0.04, CURB, 1);
    level(f, CONCRETE, s0, s1, -GLASS, 0, SOFFIT, -1); // over the glass, out to the first coffers
  }
  return bays;
}

function eastFront(b, { x0, x1, piers: centers }) {
  const { f, length, along } = front(b, [x0, BODY.z1], [x1, BODY.z1]);
  for (const [s0, s1] of piers(f, length, centers.map(along))) {
    const across = s1 - s0 > 7 ? 3 : 2, e = EAST;
    face(f, FROSTED, s0, s1, CURB, e.bar, -GLASS);
    face(f, LOW_GLASS, s0, s1, e.bar, e.head, -GLASS);
    face(f, LOW_GLASS, s0, s1, e.sill, SOFFIT, -GLASS);
    bars(f, s0, s1, [CURB, e.bar, e.head], across);
    bars(f, s0, s1, [e.sill, e.upperBar, SOFFIT], across);
    f.box(CONCRETE, s0, s1, e.head, e.sill, -GLASS, -0.05, { skip: 'back left right', bottom: true });
  }
}

function finFront(b, { from, to, piers: centers, doors = [], ends }) {
  const { f, length, along } = front(b, from, to), d = BAND;
  for (const [s0, s1] of piers(f, length, centers.map(along))) {
    const across = Math.round((s1 - s0) / 2.3);
    face(f, LOW_GLASS, s0, s1, CURB, d.y0, -GLASS);
    face(f, LOW_GLASS, s0, s1, d.y1, SOFFIT, -GLASS);
    bars(f, s0, s1, [CURB, d.y0], across);
    bars(f, s0, s1, [d.y1, d.upperBar, SOFFIT], across);
    // The band's underside and top, on in to the glass
    level(f, CONCRETE, s0, s1, -GLASS, 0, d.y0, -1);
    level(f, CONCRETE, s0, s1, -GLASS, 0, d.y1, 1);
  }
  for (const s of doors.map(along)) {
    f.box(BAR, s - DOOR.w / 2 - 0.06, s + DOOR.w / 2 + 0.06, GROUND, DOOR.h + 0.06, -GLASS, -0.04, { skip: 'back' });
    f.box('door', s - DOOR.w / 2, s + DOOR.w / 2, GROUND, DOOR.h, -0.04, -0.02, { skip: 'back' });
  }
  finBand(f, length, ends, along(centers[0]));
}

// The band of upright fins: two ledges, a dark back, and the fins between them
function finBand(f, length, [start, end], onGrid) {
  const d = BAND, low = d.y0 + d.ledge, high = d.y1 - d.ledge;
  for (const [y0, y1] of [[d.y0, low], [high, d.y1]]) {
    f.box(CONCRETE, 0, length, y0, y1, 0, d.out, { bottom: true, skip: `back${start === 'cap' ? '' : ' left'}${end === 'cap' ? '' : ' right'}` });
    if (start === 'corner') f.box(CONCRETE, -d.out, 0, y0, y1, 0, d.out, { bottom: true, skip: 'back right' });
    if (end === 'corner') f.box(CONCRETE, length, length + d.out, y0, y1, 0, d.out, { bottom: true, skip: 'back left' });
  }
  // The dark back runs on round an open corner to meet the next wall's
  face(f, 'shadow', start === 'cap' ? 0 : -d.back, end === 'cap' ? length : length + d.back, low, high, d.back);
  const fin = (s0, t0 = d.back) => f.box(CONCRETE, s0, s0 + d.fin, low, high, t0, d.out, { skip: 'back top' });
  fin(0, start === 'cap' ? 0 : d.back);
  fin(length - d.fin, end === 'cap' ? 0 : d.back);
  for (let k = -60; k <= 60; k++) { // twelve to a bay, counted from a pier's middle
    const s = onGrid + k * d.pitch;
    if (s > PIER && s < length - PIER) fin(s - d.fin / 2);
  }
  // One square post on each outer corner
  for (const s0 of [...(start === 'corner' ? [-d.out] : []), ...(end === 'corner' ? [length + d.out - d.fin] : [])]) {
    f.box(CONCRETE, s0, s0 + d.fin, low, high, d.out - d.fin, d.out, { skip: 'top' });
  }
}

// A recess in the east front: plain walls, and two shut doors in its back, one at the ground and one on the bridge
function recess(b, { x0, x1 }) {
  const door = { at: (x1 - x0) / 2, depth: 0.12, fill: 'door', reveal: CONCRETE, barLayer: BAR };
  wall(b, CONCRETE, [x0, BODY.z1], [x0, RECESS_BACK], GROUND, SOFFIT);
  wall(b, CONCRETE, [x1, RECESS_BACK], [x1, BODY.z1], GROUND, SOFFIT);
  wall(b, CONCRETE, [x0, RECESS_BACK], [x1, RECESS_BACK], GROUND, SOFFIT, [
    { ...door, y: 0, w: 1.8, h: 2.2, bars: { across: 2 } },
    { ...door, y: BRIDGE.deck, w: 1.0, h: 2.1 },
  ]);
}

// ---------- the underside of the overhang ----------
const RIB = 0.12, MODULE = 9.14 / 6; // six coffers to a bay
// One rectangle of coffers. ribsX, ribsZ: the spans its ribs cover along x and
// along z; the coffers are what is left between them. Closed on every side.
function coffers(b, { x0, x1, z0, z1 }, ribsX, ribsZ) {
  const cellsX = gaps(x0, x1, ribsX), cellsZ = gaps(z0, z1, ribsZ), y = SOFFIT, up = COFFER_TOP;
  for (const [a, c] of ribsX) b.flat(CONCRETE, rectangle(a, c, z0, z1), y, -1);
  for (const [a, c] of cellsX) {
    for (const [p, q] of ribsZ) b.flat(CONCRETE, rectangle(a, c, p, q), y, -1);
    for (const [p, q] of cellsZ) {
      b.flat(COFFER, rectangle(a, c, p, q), up, -1);
      b.quad(COFFER, [a, y, p], [a, y, q], [a, up, q], [a, up, p], [1, 0, 0]);
      b.quad(COFFER, [c, y, p], [c, y, q], [c, up, q], [c, up, p], [-1, 0, 0]);
      b.quad(COFFER, [a, y, p], [c, y, p], [c, up, p], [a, up, p], [0, 0, 1]);
      b.quad(COFFER, [a, y, q], [c, y, q], [c, up, q], [a, up, q], [0, 0, -1]);
    }
  }
}

function underside(b) {
  const wide = BODY.x0 - TOP.x0, coffer = (wide - 2 * RIB) / 2; // two coffers deep: rib offsets from the wall
  const outside = [[coffer, coffer + RIB], [wide - RIB, wide]];
  const before = (wallLine) => outside.map(([p, q]) => [wallLine - q, wallLine - p]);
  const after = (wallLine) => outside.map(([p, q]) => [wallLine + p, wallLine + q]);
  const row = (middle, n) => Array.from({ length: 2 * n + 1 }, (_, i) => middle + (i - n) * MODULE).map((v) => [v - RIB / 2, v + RIB / 2]);
  // East and west, corners included; the last ribs of the row fall on the lower walls' corners
  const ribsX = [...before(BODY.x0), ...row((BODY.x0 + BODY.x1) / 2, 13), ...after(BODY.x1)];
  coffers(b, { ...TOP, z0: BODY.z1 }, ribsX, after(BODY.z1));
  coffers(b, { ...TOP, z1: BODY.z0 }, ribsX, before(BODY.z0));
  // North and south, between them
  const ribsZ = [[BODY.z0, BODY.z0 + RIB], ...row((BODY.z0 + BODY.z1) / 2, 9), [BODY.z1 - RIB, BODY.z1]];
  coffers(b, { ...BODY, x0: TOP.x0, x1: BODY.x0 }, before(BODY.x0), ribsZ);
  coffers(b, { ...BODY, x0: BODY.x1, x1: TOP.x1 }, after(BODY.x1), ribsZ);
  // Over the two recesses: two coffers wide, four deep, a rib across the mouth
  const deep = (BODY.z1 - RECESS_BACK) / 4;
  for (const { x0, x1 } of RECESSES) {
    const middle = (x0 + x1) / 2, across = [1, 2, 3, 4].map((k) => RECESS_BACK + deep * k);
    coffers(b, { x0, x1, z0: RECESS_BACK, z1: BODY.z1 }, [[middle - RIB / 2, middle + RIB / 2]], across.map((z) => [z - RIB, z]));
  }
}

// ---------- the top floor ----------
function topFront(b, { from, to, balconies, plain = [] }) {
  const { f, length, along } = front(b, from, to), g = GLASS;
  const spans = (list) => list.map((ends) => ends.map(along).sort((p, q) => p - q));
  const open = spans(balconies), solid = spans(plain);
  face(f, CONCRETE, 0, length, SOFFIT, SILL);
  face(f, CONCRETE, 0, length, HEAD, FASCIA);
  for (const [s0, s1] of solid) face(f, CONCRETE, s0, s1, SILL, HEAD);

  // Glass, round the corners too: there it starts where the next front's glass ends
  for (const [a, c] of gaps(0, length, [...open, ...solid])) {
    const first = a === 0, last = c === length;
    const s0 = first ? g : a + CHEEK, s1 = last ? length - g : c - CHEEK;
    face(f, TOP_GLASS, s0, s1, SILL, HEAD, -g);
    const third = (HEAD - SILL) / 3;
    bars(f, first ? s0 - 0.035 : s0, last ? s1 + 0.035 : s1, [SILL, SILL + third, HEAD - third, HEAD], Math.max(1, Math.round((s1 - s0) / 1.5)), 0.03);
    for (const [y, up] of [[SILL, 1], [HEAD, -1]]) level(f, CONCRETE, first ? 0 : s0, s1, -g, 0, y, up); // each front takes the corner at its start
    if (!first) f.box(CONCRETE, a, a + CHEEK, SILL, HEAD, -g, 0, { skip: 'back top left' });
    if (!last) f.box(CONCRETE, c - CHEEK, c, SILL, HEAD, -g, 0, { skip: 'back top right' });
  }

  // Balconies: floor, ceiling, two sides, back, and a rail of thin bars
  for (const [s0, s1] of open) {
    level(f, CONCRETE, s0, s1, -BALCONY, 0, SILL, 1);
    level(f, CONCRETE, s0, s1, -BALCONY, 0, HEAD, -1);
    face(f, CONCRETE, s0, s1, SILL, HEAD, -BALCONY);
    for (const [s, n] of [[s0, 1], [s1, -1]]) f.quad(CONCRETE, [s, SILL, -BALCONY], [s, SILL, 0], [s, HEAD, 0], [s, HEAD, -BALCONY], [n, 0, 0]);
    for (const y of RAILS) f.box(BAR, s0, s1, SILL + y - 0.02, SILL + y + 0.02, -0.07, -0.03, { bottom: true, skip: 'left right' });
  }
}

// ---------- roof ----------
const SETBACK = inset(TOP, PARAPET.setback);
// A level strip between two rectangles, one inside the other
function rim(b, layer, o, i, y) {
  b.flat(layer, rectangle(o.x0, o.x1, o.z0, i.z0), y);
  b.flat(layer, rectangle(o.x0, o.x1, i.z1, o.z1), y);
  b.flat(layer, rectangle(o.x0, i.x0, i.z0, i.z1), y);
  b.flat(layer, rectangle(i.x1, o.x1, i.z0, i.z1), y);
}

function roof(b) {
  const inner = inset(SETBACK, PARAPET.thick);
  rim(b, ROOF, TOP, SETBACK, FASCIA);
  b.prism(CONCRETE, box(SETBACK), FASCIA, PARAPET.top, { cap: false });
  rim(b, CONCRETE, SETBACK, inner, PARAPET.top);
  const back = box(inner).reverse(); // run the other way round, so these walls face the roof
  back.forEach((p, i) => wall(b, CONCRETE, p, back[(i + 1) % 4], MAIN_ROOF, PARAPET.top));
  b.flat(ROOF, box(inner), MAIN_ROOF);

  const { x0, x1, z0, z1, low, high } = HOUSE_A, y = MAIN_ROOF;
  b.quad(CONCRETE, [x0, y, z1], [x1, y, z1], [x1, high, z1], [x0, high, z1], [0, 0, 1]);
  b.quad(CONCRETE, [x0, y, z0], [x1, y, z0], [x1, low, z0], [x0, low, z0], [0, 0, -1]);
  for (const [x, n] of [[x0, -1], [x1, 1]]) b.quad(CONCRETE, [x, y, z0], [x, y, z1], [x, high, z1], [x, low, z0], [n, 0, 0]);
  b.quad(ROOF, [x0, low, z0], [x1, low, z0], [x1, high, z1], [x0, high, z1], [0, 1, 0]);
  b.prism(CONCRETE, box(HOUSE_B), y, HOUSE_B.top, { capLayer: ROOF });
}

// ---------- bridges ----------
function bridge(b, { x0, x1, tongue }) {
  const { under, deck, top, wall: w, end } = BRIDGE, mouth = BODY.z1;
  b.flat(CONCRETE, rectangle(x0, x1, RECESS_BACK, end), under, -1);
  b.flat(CONCRETE, rectangle(x0, x1, RECESS_BACK, mouth), deck); // inside the recess, from wall to wall
  b.flat(CONCRETE, rectangle(x0 + w, x1 - w, mouth, end), deck);
  // The slab's sides, and the parapets on it: outer and inner faces, tops and both ends
  for (const [x, n] of [[x0, -1], [x1, 1]]) b.quad(CONCRETE, [x, under, mouth], [x, under, end], [x, deck, end], [x, deck, mouth], [n, 0, 0]);
  for (const a of [x0, x1 - w]) b.box(CONCRETE, a, a + w, deck, top, mouth, end);
  // The slab's end, either side of the tongue that runs on into Harris Hall's recess
  for (const [a, c] of [[x0, tongue.x0], [tongue.x1, x1]]) b.quad(CONCRETE, [a, under, end], [c, under, end], [c, deck, end], [a, deck, end], [0, 0, 1]);
  b.box(CONCRETE, tongue.x0, tongue.x1, under, deck, tongue.z0, tongue.z1, { skip: 'back front', bottom: true });
  for (const p of bridgePiers({ x0, x1 })) b.box(CONCRETE, p.x0, p.x1, GROUND, under, p.z0, p.z1, { skip: 'top' });
}

// ---------- walking ----------
// The bands of fins, as plain boxes; the west one takes the corners
const BAND_BOXES = [
  { ...BODY, x0: BODY.x0 - BAND.out, x1: BODY.x0 },
  { ...BODY, x0: BODY.x1, x1: BODY.x1 + BAND.out },
  { x0: BODY.x0 - BAND.out, x1: BODY.x1 + BAND.out, z0: BODY.z0 - BAND.out, z1: BODY.z0 },
];
const span = ({ x0, x1 }) => ({ x0, x1, z0: BODY.z1, z1: BRIDGE.end }); // a bridge between its two buildings
const inRecess = ({ x0, x1 }) => ({ x0, x1, z0: RECESS_BACK, z1: BODY.z1 }); // and its slab inside Watt Hall's recess

// At ground level only the lower floors and the four bridge piers block. All
// the rest is overhead and starts at its own underside.
function solids(b) {
  const block = ({ x0, x1, z0, z1 }, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const A = HOUSE_A, step = (A.z1 - A.z0) / 3;
  return [
    ringSolid(b, BODY_RING, -Infinity, SOFFIT),
    block(TOP, SOFFIT, FASCIA),
    block(SETBACK, FASCIA, PARAPET.top),
    ...[0, 1, 2].map((i) => block({ ...A, z0: A.z0 + step * i, z1: A.z0 + step * (i + 1) }, PARAPET.top, A.low + ((A.high - A.low) * (i + 1)) / 3)),
    block(HOUSE_B, PARAPET.top, HOUSE_B.top),
    ...BAND_BOXES.map((r) => block(r, BAND.y0, BAND.y1)),
    ...BRIDGES.flatMap((r) => [
      block(span(r), BRIDGE.under, BRIDGE.top),
      block(inRecess(r), BRIDGE.under, BRIDGE.deck),
      block(r.tongue, BRIDGE.under, BRIDGE.deck),
      ...bridgePiers(r).map((p) => block(p, -Infinity, BRIDGE.under)),
    ]),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Watt Hall, ${name}`, from, to, 0, kind);
  const half = (BODY.x0 - TOP.x0) / 2, s = TOP.x0 + half, n = TOP.x1 - half, w = TOP.z0 + half, e = TOP.z1 - half; // the middle of the strip
  return [
    go('under the south overhang', [s, w], [s, e]),
    go('under the east overhang', [s, e], [n, e]),
    go('under the north overhang', [n, e], [n, w]),
    go('under the west overhang', [n, w], [s, w]),
    go('south wall', [s, -136.13], [BODY.x0 + 1.2, -136.13], 'blocked'),
    go('north wall', [n, -136.13], [BODY.x1 - 1.2, -136.13], 'blocked'),
    go('west wall', [-251.2, w], [-251.2, BODY.z0 + 1.2], 'blocked'),
    go('east glass', [-251.2, e], [-251.2, BODY.z1 - 1.2], 'blocked'),
    ...BRIDGES.flatMap(({ name, x0, x1 }) => {
      const x = (x0 + x1) / 2;
      return [
        go(`${name} recess`, [x, -118.5], [x, -124.9]),
        go(`${name} recess, door`, [x, -124.9], [x, -127.5], 'blocked'),
        go(`under the ${name} bridge`, [x0 - 1.3, -109], [x1 + 1.3, -109]),
        go(`between the ${name} bridge's piers`, [x, -102.5], [x, -98.6]),
      ];
    }),
  ];
}

export function buildWatt({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  for (const w of FIN_FRONTS) finFront(b, w);
  for (const w of EAST_FRONTS) eastFront(b, w);
  for (const r of RECESSES) recess(b, r);
  underside(b);
  for (const w of TOP_FRONTS) topFront(b, w);
  roof(b);
  for (const r of BRIDGES) bridge(b, r);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const top = scene(box(TOP));
  const covered = BRIDGES.flatMap((r) => [scene(rectangle(r.x0, r.x1, RECESS_BACK, BRIDGE.end)), scene(box(r.tongue))]);
  return {
    height: HOUSE_A.high,
    collision: solids(b),
    ceilings: [
      { ring: top, height: SOFFIT },
      ...BAND_BOXES.map((r) => ({ ring: scene(box(r)), height: BAND.y0 })),
      ...covered.map((ring) => ({ ring, height: BRIDGE.under })),
    ],
    // First the ground the building stands on, so no tree is planted inside;
    // then what lies overhead, for trees beside it and under it
    roofs: [
      { height: 0.1, ring: scene(BODY_RING) },
      { height: SOFFIT, ring: top }, { height: PARAPET.top, ring: top },
      { height: HOUSE_A.high, ring: scene(box(HOUSE_A)) }, { height: HOUSE_B.top, ring: scene(box(HOUSE_B)) },
      ...covered.flatMap((ring) => [{ height: BRIDGE.under, ring }, { height: BRIDGE.top, ring }]),
    ],
    passages: passages(b),
    minimap: [top, ...BRIDGES.map((r) => scene(rectangle(r.x0, r.x1, TOP.z1, BRIDGE.end)))],
  };
}
