// John McKay Center (USC code JMC): a long gabled brick hall between two-story
// flat-roofed wings of striped brick and pale stone, with a recessed gabled
// entrance up a flight of steps in the north, a gabled bay with an arched balcony
// in the west, and a gabled block beside an open court in the south.
//   * measured: the plan (USC's footprint, simplified: its notches of 0.4 to 0.6 m
//     are filled), the entrance points, and the roof heights (LiDAR);
//   * read off photographs (reference/building-photos/usc-JMC), good to about
//     0.5 m: the north front, the west end, the upper part of the east end, and
//     the south gable with its medallion.
// Guesses:
//   * the south front below its gable, copied from the north one at ground level,
//     and every wall of the south court with its doors;
//   * the lower half of the east end, the windows on the wings' ends, and the
//     looks of all side doors;
//   * how far the north ramp wall stands out, how the ramp meets the landing, the
//     handrail's exact place, the roof tiles, and the stone under the west arch.
// The main roof falls from 15.4 to 13.0 m, a slope of 0.37; LiDAR reads 0.42.
// The ground is flat here: in life it is higher in the south and west. Left out:
// McClintock Avenue's retaining wall, fence and stairs, rooftop equipment and
// the basement doors. Every door is shut. The Trojan Sword and its arch
// (monuments.js) stand in the south court, which stays open around them.
import { Builder, rectangle, spread } from './kit.js';
import { wall as cutWall, openingOutline } from './kit-walls.js';
import { boxSolid, ringSolid, railSolids, passage } from './kit-solids.js';

const PLACE = { x: -198.45, z: -292.58, angle: -0.4796 };
const BRICK = 'marksBrick', STONE = 'castStone', GLASS = 'glassLight', TRIM = 'frame', GROOVE = 'darkBrick', JOINT = 'granite';

// ---------- plan ----------
// Meters from the middle of the north front line: x toward campus east, z toward
// campus south, into the building. Every line of walls runs with the outside on
// its right: from east to west along a north face.
const HALL = { x0: -44.6, x1: 32.6, z0: 7.74, z1: 20.8 };
const EAST_FACE = HALL.x1 + 0.03; // the east gable stands a little proud of the wings
const RIDGE_Z = (HALL.z0 + HALL.z1) / 2; // 14.27
const NORTH = { x0: -4.2, x1: 4.2, z: 5.3 }; // the entrance gable, at the back of its recess
const SOUTH = { x0: -5.0, x1: 4.9, z: 31.0 };
const SOUTH_X = (SOUTH.x0 + SOUTH.x1) / 2;
const BAY = { x: -46.3, z0: 10.55, z1: 17.99 }; // the west bay, on the hall's middle line
const WING_WEST = -41.7, SOUTH_WEST = -41.75, WING_SOUTH = 28.55;
const COURT = { x0: -16.5, x1: SOUTH.x0, z0: 22.73, z1: 30.8 };

// ---------- heights ----------
const GROUND = -0.02; // walls start 2 cm down
const FLOOR = 2.4; // the main floor, at the head of the north steps
const WING_ROOF = 10.0, WING_TOP = 10.8;
const EAVE = 13.0, RIDGE = 15.4, SOUTH_EAVE = 12.8, SOUTH_RIDGE = 15.2, BAY_EAVE = 11.7, BAY_RIDGE = 13.3;
// The gables' stone copings, 0.2 to 0.4 m above the tiles behind them
const GABLES = {
  hall: { shoulder: 13.4, apex: 15.8 }, north: { shoulder: 13.2, apex: 15.8 },
  south: { shoulder: 13.0, apex: 15.6 }, bay: { shoulder: 12.1, apex: 13.7 },
};
const COPING = { deep: 0.45, out: 0.06, back: 0.45 };
const TUCK = 0.05; // a wall over a lower roof starts this far below it

// ---------- the wings' stripes and windows ----------
const COURSES = [[2.4, 3.0, STONE], ...[3.85, 4.5, 5.2, 5.9].map((y) => [y - 0.11, y + 0.11, STONE])];
const LEDGE = [6.3, 6.85], CORNICE = [10.55, WING_TOP], DENTIL = { y0: 10.3, w: 0.17, gap: 0.36, out: 0.07 };
const PARAPET = 0.35;
const PITCH = 4.57; // between pairs of windows
const PAIR = { w: 0.95, off: 0.65 }, LOWER = [3.05, 4.7], UPPER = [6.85, 8.45], PANEL_TOP = 9.0;
const SIDE_DOOR = { w: 1.1, h: 2.3 }, COURT_DOOR = { w: 1.8, h: 2.6 };
const evenly = (n, middle, pitch = PITCH) => Array.from({ length: n }, (_, i) => middle + (i - (n - 1) / 2) * pitch);

const COURT_DOORS = [-13.8, -10.7, -7.7];
// Each wing: its line of walls, what each wall holds, and its roof
const WINGS = [
  { // northeast
    line: [[HALL.x1, HALL.z0], [HALL.x1, 0], [NORTH.x1, 0], [NORTH.x1, NORTH.z]],
    walls: [{ pairs: [3.87], doors: [6.7] }, { pairs: Array.from({ length: 6 }, (_, k) => 6.9 + PITCH * k) }, {}],
    roof: rectangle(NORTH.x1, HALL.x1, 0, HALL.z0),
  },
  { // northwest
    line: [[NORTH.x0, NORTH.z], [NORTH.x0, 0], [WING_WEST, 0], [WING_WEST, HALL.z0]],
    walls: [{}, { pairs: Array.from({ length: 8 }, (_, k) => -7.3 - PITCH * k) }, { pairs: [3.87], doors: [7.0] }],
    roof: rectangle(WING_WEST, NORTH.x0, 0, HALL.z0),
  },
  { // southeast
    line: [[SOUTH.x1, WING_SOUTH], [HALL.x1, WING_SOUTH], [HALL.x1, HALL.z1]],
    walls: [{ pairs: evenly(6, (SOUTH.x1 + HALL.x1) / 2) }, { pairs: [24.675], doors: [21.8, 26.5] }],
    roof: rectangle(SOUTH.x1, HALL.x1, HALL.z1, WING_SOUTH),
  },
  { // southwest, round the court
    line: [[SOUTH_WEST, HALL.z1], [SOUTH_WEST, WING_SOUTH], [-22.6, WING_SOUTH], [-22.6, 30.86], [COURT.x0, 30.86], [COURT.x0, COURT.z0], [COURT.x1, COURT.z0]],
    walls: [
      { pairs: [24.675], doors: [21.8] }, { pairs: evenly(4, (SOUTH_WEST - 22.6) / 2) }, {}, { pairs: [-19.55] },
      { pairs: evenly(2, (COURT.z0 + 30.86) / 2) }, { pairs: evenly(2, (COURT.x0 + COURT.x1) / 2), lower: [], glassDoors: COURT_DOORS },
    ],
    roof: [[SOUTH_WEST, HALL.z1], [SOUTH_WEST, WING_SOUTH], [-22.6, WING_SOUTH], [-22.6, 30.86], [COURT.x0, 30.86], [COURT.x0, COURT.z0], [COURT.x1, COURT.z0], [COURT.x1, HALL.z1]],
  },
];

