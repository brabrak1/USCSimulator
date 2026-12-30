// May Ormerod Harris Hall, Quinn Wing and Fisher Museum of Art (USC code HAR):
// nine low blocks round two courtyards, white with bands of long brown brick,
// a tall auditorium with a red frieze, and the museum's curved portico. Built
// from USC's footprint and entrance points, LiDAR roof heights and street
// photographs (see LANDMARKS.md).
// Measured: every wall line, the courtyard columns, the doors' places and the
// roof heights. Read from photographs, to about 0.3 m: bands, windows, wall
// tops, the portico's heights, the round window.
// Guesses:
//   * north wing: LiDAR's 8.8 m is a roof behind the 10.4 m wall seen in the
//     photographs; the two westernmost windows; its blank east and west walls;
//   * west wing: the upper windows' count and spacing, the lower windows north
//     of the entrance (mirrored from the south), the doors 4.3 m up in the two
//     recesses, and the recesses being open to the sky;
//   * auditorium: the entrance steps, the pilasters' width and depth;
//   * how far the cornices of the auditorium and the museum stand out;
//   * covered walk: its roof is inferred from the column rows; its height,
//     material and the columns' plain finish are guesses;
//   * all courtyard walls, the studio block and the east wing: plain, no windows;
//   * the southwest wing's plain north side; the portico's dark side walls;
//   * the round window is glass in a solid wall, not a way through;
//   * the northeast passage has no gate;
//   * the inscription's last letters, all plain doors' sizes, most window bars,
//     the parapets' thickness, gravel on every flat roof.
// Everything stands at y = 0, all doors are shut, and the low link's sloping
// roof is drawn flat. Left out: the "Becket Center" sign, the fountain, the
// statues, the garden and the courtyard planting. watt.js draws Watt Hall's bridges.
import { Builder, circle, rectangle } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const WHITE = 'offWhite', BRICK = 'brownBrick', TILE = 'villageTile', FLAT = 'gravel', STEP = 'castStone';
const GROUND = -0.02; // walls and ground-floor doors start 2 cm down

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Every line
// runs with the outside on its right.
const NORTH = [ // from the northeast corner round the north and west sides
  [-224.85, -66.7], [-224.85, -94.65], [-232.98, -94.63], [-232.98, -93.71], [-234.09, -93.71], [-234.09, -94.63], [-237.9, -94.63], [-237.9, -66.7],
];
const WEST_FRONT = [
  [-237.66, -94.63], [-237.66, -97.37], [-238.38, -97.37], [-238.38, -95.99], [-240.3, -95.99], [-240.3, -97.37],
  [-262.69, -97.37], [-262.69, -95.93], [-264.58, -95.93], [-264.58, -97.35], [-265.32, -97.35], [-265.32, -95.53],
];
const WEST_COURT = [ // its courtyard side
  [-264.9, -87.92], [-262.55, -87.92], [-262.55, -86.05], [-253.41, -86.05], [-253.41, -87.95],
  [-248.11, -87.95], [-248.11, -86.08], [-240.87, -86.08], [-240.87, -87.97], [-237.9, -87.97],
];
const HALL = { x0: -280.15, x1: -264.9, z0: -95.53, z1: -72.97 }; // the auditorium
const ENTRY = { x: -278.75, z0: -86.07, z1: -82.42, top: 7.1, floor: 0.5 }; // its entrance recess; x: the back
const LINK = { x0: -279.65, x1: -264.9, z0: -72.97, z1: -66.89 };
const MUSEUM = { x0: -280.05, x1: -264.9, z0: -66.89, z1: -33.45 };
const NICHE = [ // the museum's wall behind the portico
  [-280.05, -55.64], [-277.3, -55.64], [-277.3, -51.15], [-277.06, -51.15], [-277.06, -49.1], [-277.3, -49.1], [-277.3, -44.69], [-280.05, -44.69],
];
const SOUTHWEST = [
  [-275.35, -95.53], [-275.35, -108.59], [-276.77, -108.59], [-276.77, -110.83], [-286.78, -110.83],
  [-286.78, -108.58], [-288.1, -108.58], [-288.1, -90.55], [-280.15, -90.55],
];
const STUDIO = { x0: -262.46, x1: -240.3, z0: -68.62, z1: -59.18 };
const EAST = { x0: -264.9, x1: -240.57, z0: -41.07, z1: -33.5 };
const BRICK_WING = [[-240.57, -33.5], [-226.85, -33.5], [-226.85, -64.25], [-237.82, -64.25], [-237.82, -40.78], [-240.57, -40.78]];

