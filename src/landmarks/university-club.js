// University Club at King Stoops Hall (USC code KSH): a two-story brick hall under
// a tile gable, a gabled porch with a round stone arch on the street (west), low
// tile-roofed wings either side of it, a gabled cross wing between two flat-roofed
// blocks behind, and a flat east wing joined on by a glass link.
// What the numbers rest on:
//   * measured: the plan (USC's footprint, squared up), the entrance points, and
//     the roof heights (LiDAR);
//   * read off photographs (reference/building-photos/usc-KSH, two Look Around
//     panoramas), to about 0.3 to 0.7 m: the porch and its arch, the southwest
//     wing's windows and name board, the first two upper west pairs, the
//     southeast block's windows, the link's front, the east wing's first three
//     south pairs, the side steps, planter and ramp.
// Guesses:
//   * every north side and the east end; the hall's north window, the northeast
//     block's windows, the east wing's north pairs, the cross wing's arched pairs;
//   * the northwest wing's exact window places (mirrored), the upper west pairs
//     beyond the second, the last two south pairs of the east wing;
//   * the hall's south window's width (to 1 m), the main door, all plain doors'
//     looks and sizes, the panes behind the link's front, the step counts;
//   * gables on the hall's ends, the low roofs' pitch, the floor 1.1 m up, the
//     brackets' size and spacing, the rails, the plain blocks on the arch;
//   * the brick's color (by eye).
// Left out: the carving, the arches inside the porch, its angled corners, the
// street number, hedges, downpipes, and a small window in the southwest wing's
// south end that is half hidden by leaves. The ground is flat, though the site
// really rises 0.4 to 0.9 m toward the building. All doors are shut.
import { Builder, rectangle } from './kit.js';
import { wall, openingOutline } from './kit-walls.js';
import { boxSolid, ringSolid, railSolids, passage } from './kit-solids.js';

const BRICK = 'moultonBrick', STONE = 'castStone', TRIM = 'travertine', DARK = 'darkFrame';

// ---------- plan ----------
// Local meters: x toward the back (building east), z toward building south. Walls
// run with the outside on their right: west faces z rising, south faces x rising,
// east faces z falling, north faces x falling.
const PLACE = { x: 206, z: -225, angle: 0.1385 };
const AXIS = 0.15; // the original building is the same either side of this z
const mirror = (z) => 2 * AXIS - z;
const HALL = { x0: -0.91, x1: 9.89, z0: -14.21, z1: 14.54, eave: 8.2, ridge: 10.9, x: 4.49, slope: 0.5 };
const CROSS = { x0: 9.89, x1: 17.6, z0: -3.49, z1: 3.72, eave: 9.1, ridge: 10.9, z: 0.115 };
const LOW = { x0: -5.79, south: 12.95, north: -12.64, eave: 4.8, top: 5.9 };
const PORCH = { x0: -6.73, x1: HALL.x0, z0: -2.72, z1: 3.03, in0: -2.05, in1: 2.35, eave: 6.3, ridge: 7.7 };
const ARCH = { r: 2.2, spring: 4.1, crown: 6.3, ring: 0.45, proud: 0.06 };
const BLOCK = { south: 12.87, north: -12.58, deck: 4.5, top: 5.1 };
const LINK = { x0: 17.6, x1: 19.73, z0: -3.49, back: 1.9, z1: 3.72, low: 5.0, top: 7.2 };
const WING = { x0: 19.73, x1: 45, z0: -12.58, z1: 6.95, deck: 4.7, top: 5.7 };
const WING_LINE = [ // its walls that rise above everything beside them, from the link round to the link
  [WING.x0, LINK.back], [WING.x0, WING.z1], [WING.x1, WING.z1], [WING.x1, -8.53], [41.33, -8.53],
  [41.33, -7.53], [39.2, -7.53], [39.2, WING.z0], [WING.x0, WING.z0], [WING.x0, LINK.z0],
];
const SHAFT = { x0: 19.73, x1: 25.2, z: 1.6, top: 10.6 };

const crossSlope = (CROSS.ridge - CROSS.eave) / ((CROSS.z1 - CROSS.z0) / 2);
const lowSlope = (LOW.top - LOW.eave) / (HALL.x0 - LOW.x0);
const porchSlope = (PORCH.ridge - PORCH.eave) / ((PORCH.z1 - PORCH.z0) / 2);
const porchAt = (z) => PORCH.ridge - porchSlope * Math.abs(z - AXIS);

// ---------- heights shared by several parts ----------
const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under a door
const FLOOR = 1.1;
const TILE_EDGE = 0.18, TUCK = 0.08; // the roofs' thickness; walls end this far under the tiles, inside it
const VERGE = 0.3;

// ---------- steps, planter and ramp ----------
// Seven risers each; the slopes walked on touch every step's front edge
const RISERS = 7, RISE = FLOOR / RISERS;
const WEST = { head: -7.9, run: 0.32, cheek: 0.25 };
WEST.foot = WEST.head - RISERS * WEST.run; // -10.14
const SIDE = { x0: 17.6, x1: 19.3, head: 8.45, run: 0.35 }; // from the block's wall to the planter's, so no slot is left
SIDE.foot = SIDE.head + RISERS * SIDE.run; // 10.9
const WALK = { z0: WING.z1, z1: SIDE.head, level: 0.55, x: 25.0, x1: 26.9 }; // along the east wing: from the landing down to the ramp's head
const PLANTER = [[19.3, 8.45], [19.3, 15.9], [20.2, 16.3], [24.9, 8.45]], PLANTER_TOP = 1.2, GREEN = 1.5;
const RAMP = [[20.2, 16.3], [21.9, 15.9], [26.9, 8.45], [24.9, 8.45]], RAMP_FOOT = 16.3;
const rampAt = (z) => (WALK.level * (RAMP_FOOT - z)) / (RAMP_FOOT - WALK.z1);
const westAt = (x) => Math.max(0, Math.min(FLOOR, (FLOOR * (x - WEST.foot)) / (WEST.head - WEST.foot)));
const RAIL = 0.95;

// ---------- helpers ----------
const axisOf = ([from, to]) => (from[0] === to[0] ? 1 : 0);
const along = (run, on) => Math.abs(on - run[0][axisOf(run)]); // meters from a wall's left end
const outward = ([p, q]) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, 0, (q[0] - p[0]) / l]; };

