// James H. Zumberge Hall of Science (USC code ZHS): four brick ranges under tile
// gables round a flat-roofed middle, crossed by a taller gabled wing. Stone and
// patterned brick bands run round it under a frieze of small blind arches; the
// ground floor has big round-arched windows. What the numbers rest on:
//   * measured: the plan (USC's footprint turned onto the campus grid, its small
//     jogs dropped), the doors' places, the roof heights (LiDAR);
//   * read off photographs (reference/building-photos/usc-ZHS), good to about
//     0.5 m: bands and openings of the north and south fronts, the northeast
//     pavilion and the north part of the east front;
//   * from a 2024 aerial photograph: the east entrance is roofed over, the slot
//     in the west front is open to the sky, the light well is open.
// Guesses:
//   * even spacing of all bays, and the northeast pavilion's northernmost windows;
//   * the southeast pavilion, mirrored from the northeast one;
//   * the cross wing's walls, windows, portal and plain gables; its west windows
//     repeat the east ones;
//   * the whole west front but the places of its doors;
//   * the light well's plain walls and floor;
//   * the northeast door's floor at ground level, all doors, the recesses'
//     ceilings and finishes, the southeast steps' cheek walls;
//   * "EARTH" in the lettering over the southeast door (only SCIENCES is clear);
//   * the roof equipment: plain boxes placed by eye from the aerial photograph;
//   * the west slot's south side: the 0.28 m of wall there is drawn as the west
//     range's gable end, not as a thin wall as tall as the cross wing.
// Left out: the terrace by the south front, downpipes, lanterns, rooflights on
// the cross wing. The interior is closed: every door is shut.
import { Builder, rectangle, spread } from './kit.js';
import { wall, openingOutline } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'brick', STONE = 'travertine', BASE_STONE = 'castStone', FRAME = 'stuccoStone';

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east.
const NORTH = { x0: -136.94, x1: -125.85, z0: -26.7, z1: 10.15 }, NORTH_WEST = -136.41; // its west end is 0.53 m narrower
const SOUTH = { x0: -200.85, x1: -189.64, z0: -26.7, z1: 10.15 }, SOUTH_WEST = -189.89;
const EAST = { z0: -1.5, z1: 9.5, south: 9.55 }; // the southern half's front stands 5 cm further out
const WEST = { z0: -26.17, z1: -15.6 };
const CROSS = { x0: -170.07, x1: -155.1, z0: -26.17, z1: 10.05 };
const SLOT = { x0: -169.79, x1: -167.22, z0: -26.17, z1: -19.74 }; // open to the sky
const WELL = { x0: -155.1, x1: -144.5, z0: -10.2, z1: -2.45 };

// The outer walls in order, outside on the right, from one side of the slot to the other
const OUTLINE = [
  [SLOT.x0, WEST.z0], [SOUTH_WEST, WEST.z0], [SOUTH_WEST, SOUTH.z0], [SOUTH.x0, SOUTH.z0], [SOUTH.x0, SOUTH.z1], [SOUTH.x1, SOUTH.z1],
  [SOUTH.x1, EAST.south], [CROSS.x0, EAST.south], [CROSS.x0, CROSS.z1], [CROSS.x1, CROSS.z1], [CROSS.x1, EAST.z1], [NORTH.x0, EAST.z1],
  [NORTH.x0, NORTH.z1], [NORTH.x1, NORTH.z1], [NORTH.x1, NORTH.z0], [NORTH_WEST, NORTH.z0], [NORTH_WEST, WEST.z0], [CROSS.x1, WEST.z0], [SLOT.x1, WEST.z0],
];
const WHOLE = [...OUTLINE, [SLOT.x1, SLOT.z1], [SLOT.x0, SLOT.z1]];

// ---------- roofs and heights ----------
// mid: the ridge's place; half: from there to the wall
const gabled = (c0, c1, eave, ridge) => ({ mid: (c0 + c1) / 2, half: (c1 - c0) / 2, eave, ridge });
const ROOF = {
  north: gabled(NORTH.x0, NORTH.x1, 14.5, 17.2), south: gabled(SOUTH.x0, SOUTH.x1, 14.5, 17.2),
  east: gabled(EAST.z0, EAST.z1, 14.5, 17.2), west: gabled(WEST.z0, WEST.z1, 14.5, 17.2),
  cross: gabled(CROSS.x0, CROSS.x1, 17.8, 21.6),
};
const roofY = (r, c) => r.ridge - ((r.ridge - r.eave) / r.half) * Math.abs(c - r.mid);
const FLAT = { north: 13.2, south: 13.3 };
const OVERHANG = 0.4, SLOT_EDGE = 0.1; // how far the tiles pass the walls, and beside the slot
const TILE_EDGE = 0.18; // thickness of the roofs at their edge
const TUCK = 0.08; // walls end this far below the tiles, inside that thickness
const ATTIC = 14.2; // the cross wing's walls start here over the ranges, just under their tiles

const START = -0.02, SUNK = -0.1; // walls start 2 cm down, those with an open doorway 10 cm
const FLOOR = 0.02; // floors at ground level are drawn this high
const BASE_TOP = 1.5, GROUND_TOP = 6.4, SECOND_TOP = 10.4; // seams between the storeys' walls

// ---------- bands ----------
const BASE_OUT = 0.06;
const STRING = { y0: 9.75, y1: 10.15, out: 0.08 };
const LINTEL = { y0: 13.2, y1: 13.55, out: 0.06 };
const FRIEZE = { y0: 13.55, y1: 14.42, out: 0.1 };
const PATTERN_LINES = [{ y0: 10.21, y1: 10.26, out: 0.02 }, { y0: 10.79, y1: 10.84, out: 0.02 }];
const RAKE = 0.95; // depth of the frieze that climbs the pavilions' gables
const BLIND = { gap: 0.6, w: 0.35, foot: 0.17, h: 0.46 }; // the frieze's small arches

