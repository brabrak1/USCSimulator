// Pertusati University Bookstore (USC code BKS): a brick second floor standing
// out over a glazed ground floor on pale piers, a taller brick block standing out
// over that, two concrete towers, a raised terrace with broad steps, and an open
// loading dock under the south end. Built from USC's footprint and entrance
// points, LiDAR roof heights and street photographs (see LANDMARKS.md).
// Measured: the ground floor, the piers, both north doors, the main roof (20.9 m),
// the west tower's top (24.2 m).
// Read from photographs, about 1 m in plan and 0.5 m in height: both overhangs,
// the terrace (1.8 m), the steps, the sloping wall, the side stair, the
// balustrade, the bands and arches, the lettering, the dock's 4.06 m clearance.
// Guesses:
//   * the east tower as tall as the west one (LiDAR: 20.9 m);
//   * the west side south of the west tower and the east side south of the east
//     tower, both plain brick; the roof, flat and bare;
//   * the terrace south of its balustrade, and the rail across its south end;
//   * the break from brick to glass on the second floor's east side (x -36), and
//     the ground floor's glazing carried on to the east tower;
//   * the glazed corner's length on the west side, all glazing bars, the canopy's
//     size, the handrails' places, all colors (by eye).
// Adjusted so that the building closes: south of the towers the lower brick is as
// wide as the upper block (3-from-S.jpg shows one straight edge) and runs on to the
// east tower; the terrace's south rail stands 0.3 m further south, against the tower.
// The ground is flat and all doors are shut. Left out: the planters and bench, the
// dock's clearance sign, the doors at USC's other entrance points, and whatever is
// behind the sloping wall.
import { Builder, rectangle, spread } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'marksBrick', CONCRETE = 'paleGranite', PALE = 'offWhite', SOFFIT = 'white', JOINT = 'granite';
const GLASS = 'glassLight', DOOR_GLASS = 'glass', BAR = 'darkFrame', METAL = 'steel', FLAT = 'gravel', DOCK_WALL = 'darkStone';

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const LEVEL = 1.8; // the terrace
const ON_TERRACE = LEVEL - 0.02;
const SECOND = 5.8, UPPER = 10.8, ROOF = 20.9, TOWER_TOP = 24.2;
const DOCK = 4.06; // the clearance sign's 13 feet 4 inches
const RAIL = 1.0; // rails and balustrades above what they stand on

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const S = -63.6; // the whole south side
const GROUND = { x0: -54.2, x1: -30.4, z0: -107.6, z1: -84.8 };
const SOUTHWEST = { x0: S, x1: -54.2, z0: -109.75, z1: -100.6 }; // the ground-floor block beside the dock
const FLOOR2 = { x0: -54.2, x1: -25.1, z0: -108.9, z1: -84.2 };
const BLOCK = { x0: S, x1: -23.0, z0: -109.9, z1: -83.2 };
const WEST = { x0: -54.2, x1: -46.6, z0: -110.6, z1: -107.6 }; // the towers
const EAST = { x0: -52.2, x1: -42.9, z0: -84.8, z1: -78.9 };
const CANOPY = { x0: S, x1: EAST.x0, z0: BLOCK.z1, z1: -78.0, top: 4.9 };
const PIERS = { x: -26.3, z: [-107.5, -100.2, -92.9, -85.6], half: 0.3 };
const DOORS = [-103.45, -96.2]; // USC's entrance points 951 and 952
const GLASS_CORNER = -33.4; // glass north of this on the west side
const GLASS_BREAK = -36; // second floor, east side: glass south of this

// The lower brick over the dock, from DOCK to UPPER
const SOUTH_RING = [[S, BLOCK.z0], [SOUTHWEST.x1, BLOCK.z0], [SOUTHWEST.x1, GROUND.z1], [EAST.x0, GROUND.z1], [EAST.x0, BLOCK.z1], [S, BLOCK.z1]];
// The upper block without the towers, and with them
const ROOF_RING = [
  [BLOCK.x1, BLOCK.z0], [WEST.x1, BLOCK.z0], [WEST.x1, WEST.z1], [WEST.x0, WEST.z1], [WEST.x0, BLOCK.z0], [S, BLOCK.z0],
  [S, BLOCK.z1], [EAST.x0, BLOCK.z1], [EAST.x0, EAST.z0], [EAST.x1, EAST.z0], [EAST.x1, BLOCK.z1], [BLOCK.x1, BLOCK.z1],
];
const OUTLINE = [
  [BLOCK.x1, BLOCK.z0], [WEST.x1, BLOCK.z0], [WEST.x1, WEST.z0], [WEST.x0, WEST.z0], [WEST.x0, BLOCK.z0], [S, BLOCK.z0],
  [S, BLOCK.z1], [EAST.x0, BLOCK.z1], [EAST.x0, EAST.z1], [EAST.x1, EAST.z1], [EAST.x1, BLOCK.z1], [BLOCK.x1, BLOCK.z1],
];

