// Redstone Stages 1 and 2 (USC code SCE, 905 on the street): the two sound
// stages of the School of Cinematic Arts, one plaster box under a hipped tile
// roof. Stage 2 is the west half, stage 1 the east half. The rest of the
// complex, its courtyard and its lane gateways are in cinema.js. What the
// numbers rest on:
//   * measured: the plan (USC's footprint, turned onto the campus grid), the
//     doors' places (USC entrances 281, 932, 2392, 2393), and the roof's ridge
//     (LiDAR: 15.5 m);
//   * read off five street photographs (reference/building-photos/usc-SCE), good
//     to about 0.3 to 0.5 m: every course, opening, panel and canopy.
// Guesses:
//   * both stage doors shut (photographs show one open, one shut), and the
//     arch in the middle of each long side shut;
//   * the widths of the two latticed windows, the size of the frieze's diamonds,
//     and the size of the stone blocks on the east wall;
//   * the north wall's east half, mirrored from its west half;
//   * flat panels for the canopies' carving, plain rings for the medallions;
//   * all colors, by eye.
// Simplified: the real roof breaks at the notched northwest corner, with a
// valley; here it runs on unbroken and the notch has a flat soffit. Downpipes
// go straight up into the soffit instead of bending out to the gutter.
// Left out: hedges, potted palms, the stage doors' motors, and the downpipes at
// the building's outer corners. All doors are shut.
import { Builder, rectangle } from './kit.js';
import { wall, openingOutline } from './kit-walls.js';
import { ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const PLASTER = 'stucco', STONE = 'stuccoStone', RED = 'redStone', DARK = 'timberBrown', IRON = 'darkFrame';

// ---------- plan and heights ----------
// Campus-grid meters: x toward campus north, z toward campus east
const X0 = 185.7, X1 = 204.7, Z0 = -227.3, Z1 = -192.3;
const NOTCH = { x: 201.58, z: -225.97 }; // the northwest corner stands back to here
const FOOTPRINT = [[X0, Z0], [X0, Z1], [X1, Z1], [X1, NOTCH.z], [NOTCH.x, NOTCH.z], [NOTCH.x, Z0]];

const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under a door
const FRIEZE = 9.3; // plaster below, the red frieze above
const LATTICE = { y0: 9.32, y1: 10.82, pitch: 0.75, width: 0.03, out: 0.015 }; // two rows of diamonds, a plain board above
const ROOF = { overhang: 1.3, edge: 10.6, ridge: 15.5 };
const SOFFIT = { wall: 11.1, edge: 10.45 };
const FALL = (SOFFIT.wall - SOFFIT.edge) / ROOF.overhang; // the soffit's drop per meter out
const RAFTER = { spacing: 0.85, width: 0.14, height: 0.2, reach: 1.24 };

// Bands round the building, standing `out` proud of the walls
const BASE = { layer: RED, y0: START, y1: 0.9, out: 0.06 };
const LOWER = { layer: STONE, y0: 2.85, y1: 2.97, out: 0.06 };
const MIDDLE = { layer: STONE, y0: 5.2, y1: 5.4, out: 0.05 };
const CORNICE = { layer: STONE, y0: 9.05, y1: FRIEZE, out: 0.12 };

// ---------- helpers ----------
// Every wall is drawn in its own axes: s along it from its left end as seen from
// outside, y up, and the distance out of it. run: its two ends, left to right.
const face = (b, [from, to]) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
const lengthOf = ([from, to]) => Math.hypot(to[0] - from[0], to[1] - from[1]);

// A flat convex shape on a wall. points: [[s, y], ...]
function flatShape(f, layer, points, out) {
  for (let i = 1; i < points.length - 1; i++) f.tri(layer, [...points[0], out], [...points[i], out], [...points[i + 1], out], [0, 0, 1]);
}

// A straight strip on a wall between two points of it
function strip(f, layer, [s0, y0], [s1, y1], width, out) {
  const long = Math.hypot(s1 - s0, y1 - y0), ds = (-(y1 - y0) / long) * (width / 2), dy = ((s1 - s0) / long) * (width / 2);
  flatShape(f, layer, [[s0 - ds, y0 - dy], [s1 - ds, y1 - dy], [s1 + ds, y1 + dy], [s0 + ds, y0 + dy]], out);
}

// What is left of a convex shape on the side of a line where ns s + ny y <= limit
function cutBy(points, ns, ny, limit) {
  const out = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], a = ns * p[0] + ny * p[1] - limit, c = ns * q[0] + ny * q[1] - limit;
    if (a <= 0) out.push(p);
    if (a * c < 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - c), p[1] + ((q[1] - p[1]) * a) / (a - c)]);
  });
  return out;
}

