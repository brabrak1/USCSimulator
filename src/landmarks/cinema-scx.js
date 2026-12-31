// School of Cinematic Arts, Building D (USC code SCX, number 915): a two-storey
// plaster block under a hipped tile roof, a taller square tower at its campus-
// northwest corner, and an open yard behind a one-storey wall at its west end.
// Replaces cinema.js's shared builder for this building only; the rafters, iron
// bars and lanterns follow that file so the six buildings still match. Built from
// USC's footprint and entrance points, LiDAR roof planes and four street
// photographs (see LANDMARKS.md).
// Measured: the outline, the doors' places, the roofs (11.0 m at the main walls,
// 13.95 at the crest about 6 m in, a sunken flat middle at 11.0; tower 13.9).
// Read from photographs: the bands, the frieze (9.1 to 10.6 m, tower 10.8 to
// 12.2), every window, panel, arch and lantern.
// Guesses:
//   * the yard is open to the sky, paved and empty; its arches' middles are the
//     midpoints between a photo and USC's entrance points (up to 0.9 m apart);
//   * the tower's depth (7.05 m, LiDAR, give or take 0.5);
//   * the eaves' overhang (0.85 m, as on the neighbours) and the rafters' size;
//   * the well in the roof: its walls, a plain gravel floor, no equipment;
//   * the depth of every recess, the frieze's diamonds (1.0 x 0.5 m), the doors'
//     details, and all colors (cinema.js's, by eye).
// Left out: the fence and gates off the west end, bollards, carts, planting,
// cameras and small notices. Everything stands at y = 0; doors and gates are shut.
import { Builder, rectangle, circle } from './kit.js';
import { wall, openingOutline } from './kit-walls.js';
import { boxSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const PLASTER = 'stucco', STONE = 'stuccoStone', RED = 'redStone', TIMBER = 'timberBrown';
const GLASS = 'glassLight', METAL = 'darkFrame', IRON = 'black';
const NUMBER = '#0E0C0B'; // the painted house number

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const MAIN = { x0: 185.5, x1: 204.45, z0: -261.4, z1: -233.46 };
const NOTCH = { x: 201.5, z: -234.82 }; // the northeast corner is set back
const TOWER = { x0: 197.4, x1: 204.45, z0: -268.48, z1: MAIN.z0 };
const YARD = { x0: 185.5, x1: 201.38, z0: -269.95, z1: MAIN.z0, thick: 0.4, top: 5.3 };
// Two shallow bays round the entrances: the north one runs up to the eaves, the south one stops at its cornice
const NORTH_BAY = { z0: MAIN.z0, z1: -257.05, x: 204.75 };
const SOUTH_BAY = { z0: -246.2, z1: -242.4, x: 185.4 };

// Outlines run with the outside on the right, as kit-walls draws them
const MAIN_RING = [[MAIN.x0, MAIN.z1], [NOTCH.x, MAIN.z1], [NOTCH.x, NOTCH.z], [MAIN.x1, NOTCH.z], [MAIN.x1, MAIN.z0], [MAIN.x0, MAIN.z0]];
const TOWER_RING = rectangle(TOWER.x0, TOWER.x1, TOWER.z0, TOWER.z1);
const FOOTPRINT = [
  [MAIN.x0, MAIN.z1], [NOTCH.x, MAIN.z1], [NOTCH.x, NOTCH.z], [MAIN.x1, NOTCH.z],
  [TOWER.x1, TOWER.z0], [YARD.x1, TOWER.z0], [YARD.x1, YARD.z0], [YARD.x0, YARD.z0],
];
const COURT = { x0: YARD.x0 + YARD.thick, x1: YARD.x1 - YARD.thick, z0: YARD.z0 + YARD.thick }; // the yard inside its walls
const COURT_RING = [[COURT.x0, COURT.z0], [COURT.x1, COURT.z0], [COURT.x1, TOWER.z0], [TOWER.x0, TOWER.z0], [TOWER.x0, YARD.z1], [COURT.x0, YARD.z1]];

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const BASE = [START, 0.82, 0.05], BASE_CAP = [0.82, 0.95, 0.1]; // [bottom, top, how far it stands out]
const LOWER = [2.85, 3.0, 0.05], UPPER = [5.1, 5.3, 0.05], CAP = { h: 0.2, out: 0.08 };
const CORNICE = [[5.2, 5.34, 0.08], [5.34, 5.74, 0.05], [5.74, 5.9, 0.14]];
const MAIN_TOP = { frieze: 9.1, soffit: 10.6, wall: 11.0, crest: 13.95, inset: 6 };
const TOWER_TOP = { frieze: 10.8, soffit: 12.2, wall: 12.6, crest: 13.9, inset: 3.5 };
const EAVE = { depth: 0.85, thick: 0.16, spacing: 0.8, rafter: 0.2, width: 0.1 };
const BLOCKING = 0.26; // the dark strip between the rafters: from the frieze to just inside the roof's thickness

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

// ---------- openings ----------
// { a: middle on the plan, y, w, h, arch, depth, fill, frame, sill, dress }.
// frame: width of the stone surround; sill: it runs along the bottom too;
// dress: what is drawn in the opening, once it is cut.

// The stone surround, 6 cm proud, with its outer and inner edges
function surround(b, f, o) {
  const out = 0.06, sill = o.sill ? o.frame : 0;
  const inner = openingOutline({ ...o, at: o.a });
  const outer = openingOutline({ ...o, at: o.a, y: o.y - sill, w: o.w + o.frame * 2, h: o.h + o.frame + sill });
  for (let i = 0; i < inner.length; i++) {
    if (i === 0 && !o.sill) continue; // open at the foot
    const j = (i + 1) % inner.length;
    b.quad(STONE, point(f, ...outer[i], out), point(f, ...outer[j], out), point(f, ...inner[j], out), point(f, ...inner[i], out), f.out);
    for (const [line, way] of [[outer, 1], [inner, -1]]) {
      const da = line[j][0] - line[i][0], dy = line[j][1] - line[i][1];
      b.quad(STONE, point(f, ...line[i]), point(f, ...line[j]), point(f, ...line[j], out), point(f, ...line[i], out), [f.axis[0] * dy * way, -da * way, f.axis[2] * dy * way]);
    }
  }
}

// Crossing diagonal lines over a rectangle, `rows` diamonds high and `step` wide each
function lattice(b, layer, f, a0, a1, y0, y1, o, { step, rows, w }) {
  const run = rows * step, slope = (y1 - y0) / run, t = (w / 2) * Math.hypot(1, slope);
  for (const s of [1, -1]) {
    for (let c = a0 - run; c < a1; c += step) {
      const l = Math.max(a0, c), r = Math.min(a1, c + run);
      if (r - l < 0.03) continue;
      const p = (a, dy) => point(f, a, (s > 0 ? y0 + (a - c) * slope : y1 - (a - c) * slope) + dy, o + (s > 0 ? 0 : 0.005));
      b.quad(layer, p(l, -t), p(r, -t), p(r, t), p(l, t), f.out);
    }
  }
}

const latticed = (b, f, o) => lattice(b, METAL, f, o.a - o.w / 2, o.a + o.w / 2, o.y, o.y + o.h, 0.02 - o.depth, { step: o.w / 3, rows: 4, w: 0.03 });

// A flush door: thin dark joints round the leaf, and a handle
function leaf(b, f, o) {
  const l = o.a - o.w / 2, r = o.a + o.w / 2, top = o.y + o.h, t = 0.015, out = 0.01 - o.depth;
  rect(b, 'darkStone', f, l, l + t, 0, top - t, out);
  rect(b, 'darkStone', f, r - t, r, 0, top - t, out);
  rect(b, 'darkStone', f, l, r, top - t, top, out);
  rect(b, METAL, f, r - 0.14, r - 0.1, 0.95, 1.15, out + 0.01);
}

// A roller shutter's slats, kept inside a round head
function slats(b, f, o) {
  const top = o.y + o.h, spring = o.arch ? top - o.w / 2 : top;
  for (let y = 0.3; y < top - 0.15; y += 0.3) {
    const half = y > spring ? Math.sqrt((o.w / 2) ** 2 - (y - spring) ** 2) * 0.95 : o.w / 2;
    rect(b, 'granite', f, o.a - half, o.a + half, y, y + 0.018, 0.012 - o.depth);
  }
}

// A pair of glazed doors on the back wall of an entrance recess
const glazedPair = (w, h) => (b, f, o) => {
  const out = 0.02 - o.depth;
  rect(b, METAL, f, o.a - w / 2, o.a + w / 2, 0, h, out);
  for (const k of [-1, 1]) {
    const near = o.a + k * 0.07, far = o.a + k * (w / 2 - 0.1);
    rect(b, GLASS, f, Math.min(near, far), Math.max(near, far), 0.22, h - 0.12, out + 0.012);
  }
};

// Shut iron gates in the middle of the yard's wall: upright bars, three rails, a plate along the foot
function gates(b, f, o) {
  const l = o.a - o.w / 2 + 0.04, r = o.a + o.w / 2 - 0.04, mid = -YARD.thick / 2, t = 0.018, top = 2.8;
  const bar = (a0, a1, y0, y1, half) => {
    const [xa, za] = f.at(a0, mid - half), [xb, zb] = f.at(a1, mid + half);
    b.box(IRON, Math.min(xa, xb), Math.max(xa, xb), y0, y1, Math.min(za, zb), Math.max(za, zb), { bottom: true });
  };
  const n = Math.round((r - l) / 0.13);
  for (let i = 0; i <= n; i++) { const a = l + ((r - l) * i) / n; bar(a - t, a + t, 0.45, top + (i % 2 ? 0.04 : 0.1), t); }
  bar(l - 0.03, r + 0.03, 0.05, 0.45, 0.025);
  for (const y of [1.2, 2.2, top - 0.08]) bar(l - 0.03, r + 0.03, y - 0.03, y + 0.03, 0.028);
}

const stoneSill = (b, f, o) => block(b, STONE, f, o.a - o.w / 2 - 0.06, o.a + o.w / 2 + 0.06, o.y - 0.1, o.y, 0.05);

const square = (a, fill = GLASS) => ({ a, y: 7.55, w: 0.7, h: 0.9, depth: fill === GLASS ? 0.2 : 0.06, fill, frame: 0.14, sill: true });
const latticeWindow = (a, middle, w, h) => ({ a, y: middle - h / 2, w, h, depth: 0.15, fill: GLASS, frame: 0.14, sill: true, dress: latticed });
const panel = (a, { y = 1.2, w = 0.65, h = 1.2, fill = PLASTER } = {}) => ({ a, y, w, h, depth: fill === GLASS ? 0.2 : 0.06, fill, frame: 0.14, sill: true });
const door = (a, frame = 0.18) => ({ a, y: 0, w: 1.0, h: 2.4, depth: 0.12, fill: STONE, frame, dress: leaf });
const blindArch = (a) => ({ a, y: 0.95, w: 1.3, h: 2.35, arch: 'round', depth: 0.12, fill: PLASTER, frame: 0.2 });
const shutter = (a, w, h, frame, arch) => ({ a, y: 0, w, h, arch, depth: 0.3, fill: 'stuccoPale', frame, dress: slats });
const entry = (a, depth, doors) => ({ a, y: 0, w: 2.0, h: 4.2, arch: 'round', depth, fill: PLASTER, frame: 0.2, dress: glazedPair(1.6, doors) });
const gateway = (a) => ({ a, y: 0, w: 1.9, h: 3.95, arch: 'round', depth: YARD.thick, fill: null, frame: 0.25, dress: gates });

// ---------- the walls near the ground ----------
// ends: how the bands meet the next wall at each end of a0..a1, in multiples of
// their own thickness (outward corners are closed by one of the two walls)
const YARD_SOUTH = [gateway(-266.2), gateway(-263.1)], YARD_WEST = [gateway(191.35), panel(197.15)];
const SOUTH_DOOR = entry(-244.4, 0.35, 2.6), NORTH_DOOR = entry(-259.25, 0.6, 2.9);
const LOADING = shutter(-237.8, 3.0, 4.4, 0.35);
const RUNS = [
  // Campus-east end, then the set-back corner
  { f: east(MAIN.z1), a0: MAIN.x0, a1: NOTCH.x, ends: [0, 0], to: MAIN_TOP.frieze, upper: true, openings: [
    ...[198.4, 195.3, 192.2, 189.4].map((a) => square(a)), latticeWindow(195.3, 4.0, 0.7, 1.2), latticeWindow(189.4, 4.0, 0.7, 1.2),
    panel(198.4), panel(195.3), door(192.4), panel(189.4, { fill: GLASS })] }, // USC entrance 2387
  { f: north(NOTCH.x), a0: NOTCH.z, a1: MAIN.z1, ends: [0, 1], to: MAIN_TOP.frieze, upper: true },
  { f: east(NOTCH.z), a0: NOTCH.x, a1: MAIN.x1, ends: [1, 0], to: MAIN_TOP.frieze, upper: true },
  // Campus-north lane; entrances 881 and 2386, then 2385 in the bay
  { f: north(MAIN.x1), a0: NORTH_BAY.z1, a1: NOTCH.z, ends: [0, 1], to: MAIN_TOP.frieze, upper: true, openings: [
    square(-237.0, PLASTER), square(-245.9), square(-249.0), square(-252.3),
    door(-240.0), door(-241.6), blindArch(-245.9), blindArch(-249.0), panel(-252.3), panel(-237.0, { y: 1.15, w: 0.8, h: 1.4 })] },
  { f: east(NORTH_BAY.z1), a0: MAIN.x1, a1: NORTH_BAY.x, ends: [1, 0], to: MAIN_TOP.frieze },
  { f: north(NORTH_BAY.x), a0: NORTH_BAY.z0, a1: NORTH_BAY.z1, ends: [-1, 1], to: MAIN_TOP.frieze, openings: [NORTH_DOOR, latticeWindow(-259.25, 7.6, 0.6, 1.0)] },
  { f: west(NORTH_BAY.z0), a0: MAIN.x1, a1: NORTH_BAY.x, ends: [1, 0], to: MAIN_TOP.frieze },
  // Tower: no lower band; entrance 933
  { f: north(TOWER.x1), a0: TOWER.z0, a1: TOWER.z1, ends: [-1, 0], to: TOWER_TOP.frieze, lower: false, upper: true, openings: [
    door(-262.3, 0.15), { a: -263.1, y: 7.5, w: 0.35, h: 0.6, depth: 0.2, fill: GLASS, dress: stoneSill }] },
  { f: west(TOWER.z0), a0: YARD.x1, a1: TOWER.x1, ends: [1, 0], lower: false, upper: true }, // its wall is drawn whole in upperWalls
  // The yard's outer faces; entrances 2388 (west), 2389 and 2390 (south)
  { f: north(YARD.x1), a0: YARD.z0, a1: TOWER.z0, ends: [-1, 0], to: 5.2 },
  { f: west(YARD.z0), a0: YARD.x0, a1: YARD.x1, ends: [0, 0], to: 5.2, openings: YARD_WEST },
  { f: south(YARD.x0), a0: YARD.z0, a1: YARD.z1, ends: [-1, 0], to: 5.2, openings: YARD_SOUTH },
  // Campus-south street; entrance 2391, then 600 and 306 in the bay
  { f: south(MAIN.x0), a0: MAIN.z0, a1: SOUTH_BAY.z0, ends: [0, 0], to: MAIN_TOP.frieze, upper: true, openings: [
    ...[-248.1, -251.0, -254.1, -258.1].map((a) => square(a)), panel(-248.1, { fill: GLASS }), door(-251.1),
    shutter(-254.3, 1.6, 3.9, 0.22, 'round'), shutter(-258.7, 1.6, 3.9, 0.22, 'round')] },
  { f: west(SOUTH_BAY.z0), a0: SOUTH_BAY.x, a1: MAIN.x0, ends: [0, -1], to: 5.3 },
  { f: south(SOUTH_BAY.x), a0: SOUTH_BAY.z0, a1: SOUTH_BAY.z1, ends: [-1, 1], to: 5.3, openings: [SOUTH_DOOR] },
  { f: east(SOUTH_BAY.z1), a0: SOUTH_BAY.x, a1: MAIN.x0, ends: [0, -1], to: 5.3 },
  { f: south(MAIN.x0), a0: SOUTH_BAY.z1, a1: MAIN.z1, ends: [0, 1], to: MAIN_TOP.frieze, upper: true, openings: [LOADING] },
];

// A plaster wall with its openings cut out and dressed
function skin(b, f, a0, a1, y0, y1, openings = []) {
  const [from, to] = f.dir > 0 ? [a0, a1] : [a1, a0];
  wall(b, PLASTER, f.at(from), f.at(to), y0, y1, openings.map(({ frame, sill, dress, a, ...o }) => ({ ...o, at: (a - from) * f.dir, reveal: STONE })));
  for (const o of openings) {
    if (o.frame) surround(b, f, o);
    o.dress?.(b, f, o);
  }
}

// How much of a band between y0 and y1 an opening and its surround take out
function gapOf(o, y0, y1) {
  const frame = o.frame ?? 0, top = o.y + o.h + frame;
  if (o.y - (o.sill ? frame : 0) >= y1 || top <= y0) return null;
  let half = o.w / 2 + frame;
  const spring = o.y + o.h - o.w / 2;
  if (o.arch && y1 > spring) half = Math.sqrt(Math.max(0, half ** 2 - (Math.min(y1, top) - spring) ** 2)); // its ends tuck in behind the curve
  return [o.a - half, o.a + half];
}

// A level band standing on a wall, stopping at the openings
function band(b, layer, { f, a0, a1, ends, openings = [] }, [y0, y1, out]) {
  const lo = a0 + ends[0] * out, hi = a1 + ends[1] * out;
  const gaps = openings.map((o) => gapOf(o, y0, y1)).filter(Boolean).sort((p, q) => p[0] - q[0]);
  let start = lo;
  for (const [g0, g1] of [...gaps, [hi, hi]]) {
    if (g0 - start > 0.005) block(b, layer, f, start, g0, y0, y1, out);
    start = Math.max(start, g1);
  }
}

function lowerWalls(b) {
  for (const run of RUNS) {
    if (run.to) skin(b, run.f, run.a0, run.a1, START, run.to, run.openings);
    band(b, RED, run, BASE);
    band(b, RED, run, BASE_CAP);
    if (run.lower !== false) band(b, STONE, run, LOWER);
    if (run.upper) band(b, STONE, run, UPPER);
  }
}

// ---------- the walls above ----------
// The stone cap, the red frieze with its diamond joints, and the dark strip
// between the rafters. tops: that strip's height at each end.
function crown(b, f, a0, a1, ends, { frieze, soffit }, tops = [soffit + BLOCKING, soffit + BLOCKING]) {
  band(b, STONE, { f, a0, a1, ends }, [frieze - CAP.h, frieze, CAP.out]);
  rect(b, RED, f, a0, a1, frieze, soffit);
  lattice(b, STONE, f, a0, a1, frieze, soffit, 0.012, { step: 1.0, rows: 3, w: 0.025 });
  b.quad(TIMBER, point(f, a0, soffit), point(f, a1, soffit), point(f, a1, tops[1]), point(f, a0, tops[0]), f.out);
}

function upperWalls(b) {
  // Over the south bay, whose cornice hides the foot of this piece
  skin(b, south(MAIN.x0), SOUTH_BAY.z0, SOUTH_BAY.z1, 5.8, MAIN_TOP.frieze, [square(-244.95), square(-243.6)]);
  // Toward the yard, from the ground up
  skin(b, west(MAIN.z0), MAIN.x0, TOWER.x0, START, MAIN_TOP.frieze, [panel(189.0, { y: 7.35, w: 0.9, h: 0.9 })]);
  skin(b, south(TOWER.x0), TOWER.z0, TOWER.z1, START, TOWER_TOP.frieze);
  skin(b, west(TOWER.z0), TOWER.x0, TOWER.x1, START, TOWER_TOP.frieze, [latticeWindow(201.0, 8.2, 0.6, 1.0)]);

  const M = MAIN_TOP, T = TOWER_TOP;
  crown(b, east(MAIN.z1), MAIN.x0, NOTCH.x, [0, 0], M);
  crown(b, north(NOTCH.x), NOTCH.z, MAIN.z1, [0, 1], M);
  crown(b, east(NOTCH.z), NOTCH.x, MAIN.x1, [1, 0], M);
  crown(b, north(MAIN.x1), NORTH_BAY.z1, NOTCH.z, [0, 1], M);
  // The bay stands 0.3 m out, where the sloping eaves are already lower
  const atWall = M.soffit + BLOCKING, atBay = M.soffit + 0.17;
  crown(b, east(NORTH_BAY.z1), MAIN.x1, NORTH_BAY.x, [1, 0], M, [atWall, atBay]);
  crown(b, north(NORTH_BAY.x), NORTH_BAY.z0, NORTH_BAY.z1, [-1, 1], M, [atBay, atBay]);
  crown(b, west(NORTH_BAY.z0), MAIN.x1, NORTH_BAY.x, [1, 0], M, [atWall, atBay]);
  crown(b, south(MAIN.x0), MAIN.z0, MAIN.z1, [-1, 1], M);
  crown(b, west(MAIN.z0), MAIN.x0, TOWER.x0, [0, 0], M);
  crown(b, north(TOWER.x1), TOWER.z0, TOWER.z1, [-1, 0], T);
  crown(b, west(TOWER.z0), TOWER.x0, TOWER.x1, [0, 0], T);
  crown(b, south(TOWER.x0), TOWER.z0, TOWER.z1, [-1, 0], T);
  // Over the main roof only the frieze shows
  rect(b, RED, east(TOWER.z1), TOWER.x0, TOWER.x1, T.frieze, T.soffit);
  lattice(b, STONE, east(TOWER.z1), TOWER.x0, TOWER.x1, T.frieze, T.soffit, 0.012, { step: 1.0, rows: 3, w: 0.025 });
  rect(b, TIMBER, east(TOWER.z1), TOWER.x0, TOWER.x1, T.soffit, T.soffit + BLOCKING);
}

// ---------- the yard ----------
function yard(b) {
  const { x0, x1, z0, z1, thick, top } = YARD, C = COURT, out = UPPER[2];
  // Inner faces: the same arches, without surrounds or gates
  const seen = (openings) => openings.filter((o) => o.fill === null).map((o) => ({ ...o, depth: 0.002, frame: 0, dress: null }));
  skin(b, north(C.x0), C.z0, z1, START, 5.2, seen(YARD_SOUTH));
  skin(b, east(C.z0), C.x0, C.x1, START, 5.2, seen(YARD_WEST));
  skin(b, south(C.x1), C.z0, TOWER.z0, START, 5.2);
  // Coping, level with the upper band
  const cope = (xa, xb, za, zb) => b.box(STONE, xa, xb, UPPER[0], top, za, zb, { bottom: true });
  cope(x0 - out, C.x0 + out, z0 - out, z1);
  cope(C.x0 + out, x1 + out, z0 - out, C.z0 + out);
  cope(C.x1 - out, x1 + out, C.z0 + out, TOWER.z0);
  // Paving, and the sills of the three gates
  b.flat('paving', COURT_RING, 0.03);
  for (const o of YARD_SOUTH) b.flat('paving', rectangle(x0, C.x0, o.a - o.w / 2, o.a + o.w / 2), 0.03);
  const g = YARD_WEST[0];
  b.flat('paving', rectangle(g.a - g.w / 2, g.a + g.w / 2, z0, z0 + thick), 0.03);
}

// ---------- the roofs ----------
// The edges of an outline that runs with the outside on its right
const edgesOf = (ring) => ring.map((p, i) => {
  const q = ring[(i + 1) % ring.length], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const d = [(q[0] - p[0]) / length, (q[1] - p[1]) / length];
  return { p, q, d, out: [-d[1], d[0]], length };
});
// A right-angled outline moved out (or in) by `by`, corners kept square
const grow = (ring, by) => edgesOf(ring).map(({ p, out }, i, all) => {
  const before = all[(i + all.length - 1) % all.length].out;
  return [p[0] + (out[0] + before[0]) * by, p[1] + (out[1] + before[1]) * by];
});

// A rafter tail under the eaves. n: the way out; reach: how far out the roof's edge is that way
function rafter(b, [x, z], n, yWall, drop, reach = EAVE.depth) {
  const d = [-n[1], n[0]], w = EAVE.width / 2, h = EAVE.rafter, end = reach - 0.05;
  const at = (t, side, dy) => [x + n[0] * t + d[0] * side * w, yWall - (drop * t) / reach + dy, z + n[1] * t + d[1] * side * w];
  for (const side of [-1, 1]) b.quad(TIMBER, at(0, side, -h), at(end, side, -h), at(end, side, 0), at(0, side, 0), [d[0] * side, 0, d[1] * side]);
  b.quad(TIMBER, at(0, -1, -h), at(0, 1, -h), at(end, 1, -h), at(end, -1, -h), [0, -1, 0]);
  b.quad(TIMBER, at(end, -1, -h), at(end, 1, -h), at(end, 1, 0), at(end, -1, 0), [n[0], 0, n[1]]);
}

// Tiles from the eaves' edge up to a crest `inset` in from the walls, a boarded
// underside, an edge board, and rafter tails. hidden: where no rafter shows.
// Returns the crest's outline.
function hippedRoof(b, ring, { wall: yWall, crest, inset }, hidden = () => false) {
  const n = ring.length, slope = (crest - yWall) / inset, drop = EAVE.depth * slope, yEdge = yWall - drop;
  const run = Math.hypot(inset + EAVE.depth, crest - yEdge), under = yWall - EAVE.thick;
  const outer = grow(ring, EAVE.depth), inner = grow(ring, -inset), edges = edgesOf(ring);
  // Outward corner where the way round turns toward the building
  const outward = (i) => { const p = edges[(i + n - 1) % n].d, q = edges[i % n].d; return p[0] * q[1] - p[1] * q[0] < 0; };
  edges.forEach(({ p, q, d, out, length }, i) => {
    const j = (i + 1) % n, A = outer[i], B = outer[j], C = inner[j], D = inner[i];
    const tile = ([x, z], y, v) => [x, y, z, x * d[0] + z * d[1], v];
    b.quad('roof', tile(A, yEdge, 0), tile(B, yEdge, 0), tile(C, crest, run), tile(D, crest, run), [out[0] * slope, 1, out[1] * slope]);
    const at = ([x, z], y) => [x, y, z];
    b.quad(TIMBER, at(p, under), at(q, under), at(B, yEdge - EAVE.thick), at(A, yEdge - EAVE.thick), [-out[0] * slope, -1, -out[1] * slope]);
    b.quad(TIMBER, at(A, yEdge - EAVE.thick), at(B, yEdge - EAVE.thick), at(B, yEdge), at(A, yEdge), [out[0], 0, out[1]]);
    // Rafters keep clear of an inward corner, where the next wall's eaves cross theirs
    const s0 = outward(i) ? 0.3 : 0.9, s1 = length - (outward(j) ? 0.3 : 0.9), count = Math.round((s1 - s0) / EAVE.spacing);
    for (let k = 0; k <= count; k++) {
      const s = s0 + ((s1 - s0) * k) / Math.max(1, count), spot = [p[0] + d[0] * s, p[1] + d[1] * s];
      if (!hidden(spot)) rafter(b, spot, out, under, drop);
    }
    if (!outward(i)) return;
    const before = edges[(i + n - 1) % n].out; // and one runs out along the hip
    rafter(b, p, [(out[0] + before[0]) / Math.SQRT2, (out[1] + before[1]) / Math.SQRT2], under, drop, EAVE.depth * Math.SQRT2);
  });
  return inner;
}

function roofs(b) {
  // The main roof runs on into the tower, so its corner shows past the tower's north face, as in the photograph
  const well = hippedRoof(b, MAIN_RING, MAIN_TOP, ([x, z]) => z < MAIN.z0 + 0.01 && x > TOWER.x0 - 0.1);
  for (const { p, q, out } of edgesOf(well)) {
    b.quad(PLASTER, [p[0], MAIN_TOP.wall, p[1]], [q[0], MAIN_TOP.wall, q[1]], [q[0], MAIN_TOP.crest, q[1]], [p[0], MAIN_TOP.crest, p[1]], [-out[0], 0, -out[1]]);
  }
  b.flat('gravel', well, MAIN_TOP.wall);
  b.flat('roof', hippedRoof(b, TOWER_RING, TOWER_TOP), TOWER_TOP.crest); // all but a point
}

// ---------- small things ----------
// The cornice over an entrance bay, back to the wall `deep` behind its front
function cornice(b, f, a0, a1, deep, westEnd) {
  for (const [y0, y1, out] of CORNICE) block(b, STONE, f, a0 - (westEnd ?? out), a1 + out, y0, y1, out, -deep);
}

function medallion(b, f, a, y) {
  const ring = (r, o) => circle(a, y, r, 12).map(([s, t]) => point(f, s, t, o));
  const back = ring(0.18, 0), front = ring(0.18, 0.04), middle = ring(0.1, 0.055), c = point(f, a, y, 0.04), m = point(f, a, y, 0.055);
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12, turn = ((i + 0.5) / 12) * Math.PI * 2, cos = Math.cos(turn);
    b.quad(STONE, back[i], back[j], front[j], front[i], [f.axis[0] * cos, -Math.sin(turn), f.axis[2] * cos]); // circle() turns downward here
    b.tri(STONE, front[i], front[j], c, f.out);
    b.tri(PLASTER, middle[i], middle[j], m, f.out);
  }
}