// ---------- heights ----------
const NORTH_ROOF = 8.8, NORTH_TOP = 10.4, WEST_ROOF = 8.1, WEST_TOP = 8.8;
const HALL_CORNICE = 9.8, HALL_ROOF = 10.6, HALL_TOP = 10.9;
const LINK_ROOF = 4.2, LINK_TOP = 4.6, MUSEUM_CORNICE = 7.95, MUSEUM_TOP = 8.35;
const SOUTHWEST_TOP = 7.1, STUDIO_TOP = 9.7, EAST_TOP = 8.3, WING_ROOF = 4.8, WING_COPING = 5.25, WING_TOP = 5.5;
const HALL_HIP = { x0: -278.25, x1: -266.85, z0: -93.6, z1: -74.9, y: HALL_ROOF, top: 12.5 };
const MUSEUM_HIP = { x0: -278.35, x1: -266.65, z0: -64.9, z1: -38.7, y: 8.4, top: 10.45 };
const PARAPET = 0.24; // thickness

// ---------- colored bands, flush with the walls: [bottom, top, layer] ----------
const COURSES = [1.85, 3.25, 4.65, 6.05].map((y) => [y, y + 0.72, BRICK]);
const HALL_BANDS = [...COURSES, [7.45, 8.15, BRICK], [8.5, HALL_CORNICE, 'redStone']];
const NORTH_BANDS = [[-1, 1.9, BRICK], [4.6, 6.4, BRICK], [9.0, 10.0, BRICK]];
const WEST_BAND = [[4.3, 5.1, BRICK]];

// ---------- openings (at: their middle on the plan) ----------
const WINDOW = { fill: 'glassLight', depth: 0.2 };
const DOOR = { y: GROUND, w: 1.0, h: 2.12, depth: 0.1, fill: 'door' };
const doors = (...at) => at.map((p) => ({ ...DOOR, at: p }));

const NORTH_WINDOWS = [-4, -3, -2, -1, 0, 1, 2, 3, 4].flatMap((k) => [{ y: 2.0, h: 2.4 }, { y: 6.45, h: 2.3 }]
  .map((o) => ({ ...WINDOW, ...o, at: [-224.85, -80.7 + 2.475 * k], w: 1.85, across: 2, up: 4 })));
const NORTH_WEST_SIDE = [
  { ...WINDOW, at: [-236.0, -94.63], y: 6.4, w: 1.4, h: 1.35, across: 2, up: 2 },
  { ...DOOR, at: [-233.535, -93.71], w: 0.9 },
];
// The entrance bay ends just under the brick band, as in the photograph: two
// upper windows cross the lines of its sides
const BAY = { x0: -253.37, x1: -249.63, z: -97.49, wall: -97.37, top: 4.3 };
const RECESSES = [[-239.3, -95.99], [-263.6, -95.93]];
const WEST_LOW = [
  { ...WINDOW, at: [-251.5, BAY.z], y: GROUND, w: 3.0, h: 3.62, across: 4, up: 2 },
  ...[-254.64, -257.1, -248.36, -245.9].map((x) => ({ ...WINDOW, at: [x, BAY.wall], y: 1.3, w: 1.1, h: 2.3, across: 2, up: 4 })),
  ...[-260.04, -242.96].map((x) => ({ ...WINDOW, at: [x, BAY.wall], y: 1.3, w: 3.6, h: 2.3, across: 6, up: 4, posts: 3 })),
  ...doors(...RECESSES),
];
const WEST_HIGH = [
  ...[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((k) => ({ ...WINDOW, at: [-251.5 + 1.87 * k, BAY.wall], y: 6.05, w: 1.6, h: 1.55, across: 2, up: 2 })),
  ...RECESSES.map((at) => ({ ...DOOR, at, y: BAY.top, h: 2.1 })),
];
const HALL_DOOR = { at: [ENTRY.x, -84.25], y: ENTRY.floor, w: 2.2, h: 4.3, depth: 0.12, fill: 'white', across: 2 };
const MUSEUM_DOOR = { at: [-277.06, -50.13], y: 0.5, w: 1.9, h: 3.7, depth: 0.08, fill: 'white', across: 2 };
const EAST_PANELS = [
  { at: [-235.3, -33.5], y: GROUND, w: 1.0, h: 2.42, depth: 0.08, fill: 'white' },
  { at: [-230.0, -33.5], y: 2.6, w: 1.6, h: 1.5, depth: 0.05, fill: 'white' },
];
const ROUND = { z: -50.3, y: 2.85, glass: 1.2, ring: 1.65, proud: 0.08, sides: 28 };

// ---------- the covered walk ----------
const WALK = { ceiling: 3.0, top: 3.3 };
const COLUMN = 0.25; // half a side
const COLUMNS = [
  ...[-240.56, -242.28, -245.93, -249.58, -253.22, -256.87, -260.52, -262.24].map((x) => [x, -71.62]),
  ...[-75.24, -78.87, -82.47].map((z) => [-240.59, z]),
  ...[-75.21, -78.82, -82.44].map((z) => [-262.26, z]),
];
// Its roof runs 3 cm past the north columns, to meet the west wing's corner
const WALK_PLAN = [
  [-237.9, -66.7], [-240.3, -66.7], [-240.3, -68.62], [-262.46, -68.62], [-262.46, -66.7], [-264.9, -66.7], [-264.9, -87.92],
  [-262.55, -87.92], [-262.55, -86.05], [-262.01, -86.05], [-262.01, -71.87], [-240.87, -71.87], [-240.87, -87.97], [-237.9, -87.97],
];
const WALK_EDGES = [
  [[-240.3, -66.7], [-237.9, -66.7]], [[-264.9, -66.7], [-262.46, -66.7]], // at the side passages
  [[-262.01, -71.87], [-262.01, -86.05]], [[-240.87, -71.87], [-262.01, -71.87]], [[-240.87, -86.08], [-240.87, -71.87]], // round the west court
];

// ---------- the portico ----------
const ARC = { x: -267.3, z: -50.15 }; // the center every curve is struck from
const PORTICO = { r: 15.0, soffit: 6.7, top: 8.45, floor: 0.5 };
const PIER = { x0: -280.85, x1: -280.05, ends: [[-56.38, -55.33], [-44.97, -43.92]] };
const PORTICO_COLUMNS = [[-281.3, -53.1], [-281.3, -47.2]], DEEP = 1.22, WIDE = 0.5;
// Podium and steps, [radius, height]. Clipped to the recess's own side walls
// (z -55.64 to -44.69), or a 4 cm slit would stay open beside its floor
const TREADS = [[15.2, 0.5], [15.55, 0.34], [15.9, 0.17]];
const ENTRY_TREADS = [[-280.15, 0.5], [-280.5, 0.34], [-280.85, 0.17]]; // the auditorium's: [front edge, height]

// Points on a curve of radius r between two z lines, from west to east
function arc(r, z0, z1, n = 16) {
  const a0 = Math.asin((z0 - ARC.z) / r), a1 = Math.asin((z1 - ARC.z) / r);
  return Array.from({ length: n + 1 }, (_, i) => onArc(r, a0 + ((a1 - a0) * i) / n));
}
const onArc = (r, a) => [ARC.x - Math.cos(a) * r, ARC.z + Math.sin(a) * r];
const FRONT_ARC = arc(PORTICO.r, PIER.ends[0][0], PIER.ends[1][1]);
const SLAB = [...FRONT_ARC, [PIER.x1, PIER.ends[1][1]], ...[...NICHE].reverse(), [PIER.x1, PIER.ends[0][0]]]; // entablature, soffit and roof in one
const treadArc = (r) => arc(r, NICHE[0][1], NICHE.at(-1)[1]);
const treadPlan = (r) => [...treadArc(r), ...[...NICHE].reverse().slice(1, -1)];
// A column's four corners, front edge first: its long side points at the arc's center
const portalColumn = ([x, z]) => {
  const r = Math.hypot(x - ARC.x, z - ARC.z), ox = (x - ARC.x) / r, oz = (z - ARC.z) / r;
  const p = (out, along) => [x + ox * out + oz * along, z + oz * out - ox * along];
  return [p(DEEP / 2, -WIDE / 2), p(DEEP / 2, WIDE / 2), p(-DEEP / 2, WIDE / 2), p(-DEEP / 2, -WIDE / 2)];
};
const PILASTERS = [[ENTRY.z0 - 0.6, ENTRY.z0], [ENTRY.z1, ENTRY.z1 + 0.6]], PILASTER_OUT = 0.12;

// ---------- helpers ----------
const box = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);