// Thin diagonal strips both ways over a convex shape, cut off at its edges.
// pitch: how wide (and high) each diamond is
function lattice(f, layer, shape, { pitch, width, out }) {
  const n = Math.SQRT1_2, step = pitch * n;
  const mid = [0, 1].map((k) => (Math.min(...shape.map((p) => p[k])) + Math.max(...shape.map((p) => p[k]))) / 2);
  for (const ny of [n, -n]) {
    const zero = n * mid[0] + ny * mid[1], across = shape.map((p) => n * p[0] + ny * p[1] - zero);
    for (let k = Math.ceil(Math.min(...across) / step); k * step <= Math.max(...across); k++) {
      const c = zero + k * step;
      flatShape(f, layer, cutBy(cutBy(shape, n, ny, c + width / 2), -n, -ny, width / 2 - c), out);
    }
  }
}
const oblong = (s0, s1, y0, y1) => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];

// A band along a wall `length` long. lo, hi: how much further it runs at its two
// ends; back: where it starts, measured out of the wall; cuts: [[s0, s1], ...] left open
function band(f, length, { layer, y0, y1, out }, { lo = 0, hi = 0, back = 0, cuts = [] } = {}) {
  let start = -lo;
  for (const [c0, c1] of [...[...cuts].sort((p, q) => p[0] - q[0]), [length + hi, Infinity]]) {
    if (c0 - start > 0.02) f.box(layer, start, c0, y0, y1, back, out, { skip: 'back', bottom: true });
    start = c1;
  }
}

// The four bands of one wall. turn: 1 where the wall ends at an outside corner,
// and its bands run on to meet the next wall's; 0 at an inside corner
function bands(f, length, { turn = 1, base = [], lower = [] } = {}) {
  for (const [course, cuts] of [[BASE, base], [LOWER, lower], [MIDDLE, []], [CORNICE, []]]) band(f, length, course, { hi: turn * course.out, cuts });
}

// The red frieze over a whole wall, with its pale diamonds
function frieze(f, length) {
  wall(f, RED, [0, 0], [length, 0], FRIEZE, SOFFIT.wall + 0.02);
  lattice(f, STONE, oblong(0, length, LATTICE.y0, LATTICE.y1), LATTICE);
}

// A raised surround round an opening or a blank panel o = { at, y, w, h, arch }:
// its front and both its edges. sill: also along the bottom
function surround(f, o, width, { from = 0, proud = 0.05, sill = false } = {}) {
  const under = sill ? width : 0, out = from + proud;
  const inner = openingOutline(o), outer = openingOutline({ ...o, y: o.y - under, w: o.w + width * 2, h: o.h + width + under });
  const p = ([s, y], t) => [s, y, t];
  for (let i = sill ? 0 : 1; i < inner.length; i++) {
    const j = (i + 1) % inner.length;
    const away = [(inner[i][0] + inner[j][0]) / 2 - o.at, (inner[i][1] + inner[j][1]) / 2 - (o.y + o.h / 2), 0];
    f.quad(STONE, p(inner[i], out), p(outer[i], out), p(outer[j], out), p(inner[j], out), [0, 0, 1]);
    f.quad(STONE, p(outer[i], from), p(outer[j], from), p(outer[j], out), p(outer[i], out), away);
    f.quad(STONE, p(inner[i], from), p(inner[j], from), p(inner[j], out), p(inner[i], out), away.map((v) => -v));
  }
}

