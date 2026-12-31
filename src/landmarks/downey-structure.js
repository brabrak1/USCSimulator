// Downey Way Parking Structure (USC code PSA): six covered levels and a parking
// roof. Pale concrete bands and columns stand in front of open decks; the short
// faces alternate with tall brick panels; a dark steel stair stands in each
// corner notch against plain brick.
// Built from USC's footprint and entrance points, LiDAR roof heights and seven
// street photographs (see LANDMARKS.md). No aerial was found.
// Measured: the outline with its notches; the roof deck (18.2 m); the ramps' low
// ends (15.4 and 15.7 m); the doors' places.
// Read from photographs: the bands' heights (0.5 m), the fascia's top (20.0 m,
// 0.7 m), columns every 5.53 m, the brick panels' edges, the ground floor's bars,
// the vehicle entrance (1 m), the stairs' side of the notch.
// Guesses:
//   * everything inside: the 8 m deep open aisle, its beams and dark back wall; the
//     vehicle recess's 5 m depth and shutters;
//   * how far bands, columns, brick and ribs stand in front of each other; the
//     ribs' spacing; the curbs' depth;
//   * the south face's columns (as the north's), the south brick panels (by
//     symmetry), the east face's ground floor south of its open north bay, and the
//     two rails closing that bay;
//   * the stairs' exact steps, supports and level numbers, the low gate at the
//     roof, the gates' line at the notches' outer edges;
//   * the roof: the ramps' high ends, the low walls round them, the space under the
//     deck at their low ends, the parking stripes;
//   * every door's look, the green louvers' division, the full wording of the name
//     over the entrance (only its end can be read), all colors.
// Left out: two unexplained LiDAR peaks (25.9 and 22.8 m), a possible vehicle
// entrance on the east face, dark panels in some south ground bays, roof lights,
// parked cars, planting. All doors and gates are shut.
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'pardeeBrick', PALE = 'plazaPale', STONE = 'paleGranite', GROOVE = 'granite', STEEL = 'timberBrown', IRON = 'black', DARK = 'shadow', DECKING = 'gravel', PAINT = 'castStone', RED = 'cardinal', GREEN = 'louver';
const LETTERS = '#F2EEE6', DARK_LETTERS = '#0E0C0B';

// ---------- plan ----------
// Campus-grid meters: x toward campus north (N), z toward campus east (E). A main
// block with a slightly narrower wing at its west and east ends.
const SOUTH_X = -207.6, NORTH_X = -128.6, WEST_Z = -475.7, EAST_Z = -382.3;
const NOTCH_W = -470.5, NOTCH_E = -387.5; // the main block's ends
const WING_W = { s: -203.0, n: -133.4 }, WING_E = { s: -202.9, n: -133.2 };
const WING = EAST_Z - NOTCH_E; // 5.2, the same at both ends
// The outline moved `d` into the building (negative: out)
const outlineAt = (d) => [
  [WING_E.s + d, EAST_Z - d], [WING_E.s + d, NOTCH_E - d], [SOUTH_X + d, NOTCH_E - d], [SOUTH_X + d, NOTCH_W + d],
  [WING_W.s + d, NOTCH_W + d], [WING_W.s + d, WEST_Z + d], [WING_W.n - d, WEST_Z + d], [WING_W.n - d, NOTCH_W + d],
  [NORTH_X - d, NOTCH_W + d], [NORTH_X - d, NOTCH_E - d], [WING_E.n - d, NOTCH_E - d], [WING_E.n - d, EAST_Z - d],
];
const OUTLINE = outlineAt(0);

// A face. Places along it (t) are campus-grid; depths (d) run from the outline
// into the building, so what stands proud has a negative depth.
// sides: which way its outer, inner, low-t and high-t sides look.
const face = (axis, at, out) => {
  const [plus, minus, l, h] = axis === 'x' ? ['N', 'S', 'W', 'E'] : ['E', 'W', 'S', 'N'];
  return { axis, at, out, sides: { o: out > 0 ? plus : minus, i: out > 0 ? minus : plus, l, h } };
};
const NORTH = face('x', NORTH_X, 1), SOUTH = face('x', SOUTH_X, -1), EAST = face('z', EAST_Z, 1), WEST = face('z', WEST_Z, -1);

// Depths, front to back
const RIBBED = -0.12, BRICK_FACE = 0.05, SMOOTH = 0.12, BARS = 0.28, INNER = 0.3, BACK = 0.42; // COLUMNS stand at 0
const HALF = 0.28, CORNER_DEPTH = 0.5, COLUMN_DEPTH = 0.7; // a column's half width; how deep it is