// An iron lantern hanging from a bracket just under the upper band
function lantern(b, f, a) {
  const [x, z] = f.at(a, 0.55), y = 4.05, arm = 4.92;
  block(b, IRON, f, a - 0.12, a + 0.12, 4.5, 5.05, 0.04);
  block(b, IRON, f, a - 0.02, a + 0.02, arm, arm + 0.05, 0.57, 0.04);
  b.box(IRON, x - 0.015, x + 0.015, y + 0.8, arm, z - 0.015, z + 0.015);
  b.cylinder(IRON, x, z, 0.22, y + 0.64, y + 0.82, { sides: 6, r1: 0.04 });
  b.cylinder('lanternGlass', x, z, 0.16, y + 0.12, y + 0.64, { sides: 6, r1: 0.2 });
  for (const [px, pz] of circle(x, z, 0.185, 6)) b.box(IRON, px - 0.012, px + 0.012, y + 0.12, y + 0.64, pz - 0.012, pz + 0.012);
  b.cylinder(IRON, x, z, 0.05, y, y + 0.12, { sides: 6, r1: 0.17 });
  b.flat(IRON, circle(x, z, 0.05, 6), y, -1);
}

function details(b) {
  cornice(b, south(SOUTH_BAY.x), SOUTH_BAY.z0, SOUTH_BAY.z1, MAIN.x0 - SOUTH_BAY.x);
  cornice(b, north(NORTH_BAY.x), NORTH_BAY.z0, NORTH_BAY.z1, NORTH_BAY.x - MAIN.x1, 0.03); // the downpipe stands at its west end
  for (const k of [-1, 1]) {
    medallion(b, south(SOUTH_BAY.x), SOUTH_DOOR.a + k * 1.45, 4.6);
    medallion(b, north(NORTH_BAY.x), NORTH_DOOR.a + k * 1.5, 4.6);
  }
  for (const a of [-243.5, -254.5, -265.5]) lantern(b, north(MAIN.x1), a);
  // Downpipes: the northeast notch, the tower's corner with the north bay, the main block's southwest corner
  for (const [x, z, top] of [[NOTCH.x + 0.16, NOTCH.z + 0.16, 10.7], [TOWER.x1 + 0.16, TOWER.z1 - 0.1, 10.55], [MAIN.x0 - 0.16, MAIN.z0 + 0.15, 10.65]]) {
    b.cylinder(METAL, x, z, 0.05, 0, top, { sides: 8, cap: false });
  }
  b.sign('915', [MAIN.x0, -241.35], [MAIN.x0, -240.7], 3.95, 4.45, NUMBER, true, 'sans'); // between the bay and the loading door
}

