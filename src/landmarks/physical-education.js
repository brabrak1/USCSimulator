// Physical Education Building (USC code PED): two tall brick gyms, a lower
// centre between them with an open arcade to the east, and along the west a
// tile-roofed wing closing a courtyard. What the numbers rest on:
//   * measured: the plan and the doors' places (USC's footprint and entrance
//     points), the roof heights and the wing's roof slope (LiDAR);
//   * read off five photographs (reference/building-photos/usc-PED), to about
//     0.3 m: stone bands, windows, corbels, the northern half of the west
//     front, the north portal, the arcade's right-hand arch.
// Guesses:
//   * the southern half of the west front and the south portal (mirrored), and
//     the middle and left arches of the arcade (from symmetry);
//   * the arcade's depth (3 m), its ceiling, and its back windows' size;
//   * the west portal's look and the height of its two blocks (one storey);
//   * the courtyard walls, drawn plain; parapets and the flat strips of roof
//     behind the wing's ends; the clay tile; the portals' small gable roofs;
//   * five pairs of arches on each long front, the third arch on each east
//     front, the lower windows' places, every window's width;
//   * the outside stairs' flights, landings, rails and head doors, the balcony's
//     depth and height, the low walls beside doors 913 and 914;
//   * the brick patches on the portals, all door sizes, the brick's color.
// The ground is flat and doors stand at y = 0; the real ones are up steps, left
// out. Also left out: the arch under the north balcony, hedges, planters, ramps,
// the pierced low wall on the south, drainpipes, the courtyard doors.
// Every door is shut. The outside stairs are for show: a bar closes each foot.
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, wallSolids, openingPassages, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'physedBrick', CAST = 'castStone', IRON = 'darkFrame', GLASS = 'glassLight', DARK = 'shadow';
const GROUND = -0.02; // walls and ground-floor doors start 2 cm down

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Every line
// runs with the outside on its right.
const SOUTH = -3.9, NORTH = 72.05, EAST = -93.85, WEST = -154.24;
const CENTRE = { x0: 19.3, x1: 46.5, z: -123.6 }; // z: its west wall, on the courtyard
const COURT = { x0: 22.0, x1: 46.5, z: -142.55 }; // z: the wing's wall on it
const GYM_WEST = -136.5;
const SOUTH_GYM = [[SOUTH, EAST], [CENTRE.x0, EAST], [CENTRE.x0, CENTRE.z], [COURT.x0, CENTRE.z], [COURT.x0, GYM_WEST], [SOUTH, GYM_WEST]];
const NORTH_GYM = [[CENTRE.x1, EAST], [NORTH, EAST], [NORTH, GYM_WEST], [CENTRE.x1, GYM_WEST]];

// The gabled bays round doors 923 and 917: face, plane of the door, inner end of the little roof and its ridge
const BAY = { z0: -148.24, z1: -140.3, middle: -144.27, half: 1.1, spring: 3.0, crown: 4.1, peak: 15.6 };
const NORTH_BAY = { face: 72.5, wall: NORTH, door: 71.68, ridge: 62.0, foot: 58.0, side: 1 };
const SOUTH_BAY = { face: -4.35, wall: SOUTH, door: -3.15, ridge: 6.4, foot: 10.4, side: -1 };

// The west portal: two blocks, and three doorways between two round columns
const PORTAL = { z: -156.06, top: 5.8, columns: [33.0, 35.3], at: -154.4, r: 0.275, lintel: [3.2, 3.7], out: -154.7 };
const NORTH_BLOCK = [[42.2, WEST], [42.2, PORTAL.z], [38.9, PORTAL.z], [37.6, WEST]];
const SOUTH_BLOCK = [[30.6, WEST], [30.6, PORTAL.z], [26.14, PORTAL.z], [26.14, WEST]];

// ---------- heights ----------
const GYM = { roof: 17.1, top: 17.4 };
const LOW = { roof: 11.5, east: 12.2, west: 11.8 }; // the centre: its roof and two parapets
const EAVE = { soffit: 13.65, top: 13.85, out: 0.4, rise: 1.8 };
const HIP = { x0: SOUTH, x1: NORTH, z0: WEST, z1: COURT.z };
const PARAPET = 0.24, TUCK = 0.05; // a wall over a lower roof starts 5 cm below it
const BELT = [4.7, 5.8], STRING = [2.5, 2.65];
const BANDS = [[GROUND, 1.8, CAST], [...BELT, CAST]];
const BASE = [[GROUND, 1.8, CAST]];

// ---------- the arcade ----------
const ARCADE = { x0: 25.7, x1: 42.9, wall: 0.6, front: EAST - 0.6, back: EAST - 3.0, ceiling: 8.2 };
const ARCHES = [28.3, 34.3, 40.3];
const ARCH = { w: 4.6, spring: 4.9, crown: 7.2 };
const COLUMN = { r: 0.22, off: 2.53 }; // half-round, on either side of each arch

// ---------- outside stairs ----------
const RAIL = 1.0;
const STAIR = { z: -91.5, top: 4.6, risers: 28, run: 0.32, width: 1.5, under: 0.4 };
const LANDINGS = [
  { x0: 18.92, x1: 23.94, foot: -1, door: [23.94, -92.96], head: 23.0, screen: [23.94, 25.84] },
  { x0: 44.25, x1: 49.53, foot: 1, door: [44.25, -92.94], head: 45.4, screen: [42.6, 44.25] },
];
const SCREEN = { z0: -92.05, top: 1.2 }; // the low walls in front of doors 913 and 914
const BALCONY = { z0: -121.6, z1: -117.5, out: 1.6, floor: 2.0, top: 2.9, risers: 12, run: 0.3 };
const RECESS = { z: -119.55, w: 1.6, top: 4.6, deep: 2.38, door: -119.5 };

// ---------- openings (`on`: their middle, a campus-grid coordinate along the wall) ----------
const win = (on, w, y0, y1, more = {}) => ({ on, w, y0, y1, depth: 0.28, fill: GLASS, bars: [2, 4], ...more });
const door = (on, w, y1, more = {}) => ({ on, w, y0: GROUND, y1, depth: 0.1, fill: 'door', reveal: CAST, split: w > 1.1, ...more });
const BRICK_ARCH = [[BRICK, 0.02, 0.3, 0.03], [BRICK, 0.3, 0.49, 0.05]]; // two stepped rings: [layer, from, to, proud]
const tall = (on) => win(on, 1.3, 7.6, 12.1, { arch: true, bars: [3, 7], sill: true, rims: BRICK_ARCH, depth: 0.35 });
const small = (on) => win(on, 1.1, 7.6, 9.8, { sill: true });
const lower = (on, w = 1.1) => win(on, w, 2.7, 4.6);
const pair = (on) => [lower(on - 0.6, 0.95), lower(on + 0.6, 0.95)];
const three = (on) => [-1.1, 0, 1.1].map((d) => win(on + d, 0.9, 7.0, 10.3, { arch: true, bars: [2, 5], sill: true, rims: [[BRICK, 0, 0.09, 0.03]] }));

