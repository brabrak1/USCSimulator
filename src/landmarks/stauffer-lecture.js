// John Stauffer Science Lecture Hall (USC code SLH): a blank red brick box with
// a pale stone band and coping, whose north end stands over an open porch on
// striped stone piers. It shares its south and west walls with Loker
// Hydrocarbon Institute (usc/LHI), which draws everything that rises above it.
// Built from USC's footprint and entrance points, an aerial photograph and one
// camera position at the northeast corner (see LANDMARKS.md).
// Measured: the outline, the porch's back wall, the doors' places.
// Read from the photographs: the first two north piers, the east opening, the
// lettering, stripes, plaques, planter and its sign, the upright joint, the
// small window, the stair's foot and direction. The heights of the band, coping,
// stripes and brick courses are the ones agreed with usc/LHI.
// Guesses:
//   * the west wall, and the blank upper north wall (trees hide it);
//   * the third and fourth north piers (3.87 m apart, like the first two), the
//     half pier and the closed wall at the porch's west end;
//   * the stair's layout beyond its foot, its rails, all door sizes;
//   * the stone joints 1.5 m apart, the parapet's thickness, the roof
//     equipment's height, the planting's layout and its reach into the alcove.
// Everything stands at y = 0; the doors are shut and the stair is not climbable.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'lokerBrick', STONE = 'castStone', PANEL = 'limestone', PLASTER = 'offWhite', DARK = 'darkBrick', RAIL = 'white';
const GROUND = -0.02; // walls start 2 cm down

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const SOUTH = -193.8, NORTH = -171.3, WEST = -130.36, EAST = -114.83;
const INNER = -177.25; // the porch's back wall
// Where usc/LHI stands against the walls: they are drawn from here on
const LOKER = { east: -192.13, west: -187.36 };
const EAST_START = LOKER.east - 0.07; // a little way in behind its corner, so no crack shows
const PIER = 1.05, PIER_IN = NORTH - PIER; // PIER_IN: the north piers' inner face
const NORTH_PIERS = [[-115.88, EAST], [-119.75, -118.7], [-123.62, -122.57], [-127.49, -126.44]]; // z; the first is the corner pier
const PORCH_WEST = -129.9; // the inner face of its closed west wall
const SOUTH_PIER = [-176.45, -175.35]; // x, on the east front; a brick stub fills in behind it to INNER
const PIER_BACK = EAST - PIER;
const BAYS = [...NORTH_PIERS.slice(1), [WEST, PORCH_WEST]].map(([, high], i) => [high, NORTH_PIERS[i][0]]); // the north openings, z

// ---------- heights ----------
const HEAD = 2.75, SOFFIT = 3.55, BAND_TOP = 4.25, COPING = 8.3, TOP = 9.2, DECK = 8.2;
const PARAPET = 0.35, RECESS = 0.15; // the parapet's thickness; how far the lintels stand back
const STRIPES = [0.77, 1.45, 2.13, 2.81], STRIPE = 0.07; // dark brick in the piers
const COURSE = 0.05, multiples = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => (from + i) * 0.4);
const LOW_COURSES = multiples(1, 8), HIGH_COURSES = multiples(11, 20); // 0.4 to 3.2, 4.4 to 8.0: a header course every 0.4 m
const FLOOR = 0.07; // the porch's paving, level with the walks

// ---------- openings ----------
const WINDOW = { at: -186.3 - EAST_START, y: 1.25, w: 0.8, h: 0.9, depth: 0.15, fill: 'glassLight', reveal: 'white', frame: 0.08, frameLayer: 'white' };
const DOORS = [-119.73, -125.48]; // z, USC entrances 324 and 535
const DOOR = { y: 0, w: 1.8, h: 2.4, depth: 0.12, fill: 'darkFrame', reveal: 'darkFrame', bars: { across: 2 }, barLayer: 'charcoal', barWidth: 0.02 };

// ---------- the stair in the porch ----------
const STAIR = { foot: -121.1, turn: -124.2, back: -125.5, landing: 2.05 }; // z, z, z, y
const FIRST = { x0: -175.2, x1: -173.95, steps: 12 }, RETURN = { x0: -173.85, x1: -172.6, steps: 9, slab: 0.17 };
const TREAD = (STAIR.foot - STAIR.turn) / FIRST.steps;
const RETURN_RISE = (SOFFIT - STAIR.landing) / RETURN.steps;
const RETURN_STEPS = Array.from({ length: RETURN.steps }, (_, i) => ({
  z0: STAIR.turn + i * TREAD, z1: STAIR.turn + (i + 1) * TREAD,
  y: STAIR.landing + i * RETURN_RISE, top: STAIR.landing + (i + 1) * RETURN_RISE,
  under0: STAIR.landing + i * RETURN_RISE - RETURN.slab, under1: STAIR.landing + (i + 1) * RETURN_RISE - RETURN.slab,
}));