// ---------- openings (`on`: their middle, a campus-grid coordinate) ----------
const FLOORS = [[2.8, 5.0], [7.2, 9.35], [11.2, 13.2]];
const sash = (on, w, [y0, y1]) => ({ on, w, y: y0, h: y1 - y0, depth: 0.2, fill: 'glassLight', bars: { across: 3, up: 4 }, barLayer: FRAME, barWidth: 0.025 });
const plain = (on, w = 1.2) => FLOORS.map((floor) => sash(on, w, floor));
const pairs = (on) => [-0.95, 0.95].flatMap((d) => FLOORS.slice(1).map((floor) => sash(on + d, 1.2, floor)));
const bay = (on, w) => [
  { on, w, y: 2.7, h: 2.9, arch: 'round', depth: 0.25, fill: 'glassLight', bars: { across: 3, up: 3 }, barLayer: FRAME, barWidth: 0.045 },
  ...pairs(on),
];
const basement = (on) => ({ on, w: 1.2, y: 0.45, h: 0.65, depth: 0.2, fill: 'glass', bars: { across: 4, up: 1 }, barLayer: FRAME, barWidth: 0.02 });
const shut = (on, w, h, y = START) => ({ on, w, y, h: h - y, depth: 0.1, fill: 'door', bars: { across: 2, up: 1 }, barLayer: 'darkFrame', barWidth: 0.02 });

// Doorways one can step into, as far as shut doors. on, w: the opening; z: the wall's
// face; inner: its back; x0, x1, back: the recess behind; half: the stone round the opening
const NORTHEAST = { on: -134.725, w: 1.67, z: 10.15, inner: 9.62, x0: -136.37, x1: -132.83, back: 7.65, floor: 0, top: 3.3, half: 1.135, hood: true };
const SOUTHEAST = { on: -192.155, w: 2.11, z: 10.15, inner: 9.67, x0: -193.98, x1: -190.34, back: 7.54, floor: 0.5, top: 3.3, half: 1.355, hood: true };
const PORTAL = { on: -162.925, w: 3.15, z: 10.05, inner: 9.75, x0: -164.5, x1: -161.35, back: 6.55, floor: 0, top: 4.4, crown: 5.6, half: 1.975 };
const WEST_DOOR = { on: -191.4, w: 1.4, top: 2.4, half: 0.95, closed: true };
const WEST_PORCH = { x0: -139.44, x1: NORTH_WEST, z: -26.6, top: 3.6, door: -137.92 }; // stone block with a shut door
const SLOT_DOOR = shut(-168.5, 1.4, 2.4);

// Three risers of 0.167 m; the slope walked on touches the front edge of every step
const STEPS = { x0: -193.77, x1: -190.53, landing: 10.74, end: 11.34, foot: 11.64, run: 0.3, top: 0.5 };
const CHEEKS = [[-194.57, -193.77], [-190.53, -189.64]], CHEEK_TOP = 0.8;

// ---------- the outer walls, one entry for each side of OUTLINE ----------
const bays = (centers, w) => ({ openings: centers.flatMap((on) => bay(on, w)), low: centers.map(basement), motifs: centers });
const longFront = () => {
  const side = bays([-19.85, -15.95, -12.05, -8.15, -4.25, -0.35, 3.55], 2.4);
  return { ...side, openings: [...side.openings, ...plain(-24.0), ...plain(7.4)], motifs: [...side.motifs, -24.0, 7.4] };
};
const eastPavilion = (roof, door, ground, second, third) => ({
  gable: roof, rake: true, door, plaque: true, motifs: second,
  openings: [...ground.map((on) => sash(on, 1.5, [2.7, 5.1])), ...second.map((on) => sash(on, 1.5, FLOORS[1])), ...third.map((on) => sash(on, 1.1, FLOORS[2]))],
});
const RETURN = {}; // the short walls where one front stands out from the next
const WING_WALL = { top: ROOF.cross.eave - TUCK, ground: STONE };
const SIDES = [
  bays([-172.57, -177.52, -182.47, -187.42], 2.5), // west front, south half
  { top: roofY(ROOF.south, SOUTH_WEST) - TUCK },
  { gable: ROOF.south, rake: true, door: WEST_DOOR, motifs: [-192.1, -195.3, -198.5], openings: [...plain(-192.1).slice(1), ...plain(-195.3), ...plain(-198.5)] },
  longFront(), // south front
  eastPavilion(ROOF.south, SOUTHEAST, [-195.25, -198.45], [-192.05, -195.25, -198.45], [-192.15, -193.7, -195.25, -196.8, -198.35]),
  RETURN,
  bays([-172.52, -177.41, -182.3, -187.19], 2.5), // east front, south half
  WING_WALL,
  { gable: ROOF.cross, ground: STONE, door: PORTAL, motifs: [-157.9, -162.9, -167.6], openings: [-157.9, -162.9, -167.6].flatMap(pairs) },
  WING_WALL,
  bays([-139.21, -143.75, -148.29, -152.83], 2.5), // east front, north half
  RETURN,
  eastPavilion(ROOF.north, NORTHEAST, [-131.4, -128.2], [-134.6, -131.4, -128.2], [-134.5, -132.95, -131.4, -129.85, -128.3]),
  longFront(), // north front
  { gable: ROOF.north, rake: true, motifs: [-128.2, -131.4, -134.6], openings: [-128.2, -131.4, -134.6].flatMap((on) => plain(on)) },
  { top: roofY(ROOF.north, NORTH_WEST) - TUCK },
  bays([-142.77, -147.7, -152.63], 2.5), // west front, north half
  { gable: ROOF.cross, motifs: [-157.9, -162.9], openings: [-157.9, -162.9].flatMap(pairs) },
];

