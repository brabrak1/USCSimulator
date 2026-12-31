// School of Cinematic Arts, main building (USC code SCA): the Steven Spielberg
// Building (campus west) and the George Lucas Building (campus east), two plaster
// blocks with deep hipped tile roofs either side of a courtyard. Replaces
// cinema.js's shared builder for this building only. The courtyard between them
// (arcades, south wing over the passage, entrance pavilion, screens, tower) and
// the lane gateways are still drawn by cinema.js; this file builds up to them.
//   * Measured: the plan and the porches' piers (USC's outlines), the doors'
//     places (USC entrances), the roofs (LiDAR: 20.4 m at the walls, 30 degrees,
//     24.2 m at the top, a sunken well in the west block).
//   * Read off photographs, good to about 0.3 to 1 m: the courses, the frieze,
//     and the openings of the west front, the west lane wall, the west block's
//     34th Street gallery and both court faces.
// Guesses:
//   * the WHOLE Watt Way (campus-east) front: the west front mirrored, without its
//     two side doors. No photograph shows it. USC's outline proves the porch, its
//     three doors and the two projecting bays;
//   * the east lane wall, the east 34th Street gallery and the east arm, mirrored;
//   * the west front's north bay, mirrored from its south bay;
//   * the windows at 12.9 m on 34th Street, the east roof's well, the chimney's
//     place and height, the shapes of the court doors, every recess's depth, the
//     size of the frieze's diamonds, and all colors (by eye).
// Simplified: both lane walls stand on one line, x 211.95 (USC: 211.86 to 212.1);
// the wells are about 1 m narrower than LiDAR's, so that their rims are level; flat
// panels stand for the porches' carved scrolls.
// Left out: the inscription over the passage, fences, hedges, palms, lamp posts,
// rooftop equipment. Every door and grille is shut.
import { Builder, rectangle, circle } from './kit.js';
import { wall, openingOutline } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const PLASTER = 'stucco', STONE = 'stuccoStone', RED = 'redStone', TIMBER = 'timberBrown';
const GLASS = 'glassLight', METAL = 'darkFrame', IRON = 'black';
const ROSE = 'roseMarble'; // the pale pink stone set in the blank arches
const JOINT = 'birnkrantPanel'; // thin lines between the stone blocks

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east.
// s: the way the block's street front faces (-1 campus west, +1 campus east)
const X0 = 211.95; // the lane walls
const WEST = {
  name: 'west block', s: -1, x1: 256.1, front: -267.0, bayZ: -268.53, bays: [[215.74, 227.95], [240.06, 252.26]],
  court: -242.6, step: { x: 252.34, z: -248.72 }, recess: { x0: 228.0, x1: 240.2, z: -245.0 },
  arm: { x: 224.67, z: -234.75, solid: -234.82, link: -234.8 },
  stair: { x: 211.12, z0: -247.18, z1: -239.53 },
  gallery: { x: 256.88, z0: -265.52, z1: -250.25, at: [-262.6, -259.5, -256.4, -253.3] },
  well: [224.5, 245.4, -259.8, -251.6],
  porch: { z: -269.81, edge: -270.7, tiles: [227.1, 240.9], piers: [227.67, 229.43, 232.49, 235.53, 238.59, 240.35], doors: [230.98, 234.01, 237.05] }, // entrances 770, 929, 769
};
const EAST = {
  name: 'east block', s: 1, x1: 256.3, front: -193.9, bayZ: -192.4, bays: [[216.01, 228.22], [240.33, 252.54]],
  court: -218.3, step: { x: 252.45, z: -212.25 }, recess: { x0: 228.2, x1: 240.3, z: -215.95 },
  arm: { x: 224.72, z: -226.05, solid: -225.98, link: -226.0 },
  gallery: { x: 257.06, z0: -210.73, z1: -195.62, at: [-207.8, -204.7, -201.6, -198.5] },
  well: [224.5, 245.4, -209.35, -201.0],
  porch: { z: -191.1, edge: -190.2, tiles: [227.4, 241.2], piers: [227.95, 229.72, 232.76, 235.81, 238.84, 240.61], doors: [231.23, 234.27, 237.3] }, // entrances 931, 782, 783
};
// cinema.js's tower stands in the west block's inner corner, and its south wing
// over the passage runs between these lines (both are drawn there, not here)
const TOWER = [218.6, 224.4, -245.6, -239.8];
const LINK = { x0: 211.5, x1: 224.8, ceiling: 5.0, eave: 15.6 };

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under a door
const FRIEZE = 16.55; // plaster below, the red frieze above
const TERRACE = 7.7, BALUSTRADE = 8.6;
const OVERHANG = 1.3, SLOPE = Math.tan(Math.PI / 6);
const ROOF = { wall: 20.4, crest: 24.2, well: 20.2, edge: 20.4 - OVERHANG * SLOPE };
const SOFFIT = { wall: 20.15, edge: 19.45 };
const WALL_TOP = SOFFIT.wall + 0.02;
const RAFTER = { spacing: 0.85, width: 0.14, height: 0.2, reach: 1.24 };

// Level bands, standing `out` proud of the walls
const BASE = { layer: RED, y0: START, y1: 0.9, out: 0.06 };
const LOWER = { layer: STONE, y0: 2.85, y1: 2.97, out: 0.06 };
const SECOND = { layer: STONE, y0: 5.1, y1: 5.3, out: 0.05 };
const THIRD = { layer: STONE, y0: 7.6, y1: 7.8, out: 0.05 };
const CAP = { layer: STONE, y0: 16.3, y1: FRIEZE, out: 0.12 };
const ASHLAR = { layer: STONE, y0: 0.88, y1: 2.87, out: 0.02 };
const HOOD = 4.15; // the top of the lower course where it lifts over an arch

// ---------- flat shapes ----------
// What is left of a convex shape where nx p + ny q <= limit
function cutBy(points, nx, ny, limit) {
  const out = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], a = nx * p[0] + ny * p[1] - limit, c = nx * q[0] + ny * q[1] - limit;
    if (a <= 0) out.push(p);
    if (a * c < 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - c), p[1] + ((q[1] - p[1]) * a) / (a - c)]);
  });
  return out;
}
const areaOf = (points) => Math.abs(points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]; return sum + (p[0] - points[0][0]) * (q[1] - points[0][1]) - (q[0] - points[0][0]) * (p[1] - points[0][1]); }, 0)) / 2;
const seen = (points) => points.length > 2 && areaOf(points) > 1e-4;

// A convex shape with another one (given by its sides, as cutBy takes them) taken out: convex pieces
function without(shape, sides) {
  if (!seen(sides.reduce((rest, side) => cutBy(rest, ...side), shape))) return [shape];
  const out = [];
  let rest = shape;
  for (const [nx, ny, limit] of sides) {
    const piece = cutBy(rest, -nx, -ny, -limit);
    if (seen(piece)) out.push(piece);
    rest = cutBy(rest, nx, ny, limit);
  }
  return out;
}
const oblong = ([p0, p1, q0, q1]) => [[p0, q0], [p1, q0], [p1, q1], [p0, q1]];
const sidesOf = ([p0, p1, q0, q1]) => [[-1, 0, -p0], [1, 0, p1], [0, -1, -q0], [0, 1, q1]];

// ---------- faces ----------
// A wall's own measurements: `a` along it (the plan coordinate that changes), `o`
// out of it. dir: which way it runs with the outside on its right, as kit-walls
// draws; skip: the side of a box standing on it that nobody sees.
const zFace = (z, way) => ({ at: (a, o = 0) => [a, z + way * o], out: [0, 0, way], axis: [1, 0, 0], dir: way, skip: way > 0 ? 'back' : 'front' });
const xFace = (x, way) => ({ at: (a, o = 0) => [x + way * o, a], out: [way, 0, 0], axis: [0, 0, 1], dir: -way, skip: way > 0 ? 'left' : 'right' });
const point = (f, a, y, o = 0) => { const [x, z] = f.at(a, o); return [x, y, z]; };

function rect(b, layer, f, a0, a1, y0, y1, o = 0) {
  b.quad(layer, point(f, a0, y0, o), point(f, a1, y0, o), point(f, a1, y1, o), point(f, a0, y1, o), f.out);
}
function flatShape(b, layer, f, points, o) {
  for (let i = 1; i < points.length - 1; i++) b.tri(layer, point(f, ...points[0], o), point(f, ...points[i], o), point(f, ...points[i + 1], o), f.out);
}
// A box from `o0` to `o1` out of a face; one that starts at the face itself has no back
function block(b, layer, f, a0, a1, y0, y1, o1, o0 = 0) {
  const [xa, za] = f.at(a0, o0), [xb, zb] = f.at(a1, o1);
  b.box(layer, Math.min(xa, xb), Math.max(xa, xb), y0, y1, Math.min(za, zb), Math.max(za, zb), { skip: o0 === 0 ? f.skip : '', bottom: true });
}