// ---------- the portals: round stone arches, the south one a guess ----------
const PORTAL = { w: 2.5, outer: 4.8, above: 1.1, out: 0.3 };
const NORTH_DOOR = { crown: 5.6, depth: 0.3 }, SOUTH_DOOR = { crown: 3.4, depth: 0.5 };
const WEST_ARCH = { w: 3.05, crown: 11.3, outer: 3.9, top: 12.0, out: 0.15, sill: 2.4, slab: [6.2, 6.8], head: 9.5, deep: 0.9, glass: 0.25 };

// ---------- the north steps, piers and ramp ----------
// The slope walked on touches the front edge of every step
const STEPS = { n: 15, rise: 0.16, run: 0.34, z0: -3.2, wide: [-5.0, 5.4], half: 2.2 };
const STEPS_TOP = STEPS.z0 + STEPS.run * (STEPS.n - 1); // 1.56
const STEPS_FOOT = STEPS.z0 - STEPS.run; // -3.54
const stepsAt = (z) => Math.max(0, Math.min(FLOOR, (FLOOR * (z - STEPS_FOOT)) / (STEPS_TOP - STEPS_FOOT)));
const WALLS = { z: -2.2, inner: -1.9, top: 3.15, back: 3.0 };
const RAMP = { x0: -37.0, x1: NORTH.x0 };
const THROAT = { x0: -2.5, x1: -STEPS.half }; // the wall between the steps and the ramp's landing
const PIER = { x0: STEPS.half, x1: 5.7 };
const HEDGE = { x0: PIER.x1, x1: 32.0, z0: -1.4, z1: -0.3, top: 1.2 }; // from the pier, so no slot is left beside it
const HANDRAIL = { x: 0.1, z0: -3.05, z1: 1.7, high: 0.95, posts: [-3.05, -1.4, 0.2, 1.7] };

// ---------- helpers ----------
const span = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const sides = (points) => points.slice(1).map((p, i) => [points[i], p]);
const dividers = (a, c, n) => Array.from({ length: n - 1 }, (_, i) => a + ((c - a) * (i + 1)) / n);

// One wall, left to right as seen from outside. f: its own axes (x along it, z out
// of it); at: meters from its left end to a coordinate on the plan
function side(b, from, to) {
  const f = new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
  const axis = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]) ? 0 : 1;
  return { f, length: span(from, to), at: (v) => Math.abs(v - from[axis]) };
}

// An open line of points moved in by d (out where d is below 0), corners mitred
function offset(points, d) {
  const inward = (i) => {
    const [p, q] = [points[i], points[i + 1]], length = span(p, q);
    return [(q[1] - p[1]) / length, (p[0] - q[0]) / length];
  };
  return points.map(([x, z], i) => {
    const after = inward(Math.min(i, points.length - 2)), before = inward(Math.max(i - 1, 0));
    const k = d / (1 + before[0] * after[0] + before[1] * after[1]);
    return [x + (before[0] + after[0]) * k, z + (before[1] + after[1]) * k];
  });
}

// A plain upright strip from p to q, facing right of that way
function strip(b, layer, p, q, y0, y1) {
  const length = span(p, q);
  b.quad(layer, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [-(q[1] - p[1]) / length, 0, (q[0] - p[0]) / length]);
}

// A flat rectangle on a wall, z in front of it
const rect = (f, layer, s0, s1, y0, y1, z = 0) => f.quad(layer, [s0, y0, z], [s1, y0, z], [s1, y1, z], [s0, y1, z], [0, 0, 1]);

// A flat convex shape on a wall. points: [[along, y], ...]
function flatShape(f, layer, points, z = 0) {
  for (let i = 1; i < points.length - 1; i++) f.tri(layer, [...points[0], z], [...points[i], z], [...points[i + 1], z], [0, 0, 1]);
}

const patch = (s0, s1, y0, y1, layer) => ({ s0, s1, y0, y1, layer });
// An opening round the middle s, w wide. across, up: how many panes each way
const opening = (s, w, y0, y1, { across = 1, up = 1, ...more } = {}) => ({
  s0: s - w / 2, s1: s + w / 2, y0, y1, depth: 0.15, fill: GLASS, trim: TRIM, reveal: STONE,
  posts: dividers(s - w / 2, s + w / 2, across), rails: dividers(y0, y1, up), ...more,
});

