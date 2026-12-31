// Royal Street Parking Structure (USC code PSD): six covered levels and a parking
// roof. Pale concrete bands and columns stand in front of open decks; on the short
// faces a long brick wall stands between two open bays; a dark steel stair stands
// in each corner notch against plain brick; a windowless brick tower rises beside
// the southwest stair. The approach is downey-structure.js's.
// Built from USC's footprint and entrance points, LiDAR roof heights and eight
// street photographs (see LANDMARKS.md). No aerial was found.
// Measured: the outline with its notches (0.1-0.2 m); the columns' places (from the
// footprint's bumps); the roof deck (17.7 m); the tower's top (26.6 m); the ramps'
// low ends (about 15.2 m, 2 m in plan); the doors' places.
// Read from photographs: the bands' heights, the fascia's top (19.2 m, 0.7 m), the
// south ground floor's glass and brick from E 237.9 to 265.3 (1 m), the vehicle
// entrance, the stairs' side of the notch.
// Guesses:
//   * everything inside: the open aisle (8 m deep, 5.4 m on the north, where a ramp
//     comes close), its beams and dark back wall; the vehicle recess's 5 m depth and
//     shutter;
//   * how far bands, columns, brick and ribs stand in front of each other; the
//     ribs' spacing; the base wall's height where the real street drops;
//   * the south ground floor's brick east of E 265.3 and dark glass west of 237.9;
//     the east face's ground floor (as the north's);
//   * the stairs' exact steps and supports, the low gate at the roof;
//   * the roof: the ramps' high ends, the low walls round them, the space under the
//     deck at their low ends, the parking stripes;
//   * the look of every door but the glass one at E 259.0; all colors.
// The tower's use as a lift shaft is recall. Left out: the tenant lettering on that
// glass door, the walled patio in front of it, anything joining the tower to the
// decks, roof lights, parked cars, planting. All doors and gates are shut, the
// gated way between the tower and the southwest stair included.
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'pardeeBrick', PALE = 'plazaPale', STONE = 'paleGranite', GROOVE = 'granite', STEEL = 'timberBrown', IRON = 'black', DARK = 'shadow', DECKING = 'gravel', PAINT = 'castStone', FRAME = 'darkFrame', GLASS = 'glassLight', DARK_GLASS = 'glass';

// ---------- plan ----------
// Campus-grid meters: x toward campus north (N), z toward campus east (E). A main
// block with a narrower wing at its west and east ends.
const SOUTH_X = 285.8, NORTH_X = 345.5, WEST_Z = 188.4, EAST_Z = 282.0;
const NOTCH_W = 193.6, NOTCH_E = 276.8; // the main block's ends
const WING_W = { s: 290.6, n: 340.5 }, WING_E = { s: 290.8, n: 340.5 };
const WING = 5.2; // how far both wings stand out

// The southwest tower, and the way beside it, shut by a gate at each end
const TOWER = [[281.15, 188.4], [284.65, 188.4], [284.65, 188.6], [286.4, 188.6], [286.4, 192.2], [284.65, 192.2], [284.65, 195.2], [281.15, 195.2]];
const TOWER_TOP = 26.6;
const WAY = [[284.65, 192.2], [288.0, 192.2], [288.0, NOTCH_W], [SOUTH_X, NOTCH_W], [SOUTH_X, 193.9], [284.65, 193.9]];

// A face. Places along it (t) are campus-grid; depths (d) run from the outline
// into the building, so what stands proud has a negative depth.
// sides: which way its outer, inner, low-t and high-t sides look.
const face = (axis, at, out) => {
  const [plus, minus, l, h] = axis === 'x' ? ['N', 'S', 'W', 'E'] : ['E', 'W', 'S', 'N'];
  return { axis, at, out, sides: { o: out > 0 ? plus : minus, i: out > 0 ? minus : plus, l, h } };
};
const NORTH = face('x', NORTH_X, 1), SOUTH = face('x', SOUTH_X, -1), EAST = face('z', EAST_Z, 1), WEST = face('z', WEST_Z, -1);
const TOWER_WEST = face('z', 188.6, -1), WAY_WEST = face('z', 192.2, -1), WAY_SOUTH = face('z', 193.9, 1);

