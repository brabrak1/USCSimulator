// McCarthy Way Structure (USC code PSX): a four-level open parking garage.
// Each deck carries two brick bands with an open slot between them, in front of
// a white concrete frame; the roof is a parking deck with two sloping bays; a
// black steel stair stands in each corner notch between tall brick walls.
// Built from USC's footprint and entrance points, LiDAR roof heights, an aerial
// and ten street photographs (see LANDMARKS.md).
// Measured: the outline with its notches, fins and proud brick bays; the roof
// deck (8.55 m), the ramps' low ends (5.75 m), the doors' places.
// Read from photographs, about 0.2-0.3 m: the bands' heights, columns, joints,
// white panels, vehicle openings, signs, climbing plants, the stairs' layout;
// the stair towers' top (11.7 m) comes from perspective.
// Guesses:
//   * everything inside: the 8 m deep open aisle, its beams, inner columns and
//     back wall; the vehicle recesses' 5 m depth;
//   * the bands' thickness (0.3 m), the roof's low walls (0.9 m), the space under
//     the deck at the ramps' low ends, parking stripes, the west light poles;
//   * the northwest stair (as the others), the stairs' exact steps;
//   * the south face's west part, the east ground floor behind the bleachers, the
//     west storefronts, every door's look, the awning's height and depth;
//   * the white panels at E 258.3 and 299.1 (by symmetry); all colors;
//   * the west canopies' sizes, posts and exact places (perspective estimates from
//     two photographs), and that there are three, one per surveyed door.
// The canopies stand for OpenStreetMap's "Mail Stop and Card Services"
// (way/540931883): the photographs show no separate building there. Their small
// white lettering cannot be read and is left out.
// Left out: parked cars, bleachers and stadium fence, the gate beside the
// southwest corner, hedges along the street, pipes. All doors and gates are shut.
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'vivianBrick', PALE = 'offWhite', STONE = 'paleGranite', DECKING = 'gravel', DIM = 'darkStone', IRON = 'black', DARK = 'shadow', RED = 'cardinal', LEAVES = 'hedge';
const LETTERS = '#F2EEE6';

// ---------- plan ----------
// Campus-grid meters: x toward campus north (N), z toward campus east (E)
const SOUTH_X = 91.2, NORTH_X = 168.8, WEST_Z = 234.7, EAST_Z = 327.6;
const NOTCH_S = 96.35, NOTCH_N = 163.6, NOTCH_W = 240.4, NOTCH_E = 321.9; // the corner notches' walls
const THICK = 0.3; // walls and bands
const OUTLINE = [
  [SOUTH_X, NOTCH_W], [SOUTH_X, NOTCH_E], [NOTCH_S, NOTCH_E], [NOTCH_S, EAST_Z], [NOTCH_N, EAST_Z], [NOTCH_N, NOTCH_E],
  [NORTH_X, NOTCH_E], [NORTH_X, NOTCH_W], [NOTCH_N, NOTCH_W], [NOTCH_N, WEST_Z], [NOTCH_S, WEST_Z], [NOTCH_S, NOTCH_W],
];
// The inner sides of the walls
const IN = { s: SOUTH_X + THICK, n: NORTH_X - THICK, w: NOTCH_W + THICK, e: NOTCH_E - THICK, wingS: NOTCH_S + THICK, wingN: NOTCH_N - THICK, wingW: WEST_Z + THICK, wingE: EAST_Z - THICK };
const WINGS = [[IN.wingS, IN.wingN, IN.wingW, IN.w], [IN.wingS, IN.wingN, IN.e, IN.wingE]];

// A face of the garage. Places along it (t) are campus-grid; depths (d) run from
// its outer plane into the building, so what stands proud has a negative depth.
// sides: which way its outer, inner, low-t and high-t sides look.
const NORTH = { axis: 'x', at: NORTH_X, out: 1, sides: { o: 'N', i: 'S', l: 'W', h: 'E' } };
const SOUTH = { axis: 'x', at: SOUTH_X, out: -1, sides: { o: 'S', i: 'N', l: 'W', h: 'E' } };
const EAST = { axis: 'z', at: EAST_Z, out: 1, sides: { o: 'E', i: 'W', l: 'S', h: 'N' } };
const WEST = { axis: 'z', at: WEST_Z, out: -1, sides: { o: 'W', i: 'E', l: 'S', h: 'N' } };

// ---------- heights ----------
const GROUND = -0.02; // walls start 2 cm down
const DECKS = [0, 2.85, 5.7, 8.55], ROOF = DECKS[3], SLAB = 0.3;
const PARAPET = 10.05, TOWER = 11.7;
// Measured from each deck: lower band, open slot, upper band, then open to the next lower band
const LOWER = [-0.5, 0.65], UPPER = [0.85, 1.5], HEAD = DECKS[1] + LOWER[0]; // HEAD: 2.35, clear height at the ground

// ---------- the long faces ----------
const JOINT = 281.25, STEP = 2.547; // the expansion joint; the columns' spacing
const LONG_COLUMNS = Array.from({ length: 32 }, (_, i) => JOINT + (i - 15.5) * STEP);
const LONG_JOINTS = Array.from({ length: 15 }, (_, i) => JOINT + (i - 7) * 2 * STEP);
const WHITE_BAYS = [-9, -7, -5, 5, 7, 9].map((k) => JOINT + k * STEP); // bays closed with white panels
const MISSING = [276.2, 281.25]; // no upper band here on the north face's third level
const COLUMN = 0.225; // half a column's width

