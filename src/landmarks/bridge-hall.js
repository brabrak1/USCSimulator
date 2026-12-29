// Bridge Memorial Hall (USC code BRI): a four-story hall under a tile gable
// roof, with a cast-stone west front (a round entrance arch below, six arched
// windows in brick above, corbels under the gable), a lower gabled wing north
// and south, two small porches behind them, and a slightly wider brick block
// at the east end. What the numbers rest on:
//   * measured: the plan (USC's footprint turned onto the campus grid and made
//     symmetrical, which moves walls by 0.2 m or less), the entrance points,
//     and the roof heights (LiDAR);
//   * read off four photographs (reference/building-photos/usc-BRI): every
//     opening, band and step, good to about 0.5 to 1 m. The 2.8 m spacing of
//     the west front is firmer.
// Guesses:
//   * the whole south side behind the south wing, copied from the north;
//   * both wings as gables (LiDAR fits single planes, 12.8 to 14.9 m on the
//     north wing and 13.9 m on the south one); a photograph shows a gable;
//   * the west recess's depth, the doors and the widths of both flights of steps;
//   * the east front's fourth-floor windows and its plain gable; the sides'
//     ground-floor windows on the east block; no fourth-floor windows there;
//   * the wings' third-floor windows in their east faces;
//   * plain brick on the main walls above the wings, stone on the 2 m west of them;
//   * the blocks under the west front's columns, and plain shapes for the
//     figures on them; the lattice's exact pattern; the size and spacing of the
//     small corbels; the number of panes in most windows.
// Left out: a possible chimney on the north slope, and the concrete portico and
// raised walkway beside the building, which are not part of it. The interior
// is closed: every door is shut.
import { Builder, rectangle, spread } from './kit.js';
import { wall, openingOutline } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const STONE = 'castStone', PALE = 'limestone', BRICK = 'brick';

// ---------- plan and heights ----------
// Campus-grid meters: x toward campus north, z toward campus east. The hall is
// the same on both sides of its middle line, so x is mostly given as a distance
// d from that line, with side 1 for north and -1 for south.
const MIDDLE = -183.3;
const X = (side, d) => MIDDLE + side * d;
const MAIN = { half: 10.05, z0: 43.92, z1: 72.0, eave: 16.8, ridge: 20.4 };
const PITCH = (MAIN.ridge - MAIN.eave) / MAIN.half;
const roofAt = (d) => MAIN.ridge - PITCH * Math.abs(d); // the tiles' height, on the main part and the east block alike
const EAST = { half: 12.0, z0: 72.0, z1: 80.14, eave: roofAt(12.0) }; // 16.10
const WING = { out: 17.9, z0: 45.98, z1: 56.63, eave: 12.9, ridge: 15.0 };
const WING_MIDDLE = (WING.z0 + WING.z1) / 2, WING_HALF = (WING.z1 - WING.z0) / 2;
const wingRoofAt = (d) => WING.ridge - ((WING.ridge - WING.eave) / WING_HALF) * Math.abs(d);
const PORCH = { out: 12.7, z0: 56.63, z1: 59.42, roof: 4.6, top: 4.9, parapet: 0.25 };

const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under an opening
const TILE_EDGE = 0.18; // thickness of the roofs at their edge
const TUCK = 0.08; // walls end this far below the tiles, inside that thickness
const EAVE = 0.5, GABLE = 0.3; // how far the roofs pass the walls
const WING_EAST_EAVE = 0.25; // shorter here, or it would cross the fourth-floor window beside it

// ---------- bands ----------
const COURSE = { y0: 3.95, y1: 4.6, out: 0.1 }; // the string course round everything but the east front
const THIN_COURSE = { y0: 12.05, y1: 12.25, out: 0.05 };
const BASE = { side: 0.9, east: 0.8, out: 0.04 };

// ---------- the west front ----------
const FIELD = 8.2; // half the width of its brick field
const FIELD_BASE = 13.0, FIELD_SQUARE = 16.0; // where the brick starts, and where the gable shape takes over from the plain wall
const COLUMNS = { d: 2.8, r: 0.3, y0: 13.0, y1: 17.8, capital: 18.3, top: 19.1 };
const ENTRANCE = { half: 1.6, floor: 0.9, crown: 6.6, soffit: 3.9, deep: 1.0, screen: 0.3, surround: 0.6, proud: 0.15 };
// Five risers of 0.18 m and four of 0.15 m: the landing is the top step, and the
// slopes walked on touch the front edge of every step
const WEST_STEPS = { half: 3.0, landing: 42.9, foot: 41.3, top: 0.9, risers: 5, run: 0.32 };
const EAST_STEPS = { half: 4.0, landing: 81.2, foot: 82.4, top: 0.6, risers: 4, run: 0.3 };