// Each side of a line of points: [from, to]
const sides = (points, closed = false) => points.slice(closed ? 0 : 1).map((p, i) => (closed ? [p, points[(i + 1) % points.length]] : [points[i], p]));

// A wall's own axes: x along it from `from`, z out of it
const frame = (b, from, to) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// A line of points moved into the building by d (out of it when negative), corners mitred
function offset(points, d, closed = false) {
  const n = points.length;
  const inward = (i) => {
    const p = points[(i + n) % n], q = points[(i + 1) % n], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[1] - p[1]) / length, (p[0] - q[0]) / length];
  };
  return points.map(([x, z], i) => {
    const after = inward(closed || i < n - 1 ? i : i - 1), before = closed || i > 0 ? inward((i - 1 + n) % n) : after;
    const k = d / (1 + before[0] * after[0] + before[1] * after[1]);
    return [x + (before[0] + after[0]) * k, z + (before[1] + after[1]) * k];
  });
}

// One flat wall with flush colored bands and square openings set back into it.
// (kit-walls' wall() cannot carry an opening across two colors.) Openings that
// do not lie on this wall are passed over, so a whole block can share one list.
function panel(b, from, to, y0, y1, { bands = [], openings = [], layer = WHITE } = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const f = frame(b, from, to);
  const holes = openings.flatMap(({ at: [x, z], ...o }) => {
    const s = (x - from[0]) * dx + (z - from[1]) * dz, off = (x - from[0]) * dz - (z - from[1]) * dx;
    return Math.abs(off) < 0.05 && s > 0 && s < length ? [{ ...o, s0: s - o.w / 2, s1: s + o.w / 2, top: o.y + o.h }] : [];
  }).sort((p, q) => p.s0 - q.s0);

  // The surface, in level rows cut wherever a band or an opening begins or ends
  const cuts = [...bands.flatMap(([low, high]) => [low, high]), ...holes.flatMap((o) => [o.y, o.top])].filter((y) => y > y0 && y < y1);
  const levels = [y0, ...cuts, y1].sort((p, q) => p - q);
  const rect = (color, s0, s1, low, high, t = 0) => f.quad(color, [s0, low, t], [s1, low, t], [s1, high, t], [s0, high, t], [0, 0, 1]);
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1], high = levels[i], y = (low + high) / 2;
    if (high - low < 1e-4) continue;
    const color = bands.find(([a, c]) => y > a && y < c)?.[2] ?? layer;
    let start = 0;
    for (const o of holes) {
      if (y < o.y || y > o.top) continue;
      if (o.s0 - start > 1e-4) rect(color, start, o.s0, low, high);
      start = Math.max(start, o.s1);
    }
    if (length - start > 1e-4) rect(color, start, length, low, high);
  }

  for (const { s0, s1, y, top, depth, fill, across = 1, up = 1, posts = 1 } of holes) {
    const t = -depth, w = s1 - s0;
    f.quad(layer, [s0, y, 0], [s0, y, t], [s0, top, t], [s0, top, 0], [1, 0, 0]);
    f.quad(layer, [s1, y, 0], [s1, y, t], [s1, top, t], [s1, top, 0], [-1, 0, 0]);
    f.quad(layer, [s0, top, 0], [s1, top, 0], [s1, top, t], [s0, top, t], [0, -1, 0]);
    if (y > 0) f.quad(layer, [s0, y, 0], [s1, y, 0], [s1, y, t], [s0, y, t], [0, 1, 0]);
    rect(fill, s0, s1, y, top, t);
    for (let i = 1; i < up; i++) rect('frame', s0, s1, y + ((top - y) * i) / up - 0.03, y + ((top - y) * i) / up + 0.03, t + 0.03);
    for (let i = 1; i < across; i++) rect('frame', s0 + (w * i) / across - 0.03, s0 + (w * i) / across + 0.03, y, top, t + 0.04);
    for (let i = 1; i < posts; i++) rect(WHITE, s0 + (w * i) / posts - 0.08, s0 + (w * i) / posts + 0.08, y, top, t + 0.06);
  }
}
const walls = (b, points, y0, y1, options) => { for (const [from, to] of sides(points)) panel(b, from, to, y0, y1, options); };

