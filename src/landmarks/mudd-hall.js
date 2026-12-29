// Seeley Wintersmith Mudd Memorial Hall of Philosophy (USC code MHP): a tall
// hall with a striped brick-and-stone base, a clock tower, lower tiled wings,
// and a courtyard open to the sky with covered walks on three sides. Built
// from USC's footprint and entrance points, LiDAR roof heights and street
// photographs (see LANDMARKS.md).
// The plan is good to about 0.1 m, the tower's heights to about 0.5 m.
// Guesses:
//   * the cloister: the arches' number, size and spacing, the walks' ceiling
//     (5.0 m) and its color. Only the wall lines, the gaps and the 8.0 m top
//     are measured;
//   * the apse's height (7.6 m, the top of the stripes) and its low roof;
//   * the flat roof on the block beside the tower;
//   * the tower's square plan, its eight-sided roof, the clocks and belfry on
//     the south and west faces, belfry openings drawn as dark recesses, the
//     corbels' number, the finial's color, the time on the clocks;
//   * the hall's north windows west to east repeat the one bay seen clearly;
//   * the north door's height, all courtyard doors' sizes, the windows on the
//     west side of the west wing, most window bars, the small eaves;
//   * how the stripes start: the top course ends at 7.6 m and the rest follow.
// Walls no photograph shows and the spec says nothing about are left blank.
// Left out: the metal fire stair on the west end. The interior is closed.
import { Builder, circle, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, wallSolids, openingPassages, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'muddBrick', STONE = 'limestone', TILE = 'villageTile';
// Walls start 2 cm down: wall() leaves a strip that high under an opening
const GROUND = -0.02;

// The masses, in campus-grid meters: x toward campus north, z toward campus
// east. eave and ridge: LiDAR roof planes at the walls and at the ridge.
const HALL = { x0: -233.95, x1: -222.15, z0: -29.35, z1: 6.1, eave: 13.65, ridge: 16.85, along: 'z' };
const APSE = { x: -228.1, z: 6.1, r: 3.3, top: 7.6, peak: 8.3, sides: 12 };
const BLOCK = { x0: -238.8, x1: -233.95, z0: -29.35, z1: -19.95, top: 13.2 };
// Measured to x -238.8; drawn 10 cm further, into the tower, to close a 5 cm slit beside it
const WEST_WING = { x0: -259.95, x1: -238.7, z0: -27.5, z1: -14.65, eave: 10.5, ridge: 14.0, along: 'x' };
const WEST_END = { x0: -277.7, x1: -259.95, z0: -27.6, z1: -18.85, eave: 10.0, ridge: 12.3, along: 'x' };
const SOUTH_WING = { x0: -267.95, x1: -259.95, z0: -18.85, z1: 3.7, eave: 6.8, ridge: 8.9, along: 'z' };

// ---------- the tower ----------
const TOWER = { x0: -238.75, x1: -232.75, z0: -19.95, z1: -13.95, size: 6 };
const CORBELS = { y0: 27.3, y1: 27.8, count: 8, w: 0.35, out: 0.1 };
const STRING = { y0: 27.8, y1: 28.6, out: 0.1 };
const BELFRY = { y0: 28.6, y1: 32.2, s0: 1.05, s1: 4.95, inner: 0.25, block: 0.25, courses: 10, proud: 0.03, at: [1.9, 3.0, 4.1] };
const BELFRY_OPENING = { y: 28.6, w: 0.78, h: 3.0, arch: 'round', depth: 0.5, fill: 'shadow', reveal: STONE };
const CORNICE = { y0: 32.9, y1: 33.6, out: 0.1 };
const PARAPET_TOP = 34.3;
const CORNER = { size: 0.9, top: 35.0 };
const SPIRE = { r: 2.5, top: 40.7, sides: 8 };
const FINIAL_TOP = 42.4;
const CLOCK = { y: 23.4, r: 1.0, out: 0.06 };

// ---------- the cloister ----------
const CEILING = 5.0; // a guess, above the 3.2 m arches
const WALK_TOP = 8.0; // LiDAR
const ARCH = { y: 0, w: 2.2, h: 3.2, arch: 'round', fill: null, reveal: BRICK };
const EAST_ARCHES = [-255, -252, -249, -246, -243, -240];
// The last one stands 20 cm further south here, clear of the north wall, which begins at x -238.95
const INNER_ARCHES = [...EAST_ARCHES.slice(0, 5), -240.2];
const COURT = { x0: -257.0, x1: -238.95, z0: -14.65, z1: -0.4 }; // open to the sky
// Each wall's two faces, left to right as seen from its own side; `back` is
// the courtyard's side, or the walk's side of the outer wall. on: the arches' centers.
const CLOISTER = [
  { name: 'outer east', front: [[-257.7, 3.9], [-237.7, 3.9]], back: [[-237.7, 3.2], [-257.7, 3.2]], thick: 0.7, on: EAST_ARCHES },
  { name: 'inner east', front: [[-257.65, 0.25], [-238.3, 0.25]], back: [[COURT.x1, COURT.z1], [COURT.x0, COURT.z1]], thick: 0.65, on: INNER_ARCHES },
  { name: 'north, west part', front: [[-238.3, -9.0], [-238.3, -13.95]], back: [[COURT.x1, -13.95], [COURT.x1, -9.0]], thick: 0.65, on: [-11.3] },
  { name: 'north, east part', front: [[-238.3, 0.25], [-238.3, -5.98]], back: [[COURT.x1, -5.98], [COURT.x1, COURT.z1]], thick: 0.65, on: [-2.9] },
  { name: 'south, west part', front: [[-257.65, -14.65], [-257.65, -8.2]], back: [[COURT.x0, -8.2], [COURT.x0, -14.65]], thick: 0.65, on: [-12.9, -9.9] },
  { name: 'south, east part', front: [[-257.65, -6.94], [-257.65, 0.25]], back: [[COURT.x0, COURT.z1], [COURT.x0, -6.94]], thick: 0.65, on: [-5.2, -2.2] },
];
// The walls' ends, at the four gaps
const CLOISTER_ENDS = [
  [[-257.7, 3.2], [-257.7, 3.9]], [[-237.7, 3.9], [-237.7, 3.2]],
  [[-238.95, -9.0], [-238.3, -9.0]], [[-238.3, -5.98], [-238.95, -5.98]],
  [[-257.65, -8.2], [-257.0, -8.2]], [[-257.0, -6.94], [-257.65, -6.94]],
];
// The roof over the walks and their walls, gaps included: [x0, x1, z0, z1]
const WALKS = [
  [-259.95, -233.95, COURT.z1, 3.9], // east
  [COURT.x1, -233.95, -13.95, COURT.z1], // north
  [-259.95, COURT.x0, -14.65, COURT.z1], // south
];

// ---------- openings (on: their center, a campus-grid coordinate) ----------
const WINDOW = { depth: 0.3, fill: 'glass', reveal: BRICK, barLayer: 'frame' };
const DOOR = { y: 0, w: 1.2, h: 2.4, depth: 0.15, fill: 'door', reveal: BRICK };
const HALL_BAYS = [-22.58, -20.48, -12.59, -10.49, -7.72, -5.62, -3.1, -1.0]; // four pairs, from USC's outline
const HALL_LOW = { ...WINDOW, y: 0.8, w: 1.5, h: 3.7, bars: { across: 2, up: 4 } };
const HALL_HIGH = { ...WINDOW, y: 8.7, w: 1.2, h: 2.8, arch: 'round', bars: { across: 2, up: 3 } };
const NORTH_DOOR = { ...DOOR, on: -16.5, w: 1.55, h: 3.0, depth: 1.6 };
const UPPER = { ...WINDOW, y: 5.8, w: 1.6, h: 2.4 };
const GLAZED_DOOR = { ...WINDOW, y: 0, w: 2.0, h: 4.6, arch: 'round', bars: { across: 4, up: 3 } };
const GLAZED_DOORS_ON = [-273.8, -271.2]; // USC's entrance points

// The stone courses round the hall's base: one every 0.95 m, the top one ending at 7.6 m
const COURSE = { h: 0.35, pitch: 0.95, count: 8, out: 0.03 };
const COURSES = Array.from({ length: COURSE.count }, (_, i) => APSE.top - COURSE.h - COURSE.pitch * i);

const EAVE = { out: 0.2, h: 0.15 }; // how far the tiles pass the walls, and the edge's height
const HALL_CORNICE = 0.4; // height of the pale cornice at the hall's eave

// ---------- helpers ----------
// Openings given by `on` become openings measured along the wall
const placed = (from, to, openings) => {
  const axis = from[0] === to[0] ? 1 : 0;
  return openings.map(({ on, ...o }) => ({ ...o, at: Math.abs(on - from[axis]) }));
};
const brick = (b, from, to, y0, y1, openings = []) => wall(b, BRICK, from, to, y0, y1, placed(from, to, openings));

// A wall's own axes: x along it from `from`, z out of it
const face = (b, from, to) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// What is left of a run from s0 to s1 once the `cuts` ([start, end] pairs) are taken out
function pieces(s0, s1, cuts) {
  const out = [];
  let start = s0;
  for (const [a, c] of [...cuts].sort((p, q) => p[0] - q[0])) {
    if (a - start > 0.03) out.push([start, a]);
    start = Math.max(start, c);
  }
  if (s1 - start > 0.03) out.push([start, s1]);
  return out;
}

// The stone courses on one straight wall, stopping at its openings. wrap:
// [at the start, at the end], true where they turn an outside corner.
function courses(b, from, to, openings = [], wrap = [false, false]) {
  const f = face(b, from, to), length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const s0 = wrap[0] ? -COURSE.out : 0, s1 = length + (wrap[1] ? COURSE.out : 0);
  for (const y of COURSES) {
    const cuts = placed(from, to, openings).filter((o) => o.y < y + COURSE.h && o.y + o.h > y).map((o) => [o.at - o.w / 2, o.at + o.w / 2]);
    for (const [a, c] of pieces(s0, s1, cuts)) f.box(STONE, a, c, y, y + COURSE.h, 0, COURSE.out, { skip: 'back', bottom: true });
  }
}

// A flat many-sided plate standing `out` proud of a wall, in the wall's own axes
function plate(f, layer, s, y, r, out, sides = 24) {
  const ring = circle(s, 0, r, sides).map(([x, z]) => [x, y - z]);
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % sides];
    f.tri(layer, [s, y, out], [...p, out], [...q, out], [0, 0, 1]);
    f.quad(layer, [...p, 0], [...q, 0], [...q, out], [...p, out], [(p[0] + q[0]) / 2 - s, (p[1] + q[1]) / 2 - y, 0]);
  });
}