const BAY_DEPTH = 5;
const VEHICLES = [ // the vehicle openings, each a recess BAY_DEPTH deep
  { f: NORTH, name: 'northwest', t0: 241.0, t1: 247.9, sign: true },
  { f: NORTH, name: 'northeast', t0: 314.4, t1: 321.5, sign: true },
  { f: SOUTH, name: 'southeast', t0: 314.4, t1: 321.5 },
];

// ---------- the short faces ----------
const SOLID_BAYS = [[106.6, 114.8], [145.2, 153.4]], PROUD = 0.1;
// Open stretches: from, to, panels, and what fills the ground floor on each side
const OPEN_BAYS = [
  { a: 96.35, c: 106.6, n: 2, west: 'shop', east: 'bars' },
  { a: 114.8, c: 145.2, n: 6, west: 'shop', east: 'brick' },
  { a: 153.4, c: 163.6, n: 2, west: 'bars', east: 'brick' },
].map((o) => {
  const step = (o.c - o.a) / o.n;
  return {
    ...o, t0: Math.max(o.a, IN.wingS), t1: Math.min(o.c, IN.wingN),
    columns: Array.from({ length: o.n * 2 }, (_, i) => o.a + (step / 2) * (i + 0.5)),
    joints: Array.from({ length: o.n - 1 }, (_, i) => o.a + step * (i + 1)),
  };
});

// Shut doors (USC entrances 229, 230, 241, 438, 1667, 1669). d: how deep their
// frame's front lies; back: the surface it stands on.
const DOORS = [
  { f: WEST, t: 112.3, d: -PROUD, back: -PROUD }, { f: WEST, t: 121.1, d: 0.15, back: 0.32 }, { f: WEST, t: 127.0, d: 0.15, back: 0.32 },
  { f: EAST, t: 102.4, d: 0.2, back: THICK }, { f: EAST, t: 160.9, d: 0, back: 0 }, { f: SOUTH, t: 253.7, d: 0.2, back: THICK },
];
const DOOR = 0.55; // half a door's width with its frame

// ---------- inside ----------
const AISLE = 8; // how far one can look in
const CORE = { x0: SOUTH_X + AISLE, x1: NORTH_X - AISLE, z0: WEST_Z + AISLE, z1: EAST_Z - AISLE };
const FLOOR = [ // the aisle round the core, in rectangles: x0, x1, z0, z1
  [IN.s, CORE.x0, IN.w, IN.e], [CORE.x1, IN.n, IN.w, IN.e], [CORE.x0, CORE.x1, IN.w, CORE.z0], [CORE.x0, CORE.x1, CORE.z1, IN.e], ...WINGS,
];

// ---------- roof ----------
const RAMP_LOW = 5.75, LOW_WALL = ROOF + 0.9;
// The two sloping bays, either side of the wall at N 131.7: from z `low` up to z `high`
const RAMPS = [{ x0: 131.825, x1: 151, low: 258.5, high: 308 }, { x0: 112.8, x1: 131.575, low: 307.5, high: 258 }];
const rampY = (r, z) => RAMP_LOW + ((ROOF - RAMP_LOW) * (z - r.low)) / (r.high - r.low);
const FLAT_ROOF = [
  [IN.s, 112.8, IN.w, IN.e], [151, IN.n, IN.w, IN.e], [112.8, 151, IN.w, 258], [112.8, 151, 308, IN.e],
  [131.575, 151, 258, 258.5], [112.8, 131.825, 307.5, 308], ...WINGS,
];
const MIDDLE_WALL = [131.575, 131.825, 258, 314];
const LOW_WALLS = [[151, 151.25, 250, 314], [112.55, 112.8, 253, 307.75], [131.825, 151, 258.25, 258.5], [112.8, 131.575, 307.5, 307.75]];
const LIGHT_Z = [249.8, 315.6], LIGHT_X = [112.2, 131.7, 152], PIER_X = [112.2, 152], LIGHT_TOP = 14.6, PIER = 0.3; // PIER: half its width

// ---------- corners ----------
// Measured from the corner where a notch's two walls meet: n away from the end
// wall (sx: its direction along x), e out from the wall behind the stair (sz).
// face: where the long face's plane lies; the fin stands slightly outside it.
const WING = EAST_Z - NOTCH_E;
const CORNERS = [
  { name: 'northeast', x: NOTCH_N, z: NOTCH_E, sx: 1, sz: 1, finIn: 5.35, finOut: 5.65, depth: 2.6, face: NORTH_X - NOTCH_N },
  { name: 'northwest', x: NOTCH_N, z: NOTCH_W, sx: 1, sz: -1, finIn: 5.35, finOut: 5.65, depth: 2.5, face: NORTH_X - NOTCH_N },
  { name: 'southeast', x: NOTCH_S, z: NOTCH_E, sx: -1, sz: 1, finIn: 5.0, finOut: 5.3, depth: 2.6, face: NOTCH_S - SOUTH_X },
  { name: 'southwest', x: NOTCH_S, z: NOTCH_W, sx: -1, sz: -1, finIn: 5.35, finOut: 5.65, depth: 2.6, face: NOTCH_S - SOUTH_X },
];
const COVER = 11.35; // the cover slabs' underside
const LANDING = 1.4, HALF_LANDING = 1.2, RISE = DECKS[1] / 2; // RISE: one flight