// Depths, front to back
const RIBBED = -0.12, BRICK_FACE = 0.05, SMOOTH = 0.12, BASE_FACE = 0.15, INFILL = 0.25, BARS = 0.28, INNER = 0.3, BACK = 0.42; // columns stand at 0
const HALF = 0.275, CORNER_DEPTH = 0.5, COLUMN_DEPTH = 0.7; // a column's half width; how deep it is

// ---------- heights ----------
const GROUND = -0.02; // walls start 2 cm down
const ROOF = 17.7, DECKS = Array.from({ length: 7 }, (_, k) => (ROOF * k) / 6), SLAB = 0.3; // 2.95 m apart
const BAND = [-0.4, 0.8], CHAMFER = 0.1; // from each deck
const HEAD = DECKS[1] + BAND[0]; // 2.55, the clear height at the ground
const SMOOTH_DECKS = [1, 2, 4, 5], RIB_LOW = DECKS[3] + BAND[0], RIB_HIGH = DECKS[3] + BAND[1];
const FASCIA = ROOF - SLAB, TOP = 19.2;
const BASE = 1.0; // the pale wall under the ground floor's bars

// ---------- the long faces ----------
// Brick shows for 0.2-0.3 m between the end columns and the corners
const LONG_COLUMNS = Array.from({ length: 16 }, (_, k) => 194.08 + 5.477 * k);
// The south ground floor, bay by bay from the west
const SOUTH_BAYS = Array.from({ length: 15 }, (_, k) => ([8, 10, 11].includes(k) ? GLASS : k < 8 ? DARK_GLASS : BRICK));
// The vehicle entrance: the north face's easternmost bay
const ENTRY = { f: NORTH, t0: LONG_COLUMNS[14] + HALF, t1: LONG_COLUMNS[15] - HALF, depth: 5 };

// ---------- the short faces ----------
// Open between the first two columns and the last two, brick between. The end
// columns stand flush with the wings' corners, up to 0.13 m from where they measure.
const SHORT = [
  { f: WEST, s: WING_W.s, n: WING_W.n, columns: [WING_W.s + HALF, 302.0, 328.9, WING_W.n - HALF] },
  { f: EAST, s: WING_E.s, n: WING_E.n, columns: [WING_E.s + HALF, 302.3, 329.3, WING_E.n - HALF] },
];

// Shut doors at USC's entrance points 284, 1063, 1042 and 132; the other three are
// gates of the stairs (see CORNERS)
const DOOR = 0.5; // half a door's width with its frame
const DOORS = [{ f: SOUTH, t: 216.9 }, { f: SOUTH, t: 222.6 }, { f: SOUTH, t: 259.0, glass: true }];
const TOWER_DOOR = { f: TOWER_WEST, t: 285.5 };

// ---------- inside ----------
const AISLE = 8, NORTH_AISLE = 5.4; // how far one can look in; the north ramp's pit lies behind the shorter one
const CORE = { x0: SOUTH_X + AISLE, x1: NORTH_X - NORTH_AISLE, z0: WEST_Z + AISLE, z1: EAST_Z - AISLE };
const IN = { s: SOUTH_X + INNER, n: NORTH_X - INNER, w: NOTCH_W + INNER, e: NOTCH_E - INNER };
const WINGS = [[WING_W.s + INNER, WING_W.n - INNER, WEST_Z + INNER, IN.w], [WING_E.s + INNER, WING_E.n - INNER, IN.e, EAST_Z - INNER]];
const FLOOR = [ // the aisle round the core, in rectangles: x0, x1, z0, z1
  [IN.s, CORE.x0, IN.w, IN.e], [CORE.x1, IN.n, IN.w, IN.e], [CORE.x0, CORE.x1, IN.w, CORE.z0], [CORE.x0, CORE.x1, CORE.z1, IN.e], ...WINGS,
];

