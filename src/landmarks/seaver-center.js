// Frank R. Seaver Science Center (USC code SSC): a seven-story block between
// four blank brick corner towers, with a deep white coffered sunshade over every
// band of windows on all four sides. Built from USC's footprint and entrance
// points, LiDAR roof heights, street photographs from six directions and a 2024
// aerial photograph (see LANDMARKS.md).
// Measured: the wall lines, the towers, fins, pilasters and brick stub walls,
// the main roof (29.2 m), the rooftop boxes' plans and tops, the doors' places.
// Read from photographs: the seven sunshades' heights and 1.1 m fascias, the
// brackets and panes on the north and south, the columns beside the notches,
// the white shafts in the south notches, the ground floor's lintel and panels;
// from the aerial, the sunshades' depth (good to about 0.3 m).
// Guesses:
//   * the towers' tops (30.5 m; the photographs allow 30 to 31);
//   * the coffers' depth (0.6 m), the number of brackets and panes on the east
//     and west, the narrow panes at the ends of the north and south bands;
//   * the glass strips in the south notches (copied from the north ones) and the
//     white bands' height in all of them; the plain backs of the other notches;
//   * the whole east side below the fifth floor, its lowest sunshade included;
//   * the west ends of the north and south ground floors (mirrored from the
//     east), and the dark panel closing the gap between column and stub wall;
//   * all heights in the west entrance, the southwest notch door's size;
//   * the railing's height and posts, the rooftop boxes' plain walls and fans.
// The low link on the east side, with the building's name on it, belongs to
// Seaver Science Library. Everything stands at y = 0 and all doors are shut.
// Left out: the railings at the west entrance, the gas tank and its enclosure to
// the north, the planters and benches to the northeast.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, railSolids, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'salvatoriBrick', WHITE = 'offWhite', FLAT = 'gravel', BAR = 'darkFrame', PANEL = 'darkStone', GLASS = 'glassLight';
const GROUND = -0.02; // walls start 2 cm down
const LAP = 0.05; // walls standing on a roof start this far below its surface

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const LONG = { north: -231.85, south: -250.33, z0: -288.55, z1: -257.91 }; // the long window walls
const WEST = -295.3, EAST = -250.82; // the window walls at the ends
// sx, sz: the way a tower's street faces look. back: the back wall of the notch
// on its long side; side: of the notch on its short side
const NW = { x0: -234.15, x1: -230.45, z0: -296.7, z1: -290.32, sx: 1, sz: -1, back: -233.19, side: -294.92 };
const NE = { x0: -234.14, x1: -230.45, z0: -256.07, z1: -249.69, sx: 1, sz: 1, back: -233.19, side: -251.51 };
const SW = { x0: -251.73, x1: -248.03, z0: -296.75, z1: -290.35, sx: -1, sz: -1, back: -248.99, side: -294.71 };
const SE = { x0: -251.72, x1: -248.02, z0: -256.11, z1: -249.71, sx: -1, sz: 1, back: -248.99, side: -253.19 };
const TOWERS = [NW, NE, SW, SE];

// ---------- heights ----------
const ROOF = 29.2, TOWER_TOP = 30.5;
const COPING = 0.08, LIP = 0.03; // its height, and how far it stands out
const TOPS = [5.9, 9.8, 13.7, 17.55, 21.45, 25.3, 29.2], SHADE = 1.1; // the sunshades' tops, and their height
const SOFFIT = TOPS[0] - SHADE; // 4.8: clear height under the lowest ones
const LINTEL = 4.2; // its foot; it ends at the soffit
const SHAFT_FOOT = TOPS[3] - SHADE; // 16.45
const LINK_TOP = 4.21; // just over the library link's parapet

// White fins either side of the end windows
const FIN = { ws: { x0: -246.56, x1: -246.25, z0: -296.72, z1: WEST }, wn: { x0: -235.92, x1: -235.62, z0: -296.72, z1: WEST },
  en: { x0: -236.0, x1: -235.62, z0: EAST, z1: -249.69 }, es: { x0: -246.55, x1: -246.25, z0: EAST, z1: -249.69 } }; // es stands over the link