// The top and the back of a wall that rises above the roof behind it. Returns the roof's edge.
function parapet(b, points, y0, y1, { closed = false, back = WHITE } = {}) {
  const inner = sides(offset(points, PARAPET, closed), closed);
  sides(points, closed).forEach(([p, q], i) => {
    const [ip, iq] = inner[i];
    b.quad(WHITE, [p[0], y1, p[1]], [q[0], y1, q[1]], [iq[0], y1, iq[1]], [ip[0], y1, ip[1]], [0, 1, 0]);
    panel(b, iq, ip, y0, y1, { layer: back });
  });
  return offset(points, PARAPET, closed);
}

// A cornice standing `out` proud of the walls: front, top, underside and any open ends
function cornice(b, points, out, y0, y1, closed = false) {
  const edge = offset(points, -out, closed), outer = sides(edge, closed);
  sides(points, closed).forEach(([p, q], i) => {
    const [op, oq] = outer[i];
    panel(b, op, oq, y0, y1);
    for (const [y, up] of [[y0, -1], [y1, 1]]) b.quad(WHITE, [p[0], y, p[1]], [q[0], y, q[1]], [oq[0], y, oq[1]], [op[0], y, op[1]], [0, up, 0]);
  });
  if (closed) return;
  panel(b, points[0], edge[0], y0, y1);
  panel(b, edge.at(-1), points.at(-1), y0, y1);
}

const hip = (b, h) => b.hipRoof(h.x0, h.x1, h.z0, h.z1, h.y, h.top - h.y, { overhang: 0, layer: TILE, ridge: 'z' });

// Thin upright ribs on a wall, which read as flutes between them
function flutes(b, from, to, y0, y1, n) {
  const f = frame(b, from, to), step = Math.hypot(to[0] - from[0], to[1] - from[1]) / n;
  for (let i = 0; i < n; i++) f.box(WHITE, step * (i + 0.25), step * (i + 0.75), y0, y1, 0, 0.04, { skip: 'back top' });
}

// ---------- the blocks ----------
function northWing(b) {
  const [a, c] = NORTH, middle = WEST_FRONT[0], corner = NORTH[6], end = NORTH[7], court = WEST_COURT.at(-1);
  panel(b, a, c, GROUND, NORTH_TOP, { bands: NORTH_BANDS, openings: NORTH_WINDOWS });
  walls(b, [...NORTH.slice(1, 6), middle], GROUND, NORTH_TOP, { openings: NORTH_WEST_SIDE });
  walls(b, [middle, corner, court], WEST_ROOF - 0.05, NORTH_TOP); // above the west wing
  walls(b, [court, end, a], GROUND, NORTH_TOP, { openings: doors([-237.9, -84.4], [-237.9, -70.0]) });
  b.flat(FLAT, parapet(b, NORTH, NORTH_ROOF, NORTH_TOP, { closed: true }), NORTH_ROOF);
}