// ---------- the planter ----------
const BED = { x0: -186.2, x1: -176.4, front: -110.3, alcove: -112.75, wall: 0.4, top: 0.48, soil: 0.36 };
const SOIL = [
  [LOKER.east, EAST], [BED.x1 - BED.wall, EAST], [BED.x1 - BED.wall, BED.front - BED.wall],
  [BED.x0, BED.front - BED.wall], [BED.x0, BED.alcove], [LOKER.east, BED.alcove],
];
// The surveyed tree (x -178.9, z -113.0) stands between the last two hedges
const HEDGES = [[-192.0, -186.35, -114.65, -112.9], [-186.05, -180.1, -114.2, -112.0], [-177.9, -177.0, -114.3, -112.3]];
const NUMBER = { x0: -180.0, x1: -179.1, z: -111.72, top: 1.2 };

const EQUIPMENT = { x0: -190.6, x1: -187.6, z0: -121.8, z1: -117.8, top: DECK + 1.2 }; // aerial photograph

// ---------- helpers ----------
// A flat upright patch on a wall that runs from -> to, `proud` in front of it
function patch(b, layer, from, to, s0, s1, y0, y1, proud) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const p = (s, y) => [from[0] + dx * s - dz * proud, y, from[1] + dz * s + dx * proud];
  b.quad(layer, p(s0, y0), p(s1, y0), p(s1, y1), p(s0, y1), [-dz, 0, dx]);
}
const span = (from, to) => Math.hypot(to[0] - from[0], to[1] - from[1]);

// Level dark strips along a wall, broken at its openings
function strips(b, from, to, ys, height, openings = []) {
  for (const y of ys) {
    let start = 0;
    for (const o of openings) {
      const frame = o.frame ?? 0;
      if (o.y - frame > y + height || o.y + o.h + frame < y) continue;
      patch(b, DARK, from, to, start, o.at - o.w / 2 - frame, y, y + height, 0.012);
      start = o.at + o.w / 2 + frame;
    }
    patch(b, DARK, from, to, start, span(from, to), y, y + height, 0.012);
  }
}

function brickWall(b, from, to, y0, y1, courses, openings = []) {
  wall(b, BRICK, from, to, y0, y1, openings);
  strips(b, from, to, courses, COURSE, openings);
}

// Stone blocks about 1.5 m long, with a thin upright joint between them
function blocks(b, from, to, y0, y1) {
  wall(b, STONE, from, to, y0, y1);
  const length = span(from, to), n = Math.round(length / 1.5);
  for (let i = 1; i < n; i++) patch(b, 'granite', from, to, (length * i) / n - 0.01, (length * i) / n + 0.01, y0, y1, 0.012);
}

// A striped stone pier; `hidden` names the faces that stand against something
function pier(b, x0, x1, z0, z1, hidden = '') {
  b.box(STONE, x0, x1, GROUND, SOFFIT, z0, z1, { skip: `top ${hidden}` });
  const faces = { front: [[x0, z1], [x1, z1]], right: [[x1, z1], [x1, z0]], back: [[x1, z0], [x0, z0]], left: [[x0, z0], [x0, z1]] };
  for (const [name, [from, to]] of Object.entries(faces)) if (!hidden.includes(name)) strips(b, from, to, STRIPES, STRIPE);
}

// A square metal bar between two points [x, y, z], open at its ends
function bar(b, p, q, half = 0.02) {
  const length = Math.hypot(q[0] - p[0], q[2] - p[2]);
  const sx = (-(q[2] - p[2]) / length) * half, sz = ((q[0] - p[0]) / length) * half;
  const c = (m, side, up) => [m[0] + sx * side, m[1] + half * up, m[2] + sz * side];
  for (const side of [-1, 1]) b.quad(RAIL, c(p, side, -1), c(q, side, -1), c(q, side, 1), c(p, side, 1), [sx * side, 0, sz * side]);
  for (const up of [-1, 1]) b.quad(RAIL, c(p, -1, up), c(q, -1, up), c(q, 1, up), c(p, 1, up), [0, up, 0]);
}