// Thin diagonal strips both ways over a convex shape, cut off at its edges and
// round `holes` ([a0, a1, y0, y1]). pitch: how wide (and high) each diamond is
function lattice(b, layer, f, shape, { pitch, width, out, holes = [] }) {
  const n = Math.SQRT1_2, step = pitch * n;
  const mid = [0, 1].map((k) => (Math.min(...shape.map((p) => p[k])) + Math.max(...shape.map((p) => p[k]))) / 2);
  for (const ny of [n, -n]) {
    const zero = n * mid[0] + ny * mid[1], across = shape.map((p) => n * p[0] + ny * p[1] - zero);
    for (let k = Math.ceil(Math.min(...across) / step); k * step <= Math.max(...across); k++) {
      const c = zero + k * step;
      let pieces = [cutBy(cutBy(shape, n, ny, c + width / 2), -n, -ny, width / 2 - c)].filter(seen);
      for (const hole of holes) pieces = pieces.flatMap((piece) => without(piece, sidesOf(hole)));
      for (const piece of pieces) flatShape(b, layer, f, piece, out);
    }
  }
}

// Joint lines of coursed stone over a stretch of wall, left out of `holes`
function joints(b, f, a0, a1, y0, y1, out, holes = []) {
  const rows = Math.max(1, Math.round((y1 - y0) / 0.39)), high = (y1 - y0) / rows, long = 0.8, half = 0.0075;
  const line = (area) => {
    let pieces = [oblong(area)];
    for (const hole of holes) pieces = pieces.flatMap((piece) => without(piece, sidesOf(hole)));
    for (const piece of pieces) flatShape(b, JOINT, f, piece, out);
  };
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * high;
    if (r) line([a0, a1, y - half, y + half]);
    for (let k = Math.ceil(a0 / long) - 1; k * long < a1; k++) {
      const a = k * long + (r % 2 ? long / 2 : 0);
      if (a > a0 + 0.1 && a < a1 - 0.1) line([a - half, a + half, y + half, y + high - half]);
    }
  }
}

// ---------- openings ----------
// { a: middle on the plan, y, w, h, arch, depth, fill, reveal, frame, sill, bars,
// hood, dress }. frame: width of the stone surround; sill: it runs along the
// bottom too; hood: the lower course lifts over it; dress: what is drawn in or
// under the opening once it is cut.

// The stone surround, 6 cm proud, with its outer and inner edges
function surround(b, f, o) {
  const out = 0.06, sill = o.sill ? o.frame : 0;
  const inner = openingOutline({ ...o, at: o.a });
  const outer = openingOutline({ ...o, at: o.a, y: o.y - sill, w: o.w + o.frame * 2, h: o.h + o.frame + sill });
  for (let i = o.sill ? 0 : 1; i < inner.length; i++) {
    const j = (i + 1) % inner.length;
    b.quad(STONE, point(f, ...outer[i], out), point(f, ...outer[j], out), point(f, ...inner[j], out), point(f, ...inner[i], out), f.out);
    for (const [line, way] of [[outer, 1], [inner, -1]]) {
      const da = line[j][0] - line[i][0], dy = line[j][1] - line[i][1];
      b.quad(STONE, point(f, ...line[i]), point(f, ...line[j]), point(f, ...line[j], out), point(f, ...line[i], out), [f.axis[0] * dy * way, -da * way, f.axis[2] * dy * way]);
    }
  }
}

// The lower course lifted over an arch: a round hood on the arch's own center.
// Returns the stretch to leave out of the level course.
function hood(b, f, o) {
  const spring = o.y + o.h - o.w / 2, r1 = HOOD - spring, r0 = r1 - (LOWER.y1 - LOWER.y0), steps = 14, out = LOWER.out;
  const first = Math.asin((LOWER.y0 - spring) / r0), sweep = Math.PI - 2 * first;
  const p = (i, r, t) => { const turn = first + (sweep * i) / steps; return point(f, o.a + Math.cos(turn) * r, spring + Math.sin(turn) * r, t); };
  for (let i = 0; i < steps; i++) {
    const turn = first + (sweep * (i + 0.5)) / steps, away = [f.axis[0] * Math.cos(turn), Math.sin(turn), f.axis[2] * Math.cos(turn)];
    b.quad(STONE, p(i, r0, out), p(i, r1, out), p(i + 1, r1, out), p(i + 1, r0, out), f.out);
    b.quad(STONE, p(i, r1, 0), p(i + 1, r1, 0), p(i + 1, r1, out), p(i, r1, out), away);
    b.quad(STONE, p(i, r0, 0), p(i + 1, r0, 0), p(i + 1, r0, out), p(i, r0, out), away.map((v) => -v));
  }
  const half = Math.cos(first) * r0;
  return [o.a - half, o.a + half];
}

const stoneSill = (b, f, o) => block(b, STONE, f, o.a - o.w / 2 - 0.06, o.a + o.w / 2 + 0.06, o.y - 0.1, o.y, 0.05);
const deepSill = (b, f, o) => { inlaid(b, f, o); block(b, STONE, f, o.a - 1.3, o.a + 1.3, 7.85, o.y, 0.09); };
const inlaid = (b, f, o) => lattice(b, STONE, f, openingOutline({ ...o, at: o.a }), { pitch: 0.45, width: 0.025, out: 0.015 - o.depth });

// A flush door leaf `w` by `h` in the back of an opening: dark joints and a handle
const leaf = (a, w, h) => (b, f, o) => {
  const l = a - w / 2, r = a + w / 2, t = 0.018, out = 0.01 - o.depth;
  rect(b, 'darkStone', f, l, l + t, 0, h - t, out);
  rect(b, 'darkStone', f, r - t, r, 0, h - t, out);
  rect(b, 'darkStone', f, l, r, h - t, h, out);
  rect(b, METAL, f, r - 0.15, r - 0.11, 0.95, 1.15, out + 0.01);
};

// A pair of glazed doors: dark stiles, a rail and a foot; and, over the lobby
// doors, a dark lattice with a transom at the springing of the arch
const doors = (latticed) => (b, f, o) => {
  const l = o.a - o.w / 2, r = o.a + o.w / 2, head = o.arch ? o.y + o.h - o.w / 2 : o.h, out = 0.035 - o.depth;
  if (latticed) lattice(b, METAL, f, openingOutline({ ...o, at: o.a }), { pitch: 0.42, width: 0.035, out: out - 0.015 });
  for (const [a0, a1] of [[l, l + 0.09], [o.a - 0.07, o.a + 0.07], [r - 0.09, r]]) rect(b, METAL, f, a0, a1, 0, head, out);
  for (const [y0, y1] of [[0, 0.25], [head - 0.12, head]]) rect(b, METAL, f, l, r, y0, y1, out + 0.005);
};

// A shut iron grille of upright and level bars, a little way into its opening
function grille(b, f, o) {
  const l = o.a - o.w / 2, top = o.y + o.h, t = 0.016;
  for (let i = 0, n = Math.round(o.w / 0.16); i <= n; i++) rect(b, IRON, f, l + (o.w * i) / n - t, l + (o.w * i) / n + t, 0, top, -0.15);
  for (let i = 0, n = Math.round(o.h / 0.2); i <= n; i++) rect(b, IRON, f, l, l + o.w, o.y + (o.h * i) / n - (i ? t * 2 : 0), o.y + (o.h * i) / n + (i ? 0 : t * 2), -0.145);
}

