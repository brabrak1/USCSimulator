// School of Cinematic Arts, Building C (USC code SCC, 935 on the street): two
// sound stages in one plaster box under a hipped tile roof, the 20th Century Fox
// Soundstage in the south half and Stage 4 in the north half. A near twin of the
// Redstone Stages (redstone-stages.js), whose fronts, bands, stage doors and
// canopies are repeated here. What the numbers rest on:
//   * measured: the plan (USC's footprint, turned onto the campus grid), most of
//     the doors' places (USC entrances 280, 789, 882, 934), and the roof's ridge
//     (LiDAR: 16.1 m);
//   * read off five street photographs and four of the neighbours'
//     (reference/building-photos/usc-SCC, -SCA, -SCB), good to about 0.3 to 0.5 m:
//     every course, opening, panel, canopy and downpipe, and the jogs in the eaves.
// Guesses:
//   * all doors shut; the west middle door's surround, its place (x 208.0, between
//     a photograph and USC's entrance 278 at 206.54) and its panes; the look of the
//     cream door at entrance 280, which stands behind a gate;
//   * the south ends of the west rail and canopy; the second blank arch on the
//     northeast wall; that wall left plain from x 214.3 to 217, which no photo shows;
//   * the entrance bay's red base and frieze, and its stone, impost and
//     entablature running back along its two sides;
//   * the Fox medallion's text (only "20TH CE" can be read);
//   * the eaves' overhang, the size of the frieze's diamonds and of the stone
//     blocks, the depth of every recess, and all colors, by eye.
// Simplified: flat panels for the canopies' and the entrance's carving, plain
// rings for bosses; downpipes go straight up into the soffit. The roof's pitch is
// 0.46 (LiDAR 0.48 to 0.51), so that both the eave and the ridge hold.
// Left out: hedges, palms, the fence and gate off the southeast corner, the fire
// bell, cameras and small notices.
import * as THREE from 'three';
import { Builder, rectangle } from './kit.js';
import { wall, openingOutline } from './kit-walls.js';
import { ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const PLASTER = 'stucco', STONE = 'stuccoStone', RED = 'redStone', DARK = 'timberBrown', IRON = 'darkFrame', GLASS = 'glassLight';
const LETTERS = '#0E0C0B', CARVED = '#6B5B47'; // painted and dark metal letters; the pale raised 4, darker than its stone

// ---------- plan and heights ----------
// Campus-grid meters: x toward campus north, z toward campus east
const X0 = 185.35, X1 = 227.8, Z0 = -299.25;
const FRONT = -276.3, BACK = -278.05; // the east side: the south wing and the entrance bay stand forward
const WING = 199.18; // the south wing's north end
const BAY = { x0: 204.94, x1: 211.34 };
const PORCH = { at: 208.14, w: 2.1, spring: 2.85, top: 3.9, deep: 0.7 }; // the entrance's arched recess (entrance 934)
const DOORWAY = { x0: PORCH.at - PORCH.w / 2, x1: PORCH.at + PORCH.w / 2, z: FRONT - PORCH.deep };

// The outline, with the outside on the right of the way it runs
const FOOTPRINT = [
  [X0, Z0], [X0, FRONT], [WING, FRONT], [WING, BACK], [BAY.x0, BACK],
  [BAY.x0, FRONT], [BAY.x1, FRONT], [BAY.x1, BACK], [X1, BACK], [X1, Z0],
];
// What blocks walking: the same, less the entrance's recess
const BLOCKS = [...FOOTPRINT.slice(0, 6), [DOORWAY.x0, FRONT], [DOORWAY.x0, DOORWAY.z], [DOORWAY.x1, DOORWAY.z], [DOORWAY.x1, FRONT], ...FOOTPRINT.slice(6)];

const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under a door
const FRIEZE = 9.3; // plaster below, the red frieze above
const LATTICE = { y0: 9.32, y1: 10.82, pitch: 0.75, width: 0.03, out: 0.015 }; // two rows of diamonds, a plain board above
const ROOF = { overhang: 1.3, edge: 10.6, ridge: 16.1 };
const PITCH = (ROOF.ridge - ROOF.edge) / ((BACK - Z0) / 2 + ROOF.overhang);
const SOFFIT = { wall: 11.1, edge: 10.45 };
const FALL = (SOFFIT.wall - SOFFIT.edge) / ROOF.overhang; // the soffit's drop per meter out
const RAFTER = { spacing: 0.85, width: 0.14, height: 0.2, reach: 1.24 };
const GUTTER = { width: 0.12, height: 0.18 };

// Bands round the building, standing `out` proud of the walls
const BASE = { layer: RED, y0: START, y1: 0.9, out: 0.06 };
const LOWER = { layer: STONE, y0: 2.85, y1: 2.97, out: 0.06 };
const MIDDLE = { layer: STONE, y0: 5.2, y1: 5.4, out: 0.05 };
const CORNICE = { layer: STONE, y0: 9.05, y1: FRIEZE, out: 0.12 };
const IMPOST = { layer: STONE, y0: 2.6, y1: PORCH.spring, out: 0.1 }; // on the entrance bay, in place of the lower course

// ---------- helpers ----------
// Every wall is drawn in its own axes: s along it from its left end as seen from
// outside, y up, and the distance out of it. run: its two ends, left to right.
const face = (b, [from, to]) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
const lengthOf = ([from, to]) => Math.hypot(to[0] - from[0], to[1] - from[1]);
const oblong = (s0, s1, y0, y1) => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];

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