// ---------- heights ----------
const GROUND = -0.02; // walls start 2 cm down
const ROOF = 18.2, DECKS = Array.from({ length: 7 }, (_, k) => (ROOF * k) / 6), SLAB = 0.3;
const BAND = [-0.4, 0.8], CHAMFER = 0.1; // from each deck
const HEAD = DECKS[1] + BAND[0]; // 2.63, the clear height at the ground
const SMOOTH_DECKS = [1, 2, 4, 5], RIB_LOW = DECKS[3] + BAND[0], RIB_HIGH = DECKS[3] + BAND[1];
const FASCIA = ROOF - SLAB, TOP = 20.0;
const CURB = 0.4;

// ---------- the long faces ----------
const BAY = (NOTCH_E - NOTCH_W) / 15; // 5.53
// The end columns stand wholly inside the corners
const LONG_COLUMNS = Array.from({ length: 16 }, (_, i) => (i === 0 ? NOTCH_W + HALF : i === 15 ? NOTCH_E - HALF : NOTCH_W + BAY * i));
// The vehicle entrance: the north face's two westernmost bays, with a column between
const ENTRY = { f: NORTH, t0: NOTCH_W + 2 * HALF, t1: LONG_COLUMNS[2] - HALF, column: LONG_COLUMNS[1], depth: 5 };

// ---------- the short faces ----------
// Edges of the bays from south to north: open, brick, open, brick, open, brick, open
const BAY_EDGES = [-194, -184, -173.5, -162.5, -152, -142];
const SHORT = [
  { f: EAST, s: WING_E.s, n: WING_E.n, ground: ['bars', 'bars', 'bars', 'rails'] },
  { f: WEST, s: WING_W.s, n: WING_W.n, ground: ['bars', 'bars', 'bars', 'louvers'] },
].map((o) => ({ ...o, columns: [o.s + HALF, ...BAY_EDGES, o.n - HALF] }));

// Shut doors at USC's entrance points. Four points fall on a column; those doors
// stand just beside it (moved 0.03 to 0.8 m).
const DOOR = 0.55; // half a door's width with its frame
const besideColumns = (t) => {
  const c = LONG_COLUMNS.find((column) => Math.abs(t - column) < HALF + DOOR);
  return c === undefined ? t : c + Math.sign(t - c) * (HALF + DOOR);
};
const DOORS = [
  ...[-425.6, -417.5, -410.8, -403.3, -398.5].map((t) => ({ f: SOUTH, t: besideColumns(t) })),
  ...[-458.3, -425.5, -401.6].map((t) => ({ f: NORTH, t: besideColumns(t) })),
  { f: EAST, t: -160.1 }, { f: WEST, t: -161 },
];

// ---------- inside ----------
const AISLE = 8; // how far one can look in
const CORE = { x0: SOUTH_X + AISLE, x1: NORTH_X - AISLE, z0: WEST_Z + AISLE, z1: EAST_Z - AISLE };
const IN = { s: SOUTH_X + INNER, n: NORTH_X - INNER, w: NOTCH_W + INNER, e: NOTCH_E - INNER };
const WINGS = [[WING_W.s + INNER, WING_W.n - INNER, WEST_Z + INNER, IN.w], [WING_E.s + INNER, WING_E.n - INNER, IN.e, EAST_Z - INNER]];
const FLOOR = [ // the aisle round the core, in rectangles: x0, x1, z0, z1
  [IN.s, CORE.x0, IN.w, IN.e], [CORE.x1, IN.n, IN.w, IN.e], [CORE.x0, CORE.x1, IN.w, CORE.z0], [CORE.x0, CORE.x1, CORE.z1, IN.e], ...WINGS,
];

// ---------- roof ----------
// The two sloping bays: from z `low`, at height y, up to the deck at z `high`
const RAMPS = [{ x0: -167.9, x1: -149, low: -450, high: -407, y: 15.4 }, { x0: -187, x1: -168.1, low: -405, high: -450, y: 15.7 }];
const RAMP_LOW = RAMPS[0].y, LOW_WALL = ROOF + 0.9;
const rampY = (r, z) => r.y + ((ROOF - r.y) * (z - r.low)) / (r.high - r.low);
const FLAT_ROOF = [
  [IN.s, -187, IN.w, IN.e], [-149, IN.n, IN.w, IN.e], [-187, -149, IN.w, -450], [-187, -149, -405, IN.e],
  [-168.1, -149, -407, -405], ...WINGS,
];
const LOW_WALLS = [ // between the ramps, across their low ends, and along the deeper half of their outer sides
  [-168.1, -167.9, -450.25, -404.75], [-167.9, -149, -450.25, -450], [-187, -168.1, -405, -404.75],
  [-149, -148.75, -450.25, -427], [-187.25, -187, -428, -404.75],
];

