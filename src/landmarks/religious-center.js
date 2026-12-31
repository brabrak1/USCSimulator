// University Religious Center (USC code URC): four flat-roofed two-story wings
// round an open court. The court is ringed by covered galleries on slim posts,
// with a deck above the walk; three of the wings end in brick to the south, and
// a louvered canopy stands on white posts either side of the south wing.
//   * measured: the four outlines, the gallery posts' and doors' places (USC's
//     footprint and entrance points), the roofs' height (LiDAR, 7.4 m);
//   * read off photographs (reference/building-photos/usc-URC, usc-KDC/4-from-SE,
//     usc-MUS/6-from-N), good to about 0.5 m: the north windows, the battens, the
//     canopies, the cream walls beside them, the sign, the heights of the deck
//     and of the roof screens.
// Guesses:
//   * every wall facing the court: the north face's windows, left out near doors;
//   * the north wing's two ends and the south wing's north end, all blank;
//   * the south half of the east face, drawn like its north half;
//   * the windows' sill (0.4 m), hidden by shrubs;
//   * how far the deck runs, and its rail in the northwest gap;
//   * the stair's exact line and steps; the plan of the two roof screens;
//   * the size and spacing of the canopies' slats;
//   * the look of every door but the two in the brick ends, and all colors.
// Left out: the low steps and ramps up from the street (the model's ground is
// flat), a smaller second line on the sign, hedges, planters and furniture. The
// surveyed trees in the court and under the canopies stay. All doors are shut.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, railSolids, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'vivianBrick', PAINT = 'castStone', WHITE = 'offWhite', CLEAR = 'glassLight', DARK_GLASS = 'glass';
const METAL = 'darkFrame', GREY_DOOR = 'stuccoGrey', DOOR_LAYER = 'charcoal', SCREEN_LAYER = 'birnkrantPanel', FLAT = 'gravel';

// ---------- heights ----------
const GROUND = -0.02; // walls start 2 cm down: wall() leaves a strip that high under a door
const ROOF = 7.4, WALL_TOP = 7.2; // the walls end behind the roof's edge
const EDGE = { y0: 7.15, out: 0.05 };
const COVER_Y = 7.0; // underside of the galleries' roof
const DECK_Y = { under: 3.05, floor: 3.4, rail: 4.45 };
const BEAM_Y = 7.05; // underside of the canopies' beams, and the top of the cream walls
const SLAT = { y0: 7.15, y1: 7.27, w: 0.04, every: 0.25 };
const SCREEN_TOP = 8.6;

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Rings and
// lines run with the outside on their right (from x0 to x1 along an east face).
const T = 0.3; // the end walls' thickness; they reach past the long walls as fins
// zw, ze: the fins' faces; z0, z1: the long walls
const WEST = { x0: 289.93, x1: 305.07, zw: -110.45, z0: -110.16, z1: -102.76, ze: -102.45 };
const EAST = { x0: 289.97, x1: 305.15, zw: -81.25, z0: -80.94, z1: -73.54, ze: -73.23 };
const SOUTH = { x0: 279.05, x1: 290.24, zw: -95.8, z0: -95.45, z1: -88.24, ze: -87.88 }; // fins at its south end only
// The north wing lies the other way: xs, xn are its fins' faces, x0, x1 its long walls. Its fins reach only 0.12 m
const NORTH = { xs: 308.35, x0: 308.47, x1: 316.17, xn: 316.29, z0: -110.3, z1: -73.4, t: 0.24 };