// Undersides that can be walked beneath: [x0, x1, z0, z1, height]
const COVERS = [
  [GROUND.x1, FLOOR2.x1, FLOOR2.z0, FLOOR2.z1, SECOND], // over the terrace
  [WEST.x1, GROUND.x1, FLOOR2.z0, GROUND.z0, SECOND],
  [EAST.x1, GROUND.x1, GROUND.z1, FLOOR2.z1, SECOND],
  [FLOOR2.x1, BLOCK.x1, BLOCK.z0, BLOCK.z1, UPPER], // where only the upper block overhangs
  [WEST.x1, FLOOR2.x1, BLOCK.z0, FLOOR2.z0, UPPER],
  [EAST.x1, FLOOR2.x1, FLOOR2.z1, BLOCK.z1, UPPER],
  [S, GROUND.x0, SOUTHWEST.z1, BLOCK.z1, DOCK], // the dock
  [GROUND.x0, EAST.x0, GROUND.z1, BLOCK.z1, DOCK],
  [S, SOUTHWEST.x1, BLOCK.z0, SOUTHWEST.z0, DOCK],
];

// ---------- the terrace ----------
// The Tutor Center's west walls as tutor.js draws them lie at z -71.70 to -71.76
// north of x -35.84 and at z -74.66 to -74.70 south of it. The terrace runs about
// 5 cm into them, so that no slit shows.
const TUTOR = { step: -35.9, north: -71.65, south: -74.6 };
const EDGE_N = -25.8, EDGE_W = -109.7, CHAMFER = 1.5; // its edges on the steps
const SIDE_WALL = { x0: -34.8, x1: -34.5, high: LEVEL + RAIL, low: 1.0 }; // the sloping wall
const SOUTH_RAIL = { x0: -43.2, x1: EAST.x1 };
const NORTH_RAIL = { x0: -26.1, x1: EDGE_N };
const LANDING = { x0: EDGE_N, x1: -23.6, z0: -86.5, z1: -82.3 };
const STAIR = { x0: EDGE_N, x1: -24.0, foot: -78.3, run: 0.4, risers: 10 }; // down toward the east
const TERRACE = [
  [GROUND.x1, GROUND.z0], [SIDE_WALL.x1, GROUND.z0], [SIDE_WALL.x1, EDGE_W], [EDGE_N - CHAMFER, EDGE_W], [EDGE_N, EDGE_W + CHAMFER],
  [EDGE_N, TUTOR.north], [TUTOR.step, TUTOR.north], [TUTOR.step, TUTOR.south], [SOUTH_RAIL.x0, TUTOR.south],
  [SOUTH_RAIL.x0, EAST.z1], [EAST.x1, EAST.z1], [EAST.x1, GROUND.z1], [GROUND.x1, GROUND.z1],
];

// The broad steps go down outward from the terrace's edge, round its cut corner:
// four risers, a landing, six risers, each 0.18 m. Distances are out from the edge.
const RISE = 0.18, TREAD = 0.3;
const RISERS = [0, 0.3, 0.6, 0.9, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9];
const FLIGHTS = { mid0: 1.2, mid1: 2.4, foot: 4.2, mid: 1.08 }; // where the slopes that are walked on meet
const line = (d) => [
  [EDGE_N + d, LANDING.z0],
  [EDGE_N + d, EDGE_W + CHAMFER - d * (Math.SQRT2 - 1)],
  [EDGE_N - CHAMFER + d * (Math.SQRT2 - 1), EDGE_W - d],
  [SIDE_WALL.x1, EDGE_W - d],
];
const LINE_OUT = [[1, 0, 0], [1, 0, -1], [0, 0, -1]]; // which way each stretch of the line looks
const between = (d0, d1, i) => { const p = line(d0), q = line(d1); return [p[i], p[i + 1], q[i + 1], q[i]]; };
// Height of the slope walked on
const stepLevel = (d) => {
  const { mid0, mid1, foot, mid } = FLIGHTS;
  if (d <= 0) return LEVEL;
  if (d < mid0) return LEVEL - ((LEVEL - mid) * d) / mid0;
  return d <= mid1 ? mid : Math.max(0, (mid * (foot - d)) / (foot - mid1));
};
const stairLevel = (z) => Math.max(0, Math.min(LEVEL, (LEVEL * (STAIR.foot - z)) / (STAIR.foot - LANDING.z1)));

// The low wall closing the steps' east end, beyond the landing; its top slopes down
const CHEEK = { x0: LANDING.x1, x1: EDGE_N + FLIGHTS.foot, z0: LANDING.z0, z1: LANDING.z0 + 0.3, high: LEVEL, low: 0.6 };