// ---------- corners ----------
// Measured from the corner where a notch's two brick walls meet: r along the wing's
// end wall, away from the main block (sz); o out from that wall (sx). The stair
// stands against the wing's end wall, where the surveyed doors are.
const CORNERS = [
  { name: 'northeast', x: WING_E.n, z: NOTCH_E, sx: 1, sz: 1, face: NORTH_X - WING_E.n },
  { name: 'northwest', x: WING_W.n, z: NOTCH_W, sx: 1, sz: -1, face: NORTH_X - WING_W.n },
  { name: 'southeast', x: WING_E.s, z: NOTCH_E, sx: -1, sz: 1, face: WING_E.s - SOUTH_X },
  { name: 'southwest', x: WING_W.s, z: NOTCH_W, sx: -1, sz: -1, face: WING_W.s - SOUTH_X },
];
const STAIR = { run: 4.9, edge: 2.5, landing: 1.4, half: 1.2, rail: 1.05 }, RISE = DECKS[1] / 2; // RISE: one flight
const GATE = 2.4;

// Every stretch of the outline, with how far its ribs run (a..c): out round the
// convex corners, and short of the other wall at the notches' inner corners
const span = (p, q) => [Math.min(p, q), Math.max(p, q)];
const EDGES = [
  ...[NORTH, SOUTH].map((f) => ({ f, t: [NOTCH_W, NOTCH_E], ribs: [NOTCH_W + RIBBED, NOTCH_E - RIBBED], joints: LONG_COLUMNS.slice(1, -1) })),
  ...SHORT.map((o) => ({ f: o.f, t: [o.s, o.n], ribs: [o.s + RIBBED, o.n - RIBBED], joints: BAY_EDGES })),
  ...CORNERS.flatMap((c) => [
    { f: face('x', c.x, c.sx), t: span(c.z, c.z + c.sz * WING), ribs: span(c.z - c.sz * RIBBED, c.z + c.sz * (WING - RIBBED)), joints: [] },
    { f: face('z', c.z, c.sz), t: span(c.x, c.x + c.sx * c.face), ribs: span(c.x - c.sx * RIBBED, c.x + c.sx * (c.face - RIBBED)), joints: [] },
  ]),
];

// ---------- helpers ----------
const BOX_SIDES = { N: 'right', S: 'left', E: 'front', W: 'back', T: 'top' };
// A box showing only the named sides: N S E W, T(op), B(ottom)
function block(b, layer, x0, x1, y0, y1, z0, z1, show = 'NSEWT') {
  const skip = Object.keys(BOX_SIDES).filter((k) => !show.includes(k)).map((k) => BOX_SIDES[k]).join(' ');
  b.box(layer, Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1), { skip, bottom: show.includes('B') });
}
// The same on a face. Sides: o(uter) i(nner) l(ow t) h(igh t) T B.
function on(b, layer, f, t0, t1, y0, y1, d0, d1, show) {
  const p = f.at - f.out * d0, q = f.at - f.out * d1, sides = [...show].map((k) => f.sides[k] ?? k).join('');
  if (f.axis === 'x') block(b, layer, p, q, y0, y1, t0, t1, sides);
  else block(b, layer, t0, t1, y0, y1, p, q, sides);
}
const panel = (b, layer, f, t0, t1, y0, y1, d) => on(b, layer, f, t0, t1, y0, y1, d, d, 'o');
// The same in a corner. Sides: f(ar from the main block) n(ear it) o(ut) b(ack) T B
function inCorner(b, layer, c, r0, r1, y0, y1, o0, o1, show) {
  const sides = { f: c.sz > 0 ? 'E' : 'W', n: c.sz > 0 ? 'W' : 'E', o: c.sx > 0 ? 'N' : 'S', b: c.sx > 0 ? 'S' : 'N' };
  block(b, layer, c.x + c.sx * o0, c.x + c.sx * o1, y0, y1, c.z + c.sz * r0, c.z + c.sz * r1, [...show].map((k) => sides[k] ?? k).join(''));
}
const cornerPoint = (c, r, o) => [c.x + c.sx * o, c.z + c.sz * r];
const cornerRing = (c, r1, o1) => [[0, 0], [r1, 0], [r1, o1], [0, o1]].map(([r, o]) => cornerPoint(c, r, o));
const facePoint = (f, t, d) => (f.axis === 'x' ? [f.at - f.out * d, t] : [t, f.at - f.out * d]);
const faceRing = (f, t0, t1, d0, d1) => [facePoint(f, t0, d0), facePoint(f, t1, d0), facePoint(f, t1, d1), facePoint(f, t0, d1)];
// A level rectangle, looking up (1) or down (-1)
const level = (b, layer, [x0, x1, z0, z1], y, up = 1) => b.quad(layer, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, up, 0]);
// What is left of t0..t1 between the given blocks
function gaps(t0, t1, blocks) {
  const out = [];
  let start = t0;
  for (const [a, c] of [...blocks].sort((p, q) => p[0] - q[0])) {
    if (a - start > 0.02) out.push([start, a]);
    start = Math.max(start, c);
  }
  if (t1 - start > 0.02) out.push([start, t1]);
  return out;
}

