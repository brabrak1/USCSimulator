// Seaver Science Library (USC code SSL): a one-story brick base in the shape of
// a cross, and over it a larger two-story box standing out on white columns:
// four blank brick corners, and between them bands of glass under deep white
// sunshades. A low glazed link with the Seaver Science Center's name on it runs
// west to that building (usc/SSC), and a walled service yard fills the
// southeast corner. Built from USC's footprint and entrance points, LiDAR roof
// heights, four street photographs and a 2024 aerial photograph (see
// LANDMARKS.md).
// Measured: the base's outline, the low roofs (about 3.75 m), the main roof
// (14.7 m), the roof well's floor (13.2 m), the doors' places.
// Read from photographs: the upper box's plan (a compromise: the aerial reads up
// to 1.5 m larger a side), its underside, the sunshades' heights and depth, the
// windows' sills and heads, the service yard, the lettering on the north.
// Guesses:
//   * the glass standing 0.6 m behind the brick; 10 and 6 panes a side;
//   * the whole upper west side, mirrored from the east;
//   * the columns' places and size, their brackets and the beams between them,
//     mirrored to all four corners from the southwest and north views;
//   * the pale band between the low roofs and the upper box, and its line;
//   * the parapets' top (4.2 m; photographs read 3.9 to 4.7), the coping's (14.95),
//     the fascias' foot (3.1), the depth of the sunshades' beams;
//   * every door's height and look; the ground-floor panes; the lettering on its south
//     side (only "...ENTER" can be read), taken to repeat the north's;
//   * the north wing's east entrance, mirrored from the west;
//   * the yard's south and west walls, all its walls' thickness, the gate's size,
//     and the short piece that closes the yard against the library's east wall.
// Everything stands at y = 0 and all doors are shut. Left out, sizes unknown: the
// planter and bench walls by the northwest porch, the low walls by the northeast
// one, louvers, pipes, air conditioners and the machinery on the service block.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, railSolids, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'salvatoriBrick', WHITE = 'offWhite', FLAT = 'gravel', BAR = 'darkFrame', PANEL = 'darkStone', METAL = 'steel';
const FOOT = -0.12, SILL = -0.1; // walls and doors start below the ground, so no line shows under an opening

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const CORE = { x0: -250.56, x1: -232.4, z0: -238.65, z1: -197.89 };
const NORTH_WING = { x0: CORE.x1, x1: -220.66, z0: -225.51, z1: -211.52 };
const SOUTH_WING = { x0: -257.59, x1: CORE.x0, z0: -225.57, z1: -211.58 };
const LINK = { x0: -246.55, x1: -236.51, z0: -250.82, z1: CORE.z0 }; // it ends on usc/SSC's wall, which that file draws
const RECESS = { x0: -233.37, x1: CORE.x1, z0: -204.96, z1: -203.74 }; // by the northeast porch, with a door
// The pale band under the upper box. Its long sides are the core's own walls.
const BAND = { x0: CORE.x0, x1: CORE.x1, z0: -233.7, z1: -203.4 };
const UPPER = { x0: -254.6, x1: -227.9, z0: -235.7, z1: -201.4 }; // the corners' brick faces
const BAY = { x0: -246.65, x1: -235.85, z0: -225.85, z1: -211.25 }; // between the corners
const GLASS_WALL = { x0: -254.0, x1: -228.5, z0: -235.1, z1: -202.0 };
const WELL = { x0: -245.4, x1: -236.6, z0: -226.8, z1: -210.0 }; // sunk in the main roof
const BLOCK = { x0: -263.15, x1: -257.5, z0: -202.0, z1: -195.6 }; // the service block

// ---------- heights ----------
const DECK = 3.75, LOW_TOP = 4.2, COPING = 0.08, LOW_WALL = LOW_TOP - COPING; // the low roofs, their parapets and copings
const FASCIA_FOOT = 3.1, RECESS_HEAD = 3.1;
const UNDERSIDE = 5.15, BAY_FOOT = 4.3; // of the brick corners and of the bays between them
const ROOF = 14.7, TOP = 14.95, TOP_BAND = 0.5, BRICK_TOP = TOP - TOP_BAND, WELL_FLOOR = 13.2;
const BLOCK_TOP = 3.85, RAIL_TOP = 4.95, YARD_TOP = 2.9;
const PARAPET = 0.3, LIP = 0.03, YARD_WALL = 0.3; // thicknesses, and how far copings stand out
const LAP = 0.05; // walls standing on a roof start this far below its surface