// Blank framed panels, all alike, at several places along a wall
const LOW_PANEL = { y: 1.2, h: 1.0 };
const HIGH_PANEL = { y: 7.575, h: 1.05, w: 0.9 }; // middle at 8.1
const panels = (f, places, panel) => places.forEach((at) => surround(f, { at, ...panel }, 0.13, { sill: true }));

// Where the lower course lifts over a blank arch: a round hood on the arch's own
// center, ending inside the level course. Returns the stretch to leave out of that course.
function hood(f, arch, crown) {
  const spring = arch.y + arch.h - arch.w / 2, r1 = crown - spring, r0 = r1 - (LOWER.y1 - LOWER.y0), steps = 16;
  const a0 = Math.asin((LOWER.y0 - spring) / r0);
  const p = (i, r, t) => { const a = a0 + ((Math.PI - 2 * a0) * i) / steps; return [arch.at + Math.cos(a) * r, spring + Math.sin(a) * r, t]; };
  for (let i = 0; i < steps; i++) {
    const a = a0 + ((Math.PI - 2 * a0) * (i + 0.5)) / steps, away = [Math.cos(a), Math.sin(a), 0];
    f.quad(STONE, p(i, r0, LOWER.out), p(i, r1, LOWER.out), p(i + 1, r1, LOWER.out), p(i + 1, r0, LOWER.out), [0, 0, 1]);
    f.quad(STONE, p(i, r1, 0), p(i + 1, r1, 0), p(i + 1, r1, LOWER.out), p(i, r1, LOWER.out), away);
    f.quad(STONE, p(i, r0, 0), p(i + 1, r0, 0), p(i + 1, r0, LOWER.out), p(i, r0, LOWER.out), away.map((v) => -v));
  }
  const half = Math.cos(a0) * r0;
  return [arch.at - half, arch.at + half];
}

// A round medallion: a raised ring round a flat disc
function medallion(f, s, y, r, proud, from = 0) {
  const sides = 24, r0 = r * 0.76, out = from + proud, disc = from + proud * 0.4;
  const p = (i, radius, t) => { const a = (i / sides) * Math.PI * 2; return [s + Math.cos(a) * radius, y + Math.sin(a) * radius, t]; };
  for (let i = 0; i < sides; i++) {
    const a = ((i + 0.5) / sides) * Math.PI * 2, away = [Math.cos(a), Math.sin(a), 0];
    f.quad(STONE, p(i, r0, out), p(i, r, out), p(i + 1, r, out), p(i + 1, r0, out), [0, 0, 1]);
    f.quad(STONE, p(i, r, from), p(i + 1, r, from), p(i + 1, r, out), p(i, r, out), away);
    f.quad(STONE, p(i, r0, disc), p(i + 1, r0, disc), p(i + 1, r0, out), p(i, r0, out), away.map((v) => -v));
    f.tri(STONE, [s, y, disc], p(i, r0, disc), p(i + 1, r0, disc), [0, 0, 1]);
  }
}

// A square downpipe, clear of the cornice, up into the soffit
const downpipe = (f, s) => f.box(DARK, s - 0.06, s + 0.06, START, SOFFIT.wall - 0.07, 0.13, 0.25);

// ---------- the middle bay of each long side ----------
// A portal standing proud of the wall with a shut arched door, a stone sill on
// top of it, and a tall latticed window above
const PORTAL_TOP = 5.5;
const SOUTH_BAY = { at: 17.5, w: 3.7, proud: 0.15, door: { w: 2.2, h: 4.0 }, hole: { w: 3.0, h: 5.0 }, window: { w: 3.0, y: 5.8, h: 3.0 } }; // z -209.8, entrance 281
const NORTH_BAY = { at: 17.5, w: 3.2, proud: 0.2, door: { w: 2.0, h: 3.6 }, hole: { w: 2.6, h: 4.6 }, window: { w: 2.6, y: 5.8, h: 2.9 } }; // z -209.8, entrance 932
const DOOR_FRAME = 0.3;