// ---------- the parts ----------
function walls(b) {
  // Below the band: brick on the east up to the south pier, and on the west beside the slot
  brickWall(b, [EAST_START, EAST], [SOUTH_PIER[0], EAST], GROUND, SOFFIT, LOW_COURSES, [WINDOW]);
  brickWall(b, [PIER_IN, WEST], [LOKER.west, WEST], GROUND, SOFFIT, LOW_COURSES);
  // Band, brick and coping round the three open sides
  for (const [from, to] of [[[EAST_START, EAST], [NORTH, EAST]], [[NORTH, EAST], [NORTH, WEST]], [[NORTH, WEST], [LOKER.west, WEST]]]) {
    blocks(b, from, to, SOFFIT, BAND_TOP);
    brickWall(b, from, to, BAND_TOP, COPING, HIGH_COURSES);
    blocks(b, from, to, COPING, TOP);
  }
  // The thin pale joint over the south pier
  const s = SOUTH_PIER[0] - EAST_START;
  patch(b, PANEL, [EAST_START, EAST], [NORTH, EAST], s - 0.02, s + 0.02, BAND_TOP, COPING, 0.025);
}

function roof(b) {
  const x0 = SOUTH + PARAPET, x1 = NORTH - PARAPET, z0 = WEST + PARAPET, z1 = EAST - PARAPET;
  b.flat('gravel', rectangle(x0, x1, z0, z1), DECK);
  // The parapet's inner faces and its top. It runs on along usc/LHI's walls.
  const inner = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  inner.forEach((p, i) => wall(b, STONE, p, inner[(i + 1) % 4], DECK - 0.05, TOP));
  for (const r of [[SOUTH, NORTH, WEST, z0], [SOUTH, NORTH, z1, EAST], [SOUTH, x0, z0, z1], [x1, NORTH, z0, z1]]) b.flat(STONE, rectangle(...r), TOP);
  // Its outer face over usc/LHI's low corner, in case that roof lies lower than the coping
  wall(b, STONE, [SOUTH, EAST], [EAST_START, EAST], DECK - 0.05, TOP);
  const e = EQUIPMENT;
  b.box('stuccoGrey', e.x0, e.x1, DECK, e.top, e.z0, e.z1);
}

function porch(b) {
  // Piers, and the wall that closes the west end
  pier(b, ...SOUTH_PIER, PIER_BACK, EAST, 'left');
  for (const [z0, z1] of NORTH_PIERS) pier(b, PIER_IN, NORTH, z0, z1);
  pier(b, PIER_IN, NORTH, WEST, PORCH_WEST, 'left');
  wall(b, PLASTER, [INNER, PORCH_WEST], [PIER_IN, PORCH_WEST], GROUND, SOFFIT);
  // The back wall with its two shut double doors, and the back of the brick stub
  wall(b, PLASTER, [INNER, PIER_BACK], [INNER, PORCH_WEST], GROUND, SOFFIT, DOORS.map((z) => ({ ...DOOR, at: PIER_BACK - z })));
  wall(b, PLASTER, [SOUTH_PIER[0], PIER_BACK], [INNER, PIER_BACK], GROUND, SOFFIT);
  // Lintels, set back a little; the east one carries the name
  b.box(PANEL, SOUTH_PIER[1], PIER_IN, HEAD, SOFFIT, PIER_BACK, EAST - RECESS, { skip: 'top left right', bottom: true });
  for (const [z0, z1] of BAYS) b.box(PANEL, PIER_IN, NORTH - RECESS, HEAD, SOFFIT, z0, z1, { skip: 'top front back', bottom: true });
  const middle = (SOUTH_PIER[1] + PIER_IN) / 2, face = EAST - RECESS;
  // Capitals fill half of a sign's height, so these come out about 0.15 m tall
  for (const [text, half, y] of [['JOHN STAUFFER', 0.68, 3.32], ['SCIENCE LECTURE HALL', 1.03, 3.0]]) {
    b.sign(text, [middle - half, face], [middle + half, face], y - 0.15, y + 0.15, '#1E1E20', true, 'sans');
  }
  for (const [x0, x1] of [[-176.2, -175.6], [-172.15, -171.5]]) b.box('bronze', x0, x1, 1.7, 2.4, EAST, EAST + 0.03, { skip: 'back', bottom: true });
  b.flat(PLASTER, rectangle(INNER, NORTH, WEST, EAST), SOFFIT, -1);
  b.box(DARK, INNER, NORTH - 0.02, GROUND, FLOOR, PORCH_WEST, EAST - 0.02, { skip: 'left back' });
}

