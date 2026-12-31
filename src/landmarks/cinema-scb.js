// School of Cinematic Arts, Building B (USC code SCB, 930 West 34th Street): a
// two-storey west wing with a bay and a small porch at its end, two towers back
// to back, and a three-storey east block whose south side stands over an arcade
// with an open loggia on top. Replaces cinema.js's shared builder for this
// building only. The method and some helpers follow cinema-scx.js and
// redstone-stages.js.
// Measured: the plan with its arcade piers and porches (USC's footprint), the
// doors' places (USC entrances 531, 2375, 2374, 532, 32, 33, 935, 279), and the
// roofs' slopes and levels (LiDAR: crests 17.2 m, the south tower's peak 18.6 m).
// Read from five photographs (reference/building-photos/usc-SCB), about 0.3 m:
// every band, opening, panel and eave.
// Guesses:
//   * the west porch above its plan (arch, ceiling, walls, tiled roof), and the
//     middle window over it;
//   * the loggia's two eastern bays and its plain back wall; the arcade's second
//     small window; the north tower's western blank square (behind a tree);
//   * the well in the roof: plain walls, a gravel floor, its corner notched so
//     that it stays inside the crest;
//   * the depth of every recess, plain backs in the tower's upper openings, and
//     all colors (cinema.js's, by eye).
// Simplified: the arcade's groin vaults are a flat ceiling, carvings are plain
// raised panels, and the north door is at street level (it really stands up about
// four steps, with a ramp). Left out: the street number, potted palms, benches,
// hedges, lamp posts and the gate toward SCA. Every door is shut.
import { Builder, rectangle, circle } from './kit.js';
import { wall, openingOutline } from './kit-walls.js';
import { boxSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const PLASTER = 'stucco', STONE = 'stuccoStone', PALE = 'stuccoPale', RED = 'redStone', TIMBER = 'timberBrown';
const GLASS = 'glassLight', METAL = 'darkFrame', IRON = 'black';

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const WING = { x0: 238.3, x1: 256.9, z0: -323.68, z1: -310.12 };
const BAY = { x0: 241.3, x1: 253.78, z0: -326.71 };
const SOUTH = { x0: 234.95, x1: 245.4, z0: -310.12, z1: -300.42 }; // the south tower
const NORTH = { x0: 245.4, x1: 257.9, z0: -310.17, z1: -300.67 }; // the north tower
const EAST = { x0: 238.3, x1: 256.9, z1: -276.32 };
const ARCADE = { x0: 235.27, x1: 238.3, z0: SOUTH.z1, z1: -279.23, thick: 0.54, ceiling: 4.45, spring: 2.85 };
const PIERS = [-297.77, -294.73, -291.68, -288.65, -285.6, -282.56, -279.51]; // their middles; 0.54 m square
const PORCH = { x: 235.4, z0: -309.62, z1: -300.92, ceiling: 4.6 }; // the open ground floor of the south tower, inside its walls
const PORTAL = { x: 234.58, z0: -307.6, z1: -303.15, a: -305.38, w: 2.4, top: 5 };
const SIDE_ARCH = { a: 237.055, w: 2.35 };
const RECESS = { a: -305.43, w: 2.56, spring: 3.5, top: 4.78 }; // the north door's
const WEST_PORCH = { x0: 245.28, x1: 249.8, z0: -328.42, z1: BAY.z0, front: 0.55, side: 0.36, a: 247.54, w: 2.36, ceiling: 4.2, top: 4.9 };
const LOGGIA = { z0: -299.9, z1: -279.8, floor: 10.1, sill: 10.35, ceiling: 12.8, thick: 0.4 };
const WELL = [[241, -299.6], [241, -284.95], [244, -284.95], [244, -282], [251.2, -282], [251.2, -299.6]], WELL_FLOOR = 14.7;

const OUTLINE = [ // upper floors and all
  [238.3, -323.68], [241.3, -323.68], [241.3, -326.71], [253.78, -326.71], [253.78, -323.68], [256.9, -323.68], [256.9, -310.17], [257.9, -310.17],
  [257.9, -300.67], [256.9, -300.67], [256.9, -276.32], [238.3, -276.32], [238.3, -279.23], [235.27, -279.23], [235.27, -300.42], [234.95, -300.42], [234.95, -310.12], [238.3, -310.12],
];
const GROUND = [ // closed at street level: without the arcade, the porches and the north door's recess
  [238.3, -323.68], [241.3, -323.68], [241.3, -326.71], [253.78, -326.71], [253.78, -323.68], [256.9, -323.68], [256.9, -310.17], [257.9, -310.17],
  [257.9, -306.71], [256.9, -306.71], [256.9, -304.15], [257.9, -304.15], [257.9, -300.67], [256.9, -300.67], [256.9, -276.32], [238.3, -276.32],
];

// ---------- heights ----------
const FOOT = -0.12, SUNK = -0.1; // walls, and openings one can see through or walk through, start below the ground
// Roofs. top: the walls' top and the level soffit; wall: the tiles over the wall line; k: their slope; over: the eaves
const WING_ROOF = { top: 8.75, wall: 9.5, k: 0.41, over: 1.2 };
const SOUTH_ROOF = { top: 15.55, wall: 16.3, k: 0.4766, over: 1.2 };
const NORTH_ROOF = { top: 14.75, wall: 15.5, k: 0.4766, over: 1.2 };
const EAST_ROOF = { top: 14.25, wall: 15.0, k: 0.4766, over: 1.2 };
const PORCH_ROOF = { top: WEST_PORCH.top, wall: 5.2, k: 0.407, over: 0.5 }; // 5.9 m where it meets the bay
const CREST = 17.2, WING_RIDGE = 13.3, BAY_RIDGE = 12.05, PEAK = 18.6;
const RAFTER = { spacing: 0.85, width: 0.14, height: 0.16 };

// Bands: [bottom, top, how far they stand out]
const BASE = [FOOT, 0.95, 0.05], ASHLAR = [0.95, 2.9, 0.02], LOWER = [2.9, 3.05, 0.05];
const MIDDLE = [5.0, 5.2, 0.05], UPPER = [9.9, 10.1, 0.05];
const SOUTH_BAND = [5.2, 5.45, 0.06], NORTH_BAND = [5.9, 6.1, 0.06], SOUTH_MOULDING = [14.9, 15.05, 0.05], WING_MOULDING = [8.4, 8.5, 0.04];

// ---------- faces ----------
// A wall's own measurements: `a` along it (the plan coordinate that changes), `o`
// out of it. dir: which way it runs with the outside on its right; skip: the side
// of a box standing on it that nobody sees.
const east = (z) => ({ at: (a, o = 0) => [a, z + o], out: [0, 0, 1], axis: [1, 0, 0], dir: 1, skip: 'back' });
const west = (z) => ({ at: (a, o = 0) => [a, z - o], out: [0, 0, -1], axis: [1, 0, 0], dir: -1, skip: 'front' });
const north = (x) => ({ at: (a, o = 0) => [x + o, a], out: [1, 0, 0], axis: [0, 0, 1], dir: -1, skip: 'left' });
const south = (x) => ({ at: (a, o = 0) => [x - o, a], out: [-1, 0, 0], axis: [0, 0, 1], dir: 1, skip: 'right' });

const point = (f, a, y, o = 0) => { const [x, z] = f.at(a, o); return [x, y, z]; };

function rect(b, layer, f, a0, a1, y0, y1, o = 0) {
  b.quad(layer, point(f, a0, y0, o), point(f, a1, y0, o), point(f, a1, y1, o), point(f, a0, y1, o), f.out);
}

// A box standing on a face, from `o0` to `o1` out of it
function block(b, layer, f, a0, a1, y0, y1, o1, o0 = 0) {
  const [xa, za] = f.at(a0, o0), [xb, zb] = f.at(a1, o1);
  b.box(layer, Math.min(xa, xb), Math.max(xa, xb), y0, y1, Math.min(za, zb), Math.max(za, zb), { skip: f.skip, bottom: true });
}

// A flat convex shape on a face. points: [[a, y], ...]
function shape(b, layer, f, points, o) {
  const p = points.map(([a, y]) => point(f, a, y, o));
  for (let i = 1; i < p.length - 1; i++) b.tri(layer, p[0], p[i], p[i + 1], f.out);
}

// A straight strip between two points of a face
function strip(b, layer, f, [a0, y0], [a1, y1], width, o) {
  const long = Math.hypot(a1 - a0, y1 - y0), da = (-(y1 - y0) / long) * (width / 2), dy = ((a1 - a0) / long) * (width / 2);
  shape(b, layer, f, [[a0 - da, y0 - dy], [a1 - da, y1 - dy], [a1 + da, y1 + dy], [a0 + da, y0 + dy]], o);
}

// What is left of a convex shape where na a + ny y <= limit
function cutBy(points, na, ny, limit) {
  const out = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], s = na * p[0] + ny * p[1] - limit, t = na * q[0] + ny * q[1] - limit;
    if (s <= 0) out.push(p);
    if (s * t < 0) out.push([p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]);
  });
  return out;
}