// ---------- sunshades ----------
// axis: the way each runs, from a0 to a1; wall and edge: its back and its front
const SHADES = [5.6, 9.5, 13.4], SHADE = 0.8, WEDGE = 0.5; // tops; the slab; the beams' depth below it at the wall
const INSET = 0.02, BEAM = 0.2, GLASS_BACK = 0.15;
const SHADE_ROWS = [
  { axis: 'z', a0: BAY.z0 + INSET, a1: BAY.z1 - INSET, wall: GLASS_WALL.x1, edge: -225.8, bays: 10 },
  { axis: 'z', a0: BAY.z0 + INSET, a1: BAY.z1 - INSET, wall: GLASS_WALL.x0, edge: -256.7, bays: 10 },
  { axis: 'x', a0: BAY.x0 + INSET, a1: BAY.x1 - INSET, wall: GLASS_WALL.z1, edge: -199.3, bays: 6 },
  { axis: 'x', a0: BAY.x0 + INSET, a1: BAY.x1 - INSET, wall: GLASS_WALL.z0, edge: -237.8, bays: 6 },
];
const shadePlan = ({ axis, a0, a1, wall: w, edge }) => {
  const lo = Math.min(w, edge), hi = Math.max(w, edge);
  return axis === 'x' ? { x0: a0, x1: a1, z0: lo, z1: hi } : { x0: lo, x1: hi, z0: a0, z1: a1 };
};

// ---------- columns ----------
const COLUMN = { half: 0.4, z: [-234.4, -226.9, -210.2, -202.7] };
const COLUMN_SIDES = [{ x: -228.9, face: UPPER.x1, sx: 1 }, { x: -253.6, face: UPPER.x0, sx: -1 }];
const BRACKET = { half: 0.5, out: 1.0, back: 0.5, top: 5.6 }; // out: past the brick; back: behind the column's middle
const CROSSBEAM = { foot: 4.1, thick: 0.4 };
// Their boxes on the plan, for drawing and collision alike
const between = (u, v) => [Math.min(u, v), Math.max(u, v)];
const BRACKETS = COLUMN_SIDES.flatMap(({ x, face, sx }) => COLUMN.z.map((z) => {
  const [x0, x1] = between(x - sx * BRACKET.back, face + sx * BRACKET.out);
  return { x0, x1, z0: z - BRACKET.half, z1: z + BRACKET.half, face, sx };
}));
const CROSSBEAMS = COLUMN_SIDES.flatMap(({ x, sx }) => [0, 2].map((i) => {
  const [x0, x1] = between(x, x - sx * CROSSBEAM.thick);
  return { x0, x1, z0: COLUMN.z[i] + COLUMN.half, z1: COLUMN.z[i + 1] - COLUMN.half };
}));

// ---------- openings (mid: their middle on the plan) ----------
const PANE_ROWS = [[6.8, 8.65], [10.7, 12.55]]; // sill and head
const ribbons = (from, to, across) => PANE_ROWS.map(([y, top]) => ({
  mid: (from + to) / 2, w: to - from - 0.2, y, h: top - y, depth: GLASS_BACK, fill: 'glassLight', reveal: BAR,
  bars: { across, up: 0 }, barLayer: BAR, barWidth: 0.04,
}));
const LONG_WINDOWS = ribbons(BAY.z0, BAY.z1, 10), SHORT_WINDOWS = ribbons(BAY.x0, BAY.x1, 6);

// Ground-floor glazing from s0 to s1, up to the foot of a white fascia
const glazing = (s0, s1, depth, across) => ({
  mid: (s0 + s1) / 2, w: s1 - s0, y: SILL, h: FASCIA_FOOT - SILL, depth, fill: 'glassLight', reveal: BAR,
  bars: { across, up: 0 }, barLayer: BAR, barWidth: 0.04,
});
const door = (mid, w, h = 2.2, more = {}) => ({ mid, w, y: SILL, h: h - SILL, depth: 0.1, fill: BAR, reveal: BRICK, ...more });
const NORTH_GLASS = glazing(-220.8, -216.23, 0.25, 4);
const SOUTH_GLASS = glazing(-220.87, -216.31, 0.25, 4);
const NORTH_ENTRANCE = glazing(-230.4, -226.1, 0.3, 5); // its door is the first pane, its middle at x -229.97
const SOUTH_SIDE_GLASS = glazing(-255.32, -252.28, 0.15, 3);
const EAST_SLOT = glazing(-242.24, -240.72, 0.2, 1);
// The link's doors are pairs of panes: on the north the first and last two of seven, on the south the middle two of six
const LINK_DOORS = { north: [-243.55, -248.25], south: [-243.5] };
const LINK_NORTH = glazing(-249.19, -242.61, 0.25, 7), LINK_SOUTH = glazing(-246.03, -240.96, 0.25, 6);
const DOOR_HEAD = 2.3; // of the glass doors

const RECESS_OPENING = { mid: (RECESS.z0 + RECESS.z1) / 2, w: RECESS.z1 - RECESS.z0, y: SILL, h: RECESS_HEAD - SILL, depth: RECESS.x1 - RECESS.x0, fill: null, reveal: BRICK };
const RECESS_DOOR = door(-204.35, 0.9);
const EMERGENCY_DOOR = door(-249.23, 0.9);
const YARD_DOOR = door(-209.44, 0.9);