// ---------- upright faces ----------
// A face looks n, s, e or w. c is its plane; s runs along it (z on the n and s
// faces, x on the e and w ones); d is a depth into the building.
const POINT = {
  n: (c, s, y, d) => [c - d, y, s], s: (c, s, y, d) => [c + d, y, s],
  e: (c, s, y, d) => [s, y, c - d], w: (c, s, y, d) => [s, y, c + d],
};
const OUT = { n: [1, 0, 0], s: [-1, 0, 0], e: [0, 0, 1], w: [0, 0, -1] };

function panel(b, layer, side, c, s0, s1, y0, y1, d = 0) {
  const p = POINT[side];
  b.quad(layer, p(c, s0, y0, d), p(c, s1, y0, d), p(c, s1, y1, d), p(c, s0, y1, d), OUT[side]);
}

// Bricks standing on end: the pattern turned a quarter. It is moved along by 300 m
// because the facade shader paints anything below 0 on its upright axis as stone.
function upright(b, side, c, s0, s1, y0, y1) {
  const p = (s, y) => [...POINT[side](c, s, y, 0), y - y0, s + 300];
  b.quad(BRICK, p(s0, y0), p(s1, y0), p(s1, y1), p(s0, y1), OUT[side]);
}

const COURSE = 0.6; // the upright bricks at the foot of each brick volume
function brickwork(b, side, c, s0, s1, y0, y1) {
  upright(b, side, c, s0, s1, y0, y0 + COURSE);
  panel(b, BRICK, side, c, s0, s1, y0 + COURSE, y1);
}

// ---------- the upper block's pale trim ----------
const BAND = [15.6, 15.85];
const ARCHES = { rows: [16.7, 19.3], w: 0.55, h: 0.8, pitch: 0.92, proud: 0.02, parts: 6 }; // rows: their middles

function trim(b, side, c, s0, s1) {
  const { rows, w, h, pitch, proud, parts } = ARCHES, r = w / 2;
  panel(b, PALE, side, c, s0, s1, ...BAND, -proud);
  const p = (s, y) => POINT[side](c, s, y, -proud);
  for (const middle of rows) {
    const foot = middle - h / 2, spring = foot + h - r;
    for (const s of spread(Math.round((s1 - s0) / pitch), s0, s1)) {
      panel(b, PALE, side, c, s - r, s + r, foot, spring, -proud);
      const rim = (i) => { const a = (i / parts) * Math.PI; return p(s + Math.cos(a) * r, spring + Math.sin(a) * r); };
      for (let i = 0; i < parts; i++) b.tri(PALE, p(s, spring), rim(i), rim(i + 1), OUT[side]);
    }
  }
}

// ---------- glazing ----------
const HALF_BAR = 0.04, BAR_PROUD = 0.02;
const DOOR = { half: 0.95, frame: 0.08 };

// Glass between s0 and s1 with dark bars. doors: the middles of pairs of glass
// doors, as high as the first level bar
function glazing(b, side, c, s0, s1, y0, y1, { pitch, levels, doors = [] }) {
  panel(b, GLASS, side, c, s0, s1, y0, y1);
  const bar = (lo, hi, ya, yb, proud = BAR_PROUD) => panel(b, BAR, side, c, lo, hi, ya, yb, -proud);
  const n = Math.round((s1 - s0) / pitch), head = levels[0];
  for (let i = 0; i <= n; i++) {
    const s = Math.max(s0 + HALF_BAR, Math.min(s1 - HALF_BAR, s0 + ((s1 - s0) * i) / n));
    const inDoor = doors.some((mid) => Math.abs(s - mid) < DOOR.half + HALF_BAR);
    bar(s - HALF_BAR, s + HALF_BAR, inDoor ? head : y0, y1);
  }
  for (const y of [y0 + HALF_BAR, ...levels, y1 - HALF_BAR]) bar(s0, s1, y - HALF_BAR, y + HALF_BAR, BAR_PROUD + 0.005);
  for (const mid of doors) {
    const { half, frame } = DOOR;
    panel(b, DOOR_GLASS, side, c, mid - half, mid + half, y0, head, -0.03);
    for (const [lo, hi] of [[mid - half, mid - half + frame], [mid - frame, mid + frame], [mid + half - frame, mid + half]]) bar(lo, hi, y0, head, 0.045);
    for (const [ya, yb] of [[y0, y0 + 0.2], [head - frame, head]]) bar(mid - half, mid + half, ya, yb, 0.04);
    for (const s of [mid - 0.16, mid + 0.16]) panel(b, METAL, side, c, s - 0.02, s + 0.02, LEVEL + 0.8, LEVEL + 1.4, -0.055);
  }
}