// A raised stone ribbon between two lines of points on a wall, with its edges.
// upper, lower: as many points each, [[s, y], ...]
function ribbon(f, upper, lower, out) {
  const last = upper.length - 1, p = ([s, y], t) => [s, y, t];
  const edge = (a, c, away) => f.quad(STONE, p(a, 0), p(c, 0), p(c, out), p(a, out), [...away, 0]);
  for (let i = 0; i < last; i++) {
    const j = i + 1;
    f.quad(STONE, p(upper[i], out), p(lower[i], out), p(lower[j], out), p(upper[j], out), [0, 0, 1]);
    for (const [line, other] of [[upper, lower], [lower, upper]]) {
      const ds = line[j][0] - line[i][0], dy = line[j][1] - line[i][1];
      const way = -dy * (line[i][0] - other[i][0]) + ds * (line[i][1] - other[i][1]) > 0 ? 1 : -1; // away from the other line
      edge(line[i], line[j], [-dy * way, ds * way]);
    }
  }
  edge(upper[0], lower[0], [upper[0][0] - upper[1][0], upper[0][1] - upper[1][1]]);
  edge(upper[last], lower[last], [upper[last][0] - upper[last - 1][0], upper[last][1] - upper[last - 1][1]]);
}

// A band along a wall `length` long. lo, hi: how much further it runs at its two
// ends; cuts: [[s0, s1], ...] left open
function band(f, length, { layer, y0, y1, out }, { lo = 0, hi = 0, cuts = [] } = {}) {
  let start = -lo;
  for (const [c0, c1] of [...[...cuts].sort((p, q) => p[0] - q[0]), [length + hi, Infinity]]) {
    if (c0 - start > 0.02) f.box(layer, start, c0, y0, y1, 0, out, { skip: 'back', bottom: true });
    start = c1;
  }
}

// One wall from the ground to the soffit: plaster with its openings, its bands and
// the red frieze with pale diamonds. inside: 'start' and/or 'end' where the wall
// begins or stops in an inside corner; at an outside corner its bands run on to
// meet the next wall's. courses: [[band, cuts], ...]. Returns the wall's own Builder.
function side(b, run, openings, courses, inside = '', meets = []) { // meets: bands the wall before does not have, run right into the corner
  const f = face(b, run), length = lengthOf(run);
  wall(f, PLASTER, [0, 0], [length, 0], START, FRIEZE, openings);
  for (const [course, cuts] of courses) band(f, length, course, { lo: inside.includes('start') && !meets.includes(course) ? -course.out : 0, hi: inside.includes('end') ? 0 : course.out, cuts });
  wall(f, RED, [0, 0], [length, 0], FRIEZE, SOFFIT.wall + 0.02);
  lattice(f, STONE, oblong(0, length, LATTICE.y0, LATTICE.y1), LATTICE);
  return f;
}
const fourCourses = (base = [], lower = []) => [[BASE, base], [LOWER, lower], [MIDDLE, []], [CORNICE, []]];

// A raised surround round an opening or a blank panel o = { at, y, w, h, arch }:
// its front and both its edges. sill: also along the bottom
function surround(f, o, width, { proud = 0.05, sill = false } = {}) {
  const under = sill ? width : 0;
  const inner = openingOutline(o), outer = openingOutline({ ...o, y: o.y - under, w: o.w + width * 2, h: o.h + width + under });
  const p = ([s, y], t) => [s, y, t];
  for (let i = sill ? 0 : 1; i < inner.length; i++) {
    const j = (i + 1) % inner.length;
    const away = [(inner[i][0] + inner[j][0]) / 2 - o.at, (inner[i][1] + inner[j][1]) / 2 - (o.y + o.h / 2), 0];
    f.quad(STONE, p(inner[i], proud), p(outer[i], proud), p(outer[j], proud), p(inner[j], proud), [0, 0, 1]);
    f.quad(STONE, p(outer[i], 0), p(outer[j], 0), p(outer[j], proud), p(outer[i], proud), away);
    f.quad(STONE, p(inner[i], 0), p(inner[j], 0), p(inner[j], proud), p(inner[i], proud), away.map((v) => -v));
  }
}