// ---------- the service yard ----------
// Its walls' outer faces, each with the outside on the right of the way it runs.
// The last stretch of the second is a guess: it closes the 1.8 m left between
// the wall's end and the library's southeast corner.
const YARD_LINES = [
  { path: [[SOUTH_WING.x0, SOUTH_WING.z1], [SOUTH_WING.x0, -207.0], [BLOCK.x0, -207.0], [BLOCK.x0, BLOCK.z0]],
    openings: { 2: [{ at: -205.66 + 207.0, w: 1.2, y: SILL, h: 2.4 - SILL, depth: 0.1, fill: PANEL, reveal: BRICK }] } },
  { path: [[BLOCK.x1, BLOCK.z1], [-252.4, BLOCK.z1], [-252.4, CORE.z1], [CORE.x0, CORE.z1]],
    openings: { 0: [{ at: -254.4 - BLOCK.x1, w: 1.8, y: SILL, h: 2.7 - SILL, depth: 0.1, fill: METAL, reveal: BRICK, bars: { across: 2, up: 0 }, barLayer: BAR, barWidth: 0.015 }] } },
];

// ---------- helpers ----------
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);

// A wall along x facing east (out 1) or west (-1), and one along z facing north
// (1) or south (-1). Brick courses run on from one piece of a wall to the next.
function alongX(b, layer, z, x0, x1, out, y0, y1, openings = []) {
  const from = out > 0 ? x0 : x1, to = out > 0 ? x1 : x0;
  wall(b, layer, [from, z], [to, z], y0, y1, openings.map((o) => ({ ...o, at: Math.abs(o.mid - from) })), { uStart: out * from });
}
function alongZ(b, layer, x, z0, z1, out, y0, y1, openings = []) {
  const from = out > 0 ? z1 : z0, to = out > 0 ? z0 : z1;
  wall(b, layer, [x, from], [x, to], y0, y1, openings.map((o) => ({ ...o, at: Math.abs(o.mid - from) })), { uStart: -out * from });
}

// The way into the building, seen from the stretch of a path from p to q
function inward(p, q) {
  const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [(q[1] - p[1]) / length, -(q[0] - p[0]) / length];
}
// A path with square corners, moved d meters inward
const shifted = (path, d) => path.map((p, i) => {
  const sides = [];
  if (i > 0) sides.push(inward(path[i - 1], p));
  if (i < path.length - 1) sides.push(inward(p, path[i + 1]));
  return [p[0] + d * sides.reduce((sum, n) => sum + n[0], 0), p[1] + d * sides.reduce((sum, n) => sum + n[1], 0)];
});

// What stands on a low wall along a path: the parapet's inside face and a white coping
function parapet(b, path) {
  const inner = shifted(path, PARAPET), outer = shifted(path, -LIP), at = ([x, z], y) => [x, y, z];
  for (let i = 0; i < path.length - 1; i++) {
    const n = inward(path[i], path[i + 1]), j = i + 1;
    wall(b, WHITE, inner[j], inner[i], DECK - LAP, LOW_TOP);
    b.quad(WHITE, at(outer[i], LOW_WALL), at(outer[j], LOW_WALL), at(outer[j], LOW_TOP), at(outer[i], LOW_TOP), [-n[0], 0, -n[1]]);
    b.quad(WHITE, at(outer[i], LOW_WALL), at(outer[j], LOW_WALL), at(path[j], LOW_WALL), at(path[i], LOW_WALL), [0, -1, 0]);
    b.quad(WHITE, at(outer[i], LOW_TOP), at(outer[j], LOW_TOP), at(inner[j], LOW_TOP), at(inner[i], LOW_TOP), [0, 1, 0]);
    // Its two cut ends
    for (const [end, k, way] of [[i === 0, i, 1], [j === path.length - 1, j, -1]]) {
      if (end) b.quad(WHITE, at(outer[k], LOW_WALL), at(inner[k], LOW_WALL), at(inner[k], LOW_TOP), at(outer[k], LOW_TOP), [way * n[1], 0, -way * n[0]]);
    }
  }
}

// Four boxes round a rectangle, `thick` deep behind its edge
function frame(b, layer, { x0, x1, z0, z1 }, thick, y0, y1) {
  b.box(layer, x0, x1, y0, y1, z0, z0 + thick, { bottom: true });
  b.box(layer, x0, x1, y0, y1, z1 - thick, z1, { bottom: true });
  b.box(layer, x0, x0 + thick, y0, y1, z0 + thick, z1 - thick, { skip: 'front back', bottom: true });
  b.box(layer, x1 - thick, x1, y0, y1, z0 + thick, z1 - thick, { skip: 'front back', bottom: true });
}
const grown = ({ x0, x1, z0, z1 }, d) => ({ x0: x0 - d, x1: x1 + d, z0: z0 - d, z1: z1 + d });