// White shafts closing the south notches on the upper floors
const SHAFTS = [
  { x0: -251.65, x1: SW.back, z0: SW.z1, z1: LONG.z0, hidden: 'back right' },
  { x0: -251.65, x1: SE.back, z0: LONG.z1, z1: SE.z0, hidden: 'front right' },
];
// Brick stub walls under the sunshades (the south ones, 3 cm off these lines, follow the north ones)
const STUB_Z = [[-287.02, -286.77], [-259.63, -259.38]];
const STUBS = STUB_Z.flatMap(([z0, z1]) => [{ x0: LONG.north, x1: -230.14, z0, z1, inner: 'left' }, { x0: -252.02, x1: LONG.south, z0, z1, inner: 'right' }]);

// Rooftop plant: plans and tops from LiDAR. The third is cut back 0.4 m on its
// east side, where it would have hung over the southeast notch.
const PLANT = [
  { x0: -247.2, x1: -236.0, z0: -293.9, z1: -288.5, top: 33.0 },
  { x0: -243.6, x1: -238.7, z0: -288.5, z1: -284.0, top: 33.0, hidden: 'back' },
  { x0: -247.5, x1: -237.0, z0: -257.5, z1: -253.3, top: 33.0 },
  { x0: -242.0, x1: -238.0, z0: -267.0, z1: -257.5, top: 33.0, hidden: 'front' },
  { x0: -248.3, x1: -243.3, z0: -267.3, z1: -263.0, top: 34.5, layer: 'steel' },
  { x0: -247.5, x1: -243.9, z0: -273.0, z1: -269.7, top: 34.5, layer: 'steel' },
];
const FANS = [[-238.5, -290.0], [-238.5, -255.8]]; // round, on the first and third

// ---------- sunshades ----------
// axis: the way each runs, from a0 to a1; wall and edge: its back and its front.
// The end ones stop 2 cm inside the fins' outer faces.
const ENDS = { axis: 'x', a0: -246.53, a1: -235.64, bays: 7 };
const SIDES = { axis: 'z', a0: LONG.z0, a1: LONG.z1, bays: 20 };
const ROW = {
  north: { ...SIDES, wall: LONG.north, edge: -229.35, out: 1 },
  south: { ...SIDES, wall: LONG.south, edge: -252.83, out: -1 },
  west: { ...ENDS, wall: WEST, edge: -298.6, out: -1 },
  east: { ...ENDS, wall: EAST, edge: -247.5, out: 1 },
};
const ROWS = Object.values(ROW);
const BEAM = 0.2, RIB = 0.16; // thickness of the brackets and edge beams, and of the lengthwise rib
const COFFER = 0.6, STEP = 0.04; // the coffers' depth; the fascia's lower part stands back this much
const shadePlan = ({ axis, a0, a1, wall: w, edge }) => {
  const lo = Math.min(w, edge), hi = Math.max(w, edge);
  return axis === 'x' ? { x0: a0, x1: a1, z0: lo, z1: hi } : { x0: lo, x1: hi, z0: a0, z1: a1 };
};

// ---------- openings (mid: their middle on the plan) ----------
const BACK = 0.15, LEVEL = 0.9; // the glass's depth in the wall; the level bar's height above the sill
// posts: where the upright bars stand; level: height of a level bar; opaque: a solid panel below it
const opening = (from, to, y, top, more = {}) => ({ mid: (from + to) / 2, w: to - from, y, h: top - y, depth: BACK, fill: GLASS, reveal: BAR, posts: [], ...more });
const windows = (from, to, posts) => TOPS.slice(0, 6).map((t) => opening(from, to, t + 0.3, t + 2.75, { posts, level: t + 0.3 + LEVEL, opaque: true }));
const between = (from, to, panes) => Array.from({ length: panes - 1 }, (_, i) => from + ((to - from) * (i + 1)) / panes);