// ---------- walking ----------
// The yard's walls are closed across their gates. The south bay (0.1 m) and the
// recesses in the entrances do not change what blocks.
function collision(b) {
  const { x0, x1, z0, z1, top } = YARD, C = COURT;
  return [
    boxSolid(b, MAIN.x0, MAIN.x1, MAIN.z0, NOTCH.z, -Infinity, MAIN_TOP.crest),
    boxSolid(b, MAIN.x0, NOTCH.x, NOTCH.z, MAIN.z1, -Infinity, MAIN_TOP.crest),
    boxSolid(b, MAIN.x1, NORTH_BAY.x, NORTH_BAY.z0, NORTH_BAY.z1, -Infinity, MAIN_TOP.soffit),
    boxSolid(b, TOWER.x0, TOWER.x1, TOWER.z0, TOWER.z1, -Infinity, TOWER_TOP.crest),
    boxSolid(b, x0, C.x0, z0, z1, -Infinity, top),
    boxSolid(b, C.x0, x1, z0, C.z0, -Infinity, top),
    boxSolid(b, C.x1, x1, C.z0, TOWER.z0, -Infinity, top),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'blocked') => passage(b, `Cinematic Arts Building D, ${name}`, from, to, 0, kind);
  return [
    go('north lane', [206.5, -236], [206.5, -266], 'open'),
    ...YARD_SOUTH.map(({ a }, i) => go(`south yard gate ${i + 1}`, [YARD.x0 - 1, a], [COURT.x0 + 1, a])),
    go('west yard gate', [YARD_WEST[0].a, YARD.z0 - 1], [YARD_WEST[0].a, COURT.z0 + 1]),
    go('south doors', [SOUTH_BAY.x - 1, SOUTH_DOOR.a], [MAIN.x0 + 1, SOUTH_DOOR.a]),
    go('north doors', [NORTH_BAY.x + 1, NORTH_DOOR.a], [MAIN.x1 - 1, NORTH_DOOR.a]),
    go('loading door', [MAIN.x0 - 1, LOADING.a], [MAIN.x0 + 1, LOADING.a]),
  ];
}

export function buildCinemaScx({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  lowerWalls(b);
  upperWalls(b);
  yard(b);
  roofs(b);
  details(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const outline = scene(FOOTPRINT);
  return {
    height: MAIN_TOP.crest,
    collision: collision(b),
    // The whole ground plan first, so no surveyed tree stands inside; nothing over the yard
    roofs: [{ height: 0.1, ring: outline }, { height: MAIN_TOP.crest, ring: scene(MAIN_RING) }, { height: TOWER_TOP.crest, ring: scene(TOWER_RING) }],
    paved: [scene(COURT_RING)], // no grass in the yard
    passages: passages(b),
    minimap: [outline],
  };
}