// Blank framed panels at several places along a wall
const LOW_PANEL = { y: 1.2, h: 1.1, w: 0.65 };
const HIGH_PANEL = { y: 7.575, h: 1.05, w: 0.9 }; // middle at 8.1
const panels = (f, places, panel) => places.forEach((at) => surround(f, { at, ...panel }, 0.13, { sill: true }));

// A round medallion: a raised ring round a flat disc
function medallion(f, s, y, r, proud, { from = 0, sides = 24 } = {}) {
  const r0 = r * 0.76, out = from + proud, disc = from + proud * 0.4;
  const p = (i, radius, t) => { const a = (i / sides) * Math.PI * 2; return [s + Math.cos(a) * radius, y + Math.sin(a) * radius, t]; };
  for (let i = 0; i < sides; i++) {
    const a = ((i + 0.5) / sides) * Math.PI * 2, away = [Math.cos(a), Math.sin(a), 0];
    f.quad(STONE, p(i, r0, out), p(i, r, out), p(i + 1, r, out), p(i + 1, r0, out), [0, 0, 1]);
    f.quad(STONE, p(i, r, from), p(i + 1, r, from), p(i + 1, r, out), p(i, r, out), away);
    f.quad(STONE, p(i, r0, disc), p(i + 1, r0, disc), p(i + 1, r0, out), p(i, r0, out), away.map((v) => -v));
    f.tri(STONE, [s, y, disc], p(i, r0, disc), p(i + 1, r0, disc), [0, 0, 1]);
  }
}

// The big medallions beside the entrance, 2.1 across, with two small bosses each
const MEDALLION = { y: 7.0, r: 1.05, proud: 0.1 };
function stageMedallion(f, s, bossY) {
  medallion(f, s, MEDALLION.y, MEDALLION.r, MEDALLION.proud);
  for (const way of [-1, 1]) medallion(f, s + way * 0.62, bossY, 0.1, 0.03, { from: MEDALLION.proud * 0.4, sides: 12 });
}

// A square downpipe, clear of the cornice, up into the soffit
const downpipe = (f, s) => f.box(DARK, s - 0.06, s + 0.06, START, SOFFIT.wall - 0.07, 0.13, 0.25);

// ---------- coursed stone and blank arches ----------
const STONE_OUT = 0.02; // the stone lies over the plaster, this proud of it
const ROWS = 5;

// Coursed stone on a wall from the red base up, with thin joint lines. high: of one course
function ashlar(f, s0, s1, { rows = ROWS, high = (LOWER.y0 - BASE.y1) / ROWS } = {}) {
  const block = 0.8, half = 0.0075, line = 'birnkrantPanel', out = STONE_OUT + 0.012;
  f.box(STONE, s0, s1, BASE.y1 - 0.02, BASE.y1 + rows * high + 0.04, 0, STONE_OUT, { skip: 'back' }); // its top tucks in behind a course or a surround
  for (let r = 0; r < rows; r++) {
    const y = BASE.y1 + r * high;
    if (r) flatShape(f, line, oblong(s0, s1, y - half, y + half), out);
    for (let k = Math.ceil(s0 / block) - 1; k * block < s1; k++) {
      const s = k * block + (r % 2 ? block / 2 : 0);
      if (s > s0 + 0.1 && s < s1 - 0.1) flatShape(f, line, oblong(s - half, s + half, y + half, y + high - half), out);
    }
  }
}

const ARCH_DEPTH = 0.12, ARCH_PROUD = 0.07; // the surrounds stand proud of the courses that run into them
const blankArch = (at) => ({ at, y: 1.2, w: 1.5, h: 2.25, arch: 'round', depth: ARCH_DEPTH, fill: 'roseMarble', reveal: STONE });

// The surround of a blank arch stands on the red base, below the arch's own foot,
// with a sill between its legs; pale diagonal joints cross the marble
function dressArch(f, o, frame) {
  surround(f, { ...o, y: BASE.y1, h: o.y + o.h - BASE.y1 }, frame, { proud: ARCH_PROUD });
  f.box(STONE, o.at - o.w / 2, o.at + o.w / 2, BASE.y1 - 0.02, o.y, 0, ARCH_PROUD, { skip: 'back left right' });
  lattice(f, STONE, openingOutline(o), { pitch: 0.45, width: 0.025, out: 0.015 - ARCH_DEPTH });
}