// ---------- solid shapes ----------
// An upright shape [[s, y], ...] (convex) between t0 and t1, closed all round.
// axis 'z': s is x and the shape is drawn out along z; axis 'x': s is z.
function extrude(b, layer, axis, shape, t0, t1) {
  const at = axis === 'z' ? ([s, y], t) => [s, y, t] : ([s, y], t) => [t, y, s];
  const next = (i) => shape[(i + 1) % shape.length];
  const turn = Math.sign(shape.reduce((sum, p, i) => sum + p[0] * next(i)[1] - next(i)[0] * p[1], 0));
  for (const [t, way] of [[t0, -1], [t1, 1]]) {
    for (let i = 1; i < shape.length - 1; i++) b.tri(layer, at(shape[0], t), at(shape[i], t), at(shape[i + 1], t), axis === 'z' ? [0, 0, way] : [way, 0, 0]);
  }
  shape.forEach((p, i) => {
    const q = next(i), across = (q[1] - p[1]) * turn, up = (p[0] - q[0]) * turn;
    b.quad(layer, at(p, t0), at(q, t0), at(q, t1), at(p, t1), axis === 'z' ? [across, up, 0] : [0, up, across]);
  });
}

// A sloping or level bar from [s, y] to [s, y] (its underside), and an upright post
const ROD = 0.05;
const rod = (b, axis, [sa, ya], [sb, yb], t, size = ROD) => extrude(b, METAL, axis, [[sa, ya], [sb, yb], [sb, yb + size], [sa, ya + size]], t - size / 2, t + size / 2);
const post = (b, axis, s, y0, y1, t, size = ROD) => extrude(b, METAL, axis, [[s - size / 2, y0], [s + size / 2, y0], [s + size / 2, y1], [s - size / 2, y1]], t - size / 2, t + size / 2);

// ---------- the building ----------
function towerFace(b, side, c, rects) {
  for (const [s0, s1, y0, y1] of rects) {
    panel(b, CONCRETE, side, c, s0, s1, y0, y1);
    for (let y = 2.5; y < TOWER_TOP; y += 2.5) if (y > y0 + 0.1 && y < y1 - 0.1) panel(b, JOINT, side, c, s0, s1, y - 0.015, y + 0.015, -0.01); // panel joints
  }
}

// Only the parts of the towers that stand clear of the brick volumes
function towers(b) {
  towerFace(b, 'w', WEST.z0, [[WEST.x0, WEST.x1, START, TOWER_TOP]]);
  towerFace(b, 'n', WEST.x1, [
    [WEST.z0, BLOCK.z0, START, TOWER_TOP], [BLOCK.z0, FLOOR2.z0, START, UPPER], [FLOOR2.z0, WEST.z1, START, SECOND], [BLOCK.z0, WEST.z1, ROOF, TOWER_TOP],
  ]);
  towerFace(b, 's', WEST.x0, [[WEST.z0, BLOCK.z0, START, TOWER_TOP], [BLOCK.z0, SOUTHWEST.z0, START, DOCK], [BLOCK.z0, WEST.z1, ROOF, TOWER_TOP]]);
  towerFace(b, 'e', WEST.z1, [[WEST.x0, WEST.x1, ROOF, TOWER_TOP]]);

  towerFace(b, 'e', EAST.z1, [[EAST.x0, EAST.x1, START, TOWER_TOP]]);
  towerFace(b, 'n', EAST.x1, [
    [BLOCK.z1, EAST.z1, ON_TERRACE, TOWER_TOP], [FLOOR2.z1, BLOCK.z1, ON_TERRACE, UPPER], [EAST.z0, FLOOR2.z1, ON_TERRACE, SECOND], [EAST.z0, BLOCK.z1, ROOF, TOWER_TOP],
  ]);
  towerFace(b, 's', EAST.x0, [[BLOCK.z1, EAST.z1, START, TOWER_TOP], [EAST.z0, BLOCK.z1, START, DOCK], [EAST.z0, BLOCK.z1, ROOF, TOWER_TOP]]);
  towerFace(b, 'w', EAST.z0, [[EAST.x0, EAST.x1, ROOF, TOWER_TOP]]);
  for (const t of [WEST, EAST]) b.flat(CONCRETE, plan(t), TOWER_TOP);
}