const PAIRS = [-2, -1, 0, 1, 2].map((k) => -115.2 + 6 * k), GYM_ENDS = [-97.4, -133.0];
const LONG_FRONT = [
  ...PAIRS.flatMap((z) => [tall(z - 1.15), tall(z + 1.15), lower(z - 1.5), lower(z + 1.5)]),
  ...GYM_ENDS.flatMap((z) => [small(z), ...pair(z)]),
];
const GYM_EAST = {
  south: { arches: [5.2, 7.6, 10.0], end: -1.0, low: [5.4, 6.6, 7.8] },
  north: { arches: [56.9, 59.3, 61.7], end: 69.2, low: [59.1, 60.3, 61.5] },
};
const both = (list) => [...list, ...list.map((x) => 68.4 - x)]; // the west front is the same either side of x 34.2
const TRIPLES = both([63.8, 54.9]), SINGLES = both([67.9, 59.0, 49.4]);
const WEST_FRONT = [...TRIPLES.flatMap((x) => [...three(x), ...[-1.1, 0, 1.1].map((d) => lower(x + d, 0.9))]), ...SINGLES.flatMap((x) => [small(x), lower(x)])];
const WING_ENDS = [small(-151.2), ...pair(-151.2), small(-138.4), lower(-138.4)];
const WEST_DOORS = [34.17, 36.92, 31.72]; // entrances 918, 919, 920

// ---------- helpers ----------
const sides = (points, closed = false) => points.slice(closed ? 0 : 1).map((p, i) => (closed ? [p, points[(i + 1) % points.length]] : [points[i], p]));

// A wall's own axes: x along it from `from`, z out of it
const axes = (b, from, to) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// Meters from a wall's left end to a coordinate on it
function ruler(from, to) {
  const axis = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]) ? 0 : 1, way = Math.sign(to[axis] - from[axis]);
  return (v) => (v - from[axis]) * way;
}

// A line of points moved into the building by d (out of it when negative), corners mitred
function offset(points, d, closed = false) {
  const n = points.length;
  const inward = (i) => {
    const p = points[(i + n) % n], q = points[(i + 1) % n], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[1] - p[1]) / length, (p[0] - q[0]) / length];
  };
  return points.map(([x, z], i) => {
    const after = inward(closed || i < n - 1 ? i : i - 1), before = closed || i > 0 ? inward((i - 1 + n) % n) : after;
    const k = d / (1 + before[0] * after[0] + before[1] * after[1]);
    return [x + (before[0] + after[0]) * k, z + (before[1] + after[1]) * k];
  });
}

// Part of a flat ring standing `t` proud of a wall, with its two edges. On
// brick the courses run round the arch.
function arc(f, layer, s, y, r0, r1, t, { from = 0, to = Math.PI, steps = 8 } = {}) {
  const p = (r, a, z) => [s + Math.cos(a) * r, y + Math.sin(a) * r, z, r, a * r1];
  for (let i = 0; i < steps; i++) {
    const a = from + ((to - from) * i) / steps, c = from + ((to - from) * (i + 1)) / steps, m = (a + c) / 2, out = [Math.cos(m), Math.sin(m), 0];
    f.quad(layer, p(r0, a, t), p(r0, c, t), p(r1, c, t), p(r1, a, t), [0, 0, 1]);
    f.quad(layer, p(r1, a, 0), p(r1, c, 0), p(r1, c, t), p(r1, a, t), out);
    f.quad(layer, p(r0, a, 0), p(r0, c, 0), p(r0, c, t), p(r0, a, t), [-out[0], -out[1], 0]);
  }
}

function disc(f, layer, s, y, r, t, steps = 14) {
  const p = (i) => { const a = (i / steps) * Math.PI * 2; return [s + Math.cos(a) * r, y + Math.sin(a) * r, t]; };
  for (let i = 0; i < steps; i++) f.tri(layer, [s, y, t], p(i), p(i + 1), [0, 0, 1]);
}

// A round window or vent lying on a wall inside a raised ring
function roundel(b, from, to, on, y, r, fill, rim) {
  const f = axes(b, from, to), s = ruler(from, to)(on);
  disc(f, fill, s, y, r, 0.02);
  arc(f, rim, s, y, r, r + 0.17, 0.06, { to: Math.PI * 2, steps: 14 });
}

// One flat wall with flush bands and patches, and square or round-headed
// openings set back into it. (kit-walls' wall() cannot carry an opening across
// two surfaces.) Openings that do not lie on this wall are passed over.
// An opening with fill null is open: `depth` is then the wall's thickness.
function panel(b, from, to, y0, y1, { layer = BRICK, bands = [], patches = [], openings = [] } = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), f = axes(b, from, to), along = ruler(from, to);
  const holes = openings.map((o) => ({ ...o, s0: along(o.on) - o.w / 2, s1: along(o.on) + o.w / 2 }))
    .filter((o) => o.s0 > 0.01 && o.s1 < length - 0.01 && o.y0 > y0 - 1e-3 && o.y1 < y1 + 1e-3);
  const areas = patches.map((p) => { const [s0, s1] = [along(p.a0), along(p.a1)].sort((p0, p1) => p0 - p1); return { ...p, s0, s1 }; });
  const rect = (color, s0, s1, low, high, t = 0) => f.quad(color, [s0, low, t], [s1, low, t], [s1, high, t], [s0, high, t], [0, 0, 1]);
  const surface = (y) => bands.find(([a, c]) => y > a && y < c)?.[2] ?? layer;

  // The surface, in level rows cut wherever something begins or ends
  const levels = [y0, y1, ...bands.flatMap(([low, high]) => [low, high]), ...[...holes, ...areas].flatMap((o) => [o.y0, o.y1])]
    .filter((y) => y >= y0 && y <= y1).sort((p, q) => p - q);
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1], high = levels[i], y = (low + high) / 2;
    if (high - low < 1e-4) continue;
    const here = (o) => y > o.y0 && y < o.y1, open = holes.filter(here), near = areas.filter(here);
    const at = (s) => (open.some((o) => s > o.s0 && s < o.s1) ? null : near.find((o) => s > o.s0 && s < o.s1)?.layer ?? surface(y));
    const cuts = [0, length, ...[...open, ...near].flatMap((o) => [o.s0, o.s1])].sort((p, q) => p - q);
    let start = 0, color = at((cuts[0] + cuts[1]) / 2);
    for (let k = 1; k < cuts.length; k++) {
      const next = k < cuts.length - 1 ? (cuts[k + 1] - cuts[k] < 1e-4 ? color : at((cuts[k] + cuts[k + 1]) / 2)) : undefined;
      if (next === color) continue;
      if (color && cuts[k] - start > 1e-4) rect(color, start, cuts[k], low, high);
      [start, color] = [cuts[k], next];
    }
  }
  for (const o of holes) opening(f, o, surface(o.y1 - 0.05), rect);
}