const wingRing = ({ x0, x1, zw, z0, z1, ze }) => [
  [x0, ze], [x0 + T, ze], [x0 + T, z1], [x1 - T, z1], [x1 - T, ze], [x1, ze],
  [x1, zw], [x1 - T, zw], [x1 - T, z0], [x0 + T, z0], [x0 + T, zw], [x0, zw],
];
const WEST_RING = wingRing(WEST), EAST_RING = wingRing(EAST);
const SOUTH_RING = [
  [SOUTH.x0, SOUTH.ze], [SOUTH.x0 + T, SOUTH.ze], [SOUTH.x0 + T, SOUTH.z1], [SOUTH.x1, SOUTH.z1],
  [SOUTH.x1, SOUTH.z0], [SOUTH.x0 + T, SOUTH.z0], [SOUTH.x0 + T, SOUTH.zw], [SOUTH.x0, SOUTH.zw],
];
const N0 = NORTH.z0 + NORTH.t, N1 = NORTH.z1 - NORTH.t; // the inner faces of its end walls
const NORTH_RING = [
  [NORTH.xs, NORTH.z1], [NORTH.xn, NORTH.z1], [NORTH.xn, N1], [NORTH.x1, N1], [NORTH.x1, N0], [NORTH.xn, N0],
  [NORTH.xn, NORTH.z0], [NORTH.xs, NORTH.z0], [NORTH.xs, N0], [NORTH.x0, N0], [NORTH.x0, N1], [NORTH.xs, N1],
];

// The building's 3.65 m grid, where it carries posts, windows and battens
const LINES_X = [290.3, 293.95, 297.6, 301.2, 304.87], LINES_Z = [-99.16, -95.5, -91.85, -88.18, -84.53];
const NORTH_LINES = [-106.46, -102.81, ...LINES_Z, -80.88, -77.22], WING_LINES = LINES_X.slice(1, 4);

// The galleries' posts stand round the court. Two of them touch the south
// wing's corners and block as part of it; a third would be inside its end
const H = 0.075; // half a post
const [CX0, CX1] = [LINES_X[0], LINES_X.at(-1)], [CZ0, CZ1] = [LINES_Z[0], LINES_Z.at(-1)];
const RING_POSTS = LINES_X.flatMap((x) => LINES_Z.map((z) => ({ x, z })))
  .filter(({ x, z }) => x === CX0 || x === CX1 || z === CZ0 || z === CZ1)
  .filter(({ x, z }) => !(x === CX0 && z === LINES_Z[2]));
const joined = ({ x, z }) => x === CX0 && z !== CZ0 && z !== CZ1;
const COURT = { x0: CX0 + H, x1: CX1 - H, z0: CZ0 + H, z1: CZ1 - H }; // open to the sky: the roof ends at the posts' court side

const [P0, P1] = [LINES_Z[1], LINES_Z[3]]; // the two joined posts
const SOUTH_SOLID = [
  [SOUTH.x0, SOUTH.ze], [SOUTH.x0 + T, SOUTH.ze], [SOUTH.x0 + T, SOUTH.z1], [CX0 - H, SOUTH.z1],
  [CX0 - H, P1 + H], [CX0 + H, P1 + H], [CX0 + H, P1 - H], [SOUTH.x1, P1 - H],
  [SOUTH.x1, P0 + H], [CX0 + H, P0 + H], [CX0 + H, P0 - H], [CX0 - H, P0 - H],
  [CX0 - H, SOUTH.z0], [SOUTH.x0 + T, SOUTH.z0], [SOUTH.x0 + T, SOUTH.zw], [SOUTH.x0, SOUTH.zw],
];

// The gaps between the north wing and the other two are covered this far out
const GAP = { z0: -110.1, z1: -73.57 };
const WALL_X = { x0: 286.65 - H, x1: 286.65 + H }; // the cream walls and the beams over them

