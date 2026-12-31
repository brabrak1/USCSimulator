// Social Work Center (USC code SWC), home of the Suzanne Dworak-Peck School of
// Social Work: a two-story brick wing, a stair tower in its northwest corner, a
// gabled hall with a tile roof and a bowed north end, and a pale balcony on
// square columns at the west end. The balcony has a record of its own in the map
// data (way/406924019); it is drawn here.
//   * measured: the plan (USC's footprint), the doors' places (USC's entrance
//     points), the wing's roof and the hall's roof planes (LiDAR);
//   * read off photographs (reference/building-photos/usc-SWC), good to about
//     0.4 m in height: windows, slots, canopy, balcony, parapet and tower top.
// Guesses:
//   * the hall's east face (two glass slots, where the footprint has recesses)
//     and its west face (blank but for door 295);
//   * the wing's south windows, copied from the north ones;
//   * the bow's lower windows' sills, its band's height, and how far the roof
//     hangs over all round;
//   * the looks of doors 295 and 592; 592 is drawn 1.5 m from the wing's southwest
//     corner, though its surveyed point is 2.3 m south of the wall there;
//   * the balcony's south end, which stops short of the building next door;
//   * the flat tops of the wing and tower, and the depth of the ribbed brick.
// The canopy is a smooth curve in life, three flat pieces here. Left out: the
// court's lamps, low walls, hedges and paving, and a possible box on the roof.
// Every door is shut. src/interiors uses entrances 235, 592 and 979: the ground
// outside them must stay clear.
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'lokerBrick', PALE = 'castStone', GLASS = 'glassLight', BAR = 'offWhite', FLAT = 'gravel';
const UPRIGHT = 'upright'; // the same brick with its courses standing on end (see panel)

// ---------- heights ----------
const GROUND = -0.02; // walls start 2 cm down
const WING_ROOF = 7.9, WING_TOP = 8.5, TOWER_TOP = 10.9;
const RIDGE = 12.85, PITCH = 0.415; // the hall's roof
const CANOPY = { y0: 2.9, y1: 4.3, cap: 0.06 };
const BALCONY = { under: 3.2, floor: 4.3, rail: 5.3 };
const TUCK = 0.05; // a wall over a lower roof starts this far below it
const WING_BAND = [7.7, WING_TOP, UPRIGHT], TOWER_BAND = [10.4, TOWER_TOP, UPRIGHT], BOW_BAND = [8.4, 9.1, UPRIGHT];

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Every line
// runs with the outside on its right: from east to west along a north face.
const WING = { x0: 320.7, x1: 331.45, z0: 133.2, z1: 166.6 };
const TOWER = { x0: 324.2, x1: WING.x1, z0: WING.z0, z1: 138.0 };
const HALL = { x0: 311.87, x1: 332.35, z0: WING.z1, z1: 181.5 };
const RECESS = { x0: HALL.x0, x1: 312.26, z0: 172.0, z1: 176.1 }; // the south entrance
const RIDGE_Z = 174.05;

// The bowed end: an arc in six flat pieces, one for each window
const BOW = { x: 325.05, z: 174.0, r: 9.91, half: 5.8, joints: [1.86, 3.72] };
const arcX = (d, r = BOW.r) => BOW.x + Math.sqrt(r * r - d * d);
const BOW_LINE = [BOW.half, ...[...BOW.joints].reverse(), 0, ...BOW.joints.map((d) => -d), -BOW.half].map((d) => [arcX(d), BOW.z + d]);
const NORTH_END = [[HALL.x1, HALL.z1], [HALL.x1, BOW_LINE[0][1]], ...BOW_LINE, [HALL.x1, BOW_LINE.at(-1)[1]], [HALL.x1, HALL.z0]];

const HALL_RING = [[HALL.x0, HALL.z1], ...NORTH_END, [HALL.x0, HALL.z0], [RECESS.x0, RECESS.z0], [RECESS.x1, RECESS.z0], [RECESS.x1, RECESS.z1], [RECESS.x0, RECESS.z1]];
const WING_RING = [[WING.x1, WING.z1], [WING.x1, TOWER.z1], [TOWER.x0, TOWER.z1], [TOWER.x0, WING.z0], [WING.x0, WING.z0], [WING.x0, WING.z1]]; // without the tower