function groundFloor(b) {
  const bars = { pitch: 1.45, levels: [LEVEL + 2.5] };
  glazing(b, 'n', GROUND.x1, GROUND.z0, GROUND.z1, ON_TERRACE, SECOND, { ...bars, doors: DOORS });
  glazing(b, 'w', GROUND.z0, GLASS_CORNER, GROUND.x1, ON_TERRACE, SECOND, bars);
  glazing(b, 'e', GROUND.z1, EAST.x1, GROUND.x1, ON_TERRACE, SECOND, bars);
  const middle = (SIDE_WALL.x0 + SIDE_WALL.x1) / 2; // the brick goes down to the terrace on one side of the sloping wall, to the ground on the other
  panel(b, BRICK, 'w', GROUND.z0, middle, GLASS_CORNER, ON_TERRACE, SECOND);
  panel(b, BRICK, 'w', GROUND.z0, WEST.x1, middle, START, SECOND);
  for (const z of PIERS.z) b.box(PALE, PIERS.x - PIERS.half, PIERS.x + PIERS.half, ON_TERRACE, SECOND, z - PIERS.half, z + PIERS.half, { skip: 'top' });
  // Beside and behind the dock
  panel(b, BRICK, 'w', SOUTHWEST.z0, SOUTHWEST.x0, SOUTHWEST.x1, START, DOCK);
  panel(b, BRICK, 's', S, SOUTHWEST.z0, SOUTHWEST.z1, START, DOCK);
  panel(b, DOCK_WALL, 'e', SOUTHWEST.z1, SOUTHWEST.x0, SOUTHWEST.x1, START, DOCK);
  panel(b, DOCK_WALL, 's', GROUND.x0, SOUTHWEST.z1, GROUND.z1, START, DOCK);
  panel(b, DOCK_WALL, 'e', GROUND.z1, GROUND.x0, EAST.x0, START, DOCK);
}

const SPANDREL = 6.8; // the pale wall under the second floor's glass

function secondFloor(b) {
  brickwork(b, 'n', FLOOR2.x1, FLOOR2.z0, FLOOR2.z1, SECOND, UPPER);
  brickwork(b, 'w', FLOOR2.z0, WEST.x1, FLOOR2.x1, SECOND, UPPER);
  brickwork(b, 'e', FLOOR2.z1, GLASS_BREAK, FLOOR2.x1, SECOND, UPPER);
  panel(b, PALE, 'e', FLOOR2.z1, EAST.x1, GLASS_BREAK, SECOND, SPANDREL);
  glazing(b, 'e', FLOOR2.z1, EAST.x1, GLASS_BREAK, SPANDREL, UPPER, { pitch: 1.7, levels: [8.9] });
  // Capitals fill half of a sign's height, so these come out about 0.25 m tall
  b.sign('PERTUSATI UNIVERSITY BOOKSTORE', [FLOOR2.x1, -94.4], [FLOOR2.x1, -101.4], 7.25, 7.75, '#0E0C0B', false, 'sans');
}

function upperBlock(b) {
  brickwork(b, 'n', BLOCK.x1, BLOCK.z0, BLOCK.z1, UPPER, ROOF);
  brickwork(b, 'w', BLOCK.z0, WEST.x1, BLOCK.x1, UPPER, ROOF);
  brickwork(b, 'e', BLOCK.z1, EAST.x1, BLOCK.x1, UPPER, ROOF);
  trim(b, 'n', BLOCK.x1, BLOCK.z0, BLOCK.z1);
  trim(b, 'w', BLOCK.z0, WEST.x1, BLOCK.x1);
  trim(b, 'e', BLOCK.z1, EAST.x1, BLOCK.x1);
  // South of the towers: plain brick from the dock's underside to the roof
  brickwork(b, 'w', BLOCK.z0, S, WEST.x0, DOCK, ROOF);
  brickwork(b, 'e', BLOCK.z1, S, EAST.x0, DOCK, ROOF);
  southWall(b);
  b.flat(FLAT, ROOF_RING, ROOF);
}

const GROOVE = { y0: 8.0, y1: 8.5, deep: 0.15 }; // the pale recessed band
function southWall(b) {
  const { y0, y1, deep } = GROOVE, lo = BLOCK.z0 + 0.15, hi = BLOCK.z1 - 0.15;
  brickwork(b, 's', S, BLOCK.z0, BLOCK.z1, DOCK, y0);
  brickwork(b, 's', S, BLOCK.z0, BLOCK.z1, y1, ROOF);
  panel(b, BRICK, 's', S, BLOCK.z0, lo, y0, y1);
  panel(b, BRICK, 's', S, hi, BLOCK.z1, y0, y1);
  panel(b, PALE, 's', S, lo, hi, y0, y1, deep);
  for (const [y, up] of [[y0, 1], [y1, -1]]) b.flat(PALE, rectangle(S, S + deep, lo, hi), y, up);
  panel(b, PALE, 'e', lo, S, S + deep, y0, y1);
  panel(b, PALE, 'w', hi, S, S + deep, y0, y1);
}