// Pitched roofs. The tiles pass the walls by EAVE.out and keep the measured
// slope, so their edge hangs a little below the eave height at the wall.
const span = (m) => (m.along === 'x' ? m.z1 - m.z0 : m.x1 - m.x0);
const edge = (m) => m.eave - ((m.ridge - m.eave) * EAVE.out) / (span(m) / 2);
function pitched(b, m) {
  const y = edge(m), x = m.along === 'z' ? EAVE.out : 0, z = m.along === 'x' ? EAVE.out : 0;
  b.gableRoof(m.x0 - x, m.x1 + x, m.z0 - z, m.z1 + z, y, m.ridge - y, { overhang: 0, layer: TILE, ridge: m.along, gable: BRICK });
}
// The closed edge under the tiles of a wing: [x0, x1, z0, z1]
const eaveBoard = (b, m, [x0, x1, z0, z1]) => b.box(TILE, x0, x1, edge(m) - EAVE.h, edge(m), z0, z1, { skip: 'top', bottom: true });
// A pitched roof as three steps, for whatever flies or falls onto it
function roofSolids(b, m) {
  return [0, 1, 2].map((i) => {
    const inset = ((span(m) / 2) * i) / 3, x = m.along === 'z' ? inset : 0, z = m.along === 'x' ? inset : 0;
    const y = (k) => m.eave + ((m.ridge - m.eave) * k) / 3;
    return boxSolid(b, m.x0 + x, m.x1 - x, m.z0 + z, m.z1 - z, y(i), y(i + 1));
  });
}