// The galleries' roof, with both south corners: fitted round the wings, open at the court
const COVER = [
  [WALL_X.x1, EAST.z0], [EAST.x0, EAST.z0], [EAST.x0, EAST.zw], [EAST.x0 + T, EAST.zw], [EAST.x0 + T, EAST.z0],
  [EAST.x1 - T, EAST.z0], [EAST.x1 - T, EAST.zw], [EAST.x1, EAST.zw], [EAST.x1, GAP.z1],
  [NORTH.xs, GAP.z1], [NORTH.xs, N1], [NORTH.x0, N1], [NORTH.x0, N0], [NORTH.xs, N0], [NORTH.xs, GAP.z0],
  [WEST.x1, GAP.z0], [WEST.x1, WEST.ze], [WEST.x1 - T, WEST.ze], [WEST.x1 - T, WEST.z1],
  [WEST.x0 + T, WEST.z1], [WEST.x0 + T, WEST.ze], [WEST.x0, WEST.ze], [WEST.x0, WEST.z1], [WALL_X.x1, WEST.z1],
  [WALL_X.x1, SOUTH.z0], [SOUTH.x1, SOUTH.z0], [SOUTH.x1, P0 + H], [COURT.x0, P0 + H],
  [COURT.x0, COURT.z0], [COURT.x1, COURT.z0], [COURT.x1, COURT.z1], [COURT.x0, COURT.z1],
  [COURT.x0, P1 - H], [SOUTH.x1, P1 - H], [SOUTH.x1, SOUTH.z1], [WALL_X.x1, SOUTH.z1],
];

// One straight flight against the east wing, climbing campus west to the deck
const STAIR = { x0: EAST.x1, x1: EAST.x1 + 1.2, top: -79.3, run: 0.28, risers: 20 };
STAIR.foot = STAIR.top + STAIR.run * (STAIR.risers - 1);

// The deck: the galleries and both gaps, cut round the stair
const DECK_END = CX0 - H;
const DECK = [
  [DECK_END, EAST.zw], [EAST.x0 + T, EAST.zw], [EAST.x0 + T, EAST.z0], [EAST.x1 - T, EAST.z0], [EAST.x1 - T, EAST.zw], [EAST.x1, EAST.zw],
  [EAST.x1, STAIR.top], [STAIR.x1, STAIR.top], [STAIR.x1, GAP.z1],
  [NORTH.xs, GAP.z1], [NORTH.xs, N1], [NORTH.x0, N1], [NORTH.x0, N0], [NORTH.xs, N0], [NORTH.xs, GAP.z0],
  [WEST.x1, GAP.z0], [WEST.x1, WEST.ze], [WEST.x1 - T, WEST.ze], [WEST.x1 - T, WEST.z1],
  [WEST.x0 + T, WEST.z1], [WEST.x0 + T, WEST.ze], [DECK_END, WEST.ze],
  [DECK_END, COURT.z0], [COURT.x1, COURT.z0], [COURT.x1, COURT.z1], [DECK_END, COURT.z1],
];

// Its rails: between the posts, across its open ends and beside the stair
const between = (lines) => lines.slice(1).map((v, i) => [lines[i] + H, v - H]);
const RAILS = [
  ...between(LINES_X).flatMap(([a, c]) => [CZ0, CZ1].map((z) => [[a, z], [c, z]])),
  ...between(LINES_Z).map(([a, c]) => [[CX1, a], [CX1, c]]),
  [[CX0, WEST.z1 + 0.02], [CX0, CZ0 - H]], [[CX0, CZ1 + H], [CX0, EAST.z0 - 0.02]],
  [[WEST.x1 + 0.02, GAP.z0 + 0.05], [NORTH.xs - 0.02, GAP.z0 + 0.05]],
  [[STAIR.x1 + 0.05, GAP.z1 - 0.05], [NORTH.xs - 0.02, GAP.z1 - 0.05]],
  [[STAIR.x1 + 0.05, STAIR.top], [STAIR.x1 + 0.05, GAP.z1 - 0.08]],
];

