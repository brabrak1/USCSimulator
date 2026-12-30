// Center for Electron Microscopy and Microanalysis (USC code CEM): a low flat-
// roofed building whose upper floor, of rust-red panels and tall windows, stands
// out over a pale recessed ground floor on the south front. Behind it lie a low
// middle with a round grey roof, a taller north block and a narrow west strip.
//   * Measured: the plan (USC's footprint turned onto the campus grid), the
//     entrance points, the roof heights (LiDAR).
//   * Read off street photographs of the south front, the only side any of them
//     shows, to about 0.2 m along the wall and 0.3 m in height: panels, windows,
//     bands, doors, glazed screen, columns, steps.
// Guesses:
//   * the whole west, north and east sides, but for the panels at the southeast
//     corner: panels and battens carried round the south block, plain brick with
//     a pale fascia on the rest, four narrow windows on the north block;
//   * the upper floor standing out evenly along the east and west walls;
//   * the round roof's 16 sides, edge and slight slope, and the level roof round
//     it (LiDAR gives 4.3 m for all of it);
//   * the terrace's extent and floor, and the nook's floor being level with it;
//   * all plain doors' sizes and color; the panes of the glazed screen;
//   * all colors, by eye.
// Left out: the railing by the glazed screen (its extent is unknown) and planting.
// Every door is shut.
import { Builder, circle, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const RED = 'microscopyRed', TRIM = 'limestone', PALE = 'castStone', BRICK = 'brick', FLAT = 'gravel';

// ---------- heights ----------
const START = -0.02; // walls on the ground start 2 cm down
const FLOOR = 0.6; // terrace, landing and nook
const SOFFIT = 3.0, UPPER_TOP = 7.5, HIGH_TOP = 6.5, MIDDLE_TOP = 4.0;
const BAND = [SOFFIT, 3.32], FASCIA = [7.03, UPPER_TOP]; // both cover the ends of the wall between them
const TUCK = 0.06; // walls start this far below a floor or band: wall() draws no sill for an opening within 5 cm of its foot

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Every line
// runs with the outside on its right.
const JOIN = -163.5; // the south block's north wall, above the roofs behind it
const NORTH = -147.4; // the north block's south wall
const WEST = -49.25, STRIP = -47.5; // the west strip's two sides
const UPPER = { x0: -175.05, x1: JOIN, z0: -50.0, z1: -31.34 };
const GROUND = [ // the south block's ground floor, from its northwest end round the front
  [JOIN, WEST], [-167.1, WEST], [-167.1, -48.72], [-174.05, -48.72], [-174.05, -47.82], // the pier
  [-171.01, -47.82], [-171.01, -44.87], [-174.0, -44.87], // the open nook
  [-174.0, -35.68], [UPPER.x0, -35.68], [UPPER.x0, UPPER.z1], [-169.19, UPPER.z1], [-169.19, -31.87], [JOIN, -31.87],
];
const MIDDLE_EAST = [[JOIN, -31.87], [-158.77, -31.87], [-157.97, -31.07], [-150.99, -31.1], [-150.36, -31.75], [NORTH, -31.78]];
// The north block's two outer lines end at the Organic Chemistry Wing's wall,
// which hides its whole north side. x: where they stop there
const northEast = (x) => [[NORTH, -31.78], [-142.72, -31.78], [-142.72, -35.43], [-143.48, -35.43], [-143.48, -36.6], [x, -36.6]];
const northWest = (x) => [[x, -50.83], [NORTH, -50.83], [NORTH, WEST]];
const DRAWN = [northEast(-139.82), northWest(-139.92)]; // 1 cm into that wall, so no slit is left
const SOLID = [northEast(-139.84), northWest(-139.94)]; // USC's own corners
const high = ([east, west]) => [...east, ...west, [JOIN, WEST], [JOIN, STRIP], [NORTH, STRIP]];
const MIDDLE = [...MIDDLE_EAST, [NORTH, STRIP], [JOIN, STRIP]];
const ROUND = { x: -154.5, z: -38.0, r: 6.8, sides: 16, edge: 4.2, top: 4.5 };
const roundRing = circle(ROUND.x, ROUND.z, ROUND.r, ROUND.sides, Math.PI / ROUND.sides);

// The upper floor's underside: over the front, the nook and the west side, and along the east wall
const SOFFITS = [
  [[JOIN, UPPER.z0], [UPPER.x0, UPPER.z0], ...[...GROUND.slice(0, 10)].reverse()],
  rectangle(-169.19, JOIN, -31.87, UPPER.z1),
];

// ---------- the terrace and the steps ----------
const STEPS = { z0: -38.6, z1: -35.68, landing: UPPER.x0, run: 0.3, rise: 0.15, risers: 4 }; // the landing is the top step
const TERRACE = { x: STEPS.landing - STEPS.run * (STEPS.risers - 1), z: -48.72 }; // its front, in line with the lowest step
const FOOT = STEPS.landing - STEPS.run * STEPS.risers; // where the slope walked on, along the steps' front edges, meets the ground
const FLOOR_PLAN = [ // terrace, landing and nook in one
  [TERRACE.x, TERRACE.z], [TERRACE.x, STEPS.z0], [STEPS.landing, STEPS.z0], ...[...GROUND.slice(3, 10)].reverse(),
];
const COLUMNS = [[-174.9, -41.9], [-174.9, -38.7]], COLUMN = 0.06;

// ---------- openings (at: their middle on the plan) ----------
const plainDoor = (at, y = 0) => ({ at, y, w: 0.9, h: 2.1, depth: 0.1, fill: 'stuccoGrey' });
const ENTRANCE = { at: [-174.0, -37.2], y: FLOOR, w: 1.7, h: 2.1, depth: 0.08, fill: 'white', reveal: PALE }; // between the photograph's and the record's places
const FRONT = [
  ENTRANCE,
  { at: [-174.0, -40.015], y: FLOOR + 0.02, w: 3.73, h: 2.33, depth: 0.12, fill: 'glass', reveal: 'darkFrame', bars: { across: 4, up: 2 }, barLayer: PALE, barWidth: 0.03 },
  plainDoor([-171.01, -46.35], FLOOR), plainDoor([-172.5, -47.82], FLOOR), // the nook's back and storage doors
];
const UTILITY = [plainDoor([-164.1, -31.87])];
const narrow = (x, z) => ({ at: [x, z], y: 4.1, w: 0.6, h: 1.5, depth: 0.15, fill: 'glass', reveal: BRICK, bars: { up: 2 }, barLayer: 'darkFrame', barWidth: 0.025 });
const NORTH_BLOCK = [
  plainDoor([-140.55, -50.83]), plainDoor([NORTH, -50.05]), plainDoor([-143.48, -36.0]),
  narrow(-143.0, -50.83), narrow(-145.5, -50.83), narrow(-146.2, -31.78), narrow(-143.9, -31.78),
];

// The upper front: twelve equal modules, a window in the middle of every three
const MODULE = (UPPER.z1 - UPPER.z0) / 12, WINDOW = 1.41;
const WINDOWS = [1.5, 4.5, 7.5, 10.5].map((k) => k * MODULE); // meters from the front's west end
const TRANSOMS = [4.95, 6.56]; // 44% and 87% of the window's height

// ---------- helpers ----------
const sides = (points, closed = false) => points.slice(closed ? 0 : 1).map((p, i) => (closed ? [p, points[(i + 1) % points.length]] : [points[i], p]));

// A wall's own axes: x along it from `from`, z out of it
const frame = (b, from, to) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// Walls along a line of points. Openings that do not lie on a wall are passed over.
function walls(b, layer, points, y0, y1, openings = []) {
  for (const [from, to] of sides(points)) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
    wall(b, layer, from, to, y0, y1, openings.flatMap(({ at: [x, z], ...o }) => {
      const s = (x - from[0]) * dx + (z - from[1]) * dz, off = (x - from[0]) * dz - (z - from[1]) * dx;
      return Math.abs(off) < 0.05 && s > 0 && s < length ? [{ reveal: layer, ...o, at: s }] : [];
    }));
  }
}