// Roof equipment: [x0, x1, z0, z1, height above the flat roof]
const EQUIPMENT = {
  north: [[-141.6, -138.2, -13.4, -8.4, 1.6], [-141.6, -138.2, -7.4, -2.6, 1.6], [-143.6, -142.3, -9.0, -3.0, 1.1], [-147.5, -145.0, -14.0, -11.4, 1.2], [-152.5, -149.0, -14.2, -11.6, 1.3]],
  south: [
    [-188.4, -173.6, -13.6, -12.2, 1.1], [-173.6, -172.2, -13.6, -4.0, 1.2], [-188.4, -178.5, -8.2, -6.8, 1.0], [-178.5, -177.1, -10.6, -5.4, 1.5], // ducts
    [-185.0, -181.5, -11.4, -9.2, 1.6], [-186.5, -183.5, -5.2, -3.0, 1.4], [-181.5, -179.3, -4.8, -3.0, 1.2], [-176.0, -174.4, -10.4, -7.6, 1.3],
  ],
};

// ---------- helpers ----------
const axisOf = ([from, to]) => (from[0] === to[0] ? 1 : 0); // the coordinate that changes along a wall
const lengthOf = ([from, to]) => Math.hypot(to[0] - from[0], to[1] - from[1]);
const wayOf = (run) => Math.sign(run[1][axisOf(run)] - run[0][axisOf(run)]);
const along = (run, on) => (on - run[0][axisOf(run)]) * wayOf(run); // meters from the wall's left end
const outOf = ([from, to]) => { const l = lengthOf([from, to]); return [(from[1] - to[1]) / l, 0, (to[0] - from[0]) / l]; };

// A wall's own axes: x along it from its left end, z out of it
const face = (b, [from, to]) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// A flat convex shape on a wall. points: [[along, y], ...]; out: meters in front of the wall
function flatShape(f, layer, points, out = 0, way = 1) {
  const p = ([s, y]) => [s, y, out, s, y];
  for (let i = 1; i < points.length - 1; i++) f.tri(layer, p(points[0]), p(points[i]), p(points[i + 1]), [0, 0, way]);
}

// A line of points moved out of the building by d, corners mitred
function outset(points, d) {
  const n = points.length, outward = (i) => { const [x, , z] = outOf([points[i], points[i + 1]]); return [x, z]; };
  return points.map(([x, z], i) => {
    const before = outward(Math.max(0, i - 1)), after = outward(Math.min(n - 2, i));
    const k = d / (1 + before[0] * after[0] + before[1] * after[1]);
    return [x + (before[0] + after[0]) * k, z + (before[1] + after[1]) * k];
  });
}

// Side i of the outline and the same side moved out, in two pieces where a door's stonework cuts it
function pieces(i, outer, door) {
  const run = [OUTLINE[i], OUTLINE[i + 1]], edge = [outer[i], outer[i + 1]];
  if (!door) return [{ run, edge }];
  const axis = axisOf(run), way = wayOf(run), at = (line, c) => line[0].map((v, k) => (k === axis ? c : v));
  const [c0, c1] = [door.on - way * door.half, door.on + way * door.half];
  return [
    { run: [run[0], at(run, c0)], edge: [edge[0], at(edge, c0)] },
    { run: [at(run, c1), run[1]], edge: [at(edge, c1), edge[1]] },
  ];
}

// A wall with those of the openings whose middle lies between its bottom and top
function clad(b, layer, run, y0, y1, openings = []) {
  const placed = openings.filter((o) => o.y + o.h / 2 > y0 && o.y + o.h / 2 < y1).map((o) => ({ reveal: layer, ...o, at: along(run, o.on) }));
  wall(b, layer, ...run, y0, y1, placed);
}

const level = (b, layer, [p, q], [op, oq], y, up) => b.quad(layer, [p[0], y, p[1], ...p], [q[0], y, q[1], ...q], [oq[0], y, oq[1], ...oq], [op[0], y, op[1], ...op], [0, up, 0]);

// A band round the outer walls, `out` proud of them. thin: only its front is drawn
function band(b, layer, { y0, y1, out }, { thin = false, leave = () => false } = {}) {
  const outer = outset(OUTLINE, out), last = SIDES.length - 1;
  SIDES.forEach((side, i) => {
    if (leave(side)) return;
    const [{ run, edge }] = pieces(i, outer), [p, q] = edge, n = outOf(run);
    b.quad(layer, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], n);
    if (thin) return;
    level(b, layer, run, edge, y1, 1);
    level(b, layer, run, edge, y0, -1);
    // Its two ends beside the slot
    for (const [k, here, way] of [[0, i === 0, -1], [1, i === last, 1]]) {
      const w = run[k], o = edge[k];
      if (here) b.quad(layer, [w[0], y0, w[1]], [o[0], y0, o[1]], [o[0], y1, o[1]], [w[0], y1, w[1]], [way * n[2], 0, -way * n[0]]);
    }
  });
}

// ---------- ornament, in a wall's own axes ----------
// One small blind arch of the frieze: its middle s, the frieze's lower edge y there
function blindArch(f, s, y) {
  const { w, foot, h } = BLIND, r = w / 2, low = y + foot, spring = low + h - r;
  const arc = [0, 1, 2, 3, 4].map((i) => [s + Math.cos((i / 4) * Math.PI) * r, spring + Math.sin((i / 4) * Math.PI) * r]);
  flatShape(f, 'brownBrick', [[s - r, low], [s + r, low], ...arc], FRIEZE.out + 0.015);
}
function blindArches(f, length, lowAt) {
  const n = Math.max(1, Math.round(length / BLIND.gap)), step = length / n;
  for (const s of spread(n, 0, length)) blindArch(f, s, lowAt(s));
  for (let i = 1; i < n; i++) {
    const s = step * i, y = lowAt(s);
    f.box(STONE, s - 0.07, s + 0.07, y, y + 0.15, FRIEZE.out, FRIEZE.out + 0.07, { skip: 'back', bottom: true });
  }
}