function opening(f, o, wallLayer, rect) {
  const { s0, s1, y0: low, y1: high, depth, fill, arch, bars, split, sill, rims = [], reveal = BRICK, floor = CAST } = o;
  const t = -depth, middle = (s0 + s1) / 2, r = (s1 - s0) / 2, spring = arch ? high - r : high, steps = 8;
  const curve = Array.from({ length: steps + 1 }, (_, i) => [middle + Math.cos((i / steps) * Math.PI) * r, spring + Math.sin((i / steps) * Math.PI) * r]);
  // The wall left in the corners over a round head
  if (arch) for (let i = 0; i < steps; i++) {
    const [p, q] = [curve[i], curve[i + 1]];
    f.quad(wallLayer, [...p, 0], [...q, 0], [q[0], high, 0], [p[0], high, 0], [0, 0, 1]);
  }
  for (const [layer, from, to, proud] of rims) arc(f, layer, middle, spring, r + from, r + to, proud);
  if (sill) f.box(CAST, s0 - 0.12, s1 + 0.12, low - 0.15, low, 0, 0.08, { skip: 'back', bottom: true });
  if (depth < 0.01) return; // the back of a wall whose openings are drawn from the front

  f.quad(reveal, [s0, low, 0], [s0, low, t], [s0, spring, t], [s0, spring, 0], [1, 0, 0]);
  f.quad(reveal, [s1, low, 0], [s1, low, t], [s1, spring, t], [s1, spring, 0], [-1, 0, 0]);
  if (low > 0) f.quad(floor, [s0, low, 0], [s1, low, 0], [s1, low, t], [s0, low, t], [0, 1, 0]);
  if (arch) {
    for (let i = 0; i < steps; i++) {
      const [p, q] = [curve[i], curve[i + 1]], a = ((i + 0.5) / steps) * Math.PI;
      // u, v given: the courses run along the wall's thickness
      f.quad(reveal, [...p, 0, 0, a * r], [...q, 0, 0, a * r + 0.3], [...q, t, depth, a * r + 0.3], [...p, t, depth, a * r], [-Math.cos(a), -Math.sin(a), 0]);
      if (fill) f.tri(fill, [middle, spring, t], [...p, t], [...q, t], [0, 0, 1]);
    }
  // u, v given, so the brick's courses carry on; the deep door recess has a plain pale ceiling (photo 4)
  } else f.quad(depth > 1 ? 'castStone' : reveal, [s0, high, 0, s0, high], [s1, high, 0, s1, high], [s1, high, t, s1, high + depth], [s0, high, t, s0, high + depth], [0, -1, 0]);
  if (!fill) return;
  rect(fill, s0, s1, low, spring, t);
  if (split) rect(IRON, middle - 0.015, middle + 0.015, low, high, t + 0.02);
  if (!bars) return;

  // The frame round the glass, and the bars across it
  const edge = 0.06, bar = 0.022, z = t + 0.03, reach = (y) => (y > spring ? Math.sqrt(Math.max(0, r * r - (y - spring) ** 2)) : r);
  rect('frame', s0, s0 + edge, low, spring, z);
  rect('frame', s1 - edge, s1, low, spring, z);
  rect('frame', s0 + edge, s1 - edge, low, low + edge, z);
  if (arch) for (let i = 0; i < steps; i++) {
    const inner = ([s, y]) => [middle + (s - middle) * (1 - edge / r), spring + (y - spring) * (1 - edge / r), z];
    f.quad('frame', [...curve[i], z], [...curve[i + 1], z], inner(curve[i + 1]), inner(curve[i]), [0, 0, 1]);
  } else rect('frame', s0 + edge, s1 - edge, high - edge, high, z);
  for (let i = 1; i < bars[0]; i++) {
    const s = s0 + ((s1 - s0) * i) / bars[0], top = arch ? spring + Math.sqrt(r * r - (s - middle) ** 2) : high;
    rect('frame', s - bar, s + bar, low + edge, top - 0.04, z);
  }
  for (let i = 1; i < bars[1]; i++) {
    const y = low + ((high - low) * i) / bars[1], half = reach(y + bar) - 0.03, thick = i === Math.round(bars[1] / 2) ? 0.04 : bar; // the meeting rail
    rect('frame', middle - half, middle + half, y - thick, y + thick, z - 0.01);
  }
}

// A moulding standing `out` proud of a line of walls: face, top, underside, open ends
function ledge(b, layer, points, out, y0, y1) {
  const edge = offset(points, -out), outer = sides(edge);
  sides(points).forEach(([p, q], i) => {
    const [op, oq] = outer[i];
    panel(b, op, oq, y0, y1, { layer });
    for (const [y, up] of [[y0, -1], [y1, 1]]) b.quad(layer, [p[0], y, p[1]], [q[0], y, q[1]], [oq[0], y, oq[1]], [op[0], y, op[1]], [0, up, 0]);
  });
  panel(b, points[0], edge[0], y0, y1, { layer });
  panel(b, edge.at(-1), points.at(-1), y0, y1, { layer });
}

// A row of small stone arches, hanging between y0 and y1
function corbels(b, from, to, y0, y1, pitch) {
  const f = axes(b, from, to), length = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.round(length / pitch), p = length / n;
  const r = p * 0.33, spring = y1 - p * 0.28 - r, t = 0.04, steps = 4;
  const face = (...c) => f.quad(CAST, ...c.map(([s, y]) => [s, y, t]), [0, 0, 1]);
  for (let i = 0; i < n; i++) {
    const s = p * i, m = s + p / 2;
    face([s, y0], [m - r, y0], [m - r, y1], [s, y1]);
    face([m + r, y0], [s + p, y0], [s + p, y1], [m + r, y1]);
    for (let k = 0; k < steps; k++) {
      const [a, c] = [k, k + 1].map((j) => [m + Math.cos((j / steps) * Math.PI) * r, spring + Math.sin((j / steps) * Math.PI) * r]);
      face(a, c, [c[0], y1], [a[0], y1]);
    }
  }
  f.quad(CAST, [0, y1, 0], [length, y1, 0], [length, y1, t], [0, y1, t], [0, 1, 0]);
}