// The canopies. line: the outer beam's middle; wing: the south wing's wall;
// post: the one in the middle of the front, where the cream wall also ends
const FRONT = 279.43; // 3 cm north of the grid line, clear of the south wing's fins
const canopy = (line, wing, post) => {
  const out = Math.sign(line - wing), inner = line - out * H; // the outer beam's near side
  const across = [Math.min(inner, wing), Math.max(inner, wing)];
  return {
    ring: rectangle(FRONT - H, WALL_X.x1, Math.min(line + out * H, wing), Math.max(line + out * H, wing)),
    posts: [{ x: FRONT, z: line }, { x: 283.0, z: line }, { x: FRONT, z: post }],
    beams: [[FRONT - H, WALL_X.x1, line - H, line + H], ...[FRONT, 283.0, 286.65].map((x) => [x - H, x + H, ...across])],
    slats: { x: [[FRONT + H, 283.0 - H], [283.0 + H, WALL_X.x0]], z: across },
    wall: [WALL_X.x0, WALL_X.x1, Math.min(line + out * H, post), Math.max(line + out * H, post)],
  };
};
const CANOPIES = [canopy(-102.76, SOUTH.z0, -99.1), canopy(-80.9, SOUTH.z1, -84.53)];

const SCREENS = [{ x0: 310.5, x1: 314.5, z0: -99.5, z1: -77 }, { x0: 291.5, x1: 301, z0: -79, z1: -75.5 }];

// ---------- windows and doors ----------
const WINDOW = { y0: 0.4, y1: 7.1, half: 1.0, end: 0.95, mullion: 0.06, depth: 0.1 };
const DARK_BAND = [2.8, 3.8]; // dark panes between the floors
const DOOR = { w: 0.95, h: 2.2, depth: 0.12, clear: 0.2 }; // clear: no window closer than this
// USC's entrance points, as places along their walls
const DOORS = {
  westEnd: -106.4, // 2134
  eastEnd: -77.18, // 2135
  eastFace: [298.19], // 2136
  westCourt: [298.07, 301.99], // 269, 270
  eastCourt: [298.18, 300.71], // 360, 272
  northCourt: [-107.0, -102.26, -98.6, -91.27, -85.15, -80.38], // 271, 2133, 276, 275, 274, 273
  southEast: 288.45, // 164
  southWest: 288.44, // 386
};

// ---------- helpers ----------
const sides = (points, closed = false) => points.slice(closed ? 0 : 1).map((p, i) => (closed ? [p, points[(i + 1) % points.length]] : [points[i], p]));
const span = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);

// One wall with axes of its own: x along it from its left end as seen from
// outside, z out of it. at: a plan coordinate -> meters from that end
function face(b, from, to) {
  const f = new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
  const axis = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]) ? 0 : 1;
  return { f, length: span(from, to), at: (v) => Math.abs(v - from[axis]) };
}
const rect = (f, layer, s0, s1, y0, y1, z, out = 1) => f.quad(layer, [s0, y0, z], [s1, y0, z], [s1, y1, z], [s0, y1, z], [0, 0, out]);
const flatWall = ({ f, length }, layer, openings = []) => wall(f, layer, [0, 0], [length, 0], GROUND, WALL_TOP, openings);

// An open line moved outward by d, its corners mitred
function outward(points, d) {
  const normal = (i) => { const [p, q] = [points[i], points[i + 1]], l = span(p, q); return [(p[1] - q[1]) / l, (q[0] - p[0]) / l]; };
  return points.map(([x, z], i) => {
    const m = normal(Math.max(i - 1, 0)), n = normal(Math.min(i, points.length - 2)), k = d / (1 + m[0] * n[0] + m[1] * n[1]);
    return [x + (m[0] + n[0]) * k, z + (m[1] + n[1]) * k];
  });
}

// The panes and white bars of one opening, set back in it
function panes(f, { s0, s1, posts }, y0, y1, rails) {
  const t = -WINDOW.depth, e = 0.05;
  for (const [layer, a, c] of [[CLEAR, y0, DARK_BAND[0]], [DARK_GLASS, ...DARK_BAND], [CLEAR, DARK_BAND[1], y1]]) rect(f, layer, s0, s1, a, c, t);
  for (const [a, c] of [[y0, y0 + e], [y1 - e, y1], ...rails.map((y) => [y - 0.03, y + 0.03])]) rect(f, WHITE, s0, s1, a, c, t + 0.02);
  for (const [a, c] of [[s0, s0 + e], [s1 - e, s1], ...posts]) rect(f, WHITE, a, c, y0, y1, t + 0.03);
}