// The frieze climbing a gable. top(s): the tiles' height; mid: the ridge's place
function rake(f, length, mid, top) {
  const { y0: foot, out } = FRIEZE, low = top(mid) - RAKE, high = (s) => top(s) - TUCK;
  for (const [end, way] of [[0, -1], [length, 1]]) {
    const past = end + way * out; // round the corner, to meet the next wall's frieze
    flatShape(f, STONE, [[mid, low], [end, foot], [end, high(end)], [mid, high(mid)]], out);
    flatShape(f, STONE, [[end, foot], [past, foot], [past, high(end)], [end, high(end)]], out);
    f.quad(STONE, [mid, low, 0], [end, foot, 0], [end, foot, out], [mid, low, out], [0, -1, 0]);
    f.quad(STONE, [end, foot, 0], [past, foot, 0], [past, foot, out], [end, foot, out], [0, -1, 0]);
    f.quad(STONE, [past, foot, 0], [past, foot, out], [past, high(end), out], [past, high(end), 0], [way, 0, 0]);
  }
  blindArches(f, length, (s) => top(s) - RAKE);
}

// The outline of a diamond in the patterned band
function diamond(f, s) {
  const y = 10.525, ring = (k) => [[0.45, 0], [0, 0.24], [-0.45, 0], [0, -0.24]].map(([a, c]) => [s + a * k, y + c * k, 0.02]);
  const outer = ring(1), inner = ring(0.68);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f.quad('heritageBrick', outer[i], outer[j], inner[j], inner[i], [0, 0, 1]); }
}

// Half a ring standing on height y, `out` proud. edges: also draw its outer and inner rims
function halfRing(f, layer, s, y, r0, r1, out, edges = false, n = 12) {
  const p = (i, r, t) => [s + Math.cos((i / n) * Math.PI) * r, y + Math.sin((i / n) * Math.PI) * r, t];
  for (let i = 0; i < n; i++) {
    const m = ((i + 0.5) / n) * Math.PI, away = [Math.cos(m), Math.sin(m), 0];
    f.quad(layer, p(i, r0, out), p(i, r1, out), p(i + 1, r1, out), p(i + 1, r0, out), [0, 0, 1]);
    if (!edges) continue;
    f.quad(layer, p(i, r1, 0), p(i + 1, r1, 0), p(i + 1, r1, out), p(i, r1, out), away);
    f.quad(layer, p(i, r0, 0), p(i + 1, r0, 0), p(i + 1, r0, out), p(i, r0, out), away.map((v) => -v));
  }
}

// A round plate on a wall
function plate(f, layer, s, y, r, out, sides = 20) {
  const p = (i, t) => [s + Math.cos((i / sides) * 2 * Math.PI) * r, y + Math.sin((i / sides) * 2 * Math.PI) * r, t];
  for (let i = 0; i < sides; i++) {
    const m = ((i + 0.5) / sides) * 2 * Math.PI;
    f.tri(layer, [s, y, out], p(i, out), p(i + 1, out), [0, 0, 1]);
    f.quad(layer, p(i, 0), p(i + 1, 0), p(i + 1, out), p(i, out), [Math.cos(m), Math.sin(m), 0]);
  }
}

// Flat stone jambs and a lintel round a square opening
function jambs(f, layer, s, { w, top, half }, upper, out = 0.1) {
  f.box(layer, s - half, s - w / 2, START, top, 0, out, { skip: 'back top' });
  f.box(layer, s + w / 2, s + half, START, top, 0, out, { skip: 'back top' });
  f.box(layer, s - half, s + half, top, upper, 0, out, { skip: 'back', bottom: true });
}

// ---------- the outer walls ----------
function outerWall(b, side, i, baseLine) {
  const { openings = [], low = [], motifs = [], ground = BRICK, door, gable } = side;
  const run = [OUTLINE[i], OUTLINE[i + 1]], length = lengthOf(run), f = face(b, run);
  const top = gable ? gable.eave - 0.2 : side.top ?? ROOF.north.eave - TUCK;

  // The base course stands proud, with the basement windows; the brick starts above it
  for (const { run: r, edge } of pieces(i, baseLine, door)) {
    clad(b, BASE_STONE, edge, START, BASE_TOP, low);
    level(b, BASE_STONE, r, edge, BASE_TOP, 1);
    clad(b, ground, r, BASE_TOP, GROUND_TOP, openings);
  }
  clad(b, BRICK, run, GROUND_TOP, SECOND_TOP, openings);
  clad(b, BRICK, run, SECOND_TOP, top, openings);
  if (door) doorway(b, f, run, ground, door);

  for (const o of openings.filter((p) => p.arch)) {
    const s = along(run, o.on), r = o.w / 2, spring = o.y + o.h - r;
    halfRing(f, 'brickPlain', s, spring, r, r + 0.4, 0.03, false, 8);
    for (const way of [-1, 1]) f.box(STONE, ...[s + way * r, s + way * (r + 0.45)].sort((p, q) => p - q), 4.25, 4.55, 0, 0.06, { skip: 'back', bottom: true });
  }
  for (const on of motifs) diamond(f, along(run, on));
  if (!gable) { blindArches(f, length, () => FRIEZE.y0); return; }

  // The pointed top
  const mid = along(run, gable.mid), roof = (s) => gable.ridge - ((gable.ridge - gable.eave) / gable.half) * Math.abs(s - mid);
  flatShape(f, BRICK, [[mid, top], [length, top], [length, roof(length) - TUCK], [mid, roof(mid) - TUCK]]);
  flatShape(f, BRICK, [[0, top], [mid, top], [mid, roof(mid) - TUCK], [0, roof(0) - TUCK]]);
  if (side.rake) rake(f, length, mid, roof);
  else blindArches(f, length, () => FRIEZE.y0);
  if (side.plaque) {
    plate(f, STONE, mid, 14.9, 0.65, 0.06);
    plate(f, 'brownBrick', mid, 14.9, 0.5, 0.075);
    plate(f, STONE, mid, 14.9, 0.3, 0.09);
  }
}