// ---------- the faces ----------
// A smooth concrete band with a small chamfer along its lower edge
function smoothBand(b, f, t0, t1, deck) {
  const y0 = deck + BAND[0], y1 = deck + BAND[1], p = (t, y, d) => { const [x, z] = facePoint(f, t, d); return [x, y, z]; };
  on(b, PALE, f, t0, t1, y0 + CHAMFER, y1, SMOOTH, BACK, 'oT');
  on(b, PALE, f, t0, t1, y0, y1, SMOOTH + CHAMFER, BACK, 'iB');
  const n = f.axis === 'x' ? [f.out, -1, 0] : [0, -1, f.out];
  b.quad(PALE, p(t0, y0 + CHAMFER, SMOOTH), p(t1, y0 + CHAMFER, SMOOTH), p(t1, y0, SMOOTH + CHAMFER), p(t0, y0, SMOOTH + CHAMFER), n);
}

// Upright grooves over a ribbed panel, and the joints between its lengths
function ribs(b, f, t0, t1, y0, y1, joints) {
  const n = Math.round((t1 - t0) / 0.28), step = (t1 - t0) / n;
  for (let i = 0; i < n; i++) panel(b, GROOVE, f, t0 + step * (i + 0.5) - 0.035, t0 + step * (i + 0.5) + 0.035, y0, y1, RIBBED - 0.012);
  for (const t of joints) panel(b, DARK, f, t - 0.02, t + 0.02, y0, y1, RIBBED - 0.024);
}

// Deck 3's ribbed band, in front of columns and brick alike
function ribbedBand(b, f, t0, t1, joints) {
  on(b, STONE, f, t0 - 0.02, t1 + 0.02, RIB_LOW, RIB_HIGH, RIBBED, BACK, 'oilhTB');
  ribs(b, f, t0, t1, RIB_LOW, RIB_HIGH, joints);
}

// A column with a groove down its front, interrupted by the ribbed band
function column(b, f, t, depth) {
  for (const [y0, y1] of [[GROUND, RIB_LOW], [RIB_HIGH, FASCIA]]) {
    on(b, STONE, f, t - HALF, t + HALF, y0, y1, 0, depth, 'oilh');
    panel(b, GROOVE, f, t - 0.04, t + 0.04, y0, y1, -0.012);
  }
  on(b, STONE, f, t - HALF, t + HALF, RIB_LOW, RIB_HIGH, BACK, depth, 'ilh'); // what stands behind the band
}

// Ground floor, between columns and doors: a curb, then upright bars up to the band
function bars(b, f, t0, t1) {
  const n = Math.max(1, Math.round((t1 - t0) / 0.2)), step = (t1 - t0) / n;
  on(b, PALE, f, t0, t1, GROUND, CURB, 0.15, BACK, 'oiT');
  for (let i = 0; i < n; i++) panel(b, IRON, f, t0 + step * (i + 0.5) - 0.025, t0 + step * (i + 0.5) + 0.025, CURB, HEAD, BARS);
}

// The open bay: a curb and two rails, so that something visible bars the way
function openBay(b, f, t0, t1) {
  on(b, PALE, f, t0, t1, GROUND, CURB, 0.15, BACK, 'oiT');
  for (const y of [0.7, 1.05]) on(b, IRON, f, t0, t1, y, y + 0.06, BARS, BARS + 0.06, 'oiTB');
}

// Green louvers, flush with the bands, between pale posts
function louvers(b, f, t0, t1) {
  on(b, GREEN, f, t0, t1, GROUND, HEAD, 0.15, BACK, 'oiT');
  for (let i = 1; i < 14; i++) panel(b, IRON, f, t0, t1, (HEAD * i) / 14 - 0.02, (HEAD * i) / 14 + 0.02, 0.138);
  for (let i = 1; i < 5; i++) { const t = t0 + ((t1 - t0) * i) / 5; panel(b, STONE, f, t - 0.05, t + 0.05, GROUND, HEAD, 0.126); }
}

const doorsOn = (f) => DOORS.filter((o) => o.f === f).map((o) => [o.t - DOOR, o.t + DOOR]);
const columnSpan = (t) => [t - HALF, t + HALF];

function door(b, { f, t }) {
  on(b, STONE, f, t - DOOR, t + DOOR, GROUND, HEAD, 0.1, BACK, 'oilhT');
  panel(b, IRON, f, t - DOOR + 0.08, t + DOOR - 0.08, GROUND, 2.1, 0.085);
}