// The strips of glass on one wall: a pair on each line, one inside each end,
// without any strip too close to a door
function windowStrips(length, lines, doors) {
  const w = WINDOW, clear = ([s0, s1]) => doors.every((d) => s1 + DOOR.clear <= d - DOOR.w / 2 || s0 - DOOR.clear >= d + DOOR.w / 2);
  const single = ([s0, s1]) => ({ s0, s1, posts: [] });
  const pairs = lines.flatMap((c) => {
    const kept = [[c - w.half, c - w.mullion], [c + w.mullion, c + w.half]].filter(clear);
    return kept.length === 2 ? [{ s0: c - w.half, s1: c + w.half, posts: [[c - w.mullion, c + w.mullion]] }] : kept.map(single);
  });
  return [...pairs, ...[[0.05, 0.05 + w.end], [length - 0.05 - w.end, length - 0.05]].filter(clear).map(single)];
}

// A painted wall with strip windows and doors, given by their places on the plan
function paintedWall(side, lines, doorsAt = []) {
  const { f, length, at } = side, doors = doorsAt.map(at), strips = windowStrips(length, lines.map(at), doors);
  flatWall(side, PAINT, [
    ...strips.map(({ s0, s1 }) => ({ at: (s0 + s1) / 2, w: s1 - s0, y: WINDOW.y0, h: WINDOW.y1 - WINDOW.y0, depth: WINDOW.depth, fill: null, reveal: PAINT })),
    ...doors.map((s) => ({ at: s, y: 0, w: DOOR.w, h: DOOR.h, depth: DOOR.depth, fill: DOOR_LAYER, reveal: PAINT })),
  ]);
  for (const strip of strips) panes(f, strip, WINDOW.y0, WINDOW.y1, [...DARK_BAND, 6.35]);
  for (const s of doors) doorGlass(f, s, 0.015 - DOOR.depth);
}
const doorGlass = (f, s, z) => rect(f, CLEAR, s - 0.33, s + 0.33, 1.15, 2.05, z);

// ---------- the four wings ----------
// Every edge of a ring is one wall; `special` draws some of them, by number
function walls(b, ring, brick, special) {
  sides(ring, true).forEach(([p, q], i) => {
    const side = face(b, p, q);
    if (special[i]) special[i](side);
    else flatWall(side, brick.includes(i) ? BRICK : PAINT);
  });
}

// A brick end with its tall grey door: the leaf below, a flat panel above
const brickEnd = (z) => (side) => {
  const s = side.at(z);
  flatWall(side, BRICK, [{ at: s, y: 0, w: 1.0, h: 7.0, depth: 0.08, fill: GREY_DOOR, reveal: BRICK }]);
  rect(side.f, METAL, s - 0.5, s + 0.5, 2.68, 2.72, -0.065);
};

// The east wing's blank east face: pale battens on the grid lines, one door
function battenWall(side) {
  const { f, at } = side, [door] = DOORS.eastFace.map(at), half = 0.06;
  flatWall(side, PAINT, [{ at: door, y: 0, w: DOOR.w, h: DOOR.h, depth: DOOR.depth, fill: DOOR_LAYER, reveal: PAINT }]);
  doorGlass(f, door, 0.015 - DOOR.depth);
  // The outer two stand against the fins
  for (const s of [half, ...WING_LINES.map(at), side.length - half]) f.box(WHITE, s - half, s + half, GROUND, EDGE.y0, 0, 0.02, { skip: 'back top' });
}