// The white panel over a stretch of ground-floor glass. face: the wall's plane, out: the way it looks
function fascia(b, axis, face, out, { mid, w }) {
  const [t0, t1] = between(face, face + out * LIP), s0 = mid - w / 2, s1 = mid + w / 2;
  if (axis === 'x') b.box(WHITE, s0, s1, FASCIA_FOOT, LOW_WALL, t0, t1, { skip: out > 0 ? 'top back' : 'top front', bottom: true });
  else b.box(WHITE, t0, t1, FASCIA_FOOT, LOW_WALL, s0, s1, { skip: out > 0 ? 'top left' : 'top right', bottom: true });
}

// The dark bar over a glass door from s0 to s1, just in front of the glass
function doorHead(b, axis, face, out, depth, s0, s1) {
  const t = face - out * (depth - 0.05), p = (s, y) => (axis === 'x' ? [s, y, t] : [t, y, s]), y = DOOR_HEAD;
  b.quad(BAR, p(s0, y), p(s1, y), p(s1, y + 0.1), p(s0, y + 0.1), axis === 'x' ? [0, 0, out] : [out, 0, 0]);
}

// Copied from salvatori-cs.js: a slab on wedge-shaped beams
function sunshade(b, row, top) {
  const { axis, a0, a1, wall: w, edge, bays } = row, r = shadePlan(row), out = Math.sign(edge - w), low = top - SHADE;
  const against = axis === 'x' ? (out > 0 ? 'back' : 'front') : (out > 0 ? 'left' : 'right'); // no face against the wall
  b.box(WHITE, r.x0, r.x1, low, top, r.z0, r.z1, { skip: against, bottom: true });

  const p = (s, o, y) => (axis === 'x' ? [s, y, o] : [o, y, s]);
  for (let i = 0; i <= bays; i++) {
    const s0 = a0 + ((a1 - a0 - BEAM) * i) / bays, s1 = s0 + BEAM;
    // Level with the slab's foot at its edge, deepest at the back. All but the end ones run in to the glass.
    const back = i === 0 || i === bays ? w : w - out * GLASS_BACK, deep = low - WEDGE;
    for (const [s, n] of [[s0, -1], [s1, 1]]) b.tri(WHITE, p(s, edge, low), p(s, back, low), p(s, back, deep), p(n, 0, 0));
    b.quad(WHITE, p(s0, edge, low), p(s1, edge, low), p(s1, back, deep), p(s0, back, deep), p(0, out * WEDGE, -Math.abs(edge - back)));
  }
}

// ---------- the one-story base ----------
const LOW_EDGES = { // each parapet's outer face, the outside on the right
  northWest: [[CORE.x1, BAND.z0], [CORE.x1, CORE.z0], [LINK.x1, CORE.z0], [LINK.x1, LINK.z0]],
  southWest: [[LINK.x0, LINK.z0], [LINK.x0, CORE.z0], [CORE.x0, CORE.z0], [CORE.x0, BAND.z0]],
  east: [[CORE.x0, BAND.z1], [CORE.x0, CORE.z1], [CORE.x1, CORE.z1], [CORE.x1, BAND.z1]],
  northWing: [[NORTH_WING.x0, NORTH_WING.z1], [NORTH_WING.x1, NORTH_WING.z1], [NORTH_WING.x1, NORTH_WING.z0], [NORTH_WING.x0, NORTH_WING.z0]],
  southWing: [[SOUTH_WING.x1, SOUTH_WING.z0], [SOUTH_WING.x0, SOUTH_WING.z0], [SOUTH_WING.x0, SOUTH_WING.z1], [SOUTH_WING.x1, SOUTH_WING.z1]],
};

function core(b) {
  const c = CORE, t = LOW_WALL;
  // The long walls: under the upper box they run up to its underside, pale at the top
  for (const [x, out, w, openings] of [[c.x1, 1, NORTH_WING, [RECESS_OPENING]], [c.x0, -1, SOUTH_WING, [YARD_DOOR]]]) {
    alongZ(b, BRICK, x, c.z0, BAND.z0, out, FOOT, t);
    alongZ(b, BRICK, x, BAND.z1, c.z1, out, FOOT, t);
    alongZ(b, BRICK, x, BAND.z0, w.z0, out, FOOT, LOW_TOP);
    alongZ(b, BRICK, x, w.z1, BAND.z1, out, FOOT, LOW_TOP, openings);
    alongZ(b, WHITE, x, BAND.z0, w.z0, out, LOW_TOP, UNDERSIDE);
    alongZ(b, WHITE, x, w.z1, BAND.z1, out, LOW_TOP, UNDERSIDE);
    alongZ(b, WHITE, x, w.z0, w.z1, out, DECK - LAP, BAY_FOOT); // over the wing's roof
  }
  alongZ(b, BRICK, RECESS.x0, RECESS.z0, RECESS.z1, 1, FOOT, RECESS_HEAD, [RECESS_DOOR]);
  // The two ends
  alongX(b, BRICK, c.z1, c.x0, c.x1, 1, FOOT, t, [EAST_SLOT]);
  fascia(b, 'x', c.z1, 1, EAST_SLOT);
  alongX(b, BRICK, c.z0, c.x0, LINK.x0, -1, FOOT, t, [EMERGENCY_DOOR]);
  alongX(b, BRICK, c.z0, LINK.x1, c.x1, -1, FOOT, t);
  // The pale band's ends, on the roof: lower in the middle, where the bay hangs in front
  for (const [z, out] of [[BAND.z1, 1], [BAND.z0, -1]]) {
    alongX(b, WHITE, z, BAND.x0, BAY.x0, out, DECK - LAP, UNDERSIDE);
    alongX(b, WHITE, z, BAY.x0, BAY.x1, out, DECK - LAP, BAY_FOOT);
    alongX(b, WHITE, z, BAY.x1, BAND.x1, out, DECK - LAP, UNDERSIDE);
  }
  b.flat(FLAT, rectangle(c.x0, c.x1, c.z0, BAND.z0), DECK);
  b.flat(FLAT, rectangle(c.x0, c.x1, BAND.z1, c.z1), DECK);
}