// The part of a wall from s0 to s1 and y0 to y1, with flush bands and patches
// (later ones on top) and square openings set back into it
function panel({ f, length }, y0, y1, { s0: start = 0, s1: end = length, layer = BRICK, bands = [], patches = [], openings = [] } = {}) {
  const levels = [y0, y1, ...bands.flatMap(([low, high]) => [low, high]), ...[...openings, ...patches].flatMap((o) => [o.y0, o.y1])]
    .filter((y) => y >= y0 && y <= y1).sort((p, q) => p - q);
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1], high = levels[i], y = (low + high) / 2;
    if (high - low < 1e-4) continue;
    const here = (o) => y > o.y0 && y < o.y1, open = openings.filter(here), near = patches.filter(here);
    const plain = bands.find(([a, c]) => y > a && y < c)?.[2] ?? layer;
    const cuts = [start, end, ...[...open, ...near].flatMap((o) => [o.s0, o.s1])].filter((s) => s >= start && s <= end).sort((p, q) => p - q);
    let from = start, color = null; // the stretch being gathered
    for (let k = 1; k < cuts.length; k++) {
      if (cuts[k] - cuts[k - 1] < 1e-4) continue;
      const s = (cuts[k - 1] + cuts[k]) / 2, within = (o) => s > o.s0 && s < o.s1;
      const next = open.some(within) ? null : near.filter(within).at(-1)?.layer ?? plain;
      if (next === color) continue;
      if (color) rect(f, color, from, cuts[k - 1], low, high);
      [from, color] = [cuts[k - 1], next];
    }
    if (color) rect(f, color, from, end, low, high);
  }

  for (const { s0, s1, y0: low, y1: high, depth, fill, trim, reveal, posts, rails } of openings) {
    const t = -depth, edge = 0.06, half = 0.03;
    f.quad(reveal, [s0, low, 0], [s0, low, t], [s0, high, t], [s0, high, 0], [1, 0, 0]);
    f.quad(reveal, [s1, low, 0], [s1, low, t], [s1, high, t], [s1, high, 0], [-1, 0, 0]);
    f.quad(reveal, [s0, high, 0], [s1, high, 0], [s1, high, t], [s0, high, t], [0, -1, 0]);
    if (low > 0) f.quad(reveal, [s0, low, 0], [s1, low, 0], [s1, low, t], [s0, low, t], [0, 1, 0]);
    rect(f, fill, s0, s1, low, high, t);
    rect(f, trim, s0, s0 + edge, low, high, t + 0.03);
    rect(f, trim, s1 - edge, s1, low, high, t + 0.03);
    rect(f, trim, s0 + edge, s1 - edge, low, low + edge, t + 0.03);
    rect(f, trim, s0 + edge, s1 - edge, high - edge, high, t + 0.03);
    for (const s of posts) rect(f, trim, s - half, s + half, low + edge, high - edge, t + 0.03);
    for (const y of rails) rect(f, trim, s0 + edge, s1 - edge, y - half, y + half, t + 0.02);
  }
}

// A round plate lying on a wall
function plate(f, layer, s, y, r, out, count = 20) {
  const p = (i, t) => [s + Math.cos((i / count) * 2 * Math.PI) * r, y + Math.sin((i / count) * 2 * Math.PI) * r, t];
  for (let i = 0; i < count; i++) {
    const m = ((i + 0.5) / count) * 2 * Math.PI;
    f.tri(layer, [s, y, out], p(i, out), p(i + 1, out), [0, 0, 1]);
    f.quad(layer, p(i, 0), p(i + 1, 0), p(i + 1, out), p(i, out), [Math.cos(m), Math.sin(m), 0]);
  }
}

// A stone surround between two arched outlines, standing proud: front and both edges
function surround(f, inner, outer, out) {
  const s = (inner[0][0] + inner[1][0]) / 2, y = inner[2][1]; // the middle of the arch, at its spring
  const p = ([a, h], t) => [a, h, t];
  for (let i = 1; i < inner.length; i++) {
    const j = (i + 1) % inner.length;
    const way = (ring, k) => [((ring[i][0] + ring[j][0]) / 2 - s) * k, Math.max(0, (ring[i][1] + ring[j][1]) / 2 - y) * k, 0];
    f.quad(STONE, p(inner[i], out), p(outer[i], out), p(outer[j], out), p(inner[j], out), [0, 0, 1]);
    f.quad(STONE, p(outer[i], 0), p(outer[j], 0), p(outer[j], out), p(outer[i], out), way(outer, 1));
    f.quad(STONE, p(inner[i], 0), p(inner[j], 0), p(inner[j], out), p(inner[i], out), way(inner, -1));
  }
}

// ---------- gables ----------
// The brick point of a gable, from the level `square` up into its coping
function gablePoint({ f, length }, square, { shoulder, apex }) {
  const low = shoulder - COPING.deep + 0.02, high = apex - COPING.deep + 0.02;
  flatShape(f, BRICK, [[0, square], [length, square], [length, low], [length / 2, high], [0, low]]);
}
// Its stone coping: front, back, top, lip and both ends. kneelers: blocks at the shoulders
function coping({ f, length }, { shoulder, apex }, kneelers = false) {
  const { deep, out, back } = COPING, m = length / 2;
  for (const [s, way] of [[0, -1], [length, 1]]) {
    const face = (t, n) => f.quad(STONE, [m, apex - deep, t], [s, shoulder - deep, t], [s, shoulder, t], [m, apex, t], n);
    face(out, [0, 0, 1]);
    face(-back, [0, 0, -1]);
    f.quad(STONE, [m, apex, -back], [s, shoulder, -back], [s, shoulder, out], [m, apex, out], [0, 1, 0]);
    f.quad(STONE, [m, apex - deep, 0], [s, shoulder - deep, 0], [s, shoulder - deep, out], [m, apex - deep, out], [0, -1, 0]);
    f.quad(STONE, [s, shoulder - deep, -back], [s, shoulder - deep, out], [s, shoulder, out], [s, shoulder, -back], [way, 0, 0]);
    if (kneelers) f.box(STONE, s - (way < 0 ? 0.12 : 0.45), s + (way < 0 ? 0.45 : 0.12), shoulder - 0.55, shoulder + 0.12, -back - 0.02, out + 0.04, { bottom: true });
  }
}
// A long brick wall under an eave, with its stone band
function eaveWall(b, from, to, y0, top) {
  const wall = side(b, from, to);
  panel(wall, y0, top);
  wall.f.box(STONE, 0, wall.length, top - 0.4, top, 0, 0.12, { skip: 'back', bottom: true });
  return wall;
}
// Grooves in the brick by an outer corner
function grooves({ f }, s0, s1, top) {
  for (let y = 0.9; y < top; y += 0.75) rect(f, GROOVE, s0, s1, y, y + 0.06, 0.012);
}