// The south wing's long faces: glass from end to end, three panes to a bay
const GLAZED = { x0: 279.42, x1: 290.18, y0: 0.1, y1: 7.0 };
const BAYS = [279.4, 283.0, 286.65, 290.3];
const MULLIONS = sides(BAYS).flatMap(([a, c]) => [0, 1, 2].map((k) => a + ((c - a) * k) / 3)).slice(1);
const glazedWall = (doorAt) => (side) => {
  const { f, at } = side, [s0, s1] = [at(GLAZED.x0), at(GLAZED.x1)].sort((p, q) => p - q), door = at(doorAt), half = DOOR.w / 2;
  flatWall(side, WHITE, [{ at: (s0 + s1) / 2, w: s1 - s0, y: GLAZED.y0, h: GLAZED.y1 - GLAZED.y0, depth: WINDOW.depth, fill: null, reveal: WHITE }]);
  panes(f, { s0, s1, posts: MULLIONS.map((x) => [at(x) - 0.03, at(x) + 0.03]) }, GLAZED.y0, GLAZED.y1, DARK_BAND);
  f.box(DOOR_LAYER, door - half, door + half, GROUND, DOOR.h, -WINDOW.depth, 0.02, { skip: 'back' }); // the door fills one pane's width
  doorGlass(f, door, 0.035);
};

function wings(b) {
  walls(b, WEST_RING, [0, 1, 9, 10], {
    2: (side) => paintedWall(side, WING_LINES, DOORS.westCourt),
    8: (side) => paintedWall(side, WING_LINES),
    11: brickEnd(DOORS.westEnd),
  });
  walls(b, EAST_RING, [0, 1, 9, 10], {
    2: battenWall,
    8: (side) => paintedWall(side, WING_LINES, DOORS.eastCourt),
    11: brickEnd(DOORS.eastEnd),
  });
  walls(b, SOUTH_RING, [0, 1, 5, 6, 7], { 2: glazedWall(DOORS.southEast), 4: glazedWall(DOORS.southWest) });
  walls(b, NORTH_RING, [], {
    3: (side) => paintedWall(side, NORTH_LINES),
    9: (side) => paintedWall(side, NORTH_LINES, DOORS.northCourt),
  });
  // The name, low on the south end toward the east. sign() stands 5 cm out, so
  // it starts 3 cm in; letters fill about half of a sign's height
  b.sign('UNIVERSITY RELIGIOUS CENTER', [SOUTH.x0 + 0.03, -92.3], [SOUTH.x0 + 0.03, -88.7], 1.33, 1.67, '#0E0C0B', true, 'sans');
}

// ---------- roofs ----------
// The thin white edge, wherever the galleries' roof does not meet the wall
const EDGE_LINES = [
  [[WEST.x1, GAP.z0], ...WEST_RING.slice(6), [WEST.x0, WEST.z1]],
  [[EAST.x0, EAST.z0], ...EAST_RING.slice(0, 6), [EAST.x1, GAP.z1]],
  [[WALL_X.x1, SOUTH.z0], ...SOUTH_RING.slice(5), ...SOUTH_RING.slice(0, 3), [WALL_X.x1, SOUTH.z1]],
  [[SOUTH.x1, P1 - H], [SOUTH.x1, P0 + H]],
  [[NORTH.xs, GAP.z1], ...NORTH_RING.slice(0, 8), [NORTH.xs, GAP.z0]],
];

function roofs(b) {
  for (const ring of [WEST_RING, EAST_RING, SOUTH_RING, NORTH_RING]) b.flat(FLAT, ring, ROOF);
  for (const line of EDGE_LINES) {
    const lip = sides(outward(line, EDGE.out));
    sides(line).forEach(([p, q], i) => {
      const [op, oq] = lip[i], { f, length } = face(b, op, oq);
      rect(f, WHITE, 0, length, EDGE.y0, ROOF, 0);
      for (const [y, up] of [[ROOF, 1], [EDGE.y0, -1]]) b.quad(WHITE, ...[p, q, oq, op].map(([x, z]) => [x, y, z]), [0, up, 0]);
    });
  }
  b.prism(WHITE, COVER, COVER_Y, ROOF, { capLayer: FLAT });
  b.flat(WHITE, COVER, COVER_Y, -1);
  // The ribbed screens round the roof equipment: dark grooves every 0.3 m
  for (const { x0, x1, z0, z1 } of SCREENS) {
    b.box(SCREEN_LAYER, x0, x1, ROOF, SCREEN_TOP, z0, z1);
    for (const [p, q] of sides(rectangle(x0, x1, z0, z1), true)) {
      const { f, length } = face(b, p, q), n = Math.round(length / 0.3);
      for (let i = 1; i < n; i++) rect(f, 'granite', (length * i) / n - 0.02, (length * i) / n + 0.02, ROOF, SCREEN_TOP, 0.012);
    }
  }
}