function wings(b) {
  const t = LOW_WALL;
  for (const [w, x, out, front, side] of [
    [NORTH_WING, NORTH_WING.x1, 1, NORTH_GLASS, NORTH_ENTRANCE], [SOUTH_WING, SOUTH_WING.x0, -1, SOUTH_GLASS, SOUTH_SIDE_GLASS],
  ]) {
    alongZ(b, BRICK, x, w.z0, w.z1, out, FOOT, t, [front]);
    fascia(b, 'z', x, out, front);
    for (const [z, way] of [[w.z1, 1], [w.z0, -1]]) {
      alongX(b, BRICK, z, w.x0, w.x1, way, FOOT, t, [side]);
      fascia(b, 'x', z, way, side);
      if (side === NORTH_ENTRANCE) { // the door is the pane nearest the core
        const s0 = side.mid - side.w / 2;
        doorHead(b, 'x', z, way, side.depth, s0, s0 + side.w / side.bars.across);
      }
    }
    b.flat(FLAT, plan(w), DECK);
  }
}

function link(b) {
  for (const [x, out, glass, doors] of [[LINK.x1, 1, LINK_NORTH, LINK_DOORS.north], [LINK.x0, -1, LINK_SOUTH, LINK_DOORS.south]]) {
    alongZ(b, BRICK, x, LINK.z0, LINK.z1, out, FOOT, LOW_WALL, [glass]);
    fascia(b, 'z', x, out, glass);
    const leaf = glass.w / glass.bars.across;
    for (const z of doors) doorHead(b, 'z', x, out, glass.depth, z - leaf, z + leaf);
  }
  b.flat(FLAT, plan(LINK), DECK);

  // Capitals fill half of a sign's height, so these come out 0.22 and 0.18 m tall
  const name = 'FRANK R. SEAVER SCIENCE CENTER', ink = '#1E1E20', y = (FASCIA_FOOT + LOW_WALL) / 2;
  const north = LINK.x1 + LIP, south = LINK.x0 - LIP, n = LINK_NORTH.mid, s = LINK_SOUTH.mid;
  b.sign(name, [north, n + 2.9], [north, n - 2.9], y - 0.22, y + 0.22, ink, true, 'sans');
  b.sign(name, [south, s - 2.3], [south, s + 2.3], y - 0.18, y + 0.18, ink, true, 'sans');
  b.sign('910', [LINK.x1, -241.2], [LINK.x1, -241.65], 3.3, 3.7, ink, true, 'sans');
}

// ---------- the upper box ----------
function corners(b) {
  const u = UPPER, g = GLASS_WALL;
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const pick = (r) => [sx > 0 ? r.x1 : r.x0, sz > 0 ? r.z1 : r.z0];
    const [outX, outZ] = pick(u), [inX, inZ] = pick(BAY), [glassX, glassZ] = pick(g), [bandX, bandZ] = pick(BAND);
    alongZ(b, BRICK, outX, ...between(inZ, outZ), sx, UNDERSIDE, BRICK_TOP);
    alongX(b, BRICK, outZ, ...between(inX, outX), sz, UNDERSIDE, BRICK_TOP);
    // The returns into the two bays beside it
    alongX(b, BRICK, inZ, ...between(glassX, outX), -sz, UNDERSIDE, BRICK_TOP);
    alongZ(b, BRICK, inX, ...between(glassZ, outZ), -sx, UNDERSIDE, BRICK_TOP);
    b.flat(WHITE, [[outX, outZ], [inX, outZ], [inX, bandZ], [bandX, bandZ], [bandX, inZ], [outX, inZ]], UNDERSIDE, -1);
    // The bays hang lower than the corner: their sides below its underside
    alongX(b, WHITE, inZ, ...between(bandX, glassX), sz, BAY_FOOT, UNDERSIDE);
    alongZ(b, WHITE, inX, ...between(bandZ, glassZ), sx, BAY_FOOT, UNDERSIDE);
  }
}