// ---------- the wings ----------
function wingWall(b, from, to, { pairs = [], lower = pairs, doors = [], glassDoors = [] }) {
  const wall = side(b, from, to), { f, length, at } = wall;
  const each = (centers) => centers.flatMap((c) => [-PAIR.off, PAIR.off].map((d) => at(c) + d));
  const windows = (centers, y) => each(centers).map((s) => opening(s, PAIR.w, ...y, { across: 2 }));
  panel(wall, GROUND, LEDGE[0], {
    bands: COURSES,
    openings: [
      ...windows(lower, LOWER),
      ...doors.map((c) => opening(at(c), SIDE_DOOR.w, GROUND, SIDE_DOOR.h, { depth: 0.1, trim: 'darkFrame', rails: [1.0] })),
      ...glassDoors.map((c) => opening(at(c), COURT_DOOR.w, GROUND, COURT_DOOR.h, { depth: 0.12, trim: 'darkFrame', across: 2, rails: [1.0, 2.15] })),
    ],
  });
  panel(wall, LEDGE[1], CORNICE[0], {
    layer: STONE, openings: windows(pairs, UPPER),
    patches: each(pairs).map((s) => patch(s - PAIR.w / 2, s + PAIR.w / 2, UPPER[1], PANEL_TOP, BRICK)),
  });

  // Thin joints between the stone panels
  const upright = (s, y0) => { if (s > 0.1 && s < length - 0.1) rect(f, JOINT, s - 0.008, s + 0.008, y0, DENTIL.y0, 0.012); };
  rect(f, JOINT, 0, length, PANEL_TOP + 0.06, PANEL_TOP + 0.076, 0.012);
  const between = pairs.length ? pairs.flatMap((c) => [at(c) - PITCH / 2, at(c) + PITCH / 2]) : dividers(0, length, Math.max(1, Math.round(length / 1.9)));
  for (const s of new Set(between.map((v) => Number(v.toFixed(2))))) upright(s, LEDGE[1]);
  for (const c of pairs) upright(at(c), PANEL_TOP + 0.08);

  // The dentils under the cornice
  if (length < 1) return;
  for (const s of spread(Math.round((length - 0.2) / DENTIL.gap), 0.1, length - 0.1)) {
    f.box(STONE, s - DENTIL.w / 2, s + DENTIL.w / 2, DENTIL.y0, CORNICE[0], 0, DENTIL.out, { skip: 'back top', bottom: true });
  }
}

// A stone molding round a line of walls, closed at its two ends
function molding(b, line, y0, y1, out) {
  const outer = offset(line, -out), outerSides = sides(outer);
  sides(line).forEach(([p, q], i) => {
    const [op, oq] = outerSides[i];
    strip(b, STONE, op, oq, y0, y1);
    for (const [y, up] of [[y0, -1], [y1, 1]]) b.quad(STONE, [op[0], y, op[1]], [oq[0], y, oq[1]], [q[0], y, q[1]], [p[0], y, p[1]], [0, up, 0]);
  });
  endCaps(b, line, outer, line, y0, y1);
}
// The end faces of something running along a line, between two lines beside it
function endCaps(b, line, first, second, y0, y1) {
  for (const [i, j] of [[0, 1], [line.length - 1, line.length - 2]]) {
    const p = first[i], q = second[i];
    b.quad(STONE, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [line[i][0] - line[j][0], 0, line[i][1] - line[j][1]]);
  }
}

function wings(b) {
  for (const { line, walls, roof } of WINGS) {
    sides(line).forEach(([p, q], i) => wingWall(b, p, q, walls[i]));
    molding(b, line, ...LEDGE, 0.06);
    molding(b, line, ...CORNICE, 0.1);
    // The parapet's top, back and ends, and the roof inside it
    const inner = offset(line, PARAPET), innerSides = sides(inner);
    sides(line).forEach(([p, q], i) => {
      const [ip, iq] = innerSides[i];
      b.quad(STONE, [p[0], WING_TOP, p[1]], [q[0], WING_TOP, q[1]], [iq[0], WING_TOP, iq[1]], [ip[0], WING_TOP, ip[1]], [0, 1, 0]);
      strip(b, STONE, iq, ip, WING_ROOF, WING_TOP);
    });
    endCaps(b, line, line, inner, WING_ROOF, WING_TOP);
    b.flat('gravel', roof, WING_ROOF);
  }
}

// ---------- the entrance gable and the south block ----------
// The four-pane window in its stone frame
function fourPane(s) {
  const panes = [[8.28, 9.6], [9.9, 11.22]].flatMap(([y0, y1]) => [-0.755, 0.755].map((d) => opening(s + d, 1.21, y0, y1)));
  return { patches: [patch(s - 1.55, s + 1.55, 8.1, 11.4, STONE)], openings: panes };
}

// The stone arch with glazed double doors and a fanlight under it
function portal(f, s, floor, { crown, depth }) {
  const arch = (w, top) => openingOutline({ at: s, y: floor, w, h: top - floor, arch: 'round' });
  surround(f, arch(PORTAL.w, crown), arch(PORTAL.outer, crown + PORTAL.above), PORTAL.out);
  const t = 0.03 - depth, head = floor + 2.15, half = PORTAL.w / 2;
  rect(f, TRIM, s - half + 0.02, s + half - 0.02, head - 0.05, head + 0.05, t);
  for (const d of [-0.92, 0.92]) rect(f, TRIM, s + d - 0.04, s + d + 0.04, floor, head - 0.05, t);
  for (const way of [-1, 1]) { // two leaves
    const [s0, s1] = way < 0 ? [s - 0.88, s - 0.01] : [s + 0.01, s + 0.88];
    rect(f, TRIM, s0, s0 + 0.07, floor, head - 0.05, t);
    rect(f, TRIM, s1 - 0.07, s1, floor, head - 0.05, t);
    rect(f, TRIM, s0 + 0.07, s1 - 0.07, floor, floor + 0.22, t);
    rect(f, TRIM, s0 + 0.07, s1 - 0.07, floor + 1.0, floor + 1.07, t);
  }
  // The fanlight's bars, running on behind the arch
  for (const a of [45, 90, 135].map((v) => (v * Math.PI) / 180)) {
    const c = [Math.cos(a), Math.sin(a)], w = 0.025;
    const p = (r, k) => [s + c[0] * r - c[1] * w * k, head + c[1] * r + c[0] * w * k, t];
    f.quad(TRIM, p(0, -1), p(1.2, -1), p(1.2, 1), p(0, 1), [0, 0, 1]);
  }
}
const doorway = (s, floor, { crown, depth }) => ({ at: s, y: floor, w: PORTAL.w, h: crown - floor, arch: 'round', depth, fill: GLASS, reveal: STONE });

// Words set round the portal's arch, each on a straight piece of it. words: [text, width]
function archLettering(f, s, y, r, tall, words, gap) {
  const total = words.reduce((sum, [, w]) => sum + w, 0) + gap * (words.length - 1);
  let from = -total / 2;
  for (const [text, w] of words) {
    const a = -(from + w / 2) / r, along = [Math.cos(a), Math.sin(a)], up = [-Math.sin(a), Math.cos(a)];
    const p = (i, k) => f.corner([s + up[0] * r + along[0] * i + up[0] * k, y + up[1] * r + along[1] * i + up[1] * k, PORTAL.out + 0.03]).slice(0, 3);
    // Letters fill a little under half a sign's height
    f.layers.signs.push({ text, color: '#0E0C0B', fill: true, font: 'serif', corners: [p(-w / 2, -tall), p(w / 2, -tall), p(w / 2, tall), p(-w / 2, tall)] });
    from += w + gap;
  }
}