// The course that rises over a row of openings: an arc over each, short level
// valleys between them, and at both ends a tighter arc down onto the lower course.
const SCALLOP = { crown: 4.2, valley: 3.7, r: 1.7, end: 1.35 };
function scallop(f, places) {
  const { crown, valley, r, end } = SCALLOP, thick = LOWER.y1 - LOWER.y0, steps = 8;
  const upper = [], lower = [];
  const half = (at, way, last) => { // one side of an arc, from its foot (step 0) to its crown
    const radius = last ? end : r, y = crown - radius;
    const a = Math.asin(((last ? LOWER.y1 : valley) - y) / radius), c = Math.asin(((last ? LOWER.y1 : valley - thick) - y) / (radius - thick));
    const p = (i, start, length) => { const angle = start + ((Math.PI / 2 - start) * i) / steps; return [at + way * Math.cos(angle) * length, y + Math.sin(angle) * length]; };
    return (i) => { upper.push(p(i, a, radius)); lower.push(p(i, c, radius - thick)); };
  };
  places.forEach((at, n) => {
    const left = half(at, -1, n === 0), right = half(at, 1, n === places.length - 1);
    for (let i = 0; i <= steps; i++) left(i);
    for (let i = steps - 1; i >= 0; i--) right(i);
  });
  ribbon(f, upper, lower, LOWER.out);
}
// The stretch between that course's two feet, for a wall whose lower course is itself lifted and so stops there
function liftOver(places) {
  const inner = SCALLOP.end - (LOWER.y1 - LOWER.y0), reach = Math.sqrt(inner ** 2 - (LOWER.y1 - (SCALLOP.crown - SCALLOP.end)) ** 2);
  return [places[0] - reach, places.at(-1) + reach];
}

// ---------- doors, windows and canopies ----------
const SIDE_FRAME = 0.2;
const sideDoor = (at, w = 1.1, h = 2.5) => ({ at, y: 0, w, h, depth: 0.12, fill: 'frame', reveal: STONE });
const cutFor = (o, frame) => [o.at - o.w / 2 - frame, o.at + o.w / 2 + frame];
function dressSideDoor(f, o) {
  surround(f, o, SIDE_FRAME);
  f.box(IRON, o.at + o.w / 2 - 0.16, o.at + o.w / 2 - 0.1, 0.95, 1.12, -o.depth, 0.05 - o.depth, { skip: 'back', bottom: true });
}

// A dark frame for a pair of glazed doors, 2 x 5 panes to a leaf, in front of their glass
function doorBars(f, at, w, h, out) {
  const half = w / 2, stile = 0.09, meet = 0.07, foot = 0.2, head = 0.1, thin = 0.02, middle = (meet + half - stile) / 2;
  flatShape(f, IRON, oblong(at - meet, at + meet, 0, h), out);
  for (const way of [-1, 1]) for (const [a, c] of [[half - stile, half], [middle - thin, middle + thin]]) {
    flatShape(f, IRON, oblong(at + Math.min(way * a, way * c), at + Math.max(way * a, way * c), 0, h), out);
  }
  const level = (y0, y1) => flatShape(f, IRON, oblong(at - half, at + half, y0, y1), out + 0.01);
  level(0, foot);
  level(h - head, h);
  for (let i = 1; i < 5; i++) { const y = foot + ((h - foot - head) * i) / 5; level(y - thin, y + thin); }
}

// A tall louvred window: dark slats before a red back, a thin red post, and a
// diamond lattice in front
const louvreWindow = (at, w, y, h) => ({ at, y, w, h, depth: 0.3, fill: RED, reveal: STONE });
function dressLouvres(f, { at, w, y, h }, frame) {
  const s0 = at - w / 2, s1 = at + w / 2, n = Math.floor(h / 0.16);
  for (let i = 0; i < n; i++) {
    const middle = y + (h * (i + 0.5)) / n;
    f.box(DARK, s0, s1, middle - 0.045, middle + 0.045, -0.26, -0.2, { skip: 'back top left right', bottom: true });
  }
  f.box(RED, at - 0.03, at + 0.03, y, y + h, -0.2, -0.14, { skip: 'back top' });
  lattice(f, IRON, oblong(s0, s1, y, y + h), { pitch: 0.5, width: 0.05, out: -0.06 });
  surround(f, { at, w, y, h }, frame, { sill: true });
}

// A sliding stage door, shut: plaster-colored panels in a steel frame, the two
// middle rows cross-braced, on a rail with two hangers
const LEAF = { top: 4.65, out: 0.2 };
function stageDoor(f, { s0, s1, rail }) {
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
  f.box(DARK, ...rail, 4.85, 5.1, 0, 0.28, { skip: 'back', bottom: true });
  for (const s of [s0 + 0.6, s1 - 0.6]) f.box(DARK, s - 0.12, s + 0.12, top, 4.85, 0.06, 0.2);
}