const glazed = { depth: 0.2, fill: GLASS, barLayer: METAL, barWidth: 0.022 };
const pane = (a, y, w, h, { frame = 0, across = 2, up = 3, arch } = {}) => ({ ...glazed, a, y, w, h, arch, frame, sill: frame > 0, reveal: frame ? STONE : PLASTER, bars: { across, up }, dress: frame ? null : stoneSill });
const blank = (a, y, w, h) => ({ a, y, w, h, depth: 0.12, fill: PLASTER, reveal: PLASTER, dress: stoneSill });
const panel = (a, middle, w = 1.0, h = 1.0) => ({ a, y: middle - h / 2, w, h, depth: 0.06, fill: PLASTER, frame: 0.14, sill: true });
const high = (a, w = 0.95, h = 1.1, frame = 0.28, middle = 17.95) => pane(a, middle - h / 2, w, h, { frame, across: 3, up: 3 });
const door = (a, h = 2.3, frame = 0.18) => ({ a, y: 0, w: 1.0, h, depth: 0.12, fill: PLASTER, frame, dress: leaf(a, 1.0, h) });
const plainDoor = (a) => ({ a, y: 0, w: 1.2, h: 2.5, depth: 0.15, fill: GLASS, frame: 0.15, dress: doors(false) });
const lobbyDoor = (a, w, h) => ({ a, y: 0, w, h, arch: 'round', depth: 0.35, fill: GLASS, frame: 0.2, dress: doors(true) });
// The ground-floor arches stand on the red base; those with a door start at the ground
const ARCH = { arch: 'round', frame: 0.35, hood: true };
const blindArch = (a) => ({ ...ARCH, a, y: 0.9, w: 1.6, h: 2.55, depth: 0.12, fill: ROSE, dress: inlaid });
const doorArch = (a, w, h) => ({ ...ARCH, a, y: 0, w, h: 3.45, depth: 0.12, fill: PLASTER, dress: leaf(a, 1.0, h) });
const glassArch = (a) => ({ ...ARCH, ...glazed, a, y: 0.9, w: 1.5, h: 2.55, bars: { across: 2, up: 3 } });

// Two square openings and, between them, an arched one with a narrow strip on
// either side, all in stone. fill: glass, or the pink stone of the blank ones
function threefold([left, middle, right], fill) {
  const glass = fill === GLASS, kind = glass ? { ...glazed } : { depth: 0.08, fill, dress: inlaid };
  const bars = (across, up) => (glass ? { bars: { across, up } } : {});
  const frame = (b, f, o) => {
    if (!glass) inlaid(b, f, o);
    for (const k of [-1, 1]) {
      const strip = (from, to, y0, y1) => block(b, STONE, f, Math.min(o.a + k * from, o.a + k * to), Math.max(o.a + k * from, o.a + k * to), y0, y1, 0.06);
      strip(1.17, 1.32, 12.5, 13.9);
      strip(0.72, 1.32, 13.9, 14.05);
    }
    block(b, STONE, f, o.a - 1.4, o.a + 1.4, 12.35, 12.5, 0.09);
  };
  return [
    ...[left, right].map((a) => ({ ...kind, ...bars(3, 3), a, y: 12.5, w: 1.3, h: 1.4, frame: 0.2, sill: true })),
    { ...kind, ...bars(2, 3), a: middle, y: 12.5, w: 1.2, h: 2.0, arch: 'round', frame: 0.12, dress: frame },
    ...[-1, 1].map((k) => ({ ...kind, ...bars(1, 3), a: middle + k * 0.945, y: 12.5, w: 0.45, h: 1.4 })),
  ];
}

// ---------- outlines ----------
// A block's outline above the terrace, with the outside on the right of every
// edge. Each edge has a name; EAST's are the same, mirrored.
const EDGES = ['passage', 'armNorth', 'courtSouth', 'recessSide', 'recessBack', 'recessSide', 'courtNorth', 'stepNorth', 'stepCourt', 'north',
  'frontNorth', 'baySide', 'bayNorth', 'baySide', 'centre', 'baySide', 'baySouth', 'baySide', 'frontSouth', 'lane', 'stairSide', 'stair', 'stairSide', 'armLane'];
function cornersOf(B, end = B.arm.z) {
  const { x1, front, bayZ, bays: [S, N], court, step, recess: R, arm, stair: T } = B;
  return [
    [X0, end], [arm.x, end], [arm.x, court], [R.x0, court], [R.x0, R.z], [R.x1, R.z], [R.x1, court], [step.x, court], [step.x, step.z], [x1, step.z],
    [x1, front], [N[1], front], [N[1], bayZ], [N[0], bayZ], [N[0], front], [S[1], front], [S[1], bayZ], [S[0], bayZ], [S[0], front], [X0, front],
    ...(T ? [[X0, T.z0], [T.x, T.z0], [T.x, T.z1], [X0, T.z1]] : []),
  ];
}
function edgesOf(B) {
  const corners = cornersOf(B);
  let edges = corners.map((p, i) => ({ name: EDGES[i], p, q: corners[(i + 1) % corners.length] }));
  if (B.s > 0) edges = edges.reverse().map(({ name, p, q }) => ({ name, p: q, q: p }));
  for (const edge of edges) {
    const { p, q } = edge;
    edge.length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    edge.d = [(q[0] - p[0]) / edge.length, (q[1] - p[1]) / edge.length];
    edge.out = [-edge.d[1], edge.d[0]];
  }
  edges.forEach((edge, i) => {
    const before = edges[(i + edges.length - 1) % edges.length];
    edge.before = before.out;
    edge.outward = before.d[0] * edge.d[1] - before.d[1] * edge.d[0] < 0; // is its first corner an outside corner?
    before.outwardEnd = edge.outward;
  });
  return edges;
}
// The wall on an edge. lo, hi: 1 where its bands run on round an outside corner
function runOf({ p, q, d, outwardEnd }) {
  const alongX = Math.abs(d[0]) > 0.5, dir = Math.sign(alongX ? d[0] : d[1]), k = alongX ? 0 : 1, turn = outwardEnd ? 1 : 0;
  return { f: alongX ? zFace(p[1], dir) : xFace(p[0], -dir), a0: Math.min(p[k], q[k]), a1: Math.max(p[k], q[k]), lo: dir < 0 ? turn : 0, hi: dir > 0 ? turn : 0 };
}

// ---------- walls ----------
// A wall with its openings cut out and dressed
function skin(b, layer, { f, a0, a1 }, y0, y1, openings = [], options) {
  const [from, to] = f.dir > 0 ? [a0, a1] : [a1, a0];
  wall(b, layer, f.at(from), f.at(to), y0, y1, openings.map(({ frame, sill, dress, hood: lifted, a, ...o }) => ({ reveal: STONE, ...o, at: (a - from) * f.dir })), options);
  for (const o of openings) {
    if (o.frame) surround(b, f, o);
    o.dress?.(b, f, o);
  }
}

// How much of a band between y0 and y1 an opening and its surround take out
function gapOf(o, y0, y1) {
  const frame = o.frame ?? 0, top = o.y + o.h + frame;
  if (o.y - (o.sill ? frame : 0) >= y1 || top <= y0) return null;
  let half = o.w / 2 + frame;
  const spring = o.y + o.h - o.w / 2;
  if (o.arch && y1 > spring) half = Math.sqrt(Math.max(0, half ** 2 - (Math.min(y1, top) - spring) ** 2)); // its ends tuck in behind the curve
  return [o.a - half, o.a + half];
}

// A level band along a wall, stopping at the openings and at `cuts` ([a0, a1, y0, y1]).
// Returns the stretches it covers.
function band(b, { f, a0, a1, lo, hi }, { layer, y0, y1, out }, openings = [], cuts = []) {
  const gaps = [...openings.map((o) => gapOf(o, y0, y1)).filter(Boolean), ...cuts.filter((c) => c[2] < y1 && c[3] > y0)].sort((p, q) => p[0] - q[0]);
  const end = a1 + hi * out, covered = [];
  let start = a0 - lo * out;
  for (const [g0, g1] of [...gaps, [end, end]]) {
    const stop = Math.min(g0, end);
    if (stop - start > 0.02) { block(b, layer, f, start, stop, y0, y1, out); covered.push([start, stop]); }
    start = Math.max(start, g1);
  }
  return covered;
}