// A wall's own axes: x along it from its left end, z out of it
const face = (b, [from, to]) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
const patch = (f, layer, s0, s1, y0, y1, t = 0) => f.quad(layer, [s0, y0, t], [s1, y0, t], [s1, y1, t], [s0, y1, t], [0, 0, 1]);

// A flat convex shape through any points [x, y, z], seen from the side n
function fan(b, layer, points, n) {
  for (let i = 1; i < points.length - 1; i++) b.tri(layer, points[0], points[i], points[i + 1], n);
}

// A wall with its openings (`on`: their middle, a local coordinate), each finished by its own `dress`
function clad(b, layer, run, y0, y1, openings = []) {
  const placed = openings.map((o) => ({ reveal: BRICK, ...o, at: along(run, o.on) }));
  wall(b, layer, ...run, y0, y1, placed);
  if (!placed.length) return;
  const f = face(b, run);
  for (const o of placed) o.dress?.(f, o);
}

// A line of points moved into the building by d (out of it when negative), corners mitred
function offset(points, d, closed = false) {
  const n = points.length;
  const inward = (i) => outward([points[(i + n) % n], points[(i + 1) % n]]).map((v) => -v);
  return points.map(([x, z], i) => {
    const after = inward(closed || i < n - 1 ? i : i - 1), before = closed || i > 0 ? inward(i - 1) : after;
    const k = d / (1 + before[0] * after[0] + before[2] * after[2]);
    return [x + (before[0] + after[0]) * k, z + (before[2] + after[2]) * k];
  });
}

// A band along a line of walls, `out` proud of them. deep: it also covers the
// wall's thickness, and its back goes down to `deck` (the roof behind a parapet).
function belt(b, layer, line, y0, y1, out, { deep = 0, deck = y0, closed = false } = {}) {
  const outer = offset(line, -out, closed), inner = offset(line, deep, closed), n = line.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, normal = outward([line[i], line[j]]);
    const strip = (p, low, q, high, dir) => b.quad(layer, [p[i][0], low, p[i][1]], [p[j][0], low, p[j][1]], [q[j][0], high, q[j][1]], [q[i][0], high, q[i][1]], dir);
    strip(outer, y0, outer, y1, normal);
    strip(outer, y1, inner, y1, [0, 1, 0]);
    strip(outer, y0, line, y0, [0, -1, 0]);
    if (deep) strip(inner, deck, inner, y1, normal.map((v) => -v));
  }
  if (closed) return;
  for (const [k, m] of [[0, 1], [n - 1, n - 2]]) {
    const dir = [line[k][0] - line[m][0], 0, line[k][1] - line[m][1]];
    const end = (p, q, low, high) => b.quad(layer, [p[0], low, p[1]], [q[0], low, q[1]], [q[0], high, q[1]], [p[0], high, p[1]], dir);
    end(outer[k], line[k], y0, y1);
    if (deep) end(line[k], inner[k], deck, y1);
  }
}

// One slope of a tile roof with its underside, eave board and ends. e0, e1: the
// eave's ends; r0, r1: the ridge's above them; out: the way it falls, [x, z].
function slab(b, [e0, e1, r1, r0], out, closed = [true, true]) {
  const k = out[0] ? 2 : 0, long = Math.hypot(e1[0] - r1[0], e1[1] - r1[1], e1[2] - r1[2]);
  const uv = (p, v) => [...p, p[k], v], under = ([x, y, z]) => [x, y - TILE_EDGE, z];
  b.quad('roof', uv(e0, -long), uv(e1, -long), uv(r1, 0), uv(r0, 0), [out[0], 1, out[1]]);
  b.quad(TRIM, under(e0), under(e1), under(r1), under(r0), [-out[0], -1, -out[1]]);
  b.quad(TRIM, under(e0), under(e1), e1, e0, [out[0], 0, out[1]]);
  [[e0, r0, e1], [e1, r1, e0]].forEach(([e, r, other], i) => {
    if (closed[i]) b.quad(TRIM, under(e), e, r, under(r), k === 2 ? [0, 0, e[2] - other[2]] : [e[0] - other[0], 0, 0]);
  });
}

// Small brick brackets under an eave. top: the tiles' height at the wall; slope: how they fall outward
function brackets(b, run, from, to, top, slope) {
  const f = face(b, run), w = 0.07, reach = 0.26, high = (t) => top - slope * t - TILE_EDGE + 0.03, low = high(0) - 0.27, tip = low + 0.09;
  const s0 = Math.min(along(run, from), along(run, to)), s1 = Math.max(along(run, from), along(run, to)), n = Math.round((s1 - s0) / 0.45);
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    for (const way of [-1, 1]) {
      const x = s + way * w;
      f.quad(BRICK, [x, low, 0], [x, tip, reach], [x, high(reach), reach], [x, high(0), 0], [way, 0, 0]);
    }
    f.quad(BRICK, [s - w, tip, reach], [s + w, tip, reach], [s + w, high(reach), reach], [s - w, high(reach), reach], [0, 0, 1]);
    f.quad(BRICK, [s - w, low, 0], [s + w, low, 0], [s + w, tip, reach], [s - w, tip, reach], [0, -1, 0.35]);
  }
}

// A thin square bar between two points [x, y, z] that are not one above the other
function bar(b, [x0, y0, z0], [x1, y1, z1], r = 0.022) {
  const length = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / length, nz = (x1 - x0) / length;
  const p = (end, side, up) => (end ? [x1 + nx * r * side, y1 + r * up, z1 + nz * r * side] : [x0 + nx * r * side, y0 + r * up, z0 + nz * r * side]);
  for (const s of [-1, 1]) {
    b.quad(DARK, p(0, s, -1), p(1, s, -1), p(1, s, 1), p(0, s, 1), [nx * s, 0, nz * s]);
    b.quad(DARK, p(0, -1, s), p(1, -1, s), p(1, 1, s), p(0, 1, s), [0, s, 0]);
  }
}
// A handrail through points [x, height of the floor, z], standing on something `foot` above that floor
function handrail(b, points, foot = 0) {
  for (let i = 1; i < points.length; i++) for (const up of [0.55, RAIL]) {
    const [p, q] = [points[i - 1], points[i]].map(([x, y, z]) => [x, y + up, z]);
    bar(b, p, q);
  }
  for (const [x, y, z] of points) b.box(DARK, x - 0.022, x + 0.022, y + foot - 0.03, y + RAIL + 0.02, z - 0.022, z + 0.022);
}