function northGable(b) {
  const from = [NORTH.x1, NORTH.z], to = [NORTH.x0, NORTH.z], wall = side(b, from, to), { f, length, at } = wall, s = length / 2;
  cutWall(b, BRICK, from, to, FLOOR - 0.02, 7.2, [doorway(s, FLOOR, NORTH_DOOR)]);
  panel(wall, 7.2, 12.7, fourPane(s));
  gablePoint(wall, 12.7, GABLES.north);
  coping(wall, GABLES.north);
  plate(f, STONE, s, 13.9, 0.35, 0.06);
  portal(f, s, FLOOR, NORTH_DOOR);
  archLettering(f, s, 4.33, 1.83, 0.33, [['JOHN', 0.9], ['McKAY', 1.1], ['CENTER', 1.25]], 0.26);
  f.sign('Stevens', [at(3.95), 0], [at(2.95), 0], 5.6, 6.0, '#0E0C0B', true);
  f.sign('Academic Center', [at(4.1), 0], [at(2.6), 0], 5.35, 5.65, '#0E0C0B', true);
  for (const x of [-2.9, 2.9]) { // an iron lantern on each side
    const c = at(x);
    f.box('black', c - 0.15, c + 0.15, 4.42, 4.98, 0, 0.24, { skip: 'back', bottom: true });
    rect(f, 'lanternGlass', c - 0.1, c + 0.1, 4.5, 4.88, 0.255);
    for (const way of [-1, 1]) f.quad('lanternGlass', [c + way * 0.165, 4.5, 0.05], [c + way * 0.165, 4.5, 0.2], [c + way * 0.165, 4.88, 0.2], [c + way * 0.165, 4.88, 0.05], [way, 0, 0]);
  }
  // Its sides over the wings' roofs
  eaveWall(b, [NORTH.x1, HALL.z0], from, WING_ROOF - TUCK, EAVE);
  eaveWall(b, to, [NORTH.x0, HALL.z0], WING_ROOF - TUCK, EAVE);
}

function southBlock(b) {
  const from = [SOUTH.x0, SOUTH.z], to = [SOUTH.x1, SOUTH.z], wall = side(b, from, to), { f, length } = wall, s = length / 2;
  cutWall(b, BRICK, from, to, GROUND, 4.9, [doorway(s, 0, SOUTH_DOOR)]);
  panel(wall, 4.9, 12.5, fourPane(s));
  gablePoint(wall, 12.5, GABLES.south);
  coping(wall, GABLES.south);
  plate(f, STONE, s, 13.7, 0.35, 0.06);
  portal(f, s, 0, SOUTH_DOOR);
  // Its sides: over the wings' roofs, then down to the ground
  const over = WING_ROOF - TUCK;
  eaveWall(b, [SOUTH.x0, HALL.z1], [SOUTH.x0, COURT.z0], over, SOUTH_EAVE);
  eaveWall(b, [SOUTH.x0, COURT.z0], from, GROUND, SOUTH_EAVE);
  eaveWall(b, to, [SOUTH.x1, WING_SOUTH], GROUND, SOUTH_EAVE);
  eaveWall(b, [SOUTH.x1, WING_SOUTH], [SOUTH.x1, HALL.z1], over, SOUTH_EAVE);
}

// ---------- the hall ----------
function hall(b) {
  const over = WING_ROOF - TUCK, corner = 0.65;
  eaveWall(b, [EAST_FACE, HALL.z0], [NORTH.x1, HALL.z0], over, EAVE);
  eaveWall(b, [NORTH.x0, HALL.z0], [WING_WEST, HALL.z0], over, EAVE);
  const northwest = eaveWall(b, [WING_WEST, HALL.z0], [HALL.x0, HALL.z0], GROUND, EAVE);
  const southwest = eaveWall(b, [HALL.x0, HALL.z1], [SOUTH_WEST, HALL.z1], GROUND, EAVE);
  eaveWall(b, [SOUTH_WEST, HALL.z1], [SOUTH.x0, HALL.z1], over, EAVE);
  eaveWall(b, [SOUTH.x1, HALL.z1], [EAST_FACE, HALL.z1], over, EAVE);
  grooves(northwest, northwest.length - corner, northwest.length, 12.4);
  grooves(southwest, 0, corner, 12.4);

  // The east end: eight small windows, a pattern of diamonds in the point
  const east = side(b, [EAST_FACE, HALL.z1], [EAST_FACE, HALL.z0]), square = 12.9;
  panel(east, GROUND, square, { openings: Array.from({ length: 8 }, (_, i) => opening(east.at(10.4 + 1.04 * i), 0.45, 9.7, 11.1)) });
  gablePoint(east, square, GABLES.hall);
  coping(east, GABLES.hall);
  [5, 4, 3].forEach((n, i) => {
    for (const s of evenly(n, east.length / 2, 0.34)) {
      const y = 14.13 + 0.27 * i, r = 0.12;
      flatShape(east.f, GROOVE, [[s, y - r], [s + r, y], [s, y + r], [s - r, y]], 0.015);
    }
  });
  strip(b, BRICK, [EAST_FACE, HALL.z0], [HALL.x1, HALL.z0], GROUND, over); // it stands 3 cm proud of the wings
  strip(b, BRICK, [HALL.x1, HALL.z1], [EAST_FACE, HALL.z1], GROUND, over);

  // The west end, either side of the bay and over its roof
  const west = side(b, [HALL.x0, HALL.z0], [HALL.x0, HALL.z1]), [a, c] = [BAY.z0, BAY.z1].map(west.at);
  const windows = (z) => [[8.05, 9.4], [3.9, 5.3]].map((y) => opening(west.at(z), 1.0, ...y, { across: 2 }));
  panel(west, GROUND, square, { s1: a, openings: windows(9.1) });
  panel(west, BAY_EAVE - 0.1, square, { s0: a, s1: c });
  panel(west, GROUND, square, { s0: c, openings: windows(19.5) });
  gablePoint(west, square, GABLES.hall);
  coping(west, GABLES.hall, true);
  grooves(west, 0, corner, 12.4);
  grooves(west, west.length - corner, west.length, 12.4);
}