const BAYS = [139.4, 145.4, 151.5, 157.6, 163.7]; // middles of the wing's recessed bays, z
const BAY = { w: 2.75, deep: 0.15, top: WING_BAND[0] };

// The balcony's edge, from the wall round to the wall again
const BALCONY_LINE = [[326.83, WING.z0], [326.83, 130.23], [313.2, 130.25], [313.2, 133.67], [315.84, 133.67], [315.84, 132.5], [WING.x0, 132.5], [WING.x0, WING.z0]];
const COLUMNS = [
  { x0: 323.225, x1: 323.975, z0: 130.275, z1: 131.025 },
  { x0: 314.325, x1: 315.075, z0: 130.275, z1: 131.025 },
  { x0: 323.5, x1: 324.3, z0: 132.4, z1: WING.z0 }, // against the wall
];

// The canopy over the south doors: [z, how far out]
const CANOPY_PLAN = [[170, 0.15], [171.7, 0.95], [176.3, 0.95], [178, 0.15]];
const CANOPY_RING = [[HALL.x0, 170], ...CANOPY_PLAN.map(([z, out]) => [HALL.x0 - out, z]), [HALL.x0, 178]];

// ---------- the hall's roof ----------
const roofY = (z) => RIDGE - PITCH * Math.abs(z - RIDGE_Z);
const wallTop = (z) => roofY(z) - 0.2; // the walls end inside the roof's thickness
const ROOF = { over: 0.35, thick: 0.4, tile: 0.08 };
const ROOF_SOUTH = HALL.x0 - ROOF.over;
// Where the roof ends in the north, for each z: straight at the shoulders, then round the bow
const ROOF_NORTH = (() => {
  const x = HALL.x1 + ROOF.over, r = BOW.r + ROOF.over, meets = Math.sqrt(r * r - (x - BOW.x) ** 2);
  const arc = [-BOW.half, ...[...BOW.joints].reverse().map((d) => -d), RIDGE_Z - BOW.z, ...BOW.joints, BOW.half].map((d) => [arcX(d, r), BOW.z + d]);
  return [[x, HALL.z0 - ROOF.over], [x, BOW.z - meets], ...arc, [x, BOW.z + meets], [x, HALL.z1 + ROOF.over]];
})();

// ---------- helpers ----------
const span = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const sides = (points, closed = false) => points.slice(closed ? 0 : 1).map((p, i) => (closed ? [p, points[(i + 1) % points.length]] : [points[i], p]));
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);
const dividers = (a, c, n) => Array.from({ length: n - 1 }, (_, i) => a + ((c - a) * (i + 1)) / n);

// One wall, left to right as seen from outside. f: its own axes (x along it, z out
// of it); at: meters from its left end to a coordinate on the plan
function side(b, from, to) {
  const f = new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
  const axis = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]) ? 0 : 1;
  return { f, length: span(from, to), at: (v) => Math.abs(v - from[axis]) };
}
// The same wall, `d` further in
const setBack = ({ f, ...wall }, d) => ({ ...wall, f: new Builder(f.layers, { ...f.toScene(0, -d), angle: f.place.angle }, f.index) });

// An open line of points moved in by d, corners mitred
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

// A plain upright strip from p to q
function strip(b, layer, p, q, y0, y1) {
  const length = span(p, q);
  b.quad(layer, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [-(q[1] - p[1]) / length, 0, (q[0] - p[0]) / length]);
}

const patch = (s0, s1, y0, y1, layer) => ({ s0, s1, y0, y1, layer });
// An opening round the middle s, w wide. across, up: how many panes each way
const opening = (s, w, y0, y1, { across = 1, up = 1, ...more } = {}) => ({
  s0: s - w / 2, s1: s + w / 2, y0, y1, depth: 0.15, fill: GLASS, trim: BAR, posts: dividers(s - w / 2, s + w / 2, across), rails: dividers(y0, y1, up), ...more,
});
const glassDoor = (s, w = 1.0, h = 2.15) => opening(s, w, GROUND, h, { depth: 0.12, rails: [1.0] });
const plainDoor = (s, w = 1.0, h = 2.15) => opening(s, w, GROUND, h, { depth: 0.1, fill: 'darkFrame', trim: 'darkFrame' });