// What the bay cuts out of the wall behind it: room for the door's recess, and the window
const bayOpenings = ({ at, hole, window }) => [
  { at, y: 0, ...hole, fill: null, depth: 0.005, reveal: PLASTER },
  { at, ...window, depth: 0.3, fill: 'glassLight', reveal: STONE },
];
const bayCut = ({ at, hole }) => [at - hole.w / 2, at + hole.w / 2]; // bands must not cross the door's recess

function middleBay(f, { at, w, proud, door, window }) {
  const s0 = at - w / 2, s1 = at + w / 2, arch = { at, y: 0, ...door, arch: 'round' };
  wall(f, PLASTER, [s0, 0], [s1, 0], START, PORTAL_TOP, [
    { ...arch, at: w / 2, depth: 0.45, fill: 'glassLight', reveal: STONE, bars: { across: 2, up: 3 }, barLayer: IRON, barWidth: 0.04 },
  ], { inset: -proud });
  for (const [s, way] of [[s0, -1], [s1, 1]]) {
    f.quad(PLASTER, [s, START, 0], [s, START, proud], [s, PORTAL_TOP, proud], [s, PORTAL_TOP, 0], [way, 0, 0]);
    const inner = at + way * (door.w / 2 + DOOR_FRAME), outer = s + way * BASE.out;
    f.box(RED, Math.min(inner, outer), Math.max(inner, outer), START, BASE.y1, 0, proud + BASE.out, { skip: 'back' });
  }
  surround(f, arch, DOOR_FRAME, { from: proud, proud: BASE.out });
  f.box(STONE, s0 - 0.1, s1 + 0.1, PORTAL_TOP, PORTAL_TOP + 0.2, 0, proud + 0.17, { skip: 'back', bottom: true });
  surround(f, { at, ...window }, 0.22, { sill: true });
  lattice(f, IRON, oblong(at - window.w / 2, at + window.w / 2, window.y, window.y + window.h), { pitch: 0.5, width: 0.05, out: -0.25 });
}

// ---------- south wall: the stage doors (s = z + 227.3) ----------
const LEAF = { top: 4.65, out: 0.2 };
const STAGES = [ // s0, s1: the opening; outer: the way toward the building's end
  { s0: 2.0, s1: 7.1, outer: -1, canopy: [0.6, 12.6] }, // stage 2, z -225.3 to -220.2
  { s0: 27.9, s1: 33.0, outer: 1, canopy: [22.4, 34.4] }, // stage 1, z -199.4 to -194.3
];
const SIDE_DOORS = [14.0, 21.0].map((at) => ({ at, y: 0, w: 1.1, h: 2.5, depth: 0.12, fill: 'frame', reveal: STONE })); // z -213.3 and -206.3, entrances 2392 and 2393
const SIDE_FRAME = 0.2;

// A sliding leaf, shut: plaster-colored panels in a steel frame, the two middle rows cross-braced
function stageDoor(f, { s0, s1, outer }) {
  const { top, out } = LEAF, half = 0.05, n = 4;
  f.box(PLASTER, s0, s1, START, top, 0, out, { skip: 'back' });
  const S = (i) => s0 + half + ((s1 - s0 - half * 2) * i) / n, Y = (i) => half + ((top - half * 2) * i) / n;
  for (let i = 0; i <= n; i++) {
    f.box(IRON, S(i) - half, S(i) + half, 0, top, out, out + 0.06, { skip: 'back' });
    f.box(IRON, s0, s1, Y(i) - half, Y(i) + half, out, out + 0.05, { skip: 'back', bottom: true });
  }
  for (let i = 0; i < n; i++) for (const j of [1, 2]) {
    strip(f, IRON, [S(i), Y(j)], [S(i + 1), Y(j + 1)], 0.07, out + 0.03);
    strip(f, IRON, [S(i), Y(j + 1)], [S(i + 1), Y(j)], 0.07, out + 0.03);
  }
  // The rail it slides on, from its outer edge to 4.6 m past its inner one, and two hangers
  const rail = outer < 0 ? [s0, s1 + 4.6] : [s0 - 4.6, s1];
  f.box(DARK, ...rail, 4.85, 5.1, 0, 0.28, { skip: 'back', bottom: true });
  for (const s of [s0 + 0.6, s1 - 0.6]) f.box(DARK, s - 0.12, s + 0.12, top, 4.85, 0.06, 0.2);
}