// ---------- plants and awning ----------
const PLANT = { half: 1.05, out: 0.3, top: 7.4 };
const IVY = [...[251.1, 261.3, 271.5, 288.7, 298.7, 308.7].map((t) => [NORTH, t]), [WEST, 104]];
const TRELLISES = [256.4, 266.6, 276.0, 299.9, 308.8]; // south face
const IVY_SHAPE = [[GROUND, 0.9, 0.75, 0.2], [0.9, 2.4, 0.95, 0.26], [2.4, 4.6, 1.05, 0.3], [4.6, 6.5, 1.0, 0.27], [6.5, 7.1, 0.9, 0.3], [7.1, 7.4, 0.7, 0.2]]; // y0, y1, half width, depth
const VINE = [[-0.7, 0.25, 3.2, 5.0], [0.2, 0.4, 5.6, 7.3], [0.6, 0.18, 2.0, 3.4], [-0.35, 0.25, 6.5, 7.2]]; // middle, half width, y0, y1
const AWNING = { t0: 114.8, t1: 145.2, out: 1.2, y0: 3.1, front: 3.3, top: 3.5 };
// The black canopies over the west doors: shallow barrel vaults running out from
// the wall. out: their front (E 231.2); post: the posts' middle (E 231.3); d: the wall behind.
const CANOPY = { out: 3.5, y0: 2.6, top: 3.4, strips: 8, post: 3.4, width: 0.08 };
const CANOPIES = [{ t0: 111.0, t1: 113.6, d: -PROUD }, { t0: 119.4, t1: 122.8, d: 0 }, { t0: 125.3, t1: 128.7, d: 0 }];
const POSTS = CANOPIES.flatMap(({ t0, t1 }) => [[t0, t0 + CANOPY.width], [t1 - CANOPY.width, t1]])
  .map(([a, c]) => [a, c, -CANOPY.post - CANOPY.width / 2, -CANOPY.post + CANOPY.width / 2]); // t0, t1, d0, d1 on the west face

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
// The same in a corner. Sides: n (away from the end wall) w (toward it) e (out) b(ack) T B.
function inCorner(b, layer, c, n0, n1, y0, y1, e0, e1, show) {
  const sides = { n: c.sx > 0 ? 'N' : 'S', w: c.sx > 0 ? 'S' : 'N', e: c.sz > 0 ? 'E' : 'W', b: c.sz > 0 ? 'W' : 'E' };
  block(b, layer, c.x + c.sx * n0, c.x + c.sx * n1, y0, y1, c.z + c.sz * e0, c.z + c.sz * e1, [...show].map((k) => sides[k] ?? k).join(''));
}
const cornerPoint = (c, n, e) => [c.x + c.sx * n, c.z + c.sz * e];
const facePoint = (f, t, d) => (f.axis === 'x' ? [f.at - f.out * d, t] : [t, f.at - f.out * d]);
const faceRing = (f, t0, t1, d0, d1) => [facePoint(f, t0, d0), facePoint(f, t1, d0), facePoint(f, t1, d1), facePoint(f, t0, d1)];
// A level rectangle, looking up (1) or down (-1)
const level = (b, layer, [x0, x1, z0, z1], y, up = 1) => b.quad(layer, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, up, 0]);
// What is left of t0..t1 between the given blocks
function gaps(t0, t1, blocks) {
  const out = [];
  let start = t0;
  for (const [a, c] of [...blocks].sort((p, q) => p[0] - q[0])) {
    if (a - start > 0.1) out.push([start, a]);
    start = Math.max(start, c);
  }
  if (t1 - start > 0.1) out.push([start, t1]);
  return out;
}

// ---------- the faces ----------
// The brick bands of the three upper decks, between t0 and t1, with their joints
// and the pairs of pale blocks that carry the upper band beside every column
function bands(b, f, t0, t1, columns, joints) {
  for (const deck of DECKS.slice(1)) {
    const gap = f === NORTH && deck === DECKS[2] ? MISSING : null;
    const inGap = (t) => gap && t > gap[0] - 0.1 && t < gap[1] + 0.1;
    on(b, BRICK, f, t0, t1, deck + LOWER[0], deck + LOWER[1], 0, THICK, 'oiTB');
    for (const [a, c] of gap ? [[t0, gap[0]], [gap[1], t1]] : [[t0, t1]]) on(b, BRICK, f, a, c, deck + UPPER[0], deck + UPPER[1], 0, THICK, gap ? 'oilhTB' : 'oiTB');
    for (const t of columns) {
      if (inGap(t)) continue;
      for (const s of [t - 0.3, t + 0.3]) on(b, STONE, f, s - 0.1, s + 0.1, deck + LOWER[1], deck + UPPER[0], -0.03, THICK, 'oilhB');
    }
    for (const t of joints) {
      const half = t === JOINT ? 0.04 : 0.02;
      panel(b, DARK, f, t - half, t + half, deck + LOWER[0], deck + LOWER[1], -0.012);
      if (!inGap(t)) panel(b, DARK, f, t - half, t + half, deck + UPPER[0], deck + UPPER[1], -0.012);
    }
  }
}

// The white beam behind the lower bands
function edgeBeams(b, f, t0, t1) {
  for (const deck of DECKS.slice(1)) on(b, PALE, f, t0, t1, deck + LOWER[0], deck - SLAB, THICK, 0.7, 'iB');
}