// ---------- roof ----------
// The two sloping bays: from z `low`, at height RAMP_LOW, up to the deck at z `high`
const RAMP_LOW = 15.2, LOW_WALL = ROOF + 0.9;
const RAMPS = [{ x0: 306, x1: 322, low: 261, high: 218 }, { x0: 323, x1: 340, low: 211, high: 254 }];
const rampY = (r, z) => RAMP_LOW + ((ROOF - RAMP_LOW) * (z - r.low)) / (r.high - r.low);
const FLAT_ROOF = [
  [IN.s, 306, IN.w, IN.e], [322, 323, IN.w, IN.e], [340, IN.n, IN.w, IN.e],
  [306, 322, IN.w, 218], [306, 322, 261, IN.e], [323, 340, IN.w, 211], [323, 340, 254, IN.e], ...WINGS,
];
const LOW_WALLS = [ // between the ramps, across their low ends, and along the deeper half of their outer sides
  [322.4, 322.6, 210.75, 261.25], [306, 322.4, 261, 261.25], [322.6, 340, 210.75, 211],
  [305.75, 306, 239, 261.25], [340, 340.25, 210.75, 232],
];

// ---------- corners ----------
// Measured from the corner where a notch's two brick walls meet: r along the wing's
// end wall, away from the main block (sz); o out from that wall (sx). The stair
// stands against the wing's end wall and fills r 0..run, o 0..depth; outside it the
// notch is open ground. gate: the surveyed entrance's place in the stair's outer edge.
const CORNERS = [
  { name: 'northwest', x: WING_W.n, z: NOTCH_W, sx: 1, sz: -1, face: NORTH_X - WING_W.n, run: 4.7, depth: 2.5, gate: 0.6 },
  { name: 'northeast', x: WING_E.n, z: NOTCH_E, sx: 1, sz: 1, face: NORTH_X - WING_E.n, run: 4.7, depth: 2.8, gate: 0.7 },
  { name: 'southeast', x: WING_E.s, z: NOTCH_E, sx: -1, sz: 1, face: WING_E.s - SOUTH_X, run: 4.7, depth: 2.5, gate: 0.6 },
  { name: 'southwest', x: WING_W.s, z: NOTCH_W, sx: -1, sz: -1, face: WING_W.s - SOUTH_X, run: 4.6, depth: 2.6, gate: null },
];
const STAIR = { landing: 1.4, half: 1.2, rail: 1.05 }, RISE = DECKS[1] / 2; // RISE: one flight
const GATE = 2.4;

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
const cornerRing = (c, r0, r1, o0, o1) => [[r0, o0], [r1, o0], [r1, o1], [r0, o1]].map(([r, o]) => cornerPoint(c, r, o));
const facePoint = (f, t, d) => (f.axis === 'x' ? [f.at - f.out * d, t] : [t, f.at - f.out * d]);
const faceRing = (f, t0, t1, d0, d1) => [facePoint(f, t0, d0), facePoint(f, t1, d0), facePoint(f, t1, d1), facePoint(f, t0, d1)];
// A level rectangle, looking up (1) or down (-1)
const level = (b, layer, [x0, x1, z0, z1], y, up = 1) => b.quad(layer, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, up, 0]);
// What is left of t0..t1 between the given blocks
function gaps(t0, t1, blocks) {
  const out = [];
  let start = t0;
  for (const [a, c] of [...blocks].sort((p, q) => p[0] - q[0])) {
    if (a - start > 0.01) out.push([start, a]);
    start = Math.max(start, c);
  }
  if (t1 - start > 0.01) out.push([start, t1]);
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

// Deck 3's band and the roof's fascia: ribbed panels in front of columns and brick
// alike, with upright grooves and the joints between their lengths. The fascia
// (back = INNER) ends where the notches' brick walls rise to the same height.
function ribbedBand(b, f, t0, t1, y0, y1, back, joints) {
  on(b, STONE, f, t0 - 0.02, t1 + 0.02, y0, y1, RIBBED, back, 'oilhTB');
  const n = Math.round((t1 - t0) / 0.28), step = (t1 - t0) / n;
  for (let i = 0; i < n; i++) panel(b, GROOVE, f, t0 + step * (i + 0.5) - 0.035, t0 + step * (i + 0.5) + 0.035, y0, y1, RIBBED - 0.012);
  for (const t of joints) panel(b, DARK, f, t - 0.02, t + 0.02, y0, y1, RIBBED - 0.024);
}
function ribbedBands(b, f, t0, t1, joints) {
  ribbedBand(b, f, t0, t1, RIB_LOW, RIB_HIGH, BACK, joints);
  ribbedBand(b, f, t0, t1, FASCIA, TOP, INNER, joints);
}

const UPRIGHT = [[GROUND, RIB_LOW], [RIB_HIGH, FASCIA]]; // what the ribbed band passes in front of
// A column with a groove down its front
function column(b, f, t, depth) {
  for (const [y0, y1] of UPRIGHT) {
    on(b, STONE, f, t - HALF, t + HALF, y0, y1, 0, depth, 'oilh');
    panel(b, GROOVE, f, t - 0.04, t + 0.04, y0, y1, -0.012);
  }
  on(b, STONE, f, t - HALF, t + HALF, RIB_LOW, RIB_HIGH, BACK, depth, 'ilh'); // what stands behind the band
}

// Ground floor, between columns: a base wall, then upright bars up to the band
function bars(b, f, t0, t1) {
  const n = Math.max(1, Math.round((t1 - t0) / 0.2)), step = (t1 - t0) / n;
  on(b, PALE, f, t0, t1, GROUND, BASE, BASE_FACE, BACK, 'oiT');
  for (let i = 0; i < n; i++) panel(b, IRON, f, t0 + step * (i + 0.5) - 0.025, t0 + step * (i + 0.5) + 0.025, BASE, HEAD, BARS);
}

// Glass in dark frames
function glazing(b, f, t0, t1, layer) {
  on(b, layer, f, t0, t1, GROUND, HEAD, INFILL + 0.05, BACK, 'oi');
  if (t1 - t0 < 0.3) return panel(b, FRAME, f, t0, t1, GROUND, HEAD, INFILL + 0.03); // a post beside a door
  const n = Math.max(1, Math.round((t1 - t0) / 1.3));
  for (let i = 0; i <= n; i++) {
    const t = Math.min(Math.max(t0 + ((t1 - t0) * i) / n, t0 + 0.035), t1 - 0.035);
    panel(b, FRAME, f, t - 0.035, t + 0.035, GROUND, HEAD, INFILL + 0.03);
  }
  for (const [y0, y1] of [[GROUND, 0.12], [2.1, 2.17], [HEAD - 0.08, HEAD]]) panel(b, FRAME, f, t0, t1, y0, y1, INFILL + 0.02);
}

// A shut door in the south face's glass. Only the glass one's look is known.
function door(b, { f, t, glass }) {
  on(b, glass ? FRAME : STONE, f, t - DOOR, t + DOOR, GROUND, HEAD, 0.2, BACK, 'oilhT');
  panel(b, glass ? GLASS : IRON, f, t - DOOR + 0.08, t + DOOR - 0.08, glass ? 0.12 : GROUND, 2.1, 0.185);
  if (!glass) return;
  panel(b, GLASS, f, t - DOOR + 0.08, t + DOOR - 0.08, 2.18, HEAD - 0.08, 0.185);
  panel(b, 'steel', f, t + 0.26, t + 0.3, 0.8, 1.4, 0.17); // its pull
}

function towerDoor(b, { f, t }) {
  on(b, STONE, f, t - DOOR, t + DOOR, GROUND, 2.2, -0.04, 0, 'olhT');
  panel(b, IRON, f, t - DOOR + 0.08, t + DOOR - 0.08, GROUND, 2.12, -0.055);
}

const doorsOn = (f) => DOORS.filter((o) => o.f === f).map((o) => [o.t - DOOR, o.t + DOOR]);

function longFace(b, f, aisle) {
  LONG_COLUMNS.forEach((t, i) => {
    column(b, f, t, COLUMN_DEPTH);
    if (i === 0 || i === 15) return;
    for (let k = 1; k <= 6; k++) on(b, PALE, f, t - 0.15, t + 0.15, DECKS[k] - SLAB - 0.55, DECKS[k] - SLAB, COLUMN_DEPTH, aisle, 'lhB'); // a beam running in to the core
  });
  const first = LONG_COLUMNS[0], last = LONG_COLUMNS[15];
  for (const [a, c] of [[NOTCH_W, first - HALF], [last + HALF, NOTCH_E]]) for (const [y0, y1] of UPRIGHT) panel(b, BRICK, f, a, c, y0, y1, BRICK_FACE);
  for (const k of SMOOTH_DECKS) smoothBand(b, f, first, last, DECKS[k]);
  ribbedBands(b, f, NOTCH_W, NOTCH_E, LONG_COLUMNS.slice(1, -1));
  for (let k = 0; k < 15; k++) {
    if (f === ENTRY.f && k === 14) continue;
    for (const [a, c] of gaps(LONG_COLUMNS[k] + HALF, LONG_COLUMNS[k + 1] - HALF, doorsOn(f))) {
      if (f === NORTH) bars(b, f, a, c);
      else if (SOUTH_BAYS[k] === BRICK) on(b, BRICK, f, a, c, GROUND, HEAD, INFILL, BACK, 'oi');
      else glazing(b, f, a, c, SOUTH_BAYS[k]);
    }
  }
}

function shortFace(b, { f, s, n, columns }) {
  columns.forEach((t, i) => column(b, f, t, i === 0 || i === 3 ? CORNER_DEPTH : COLUMN_DEPTH));
  ribbedBands(b, f, s, n, [columns[1], columns[2]]);
  for (const i of [0, 2]) { // the open bays
    for (const k of SMOOTH_DECKS) smoothBand(b, f, columns[i], columns[i + 1], DECKS[k]);
    bars(b, f, columns[i] + HALF, columns[i + 1] - HALF);
  }
  for (const [y0, y1] of UPRIGHT) on(b, BRICK, f, columns[1], columns[2], y0, y1, BRICK_FACE, BRICK_FACE + 0.3, 'oi');
}

// The vehicle entrance: pale side walls behind the columns and a shut shutter at
// the back. Its ceiling is the first deck's underside, with the band in front.
function vehicleEntrance(b) {
  const { f, t0, t1, depth } = ENTRY, under = DECKS[1] - SLAB, back = depth + 0.15;
  on(b, PALE, f, t0 - 2 * HALF, t0, GROUND, under, COLUMN_DEPTH, back, 'lhi');
  on(b, PALE, f, t1, IN.e, GROUND, under, COLUMN_DEPTH, back, 'li');
  on(b, PALE, f, t0, t1, GROUND, under, depth, back, 'oi');
  panel(b, FRAME, f, t0 + 0.5, t1 - 0.5, GROUND, 2.4, depth - 0.02);
  for (let i = 1; i < 8; i++) panel(b, IRON, f, t0 + 0.5, t1 - 0.5, 0.3 * i - 0.015, 0.3 * i + 0.015, depth - 0.035);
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

// ---------- tower ----------
function tower(b) {
  b.prism(BRICK, TOWER, GROUND, TOWER_TOP, { capLayer: DECKING });
  towerDoor(b, TOWER_DOOR);
  fence(b, WAY_WEST, 286.4, 288.0);
  fence(b, WAY_SOUTH, 284.65, SOUTH_X + BRICK_FACE); // as far as the south face's brick
}

// Shut iron gates right across a gap, seen from both sides
function fence(b, f, t0, t1) {
  const n = Math.round((t1 - t0) / 0.14), step = (t1 - t0) / n;
  for (let i = 0; i < n; i++) on(b, IRON, f, t0 + step * (i + 0.5) - 0.016, t0 + step * (i + 0.5) + 0.016, GROUND, GATE, 0.02, 0.02, 'oi');
  for (const y of [0.12, 1.2, 2.25]) on(b, IRON, f, t0, t1, y, y + 0.05, 0.01, 0.03, 'oiTB');
}

// ---------- corners ----------
function corner(b, c) {
  // The two brick walls, each as high as the fascia. The wing's ends at its concrete
  // corner column and, above that, at the back of its fascia; the main block's meets
  // the strip of brick beside the end column.
  inCorner(b, BRICK, c, -INNER, WING - CORNER_DEPTH, GROUND, FASCIA, -INNER, 0, 'ob');
  inCorner(b, BRICK, c, -INNER, WING - INNER, FASCIA, TOP, -INNER, 0, 'obnT');
  inCorner(b, BRICK, c, -INNER, 0, GROUND, FASCIA, -INNER, c.face - BRICK_FACE, 'fn');
  inCorner(b, BRICK, c, -INNER, 0, FASCIA, TOP, 0, c.face - INNER, 'fnT');
  stair(b, c);
  // Iron gates along the stair's two open sides
  const o = c.depth - 0.02, r = c.run - 0.02;
  const along = Math.round(r / 0.14), across = Math.round(o / 0.14);
  for (let i = 0; i < along; i++) { const m = (r * (i + 0.5)) / along; inCorner(b, IRON, c, m - 0.016, m + 0.016, GROUND, GATE, o, o, 'ob'); }
  for (let i = 0; i < across; i++) { const m = (o * (i + 0.5)) / across; inCorner(b, IRON, c, r, r, GROUND, GATE, m - 0.016, m + 0.016, 'fn'); }
  for (const y of [0.12, 1.2, 2.25]) {
    inCorner(b, IRON, c, 0, r, y, y + 0.05, o + 0.01, o + 0.01, 'ob');
    inCorner(b, IRON, c, r + 0.01, r + 0.01, y, y + 0.05, 0, o, 'fn');
  }
  if (c.gate === null) return;
  // The leaf at the surveyed entrance: a heavier frame in the row of bars
  const g0 = c.gate - DOOR, g1 = c.gate + DOOR, at = o + 0.018;
  for (const m of [g0, g1 - 0.06]) inCorner(b, IRON, c, m, m + 0.06, GROUND, GATE, at, at, 'ob');
  for (const [y0, y1] of [[GROUND, 0.3], [1.0, 1.14], [2.2, GATE]]) inCorner(b, IRON, c, g0, g1, y0, y1, at, at, 'ob');
}

// Two flights per level: from a door's landing down the outer flight to a half
// landing, and back down the inner one
function stair(b, c) {
  const { landing, half: end } = STAIR, run = c.run - 0.06, edge = c.depth - 0.12, far = run - end, mid = edge / 2; // clear of the gates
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

// A dark door. At the roof the wall is only 1.5 m high, so a low gate stands there,
// seen from the roof too.
function stairDoor(b, c, k) {
  const y = DECKS[k], gate = k === 6, height = gate ? 1.42 : 2.1;
  if (!gate) inCorner(b, GROOVE, c, 0.24, 1.26, y, y + height + 0.06, 0.012, 0.012, 'o');
  inCorner(b, IRON, c, 0.3, 1.2, y, y + height, 0.024, 0.024, 'o');
  if (gate) inCorner(b, IRON, c, 0.3, 1.2, y, y + height, -INNER - 0.02, -INNER - 0.02, 'b');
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

// A level railing across the end of a landing
function crossRail(b, c, r, y, o0, o1) {
  const count = Math.round((o1 - o0) / 0.2);
  for (const h of [0.1, STAIR.rail - 0.05]) inCorner(b, STEEL, c, r, r, y + h, y + h + 0.05, o0, o1, 'fn');
  for (let i = 0; i <= count; i++) { const o = o0 + ((o1 - o0) * i) / count; inCorner(b, STEEL, c, r, r, y, y + STAIR.rail - 0.05, o - 0.012, o + 0.012, 'fn'); }
}

// ---------- roof ----------
function ramp(b, r) {
  const { x0, x1, low, high } = r, into = Math.sign(high - low), back = low - into * 4;
  b.quad(DECKING, [x0, RAMP_LOW, low], [x1, RAMP_LOW, low], [x1, ROOF, high], [x0, ROOF, high], [0, 1, 0]);
  for (const [x, out] of [[x0, 1], [x1, -1]]) { // the walls from the deck down to the slope
    b.tri(PALE, [x, RAMP_LOW, low], [x, ROOF, high], [x, ROOF, low], [out, 0, 0]);
    b.quad(GROOVE, [x, RAMP_LOW, back], [x, RAMP_LOW, low], [x, FASCIA, low], [x, FASCIA, back], [out, 0, 0]);
  }
  // At the low end: the deck's edge, and the way on beneath it
  const across = (layer, z, y0, y1) => b.quad(layer, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, into]);
  across(PALE, low, FASCIA, ROOF);
  across(DARK, back, RAMP_LOW, FASCIA);
  const rect = [x0, x1, Math.min(low, back), Math.max(low, back)];
  level(b, DECKING, rect, RAMP_LOW);
  level(b, PALE, rect, FASCIA, -1);
}

function markings(b) {
  const half = 0.05, lift = 0.02;
  const line = (x0, x1, z, r = null) => { // across the slope of a ramp, or (r null) on the flat deck
    const y = (at) => (r ? rampY(r, at) : ROOF) + lift;
    b.quad(PAINT, [x0, y(z - half), z - half], [x1, y(z - half), z - half], [x1, y(z + half), z + half], [x0, y(z + half), z + half], [0, 1, 0]);
  };
  // The strip north of the ramps is only 5 m wide: a lane, without stalls
  for (const [x0, x1] of [[286.2, 291.2], [300.5, 305.5]]) for (let i = 0; i < 27; i++) line(x0, x1, 199 + 2.7 * i);
  for (const r of RAMPS) for (const [x0, x1] of [[r.x0 + 0.15, r.x0 + 5.15], [r.x1 - 5.15, r.x1 - 0.15]]) for (let i = 0; i < 15; i++) line(x0, x1, Math.min(r.low, r.high) + 2.6 + 2.7 * i, r);
  for (const [z0, z1] of [[188.9, 193.7], [276.7, 281.5]]) for (let i = 0; i < 17; i++) level(b, PAINT, [293 + 2.7 * i - half, 293 + 2.7 * i + half, z0, z1], ROOF + lift);
}

function roof(b) {
  for (const r of FLAT_ROOF) level(b, DECKING, r, ROOF);
  for (const r of RAMPS) ramp(b, r);
  for (const [x0, x1, z0, z1] of LOW_WALLS) block(b, PALE, x0, x1, ROOF, LOW_WALL, z0, z1);
  markings(b);
}

// ---------- walking ----------
// The block without its stairs and tower, from its northwest corner by the east;
// `recess` are the vehicle recess's corners, on the way along the north face
const blockRing = (recess = []) => [
  [NORTH_X, NOTCH_W], ...recess, [NORTH_X, NOTCH_E], [WING_E.n, NOTCH_E], [WING_E.n, EAST_Z], [WING_E.s, EAST_Z], [WING_E.s, NOTCH_E],
  [SOUTH_X, NOTCH_E], [SOUTH_X, NOTCH_W], [WING_W.s, NOTCH_W], [WING_W.s, WEST_Z], [WING_W.n, WEST_Z], [WING_W.n, NOTCH_W],
];
const OUTLINE = blockRing();
const GROUND_RING = blockRing([[ENTRY.t0, 0], [ENTRY.t0, ENTRY.depth], [ENTRY.t1, ENTRY.depth], [ENTRY.t1, 0]].map(([t, d]) => facePoint(NORTH, t, d)));
// Shut at the stair's own edges: the strip of the notch outside them stays open
const stairRing = (c) => cornerRing(c, 0, c.run, 0, c.depth);
const SLICES = 8;
const rampSlices = (r) => Array.from({ length: SLICES }, (_, i) => {
  const z = (k) => r.low + ((r.high - r.low) * k) / SLICES;
  return { rect: [r.x0, r.x1, Math.min(z(i), z(i + 1)), Math.max(z(i), z(i + 1))], y: rampY(r, z(i + 0.5)) };
});

function solids(b) {
  const box = (r, y0, y1) => boxSolid(b, ...r, y0, y1);
  const onFace = (f, t0, t1, d0, d1, y0, y1) => ringSolid(b, faceRing(f, t0, t1, d0, d1), y0, y1);
  return [
    ringSolid(b, GROUND_RING, -Infinity, RAMP_LOW),
    onFace(ENTRY.f, ENTRY.t0, ENTRY.t1, 0, ENTRY.depth, HEAD, RAMP_LOW),
    ...CORNERS.map((c) => ringSolid(b, stairRing(c), -Infinity, ROOF + STAIR.rail)),
    ringSolid(b, TOWER, -Infinity, TOWER_TOP),
    ringSolid(b, WAY, -Infinity, GATE),
    // Above the ramps' low ends: the flat deck, the slopes in steps, and what stands on them
    ...FLAT_ROOF.map((r) => box(r, RAMP_LOW, ROOF)),
    ...RAMPS.flatMap(rampSlices).map((s) => box(s.rect, RAMP_LOW, s.y)),
    ...[NORTH, SOUTH].map((f) => onFace(f, NOTCH_W, NOTCH_E, 0, INNER, RAMP_LOW, TOP)),
    ...SHORT.map((o) => onFace(o.f, o.s, o.n, 0, INNER, RAMP_LOW, TOP)),
    ...CORNERS.flatMap((c) => [cornerRing(c, -INNER, WING - INNER, -INNER, 0), cornerRing(c, -INNER, 0, 0, c.face - INNER)]).map((ring) => ringSolid(b, ring, RAMP_LOW, TOP)),
    ...LOW_WALLS.map((r) => box(r, RAMP_LOW, LOW_WALL)),
  ];
}

function passages(b) {
  const go = (name, from, to, kind) => passage(b, `Royal Street Structure, ${name}`, from, to, 0, kind);
  const { f, t0, t1 } = ENTRY, lane = (d) => facePoint(f, (t0 + t1) / 2, d);
  return [
    go('vehicle entrance', lane(-1.5), lane(3.8), 'open'), go('vehicle entrance, back wall', lane(3.8), lane(6.4), 'blocked'),
    ...CORNERS.map((c) => go(`${c.name} stair gate`, cornerPoint(c, c.gate ?? 3, c.depth + 0.8), cornerPoint(c, c.gate ?? 3, c.depth - 1.2), 'blocked')),
    ...[...DOORS, TOWER_DOOR].map((o) => go(`door at ${o.t.toFixed(1)}`, facePoint(o.f, o.t, -1.3), facePoint(o.f, o.t, 1.3), 'blocked')),
    go('way beside the tower, west gate', facePoint(WAY_WEST, 287.2, -1.2), facePoint(WAY_WEST, 287.2, 0.8), 'blocked'),
    go('way beside the tower, south gate', facePoint(WAY_SOUTH, 285.22, -2), facePoint(WAY_SOUTH, 285.22, 0.8), 'blocked'),
  ];
}

export function buildRoyalStructure({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  longFace(b, NORTH, NORTH_AISLE);
  longFace(b, SOUTH, AISLE);
  for (const o of SHORT) shortFace(b, o);
  for (const o of DOORS) door(b, o);
  vehicleEntrance(b);
  interior(b);
  for (const c of CORNERS) corner(b, c);
  tower(b);
  roof(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const outline = scene(OUTLINE), towerRing = scene(TOWER), way = scene(WAY), stairs = CORNERS.map((c) => scene(stairRing(c)));
  const bay = scene(faceRing(ENTRY.f, ENTRY.t0, ENTRY.t1, 0, ENTRY.depth));
  return {
    height: TOWER_TOP,
    collision: solids(b),
    // The solid ground plan first, so no surveyed tree stands inside it
    roofs: [
      ...[scene(GROUND_RING), ...stairs, towerRing, way].map((ring) => ({ height: 0.1, ring })),
      { height: ROOF, ring: outline },
      ...RAMPS.flatMap(rampSlices).map((s) => ({ height: s.y, ring: scene(rectangle(...s.rect)) })),
      ...stairs.map((ring) => ({ height: ROOF, ring })),
      { height: TOWER_TOP, ring: towerRing },
      { height: HEAD, ring: bay },
    ],
    ceilings: [{ height: HEAD, ring: bay }],
    paved: [bay],
    passages: passages(b),
    minimap: [outline, ...stairs, towerRing, way],
  };
}