function stair(b) {
  const { foot, turn, back, landing } = STAIR, rise = landing / FIRST.steps, r = RETURN;
  for (let i = 0; i < FIRST.steps; i++) {
    b.box(PLASTER, FIRST.x0, FIRST.x1, GROUND, (i + 1) * rise, foot - (i + 1) * TREAD, foot - i * TREAD, { skip: 'back' });
  }
  b.box(PLASTER, FIRST.x0, r.x1, GROUND, landing, back, turn);
  RETURN_STEPS.forEach((s, i) => {
    b.quad(PLASTER, [r.x0, s.y, s.z0], [r.x1, s.y, s.z0], [r.x1, s.top, s.z0], [r.x0, s.top, s.z0], [0, 0, -1]);
    if (i < r.steps - 1) b.quad(PLASTER, [r.x0, s.top, s.z0], [r.x1, s.top, s.z0], [r.x1, s.top, s.z1], [r.x0, s.top, s.z1], [0, 1, 0]);
    b.quad(PLASTER, [r.x0, s.under0, s.z0], [r.x1, s.under0, s.z0], [r.x1, s.under1, s.z1], [r.x0, s.under1, s.z1], [0, -1, 0]);
    for (const [x, n] of [[r.x0, -1], [r.x1, 1]]) b.quad(PLASTER, [x, s.under0, s.z0], [x, s.under1, s.z1], [x, s.top, s.z1], [x, s.top, s.z0], [n, 0, 0]);
  });
  const last = RETURN_STEPS.at(-1);
  b.quad(PLASTER, [r.x0, last.under1, last.z1], [r.x1, last.under1, last.z1], [r.x1, last.top, last.z1], [r.x0, last.top, last.z1], [0, 0, 1]);

  // Rails: four bars, along each side of both flights and round the landing
  const left = FIRST.x0 + 0.03, mid = FIRST.x1 - 0.03, right = r.x1 - 0.03, end = back + 0.03, slope = RETURN_RISE / TREAD;
  for (const h of [0.25, 0.47, 0.69, 0.92]) {
    for (const x of [left, mid]) bar(b, [x, rise + h, foot], [x, landing + h, turn]);
    bar(b, [left, landing + h, turn], [left, landing + h, end]);
    bar(b, [left, landing + h, end], [right, landing + h, end]);
    bar(b, [right, landing + h, end], [right, landing + h, turn]);
    const reach = (SOFFIT - landing - h) / slope; // where the bar meets the ceiling
    for (const x of [r.x0 + 0.03, right]) bar(b, [x, landing + h, turn], [x, SOFFIT, turn + reach]);
  }
  const post = (x, z, y) => b.box(RAIL, x - 0.025, x + 0.025, y - 0.12, y + 0.94, z - 0.025, z + 0.025); // from just inside the step
  for (const x of [left, mid]) for (const f of [0.02, 0.5]) post(x, foot + (turn - foot) * f, rise + (landing - rise) * f);
  for (const [x, z] of [[left, turn], [mid, turn], [r.x0 + 0.03, turn], [right, turn], [left, end], [right, end]]) post(x, z, landing);
}

function planter(b) {
  const { x0, x1, front, soil, top, wall: thick } = BED;
  // The wall's section, swept along the front and round the corner: d out from its face, y
  const section = [[0, GROUND], [0, 0.36], [0.05, 0.38], [0.05, 0.43], [0, top], [-thick + 0.04, top], [-thick, 0.44], [-thick, soil - 0.03]];
  for (let i = 1; i < section.length; i++) {
    const [d, y] = section[i - 1], [e, h] = section[i], n = [h - y, d - e]; // the section's outward normal: out, up
    b.quad(STONE, [x0, y, front + d], [x1 + d, y, front + d], [x1 + e, h, front + e], [x0, h, front + e], [0, n[1], n[0]]);
    b.quad(STONE, [x1 + d, y, front + d], [x1 + d, y, EAST], [x1 + e, h, EAST], [x1 + e, h, front + e], [n[0], n[1], 0]);
  }
  b.flat('timberBrown', SOIL, soil);
  for (const [a, c, z0, z1] of HEDGES) b.box('hedge', a, c, soil - 0.02, 0.95, z0, z1);
  // Flowers along the front: yellow outside, red inside
  const tuft = (x, z, layer) => b.pyramid(layer, rectangle(x - 0.13, x + 0.13, z - 0.13, z + 0.13), soil, [x, soil + 0.2, z]);
  for (let line = 0; line < 3; line++) {
    const layer = (i) => (line === 0 || (line === 1 && i % 2) ? 'gold' : 'cardinal');
    for (let i = 0; i < 28; i++) tuft(x0 + 0.3 + i * 0.32 + (line % 2) * 0.1, front - thick - 0.18 - line * 0.27, layer(i));
  }
  // The building's number on a small board
  const n = NUMBER;
  b.box('white', n.x0, n.x1, soil - 0.02, n.top, n.z - 0.08, n.z);
  b.box('cardinal', n.x0 - 0.04, n.x0 + 0.14, soil - 0.02, n.top + 0.02, n.z - 0.1, n.z + 0.02);
  b.sign('831', [n.x0 + 0.42, n.z], [n.x0 + 0.78, n.z], 0.82, 1.18, '#1E1E20', true, 'sans');
}