// ---------- windows and doors ----------
const opening = (on, w, y0, y1, more) => ({ on, w, y: y0, h: y1 - y0, depth: 0.22, fill: 'glass', ...more });

// A flat frame just inside an opening's edge, `t` out from the wall's face
function rim(f, o, t, e = 0.06, layer = TRIM) {
  const a = openingOutline(o), c = openingOutline({ ...o, y: o.y + e, w: o.w - 2 * e, h: o.h - 2 * e });
  a.forEach((p, i) => {
    const j = (i + 1) % a.length;
    f.quad(layer, [...p, t], [...a[j], t], [...c[j], t], [...c[i], t], [0, 0, 1]);
  });
}
// One paned light: its frame and thin bars
function panes(f, o, across = 2, up = 4) {
  const t = 0.04 - o.depth, half = 0.014, s0 = o.at - o.w / 2, top = o.y + o.h;
  rim(f, o, t + 0.01);
  for (let i = 1; i < across; i++) { const s = s0 + (o.w * i) / across; patch(f, TRIM, s - half, s + half, o.y + 0.05, top - 0.05, t); }
  for (let i = 1; i < up; i++) { const y = o.y + (o.h * i) / up; patch(f, TRIM, s0 + 0.05, s0 + o.w - 0.05, y - half, y + half, t + 0.004); }
}
const sill = (f, o) => f.box(STONE, o.at - o.w / 2 - 0.08, o.at + o.w / 2 + 0.08, o.y - 0.12, o.y, 0, 0.07, { skip: 'back', bottom: true });
const single = (on, w, y0, y1) => opening(on, w, y0, y1, { dress(f, o) { panes(f, o); sill(f, o); } });
const pair = (on, y0, y1) => [on - 0.45, on + 0.45].map((c) => single(c, 0.6, y0, y1));

// Two lights in one opening with a round stone column standing before the post between them
const twin = (on, w, y0, y1) => opening(on, w, y0, y1, {
  depth: 0.3,
  dress(f, o) {
    const post = 0.3, light = (o.w - post) / 2, top = o.y + o.h;
    patch(f, TRIM, o.at - post / 2, o.at + post / 2, o.y, top, 0.06 - o.depth);
    for (const way of [-1, 1]) panes(f, { ...o, at: o.at + (way * (post + light)) / 2, w: light });
    f.box(STONE, o.at - 0.13, o.at + 0.13, o.y, o.y + 0.1, -0.24, -0.01, { skip: 'back' });
    f.cylinder(STONE, o.at, -0.125, 0.095, o.y + 0.1, top - 0.22, { sides: 8, cap: false });
    f.box(STONE, o.at - 0.15, o.at + 0.15, top - 0.22, top, -0.24, -0.005, { skip: 'back top', bottom: true });
    sill(f, o);
  },
});

// A pair of small round-arched lights with a stone shaft on the brick between them
const arched = (on, y0, y1) => [-0.415, 0.415].map((d) => opening(on + d, 0.62, y0, y1, {
  arch: 'round',
  dress(f, o) {
    const t = 0.04 - o.depth, spring = o.y + o.h - o.w / 2;
    rim(f, o, t + 0.01, 0.05);
    patch(f, TRIM, o.at - 0.014, o.at + 0.014, o.y + 0.04, o.y + o.h - 0.04, t);
    patch(f, TRIM, o.at - o.w / 2 + 0.04, o.at + o.w / 2 - 0.04, spring - 0.014, spring + 0.014, t + 0.004);
  },
}));
function shafts(b, run, centers, y0, y1) {
  const f = face(b, run);
  for (const on of centers) {
    const s = along(run, on);
    f.box(STONE, s - 0.06, s + 0.06, y0, y1 - 0.45, 0, 0.04, { skip: 'back top', bottom: true });
    f.box(STONE, s - 0.095, s + 0.095, y1 - 0.45, y1 - 0.31, 0, 0.06, { skip: 'back', bottom: true });
  }
}

// The hall's tall end window: three lights between stone mullions over a sloped stone sill
const tall = (on) => opening(on, 4.6, 1.5, 4.7, {
  depth: 0.32, fill: 'glassLight',
  dress(f, o) {
    const top = o.y + o.h, m = 0.26, light = (o.w - 2 * m) / 3, s0 = o.at - o.w / 2 - 0.1, s1 = o.at + o.w / 2 + 0.1, foot = o.y - 0.45, lip = o.y - 0.3;
    for (const way of [-1, 0, 1]) panes(f, { ...o, at: o.at + way * (light + m), w: light }, 3, 5);
    for (const way of [-1, 1]) { const s = o.at + (way * (light + m)) / 2; f.box(STONE, s - m / 2, s + m / 2, o.y, top, -o.depth, -0.03, { skip: 'back top' }); }
    f.quad(STONE, [s0, lip, 0.22], [s1, lip, 0.22], [s1, o.y, 0], [s0, o.y, 0], [0, 1, 1]);
    f.quad(STONE, [s0, foot, 0.22], [s1, foot, 0.22], [s1, lip, 0.22], [s0, lip, 0.22], [0, 0, 1]);
    f.quad(STONE, [s0, foot, 0], [s1, foot, 0], [s1, foot, 0.22], [s0, foot, 0.22], [0, -1, 0]);
    for (const [s, way] of [[s0, -1], [s1, 1]]) f.quad(STONE, [s, foot, 0], [s, foot, 0.22], [s, lip, 0.22], [s, o.y, 0], [way, 0, 0]);
  },
});

// Plain doors standing on the ground (looks and sizes are guesses)
const plainDoor = (on, w) => opening(on, w, 0, 2.2, {
  depth: 0.14, fill: DARK, door: true,
  dress(f, o) {
    const t = 0.03 - o.depth, half = o.w / 2;
    for (const [s0, s1] of [[o.at - half, o.at - half + 0.07], [o.at + half - 0.07, o.at + half]]) patch(f, TRIM, s0, s1, 0, o.h, t);
    patch(f, TRIM, o.at - half + 0.07, o.at + half - 0.07, o.h - 0.07, o.h, t);
    if (o.w > 1.5) patch(f, 'black', o.at - 0.012, o.at + 0.012, 0, o.h - 0.07, t);
  },
});