// One whole wall: plaster, courses, stone blocks, the cap and the latticed frieze.
// up: its frieze windows; ashlar: the stretch of stone blocks; cuts: no bands there
function dressWall(b, run, { from = START, top, openings = [], up = [], frieze = true, courses = [BASE, LOWER, SECOND, THIRD], ashlar, cuts = [] } = {}) {
  const { f, a0, a1 } = run;
  skin(b, PLASTER, run, from, frieze ? FRIEZE : top ?? WALL_TOP, openings);
  const lifted = openings.filter((o) => o.hood).map((o) => [...hood(b, f, o), LOWER.y0, LOWER.y1]);
  for (const course of courses) band(b, run, course, openings, [...cuts, ...lifted]);
  if (ashlar) {
    const part = { f, a0: Math.max(a0, ashlar[0]), a1: Math.min(a1, ashlar[1]), lo: ashlar[0] <= a0 ? run.lo : 0, hi: ashlar[1] >= a1 ? run.hi : 0 };
    for (const [s0, s1] of band(b, part, ASHLAR, openings, cuts)) joints(b, f, s0, s1, BASE.y1, LOWER.y0, ASHLAR.out + 0.012);
  }
  if (!frieze) return;
  band(b, run, CAP);
  skin(b, RED, run, FRIEZE, WALL_TOP, up);
  lattice(b, STONE, f, oblong([a0, a1, FRIEZE + 0.02, FRIEZE + 3.22]), {
    pitch: 0.8, width: 0.03, out: 0.015, holes: up.map((o) => [o.a - o.w / 2 - o.frame, o.a + o.w / 2 + o.frame, o.y - o.frame, o.y + o.h + o.frame]),
  });
}

const EVERYWHERE = [-Infinity, Infinity];
// Rows above the ground floor that every plain bay repeats: framed panels, tall
// windows, windows. isGlass: which places have glass (the others are blank)
const rows = (places, w, isGlass = () => true) => places.flatMap((a, i) => [
  panel(a, 6.4),
  isGlass(i) ? pane(a, 8.05, w, 2.4, { across: 2, up: 4 }) : blank(a, 8.05, w, 2.4),
  isGlass(i) ? pane(a, 12.9, w, 1.6) : blank(a, 12.9, w, 1.6),
]);

// The end of the lane wall beside the passage: a shut grille, a panel, a loggia
// and a window. edge: the stretch of stone blocks
const ARMS = {
  west: { edge: [-238.0, -234.8], grille: -236.025, panel: -236.15, loggia: -236.425, column: -236.9, window: -236.3 },
  east: { edge: [-226.0, -222.8], grille: -224.775, panel: -224.65, loggia: -224.375, column: -223.9, window: -224.5 }, // mirrored, a guess
};
const armOpenings = (A) => [
  { a: A.grille, y: 0, w: 1.95, h: 3.05, depth: 0.8, fill: PLASTER, dress: grille },
  panel(A.panel, 6.0, 0.9, 1.1),
  { a: A.loggia, y: 7.95, w: 2.95, h: 1.8, depth: 1.2, fill: PLASTER, reveal: PLASTER, dress: stoneSill },
  pane(A.window, 11.4, 1.1, 1.6),
];
const armCut = (A) => [A.edge[0] - 0.1, A.edge[1] + 0.1, 1.0, 7.9];
function armFace(b, A) {
  const f = xFace(X0, -1), [e0, e1] = A.edge, [entry, plate] = armOpenings(A), top = 7.3;
  const outline = (o, by) => [o.a - o.w / 2 - by, o.a + o.w / 2 + by, o.y - by, o.y + o.h + by];
  wall(b, STONE, f.at(e0), f.at(e1), START, top, [entry, plate].map((o) => ({ at: o.a - e0, y: o.y, w: o.w, h: o.h, depth: 0.02, fill: null, reveal: STONE })), { inset: -0.02 });
  joints(b, f, e0, e1, BASE.y1, top, 0.032, [[...outline(entry, 0).slice(0, 3), 3.5], outline(plate, 0.14)]);
  const edge = Math.abs(e0 - A.grille) > Math.abs(e1 - A.grille) ? e0 : e1; // where the blocks stop in the open
  block(b, STONE, f, edge - 0.06, edge + 0.06, BASE.y1, top, 0.05);
  block(b, STONE, f, A.grille - 1.08, A.grille + 1.08, 3.05, 3.5, 0.08);
  block(b, STONE, f, edge === e0 ? e0 - 0.1 : e0, edge === e1 ? e1 + 0.1 : e1, top, 7.55, 0.15);
  const [x, z] = f.at(A.column, -0.25);
  b.cylinder(STONE, x, z, 0.14, 7.95, 9.75, { cap: false });
}

// What each wall holds, by edge name
function wallsOf(B) {
  const west = B.s < 0, D = B.porch.doors, G = B.gallery;
  const south = west ? [218.85, 221.9, 225.0] : [219.1, 222.15, 225.25], north = west ? [243.05, 246.15, 249.2] : [243.3, 246.4, 249.45];
  const lane = west ? [-263.2, -260.4, -257.6, -252.4] : [-197.6, -200.4, -203.9, -207.2];
  const recess = west ? [231.05, 234.1, 237.15] : [231.15, 234.2, 237.2];
  const frontal = { ashlar: EVERYWHERE };
  const court = west
    ? { south: [plainDoor(226.51)], north: [plainDoor(241.91), plainDoor(247.67)], step: [door(-247.2), pane(-244.4, 8.5, 0.6, 0.6, { frame: 0.14, up: 2 })] }
    : { south: [], north: [241.77, 244.82, 247.91].map(plainDoor), step: [door(-213.2), pane(-216.4, 8.5, 0.6, 0.6, { frame: 0.14, up: 2 })] };
  const arcaded = [BASE, LOWER, THIRD]; // the second course would be inside the arcade's roof
  return {
    passage: { from: LINK.eave - 0.1, courses: [] },
    armNorth: { openings: [pane(west ? -237.2 : -223.6, 7.9, 1.3, 2.2, { arch: 'round', frame: 0.2, up: 2 })], courses: [BASE, LOWER, SECOND], cuts: [] },
    courtSouth: { openings: [...court.south, pane(226.4, 8.5, 0.8, 1.0, { frame: 0.16 }), pane(226.4, 12.7, 0.8, 1.0, { frame: 0.16 })], up: [high(226.4, 0.8, 1.0, 0.2)], courses: arcaded },
    recessSide: { from: TERRACE, courses: [] },
    recessBack: {
      from: TERRACE, courses: [], up: recess.map((a) => high(a, 1.5, 1.4, 0.35, 17.85)),
      openings: [...recess.map((a) => pane(a, 7.9, 1.45, 2.5, { arch: 'round', frame: 0.2, up: 2 })), ...threefold(recess, GLASS)],
    },
    courtNorth: {
      courses: arcaded, up: [high(242.0, 0.8, 0.9, 0.2, 18), high(244.7, 0.8, 0.9, 0.2, 18), high(248.1, 1.1, 1.1, 0.2, 18)],
      openings: [...court.north, ...[[248.2, 1.3], [244.7, 0.6], [242.1, 0.6]].flatMap(([a, w]) => [pane(a, 8.0, w, 2.3, { across: w > 1 ? 2 : 1 }), pane(a, 12.9, w, 1.5, { across: w > 1 ? 2 : 1 })])],
    },
    stepNorth: { openings: court.step },
    stepCourt: {},
    // The gallery stands in front of the lower part, which gallery() draws
    north: { from: 5.4, ashlar: EVERYWHERE, cuts: [[G.z0, G.z1, -1, 5.5]], up: G.at.map((a) => high(a)), openings: G.at.flatMap((a) => [pane(a, 7.9, 1.3, 2.5, { up: 4 }), pane(a, 12.9, 1.3, 1.6)]) },
    frontNorth: frontal, frontSouth: frontal, baySide: frontal,
    // The second doors (entrances 2379 and 2378) are the west front's only
    baySouth: { ...frontal, up: south.map((a) => high(a)), openings: [blindArch(south[0]), blindArch(south[1]), west ? doorArch(224.84, 1.6, 2.1) : blindArch(south[2]), ...rows(south, 1.6, (i) => i === 0)] },
    bayNorth: { ...frontal, up: north.map((a) => high(a)), openings: [blindArch(north[0]), west ? doorArch(246.43, 1.6, 2.1) : blindArch(north[1]), blindArch(north[2]), ...rows(north, 1.6, (i) => i === 2)] },
    centre: {
      ...frontal, courses: [BASE, LOWER, THIRD], up: D.map((a) => high(a, 1.5, 1.4, 0.35, 17.85)),
      openings: [
        ...D.map((a) => lobbyDoor(a, 2.1, 4.65)),
        ...D.map((a) => ({ a, y: 8.2, w: 1.45, h: 2.2, arch: 'round', depth: 0.1, fill: ROSE, frame: 0.5, dress: deepSill })),
        ...threefold(D, ROSE),
      ],
    },
    lane: {
      up: lane.map((a) => high(a)), ashlar: west ? [B.front, B.front + 4] : [B.front - 4, B.front], cuts: west ? [] : [armCut(ARMS.east)],
      openings: [
        ...lane.map((a) => (a === -203.9 ? doorArch(a, 1.5, 2.3) : glassArch(a))), ...rows(lane, 1.3),
        ...(west ? [] : [door(-210.4), ...armOpenings(ARMS.east)]), // entrances 2381 and 2382 are on the east wall
      ],
    },
    stairSide: { frieze: false, courses: [BASE, SECOND, THIRD] },
    stair: {
      frieze: false, courses: [BASE, SECOND, THIRD],
      openings: [
        ...[-241.0, -243.0].map((a) => ({ a, y: 0.9, w: 1.0, h: 2.3, arch: 'round', depth: 0.12, fill: PLASTER, frame: 0.2 })), door(-246.0), // entrance 2380
        ...[4.1, 8.25, 11.7, 15.6].map((y) => ({ ...glazed, a: -240.45, y: y - 0.35, w: 0.35, h: 0.7, reveal: PLASTER })), // the second is 0.35 m up, clear of the course
      ],
    },
    armLane: { openings: armOpenings(ARMS.west), cuts: [armCut(ARMS.west)] },
  };
}