function westWing(b) {
  const { x0, x1, z, wall, top } = BAY;
  const low = [...WEST_FRONT.slice(0, 6), [x1, wall], [x1, z], [x0, z], [x0, wall], ...WEST_FRONT.slice(6)];
  walls(b, low, GROUND, top, { openings: WEST_LOW });
  walls(b, WEST_FRONT, top, WEST_TOP, { bands: WEST_BAND, openings: WEST_HIGH });
  b.flat(WHITE, rectangle(x0, x1, z, wall), top);
  walls(b, WEST_COURT, GROUND, WEST_TOP, { openings: doors([-250.8, -87.95]) });
  b.flat(FLAT, [...parapet(b, WEST_FRONT, WEST_ROOF, WEST_TOP), [HALL.x1, HALL.z0], ...parapet(b, WEST_COURT, WEST_ROOF, WEST_TOP)], WEST_ROOF);
}

function auditorium(b) {
  const { x0, x1, z0, z1 } = HALL, e = ENTRY, bands = HALL_BANDS, top = HALL_CORNICE;
  // Down to the ground where nothing stands against it, else from just below the neighbor's roof
  walls(b, [[x0, SOUTHWEST.at(-1)[1]], [x0, e.z0]], GROUND, top, { bands });
  walls(b, [[x0, e.z1], [x0, z1], [LINK.x0, z1]], GROUND, top, { bands });
  walls(b, [[LINK.x0, z1], [x1, z1]], LINK_ROOF - 0.05, top, { bands });
  walls(b, [[x1, z1], WEST_COURT[0]], GROUND, top, { bands, openings: doors([x1, -84.3]) });
  walls(b, [WEST_COURT[0], [x1, z0], WEST_FRONT.at(-1)], WEST_ROOF - 0.05, top, { bands });
  walls(b, [WEST_FRONT.at(-1), SOUTHWEST[0]], GROUND, top, { bands });
  walls(b, [SOUTHWEST[0], [x0, z0], [x0, SOUTHWEST.at(-1)[1]]], SOUTHWEST_TOP - 0.05, top, { bands });

  // The entrance: a tall recess between two pilasters, up two steps to its floor
  walls(b, [[x0, e.z0], [x0, e.z1]], e.top, top, { bands });
  walls(b, [[x0, e.z0], [e.x, e.z0], [e.x, e.z1], [x0, e.z1]], e.floor, e.top, { openings: [HALL_DOOR] });
  b.flat(WHITE, rectangle(x0, e.x, e.z0, e.z1), e.top, -1);
  b.flat(STEP, rectangle(x0, e.x, e.z0, e.z1), e.floor);
  const [, second, first] = ENTRY_TREADS;
  panel(b, [x0, e.z0], [x0, e.z1], second[1], e.floor, { layer: STEP });
  b.box(STEP, second[0], x0, GROUND, second[1], e.z0, e.z1, { skip: 'right' });
  b.box(STEP, first[0], second[0], GROUND, first[1], e.z0, e.z1, { skip: 'right' });
  for (const [p, q] of PILASTERS) b.box(WHITE, x0 - PILASTER_OUT, x0, GROUND, e.top, p, q, { skip: 'right' });

  // Cornice, the level strip behind it, and the tiled roof
  cornice(b, box(HALL), 0.25, HALL_CORNICE, HALL_TOP, true);
  b.flat(FLAT, parapet(b, box(HALL), HALL_ROOF, HALL_TOP, { closed: true }), HALL_ROOF);
  hip(b, HALL_HIP);
}

function link(b) {
  const { x0, x1, z0, z1 } = LINK, bands = COURSES.slice(0, 2), south = [[x0, z0], [x0, z1]];
  walls(b, south, GROUND, LINK_TOP, { bands });
  walls(b, [[x1, z1], [x1, z0]], GROUND, LINK_ROOF, { bands, openings: doors([x1, -70.0]) });
  parapet(b, south, LINK_ROOF, LINK_TOP);
  b.flat(FLAT, rectangle(x0 + PARAPET, x1, z0, z1), LINK_ROOF);
}