// The strip of wall with a doorway in it, and its stonework
function doorway(b, f, run, layer, d) {
  const axis = axisOf(run), way = wayOf(run), at = (c) => run[0].map((v, k) => (k === axis ? c : v));
  const strip = [at(d.on - way * d.half), at(d.on + way * d.half)], s = along(run, d.on);
  if (d.closed) {
    clad(b, layer, strip, START, GROUND_TOP, [shut(d.on, d.w, d.top)]);
    jambs(f, BASE_STONE, s, d, d.top + 0.35);
    return;
  }
  const y = d.floor || SUNK;
  clad(b, layer, strip, SUNK, GROUND_TOP, [{ on: d.on, w: d.w, y, h: (d.crown ?? d.top) - y, arch: d.crown ? 'round' : undefined, depth: d.z - d.inner, fill: null, reveal: STONE }]);
  recess(b, d);
  if (d.hood) hood(f, s, d);
  else archway(f, s, d);
}

// The northeast and southeast doors: a round hood on two blocks over a flat stone surround
function hood(f, s, d) {
  const spring = 4.1, r = 1.75;
  jambs(f, STONE, s, d, spring);
  for (const way of [-1, 1]) f.box(STONE, ...[s + way * 1.12, s + way * (r + 0.07)].sort((p, q) => p - q), spring - 0.24, spring, 0, 0.3, { skip: 'back', bottom: true });
  halfRing(f, STONE, s, spring, 1.42, r, 0.28, true);
  halfRing(f, 'brickPlain', s, spring, 1.12, 1.42, 0.04);
  halfRing(f, STONE, s, spring, 0.01, 1.12, 0.05);
  halfRing(f, 'brownBrick', s, spring, 0.72, 0.8, 0.065); // the carving, much simplified
  halfRing(f, 'brownBrick', s, spring, 0.2, 0.28, 0.065);
}

// The cross wing's portal: a stone band round the arch, glass in its head above the recess's ceiling
function archway(f, s, d) {
  const ring = (wider) => openingOutline({ at: s, y: SUNK, w: d.w + wider * 2, h: d.crown + wider - SUNK, arch: 'round' });
  const inner = ring(0), outer = ring(d.half - d.w / 2), out = 0.12, p = ([a, y], t) => [a, y, t];
  for (let i = 1; i < inner.length; i++) {
    const j = (i + 1) % inner.length, away = [(inner[i][0] + inner[j][0]) / 2 - s, Math.max(0, (inner[i][1] + inner[j][1]) / 2 - (d.crown - d.w / 2)), 0];
    f.quad(BASE_STONE, p(inner[i], out), p(outer[i], out), p(outer[j], out), p(inner[j], out), [0, 0, 1]);
    f.quad(BASE_STONE, p(outer[i], 0), p(outer[j], 0), p(outer[j], out), p(outer[i], out), away);
    f.quad(BASE_STONE, p(inner[i], 0), p(inner[j], 0), p(inner[j], out), p(inner[i], out), away.map((v) => -v));
  }
  // Where the arch's first straight piece passes the ceiling
  const back = d.inner - d.z, arc = inner.slice(2), spring = arc[0][1], reach = (d.top - spring) / (arc[1][1] - spring);
  const half = d.w / 2 + (arc[1][0] - arc[0][0]) * reach;
  flatShape(f, 'glassLight', [[s - half, d.top], [s + half, d.top], ...arc.slice(1, -1)], back);
  for (const a of [-0.5, 0, 0.5]) f.quad(FRAME, [s + a - 0.03, d.top, back + 0.04], [s + a + 0.03, d.top, back + 0.04], [s + a + 0.03, d.crown - 0.2, back + 0.04], [s + a - 0.03, d.crown - 0.2, back + 0.04], [0, 0, 1]);
  // The back of the wall beside the arch, seen from inside the recess
  for (const way of [-1, 1]) flatShape(f, STONE, [[s + (way * d.w) / 2, spring], [s + (way * d.w) / 2, d.top], [s + way * half, d.top]], back, -1);
}

// The space behind a doorway, closed all round but for the opening
function recess(b, { on, w, z, inner, x0, x1, back, floor, top, crown }) {
  const y0 = floor ? floor - 0.02 : START, room = rectangle(x0, x1, back, inner);
  wall(b, STONE, [x0, inner], [x0, back], y0, top);
  wall(b, STONE, [x1, back], [x1, inner], y0, top);
  clad(b, STONE, [[x0, back], [x1, back]], y0, top, [shut((x0 + x1) / 2, crown ? 2.2 : 1.8, floor + 2.5, floor || START)]);
  wall(b, STONE, [x1, inner], [on + w / 2, inner], y0, top);
  wall(b, STONE, [on - w / 2, inner], [x0, inner], y0, top);
  b.flat(BASE_STONE, room, floor || FLOOR);
  if (!floor) b.flat(BASE_STONE, rectangle(on - w / 2, on + w / 2, inner, z), FLOOR); // a raised floor has its sill here
  b.flat(STONE, room, top, -1);
}

function southeastSteps(b) {
  const S = STEPS, z = SOUTHEAST.z;
  b.box(BASE_STONE, S.x0, S.x1, START, S.top, z, S.landing, { skip: 'back left right' });
  b.stairs(BASE_STONE, S.x0, S.x1, S.landing, (S.top * 2) / 3, { steps: 2, run: S.run });
  for (const [x0, x1] of CHEEKS) b.box(BASE_STONE, x0, x1, START, CHEEK_TOP, z, S.end, { skip: 'back' });
  b.sign('EARTH SCIENCES', [SOUTHEAST.on - 1.15, z + 0.1], [SOUTHEAST.on + 1.15, z + 0.1], 3.48, 3.82, '#4A463F');
}