// The side of the passage, under the south wing; entrances 776 and 930 in the west one
function passageWall(b, B) {
  const run = { f: zFace(B.arm.z, -B.s), a0: X0, a1: B.arm.x, lo: 0, hi: 0 };
  const pair = B.s < 0 ? [217.37, 218.54].map((a) => ({ ...door(a, 2.3, 0.1), w: 0.95, dress: leaf(a, 0.95, 2.3) })) : [];
  skin(b, STONE, run, START, LINK.ceiling, pair);
  band(b, run, BASE, pair);
  joints(b, run.f, X0, B.arm.x, BASE.y1, LINK.ceiling, 0.012, pair.map((o) => [o.a - o.w / 2 - 0.1, o.a + o.w / 2 + 0.1, 0, 2.4]));
  // The south wing stands a little proud of both walls: close its ends there
  const end = zFace(B.arm.link, B.s);
  for (const [a0, a1] of [[LINK.x0, X0], [B.arm.x, LINK.x1]]) {
    for (const [layer, y0, y1] of [[STONE, LINK.ceiling, LINK.ceiling + 0.3], [PLASTER, LINK.ceiling + 0.3, LINK.eave - 0.7], [RED, LINK.eave - 0.7, LINK.eave]]) rect(b, layer, end, a0, a1, y0, y1);
  }
}

function blockWalls(b, B, edges) {
  const content = wallsOf(B), west = B.s < 0;
  for (const edge of edges) {
    const run = runOf(edge), what = content[edge.name];
    if (edge.name === 'armNorth' && west) {
      // Beside the tower the wall runs up plain, without a frieze or eaves
      dressWall(b, { ...run, a0: TOWER[3], lo: 0 }, what);
      dressWall(b, { ...run, a1: TOWER[3], hi: 0 }, { frieze: false, top: ROOF.wall, courses: what.courses });
    } else dressWall(b, run, what);
  }
  armFace(b, west ? ARMS.west : ARMS.east);
  passageWall(b, B);
}

// ---------- the terrace on the court side ----------
function terrace(b, B) {
  const { recess: R, court, s } = B, f = zFace(court, -s), deep = Math.abs(R.z - court), west = s < 0;
  const lobby = (west ? [231.06, 234.1, 237.14] : [231.14, 234.18, 237.22]).map((a) => lobbyDoor(a, 1.9, 3.9));
  const run = { f, a0: R.x0, a1: R.x1, lo: 0, hi: 0 };
  skin(b, PLASTER, run, START, TERRACE, lobby);
  for (const course of [BASE, LOWER, THIRD]) band(b, run, course, lobby);
  b.flat(STONE, rectangle(R.x0, R.x1, Math.min(court, R.z), Math.max(court, R.z)), TERRACE);
  // Balustrade on the wall's top, with a pedestal in front of each column
  const columns = [0, 1, 2, 3].map((i) => R.x0 + 1.5 + ((R.x1 - R.x0 - 3) * i) / 3);
  block(b, STONE, f, R.x0, R.x1, TERRACE, 7.82, -0.01, -0.29);
  block(b, STONE, f, R.x0, R.x1, BALUSTRADE - 0.14, BALUSTRADE, 0.02, -0.3);
  for (const a of columns) block(b, STONE, f, a - 0.25, a + 0.25, 7.82, BALUSTRADE - 0.14, -0.02, -0.28);
  for (let a = R.x0 + 0.2; a < R.x1 - 0.1; a += 0.32) {
    if (columns.every((c) => Math.abs(c - a) > 0.33)) block(b, STONE, f, a - 0.06, a + 0.06, 7.82, BALUSTRADE - 0.14, -0.09, -0.21);
  }
  // Pergola
  for (const a of columns) {
    const [x, z] = f.at(a, -0.65);
    b.cylinder(STONE, x, z, 0.15, TERRACE, 10.75, { cap: false });
    block(b, STONE, f, a - 0.2, a + 0.2, 10.72, 10.9, -0.45, -0.85);
  }
  block(b, TIMBER, f, R.x0, R.x1, 10.9, 11.15, -0.55, -0.75);
  const n = Math.round((R.x1 - R.x0 - 0.5) / 0.5);
  for (let i = 0; i <= n; i++) {
    const a = R.x0 + 0.25 + ((R.x1 - R.x0 - 0.5) * i) / n;
    block(b, TIMBER, f, a - 0.045, a + 0.045, 11.15, 11.35, -0.1, -deep);
  }
}

// ---------- lean-to tile roofs ----------
// From an edge `o1` out of a face up to a wall at `o0`, closed underneath, along
// its edge, and at the ends asked for
function leanTo(b, f, a0, a1, o0, o1, { under, edge, top }, ends) {
  const slope = (top - edge) / (o1 - o0), run = Math.hypot(top - edge, o1 - o0);
  b.quad('roof', [...point(f, a0, edge, o1), a0, 0], [...point(f, a1, edge, o1), a1, 0], [...point(f, a1, top, o0), a1, run], [...point(f, a0, top, o0), a0, run], [f.out[0] * slope, 1, f.out[2] * slope]);
  b.quad(TIMBER, point(f, a0, under, o0), point(f, a1, under, o0), point(f, a1, under, o1), point(f, a0, under, o1), [0, -1, 0]);
  rect(b, TIMBER, f, a0, a1, under, edge, o1);
  [[a0, -1], [a1, 1]].forEach(([a, way], i) => {
    if (ends[i]) b.quad(PLASTER, point(f, a, under, o0), point(f, a, under, o1), point(f, a, edge, o1), point(f, a, top, o0), f.axis.map((v) => v * way));
  });
}

// ---------- the street porches ----------
const PORCH = { half: 0.3, plinth: 0.9, head: 3.3, impost: 3.4, spring: 3.75, ceiling: 5.1, wall: 5.5, cornice: 5.9, edge: 6.0, top: 7.55 };

// The wall over one arch, front and back, its underside, and a flat stone ring
function archHead(b, f, l, r) {
  const { spring, ceiling, wall: top, half } = PORCH, R = (r - l) / 2, c = (l + r) / 2, steps = 14, back = -half * 2, ring = R + 0.24, out = 0.04;
  const at = (i, radius) => { const turn = Math.PI - (Math.PI * i) / steps; return [c + Math.cos(turn) * radius, spring + Math.sin(turn) * radius]; };
  for (let i = 0; i < steps; i++) {
    const p = at(i, R), q = at(i + 1, R), P = at(i, ring), Q = at(i + 1, ring), turn = Math.PI - (Math.PI * (i + 0.5)) / steps;
    const away = [f.axis[0] * Math.cos(turn), Math.sin(turn), f.axis[2] * Math.cos(turn)], toward = away.map((v) => -v);
    b.quad(PLASTER, point(f, ...p), point(f, ...q), point(f, q[0], top), point(f, p[0], top), f.out);
    b.quad(PLASTER, point(f, ...p, back), point(f, ...q, back), point(f, q[0], ceiling, back), point(f, p[0], ceiling, back), f.out.map((v) => -v));
    b.quad(STONE, point(f, ...p, out), point(f, ...q, out), point(f, ...q, back), point(f, ...p, back), toward);
    b.quad(STONE, point(f, ...p, out), point(f, ...q, out), point(f, ...Q, out), point(f, ...P, out), f.out);
    b.quad(STONE, point(f, ...P), point(f, ...Q), point(f, ...Q, out), point(f, ...P, out), away);
  }
}