function longFace(b, f) {
  LONG_COLUMNS.forEach((t, i) => {
    const corner = i === 0 || i === 15;
    column(b, f, t, corner ? CORNER_DEPTH : COLUMN_DEPTH);
    if (corner) return;
    for (let k = 1; k <= 6; k++) { // a beam running in to the core, but none across the vehicle entrance
      if (f === ENTRY.f && k === 1 && t === ENTRY.column) continue;
      on(b, PALE, f, t - 0.15, t + 0.15, DECKS[k] - SLAB - 0.55, DECKS[k] - SLAB, COLUMN_DEPTH, AISLE, 'lhB');
    }
  });
  for (const k of SMOOTH_DECKS) smoothBand(b, f, LONG_COLUMNS[0], LONG_COLUMNS[15], DECKS[k]);
  ribbedBand(b, f, NOTCH_W, NOTCH_E, LONG_COLUMNS.slice(1, -1));
  const entry = f === ENTRY.f ? [[ENTRY.t0, ENTRY.t1]] : [];
  for (const [a, c] of gaps(NOTCH_W, NOTCH_E, [...LONG_COLUMNS.map(columnSpan), ...doorsOn(f), ...entry])) bars(b, f, a, c);
}

function shortFace(b, { f, s, n, columns, ground }) {
  for (const [i, t] of columns.entries()) column(b, f, t, i === 0 || i === 7 ? CORNER_DEPTH : COLUMN_DEPTH);
  ribbedBand(b, f, s, n, BAY_EDGES);
  for (let i = 0; i < 7; i++) {
    const t0 = columns[i], t1 = columns[i + 1];
    if (i % 2) { // brick from the ground to the fascia
      for (const [y0, y1] of [[GROUND, RIB_LOW], [RIB_HIGH, FASCIA]]) on(b, BRICK, f, t0, t1, y0, y1, BRICK_FACE, BRICK_FACE + 0.3, 'oi');
      continue;
    }
    for (const k of SMOOTH_DECKS) smoothBand(b, f, t0, t1, DECKS[k]);
    const kind = ground[i / 2], fill = kind === 'bars' ? bars : kind === 'rails' ? openBay : louvers;
    const doors = doorsOn(f).filter(([a, c]) => a > t0 && c < t1);
    for (const [a, c] of gaps(t0 + HALF, t1 - HALF, doors)) fill(b, f, a, c);
  }
}