// Columns behind the bands; every second one carries a beam running in to the
// core, with an inner column under it. atGround: which stand on the ground floor.
function columnRow(b, f, columns, atGround) {
  columns.forEach((t, i) => {
    for (let k = 0; k < 3; k++) {
      const y0 = k ? DECKS[k] : GROUND, next = DECKS[k + 1];
      if (k || atGround(t)) on(b, PALE, f, t - COLUMN, t + COLUMN, y0, next + LOWER[0], THICK, 0.75, 'oilh');
      if (i % 2) continue;
      on(b, PALE, f, t - 0.15, t + 0.15, next - SLAB - 0.15, next - SLAB, 0.7, AISLE, 'ilhB');
      on(b, PALE, f, t - COLUMN, t + COLUMN, y0, next - SLAB, 5.3, 5.75, 'oilh');
    }
  });
}

// Upright black bars with two rails, filling t0..t1 on the ground floor
function bars(b, f, t0, t1) {
  const n = Math.max(1, Math.round((t1 - t0) / 0.2)), step = (t1 - t0) / n;
  for (let i = 0; i < n; i++) {
    const t = t0 + step * (i + 0.5);
    panel(b, IRON, f, t - 0.018, t + 0.018, GROUND, HEAD, 0.28);
  }
  for (const y of [0.25, 2.05]) panel(b, IRON, f, t0, t1, y, y + 0.05, 0.265);
}

const doorsOn = (f) => DOORS.filter((o) => o.f === f).map((o) => [o.t - DOOR, o.t + DOOR]);
const vehiclesOn = (f) => VEHICLES.filter((o) => o.f === f).map((o) => [o.t0 - THICK, o.t1 + THICK]);
const within = (t, spans) => spans.some(([a, c]) => t > a && t < c);
const columnSpan = (t) => [t - COLUMN, t + COLUMN];

function longFace(b, f) {
  const open = vehiclesOn(f), standing = LONG_COLUMNS.filter((t) => !within(t, open));
  bands(b, f, IN.w, IN.e, LONG_COLUMNS, LONG_JOINTS);
  edgeBeams(b, f, IN.w, IN.e);
  columnRow(b, f, LONG_COLUMNS, (t) => standing.includes(t));
  for (const t of WHITE_BAYS) { // white panels between two columns, on all three covered levels
    const half = STEP / 2 - COLUMN;
    for (let k = 0; k < 3; k++) on(b, PALE, f, t - half, t + half, k ? DECKS[k] : GROUND, DECKS[k + 1] + LOWER[0], 0.35, 0.5, 'oi');
  }
  for (const [a, c] of gaps(IN.w, IN.e, [...open, ...doorsOn(f), ...standing.map(columnSpan)])) bars(b, f, a, c);
}

// Glass in dark frames between white posts, backed for whoever looks from inside
function storefront(b, f, { t0, t1, columns }) {
  const n = Math.round((t1 - t0) / 1.27), step = (t1 - t0) / n, doors = doorsOn(f);
  panel(b, 'glassLight', f, t0, t1, GROUND, HEAD, 0.32);
  on(b, DIM, f, t0, t1, GROUND, HEAD, 0.33, 0.34, 'i');
  for (let i = 0; i <= n; i++) {
    const t = Math.min(Math.max(t0 + step * i, t0 + 0.035), t1 - 0.035);
    panel(b, 'darkFrame', f, t - 0.035, t + 0.035, GROUND, HEAD, 0.3);
  }
  for (const [y0, y1] of [[GROUND, 0.12], [1.95, 2.02], [HEAD - 0.08, HEAD]]) panel(b, 'darkFrame', f, t0, t1, y0, y1, 0.29);
  for (const t of columns) if (!doors.some(([a, c]) => t + COLUMN > a && t - COLUMN < c)) on(b, PALE, f, t - COLUMN, t + COLUMN, GROUND, HEAD, 0.15, 0.32, 'olh');
}

function shortFace(b, f) {
  edgeBeams(b, f, IN.wingS, IN.wingN);
  for (const bay of OPEN_BAYS) {
    const ground = f === EAST ? bay.east : bay.west;
    bands(b, f, bay.t0, bay.t1, bay.columns, bay.joints);
    columnRow(b, f, bay.columns, () => ground === 'bars');
    if (ground === 'brick') on(b, BRICK, f, bay.t0, bay.t1, GROUND, HEAD, 0, THICK, 'oi');
    if (ground === 'shop') storefront(b, f, bay);
    if (ground === 'bars') {
      const doors = doorsOn(f).filter(([a, c]) => a > bay.t0 && c < bay.t1);
      for (const [a, c] of gaps(bay.t0, bay.t1, [...doors, ...bay.columns.map(columnSpan)])) bars(b, f, a, c);
    }
  }
  for (const [a, c] of SOLID_BAYS) {
    on(b, BRICK, f, a, c, GROUND, PARAPET, -PROUD, THICK, 'oilhT');
    for (const deck of DECKS.slice(1)) panel(b, STONE, f, a, c, deck + 0.72, deck + 0.78, -PROUD - 0.012);
  }
}

function door(b, { f, t, d, back }) {
  on(b, STONE, f, t - DOOR, t + DOOR, GROUND, 2.18, d - 0.04, back, 'oilhT');
  panel(b, 'darkFrame', f, t - DOOR + 0.08, t + DOOR - 0.08, GROUND, 2.1, d - 0.055);
}