// ---------- the hall ----------
// The apse's outline, from the hall's south side round to its north side
const apseRing = (r) => Array.from({ length: APSE.sides + 1 }, (_, i) => {
  const a = Math.PI * (1 - i / APSE.sides);
  return [APSE.x + Math.cos(a) * r, APSE.z + Math.sin(a) * r];
});

function apse(b) {
  const inner = apseRing(APSE.r), outer = apseRing(APSE.r + COURSE.out);
  for (let i = 0; i < APSE.sides; i++) {
    const [p, q, op, oq] = [inner[i], inner[i + 1], outer[i], outer[i + 1]];
    const n = [(p[0] + q[0]) / 2 - APSE.x, 0, (p[1] + q[1]) / 2 - APSE.z];
    brick(b, p, q, GROUND, APSE.top);
    for (const y of COURSES) {
      const top = y + COURSE.h, at = ([x, z], h) => [x, h, z];
      b.quad(STONE, at(op, y), at(oq, y), at(oq, top), at(op, top), n);
      b.quad(STONE, at(p, top), at(q, top), at(oq, top), at(op, top), [0, 1, 0]);
      b.quad(STONE, at(p, y), at(q, y), at(oq, y), at(op, y), [0, -1, 0]);
    }
    b.tri(TILE, [op[0], APSE.top, op[1]], [oq[0], APSE.top, oq[1]], [APSE.x, APSE.peak, APSE.z], [n[0], 5, n[2]]);
  }
}