// ---------- openings (`on`: their center, a campus-grid coordinate) ----------
const WINDOW = { depth: 0.2, fill: 'glassLight', barLayer: 'frame', barWidth: 0.03 };
const sash = (on, w, y0, y1, across, up, more) => ({ ...WINDOW, on, w, y: y0, h: y1 - y0, bars: { across, up }, ...more });
const pair = (on, w, y0, y1) => sash(on, w, y0, y1, 6, 4, { mullion: 0.2 }); // two sashes in one opening, a broad post between
const PORCH_DOOR = { d: 11.06, w: 1.0, y: 1.0, h: 2.5, depth: 0.12, fill: 'door' }; // USC entrances 1458 and 1459
const PANEL = { w: 5.3, d: 13.65, rows: [[1.0, 3.8], [5.0, 11.6]] }; // patterned brick on the wings' west faces

// ---------- helpers ----------
// The two ends of a wall, left to right as seen from outside
const facingWest = (xa, xb, z) => [[Math.max(xa, xb), z], [Math.min(xa, xb), z]];
const facingEast = (xa, xb, z) => [[Math.min(xa, xb), z], [Math.max(xa, xb), z]];
const facingOut = (side, d, za, zb) => (side > 0 ? [[X(side, d), zb], [X(side, d), za]] : [[X(side, d), za], [X(side, d), zb]]);

const axisOf = ([from, to]) => (from[0] === to[0] ? 1 : 0); // the coordinate that changes along a wall
const along = (run, on) => Math.abs(on - run[0][axisOf(run)]); // meters from the wall's left end

// A wall's own axes: x along it from its left end, z out of it
const face = (b, [from, to]) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// A flat convex shape on a wall. points: [[along, y], ...]; out: meters in front of the wall
function flatShape(f, layer, points, out = 0) {
  const p = ([s, y]) => [s, y, out, s, y];
  for (let i = 1; i < points.length - 1; i++) f.tri(layer, p(points[0]), p(points[i]), p(points[i + 1]), [0, 0, 1]);
}

// A wall of one material, with the broad posts of its paired windows
function clad(b, layer, run, y0, y1, openings = []) {
  const placed = openings.map((o) => ({ reveal: layer, ...o, at: along(run, o.on) }));
  wall(b, layer, ...run, y0, y1, placed);
  const pairs = placed.filter((o) => o.mullion);
  if (!pairs.length) return;
  const f = face(b, run);
  for (const o of pairs) {
    const s0 = o.at - o.mullion / 2, s1 = o.at + o.mullion / 2, t = 0.07 - o.depth;
    f.quad('frame', [s0, o.y, t], [s1, o.y, t], [s1, o.y + o.h, t], [s0, o.y + o.h, t], [0, 0, 1]);
  }
}

// Brick with stone at its ends: lo and hi are the stone's widths at the end
// with the lower and the higher coordinate
function cornered(b, run, y0, y1, openings, { lo = 0, hi = 0 }) {
  const [from, to] = run, axis = axisOf(run), way = Math.sign(to[axis] - from[axis]);
  const move = (p, by) => p.map((v, i) => (i === axis ? v + by : v));
  const p = move(from, way * (way > 0 ? lo : hi)), q = move(to, -way * (way > 0 ? hi : lo));
  clad(b, STONE, [from, p], y0, y1);
  clad(b, STONE, [q, to], y0, y1);
  clad(b, BRICK, [p, q], y0, y1, openings);
}

// A band standing `out` proud of a wall. lo and hi: how much further it runs at
// the end with the lower and the higher coordinate. At an outside corner one of
// the two bands runs on by its own thickness; at an inside corner one stops short.
function band(b, layer, run, { y0, y1, out }, { lo = 0, hi = 0, cut = null } = {}) {
  const [from, to] = run, axis = axisOf(run);
  const a0 = Math.min(from[axis], to[axis]) - lo, a1 = Math.max(from[axis], to[axis]) + hi;
  const outward = axis === 0 ? Math.sign(to[0] - from[0]) : Math.sign(from[1] - to[1]);
  const w = from[1 - axis], t0 = Math.min(w, w + outward * out), t1 = Math.max(w, w + outward * out);
  const skip = axis === 0 ? (outward > 0 ? 'back' : 'front') : outward > 0 ? 'left' : 'right';
  for (const [a, c] of cut ? [[a0, cut[0]], [cut[1], a1]] : [[a0, a1]]) {
    b.box(layer, ...(axis === 0 ? [a, c, y0, y1, t0, t1] : [t0, t1, y0, y1, a, c]), { skip, bottom: true });
  }
}
// lo and hi for a wall that starts at the middle line's side and ends further out
const ends = (side, inner, outer) => (side > 0 ? { lo: inner, hi: outer } : { lo: outer, hi: inner });