// A lantern hanging on a rod from a ceiling (as in cinema.js)
function lantern(b, x, z, ceiling, bottom) {
  b.box(IRON, x - 0.015, x + 0.015, bottom + 0.75, ceiling, z - 0.015, z + 0.015);
  b.cylinder(IRON, x, z, 0.19, bottom + 0.66, bottom + 0.78, { sides: 6, r1: 0.05 });
  b.cylinder('lanternGlass', x, z, 0.17, bottom + 0.12, bottom + 0.66, { sides: 6, r1: 0.2 });
  b.cylinder(IRON, x, z, 0.06, bottom, bottom + 0.12, { sides: 6, r1: 0.17 });
  b.flat(IRON, circle(x, z, 0.06, 6), bottom, -1);
}

// The porch's plan: how far behind the piers' outer face the bays and the wall
// stand, and its floor inside the outer line
function porchPlan(B) {
  const { porch: P, front, bayZ, bays: [S, N], s } = B, line = P.z + s * PORCH.half, h = PORCH.half;
  const [l, r] = [P.piers[0] - h, P.piers[5] + h];
  return {
    f: zFace(line, s), line, l, r, toBay: Math.abs(line - bayZ), toWall: Math.abs(line - front), out: Math.abs(P.edge - line),
    floor: [[l, bayZ], [l, line], [r, line], [r, bayZ], [N[0], bayZ], [N[0], front], [S[1], front], [S[1], bayZ]],
    roof: [[P.tiles[0], bayZ], [P.tiles[0], P.edge], [P.tiles[1], P.edge], [P.tiles[1], bayZ], [N[0], bayZ], [N[0], front], [S[1], front], [S[1], bayZ]],
  };
}

function porch(b, B) {
  const { f, l, r, toBay, toWall, out } = porchPlan(B), { piers, tiles } = B.porch, [S, N] = B.bays, C = PORCH, h = C.half, back = -h * 2;
  for (const a of piers) {
    block(b, RED, f, a - h - 0.03, a + h + 0.03, START, C.plinth, 0.03, back - 0.03);
    block(b, STONE, f, a - h, a + h, C.plinth, C.impost, 0.001, back);
    block(b, STONE, f, a - h - 0.05, a + h + 0.05, C.impost, C.spring, 0.05, back - 0.05);
  }
  // The narrow side bays and the two ends: a red plinth below, a stone lintel above
  for (const [a0, a1] of [[piers[0] + h, piers[1] - h], [piers[4] + h, piers[5] - h]]) {
    block(b, RED, f, a0, a1, START, C.plinth - 0.01, 0.02, back - 0.02);
    block(b, STONE, f, a0, a1, C.head, C.spring - 0.01, 0.001, back);
  }
  for (const a of [piers[0], piers[5]]) {
    block(b, RED, f, a - h - 0.02, a + h + 0.02, START, C.plinth - 0.01, back, -toBay);
    block(b, STONE, f, a - h, a + h, C.head, C.spring - 0.01, back, -toBay);
  }
  // Plaster over the piers and side bays, the three arches between them, and the ends
  for (const [a0, a1] of [[l, piers[1] + h], [piers[2] - h, piers[2] + h], [piers[3] - h, piers[3] + h], [piers[4] - h, r]]) {
    rect(b, PLASTER, f, a0, a1, C.spring - 0.01, C.wall);
    b.quad(PLASTER, point(f, a0, C.spring - 0.01, back), point(f, a1, C.spring - 0.01, back), point(f, a1, C.ceiling, back), point(f, a0, C.ceiling, back), f.out.map((v) => -v));
  }
  const bays = [1, 2, 3].map((i) => [piers[i] + h, piers[i + 1] - h]);
  for (const [a0, a1] of bays) archHead(b, f, a0, a1);
  for (const [a, way] of [[l, -1], [r, 1]]) {
    const inner = a - way * h * 2, side = f.axis.map((v) => v * way);
    b.quad(PLASTER, point(f, a, C.spring - 0.01), point(f, a, C.spring - 0.01, -toBay), point(f, a, C.wall, -toBay), point(f, a, C.wall), side);
    b.quad(PLASTER, point(f, inner, C.spring - 0.01, back), point(f, inner, C.spring - 0.01, -toBay), point(f, inner, C.ceiling, -toBay), point(f, inner, C.ceiling, back), side.map((v) => -v));
  }
  for (const a of piers.slice(1, 5)) block(b, STONE, f, a - 0.28, a + 0.28, 4.8, 5.3, 0.03); // for the carved scrolls
  // Cornice and its dentils, the ceiling, the tiles
  block(b, STONE, f, l - 0.2, r + 0.2, C.wall, C.cornice, 0.2, -toBay);
  for (let a = l + 0.06; a < r; a += 0.3) block(b, STONE, f, a - 0.06, a + 0.06, C.wall - 0.12, C.wall, 0.12);
  b.quad(PLASTER, point(f, S[1], C.ceiling, back), point(f, N[0], C.ceiling, back), point(f, N[0], C.ceiling, -toWall), point(f, S[1], C.ceiling, -toWall), [0, -1, 0]);
  const shape = { under: C.cornice, edge: C.edge, top: C.top }, slope = (C.top - C.edge) / (out + toWall), atBay = { ...shape, top: C.edge + slope * (out + toBay) };
  leanTo(b, f, S[1], N[0], -toWall, out, shape, [false, false]);
  leanTo(b, f, tiles[0], S[1], -toBay, out, atBay, [true, false]);
  leanTo(b, f, N[0], tiles[1], -toBay, out, atBay, [false, true]);
  // Paving, and a lantern in each arch's bay
  b.flat('paving', porchPlan(B).floor, 0.03);
  for (const [a0, a1] of bays) lantern(b, ...f.at((a0 + a1) / 2, -1.5), C.ceiling, 3.4);
}

// ---------- the 34th Street galleries ----------
const GALLERY = { top: 5.4, edge: 5.6, roof: 7.0, out: 0.5, sill: 0.9, head: 3.7, deep: 0.45 };

function gallery(b, B) {
  const { gallery: G, x1, front, step } = B, f = xFace(G.x, 1), C = GALLERY, deep = G.x - x1;
  // The street wall's two ends either side of it
  for (const [a0, a1] of [[Math.min(front, step.z), G.z0], [G.z1, Math.max(front, step.z)]]) skin(b, PLASTER, { f: xFace(x1, 1), a0, a1 }, START, C.top);
  // Its front: four recesses, each with an iron grille over glass between two red columns
  const recesses = G.at.map((a) => ({ a, y: C.sill, w: 2.5, h: C.head - C.sill, depth: C.deep, fill: PLASTER, reveal: PLASTER }));
  const run = { f, a0: G.z0, a1: G.z1, lo: 1, hi: 1 };
  skin(b, PLASTER, run, START, C.top, recesses);
  band(b, run, BASE);
  for (const [z, way] of [[G.z0, -1], [G.z1, 1]]) {
    const end = zFace(z, way);
    rect(b, PLASTER, end, x1, G.x, START, C.top);
    band(b, { f: end, a0: x1, a1: G.x, lo: 0, hi: 0 }, BASE);
  }
  for (const a of G.at) {
    const l = a - 0.85, r = a + 0.85, y0 = C.sill, y1 = 3.65, back = 0.015 - C.deep, rails = [y0, y0 + (y1 - y0) / 3, y0 + ((y1 - y0) * 2) / 3, y1];
    rect(b, GLASS, f, l, r, y0, y1, back);
    for (const s of [l, a, r]) rect(b, IRON, f, Math.max(l, s - 0.03), Math.min(r, s + 0.03), y0, y1, back + 0.03);
    for (const y of rails) rect(b, IRON, f, l, r, Math.max(y0, y - 0.03), Math.min(y1, y + 0.03), back + 0.035);
    for (const [s0, s1] of [[l, a], [a, r]]) for (let i = 0; i < 3; i++) cross(b, f, s0, s1, rails[i], rails[i + 1], back + 0.02);
    for (const k of [-1, 1]) {
      const c = a + k * 1.05, [x, z] = f.at(c, -0.2);
      b.cylinder(RED, x, z, 0.14, y0, 3.4, { sides: 12, cap: false });
      block(b, RED, f, c - 0.17, c + 0.17, 3.4, C.head, -0.03, -0.37);
    }
    shell(b, f, a, C.head + 0.1, 0.8);
    block(b, STONE, f, a - 1.3, a + 1.3, C.head, C.head + 0.1, 0.05);
  }
  const l = G.z0 - 0.3, r = G.z1 + 0.3;
  leanTo(b, f, l, r, -deep, C.out, { under: C.top, edge: C.edge, top: C.roof }, [true, true]);
  for (let i = 0, n = Math.round((r - l - 0.4) / 0.7); i <= n; i++) {
    const a = l + 0.2 + ((r - l - 0.4) * i) / n;
    block(b, TIMBER, f, a - 0.05, a + 0.05, C.top - 0.13, C.top, C.out - 0.04, a > G.z0 && a < G.z1 ? 0 : -deep);
  }
}