// The ribbed fascia round the whole roof, notches included
function fascia(b) {
  const outer = outlineAt(RIBBED), inner = outlineAt(INNER), n = outer.length;
  const area = outer.reduce((sum, p, i) => { const q = outer[(i + 1) % n]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0), turn = Math.sign(area);
  for (let i = 0; i < n; i++) {
    const p = outer[i], q = outer[(i + 1) % n], r = inner[(i + 1) % n], s = inner[i], at = ([x, z], y) => [x, y, z];
    const length = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = ((q[1] - p[1]) / length) * turn, nz = (-(q[0] - p[0]) / length) * turn;
    b.quad(STONE, at(p, FASCIA), at(q, FASCIA), at(q, TOP), at(p, TOP), [nx, 0, nz]);
    b.quad(PALE, at(s, ROOF), at(r, ROOF), at(r, TOP), at(s, TOP), [-nx, 0, -nz]);
    b.quad(PALE, at(p, TOP), at(q, TOP), at(r, TOP), at(s, TOP), [0, 1, 0]);
    b.quad(PALE, at(p, FASCIA), at(q, FASCIA), at(r, FASCIA), at(s, FASCIA), [0, -1, 0]);
  }
  for (const e of EDGES) ribs(b, e.f, ...e.ribs, FASCIA, TOP, e.joints);
}

// The vehicle entrance: pale side walls, two shut shutters at the back, and signs.
// Its ceiling is the first deck's underside.
function vehicleEntrance(b) {
  const { f, t0, t1, column: mid, depth } = ENTRY, under = DECKS[1] - SLAB, back = depth + 0.15;
  on(b, PALE, f, IN.w, t0, GROUND, under, CORNER_DEPTH, back, 'hi');
  on(b, PALE, f, t1, t1 + 2 * HALF, GROUND, under, COLUMN_DEPTH, back, 'lhi');
  on(b, PALE, f, t0, t1, GROUND, under, depth, back, 'oi');
  for (const [a, c] of [[t0 + 0.5, mid - 0.4], [mid + 0.4, t1 - 0.5]]) {
    panel(b, 'darkFrame', f, a, c, GROUND, 2.4, depth - 0.02);
    for (let i = 1; i < 8; i++) panel(b, IRON, f, a, c, 0.3 * i - 0.015, 0.3 * i + 0.015, depth - 0.035);
  }
  on(b, RED, f, NOTCH_W + 0.02, LONG_COLUMNS[2], HEAD, 3.15, -0.05, SMOOTH, 'olhTB');
  // Letters stand 5 cm in front of their line; seen from the north, left is east
  const strip = f.at + 0.02, band = f.at - SMOOTH - 0.035;
  b.sign('Exit Only', [strip, -461.2], [strip, -463.0], 2.66, 3.12, LETTERS, true, 'sans');
  b.sign('Entrance', [strip, -466.8], [strip, -468.6], 2.66, 3.12, LETTERS, true, 'sans');
  b.sign('Downey Way Parking Structure', [band, -465.4], [band, -469.8], 3.25, 3.7, DARK_LETTERS, true, 'sans');
}

// ---------- inside ----------
function interior(b) {
  for (const r of FLOOR) {
    level(b, 'granite', r, 0.02);
    for (let k = 1; k <= 6; k++) {
      if (k < 6) level(b, STONE, r, DECKS[k]);
      level(b, PALE, r, DECKS[k] - SLAB, -1);
    }
  }
  b.prism(DARK, rectangle(CORE.x0, CORE.x1, CORE.z0, CORE.z1), GROUND, FASCIA, { cap: false });
}

// ---------- corners ----------
function corner(b, c) {
  // The two brick walls, each meeting a concrete corner column at its outer end
  inCorner(b, BRICK, c, -INNER, WING - CORNER_DEPTH, GROUND, FASCIA, -INNER, 0, 'ob');
  inCorner(b, BRICK, c, -INNER, 0, GROUND, FASCIA, -INNER, c.face - CORNER_DEPTH, 'fn');
  stair(b, c);
  // Iron gates across the two open sides
  const o = c.face - 0.06, r = WING - 0.06;
  const along = Math.round(r / 0.14), across = Math.round(o / 0.14);
  for (let i = 0; i < along; i++) { const m = (r * (i + 0.5)) / along; inCorner(b, IRON, c, m - 0.016, m + 0.016, GROUND, GATE, o, o, 'ob'); }
  for (let i = 0; i < across; i++) { const m = (o * (i + 0.5)) / across; inCorner(b, IRON, c, r, r, GROUND, GATE, m - 0.016, m + 0.016, 'fn'); }
  for (const y of [0.12, 1.2, 2.25]) {
    inCorner(b, IRON, c, 0, r, y, y + 0.05, o + 0.01, o + 0.01, 'ob');
    inCorner(b, IRON, c, r + 0.01, r + 0.01, y, y + 0.05, 0, o, 'fn');
  }
}

// Two flights per level: from a door's landing down the outer flight to a half
// landing, and back down the inner one
function stair(b, c) {
  const { run, edge, landing, half: end } = STAIR, far = run - end, mid = edge / 2;
  for (let k = 1; k <= 6; k++) {
    const top = DECKS[k], half = top - RISE;
    inCorner(b, STEEL, c, 0, landing, top - 0.16, top, 0, edge, 'foTB');
    inCorner(b, STEEL, c, far, run, half - 0.16, half, 0, edge, 'fnoTB');
    flight(b, c, landing, top, far, half, mid + 0.05, edge);
    flight(b, c, far, half, landing, DECKS[k - 1], 0.05, mid - 0.05);
    rail(b, c, 0, top, landing, top, edge + 0.01);
    rail(b, c, landing, top, far, half, edge + 0.01);
    rail(b, c, far, half, run, half, edge + 0.01);
    rail(b, c, far, half, landing, DECKS[k - 1], mid - 0.04);
    crossRail(b, c, run + 0.01, half, 0.03, edge);
  }
  crossRail(b, c, landing + 0.01, ROOF, 0.15, mid); // the top landing's inner half ends in the open
  for (const r of [landing - 0.12, far]) inCorner(b, STEEL, c, r, r + 0.12, GROUND, r < far ? ROOF - 0.02 : ROOF - RISE - 0.02, edge - 0.04, edge + 0.08, 'fnobT');
  for (let k = 0; k <= 6; k++) stairDoor(b, c, k);
}

// A dark door with its red level plate. At the roof the wall is only the fascia,
// 1.8 m high, so a low gate stands there, seen from the roof too.
function stairDoor(b, c, k) {
  const y = DECKS[k], gate = k === 6, front = gate ? -RIBBED + 0.03 : 0.012, height = gate ? 1.72 : 2.1, plate = y + (gate ? 1.2 : 1.4);
  if (!gate) inCorner(b, GROOVE, c, 0.24, 1.26, y, y + height + 0.06, front, front, 'o');
  inCorner(b, IRON, c, 0.3, 1.2, y, y + height, front + 0.012, front + 0.012, 'o');
  if (gate) inCorner(b, IRON, c, 0.3, 1.2, y, y + height, -INNER - 0.02, -INNER - 0.02, 'b');
  inCorner(b, RED, c, 0.53, 0.97, plate, plate + 0.35, front + 0.024, front + 0.024, 'o');
  const ends = [cornerPoint(c, 0.595, front), cornerPoint(c, 0.905, front)].sort((p, q) => (q[1] - p[1]) * c.sx); // left to right as seen from outside
  b.sign(`P${k + 1}`, ends[0], ends[1], plate, plate + 0.35, LETTERS, true, 'sans');
}

// Open steps between two sloping side plates, from (r0, y0) down to (r1, y1)
function flight(b, c, r0, y0, r1, y1, o0, o1) {
  const risers = 8, rise = (y0 - y1) / risers, going = (r1 - r0) / (risers - 1);
  for (let i = 1; i < risers; i++) inCorner(b, STEEL, c, r0 + going * (i - 1), r0 + going * i, y0 - rise * i - 0.04, y0 - rise * i, o0 + 0.02, o1 - 0.02, 'fnTB');
  const p = (r, y, o) => { const [x, z] = cornerPoint(c, r, o); return [x, y, z]; };
  for (const o of [o0, o1]) for (const out of [1, -1]) {
    b.quad(STEEL, p(r0, y0, o), p(r1, y1, o), p(r1, Math.max(y1 - 0.28, GROUND), o), p(r0, y0 - 0.28, o), [out, 0, 0]);
  }
}

// A bar railing along a level or sloping edge, drawn from both sides
function rail(b, c, r0, y0, r1, y1, o) {
  const p = (r, y) => { const [x, z] = cornerPoint(c, r, o); return [x, y, z]; };
  const at = (r) => y0 + ((y1 - y0) * (r - r0)) / (r1 - r0), sides = [[1, 0, 0], [-1, 0, 0]], high = STAIR.rail;
  const count = Math.round(Math.abs(r1 - r0) / 0.2), step = (r1 - r0) / count;
  for (const out of sides) for (const h of [0.1, high - 0.05]) b.quad(STEEL, p(r0, y0 + h), p(r1, y1 + h), p(r1, y1 + h + 0.05), p(r0, y0 + h + 0.05), out);
  for (let i = 0; i <= count; i++) {
    const r = r0 + step * i, y = at(r);
    for (const out of sides) b.quad(STEEL, p(r - 0.012, y), p(r + 0.012, y), p(r + 0.012, y + high - 0.05), p(r - 0.012, y + high - 0.05), out);
  }
}

// A level railing across the end of a landing, looking away from the main block
function crossRail(b, c, r, y, o0, o1) {
  const count = Math.round((o1 - o0) / 0.2);
  for (const h of [0.1, STAIR.rail - 0.05]) inCorner(b, STEEL, c, r, r, y + h, y + h + 0.05, o0, o1, 'fn');
  for (let i = 0; i <= count; i++) { const o = o0 + ((o1 - o0) * i) / count; inCorner(b, STEEL, c, r, r, y, y + STAIR.rail - 0.05, o - 0.012, o + 0.012, 'fn'); }
}

// ---------- roof ----------
function ramp(b, r) {
  const { x0, x1, low, high, y } = r, into = Math.sign(high - low), back = low - into * 4;
  b.quad(DECKING, [x0, y, low], [x1, y, low], [x1, ROOF, high], [x0, ROOF, high], [0, 1, 0]);
  for (const [x, out] of [[x0, 1], [x1, -1]]) { // the walls from the deck down to the slope
    b.tri(PALE, [x, y, low], [x, ROOF, high], [x, ROOF, low], [out, 0, 0]);
    b.quad(GROOVE, [x, y, back], [x, y, low], [x, FASCIA, low], [x, FASCIA, back], [out, 0, 0]);
  }
  // At the low end: the deck's edge, and the way on beneath it
  const across = (layer, z, y0, y1) => b.quad(layer, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, into]);
  across(PALE, low, FASCIA, ROOF);
  across(DARK, back, y, FASCIA);
  const rect = [x0, x1, Math.min(low, back), Math.max(low, back)];
  level(b, DECKING, rect, y);
  level(b, PALE, rect, FASCIA, -1);
}