function museum(b) {
  const { x0, x1, z0, z1 } = MUSEUM, bands = COURSES, [first] = NICHE, last = NICHE.at(-1), top = MUSEUM_CORNICE;
  walls(b, [[x1, z0], [LINK.x0, z0]], LINK_ROOF - 0.05, top, { bands });
  walls(b, [[LINK.x0, z0], [x0, z0], first], GROUND, top, { bands });
  walls(b, [last, [x0, z1], [x1, z1]], GROUND, top, { bands });
  // The plain north side: a 5 cm edge, then above the east wing, then along the east court
  walls(b, [[x1, z1], [x1, EAST.z1]], GROUND, MUSEUM_TOP);
  walls(b, [[x1, EAST.z1], [x1, EAST.z0]], EAST_TOP - 0.05, MUSEUM_TOP);
  walls(b, [[x1, EAST.z0], [x1, z0]], GROUND, MUSEUM_TOP, { openings: doors([x1, -64.5], [x1, -50.2]) });
  cornice(b, [[x1, z0], [x0, z0], [x0, PIER.ends[0][0]]], 0.15, top, MUSEUM_TOP);
  cornice(b, [[x0, PIER.ends[1][1]], [x0, z1], [x1, z1]], 0.15, top, MUSEUM_TOP);
  b.flat(FLAT, [[x1, z0], [x0, z0], ...NICHE, [x0, z1], [x1, z1]], MUSEUM_TOP);
  const h = MUSEUM_HIP;
  b.box(TILE, h.x0, h.x1, MUSEUM_TOP, h.y, h.z0, h.z1, { skip: 'top' });
  hip(b, h);
  b.sign('USC FISHER MUSEUM OF ART', [x0, -60.9], [x0, -56.8], 2.75, 3.0, '#4A463F');
}

function portico(b) {
  const P = PORTICO;
  walls(b, NICHE, P.floor, P.soffit, { layer: 'fisherMarble', openings: [MUSEUM_DOOR] });

  // Entablature, soffit and flat roof. Along the museum only the 10 cm above its roof shows.
  b.flat(WHITE, SLAB, P.soffit, -1);
  b.flat(FLAT, SLAB, P.top);
  sides(SLAB, true).forEach(([p, q], i) => {
    const free = i < FRONT_ARC.length || i === SLAB.length - 1;
    panel(b, p, q, free ? P.soffit : MUSEUM_TOP, P.top);
  });

  // Two free columns, and a pier at each end
  for (const c of PORTICO_COLUMNS) {
    const ring = portalColumn(c);
    b.prism(WHITE, ring, P.floor, P.soffit, { cap: false });
    flutes(b, ring[0], ring[1], P.floor, P.soffit, 4);
  }
  for (const [z0, z1] of PIER.ends) {
    b.box(WHITE, PIER.x0, PIER.x1, GROUND, P.soffit, z0, z1, { skip: 'top' });
    flutes(b, [PIER.x0, z0], [PIER.x0, z1], P.floor, P.soffit, 8);
  }

  // Podium and steps, with their cut ends beside the piers
  b.flat(STEP, treadPlan(TREADS[0][0]), P.floor);
  TREADS.forEach(([r, y], i) => {
    const edge = treadArc(r), low = TREADS[i + 1]?.[1] ?? GROUND, above = i ? treadArc(TREADS[i - 1][0]) : null;
    walls(b, edge, low, y, { layer: STEP });
    if (above) for (let k = 1; k < edge.length; k++) {
      b.quad(STEP, [edge[k - 1][0], y, edge[k - 1][1]], [edge[k][0], y, edge[k][1]], [above[k][0], y, above[k][1]], [above[k - 1][0], y, above[k - 1][1]], [0, 1, 0]);
    }
    const first = edge[0], last = edge.at(-1);
    panel(b, [above ? above[0][0] : PIER.x0, first[1]], first, GROUND, y, { layer: STEP });
    panel(b, last, [above ? above.at(-1)[0] : PIER.x0, last[1]], GROUND, y, { layer: STEP });
  });

  // The inscription, in straight pieces along the curve, each as long as its text
  const pieces = ['THE TRUE', 'WORK OF', 'ART IS', 'BUT A', 'SHADOW', 'OF THE', 'DIVINE', 'PERFECTION'];
  const half = (23 * Math.PI) / 180, letter = (half * 2) / pieces.join(' ').length;
  let a = -half;
  for (const text of pieces) {
    const end = a + letter * text.length;
    b.sign(text, onArc(P.r, a), onArc(P.r, end), 7.2, 7.7, '#6F6B63', true);
    a = end + letter;
  }
}

function southwestWing(b) {
  const openings = doors([-286.78, -109.5], [-276.77, -109.4], [-275.35, -96.5]);
  for (const [from, to] of sides(SOUTHWEST)) {
    const banded = Math.abs(to[1] - from[1]) < 0.1; // facing west or east
    panel(b, from, to, GROUND, SOUTHWEST_TOP, { bands: banded ? COURSES.slice(0, 3) : [], openings });
  }
  b.flat(FLAT, [...SOUTHWEST, [HALL.x0, HALL.z0]], SOUTHWEST_TOP);
}

function studioAndEastWing(b) {
  for (const [from, to] of sides(box(STUDIO), true)) panel(b, from, to, GROUND, STUDIO_TOP, { openings: doors([-251.4, STUDIO.z0]) });
  b.flat(FLAT, box(STUDIO), STUDIO_TOP);

  const { x0, x1, z0, z1 } = EAST, inner = BRICK_WING.at(-1);
  walls(b, [inner, [x1, z0], [x0, z0]], GROUND, EAST_TOP, { openings: doors([-259.5, z0], [-242.5, z0]) });
  walls(b, [[x0, z1], [x1, z1]], GROUND, EAST_TOP);
  walls(b, [[x1, z1], inner], WING_ROOF - 0.05, EAST_TOP); // above the brick wing
  b.flat(FLAT, box(EAST), EAST_TOP);
}

