// Gwynn Wilson Student Union (USC code STU): a four-story block round a small
// open court, under a ring of tiled roof. Stone fronts with brick bands and
// arches face north and east, and turn the corners as three pavilions; the rest
// of the west and south walls is plain brick. What the numbers rest on:
//   * measured: the plan (USC's footprint), the entrance points, the roof's
//     planes, the court and its floor (LiDAR, about 0.3 m, squared up to close);
//   * read off photographs (reference/building-photos/usc-STU): the openings,
//     bands and chimneys, about 0.4 m along the walls and 0.5 m in height.
// Guesses:
//   * the court's walls: plain brick, windows about 3 m apart on the west wall's
//     heights; its gravel floor;
//   * the middle of the south wall's upper floors, and where the windows above
//     its louvre stand (a photograph shows only a sill); the northwest pavilion's
//     upper north face, mirrored from the northeast one; the east front's
//     bays at x -46.1 and -65.7, placed by symmetry;
//   * the east steps (five risers to 0.8 m), the portal's doors, and the full
//     wording over it (only "NN WILSON" can be read in a photograph);
//   * how far the chimneys stand out, the tops of their flues, the roof stubs;
//   * all door leaves, panes, brackets and the carving, which is an original,
//     simplified pattern; the colors.
// Adjusted so that things fit: the southeast pavilion's ground windows start
// and end up to 0.23 m higher, so their arches rest on the band that runs round
// the corner; its upper windows are 2.75 m apart; the third-floor arches' rings
// are 0.6 and 0.42 m deep; the attic windows are 0.68 m tall; the portal's
// recess is straight, 2.7 m wide, where the footprint widens to 3.4 at the front.
// The west doors start above the Tutor plaza's seating tiers and hedge
// (tutor-plaza.js), which hide what is below. Left out: the areaway and rail on the
// north, a pale box and small red roof in the court. Every door is shut.
import * as THREE from 'three';
import { Builder, circle, rectangle, spread } from './kit.js';
import { wall, openingOutline } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'parksideBrick', STONE = 'stone', PALE = 'limestone', CARVED = 'castStone';

// ---------- plan and heights ----------
// Campus-grid meters: x toward campus north, z toward campus east
const PLAN = { x0: -68.25, x1: -31.55, z0: -26.6, z1: 10.1 };
const LENGTH = 36.7; // of every side
const COURT = { x0: -58.06, x1: -47.28, z0: -17.71, z1: -5.63, floor: 5.9 };
const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under an opening
const SPLIT = 6.6; // the walls are cut in two here, behind the string course

// Roof: every plane has the same pitch
const PITCH = 0.316, EAVE = 16.1, RIDGE = 18.76, COURT_EAVE = 16.45;
const TILE_EDGE = 0.2; // the roof's thickness at its edge
const OVER = 0.45, COURT_OVER = 0.3; // how far it passes the walls
const GUTTER = { out: 0.12, y0: 15.78, y1: 15.93 };
const WALL_TOP = EAVE - 0.1, COURT_WALL_TOP = COURT_EAVE - 0.1; // walls end inside that thickness

// ---------- a wall's own coordinates ----------
// s runs along a wall from its left end as seen from outside
const northS = (z) => PLAN.z1 - z, eastS = (x) => x - PLAN.x0, westS = (x) => PLAN.x1 - x, southS = (z) => z - PLAN.z0;
const NE_EDGE = northS(2.9), NW_EDGE = northS(-19.35), WEST_EDGE = westS(-36.5), SOUTH_EDGE = southS(2.1); // where the pavilions end

// ---------- bands ----------
const BASE = { y1: 1.5, out: 0.12 };
const IMPOST = { y0: 4.0, y1: 4.2, out: 0.1 };
const COURSE = { bracket: 6.4, y0: 6.72, y1: 7.1, out: 0.28 }; // the corbelled string course
const PLAIN_COURSE = { y0: 6.45, y1: 7.1, out: 0.12 }; // on the brick walls
const LOW_BANDS = [4.35, 4.9, 5.45, 6.0], HIGH_BANDS = [10.6, 11.2, 11.8, 12.4, 13.0], BAND = 0.3;
const CORNICE = { y0: 13.7, y1: 15.1 };
const COLUMN = { r: 0.19, y0: COURSE.y1, y1: CORNICE.y0 };
const CORNER_COLUMNS = [0.22, 0.65]; // distances from the corner

// ---------- openings (at: their center, in the wall's own coordinate) ----------
const GLASS = { fill: 'glassLight', depth: 0.3, barLayer: 'frame', barWidth: 0.03, reveal: PALE };
// ring: depth of the arch ring round it, in blocks of brick and stone
const groundArch = (at, more) => ({ ...GLASS, at, y: 1.7, w: 2.05, h: 3.4, arch: 'round', depth: 0.35, bars: { across: 4, up: 4 }, ring: 0.85, ...more });
const pair = (c, y0 = 7.15, y1 = 8.6, w = 0.95, gap = 0.65) => [c - gap, c + gap].map((at) => ({ ...GLASS, at, y: y0, w, h: y1 - y0, bars: { across: 2, up: 2 } }));
const twin = (at) => ({ ...GLASS, at, y: 10.4, w: 1.9, h: 2.3, arch: 'round', bars: { across: 4, up: 2 }, ring: 0.42, head: true }); // two lights under one carved head
const tallArch = (at) => ({ ...GLASS, at, y: 10.4, w: 2.3, h: 4.2, arch: 'round', bars: { across: 4, up: 4 }, ring: 0.6 });

const NORTH_DOOR = { at: northS(6.2), y: 0.8, w: 2.25, h: 4.7, arch: 'round', depth: 0.5, fill: 'door', reveal: PALE, ring: 0.85 };
const LEDGE = { half: 1.7, top: 0.45, out: 1.1 }; // the stone ledge in front of it
const NORTH_GROUND = [0.7, -3.9, -8.2, -12.6, -16.9, -22.4].map(northS);
const NORTH_BAYS = [0.7, -3.9, -12.6, -16.9].map(northS);
const NORTH_CHIMNEY = northS(-8.2);