// A level or slanting bar, 5 cm square, from [s, y] to [s, y] in a wall's axes
function bar(f, [s0, y0], [s1, y1], z, h = 0.05) {
  for (const [dz, n] of [[h / 2, 1], [-h / 2, -1]]) f.quad(IRON, [s0, y0 - h, z + dz], [s1, y1 - h, z + dz], [s1, y1, z + dz], [s0, y0, z + dz], [0, 0, n]);
  for (const [dy, n] of [[0, 1], [-h, -1]]) f.quad(IRON, [s0, y0 + dy, z - h / 2], [s1, y1 + dy, z - h / 2], [s1, y1 + dy, z + h / 2], [s0, y0 + dy, z + h / 2], [0, n, 0]);
}
const post = (f, s, y0, y1, z) => f.box(IRON, s - 0.025, s + 0.025, y0, y1, z - 0.025, z + 0.025);

// A straight flight against a wall, down from height `top` at `s` toward `way`
// (1 or -1 along the wall). under: thickness of its slab; 0 = solid to the ground
function flight(f, s, way, { top, risers, run, width, under }) {
  const rise = top / risers, treads = risers - 1;
  const at = (i) => s + way * run * i, line = (i) => top - rise * i, low = (i) => (under ? Math.max(0, line(i) - under) : 0);
  for (let i = 1; i <= treads; i++) {
    const a = at(i - 1), c = at(i), y = line(i);
    f.quad(CAST, [a, y, 0], [c, y, 0], [c, y, width], [a, y, width], [0, 1, 0]);
    f.quad(CAST, [a, low(i - 1), width], [c, low(i), width], [c, y, width], [a, y, width], [0, 0, 1]);
    f.quad(CAST, [c, i === treads ? GROUND : line(i + 1), 0], [c, i === treads ? GROUND : line(i + 1), width], [c, y, width], [c, y, 0], [way, 0, 0]);
    if (low(i - 1) > 0) f.quad(CAST, [a, low(i - 1), 0], [c, low(i), 0], [c, low(i), width], [a, low(i - 1), width], [0, -1, 0]);
  }
  const z = width - 0.05, end = treads - 0.2;
  for (const h of [RAIL, RAIL / 2]) bar(f, [at(0), line(0) + h], [at(end), line(end) + h], z);
  for (let i = 0.5; i < treads - 1; i += 3) post(f, at(i), line(Math.ceil(i)), line(i) + RAIL - 0.05, z);
  // The bar closing its foot
  for (const pz of [0.08, z]) post(f, at(end), rise, line(end) + RAIL, pz);
  for (const h of [RAIL, RAIL / 2]) f.box(IRON, at(end) - 0.025, at(end) + 0.025, line(end) + h - 0.05, line(end) + h, 0.105, z - 0.025, { bottom: true });
}

// ---------- the gyms ----------
// A gym's walls, given the height each side starts from, with its corbels, coping and roof
function gym(b, ring, parts) {
  const under = GYM.top - 0.18;
  sides(ring, true).forEach(([from, to], i) => {
    for (const { a = from, c = to, y = GROUND, ...options } of [parts[i]].flat()) panel(b, a, c, y, under, options);
    corbels(b, from, to, 14.8, 15.7, 0.62);
    // Small square holes over the corbels
    const f = axes(b, from, to), length = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.round(length / 1.24);
    for (let k = 0; k < n; k++) {
      const s = (length * (k + 0.5)) / n;
      f.quad(DARK, [s - 0.08, 16.2, 0.015], [s + 0.08, 16.2, 0.015], [s + 0.08, 16.36, 0.015], [s - 0.08, 16.36, 0.015], [0, 0, 1]);
    }
  });
  const edge = offset(ring, -0.06, true), inner = offset(ring, PARAPET, true), stone = 'darkStone';
  const outer = sides(edge, true), back = sides(inner, true);
  sides(ring, true).forEach(([p, q], i) => {
    const [op, oq] = outer[i], [ip, iq] = back[i];
    panel(b, op, oq, under, GYM.top, { layer: stone });
    b.quad(stone, [p[0], under, p[1]], [q[0], under, q[1]], [oq[0], under, oq[1]], [op[0], under, op[1]], [0, -1, 0]);
    b.quad(stone, [op[0], GYM.top, op[1]], [oq[0], GYM.top, oq[1]], [iq[0], GYM.top, iq[1]], [ip[0], GYM.top, ip[1]], [0, 1, 0]);
    panel(b, iq, ip, GYM.roof, GYM.top);
  });
  b.flat('gravel', inner, GYM.roof);
}

const overCentre = { y: LOW.roof - TUCK }, overWing = { y: EAVE.top - TUCK };

function gyms(b) {
  const front = ({ arches, end, low }) => [...arches.map(tall), small(end), ...low.map((x) => lower(x, 0.95))];
  const S = SOUTH_GYM, N = NORTH_GYM;
  gym(b, S, [
    { bands: BANDS, openings: [...front(GYM_EAST.south), door(-0.27, 1.1, 2.3)] }, // entrance 915
    overCentre, overCentre, { bands: BASE }, overWing,
    { bands: BANDS, openings: [...LONG_FRONT, door(-115.8, 1.1, 2.3, { depth: 0.05 })] }, // entrance 916
  ]);
  const recess = { on: RECESS.z, w: RECESS.w, y0: BALCONY.floor, y1: RECESS.top, depth: RECESS.deep, fill: BRICK };
  const clear = LONG_FRONT.filter((o) => o.y0 > 6 || Math.abs(o.on - RECESS.z) > 1.4); // the recess takes one window's place
  gym(b, N, [
    { bands: BANDS, openings: front(GYM_EAST.north) },
    { bands: BANDS, openings: [...clear, recess] },
    overWing,
    [{ c: [CENTRE.x1, CENTRE.z], bands: BASE }, { a: [CENTRE.x1, CENTRE.z], ...overCentre }],
  ]);
  // Entrance 838, at the back of the recess
  const f = axes(b, N[1], N[2]), s = EAST - RECESS.door, t = 0.02 - RECESS.deep, y = BALCONY.floor;
  f.quad('door', [s - 0.45, y, t], [s + 0.45, y, t], [s + 0.45, y + 2.1, t], [s - 0.45, y + 2.1, t], [0, 0, 1]);

  for (const [from, to, ons] of [[S[5], S[0], GYM_ENDS], [N[1], N[2], GYM_ENDS], [S[0], S[1], [GYM_EAST.south.end]], [N[0], N[1], [GYM_EAST.north.end]]]) {
    for (const on of ons) roundel(b, from, to, on, 13.6, 0.35, 'darkStone', BRICK);
  }
}