const MIDDLE = (LONG.z0 + LONG.z1) / 2, PITCH = 1.522; // brackets and bars share these lines
const LONG_WINDOWS = windows(-287.6, -258.86, Array.from({ length: 19 }, (_, i) => MIDDLE + PITCH * (i - 9)));
const WEST_WINDOWS = windows(-246.21, -235.96, between(-246.21, -235.96, 7));
const EAST_WINDOWS = windows(-246.21, -236.04, between(-246.21, -236.04, 7));
// Glass strips up the backs of the notches on the long sides, with white bands at the floors
const strip = (from, to, tops) => tops.map((t) => opening(from + 0.08, to - 0.08, t, t + 2.7, { level: t + LEVEL + 0.3 }));
const northStrip = (from, to) => [opening(from + 0.08, to - 0.08, 0, SOFFIT, { level: 3.0 }), ...strip(from, to, TOPS.slice(0, 6))];

const DOORS = { mid: -241.09, half: 0.95, top: 2.3 }; // the west entrance's glazed pair
const SCREEN = [-246.1, -236.07];
const WEST_GROUND = [
  opening(...SCREEN, 0, 3.0, { posts: [...between(SCREEN[0], DOORS.mid - DOORS.half, 3), ...between(DOORS.mid + DOORS.half, SCREEN[1], 3)] }),
  opening(...SCREEN, 3.9, 4.55, { posts: between(...SCREEN, 7) }),
];
const NOTCH_DOOR = { mid: -247.29, w: 0.9, y: 0, h: 2.2, depth: 0.1, fill: BAR, reveal: WHITE };

const PILASTERS = [-280.84, -273.23, -265.62];
const PANELS = [[-286.72, -285.27], [-261.13, -259.68]]; // beside the stub walls: glass on the north, slats on the south
const GAPS = [[-287.6, -287.06], [-259.34, -258.86]]; // between the columns and the stub walls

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

// An upright rectangle on a side of the building, `depth` behind its wall's face
function rect(b, layer, { axis, wall: face, out }, s0, s1, y0, y1, depth) {
  const t = face - out * depth, p = (s, y) => (axis === 'x' ? [s, y, t] : [t, y, s]);
  b.quad(layer, p(s0, y0), p(s1, y0), p(s1, y1), p(s0, y1), axis === 'x' ? [0, 0, out] : [out, 0, 0]);
}

// A white box on a side of the building: s along it, o across. skip names its
// faces as seen there: start, end, inner (toward the wall), outer, top.
function block(b, { axis, out }, [s0, s1], [o0, o1], y0, y1, skip, bottom = true) {
  const names = axis === 'x'
    ? { start: 'left', end: 'right', outer: out > 0 ? 'front' : 'back', inner: out > 0 ? 'back' : 'front', top: 'top' }
    : { start: 'back', end: 'front', outer: out > 0 ? 'right' : 'left', inner: out > 0 ? 'left' : 'right', top: 'top' };
  const o = [Math.min(o0, o1), Math.max(o0, o1)];
  const [x, z] = axis === 'x' ? [[s0, s1], o] : [o, [s0, s1]];
  b.box(WHITE, ...x, y0, y1, ...z, { skip: skip.map((n) => names[n]).join(' '), bottom });
}

// The bars and solid lower panels of glazed openings
function glazing(b, side, openings) {
  for (const o of openings) {
    const s0 = o.mid - o.w / 2, s1 = o.mid + o.w / 2;
    if (o.opaque) rect(b, PANEL, side, s0, s1, o.y, o.level, BACK - 0.015);
    if (o.level) rect(b, BAR, side, s0, s1, o.level - 0.04, o.level + 0.04, BACK - 0.05);
    for (const s of o.posts) rect(b, BAR, side, s - 0.04, s + 0.04, o.y, o.y + o.h, BACK - 0.035);
  }
}