function hall(b) {
  const { x0, x1, z0, z1 } = HALL, top = edge(HALL);
  // North side
  const north = [
    ...HALL_BAYS.flatMap((on) => [{ ...HALL_LOW, on }, { ...HALL_HIGH, on }]),
    { ...HALL_LOW, on: 3.1, w: 0.9 },
    NORTH_DOOR,
  ];
  brick(b, [x1, z1], [x1, z0], GROUND, top, north);
  courses(b, [x1, z1], [x1, z0], north);
  // West end: the hall's, and the lower block's beside it
  const west = [{ ...WINDOW, on: -233.3, y: 5.8, w: 1.2, h: 2.8, bars: { across: 2, up: 3 } }];
  brick(b, [x1, z0], [x0, z0], GROUND, top, west);
  brick(b, [BLOCK.x1, BLOCK.z0], [BLOCK.x0, BLOCK.z0], GROUND, BLOCK.top);
  courses(b, [x1, z0], [BLOCK.x0, z0], west, [true, true]);
  // East end, on both sides of the apse and above it
  const a0 = APSE.x - APSE.r, a1 = APSE.x + APSE.r;
  brick(b, [x0, z1], [a0, z1], GROUND, APSE.top);
  brick(b, [a1, z1], [x1, z1], GROUND, APSE.top);
  brick(b, [x0, z1], [x1, z1], APSE.top, top);
  courses(b, [x0, z1], [a0, z1], [], [true, false]);
  courses(b, [a1, z1], [x1, z1], [], [false, true]);
  // South side, from the tower to the east end: behind the covered walk, then above it
  brick(b, [x0, TOWER.z1], [x0, z1], GROUND, top, [-7.7, -5.65, 1.8].map((on) => ({ ...DOOR, on })));
  pitched(b, HALL);
  // The pale cornice goes all round, so it turns the corners of both gable ends
  const o = EAVE.out;
  b.box(STONE, x0 - o, x1 + o, top - HALL_CORNICE, top, z0 - o, z1 + o, { bottom: true });
  apse(b);

  // The flat-roofed block beside the tower: its short south side, and what stands above the west wing's roof
  brick(b, [BLOCK.x0, BLOCK.z0], [BLOCK.x0, WEST_WING.z0], GROUND, BLOCK.top);
  brick(b, [BLOCK.x0, WEST_WING.z0], [BLOCK.x0, BLOCK.z1], edge(WEST_WING) - 0.1, BLOCK.top);
  b.flat('gravel', rectangle(BLOCK.x0, BLOCK.x1, BLOCK.z0, BLOCK.z1), BLOCK.top);
}