// The part of a wall from s0 to s1 and y0 to y1, with flush bands and patches
// (later ones on top) and square openings set back into it. An opening with
// fill null is only a recess: whatever stands behind it is drawn separately
function panel({ f, length }, y0, y1, { s0: start = 0, s1: end = length, layer = BRICK, bands = [], patches = [], openings = [] } = {}) {
  const rect = (color, s0, s1, low, high, t = 0) => {
    const p = (s, y) => (color === UPRIGHT ? [s, y, t, y, s] : [s, y, t]); // u and v swapped stand the bricks on end
    f.quad(color === UPRIGHT ? BRICK : color, p(s0, low), p(s1, low), p(s1, high), p(s0, high), [0, 0, 1]);
  };
  const holes = openings.filter((o) => o.s0 > start - 1e-3 && o.s1 < end + 1e-3 && o.y0 > y0 - 1e-3 && o.y1 < y1 + 1e-3);
  const levels = [y0, y1, ...bands.flatMap(([low, high]) => [low, high]), ...[...holes, ...patches].flatMap((o) => [o.y0, o.y1])]
    .filter((y) => y >= y0 && y <= y1).sort((p, q) => p - q);
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1], high = levels[i], y = (low + high) / 2;
    if (high - low < 1e-4) continue;
    const here = (o) => y > o.y0 && y < o.y1, open = holes.filter(here), near = patches.filter(here);
    const plain = bands.find(([a, c]) => y > a && y < c)?.[2] ?? layer;
    const cuts = [start, end, ...[...open, ...near].flatMap((o) => [o.s0, o.s1])].filter((s) => s >= start && s <= end).sort((p, q) => p - q);
    let from = start, color = null; // the stretch being gathered
    for (let k = 1; k < cuts.length; k++) {
      if (cuts[k] - cuts[k - 1] < 1e-4) continue;
      const s = (cuts[k - 1] + cuts[k]) / 2, within = (o) => s > o.s0 && s < o.s1;
      const next = open.some(within) ? null : near.filter(within).at(-1)?.layer ?? plain;
      if (next === color) continue;
      if (color) rect(color, from, cuts[k - 1], low, high);
      [from, color] = [cuts[k - 1], next];
    }
    if (color) rect(color, from, end, low, high);
  }

  for (const { s0, s1, y0: low, y1: high, depth, fill, trim, posts, rails } of holes) {
    const t = -depth, edge = 0.06, half = 0.03;
    f.quad(layer, [s0, low, 0], [s0, low, t], [s0, high, t], [s0, high, 0], [1, 0, 0]);
    f.quad(layer, [s1, low, 0], [s1, low, t], [s1, high, t], [s1, high, 0], [-1, 0, 0]);
    f.quad(layer, [s0, high, 0], [s1, high, 0], [s1, high, t], [s0, high, t], [0, -1, 0]);
    if (low > 0) f.quad(layer, [s0, low, 0], [s1, low, 0], [s1, low, t], [s0, low, t], [0, 1, 0]);
    if (!fill) continue;
    rect(fill, s0, s1, low, high, t);
    if (trim === fill) continue;
    rect(trim, s0, s0 + edge, low, high, t + 0.03);
    rect(trim, s1 - edge, s1, low, high, t + 0.03);
    rect(trim, s0 + edge, s1 - edge, low, low + edge, t + 0.03);
    rect(trim, s0 + edge, s1 - edge, high - edge, high, t + 0.03);
    for (const s of posts) rect(trim, s - half, s + half, low + edge, high - edge, t + 0.03);
    for (const y of rails) rect(trim, s0 + edge, s1 - edge, y - half, y + half, t + 0.02);
  }
}

// A pale lintel over an opening
const lintel = ({ f }, s, y, w) => f.box(PALE, s - w / 2, s + w / 2, y, y + 0.25, 0, 0.05, { skip: 'back', bottom: true });

// ---------- the wing and the stair tower ----------
const LOWER = [0.9, 2.45], UPPER = [4.7, 6.5], ON_BALCONY = [BALCONY.floor, 6.7]; // windows' sills and heads
const SLOT = { w: 0.8, y0: 0.6, y1: 10.0, up: 9 };