// Thin diagonal lines both ways over a convex shape, cut off at its edges
function lattice(b, layer, f, points, { pitch, width, out }) {
  const n = Math.SQRT1_2, step = pitch * n;
  const mid = [0, 1].map((k) => (Math.min(...points.map((p) => p[k])) + Math.max(...points.map((p) => p[k]))) / 2);
  for (const ny of [n, -n]) {
    const zero = n * mid[0] + ny * mid[1], across = points.map((p) => n * p[0] + ny * p[1] - zero);
    for (let k = Math.ceil(Math.min(...across) / step); k * step <= Math.max(...across); k++) {
      const c = zero + k * step;
      shape(b, layer, f, cutBy(cutBy(points, n, ny, c + width / 2), -n, -ny, width / 2 - c), out + (ny > 0 ? 0 : 0.003));
    }
  }
}

// ---------- openings ----------
// { a: middle on the plan, y, w, h, arch, depth, fill, reveal, frame, sill, ring, dress }.
// frame: width of the stone surround; sill: it runs along the bottom too; ring:
// it follows the arch only, from the springing up; dress: what is drawn in the
// opening, once it is cut.
const outlineOf = (o, more) => openingOutline({ ...o, at: o.a, ...more });
const springOf = (o) => (o.arch ? o.y + o.h - o.w / 2 : o.y + o.h);
const toGround = (a, w, top, more) => ({ a, y: SUNK, w, h: top - SUNK, ...more }); // an opening that stands on the ground

// The stone surround, 6 cm proud, with its outer and inner edges
function surround(b, f, o) {
  const out = 0.06, sill = o.sill ? o.frame : 0;
  const inner = outlineOf(o), outer = outlineOf(o, { y: o.y - sill, w: o.w + o.frame * 2, h: o.h + o.frame + sill });
  for (let i = 0; i < inner.length; i++) {
    if (i === 0 && !o.sill) continue; // open at the foot
    if (o.ring && (i < 2 || i === inner.length - 1)) continue; // no legs
    const j = (i + 1) % inner.length;
    b.quad(STONE, point(f, ...outer[i], out), point(f, ...outer[j], out), point(f, ...inner[j], out), point(f, ...inner[i], out), f.out);
    for (const [line, way] of [[outer, 1], [inner, -1]]) {
      const da = line[j][0] - line[i][0], dy = line[j][1] - line[i][1];
      b.quad(STONE, point(f, ...line[i]), point(f, ...line[j]), point(f, ...line[j], out), point(f, ...line[i], out), [f.axis[0] * dy * way, -da * way, f.axis[2] * dy * way]);
    }
  }
}

// Stone blocks under the two feet of an arch's surround
function imposts(b, f, o, left = o.frame + 0.04, right = left) {
  const y = springOf(o), l = o.a - o.w / 2, r = o.a + o.w / 2;
  block(b, STONE, f, l - left, l, y - 0.2, y, 0.09);
  block(b, STONE, f, r, r + right, y - 0.2, y, 0.09);
}

// Dark frame and bars over glass. top: where the bars stop, if below the head
function panes(b, f, o, across, up, { t = 0.045, top = o.y + o.h } = {}) {
  const foot = Math.max(o.y, 0), full = o.y + o.h, r = o.w / 2, spring = springOf(o), out = 0.015 - o.depth;
  const outer = outlineOf(o, { y: foot, h: full - foot }), inner = outlineOf(o, { y: foot + t, w: o.w - t * 2, h: full - foot - t * 2 });
  outer.forEach((p, i) => {
    const j = (i + 1) % outer.length;
    b.quad(METAL, point(f, ...p, out), point(f, ...outer[j], out), point(f, ...inner[j], out), point(f, ...inner[i], out), f.out);
  });
  const curve = (d) => Math.sqrt(Math.max(0, r * r - d * d));
  for (let i = 1; i < across; i++) {
    const s = -r + (o.w * i) / across;
    rect(b, METAL, f, o.a + s - t / 2, o.a + s + t / 2, foot, Math.min(top, o.arch ? spring + curve(Math.abs(s) + t / 2) : full), out + 0.004);
  }
  for (let i = 1; i <= up; i++) {
    const y = foot + ((top - foot) * i) / up;
    if (y > full - 0.05) continue;
    const half = y > spring ? curve(y - spring) : r;
    rect(b, METAL, f, o.a - half, o.a + half, y - t / 2, y + t / 2, out + 0.008);
  }
}
const grid = (across, up) => (b, f, o) => panes(b, f, o, across, up);

// A pair of glazed doors: bars, and thicker stiles where they meet
const pair = (up) => (b, f, o) => {
  panes(b, f, o, 4, up, { t: 0.06, top: springOf(o) });
  rect(b, METAL, f, o.a - 0.075, o.a + 0.075, 0, springOf(o), 0.03 - o.depth);
};