// ---------- the parts ----------
function tower(b, { x0, x1, z0, z1, sx, sz, back, side }) {
  const top = TOWER_TOP - COPING, above = ROOF - LAP;
  const [outX, inX] = sx > 0 ? [x1, x0] : [x0, x1], [outZ, inZ] = sz > 0 ? [z1, z0] : [z0, z1];
  const span = (u, v) => [Math.min(u, v), Math.max(u, v)];
  alongX(b, BRICK, outZ, x0, x1, sz, GROUND, top); // the two street faces
  alongZ(b, BRICK, outX, z0, z1, sx, GROUND, top);
  alongX(b, BRICK, inZ, ...span(back, outX), -sz, GROUND, top); // toward the two notches
  alongZ(b, BRICK, inX, ...span(side, outZ), -sx, GROUND, top);
  alongX(b, BRICK, inZ, ...span(back, inX), -sz, above, top); // and what shows above the roof
  alongZ(b, BRICK, inX, ...span(side, inZ), -sx, above, top);
  b.box(WHITE, x0 - LIP, x1 + LIP, top, TOWER_TOP, z0 - LIP, z1 + LIP, { bottom: true, topLayer: FLAT });
  // A pale strip down the outer corner, 0.12 wide and 5 cm proud
  const corner = (v, s) => span(v + s * 0.05, v - s * 0.07);
  b.box(WHITE, ...corner(outX, sx), GROUND, top, ...corner(outZ, sz));
}

function sunshade(b, row, top) {
  const { a0, a1, wall: w, edge, out, bays } = row, low = top - SHADE, soffit = low + COFFER;
  const front = edge - out * STEP, behind = front - out * BEAM, s0 = a0 + STEP, s1 = a1 - STEP;
  block(b, row, [a0, a1], [w, edge], soffit, top, ['inner']); // the slab: its edge is the fascia's upper part
  block(b, row, [s0, s1], [behind, front], low, soffit, ['top']); // the edge beam: the lower part
  const pitch = (a1 - a0 - BEAM) / bays;
  for (let i = 0; i <= bays; i++) {
    const s = a0 + BEAM / 2 + pitch * i;
    block(b, row, [Math.max(s - BEAM / 2, s0), Math.min(s + BEAM / 2, s1)], [w, behind], low, soffit, ['top', 'inner', 'outer']);
  }
  const mid = (w + behind) / 2; // the rib, its foot 1.5 cm above the brackets'
  block(b, row, [a0 + BEAM, a1 - BEAM], [mid - RIB / 2, mid + RIB / 2], low + 0.015, soffit, ['top', 'start', 'end']);
}

// The pipe railing round the outer edges of a top sunshade
const RAIL_HEIGHT = 1.0;
const railLine = ({ axis, a0, a1, wall: w, edge, out }) => {
  const s0 = a0 + 0.1, s1 = a1 - 0.1, front = edge - out * 0.1;
  return [[s0, w], [s0, front], [s1, front], [s1, w]].map(([s, o]) => (axis === 'x' ? [s, o] : [o, s]));
};
function railing(b, points) {
  const r = 0.02;
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1], points[i]];
    const x = [Math.min(p[0], q[0]) - r, Math.max(p[0], q[0]) + r], z = [Math.min(p[1], q[1]) - r, Math.max(p[1], q[1]) + r];
    for (let k = 1; k <= 5; k++) {
      const y = ROOF + (RAIL_HEIGHT * k) / 5;
      b.box('steel', ...x, y - 2 * r, y, ...z, { bottom: true });
    }
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2), half = 0.025;
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const px = p[0] + ((q[0] - p[0]) * k) / n, pz = p[1] + ((q[1] - p[1]) * k) / n;
      b.box('steel', px - half, px + half, ROOF, ROOF + RAIL_HEIGHT + 0.01, pz - half, pz + half);
    }
  }
}