// ---------- the old building ----------
const UPPER = [4.2, 6.5, 8.9, 11.2], LOW_WINDOWS = [4.7, 7.1, 9.6];
const both = (list) => [...list, ...list.map(mirror)];

function hall(b) {
  const { x0, x1, z0, z1, eave, ridge, x, slope } = HALL, top = eave - TUCK, join = 5.8; // join: just under the low roofs' upper edge
  // West: down to the ground beside the low wings, and above their roofs and the porch's vault
  const upper = [[x0, LOW.north], [x0, LOW.south]];
  clad(b, BRICK, [[x0, z0], [x0, LOW.north]], START, top);
  clad(b, BRICK, [[x0, LOW.south], [x0, z1]], START, top);
  clad(b, BRICK, upper, join, top, both(UPPER).flatMap((z) => arched(z, 6.4, 7.7)));
  shafts(b, upper, both(UPPER), 6.4, 7.7);
  // The two ends, up into their gables
  const south = [[x0, z1], [x1, z1]], north = [[x1, z0], [x0, z0]];
  clad(b, BRICK, south, START, top, [tall(x)]);
  clad(b, BRICK, north, START, top, [tall(x), plainDoor(0.65, 1.0)]);
  for (const [z, way] of [[z1, 1], [z0, -1]]) fan(b, BRICK, [[x0, top, z], [x1, top, z], [x, ridge - TUCK, z]], [0, 0, way]);
  // East: past the lower blocks, then above them
  clad(b, BRICK, [[x1, z1], [x1, BLOCK.south]], START, top);
  clad(b, BRICK, [[x1, BLOCK.north], [x1, z0]], START, top);
  clad(b, BRICK, [[x1, BLOCK.south], [x1, CROSS.z1]], BLOCK.deck - 0.1, top);
  clad(b, BRICK, [[x1, CROSS.z0], [x1, BLOCK.north]], BLOCK.deck - 0.1, top);

  const out = 0.5, y = eave - slope * out, a = z0 - VERGE, c = z1 + VERGE;
  slab(b, [[x0 - out, y, a], [x0 - out, y, c], [x, ridge, c], [x, ridge, a]], [-1, 0]);
  slab(b, [[x1 + out, y, a], [x1 + out, y, c], [x, ridge, c], [x, ridge, a]], [1, 0]);
  brackets(b, [[x0, z0], [x0, z1]], z0 + 0.2, z1 - 0.2, eave, slope);
  brackets(b, [[x1, z1], [x1, z0]], z1 - 0.2, CROSS.z1 + 0.6, eave, slope);
  brackets(b, [[x1, z1], [x1, z0]], CROSS.z0 - 0.6, z0 + 0.2, eave, slope);
}

function crossWing(b) {
  const { x0, x1, z0, z1, eave, ridge, z } = CROSS, top = eave - TUCK, mid = (x0 + x1) / 2;
  for (const [run, way] of [[[[x0, z1], [x1, z1]], 1], [[[x1, z0], [x0, z0]], -1]]) {
    const wallZ = run[0][1];
    clad(b, BRICK, run, BLOCK.deck - 0.1, top, arched(mid, 6.8, 8.1));
    shafts(b, run, [mid], 6.8, 8.1);
    fan(b, BRICK, [[8.1, top, wallZ], [x0, HALL.eave - 0.05, wallZ], [x0, top, wallZ]], [0, 0, way]); // on the hall's roof
    brackets(b, run, x0 + 0.8, x1 - 0.2, eave, crossSlope);
    // The roof, running back to where it meets the hall's
    const out = 0.4, y = eave - crossSlope * out, eaveZ = wallZ + way * out, c = x1 + VERGE, valley = HALL.x + (HALL.ridge - y) / HALL.slope;
    slab(b, [[valley, y, eaveZ], [c, y, eaveZ], [c, ridge, z], [HALL.x, ridge, z]], [0, way], [false, true]);
  }
  // East, over the link: the one tall arched light is in the photograph
  clad(b, BRICK, [[x1, z1], [x1, z0]], LINK.low - 0.1, top, [{ ...arched(2.8, 5.6, 7.6)[0], on: 2.8, w: 0.7 }]);
  fan(b, BRICK, [[x1, top, z1], [x1, top, z0], [x1, ridge - TUCK, z]], [1, 0, 0]);
}

// A low wing: way 1 = south of the porch, -1 = north
function lowWing(b, way) {
  const { x0 } = LOW, x1 = HALL.x0, top = LOW.eave - TUCK, end = way > 0 ? LOW.south : LOW.north, inner = way > 0 ? PORCH.z1 : PORCH.z0;
  const west = way > 0 ? [[x0, inner], [x0, end]] : [[x0, end], [x0, inner]];
  clad(b, BRICK, west, START, top, LOW_WINDOWS.map((z) => twin(way > 0 ? z : mirror(z), 1.4, 1.9, 3.85)));
  clad(b, BRICK, way > 0 ? [[x0, end], [x1, end]] : [[x1, end], [x0, end]], START, top);
  fan(b, BRICK, [[x0, top, end], [x1, top, end], [x1, LOW.top - TUCK, end]], [0, 0, way]);
  belt(b, TRIM, west, 4.4, 4.66, 0.05); // the eave board
  const out = 0.35, y = LOW.eave - lowSlope * out, far = end + way * VERGE;
  slab(b, [[x0 - out, y, inner], [x0 - out, y, far], [x1, LOW.top, far], [x1, LOW.top, inner]], [-1, 0], [false, true]);
}

function nameBoard(b) {
  const x = LOW.x0, z0 = 4.6, z1 = 8.6;
  b.box(TRIM, x - 0.05, x, 0.85, 1.65, z0, z1, { skip: 'right', bottom: true });
  const line = (text, half, y0, y1) => b.sign(text, [x - 0.02, (z0 + z1) / 2 - half], [x - 0.02, (z0 + z1) / 2 + half], y0, y1, '#0E0C0B');
  line('Amy King Dundon-Berchtold', 1.9, 1.38, 1.62);
  line('University Club', 1.9, 1.13, 1.37);
  line('at King Stoops Hall', 1.5, 0.92, 1.11);
}