// A vehicle opening: white walls and soffit, and at the back a dim wall whose
// darker middle is the drive going on into the garage
function vehicleBay(b, { f, t0, t1, sign }) {
  const lo = Math.max(t0 - THICK, IN.w), hi = Math.min(t1 + THICK, IN.e), under = DECKS[1] - SLAB;
  on(b, PALE, f, lo, t0, GROUND, under, THICK, BAY_DEPTH + 0.15, 'oilh');
  on(b, PALE, f, t1, hi, GROUND, under, THICK, BAY_DEPTH + 0.15, 'oilh');
  on(b, DIM, f, t0, t1, GROUND, under, BAY_DEPTH, BAY_DEPTH + 0.15, 'oi');
  panel(b, DARK, f, t0 + 0.7, t1 - 0.7, GROUND, 2.1, BAY_DEPTH - 0.02);
  on(b, PALE, f, t0, t1, HEAD, HEAD + 0.1, 0.7, BAY_DEPTH, 'B'); // in front of it lie the beam's and the band's undersides
  if (!sign) return;
  on(b, RED, f, t0, t1, HEAD, 2.9, -0.04, 0, 'olhTB');
  const x = f.at + 0.01; // letters stand 5 cm in front of this line; seen from the north, left is east
  b.sign('Exit Only', [x, t0 + 6.0], [x, t0 + 4.5], 2.375, 2.875, LETTERS, true, 'sans');
  b.sign('Entrance', [x, t0 + 2.6], [x, t0 + 1.0], 2.375, 2.875, LETTERS, true, 'sans');
  b.sign('McCarthy Way Structure', [x, t0 + 4.6], [x, t0 + 0.5], 2.92, 3.42, LETTERS, true, 'sans');
}

// ---------- inside ----------
function interior(b) {
  FLOOR.forEach((r) => {
    level(b, 'granite', r, 0.02);
    for (const deck of [DECKS[1], DECKS[2]]) level(b, STONE, r, deck);
    for (const deck of DECKS.slice(1)) level(b, PALE, r, deck - SLAB, -1);
  });
  b.prism(DIM, rectangle(CORE.x0, CORE.x1, CORE.z0, CORE.z1), GROUND, ROOF - SLAB, { cap: false });
}

// ---------- corners ----------
function corner(b, c) {
  const wall = (n0, n1, e0, e1, show) => inCorner(b, BRICK, c, n0, n1, GROUND, TOWER, e0, e1, show);
  wall(-THICK, c.finOut, -THICK, 0, 'ebnwT'); // behind the stair, on to the fin's outer side
  wall(-THICK, 0, 0, WING, 'nweT'); // the end wall
  wall(c.finIn, c.finOut, 0, c.depth, 'nweT'); // the fin
  inCorner(b, STONE, c, 0, c.finIn, COVER, TOWER, 0, c.depth, 'eTB');
  stair(b, c);
  // Iron gates across the open side
  const e = c.depth - 0.05, n = Math.round(c.finIn / 0.14), step = c.finIn / n;
  for (let i = 0; i < n; i++) inCorner(b, IRON, c, step * (i + 0.5) - 0.014, step * (i + 0.5) + 0.014, GROUND, 2.4, e, e, 'e');
  for (const y of [0.12, 1.2, 2.3]) inCorner(b, IRON, c, 0, c.finIn, y, y + 0.05, e + 0.01, e + 0.01, 'e');
  inCorner(b, 'charcoal', c, 0.3, 1.2, ROOF, ROOF + 2.1, -THICK - 0.02, -THICK - 0.02, 'b'); // the top door, from the roof
}

// Two flights per level: from a door's landing down the outer flight to a half
// landing at the fin, and back down the inner one
function stair(b, c) {
  const far = c.finIn - HALF_LANDING, edge = c.depth - 0.1, mid = c.depth / 2;
  for (let k = 1; k < 4; k++) {
    const top = DECKS[k], half = top - RISE;
    inCorner(b, IRON, c, 0, LANDING, top - 0.12, top, 0, edge, 'neTB');
    inCorner(b, IRON, c, far, c.finIn, half - 0.12, half, 0, edge, 'weTB');
    flight(b, c, LANDING, top, far, half, mid + 0.05, edge);
    flight(b, c, far, half, LANDING, DECKS[k - 1], 0.05, mid - 0.05);
    rail(b, c, 0, top, LANDING, top, edge + 0.01);
    rail(b, c, LANDING, top, far, half, edge + 0.01);
    rail(b, c, far, half, c.finIn, half, edge + 0.01);
    rail(b, c, far, half, LANDING, DECKS[k - 1], mid - 0.04);
    // Door and level plate
    inCorner(b, 'steel', c, 0.24, 1.26, top, top + 2.16, 0.012, 0.012, 'e');
    inCorner(b, 'charcoal', c, 0.3, 1.2, top, top + 2.1, 0.024, 0.024, 'e');
    inCorner(b, RED, c, 0.53, 0.97, top + 1.4, top + 1.75, 0.036, 0.036, 'e');
    const ends = [cornerPoint(c, 0.595, 0.01), cornerPoint(c, 0.905, 0.01)].sort((p, q) => (p[0] - q[0]) * c.sz); // left to right as seen from outside
    b.sign(`P${k + 1}`, ends[0], ends[1], top + 1.4, top + 1.75, LETTERS, true, 'sans');
  }
  // The top landing's inner half ends in the open: a rail across it
  for (let i = 0; i <= 6; i++) inCorner(b, IRON, c, LANDING, LANDING, ROOF, ROOF + 1.05, 0.05 + (i * (mid - 0.1)) / 6, 0.08 + (i * (mid - 0.1)) / 6, 'n');
  inCorner(b, IRON, c, LANDING + 0.01, LANDING + 0.01, ROOF + 1.0, ROOF + 1.05, 0.05, mid, 'n');
}