// ---------- the wings ----------
function wings(b) {
  const w = WEST_WING, e = WEST_END, s = SOUTH_WING, o = EAVE.out;
  const wTop = edge(w), eTop = edge(e), sTop = edge(s);
  const both = (on) => [{ ...UPPER, on, y: 1.0, bars: { across: 3, up: 4 } }, { ...UPPER, on, bars: { across: 3, up: 4 } }];

  // West wing, next to the tower: west side, courtyard side, and its south end above the lower roofs
  brick(b, [BLOCK.x0, w.z0], [w.x0, w.z0], GROUND, wTop, both(-250.55));
  brick(b, [w.x0, w.z1], [w.x1, w.z1], GROUND, wTop, [{ ...DOOR, on: -258.8 }]);
  brick(b, [w.x0, w.z0], [w.x0, e.z1], eTop - 0.1, wTop);
  brick(b, [w.x0, e.z1], [w.x0, w.z1], sTop - 0.1, wTop);
  pitched(b, w);
  eaveBoard(b, w, [w.x0, w.x1, w.z0 - o, w.z0]);
  eaveBoard(b, w, [w.x0, w.x1, w.z1, w.z1 + o]);
  const gable = face(b, [w.x0, w.z0], [w.x0, w.z1]);
  plate(gable, STONE, -21.08 - w.z0, 12.9, 0.35, 0.06, 16);

  // The lower west wing beyond it
  brick(b, [e.x1, e.z0], [e.x0, e.z0], GROUND, eTop, [-265.15, -270.0].flatMap(both));
  brick(b, [e.x1, w.z0], [e.x1, e.z0], GROUND, eTop); // it stands 10 cm further out
  brick(b, [e.x0, e.z0], [e.x0, e.z1], GROUND, eTop);
  const doors = GLAZED_DOORS_ON.flatMap((on) => [{ ...GLAZED_DOOR, on }, { ...UPPER, on, bars: { across: 3, up: 4 } }]);
  brick(b, [e.x0, e.z1], [s.x0, e.z1], GROUND, eTop, doors);
  brick(b, [s.x0, e.z1], [e.x1, e.z1], sTop - 0.1, eTop); // above the south wing's roof
  pitched(b, e);
  eaveBoard(b, e, [e.x0, e.x1, e.z0 - o, e.z0]);
  eaveBoard(b, e, [e.x0, e.x1, e.z1, e.z1 + o]);
  plate(face(b, [e.x0, e.z0], [e.x0, e.z1]), STONE, -23.22 - e.z0, 7.3, 0.6, 0.06, 4); // the diamond
  const ret = face(b, [e.x0, e.z1], [s.x0, e.z1]);
  for (const on of GLAZED_DOORS_ON) tympanum(ret, on - e.x0);

  // South wing
  const low = [-10.9, -8.3, -5.4, -1.4, 0.7].map((on) => ({ ...WINDOW, on, y: 0.6, w: 1.6, h: 2.2, bars: { across: 3, up: 3 } }));
  const tall = { ...WINDOW, on: -17.1, y: 0.8, w: 1.5, h: 3.4, arch: 'round', bars: { across: 2, up: 3 } };
  brick(b, [s.x0, s.z0], [s.x0, s.z1], GROUND, sTop, [...low, tall]);
  brick(b, [s.x0, s.z1], [s.x1, s.z1], GROUND, sTop);
  brick(b, [s.x1, s.z1], [s.x1, w.z1], GROUND, CEILING + 0.05, [{ ...DOOR, on: -7.5 }]);
  pitched(b, s);
  eaveBoard(b, s, [s.x0 - o, s.x0, s.z0, s.z1]);
  // The round window lies on the wall: wall() cannot cut a full circle
  const south = face(b, [s.x0, s.z0], [s.x0, s.z1]);
  plate(south, 'frame', -5.4 - s.z0, 5.2, 0.47, 0.03, 16);
  plate(south, 'glass', -5.4 - s.z0, 5.2, 0.4, 0.06, 16);
}

// Limestone filling the arch over a glazed door, just in front of its glass
function tympanum(f, s) {
  const r = GLAZED_DOOR.w / 2, spring = GLAZED_DOOR.h - r, t = -(GLAZED_DOOR.depth - 0.1), steps = 8;
  const p = (i) => [s + Math.cos((i / steps) * Math.PI) * r, spring + Math.sin((i / steps) * Math.PI) * r, t];
  for (let i = 0; i < steps; i++) f.tri(STONE, [s, spring, t], p(i), p(i + 1), [0, 0, 1]);
  f.quad(STONE, [s - r, spring, t], [s + r, spring, t], [s + r, spring, -GLAZED_DOOR.depth], [s - r, spring, -GLAZED_DOOR.depth], [0, -1, 0]);
}