// A line of points moved out of the building, corners mitred
function outward(points, out, closed) {
  const n = points.length;
  const normal = (i) => {
    const p = points[(i + n) % n], q = points[(i + 1) % n], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(p[1] - q[1]) / length, (q[0] - p[0]) / length];
  };
  return points.map(([x, z], i) => {
    const after = normal(closed || i < n - 1 ? i : i - 1), before = closed || i > 0 ? normal(i - 1) : after;
    const k = out / (1 + before[0] * after[0] + before[1] * after[1]);
    return [x + (before[0] + after[0]) * k, z + (before[1] + after[1]) * k];
  });
}

// A band standing `out` proud of the walls: front, top, underside and any open ends
function trim(b, points, out, [y0, y1], closed = false) {
  const edge = outward(points, out, closed), outer = sides(edge, closed);
  sides(points, closed).forEach(([p, q], i) => {
    const [op, oq] = outer[i];
    wall(b, TRIM, op, oq, y0, y1);
    for (const [y, up] of [[y0, -1], [y1, 1]]) b.quad(TRIM, [p[0], y, p[1]], [q[0], y, q[1]], [oq[0], y, oq[1]], [op[0], y, op[1]], [0, up, 0]);
  });
  if (closed) return;
  wall(b, TRIM, points[0], edge[0], y0, y1);
  wall(b, TRIM, edge.at(-1), points.at(-1), y0, y1);
}