// The stone canopy over a stage door, on four pairs of consoles
const CANOPY = { y0: 6.6, y1: 7.6, out: 0.6, foot: 6.0 };
function canopy(f, s0, s1) {
  const { y0, y1, out, foot } = CANOPY;
  f.box(STONE, s0, s1, y0 + 0.1, y1 - 0.1, 0, out, { skip: 'back top' });
  f.box(STONE, s0 - 0.04, s1 + 0.04, y0, y0 + 0.18, 0, out + 0.04, { skip: 'back', bottom: true });
  f.box(STONE, s0 - 0.07, s1 + 0.07, y1 - 0.18, y1, 0, out + 0.07, { skip: 'back', bottom: true });
  for (let i = 0; i < 4; i++) {
    const pair = s0 + 0.75 + ((s1 - s0 - 1.5) * i) / 3;
    f.box(STONE, pair - 0.55, pair + 0.55, y0 + 0.28, y1 - 0.28, out, out + 0.03, { skip: 'back', bottom: true }); // for the carving
    for (const s of [pair - 0.25, pair + 0.25]) {
      const a = s - 0.1, c = s + 0.1, low = 0.18, high = 0.5;
      f.quad(STONE, [a, foot, low], [c, foot, low], [c, y0, high], [a, y0, high], [0, -(high - low), y0 - foot]);
      f.quad(STONE, [a, foot, 0], [c, foot, 0], [c, foot, low], [a, foot, low], [0, -1, 0]);
      for (const [e, way] of [[a, -1], [c, 1]]) f.quad(STONE, [e, foot, 0], [e, foot, low], [e, y0, high], [e, y0, 0], [way, 0, 0]);
    }
  }
}

function southWall(b) {
  const run = [[X0, Z0], [X0, Z1]], f = face(b, run), length = lengthOf(run), bay = SOUTH_BAY;
  wall(f, PLASTER, [0, 0], [length, 0], START, FRIEZE, [...bayOpenings(bay), ...SIDE_DOORS]);
  const cut = bayCut(bay);
  bands(f, length, { base: [cut, ...SIDE_DOORS.map((o) => [o.at - o.w / 2 - SIDE_FRAME, o.at + o.w / 2 + SIDE_FRAME])], lower: [cut] });
  frieze(f, length);
  middleBay(f, bay);
  for (const way of [-1, 1]) medallion(f, bay.at + way * 1.35, 4.6, 0.2, 0.06, bay.proud);
  for (const o of SIDE_DOORS) surround(f, o, SIDE_FRAME);
  for (const stage of STAGES) {
    stageDoor(f, stage);
    canopy(f, ...stage.canopy);
  }
  for (const s of [12.9, 22.1]) downpipe(f, s); // z -214.4 and -205.2
  f.sign('905', [33.7, 0], [34.5, 0], 3.72, 4.42, '#0E0C0B', true, 'sans'); // numerals about 0.35 tall
}

// ---------- north wall, on the lane (s = -192.3 - z) ----------
const LANE_ARCH = { y: 0.9, w: 1.8, h: 2.4, arch: 'round' }, LANE_HOOD = 4.1;
const ARCH_FRAME = 0.35, ARCH_DEPTH = 0.12;

// An iron lantern hanging from a bracket on a wall
function lantern(f, s) {
  const out = 0.45, foot = 4.25, y = foot + 0.8;
  f.box('black', s - 0.08, s + 0.08, y - 0.15, y + 0.12, 0, 0.03, { skip: 'back', bottom: true });
  f.box('black', s - 0.02, s + 0.02, y, y + 0.04, 0.03, out + 0.02, { bottom: true });
  f.box('black', s - 0.015, s + 0.015, foot + 0.7, y, out - 0.015, out + 0.015);
  f.cylinder('black', s, out, 0.2, foot + 0.6, foot + 0.72, { sides: 6, r1: 0.05 });
  f.cylinder('lanternGlass', s, out, 0.15, foot + 0.12, foot + 0.6, { sides: 6, r1: 0.18 });
  f.cylinder('black', s, out, 0.05, foot, foot + 0.12, { sides: 6, r1: 0.16 });
}