// The same under an iron fan filling a round head
const fanned = (up) => (b, f, o) => {
  pair(up)(b, f, o);
  const r = o.w / 2, y = springOf(o), out = 0.035 - o.depth;
  const at = (angle, radius) => [o.a + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  for (let k = 1; k < 10; k++) strip(b, IRON, f, at((k / 10) * Math.PI, r * 0.3), at((k / 10) * Math.PI, r * 0.96), 0.03, out);
  for (const q of [0.3, 0.64]) for (let k = 0; k < 10; k++) strip(b, IRON, f, at((k / 10) * Math.PI, r * q), at(((k + 1) / 10) * Math.PI, r * q), 0.03, out + 0.004);
};

const sillOf = (b, f, o) => block(b, STONE, f, o.a - o.w / 2 - 0.12, o.a + o.w / 2 + 0.12, o.y - 0.16, o.y, 0.1);

// A flush door: thin dark joints round the leaf, and a handle
function leaf(b, f, { a, depth }, w = 1, top = 2.4) {
  const l = a - w / 2, r = a + w / 2, t = 0.018, out = 0.01 - depth;
  rect(b, 'darkStone', f, l, l + t, 0, top - t, out);
  rect(b, 'darkStone', f, r - t, r, 0, top - t, out);
  rect(b, 'darkStone', f, l, r, top - t, top, out);
  rect(b, METAL, f, r - 0.14, r - 0.1, 0.95, 1.15, out + 0.01);
}

// Kinds of opening
const windowAt = (a, y, w, h, across, up) => ({ a, y, w, h, depth: 0.22, fill: GLASS, reveal: PLASTER, dress: (b, f, o) => { panes(b, f, o, across, up); sillOf(b, f, o); } });
const archedWindow = (a, w, h) => ({ a, y: 1.4, w, h, arch: 'round', depth: 0.25, fill: GLASS, frame: 0.35, sill: true, dress: grid(4, 3) });
const blindArch = (a, w = 1.4, h = 2.3, frame = 0.33) => ({
  a, y: 0.95, w, h, arch: 'round', depth: 0.12, fill: STONE, frame,
  dress: (b, f, o) => lattice(b, PALE, f, outlineOf(o), { pitch: 0.5, width: 0.02, out: 0.012 - o.depth }),
});
const blankPanel = (a, y, w, h, frame = 0.12) => ({ a, y, w, h, depth: 0.06, fill: PLASTER, frame, sill: true });
const glazedDoor = (a, w, top) => toGround(a, w, top, { depth: 0.18, fill: GLASS, reveal: METAL, dress: pair(5) });
const archedDoor = (a, w, top, frame) => toGround(a, w, top, { arch: 'round', depth: 0.18, fill: GLASS, frame, dress: fanned(5) });
// Open right through a wall `depth` thick
const archway = (a, w, spring, depth, frame) => toGround(a, w, spring + w / 2, { arch: 'round', depth, fill: null, frame, ring: true });
const seen = (openings) => openings.map((o) => ({ ...o, depth: 0.002, frame: 0, dress: null })); // the same hole from behind

// A wall with its openings cut out and dressed
function skin(b, layer, f, a0, a1, y0, y1, openings = []) {
  const [from, to] = f.dir > 0 ? [a0, a1] : [a1, a0];
  wall(b, layer, f.at(from), f.at(to), y0, y1, openings.map(({ frame, sill, ring, dress, a, ...o }) => ({ ...o, at: (a - from) * f.dir, reveal: o.reveal ?? STONE })));
  for (const o of openings) {
    if (o.frame) surround(b, f, o);
    o.dress?.(b, f, o);
  }
}

// ---------- bands ----------
// How much of a band between y0 and y1 an opening and its surround take out
function gapOf(o, y0, y1) {
  const spring = springOf(o), frame = o.ring && y1 <= spring ? 0 : o.frame ?? 0, top = o.y + o.h + frame;
  if (o.y - (o.sill ? frame : 0) >= y1 || top <= y0) return null;
  let half = o.w / 2 + frame;
  if (o.arch && y1 > spring) half = Math.sqrt(Math.max(0, half ** 2 - (Math.min(y1, top) - spring) ** 2)); // its ends tuck in behind the curve
  return [o.a - half, o.a + half];
}

// A level band standing on a wall, stopping at the openings. ends: how it meets
// the next wall at each end, in multiples of its own thickness
function band(b, layer, { f, a0, a1, ends = [0, 0], openings = [] }, [y0, y1, out]) {
  const hi = a1 + ends[1] * out;
  const gaps = openings.map((o) => gapOf(o, y0, y1)).filter(Boolean).sort((p, q) => p[0] - q[0]);
  let start = a0 + ends[0] * out;
  for (const [g0, g1] of [...gaps, [hi, hi]]) {
    if (g0 - start > 0.005) block(b, layer, f, start, g0, y0, y1, out);
    start = Math.max(start, g1);
  }
}

// The pale stone over the plaster below the lower course. It ends behind the
// surrounds, and fills in under the windows and over the doors.
function ashlar(b, { f, a0, a1, ends = [0, 0], openings = [] }) {
  const [y0, y1, out] = ASHLAR;
  let start = a0 + ends[0] * out;
  for (const o of openings.filter((q) => q.y < y1).sort((p, q) => p.a - q.a)) {
    const outer = o.w / 2 + o.frame, over = y1 - springOf(o), top = o.y + o.h + o.frame;
    const edge = Math.min(outer - 0.08, (o.arch && over > 0 ? Math.sqrt(outer ** 2 - over ** 2) : outer) - 0.02);
    block(b, STONE, f, start, o.a - edge, y0, y1, out);
    if (o.y > y0 + 0.01) block(b, STONE, f, o.a - edge, o.a + edge, y0, o.y, out);
    if (top < y1) block(b, STONE, f, o.a - edge, o.a + edge, top - 0.03, y1, out);
    start = o.a + edge;
  }
  block(b, STONE, f, start, a1 + ends[1] * out, y0, y1, out);
}

function medallion(b, f, a, y, r) {
  const line = (radius, o) => circle(a, y, radius, 12).map(([s, t]) => point(f, s, t, o));
  const back = line(r, 0), front = line(r, 0.04), middle = line(r * 0.55, 0.055), c = point(f, a, y, 0.04), m = point(f, a, y, 0.055);
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12, turn = ((i + 0.5) / 12) * Math.PI * 2, cos = Math.cos(turn);
    b.quad(STONE, back[i], back[j], front[j], front[i], [f.axis[0] * cos, -Math.sin(turn), f.axis[2] * cos]); // circle() turns downward here
    b.tri(STONE, front[i], front[j], c, f.out);
    b.tri(PLASTER, middle[i], middle[j], m, f.out);
  }
}

// ---------- west wing, its bay and porch ----------
const WING_WINDOWS = [-321.4, -318.5, -315.5, -312.5]; // the same on both long walls
const wingOpenings = () => WING_WINDOWS.flatMap((a) => [archedWindow(a, 1.6, 2.3), windowAt(a, 6.2, 1.4, 1.6, 4, 3)]);
const returnOpenings = (a) => [blindArch(a, 1.0, 2.05, 0.3), windowAt(a, 6.4, 0.8, 1.1, 2, 2)];
const bayPair = (a) => [archedWindow(a, 1.3, 2.2), windowAt(a, 6.25, 1.0, 1.5, 2, 3)];
const PORCH_DOOR = archedDoor(WEST_PORCH.a, 1.8, 3.4, 0.2);
const WING_RUNS = [
  { f: north(WING.x1), a0: WING.z0, a1: NORTH.z0, ends: [-1, 0], openings: wingOpenings(), panels: true },
  { f: west(WING.z0), a0: BAY.x1, a1: WING.x1, ends: [1, 0], openings: returnOpenings(255.34) },
  { f: north(BAY.x1), a0: BAY.z0, a1: WING.z0, ends: [-1, 0], openings: bayPair(-325.2) },
  { f: west(BAY.z0), a0: BAY.x0, a1: BAY.x1, openings: [...bayPair(243.2), ...bayPair(251.9), PORCH_DOOR, windowAt(WEST_PORCH.a, 6.25, 1.0, 1.5, 2, 3)] },
  { f: south(BAY.x0), a0: BAY.z0, a1: WING.z0, ends: [-1, 0], openings: bayPair(-325.2) },
  { f: west(WING.z0), a0: WING.x0, a1: BAY.x0, ends: [0, -1], openings: returnOpenings(239.8) },
  { f: south(WING.x0), a0: WING.z0, a1: WING.z1, ends: [-1, 0], openings: wingOpenings(), panels: true },
];

// Red base, pale stone and the course over it
function lowerBands(b, run) {
  band(b, RED, run, BASE);
  ashlar(b, run);
  band(b, STONE, run, LOWER);
}

function wing(b) {
  for (const run of WING_RUNS) {
    skin(b, PLASTER, run.f, run.a0, run.a1, FOOT, WING_ROOF.top, run.openings);
    lowerBands(b, run);
    band(b, STONE, run, WING_MOULDING);
    // Framed panels between the arched windows
    if (run.panels) for (let i = 0; i < 3; i++) surround(b, run.f, { a: (WING_WINDOWS[i] + WING_WINDOWS[i + 1]) / 2, y: 1.19, w: 0.32, h: 1.57, frame: 0.09, sill: true });
  }
}

function westPorch(b) {
  const P = WEST_PORCH, inX0 = P.x0 + P.side, inX1 = P.x1 - P.side, inZ = P.z0 + P.front;
  const arch = archway(P.a, P.w, 2.7, P.front, 0.3);
  skin(b, STONE, west(P.z0), P.x0, P.x1, FOOT, P.top, [arch]);
  imposts(b, west(P.z0), arch);
  skin(b, STONE, south(P.x0), P.z0, P.z1, FOOT, P.top);
  skin(b, STONE, north(P.x1), P.z0, P.z1, FOOT, P.top);
  skin(b, STONE, east(inZ), inX0, inX1, FOOT, P.ceiling, seen([arch]));
  skin(b, STONE, north(inX0), inZ, P.z1, FOOT, P.ceiling);
  skin(b, STONE, south(inX1), inZ, P.z1, FOOT, P.ceiling);
  b.flat(PLASTER, rectangle(inX0, inX1, inZ, P.z1), P.ceiling, -1);
  const cornice = [P.top - 0.2, P.top, 0.06];
  band(b, STONE, { f: west(P.z0), a0: P.x0, a1: P.x1 }, cornice);
  for (const f of [south(P.x0), north(P.x1)]) band(b, STONE, { f, a0: P.z0, a1: P.z1, ends: [-1, 0] }, cornice);
  // The red base wraps each front leg and runs back along the sides
  const g = BASE[2], l = P.a - P.w / 2, r = P.a + P.w / 2;
  for (const [x0, x1] of [[P.x0, l], [r, P.x1]]) b.box(RED, x0 - g, x1 + g, FOOT, BASE[1], P.z0 - g, inZ + g);
  for (const [x0, x1] of [[P.x0, inX0], [inX1, P.x1]]) b.box(RED, x0 - g, x1 + g, FOOT, BASE[1], inZ + g, P.z1);
  b.flat('paving', rectangle(P.x0, P.x1, P.z0, P.z1), 0.03);
}