const PORTAL_X = -49.8, PORTAL = eastS(PORTAL_X);
const EAST_OFFSETS = [3.7, 6.5, 9.75, 12.5, 15.9];
const EAST_BAYS = EAST_OFFSETS.flatMap((d) => [PORTAL - d, PORTAL + d]);
const RECESS = { half: 1.35, floor: 0.8, crown: 5.6, soffit: 3.95, deep: 1.22, screen: 0.3 };
const PORTAL_ARCH = { at: PORTAL, y: RECESS.floor, w: RECESS.half * 2, h: RECESS.crown - RECESS.floor, arch: 'round', depth: RECESS.screen, fill: null, reveal: PALE, ring: 0.45, layers: [CARVED, PALE] };
// The landing is the top step; the slope walked on touches every step's front edge
const STEPS = { half: 2.0, landing: 0.8, risers: 5, run: 0.32 };
const STEPS_EDGE = PLAN.z1 + STEPS.landing, STEPS_FOOT = STEPS_EDGE + STEPS.risers * STEPS.run; // 10.9 and 12.5

// The plain brick walls: [center, width]
const ROWS = { low: [7.15, 8.9], middle: [10.3, 12.5], top: [14.0, 15.3] };
const brickWindow = (at, w, [y0, y1]) => ({ ...GLASS, at, y: y0, w, h: y1 - y0, depth: 0.25, reveal: BRICK, bars: { across: 2, up: 3 }, sill: y0 > 8 });
const W = 1.15, NARROW = 0.7;
const WEST_WINDOWS = {
  low: [[-37.5, NARROW], [-41.3, W], [-65.5, W]],
  middle: [-40.8, -43.2, -51.5, -53.1, -56.2, -58.8, -60.5, -64.1, -65.8].map((x) => [x, W]),
  top: [...[-40.4, -41.5, -43.4, -44.6].map((x) => [x, NARROW]), ...[-48.9, -51.5, -53.1, -56.2, -58.8, -60.5, -64.1, -65.8].map((x) => [x, W])],
};
const LOUVRE_WINDOWS = [-0.3, 1.1]; // above the louvre, in the two upper rows
const SOUTH_WINDOWS = [-3.6, -5.0, -8.3, -9.6, -13.3, -14.6, -17.4, -18.7, -22.2, -24.1, -25.4];
const LOUVRE = { at: southS(0.4), y: 7.15, w: 3.0, h: 1.55, depth: 0.2, fill: 'darkStone', reveal: PALE, bars: { across: 3, up: 9 }, barLayer: PALE, barWidth: 0.04 };
const EAVE_BAND = [14.9, 15.3]; // stone, broken by the top windows

// West doors: 1.28 is just over the plaza's tiers, 1.5 just under the top of its hedge
const CAREER = { at: westS(-40.2), y: 1.5, w: 3.4, h: 2.45, depth: 1.15, fill: PALE, reveal: PALE, frame: 0.35, frameLayer: PALE };
const MAIN_DOOR = { at: westS(-48.7), y: 1.28, w: 2.2, h: 4.42, arch: 'round', depth: 0.4, fill: 'door', reveal: PALE, ring: 0.5 };
const CREDIT = { at: westS(-58.9), y: 1.28, w: 2.4, h: 2.67, depth: 0.3, fill: 'door', reveal: PALE, frame: 0.4, frameLayer: PALE };

const ANNEX = { x0: -73.3, x1: PLAN.x0, z0: -3.9, z1: 1.7, top: 2.5 };
const CHIMNEYS = {
  north: { half: 1.3, out: 0.6, back: -1.0, y0: 10.5, brick: 14.6, top: 17.3, flues: 20.2 },
  west: { at: westS(-38.65), half: 1.35, out: 0.9, back: -1.1, y0: 9.0, brick: 10.1, top: 18.0, flues: 20.5 },
};
const BREAST = { half: 1.6, y0: 6.7, y1: 10.5 };
const STUBS = [[-39.6, -12.0], [-39.6, -3.2], [-46.8, 7.3]].map(([x, z]) => ({ x, z, roof: EAVE + PITCH * Math.min(PLAN.x1 - x, PLAN.z1 - z) }));
const STUB = { half: 0.45, rise: 1.2 };
const INK = '#4A4038';

// ---------- helpers ----------
// A Builder in a wall's own axes: x along it from its left end, z out of it
const face = (b, from, to) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// The part of a wall from s0 to s1, with those of the openings that lie in it
function skin(f, layer, s0, s1, openings) {
  for (const [y0, y1] of [[START, SPLIT], [SPLIT, WALL_TOP]]) {
    const inside = openings.filter((o) => o.at > s0 && o.at < s1 && o.y >= y0 && o.y < y1).map((o) => ({ ...o, at: o.at - s0 }));
    wall(f, layer, [s0, 0], [s1, 0], y0, y1, inside, { uStart: s0 });
  }
}

// A flat convex shape on a wall. points: [[s, y], ...]; out: meters in front of the wall
function flatShape(f, layer, points, out) {
  const p = ([s, y]) => [s, y, out, s, y];
  for (let i = 1; i < points.length - 1; i++) f.tri(layer, p(points[0]), p(points[i]), p(points[i + 1]), [0, 0, 1]);
}
const panel = (f, layer, s0, s1, y0, y1, out = 0.02) => flatShape(f, layer, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], out);

// A block on a wall, closed on every side but the wall's
const block = (f, layer, s0, s1, y0, y1, out, from = 0) => f.box(layer, s0, s1, y0, y1, from, out, { skip: 'back', bottom: true });

// What is left of s0..s1 beside the openings that cross the heights y0..y1
function between(s0, s1, y0, y1, openings) {
  const out = [];
  let start = s0;
  for (const o of openings.filter((c) => c.at > s0 && c.at < s1 && c.y < y1 && c.y + c.h > y0).sort((p, q) => p.at - q.at)) {
    if (o.at - o.w / 2 - start > 0.03) out.push([start, o.at - o.w / 2]);
    start = Math.max(start, o.at + o.w / 2);
  }
  if (s1 - start > 0.03) out.push([start, s1]);
  return out;
}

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

// Thin diagonal strips both ways over a convex shape, cut off at its edges
function lattice(f, layer, shape, { pitch = 0.36, width = 0.06, out }) {
  const n = Math.SQRT1_2, step = pitch * n;
  const mid = [0, 1].map((k) => (Math.min(...shape.map((p) => p[k])) + Math.max(...shape.map((p) => p[k]))) / 2);
  for (const ny of [n, -n]) {
    const zero = n * mid[0] + ny * mid[1], across = shape.map((p) => n * p[0] + ny * p[1] - zero);
    for (let k = Math.ceil(Math.min(...across) / step); k * step <= Math.max(...across); k++) {
      const c = zero + k * step;
      flatShape(f, layer, cutBy(cutBy(shape, n, ny, c + width / 2), -n, -ny, width / 2 - c), out + (ny > 0 ? 0 : 0.005));
    }
  }
}