// Open steps between two sloping side plates, from (n0, y0) down to (n1, y1)
function flight(b, c, n0, y0, n1, y1, e0, e1) {
  const risers = 8, rise = (y0 - y1) / risers, going = (n1 - n0) / (risers - 1);
  for (let i = 1; i < risers; i++) inCorner(b, IRON, c, n0 + going * (i - 1), n0 + going * i, y0 - rise * i - 0.04, y0 - rise * i, e0 + 0.02, e1 - 0.02, 'nweTB');
  const p = (n, y, e) => { const [x, z] = cornerPoint(c, n, e); return [x, y, z]; };
  for (const e of [e0, e1]) for (const out of [1, -1]) {
    b.quad(IRON, p(n0, y0, e), p(n1, y1, e), p(n1, Math.max(y1 - 0.28, GROUND), e), p(n0, y0 - 0.28, e), [0, 0, out]);
  }
}

// A bar railing 1.05 m high along a level or sloping edge, looking out
function rail(b, c, n0, y0, n1, y1, e) {
  const p = (n, y) => { const [x, z] = cornerPoint(c, n, e); return [x, y, z]; };
  const at = (n) => y0 + ((y1 - y0) * (n - n0)) / (n1 - n0), out = [0, 0, c.sz];
  const count = Math.round(Math.abs(n1 - n0) / 0.2), step = (n1 - n0) / count;
  for (const h of [0.1, 1.0]) b.quad(IRON, p(n0, y0 + h), p(n1, y1 + h), p(n1, y1 + h + 0.05), p(n0, y0 + h + 0.05), out);
  for (let i = 0; i <= count; i++) {
    const n = n0 + step * i, y = at(n);
    b.quad(IRON, p(n - 0.012, y), p(n + 0.012, y), p(n + 0.012, y + 1.0), p(n - 0.012, y + 1.0), out);
  }
}

// ---------- roof ----------
function ramp(b, r) {
  const { x0, x1, low, high } = r, into = Math.sign(high - low), back = low - into * 4, under = ROOF - SLAB;
  b.quad(DECKING, [x0, RAMP_LOW, low], [x1, RAMP_LOW, low], [x1, ROOF, high], [x0, ROOF, high], [0, 1, 0]);
  for (const [x, out] of [[x0, 1], [x1, -1]]) { // the walls from the deck down to the slope
    b.tri(STONE, [x, RAMP_LOW, low], [x, ROOF, high], [x, ROOF, low], [out, 0, 0]);
    b.quad(DIM, [x, RAMP_LOW, back], [x, RAMP_LOW, low], [x, under, low], [x, under, back], [out, 0, 0]);
  }
  // At the low end: the deck's edge, and the way on beneath it
  const across = (layer, z, y0, y1) => b.quad(layer, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, into]);
  across(STONE, low, under, ROOF);
  across(DARK, back, RAMP_LOW, under);
  const rect = [x0, x1, Math.min(low, back), Math.max(low, back)];
  level(b, DECKING, rect, RAMP_LOW);
  level(b, PALE, rect, under, -1);
}

// Painted lines across the slope of a ramp, or (r null) on the flat deck
function crossLine(b, layer, x0, x1, z, half, lift, r = null) {
  const y = (at) => (r ? rampY(r, at) : ROOF) + lift;
  b.quad(layer, [x0, y(z - half), z - half], [x1, y(z - half), z - half], [x1, y(z + half), z + half], [x0, y(z + half), z + half], [0, 1, 0]);
}

function markings(b) {
  const PAINT = 'castStone', width = 0.05;
  for (const [x0, x1] of [[163.2, 168.2], [151.4, 156.4], [107.4, 112.4], [91.8, 96.8]]) for (let i = 0; i < 22; i++) crossLine(b, PAINT, x0, x1, 253 + 2.7 * i, width, 0.02);
  for (const r of RAMPS) for (const [x0, x1] of [[r.x0 + 0.15, r.x0 + 5.15], [r.x1 - 5.15, r.x1 - 0.15]]) for (let i = 0; i < 17; i++) crossLine(b, PAINT, x0, x1, 262 + 2.7 * i, width, 0.02, r);
  for (const [z0, z1] of [[235.3, 240.1], [322.2, 327.0]]) for (let i = 0; i < 23; i++) level(b, PAINT, [98.95 + 2.7 * i, 99.05 + 2.7 * i, z0, z1], ROOF + 0.02);
  // The expansion joint
  for (const [x0, x1] of [[IN.s, 112.55], [151.25, IN.n]]) crossLine(b, 'granite', x0, x1, 281.4, 0.06, 0.025);
  for (const r of RAMPS) crossLine(b, 'granite', r.x0, r.x1, 281.4, 0.06, 0.025, r);
}