function bays(b) {
  const g = GLASS_WALL;
  for (const [x, out, back] of [[g.x1, 1, BAND.x1], [g.x0, -1, BAND.x0]]) {
    alongZ(b, WHITE, x, BAY.z0, BAY.z1, out, BAY_FOOT, BRICK_TOP, LONG_WINDOWS);
    b.flat(WHITE, rectangle(...between(back, x), BAY.z0, BAY.z1), BAY_FOOT, -1);
  }
  for (const [z, out, back] of [[g.z1, 1, BAND.z1], [g.z0, -1, BAND.z0]]) {
    alongX(b, WHITE, z, BAY.x0, BAY.x1, out, BAY_FOOT, BRICK_TOP, SHORT_WINDOWS);
    b.flat(WHITE, rectangle(BAY.x0, BAY.x1, ...between(back, z)), BAY_FOOT, -1);
  }
  for (const row of SHADE_ROWS) for (const top of SHADES) sunshade(b, row, top);
}

function mainRoof(b) {
  const u = UPPER, w = WELL;
  // The white band round the top runs straight across the bays; its underside closes them
  frame(b, WHITE, grown(u, LIP), 0.8, BRICK_TOP, TOP);
  for (const [x0, x1, z0, z1] of [[u.x0, w.x0, u.z0, u.z1], [w.x1, u.x1, u.z0, u.z1], [w.x0, w.x1, u.z0, w.z0], [w.x0, w.x1, w.z1, u.z1]]) {
    b.flat(FLAT, rectangle(x0, x1, z0, z1), ROOF);
  }
  // The well: its four walls face inward
  const foot = WELL_FLOOR - LAP;
  alongX(b, WHITE, w.z0, w.x0, w.x1, 1, foot, ROOF);
  alongX(b, WHITE, w.z1, w.x0, w.x1, -1, foot, ROOF);
  alongZ(b, WHITE, w.x0, w.z0, w.z1, 1, foot, ROOF);
  alongZ(b, WHITE, w.x1, w.z0, w.z1, -1, foot, ROOF);
  b.flat(FLAT, plan(w), WELL_FLOOR);
  frame(b, WHITE, grown(w, 0.25), 0.25, ROOF, ROOF + 0.15);
}

function columns(b) {
  const h = COLUMN.half;
  for (const { x } of COLUMN_SIDES) for (const z of COLUMN.z) b.box(WHITE, x - h, x + h, FOOT, BAY_FOOT, z - h, z + h, { skip: 'top' });
  for (const { x0, x1, z0, z1, face, sx } of BRACKETS) {
    const north = sx > 0;
    b.box(WHITE, north ? x0 : face, north ? face : x1, BAY_FOOT, UNDERSIDE, z0, z1, { skip: north ? 'top right' : 'top left', bottom: true });
    b.box(WHITE, north ? face : x0, north ? x1 : face, BAY_FOOT, BRACKET.top, z0, z1, { skip: north ? 'left' : 'right', bottom: true });
  }
  for (const { x0, x1, z0, z1 } of CROSSBEAMS) b.box(WHITE, x0, x1, CROSSBEAM.foot, UNDERSIDE, z0, z1, { skip: 'top front back', bottom: true });
}

// ---------- the service yard ----------
const RAIL_IN = 0.1; // the railing's line, inside the block's edge
const RAIL_LINE = [...plan(grown(BLOCK, -RAIL_IN)), plan(grown(BLOCK, -RAIL_IN))[0]];

function serviceYard(b) {
  for (const { path, openings } of YARD_LINES) {
    const inner = shifted(path, YARD_WALL);
    for (let i = 0; i < path.length - 1; i++) {
      wall(b, BRICK, path[i], path[i + 1], FOOT, YARD_TOP, openings[i] ?? []);
      wall(b, BRICK, inner[i + 1], inner[i], FOOT, YARD_TOP);
      b.flat(BRICK, [path[i], path[i + 1], inner[i + 1], inner[i]], YARD_TOP);
    }
  }
  const k = BLOCK;
  b.box(BRICK, k.x0, k.x1, FOOT, BLOCK_TOP, k.z0, k.z1, { topLayer: FLAT });
  frame(b, BAR, grown(k, 0.02), 0.25, BLOCK_TOP - 0.1, BLOCK_TOP + 0.05); // the dark edge under the railing

  // An open railing: two rails and thin uprights
  const foot = BLOCK_TOP + 0.05;
  for (let i = 1; i < RAIL_LINE.length; i++) {
    const [ax, az] = RAIL_LINE[i - 1], [cx, cz] = RAIL_LINE[i], length = Math.hypot(cx - ax, cz - az);
    const [x0, x1] = between(ax, cx), [z0, z1] = between(az, cz), level = z0 === z1; // level: it runs along x
    for (const [y0, y1] of [[foot + 0.08, foot + 0.12], [RAIL_TOP - 0.06, RAIL_TOP]]) {
      if (level) b.box(BAR, x0, x1, y0, y1, z0 - 0.03, z1 + 0.03, { bottom: true });
      else b.box(BAR, x0 - 0.03, x1 + 0.03, y0, y1, z0 + 0.03, z1 - 0.03, { bottom: true, skip: 'front back' });
    }
    const n = Math.round(length / 0.25);
    for (let m = 0; m < n; m++) {
      const x = ax + ((cx - ax) * m) / n, z = az + ((cz - az) * m) / n, half = m % 6 ? 0.012 : 0.028; // every sixth is a post
      b.box(BAR, x - half, x + half, foot, RAIL_TOP - 0.06, z - half, z + half, { skip: 'top' });
    }
  }
}