// ---------- the parts ----------
function upperFloor(b) {
  const { x0, x1, z0, z1 } = UPPER, y0 = BAND[1] - TUCK, y1 = FASCIA[0] + 0.02;
  const batten = (f, s, w) => f.box(PALE, s - w / 2, s + w / 2, BAND[1] - 0.01, FASCIA[0] + 0.01, 0, 0.025, { skip: 'back top' });

  // South front
  const from = [x0, z0], to = [x0, z1], f = frame(b, from, to), length = z1 - z0;
  wall(b, RED, from, to, y0, y1, WINDOWS.map((at) => ({ at, y: BAND[1], w: WINDOW, h: FASCIA[0] - BAND[1], depth: 0.12, fill: 'glass', reveal: PALE })));
  for (const s of WINDOWS) {
    for (const y of TRANSOMS) f.quad(PALE, [s - WINDOW / 2, y - 0.03, -0.09], [s + WINDOW / 2, y - 0.03, -0.09], [s + WINDOW / 2, y + 0.03, -0.09], [s - WINDOW / 2, y + 0.03, -0.09], [0, 0, 1]);
    for (const way of [-1, 1]) batten(f, s + way * (WINDOW / 2 + 0.035), 0.07); // pale strips at the window's sides
  }
  for (const k of [3, 6, 9]) batten(f, k * MODULE, 0.06);
  for (const s of [0.05, length - 0.05]) batten(f, s, 0.1);

  // West and east sides: the same panels without windows (a guess)
  for (const [p, q] of [[[x1, z0], [x0, z0]], [[x0, z1], [x1, z1]]]) {
    wall(b, RED, p, q, y0, y1);
    const g = frame(b, p, q), long = x1 - x0, n = 7;
    for (let i = 1; i < n; i++) batten(g, (long * i) / n, 0.06);
    for (const s of [0.05, long - 0.05]) batten(g, s, 0.1);
  }
  // North side: only what stands clear of the lower roofs behind it
  for (const [a, c, low] of [[z1, -31.87, SOFFIT], [-31.87, STRIP, MIDDLE_TOP - 0.02], [STRIP, WEST, HIGH_TOP - 0.02], [WEST, z0, SOFFIT]]) {
    wall(b, RED, [x1, a], [x1, c], low, UPPER_TOP);
  }

  trim(b, [[x1, z0], [x0, z0], [x0, z1], [x1, z1]], 0.03, BAND);
  trim(b, rectangle(x0, x1, z0, z1), 0.08, FASCIA, true);
  for (const ring of SOFFITS) b.flat(TRIM, ring, SOFFIT, -1);
  b.flat(FLAT, rectangle(x0, x1, z0, z1), UPPER_TOP);
  b.sign('814', [x0, -37.85], [x0, -37.35], 3.05, 3.27, '#4A463F', false, 'sans');
}