function porch(b) {
  const { x0, x1, z0, z1, in0, in1 } = PORCH, { r, spring, ring, proud } = ARCH, W = [-1, 0, 0], steps = 12;
  const roof = (z) => porchAt(z) - TUCK;
  // Brick beside the arch, above the piers' caps
  for (const [a, c] of [[z0, in0], [in1, z1]]) b.quad(BRICK, [x0, spring, a], [x0, spring, c], [x0, roof(c), c], [x0, roof(a), a], W);
  const at = (i, radius) => { const a = (i / steps) * Math.PI; return [AXIS + Math.cos(a) * radius, spring + Math.sin(a) * radius]; };
  for (let i = 0; i < steps; i++) {
    const m = ((i + 0.5) / steps) * Math.PI, up = [0, Math.sin(m), Math.cos(m)], down = up.map((v) => -v);
    const [[za, ya], [zc, yc]] = [at(i, r), at(i + 1, r)], [[oa, pa], [oc, pc]] = [at(i, r + ring), at(i + 1, r + ring)];
    b.quad(BRICK, [x0, ya, za], [x0, yc, zc], [x0, roof(zc), zc], [x0, roof(za), za], W);
    const x = x0 - proud;
    b.quad(STONE, [x, ya, za], [x, yc, zc], [x, pc, oc], [x, pa, oa], W); // the stone ring: front, back edge, underside
    b.quad(STONE, [x, pa, oa], [x, pc, oc], [x0, pc, oc], [x0, pa, oa], up);
    b.quad(STONE, [x, ya, za], [x, yc, zc], [x0, yc, zc], [x0, ya, za], down);
    b.quad('offWhite', [x0, ya, za], [x0, yc, zc], [x1, yc, zc], [x1, ya, za], down); // the vault
  }
  for (const deg of [30, 60, 90, 120, 150]) { // plain blocks where the ring has carved shields
    const a = (deg * Math.PI) / 180, p = (radius, side) => [x0 - proud - 0.015, spring + Math.sin(a) * radius + Math.cos(a) * side, AXIS + Math.cos(a) * radius - Math.sin(a) * side];
    b.quad('limestone', p(r + 0.1, -0.12), p(r + 0.1, 0.12), p(r + 0.36, 0.12), p(r + 0.36, -0.12), W);
  }
  // Stone piers with a molded cap
  for (const [a, c] of [[z0, in0], [in1, z1]]) {
    b.box(STONE, x0, LOW.x0, START, 3.8, a, c, { skip: 'right top' });
    b.box(STONE, x0 - 0.05, LOW.x0, 3.8, 3.92, a - 0.05, c + 0.05, { skip: 'top', bottom: true });
    b.box(STONE, x0 - 0.09, LOW.x0, 3.92, spring, a - 0.09, c + 0.09, { bottom: true });
  }
  // The side walls above the low roofs, and inside
  clad(b, BRICK, [[x0, z1], [x1, z1]], spring, PORCH.eave - TUCK);
  clad(b, BRICK, [[x1, z0], [x0, z0]], spring, PORCH.eave - TUCK);
  clad(b, BRICK, [[x1, in1], [LOW.x0, in1]], FLOOR - 0.02, spring);
  clad(b, BRICK, [[LOW.x0, in0], [x1, in0]], FLOOR - 0.02, spring);
  // The back wall with its door (USC entrance 976), in a round-arched brick recess
  clad(b, BRICK, [[x1, in0], [x1, in1]], FLOOR - 0.02, 5.8, [opening(AXIS, 2.1, FLOOR, 4.85, {
    arch: 'round', depth: 0.3, fill: BRICK,
    dress(f, o) {
      const s = o.at, y = o.y, t = -o.depth;
      patch(f, 'door', s - 0.9, s + 0.9, y, y + 2.6, t + 0.03);
      patch(f, DARK, s - 0.015, s + 0.015, y, y + 2.6, t + 0.045);
      for (const h of [0.18, 1.0, 2.35]) for (const way of [-1, 1]) patch(f, DARK, s + way * 0.45 - 0.33, s + way * 0.45 + 0.33, y + h, y + h + 0.03, t + 0.045);
      patch(f, STONE, s - 1.05, s + 1.05, y + 2.6, y + 2.74, t + 0.045);
    },
  })]);
  b.flat(STONE, rectangle(x0, x1, in0, in1), FLOOR);

  const out = 0.35, front = x0 - VERGE;
  for (const [z, way, run] of [[z1, 1, [[x0, z1], [x1, z1]]], [z0, -1, [[x1, z0], [x0, z0]]]]) {
    const eaveZ = z + way * out, y = porchAt(eaveZ);
    slab(b, [[front, y, eaveZ], [x1, y, eaveZ], [x1, PORCH.ridge, AXIS], [front, PORCH.ridge, AXIS]], [0, way], [true, false]);
    brackets(b, run, x0 + 0.2, x1 - 0.5, PORCH.eave, porchSlope);
  }
}

// ---------- behind it: two flat blocks, the glass link, the east wing ----------
const BLOCK_LINES = [
  [[HALL.x1, BLOCK.south], [CROSS.x1, BLOCK.south], [CROSS.x1, CROSS.z1]],
  [[CROSS.x1, CROSS.z0], [CROSS.x1, BLOCK.north], [HALL.x1, BLOCK.north]],
];
function blocks(b) {
  const low = [12.0, 15.5].map((x) => twin(x, 1.4, 1.6, 3.15)), top = BLOCK.top - 0.1, [south, north] = BLOCK_LINES;
  clad(b, BRICK, south.slice(0, 2), START, top, low);
  clad(b, BRICK, south.slice(1), START, top, [twin(10.5, 1.3, 1.6, 3.15), single(7.1, 0.8, 1.6, 3.15)]);
  clad(b, BRICK, north.slice(0, 2), START, top);
  clad(b, BRICK, north.slice(1), START, top, low);
  for (const line of BLOCK_LINES) belt(b, BRICK, line, top, BLOCK.top, 0.06, { deep: 0.3, deck: BLOCK.deck });
  b.flat('gravel', rectangle(HALL.x1, CROSS.x1, CROSS.z1, BLOCK.south), BLOCK.deck);
  b.flat('gravel', rectangle(HALL.x1, CROSS.x1, BLOCK.north, CROSS.z0), BLOCK.deck);
}