// ---------- arches and brick bands ----------
const springOf = (o) => o.y + o.h - o.w / 2;
// Rings of neighboring arches meet halfway: how far each may reach sideways
function withLimits(openings) {
  const same = (o, p) => o !== p && p.ring && Math.abs(springOf(o) - springOf(p)) < 1;
  return openings.map((o) => (o.ring ? { ...o, limit: Math.min(99, ...openings.filter((p) => same(o, p)).map((p) => Math.abs(p.at - o.at) / 2)) } : o));
}

// Alternating blocks round an arch, a little proud of the wall
function archRing(f, o, out = 0.04) {
  const n = 13, r0 = o.w / 2, r1 = r0 + o.ring, y = springOf(o), layers = o.layers ?? [BRICK, PALE];
  const p = (r, i) => [o.at + Math.cos((i / n) * Math.PI) * r, y + Math.sin((i / n) * Math.PI) * r];
  for (let i = 0; i < n; i++) {
    const shape = cutBy(cutBy([p(r0, i), p(r1, i), p(r1, i + 1), p(r0, i + 1)], 1, 0, o.at + o.limit), -1, 0, o.limit - o.at);
    flatShape(f, layers[i % 2], shape, out);
  }
}

// Half the width an opening and its ring take from a brick band at height y
function halfGap(o, y) {
  if (!o.ring || y <= springOf(o)) return o.w / 2 + 0.12;
  const r = o.w / 2 + o.ring, up = y - springOf(o);
  return up >= r ? 0 : Math.min(o.limit, Math.sqrt(r * r - up * up));
}

// Level brick bands from s0 to s1, ending along the arch rings. clear: [s0, s1]
// where the highest band is left out (the lettering)
function bands(f, s0, s1, ys, openings, { h = BAND, clear = null } = {}) {
  ys.forEach((y, k) => {
    const cuts = openings.filter((o) => o.at > s0 && o.at < s1 && o.y < y + h && o.y + o.h + (o.ring ?? 0) > y)
      .map((o) => ({ at: o.at, low: halfGap(o, y), high: halfGap(o, y + h) }));
    if (clear && k === ys.length - 1) cuts.push({ at: (clear[0] + clear[1]) / 2, low: (clear[1] - clear[0]) / 2, high: (clear[1] - clear[0]) / 2 });
    // A band's opening hidden inside a wider one is dropped
    const free = cuts.filter((c) => !cuts.some((d) => d !== c && d.low > c.low && Math.abs(d.at - c.at) + c.low <= d.low)).sort((p, q) => p.at - q.at);
    let low = s0, high = s0;
    for (const c of [...free, { at: s1, low: 0, high: 0 }]) {
      let a = low, d = high, e = c.at - c.low, g = c.at - c.high;
      if (e < a) a = e = (a + e) / 2;
      if (g < d) d = g = (d + g) / 2;
      if (e - a + g - d > 0.1) flatShape(f, BRICK, [[a, y], [e, y], [g, y + h], [d, y + h]], 0.02);
      low = c.at + c.low;
      high = c.at + c.high;
    }
  });
}

// ---------- pieces of the stone fronts ----------
// The carved half-round over a pair of lights, and the post between them
function carvedHead(f, o) {
  const r = o.w / 2, y = springOf(o);
  const half = (k) => openingOutline({ at: o.at, y, w: o.w * k, h: r * k, arch: 'round' });
  flatShape(f, CARVED, half(1), -0.12);
  flatShape(f, PALE, half(0.76), -0.11);
  flatShape(f, CARVED, half(0.58), -0.1);
  f.quad(CARVED, [o.at - r, y, -0.12], [o.at + r, y, -0.12], [o.at + r, y, -o.depth], [o.at - r, y, -o.depth], [0, -1, 0]);
  f.box(PALE, o.at - 0.11, o.at + 0.11, o.y, y, -o.depth, -0.12, { skip: 'back top' });
}

// A square carved block: a plain rosette of our own
function carve(f, s, y, half = 0.25) {
  const diamond = (r) => [[s, y - r], [s + r, y], [s, y + r], [s - r, y]];
  panel(f, CARVED, s - half, s + half, y - half, y + half, 0.02);
  flatShape(f, PALE, diamond(half * 0.85), 0.03);
  flatShape(f, CARVED, diamond(half * 0.5), 0.04);
}

// A slim half-round column with its base and capital
function column(f, s) {
  const { r, y0, y1 } = COLUMN, steps = 6;
  const shaft = (r0, r1, ya, yb) => {
    for (let i = 0; i < steps; i++) {
      const [a, c] = [(i / steps) * Math.PI, ((i + 1) / steps) * Math.PI], m = (a + c) / 2;
      const p = (angle, radius, y) => [s + Math.cos(angle) * radius, y, Math.sin(angle) * radius];
      f.quad(PALE, p(a, r0, ya), p(c, r0, ya), p(c, r1, yb), p(a, r1, yb), [Math.cos(m), 0, Math.sin(m)]);
    }
  };
  block(f, PALE, s - 0.21, s + 0.21, y0, y0 + 0.2, 0.23);
  shaft(r - 0.02, r - 0.02, y0 + 0.2, y1 - 0.45);
  shaft(r - 0.02, r + 0.02, y1 - 0.45, y1 - 0.12);
  block(f, CARVED, s - 0.21, s + 0.21, y1 - 0.12, y1, 0.24);
}

// The bracketed cornice. lo, hi: true at an outer corner, where it runs on by its own depth
function cornice(f, s0, s1, lo, hi) {
  const slab = (y0, y1, out, layer = PALE) => block(f, layer, s0 - (lo ? out : 0), s1 + (hi ? out : 0), y0, y1, out);
  slab(CORNICE.y0, 13.85, 0.27);
  for (const s of spread(Math.round((s1 - s0) / 0.75), s0, s1)) f.box(CARVED, s - 0.14, s + 0.14, 13.85, 14.35, 0, 0.42, { skip: 'back top', bottom: true });
  slab(14.35, 14.8, 0.5);
  slab(14.8, CORNICE.y1, 0.6, CARVED);
}

// Everything below the second floor on a stone front, from s0 to s1
function stoneGround(f, openings, s0, s1, { lo = false, hi = false, clear } = {}) {
  const run = ({ y0 = START, y1, out }, layer) => {
    for (const [a, c] of between(s0, s1, y0, y1, openings)) block(f, layer, a - (lo && a === s0 ? out : 0), c + (hi && c === s1 ? out : 0), y0, y1, out);
  };
  run(BASE, STONE);
  run(IMPOST, CARVED);
  bands(f, s0, s1, LOW_BANDS, openings, { clear });
  for (const s of spread(Math.round((s1 - s0) / 0.6), s0, s1)) f.box(PALE, s - 0.1, s + 0.1, COURSE.bracket, COURSE.y0, 0, 0.2, { skip: 'back top', bottom: true });
  block(f, CARVED, s0 - (lo ? COURSE.out : 0), s1 + (hi ? COURSE.out : 0), COURSE.y0, COURSE.y1, COURSE.out);
}