// ---------- galleries ----------
const post = (b, { x, z }, y0, y1) => b.box(WHITE, x - H, x + H, y0, y1, z - H, z + H, { skip: 'top' });

function galleries(b) {
  for (const p of RING_POSTS) {
    if (joined(p)) { post(b, p, GROUND, COVER_Y); continue; } // no deck there
    post(b, p, GROUND, DECK_Y.under);
    post(b, p, DECK_Y.floor, COVER_Y);
  }
  b.prism(WHITE, DECK, DECK_Y.under, DECK_Y.floor, { capLayer: 'paving' });
  b.flat(WHITE, DECK, DECK_Y.under, -1);

  const { floor, rail } = DECK_Y;
  for (const [p, q] of RAILS) {
    const { f, length } = face(b, p, q), n = Math.round(length / 0.14);
    for (const [y0, y1] of [[floor + 0.08, floor + 0.12], [rail - 0.05, rail]]) f.box(METAL, 0, length, y0, y1, -0.02, 0.02, { bottom: true });
    for (let i = 0; i <= n; i++) {
      const s = 0.01 + ((length - 0.02) * i) / n;
      for (const out of [1, -1]) rect(f, METAL, s - 0.01, s + 0.01, i % n ? floor + 0.1 : floor, rail - 0.03, 0, out);
    }
  }
}

function stair(b) {
  const { x0, x1, top, run, risers, foot } = STAIR, rise = DECK_Y.floor / risers;
  for (let i = 0; i < risers - 1; i++) { // closed down to the ground; its back shows under the deck
    b.box(METAL, x0, x1, GROUND, DECK_Y.floor - rise * (i + 1), top + run * i, top + run * (i + 1), { skip: i ? 'back left' : 'left' });
  }
  const x = x1 - 0.04, hand = (z) => 1.0 + (DECK_Y.floor * (foot - z)) / (foot - top);
  for (const n of [1, -1]) {
    b.quad(METAL, [x, hand(top) - 0.06, top], [x, hand(foot) - 0.06, foot], [x, hand(foot), foot], [x, hand(top), top], [n, 0, 0]);
    for (let i = 0; i < risers - 1; i++) {
      const z = top + run * (i + 0.5), low = DECK_Y.floor - rise * (i + 1);
      b.quad(METAL, [x, low, z - 0.012], [x, low, z + 0.012], [x, hand(z) - 0.03, z + 0.012], [x, hand(z) - 0.03, z - 0.012], [n, 0, 0]);
    }
  }
}

// ---------- canopies ----------
function canopies(b) {
  for (const { posts, beams, slats, wall: [x0, x1, z0, z1] } of CANOPIES) {
    for (const p of posts) post(b, p, GROUND, BEAM_Y);
    for (const [bx0, bx1, bz0, bz1] of beams) b.box(WHITE, bx0, bx1, BEAM_Y, ROOF, bz0, bz1, { bottom: true });
    const [from, to] = slats.z, n = Math.round((to - from) / SLAT.every);
    for (const [sx0, sx1] of slats.x) for (let i = 0; i < n; i++) {
      const z = from + ((to - from) * (i + 0.5)) / n;
      b.box(WHITE, sx0, sx1, SLAT.y0, SLAT.y1, z - SLAT.w / 2, z + SLAT.w / 2, { skip: 'left right', bottom: true });
    }
    b.box(PAINT, x0, x1, GROUND, BEAM_Y, z0, z1, { skip: 'top' }); // the cream wall
  }
}