function link(b) {
  const { x0, x1, z0, back, z1, low, top } = LINK;
  const pane = (on, w, y0, y1, more) => opening(on, w, y0, y1, { depth: 0.08, fill: 'glassLight', reveal: DARK, ...more });
  const grid = (cols, rows) => cols.flatMap(([on, w]) => rows.map(([y0, y1]) => pane(on, w, y0, y1)));
  // The front bay with the side door (USC entrance 977)
  const door = pane(18.75, 1.0, FLOOR, FLOOR + 2.3, {
    dress(f, o) {
      rim(f, o, -0.05, 0.09, DARK);
      patch(f, DARK, o.at - 0.41, o.at + 0.41, o.y + 0.95, o.y + 1.05, -0.05);
      patch(f, 'steel', o.at - 0.36, o.at - 0.33, o.y + 0.75, o.y + 1.35, -0.03);
    },
  });
  const sides = [[17.94, 0.46], [19.48, 0.3]], panels = [[18.13, 0.9], [19.2, 0.9]];
  clad(b, DARK, [[x0, z1], [x1, z1]], FLOOR - 0.02, low, [door, ...grid(sides, [[1.22, 3.4]]), ...grid([...sides, [18.75, 1.0]], [[3.5, 4.88]])]);
  b.flat('gravel', rectangle(x0, x1, back, z1), low);
  // The taller part set back behind it, and its north side on the narrow gap
  clad(b, DARK, [[x0, back], [x1, back]], low - 0.02, top, grid(panels, [[5.1, 6.0], [6.1, 7.05]]));
  clad(b, DARK, [[x1, z0], [x0, z0]], START, top, grid(panels, [[0.15, 1.0], [1.2, 3.3], [3.45, 5.0], [5.15, 7.05]]));
  // Above the east wing's roof, either side of the brick shaft
  clad(b, DARK, [[x1, back], [x1, SHAFT.z]], WING.deck - 0.1, top);
  clad(b, DARK, [[x1, -SHAFT.z], [x1, z0]], WING.deck - 0.1, top, grid([[-2.55, 1.6]], [[5.75, 7.05]]));
  b.flat('gravel', rectangle(x0, x1, z0, back), top);
}

function eastWing(b) {
  const W = WING, L = WING_LINE, top = W.top - 0.1, y0 = 1.5, y1 = 3.4;
  clad(b, BRICK, [[W.x0, LINK.z1], L[1]], START, top);
  clad(b, BRICK, [L[0], [W.x0, LINK.z1]], LINK.low - 0.1, top); // over the link's front bay
  clad(b, BRICK, [L[1], L[2]], START, top, [...[21.4, 24.95, 28.5, 32.05, 35.6].flatMap((x) => pair(x, y0, y1)), plainDoor(40.63, 1.8)]);
  clad(b, BRICK, [L[2], L[3]], START, top, [plainDoor(2.98, 1.8)]);
  clad(b, BRICK, [L[3], L[4]], START, top);
  clad(b, BRICK, [L[4], L[5]], START, top);
  clad(b, BRICK, [L[5], L[6]], START, top, [plainDoor(40.27, 1.0)]);
  clad(b, BRICK, [L[6], L[7]], START, top);
  clad(b, BRICK, [L[7], L[8]], START, top, [...[21.4, 28.5, 32.05, 35.6].flatMap((x) => pair(x, y0, y1)), plainDoor(25.24, 1.8)]);
  clad(b, BRICK, [L[8], L[9]], START, top);
  belt(b, TRIM, [[W.x0, LINK.z1], ...L.slice(1)], 4.95, 5.05, 0.03);
  belt(b, BRICK, L, top, W.top, 0.05, { deep: 0.3, deck: W.deck });
  b.flat('gravel', [[W.x0, W.z1], ...L.slice(2, 9)], W.deck);

  // The brick shaft on its roof; its west side shows only above the link
  const s = SHAFT, corners = [[s.x0, s.z], [s.x1, s.z], [s.x1, -s.z], [s.x0, -s.z]];
  for (let i = 0; i < 3; i++) clad(b, BRICK, [corners[i], corners[i + 1]], W.deck - 0.1, s.top);
  clad(b, BRICK, [corners[3], corners[0]], LINK.top - 0.1, s.top);
  b.flat('gravel', corners, s.top);
}

// ---------- steps, planter and ramp ----------
const CHEEKS = [[PORCH.in0 - WEST.cheek, PORCH.in0], [PORCH.in1, PORCH.in1 + WEST.cheek]];
const RAMP_RAIL = offset([RAMP[1], RAMP[2], [WALK.x1, WALK.z0]], 0.06); // the ramp's open edge, then the walk's open end

function westSteps(b) {
  const { head, foot, run } = WEST, { in0, in1, x0 } = PORCH, up = 0.15;
  b.box(STONE, head, x0, START, FLOOR, in0, in1, { skip: 'right front back' });
  for (let i = 1; i < RISERS; i++) b.box(STONE, head - i * run, head - (i - 1) * run, START, FLOOR - i * RISE, in0, in1, { skip: 'right front back' });
  for (const [a, c] of CHEEKS) {
    const side = (z) => [[foot, START, z], [x0, START, z], [x0, FLOOR + up, z], [head, FLOOR + up, z], [foot, up, z]];
    fan(b, STONE, side(a), [0, 0, -1]);
    fan(b, STONE, side(c), [0, 0, 1]);
    b.quad(STONE, [foot, START, a], [foot, START, c], [foot, up, c], [foot, up, a], [-1, 0, 0]);
    b.quad(STONE, [foot, up, a], [foot, up, c], [head, FLOOR + up, c], [head, FLOOR + up, a], [-0.5, 1, 0]);
    b.quad(STONE, [head, FLOOR + up, a], [head, FLOOR + up, c], [x0, FLOOR + up, c], [x0, FLOOR + up, a], [0, 1, 0]);
    // Handrails on the cheeks, ending short of the piers
    handrail(b, [-10.0, -9.3, -8.6, head, -6.95].map((x) => [x, westAt(x), (a + c) / 2]), up);
  }
}