// A pavilion's upper floors: brick panel and bands from a to c, columns, cornice
function pavilion(f, openings, s0, s1, [a, c], columns, lo, hi) {
  panel(f, BRICK, a, c, 9.0, 10.1);
  bands(f, a, c, HIGH_BANDS, openings);
  columns.forEach((s) => column(f, s));
  cornice(f, s0, s1, lo, hi);
}

const dress = (f, openings) => openings.forEach((o) => {
  if (o.ring) archRing(f, o);
  if (o.head) carvedHead(f, o);
});

// Two glazed leaves on a door panel lying `depth` behind the wall
function leaves(f, s, w, y0, y1, depth) {
  for (const side of [-1, 1]) {
    const [a, c] = [s + side * 0.1, s + side * (w / 2 - 0.14)].sort((p, q) => p - q);
    panel(f, 'glassLight', a, c, y0 + 0.85, y1 - 0.16, 0.02 - depth);
  }
  panel(f, 'darkFrame', s - 0.015, s + 0.015, y0, y1, 0.02 - depth);
}

// The leaves, the lintel and the pierced half-round panel in an arched doorway
function archedDoor(f, o, lintel) {
  const spring = springOf(o), t = -o.depth;
  leaves(f, o.at, o.w, o.y, lintel, o.depth);
  f.box(PALE, o.at - o.w / 2, o.at + o.w / 2, lintel, spring, t, t + 0.15, { skip: 'back left right', bottom: true });
  const shape = openingOutline({ at: o.at, y: spring, w: o.w, h: o.w / 2, arch: 'round' });
  flatShape(f, 'darkStone', shape, t + 0.02);
  lattice(f, PALE, shape, { out: t + 0.05 });
}

function lantern(f, s, y) {
  f.box('darkFrame', s - 0.03, s + 0.03, y + 0.5, y + 0.56, 0, 0.24, { skip: 'back', bottom: true });
  f.box('lanternGlass', s - 0.1, s + 0.1, y, y + 0.36, 0.1, 0.3, { bottom: true });
  f.box('darkFrame', s - 0.13, s + 0.13, y + 0.36, y + 0.5, 0.07, 0.33, { bottom: true });
}

// ---------- the four fronts ----------
function northFront(f) {
  const pavilions = [[7.75, 4.9], [-21.4, -24.25]].map((bays) => bays.map(northS));
  const openings = withLimits([
    NORTH_DOOR, ...NORTH_GROUND.map((s) => groundArch(s)),
    ...[...NORTH_BAYS, ...pavilions.flat()].flatMap((s) => pair(s)),
    ...NORTH_BAYS.map(tallArch), ...pavilions.flat().map(twin),
  ]);
  skin(f, STONE, 0, LENGTH, openings);
  stoneGround(f, openings, 0, LENGTH, { lo: true, hi: true });
  dress(f, openings);
  for (const s of NORTH_BAYS) {
    panel(f, BRICK, s - 1.6, s + 1.6, 9.0, 10.1);
    for (const y of [7.4, 8.05]) for (const side of [-1, 1]) panel(f, BRICK, s + side * 1.5 - 0.22, s + side * 1.5 + 0.22, y, y + 0.35);
    bands(f, s - 1.9, s + 1.9, [10.7, 11.5, 12.3, 13.1, 13.9, 14.7], openings, { h: 0.4 });
  }
  bands(f, NE_EDGE, NW_EDGE, [15.5], []); // under the eave
  pavilion(f, openings, 0, NE_EDGE, [northS(9.1), northS(3.6)], [...CORNER_COLUMNS, northS(3.2)], true, false);
  pavilion(f, openings, NW_EDGE, LENGTH, [northS(-20.1), northS(-25.6)], [...CORNER_COLUMNS.map((d) => LENGTH - d), northS(-19.7)], false, true);

  // The doorway, its jambs and the ledge
  const d = NORTH_DOOR;
  archedDoor(f, d, 3.7);
  for (const side of [-1, 1]) {
    const [a, c] = [d.at + side * (d.w / 2), d.at + side * (d.w / 2 + 0.35)].sort((p, q) => p - q);
    block(f, CARVED, a, c, d.y, springOf(d), 0.08);
  }
  block(f, PALE, d.at - LEDGE.half, d.at + LEDGE.half, START, LEDGE.top, LEDGE.out);
  lantern(f, northS(3.8), 2.7);
  for (const z of [-1.6, -6.05, -10.4, -14.75, -19.65]) carve(f, northS(z), 2.7);
}