// The stone canopy over a stage door, on four pairs of consoles
const CANOPY = { y0: 6.1, y1: 7.1, out: 0.6, foot: 5.55 };
function canopy(f, [s0, s1]) {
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

// ---------- south wall, on the street (s = z + 299.25) ----------
const SOUTH = { stage: -288.8, door: -284.0 }; // the middles of its two doors; the second is entrance 789
function southWall(b) {
  const S = (z) => z - Z0, door = sideDoor(S(SOUTH.door)), window = louvreWindow(S(-279.5), 3.0, 5.7, 2.9);
  const f = side(b, [[X0, Z0], [X0, FRONT]], [door, window], fourCourses([cutFor(door, SIDE_FRAME)]));
  stageDoor(f, { s0: S(SOUTH.stage) - 2.6, s1: S(SOUTH.stage) + 2.6, rail: [S(-296.5), S(-286.0)] });
  canopy(f, [S(-297.7), S(-285.5)]);
  dressSideDoor(f, door);
  dressLouvres(f, window, 0.22);
  for (const z of [-298.35, -282.8]) downpipe(f, S(z));
  f.sign('935', [S(-277.4), 0], [S(-276.6), 0], 3.42, 4.12, LETTERS, true, 'sans'); // numerals fill half the sign: about 0.35 tall
}

// ---------- west wall, on the park (s = 227.8 - x) ----------
const WEST = { door: 225.4, stage: 220.35, middle: 208.0 }; // entrance 882, the stage door, entrance 278
function westWall(b) {
  const S = (x) => X1 - x, door = sideDoor(S(WEST.door)), window = louvreWindow(S(208.3), 3.0, 5.7, 2.9);
  const glazed = { at: S(WEST.middle), y: 0, w: 1.9, h: 2.75, depth: 0.25, fill: GLASS, reveal: STONE }, frame = 0.25;
  const places = [198.9, 195.75, 192.6].map(S), arches = places.map(blankArch), cut = cutFor(glazed, frame);
  const f = side(b, [[X1, Z0], [X0, Z0]], [door, window, glazed, ...arches], fourCourses([cutFor(door, SIDE_FRAME), cut], [cut, liftOver(places)]));
  ashlar(f, 0, cutFor(door, SIDE_FRAME)[0] + 0.04); // from the corner to the side door
  dressSideDoor(f, door);
  stageDoor(f, { s0: S(WEST.stage) - 2.55, s1: S(WEST.stage) + 2.55, rail: [S(222.9), S(212.9)] });
  canopy(f, [S(224.6), S(212.4)]);
  dressLouvres(f, window, 0.22);
  surround(f, glazed, frame);
  doorBars(f, glazed.at, glazed.w, glazed.h, 0.02 - glazed.depth);
  for (const o of arches) dressArch(f, o, 0.35);
  scallop(f, places);
  panels(f, [203.2, 195.75, 188.4].map(S), HIGH_PANEL);
  panels(f, [S(188.4)], LOW_PANEL);
  for (const x of [210.9, 205.7]) downpipe(f, S(x));
}

// ---------- north wall, on the walk to SCB (s = -278.05 - z) ----------
function northWall(b) {
  const S = (z) => BACK - z, length = BACK - Z0, archFrame = 0.37, lancetFrame = 0.2, tuck = 0.04;
  const arches = [-284.25, -293.9].map((z) => blankArch(S(z)));
  const lancets = [-287.5, -290.7].map((z) => ({ at: S(z), y: 1.9, w: 0.7, h: 1.45, arch: 'round', depth: 0.2, fill: GLASS, reveal: STONE }));
  // What the arches and lancets take out of the stone and the lower course, whose ends tuck in behind their surrounds
  const gaps = [...arches.map((o) => cutFor(o, archFrame - tuck)), ...lancets.map((o) => cutFor(o, lancetFrame - tuck))].sort((p, q) => p[0] - q[0]);
  const f = side(b, [[X1, BACK], [X1, Z0]], [...arches, ...lancets], fourCourses([], gaps));
  let start = 0;
  for (const [g0, g1] of [...gaps, [length + STONE_OUT, Infinity]]) { ashlar(f, start, g0); start = g1; }
  for (const o of lancets) {
    ashlar(f, ...cutFor(o, lancetFrame - tuck), { rows: 2 }); // the stone under it
    surround(f, o, lancetFrame, { sill: true, proud: ARCH_PROUD });
    lattice(f, IRON, openingOutline(o), { pitch: 0.3, width: 0.035, out: 0.04 - o.depth });
  }
  for (const o of arches) dressArch(f, o, archFrame);
  const places = [...arches, ...lancets].map((o) => o.at).sort((p, q) => p - q);
  scallop(f, places);
  panels(f, places, HIGH_PANEL);
  for (const z of [-279.5, -296.7]) downpipe(f, S(z));
}

// ---------- east side: the south wing, the recess, the northeast wall ----------
const WING_DOOR = 195.5; // entrance 280
function eastWalls(b) {
  // The south wing's front, and its short return into the recess
  const W = (x) => x - X0, door = sideDoor(W(WING_DOOR), 1.0, 2.4);
  const wing = side(b, [[X0, FRONT], [WING, FRONT]], [door], fourCourses([cutFor(door, SIDE_FRAME)]));
  dressSideDoor(wing, door);
  panels(wing, [188.75, 195.5].map(W), HIGH_PANEL);
  panels(wing, [W(188.8)], { ...LOW_PANEL, h: 1.0 });
  lantern(wing, W(192.25));
  side(b, [[WING, FRONT], [WING, BACK]], [], fourCourses(), 'end');

  // The recess between the wing and the entrance bay
  const R = (x) => x - WING, fox = R(203.0);
  const recess = side(b, [[WING, BACK], [BAY.x0, BACK]], [], fourCourses(), 'start end');
  panels(recess, [R(202.4)], LOW_PANEL);
  stageMedallion(recess, fox, 6.8);
  recess.sign('20TH CENTURY', [fox - 0.56, 0], [fox + 0.56, 0], 6.97, 7.37, LETTERS, true, 'sans');
  recess.sign('FOX', [fox - 0.3, 0.005], [fox + 0.3, 0.005], 6.54, 7.04, LETTERS, true, 'sans');

  // The northeast wall
  const N = (x) => x - BAY.x1, four = N(213.25), places = [217.8, 220.95].map(N), arches = places.map(blankArch);
  const f = side(b, [[BAY.x1, BACK], [X1, BACK]], arches, fourCourses([], [liftOver(places)]), 'start', [LOWER, MIDDLE]);
  for (const o of arches) dressArch(f, o, 0.35);
  scallop(f, places);
  panels(f, places, HIGH_PANEL);
  stageMedallion(f, four, MEDALLION.y);
  f.sign('4', [four - 0.2, 0], [four + 0.2, 0], 6.5, 7.5, CARVED, true, 'sans');
  for (const x of [211.72, 226.3]) downpipe(f, N(x)); // the first just clears the bay's entablature
}

// ---------- the entrance bay (s = x - 204.94) ----------
const BAY_STONE = { high: (IMPOST.y0 - BASE.y1) / ROWS };
function entranceBay(b) {
  const S = (x) => x - BAY.x0, at = S(PORCH.at), width = BAY.x1 - BAY.x0, deep = FRONT - BACK;
  const s0 = at - PORCH.w / 2, s1 = at + PORCH.w / 2, cuts = [[s0, s1]];
  const porch = { at, y: 0, w: PORCH.w, h: PORCH.top, arch: 'round', depth: PORCH.deep, fill: null, reveal: STONE };
  const window = louvreWindow(S(208.3), 2.7, 5.8, 2.95);
  const courses = (gaps) => [[BASE, gaps], [IMPOST, gaps], [CORNICE, []]];

  // Its two sides
  ashlar(side(b, [[BAY.x0, BACK], [BAY.x0, FRONT]], [], courses([]), 'start', [IMPOST]), 0, deep + STONE_OUT, BAY_STONE);
  ashlar(side(b, [[BAY.x1, FRONT], [BAY.x1, BACK]], [], courses([]), 'end'), 0, deep, BAY_STONE);

  const f = side(b, [[BAY.x0, FRONT], [BAY.x1, FRONT]], [porch, window], courses(cuts));
  // Coursed stone, a flat pilaster each side of the door, and the impost stepping forward over it
  const pilaster = 0.45;
  ashlar(f, 0, s0 - pilaster + 0.02, BAY_STONE);
  ashlar(f, s1 + pilaster - 0.02, width + STONE_OUT, BAY_STONE);
  for (const [a, c, cap0, cap1] of [[s0 - pilaster, s0, s0 - pilaster - 0.05, s0], [s1, s1 + pilaster, s1, s1 + pilaster + 0.05]]) {
    f.box(STONE, a, c, BASE.y1 - 0.02, IMPOST.y0, 0, 0.05, { skip: 'back top' });
    f.box(STONE, cap0, cap1, IMPOST.y0 - 0.02, IMPOST.y1 + 0.02, 0, IMPOST.out + 0.05, { skip: 'back', bottom: true });
  }
  surround(f, { ...porch, y: PORCH.spring - 0.05, h: PORCH.top - PORCH.spring + 0.05 }, 0.3, { proud: 0.08 }); // springs from the caps

  // The back of the recess: plaster, with the glazed double door before it
  const back = -PORCH.deep, door = { w: 1.9, h: 2.75 };
  flatShape(f, PLASTER, openingOutline(porch), back);
  flatShape(f, GLASS, oblong(at - door.w / 2, at + door.w / 2, 0, door.h), back + 0.02);
  doorBars(f, at, door.w, door.h, back + 0.04);
  b.flat('paving', rectangle(DOORWAY.x0, DOORWAY.x1, DOORWAY.z, FRONT), 0.02);

  // Beside the arch's head: a flat panel for each carved scroll, following the arch, and a square tile with a boss
  for (const way of [-1, 1]) {
    const inner = [], outer = [];
    for (let i = 0; i <= 5; i++) {
      const a = ((30 + 8 * i) * Math.PI) / 180, r = Math.min(1.85, (4.38 - PORCH.spring) / Math.sin(a)); // clear of the entablature
      inner.push([at + way * Math.cos(a) * 1.43, PORCH.spring + Math.sin(a) * 1.43]);
      outer.push([at + way * Math.cos(a) * r, PORCH.spring + Math.sin(a) * r]);
    }
    ribbon(f, outer, inner, 0.05);
  }
  for (const s of [S(205.75), S(210.55)]) {
    f.box(STONE, s - 0.25, s + 0.25, 3.4, 3.9, 0, 0.03, { skip: 'back', bottom: true });
    medallion(f, s, 3.65, 0.17, 0.05, { from: 0.03, sides: 16 });
  }
  f.box('black', S(205.9) - 0.275, S(205.9) + 0.275, 1.35, 1.95, STONE_OUT, 0.06, { skip: 'back', bottom: true }); // the soundstage's plaque

  // The entablature, with a lip top and bottom, running back along both sides
  for (const [y0, y1, out] of [[4.5, 5.3, 0.2], [4.45, 4.6, 0.28], [5.2, 5.35, 0.28]]) {
    b.box(STONE, BAY.x0 - out, BAY.x1 + out, y0, y1, BACK, FRONT + out, { skip: 'back', bottom: true });
  }
  dressLouvres(f, window, 0.35);
}

// ---------- roof ----------
// The edges of a right-angled outline that runs with the outside on its right
const EDGES = FOOTPRINT.map((p, i) => {
  const q = FOOTPRINT[(i + 1) % FOOTPRINT.length], length = lengthOf([p, q]), d = [(q[0] - p[0]) / length, (q[1] - p[1]) / length];
  return { p, q, d, out: [-d[1], d[0]], length };
});
const before = (i) => EDGES[(i + EDGES.length - 1) % EDGES.length];
// Does the outline turn toward the building at the start of edge i (an outside corner)?
const outward = (i) => { const p = before(i).d, q = EDGES[i % EDGES.length].d; return p[0] * q[1] - p[1] * q[0] < 0; };
// The outline moved out by `by`, its corners kept square
const grow = (by) => EDGES.map(({ p, out }, i) => [p[0] + (out[0] + before(i).out[0]) * by, p[1] + (out[1] + before(i).out[1]) * by]);
const EAVES = grow(ROOF.overhang);

// A tiled slope rising from the eaves line `edge` (its x or z). [nx, nz]: the way
// it faces; points: its outline on the plan
function slope(b, [nx, nz], edge, points) {
  const at = ([x, z]) => {
    const deep = (edge - (nx ? x : z)) * (nx + nz);
    return [x, ROOF.edge + deep * PITCH, z, nx ? z : x, deep * Math.hypot(1, PITCH)];
  };
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(points.map(([x, z]) => new THREE.Vector2(x, z)), [])) {
    b.tri('roof', at(points[i]), at(points[j]), at(points[k]), [nx * PITCH, 1, nz * PITCH]);
  }
}