// Two crossed bars filling a rectangle
function cross(b, f, a0, a1, y0, y1, o) {
  const da = a1 - a0, dy = y1 - y0, long = Math.hypot(da, dy), half = 0.018, pa = (dy / long) * half, py = (da / long) * half;
  flatShape(b, IRON, f, [[a0 + pa, y0 - py], [a1 + pa, y1 - py], [a1 - pa, y1 + py], [a0 - pa, y0 + py]], o);
  flatShape(b, IRON, f, [[a0 - pa, y1 - py], [a1 - pa, y0 - py], [a1 + pa, y0 + py], [a0 + pa, y1 + py]], o + 0.004);
}

// A half-round shell: a raised rim, and flutes drawn as joint lines on a flat stone
function shell(b, f, a, y, r) {
  const steps = 12, at = (i, radius) => { const turn = (Math.PI * i) / steps; return [a + Math.cos(turn) * radius, y + Math.sin(turn) * radius]; };
  const inner = r - 0.1;
  flatShape(b, STONE, f, Array.from({ length: steps + 1 }, (_, i) => at(i, inner)), 0.02);
  for (let i = 0; i < steps; i++) {
    const turn = (Math.PI * (i + 0.5)) / steps, away = [f.axis[0] * Math.cos(turn), Math.sin(turn), f.axis[2] * Math.cos(turn)];
    b.quad(STONE, point(f, ...at(i, inner), 0.05), point(f, ...at(i, r), 0.05), point(f, ...at(i + 1, r), 0.05), point(f, ...at(i + 1, inner), 0.05), f.out);
    b.quad(STONE, point(f, ...at(i, r)), point(f, ...at(i + 1, r)), point(f, ...at(i + 1, r), 0.05), point(f, ...at(i, r), 0.05), away);
    b.quad(STONE, point(f, ...at(i, inner), 0.02), point(f, ...at(i + 1, inner), 0.02), point(f, ...at(i + 1, inner), 0.05), point(f, ...at(i, inner), 0.05), away.map((v) => -v));
    if (i) flatShape(b, JOINT, f, [at(i - 0.12, inner), at(i + 0.12, inner), at(i, 0.12)], 0.03);
  }
}

// ---------- roofs ----------
// Each block's roof is the highest of several plain hipped roofs over oblong
// parts of its plan, all with the same slope, eaves and flat top. Only the parts
// that show are drawn, so hips and valleys fall where the slopes meet.
// walls: [x0, x1, z0, z1]; area: where it counts (the walls and the eaves round them)
const hip = ([x0, x1, za, zb], area) => {
  const z0 = Math.min(za, zb), z1 = Math.max(za, zb), W = ROOF.wall, T = SLOPE, o = OVERHANG;
  return { // height = p[0] x + p[1] z + p[2]
    planes: [[T, 0, W - T * x0], [-T, 0, W + T * x1], [0, T, W - T * z0], [0, -T, W + T * z1], [0, 0, ROOF.crest]],
    area: area ?? [x0 - o, x1 + o, z0 - o, z1 + o],
  };
};

function hipsOf(B) {
  const { s, x1, front, bayZ, bays, court, step, recess: R, arm, stair: T } = B;
  const armWalls = [X0, arm.x, court + s * 13, arm.z]; // running back under the main roof
  return [
    hip([X0, step.x, front, R.z]), hip([X0, x1, front, step.z]), hip([X0, R.x0, front, court]), hip([R.x1, step.x, front, court]),
    ...bays.map(([a, c]) => hip([a, c, bayZ, bayZ - s * 16.5])),
    // Beside the tower the arm has no eaves toward the court
    ...(T ? [hip(armWalls, [X0 - OVERHANG, arm.x, court + s * 13, arm.z + OVERHANG]), hip(armWalls, [arm.x, arm.x + OVERHANG, TOWER[3], arm.z + OVERHANG])] : [hip(armWalls)]),
    ...(T ? [hip([T.x, 220, T.z0, T.z1])] : []),
  ];
}

function tiles(b, hips, holes) {
  hips.forEach(({ planes, area }, i) => planes.forEach((h, j) => {
    // Where this slope is the lowest of its own roof...
    let shape = oblong(area);
    planes.forEach((g, m) => { if (m !== j) shape = cutBy(shape, h[0] - g[0], h[1] - g[1], g[2] - h[2]); });
    let pieces = [shape].filter(seen);
    for (const hole of holes) pieces = pieces.flatMap((piece) => without(piece, sidesOf(hole)));
    // ...and no other roof is higher
    hips.forEach((other, k) => {
      if (k === i) return;
      const cover = sidesOf(other.area);
      for (const g of other.planes) {
        const nx = h[0] - g[0], nz = h[1] - g[1], above = g[2] - h[2];
        if (Math.abs(nx) + Math.abs(nz) > 1e-9) cover.push([nx, nz, above]);
        else if (above < (k < i ? -1e-6 : 1e-6)) return; // parallel and lower (of two alike, the first is drawn)
      }
      pieces = pieces.flatMap((piece) => without(piece, cover));
    });
    const corner = ([x, z]) => {
      const y = h[0] * x + h[1] * z + h[2];
      return j === 4 ? [x, y, z, x, z] : [x, y, z, h[0] ? z : x, (y - ROOF.edge) * 2]; // 30 degrees: twice the rise up the slope
    };
    for (const piece of pieces) for (let m = 1; m < piece.length - 1; m++) b.tri('roof', corner(piece[0]), corner(piece[m]), corner(piece[m + 1]), [-h[0], 1, -h[1]]);
  }));
}

const FALL = (SOFFIT.wall - SOFFIT.edge) / OVERHANG; // the soffit's drop per meter out
function rafter(b, [x, z], [nx, nz], reach, fall) {
  const w = RAFTER.width / 2;
  const p = (t, side, low) => [x + nx * t - nz * side * w, SOFFIT.wall - fall * t + (low ? -RAFTER.height : 0.01), z + nz * t + nx * side * w];
  for (const side of [-1, 1]) b.quad(TIMBER, p(0, side, true), p(reach, side, true), p(reach, side), p(0, side), [-nz * side, 0, nx * side]);
  b.quad(TIMBER, p(0, -1, true), p(0, 1, true), p(reach, 1, true), p(reach, -1, true), [0, -1, 0]);
  b.quad(TIMBER, p(reach, -1, true), p(reach, 1, true), p(reach, 1), p(reach, -1), [nx, 0, nz]);
}

// The boarded underside, the gutter's edge and the rafters along every wall
function eaves(b, B, edges) {
  const o = OVERHANG, n = edges.length;
  const corner = ({ p, out, before }) => [p[0] + (out[0] + before[0]) * o, p[1] + (out[1] + before[1]) * o];
  const strips = edges.map((e, i) => ({ ...e, P: corner(e), Q: corner(edges[(i + 1) % n]), from: e.outward ? 0.4 : o + 0.2, to: e.outwardEnd ? 0.4 : o + 0.2 }));
  if (B.stair) { // the tower: the arm's eaves stop beside it, and the court's start against its plain wall
    const arm = strips.find((e) => e.name === 'armNorth'), court = strips.find((e) => e.name === 'courtSouth'), x = B.arm.x, z = TOWER[3];
    Object.assign(arm, { q: [x, z], Q: [x + o, z], length: Math.abs(z - arm.p[1]), to: 0.3 });
    Object.assign(court, { P: [x, B.court + o], from: 0.4 });
    b.quad(TIMBER, [x, SOFFIT.wall, z], [x + o, SOFFIT.edge, z], [x + o, ROOF.edge, z], [x, ROOF.wall, z], [0, 0, -1]);
  }
  for (const { p, q, P, Q, d, out, before, length, from, to, outward } of strips) {
    const at = ([x, z], y) => [x, y, z];
    b.quad(RED, at(p, SOFFIT.wall), at(q, SOFFIT.wall), at(Q, SOFFIT.edge), at(P, SOFFIT.edge), [-out[0] * FALL, -1, -out[1] * FALL]);
    b.quad(TIMBER, at(P, SOFFIT.edge), at(Q, SOFFIT.edge), at(Q, ROOF.edge), at(P, ROOF.edge), [out[0], 0, out[1]]);
    const room = length - from - to, count = Math.max(1, Math.round(room / RAFTER.spacing));
    if (room > 0) for (let k = 0; k <= count; k++) {
      const t = from + (room * k) / count;
      rafter(b, [p[0] + d[0] * t, p[1] + d[1] * t], out, RAFTER.reach, FALL);
    }
    if (outward) rafter(b, p, [(out[0] + before[0]) * Math.SQRT1_2, (out[1] + before[1]) * Math.SQRT1_2], RAFTER.reach * Math.SQRT2, FALL * Math.SQRT1_2);
  }
}