// ---------- the terrace and its steps ----------
function broadSteps(b) {
  const up = (d, y) => line(d).map(([x, z]) => [x, y, z]);
  const tread = (layer, d0, d1, y) => LINE_OUT.forEach((_, i) => b.quad(layer, ...between(d0, d1, i).map(([x, z]) => [x, y, z]), [0, 1, 0]));
  RISERS.forEach((d, k) => {
    const last = k === RISERS.length - 1, top = LEVEL - RISE * k, foot = last ? START : top - RISE;
    const low = up(d, foot), high = up(d, top);
    LINE_OUT.forEach((out, i) => b.quad(CONCRETE, low[i], low[i + 1], high[i + 1], high[i], out));
    if (last) return;
    const next = RISERS[k + 1];
    if (next - d > TREAD + 0.01) { // the landing: red paving with a concrete edge
      tread('redStone', d, next - TREAD, foot);
      tread(CONCRETE, next - TREAD, next, foot);
    } else tread(CONCRETE, d, next, foot);
  });
  extrude(b, CONCRETE, 'z', [[CHEEK.x0, START], [CHEEK.x1, START], [CHEEK.x1, CHEEK.low], [CHEEK.x0, CHEEK.high]], CHEEK.z0, CHEEK.z1);
  const { x0, x1, high, low } = SIDE_WALL, end = EDGE_W - FLIGHTS.foot;
  extrude(b, CONCRETE, 'x', [[end, START], [GROUND.z0, START], [GROUND.z0, high], [EDGE_W, high], [end, low]], x0, x1);
  // Steel handrails, drawn only, clear of the piers
  for (const z of [PIERS.z[1], PIERS.z[2]]) handrail(b, 'z', (d) => EDGE_N + d, z - 0.8);
  handrail(b, 'x', (d) => EDGE_W - d, SIDE_WALL.x1 + 0.25);
}

function handrail(b, axis, along, t) {
  const top = (d) => stepLevel(d) + 0.9, stops = [-0.3, 0, FLIGHTS.mid0, FLIGHTS.mid1, FLIGHTS.foot, FLIGHTS.foot + 0.3];
  for (let i = 1; i < stops.length; i++) rod(b, axis, [along(stops[i - 1]), top(stops[i - 1])], [along(stops[i]), top(stops[i])], t);
  // Each post starts a riser's height under the slope, inside the step it stands on
  for (const d of [-0.25, FLIGHTS.mid0, FLIGHTS.mid1, FLIGHTS.foot]) post(b, axis, along(d), Math.max(START, stepLevel(d) - RISE), top(d), t);
}

// Concrete balustrade along z on the terrace's edge, with its retaining wall down to the ground
function balustrade(b, { x0, x1 }, z0, z1) {
  const curb = LEVEL + 0.15, cap = LEVEL + RAIL - 0.2;
  b.box(CONCRETE, x0, x1, START, curb, z0, z1);
  for (const z of spread(Math.round((z1 - z0) / 0.8), z0, z1)) b.box(CONCRETE, x0 + 0.04, x1 - 0.04, curb, cap, z - 0.225, z + 0.225, { skip: 'top' });
  b.box(CONCRETE, x0 - 0.05, x1 + 0.05, cap, LEVEL + RAIL, z0, z1, { bottom: true });
}

// Metal rail with thin uprights over a floor of the given height
function metalRail(b, axis, s0, s1, t, floor) {
  for (const lift of [0.12, RAIL - ROD]) rod(b, axis, [s0, floor(s0) + lift], [s1, floor(s1) + lift], t);
  for (const s of spread(Math.max(1, Math.round((s1 - s0) / 0.16)), s0, s1)) post(b, axis, s, floor(s) + 0.12, floor(s) + RAIL - ROD, t, 0.025);
}

const LANDING_RAIL = { x0: LANDING.x1 - 0.2, x1: LANDING.x1 };
const STAIR_RAIL = { x0: STAIR.x1 - 0.1, x1: STAIR.x1, end: STAIR.foot - 0.2 };
const RETURN = { z0: LANDING.z1 - 0.15, z1: LANDING.z1 }; // from the landing's rail across to the stair's

function terrace(b) {
  b.flat(CONCRETE, TERRACE, LEVEL);
  b.box(CONCRETE, LANDING.x0, LANDING.x1, START, LEVEL, LANDING.z0, LANDING.z1, { skip: 'left' });
  for (let k = 1; k < STAIR.risers; k++) {
    b.box(CONCRETE, STAIR.x0, STAIR.x1, START, LEVEL - RISE * k, LANDING.z1 + STAIR.run * (k - 1), LANDING.z1 + STAIR.run * k, { skip: 'back left' });
  }
  balustrade(b, NORTH_RAIL, LANDING.z1, TUTOR.north);
  balustrade(b, SOUTH_RAIL, EAST.z1, TUTOR.south);
  const railX = (LANDING_RAIL.x0 + LANDING_RAIL.x1) / 2, stairX = (STAIR_RAIL.x0 + STAIR_RAIL.x1) / 2, returnZ = (RETURN.z0 + RETURN.z1) / 2;
  metalRail(b, 'x', LANDING.z0 + 0.2, returnZ, railX, () => LEVEL);
  metalRail(b, 'z', stairX, railX, returnZ, () => LEVEL);
  metalRail(b, 'x', LANDING.z1, STAIR_RAIL.end, stairX, stairLevel);
  b.box(CONCRETE, LANDING_RAIL.x0, LANDING_RAIL.x1, LEVEL, LEVEL + RAIL + 0.05, LANDING.z0, LANDING.z0 + 0.2); // the post by the steps
}