function eastFront(f) {
  const openings = withLimits([
    PORTAL_ARCH, ...EAST_BAYS.map((s) => groundArch(s)),
    ...[PORTAL, ...EAST_BAYS].flatMap((s) => pair(s)), ...EAST_BAYS.map(twin),
    ...pair(PORTAL, 10.9, 12.6),
    ...[-1.5, -0.75, 0, 0.75, 1.5].map((d) => ({ at: PORTAL + d, y: 9.2, w: 0.6, h: 0.8, arch: 'round', depth: 0.12, fill: CARVED, reveal: PALE })), // the blind arcade
    ...EAST_BAYS.flatMap((s) => pair(s, 15.13, 15.81, 0.7, 0.5)), // the attic
  ]);
  skin(f, STONE, 0, LENGTH, openings);
  stoneGround(f, openings, 0, LENGTH, { clear: [PORTAL - 6.6, PORTAL + 6.6] });
  dress(f, openings);
  // Small basement windows in the base
  for (const s of EAST_BAYS) for (const d of [-0.45, 0.45]) {
    panel(f, 'frame', s + d - 0.34, s + d + 0.34, 0.4, 1.12, BASE.out + 0.015);
    panel(f, 'glass', s + d - 0.28, s + d + 0.28, 0.46, 1.06, BASE.out + 0.03);
  }
  for (const side of [-1, 1]) {
    const run = (a, c) => [PORTAL + side * a, PORTAL + side * c].sort((p, q) => p - q);
    for (const [a, c] of [run(2.6, 13.8), run(14.6, 17.4)]) {
      panel(f, BRICK, a, c, 9.0, 10.1);
      bands(f, a, c, HIGH_BANDS, openings);
    }
    for (const d of [2.1, 14.2]) column(f, PORTAL + side * d);
    for (const d of [8.12, 14.2]) carve(f, PORTAL + side * d, 2.7);
  }
  for (const d of CORNER_COLUMNS) for (const s of [d, LENGTH - d]) column(f, s);
  cornice(f, 0, LENGTH, false, false); // the pavilions' cornices run on round it at both corners

  // The frontispiece over the portal: arcade shelf, then a carved frame
  block(f, PALE, PORTAL - 1.85, PORTAL + 1.85, 10.1, 10.25, 0.2);
  for (const d of [-1.8, -1.125, -0.375, 0.375, 1.125, 1.8]) block(f, CARVED, PORTAL + d - 0.07, PORTAL + d + 0.07, 8.85, 9.2, 0.14);
  for (const side of [-1, 1]) {
    const [a, c] = [PORTAL + side * 1.25, PORTAL + side * 1.75].sort((p, q) => p - q);
    block(f, CARVED, a, c, 10.45, 13.4, 0.1);
    for (const y of [11.0, 11.7, 12.4]) flatShape(f, PALE, [[(a + c) / 2, y - 0.2], [(a + c) / 2 + 0.2, y], [(a + c) / 2, y + 0.2], [(a + c) / 2 - 0.2, y]], 0.12);
  }
  block(f, CARVED, PORTAL - 1.25, PORTAL + 1.25, 12.8, 13.4, 0.1);
  block(f, CARVED, PORTAL - 1.25, PORTAL + 1.25, 10.45, 10.7, 0.1);
  for (const d of [-0.9, -0.3, 0.3, 0.9]) flatShape(f, PALE, [[PORTAL + d, 12.9], [PORTAL + d + 0.2, 13.1], [PORTAL + d, 13.3], [PORTAL + d - 0.2, 13.1]], 0.12);

  f.sign('GWYNN WILSON', [PORTAL - 6.3, 0], [PORTAL - 2.1, 0], 5.99, 6.31, INK);
  f.sign('STUDENT UNION', [PORTAL + 2.1, 0], [PORTAL + 6.3, 0], 5.99, 6.31, INK);
  portal(f);
}

// The recess behind the portal's arch: the pierced panel, then a square porch back to the doors
function portal(f) {
  const R = RECESS, s0 = PORTAL - R.half, s1 = PORTAL + R.half, screen = -R.screen, back = -R.deep;
  const shape = openingOutline({ at: PORTAL, y: R.soffit, w: R.half * 2, h: R.crown - R.soffit, arch: 'round' });
  flatShape(f, 'darkStone', shape, screen);
  lattice(f, PALE, shape, { out: screen + 0.03 });
  f.box(PALE, s0, s1, R.soffit, R.soffit + 0.2, screen, screen + 0.08, { skip: 'back left right', bottom: true });
  wall(f, STONE, [s1, back], [s1, screen], R.floor, R.soffit);
  wall(f, STONE, [s0, screen], [s0, back], R.floor, R.soffit);
  const door = { at: R.half, y: R.floor, w: 1.9, h: 2.7, depth: 0.1, fill: 'door', reveal: PALE };
  wall(f, STONE, [s0, back], [s1, back], R.floor - 0.02, R.soffit, [door]);
  leaves(f, PORTAL, door.w, R.floor, R.floor + door.h, R.deep + door.depth);
  f.flat(PALE, rectangle(s0, s1, back - door.depth, screen), R.floor); // reaches in under the doors
  f.flat(PALE, rectangle(s0, s1, back, screen), R.soffit, -1);
  // Landing and steps
  const S = STEPS;
  f.box(PALE, PORTAL - S.half, PORTAL + S.half, 0, R.floor, 0, S.landing, { skip: 'back' });
  f.stairs(PALE, PORTAL - S.half, PORTAL + S.half, S.landing, (R.floor * (S.risers - 1)) / S.risers, { steps: S.risers - 1, run: S.run });
}

// What both plain brick walls have, from s0 to s1: string course, sills, the band
// under the eave, downpipes. lo: true where the course turns the corner
function brickTrim(f, openings, s0, s1, pipes, lo) {
  const { y0, y1, out } = PLAIN_COURSE;
  block(f, PALE, s0 - (lo ? out : 0), s1, y0, y1, out);
  for (const o of openings) if (o.sill) block(f, PALE, o.at - o.w / 2 - 0.1, o.at + o.w / 2 + 0.1, o.y - 0.13, o.y, 0.08);
  for (const [a, c] of between(s0, s1, ...EAVE_BAND, openings)) panel(f, PALE, a, c, ...EAVE_BAND, 0.02);
  for (const s of pipes) block(f, 'tile', s - 0.06, s + 0.06, START, 15.85, 0.16);
}

function westFront(f) {
  const bay = westS(-34.1);
  const openings = withLimits([
    groundArch(bay), ...pair(bay), twin(bay), CAREER, MAIN_DOOR, CREDIT,
    ...Object.entries(WEST_WINDOWS).flatMap(([row, list]) => list.map(([x, w]) => brickWindow(westS(x), w, ROWS[row]))),
    ...[-45.3, -52.3, -53.7].map((x) => brickWindow(westS(x), 1.0, [1.9, 3.5])),
    { ...brickWindow(westS(-53.7), 0.9, [4.5, 5.5]), sill: true },
  ]);
  skin(f, STONE, 0, WEST_EDGE, openings);
  skin(f, BRICK, WEST_EDGE, LENGTH, openings);
  stoneGround(f, openings, 0, WEST_EDGE);
  dress(f, openings);
  pavilion(f, openings, 0, WEST_EDGE, [westS(-32.6), westS(-35.6)], [...CORNER_COLUMNS, westS(-36.2)], false, false);
  brickTrim(f, openings, WEST_EDGE, LENGTH, [westS(-42.35), westS(-62.2)], false);

  // Career Center: doors at the back of a stone-lined recess
  const c = CAREER, wide = 1.9, top = 3.7;
  panel(f, 'door', c.at - wide / 2, c.at + wide / 2, c.y, top, 0.02 - c.depth);
  leaves(f, c.at, wide, c.y - 0.4, top, c.depth - 0.02);
  f.sign('CAREER CENTER', [c.at - 1.0, 0.06], [c.at + 1.0, 0.06], 4.02, 4.22, INK);
  // The lanterns hang on the recess's back wall
  const back = new Builder(f.layers, { ...f.toScene(0, -c.depth), angle: f.place.angle }, f.index);
  for (const side of [-1, 1]) lantern(back, c.at + side * 1.35, 2.75);

  const m = MAIN_DOOR;
  archedDoor(f, m, 4.0);
  for (const side of [-1, 1]) {
    const [a, d] = [m.at + side * (m.w / 2), m.at + side * (m.w / 2 + 0.3)].sort((p, q) => p - q);
    block(f, CARVED, a, d, m.y, springOf(m), 0.07);
    lantern(f, m.at + side * 1.75, 3.5);
    lantern(f, CREDIT.at + side * 1.95, 3.3);
  }
  leaves(f, CREDIT.at, CREDIT.w, CREDIT.y, CREDIT.y + CREDIT.h, CREDIT.depth);
  f.sign('USC CREDIT UNION', [CREDIT.at - 1.15, 0.06], [CREDIT.at + 1.15, 0.06], 4.04, 4.26, INK);
}