// A rafter under the eaves, from the wall line at [x, z] outward along [nx, nz].
// loose: its inner end is in the open (at a corner), so close it
function rafter(b, [x, z], [nx, nz], reach, fall, loose = false) {
  const w = RAFTER.width / 2;
  const p = (t, way, low) => [x + nx * t - nz * way * w, SOFFIT.wall - fall * t + (low ? -RAFTER.height : 0.01), z + nz * t + nx * way * w];
  for (const way of [-1, 1]) b.quad(DARK, p(0, way, true), p(reach, way, true), p(reach, way), p(0, way), [-nz * way, 0, nx * way]);
  b.quad(DARK, p(0, -1, true), p(0, 1, true), p(reach, 1, true), p(reach, -1, true), [0, -1, 0]);
  b.quad(DARK, p(reach, -1, true), p(reach, 1, true), p(reach, 1), p(reach, -1), [nx, 0, nz]);
  if (loose) b.quad(DARK, p(0, -1, true), p(0, 1, true), p(0, 1), p(0, -1), [-nx, 0, -nz]);
}

function tiles(b) {
  const o = ROOF.overhang, x0 = X0 - o, x1 = X1 + o, z0 = Z0 - o, z1 = BACK + o, front = FRONT + o;
  const half = (z1 - z0) / 2, zr = z0 + half, r0 = x0 + half, r1 = x1 - half; // the main ridge
  // The two small roofs over the wing and the bay: hipped in front, their ridges running back into the main slope
  const wing = { x0, x1: WING + o }, bay = { x0: BAY.x0 - o, x1: BAY.x1 + o };
  for (const g of [wing, bay]) { g.half = (g.x1 - g.x0) / 2; g.mid = g.x0 + g.half; g.tip = front - g.half; g.end = z1 - g.half; }
  const S = [-1, 0], N = [1, 0], E = [0, 1], W = [0, -1];

  slope(b, S, x0, [[x0, z0], [x0, front], [wing.mid, wing.tip], [wing.mid, wing.end], [r0, zr]]); // runs on over the wing
  slope(b, W, z0, [[x0, z0], [r0, zr], [r1, zr], [x1, z0]]);
  slope(b, N, x1, [[x1, z0], [r1, zr], [x1, z1]]);
  slope(b, E, z1, [[wing.x1, z1], [wing.mid, wing.end], [r0, zr], [r1, zr], [x1, z1], [bay.x1, z1], [bay.mid, bay.end], [bay.x0, z1]]);
  for (const g of [wing, bay]) {
    slope(b, E, front, [[g.x0, front], [g.x1, front], [g.mid, g.tip]]);
    slope(b, N, g.x1, [[g.x1, front], [g.x1, z1], [g.mid, g.end], [g.mid, g.tip]]);
  }
  slope(b, S, bay.x0, [[bay.x0, z1], [bay.x0, front], [bay.mid, bay.tip], [bay.mid, bay.end]]);
}