function westPorch(b) {
  const { x0, x1, z, top, door } = WEST_PORCH;
  clad(b, BASE_STONE, [[x1, z], [x0, z]], START, top, [shut(door, 1.6, 2.6)]);
  wall(b, BASE_STONE, [x0, z], [x0, WEST.z0], START, top);
  b.flat(BASE_STONE, rectangle(x0, x1, z, WEST.z0), top);
}

// ---------- the slot in the west front, the inner roofs and the light well ----------
function slot(b) {
  const { x0, x1, z0, z1 } = SLOT, cross = (x) => roofY(ROOF.cross, x) - TUCK, west = (z) => roofY(ROOF.west, z) - TUCK;
  // North side: the cross wing, up to its tiles
  wall(b, BRICK, [x1, z0], [x1, z1], START, cross(x1));
  // End: the cross wing again, over the west range's tiles at its south corner
  const seam = roofY(ROOF.west, z1) - 0.2, end = [[x1, z1], [CROSS.x0, z1]];
  clad(b, BRICK, [[x1, z1], [x0, z1]], START, seam, [SLOT_DOOR]);
  flatShape(face(b, end), BRICK, [[0, seam], [x1 - CROSS.x0, seam], [x1 - CROSS.x0, cross(CROSS.x0)], [0, cross(x1)]]);
  // South side: the west range's end, under its slopes
  const run = [[x0, z1], [x0, z0]], square = ROOF.west.eave - 0.2, mid = z1 - ROOF.west.mid;
  wall(b, BRICK, ...run, START, square);
  flatShape(face(b, run), BRICK, [[0, square], [z1 - z0, square], [z1 - z0, west(z0)], [mid, west(ROOF.west.mid)], [0, west(z1)]]);
  b.flat('gravel', rectangle(x0, x1, z0, z1), FLOOR);
  // The cut ends of the base course on both sides
  for (const [x, way] of [[x0, 1], [x1, -1]]) {
    const z = z0 - BASE_OUT;
    b.quad(BASE_STONE, [x, START, z0], [x, START, z], [x, BASE_TOP, z], [x, BASE_TOP, z0], [way, 0, 0]);
  }
}

function middle(b) {
  const { x0, x1 } = CROSS, W = WELL, top = ROOF.north.eave - TUCK, wing = ROOF.cross.eave - TUCK;
  const [inner, outer] = [WEST.z1, EAST.z0]; // the flat roofs lie between these
  // The ranges' walls above the flat roofs
  wall(b, BRICK, [NORTH.x0, inner], [NORTH.x0, outer], FLAT.north, top);
  wall(b, BRICK, [NORTH.x0, outer], [x1, outer], FLAT.north, top);
  wall(b, BRICK, [x1, inner], [NORTH.x0, inner], FLAT.north, top);
  wall(b, BRICK, [SOUTH.x1, outer], [SOUTH.x1, inner], FLAT.south, top);
  wall(b, BRICK, [x0, outer], [SOUTH.x1, outer], FLAT.south, top);
  wall(b, BRICK, [SOUTH.x1, inner], [x0, inner], FLAT.south, top);
  // The cross wing's sides: above the ranges, above the flat roofs, and down into the well
  for (const [za, zb, y] of [[EAST.z1, outer, ATTIC], [outer, W.z1, FLAT.north], [W.z1, W.z0, START], [W.z0, inner, FLAT.north], [inner, WEST.z0, ATTIC]]) {
    wall(b, BRICK, [x1, za], [x1, zb], y, wing);
  }
  for (const [za, zb, y] of [[SLOT.z1, inner, ATTIC], [inner, outer, FLAT.south], [outer, EAST.south, ATTIC]]) wall(b, BRICK, [x0, za], [x0, zb], y, wing);
  // The well's other three sides
  wall(b, BRICK, [W.x0, W.z0], [W.x1, W.z0], START, FLAT.north);
  wall(b, BRICK, [W.x1, W.z0], [W.x1, W.z1], START, FLAT.north);
  wall(b, BRICK, [W.x1, W.z1], [W.x0, W.z1], START, FLAT.north);
  b.flat('gravel', rectangle(W.x0, W.x1, W.z0, W.z1), FLOOR);

  b.flat('gravel', [[NORTH.x0, outer], [NORTH.x0, inner], [x1, inner], [x1, W.z0], [W.x1, W.z0], [W.x1, W.z1], [x1, W.z1], [x1, outer]], FLAT.north);
  b.flat('gravel', rectangle(SOUTH.x1, x0, inner, outer), FLAT.south);
  for (const part of ['north', 'south']) for (const [xa, xb, za, zb, h] of EQUIPMENT[part]) b.box('white', xa, xb, FLAT[part], FLAT[part] + h, za, zb);
}