function roof(b, B, edges) {
  const [x0, x1, z0, z1] = B.well;
  tiles(b, hipsOf(B), B.stair ? [B.well, TOWER] : [B.well]);
  eaves(b, B, edges);
  // The sunken well: its floor, and its four sides facing in
  b.flat('gravel', rectangle(x0, x1, z0, z1), ROOF.well);
  for (const [f, a0, a1] of [[xFace(x0, 1), z0, z1], [xFace(x1, -1), z0, z1], [zFace(z0, 1), x0, x1], [zFace(z1, -1), x0, x1]]) rect(b, PLASTER, f, a0, a1, ROOF.well, ROOF.crest);
}

// ---------- small things ----------
function medallion(b, f, a, y) {
  const r = 0.25, sides = 12, at = (i, radius, o) => { const turn = (i / sides) * Math.PI * 2; return point(f, a + Math.cos(turn) * radius, y + Math.sin(turn) * radius, o); };
  for (let i = 0; i < sides; i++) {
    const turn = ((i + 0.5) / sides) * Math.PI * 2;
    b.quad(STONE, at(i, r, 0), at(i + 1, r, 0), at(i + 1, r, 0.05), at(i, r, 0.05), [f.axis[0] * Math.cos(turn), Math.sin(turn), f.axis[2] * Math.cos(turn)]);
    b.tri(STONE, at(i, r, 0.05), at(i + 1, r, 0.05), point(f, a, y, 0.05), f.out);
    b.tri(JOINT, at(i, 0.14, 0.06), at(i + 1, 0.14, 0.06), point(f, a, y, 0.06), f.out);
  }
}

function details(b, B) {
  const { s, front, bays: [S, N], porch: { doors: D }, stair } = B, f = zFace(front, s);
  for (const a of [D[0] - 1.48, (D[0] + D[1]) / 2, (D[1] + D[2]) / 2, D[2] + 1.55]) medallion(b, f, a, 10.5);
  // Downpipes in the front's inner corners; the middle two stop at the porch's roof
  const pipe = (x, z, y0) => b.box(TIMBER, x - 0.06, x + 0.06, y0, 20.0, z - 0.06, z + 0.06);
  for (const [x, y0] of [[S[0] - 0.19, START], [S[1] + 0.19, 7.3], [N[0] - 0.19, 7.3], [N[1] + 0.19, START]]) pipe(x, front + s * 0.19, y0);
  if (!stair) return;
  pipe(X0 - 0.19, stair.z0 - 0.19, START);
  // The chimney, west block only: its place and height are estimates from one photograph
  const x0 = 242.95, x1 = 245.05, z0 = -247.2, z1 = -245.8, top = 27.5;
  b.box(PLASTER, x0, x1, 21.5, top - 0.25, z0, z1, { skip: 'top' });
  b.box(STONE, x0 - 0.12, x1 + 0.12, top - 0.25, top, z0 - 0.12, z1 + 0.12, { bottom: true });
  for (const [face, a0, a1, n] of [[xFace(x0, -1), z0, z1, 2], [xFace(x1, 1), z0, z1, 2], [zFace(z0, -1), x0, x1, 3], [zFace(z1, 1), x0, x1, 3]]) {
    for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / n; rect(b, 'shadow', face, a - 0.18, a + 0.18, 26.55, 27.1, 0.012); }
  }
}

// ---------- walking ----------
// Closed at the walls' outer face, recesses and doors included. The solids stop
// just short of the south wing's own, and none overlap in plan at the ground.
function collision(b, B) {
  const { recess: R, court, gallery: G, x1, arm, porch: { piers } } = B, C = PORCH, h = C.half, plan = porchPlan(B);
  const box = (a0, a1, o0, o1, y1) => { const [xa, za] = plan.f.at(a0, o0), [xb, zb] = plan.f.at(a1, o1); return boxSolid(b, xa, xb, za, zb, -Infinity, y1); };
  return [
    ringSolid(b, cornersOf(B, arm.solid), -Infinity, ROOF.crest),
    boxSolid(b, R.x0, R.x1, R.z, court, -Infinity, BALUSTRADE), // under the terrace
    boxSolid(b, x1, G.x, G.z0, G.z1, -Infinity, GALLERY.roof),
    ...piers.map((a) => box(a - h, a + h, -h * 2, 0, C.ceiling)),
    ...[[piers[0] + h, piers[1] - h], [piers[4] + h, piers[5] - h]].map(([a0, a1]) => box(a0, a1, -h * 2, 0, C.plinth)),
    ...[piers[0], piers[5]].map((a) => box(a - h, a + h, -plan.toBay, -h * 2, C.plinth)),
    ringSolid(b, plan.roof, C.ceiling, C.top),
  ];
}

function passages(b, B) {
  const { s, porch: { piers, doors: D }, front, gallery: G, court, step } = B, { line } = porchPlan(B);
  const go = (name, from, to, kind = 'blocked') => passage(b, `Cinematic Arts main building, ${B.name}, ${name}`, from, to, 0, kind);
  const inside = front + s * 1.5, side = (piers[0] + piers[1]) / 2;
  return [
    ...[1, 2, 3].map((i) => { const a = (piers[i] + piers[i + 1]) / 2; return go(`porch arch ${i}`, [a, line + s * 1.2], [a, inside], 'open'); }),
    go('porch side bay', [side, line + s * 1.2], [side, inside]),
    ...D.map((a, i) => go(`porch door ${i + 1}`, [a, inside], [a, front - s])),
    go('34th Street gallery', [G.x + 1.2, G.at[1]], [B.x1 - 1, G.at[1]]),
    go('court doors', [234.1, court - s * 1.3], [234.1, court + s]),
    go('north step door', [step.x + 1.2, s < 0 ? -247.2 : -213.2], [step.x - 1, s < 0 ? -247.2 : -213.2]),
    ...(s < 0 ? [go('stair door', [B.stair.x - 1.2, -246.0], [B.stair.x + 1, -246.0])] : [-203.9, -210.4].map((z) => go(`lane door at ${z}`, [X0 - 1.2, z], [X0 + 1, z]))),
  ];
}

export function buildCinemaSca({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const result = { height: ROOF.crest, collision: [], roofs: [], ceilings: [], paved: [], passages: [], minimap: [] };
  const later = [];
  for (const B of [WEST, EAST]) {
    const edges = edgesOf(B), { gallery: G, recess: R, court } = B, plan = porchPlan(B);
    blockWalls(b, B, edges);
    terrace(b, B);
    porch(b, B);
    gallery(b, B);
    roof(b, B, edges);
    details(b, B);

    const outline = scene(cornersOf(B, B.arm.solid)), under = scene(rectangle(R.x0, R.x1, Math.min(R.z, court), Math.max(R.z, court)));
    const bay = scene(rectangle(B.x1, G.x, G.z0, G.z1)), floor = scene(plan.floor);
    result.collision.push(...collision(b, B));
    // The whole ground plan first, so no surveyed tree stands inside
    for (const ring of [outline, under, bay]) result.roofs.push({ height: 0.1, ring });
    later.push({ height: ROOF.crest, ring: outline }, { height: TERRACE, ring: under }, { height: GALLERY.roof, ring: bay }, { height: PORCH.ceiling, ring: floor });
    result.ceilings.push({ height: PORCH.ceiling, ring: floor });
    result.paved.push(floor);
    result.passages.push(...passages(b, B));
    result.minimap.push(outline, under);
  }
  result.roofs.push(...later);
  return result;
}