// ---------- walking ----------
// The court, the galleries, both south entries and the ground under the
// canopies are open. Everything overhead blocks from its underside up.
function collision(b) {
  const around = ({ x, z }, y1) => boxSolid(b, x - H, x + H, z - H, z + H, -Infinity, y1);
  return [
    ...[WEST_RING, EAST_RING, NORTH_RING, SOUTH_SOLID].map((ring) => ringSolid(b, ring, -Infinity, ROOF)),
    ...RING_POSTS.filter((p) => !joined(p)).map((p) => around(p, COVER_Y)),
    boxSolid(b, STAIR.x0, STAIR.x1, STAIR.top, STAIR.foot, -Infinity, DECK_Y.floor), // not climbable
    ringSolid(b, DECK, DECK_Y.under, DECK_Y.floor),
    ...RAILS.flatMap((line) => railSolids(b, line, DECK_Y.floor, DECK_Y.rail, 0.05)),
    ringSolid(b, COVER, COVER_Y, ROOF),
    // The beams one by one: a solid over the whole canopy would clear the surveyed trees below it
    ...CANOPIES.flatMap((c) => [
      boxSolid(b, ...c.wall, -Infinity, BEAM_Y),
      ...c.posts.map((p) => around(p, BEAM_Y)),
      ...c.beams.map((beam) => boxSolid(b, ...beam, BEAM_Y, ROOF)),
    ]),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Religious Center, ${name}`, from, to, 0, kind);
  return [
    go('west canopy into the court', [283.5, -97.3], [292.2, -97.3]),
    go('east canopy into the court', [283.5, -86.4], [292.2, -86.4]),
    go('west entry beside the west wing', [288.33, -104.5], [288.33, -100.6]),
    go('east entry beside the east wing', [288.33, -79.2], [288.33, -83.2]),
    go('west gallery', [292, -101], [303.2, -101]),
    go('east gallery', [292, -82.8], [303.2, -82.8]),
    go('north gallery', [306.7, -107.5], [306.7, -83]),
    go('court, between two posts', [295.8, -101], [295.8, -97]),
    go('northwest gap', [306.7, -108], [306.7, -111.8]),
    go('northeast gap beside the stair', [307.35, -82], [307.35, -72.3]),
    go('west canopy, between two posts', [281.2, -104.2], [281.2, -98]),
    go('east canopy, front', [278, -86.2], [281.5, -86.2]),
    go('door 2134', [288.7, -106.4], [291.1, -106.4], 'blocked'),
    go('door 2136', [298.19, -72.3], [298.19, -74.7], 'blocked'),
    go('door 275', [307.2, -91.27], [309.7, -91.27], 'blocked'),
    go('west cream wall', [285.5, -101], [287.8, -101], 'blocked'),
    go('foot of the stair', [305.8, -72.7], [305.8, -75.2], 'blocked'),
  ];
}

export function buildReligiousCenter({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  wings(b);
  roofs(b);
  galleries(b);
  stair(b);
  canopies(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const solids = [WEST_RING, EAST_RING, SOUTH_RING, NORTH_RING].map(scene), cover = scene(COVER);
  const louvers = CANOPIES.map(({ ring }) => ({ height: COVER_Y, ring: scene(ring) }));
  return {
    height: ROOF,
    collision: collision(b),
    // The solid ground plan first, so no surveyed tree stands inside it. The court stays out
    roofs: [
      ...solids.map((ring) => ({ height: 0.1, ring })),
      ...solids.map((ring) => ({ height: ROOF, ring })),
      { height: COVER_Y, ring: cover },
      ...louvers,
    ],
    ceilings: [{ height: DECK_Y.under, ring: scene(DECK) }, { height: COVER_Y, ring: cover }, ...louvers],
    paved: [cover], // no grass or trees in the galleries; the court and the beds under the canopies keep theirs
    passages: passages(b),
    minimap: [...solids, cover],
  };
}