// ---------- south tower ----------
const MAIN_DOOR = archedDoor(PORTAL.a, 1.9, 3.65, 0);
const slit = (a) => ({ a, y: 1.75, w: 0.45, h: 1.0, arch: 'round', depth: 0.25, fill: GLASS, frame: 0.12, dress: grid(2, 2) });
const TRIPLE = { y: 5.6, depth: 1.0, fill: PLASTER, reveal: PLASTER, frame: 0.19 }; // the three-part opening behind the balcony

// The glazed door at the back of the middle one
function balconyDoor(b, f, o) {
  const door = { a: o.a, y: o.y, w: 1.1, h: 2.15, depth: o.depth - 0.01 };
  rect(b, GLASS, f, o.a - 0.55, o.a + 0.55, o.y, o.y + door.h, -door.depth);
  panes(b, f, door, 2, 4);
}

function southTower(b) {
  const T = SOUTH, P = PORTAL, front = south(T.x0), face = south(P.x), top = SOUTH_ROOF.top, split = SOUTH_BAND[0];
  // Front: pale stone either side of the portal, plaster above
  skin(b, STONE, front, T.z0, P.z0, FOOT, split, [slit(-308.9)]);
  skin(b, STONE, front, P.z1, T.z1, FOOT, split, [slit(-301.9)]);
  const twin = (a) => ({ a, y: 11, w: 1.0, h: 1.6, arch: 'round', depth: 0.6, fill: PLASTER, reveal: PLASTER, frame: 0.17 });
  skin(b, PLASTER, front, T.z0, T.z1, split, top, [
    { a: -305.4, w: 1.4, h: 2.75, arch: 'round', ...TRIPLE, dress: balconyDoor },
    { a: -306.8, w: 0.6, h: 2.25, ...TRIPLE }, { a: -304.0, w: 0.6, h: 2.25, ...TRIPLE },
    twin(-306.1), twin(-304.7),
  ]);
  block(b, STONE, front, -306.85, -303.95, 10.84, 11, 0.12); // the twin openings' shared sill
  for (const a of [-306.9, -303.9]) medallion(b, front, a, 8.6, 0.22);
  medallion(b, front, -305.4, 13.6, 0.2);

  // Portal: a stone front standing proud, with a balcony on it
  const arch = archway(P.a, P.w, 2.7, PORCH.x - P.x, 0.45), l = P.a - P.w / 2, r = P.a + P.w / 2;
  skin(b, STONE, face, P.z0, P.z1, FOOT, P.top, [arch]);
  rect(b, STONE, west(P.z0), P.x, T.x0, FOOT, P.top);
  rect(b, STONE, east(P.z1), P.x, T.x0, FOOT, P.top);
  for (const [z0, z1] of [[P.z0, l], [r, P.z1]]) {
    b.box(STONE, P.x - 0.08, T.x0 + 0.05, 2.45, 2.7, z0 - 0.08, z1 + 0.08, { bottom: true });
    b.box(RED, P.x - 0.05, PORCH.x + 0.05, FOOT, BASE[1], z0 - 0.05, z1 + 0.05);
  }
  for (const k of [-1, 1]) block(b, STONE, face, P.a + k * 1.7 - 0.35, P.a + k * 1.7 + 0.35, 4.2, 4.75, 0.04); // for the carving
  b.box(STONE, P.x - 0.08, T.x0, P.top, 5.2, P.z0 - 0.08, P.z1 + 0.08, { bottom: true, skip: 'right' });
  const z0 = P.z0 - 0.05, z1 = P.z1 + 0.05, x = P.x - 0.03;
  b.box(STONE, x, T.x0, 5.2, 5.6, z0, z1, { skip: 'right' });
  b.box(STONE, x, x + 0.18, 6.17, 6.3, z0, z1, { bottom: true });
  for (const [za, zb] of [[z0, z0 + 0.18], [z1 - 0.18, z1]]) {
    b.box(STONE, x, x + 0.18, 5.6, 6.17, za, zb);
    b.box(STONE, x + 0.18, T.x0, 6.17, 6.3, za, zb, { bottom: true, skip: 'left right' });
    b.box(STONE, x + 0.26, x + 0.34, 5.6, 6.17, za + 0.05, zb - 0.05);
  }
  const from = z0 + 0.3, count = 20;
  for (let i = 0; i <= count; i++) { // turned balusters: fat below, thin above
    const z = from + ((z1 - 0.3 - from) * i) / count;
    b.cylinder(STONE, x + 0.09, z, 0.06, 5.6, 6.17, { sides: 6, r1: 0.035, cap: false });
  }

  // West face: the side arch, then plaster up past the wing's roof
  const side = archway(SIDE_ARCH.a, SIDE_ARCH.w, 2.7, PORCH.z0 - T.z0, 0.3), edge = WING.x0 - (SIDE_ARCH.a + SIDE_ARCH.w / 2);
  const square = (y) => ({ a: 237.1, y: y - 0.2, w: 0.4, h: 0.4, depth: 0.3, fill: GLASS, reveal: PLASTER, dress: sillOf });
  skin(b, STONE, west(T.z0), T.x0, WING.x0, FOOT, split, [side]);
  imposts(b, west(T.z0), side, 0.34, edge);
  skin(b, PLASTER, west(T.z0), T.x0, WING.x0, split, top, [square(7.2), square(12.2)]);
  skin(b, PLASTER, west(T.z0), WING.x0, T.x1, WING_ROOF.top - 0.15, top);
  // East face: the arch into the arcade, the corner beside the arcade's front, and what shows over the east block's roof
  skin(b, STONE, east(T.z1), T.x0, ARCADE.x1, FOOT, ARCADE.ceiling, [side]);
  imposts(b, east(T.z1), side, 0.07, edge);
  skin(b, STONE, east(T.z1), T.x0, ARCADE.x0, ARCADE.ceiling, split);
  skin(b, PLASTER, east(T.z1), T.x0, ARCADE.x0, split, top);
  skin(b, PLASTER, east(T.z1), ARCADE.x0, 236.6, EAST_ROOF.top - 0.05, top);
  // North face, over the north tower's roof
  rect(b, PLASTER, north(T.x1), T.z0, T.z1, NORTH_ROOF.top - 0.05, SOUTH_ROOF.wall);

  // Bands
  band(b, STONE, { f: front, a0: T.z0, a1: z0, ends: [-1, 0] }, SOUTH_BAND);
  band(b, STONE, { f: front, a0: z1, a1: T.z1, ends: [0, 1] }, SOUTH_BAND);
  band(b, STONE, { f: west(T.z0), a0: T.x0, a1: WING.x0 }, SOUTH_BAND);
  band(b, STONE, { f: east(T.z1), a0: T.x0, a1: ARCADE.x0 }, SOUTH_BAND);
  band(b, STONE, { f: front, a0: T.z0, a1: T.z1, ends: [-1, 1] }, SOUTH_MOULDING);
  band(b, STONE, { f: west(T.z0), a0: T.x0, a1: T.x1 }, SOUTH_MOULDING);
  band(b, STONE, { f: east(T.z1), a0: T.x0, a1: 235.6 }, SOUTH_MOULDING);

  // The porch inside
  const back = { f: south(ARCADE.x1), a0: PORCH.z0, a1: PORCH.z1, openings: [MAIN_DOOR] };
  skin(b, STONE, back.f, back.a0, back.a1, FOOT, PORCH.ceiling, back.openings);
  band(b, RED, back, BASE);
  skin(b, STONE, north(PORCH.x), PORCH.z0, PORCH.z1, FOOT, PORCH.ceiling, seen([arch]));
  skin(b, STONE, east(PORCH.z0), PORCH.x, ARCADE.x1, FOOT, PORCH.ceiling, seen([side]));
  skin(b, STONE, west(PORCH.z1), PORCH.x, ARCADE.x1, FOOT, PORCH.ceiling, seen([side]));
  b.flat(PLASTER, rectangle(PORCH.x, ARCADE.x1, PORCH.z0, PORCH.z1), PORCH.ceiling, -1);
  b.flat('paving', rectangle(T.x0, ARCADE.x1, T.z0, T.z1), 0.03);
  b.flat('paving', rectangle(P.x, T.x0, l, r), 0.03);
  hangingLantern(b, 236.9, P.a, PORCH.ceiling, 3.1);
  // Red base: round both corners, and between them and the portal, outside and in
  const g = BASE[2], inner = SIDE_ARCH.a - SIDE_ARCH.w / 2 + g;
  for (const [za, zb] of [[T.z0, PORCH.z0], [PORCH.z1, T.z1]]) b.box(RED, T.x0 - g, inner, FOOT, BASE[1], za - g, zb + g);
  for (const [a0, a1] of [[PORCH.z0 + g, P.z0 - g], [P.z1 + g, PORCH.z1 - g]]) for (const f of [front, north(PORCH.x)]) band(b, RED, { f, a0, a1 }, BASE);
}