function markings(b) {
  const half = 0.05, lift = 0.02;
  const line = (x0, x1, z, r = null) => { // across the slope of a ramp, or (r null) on the flat deck
    const y = (at) => (r ? rampY(r, at) : ROOF) + lift;
    b.quad(PAINT, [x0, y(z - half), z - half], [x1, y(z - half), z - half], [x1, y(z + half), z + half], [x0, y(z + half), z + half], [0, 1, 0]);
  };
  for (const [x0, x1] of [[-134.1, -129.1], [-148.6, -143.6], [-192.4, -187.4], [-207.1, -202.1]]) for (let i = 0; i < 28; i++) line(x0, x1, -465.5 + 2.7 * i);
  for (const r of RAMPS) for (const [x0, x1] of [[r.x0 + 0.15, r.x0 + 5.15], [r.x1 - 5.15, r.x1 - 0.15]]) for (let i = 0; i < 14; i++) line(x0, x1, -446 + 2.7 * i, r);
  for (const [z0, z1] of [[-475.2, -470.4], [-387.6, -382.8]]) for (let i = 0; i < 24; i++) level(b, PAINT, [-199.1 + 2.7 * i - half, -199.1 + 2.7 * i + half, z0, z1], ROOF + lift);
}

function roof(b) {
  for (const r of FLAT_ROOF) level(b, DECKING, r, ROOF);
  for (const r of RAMPS) ramp(b, r);
  for (const [x0, x1, z0, z1] of LOW_WALLS) block(b, PALE, x0, x1, ROOF, LOW_WALL, z0, z1);
  markings(b);
  fascia(b);
}