// ---------- outlines ----------
// The base as it stands on the ground
const BASE = [
  [NORTH_WING.x1, NORTH_WING.z0], [NORTH_WING.x1, NORTH_WING.z1], [CORE.x1, NORTH_WING.z1],
  [CORE.x1, RECESS.z0], [RECESS.x0, RECESS.z0], [RECESS.x0, RECESS.z1], [CORE.x1, RECESS.z1],
  [CORE.x1, CORE.z1], [CORE.x0, CORE.z1], [CORE.x0, SOUTH_WING.z1], [SOUTH_WING.x0, SOUTH_WING.z1],
  [SOUTH_WING.x0, SOUTH_WING.z0], [CORE.x0, SOUTH_WING.z0], [CORE.x0, CORE.z0], [LINK.x0, CORE.z0],
  [LINK.x0, LINK.z0], [LINK.x1, LINK.z0], [LINK.x1, CORE.z0], [CORE.x1, CORE.z0], [CORE.x1, NORTH_WING.z0],
];
// The upper box, in to the glass at its four bays
const UPPER_PLAN = [
  [UPPER.x1, UPPER.z1], [UPPER.x1, BAY.z1], [GLASS_WALL.x1, BAY.z1], [GLASS_WALL.x1, BAY.z0], [UPPER.x1, BAY.z0], [UPPER.x1, UPPER.z0],
  [BAY.x1, UPPER.z0], [BAY.x1, GLASS_WALL.z0], [BAY.x0, GLASS_WALL.z0], [BAY.x0, UPPER.z0], [UPPER.x0, UPPER.z0],
  [UPPER.x0, BAY.z0], [GLASS_WALL.x0, BAY.z0], [GLASS_WALL.x0, BAY.z1], [UPPER.x0, BAY.z1], [UPPER.x0, UPPER.z1],
  [BAY.x0, UPPER.z1], [BAY.x0, GLASS_WALL.z1], [BAY.x1, GLASS_WALL.z1], [BAY.x1, UPPER.z1],
];
// Both together, seen from above
const WHOLE = [
  [NORTH_WING.x1, NORTH_WING.z0], [NORTH_WING.x1, NORTH_WING.z1], [UPPER.x1, NORTH_WING.z1], [UPPER.x1, UPPER.z1],
  [CORE.x1, UPPER.z1], [CORE.x1, CORE.z1], [CORE.x0, CORE.z1], [CORE.x0, UPPER.z1], [UPPER.x0, UPPER.z1],
  [UPPER.x0, SOUTH_WING.z1], [SOUTH_WING.x0, SOUTH_WING.z1], [SOUTH_WING.x0, SOUTH_WING.z0], [UPPER.x0, SOUTH_WING.z0],
  [UPPER.x0, UPPER.z0], [CORE.x0, UPPER.z0], [CORE.x0, CORE.z0], [LINK.x0, CORE.z0], [LINK.x0, LINK.z0],
  [LINK.x1, LINK.z0], [LINK.x1, CORE.z0], [CORE.x1, CORE.z0], [CORE.x1, UPPER.z0], [UPPER.x1, UPPER.z0], [UPPER.x1, NORTH_WING.z0],
];
// The yard and its walls, without the service block
const YARD = [
  ...YARD_LINES[0].path, [BLOCK.x1, BLOCK.z0], ...YARD_LINES[1].path, [CORE.x0, SOUTH_WING.z1],
];
// The covered ground under the upper box's corners. The southeast one is inside the shut yard.
const PORCHES = [
  { x0: CORE.x1, x1: UPPER.x1, z0: UPPER.z0, z1: BAY.z0 },
  { x0: CORE.x1, x1: UPPER.x1, z0: BAY.z1, z1: UPPER.z1 },
  { x0: UPPER.x0, x1: CORE.x0, z0: UPPER.z0, z1: BAY.z0 },
  { x0: UPPER.x0, x1: CORE.x0, z0: BAY.z1, z1: UPPER.z1 },
];