// ---------- the tower ----------
// One hand of a clock. turn: clockwise from twelve, in degrees
function hand(f, s, turn, length, half, out) {
  const a = (turn * Math.PI) / 180, [dx, dy] = [Math.sin(a), Math.cos(a)];
  const p = (along, side) => [s + dx * along + dy * side, CLOCK.y + dy * along - dx * side, out];
  f.quad('charcoal', p(-0.12, -half), p(-0.12, half), p(length, half), p(length, -half), [0, 0, 1]);
}

// One face, from `low` (where the roofs beside it stop hiding it) to the parapet
function towerFace(b, from, to, low) {
  const f = face(b, from, to), size = TOWER.size, middle = size / 2;
  wall(f, BRICK, [0, 0], [size, 0], low, STRING.y0 + 0.1);
  plate(f, 'white', middle, CLOCK.y, CLOCK.r, CLOCK.out);
  hand(f, middle, 305, 0.5, 0.05, CLOCK.out + 0.03);
  hand(f, middle, 60, 0.78, 0.035, CLOCK.out + 0.06);
  for (let i = 0; i < CORBELS.count; i++) {
    const s = (size * (i + 0.5)) / CORBELS.count;
    f.box(BRICK, s - CORBELS.w / 2, s + CORBELS.w / 2, CORBELS.y0, CORBELS.y1, 0, CORBELS.out, { skip: 'back top', bottom: true });
  }

  // Belfry: brick at both sides and above, the limestone surround a little proud of it
  const B = BELFRY, s0 = B.s0 + B.inner, s1 = B.s1 - B.inner, under = B.y0 - 0.02;
  wall(f, BRICK, [0, 0], [B.s0 + 0.05, 0], under, CORNICE.y0 + 0.05);
  wall(f, BRICK, [B.s1 - 0.05, 0], [size, 0], under, CORNICE.y0 + 0.05);
  wall(f, BRICK, [B.s0 + 0.05, 0], [B.s1 - 0.05, 0], B.y1 - 0.05, CORNICE.y0 + 0.05);
  wall(f, STONE, [s0, 0], [s1, 0], under, B.y1, B.at.map((s) => ({ ...BELFRY_OPENING, at: s - s0 })), { inset: -B.proud });
  f.quad(STONE, [s0, B.y1, 0], [s1, B.y1, 0], [s1, B.y1, B.proud], [s0, B.y1, B.proud], [0, 1, 0]);
  // Its outer edges are stepped like quoins
  const h = (B.y1 - B.y0) / B.courses;
  for (let i = 0; i < B.courses; i++) {
    const reach = i % 2 ? 0 : B.block, y = B.y0 + h * i;
    f.box(STONE, B.s0 - reach, s0, y, y + h, 0, B.proud, { skip: 'back right', bottom: true });
    f.box(STONE, s1, B.s1 + reach, y, y + h, 0, B.proud, { skip: 'back left', bottom: true });
  }
  f.box(STONE, CORNER.size, size - CORNER.size, CORNICE.y1, PARAPET_TOP, -0.3, 0, { skip: 'back left right top' });
}

function tower(b) {
  const { x0, x1, z0, z1 } = TOWER, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  towerFace(b, [x0, z1], [x1, z1], WALK_TOP - 0.1); // east
  towerFace(b, [x1, z1], [x1, z0], 14.2); // north: the hall's roof meets it at 14.3
  towerFace(b, [x1, z0], [x0, z0], BLOCK.top - 0.1); // west
  towerFace(b, [x0, z0], [x0, z1], 10.3); // south: above the west wing's eave
  // Lower down it shows only at the end of the covered walk and in the courtyard's corner
  brick(b, [x0, z1], [HALL.x0, z1], GROUND, CEILING + 0.05, [{ ...DOOR, on: -236.2 }]);
  brick(b, [x0, WEST_WING.z1], [x0, z1], GROUND, 10.3);
  // Each band is a slab through the whole tower; its top is also the floor behind the openings above it
  for (const { y0, y1, out } of [STRING, CORNICE]) b.box(STONE, x0 - out, x1 + out, y0, y1, z0 - out, z1 + out, { bottom: true });
  b.flat(STONE, rectangle(x0, x1, z0, z1), PARAPET_TOP);
  const c = CORNER.size;
  for (const x of [x0, x1 - c]) for (const z of [z0, z1 - c]) b.box(STONE, x, x + c, CORNICE.y1, CORNER.top, z, z + c);
  b.pyramid('shingleBrown', circle(cx, cz, SPIRE.r, SPIRE.sides, Math.PI / 8), PARAPET_TOP, [cx, SPIRE.top, cz]);
  // Finial: a thin staff with a small ball near its top
  const turned = (r0, y0, y1, r1 = r0) => b.cylinder('castStone', cx, cz, r0, y0, y1, { sides: 8, r1, cap: y1 === FINIAL_TOP });
  turned(0.05, SPIRE.top - 0.3, FINIAL_TOP);
  turned(0.05, 41.8, 41.9, 0.15);
  turned(0.15, 41.9, 42.02);
  turned(0.15, 42.02, 42.12, 0.05);
}