// ---------- the centre and its arcade ----------
const archOpening = (on) => ({ on, w: ARCH.w, y0: GROUND, y1: ARCH.crown, arch: true, depth: ARCADE.wall, fill: null });

function centre(b) {
  const { x0, x1, z } = CENTRE, A = ARCADE, line = [[x0, EAST], [x1, EAST]];
  panel(b, ...line, GROUND, LOW.roof, { bands: BASE, openings: [
    ...ARCHES.map((x) => ({ ...archOpening(x), rims: [[CAST, 0, 0.3, 0.06], [BRICK, 0.3, 0.65, 0.03]] })),
    ...LANDINGS.map(({ head }) => ({ ...door(head, 1.0, STAIR.top + 2.1), y0: STAIR.top })),
  ] });
  for (const x of [25.5, 31.4, 37.4, 43.0]) roundel(b, ...line, x, 9.6, 0.42, GLASS, CAST);
  panel(b, [COURT.x1, z], [COURT.x0, z], GROUND, LOW.roof, { bands: BASE });
  b.flat('gravel', rectangle(x0, x1, z, EAST), LOW.roof);
  for (const [a, c, z0, z1, top] of [[x0, x1, EAST - PARAPET, EAST, LOW.east], [COURT.x0, x1, z, z + PARAPET, LOW.west]]) {
    b.box(BRICK, a, c, LOW.roof, top - 0.12, z0, z1, { skip: 'top' });
    b.box('darkStone', a, c, top - 0.12, top, z0 - 0.05, z1 + 0.05, { bottom: true });
  }

  // Inside the arcade: the back of the arches, the far wall, the ends, ceiling and floor
  panel(b, [A.x1, A.front], [A.x0, A.front], GROUND, A.ceiling, { openings: ARCHES.map((x) => ({ ...archOpening(x), depth: 0 })) });
  panel(b, [A.x0, A.back], [A.x1, A.back], GROUND, A.ceiling, { openings: ARCHES.flatMap((x) => [-0.65, 0.65].map((d) => win(x + d, 1.0, 2.6, 5.4, { arch: true, bars: [2, 4], sill: true, rims: [[BRICK, 0, 0.14, 0.03]] }))) });
  panel(b, [A.x0, A.front], [A.x0, A.back], GROUND, A.ceiling);
  panel(b, [A.x1, A.back], [A.x1, A.front], GROUND, A.ceiling);
  b.flat(CAST, rectangle(A.x0, A.x1, A.back, A.front), A.ceiling, -1);
  b.flat('paving', rectangle(A.x0, A.x1, A.back, EAST), 0.03);

  for (const x of ARCHES.flatMap((m) => [m - COLUMN.off, m + COLUMN.off])) {
    b.box(CAST, x - 0.26, x + 0.26, GROUND, 0.3, EAST, EAST + 0.26, { skip: 'back' });
    b.cylinder(CAST, x, EAST, COLUMN.r, 0.3, ARCH.spring - 0.3, { sides: 12, cap: false });
    b.box(CAST, x - 0.27, x + 0.27, ARCH.spring - 0.3, ARCH.spring, EAST, EAST + 0.27, { skip: 'back', bottom: true });
  }
}

// ---------- the wing ----------
function wing(b) {
  const north = [[NORTH, GYM_WEST], [NORTH, BAY.z1]], northwest = [[NORTH, BAY.z0], [NORTH, WEST]];
  const south = [[SOUTH, BAY.z1], [SOUTH, GYM_WEST]], southwest = [[SOUTH, WEST], [SOUTH, BAY.z0]];
  const top = EAVE.soffit;
  for (const line of [north, northwest, south, southwest]) {
    panel(b, ...line, GROUND, top, { bands: BANDS, openings: WING_ENDS });
    corbels(b, ...line, 12.9, 13.45, 0.5);
    roundel(b, ...line, line === north || line === south ? -138.4 : -151.2, 11.6, 0.36, GLASS, BRICK);
  }

  // The west front, with the portal in the middle
  const front = [[NORTH, WEST], [SOUTH, WEST]];
  panel(b, front[0], NORTH_BLOCK[0], GROUND, top, { bands: BANDS, openings: WEST_FRONT });
  panel(b, SOUTH_BLOCK.at(-1), front[1], GROUND, top, { bands: BANDS, openings: WEST_FRONT });
  panel(b, NORTH_BLOCK[0], SOUTH_BLOCK.at(-1), PORTAL.top, top);
  panel(b, NORTH_BLOCK.at(-1), SOUTH_BLOCK[0], GROUND, PORTAL.top, { bands: BANDS, openings: WEST_DOORS.map((x) => door(x, 1.25, 2.6, { depth: 0.07 })) });
  for (const block of [NORTH_BLOCK, SOUTH_BLOCK]) {
    for (const [from, to] of sides(block)) panel(b, from, to, GROUND, PORTAL.top, { bands: BANDS });
    b.flat(CAST, block, PORTAL.top);
  }
  for (const x of PORTAL.columns) {
    b.cylinder(CAST, x, PORTAL.at, PORTAL.r, 0, PORTAL.lintel[0] - 0.2, { sides: 12, cap: false });
    b.box(CAST, x - 0.31, x + 0.31, PORTAL.lintel[0] - 0.2, PORTAL.lintel[0], PORTAL.at - 0.31, WEST, { skip: 'front', bottom: true });
  }
  b.prism(CAST, LINTEL, ...PORTAL.lintel);
  b.flat(CAST, LINTEL, PORTAL.lintel[0], -1);
  corbels(b, ...front, 12.9, 13.45, 0.5);
  for (const x of SINGLES) roundel(b, ...front, x, 11.6, 0.36, GLASS, BRICK);

  // The courtyard side, plain
  panel(b, [COURT.x0, COURT.z], [COURT.x1, COURT.z], GROUND, top, { bands: BASE });
  panel(b, [COURT.x0, GYM_WEST], [COURT.x0, COURT.z], GROUND, top, { bands: BASE });
  panel(b, [COURT.x1, COURT.z], [COURT.x1, GYM_WEST], GROUND, top, { bands: BASE });

  // Tiles over the front part, on a stone soffit with a copper gutter
  const o = EAVE.out, h = HIP, behind = h.z1 + o; // where the flat strips behind it begin
  b.box('copper', h.x0 - o, h.x1 + o, top, EAVE.top, h.z0 - o, behind, { skip: 'top' });
  b.flat(CAST, rectangle(h.x0 - o, h.x1 + o, h.z0 - o, behind), top, -1);
  b.hipRoof(h.x0, h.x1, h.z0, h.z1, EAVE.top, EAVE.rise, { overhang: o, ridge: 'x' });
  // Flat strips from there to the gyms' back walls
  b.flat('gravel', rectangle(SOUTH - o, COURT.x0, behind, GYM_WEST), EAVE.top);
  b.flat('gravel', rectangle(COURT.x1, NORTH + o, behind, GYM_WEST), EAVE.top);
  for (const [x0, x1, wall] of [[SOUTH - o, SOUTH, 'right'], [NORTH, NORTH + o, 'left']]) {
    b.box('copper', x0, x1, top, EAVE.top, behind, GYM_WEST, { skip: `top back ${wall}` });
    b.flat(CAST, rectangle(x0, x1, behind, GYM_WEST), top, -1);
  }
  panel(b, [COURT.x0, GYM_WEST], [COURT.x0, behind], top, EAVE.top, { layer: CAST });
  panel(b, [COURT.x1, behind], [COURT.x1, GYM_WEST], top, EAVE.top, { layer: CAST });
}
const LINTEL = [[30.6, WEST], [37.6, WEST], [37.92, PORTAL.out], [30.6, PORTAL.out]];