function longSide(b, row, glazed) {
  const { wall: x, out } = row, { z0, z1 } = LONG, [west, east] = STUB_Z;
  alongZ(b, WHITE, x, z0, z1, out, LINTEL, ROOF, LONG_WINDOWS);
  glazing(b, row, LONG_WINDOWS);
  // Ground floor: the columns' feet at the ends, brick between the stub walls
  const gaps = GAPS.map((g) => opening(...g, 0, LINTEL, { fill: PANEL, reveal: WHITE }));
  alongZ(b, WHITE, x, z0, west[0], out, GROUND, LINTEL, [gaps[0]]);
  alongZ(b, WHITE, x, east[1], z1, out, GROUND, LINTEL, [gaps[1]]);
  const panels = PANELS.map(([from, to]) => opening(from, to, 0, LINTEL - 0.02, glazed ? { posts: [(from + to) / 2], level: 3.0 } : { fill: BAR }));
  alongZ(b, BRICK, x, west[1], east[0], out, GROUND, LINTEL, panels);
  if (glazed) glazing(b, row, panels);
  else for (const [from, to] of PANELS) for (let z = from + 0.06; z < to - 0.08; z += 0.15) rect(b, PANEL, row, z, z + 0.08, 0, LINTEL - 0.02, BACK - 0.02);
  const proud = [x, x + out * 0.17];
  block(b, row, [west[1], east[0]], proud, LINTEL - 0.03, SOFFIT, ['inner', 'start', 'end']);
  for (const z of PILASTERS) block(b, row, [z - 0.3, z + 0.3], proud, GROUND, LINTEL - 0.03, ['inner', 'top'], false);
}

function westEntrance(b) {
  glazing(b, ROW.west, WEST_GROUND);
  // The pair of doors: jambs, the line where they meet, head and foot rails
  const { mid, half, top } = DOORS, bar = (s0, s1, y0, y1) => rect(b, BAR, ROW.west, s0, s1, y0, y1, BACK - 0.05);
  bar(mid - half - 0.06, mid - half + 0.06, 0, 3.0);
  bar(mid + half - 0.06, mid + half + 0.06, 0, 3.0);
  bar(mid - 0.06, mid + 0.06, 0.2, top - 0.05);
  bar(mid - half + 0.06, mid + half - 0.06, top - 0.05, top + 0.05);
  bar(mid - half + 0.06, mid + half - 0.06, 0, 0.2);
}

function mainBlock(b) {
  longSide(b, ROW.north, true);
  longSide(b, ROW.south, false);
  alongX(b, WHITE, WEST, FIN.ws.x1, FIN.wn.x0, -1, GROUND, ROOF, [...WEST_GROUND, ...WEST_WINDOWS]);
  glazing(b, ROW.west, WEST_WINDOWS);
  westEntrance(b);
  // The whole east wall, down to the ground behind the library's link
  alongX(b, WHITE, EAST, FIN.es.x0, FIN.en.x0, 1, GROUND, ROOF, EAST_WINDOWS);
  glazing(b, ROW.east, EAST_WINDOWS);

  // Notches on the long sides: the window block's end walls, then the backs.
  // The south ones stop where the shafts begin.
  for (const [z, out] of [[LONG.z0, -1], [LONG.z1, 1]]) {
    alongX(b, WHITE, z, NW.back, LONG.north, out, GROUND, ROOF);
    alongX(b, WHITE, z, LONG.south, SW.back, out, GROUND, SHAFT_FOOT);
  }
  for (const [t, z0, z1] of [[NW, NW.z1, LONG.z0], [NE, LONG.z1, NE.z0]]) {
    const glass = northStrip(z0, z1);
    alongZ(b, WHITE, t.back, z0, z1, 1, GROUND, ROOF, glass);
    glazing(b, { axis: 'z', wall: t.back, out: 1 }, glass);
  }
  for (const [t, z0, z1] of [[SW, SW.z1, LONG.z0], [SE, LONG.z1, SE.z0]]) {
    const glass = strip(z0, z1, TOPS.slice(0, 3));
    alongZ(b, WHITE, t.back, z0, z1, -1, GROUND, SHAFT_FOOT, glass);
    glazing(b, { axis: 'z', wall: t.back, out: -1 }, glass);
  }
  // Notches at the ends: the back, then the side beyond the fin
  alongX(b, WHITE, SW.side, SW.x1, FIN.ws.x0, -1, GROUND, ROOF, [NOTCH_DOOR]);
  alongZ(b, WHITE, FIN.ws.x0, WEST, SW.side, -1, GROUND, ROOF);
  alongX(b, WHITE, NW.side, FIN.wn.x1, NW.x0, -1, GROUND, ROOF);
  alongZ(b, WHITE, FIN.wn.x1, WEST, NW.side, 1, GROUND, ROOF);
  alongX(b, WHITE, NE.side, FIN.en.x1, NE.x0, 1, GROUND, ROOF);
  alongZ(b, WHITE, FIN.en.x1, NE.side, EAST, 1, GROUND, ROOF);
  alongX(b, WHITE, SE.side, SE.x1, FIN.es.x0, 1, GROUND, ROOF);
  alongZ(b, WHITE, FIN.es.x0, SE.side, EAST, -1, GROUND, ROOF);

  // The fins end 3 cm down, inside the top sunshades
  for (const [name, f] of Object.entries(FIN)) {
    b.box(WHITE, f.x0, f.x1, name === 'es' ? LINK_TOP : GROUND, ROOF - 0.03, f.z0, f.z1, { skip: name[0] === 'w' ? 'front' : 'back', bottom: name === 'es' });
  }
  for (const s of SHAFTS) b.box(WHITE, s.x0, s.x1, SHAFT_FOOT, ROOF, s.z0, s.z1, { skip: s.hidden, bottom: true });
  for (const s of STUBS) b.box(BRICK, s.x0, s.x1, GROUND, SOFFIT, s.z0, s.z1, { skip: s.inner });
}