// Under the tiles, following every jog: the boarded soffit sloping down and out
// from the walls, the gutter round its edge, and the rafters
function eaves(b) {
  const rim = grow(ROOF.overhang + GUTTER.width), y1 = ROOF.edge, y0 = y1 - GUTTER.height;
  const p = ([x, z], y) => [x, y, z];
  EDGES.forEach((edge, i) => {
    const j = (i + 1) % EDGES.length, A = EAVES[i], C = EAVES[j], G = rim[i], H = rim[j], [nx, nz] = edge.out;
    b.quad(RED, p(edge.p, SOFFIT.wall), p(edge.q, SOFFIT.wall), p(C, SOFFIT.edge), p(A, SOFFIT.edge), [0, -1, 0]);
    b.quad(DARK, p(G, y0), p(H, y0), p(H, y1), p(G, y1), [nx, 0, nz]);
    b.quad(DARK, p(A, y0), p(C, y0), p(C, y1), p(A, y1), [-nx, 0, -nz]);
    b.quad(DARK, p(A, y0), p(C, y0), p(H, y0), p(G, y0), [0, -1, 0]);
    b.quad(DARK, p(A, y1), p(C, y1), p(H, y1), p(G, y1), [0, 1, 0]);

    // Rafters keep clear of an inside corner, where the next wall's eaves cross theirs
    const s0 = outward(i) ? 0.4 : ROOF.overhang, s1 = edge.length - (outward(j) ? 0.4 : ROOF.overhang), n = Math.round((s1 - s0) / RAFTER.spacing);
    for (let k = 0; k <= n; k++) {
      const s = n ? s0 + ((s1 - s0) * k) / n : (s0 + s1) / 2;
      rafter(b, [edge.p[0] + edge.d[0] * s, edge.p[1] + edge.d[1] * s], edge.out, RAFTER.reach, FALL);
    }
    if (!outward(i)) return;
    const last = before(i).out; // a diagonal one at each outside corner
    rafter(b, edge.p, [(nx + last[0]) * Math.SQRT1_2, (nz + last[1]) * Math.SQRT1_2], RAFTER.reach * Math.SQRT2, FALL * Math.SQRT1_2, true);
  });
}