function westBay(b) {
  const from = [BAY.x, BAY.z0], to = [BAY.x, BAY.z1], wall = side(b, from, to), { f, length, at } = wall, A = WEST_ARCH;
  const s = length / 2, half = A.w / 2, [a, c] = [s - 1.7, s + 1.7], square = 11.6;
  const slots = (z) => [[7.8, 9.0], [3.9, 5.6]].map((y) => opening(at(z), 0.45, ...y));
  panel(wall, GROUND, square, { s1: a, openings: slots(11.7) });
  panel(wall, GROUND, square, { s0: c, openings: slots(17.0) });
  cutWall(b, BRICK, [BAY.x, BAY.z0 + a], [BAY.x, BAY.z0 + c], GROUND, square, [
    { at: 1.7, y: A.sill, w: A.w, h: A.crown - A.sill, arch: 'round', depth: A.deep, fill: null, reveal: STONE },
  ], { uStart: a });
  gablePoint(wall, square, GABLES.bay);
  coping(wall, GABLES.bay, true);

  const arch = (y, w, top) => openingOutline({ at: s, y, w, h: top - y, arch: 'round' });
  surround(f, arch(0, A.w, A.crown), arch(0, A.outer, A.top), A.out);
  f.box(STONE, s - half, s + half, 0, A.sill, 0, 0.03, { skip: 'back' }); // the ground hides this in life
  // Glass below the balcony
  const [y0, y1] = A.slab, bar = (p, q, low, high, t) => rect(f, TRIM, p, q, low, high, t);
  rect(f, GLASS, s - half, s + half, A.sill, y0, -A.glass);
  for (const d of [-half + 0.04, -half / 3, half / 3, half - 0.04]) bar(s + d - 0.04, s + d + 0.04, A.sill, y0, 0.03 - A.glass);
  bar(s - half, s + half, 5.1, 5.18, 0.04 - A.glass);
  // The balcony, its glass rail, and the doors at the back of it
  f.box(STONE, s - half, s + half, y0, y1, -A.deep, 0.06, { skip: 'back', bottom: true });
  f.box(GLASS, s - half, s + half, y1, 7.85, 0.0, 0.03, { skip: 'top' });
  f.box('steel', s - half, s + half, 7.85, 7.9, -0.01, 0.04, { bottom: true });
  rect(f, GLASS, s - half, s + half, y1, A.head, -A.deep);
  for (const d of [-half + 0.04, -half / 3, half / 3, half - 0.04]) bar(s + d - 0.04, s + d + 0.04, y1, A.head, 0.03 - A.deep);
  bar(s - half, s + half, A.head - 0.08, A.head, 0.04 - A.deep);
  flatShape(f, BRICK, arch(A.head, A.w, A.crown), -A.deep);

  for (const [p, q] of [[[HALL.x0, BAY.z0], from], [to, [HALL.x0, BAY.z1]]]) panel(side(b, p, q), GROUND, BAY_EAVE);
}

// ---------- the tile roofs ----------
// One flat slope, convex. axis: the way its ridge runs (0 = x, 2 = z); ridge: the
// other coordinate there; pitch: its fall for each meter; way: which side it looks to
function slope(b, points, axis, ridge, pitch, way) {
  const p = (v) => [...v, v[axis], -Math.abs(v[2 - axis] - ridge) * Math.hypot(1, pitch)];
  const n = axis === 0 ? [0, 1, way * pitch] : [way * pitch, 1, 0];
  for (let i = 1; i < points.length - 1; i++) b.tri('roof', p(points[0]), p(points[i]), p(points[i + 1]), n);
}

function roofs(b) {
  const under = 0.3, x0 = HALL.x0 + under, x1 = EAST_FACE - under; // the roofs end inside the copings
  const { z0, z1 } = HALL, fall = (RIDGE - EAVE) / (z1 - RIDGE_Z);
  // North: the cross gable's ridge runs into the hall's, its eaves meet the hall's
  const n = (NORTH.x1 - NORTH.x0) / 2, northFall = (RIDGE - EAVE) / n;
  slope(b, [[x0, RIDGE, RIDGE_Z], [x0, EAVE, z0], [-n, EAVE, z0], [0, RIDGE, RIDGE_Z]], 0, RIDGE_Z, fall, -1);
  slope(b, [[x1, RIDGE, RIDGE_Z], [x1, EAVE, z0], [n, EAVE, z0], [0, RIDGE, RIDGE_Z]], 0, RIDGE_Z, fall, -1);
  for (const way of [-1, 1]) {
    slope(b, [[0, RIDGE, NORTH.z + under], [way * n, EAVE, NORTH.z + under], [way * n, EAVE, z0], [0, RIDGE, RIDGE_Z]], 2, 0, northFall, way);
  }
  // South: ridge and eaves are 0.2 m lower than the hall's
  const h = (SOUTH.x1 - SOUTH.x0) / 2, southFall = (SOUTH_RIDGE - SOUTH_EAVE) / h, m = SOUTH_X;
  const meets = RIDGE_Z + (RIDGE - SOUTH_RIDGE) / fall, valley = (SOUTH_RIDGE - EAVE) / southFall; // where its ridge meets the hall's roof, and where that roof's eave meets it
  slope(b, [[x0, RIDGE, RIDGE_Z], [x0, EAVE, z1], [m - valley, EAVE, z1], [m, SOUTH_RIDGE, meets], [m, RIDGE, RIDGE_Z]], 0, RIDGE_Z, fall, 1);
  slope(b, [[x1, RIDGE, RIDGE_Z], [x1, EAVE, z1], [m + valley, EAVE, z1], [m, SOUTH_RIDGE, meets], [m, RIDGE, RIDGE_Z]], 0, RIDGE_Z, fall, 1);
  for (const way of [-1, 1]) {
    const z = SOUTH.z - under, edge = m + way * h, inner = m + way * valley;
    slope(b, [[m, SOUTH_RIDGE, z], [edge, SOUTH_EAVE, z], [edge, SOUTH_EAVE, z1], [inner, EAVE, z1], [m, SOUTH_RIDGE, meets]], 2, m, southFall, way);
    b.tri(STONE, [edge, SOUTH_EAVE, z1], [edge, EAVE, z1], [inner, EAVE, z1], [0, 0, 1]); // the sliver of the hall's wall over the lower eave
  }
  // The west bay
  const bayFall = (BAY_RIDGE - BAY_EAVE) / ((BAY.z1 - BAY.z0) / 2), out = BAY.x + under;
  for (const [z, way] of [[BAY.z0, -1], [BAY.z1, 1]]) {
    slope(b, [[out, BAY_RIDGE, RIDGE_Z], [out, BAY_EAVE, z], [HALL.x0, BAY_EAVE, z], [HALL.x0, BAY_RIDGE, RIDGE_Z]], 0, RIDGE_Z, bayFall, way);
  }
}