// ---------- roofs ----------
// One slope of a tile roof, with stone closing its underside, its eave and its
// ends. axis: the way the ridge runs ('x' or 'z'), from a0 to a1; low: the
// other coordinate at the lower edge; closed: which ends to close.
function slope(b, r, axis, a0, a1, low, closed = [true, true]) {
  const yLow = roofY(r, low), high = r.mid, yHigh = r.ridge;
  const p = (a, c, y, v = 0) => (axis === 'z' ? [c, y, a, a, v] : [a, y, c, a, v]);
  const n = (da, dy, dc) => (axis === 'z' ? [dc, dy, da] : [da, dy, dc]);
  const out = Math.sign(low - high), long = Math.hypot(low - high, yHigh - yLow), t = TILE_EDGE;
  b.quad('roof', p(a0, low, yLow, -long), p(a1, low, yLow, -long), p(a1, high, yHigh), p(a0, high, yHigh), n(0, 1, out));
  b.quad(BASE_STONE, p(a0, low, yLow - t), p(a1, low, yLow - t), p(a1, high, yHigh - t), p(a0, high, yHigh - t), n(0, -1, -out));
  b.quad(BASE_STONE, p(a0, low, yLow - t), p(a1, low, yLow - t), p(a1, low, yLow), p(a0, low, yLow), n(0, 0, out));
  [[a0, -1], [a1, 1]].forEach(([a, way], i) => {
    if (closed[i]) b.quad(BASE_STONE, p(a, low, yLow - t), p(a, low, yLow), p(a, high, yHigh), p(a, high, yHigh - t), n(way, 0, 0));
  });
}

// All four ranges' ridges are equally high, so slopes that run on into each other
// under the higher tiles leave clean valleys. The east and west ranges' roofs end
// against the cross wing and at the ridges of the north and south ranges.
function roofs(b) {
  const o = OVERHANG, R = ROOF, C = CROSS, S = SLOT;
  for (const [r, m] of [[R.north, NORTH], [R.south, SOUTH]]) for (const eave of [m.x0 - o, m.x1 + o]) slope(b, r, 'z', m.z0 - o, m.z1 + o, eave);
  for (const eave of [EAST.z0 - o, EAST.z1 + o]) {
    slope(b, R.east, 'x', C.x1, R.north.mid, eave, [true, false]);
    slope(b, R.east, 'x', R.south.mid, C.x0, eave, [false, true]);
  }
  for (const eave of [WEST.z0 - o, WEST.z1 + o]) slope(b, R.west, 'x', C.x1, R.north.mid, eave, [true, false]);
  slope(b, R.west, 'x', R.south.mid, S.x0 + SLOT_EDGE, WEST.z0 - o, [false, true]); // as far as the slot
  slope(b, R.west, 'x', R.south.mid, C.x0, WEST.z1 + o, [false, true]);
  slope(b, R.west, 'x', C.x0, S.x0 + SLOT_EDGE, S.z1, [false, true]); // the strip between the wing and the slot
  // The cross wing: its south slope stops short along the slot
  slope(b, R.cross, 'z', C.z0 - o, C.z1 + o, C.x1 + o);
  slope(b, R.cross, 'z', S.z1 - SLOT_EDGE, C.z1 + o, C.x0 - o);
  slope(b, R.cross, 'z', C.z0 - o, S.z1 - SLOT_EDGE, S.x1 - SLOT_EDGE, [true, false]);
}

// ---------- walking ----------
// A doorway's corners along its front wall, from low x to high x
const notch = ({ on, w, z, inner, x0, x1, back }) => [
  [on - w / 2, z], [on - w / 2, inner], [x0, inner], [x0, back], [x1, back], [x1, inner], [on + w / 2, inner], [on + w / 2, z],
].filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.01); // the portal's recess is no wider than its opening
const opening = (d) => [d.on - d.w / 2, d.on + d.w / 2, d.inner, d.z], room = (d) => [d.x0, d.x1, d.back, d.inner];

// Closed blocks at the outer face of the walls, side by side on the ground. The
// pitched roofs are blocked in three steps each.
function collision(b) {
  const N = NORTH, S = SOUTH, C = CROSS, W = WELL, eave = ROOF.north.eave, wing = ROOF.cross.eave;
  const block = (points, y1, y0) => ringSolid(b, points, y0, y1), box = (x0, x1, z0, z1, y1, y0) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const over = (d, y1) => [box(...opening(d), y1, d.top), box(...room(d), y1, d.top)];
  const steps = (r, make) => [0, 1, 2].flatMap((i) => {
    const half = r.half * (1 - i / 3), y = (k) => r.eave + ((r.ridge - r.eave) * k) / 3;
    return make(r.mid - half, r.mid + half, y(i + 1), y(i));
  });
  return [
    block([[N.x0, N.z1], ...notch(NORTHEAST), [N.x1, N.z1], [N.x1, N.z0], [NORTH_WEST, N.z0], [NORTH_WEST, WEST.z0], [N.x0, WEST.z0]], eave),
    block([[S.x0, S.z1], ...notch(SOUTHEAST), [S.x1, S.z1], [S.x1, WEST.z0], [SOUTH_WEST, WEST.z0], [SOUTH_WEST, S.z0], [S.x0, S.z0]], eave),
    block([[C.x0, C.z1], ...notch(PORTAL), [C.x1, C.z1], [C.x1, C.z0], [SLOT.x1, C.z0], [SLOT.x1, SLOT.z1], [C.x0, SLOT.z1]], wing),
    ...over(NORTHEAST, eave), ...over(SOUTHEAST, eave), ...over(PORTAL, wing),
    box(C.x1, N.x0, EAST.z0, EAST.z1, eave), box(S.x1, C.x0, EAST.z0, EAST.south, eave), box(C.x1, N.x0, WEST.z0, WEST.z1, eave),
    block([[S.x1, WEST.z0], [SLOT.x0, WEST.z0], [SLOT.x0, SLOT.z1], [C.x0, SLOT.z1], [C.x0, WEST.z1], [S.x1, WEST.z1]], eave),
    // The flat roofs, the northern one round the light well
    box(S.x1, C.x0, WEST.z1, EAST.z0, FLAT.south),
    box(C.x1, N.x0, WEST.z1, W.z0, FLAT.north), box(W.x1, N.x0, W.z0, EAST.z0, FLAT.north), box(W.x0, W.x1, W.z1, EAST.z0, FLAT.north),
    ...['north', 'south'].flatMap((part) => EQUIPMENT[part].map(([x0, x1, z0, z1, h]) => box(x0, x1, z0, z1, FLAT[part] + h, FLAT[part]))),
    box(WEST_PORCH.x0, WEST_PORCH.x1, WEST_PORCH.z, WEST.z0, WEST_PORCH.top),
    ...CHEEKS.map(([x0, x1]) => box(x0, x1, SOUTHEAST.z, STEPS.end, CHEEK_TOP)),
    ...steps(ROOF.north, (x0, x1, y1, y0) => [box(x0, x1, N.z0, N.z1, y1, y0)]),
    ...steps(ROOF.south, (x0, x1, y1, y0) => [box(x0, x1, S.z0, S.z1, y1, y0)]),
    ...[ROOF.east, ROOF.west].flatMap((r) => steps(r, (z0, z1, y1, y0) => [box(C.x1, N.x0, z0, z1, y1, y0), box(S.x1, C.x0, z0, z1, y1, y0)])),
    ...steps(ROOF.cross, (x0, x1, y1, y0) => [box(x0, x1, SLOT.z1, C.z1, y1, y0), box(Math.max(x0, SLOT.x1), x1, C.z0, SLOT.z1, y1, y0)]),
  ];
}