const recesses = (wall) => BAYS.map((z) => opening(wall.at(z), BAY.w, GROUND, BAY.top, { depth: BAY.deep, fill: null }));
function bays(wall) {
  const back = setBack(wall, BAY.deep);
  for (const z of BAYS) {
    const s = wall.at(z);
    panel(back, GROUND, BAY.top, { s0: s - BAY.w / 2, s1: s + BAY.w / 2, openings: [LOWER, UPPER].map((y) => opening(s, 1.9, ...y, { across: 2 })) });
    for (const [, head] of [LOWER, UPPER]) lintel(back, s, head, 2.4);
  }
}

function wing(b) {
  const { x0, x1, z0, z1 } = WING, over = WING_ROOF - TUCK, slot = (s) => opening(s, SLOT.w, SLOT.y0, SLOT.y1, { up: SLOT.up });
  const north = side(b, [x1, z1], [x1, z0]), corner = north.at(TOWER.z1);
  panel(north, GROUND, WING_TOP, { s1: corner, bands: [WING_BAND], openings: recesses(north) });
  panel(north, GROUND, TOWER_TOP, { s0: corner, bands: [TOWER_BAND], openings: [slot(north.at(135.6))] });
  bays(north);

  // West: entrance 235 and a window under the balcony, two more openings on it
  const west = side(b, [x1, z0], [x0, z0]), end = west.at(TOWER.x0), [first, second] = [325.4, 321.9].map(west.at);
  panel(west, GROUND, TOWER_TOP, {
    s1: end, bands: [TOWER_BAND], patches: [patch(west.at(327), end, ...WING_BAND)],
    openings: [slot(west.at(330.2)), glassDoor(west.at(326.57)), opening(first, 1.1, ...ON_BALCONY)],
  });
  panel(west, GROUND, WING_TOP, { s0: end, bands: [WING_BAND], openings: [opening(second, 1.1, 0.9, 2.4), opening(second, 1.1, ...ON_BALCONY)] });
  for (const s of [first, second]) lintel(west, s, ON_BALCONY[1], 1.6);
  lintel(west, second, 2.4, 1.6);

  // South: entrance 592 near the west corner, an opening over it
  const south = side(b, [x0, z0], [x0, z1]), door = south.at(134.7);
  panel(south, GROUND, WING_TOP, { bands: [WING_BAND], openings: [...recesses(south), plainDoor(door), opening(door, 1.0, ...ON_BALCONY)] });
  lintel(south, door, ON_BALCONY[1], 1.5);
  bays(south);

  // The tower's sides over the wing's roof
  for (const [from, to] of [[[TOWER.x0, z0], [TOWER.x0, TOWER.z1]], [[TOWER.x0, TOWER.z1], [x1, TOWER.z1]]]) panel(side(b, from, to), over, TOWER_TOP, { bands: [TOWER_BAND] });
  b.flat(FLAT, plan(TOWER), TOWER_TOP);
  b.flat(FLAT, WING_RING, WING_ROOF);
  // The parapet's top and back
  for (const line of [[[x1, z1], [x1, TOWER.z1]], [[TOWER.x0, z0], [x0, z0], [x0, z1]]]) {
    const inner = sides(offset(line, 0.3));
    sides(line).forEach(([p, q], i) => {
      const [ip, iq] = inner[i];
      b.quad(BRICK, ...[p, q, iq, ip].map(([x, z]) => [x, WING_TOP, z]), [0, 1, 0]);
      strip(b, BRICK, iq, ip, WING_ROOF, WING_TOP);
    });
  }
}

// ---------- the hall ----------
// A wall under the sloping roof: square up to its lower end, a triangle over that
function hallWall(b, from, to, look = {}) {
  const wall = side(b, from, to), tops = [from, to].map(([, z]) => wallTop(z)), flat = Math.min(...tops);
  panel(wall, GROUND, flat, look);
  if (Math.abs(tops[0] - tops[1]) > 1e-3) {
    const high = tops[0] > tops[1] ? 0 : 1;
    wall.f.tri(BRICK, [0, flat, 0], [wall.length, flat, 0], [high * wall.length, tops[high], 0], [0, 0, 1]);
  }
}

const RIBBED = [[169.4, 171.1], [177.0, 178.7]].flatMap((z) => [[1.5, 2.3], [3.0, 4.1], [4.9, 5.6]].map((y) => ({ z, y })));