function rooftop(b) {
  b.flat(FLAT, ROOF_PLAN, ROOF);
  for (const r of PLANT) b.box(r.layer ?? WHITE, r.x0, r.x1, ROOF, r.top, r.z0, r.z1, { skip: r.hidden ?? '', topLayer: FLAT });
  for (const [x, z] of FANS) b.cylinder('white', x, z, 1.4, PLANT[0].top, PLANT[0].top + 0.5, { sides: 16 });
  for (const row of ROWS) railing(b, railLine(row));
}

// ---------- outlines ----------
// Each side from corner to corner, towers and notches included
const NORTH_EDGE = [ // west to east
  [NW.x1, NW.z0], [NW.x1, NW.z1], [NW.back, NW.z1], [NW.back, LONG.z0], [LONG.north, LONG.z0],
  [LONG.north, LONG.z1], [NE.back, LONG.z1], [NE.back, NE.z0], [NE.x1, NE.z0], [NE.x1, NE.z1],
];
const SOUTH_EDGE = [ // east to west
  [SE.x0, SE.z1], [SE.x0, SE.z0], [SE.back, SE.z0], [SE.back, LONG.z1], [LONG.south, LONG.z1],
  [LONG.south, LONG.z0], [SW.back, LONG.z0], [SW.back, SW.z1], [SW.x0, SW.z1], [SW.x0, SW.z0],
];
const eastEdge = (fin) => [ // north to south
  [NE.x0, NE.z1], [NE.x0, NE.side], [FIN.en.x1, NE.side], ...fin,
  [FIN.es.x0, EAST], [FIN.es.x0, SE.side], [SE.x1, SE.side], [SE.x1, SE.z1],
];
const westEdge = (fins) => [ // south to north
  [SW.x1, SW.z0], [SW.x1, SW.side], [FIN.ws.x0, SW.side], ...fins, [FIN.wn.x1, NW.side], [NW.x0, NW.side], [NW.x0, NW.z0],
];
// The ground plan, with the fins that reach the ground (the stub walls stand apart)
const PLAN = [
  ...NORTH_EDGE, ...eastEdge([[FIN.en.x1, FIN.en.z1], [FIN.en.x0, FIN.en.z1], [FIN.en.x0, EAST]]), ...SOUTH_EDGE,
  ...westEdge([
    [FIN.ws.x0, FIN.ws.z0], [FIN.ws.x1, FIN.ws.z0], [FIN.ws.x1, WEST], [FIN.wn.x0, WEST], [FIN.wn.x0, FIN.wn.z0], [FIN.wn.x1, FIN.wn.z0],
  ]),
];
// The roof, which stops at the window walls: the top sunshades carry on from there
const ROOF_PLAN = [
  ...NORTH_EDGE, ...eastEdge([[FIN.en.x1, EAST]]), ...SOUTH_EDGE, ...westEdge([[FIN.ws.x0, WEST], [FIN.wn.x1, WEST]]),
];