// A gabled bay with its round doorway: carved stone below, brick above
function bay(b, { face, wall, door: back, ridge, foot, side }) {
  const { z0, z1, middle, half, spring, crown, peak } = BAY, low = EAVE.top;
  const [first, last] = side > 0 ? [z1, z0] : [z0, z1], from = [face, first], to = [face, last];
  const bands = [[GROUND, BELT[1], CAST]];
  // Brick showing between the stones, as in the photograph (their places by eye)
  const carved = [-1, 1].flatMap((k) => [[1.6, 2.0, 3.6, 4.0], [2.2, 2.7, 2.7, 3.2], [2.2, 2.7, 3.8, 4.3], [3.0, 3.6, 2.1, 2.7], [3.0, 3.6, 3.2, 3.7], [3.0, 3.6, 4.1, 4.5]]
    .map(([d0, d1, y0, y1]) => ({ a0: middle + k * d0, a1: middle + k * d1, y0, y1, layer: BRICK })));
  const frieze = Array.from({ length: 11 }, (_, i) => ({ a0: middle - 3.55 + 0.68 * i, a1: middle - 3.25 + 0.68 * i, y0: 5.0, y1: 5.3, layer: BRICK }));
  panel(b, [wall, first], from, GROUND, low, { bands });
  panel(b, to, [wall, last], GROUND, low, { bands });
  panel(b, from, to, GROUND, low, { bands, patches: [...carved, ...frieze], openings: [
    door(middle, half * 2, crown, { arch: true, depth: Math.abs(face - back), rims: [['limestone', 0, 0.3, 0.06]] }),
    ...[-1.15, 0, 1.15].map((d) => win(middle + d, 0.95, 6.9, 10.2, { arch: true, bars: [2, 5], sill: true })),
  ] });

  const f = axes(b, from, to), s = (z1 - z0) / 2;
  for (const [a, c] of [[s - half - 0.3, s - half], [s + half, s + half + 0.3]]) f.box('limestone', a, c, GROUND, spring, 0, 0.06, { skip: 'back top' });
  arc(f, BRICK, s, 9.6, 2.0, 2.35, 0.04, { steps: 12 }); // the arch over the three windows
  b.flat('paving', rectangle(Math.min(face, back), Math.max(face, back), middle - half, middle + half), 0.03);
  // The lantern
  f.box(IRON, s - 0.015, s + 0.015, 3.8, crown, -0.215, -0.185, { skip: 'top' });
  f.box(IRON, s - 0.15, s + 0.15, 3.72, 3.8, -0.35, -0.05, { bottom: true });
  f.box('lanternGlass', s - 0.11, s + 0.11, 3.35, 3.72, -0.31, -0.09, { skip: 'top', bottom: true });

  // The gable, with a stone coping along its slopes
  f.tri(BRICK, [0, low, 0], [2 * s, low, 0], [s, peak, 0], [0, 0, 1]);
  for (const end of [0, 2 * s]) {
    const strip = (t0, y0, t1, y1, n) => f.quad(CAST, [end, low + y0, t0], [s, peak + y0, t0], [s, peak + y1, t1], [end, low + y1, t1], n);
    strip(0.06, -0.25, 0.06, 0.07, [0, 0, 1]);
    strip(0.06, 0.07, -0.3, 0.07, [0, 1, 0]);
    strip(-0.3, -0.05, -0.3, 0.07, [0, 0, -1]);
    strip(0, -0.25, 0.06, -0.25, [0, -1, 0]);
    const n = [end ? 1 : -1, 0, 0];
    f.quad(CAST, [end, low - 0.25, 0], [end, low - 0.25, 0.06], [end, low + 0.07, 0.06], [end, low + 0.07, 0], n);
    f.quad(CAST, [end, low, 0], [end, low, -0.3], [end, low + 0.07, -0.3], [end, low + 0.07, 0], n);
  }
  // Its roof runs back into the wing's, and slopes down to the flat strip
  const slope = Math.hypot(peak - low, s);
  for (const [z, n] of [[z0, -1], [z1, 1]]) {
    b.quad('roof', [face, low, z, face, 0], [foot, low, z, foot, 0], [ridge, peak, middle, ridge, slope], [face, peak, middle, face, slope], [0, 1, n * 0.44]);
  }
  b.tri('roof', [foot, low, z0, z0, 0], [foot, low, z1, z1, 0], [ridge, peak, middle, middle, Math.hypot(peak - low, foot - ridge)], [-side * 0.44, 1, 0]);
}

// ---------- mouldings ----------
const bayLine = ({ face, wall }, zs) => [[wall, zs[0]], [face, zs[0]], [face, zs[1]], [wall, zs[1]]];
const NORTH_LINE = bayLine(NORTH_BAY, [BAY.z1, BAY.z0]), SOUTH_LINE = bayLine(SOUTH_BAY, [BAY.z0, BAY.z1]);