function southFront(b) {
  const wall = side(b, [HALL.x0, HALL.z0], [HALL.x0, HALL.z1]), { f, length, at } = wall;
  const depth = RECESS.x1 - RECESS.x0, middle = at((RECESS.z0 + RECESS.z1) / 2), width = RECESS.z1 - RECESS.z0;
  const [leaf0, leaf1] = [at(173.1), at(175.1)], head = 2.12, square = 9.4;
  panel(wall, GROUND, square, {
    patches: [
      patch(at(171.3), at(176.7), 7.0, 7.7, UPRIGHT),
      ...RIBBED.map(({ z, y }) => patch(at(z[0]), at(z[1]), ...y, UPRIGHT)),
      patch(at(171.2), at(RECESS.z0), GROUND, 0.35, 'granite'), patch(at(RECESS.z1), at(177.4), GROUND, 0.35, 'granite'),
    ],
    openings: [
      ...[168.6 - 0.7, 179.4 + 0.7].map((z) => opening(at(z), 1.4, 0.4, 6.9, { up: 9 })), // the corner slots
      opening(middle, width, GROUND, CANOPY.y0, { depth, posts: [leaf0, leaf1], rails: [head + 0.03] }),
      opening(middle, width, 4.5, 6.9, { depth, across: 3, rails: [6.2] }),
    ],
  });
  // The gable
  const crest = at(RIDGE_Z), edge = wallTop(HALL.z0), other = wallTop(HALL.z1);
  const gable = [[0, square, 0], [length, square, 0], [length, other, 0], [crest, wallTop(RIDGE_Z), 0], [0, edge, 0]];
  for (let i = 1; i < gable.length - 1; i++) f.tri(BRICK, gable[0], gable[i], gable[i + 1], [0, 0, 1]);

  const rect = (layer, s0, s1, y0, y1, z) => f.quad(layer, [s0, y0, z], [s1, y0, z], [s1, y1, z], [s0, y1, z], [0, 0, 1]);
  // The stepped slit high in it
  const slit = at(174.1);
  rect('shadow', slit - 0.04, slit + 0.04, 9.5, 11.7, 0.015);
  rect('shadow', slit - 0.5, slit - 0.04, 11.6, 11.7, 0.015);
  rect('shadow', slit - 0.5, slit + 0.35, 10.95, 11.03, 0.02);
  // Ribs on the brick panels
  for (const { z, y } of RIBBED) for (const s of dividers(at(z[0]), at(z[1]), 9)) f.box(BRICK, s - 0.04, s + 0.04, ...y, 0, 0.04, { skip: 'back', bottom: true });
  // The plaque: it has more writing than can be read
  f.box('black', at(171.27), at(171.85), 1.4, 2.3, 0, 0.04, { skip: 'back', bottom: true });

  // Entrance 979: a pair of glass doors in white frames, their middle at z 174.1
  const t = 0.045 - depth, stile = 0.07, center = (leaf0 + leaf1) / 2;
  for (const [s0, s1] of [[leaf0, center - 0.01], [center + 0.01, leaf1]]) {
    rect(BAR, s0, s0 + stile, 0, head, t);
    rect(BAR, s1 - stile, s1, 0, head, t);
    for (const [y0, y1] of [[0, 0.2], [1.0, 1.06], [head - 0.08, head]]) rect(BAR, s0 + stile, s1 - stile, y0, y1, t);
  }

  // Lettering. A sign's letters fill about 0.45 of its height
  const sign = (text, z0, z1, y, tall, color, out) => f.sign(text, [at(z0), out], [at(z1), out], y - tall, y + tall, color, true);
  sign('Social Work Center', 173.2, 175.0, 2.52, 0.16, '#D9B45B', 0.005 - depth);
  sign('655', 175.4, 175.8, 1.5, 0.2, '#F2EEE6', 0.005 - depth);
  sign('USC', 171.9, 172.68, 3.725, 0.34, '#990000', 0.95);
  sign('Suzanne Dworak-Peck', 172.8, 176.2, 3.725, 0.34, '#0E0C0B', 0.95);
  sign('School of Social Work', 172.7, 174.7, 3.38, 0.2, '#0E0C0B', 0.95);
}