function roof(b) {
  for (const r of FLAT_ROOF) level(b, DECKING, r, ROOF);
  for (const r of RAMPS) ramp(b, r);
  for (const [x0, x1, z0, z1] of [MIDDLE_WALL, ...LOW_WALLS]) block(b, BRICK, x0, x1, ROOF, LOW_WALL, z0, z1);
  markings(b);
  for (const z of LIGHT_Z) {
    const inward = z < JOINT ? 1 : -1;
    for (const x of PIER_X) block(b, BRICK, x - PIER, x + PIER, ROOF, ROOF + 1, z - PIER, z + PIER);
    for (const x of LIGHT_X) {
      block(b, 'steel', x - 0.07, x + 0.07, ROOF, LIGHT_TOP, z - 0.07, z + 0.07);
      block(b, 'steel', x - 0.04, x + 0.04, LIGHT_TOP - 0.12, LIGHT_TOP - 0.03, z + inward * 0.07, z + inward * 1.6, 'NSEWTB');
      block(b, 'darkFrame', x - 0.15, x + 0.15, LIGHT_TOP - 0.2, LIGHT_TOP - 0.1, z + inward * 1.3, z + inward * 1.95, 'NSEWTB');
    }
  }
}

// ---------- plants and awning ----------
function plants(b) {
  for (const [f, t] of IVY) for (const [y0, y1, half, out] of IVY_SHAPE) on(b, LEAVES, f, t - half, t + half, y0, y1, -out, 0, 'oilhTB');
  const { half, out, top } = PLANT;
  for (const t of TRELLISES) {
    for (const [a, c] of [[t - half, t - half + 0.04], [t + half - 0.04, t + half]]) on(b, IRON, SOUTH, a, c, GROUND, top, -out + 0.05, 0, 'olh');
    for (let i = 1; i < 8; i++) { const s = t - half + (2 * half * i) / 8; panel(b, IRON, SOUTH, s - 0.01, s + 0.01, GROUND, top, -out + 0.06); }
    for (let i = 1; i <= 18; i++) { const y = (top * i) / 18; panel(b, IRON, SOUTH, t - half, t + half, y - 0.02, y, -out + 0.055); }
    for (const [mid, w, y0, y1] of VINE) on(b, LEAVES, SOUTH, t + mid - w, t + mid + w, y0, y1, -out, -0.15, 'oilhTB');
  }
}

function awning(b) {
  const { t0, t1, out, y0, front, top } = AWNING, z0 = EAST_Z, z1 = EAST_Z + out;
  b.quad(RED, [t0, top, z0], [t1, top, z0], [t1, front, z1], [t0, front, z1], [0, 1, 0]);
  on(b, RED, EAST, t0, t1, y0, front, -out, 0, 'oB');
  for (const [t, way] of [[t0, -1], [t1, 1]]) b.quad(RED, [t, y0, z0], [t, y0, z1], [t, front, z1], [t, top, z0], [way, 0, 0]);
}

// The vaults with their closed fronts, each seen from outside and from below
function canopies(b) {
  const { out, y0, top, strips } = CANOPY, rise = top - y0, z0 = WEST_Z - out;
  for (const { t0, t1, d } of CANOPIES) {
    const mid = (t0 + t1) / 2, half = (t1 - t0) / 2, z1 = WEST_Z + d;
    const r = (half * half + rise * rise) / (2 * rise), sweep = Math.asin(half / r);
    const arc = Array.from({ length: strips + 1 }, (_, i) => {
      const a = sweep * ((2 * i) / strips - 1);
      return [mid + r * Math.sin(a), top - r + r * Math.cos(a)];
    });
    for (let i = 0; i < strips; i++) {
      const [s0, h0] = arc[i], [s1, h1] = arc[i + 1];
      for (const way of [1, -1]) {
        b.quad(IRON, [s0, h0, z0], [s1, h1, z0], [s1, h1, z1], [s0, h0, z1], [way * (h0 - h1), way * (s1 - s0), 0]);
        b.tri(IRON, [mid, y0, z0], [s0, h0, z0], [s1, h1, z0], [0, 0, -way]);
      }
    }
  }
  for (const [a, c, d0, d1] of POSTS) on(b, IRON, WEST, a, c, GROUND, y0, d0, d1, 'oilhT');
}

// ---------- walking ----------
// The outline on the ground, with the three vehicle recesses cut out of it
const vehicle = (name) => VEHICLES.find((o) => o.name === name);
const cut = ({ f, t0, t1 }, up) => { // the recess's corners, in the order of rising or falling t
  const points = [facePoint(f, t0, 0), facePoint(f, t0, BAY_DEPTH), facePoint(f, t1, BAY_DEPTH), facePoint(f, t1, 0)];
  return up ? points : points.reverse();
};
const GROUND_RING = [
  OUTLINE[0], ...cut(vehicle('southeast'), true), ...OUTLINE.slice(1, 7),
  ...cut(vehicle('northeast'), false), ...cut(vehicle('northwest'), false), ...OUTLINE.slice(7),
];
// A gated stair with its fin and the end of the wall behind it
const stairRing = (c) => [[0, 0], [c.face, 0], [c.face, -THICK], [c.finOut, -THICK], [c.finOut, c.depth], [0, c.depth]].map(([n, e]) => cornerPoint(c, n, e));
const plantRings = () => [...IVY, ...TRELLISES.map((t) => [SOUTH, t])].map(([f, t]) => faceRing(f, t - PLANT.half, t + PLANT.half, -PLANT.out, 0));
const SLICES = 8;
const rampSlices = (r) => Array.from({ length: SLICES }, (_, i) => {
  const z = (k) => r.low + ((r.high - r.low) * k) / SLICES;
  return { x0: r.x0, x1: r.x1, z0: z(i), z1: z(i + 1), y: rampY(r, z(i + 0.5)) };
});