// ---------- north tower ----------
function northTower(b) {
  const T = NORTH, face = north(T.x1), split = NORTH_BAND[0], top = NORTH_ROOF.top;
  const recess = archway(RECESS.a, RECESS.w, RECESS.spring, T.x1 - WING.x1, 0.45);
  const front = { f: face, a0: T.z0, a1: T.z1, openings: [recess] };
  skin(b, STONE, face, T.z0, T.z1, FOOT, split, [recess]);
  imposts(b, face, recess);
  skin(b, PLASTER, face, T.z0, T.z1, split, top, [
    blankPanel(-304.0, 8.4, 0.4, 0.4, 0.1), blankPanel(-306.8, 8.4, 0.4, 0.4, 0.1),
    { ...blankPanel(-305.4, 12.2, 1.0, 1.7), arch: 'round' },
  ]);
  block(b, STONE, face, RECESS.a - 1.2, RECESS.a + 1.2, 5.3, 5.8, 0.04); // for the carved garland
  for (const a of [-302.1, -308.7]) medallion(b, face, a, 3.7, 0.175);
  // Its sides, as far as they stand out from the walls, and the west one over the wing's roof
  const sides = [{ f: east(T.z1), a0: WING.x1, a1: T.x1, ends: [1, 1] }, { f: west(T.z0), a0: WING.x1, a1: T.x1, ends: [1, 1] }];
  for (const { f, a0, a1 } of sides) {
    skin(b, STONE, f, a0, a1, FOOT, split);
    skin(b, PLASTER, f, a0, a1, split, top);
  }
  skin(b, PLASTER, west(T.z0), T.x0, WING.x1, WING_ROOF.top - 0.15, top);
  rect(b, PLASTER, south(T.x0), T.z0, SOUTH.z0, WING_ROOF.top - 0.15, top); // it stands 5 cm further out than the south tower
  for (const run of [front, ...sides]) {
    band(b, RED, run, BASE);
    band(b, STONE, run, NORTH_BAND);
  }
  // Toothed corner stones, wide and narrow by turns
  const courses = 17, high = (14.6 - NORTH_BAND[1]) / courses;
  for (const [z, way] of [[T.z0, 1], [T.z1, -1]]) for (let i = 0; i < courses; i++) {
    const [w, d] = i % 2 ? [0.35, 0.55] : [0.55, 0.35], y = NORTH_BAND[1] + i * high, out = z - way * 0.03, end = z + way * w;
    b.box(STONE, T.x1 - d, T.x1 + 0.03, y, y + high, Math.min(out, end), Math.max(out, end), { bottom: true });
  }
  // The recess: its back wall with the door, a red foot along both sides, paving
  const l = RECESS.a - RECESS.w / 2, r = RECESS.a + RECESS.w / 2;
  skin(b, STONE, north(WING.x1), l - 0.2, r + 0.2, FOOT, 5, [archedDoor(RECESS.a, 2.0, 4.0, 0)]);
  for (const [z0, z1] of [[l, l + 0.05], [r - 0.05, r]]) b.box(RED, WING.x1, T.x1 + BASE[2], FOOT, BASE[1], z0, z1);
  b.flat('paving', rectangle(WING.x1, T.x1, l, r), 0.03);
}

// ---------- east block ----------
const BAYS = PIERS.map((z, i) => { // the arches between the piers; the first dies into the tower
  const half = ARCADE.thick / 2, z0 = i ? PIERS[i - 1] + half : ARCADE.z0 + 0.03, z1 = z - half;
  return { a: (z0 + z1) / 2, w: z1 - z0 };
});
const END_ARCH = { a: 237.035, w: 2.45 };
const ARCH_FRAME = 0.26; // the piers leave no room for more
const NORTH_BAYS = [-281.3, -284.3, -287.4, -290.4, -293.4, -296.4], END_BAYS = [252.5, 249.4, 246.5, 243.1];
const NOTCH_DOOR = toGround(-277.77, 1.0, 2.4, { depth: 0.12, fill: STONE, frame: 0.15, dress: (b, f, o) => leaf(b, f, o) });
const END_DOOR = toGround(246.5, 1.4, 3.25, { arch: 'round', depth: 0.12, fill: STONE, frame: 0.33, dress: (b, f, o) => leaf(b, f, o) });
const grilleWindow = (a) => ({
  a, y: 3.9, w: 0.6, h: 0.85, depth: 0.14, fill: GLASS, frame: 0.12, sill: true,
  dress: (b, f, o) => { panes(b, f, o, 1, 1); lattice(b, IRON, f, outlineOf(o), { pitch: 0.22, width: 0.03, out: 0.03 - o.depth }); },
});
const EAST_RUNS = [
  { f: south(EAST.x0), a0: ARCADE.z1, a1: EAST.z1, ends: [0, 1], openings: [NOTCH_DOOR] },
  { f: east(EAST.z1), a0: EAST.x0, a1: EAST.x1, ends: [0, 1], openings: [
    ...END_BAYS.map((a) => (a === END_DOOR.a ? END_DOOR : blindArch(a))),
    ...END_BAYS.map((a) => ({ a, y: 6.2, w: 1.3, h: 2.1, depth: 0.1, fill: PLASTER, reveal: PLASTER, dress: sillOf })),
    ...END_BAYS.map((a) => blankPanel(a, 11.35, 0.65, 0.9)),
    grilleWindow(249.2), grilleWindow(246.3)] },
  { f: north(EAST.x1), a0: NORTH.z1, a1: EAST.z1, openings: NORTH_BAYS.flatMap((a) => [blindArch(a), windowAt(a, 6.2, 1.35, 2.3, 3, 4), windowAt(a, 11.7, 0.75, 1.0, 2, 2)]) },
];

function eastBlock(b) {
  for (const run of EAST_RUNS) {
    skin(b, PLASTER, run.f, run.a0, run.a1, FOOT, EAST_ROOF.top, run.openings);
    lowerBands(b, run);
    band(b, STONE, run, MIDDLE);
    band(b, STONE, run, UPPER);
  }
  bracketLantern(b, east(EAST.z1), 247.8);
  arcade(b);
  loggia(b);
}