function northWall(b) {
  const run = [[X1, Z1], [X1, NOTCH.z]], f = face(b, run), length = lengthOf(run), bay = NORTH_BAY;
  const arches = [5.1, 11.5, 23.5, 29.9].map((at) => ({ at, ...LANE_ARCH })); // z -197.4, -203.8, -215.8, -222.2
  wall(f, PLASTER, [0, 0], [length, 0], START, FRIEZE, [...bayOpenings(bay), ...arches.map((o) => ({ ...o, depth: ARCH_DEPTH, fill: PLASTER, reveal: STONE }))]);
  bands(f, length, { base: [bayCut(bay)], lower: [bayCut(bay), ...arches.map((o) => hood(f, o, LANE_HOOD))] });
  for (const o of arches) surround(f, o, ARCH_FRAME);
  frieze(f, length);
  middleBay(f, bay);
  panels(f, [8.3, 26.7], { ...LOW_PANEL, w: 0.7 }); // z -200.6 and -219.0
  panels(f, [6.8, 10.0, 25.0, 28.2], HIGH_PANEL); // z -199.1, -202.3, -217.3, -220.5
  for (const s of [14.3, 20.7]) medallion(f, s, 7.1, 1.0, 0.1); // z -206.6 and -213.0
  for (const s of [8.7, 26.3]) lantern(f, s); // z -201.0 and -218.6
  for (const way of [-1, 1]) downpipe(f, bay.at + way * 1.9);
}

// ---------- east wall ----------
const EAST_ARCH = { y: 1.3, w: 1.5, h: 2.1, arch: 'round' }, EAST_HOOD = 4.2;
const EAST_MIDDLE = { x0: 188.6, x1: 201.8, out: 0.12 }; // this stretch stands a little proud, up to the cornice

// Thin joint lines of coursed stone over a stretch of wall
function joints(f, s0, s1, out) {
  const rows = 5, block = 0.8, half = 0.0075, high = (LOWER.y0 - BASE.y1) / rows, line = 'birnkrantPanel';
  for (let r = 0; r < rows; r++) {
    const y = BASE.y1 + r * high;
    if (r) flatShape(f, line, oblong(s0, s1, y - half, y + half), out);
    for (let k = Math.ceil(s0 / block) - 1; k * block < s1; k++) {
      const s = k * block + (r % 2 ? block / 2 : 0);
      if (s > s0 + 0.1 && s < s1 - 0.1) flatShape(f, line, oblong(s - half, s + half, y + half, y + high - half), out);
    }
  }
}