function mouldings(b) {
  // The wide band's cap and foot run round everything but the centre
  const line = [[CENTRE.x1, EAST], [NORTH, EAST], ...NORTH_LINE, [NORTH, WEST], ...NORTH_BLOCK, ...SOUTH_BLOCK, [SOUTH, WEST], ...SOUTH_LINE, [SOUTH, EAST], [CENTRE.x0, EAST]];
  ledge(b, CAST, line, 0.14, BELT[1] - 0.25, BELT[1]);
  ledge(b, CAST, line, 0.07, BELT[0], BELT[0] + 0.14);
  // The thin string course stops at the stairs, the portals and the recess
  const [south, north] = LANDINGS;
  for (const part of [
    [[north.x1, EAST], [NORTH, EAST], [NORTH, RECESS.z + RECESS.w / 2]],
    [[NORTH, RECESS.z - RECESS.w / 2], [NORTH, BAY.z1]],
    [[NORTH, BAY.z0], [NORTH, WEST], ...NORTH_BLOCK],
    [...SOUTH_BLOCK, [SOUTH, WEST], [SOUTH, BAY.z0]],
    [[SOUTH, BAY.z1], [SOUTH, EAST], [south.x0, EAST]],
  ]) ledge(b, CAST, part, 0.05, ...STRING);
}

// ---------- the outside stairs ----------
function stairs(b) {
  const { z, top, width } = STAIR, deep = z - EAST;
  for (const { x0, x1, foot, door: [doorX, doorZ], screen } of LANDINGS) {
    const bands = [...BASE, [top - 0.25, top, CAST]], openings = [door(doorZ, 0.9, 2.15)];
    panel(b, [x0, z], [x1, z], GROUND, top, { bands });
    panel(b, [x1, z], [x1, EAST], GROUND, top, { bands, openings: doorX === x1 ? openings : [] }); // entrance 914
    panel(b, [x0, EAST], [x0, z], GROUND, top, { bands, openings: doorX === x0 ? openings : [] }); // entrance 913
    b.flat(CAST, rectangle(x0, x1, EAST, z), top);
    b.box(CAST, screen[0], screen[1], GROUND, SCREEN.top, SCREEN.z0, z);

    // s runs along x from the landing's south end
    const f = axes(b, [x0, EAST], [x1, EAST]), length = x1 - x0, edge = deep - 0.05, start = foot > 0 ? length : 0;
    flight(f, start, foot, STAIR);
    const inner = start - foot * 0.05, far = foot > 0 ? 0.05 : length - 0.05;
    for (const h of [RAIL, RAIL / 2]) {
      bar(f, [0.05, top + h], [length - 0.05, top + h], edge);
      f.box(IRON, far - 0.025, far + 0.025, top + h - 0.05, top + h, 0, edge, { bottom: true });
      f.box(IRON, inner - 0.025, inner + 0.025, top + h - 0.05, top + h, width - 0.05, edge, { bottom: true });
    }
    for (const s of [0.05, length / 3, (length * 2) / 3, length - 0.05]) post(f, s, top, top + RAIL, edge);
    post(f, inner, top, top + RAIL, width - 0.05);
  }

  // The north balcony in front of entrance 838, and its flight down to the west
  const B = BALCONY, f = axes(b, [NORTH, EAST], [NORTH, GYM_WEST]), s0 = EAST - B.z1, s1 = EAST - B.z0;
  f.box(CAST, s0, s1, GROUND, B.floor, 0, B.out, { skip: 'back' });
  f.box(CAST, s0, s1, B.floor, B.top - 0.12, B.out - 0.2, B.out, { skip: 'top' });
  f.box(CAST, s0, s0 + 0.2, B.floor, B.top - 0.12, 0, B.out - 0.2, { skip: 'top back front' });
  f.box(CAST, s0 - 0.05, s1 + 0.05, B.top - 0.12, B.top, B.out - 0.25, B.out + 0.05, { bottom: true });
  f.box(CAST, s0 - 0.05, s0 + 0.25, B.top - 0.12, B.top, 0, B.out - 0.25, { skip: 'back front', bottom: true });
  for (const s of [-1.15, 0, 1.15].map((d) => (s0 + s1) / 2 + d)) { // quatrefoils
    for (const [ds, dy] of [[0.13, 0], [-0.13, 0], [0, 0.13], [0, -0.13], [0, 0]]) disc(f, DARK, s + ds, B.floor + 0.4 + dy, 0.12, B.out + 0.015, 10);
  }
  flight(f, s1, 1, { top: B.floor, risers: B.risers, run: B.run, width: B.out, under: 0 });
}

// ---------- walking ----------
// The wing's plan at ground level, its two round doorways open as far as the shut doors
const doorway = ({ face, door: back }, way) => [[face, BAY.middle + way * BAY.half], [back, BAY.middle + way * BAY.half], [back, BAY.middle - way * BAY.half], [face, BAY.middle - way * BAY.half]];
const WING = [
  [NORTH, GYM_WEST], ...NORTH_LINE.slice(0, 2), ...doorway(NORTH_BAY, 1), ...NORTH_LINE.slice(2), [NORTH, WEST],
  [SOUTH, WEST], ...SOUTH_LINE.slice(0, 2), ...doorway(SOUTH_BAY, -1), ...SOUTH_LINE.slice(2), [SOUTH, GYM_WEST],
  [COURT.x0, GYM_WEST], [COURT.x0, COURT.z], [COURT.x1, COURT.z], [COURT.x1, GYM_WEST],
];
const recessRing = ({ face, door: back }) => rectangle(Math.min(face, back), Math.max(face, back), BAY.middle - BAY.half, BAY.middle + BAY.half);
const CENTRE_RING = rectangle(CENTRE.x0, CENTRE.x1, CENTRE.z, EAST);
const FLIGHT_LENGTH = (STAIR.risers - 1) * STAIR.run;
const flightSpan = ({ x0, x1, foot }, a = 0, c = 1) => [a, c].map((k) => (foot > 0 ? x1 : x0) + foot * FLIGHT_LENGTH * k).sort((p, q) => p - q);
const BALCONY_FOOT = BALCONY.z0 - (BALCONY.risers - 1) * BALCONY.run;

// The arcade's front wall and its arches, as kit-solids reads them
const arcadeWall = () => [[ARCADE.x0, EAST], [ARCADE.x1, EAST], ARCHES.map((x) => ({ at: x - ARCADE.x0, y: 0, w: ARCH.w, h: ARCH.crown, arch: 'round', fill: null }))];