function arcade(b) {
  const A = ARCADE, L = LOGGIA, front = south(A.x0), end = east(A.z1), back = south(A.x1);
  const arches = BAYS.map(({ a, w }) => archway(a, w, A.spring, A.thick, ARCH_FRAME));
  const last = archway(END_ARCH.a, END_ARCH.w, A.spring, A.thick, ARCH_FRAME);
  // The outer walls, from the ground up to the eaves, with the loggia's long opening
  skin(b, PLASTER, front, A.z0, A.z1, FOOT, EAST_ROOF.top, [
    ...arches,
    ...[-299.2, -296.25, -293.2, -290.2, -287.1, -284.1, -281.04].map((a) => windowAt(a, 6.2, 1.5, 2.2, 4, 4)),
    { a: (L.z0 + L.z1) / 2, y: L.sill, w: L.z1 - L.z0, h: L.ceiling - L.sill, depth: L.thick, fill: null, reveal: PLASTER },
  ]);
  skin(b, PLASTER, end, A.x0, A.x1, FOOT, EAST_ROOF.top, [last]);
  for (const course of [MIDDLE, UPPER]) {
    band(b, STONE, { f: front, a0: A.z0, a1: A.z1, ends: [0, 1] }, course);
    band(b, STONE, { f: end, a0: A.x0, a1: A.x1, ends: [0, -1] }, course);
  }
  // Their backs, and the ceiling. Both run on into the corner pier.
  skin(b, PLASTER, north(A.x0 + A.thick), A.z0, A.z1, FOOT, A.ceiling, seen(arches));
  skin(b, PLASTER, west(A.z1 - A.thick), A.x0 + 0.3, A.x1, FOOT, A.ceiling, seen([last]));
  b.flat(PLASTER, rectangle(A.x0 + A.thick, A.x1, A.z0, A.z1 - A.thick), A.ceiling, -1);
  b.flat('paving', rectangle(A.x0, A.x1, A.z0, A.z1), 0.03);

  // Piers: red foot, stone shaft, capital, and a medallion above
  const cx = A.x0 + A.thick / 2;
  for (const z of PIERS) {
    const square = (layer, y0, y1, out) => { const h = A.thick / 2 + out; b.box(layer, cx - h, cx + h, y0, y1, z - h, z + h, { bottom: true }); };
    square(RED, FOOT, BASE[1], 0.05);
    square(STONE, BASE[1], 2.6, 0.02);
    square(STONE, 2.6, A.spring, 0.08);
    medallion(b, front, z, 3.95, 0.2);
  }

  // Back wall: pale stone with the doors and small windows, plaster above, pilasters facing the piers
  const run = { f: back, a0: A.z0, a1: A.z1, openings: [
    ...[-299.36, -296.3, -290.17, -284.1].map((a) => glazedDoor(a, 1.7, 2.85)), glazedDoor(-281.04, 1.3, 2.85),
    ...[-293.2, -287.1].map((a) => ({ a, y: 1.3, w: 1.3, h: 1.4, depth: 0.18, fill: GLASS, dress: grid(4, 4) })),
  ] };
  skin(b, STONE, back, A.z0, A.z1, FOOT, ASHLAR[1], run.openings);
  skin(b, PLASTER, back, A.z0, A.z1, ASHLAR[1], A.ceiling);
  band(b, RED, run, BASE);
  for (const z of PIERS) {
    block(b, RED, back, z - 0.27, z + 0.27, FOOT, BASE[1], 0.18);
    block(b, STONE, back, z - 0.25, z + 0.25, BASE[1], 2.75, 0.15);
    block(b, STONE, back, z - 0.27, z + 0.27, 2.75, ASHLAR[1], 0.19);
  }
  for (const { a } of BAYS) hangingLantern(b, 237.05, a, A.ceiling, 3.1);
}

function loggia(b) {
  const L = LOGGIA, front = south(ARCADE.x0), x0 = ARCADE.x0 + L.thick, x1 = ARCADE.x1, cx = ARCADE.x0 + L.thick / 2;
  block(b, STONE, front, L.z0, L.z1, L.sill - 0.08, L.sill, 0.05);
  rect(b, PLASTER, north(x0), L.z0, L.z1, L.floor, L.sill); // the parapet's back
  rect(b, PLASTER, south(x1), L.z0, L.z1, L.floor, L.ceiling);
  rect(b, PLASTER, east(L.z0), x0, x1, L.floor, L.ceiling);
  rect(b, PLASTER, west(L.z1), x0, x1, L.floor, L.ceiling);
  b.flat('paving', rectangle(x0, x1, L.z0, L.z1), L.floor);
  b.flat(TIMBER, rectangle(x0, x1, L.z0, L.z1), L.ceiling, -1);
  for (const z of PIERS.slice(0, 6)) {
    for (const [y0, y1] of [[L.sill, L.sill + 0.1], [L.ceiling - 0.12, L.ceiling]]) b.box(STONE, cx - 0.2, cx + 0.2, y0, y1, z - 0.24, z + 0.24, { bottom: true });
    b.cylinder(STONE, cx, z, 0.19, L.sill + 0.1, L.ceiling - 0.3, { sides: 14, r1: 0.17, cap: false });
    b.cylinder(STONE, cx, z, 0.17, L.ceiling - 0.3, L.ceiling - 0.12, { sides: 14, r1: 0.2, cap: false });
  }
}

// ---------- roofs ----------
// A line of walls [[x, z], ...] with the outside on its right: each wall's direction and way out
const wallsOf = (path) => path.slice(1).map((q, i) => {
  const p = path[i], length = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / length, (q[1] - p[1]) / length];
  return { p, q, d, out: [-d[1], d[0]], length };
});
// That line moved out (or in) by `by`: corners kept square, its two ends straight across
function moved(path, by) {
  const walls = wallsOf(path);
  return path.map((p, i) => {
    const o = [walls[i - 1], walls[i]].filter(Boolean).reduce((s, { out }) => [s[0] + out[0], s[1] + out[1]], [0, 0]);
    return [p[0] + o[0] * by, p[1] + o[1] * by];
  });
}

// A piece of one tiled slope: ring on the plan, rising from the wall line through `p` that faces `out`
function slope(b, { wall: y, k }, p, out, ring) {
  const long = Math.hypot(1, k);
  const at = ([x, z]) => { const back = (p[0] - x) * out[0] + (p[1] - z) * out[1]; return [x, y + back * k, z, z * out[0] - x * out[1], back * long]; };
  for (let i = 1; i < ring.length - 1; i++) b.tri('roof', at(ring[0]), at(ring[i]), at(ring[i + 1]), [out[0] * k, 1, out[1] * k]);
}

// A rafter under a level soffit, from a wall at [x, z] outward along n
function rafter(b, [x, z], n, y, reach) {
  const w = RAFTER.width / 2, low = y - RAFTER.height, d = [-n[1], n[0]];
  const at = (t, side, h) => [x + n[0] * t + d[0] * side * w, h, z + n[1] * t + d[1] * side * w];
  for (const side of [-1, 1]) b.quad(TIMBER, at(0, side, low), at(reach, side, low), at(reach, side, y), at(0, side, y), [d[0] * side, 0, d[1] * side]);
  b.quad(TIMBER, at(0, -1, low), at(0, 1, low), at(reach, 1, low), at(reach, -1, low), [0, -1, 0]);
  b.quad(TIMBER, at(reach, -1, low), at(reach, 1, low), at(reach, 1, y), at(reach, -1, y), [n[0], 0, n[1]]);
}