function passages(b) {
  const go = (name, from, to, y = 0, kind = 'open') => passage(b, `Zumberge Hall, ${name}`, from, to, y, kind);
  const slotX = (SLOT.x0 + SLOT.x1) / 2, slotEnd = SLOT.z1 - 0.42;
  return [
    ...[['northeast', NORTHEAST], ['middle east', PORTAL]].flatMap(([name, d]) => [
      go(`${name} recess`, [d.on, d.z + 1.2], [d.on, d.back + 0.42]),
      go(`${name} doors`, [d.on, d.back + 0.42], [d.on, d.back - 1.2], 0, 'blocked'),
    ]),
    go('southeast steps and recess', [SOUTHEAST.on, STEPS.foot + 0.4], [SOUTHEAST.on, SOUTHEAST.back + 0.42], STEPS.top / 2), // half its height, within a step of both ends
    go('southeast doors', [SOUTHEAST.on, SOUTHEAST.back + 0.42], [SOUTHEAST.on, SOUTHEAST.back - 1.2], STEPS.top, 'blocked'),
    go('west slot', [slotX, SLOT.z0 - 1.2], [slotX, slotEnd]),
    go('west slot door', [slotX, slotEnd], [slotX, SLOT.z1 + 1.2], 0, 'blocked'),
    go('northwest door', [WEST_PORCH.door, WEST_PORCH.z - 1.2], [WEST_PORCH.door, WEST.z0 + 1.2], 0, 'blocked'),
    go('southwest door', [WEST_DOOR.on, SOUTH.z0 - 1.2], [WEST_DOOR.on, SOUTH.z0 + 1.2], 0, 'blocked'),
  ];
}

export function buildZumberge({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const baseLine = outset(OUTLINE, BASE_OUT);
  SIDES.forEach((side, i) => outerWall(b, side, i, baseLine));
  band(b, STONE, STRING);
  band(b, STONE, LINTEL);
  band(b, STONE, FRIEZE, { leave: (side) => side.rake });
  for (const line of PATTERN_LINES) band(b, 'heritageBrick', line, { thin: true });
  southeastSteps(b);
  westPorch(b);
  slot(b);
  middle(b);
  roofs(b);

  const S = STEPS, C = CROSS, eave = ROOF.north.eave;
  const scene = (points) => points.map(([x, z]) => b.toScene(x, z)), box = (x0, x1, z0, z1) => scene(rectangle(x0, x1, z0, z1));
  const whole = scene(WHOLE), se = SOUTHEAST;
  return {
    height: ROOF.cross.ridge,
    collision: collision(b),
    // The other recesses and the slot are level with the ground. Rings overlap a little, so no seam is left.
    walk: [
      { ring: box(...room(se)), y: S.top },
      { ring: box(se.on - se.w / 2, se.on + se.w / 2, se.inner - 0.1, se.z + 0.1), y: S.top },
      { ring: box(S.x0, S.x1, se.z, S.landing), y: S.top },
      { ring: box(S.x0, S.x1, S.landing - 0.05, S.foot), ramp: { from: b.toScene(se.on, S.foot), to: b.toScene(se.on, S.landing), y0: 0, y1: S.top } },
    ],
    ceilings: [NORTHEAST, SOUTHEAST, PORTAL].flatMap((d) => [opening(d), room(d)].map((r) => ({ ring: box(...r), height: d.top }))),
    // The whole outline first, so no surveyed tree stands inside it, however short
    roofs: [
      { height: 0.1, ring: whole },
      ...[NORTH, SOUTH].map((m) => ({ height: eave, ring: box(m.x0, m.x1, m.z0, m.z1) })),
      ...[[EAST.z0, EAST.z1], [WEST.z0, WEST.z1]].flatMap(([z0, z1]) => [[C.x1, NORTH.x0], [SOUTH.x1, C.x0]].map(([x0, x1]) => ({ height: eave, ring: box(x0, x1, z0, z1) }))),
      { height: ROOF.cross.eave, ring: scene([[C.x0, C.z1], [C.x1, C.z1], [C.x1, C.z0], [SLOT.x1, C.z0], [SLOT.x1, SLOT.z1], [C.x0, SLOT.z1]]) },
    ],
    // No grass or trees on the steps, in the recesses, in the slot or in the well
    paved: [box(S.x0, S.x1, se.z, S.end), ...[NORTHEAST, SOUTHEAST, PORTAL].flatMap((d) => [box(...opening(d)), box(...room(d))]), box(SLOT.x0, SLOT.x1, SLOT.z0, SLOT.z1), box(WELL.x0, WELL.x1, WELL.z0, WELL.z1)],
    passages: passages(b),
    minimap: [whole],
  };
}