function groundFloor(b) {
  walls(b, PALE, GROUND.slice(0, 4), START, SOFFIT);
  walls(b, PALE, GROUND.slice(3, 10), FLOOR - TUCK, SOFFIT, FRONT); // from the terrace, landing and nook floor up
  walls(b, PALE, GROUND.slice(9), START, SOFFIT, UTILITY);
  for (const [x, z] of COLUMNS) b.cylinder(PALE, x, z, COLUMN, FLOOR, SOFFIT, { sides: 8, cap: false });

  // The entrance: two pale leaves, each with three panes
  const { at: [x, z], w, h, y, depth } = ENTRANCE, f = frame(b, [x, z], [x, z + 1]), t = 0.015 - depth, leaf = w / 2, pane = 0.28;
  for (const c of [-leaf / 2, leaf / 2]) for (let i = 0; i < 3; i++) {
    const low = y + 0.2 + (i * (h - 0.35)) / 3, top = low + (h - 0.35) / 3 - 0.07;
    f.quad('glass', [c - pane, low, t], [c + pane, low, t], [c + pane, top, t], [c - pane, top, t], [0, 0, 1]);
  }
  f.quad('darkFrame', [-0.012, y, t], [0.012, y, t], [0.012, y + h, t], [-0.012, y + h, t], [0, 0, 1]); // where the leaves meet
}

function terrace(b) {
  const { x, z } = TERRACE, S = STEPS;
  b.flat('paving', FLOOR_PLAN, FLOOR);
  walls(b, PALE, [[-174.05, z], [x, z], [x, S.z0], [S.landing, S.z0]], START, FLOOR);
  wall(b, PALE, [S.landing, S.z0], [S.landing, S.z1], FLOOR - S.rise, FLOOR);
  for (let i = 1; i < S.risers; i++) { // from the landing down
    const back = S.landing - S.run * (i - 1);
    b.box(PALE, back - S.run, back, START, FLOOR - S.rise * i, S.z0, S.z1, { skip: 'back right' });
  }
}

function lowerBlocks(b) {
  const [east, west] = DRAWN;
  // The middle and its round roof
  walls(b, BRICK, MIDDLE_EAST, START, MIDDLE_TOP);
  trim(b, MIDDLE_EAST, 0.03, [MIDDLE_TOP - 0.4, MIDDLE_TOP]);
  b.flat(FLAT, MIDDLE, MIDDLE_TOP);
  b.prism('paleGranite', roundRing, MIDDLE_TOP, ROUND.edge, { cap: false });
  b.pyramid('stuccoGrey', roundRing, ROUND.edge, [ROUND.x, ROUND.top, ROUND.z]);

  // The north block and the west strip, one roof
  const inner = [[JOIN, STRIP], [NORTH, STRIP], [NORTH, -31.78]];
  walls(b, BRICK, east, START, HIGH_TOP, NORTH_BLOCK);
  walls(b, BRICK, [...west, [JOIN, WEST]], START, HIGH_TOP, NORTH_BLOCK);
  walls(b, BRICK, inner, MIDDLE_TOP - 0.02, HIGH_TOP); // above the middle's roof
  const fascia = [HIGH_TOP - 0.4, HIGH_TOP];
  trim(b, [...inner, ...east.slice(1)], 0.03, fascia);
  trim(b, [...west, [JOIN, WEST]], 0.03, fascia);
  b.flat(FLAT, high(DRAWN), HIGH_TOP);
}