function eastWall(b) {
  const { x0, x1, out } = EAST_MIDDLE;
  // The two ends: pale stone below the lower course, plaster above
  for (const [a, c, turn] of [[X0, x0, 0], [x1, X1, 1]]) {
    const run = [[a, Z1], [c, Z1]], f = face(b, run), length = lengthOf(run);
    wall(f, STONE, [0, 0], [length, 0], START, LOWER.y0);
    wall(f, PLASTER, [0, 0], [length, 0], LOWER.y0, FRIEZE);
    joints(f, 0, length, 0.012);
    bands(f, length, { turn });
  }

  // The stretch between them, with three blank arches
  const run = [[x0, Z1 + out], [x1, Z1 + out]], f = face(b, run), length = lengthOf(run);
  const places = [3.5, 6.6, 9.7]; // x 192.1, 195.2, 198.3
  const arches = places.map((at) => ({ at, ...EAST_ARCH }));
  wall(f, PLASTER, [0, 0], [length, 0], START, FRIEZE, arches.map((o) => ({ ...o, depth: ARCH_DEPTH, fill: 'roseMarble', reveal: STONE })));
  for (const [s, way] of [[0, -1], [length, 1]]) {
    for (const [layer, y0, y1] of [[STONE, START, LOWER.y0], [PLASTER, LOWER.y0, FRIEZE]]) f.quad(layer, [s, y0, -out], [s, y0, 0], [s, y1, 0], [s, y1, -out], [way, 0, 0]);
  }
  // The stone lies over the plaster here, 2 cm proud, and tucks in behind the arches' surrounds
  const reach = EAST_ARCH.w / 2 + ARCH_FRAME - 0.04;
  [0, ...places].forEach((at, i) => {
    const s0 = i ? at + reach : 0, s1 = i < places.length ? places[i] - reach : length;
    f.box(STONE, s0, s1, BASE.y1 - 0.02, LOWER.y0 + 0.02, 0, 0.02, { skip: 'back' });
    joints(f, s0, s1, 0.032);
  });
  const lift = arches.map((o) => hood(f, o, EAST_HOOD));
  for (const course of [BASE, LOWER, MIDDLE, CORNICE]) band(f, length, course, { lo: course.out, hi: course.out, back: -out, cuts: course === LOWER ? lift : [] });
  for (const o of arches) {
    // The surround stands on the base: it starts below the arch's own foot
    surround(f, { ...o, y: BASE.y1, h: o.y + o.h - BASE.y1 }, ARCH_FRAME);
    f.box(STONE, o.at - o.w / 2, o.at + o.w / 2, BASE.y1 - 0.02, o.y, 0, 0.05, { skip: 'back left right' }); // the sill between its legs
    lattice(f, STONE, openingOutline(o), { pitch: 0.45, width: 0.025, out: 0.015 - ARCH_DEPTH });
  }
  panels(f, places, HIGH_PANEL);

  const whole = [[X0, Z1], [X1, Z1]];
  frieze(face(b, whole), lengthOf(whole)); // level with the ends: only the wall below stands out
}

// ---------- west wall and the notched corner ----------
function westWall(b) {
  const run = [[NOTCH.x, Z0], [X0, Z0]], f = face(b, run), length = lengthOf(run);
  wall(f, PLASTER, [0, 0], [length, 0], START, FRIEZE);
  bands(f, length);
  frieze(f, length);
  const places = [197.8, 195.0, 192.1, 189.3].map((x) => NOTCH.x - x);
  panels(f, places, { ...LOW_PANEL, w: 0.6 });
  panels(f, places, HIGH_PANEL);

  // The notch: a wall facing west, then one facing north, and a downpipe between them
  for (const [side, turn] of [[[[X1, NOTCH.z], [NOTCH.x, NOTCH.z]], 0], [[[NOTCH.x, NOTCH.z], [NOTCH.x, Z0]], 1]]) {
    const g = face(b, side), long = lengthOf(side);
    wall(g, PLASTER, [0, 0], [long, 0], START, FRIEZE);
    bands(g, long, { turn });
    frieze(g, long);
  }
  b.box(DARK, NOTCH.x + 0.13, NOTCH.x + 0.25, START, SOFFIT.wall, NOTCH.z - 0.25, NOTCH.z - 0.13);
}

// ---------- roof ----------
// A rafter under the eaves, from the roof's edge line at [x, z] outward along
// [nx, nz]. loose: its inner end is in the open (over the notch), so close it
function rafter(b, [x, z], [nx, nz], reach, fall, loose = false) {
  const w = RAFTER.width / 2;
  const p = (t, side, low) => [x + nx * t - nz * side * w, SOFFIT.wall - fall * t + (low ? -RAFTER.height : 0.01), z + nz * t + nx * side * w];
  for (const side of [-1, 1]) b.quad(DARK, p(0, side, true), p(reach, side, true), p(reach, side), p(0, side), [-nz * side, 0, nx * side]);
  b.quad(DARK, p(0, -1, true), p(0, 1, true), p(reach, 1, true), p(reach, -1, true), [0, -1, 0]);
  b.quad(DARK, p(reach, -1, true), p(reach, 1, true), p(reach, 1), p(reach, -1), [nx, 0, nz]);
  if (loose) b.quad(DARK, p(0, -1, true), p(0, 1, true), p(0, 1), p(0, -1), [-nx, 0, -nz]);
}