// ---------- the cloister ----------
function cloister(b) {
  // Drawn 10 cm into the ground, or the sliver wall() leaves under an opening shows as a line between the piers
  const sunk = { ...ARCH, y: ARCH.y - 0.1, h: ARCH.h + 0.1 }, foot = GROUND - 0.1;
  for (const { front, back, thick, on } of CLOISTER) {
    brick(b, ...front, foot, CEILING, on.map((c) => ({ ...sunk, on: c, depth: thick })));
    brick(b, ...back, foot, CEILING, on.map((c) => ({ ...sunk, on: c, depth: 0.01 })));
  }
  for (const [from, to] of CLOISTER_ENDS) brick(b, from, to, GROUND, CEILING);
  // Brick from the ceiling to the roof: toward the street, then round the courtyard, over the gaps too
  const { x0, x1, z0, z1 } = COURT, [east] = WALKS;
  brick(b, [east[0], east[3]], [east[1], east[3]], CEILING, WALK_TOP);
  brick(b, [x1, z1], [x0, z1], CEILING, WALK_TOP);
  brick(b, [x1, TOWER.z1], [x1, z1], CEILING, WALK_TOP);
  brick(b, [x0, z1], [x0, z0], CEILING, WALK_TOP);
  // The south edge, above the south wing's roof and in the 20 cm past its end
  brick(b, [east[0], z0], [east[0], SOUTH_WING.z1], edge(SOUTH_WING) - 0.1, WALK_TOP);
  brick(b, [east[0], SOUTH_WING.z1], [east[0], east[3]], CEILING, WALK_TOP);
  // The north wall is 20 cm wider than the tower's corner: close its end
  brick(b, [TOWER.x0, TOWER.z1], [x1, TOWER.z1], GROUND, WALK_TOP);
  for (const [wx0, wx1, wz0, wz1] of WALKS) {
    b.flat(TILE, rectangle(wx0, wx1, wz0, wz1), WALK_TOP);
    b.flat('castStone', rectangle(wx0, wx1, wz0, wz1), CEILING, -1);
  }
}

// ---------- walking ----------
function solids(b) {
  const box = (m, y1) => boxSolid(b, m.x0, m.x1, m.z0, m.z1, -Infinity, y1);
  const H = HALL, d0 = NORTH_DOOR.on - NORTH_DOOR.w / 2, d1 = NORTH_DOOR.on + NORTH_DOOR.w / 2, back = H.x1 - NORTH_DOOR.depth;
  const cx = (TOWER.x0 + TOWER.x1) / 2, cz = (TOWER.z0 + TOWER.z1) / 2;
  return [
    // The hall, with its north doorway open as far as the shut door
    ringSolid(b, [[H.x0, H.z0], [H.x0, H.z1], [H.x1, H.z1], [H.x1, d1], [back, d1], [back, d0], [H.x1, d0], [H.x1, H.z0]], -Infinity, H.eave),
    boxSolid(b, back, H.x1, d0, d1, NORTH_DOOR.h, H.eave),
    ringSolid(b, apseRing(APSE.r), -Infinity, APSE.top),
    box(BLOCK, BLOCK.top),
    box(TOWER, PARAPET_TOP),
    ...[0, 1, 2].map((i) => ringSolid(b, circle(cx, cz, SPIRE.r * (1 - i / 3), SPIRE.sides, Math.PI / 8), PARAPET_TOP + ((SPIRE.top - PARAPET_TOP) * i) / 3, PARAPET_TOP + ((SPIRE.top - PARAPET_TOP) * (i + 1)) / 3)),
    ...[WEST_WING, WEST_END, SOUTH_WING].map((m) => box(m, m.eave)),
    ...[HALL, WEST_WING, WEST_END, SOUTH_WING].flatMap((m) => roofSolids(b, m)),
    // The cloister: walls between open arches, and what lies over the walks
    ...CLOISTER.flatMap(({ front, thick, on }) => wallSolids(b, ...front, 0, CEILING, placed(...front, on.map((c) => ({ ...ARCH, on: c }))), thick, { slices: 8 })),
    ...WALKS.map((w) => boxSolid(b, ...w, CEILING, WALK_TOP)),
  ];
}