// ---------- walking ----------
function solids(b) {
  const u = UPPER;
  return [
    ringSolid(b, GROUND, -Infinity, SOFFIT),
    boxSolid(b, u.x0, u.x1, u.z0, u.z1, SOFFIT, UPPER_TOP),
    ringSolid(b, MIDDLE, -Infinity, MIDDLE_TOP),
    ringSolid(b, high(SOLID), -Infinity, HIGH_TOP),
    ringSolid(b, roundRing, MIDDLE_TOP, (ROUND.edge + ROUND.top) / 2),
    ...COLUMNS.map(([x, z]) => boxSolid(b, x - COLUMN, x + COLUMN, z - COLUMN, z + COLUMN, -Infinity, SOFFIT)),
  ];
}

function passages(b) {
  const go = (name, from, to, y = 0, kind = 'open') => passage(b, `Electron Microscopy, ${name}`, from, to, y, kind);
  return [
    go('front steps', [FOOT - 0.45, -37.2], [-174.45, -37.2], FLOOR / 2), // given at half their height, within a step of both ends
    go('behind the columns', [-174.42, -37.2], [-174.42, -43.5], FLOOR),
    go('along the terrace', [-175.4, -40.0], [-175.4, -46.35], FLOOR),
    go('terrace into the nook', [-175.4, -46.35], [-171.6, -46.35], FLOOR),
    go('under the west overhang', [-176.6, -49.4], [-168.0, -49.4]),
    go('northeast notch', [-141.3, -30.0], [-141.3, -35.8]),
    go('main doors', [-174.45, -37.2], [-172.5, -37.2], FLOOR, 'blocked'),
    go('nook doors', [-171.6, -46.35], [-169.8, -46.35], FLOOR, 'blocked'),
  ];
}

export function buildElectronMicroscopy({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  upperFloor(b);
  groundFloor(b);
  terrace(b);
  lowerBlocks(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const S = STEPS, u = UPPER, soffits = SOFFITS.map(scene), floor = scene(FLOOR_PLAN);
  const [east, west] = SOLID, north = [...MIDDLE_EAST.slice(1), ...east.slice(1), ...west]; // the outline behind the south block
  return {
    height: UPPER_TOP,
    collision: solids(b),
    walk: [
      { ring: floor, y: FLOOR },
      { ring: scene(rectangle(FOOT, S.landing, S.z0, S.z1)), ramp: { from: b.toScene(FOOT, S.z0), to: b.toScene(S.landing, S.z0), y0: 0, y1: FLOOR } },
    ],
    ceilings: soffits.map((ring) => ({ ring, height: SOFFIT })),
    // The solid footprint first, so no surveyed tree stands inside it
    roofs: [
      { height: 0.1, ring: scene([...GROUND, ...north]) },
      { height: UPPER_TOP, ring: scene(rectangle(u.x0, u.x1, u.z0, u.z1)) },
      { height: HIGH_TOP, ring: scene(high(SOLID)) },
      { height: MIDDLE_TOP, ring: scene(MIDDLE) },
      { height: ROUND.top, ring: scene(roundRing) },
      ...soffits.map((ring) => ({ height: SOFFIT, ring })),
    ],
    paved: [floor, scene(rectangle(TERRACE.x, S.landing, S.z0, S.z1))], // no grass or trees through the terrace and steps
    passages: passages(b),
    minimap: [scene([[u.x1, u.z0], [u.x0, u.z0], [u.x0, u.z1], [u.x1, u.z1], MIDDLE_EAST[0], ...north, [JOIN, WEST]])],
  };
}