// ---------- walking ----------
// The outline on the ground, with the vehicle recess cut out of it (between its
// northwest and northeast corners)
const GROUND_RING = [
  ...OUTLINE.slice(0, 9),
  facePoint(NORTH, ENTRY.t0, 0), facePoint(NORTH, ENTRY.t0, ENTRY.depth), facePoint(NORTH, ENTRY.t1, ENTRY.depth), facePoint(NORTH, ENTRY.t1, 0),
  ...OUTLINE.slice(9),
];
const notchRing = (c) => cornerRing(c, WING, c.face); // gated, so closed at its outer edges
const stairRing = (c) => cornerRing(c, STAIR.run, STAIR.edge + 0.08);
const SLICES = 8;
const rampSlices = (r) => Array.from({ length: SLICES }, (_, i) => {
  const z = (k) => r.low + ((r.high - r.low) * k) / SLICES, [z0, z1] = span(z(i), z(i + 1));
  return { rect: [r.x0, r.x1, z0, z1], y: rampY(r, z(i + 0.5)) };
});

function solids(b) {
  const box = (r, y0, y1) => boxSolid(b, ...r, y0, y1);
  const onFace = (f, t0, t1, d0, d1, y0, y1) => ringSolid(b, faceRing(f, t0, t1, d0, d1), y0, y1);
  const { f, t0, t1, column: mid, depth } = ENTRY;
  return [
    ringSolid(b, GROUND_RING, -Infinity, RAMP_LOW),
    onFace(f, t0, t1, 0, depth, HEAD, RAMP_LOW),
    onFace(f, mid - HALF, mid + HALF, 0, COLUMN_DEPTH, -Infinity, HEAD),
    ...CORNERS.map((c) => ringSolid(b, notchRing(c), -Infinity, GATE)),
    ...CORNERS.map((c) => ringSolid(b, stairRing(c), GATE, ROOF + STAIR.rail)),
    // Above the ramps' low ends: the flat deck, the slopes in steps, and what stands on them
    ...FLAT_ROOF.map((r) => box(r, RAMP_LOW, ROOF)),
    ...RAMPS.flatMap(rampSlices).map((s) => box(s.rect, RAMP_LOW, s.y)),
    ...EDGES.map((e) => onFace(e.f, ...e.t, 0, INNER, RAMP_LOW, TOP)),
    ...LOW_WALLS.map((r) => box(r, RAMP_LOW, LOW_WALL)),
  ];
}

function passages(b) {
  const go = (name, from, to, kind) => passage(b, `Downey Way Structure, ${name}`, from, to, 0, kind);
  const { f, t0, t1, column: mid } = ENTRY, p = (t, d) => facePoint(f, t, d);
  const lanes = [['west lane', (t0 + mid - HALF) / 2], ['east lane', (mid + HALF + t1) / 2]];
  return [
    ...lanes.flatMap(([name, t]) => [go(`vehicle entrance, ${name}`, p(t, -1.5), p(t, 3.8), 'open'), go(`vehicle entrance, ${name}, back wall`, p(t, 3.8), p(t, 6.4), 'blocked')]),
    { ...go('vehicle entrance, column', p(mid, -1.2), p(mid, 1.9), 'pier'), c: b.toScene(...p(mid, COLUMN_DEPTH / 2)) },
    ...CORNERS.map((c) => go(`${c.name} stair gate`, cornerPoint(c, 2.5, c.face + 1), cornerPoint(c, 2.5, 1), 'blocked')),
    ...DOORS.map((o) => go(`door at ${o.t.toFixed(1)}`, facePoint(o.f, o.t, -1.3), facePoint(o.f, o.t, 1.3), 'blocked')),
  ];
}

export function buildDowneyStructure({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  longFace(b, NORTH);
  longFace(b, SOUTH);
  for (const o of SHORT) shortFace(b, o);
  for (const o of DOORS) door(b, o);
  vehicleEntrance(b);
  interior(b);
  for (const c of CORNERS) corner(b, c);
  roof(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const outline = scene(OUTLINE), bay = scene(faceRing(NORTH, ENTRY.t0, ENTRY.t1, 0, ENTRY.depth));
  return {
    height: TOP,
    collision: solids(b),
    // The solid ground plan first, so no surveyed tree stands inside it
    roofs: [
      { height: 0.1, ring: scene(GROUND_RING) }, ...CORNERS.map((c) => ({ height: 0.1, ring: scene(notchRing(c)) })),
      { height: ROOF, ring: outline },
      ...RAMPS.flatMap(rampSlices).map((s) => ({ height: s.y, ring: scene(rectangle(...s.rect)) })),
      ...CORNERS.map((c) => ({ height: ROOF, ring: scene(stairRing(c)) })),
      { height: HEAD, ring: bay },
    ],
    ceilings: [{ height: HEAD, ring: bay }],
    paved: [bay],
    passages: passages(b),
    minimap: [outline],
  };
}