// Every arch, the four gaps, the walks end to end, and the doorway recess
function passages(b) {
  const arches = CLOISTER.flatMap(({ name, front, back, thick, on }) => {
    // Only the length seen from both sides: further on, the walls round the corner are in the way
    const axis = front[0][0] === front[1][0] ? 1 : 0;
    const along = (p, q) => p.map((v, i) => (i === axis ? q[i] : v));
    const line = [along(front[0], back[1]), along(front[1], back[0])];
    return openingPassages(b, ...line, placed(...line, on.map((c) => ({ ...ARCH, on: c }))), thick, { name: `Mudd Hall cloister, ${name} wall, arch` });
  });
  const open = (name, from, to) => passage(b, `Mudd Hall, ${name}`, from, to);
  return [
    ...arches,
    open('north-east entry', [-235.8, 5.1], [-235.8, 2.0]),
    open('south-east entry', [-258.8, 5.1], [-258.8, 2.0]),
    open('gap from the north walk to the courtyard', [-237.0, -7.5], [-240.2, -7.5]),
    open('gap from the south walk to the courtyard', [-258.8, -7.57], [-255.8, -7.57]),
    open('north walk', [-236.1, -13.2], [-236.1, 1.7]),
    open('east walk', [-236.1, 1.7], [-258.8, 1.7]),
    open('south walk', [-258.8, 1.7], [-258.8, -14.0]),
    open('north doorway', [-221.0, NORTH_DOOR.on], [-223.3, NORTH_DOOR.on]),
    passage(b, 'Mudd Hall, north door', [-221.0, NORTH_DOOR.on], [-225.0, NORTH_DOOR.on], 0, 'blocked'),
  ];
}

export function buildMuddHall({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  hall(b);
  wings(b);
  tower(b);
  cloister(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = ({ x0, x1, z0, z1 }) => scene(rectangle(x0, x1, z0, z1));
  const walks = WALKS.map((w) => scene(rectangle(...w)));
  const H = HALL, W = WEST_WING, E = WEST_END, S = SOUTH_WING, streetSide = WALKS[0][3];
  const outline = [
    [H.x1, H.z0], [H.x1, H.z1], ...apseRing(APSE.r).reverse(), [H.x0, H.z1], [H.x0, streetSide], [S.x1, streetSide],
    [S.x1, S.z1], [S.x0, S.z1], [S.x0, E.z1], [E.x0, E.z1], [E.x0, E.z0], [E.x1, E.z0], [E.x1, W.z0], [BLOCK.x0, W.z0], [BLOCK.x0, BLOCK.z0],
  ];
  return {
    height: FINIAL_TOP,
    collision: solids(b),
    ceilings: walks.map((ring) => ({ ring, height: CEILING })),
    // The walks' ceilings count as roofs too: a tree recorded inside a walk is
    // left out, not squeezed under it. The courtyard is not here: its trees stay.
    roofs: [
      { height: H.ridge, ring: box(H) }, { height: BLOCK.top, ring: box(BLOCK) }, { height: SPIRE.top, ring: box(TOWER) },
      { height: APSE.peak, ring: scene(apseRing(APSE.r)) },
      ...[W, E, S].map((m) => ({ height: m.ridge, ring: box(m) })),
      ...walks.flatMap((ring) => [{ height: CEILING, ring }, { height: WALK_TOP, ring }]),
    ],
    passages: passages(b),
    minimap: [scene(outline), box(COURT)], // the courtyard shows as a hole
  };
}