function southFront(f) {
  const bays = [4.2, 6.95].map(southS);
  const openings = withLimits([
    ...[4.3, 6.8].map((z) => groundArch(southS(z), { w: 1.5, h: 3.125 })),
    ...bays.flatMap((s) => pair(s)), ...bays.map(twin), LOUVRE,
    ...SOUTH_WINDOWS.flatMap((z) => Object.values(ROWS).map((row) => brickWindow(southS(z), 1.0, row))),
    ...LOUVRE_WINDOWS.flatMap((z) => [ROWS.middle, ROWS.top].map((row) => brickWindow(southS(z), 1.0, row))),
  ]);
  skin(f, BRICK, 0, SOUTH_EDGE, openings);
  skin(f, STONE, SOUTH_EDGE, LENGTH, openings);
  stoneGround(f, openings, SOUTH_EDGE, LENGTH, { hi: true });
  dress(f, openings);
  pavilion(f, openings, SOUTH_EDGE, LENGTH, [southS(2.75), southS(9.1)], [...CORNER_COLUMNS.map((d) => LENGTH - d), southS(2.4)], false, true);
  brickTrim(f, openings, 0, SOUTH_EDGE, [southS(-6.0), southS(-19.5)], true);
  carve(f, southS(9.0), 2.7);
}

// The carved shafts on the two north corners, and the bracket on the southeast one
function corners(b) {
  for (const [z, way] of [[PLAN.z1, 1], [PLAN.z0, -1]]) {
    const x = PLAN.x1, turned = (r0, y0, y1, r1 = r0, cap = false) => b.cylinder(CARVED, x, z, r0, y0, y1, { sides: 10, r1, cap });
    turned(0.06, 2.6, 3.0, 0.26);
    turned(0.24, 3.0, 6.5);
    turned(0.24, 6.5, 7.12, 0.5, true);
    const cx = x + 0.22, cz = z + way * 0.22; // the seated animal, as plain blocks
    b.box(CARVED, cx - 0.16, cx + 0.16, 7.12, 7.62, cz - 0.16, cz + 0.16, { bottom: true });
    b.box(CARVED, cx - 0.09, cx + 0.2, 7.62, 7.9, cz - 0.12, cz + 0.12, { bottom: true });
  }
  b.cylinder(CARVED, PLAN.x0, PLAN.z1, 0.05, 5.8, COURSE.y0 + 0.01, { sides: 10, r1: 0.35 });
}

// ---------- chimneys ----------
function flues(f, s, z, y0, y1) {
  const r = 0.42, collar = 0.4, n = Math.round((y1 - collar - y0) / 0.3), h = (y1 - collar - y0) / n;
  for (const at of [s - 0.62, s + 0.62]) {
    for (let i = 0; i < n; i++) f.cylinder(i % 2 ? BRICK : PALE, at, z, r, y0 + h * i, y0 + h * (i + 1), { sides: 12, cap: false });
    f.cylinder(CARVED, at, z, r, y1 - collar, y1 - 0.2, { sides: 12, r1: 0.48, cap: false });
    f.cylinder(CARVED, at, z, 0.48, y1 - 0.2, y1, { sides: 12 });
    f.flat('darkStone', circle(at, z, 0.34, 12), y1 + 0.01);
  }
}

// A shaft standing out of the wall and running back into the roof's slope, with its cap and flues
function shaft(f, s, c) {
  f.box(BRICK, s - c.half, s + c.half, c.brick, c.top, c.back, c.out, { skip: 'top' });
  f.box(PALE, s - c.half - 0.08, s + c.half + 0.08, c.top, c.top + 0.15, c.back - 0.08, c.out + 0.08, { bottom: true });
  flues(f, s, (c.back + c.out) / 2, c.top + 0.15, c.flues);
}

function chimneys(north, west) {
  const n = CHIMNEYS.north, s = NORTH_CHIMNEY, B = BREAST, out = n.out;
  // The breast: a pair of small windows under two blind arches
  block(north, CARVED, s - B.half - 0.08, s + B.half + 0.08, B.y0, 7.12, out + 0.06);
  const small = (d) => ({ ...GLASS, at: B.half + d, y: 7.4, w: 0.7, h: 1.45, bars: { across: 2, up: 2 } });
  const blind = (d) => ({ at: B.half + d, y: 9.1, w: 1.1, h: 0.95, arch: 'round', depth: 0.12, fill: CARVED, reveal: PALE });
  wall(north, STONE, [s - B.half, out], [s + B.half, out], 7.1, B.y1, [small(-0.65), small(0.65), blind(-0.65), blind(0.65)]);
  wall(north, STONE, [s - B.half, 0], [s - B.half, out], 7.1, B.y1);
  wall(north, STONE, [s + B.half, out], [s + B.half, 0], 7.1, B.y1);
  block(north, PALE, s - B.half - 0.08, s + B.half + 0.08, 10.25, 10.55, out + 0.08);
  // Stone with brick panels, then the brick shaft
  north.box(STONE, s - n.half, s + n.half, n.y0, n.brick, 0, out, { skip: 'back top' });
  for (const y of [11.0, 12.7]) panel(north, BRICK, s - 0.95, s + 0.95, y, y + 1.0, out + 0.02);
  shaft(north, s, n);

  // The west one hangs on stepped stone corbels
  const w = CHIMNEYS.west;
  for (const [y0, y1, reach, half] of [[w.y0, 9.4, 0.35, 1.0], [9.4, 9.75, 0.65, 1.2], [9.75, w.brick, w.out + 0.05, 1.4]]) block(west, PALE, w.at - half, w.at + half, y0, y1, reach);
  shaft(west, w.at, w);
  block(west, PALE, w.at - 1.38, w.at + 1.38, 12.6, 12.9, w.out + 0.03);
}