// ---------- walking ----------
// The solid ground floor stops at the porch's back wall; the brick box over the
// porch blocks only from its soffit up. The stair is closed off as a block; its
// second flight can be walked under.
function collision(b) {
  const box = (x0, x1, z0, z1, y0 = -Infinity, y1 = SOFFIT) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const s = STAIR, p = BED, e = EQUIPMENT;
  return [
    box(SOUTH, INNER, WEST, EAST, -Infinity, TOP),
    box(INNER, NORTH, WEST, EAST, SOFFIT, TOP),
    box(e.x0, e.x1, e.z0, e.z1, TOP, e.top),
    box(INNER, SOUTH_PIER[1], PIER_BACK, EAST),
    ...NORTH_PIERS.map(([z0, z1]) => box(PIER_IN, NORTH, z0, z1)),
    box(INNER, NORTH, WEST, PORCH_WEST),
    box(SOUTH_PIER[1], PIER_IN, PIER_BACK, EAST - RECESS, HEAD),
    ...BAYS.map(([z0, z1]) => box(PIER_IN, NORTH - RECESS, z0, z1, HEAD)),
    box(FIRST.x0, FIRST.x1, s.turn, s.foot),
    box(FIRST.x0, RETURN.x1, s.back, s.turn),
    ...RETURN_STEPS.map(({ z0, z1, under0 }) => box(RETURN.x0, RETURN.x1, z0, z1, under0)),
    // The planter's walls. Its soil is a walk surface instead: a solid there would remove the surveyed tree.
    box(p.x0, p.x1, p.front - p.wall, p.front, -Infinity, p.top),
    box(p.x1 - p.wall, p.x1, EAST, p.front - p.wall, -Infinity, p.top),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Stauffer Lecture Hall porch, ${name}`, from, to, 0, kind);
  const aisle = (INNER + FIRST.x0) / 2, east = (SOUTH_PIER[1] + PIER_IN) / 2, bay = ([z0, z1]) => (z0 + z1) / 2, outside = NORTH + 1.3;
  return [
    go('east opening', [east, EAST + 1.2], [east, -117.2]),
    go('north opening 1', [outside, bay(BAYS[0])], [-174.5, bay(BAYS[0])]),
    go('north opening 2', [outside, bay(BAYS[1])], [-173.2, bay(BAYS[1])]),
    go('north opening 3, west of the stair', [outside, -125.97], [-174.5, -125.97]),
    go('north opening 4', [outside, bay(BAYS[3])], [-175, bay(BAYS[3])]),
    go('past the stair', [aisle, -117.2], [aisle, -128.7]),
    ...DOORS.map((z, i) => go(`door ${i + 1}`, [aisle, z], [INNER - 1.2, z], 'blocked')),
    go('stair', [-174.6, STAIR.foot + 0.8], [-174.6, STAIR.foot - 1.2], 'blocked'),
  ];
}

export function buildStaufferLecture({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  walls(b);
  roof(b);
  porch(b);
  stair(b);
  planter(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const outline = scene(rectangle(SOUTH, NORTH, WEST, EAST)), porchRing = scene(rectangle(INNER, NORTH, WEST, EAST));
  return {
    height: TOP,
    collision: collision(b),
    // The hedges and number board are walk surfaces too high to step onto, for the same reason as the soil
    walk: [
      { ring: scene(SOIL), y: BED.soil },
      ...HEDGES.map(([x0, x1, z0, z1]) => ({ ring: scene(rectangle(x0, x1, z0, z1)), y: 0.95 })),
      { ring: scene(rectangle(NUMBER.x0 - 0.04, NUMBER.x1, NUMBER.z - 0.1, NUMBER.z + 0.02)), y: NUMBER.top },
    ],
    ceilings: [{ ring: porchRing, height: SOFFIT }],
    // The solid ground floor first, so no surveyed tree stands inside it. The planter is not here: its tree stays.
    roofs: [
      { height: 0.1, ring: scene(rectangle(SOUTH, INNER, WEST, EAST)) },
      { height: TOP, ring: outline },
      { height: SOFFIT, ring: porchRing },
    ],
    paved: [porchRing],
    passages: passages(b),
    minimap: [outline],
  };
}