// The eaves along a line of walls: tiles out to the edge, a level red soffit, a
// dark edge board, rafters (one or a pair at each place), and closed ends
function eaves(b, path, T, { spacing = RAFTER.spacing, pairs = false } = {}) {
  const walls = wallsOf(path), outer = moved(path, T.over), edge = T.wall - T.k * T.over;
  const up = ([x, z], y) => [x, y, z];
  // Does the line turn round an outward corner (1), an inward one (-1), or end (0) at point i?
  const turn = (i) => { const p = walls[i - 1]?.d, q = walls[i]?.d; return p && q ? (p[0] * q[1] - p[1] * q[0] < 0 ? 1 : -1) : 0; };
  walls.forEach(({ p, q, d, out, length }, i) => {
    const P = outer[i], Q = outer[i + 1];
    slope(b, T, p, out, [p, q, Q, P]);
    b.quad(RED, up(p, T.top), up(q, T.top), up(Q, T.top), up(P, T.top), [0, -1, 0]);
    b.quad(TIMBER, up(P, T.top), up(Q, T.top), up(Q, edge), up(P, edge), [out[0], 0, out[1]]);
    // Rafters keep clear of an inward corner, where the next wall's eaves cross theirs
    const margin = (at) => (turn(at) < 0 ? T.over + 0.1 : 0.3) + (pairs ? 0.17 : 0);
    const s0 = margin(i), room = length - margin(i + 1) - s0;
    if (room >= 0) {
      const count = Math.round(room / spacing);
      for (let k = 0; k <= count; k++) for (const side of pairs ? [-0.17, 0.17] : [0]) {
        const s = s0 + (count ? (room * k) / count : room / 2) + side;
        rafter(b, [p[0] + d[0] * s, p[1] + d[1] * s], out, T.top, T.over - 0.06);
      }
    }
    if (turn(i) > 0) { // and one runs out along the hip
      const before = walls[i - 1].out;
      rafter(b, p, [(out[0] + before[0]) * Math.SQRT1_2, (out[1] + before[1]) * Math.SQRT1_2], T.top, T.over * Math.SQRT2 - 0.1);
    }
  });
  for (const [i, { d }, way] of [[0, walls[0], -1], [path.length - 1, walls.at(-1), 1]]) {
    b.quad(TIMBER, up(path[i], T.top), up(outer[i], T.top), up(outer[i], edge), up(path[i], T.wall), [d[0] * way, 0, d[1] * way]);
  }
}

const N = [1, 0], S = [-1, 0], E = [0, 1], W = [0, -1]; // the ways a slope can face

function wingRoof(b) {
  const T = WING_ROOF, { x0, x1, z0, z1 } = WING, mid = (x0 + x1) / 2, end = z0 + (x1 - x0) / 2;
  eaves(b, [[x1, NORTH.z0], [x1, z0], [BAY.x1, z0], [BAY.x1, BAY.z0], [BAY.x0, BAY.z0], [BAY.x0, z0], [x0, z0], [x0, z1]], T, { spacing: 1.5, pairs: true });
  slope(b, T, [x1, z0], N, [[x1, NORTH.z0], [x1, z0], [mid, end], [mid, NORTH.z0]]);
  slope(b, T, [x0, z0], S, [[x0, z0], [x0, z1], [mid, z1], [mid, end]]);
  slope(b, T, [x0, z0], W, [[x0, z0], [x1, z0], [mid, end]]);
  // The bay's hip runs east until the wing's own west slope is as high
  const half = (BAY.x1 - BAY.x0) / 2, m = BAY.x0 + half, near = [m, BAY.z0 + half], far = [m, z0 + half];
  slope(b, T, [BAY.x0, BAY.z0], W, [[BAY.x0, BAY.z0], [BAY.x1, BAY.z0], near]);
  slope(b, T, [BAY.x0, BAY.z0], S, [[BAY.x0, BAY.z0], [BAY.x0, z0], far, near]);
  slope(b, T, [BAY.x1, BAY.z0], N, [[BAY.x1, z0], [BAY.x1, BAY.z0], near, far]);

  const P = WEST_PORCH, deep = P.z1 - P.z0, L = [P.x0 + deep, P.z1], R = [P.x1 - deep, P.z1];
  eaves(b, [[P.x1, P.z1], [P.x1, P.z0], [P.x0, P.z0], [P.x0, P.z1]], PORCH_ROOF, { spacing: 0.7 });
  slope(b, PORCH_ROOF, [P.x0, P.z0], W, [[P.x0, P.z0], [P.x1, P.z0], R, L]);
  slope(b, PORCH_ROOF, [P.x0, P.z0], S, [[P.x0, P.z0], [P.x0, P.z1], L]);
  slope(b, PORCH_ROOF, [P.x1, P.z0], N, [[P.x1, P.z1], [P.x1, P.z0], R]);
}

// The towers' and the east block's roofs run into one another: each goes on
// under the next until it is the lower one, and the higher surface shows
function highRoofs(b) {
  // South tower: a hip with a very short ridge. No eaves on its north side, where the north tower stands.
  const T = SOUTH, half = (T.z1 - T.z0) / 2, zm = T.z0 + half, r0 = [T.x0 + half, zm], r1 = [T.x1 - half, zm];
  eaves(b, [[T.x1, T.z0], [T.x0, T.z0], [T.x0, T.z1], [238.5, T.z1]], SOUTH_ROOF); // the east eaves end inside the east block's roof
  slope(b, SOUTH_ROOF, [T.x0, T.z0], W, [[T.x1, T.z0], [T.x0, T.z0], r0, r1]);
  slope(b, SOUTH_ROOF, [T.x0, T.z0], S, [[T.x0, T.z0], [T.x0, T.z1], r0]);
  slope(b, SOUTH_ROOF, [T.x0, T.z1], E, [[T.x0, T.z1], [T.x1, T.z1], r1, r0]);
  slope(b, SOUTH_ROOF, [T.x1, T.z1], N, [[T.x1, T.z1], [T.x1, T.z0], r1]);

  // North tower: slopes up to a level crest, which runs south under the south tower's roof
  const Q = NORTH, inN = (CREST - NORTH_ROOF.wall) / NORTH_ROOF.k, cx = Q.x1 - inN, cw = Q.z0 + inN, ce = Q.z1 - inN, under = 243;
  eaves(b, [[255.5, Q.z1], [Q.x1, Q.z1], [Q.x1, Q.z0], [Q.x0, Q.z0]], NORTH_ROOF);
  slope(b, NORTH_ROOF, [Q.x1, Q.z1], E, [[250, Q.z1], [Q.x1, Q.z1], [cx, ce], [250, ce]]);
  slope(b, NORTH_ROOF, [Q.x1, Q.z0], N, [[Q.x1, Q.z1], [Q.x1, Q.z0], [cx, cw], [cx, ce]]);
  slope(b, NORTH_ROOF, [Q.x1, Q.z0], W, [[Q.x1, Q.z0], [Q.x0, Q.z0], [Q.x0, cw], [cx, cw]]);
  slope(b, NORTH_ROOF, [Q.x1, Q.z0], W, [[Q.x0, T.z0], [under, T.z0], [under, cw], [Q.x0, cw]]);
  b.flat('roof', rectangle(under, cx, cw, ce), CREST);

  // East block: slopes up to a level crest round a sunken well
  const A = ARCADE, line = [[A.x0, A.z0], [A.x0, A.z1], [EAST.x0, A.z1], [EAST.x0, EAST.z1], [EAST.x1, EAST.z1], [EAST.x1, Q.z1]];
  const crest = moved(line, -(CREST - EAST_ROOF.wall) / EAST_ROOF.k), xs = crest[0][0], xn = crest[5][0];
  eaves(b, line, EAST_ROOF);
  wallsOf(line).forEach(({ p, q, out }, i) => slope(b, EAST_ROOF, p, out, [p, q, crest[i + 1], crest[i]]));
  slope(b, EAST_ROOF, line[0], S, [[A.x0, A.z0], [xs, A.z0], [xs, -302.5], [A.x0, -302.5]]); // on under the south tower's roof
  slope(b, EAST_ROOF, line[5], N, [[EAST.x1, Q.z1], [xn, Q.z1], [xn, ce], [EAST.x1, ce]]); // and under the north tower's
  const rim = crest.slice();
  rim[0] = [xs, WELL[0][1]]; rim[5] = [xn, WELL[5][1]];
  b.flat('roof', rectangle(xs, xn, ce, WELL[0][1]), CREST);
  for (let i = 0; i < 5; i++) b.flat('roof', [rim[i], rim[i + 1], WELL[i + 1], WELL[i]], CREST);
  for (const { p, q, out } of wallsOf([...WELL, WELL[0]])) {
    b.quad(PLASTER, [p[0], WELL_FLOOR, p[1]], [q[0], WELL_FLOOR, q[1]], [q[0], CREST, q[1]], [p[0], CREST, p[1]], [-out[0], 0, -out[1]]);
  }
  b.flat('gravel', WELL, WELL_FLOOR);
}