function brickWing(b) {
  walls(b, BRICK_WING, GROUND, WING_TOP, { layer: BRICK, bands: [[WING_COPING, WING_TOP + 1, WHITE]], openings: [...EAST_PANELS, ...doors([-237.82, -49.6], [-237.82, -56.5])] });
  b.flat(FLAT, parapet(b, BRICK_WING, WING_ROOF, WING_TOP, { back: BRICK }), WING_ROOF);

  // The round window: glass lying on the wall inside a raised brick ring
  const [, from, to] = BRICK_WING, f = frame(b, from, to), s = from[1] - ROUND.z, t = 0.04;
  const ring = (r) => circle(s, 0, r, ROUND.sides).map(([x, z]) => [x, ROUND.y - z]);
  const inner = ring(ROUND.glass), outer = ring(ROUND.ring);
  for (let i = 0; i < ROUND.sides; i++) {
    const j = (i + 1) % ROUND.sides, out = [(outer[i][0] + outer[j][0]) / 2 - s, (outer[i][1] + outer[j][1]) / 2 - ROUND.y, 0];
    f.quad(BRICK, [...inner[i], ROUND.proud], [...inner[j], ROUND.proud], [...outer[j], ROUND.proud], [...outer[i], ROUND.proud], [0, 0, 1]);
    f.quad(BRICK, [...outer[i], 0], [...outer[j], 0], [...outer[j], ROUND.proud], [...outer[i], ROUND.proud], out);
    f.quad(BRICK, [...inner[i], t], [...inner[j], t], [...inner[j], ROUND.proud], [...inner[i], ROUND.proud], [-out[0], -out[1], 0]);
    f.tri('glassLight', [s, ROUND.y, t], [...inner[i], t], [...inner[j], t], [0, 0, 1]);
  }
}

function coveredWalk(b) {
  for (const [x, z] of COLUMNS) b.box(WHITE, x - COLUMN, x + COLUMN, GROUND, WALK.ceiling, z - COLUMN, z + COLUMN, { skip: 'top' });
  for (const [from, to] of WALK_EDGES) panel(b, from, to, WALK.ceiling, WALK.top);
  b.flat(WHITE, WALK_PLAN, WALK.ceiling, -1);
  b.flat(FLAT, WALK_PLAN, WALK.top);
}

// ---------- walking ----------
const WEST_RING = [...WEST_FRONT, [HALL.x1, HALL.z0], ...WEST_COURT, NORTH[6]];
const MUSEUM_RING = [[MUSEUM.x1, MUSEUM.z0], [MUSEUM.x0, MUSEUM.z0], ...NICHE, [MUSEUM.x0, MUSEUM.z1], [MUSEUM.x1, MUSEUM.z1]];
const SOUTHWEST_RING = [...SOUTHWEST, [HALL.x0, HALL.z0]];

// A tiled roof as three steps, for whatever flies or falls onto it
const hipSolids = (b, h) => [0, 1, 2].map((i) => {
  const inset = (((h.x1 - h.x0) / 2) * i) / 3, y = (k) => h.y + ((h.top - h.y) * k) / 3;
  return boxSolid(b, h.x0 + inset, h.x1 - inset, h.z0 + inset, h.z1 - inset, y(i), y(i + 1));
});

function solids(b) {
  const h = HALL, e = ENTRY, block = (ring, top, bottom) => ringSolid(b, ring, bottom, top);
  return [
    block(NORTH, NORTH_TOP),
    block(WEST_RING, WEST_TOP),
    boxSolid(b, BAY.x0, BAY.x1, BAY.z, BAY.wall, -Infinity, BAY.top),
    // The auditorium, with its entrance recess open as far as the shut door
    block([[h.x0, h.z0], [h.x0, e.z0], [e.x, e.z0], [e.x, e.z1], [h.x0, e.z1], [h.x0, h.z1], [h.x1, h.z1], [h.x1, h.z0]], e.top),
    block(box(HALL), HALL_TOP, e.top),
    ...PILASTERS.map(([z0, z1]) => boxSolid(b, h.x0 - PILASTER_OUT, h.x0, z0, z1, -Infinity, e.top)),
    block(box(LINK), LINK_TOP),
    block(MUSEUM_RING, MUSEUM_TOP),
    block(SOUTHWEST_RING, SOUTHWEST_TOP),
    block(box(STUDIO), STUDIO_TOP),
    block(box(EAST), EAST_TOP),
    block(BRICK_WING, WING_TOP),
    ...hipSolids(b, HALL_HIP), ...hipSolids(b, MUSEUM_HIP),
    // The covered walk and the portico: what stands on the ground, then what lies overhead
    ...COLUMNS.map(([x, z]) => boxSolid(b, x - COLUMN, x + COLUMN, z - COLUMN, z + COLUMN, -Infinity, WALK.ceiling)),
    block(WALK_PLAN, WALK.top, WALK.ceiling),
    ...PORTICO_COLUMNS.map((c) => block(portalColumn(c), PORTICO.soffit)),
    ...PIER.ends.map(([z0, z1]) => boxSolid(b, PIER.x0, PIER.x1, z0, z1, -Infinity, PORTICO.soffit)),
    block(SLAB, PORTICO.top, PORTICO.soffit),
  ];
}