// ---------- walking ----------
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);

function solids(b) {
  const box = ({ x0, x1, z0, z1 }, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const slices = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n, (i + 1) / n));
  const mix = (p, q, t) => p + (q - p) * t;
  const end = EDGE_W - FLIGHTS.foot;
  return [
    box(GROUND, -Infinity, SECOND), box(SOUTHWEST, -Infinity, DOCK),
    box(WEST, -Infinity, TOWER_TOP), box(EAST, -Infinity, TOWER_TOP),
    ...PIERS.z.map((z) => boxSolid(b, PIERS.x - PIERS.half, PIERS.x + PIERS.half, z - PIERS.half, z + PIERS.half, -Infinity, SECOND)),
    // Overhead, each from its own underside
    box(FLOOR2, SECOND, UPPER), ringSolid(b, SOUTH_RING, DOCK, UPPER), box(BLOCK, UPPER, ROOF), box(CANOPY, DOCK, CANOPY.top),
    // Rails and balustrades, solid down to the ground: they hold back the terrace too
    box({ ...NORTH_RAIL, z0: LANDING.z1, z1: TUTOR.north }, -Infinity, LEVEL + RAIL),
    box({ ...SOUTH_RAIL, z0: EAST.z1, z1: TUTOR.south }, -Infinity, LEVEL + RAIL),
    box({ ...LANDING_RAIL, z0: LANDING.z0, z1: LANDING.z1 }, -Infinity, LEVEL + RAIL),
    box({ x0: STAIR_RAIL.x0, x1: LANDING_RAIL.x0, ...RETURN }, -Infinity, LEVEL + RAIL),
    // What slopes, in slices, each as high as it gets there
    ...slices(8, (t0, t1) => {
      const z0 = mix(LANDING.z1, STAIR_RAIL.end, t0);
      return box({ x0: STAIR_RAIL.x0, x1: STAIR_RAIL.x1, z0, z1: mix(LANDING.z1, STAIR_RAIL.end, t1) }, -Infinity, stairLevel(z0) + RAIL);
    }),
    ...slices(5, (t0, t1) => box({ x0: mix(CHEEK.x0, CHEEK.x1, t0), x1: mix(CHEEK.x0, CHEEK.x1, t1), z0: CHEEK.z0, z1: CHEEK.z1 }, -Infinity, mix(CHEEK.high, CHEEK.low, t0))),
    box({ x0: SIDE_WALL.x0, x1: SIDE_WALL.x1, z0: EDGE_W, z1: GROUND.z0 }, -Infinity, SIDE_WALL.high),
    ...slices(8, (t0, t1) => box({ x0: SIDE_WALL.x0, x1: SIDE_WALL.x1, z0: mix(EDGE_W, end, t1), z1: mix(EDGE_W, end, t0) }, -Infinity, mix(SIDE_WALL.high, SIDE_WALL.low, t0))),
  ];
}

const LAP = 0.05; // neighboring surfaces overlap a little, so no seam lets a foot through