// ---------- the north steps, piers, ramp and hedge ----------
function entrance(b) {
  const S = STEPS, W = WALLS;
  for (let i = 0; i < S.n; i++) {
    const z = S.z0 + S.run * i, end = i === S.n - 1 ? W.back : z + S.run, top = S.rise * (i + 1);
    if (i < 3) b.box(STONE, ...S.wide, 0, top, z, end, { skip: 'front' });
    else b.box(STONE, -S.half, S.half, S.rise * i, top, z, end, { skip: 'front left right' });
  }
  // The landing before the doors, and its west part where the ramp arrives
  b.flat(STONE, rectangle(NORTH.x0, NORTH.x1, W.back, NORTH.z), FLOOR);
  b.flat(STONE, rectangle(NORTH.x0, THROAT.x0, W.inner, W.back), FLOOR);
  b.quad(STONE, [RAMP.x0, 0, W.inner], [RAMP.x1, FLOOR, W.inner], [RAMP.x1, FLOOR, 0], [RAMP.x0, 0, 0], [0, 1, 0]);

  // The walls
  b.box(STONE, PIER.x0, PIER.x1, 0, W.top, W.z, 0, { skip: 'front' });
  b.box(STONE, PIER.x0, NORTH.x1, 0, W.top, 0, W.back, { skip: 'back right' });
  b.box(STONE, THROAT.x0, THROAT.x1, 0, W.top, W.z, W.back);
  b.box(STONE, RAMP.x0, THROAT.x0, 0, W.top, W.z, W.inner, { skip: 'right' });
  const ramp = side(b, [THROAT.x1, W.z], [RAMP.x0, W.z]), pier = side(b, [PIER.x1, W.z], [PIER.x0, W.z]);
  for (const { f, length } of [ramp, pier]) {
    rect(f, JOINT, 0, length, 1.6, 1.616, 0.012);
    for (const s of dividers(0, length, Math.round(length / 2.2))) rect(f, JOINT, s - 0.008, s + 0.008, 0, W.top, 0.012);
  }
  const s = ramp.at(-3.2);
  ramp.f.sign('940', [s - 0.3, 0], [s + 0.3, 0], 2.48, 3.02, '#0E0C0B', true);

  // The black handrail up the middle
  const R = HANDRAIL, r = 0.025, line = [R.z0, STEPS_TOP, R.z1].map((z) => [z, stepsAt(z) + R.high]);
  for (const [[z0, y0], [z1, y1]] of sides(line)) {
    for (const way of [-1, 1]) {
      const x = R.x + way * r;
      b.quad('black', [x, y0 - r, z0], [x, y1 - r, z1], [x, y1 + r, z1], [x, y0 + r, z0], [way, 0, 0]);
      b.quad('black', [R.x - r, y0 + way * r, z0], [R.x + r, y0 + way * r, z0], [R.x + r, y1 + way * r, z1], [R.x - r, y1 + way * r, z1], [0, way, 0]);
    }
  }
  for (const [[z, y], way] of [[line[0], -1], [line[2], 1]]) b.quad('black', [R.x - r, y - r, z], [R.x + r, y - r, z], [R.x + r, y + r, z], [R.x - r, y + r, z], [0, 0, way]);
  for (const z of R.posts) b.box('black', R.x - 0.02, R.x + 0.02, Math.max(0, stepsAt(z) - S.rise), stepsAt(z) + R.high, z - 0.02, z + 0.02, { skip: 'top' });

  b.box('hedge', HEDGE.x0, HEDGE.x1, 0, HEDGE.top, HEDGE.z0, HEDGE.z1);
}

// ---------- walking ----------
const DOOR_RECESS = { x0: SOUTH_X - PORTAL.w / 2, x1: SOUTH_X + PORTAL.w / 2, z0: SOUTH.z - SOUTH_DOOR.depth, z1: SOUTH.z };
const PLAN = (recess) => [
  [WING_WEST, 0], [NORTH.x0, 0], [NORTH.x0, NORTH.z], [NORTH.x1, NORTH.z], [NORTH.x1, 0], [HALL.x1, 0], [HALL.x1, WING_SOUTH],
  [SOUTH.x1, WING_SOUTH], [SOUTH.x1, SOUTH.z], ...recess, [SOUTH.x0, SOUTH.z], [COURT.x1, COURT.z0], [COURT.x0, COURT.z0],
  [COURT.x0, 30.86], [-22.6, 30.86], [-22.6, WING_SOUTH], [SOUTH_WEST, WING_SOUTH], [SOUTH_WEST, HALL.z1], [HALL.x0, HALL.z1],
  [HALL.x0, BAY.z1], [BAY.x, BAY.z1], [BAY.x, BAY.z0], [HALL.x0, BAY.z0], [HALL.x0, HALL.z0], [WING_WEST, HALL.z0],
];
const OUTLINE = PLAN([]);
const D = DOOR_RECESS;
const SOLID = PLAN([[D.x1, D.z1], [D.x1, D.z0], [D.x0, D.z0], [D.x0, D.z1]]);