// ---------- walking ----------
function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Seaver Center, ${name}`, from, to, 0, kind);
  const nw = (NW.z1 + LONG.z0) / 2, ne = (LONG.z1 + NE.z0) / 2, end = (FIN.wn.x1 + NW.x0) / 2, stub = (STUB_Z[0][0] + STUB_Z[0][1]) / 2;
  return [
    go('north notch, west', [-229.8, nw], [-232.7, nw]),
    go('north notch, east', [-229.8, ne], [-232.7, ne]),
    go('south notch, west', [-252.5, nw], [-249.5, nw]),
    go('south notch, east', [-252.5, ne], [-249.5, ne]),
    go('southwest notch', [NOTCH_DOOR.mid, -297.3], [NOTCH_DOOR.mid, -295.2]),
    go('southwest notch door', [NOTCH_DOOR.mid, -295.2], [NOTCH_DOOR.mid, -293.8], 'blocked'),
    go('northwest notch', [end, -297.3], [end, -295.4]),
    go('northeast notch', [end, -249.1], [end, -251.0]),
    go('southeast notch', [NOTCH_DOOR.mid, -249.1], [NOTCH_DOOR.mid, -252.7]),
    go('under the north sunshade', [-229.7, -284], [-229.7, -262]),
    go('under the south sunshade', [-252.5, -284], [-252.5, -262]),
    go('north stub wall', [-231, stub - 0.9], [-231, stub + 0.9], 'blocked'),
    go('south stub wall', [-251.2, stub - 0.9], [-251.2, stub + 0.9], 'blocked'),
    go('west doors', [DOORS.mid, -296.1], [DOORS.mid, -294.5], 'blocked'),
  ];
}

export function buildSeaverCenter({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  mainBlock(b);
  for (const t of TOWERS) tower(b, t);
  for (const row of ROWS) for (const top of TOPS) sunshade(b, row, top);
  rooftop(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = (r, y0, y1) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, y0, y1);
  // Covered ground: under the lowest sunshades (the east one hangs over the link's roof)
  const covered = [ROW.north, ROW.south, ROW.west].map((row) => ({ height: SOFFIT, ring: scene(plan(shadePlan(row))) }));
  return {
    height: Math.max(...PLANT.map((r) => r.top)),
    collision: [
      ringSolid(b, PLAN, -Infinity, ROOF),
      ...STUBS.map((r) => box(r, -Infinity, SOFFIT)),
      ...TOWERS.map((r) => box(r, ROOF, TOWER_TOP)),
      ...PLANT.map((r) => box(r, ROOF, r.top)),
      // Overhead: the southeast fin, the shafts and every sunshade, each from its underside up
      box(FIN.es, LINK_TOP, ROOF),
      ...SHAFTS.map((r) => box(r, SHAFT_FOOT, ROOF)),
      ...ROWS.flatMap((row) => TOPS.map((top) => box(shadePlan(row), top - SHADE, top))),
      ...ROWS.flatMap((row) => railSolids(b, railLine(row), ROOF, ROOF + RAIL_HEIGHT, 0.05)),
    ],
    // The whole outline first, so no surveyed tree stands inside it, however short
    roofs: [
      { height: 0.1, ring: scene(PLAN) },
      ...STUBS.map((r) => ({ height: SOFFIT, ring: scene(plan(r)) })),
      { height: ROOF, ring: scene(PLAN) },
      ...TOWERS.map((r) => ({ height: TOWER_TOP, ring: scene(plan(r)) })),
      ...PLANT.map((r) => ({ height: r.top, ring: scene(plan(r)) })),
      ...covered,
    ],
    ceilings: covered,
    passages: passages(b),
    minimap: [scene(PLAN)],
  };
}