// ---------- roof ----------
// The ring roof's corners. Eave corners lie out along the hips, past the walls.
function roofCorners() {
  const p = PLAN, c = COURT, o = OVER, i = COURT_OVER, low = EAVE - PITCH * o, dip = COURT_EAVE - PITCH * i;
  return {
    A: [p.x1 + o, low, p.z0 - o], B: [p.x1 + o, low, p.z1 + o], C: [p.x0 - o, low, p.z1 + o], D: [p.x0 - o, low, p.z0 - o],
    E: [-39.97, RIDGE, -18.18], F: [-39.97, RIDGE, 1.68], G: [-59.83, RIDGE, 1.68],
    H: [-62.6, 17.885, -1.09], I: [-62.6, 17.885, -20.95], J: [-61.95, 17.68, -21.6], K: [-43.39, 17.68, -21.6],
    L: [c.x1 - i, dip, c.z0 + i], M: [c.x1 - i, dip, c.z1 - i], N: [c.x0 + i, dip, c.z1 - i], P: [c.x0 + i, dip, c.z0 + i],
  };
}
// Each plane's corners in order, and the way its eave runs. Neighbors share
// their corners, so every ridge, hip and valley closes.
const ROOF_PLANES = [
  ['ABFE', 'z'], ['AEKJID', 'x'], ['DIHGC', 'z'], ['CGFB', 'x'], // outer slopes: north, west, south, east
  ['EFMLK', 'z'], ['FGHNM', 'x'], ['HIJPN', 'z'], ['JKLP', 'x'], // toward the court: north, east, south, west
];

// The closed edge round a roof: board, and sloping underside back to the wall.
// reach: how far it passes the walls; below 0 inside a court
function eaves(b, { x0, x1, z0, z1 }, wallY, reach) {
  const edge = wallY - PITCH * Math.abs(reach), way = Math.sign(reach);
  const ring = (r, y) => rectangle(x0 - r, x1 + r, z0 - r, z1 + r).map(([x, z]) => [x, y, z]);
  const top = ring(reach, edge), low = ring(reach, edge - TILE_EDGE), inner = ring(0, wallY - TILE_EDGE);
  [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([nx, nz], i) => {
    const j = (i + 1) % 4;
    b.quad('tile', low[i], low[j], top[j], top[i], [nx * way, 0, nz * way]);
    b.quad(PALE, low[i], low[j], inner[j], inner[i], [0, -1, 0]);
  });
}

function roof(b) {
  const corner = roofCorners(), stretch = Math.hypot(1, PITCH) / PITCH; // meters up the slope per meter of height
  for (const [names, along] of ROOF_PLANES) {
    const points = [...names].map((k) => corner[k]);
    const p = (i) => { const [x, y, z] = points[i]; return [x, y, z, along === 'x' ? x : z, (y - EAVE) * stretch]; };
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(points.map(([x, , z]) => new THREE.Vector2(x, z)), [])) b.tri('roof', p(i), p(j), p(k), [0, 1, 0]);
  }
  eaves(b, PLAN, EAVE, OVER);
  eaves(b, COURT, COURT_EAVE, -COURT_OVER);

  // Gutter, closed at the corners by the two longer runs
  const { x0, x1, z0, z1 } = PLAN, { out, y0, y1 } = GUTTER, o = OVER, far = OVER + out;
  b.box('tile', x1 + o, x1 + far, y0, y1, z0 - far, z1 + far, { skip: 'left', bottom: true });
  b.box('tile', x0 - far, x0 - o, y0, y1, z0 - far, z1 + far, { skip: 'right', bottom: true });
  b.box('tile', x0 - o, x1 + o, y0, y1, z1 + o, z1 + far, { skip: 'back left right', bottom: true });
  b.box('tile', x0 - o, x1 + o, y0, y1, z0 - far, z0 - o, { skip: 'front left right', bottom: true });

  for (const { x, z, roof: y } of STUBS) {
    const h = STUB.half, top = y + STUB.rise;
    b.box(BRICK, x - h, x + h, y - 0.4, top - 0.12, z - h, z + h, { skip: 'top' });
    b.box(PALE, x - h - 0.06, x + h + 0.06, top - 0.12, top, z - h - 0.06, z + h + 0.06, { bottom: true });
  }
}

// ---------- the court ----------
function court(b) {
  const { x0, x1, z0, z1, floor } = COURT;
  const sides = [[[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]], [[x0, z0], [x1, z0]]]; // left to right as seen from inside the court
  for (const [from, to] of sides) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const openings = spread(Math.round(length / 3), 0, length).flatMap((s) => Object.values(ROWS).map((row) => brickWindow(s, W, row)));
    wall(b, BRICK, from, to, floor, COURT_WALL_TOP, openings);
    const f = face(b, from, to);
    for (const o of openings) block(f, PALE, o.at - o.w / 2 - 0.1, o.at + o.w / 2 + 0.1, o.y - 0.13, o.y, 0.08);
  }
  b.flat('gravel', rectangle(x0, x1, z0, z1), floor);
}

// ---------- the annex with the bank machines ----------
function annex(b) {
  const { x0, x1, z0, z1, top } = ANNEX, cap = 0.05;
  b.box(BRICK, x0, x1, START, top - 0.14, z0, z1, { skip: 'right top' });
  b.box(PALE, x0 - cap, x1, top - 0.14, top, z0 - cap, z1 + cap, { skip: 'right', bottom: true });
  const machine = (f, s, half) => {
    block(f, 'cardinal', s - half, s + half, 0.45, 2.1, 0.06);
    block(f, 'steel', s - 0.34, s + 0.34, 0.85, 1.65, 0.14, 0.06);
    panel(f, 'glassLight', s - 0.2, s + 0.2, 1.25, 1.55, 0.16);
  };
  machine(face(b, [x0, z1], [x1, z1]), 4.1, 0.5); // east side, near the wall
  const south = face(b, [x0, z0], [x0, z1]);
  machine(south, 4.0, 1.05);
  block(south, 'darkFrame', 0.9, 2.1, START, 2.2, 0.03);
  panel(south, 'steel', 0.97, 2.03, 0.02, 2.13, 0.05);
}