function canopy(b) {
  const { y0, y1, cap } = CANOPY, lip = y1 - cap;
  // Left to right as seen from the south, which is from west to east
  for (const [p, q] of sides(CANOPY_RING)) {
    strip(b, PALE, p, q, y0, lip);
    const { f, length } = side(b, p, q);
    if (length < 0.5) continue;
    // Joints between the panels: upright ones, and a level one above the lettering
    const n = Math.round(length / 1.15);
    const joint = (s0, s1, low, high) => f.quad('granite', [s0, low, 0.01], [s1, low, 0.01], [s1, high, 0.01], [s0, high, 0.01], [0, 0, 1]);
    for (const s of dividers(0, length, n)) joint(s - 0.01, s + 0.01, y0, lip);
    joint(0, length, 4.08, 4.1);
  }
  b.flat(PALE, CANOPY_RING, y0, -1);
  const edge = [[HALL.x0, 169.96], ...CANOPY_PLAN.map(([z, out], i) => [HALL.x0 - out - 0.04, z + [-0.04, 0, 0, 0.04][i]]), [HALL.x0, 178.04]];
  for (const [p, q] of sides(edge)) strip(b, 'tile', p, q, lip, y1);
  b.flat('tile', edge, y1);
  b.flat('tile', edge, lip, -1);
}

function hallWalls(b) {
  southFront(b);
  const bands = [BOW_BAND];
  hallWall(b, [HALL.x0, HALL.z1], [HALL.x1, HALL.z1], { openings: [[320.33, 321.54], [324.18, 325.4]].map(([x0, x1]) => opening((x0 + x1) / 2 - HALL.x0, x1 - x0, 0.6, 6.9, { up: 9 })) });
  for (const [from, to] of sides(NORTH_END)) {
    const s = span(from, to) / 2, inBow = s > 0.9 && Math.max(from[0], to[0]) > HALL.x1 + 0.1; // not the short returns
    hallWall(b, from, to, inBow ? {
      bands, patches: [patch(s - 0.5, s + 0.5, 3.9, 4.6, PALE)],
      openings: [opening(s, 1.0, 4.6, 6.9), opening(s, 1.0, 1.5, 2.5)],
    } : { bands });
  }
  // West: down to the ground either side of the wing, over its roof between. Entrance 295
  const west = side(b, [HALL.x1, HALL.z0], [HALL.x0, HALL.z0]), a = west.at(WING.x1), c = west.at(WING.x0), top = wallTop(HALL.z0);
  panel(west, GROUND, top, { s1: a });
  panel(west, WING_ROOF - TUCK, top, { s0: a, s1: c });
  panel(west, GROUND, top, { s0: c, openings: [plainDoor(west.at(318.8))] });
}

function hallRoof(b) {
  const slope = Math.hypot(1, PITCH), eave = HALL.z1 + ROOF.over - RIDGE_Z;
  for (const [p, q] of sides(ROOF_NORTH)) {
    const way = Math.sign((p[1] + q[1]) / 2 - RIDGE_Z);
    const ring = [[ROOF_SOUTH, p[1]], p, q, [ROOF_SOUTH, q[1]]];
    const level = (down) => ring.map(([x, z]) => [x, roofY(z) - down, z, x, slope * (eave - Math.abs(z - RIDGE_Z))]);
    b.quad('roof', ...level(0), [0, 1, way * PITCH]);
    b.quad(PALE, ...level(ROOF.thick), [0, -1, -way * PITCH]);
  }
  // Its edge all round: a pale board under a thin line of tile
  const outline = [[ROOF_SOUTH, HALL.z0 - ROOF.over], [ROOF_SOUTH, RIDGE_Z], [ROOF_SOUTH, HALL.z1 + ROOF.over], ...[...ROOF_NORTH].reverse()];
  for (const [p, q] of sides(outline, true)) {
    const length = span(p, q), n = [-(q[1] - p[1]) / length, 0, (q[0] - p[0]) / length];
    const at = ([x, z], down) => [x, roofY(z) - down, z];
    for (const [layer, low, high] of [[PALE, ROOF.thick, ROOF.tile], ['tile', ROOF.tile, 0]]) b.quad(layer, at(p, low), at(q, low), at(q, high), at(p, high), n);
  }
}