function surfaces(b) {
  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const { mid0, mid1, foot, mid } = FLIGHTS;
  const middle = ([p, q]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  // One straight stretch of the steps between two distances from the edge, as a slope
  const flight = (d0, d1, ring0, y0, y1) => LINE_OUT.map((out, i) => {
    const l = Math.hypot(out[0], out[2]), p = line(d0), [mx, mz] = middle([p[i], p[i + 1]]), run = d1 - d0;
    return {
      ring: scene(between(ring0, d1, i)),
      ramp: { from: b.toScene(mx + (out[0] / l) * run, mz + (out[2] / l) * run), to: b.toScene(mx, mz), y0: y1, y1: y0 },
    };
  });
  const stairX = (STAIR.x0 + STAIR.x1) / 2;
  return [
    { ring: scene(TERRACE), y: LEVEL },
    { ring: scene(rectangle(LANDING.x0 - LAP, LANDING.x1, LANDING.z0, LANDING.z1)), y: LEVEL },
    { ring: scene(rectangle(STAIR.x0, STAIR.x1, LANDING.z1 - LAP, STAIR.foot)), ramp: { from: b.toScene(stairX, STAIR.foot), to: b.toScene(stairX, LANDING.z1), y0: 0, y1: LEVEL } },
    ...flight(0, mid0, -LAP, LEVEL, mid),
    ...LINE_OUT.map((_, i) => ({ ring: scene(between(mid0 - LAP, mid1 + LAP, i)), y: mid })),
    ...flight(mid1, foot, mid1, mid, 0),
  ];
}

function passages(b) {
  const go = (name, from, to, y = 0, kind = 'open') => passage(b, `Bookstore, ${name}`, from, to, y, kind);
  // Up a slope in pieces, each given at its middle height, within a step of both ends
  const climb = (name, points) => points.slice(1).map(([p, y], i) => go(`${name}, part ${i + 1}`, points[i][0], p, (points[i][1] + y) / 2));
  const front = (z) => [4.7, 3.3, 1.8, -1.0].map((d) => [[EDGE_N + d, z], stepLevel(d)]);
  const side = [4.7, 3.3, 1.8, -0.8].map((d) => [[-31, EDGE_W - d], stepLevel(d)]);
  const stairX = (STAIR.x0 + STAIR_RAIL.x0) / 2, stair = [-77.8, -79.6, -80.9, -83.4].map((z) => [[stairX, z], stairLevel(z)]);
  return [
    ...DOORS.flatMap((z, i) => climb(`broad steps to the ${i ? 'east' : 'west'} door`, front(z))),
    ...climb('broad steps, west side', side),
    ...climb('side stair', stair),
    go('from the side stair onto the terrace', [stairX, -83.8], [-29, -83.8], LEVEL),
    go('along the terrace behind the piers', [-28.5, -108.4], [-28.5, -83.8], LEVEL),
    go('terrace beside the Tutor Center', [-28, -78], [-42.1, -78], LEVEL),
    go('the back of the terrace', [-42.1, -84], [-42.1, -75.4], LEVEL),
    go('dock, from the south', [-66, -92], [-55.1, -92]),
    go('dock, from the east', [-58, -76.5], [-58, -99.7]),
    go('beside the dock and the east tower', [-53.2, -77], [-53.2, -84]),
    go('walk to Annenberg Hall', [-20, -116.5], [-56, -116.5]),
    go('behind the sloping wall', [-40, -113], [-40, -108.4]),
    ...DOORS.map((z, i) => go(`${i ? 'east' : 'west'} door`, [-29.4, z], [-31.4, z], LEVEL, 'blocked')),
    go('sloping wall', [-33.3, -111.5], [-36, -111.5], stepLevel(1.8), 'blocked'),
    go('dock back wall', [-55.4, -92], [-53, -92], 0, 'blocked'),
    // Rails are walked into from the terrace, the second point
    go('terrace balustrade', [-24.6, -76.6], [-27, -76.6], LEVEL, 'rail'),
    go('terrace south rail', [-44.3, -76.8], [-41.9, -76.8], LEVEL, 'rail'),
  ];
}

export function buildBookstore({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  groundFloor(b);
  secondFloor(b);
  upperBlock(b);
  towers(b);
  for (const [x0, x1, z0, z1, y] of COVERS) b.flat(SOFFIT, rectangle(x0, x1, z0, z1), y, -1);
  b.box(CONCRETE, CANOPY.x0, CANOPY.x1, DOCK, CANOPY.top, CANOPY.z0, CANOPY.z1, { skip: 'back', bottom: true });
  terrace(b);
  broadSteps(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const covers = [...COVERS, [CANOPY.x0, CANOPY.x1, CANOPY.z0, CANOPY.z1, DOCK]].map(([x0, x1, z0, z1, height]) => ({ height, ring: scene(rectangle(x0, x1, z0, z1)) }));
  const towerRings = [WEST, EAST].map((r) => scene(plan(r)));
  return {
    height: ROOF,
    collision: solids(b),
    walk: surfaces(b),
    ceilings: covers,
    // First the solid ground plan, so no surveyed tree stands inside; then the real roofs; then the undersides
    roofs: [
      ...[scene(plan(GROUND)), scene(plan(SOUTHWEST)), ...towerRings].map((ring) => ({ height: 0.1, ring })),
      { height: ROOF, ring: scene(plan(BLOCK)) },
      ...towerRings.map((ring) => ({ height: TOWER_TOP, ring })),
      ...covers,
    ],
    // No grass or trees on the terrace, the steps, the side stair, the sloping wall or the dock
    paved: [
      TERRACE,
      [...line(FLIGHTS.foot), ...line(0).reverse()],
      plan(LANDING), plan(CHEEK),
      rectangle(STAIR.x0, STAIR.x1, LANDING.z1, STAIR.foot),
      rectangle(SIDE_WALL.x0, SIDE_WALL.x1, EDGE_W - FLIGHTS.foot, GROUND.z0),
      rectangle(S, GROUND.x0, SOUTHWEST.z1, CANOPY.z1), rectangle(GROUND.x0, EAST.x0, GROUND.z1, CANOPY.z1),
    ].map(scene),
    passages: passages(b),
    minimap: [scene(OUTLINE)],
  };
}