// What is left of a convex shape on the side of a line where nx s + ny y <= limit
function cutBy(points, nx, ny, limit) {
  const out = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], a = nx * p[0] + ny * p[1] - limit, c = nx * q[0] + ny * q[1] - limit;
    if (a <= 0) out.push(p);
    if (a * c < 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - c), p[1] + ((q[1] - p[1]) * a) / (a - c)]);
  });
  return out;
}

// Thin diagonal strips both ways over a convex shape, cut off at its edges.
// pitch: their distance along the wall
function lattice(f, layer, shape, { pitch = 0.9, width = 0.07, out = 0.02 } = {}) {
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
// The patterned brick: a lattice over a rectangle of a brick wall
function pattern(b, run, on, w, y0, y1) {
  const s = along(run, on);
  lattice(face(b, run), 'heritageBrick', [[s - w / 2, y0], [s + w / 2, y0], [s + w / 2, y1], [s - w / 2, y1]]);
}

// The pointed top of an end wall, in the wall's own axes: a brick field with stone
// at both sides, and, where `edge` is given, a stone band under the tiles with hanging corbels.
//   top: the roof's height at a distance from the middle; brickFrom, stoneFrom: where
//   the plain wall below stops; edge: { depth, out, corbel: { w, h, gap, out }, clear(d) }
function gableTop(f, { middle, half, field, top, brickFrom, stoneFrom, edge }) {
  const end = (d) => top(d) - (edge ? edge.depth - 0.02 : TUCK);
  flatShape(f, BRICK, [[middle - field, brickFrom], [middle + field, brickFrom], [middle + field, end(field)], [middle, end(0)], [middle - field, end(field)]]);
  for (const way of [-1, 1]) {
    flatShape(f, STONE, [[middle + way * field, stoneFrom], [middle + way * half, stoneFrom], [middle + way * half, end(half)], [middle + way * field, end(field)]]);
  }
  if (!edge) return;
  const { depth, out, corbel } = edge, low = (d) => top(d) - depth, high = (d) => top(d) - TUCK;
  for (const way of [-1, 1]) {
    const s = middle + way * half;
    f.quad(PALE, [middle, low(0), out], [s, low(half), out], [s, high(half), out], [middle, high(0), out], [0, 0, 1]);
    f.quad(PALE, [middle, low(0), 0], [s, low(half), 0], [s, low(half), out], [middle, low(0), out], [0, -1, 0]);
    f.quad(PALE, [s, low(half), 0], [s, low(half), out], [s, high(half), out], [s, high(half), 0], [way, 0, 0]);
  }
  const reach = field - 0.1;
  for (const d of spread(Math.round((reach * 2) / corbel.gap), -reach, reach)) {
    if (edge.clear?.(d)) continue;
    const upper = low(Math.max(0, Math.abs(d) - corbel.w / 2)) + 0.02; // ends behind the band
    f.box(PALE, middle + d - corbel.w / 2, middle + d + corbel.w / 2, low(d) - corbel.h, upper, 0, corbel.out, { skip: 'back top', bottom: true });
  }
}

// Half a round column standing out of a wall
function halfColumn(f, layer, s, r0, r1, y0, y1) {
  const steps = 6;
  for (let i = 0; i < steps; i++) {
    const [a, c] = [(i / steps) * Math.PI, ((i + 1) / steps) * Math.PI], m = (a + c) / 2;
    const p = (angle, r, y) => [s + Math.cos(angle) * r, y, Math.sin(angle) * r];
    f.quad(layer, p(a, r0, y0), p(c, r0, y0), p(c, r1, y1), p(a, r1, y1), [Math.cos(m), 0, Math.sin(m)]);
  }
}

// A round plate lying on a wall, `out` proud of it
function plate(f, layer, s, y, r, out, sides = 20) {
  const p = (i, t) => [s + Math.cos((i / sides) * 2 * Math.PI) * r, y + Math.sin((i / sides) * 2 * Math.PI) * r, t];
  for (let i = 0; i < sides; i++) {
    const m = ((i + 0.5) / sides) * 2 * Math.PI;
    f.tri(layer, [s, y, out], p(i, out), p(i + 1, out), [0, 0, 1]);
    f.quad(layer, p(i, 0), p(i + 1, 0), p(i + 1, out), p(i, out), [Math.cos(m), Math.sin(m), 0]);
  }
}

// ---------- the west front ----------
function westFront(b) {
  const z = MAIN.z0, run = facingWest(X(1, MAIN.half), X(-1, MAIN.half), z), f = face(b, run), middle = MAIN.half;
  const E = ENTRANCE;
  // Stone storeys, with the entrance arch cut through
  const windows = [7.0, 4.2, -4.2, -7.0].map((d) => MIDDLE + d).flatMap((x) => [
    sash(x, 1.0, 1.7, 3.1, 2, 2), sash(x, 1.3, 5.1, 7.3, 3, 4), sash(x, 1.3, 8.9, 11.5, 3, 4), // the third floor's tops are half hidden: drawn flat
  ]);
  const arch = { on: MIDDLE, y: E.floor, w: E.half * 2, h: E.crown - E.floor, arch: 'round', depth: E.screen, fill: null };
  clad(b, STONE, run, START, FIELD_BASE, [...windows, arch]);

  // The brick field: six arched windows, 2.8 m apart, then the gable
  const field = facingWest(MIDDLE + FIELD, MIDDLE - FIELD, z);
  clad(b, BRICK, field, FIELD_BASE, FIELD_SQUARE, [-7.0, -4.2, -1.4, 1.4, 4.2, 7.0].map((d) =>
    sash(MIDDLE + d, 1.9, 13.3, 15.9, 2, 3, { arch: 'round', frame: 0.2, frameLayer: PALE })));
  gableTop(f, {
    middle, half: MAIN.half, field: FIELD, top: roofAt, brickFrom: FIELD_SQUARE, stoneFrom: FIELD_BASE,
    edge: { depth: 0.8, out: 0.12, corbel: { w: 0.25, h: 0.45, gap: 0.85, out: 0.1 }, clear: (d) => Math.abs(Math.abs(d) - COLUMNS.d) < 0.5 },
  });
  band(b, PALE, facingWest(MIDDLE + FIELD + 0.15, MIDDLE - FIELD - 0.15, z), { y0: 12.8, y1: FIELD_BASE, out: 0.15 });

  // Two half-round columns, each carrying a small figure
  const C = COLUMNS;
  for (const s of [middle - C.d, middle + C.d]) {
    f.box(PALE, s - 0.4, s + 0.4, 12.6, C.y0 + 0.02, 0, 0.4, { skip: 'back', bottom: true });
    halfColumn(f, PALE, s, C.r, C.r, C.y0, C.y1);
    halfColumn(f, PALE, s, C.r, 0.42, C.y1, C.capital - 0.12);
    f.box(PALE, s - 0.45, s + 0.45, C.capital - 0.12, C.capital, 0, 0.45, { skip: 'back', bottom: true });
    f.cylinder(PALE, s, 0.15, 0.2, C.capital, C.top - 0.25, { sides: 8, r1: 0.15 });
    f.cylinder(PALE, s, 0.15, 0.12, C.top - 0.25, C.top, { sides: 8, r1: 0.08 });
  }
  plate(f, PALE, middle, 17.6, 0.6, 0.08);
  plate(f, 'shadow', middle, 17.6, 0.42, 0.11);

  entrance(b, f, middle);
}

function entrance(b, f, middle) {
  const E = ENTRANCE, S = WEST_STEPS, z = MAIN.z0, back = z + E.deep, x0 = MIDDLE - E.half, x1 = MIDDLE + E.half;
  // The surround, from the landing up round the arch: its front and both edges
  const ring = (wider) => openingOutline({ at: middle, y: E.floor, w: (E.half + wider) * 2, h: E.crown + wider - E.floor, arch: 'round' });
  const inner = ring(0), outer = ring(E.surround), center = (E.floor + E.crown) / 2;
  for (let i = 1; i < inner.length; i++) {
    const j = (i + 1) % inner.length, p = ([s, y], t) => [s, y, t];
    const away = [(inner[i][0] + inner[j][0]) / 2 - middle, (inner[i][1] + inner[j][1]) / 2 - center, 0];
    f.quad(PALE, p(inner[i], E.proud), p(outer[i], E.proud), p(outer[j], E.proud), p(inner[j], E.proud), [0, 0, 1]);
    f.quad(PALE, p(outer[i], 0), p(outer[j], 0), p(outer[j], E.proud), p(outer[i], E.proud), away);
    f.quad(PALE, p(inner[i], 0), p(inner[j], 0), p(inner[j], E.proud), p(inner[i], E.proud), away.map((v) => -v));
  }
  // The pierced screen in the arch: a stone lattice over a dark ground
  const screen = openingOutline({ at: middle, y: E.soffit, w: E.half * 2, h: E.crown - E.soffit, arch: 'round' }), front = -E.screen + 0.04;
  flatShape(f, 'shadow', screen, -E.screen);
  lattice(f, STONE, screen, { pitch: 0.4, width: 0.08, out: front });
  f.box(STONE, middle - E.half, middle + E.half, E.soffit, E.soffit + 0.18, -E.screen, front + 0.02, { skip: 'back left right', bottom: true });
  // The recess under it, back to the shut doors
  wall(b, STONE, [x1, z + E.screen], [x1, back], E.floor, E.soffit);
  wall(b, STONE, [x0, back], [x0, z + E.screen], E.floor, E.soffit);
  clad(b, STONE, facingWest(x0, x1, back), E.floor - 0.02, E.soffit, [
    { on: MIDDLE, y: E.floor, w: 1.8, h: 2.8, depth: 0.1, fill: 'door', bars: { across: 2, up: 1 }, barLayer: 'darkFrame', barWidth: 0.03 },
  ]);
  b.flat(STONE, rectangle(x0, x1, z + E.screen, back), E.floor);
  b.flat(STONE, rectangle(x0, x1, z + E.screen, back), E.soffit, -1);
  steps(f, middle, S, z - S.landing);
}

// A landing against a wall, and the steps in front of it. deep: of the landing
function steps(f, middle, { half, top, risers, run }, deep) {
  f.box(PALE, middle - half, middle + half, 0, top, 0, deep, { skip: 'back' });
  f.stairs(PALE, middle - half, middle + half, deep, (top * (risers - 1)) / risers, { steps: risers - 1, run });
}

// ---------- one long side, west to east: side 1 = north, -1 = south ----------
function longSide(b, side) {
  const m = MAIN, w = WING, p = PORCH, e = EAST, top = m.eave - TUCK, wingTop = w.eave - TUCK, out = COURSE.out;
  const at = (d) => X(side, d);
  const course = (run, options) => band(b, PALE, run, COURSE, options);

  // The main part beside the west front, and above the wing
  const corner = facingOut(side, m.half, m.z0, w.z0);
  clad(b, STONE, corner, START, top);
  course(corner, { hi: -out });
  clad(b, BRICK, facingOut(side, m.half, w.z0, w.z1), wingTop - 0.1, top);

  // The middle: pairs of windows on every floor, but none at the ground where the porch stands
  const pairs = (centers, y0, y1) => centers.flatMap((z) => [z - 0.75, z + 0.75].map((on) => sash(on, 1.1, y0, y1, 3, 4)));
  const centers = [69.75, 65.9, 62.05, 58.2];
  const low = facingOut(side, m.half, p.z1, m.z1), high = facingOut(side, m.half, w.z1, m.z1);
  clad(b, BRICK, low, START, p.roof, pairs(centers.slice(0, 3), 1.3, 3.5));
  clad(b, BRICK, high, p.roof, top, [[5.05, 7.2], [8.9, 11.0], [12.45, 14.5]].flatMap(([y0, y1]) => pairs(centers, y0, y1)));
  band(b, STONE, low, { y0: START, y1: BASE.side, out: BASE.out });
  course(low, { lo: -out, hi: -out });
  band(b, PALE, high, THIN_COURSE);

  wing(b, side, course);

  // The porch: brick with a parapet round a flat gravel roof
  const porchEast = facingEast(at(m.half), at(p.out), p.z1), porchSide = facingOut(side, p.out, p.z0, p.z1);
  clad(b, BRICK, porchEast, START, p.roof, [{ ...PORCH_DOOR, on: at(PORCH_DOOR.d) }]);
  clad(b, BRICK, porchSide, START, p.roof);
  course(porchEast, ends(side, 0, out));
  course(porchSide, { lo: -out });
  const box = (d0, d1, z0, z1) => b.box(BRICK, Math.min(at(d0), at(d1)), Math.max(at(d0), at(d1)), p.roof, p.top, z0, z1);
  box(m.half, p.out, p.z1 - p.parapet, p.z1);
  box(p.out - p.parapet, p.out, p.z0, p.z1 - p.parapet);
  b.flat('gravel', rectangle(...[at(m.half), at(p.out)].sort((i, j) => i - j), p.z0, p.z1), p.roof);
  const s = along(porchEast, at(PORCH_DOOR.d));
  face(b, porchEast).stairs(PALE, s - 0.7, s + 0.7, 0, (PORCH_DOOR.y * 2) / 3, { steps: 2, run: 0.3 });

  // The east block: the wall by which it stands out, closed up to the slope, then its side
  const step = facingWest(at(m.half), at(e.half), e.z0), eastTop = e.eave - TUCK;
  clad(b, BRICK, step, START, eastTop);
  flatShape(face(b, step), BRICK, [[along(step, at(m.half)), eastTop], [along(step, at(e.half)), eastTop], [along(step, at(m.half)), top]]);
  course(step, ends(side, 0, out));
  const outer = facingOut(side, e.half, e.z0, e.z1), stone = 0.9, bays = [74.3, 77.8];
  cornered(b, outer, START, eastTop, bays.flatMap((z) => [[1.3, 3.5], [5.1, 7.3], [8.9, 11.1]].map(([y0, y1]) => sash(z, 2.6, y0, y1, 4, 4))), { lo: stone, hi: stone });
  for (const z of bays) pattern(b, outer, z, 2.6, 7.5, 8.7);
  course(outer);
  band(b, PALE, outer, { y0: 12.7, y1: 13.1, out: 0.12 });
  const f = face(b, outer), length = e.z1 - e.z0;
  for (const c of spread(10, stone, length - stone)) f.box(PALE, c - 0.1, c + 0.1, 12.2, 12.7, 0, 0.1, { skip: 'back top', bottom: true });
}

function wing(b, side, course) {
  const w = WING, top = w.eave - TUCK, out = COURSE.out, at = (d) => X(side, d);
  // West face: no windows, two panels of patterned brick
  const west = facingWest(at(MAIN.half), at(w.out), w.z0), panel = at(PANEL.d);
  clad(b, STONE, west, START, top, PANEL.rows.map(([y0, y1]) => ({ on: panel, w: PANEL.w, y: y0, h: y1 - y0, depth: 0, fill: BRICK })));
  for (const [y0, y1] of PANEL.rows) pattern(b, west, panel, PANEL.w, y0, y1);
  course(west, ends(side, 0, out));

  // The end, under its gable
  const end = facingOut(side, w.out, w.z0, w.z1), square = 11.6;
  clad(b, STONE, end, START, square, [48.8, 53.8].flatMap((z) => [pair(z, 2.2, 1.4, 3.6), pair(z, 2.2, 5.1, 7.3), pair(z, 2.2, 8.9, 11.0)]));
  gableTop(face(b, end), {
    middle: WING_HALF, half: WING_HALF, field: 3.9, top: wingRoofAt, brickFrom: square, stoneFrom: square,
    edge: { depth: 0.5, out: 0.1, corbel: { w: 0.18, h: 0.3, gap: 0.6, out: 0.08 } },
  });
  course(end);

  // East face: brick with a stone corner, in two parts: beside the porch, and above it
  const low = facingEast(at(PORCH.out), at(w.out), w.z1), high = facingEast(at(MAIN.half), at(w.out), w.z1), corner = ends(side, 0, 0.9);
  cornered(b, low, START, PORCH.roof, [sash(at(13.6), 1.0, 1.3, 3.5, 3, 4)], corner);
  cornered(b, high, PORCH.roof, top, [sash(at(12.8), 1.6, 5.05, 7.2, 4, 4), sash(at(12.8), 1.6, 8.9, 11.0, 4, 4)], corner);
  course(low, ends(side, 0, out));
}

// ---------- the east front ----------
function eastFront(b) {
  const { half, z1: z } = EAST, S = EAST_STEPS, run = facingEast(MIDDLE - half, MIDDLE + half, z), stone = 1.3, square = 16.0;
  const bays = [[-9.2, 2.9], [-5.2, 2.8], [5.2, 2.8], [9.2, 2.9]].map(([d, w]) => [MIDDLE + d, w]);
  const rows = [[1.1, 3.2], [4.6, 6.7], [8.9, 11.0], [12.5, 14.5]]; // the top row is a guess
  const doors = { on: MIDDLE, w: 4.4, y: S.top, h: 2.7, depth: 0.15, fill: 'glassLight', reveal: 'darkFrame', bars: { across: 4, up: 1 }, barLayer: 'darkFrame', barWidth: 0.06 };
  cornered(b, run, START, square, [...bays.flatMap(([x, w]) => rows.map(([y0, y1]) => pair(x, w, y0, y1))), doors], { lo: stone, hi: stone });
  for (const [x, w] of bays) pattern(b, run, x, w, 3.4, 4.4);
  band(b, STONE, run, { y0: START, y1: BASE.east, out: BASE.out }, { cut: [MIDDLE - doors.w / 2, MIDDLE + doors.w / 2] });
  const f = face(b, run);
  gableTop(f, { middle: half, half, field: half - stone, top: roofAt, brickFrom: square, stoneFrom: square });
  steps(f, half, S, S.landing - z);
}

// ---------- roofs ----------
// One slope of a tile roof, with stone closing its underside, its eave and its
// ends. axis: the way the ridge runs ('x' or 'z'), from a0 to a1; low and high:
// [the other coordinate, y] at the eave and at the ridge; closed: which ends to close.
function slope(b, axis, a0, a1, [cLow, yLow], [cHigh, yHigh], closed = [true, true]) {
  const p = (a, c, y, v = 0) => (axis === 'z' ? [c, y, a, a, v] : [a, y, c, a, v]);
  const n = (da, dy, dc) => (axis === 'z' ? [dc, dy, da] : [da, dy, dc]);
  const out = Math.sign(cLow - cHigh), long = Math.hypot(cLow - cHigh, yHigh - yLow), t = TILE_EDGE;
  b.quad('roof', p(a0, cLow, yLow, -long), p(a1, cLow, yLow, -long), p(a1, cHigh, yHigh), p(a0, cHigh, yHigh), n(0, 1, out));
  b.quad(STONE, p(a0, cLow, yLow - t), p(a1, cLow, yLow - t), p(a1, cHigh, yHigh - t), p(a0, cHigh, yHigh - t), n(0, -1, -out));
  b.quad(STONE, p(a0, cLow, yLow - t), p(a1, cLow, yLow - t), p(a1, cLow, yLow), p(a0, cLow, yLow), n(0, 0, out));
  [[a0, -1], [a1, 1]].forEach(([a, way], i) => {
    if (closed[i]) b.quad(STONE, p(a, cLow, yLow - t), p(a, cLow, yLow), p(a, cHigh, yHigh), p(a, cHigh, yHigh - t), n(way, 0, 0));
  });
}

function roofs(b) {
  const m = MAIN, e = EAST, w = WING, join = e.z0 - GABLE; // the east block's wider eaves start a little before its wall
  for (const side of [-1, 1]) {
    const eave = (half) => [X(side, half + EAVE), roofAt(half + EAVE)], ridge = [MIDDLE, m.ridge];
    slope(b, 'z', m.z0 - GABLE, join, eave(m.half), ridge, [true, false]);
    slope(b, 'z', join, e.z1 + GABLE, eave(e.half), ridge);
    // The wing's roof ends against the main wall, below its eave
    const [a0, a1] = [X(side, m.half), X(side, w.out + GABLE)].sort((p, q) => p - q), closed = side > 0 ? [false, true] : [true, false];
    for (const [z, by] of [[w.z0 - EAVE, WING_HALF + EAVE], [w.z1 + WING_EAST_EAVE, WING_HALF + WING_EAST_EAVE]]) {
      slope(b, 'x', a0, a1, [z, wingRoofAt(by)], [WING_MIDDLE, w.ridge], closed);
    }
  }
}

// ---------- walking ----------
// Closed blocks at the outer face of the walls. Only the west entrance recess is
// open, as far as its shut doors. The roofs are blocked in three steps each.
function collision(b) {
  const m = MAIN, e = EAST, w = WING, p = PORCH, E = ENTRANCE, back = m.z0 + E.deep;
  const [x0, x1, r0, r1] = [X(-1, m.half), X(1, m.half), X(-1, E.half), X(1, E.half)];
  const box = (side, d0, d1, z0, z1, y0, y1) => boxSolid(b, X(side, d0), X(side, d1), z0, z1, y0, y1);
  const third = (low, high, i) => low + ((high - low) * i) / 3;
  return [
    ringSolid(b, [[x0, m.z0], [r0, m.z0], [r0, back], [r1, back], [r1, m.z0], [x1, m.z0], [x1, m.z1], [x0, m.z1]], -Infinity, m.eave),
    boxSolid(b, r0, r1, m.z0, back, E.soffit, m.eave),
    boxSolid(b, X(-1, e.half), X(1, e.half), e.z0, e.z1, -Infinity, e.eave),
    ...[-1, 1].flatMap((side) => [
      box(side, m.half, w.out, w.z0, w.z1, -Infinity, w.eave),
      box(side, m.half, p.out, p.z0, p.z1, -Infinity, p.top),
      ...[0, 1, 2].map((i) => box(side, m.half, w.out, w.z0 + third(0, WING_HALF, i), w.z1 - third(0, WING_HALF, i), third(w.eave, w.ridge, i), third(w.eave, w.ridge, i + 1))),
    ]),
    ...[[m, m.eave], [e, e.eave]].flatMap(([part, eave]) => [0, 1, 2].map((i) => {
      const half = third(part.half, 0, i);
      return boxSolid(b, X(-1, half), X(1, half), part.z0, part.z1, third(eave, m.ridge, i), third(eave, m.ridge, i + 1));
    })),
  ];
}

function passages(b) {
  const W = WEST_STEPS, E = EAST_STEPS, inside = MAIN.z0 + ENTRANCE.deep - 0.42, x = MIDDLE;
  return [
    // Up the steps: each is given at half its height, within a step of both its ends
    passage(b, 'Bridge Hall west steps and entrance recess', [x, W.foot - 0.4], [x, inside], W.top / 2),
    passage(b, 'Bridge Hall east steps', [x, E.foot + 0.5], [x, EAST.z1 + 0.6], E.top / 2),
    passage(b, 'Bridge Hall west doors', [x, inside], [x, inside + 1.5], W.top, 'blocked'),
    passage(b, 'Bridge Hall east doors', [x, EAST.z1 + 0.6], [x, EAST.z1 - 1.5], E.top, 'blocked'),
    ...[-1, 1].map((side) => passage(b, `Bridge Hall ${side > 0 ? 'north' : 'south'} side door`, [X(side, PORCH_DOOR.d), PORCH.z1 + 1.2], [X(side, PORCH_DOOR.d), PORCH.z1 - 1], 0, 'blocked')),
  ];
}

export function buildBridgeHall({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  westFront(b);
  band(b, PALE, facingWest(X(1, MAIN.half), X(-1, MAIN.half), MAIN.z0), COURSE, {
    lo: COURSE.out, hi: COURSE.out, cut: [X(-1, ENTRANCE.half + ENTRANCE.surround), X(1, ENTRANCE.half + ENTRANCE.surround)],
  });
  for (const side of [1, -1]) longSide(b, side);
  eastFront(b);
  roofs(b);

  const m = MAIN, e = EAST, w = WING, p = PORCH, W = WEST_STEPS, S = EAST_STEPS;
  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = (d0, d1, z0, z1) => scene(rectangle(Math.min(X(1, d0), X(1, d1)), Math.max(X(1, d0), X(1, d1)), z0, z1)); // d below 0: south of the middle
  const northHalf = [[m.half, m.z0], [m.half, w.z0], [w.out, w.z0], [w.out, w.z1], [p.out, w.z1], [p.out, p.z1], [m.half, p.z1], [m.half, e.z0], [e.half, e.z0], [e.half, e.z1]];
  const outline = scene([...northHalf.map(([d, z]) => [X(1, d), z]), ...[...northHalf].reverse().map(([d, z]) => [X(-1, d), z])]);
  const recess = [-ENTRANCE.half, ENTRANCE.half, m.z0 - 0.1, m.z0 + ENTRANCE.deep]; // a little over the landing, so no seam is left
  const ramp = (from, to, top) => ({ from: b.toScene(MIDDLE, from), to: b.toScene(MIDDLE, to), y0: 0, y1: top });
  return {
    height: m.ridge,
    collision: collision(b),
    walk: [
      { ring: box(...recess), y: W.top },
      { ring: box(-W.half, W.half, W.landing, m.z0), y: W.top },
      { ring: box(-W.half, W.half, W.foot, W.landing + 0.05), ramp: ramp(W.foot, W.landing, W.top) },
      { ring: box(-S.half, S.half, e.z1, S.landing), y: S.top },
      { ring: box(-S.half, S.half, S.landing - 0.05, S.foot), ramp: ramp(S.foot, S.landing, S.top) },
    ],
    ceilings: [{ ring: box(...recess.slice(0, 2), m.z0, recess[3]), height: ENTRANCE.soffit }],
    // The whole footprint, so no surveyed tree stands inside it, however short (first entry)
    roofs: [
      { height: 0.1, ring: outline },
      { height: m.eave, ring: box(-m.half, m.half, m.z0, m.z1) }, { height: e.eave, ring: box(-e.half, e.half, e.z0, e.z1) },
      ...[-1, 1].flatMap((side) => [
        { height: w.eave, ring: box(side * m.half, side * w.out, w.z0, w.z1) }, { height: p.top, ring: box(side * m.half, side * p.out, p.z0, p.z1) },
      ]),
    ],
    paved: [box(-W.half, W.half, W.foot, m.z0), box(-S.half, S.half, e.z1, S.foot)], // no grass or trees through the steps
    passages: passages(b),
    minimap: [outline],
  };
}