// ---------- small things ----------
// An iron lantern: foot at height y
function lantern(b, x, z, y) {
  b.cylinder(IRON, x, z, 0.21, y + 0.62, y + 0.8, { sides: 6, r1: 0.04 });
  b.cylinder('lanternGlass', x, z, 0.16, y + 0.12, y + 0.62, { sides: 6, r1: 0.2 });
  for (const [px, pz] of circle(x, z, 0.185, 6)) b.box(IRON, px - 0.012, px + 0.012, y + 0.12, y + 0.62, pz - 0.012, pz + 0.012);
  b.cylinder(IRON, x, z, 0.05, y, y + 0.12, { sides: 6, r1: 0.17 });
  b.flat(IRON, circle(x, z, 0.05, 6), y, -1);
}

function hangingLantern(b, x, z, ceiling, y) {
  lantern(b, x, z, y);
  b.box(IRON, x - 0.015, x + 0.015, y + 0.78, ceiling, z - 0.015, z + 0.015);
}

function bracketLantern(b, f, a) {
  const [x, z] = f.at(a, 0.55), arm = 4.82, y = 3.95;
  block(b, IRON, f, a - 0.12, a + 0.12, 4.4, 4.95, 0.04);
  block(b, IRON, f, a - 0.02, a + 0.02, arm, arm + 0.05, 0.57, 0.04);
  b.box(IRON, x - 0.015, x + 0.015, y + 0.78, arm, z - 0.015, z + 0.015);
  lantern(b, x, z, y);
}

const DOWNPIPES = [[238.1, -310.35, WING_ROOF.top], [235.1, -300.2, EAST_ROOF.top], [257.05, -277.1, EAST_ROOF.top]];

// ---------- walking ----------
function collision(b) {
  const box = (x0, x1, z0, z1, y1, y0 = -Infinity) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const T = SOUTH, P = PORTAL, A = ARCADE, Q = WEST_PORCH, l = P.a - P.w / 2, r = P.a + P.w / 2;
  const rl = RECESS.a - RECESS.w / 2, rr = RECESS.a + RECESS.w / 2, corner = 235.85, half = A.thick / 2;
  const legs = [[Q.x0, Q.a - Q.w / 2], [Q.a + Q.w / 2, Q.x1]], sides = [[Q.x0, Q.x0 + Q.side], [Q.x1 - Q.side, Q.x1]];
  return [
    // The closed body, mass by mass
    box(WING.x0, WING.x1, WING.z0, WING.z1, WING_RIDGE),
    box(BAY.x0, BAY.x1, BAY.z0, WING.z0, BAY_RIDGE),
    box(WING.x0, T.x1, T.z0, T.z1, PEAK),
    box(T.x1, WING.x1, T.z0, T.z1, CREST),
    box(EAST.x0, EAST.x1, T.z1, EAST.z1, CREST),
    // North tower's front, open between its two halves up to the arch's crown
    box(WING.x1, NORTH.x1, NORTH.z0, rl, CREST),
    box(WING.x1, NORTH.x1, rr, NORTH.z1, CREST),
    box(WING.x1, NORTH.x1, rl, rr, CREST, RECESS.top),
    // The floors over the arcade and over the south tower's porch
    box(A.x0, A.x1, A.z0, A.z1, CREST, A.ceiling),
    box(T.x0, A.x1, T.z0, T.z1, PEAK, PORCH.ceiling),
    ...PIERS.map((z) => box(A.x0, A.x0 + A.thick, z - half, z + half, A.ceiling)),
    // The porch's front wall, its corners, and the portal with its balcony
    box(T.x0, PORCH.x, T.z0, l, PORCH.ceiling),
    box(T.x0, PORCH.x, r, T.z1, PORCH.ceiling),
    box(PORCH.x, corner, T.z0, PORCH.z0, PORCH.ceiling),
    box(PORCH.x, corner, PORCH.z1, T.z1, PORCH.ceiling),
    box(P.x, T.x0, P.z0, l, 6.3),
    box(P.x, T.x0, r, P.z1, 6.3),
    box(P.x, T.x0, l, r, 6.3, 3.9),
    // West porch
    ...legs.map(([x0, x1]) => box(x0, x1, Q.z0, Q.z0 + Q.front, Q.ceiling)),
    ...sides.map(([x0, x1]) => box(x0, x1, Q.z0 + Q.front, Q.z1, Q.ceiling)),
    box(Q.x0, Q.x1, Q.z0, Q.z1, 5.9, Q.ceiling),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'blocked') => passage(b, `Cinematic Arts Building B, ${name}`, from, to, 0, kind);
  const door = (name, z) => go(name, [236.9, z], [ARCADE.x1 + 1, z]);
  return [
    go('along the arcade', [237, -278], [237, -299.5], 'open'),
    go('through the south tower porch', [236.9, -299.5], [236.9, -311.5], 'open'),
    go('south tower front arch', [233.5, PORTAL.a], [237.4, PORTAL.a], 'open'),
    ...BAYS.slice(1).map(({ a }, i) => go(`arcade arch ${i + 2}`, [234, a], [237, a], 'open')),
    go('north door recess', [259, RECESS.a], [257.5, RECESS.a], 'open'),
    go('west porch', [WEST_PORCH.a, WEST_PORCH.z0 - 1], [WEST_PORCH.a, -327.3], 'open'),
    door('arcade doors 1', -299.36), door('arcade doors 2', -296.3), door('arcade doors 3', -290.17), door('arcade doors 4', -284.1),
    door('narrow arcade door', -281.04), door('door in the southeast corner', NOTCH_DOOR.a), door('main door', PORTAL.a),
    go('north door', [257.6, RECESS.a], [WING.x1 - 1, RECESS.a]),
    go('west porch door', [WEST_PORCH.a, -327.4], [WEST_PORCH.a, BAY.z0 + 1]),
    go('east door', [END_DOOR.a, EAST.z1 + 1.2], [END_DOOR.a, EAST.z1 - 1]),
  ];
}

export function buildCinemaScb({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  wing(b);
  westPorch(b);
  southTower(b);
  northTower(b);
  eastBlock(b);
  wingRoof(b);
  highRoofs(b);
  for (const [x, z, top] of DOWNPIPES) b.box(TIMBER, x - 0.06, x + 0.06, FOOT, top, z - 0.06, z + 0.06, { skip: 'top' });

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z)), box = (...sides) => scene(rectangle(...sides));
  const A = ARCADE, Q = WEST_PORCH, rl = RECESS.a - RECESS.w / 2, rr = RECESS.a + RECESS.w / 2;
  const covered = [
    { height: A.ceiling, ring: box(A.x0, A.x1, A.z0, A.z1) },
    { height: PORCH.ceiling, ring: box(SOUTH.x0, A.x1, SOUTH.z0, SOUTH.z1) },
    { height: RECESS.top, ring: box(WING.x1, NORTH.x1, rl, rr) },
    { height: Q.ceiling, ring: box(Q.x0, Q.x1, Q.z0, Q.z1) },
  ];
  return {
    height: PEAK,
    collision: collision(b),
    // The closed ground plan first, so no surveyed tree stands inside; then the masses, then the covered places
    roofs: [
      { height: 0.1, ring: scene(GROUND) },
      { height: WING_RIDGE, ring: box(WING.x0, WING.x1, WING.z0, WING.z1) },
      { height: BAY_RIDGE, ring: box(BAY.x0, BAY.x1, BAY.z0, WING.z0) },
      { height: PEAK, ring: box(SOUTH.x0, SOUTH.x1, SOUTH.z0, SOUTH.z1) },
      { height: CREST, ring: box(NORTH.x0, NORTH.x1, NORTH.z0, NORTH.z1) },
      { height: CREST, ring: scene([[A.x0, A.z0], [A.x0, A.z1], [EAST.x0, A.z1], [EAST.x0, EAST.z1], [EAST.x1, EAST.z1], [EAST.x1, A.z0]]) },
      ...covered,
    ],
    ceilings: covered.map(({ height, ring }) => ({ height, ring })),
    paved: covered.map(({ ring }) => ring),
    passages: passages(b),
    minimap: [scene(OUTLINE)],
  };
}