// ---------- the west balcony ----------
function balcony(b) {
  const { under, floor, rail } = BALCONY, BROWN = 'timberBrown';
  for (const c of COLUMNS) b.box(PALE, c.x0, c.x1, GROUND, under, c.z0, c.z1, { skip: 'top' });
  b.flat(PALE, BALCONY_LINE, under, -1);
  b.flat(PALE, BALCONY_LINE, floor);
  for (const [p, q] of sides(BALCONY_LINE)) strip(b, PALE, p, q, under, floor);
  for (const [p, q] of sides(offset(BALCONY_LINE, 0.1))) {
    const { f, length } = side(b, p, q), posts = Math.max(1, Math.round(length / 1.3)), bars = Math.round(length / 0.15);
    for (const [y0, y1] of [[floor + 0.08, floor + 0.12], [rail - 0.06, rail]]) f.box(BROWN, 0, length, y0, y1, -0.025, 0.025, { bottom: true });
    for (let i = 0; i <= posts; i++) f.box(BROWN, (length * i) / posts - 0.03, (length * i) / posts + 0.03, floor, rail - 0.03, -0.03, 0.03, { skip: 'top' });
    for (const s of dividers(0, length, bars)) for (const n of [1, -1]) {
      f.quad(BROWN, [s - 0.01, floor + 0.1, 0], [s + 0.01, floor + 0.1, 0], [s + 0.01, rail - 0.03, 0], [s - 0.01, rail - 0.03, 0], [0, 0, n]);
    }
  }
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Social Work Center, ${name}`, from, to, 0, kind);
  return [
    go('under the west balcony', [328.2, 131.7], [317.0, 131.7]),
    go('west door, under the balcony', [326.0, 129.4], [326.0, 132.4]),
    go('under the south canopy', [311.2, 171.5], [311.2, 176.7]),
    go('entrance 235', [326.57, 132.2], [326.57, 134.0], 'blocked'),
    go('entrance 979', [311.0, 174.04], [313.1, 174.04], 'blocked'),
    go('entrance 592', [319.8, 134.7], [321.5, 134.7], 'blocked'),
    go('entrance 295', [318.8, 165.6], [318.8, 167.4], 'blocked'),
  ];
}

export function buildSocialWorkCenter({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  wing(b);
  hallWalls(b);
  canopy(b);
  hallRoof(b);
  balcony(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = (r, y0, y1) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, y0, y1);
  const covered = [
    { height: CANOPY.y0, ring: scene(CANOPY_RING) },
    { height: CANOPY.y0, ring: scene(plan(RECESS)) },
    { height: BALCONY.under, ring: scene(BALCONY_LINE) },
  ];
  const ground = [WING_RING, plan(TOWER), HALL_RING];
  return {
    height: RIDGE,
    // The wing's walls at the piers' faces: its bays are only 0.15 m deep
    collision: [
      ringSolid(b, WING_RING, -Infinity, WING_TOP),
      box(TOWER, -Infinity, TOWER_TOP),
      ringSolid(b, HALL_RING, -Infinity, RIDGE),
      ...COLUMNS.map((c) => box(c, -Infinity, BALCONY.under)),
      // Overhead: the wall over the doors' recess, the canopy, the balcony with its rail
      box(RECESS, CANOPY.y0, RIDGE),
      ringSolid(b, CANOPY_RING, CANOPY.y0, CANOPY.y1),
      ringSolid(b, BALCONY_LINE, BALCONY.under, BALCONY.rail),
    ],
    // The solid ground plan first, so no surveyed tree stands inside it
    roofs: [
      ...[...ground, ...COLUMNS.map(plan)].map((ring) => ({ height: 0.1, ring: scene(ring) })),
      { height: WING_ROOF, ring: scene(WING_RING) },
      { height: TOWER_TOP, ring: scene(plan(TOWER)) },
      ...sides(ROOF_NORTH).map(([p, q]) => ({ height: Math.min(roofY(p[1]), roofY(q[1])), ring: scene([[ROOF_SOUTH, p[1]], p, q, [ROOF_SOUTH, q[1]]]) })),
      ...covered,
    ],
    ceilings: covered,
    passages: passages(b),
    minimap: [...ground, BALCONY_LINE].map(scene),
  };
}