function sideSteps(b) {
  const { x0, x1, head, run } = SIDE;
  b.box(STONE, x0, WING.x0, START, FLOOR, LINK.z1, head, { skip: 'back left right' });
  for (let i = 1; i < RISERS; i++) b.box(STONE, x0, x1, START, FLOOR - i * RISE, head + (i - 1) * run, head + i * run, { skip: 'back left right' });

  // The walk along the east wing, and the ramp up to it
  const W = WALK, end = W.level;
  b.quad('paving', [WING.x0, FLOOR, W.z0], [W.x, end, W.z0], [W.x, end, W.z1], [WING.x0, FLOOR, W.z1], [0, 1, 0]);
  b.quad('paving', [W.x, end, W.z0], [W.x1, end, W.z0], [W.x1, end, W.z1], [W.x, end, W.z1], [0, 1, 0]);
  b.quad(STONE, [W.x1, START, W.z0], [W.x1, START, W.z1], [W.x1, end, W.z1], [W.x1, end, W.z0], [1, 0, 0]);
  fan(b, 'paving', RAMP.map(([x, z]) => [x, rampAt(z), z]), [0, 1, 0]);
  for (const run of [[RAMP[0], RAMP[1]], [RAMP[1], RAMP[2]]]) {
    const [p, q] = run;
    b.quad(STONE, [p[0], START, p[1]], [q[0], START, q[1]], [q[0], rampAt(q[1]), q[1]], [p[0], rampAt(p[1]), p[1]], outward(run));
  }
  const [r0, r1, r2] = RAMP_RAIL, on = (k) => { const z = r0[1] + (r1[1] - r0[1]) * k; return [r0[0] + (r1[0] - r0[0]) * k, rampAt(z), z]; };
  handrail(b, [...[0, 0.25, 0.5, 0.75].map(on), [r1[0], end, r1[1]], [r2[0], end, r2[1] + 0.05]]);

  // The planter between the steps and the ramp
  PLANTER.forEach((p, i) => clad(b, STONE, [p, PLANTER[(i + 1) % 4]], START, PLANTER_TOP - 0.12));
  belt(b, STONE, PLANTER, PLANTER_TOP - 0.12, PLANTER_TOP, 0.03, { deep: 0.25, closed: true });
  b.prism('hedge', offset(PLANTER, 0.24, true), PLANTER_TOP - 0.15, GREEN);
}

// ---------- walking ----------
// Closed blocks at the outer face of the walls, side by side on the ground. The
// porch is open as far as its shut door, and so are the gap north of the link and
// the notch in the east wing's corner.
const WING_RING = [[WING.x0, WING.z1], ...WING_LINE.slice(2, 9)];
const OUTLINE = [ // the whole plan, the porch included
  [LOW.x0, LOW.north], [HALL.x0, LOW.north], [HALL.x0, HALL.z0], [HALL.x1, HALL.z0], [HALL.x1, BLOCK.north], [CROSS.x1, BLOCK.north], [CROSS.x1, LINK.z0],
  [WING.x0, LINK.z0], ...WING_LINE.slice(1, 9).reverse(), [WING.x0, LINK.z1], [CROSS.x1, LINK.z1], [CROSS.x1, BLOCK.south], [HALL.x1, BLOCK.south],
  [HALL.x1, HALL.z1], [HALL.x0, HALL.z1], [HALL.x0, LOW.south], [LOW.x0, LOW.south], [LOW.x0, PORCH.z1], [PORCH.x0, PORCH.z1], [PORCH.x0, PORCH.z0], [LOW.x0, PORCH.z0],
];