function passages(b) {
  const go = (name, from, to, y = 0, kind = 'open') => passage(b, `Harris Hall, ${name}`, from, to, y, kind);
  const steps = PORTICO.floor / 2; // these start on the ground and end on the podium, half a meter up
  return [
    go('northeast passage', [-223.6, -65.47], [-236.8, -65.47]),
    go('northeast passage to the covered walk', [-236.8, -65.47], [-239.1, -65.47]),
    go('north side passage', [-239.1, -70.2], [-239.1, -58.2]),
    go('south side passage', [-263.68, -70.2], [-263.68, -58.2]),
    go('covered walk, end to end', [-239.1, -70.2], [-263.68, -70.2]),
    go('covered walk to the west court', [-251.4, -70.2], [-251.4, -73.6]),
    go('north leg to the west court', [-239.1, -77.05], [-242.4, -77.05]),
    go('south leg to the west court', [-263.68, -77.0], [-260.5, -77.0]),
    go('studio wall', [-251.4, -70.2], [-251.4, -67.2], 0, 'blocked'),
    go('portico, middle bay', [-284.2, -50.15], [-278.4, -50.15], steps),
    go('portico, west bay', [-283.8, -54.4], [-278.6, -54.4], steps),
    go('portico, east bay', [-283.8, -45.9], [-278.6, -45.9], steps),
    go('museum door', [-278.4, -50.13], [-275.8, -50.13], PORTICO.floor, 'blocked'),
    go('auditorium entrance recess', [-282.0, -84.25], [-279.35, -84.25], steps),
    go('auditorium door', [-279.35, -84.25], [-277.4, -84.25], ENTRY.floor, 'blocked'),
  ];
}

// The whole building's edge, courts left outside it: the northeast passage opens into them
const OUTLINE = [
  ...NORTH.slice(0, 6), ...WEST_FRONT, ...SOUTHWEST,
  [HALL.x0, HALL.z1], [LINK.x0, HALL.z1], [LINK.x0, MUSEUM.z0], [MUSEUM.x0, MUSEUM.z0], [MUSEUM.x0, MUSEUM.z1], [MUSEUM.x1, MUSEUM.z1], [EAST.x0, EAST.z1],
  ...BRICK_WING.slice(1), [EAST.x1, EAST.z0], [EAST.x0, EAST.z0], ...WEST_COURT, NORTH[7],
];

export function buildHarris({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  northWing(b);
  westWing(b);
  auditorium(b);
  link(b);
  museum(b);
  portico(b);
  southwestWing(b);
  studioAndEastWing(b);
  brickWing(b);
  coveredWalk(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const recess = scene(rectangle(HALL.x0, ENTRY.x, ENTRY.z0, ENTRY.z1));
  const walkRing = scene(WALK_PLAN), slab = scene(SLAB);
  const entrySteps = ENTRY_TREADS.map(([x, y]) => ({ ring: scene(rectangle(x, ENTRY.x, ENTRY.z0, ENTRY.z1)), y }));
  const podium = TREADS.map(([r, y]) => ({ ring: scene(treadPlan(r)), y }));
  return {
    height: HALL_HIP.top,
    collision: solids(b),
    walk: [...entrySteps, ...podium],
    ceilings: [{ ring: walkRing, height: WALK.ceiling }, { ring: slab, height: PORTICO.soffit }, { ring: recess, height: ENTRY.top }],
    // The covered places count as roofs too, so no surveyed tree is planted under
    // them. The two courts are not here: their trees stay.
    roofs: [
      { height: WALK.ceiling, ring: walkRing }, { height: WALK.top, ring: walkRing },
      { height: PORTICO.soffit, ring: slab }, { height: PORTICO.top, ring: slab },
      { height: NORTH_TOP, ring: scene(NORTH) }, { height: WEST_TOP, ring: scene(WEST_RING) }, { height: HALL_HIP.top, ring: scene(box(HALL)) },
      { height: LINK_TOP, ring: scene(box(LINK)) }, { height: MUSEUM_HIP.top, ring: scene(MUSEUM_RING) }, { height: SOUTHWEST_TOP, ring: scene(SOUTHWEST_RING) },
      { height: STUDIO_TOP, ring: scene(box(STUDIO)) }, { height: EAST_TOP, ring: scene(box(EAST)) }, { height: WING_TOP, ring: scene(BRICK_WING) },
    ],
    paved: [entrySteps.at(-1).ring, podium.at(-1).ring], // no grass through the steps
    passages: passages(b),
    minimap: [scene(OUTLINE), scene(box(STUDIO)), walkRing, scene([...FRONT_ARC, [PIER.x1, PIER.ends[1][1]], [PIER.x1, PIER.ends[0][0]]])],
  };
}