// ---------- walking ----------
function collision(b) {
  const box = ({ x0, x1, z0, z1 }, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const h = COLUMN.half, g = GLASS_WALL;
  return [
    ringSolid(b, BASE, -Infinity, LOW_TOP),
    box(RECESS, RECESS_HEAD, LOW_TOP),
    box(BAND, LOW_TOP, UNDERSIDE),
    ringSolid(b, UPPER_PLAN, UNDERSIDE, ROOF),
    // The bays' lower edges, from the pale band out to the glass
    ...[[BAND.x1, g.x1], [g.x0, BAND.x0]].map(([x0, x1]) => boxSolid(b, x0, x1, BAY.z0, BAY.z1, BAY_FOOT, UNDERSIDE)),
    ...[[BAND.z1, g.z1], [g.z0, BAND.z0]].map(([z0, z1]) => boxSolid(b, BAY.x0, BAY.x1, z0, z1, BAY_FOOT, UNDERSIDE)),
    ...SHADE_ROWS.flatMap((row) => SHADES.map((top) => box(shadePlan(row), top - SHADE - WEDGE, top))),
    ...COLUMN_SIDES.flatMap(({ x }) => COLUMN.z.map((z) => boxSolid(b, x - h, x + h, z - h, z + h, -Infinity, BAY_FOOT))),
    ...BRACKETS.map((r) => box(r, BAY_FOOT, BRACKET.top)),
    ...CROSSBEAMS.map((r) => box(r, CROSSBEAM.foot, UNDERSIDE)),
    // The service block, its railing, and the yard's walls piece by piece
    box(BLOCK, -Infinity, BLOCK_TOP),
    ...railSolids(b, RAIL_LINE, BLOCK_TOP, RAIL_TOP, 0.06),
    ...YARD_LINES.flatMap(({ path }) => {
      const inner = shifted(path, YARD_WALL);
      return path.slice(1).map((q, i) => ringSolid(b, [path[i], q, inner[i + 1], inner[i]], -Infinity, YARD_TOP));
    }),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Seaver Library, ${name}`, from, to, 0, kind);
  const west = (COLUMN.z[0] + COLUMN.z[1]) / 2, entrance = NORTH_ENTRANCE.mid - NORTH_ENTRANCE.w * 0.4;
  return [
    go('northwest porch, between the columns', [-226, west], [-231.6, west]),
    go('northwest porch, back wall', [-231.6, west], [-233.4, west], 'blocked'),
    go('northwest porch, behind the columns', [-231, -236.5], [-231, -226.4]),
    go('northwest entrance', [entrance, -226.2], [entrance, -224.5], 'blocked'),
    go('northeast porch to the door in its recess', [-226, RECESS_DOOR.mid], [-232.9, RECESS_DOOR.mid]),
    go('door in the northeast recess', [-232.9, RECESS_DOOR.mid], [-234.4, RECESS_DOOR.mid], 'blocked'),
    go('northeast porch, behind the columns', [-231, -200.5], [-231, -210.6]),
    go('northeast entrance', [entrance, -210.8], [entrance, -212.5], 'blocked'),
    go('southwest porch, between the columns', [-256, west], [-251.4, west]),
    go('southwest porch, back wall', [-251.4, west], [-249.6, west], 'blocked'),
    go('southwest porch, behind the columns', [-251.9, -236.5], [-251.9, -226.5]),
    ...LINK_DOORS.north.map((z, i) => go(`link, north doors ${i + 1}`, [-235.5, z], [-237.6, z], 'blocked')),
    ...LINK_DOORS.south.map((z) => go('link, south doors', [-247.6, z], [-245.5, z], 'blocked')),
    go('emergency exit', [EMERGENCY_DOOR.mid, -239.7], [EMERGENCY_DOOR.mid, -237.6], 'blocked'),
    go('service yard, double door', [-254.4, -194.6], [-254.4, -196.8], 'blocked'),
    go('service yard, gate', [-264.2, -205.66], [-262.0, -205.66], 'blocked'),
  ];
}

export function buildSeaverLibrary({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  core(b);
  wings(b);
  link(b);
  for (const path of Object.values(LOW_EDGES)) parapet(b, path);
  corners(b);
  bays(b);
  mainRoof(b);
  columns(b);
  serviceYard(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const recess = { height: RECESS_HEAD, ring: scene(plan(RECESS)) };
  const porches = PORCHES.map((r) => ({ height: UNDERSIDE, ring: scene(plan(r)) }));
  const yard = scene(YARD), block = scene(plan(BLOCK));
  return {
    height: TOP,
    collision: collision(b),
    // The outlines on the ground first, so no surveyed tree stands inside them, however short (the yard: see `paved`)
    roofs: [
      { height: 0.1, ring: scene(BASE) }, { height: 0.1, ring: block },
      { height: LOW_TOP, ring: scene(BASE) }, { height: ROOF, ring: scene(plan(UPPER)) }, { height: BLOCK_TOP, ring: block },
      ...porches, recess,
    ],
    ceilings: [...porches, recess],
    passages: passages(b),
    paved: [yard], // no grass or trees in the service yard
    minimap: [scene(WHOLE), block],
  };
}