function roof(b) {
  const o = ROOF.overhang, x0 = X0 - o, x1 = X1 + o, z0 = Z0 - o, z1 = Z1 + o;
  b.hipRoof(X0, X1, Z0, Z1, ROOF.edge, ROOF.ridge - ROOF.edge, { overhang: o, ridge: 'z' });

  // The boarded underside, sloping down and out from the walls, and flat over the notch
  const inner = (x, z) => [x, SOFFIT.wall, z], outer = (x, z) => [x, SOFFIT.edge, z], down = [0, -1, 0];
  b.quad(RED, inner(X0, Z0), inner(X0, Z1), outer(x0, z1), outer(x0, z0), down);
  b.quad(RED, inner(X1, Z0), inner(X1, Z1), outer(x1, z1), outer(x1, z0), down);
  b.quad(RED, inner(X0, Z0), inner(X1, Z0), outer(x1, z0), outer(x0, z0), down);
  b.quad(RED, inner(X0, Z1), inner(X1, Z1), outer(x1, z1), outer(x0, z1), down);
  b.flat(RED, rectangle(NOTCH.x, X1, Z0, NOTCH.z), SOFFIT.wall, -1);

  // The gutter round the edge
  const g = 0.12, y0 = ROOF.edge - 0.18, y1 = ROOF.edge;
  for (const [a, c] of [[x0 - g, x0], [x1, x1 + g]]) b.box(DARK, a, c, y0, y1, z0 - g, z1 + g, { bottom: true });
  for (const [a, c] of [[z0 - g, z0], [z1, z1 + g]]) b.box(DARK, x0, x1, y0, y1, a, c, { bottom: true });

  // Rafters, with a diagonal one at each corner
  const evenly = (from, to) => {
    const n = Math.round((to - from) / RAFTER.spacing);
    return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
  };
  for (const z of evenly(Z0 + 0.4, Z1 - 0.4)) {
    rafter(b, [X0, z], [-1, 0], RAFTER.reach, FALL);
    rafter(b, [X1, z], [1, 0], RAFTER.reach, FALL, z < NOTCH.z + 0.1);
  }
  for (const x of evenly(X0 + 0.4, X1 - 0.4)) {
    rafter(b, [x, Z0], [0, -1], RAFTER.reach, FALL, x > NOTCH.x - 0.1);
    rafter(b, [x, Z1], [0, 1], RAFTER.reach, FALL);
  }
  const d = Math.SQRT1_2;
  for (const [x, nx] of [[X0, -d], [X1, d]]) for (const [z, nz] of [[Z0, -d], [Z1, d]]) {
    rafter(b, [x, z], [nx, nz], RAFTER.reach * Math.SQRT2, FALL * d, true);
  }
}

export function buildRedstoneStages({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  southWall(b);
  northWall(b);
  eastWall(b);
  westWall(b);
  roof(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z)), o = ROOF.overhang;
  const south = (name, z) => passage(b, `Redstone Stages ${name}`, [X0 - 1.2, z], [X0 + 1.5, z], 0, 'blocked');
  return {
    height: ROOF.ridge,
    collision: [ringSolid(b, FOOTPRINT, -Infinity, ROOF.ridge)], // one closed block at the walls' outer face; every door is shut
    // The whole footprint first, so no tree stands inside it, however short; then the eaves
    roofs: [
      { height: 0.1, ring: scene(FOOTPRINT) },
      { height: SOFFIT.edge, ring: scene(rectangle(X0 - o, X1 + o, Z0 - o, Z1 + o)) },
    ],
    passages: [
      south('stage 2 door', -222.75), south('stage 1 door', -196.85), south('middle door, south', -209.8),
      south('west side door', -213.3), south('east side door', -206.3),
      passage(b, 'Redstone Stages middle door, north', [X1 + 1.2, -209.8], [X1 - 1.5, -209.8], 0, 'blocked'),
    ],
    minimap: [scene(FOOTPRINT)],
  };
}