export function buildCinemaScc({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  southWall(b);
  westWall(b);
  northWall(b);
  eastWalls(b);
  entranceBay(b);
  tiles(b);
  eaves(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  // Each line crosses its wall squarely, from 1.2 m outside to 1.5 m inside
  const shut = (name, from, to) => passage(b, `Cinematic Arts Building C, ${name}`, from, to, 0, 'blocked');
  const south = (name, z) => shut(name, [X0 - 1.2, z], [X0 + 1.5, z]);
  const west = (name, x) => shut(name, [x, Z0 - 1.2], [x, Z0 + 1.5]);
  return {
    height: ROOF.ridge,
    // One closed block at the walls' outer face, with the entrance's recess left out of it up to the arch; every door is shut
    collision: [
      ringSolid(b, BLOCKS, -Infinity, ROOF.ridge),
      ringSolid(b, rectangle(DOORWAY.x0, DOORWAY.x1, DOORWAY.z, FRONT), PORCH.top, ROOF.ridge),
    ],
    // The whole footprint first, so no tree stands inside it, however short; then the eaves
    roofs: [{ height: 0.1, ring: scene(FOOTPRINT) }, { height: SOFFIT.edge, ring: scene(EAVES) }],
    passages: [
      south('south stage door', SOUTH.stage), south('south side door', SOUTH.door),
      west('west stage door', WEST.stage), west('west side door', WEST.door), west('west middle door', WEST.middle),
      shut('south wing door', [WING_DOOR, FRONT + 1.2], [WING_DOOR, FRONT - 1.5]),
      shut('entrance', [PORCH.at, FRONT + 1.2], [PORCH.at, DOORWAY.z - 1.5]),
    ],
    minimap: [scene(FOOTPRINT)],
  };
}