function solids(b) {
  const box = (r, y0, y1) => boxSolid(b, ...r, y0, y1);
  const onFace = (f, t0, t1, d0, d1, y0, y1) => ringSolid(b, faceRing(f, t0, t1, d0, d1), y0, y1);
  const cornerBox = (c, n0, n1, e0, e1) => ringSolid(b, [[n0, e0], [n1, e0], [n1, e1], [n0, e1]].map(([n, e]) => cornerPoint(c, n, e)), RAMP_LOW, TOWER);
  return [
    ringSolid(b, GROUND_RING, -Infinity, RAMP_LOW),
    ...VEHICLES.map((o) => onFace(o.f, o.t0, o.t1, 0, BAY_DEPTH, HEAD, RAMP_LOW)),
    ...CORNERS.map((c) => ringSolid(b, stairRing(c), -Infinity, TOWER)),
    ...plantRings().map((ring) => ringSolid(b, ring, -Infinity, PLANT.top)),
    onFace(EAST, AWNING.t0, AWNING.t1, -AWNING.out, 0, AWNING.y0, AWNING.top),
    ...CANOPIES.map((o) => onFace(WEST, o.t0, o.t1, -CANOPY.out, o.d, CANOPY.y0, CANOPY.top)),
    ...POSTS.map((r) => onFace(WEST, ...r, -Infinity, CANOPY.y0)),
    // Above the ramps' low ends: the flat deck, the slopes in steps, and what stands on them
    ...FLAT_ROOF.map((r) => box(r, RAMP_LOW, ROOF)),
    ...RAMPS.flatMap(rampSlices).map((s) => box([s.x0, s.x1, s.z0, s.z1], RAMP_LOW, s.y)),
    ...[NORTH, SOUTH].map((f) => onFace(f, NOTCH_W, NOTCH_E, 0, THICK, RAMP_LOW, PARAPET)),
    ...[EAST, WEST].map((f) => onFace(f, NOTCH_S, NOTCH_N, 0, THICK, RAMP_LOW, PARAPET)),
    ...CORNERS.flatMap((c) => [cornerBox(c, -THICK, c.face, -THICK, 0), cornerBox(c, -THICK, 0, 0, WING)]),
    box(MIDDLE_WALL, RAMP_LOW, LOW_WALL),
    ...LOW_WALLS.map((r) => box(r, ROOF, LOW_WALL)),
    ...LIGHT_Z.flatMap((z) => [
      ...PIER_X.map((x) => box([x - PIER, x + PIER, z - PIER, z + PIER], ROOF, ROOF + 1)),
      ...LIGHT_X.map((x) => box([x - 0.07, x + 0.07, z - 0.07, z + 0.07], ROOF, LIGHT_TOP)),
    ]),
  ];
}

function passages(b) {
  const go = (name, from, to, kind) => passage(b, `McCarthy Way Structure, ${name}`, from, to, 0, kind);
  return [
    ...VEHICLES.flatMap((o) => {
      const mid = (o.t0 + o.t1) / 2, p = (d) => facePoint(o.f, mid, d);
      return [go(`${o.name} vehicle bay`, p(-1.5), p(3.8), 'open'), go(`${o.name} vehicle bay, back wall`, p(3.8), p(6.4), 'blocked')];
    }),
    ...CORNERS.map((c) => go(`${c.name} stair gate`, cornerPoint(c, 2.5, c.depth + 1), cornerPoint(c, 2.5, 1), 'blocked')),
    ...DOORS.map((o) => go(`door at ${o.t}`, facePoint(o.f, o.t, -1.3), facePoint(o.f, o.t, 1.3), 'blocked')),
  ];
}

export function buildMcCarthyStructure({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  longFace(b, NORTH);
  longFace(b, SOUTH);
  shortFace(b, EAST);
  shortFace(b, WEST);
  for (const o of DOORS) door(b, o);
  for (const o of VEHICLES) vehicleBay(b, o);
  interior(b);
  for (const c of CORNERS) corner(b, c);
  roof(b);
  plants(b);
  awning(b);
  canopies(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const outline = scene(OUTLINE), stairs = CORNERS.map((c) => scene(stairRing(c)));
  const bays = VEHICLES.map((o) => scene(faceRing(o.f, o.t0, o.t1, 0, BAY_DEPTH)));
  const covered = [
    ...bays.map((ring) => ({ height: HEAD, ring })),
    { height: AWNING.y0, ring: scene(faceRing(EAST, AWNING.t0, AWNING.t1, -AWNING.out, 0)) },
    ...CANOPIES.map((o) => ({ height: CANOPY.y0, ring: scene(faceRing(WEST, o.t0, o.t1, -CANOPY.out, o.d)) })),
  ];
  return {
    height: TOWER,
    collision: solids(b),
    // The solid ground plan first, so no surveyed tree stands inside it
    roofs: [
      { height: 0.1, ring: scene(GROUND_RING) }, ...stairs.map((ring) => ({ height: 0.1, ring })),
      { height: ROOF, ring: outline },
      ...RAMPS.flatMap(rampSlices).map((s) => ({ height: s.y, ring: scene(rectangle(s.x0, s.x1, Math.min(s.z0, s.z1), Math.max(s.z0, s.z1))) })),
      ...stairs.map((ring) => ({ height: TOWER, ring })),
      ...covered,
    ],
    ceilings: covered,
    paved: bays,
    passages: passages(b),
    minimap: [outline],
  };
}