// ---------- walking ----------
const DOORWAY = [PORTAL_X - RECESS.half, PORTAL_X + RECESS.half]; // the portal's recess, in x
const OUTLINE = [
  [PLAN.x0, PLAN.z0], [PLAN.x0, PLAN.z1], [DOORWAY[0], PLAN.z1], [DOORWAY[0], PLAN.z1 - RECESS.deep],
  [DOORWAY[1], PLAN.z1 - RECESS.deep], [DOORWAY[1], PLAN.z1], [PLAN.x1, PLAN.z1], [PLAN.x1, PLAN.z0],
];
// The four ranges round the court, and how far their ridges lie from the outer wall and from the court
const RANGES = [
  { x0: COURT.x1, x1: PLAN.x1, z0: PLAN.z0, z1: PLAN.z1, top: RIDGE, outer: 8.42, inner: 7.31, side: 'north' },
  { x0: PLAN.x0, x1: COURT.x0, z0: PLAN.z0, z1: PLAN.z1, top: 17.885, outer: 5.65, inner: 4.54, side: 'south' },
  { x0: COURT.x0, x1: COURT.x1, z0: COURT.z1, z1: PLAN.z1, top: RIDGE, outer: 8.42, inner: 7.31, side: 'east' },
  { x0: COURT.x0, x1: COURT.x1, z0: PLAN.z0, z1: COURT.z0, top: 17.68, outer: 5.0, inner: 3.89, side: 'west' },
];

function collision(b) {
  // A range's roof as three steps, drawn in from the walls it slopes up from
  const stepped = (r) => [0, 1, 2].map((i) => {
    const o = (r.outer * i) / 3, n = (r.inner * i) / 3, y = (k) => EAVE + ((r.top - EAVE) * k) / 3;
    const [x0, x1, z0, z1] = {
      north: [r.x0 + n, r.x1 - o, r.z0 + o, r.z1 - o], south: [r.x0 + o, r.x1 - n, r.z0 + o, r.z1 - o],
      east: [r.x0, r.x1, r.z0 + n, r.z1 - o], west: [r.x0, r.x1, r.z0 + o, r.z1 - n],
    }[r.side];
    return boxSolid(b, x0, x1, z0, z1, y(i), y(i + 1));
  });
  const n = CHIMNEYS.north, w = CHIMNEYS.west, nz = -8.2, wx = -38.65;
  return [
    ringSolid(b, OUTLINE, -Infinity, COURT.floor),
    boxSolid(b, ...DOORWAY, PLAN.z1 - RECESS.deep, PLAN.z1, RECESS.soffit, COURT.floor),
    ...RANGES.map((r) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, COURT.floor, EAVE)),
    ...RANGES.flatMap(stepped),
    boxSolid(b, ANNEX.x0, ANNEX.x1, ANNEX.z0, ANNEX.z1, -Infinity, ANNEX.top),
    boxSolid(b, PLAN.x1, PLAN.x1 + LEDGE.out, 6.2 - LEDGE.half, 6.2 + LEDGE.half, -Infinity, LEDGE.top),
    // Chimneys, overhead only
    boxSolid(b, PLAN.x1, PLAN.x1 + n.out, nz - BREAST.half, nz + BREAST.half, BREAST.y0, EAVE),
    boxSolid(b, PLAN.x1 + n.back, PLAN.x1 + n.out, nz - n.half, nz + n.half, EAVE, n.flues),
    boxSolid(b, wx - w.half, wx + w.half, PLAN.z0 - w.out, PLAN.z0, w.y0, EAVE),
    boxSolid(b, wx - w.half, wx + w.half, PLAN.z0 - w.out, PLAN.z0 - w.back, EAVE, w.flues),
    ...STUBS.map((s) => boxSolid(b, s.x - STUB.half, s.x + STUB.half, s.z - STUB.half, s.z + STUB.half, s.roof, s.roof + STUB.rise)),
  ];
}

function passages(b) {
  const x = PORTAL_X, inside = PLAN.z1 - RECESS.deep + 0.42;
  return [
    // Up the steps, given at half their height, within a step of both ends
    passage(b, 'Student Union east steps and portal recess', [x, STEPS_FOOT + 0.4], [x, inside], RECESS.floor / 2),
    passage(b, 'Student Union east doors', [x, inside], [x, inside - 1.5], RECESS.floor, 'blocked'),
    passage(b, 'Student Union north door', [PLAN.x1 + LEDGE.out + 0.6, 6.2], [PLAN.x1 - 1.2, 6.2], 0, 'blocked'),
  ];
}

export function buildStudentUnion({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index), { x0, x1, z0, z1 } = PLAN;
  const north = face(b, [x1, z1], [x1, z0]), east = face(b, [x0, z1], [x1, z1]);
  const west = face(b, [x1, z0], [x0, z0]), south = face(b, [x0, z0], [x0, z1]);
  northFront(north);
  eastFront(east);
  westFront(west);
  southFront(south);
  corners(b);
  chimneys(north, west);
  roof(b);
  court(b);
  annex(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = (...sides) => scene(rectangle(...sides));
  const steps = [PORTAL_X - STEPS.half, PORTAL_X + STEPS.half], back = z1 - RECESS.deep;
  const plan = scene(OUTLINE), annexRing = box(ANNEX.x0, ANNEX.x1, ANNEX.z0, ANNEX.z1);
  return {
    height: CHIMNEYS.west.flues,
    collision: collision(b),
    walk: [
      { ring: box(...DOORWAY, back, z1 + 0.1), y: RECESS.floor }, // a little over the landing, so no seam is left
      { ring: box(...steps, z1, STEPS_EDGE), y: RECESS.floor },
      { ring: box(...steps, STEPS_EDGE - 0.05, STEPS_FOOT), ramp: { from: b.toScene(PORTAL_X, STEPS_FOOT), to: b.toScene(PORTAL_X, STEPS_EDGE), y0: 0, y1: RECESS.floor } },
    ],
    ceilings: [{ ring: box(...DOORWAY, back, z1), height: RECESS.soffit }],
    // The whole footprint first, so no surveyed tree stands inside it, however short
    roofs: [
      { height: 0.1, ring: plan }, { height: 0.1, ring: annexRing },
      ...RANGES.map((r) => ({ height: EAVE, ring: box(r.x0, r.x1, r.z0, r.z1) })),
      { height: COURT.floor, ring: box(COURT.x0, COURT.x1, COURT.z0, COURT.z1) },
      { height: ANNEX.top, ring: annexRing },
      { height: RECESS.soffit, ring: box(...DOORWAY, back, z1) },
    ],
    paved: [box(...steps, z1, STEPS_FOOT), box(...DOORWAY, back, z1), box(x1, x1 + LEDGE.out, 6.2 - LEDGE.half, 6.2 + LEDGE.half)], // no grass or trees through them
    passages: passages(b),
    minimap: [plan, annexRing],
  };
}