function collision(b) {
  const all = -Infinity, W = WALLS, R = HANDRAIL;
  const box = (x0, x1, z0, z1, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const jambs = (x, z0, z1, top) => [-1, 1].map((way) => box(x + (way * PORTAL.w) / 2, x + (way * PORTAL.outer) / 2, z0, z1, all, top));
  const railAt = (i) => R.z0 + ((R.z1 - R.z0) * i) / 5;
  return [
    ringSolid(b, SOLID, all, WING_TOP),
    box(D.x0, D.x1, D.z0, D.z1, SOUTH_DOOR.crown, WING_TOP), // over the south doors' recess
    // What stands above the wings
    box(HALL.x0, HALL.x1, HALL.z0, HALL.z1, WING_TOP, GABLES.hall.apex),
    box(NORTH.x0, NORTH.x1, NORTH.z, HALL.z0, WING_TOP, GABLES.north.apex),
    box(SOUTH.x0, SOUTH.x1, HALL.z1, SOUTH.z, WING_TOP, GABLES.south.apex),
    box(BAY.x, HALL.x0, BAY.z0, BAY.z1, WING_TOP, GABLES.bay.apex),
    // The portals' stone sides, 0.3 m proud
    ...jambs(0, NORTH.z - PORTAL.out, NORTH.z, NORTH_DOOR.crown + PORTAL.above),
    ...jambs(SOUTH_X, SOUTH.z, SOUTH.z + PORTAL.out, SOUTH_DOOR.crown + PORTAL.above),
    // The north entrance
    box(PIER.x0, PIER.x1, W.z, 0, all, W.top),
    box(PIER.x0, NORTH.x1, 0, W.back, all, W.top),
    box(THROAT.x0, THROAT.x1, W.z, W.back, all, W.top),
    box(RAMP.x0, THROAT.x0, W.z, W.inner, all, W.top),
    box(HEDGE.x0, HEDGE.x1, HEDGE.z0, 0, all, HEDGE.top), // with the strip behind it, too narrow to stand in
    ...[0, 1, 2, 3, 4].flatMap((i) => railSolids(b, [[R.x, railAt(i)], [R.x, railAt(i + 1)]], all, stepsAt((railAt(i) + railAt(i + 1)) / 2) + R.high, 0.05)),
  ];
}

function passages(b) {
  const go = (name, from, to, y = 0, kind = 'open') => passage(b, `McKay Center, ${name}`, from, to, y, kind);
  // Up the steps and the ramp in pieces, each given at half its own height
  const climb = (name, points, heightAt) => sides(points).map(([p, q], i) => go(`${name} ${i + 1}`, p, q, (heightAt(p) + heightAt(q)) / 2));
  const rampAt = ([x]) => Math.max(0, Math.min(FLOOR, (FLOOR * (x - RAMP.x0)) / (RAMP.x1 - RAMP.x0)));
  const middle = WALLS.inner / 2, landing = (NORTH.x0 + THROAT.x0) / 2;
  const shut = (name, x, z, dx, dz, y = 0) => go(name, [x + dx * 1.4, z + dz * 1.4], [x - dx * 1.4, z - dz * 1.4], y, 'blocked');
  return [
    ...climb('north steps', [-4.2, -2.0, -0.3, 1.3, 4.3].map((z) => [1.2, z]), ([, z]) => stepsAt(z)),
    ...climb('ramp', [-38.2, -27, -16, -5, landing].map((x) => [x, middle]), rampAt),
    go('landing, beside the steps', [landing, middle], [landing, 4.1], FLOOR),
    go('landing, before the doors', [landing, 4.1], [1.2, 4.1], FLOOR),
    shut('north doors', 0, NORTH.z, 0, -1, FLOOR),
    // The court, round and through the Trojan Sword's arch
    go('court, west of the sword arch', [-14.9, 30.4], [-14.9, 24.4]),
    go('court, through the sword arch', [-10.7, 29.9], [-10.7, 24.4]),
    go('court, east of the sword arch', [-6.55, 30.4], [-6.55, 24.4]),
    go('court, along its doors', [-14.9, 24.4], [-6.55, 24.4]),
    ...COURT_DOORS.map((x, i) => shut(`court door ${i + 1}`, x, COURT.z0, 0, 1)),
    go('south doors', [SOUTH_X, SOUTH.z + 1.6], [SOUTH_X, SOUTH.z - 0.1], 0, 'open'),
    shut('south doors, shut', SOUTH_X, D.z0, 0, 1),
    shut('northwest side door', WING_WEST, 7.0, -1, 0),
    shut('southwest side door', SOUTH_WEST, 21.8, -1, 0),
    ...[6.7, 21.8, 26.5].map((z, i) => shut(`east side door ${i + 1}`, HALL.x1, z, 1, 0)),
  ];
}

export function buildMcKayCenter({ layers, index }) {
  const b = new Builder(layers, PLACE, index);
  wings(b);
  hall(b);
  northGable(b);
  southBlock(b);
  westBay(b);
  roofs(b);
  entrance(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = (x0, x1, z0, z1) => scene(rectangle(x0, x1, z0, z1));
  const W = WALLS, S = STEPS, x = 0;
  const steps = { from: b.toScene(x, STEPS_FOOT), to: b.toScene(x, STEPS_TOP), y0: 0, y1: FLOOR };
  const ramp = { from: b.toScene(RAMP.x0, W.inner / 2), to: b.toScene(RAMP.x1, W.inner / 2), y0: 0, y1: FLOOR };
  const recess = box(D.x0, D.x1, D.z0, D.z1);
  return {
    height: GABLES.hall.apex,
    collision: collision(b),
    // Neighboring surfaces overlap by a few centimeters, so no seam is left
    walk: [
      { ring: box(...S.wide, STEPS_FOOT, W.z), ramp: steps },
      { ring: box(-S.half, S.half, W.z - 0.05, STEPS_TOP), ramp: steps },
      { ring: box(-S.half, S.half, STEPS_TOP - 0.02, W.back + 0.05), y: FLOOR },
      { ring: box(NORTH.x0, NORTH.x1, W.back, NORTH.z + 0.05), y: FLOOR },
      { ring: box(NORTH.x0, THROAT.x0, W.inner, W.back + 0.05), y: FLOOR },
      { ring: box(RAMP.x0, RAMP.x1 + 0.02, W.inner, 0), ramp },
    ],
    ceilings: [{ ring: recess, height: SOUTH_DOOR.crown }],
    // The whole footprint first, so no surveyed tree stands inside it. The court stays open
    roofs: [
      { height: 0.1, ring: scene(OUTLINE) },
      ...WINGS.map(({ roof }) => ({ height: WING_TOP, ring: scene(roof) })),
      { height: GABLES.hall.apex, ring: box(HALL.x0, HALL.x1, HALL.z0, HALL.z1) },
      { height: GABLES.north.apex, ring: box(NORTH.x0, NORTH.x1, NORTH.z, HALL.z0) },
      { height: GABLES.south.apex, ring: box(SOUTH.x0, SOUTH.x1, HALL.z1, SOUTH.z) },
      { height: GABLES.bay.apex, ring: box(BAY.x, HALL.x0, BAY.z0, BAY.z1) },
    ],
    paved: [
      box(...S.wide, STEPS_FOOT, W.z), box(-S.half, S.half, W.z, W.back), box(NORTH.x0, NORTH.x1, W.back, NORTH.z), // steps and landing
      box(RAMP.x0, THROAT.x0, W.inner, 0), box(NORTH.x0, THROAT.x0, 0, W.back), // ramp
      box(COURT.x0, COURT.x1, COURT.z0, COURT.z1),
    ],
    passages: passages(b),
    minimap: [scene(OUTLINE)],
  };
}