function collision(b) {
  const A = ARCADE, C = CENTRE, [from, to, arches] = arcadeWall();
  const solids = [
    ringSolid(b, SOUTH_GYM, -Infinity, GYM.top), ringSolid(b, NORTH_GYM, -Infinity, GYM.top), ringSolid(b, WING, -Infinity, EAVE.top),
    ...[NORTH_BLOCK, SOUTH_BLOCK].map((ring) => ringSolid(b, ring, -Infinity, PORTAL.top)),
    // The centre: behind the arcade, on either side of it, its front wall, and what lies over it
    boxSolid(b, C.x0, C.x1, C.z, A.back, -Infinity, LOW.roof),
    boxSolid(b, C.x0, A.x0, A.back, EAST, -Infinity, LOW.east),
    boxSolid(b, A.x1, C.x1, A.back, EAST, -Infinity, LOW.east),
    ...wallSolids(b, from, to, 0, LOW.east, arches, A.wall),
    boxSolid(b, A.x0, A.x1, A.back, A.front, A.ceiling, LOW.roof),
    ...ARCHES.flatMap((m) => [m - COLUMN.off, m + COLUMN.off]).map((x) => boxSolid(b, x - COLUMN.r, x + COLUMN.r, EAST, EAST + COLUMN.r, -Infinity, ARCH.spring)),
    // The west portal's columns and lintel
    ...PORTAL.columns.map((x) => boxSolid(b, x - PORTAL.r, x + PORTAL.r, PORTAL.at - PORTAL.r, WEST, -Infinity, PORTAL.lintel[0])),
    ringSolid(b, LINTEL, ...PORTAL.lintel),
    // Over the two round doorways
    ...[NORTH_BAY, SOUTH_BAY].map((bayPlan) => ringSolid(b, recessRing(bayPlan), BAY.crown, EAVE.top)),
    // The tiled roof as three steps
    ...[0, 1, 2].map((i) => {
      const inset = (((HIP.z1 - HIP.z0) / 2) * i) / 3, y = (k) => EAVE.top + (EAVE.rise * k) / 3;
      return boxSolid(b, HIP.x0 + inset, HIP.x1 - inset, HIP.z0 + inset, HIP.z1 - inset, y(i), y(i + 1));
    }),
  ];
  // The outside stairs, as high as their rails. One can walk under the high end of the east flights
  const S = STAIR, slices = 6;
  for (const landing of LANDINGS) {
    solids.push(boxSolid(b, landing.x0, landing.x1, EAST, S.z, -Infinity, S.top + RAIL));
    solids.push(boxSolid(b, ...landing.screen, SCREEN.z0, S.z, -Infinity, SCREEN.top));
    for (let i = 0; i < slices; i++) {
      const high = S.top * (1 - i / slices), low = S.top * (1 - (i + 1) / slices) - S.under;
      solids.push(boxSolid(b, ...flightSpan(landing, i / slices, (i + 1) / slices), EAST, EAST + S.width, low < 0.6 ? -Infinity : low, high + RAIL));
    }
  }
  const B = BALCONY, run = (B.z0 - BALCONY_FOOT) / 3;
  solids.push(boxSolid(b, NORTH, NORTH + B.out, B.z0, B.z1, -Infinity, B.top));
  for (let i = 0; i < 3; i++) solids.push(boxSolid(b, NORTH, NORTH + B.out, B.z0 - run * (i + 1), B.z0 - run * i, -Infinity, B.floor * (1 - i / 3) + RAIL));
  return solids;
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Physical Education, ${name}`, from, to, 0, kind);
  const west = PORTAL.at - 0.52; // where one stands outside the west doors
  return [
    // (the sliver of wall beside the first arch runs into the arcade's end wall: not a crossing)
    ...openingPassages(b, ...arcadeWall(), ARCADE.wall, { name: 'Physical Education arcade arch' }).filter((p) => !p.name.endsWith('before opening 1')),
    go('arcade, end to end', [26.4, -95.65], [42.2, -95.65]),
    go('arcade back wall', [34.3, -96.0], [34.3, -98.4], 'blocked'),
    go('pocket at door 913', [41.4, -92.94], [43.51, -92.94]),
    go('door 913', [43.51, -92.94], [45.6, -92.94], 'blocked'),
    go('pocket at door 914', [26.9, -92.96], [24.69, -92.96]),
    go('door 914', [24.69, -92.96], [22.6, -92.96], 'blocked'),
    go('north portal', [74.6, BAY.middle], [72.43, BAY.middle]),
    go('door 923', [72.43, BAY.middle], [70.4, BAY.middle], 'blocked'),
    go('south portal', [-6.4, BAY.middle], [-3.9, BAY.middle]),
    go('door 917', [-3.9, BAY.middle], [-1.8, BAY.middle], 'blocked'),
    ...WEST_DOORS.flatMap((x) => [go(`west portal at x ${x}`, [x, -157.4], [x, west]), go(`west door at x ${x}`, [x, west], [x, -152.9], 'blocked')]),
    go('door 915', [-0.26, -93.09], [-0.26, -95.2], 'blocked'),
    go('door 916', [-4.69, -115.79], [-2.5, -115.79], 'blocked'),
    go('under the north stair', [50.3, -90.4], [50.3, -92.9]),
  ];
}

export function buildPhysicalEducation({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  gyms(b);
  centre(b);
  wing(b);
  bay(b, NORTH_BAY);
  bay(b, SOUTH_BAY);
  mouldings(b);
  stairs(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z)), A = ARCADE;
  const arcade = scene(rectangle(A.x0, A.x1, A.back, EAST)), recesses = [NORTH_BAY, SOUTH_BAY].map((plan) => scene(recessRing(plan)));
  // The parts at ground level; the courtyard is in none of them, so its trees stay
  const plan = [SOUTH_GYM, NORTH_GYM, CENTRE_RING, WING, NORTH_BLOCK, SOUTH_BLOCK].map(scene);
  const outside = [
    ...LANDINGS.flatMap((l) => [rectangle(l.x0, l.x1, EAST, STAIR.z), rectangle(...l.screen, SCREEN.z0, STAIR.z), rectangle(...flightSpan(l), EAST, EAST + STAIR.width)]),
    rectangle(NORTH, NORTH + BALCONY.out, BALCONY_FOOT, BALCONY.z1),
  ].map(scene);
  const [southGym, northGym, centreRing, wingRing, ...blocks] = plan;
  return {
    height: GYM.top,
    collision: collision(b),
    ceilings: [{ ring: arcade, height: A.ceiling }, ...recesses.map((ring) => ({ ring, height: BAY.crown }))],
    roofs: [
      ...[...plan, ...recesses, ...outside].map((ring) => ({ height: 0.1, ring })), // no surveyed tree stands inside
      { height: GYM.top, ring: southGym }, { height: GYM.top, ring: northGym }, { height: LOW.roof, ring: centreRing },
      { height: EAVE.top + EAVE.rise, ring: wingRing }, ...blocks.map((ring) => ({ height: PORTAL.top, ring })),
      { height: A.ceiling, ring: arcade }, ...recesses.map((ring) => ({ height: BAY.crown, ring })),
    ],
    paved: [arcade, ...recesses],
    passages: passages(b),
    minimap: [...plan, ...recesses],
  };
}