function collision(b) {
  const all = -Infinity, H = HALL, C = CROSS, P = PORCH, K = LINK, S = SHAFT;
  const box = (x0, x1, z0, z1, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const third = (low, high, i) => low + ((high - low) * i) / 3;
  const cheekSteps = [WEST.foot, -9.4, -8.65, WEST.head, P.x0];
  const [r0, r1, r2] = RAMP_RAIL, on = (k) => [r0[0] + (r1[0] - r0[0]) * k, r0[1] + (r1[1] - r0[1]) * k];
  return [
    box(H.x0, H.x1, H.z0, H.z1, all, H.eave),
    ...[0, 1, 2].map((i) => box(third(H.x0, H.x, i), third(H.x1, H.x, i), H.z0, H.z1, third(H.eave, H.ridge, i), third(H.eave, H.ridge, i + 1))),
    box(C.x0, C.x1, C.z0, C.z1, all, C.eave),
    ...[0, 1, 2].map((i) => box(C.x0, C.x1, third(C.z0, C.z, i), third(C.z1, C.z, i), third(C.eave, C.ridge, i), third(C.eave, C.ridge, i + 1))),
    // The low wings, up to the porch's inner sides
    ...[[P.in1, LOW.south], [LOW.north, P.in0]].flatMap(([z0, z1]) => [
      box(LOW.x0, H.x0, z0, z1, all, LOW.eave),
      box((LOW.x0 + H.x0) / 2, H.x0, z0, z1, LOW.eave, (LOW.eave + LOW.top) / 2),
    ]),
    // The porch: its piers, the walls over the low roofs, and everything above the vault's crown
    ...[[P.z0, P.in0], [P.in1, P.z1]].flatMap(([z0, z1]) => [box(P.x0, LOW.x0, z0, z1, all, P.eave), box(LOW.x0, P.x1, z0, z1, LOW.eave, P.eave)]),
    box(P.x0, P.x1, P.z0, P.z1, P.eave, 7.0),
    box(P.x0, P.x1, (P.z0 + AXIS) / 2, (P.z1 + AXIS) / 2, 7.0, P.ridge),
    box(H.x1, C.x1, C.z1, BLOCK.south, all, BLOCK.top),
    box(H.x1, C.x1, BLOCK.north, C.z0, all, BLOCK.top),
    box(K.x0, K.x1, K.z0, K.z1, all, K.low),
    box(K.x0, K.x1, K.z0, K.back, K.low, K.top),
    ringSolid(b, WING_RING, all, WING.top),
    box(S.x0, S.x1, -S.z, S.z, WING.top, S.top),
    // The west steps' cheeks with their handrails, rising with them; the planter; the ramp's rail
    ...CHEEKS.flatMap(([z0, z1]) => cheekSteps.slice(1).map((x, i) => box(cheekSteps[i], x, z0, z1, all, westAt(x) + RAIL))),
    ringSolid(b, PLANTER, all, GREEN),
    ...[0, 1, 2].flatMap((i) => railSolids(b, [on(i / 3), on((i + 1) / 3)], all, rampAt(on((i + 1) / 3)[1]) + RAIL, 0.06)),
    ...railSolids(b, [r1, r2], all, WALK.level + RAIL, 0.06),
  ];
}

function passages(b) {
  const go = (name, from, to, y = 0, kind = 'open') => passage(b, `University Club, ${name}`, from, to, y, kind);
  const x = (SIDE.x0 + SIDE.x1) / 2, gap = (LINK.x0 + LINK.x1) / 2;
  return [
    // Up steps and slopes: each is given at the middle of its rise, within a step of both its ends
    go('west steps, lower half', [-10.9, AXIS], [-9.0, AXIS], FLOOR / 4),
    go('west steps, upper half, and porch', [-9.0, AXIS], [-2.2, AXIS], (FLOOR * 3) / 4),
    go('main door', [-2.2, AXIS], [0.4, AXIS], FLOOR, 'blocked'),
    go('side steps, lower half', [x, 11.7], [x, 9.65], FLOOR / 4),
    go('side steps, upper half', [x, 9.65], [x, 5.2], (FLOOR * 3) / 4),
    go('side door', [18.75, 5.2], [18.75, 2.6], FLOOR, 'blocked'),
    go('ramp', [20.6, 16.8], [25.9, 7.7], WALK.level / 2),
    go('walk along the east wing', [25.9, 7.7], [18.7, 7.7], (WALK.level + FLOOR) / 2),
    go('gap north of the link', [gap, -13.4], [gap, -4.2]),
    go('gap, the link\'s north side', [gap, -4.2], [gap, -2.2], 0, 'blocked'),
    go('south utility door', [40.63, 8.3], [40.63, 5.8], 0, 'blocked'),
    go('north notch', [40.27, -10.2], [40.27, -8.1]),
    go('north notch door', [40.27, -8.1], [40.27, -6.4], 0, 'blocked'),
  ];
}

export function buildUniversityClub({ layers, index }) {
  const b = new Builder(layers, PLACE, index);
  hall(b);
  crossWing(b);
  lowWing(b, 1);
  lowWing(b, -1);
  nameBoard(b);
  porch(b);
  blocks(b);
  link(b);
  eastWing(b);
  westSteps(b);
  sideSteps(b);

  const P = PORCH, H = HALL, K = LINK, W = WALK;
  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = (x0, x1, z0, z1) => scene(rectangle(x0, x1, z0, z1));
  const ramp = (from, to, y0, y1) => ({ from: b.toScene(...from), to: b.toScene(...to), y0, y1 });
  // Under the vault: its middle, and lower toward the sides
  const vault = [[P.in0, AXIS - 1.4, ARCH.spring], [AXIS - 1.4, AXIS + 1.4, ARCH.spring + 1.69], [AXIS + 1.4, P.in1, ARCH.spring]];
  return {
    height: H.ridge,
    collision: collision(b),
    walk: [
      { ring: box(WEST.head, P.x1, P.in0, P.in1), y: FLOOR }, // landing and porch floor
      { ring: box(WEST.foot, WEST.head + 0.05, P.in0, P.in1), ramp: ramp([WEST.foot, AXIS], [WEST.head, AXIS], 0, FLOOR) },
      { ring: box(SIDE.x0, WING.x0, K.z1, SIDE.head), y: FLOOR }, // landing at the side door
      { ring: box(SIDE.x0, SIDE.x1, SIDE.head - 0.05, SIDE.foot), ramp: ramp([SIDE.x0, SIDE.foot], [SIDE.x0, SIDE.head], 0, FLOOR) },
      { ring: box(WING.x0 - 0.05, W.x + 0.05, W.z0, W.z1), ramp: ramp([W.x, W.z0], [WING.x0, W.z0], W.level, FLOOR) },
      { ring: box(W.x, W.x1, W.z0, W.z1), y: W.level },
      { ring: scene([RAMP[0], RAMP[1], RAMP[2], [W.x1, W.z1 - 0.05], [RAMP[3][0], W.z1 - 0.05], RAMP[3]]), ramp: ramp([RAMP[0][0], RAMP_FOOT], [RAMP[0][0], W.z1], 0, W.level) },
    ],
    ceilings: vault.map(([z0, z1, height]) => ({ ring: box(P.x0, P.x1, z0, z1), height })),
    roofs: [
      { height: 0.1, ring: scene(OUTLINE) }, // the whole footprint first, so no surveyed tree stands inside it, however short
      { height: LOW.eave, ring: box(LOW.x0, H.x0, P.z1, LOW.south) }, { height: LOW.eave, ring: box(LOW.x0, H.x0, LOW.north, P.z0) },
      { height: BLOCK.top, ring: box(H.x1, CROSS.x1, CROSS.z1, BLOCK.south) }, { height: BLOCK.top, ring: box(H.x1, CROSS.x1, BLOCK.north, CROSS.z0) },
      { height: H.eave, ring: box(H.x0, H.x1, H.z0, H.z1) }, { height: H.ridge, ring: box(H.x - 2, H.x + 2, H.z0, H.z1) },
      { height: CROSS.eave, ring: box(CROSS.x0, CROSS.x1, CROSS.z0, CROSS.z1) },
      { height: K.top, ring: box(K.x0, K.x1, K.z0, K.z1) }, { height: WING.top, ring: scene(WING_RING) },
      { height: SHAFT.top, ring: box(SHAFT.x0, SHAFT.x1, -SHAFT.z, SHAFT.z) },
      { height: ARCH.spring, ring: box(P.x0, P.x1, P.in0, P.in1) },
    ],
    paved: [ // no grass or trees through these
      box(WEST.foot, P.x1, CHEEKS[0][0], CHEEKS[1][1]), box(SIDE.x0, SIDE.x1, K.z1, SIDE.foot), box(SIDE.x1, W.x1, W.z0, W.z1), scene(RAMP), scene(PLANTER),
    ],
    passages: passages(b),
    minimap: [scene(OUTLINE)],
  };
}
