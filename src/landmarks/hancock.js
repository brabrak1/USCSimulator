// Allan Hancock Foundation (USC code AHF): a three-story brick building of 1940
// with a pilastered west front on Trousdale, a raised center and a set-back
// tower, a middle bar between two open courts, and at the back an auditorium
// with animal reliefs (hancock-reliefs.js), a stone east entrance and a low
// southeast part in striped stone and brick. What the numbers rest on:
//   * measured: the plan and the pilasters' places (USC's footprint), the doors'
//     places (USC's entrance points), the roof heights (LiDAR);
//   * read off seven photographs (reference/building-photos/usc-AHF), to about
//     0.3 m: bands, windows, parapets, the portal and the relief panels.
// Guesses:
//   * the windows in both courts, in the rhythm of the west front, and the plain
//     walls there: the southeast block's on the south court, the entry strip's;
//   * every wall that shows only above a lower roof (plain, but for the two
//     windows over the southwest block), and the auditorium's band carried
//     round onto them;
//   * the small piece between the middle bar and the auditorium (x -59.3 to
//     -54.8, z 98.35 to 100.9), which no source gives a height: drawn as low as
//     the entry strip beside it;
//   * the terrace's height, its low end walls, the east landing and steps;
//   * the portal pylons' dots, all door sizes and depths, the windows under the
//     two blank relief panels, the fire escape's place (2 m either way);
//   * gravel on every flat roof, parapets 0.24 m thick;
//   * in the reliefs: see hancock-reliefs.js.
// Left out: the chevron brickwork under the parapets, a possible fifth relief
// panel behind the lobby, entrance 1481, handrails, and the small slope of the
// auditorium's roof. Every door is shut.
import { Builder, rectangle, spread } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { northReliefs, eastReliefs } from './hancock-reliefs.js';

const BRICK = 'hancockBrick', STONE = 'limestone', CAST = 'castStone', TRIM = 'tanStucco', IRON = 'darkFrame';
const GROUND = -0.02; // walls and ground-floor doors start 2 cm down

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Every line
// runs with the outside on its right: north to south along a west face.
const MIDDLE = -70.55; // of the west front
const FRONT = 59.8, INNER = 74.7, NORTH_END = -46.9, SOUTH_END = -94.2; // the front bar
const BAR = { x0: -81.8, x1: -59.3, z1: 100.9 }; // the middle bar behind it
const CENTER = { x0: -78.25, x1: -62.85, z0: FRONT, z1: 76.0 }; // raised
const PENTHOUSE = { x0: -75.4, x1: -65.8, z0: 76.0, z1: 95.0 };
const TOWER = { x0: -76.0, x1: -65.6, z0: 68.0, z1: 74.3 };
const STRIP = { x: -33.1, z0: 99.62, z1: 105.5, step: -54.83, back: 98.35 }; // the entry strip
const HALL = { x0: -62.9, x1: -33.4, z0: 105.5, z1: 120.07, face: 120.24 }; // the auditorium; face: of its pilasters
const LOBBY = { x0: -62.9, x1: -53.69, z: 121.75 };
const LINK = { x0: -77.92, x1: -62.9, z: 115.66 };
const EAST = 123.9; // the southeast block's east wall
const SOUTH = -103.6; // its south wall, and the southwest block's
const COURT = 98.3; // the wall both share on the south court

// The free edges of each part: where it has a parapet
const BARS_LINE = [
  [CENTER.x0, FRONT], [SOUTH_END, FRONT], [SOUTH_END, INNER], [BAR.x0, INNER], [BAR.x0, BAR.z1],
  [BAR.x1, BAR.z1], [BAR.x1, INNER], [NORTH_END, INNER], [NORTH_END, FRONT], [CENTER.x1, FRONT],
];
const STRIP_LINE = [[HALL.x1, STRIP.z1], [STRIP.x, STRIP.z1], [STRIP.x, STRIP.z0], [STRIP.step, STRIP.z0], [STRIP.step, STRIP.back], [BAR.x1, STRIP.back]];
const HALL_LINE = [[HALL.x0, BAR.z1], [HALL.x0, HALL.z1], [HALL.x1, HALL.z1], [HALL.x1, HALL.z0], [STRIP.step, HALL.z0], [STRIP.step, BAR.z1], [BAR.x1, BAR.z1]];
const LOBBY_LINE = [[LOBBY.x0, HALL.z1], [LOBBY.x0, LOBBY.z], [LOBBY.x1, LOBBY.z], [LOBBY.x1, HALL.z1]];
const LINK_LINE = [[LINK.x0, LINK.z], [LINK.x1, LINK.z]];
const SOUTHEAST_LINE = [[BAR.x0, COURT], [-92.0, COURT], [-92.0, 116.59], [SOUTH, 116.59], [SOUTH, EAST], [LINK.x0, EAST], [LINK.x0, BAR.z1]];
const SOUTHWEST_LINE = [
  [-92.0, COURT], [SOUTH, COURT], [SOUTH, 106.81], [-98.21, 106.81], [-98.21, 108.21], [-100.24, 110.37], [-100.24, 113.03], [-98.21, 115.19], [-98.21, 116.59],
];
const SQUARE_BAY = [[-97.21, EAST], [-97.21, 124.98], [-91.47, 124.98], [-91.47, EAST]];
const ANGLED_BAY = [[-83.87, EAST], [-82.77, 124.98], [-80.17, 124.98], [-79.08, EAST]];

// ---------- heights: the roof, and the top of the parapet ----------
const H = {
  bars: [12.6, 13.4], center: [15.5, 16.2], penthouse: [15.5, 15.8], tower: [19.9, 20.0], strip: [4.8, 5.2], hall: [9.9, 10.3],
  lobby: [5.2, 5.4], link: [6.7, 7.1], southeast: [8.8, 9.3], southwest: [5.0, 5.4], bay: [5.3, 5.5],
};
const COPING = 0.25, LIP = 0.05, PARAPET = 0.24; // the coping's height, how far it stands out, and the parapets' thickness
const TUCK = 0.05; // a wall over a lower roof starts this far below it

// ---------- stone bands, flush in the brick: [bottom, top, layer] ----------
const FRONT_BASE = [[GROUND, 2.1, STONE]];
const FRONT_TOP = [[12.5, 12.8, STONE]];
const LOW = [[GROUND, 3.1, STONE], [3.75, 4.15, STONE]];
const SOUTHEAST = [...LOW, [5.1, 5.4, STONE], [7.2, 7.5, STONE]];
const HALL_WALL = [[GROUND, 3.1, STONE], [7.5, 8.0, STONE]]; // the auditorium's east wall and pilasters
const HALL_SIDE = [...LOW, [7.5, 8.0, STONE]];
// Thin brick lines in the stone bases
const LINE = 0.06, lines = (n) => Array.from({ length: n }, (_, i) => 0.7 + 0.32 * i);
const FRONT_LINES = lines(5), LOW_LINES = lines(8), RELIEF_LINES = lines(9);

// ---------- openings (`on`: their middle, a campus-grid coordinate along the wall) ----------
const win = (on, w, y0, y1, bars = [2, 3], more = {}) => ({ on, w, y0, y1, depth: 0.12, fill: 'glassLight', bars, ...more });
const door = (on, w, y0, y1, more = {}) => ({ on, w, y0, y1, depth: 0.15, fill: 'door', split: w > 1.2, ...more });
const sideDoor = (on) => door(on, 0.9, GROUND, 2.12);
// A flush rectangle of another surface. plain: no brick lines run through it
const patch = (a0, a1, y0, y1, layer = STONE, plain = true) => ({ a0, a1, y0, y1, layer, plain });
const around = (on, half, y0, y1) => patch(on - half, on + half, y0, y1);

// ---------- the front bar's and the middle bar's window bays ----------
const BAY = { deep: 0.3, top: 12.5 };
const STOREYS = [[0.5, 3.15], [5.1, 7.35], [8.95, 11.25]];
const BAY_BANDS = [...FRONT_BASE, ...[[3.15, 4.0], [4.95, 5.1], [7.35, 7.85], [8.8, 8.95], [11.25, 11.85]].map(([y0, y1]) => [y0, y1, STONE])];
const NORTH_BAYS = [[-50.0, -48.1], [-53.65, -51.0], [-57.3, -54.64], [-61.0, -58.28], [-63.9, -62.0]];
const mirrored = (bays) => bays.map(([a, c]) => [2 * MIDDLE - c, 2 * MIDDLE - a]);
const FRONT_BAYS = [...NORTH_BAYS, ...mirrored(NORTH_BAYS)];
const COURT_BAYS = { north: NORTH_BAYS.slice(0, 3), south: mirrored(NORTH_BAYS.slice(0, 3)) };
const END_BAYS = [[61.87, 64.91], [65.9, 68.56], [69.55, 72.49]];
const BAR_BAYS = [0, 1, 2, 3, 4].map((k) => [77.3 + 3.65 * k, 80.0 + 3.65 * k]);

// ---------- the west entrance ----------
const PORTAL = { x0: -73.05, x1: -68.06, z: 59.12, door: 59.3, gap: [-71.4, -69.7], top: 5.0, middle: 4.6 };
const FACE = [-77.2, -63.9]; // the plain center between the inner window bays
// Five risers of 0.15 m. The terrace is the top step, and the slope walked on
// touches every step's front edge
const TERRACE = { x0: -77.0, x1: -64.1, edge: 57.6, floor: 0.75, risers: 5, foot: 56.1, cheek: 0.3, cheekTop: 1.2 };
const LANDING = { x0: -72.0, x1: -69.0, edge: 117.4, floor: 0.6, risers: 4, foot: 118.6 };
const RUN = 0.3;

// ---------- the auditorium's relief panels ----------
const PANELS = [[-43.15, -40.33], [-47.9, -44.97], [-52.66, -49.73], [-57.4, -54.5]]; // north to south
const PANEL = { y0: 5.4, y1: 7.0, deep: 0.17 };
const PILASTERS = [[-40.33, -38.51], [-44.97, -43.15], [-49.73, -47.9], [-54.5, -52.66], [-59.22, -57.4]];
const PILASTER_TOP = 9.3;

const ESCAPE = { x0: -89.97, x1: -87.57, z: 75.6, y: 5.0, under: 4.9, rail: 1.0 }; // the fire escape's landing, on a pair of windows

// ---------- helpers ----------
const box = ({ x0, x1, z0, z1 }) => [[x1, z0], [x0, z0], [x0, z1], [x1, z1]];

// Each side of a line of points: [from, to]
const sides = (points, closed = false) => points.slice(closed ? 0 : 1).map((p, i) => (closed ? [p, points[(i + 1) % points.length]] : [points[i], p]));

// A wall's own axes: x along it from `from`, z out of it
const frame = (b, from, to) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// Meters from a wall's left end to a coordinate on it (walls along x or z only)
function ruler(from, to) {
  const axis = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]) ? 0 : 1, way = Math.sign(to[axis] - from[axis]);
  return (v) => (v - from[axis]) * way;
}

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

// One level row of a wall, `length` long, cut at `stops`: draw(layer, s0, s1)
// for each stretch where layerAt gives the same surface, nothing where it gives null
function eachRun(length, stops, layerAt, draw) {
  const cuts = [0, ...stops.filter((s) => s > 0 && s < length), length].sort((p, q) => p - q);
  let start = 0, layer = null;
  for (let i = 1; i < cuts.length; i++) {
    if (cuts[i] - cuts[i - 1] < 1e-4) continue;
    const here = layerAt((cuts[i - 1] + cuts[i]) / 2);
    if (here === layer) continue;
    if (layer) draw(layer, start, cuts[i - 1]);
    [start, layer] = [cuts[i - 1], here];
  }
  if (layer) draw(layer, start, length);
}

// One flat wall with flush bands and patches, and square openings set back into
// it. (kit-walls' wall() cannot carry an opening across two surfaces.) Openings
// and patches that do not lie on this wall are passed over.
function panel(b, from, to, y0, y1, { layer = BRICK, bands = [], patches = [], openings = [], thin = [] } = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), f = frame(b, from, to), along = ruler(from, to);
  const holes = openings.map((o) => ({ ...o, s0: along(o.on) - o.w / 2, s1: along(o.on) + o.w / 2 }))
    .filter((o) => o.s0 > -1e-3 && o.s1 < length + 1e-3 && o.y0 > y0 - 1e-3 && o.y1 < y1 + 1e-3);
  const areas = patches.map((p) => {
    const [s0, s1] = [along(p.a0), along(p.a1)].sort((p0, p1) => p0 - p1);
    return { ...p, s0: Math.max(0, s0), s1: Math.min(length, s1) };
  }).filter((p) => p.s1 - p.s0 > 1e-3);
  const rect = (color, s0, s1, low, high, t = 0) => f.quad(color, [s0, low, t], [s1, low, t], [s1, high, t], [s0, high, t], [0, 0, 1]);
  const within = (list, s) => list.filter((o) => s > o.s0 && s < o.s1);
  const ends = (list) => list.flatMap((o) => [o.s0, o.s1]);

  // The surface, in level rows cut wherever something begins or ends
  const levels = [y0, y1, ...bands.flatMap(([low, high]) => [low, high]), ...[...holes, ...areas].flatMap((o) => [o.y0, o.y1])]
    .filter((y) => y >= y0 && y <= y1).sort((p, q) => p - q);
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1], high = levels[i], y = (low + high) / 2;
    if (high - low < 1e-4) continue;
    const here = (o) => y > o.y0 && y < o.y1, open = holes.filter(here), near = areas.filter(here);
    const base = bands.find(([a, c]) => y > a && y < c)?.[2] ?? layer;
    eachRun(length, ends([...open, ...near]), (s) => (within(open, s).length ? null : within(near, s).at(-1)?.layer ?? base), (color, s0, s1) => rect(color, s0, s1, low, high));
  }

  // Thin brick lines lying on it
  for (const y of thin) {
    if (y < y0 || y + LINE > y1) continue;
    const gaps = [...holes, ...areas.filter((p) => p.plain)].filter((o) => o.y0 < y + LINE && o.y1 > y);
    eachRun(length, ends(gaps), (s) => (within(gaps, s).length ? null : BRICK), (color, s0, s1) => rect(color, s0, s1, y, y + LINE, 0.015));
  }

  for (const { s0, s1, y0: low, y1: high, depth, fill, bars, split, reveal = STONE, trim = TRIM } of holes) {
    const t = -depth, w = s1 - s0, h = high - low, edge = 0.06, bar = 0.025;
    f.quad(reveal, [s0, low, 0], [s0, low, t], [s0, high, t], [s0, high, 0], [1, 0, 0]);
    f.quad(reveal, [s1, low, 0], [s1, low, t], [s1, high, t], [s1, high, 0], [-1, 0, 0]);
    f.quad(reveal, [s0, high, 0], [s1, high, 0], [s1, high, t], [s0, high, t], [0, -1, 0]);
    if (low > 0) f.quad(reveal, [s0, low, 0], [s1, low, 0], [s1, low, t], [s0, low, t], [0, 1, 0]);
    rect(fill, s0, s1, low, high, t);
    if (split) rect(IRON, (s0 + s1) / 2 - 0.015, (s0 + s1) / 2 + 0.015, low, high, t + 0.02);
    if (!bars) continue;
    // The frame round the glass, and the bars across it
    rect(trim, s0, s0 + edge, low, high, t + 0.03);
    rect(trim, s1 - edge, s1, low, high, t + 0.03);
    rect(trim, s0 + edge, s1 - edge, low, low + edge, t + 0.03);
    rect(trim, s0 + edge, s1 - edge, high - edge, high, t + 0.03);
    for (let i = 1; i < bars[0]; i++) rect(trim, s0 + (w * i) / bars[0] - bar, s0 + (w * i) / bars[0] + bar, low + edge, high - edge, t + 0.03);
    for (let i = 1; i < bars[1]; i++) rect(trim, s0 + edge, s1 - edge, low + (h * i) / bars[1] - bar, low + (h * i) / bars[1] + bar, t + 0.02);
  }
}
const walls = (b, points, y0, y1, options) => { for (const [from, to] of sides(points)) panel(b, from, to, y0, y1, options); };

// The top of a part: its coping and the back of its parapet along `line`, and
// its flat roof. rest: the roof's other corners, against higher walls.
function crown(b, line, [roof, top], { closed = false, rest = [] } = {}) {
  const low = top - COPING, edge = offset(line, -LIP, closed), inner = offset(line, PARAPET, closed);
  const outer = sides(edge, closed), back = sides(inner, closed), stone = { layer: STONE };
  const level = (p, q, r, s, y, up) => b.quad(STONE, [p[0], y, p[1]], [q[0], y, q[1]], [r[0], y, r[1]], [s[0], y, s[1]], [0, up, 0]);
  sides(line, closed).forEach(([p, q], i) => {
    const [op, oq] = outer[i], [ip, iq] = back[i];
    panel(b, op, oq, low, top, stone);
    level(p, q, oq, op, low, -1);
    level(op, oq, iq, ip, top, 1);
    panel(b, iq, ip, roof, top);
  });
  if (!closed) {
    panel(b, line[0], edge[0], low, top, stone);
    panel(b, edge.at(-1), line.at(-1), low, top, stone);
  }
  b.flat('gravel', [...inner, ...rest], roof);
}
const under = ([, top]) => top - COPING; // where a wall ends, under its coping
const over = ([roof]) => roof - TUCK; // where a wall starts, over a lower roof

// ---------- the front bar and the middle bar ----------
// What stands in one window bay: two windows a floor, or one in a narrow bay
function bayParts([a, c], shut) {
  const middle = (a + c) / 2, single = c - a < 2.2, at = single ? [middle] : [middle - 0.65, middle + 0.65], w = single ? 1.25 : 1.0;
  const openings = STOREYS.flatMap(([y0, y1], i) => (i === 0 && shut ? [shut] : at.map((on) => win(on, w, y0, y1))));
  const squares = (single ? [-1, 0, 1] : [-2, -1, 0, 1, 2]).map((k) => patch(middle + 0.42 * k - 0.11, middle + 0.42 * k + 0.11, 3.49, 3.71, BRICK));
  const extra = single ? [around(middle, 0.4, 11.95, 12.45)] : shut ? [] : [around(middle, 0.15, 2.1, 3.15)]; // a stone plaque; a stone post between the ground-floor windows
  return { openings, patches: [...squares, ...extra] };
}

// A wall with its bays set back between pilasters. face: openings and patches on
// the pilasters' plane; shut: a door that takes the ground-floor windows' place.
function bayWall(b, from, to, bays, { face = {}, shut = null } = {}) {
  const along = ruler(from, to), length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length, f = frame(b, from, to);
  const p = (s, t = 0) => [from[0] + dx * s + dz * t, from[1] + dz * s - dx * t]; // t: back into the wall
  const pier = { bands: FRONT_BASE, thin: FRONT_LINES };
  let start = 0;
  for (const bay of [...bays].sort((q, r) => along(q[0]) - along(r[0]))) {
    const [s0, s1] = bay.map(along).sort((q, r) => q - r), { deep, top } = BAY;
    panel(b, p(start), p(s0), GROUND, top, { ...pier, ...face });
    panel(b, p(s0), p(s0, deep), GROUND, top, pier);
    panel(b, p(s0, deep), p(s1, deep), GROUND, top, { bands: BAY_BANDS, thin: FRONT_LINES, ...bayParts(bay, shut && shut.on > bay[0] && shut.on < bay[1] ? shut : null) });
    panel(b, p(s1, deep), p(s1), GROUND, top, pier);
    f.quad(STONE, [s0, top, 0], [s1, top, 0], [s1, top, -deep], [s0, top, -deep], [0, -1, 0]);
    start = s1;
  }
  panel(b, p(start), to, GROUND, BAY.top, { ...pier, ...face });
  panel(b, from, to, BAY.top, under(H.bars), { bands: FRONT_TOP });
}

function bars(b) {
  // The west front. Its center is plain stone below, with three tall window strips above
  const strips = [MIDDLE, -73.85, -67.25];
  bayWall(b, [NORTH_END, FRONT], [SOUTH_END, FRONT], FRONT_BAYS, { face: {
    patches: [patch(...FACE, GROUND, 4.3), ...strips.map((x) => around(x, 0.95, 4.3, 12.4))],
    openings: [
      ...[-73.75, -67.35].map((x) => door(x, 1.0, TERRACE.floor, 3.2)),
      ...strips.flatMap((x) => STOREYS.slice(1).map(([y0, y1]) => win(x, 1.3, y0, y1))),
    ],
  } });
  bayWall(b, [SOUTH_END, FRONT], [SOUTH_END, INNER], END_BAYS);
  bayWall(b, [NORTH_END, INNER], [NORTH_END, FRONT], END_BAYS);
  bayWall(b, [SOUTH_END, INNER], [BAR.x0, INNER], COURT_BAYS.south, { shut: sideDoor(-85.1) });
  bayWall(b, [BAR.x1, INNER], [NORTH_END, INNER], COURT_BAYS.north);

  // The middle bar: free along the courts, then above its lower neighbors
  bayWall(b, [BAR.x0, INNER], [BAR.x0, COURT], BAR_BAYS, { face: { openings: [sideDoor(96.9)] } });
  bayWall(b, [BAR.x1, STRIP.back], [BAR.x1, INNER], BAR_BAYS);
  const above = (from, to, part) => panel(b, from, to, over(part), under(H.bars), { bands: FRONT_TOP });
  above([BAR.x0, COURT], [BAR.x0, BAR.z1], H.southeast);
  above([BAR.x0, BAR.z1], [LINK.x0, BAR.z1], H.southeast);
  above([LINK.x0, BAR.z1], [LINK.x1, BAR.z1], H.link);
  above([HALL.x0, BAR.z1], [BAR.x1, BAR.z1], H.hall);
  above([BAR.x1, BAR.z1], [BAR.x1, STRIP.back], H.strip);
  crown(b, BARS_LINE, H.bars, { rest: [[CENTER.x1, CENTER.z1], [CENTER.x0, CENTER.z1]] });
}

// The raised center, the block behind it and the tower
function heights(b) {
  const c = CENTER, d = PENTHOUSE, bands = [[14.6, 15.0, STONE]], low = over(H.bars), top = under(H.center);
  panel(b, [c.x1, c.z0], [c.x0, c.z0], under(H.bars), top, { bands });
  panel(b, [c.x0, c.z0], [c.x0, c.z1], low, top, { bands });
  panel(b, [c.x0, c.z1], [d.x0, c.z1], low, top, { bands });
  panel(b, [d.x0, c.z1], [d.x1, c.z1], over(H.penthouse), top);
  panel(b, [d.x1, c.z1], [c.x1, c.z1], low, top, { bands });
  panel(b, [c.x1, c.z1], [c.x1, c.z0], low, top, { bands });
  crown(b, box(c), H.center, { closed: true });

  const line = [[d.x0, d.z0], [d.x0, d.z1], [d.x1, d.z1], [d.x1, d.z0]];
  walls(b, line, low, under(H.penthouse));
  crown(b, line, H.penthouse);
  for (const [from, to] of sides(box(TOWER), true)) panel(b, from, to, over(H.center), under(H.tower));
  crown(b, box(TOWER), H.tower, { closed: true });
}

function westEntrance(b) {
  const P = PORTAL, T = TERRACE, [g0, g1] = P.gap, base = T.floor - TUCK;
  // Two pylons with a grid of raised dots, and the doors set back between them
  for (const [x0, x1] of [[P.x0, g0], [g1, P.x1]]) {
    b.box(STONE, x0, x1, base, P.top, P.z, FRONT, { skip: 'front' });
    const middle = (x0 + x1) / 2;
    for (const dx of [-0.35, 0, 0.35]) for (const y of [3.9, 4.2, 4.5]) {
      b.box(STONE, middle + dx - 0.07, middle + dx + 0.07, y, y + 0.14, P.z - 0.04, P.z, { skip: 'front', bottom: true });
    }
  }
  panel(b, [g1, P.door], [g0, P.door], base, P.middle, { layer: STONE, openings: [door(MIDDLE, 1.5, T.floor, 3.2, { depth: 0.3 })] });
  b.flat(STONE, rectangle(g0, g1, P.door, FRONT), P.middle);
  b.box('bronze', -75.15, -74.65, 1.8, 2.5, FRONT - 0.04, FRONT, { skip: 'front', bottom: true }); // the tablet beside the south door

  b.box(CAST, T.x0, T.x1, 0, T.floor, T.edge, FRONT, { skip: 'front' });
  for (const x of [T.x0, T.x1 - T.cheek]) b.box(STONE, x, x + T.cheek, T.floor, T.cheekTop, T.edge, FRONT, { skip: 'front' });
  const rise = T.floor / T.risers;
  for (let i = 1; i < T.risers; i++) b.box(CAST, T.x0, T.x1, 0, T.floor - rise * i, T.edge - RUN * i, T.edge - RUN * (i - 1), { skip: 'front' });
}

function fireEscape(b) {
  const { x0, x1, z, y, rail } = ESCAPE, z0 = INNER - BAY.deep + 0.02, t = 0.04;
  b.box(IRON, x0, x1, ESCAPE.under, y, z0, z, { bottom: true });
  // Rails on its three open sides, on five posts
  for (const h of [rail * 0.5, rail]) {
    b.box(IRON, x0, x1, y + h - t, y + h, z - t, z, { bottom: true });
    for (const x of [x0, x1 - t]) b.box(IRON, x, x + t, y + h - t, y + h, INNER, z - t, { skip: 'front', bottom: true });
  }
  const posts = [[x0, z - t], [(x0 + x1 - t) / 2, z - t], [x1 - t, z - t], [x0, INNER], [x1 - t, INNER]];
  for (const [x, pz] of posts) b.box(IRON, x, x + t, y, y + rail - t, pz, pz + t, { skip: 'top' });

  // The ladder, slanting down toward the south; it ends above head height
  const top = [x1 - 0.3, ESCAPE.under], foot = [x1 - 1.85, 2.3], half = 0.05, strings = [[z - 0.44, z - 0.4], [z - 0.06, z - 0.02]];
  const run = top[0] - foot[0], drop = top[1] - foot[1];
  for (const [a, c] of strings) {
    const p = (end, side, at) => [end[0] + side * half, end[1], at];
    for (const [at, n] of [[a, -1], [c, 1]]) b.quad(IRON, p(foot, -1, at), p(foot, 1, at), p(top, 1, at), p(top, -1, at), [0, 0, n]);
    for (const side of [-1, 1]) b.quad(IRON, p(foot, side, a), p(foot, side, c), p(top, side, c), p(top, side, a), [side * drop, -side * run, 0]);
    b.quad(IRON, p(foot, -1, a), p(foot, 1, a), p(foot, 1, c), p(foot, -1, c), [0, -1, 0]);
  }
  for (const k of spread(9, 0, 1)) {
    const x = foot[0] + run * k, h = foot[1] + drop * k;
    b.box(IRON, x - 0.08, x + 0.08, h - 0.015, h + 0.015, strings[0][1], strings[1][0], { skip: 'left right', bottom: true });
  }
}

// ---------- the auditorium, its lobby and the entry strip ----------
function auditorium(b) {
  const h = HALL, top = under(H.hall), high = { bands: HALL_SIDE };
  // The north wall: all stone, with the large relief
  const north = [[h.x1, h.z1], [h.x1, h.z0]];
  panel(b, ...north, GROUND, top, { layer: STONE, thin: RELIEF_LINES });
  northReliefs(frame(b, ...north), h.z1);
  // Above the entry strip, and the south side
  walls(b, [[h.x1, h.z0], [STRIP.step, h.z0], [STRIP.step, BAR.z1], [BAR.x1, BAR.z1]], over(H.strip), top, high);
  panel(b, [h.x0, BAR.z1], [h.x0, LINK.z], over(H.link), top, high);
  panel(b, [h.x0, LINK.z], [h.x0, h.z1], GROUND, top, { ...high, thin: LOW_LINES });

  // The east wall: relief panels between pilasters
  const start = (x1) => (x1 <= LOBBY.x1 ? over(H.lobby) : GROUND); // behind the lobby only what shows above it
  const plain = { bands: HALL_WALL, thin: LOW_LINES };
  for (const [x0, x1] of [[h.x0, PILASTERS.at(-1)[0]], [PILASTERS[0][1], h.x1]]) panel(b, [x0, h.z1], [x1, h.z1], start(x1), top, plain);
  PANELS.forEach(([x0, x1], i) => {
    const middle = (x0 + x1) / 2, window = i < 3;
    panel(b, [x0, h.z1], [x1, h.z1], start(x1), top, {
      bands: [[GROUND, 1.4, STONE], [PANEL.y0 - 0.2, PANEL.y0, STONE], [PANEL.y1, PANEL.y1 + 0.25, STONE]],
      patches: window ? [around(middle, 0.625, 1.6, 3.25), around(middle, 0.85, 2.3, 2.9)] : [], // its stepped surround
      openings: [
        { on: middle, w: x1 - x0, y0: PANEL.y0, y1: PANEL.y1, depth: PANEL.deep, fill: CAST },
        ...(window ? [win(middle, 0.75, 1.85, 3.0, [1, 2])] : []),
      ],
    });
    // Dentils under the lintel
    for (const x of spread(12, x0, x1)) b.box(STONE, x - 0.06, x + 0.06, PANEL.y1 - 0.1, PANEL.y1, h.z1 - PANEL.deep, h.z1 - 0.05, { skip: 'back top', bottom: true });
  });
  for (const [x0, x1] of PILASTERS) {
    const y1 = PILASTER_TOP - 0.2;
    walls(b, [[x0, h.z1], [x0, h.face], [x1, h.face], [x1, h.z1]], start(x1), y1, plain);
    panel(b, [x0, h.z1], [x1, h.z1], y1, top, {}); // the wall over the pilaster's cap
    b.box(STONE, x0 - 0.03, x1 + 0.03, y1, PILASTER_TOP, h.z1, h.face + 0.03, { skip: 'back', bottom: true });
  }
  eastReliefs(frame(b, [h.x0, h.z1], [h.x1, h.z1]), { cat: PANELS[2][0] - h.x0, backs: PANELS[3][0] - h.x0, sill: PANEL.y0, back: PANEL.deep });
  crown(b, HALL_LINE, H.hall, { rest: [[BAR.x1, BAR.z1]] });
}

function lobby(b) {
  const L = LOBBY, doors = -56.0, window = -59.6;
  walls(b, LOBBY_LINE, GROUND, under(H.lobby), {
    bands: LOW, thin: LOW_LINES,
    patches: [around(doors, 1.2, GROUND, 3.75), around(window, 0.6, 1.2, 3.75)],
    openings: [door(doors, 1.6, 0.1, 2.5, { depth: 0.4 }), win(window, 0.9, 1.4, 3.3)],
  });
  b.box(STONE, doors - 1.05, doors + 1.05, 3.52, 3.7, L.z, L.z + 0.1, { skip: 'back', bottom: true }); // the cornice of the blank panel over the doors
  crown(b, LOBBY_LINE, H.lobby);
}

function entryStrip(b) {
  const top = under(H.strip), line = STRIP_LINE;
  walls(b, line.slice(0, 3), GROUND, top, { layer: STONE, openings: [door(102.96, 1.6, 0.1, 2.4)] });
  panel(b, line[2], line[3], GROUND, top, { bands: LOW, thin: LOW_LINES, openings: [-35.1, -36.1, -53.15].map(sideDoor) });
  walls(b, line.slice(3), GROUND, top, { bands: LOW, thin: LOW_LINES });
  crown(b, line, H.strip, { rest: [[BAR.x1, BAR.z1], [STRIP.step, BAR.z1], [STRIP.step, HALL.z0], [HALL.x1, HALL.z0]] });
}

// ---------- the east entrance ----------
function eastEntrance(b) {
  const [from, to] = LINK_LINE, L = LANDING, middle = -70.5;
  panel(b, from, to, GROUND, under(H.link), {
    layer: STONE, thin: LOW_LINES,
    bands: [[3.2, 3.9, BRICK], [4.3, 5.5, BRICK]],
    patches: [around(middle, 1.3, GROUND, 7.0)], // the plain upright bay over the doors
    openings: [win(middle, 1.4, L.floor, 2.8, [4, 5], { depth: 0.2, trim: 'door' })],
  });
  b.box('bronze', middle - 0.5, middle + 0.5, 5.14, 5.26, LINK.z, LINK.z + 0.1, { skip: 'back', bottom: true });
  crown(b, LINK_LINE, H.link, { rest: [[LINK.x1, BAR.z1], [LINK.x0, BAR.z1]] });

  b.box(CAST, L.x0, L.x1, 0, L.floor, LINK.z, L.edge, { skip: 'back' });
  const rise = L.floor / L.risers;
  for (let i = 1; i < L.risers; i++) b.box(CAST, L.x0, L.x1, 0, L.floor - rise * i, L.edge + RUN * (i - 1), L.edge + RUN * i, { skip: 'back' });
}

// ---------- the southeast and southwest blocks ----------
const upper = (on, y0 = 5.4) => win(on, 1.2, y0, 7.2);
const lintel = (on) => around(on, 0.75, 7.2, 7.8);

function southeast(b) {
  const top = under(H.southeast), line = SOUTHEAST_LINE, roofline = over(H.southwest);
  const ground = { bands: SOUTHEAST, thin: LOW_LINES };
  panel(b, line[0], line[1], GROUND, top, ground);
  // Above the southwest block
  panel(b, line[1], line[2], roofline, top, { bands: SOUTHEAST, openings: [upper(104), upper(110)], patches: [lintel(104), lintel(110)] });
  panel(b, line[2], SOUTHWEST_LINE.at(-1), roofline, top, { bands: SOUTHEAST });
  panel(b, SOUTHWEST_LINE.at(-1), line[3], GROUND, top, ground);
  panel(b, line[3], line[4], GROUND, top, { ...ground, openings: [upper(118.9), upper(120.6)], patches: [lintel(118.9), lintel(120.6)] });

  // The east wall: down to the ground beside the two bays, and above them.
  // The windows over a bay start just above its roof
  const square = SQUARE_BAY, angled = ANGLED_BAY, aboveBay = under(H.bay);
  panel(b, line[4], square[0], GROUND, top, { ...ground, openings: [upper(-99.3), win(-99.3, 1.2, 1.2, 3.4)], patches: [lintel(-99.3), around(-99.3, 0.75, 1.05, 3.75)] });
  panel(b, square[0], square.at(-1), aboveBay, top, { bands: SOUTHEAST, openings: [-95.2, -93.4].map((x) => upper(x, 5.55)), patches: [-95.2, -93.4].map(lintel) });
  panel(b, square.at(-1), angled[0], GROUND, top, ground);
  panel(b, angled[0], angled.at(-1), aboveBay, top, { bands: SOUTHEAST, openings: [-83.0, -81.5, -80.0].map((x) => upper(x, 5.55)), patches: [-83.0, -81.5, -80.0].map(lintel) });
  panel(b, angled.at(-1), line[5], GROUND, top, ground);
  // The north side, beside the east entrance and above its link
  panel(b, line[5], LINK_LINE[0], GROUND, top, ground);
  panel(b, LINK_LINE[0], line[6], over(H.link), top, { bands: SOUTHEAST });
  crown(b, line, H.southeast, { rest: [[BAR.x0, BAR.z1]] });

  const low = { bands: LOW, thin: LOW_LINES };
  const squareWindows = [-95.3, -93.4];
  walls(b, square.slice(0, 2), GROUND, aboveBay, low);
  panel(b, square[1], square[2], GROUND, aboveBay, { ...low, openings: squareWindows.map((x) => win(x, 1.0, 1.2, 3.4)), patches: squareWindows.map((x) => around(x, 0.65, 1.05, 3.75)) });
  walls(b, square.slice(2), GROUND, aboveBay, low);
  crown(b, square, H.bay);

  walls(b, angled.slice(0, 2), GROUND, aboveBay, low);
  panel(b, angled[1], angled[2], GROUND, aboveBay, { ...low, openings: [win(-81.45, 2.3, 1.0, 3.7, [3, 1])] });
  walls(b, angled.slice(2), GROUND, aboveBay, low);
  crown(b, angled, H.bay);
}

function southwest(b) {
  const top = under(H.southwest), line = SOUTHWEST_LINE, low = { bands: LOW, thin: LOW_LINES };
  const slots = [-101.9, -97.1, -95.2, -93.3];
  const parts = {
    0: { openings: slots.map((x) => win(x, 0.7, 1.9, 3.7, [1, 3])), patches: slots.map((x) => around(x, 0.5, 1.75, 3.75)) },
    2: { openings: [sideDoor(-100.9)] },
    5: { openings: [{ on: 111.7, w: 1.2, y0: 1.5, y1: 3.3, depth: 0.08, fill: CAST }], patches: [around(111.7, 0.75, 1.35, 3.75)] }, // a closed pale panel
    7: { openings: [sideDoor(115.9)] },
  };
  sides(line).forEach(([from, to], i) => panel(b, from, to, GROUND, top, { ...low, ...parts[i] }));
  crown(b, line, H.southwest, { rest: [[-92.0, 116.59]] });
}

// ---------- walking ----------
// The plan of each part, courts left outside
const BARS_RING = [[NORTH_END, FRONT], ...BARS_LINE.slice(1, 8)];
const HALL_RING = HALL_LINE.map(([x, z]) => [x, z === HALL.z1 ? HALL.face : z]);
const LOBBY_RING = LOBBY_LINE.map(([x, z]) => [x, z === HALL.z1 ? HALL.face : z]);
const STRIP_RING = [...STRIP_LINE, [BAR.x1, BAR.z1], [STRIP.step, BAR.z1], [STRIP.step, HALL.z0]];
const LINK_RING = [...LINK_LINE, [LINK.x1, BAR.z1], [LINK.x0, BAR.z1]];
const SOUTHEAST_RING = [...SOUTHEAST_LINE, [BAR.x0, BAR.z1]];
const SOUTHWEST_RING = [...SOUTHWEST_LINE, [-92.0, 116.59]];
const PORTAL_RING = rectangle(PORTAL.x0, PORTAL.x1, PORTAL.z, FRONT);

// The whole building's edge
const OUTLINE = [
  [NORTH_END, FRONT], [PORTAL.x1, FRONT], [PORTAL.x1, PORTAL.z], [PORTAL.x0, PORTAL.z], [PORTAL.x0, FRONT], [SOUTH_END, FRONT], [SOUTH_END, INNER], [BAR.x0, INNER], [BAR.x0, COURT],
  ...SOUTHWEST_LINE.slice(1), [SOUTH, 116.59], [SOUTH, EAST], ...SQUARE_BAY, ...ANGLED_BAY, [LINK.x0, EAST], ...LINK_LINE,
  [LOBBY.x0, LOBBY.z], [LOBBY.x1, LOBBY.z], [LOBBY.x1, HALL.face], [HALL.x1, HALL.face], ...STRIP_LINE, [BAR.x1, INNER], [NORTH_END, INNER],
];

// Closed blocks at the outer face of the walls. What rises out of a roof starts there.
function collision(b) {
  const T = TERRACE, E = ESCAPE;
  const block = (ring, [, top], bottom = -Infinity) => ringSolid(b, ring, bottom, top);
  return [
    block(BARS_RING, H.bars), block(HALL_RING, H.hall), block(LOBBY_RING, H.lobby), block(STRIP_RING, H.strip), block(LINK_RING, H.link),
    block(SOUTHEAST_RING, H.southeast), block(SOUTHWEST_RING, H.southwest), block(SQUARE_BAY, H.bay), block(ANGLED_BAY, H.bay),
    ringSolid(b, PORTAL_RING, -Infinity, PORTAL.top),
    block(box(CENTER), H.center, H.bars[0]), block(box(PENTHOUSE), H.penthouse, H.bars[0]), block(box(TOWER), H.tower, H.center[0]),
    ...[T.x0, T.x1 - T.cheek].map((x) => boxSolid(b, x, x + T.cheek, T.edge, FRONT, -Infinity, T.cheekTop)),
    boxSolid(b, E.x0, E.x1, INNER, E.z, E.under, E.y + E.rail),
  ];
}

function passages(b) {
  const go = (name, from, to, y = 0, kind = 'open') => passage(b, `Hancock Foundation, ${name}`, from, to, y, kind);
  const T = TERRACE, L = LANDING, east = -70.5;
  return [
    // Up the steps: given at half their height, within a step of both ends
    go('west steps', [MIDDLE, T.foot - 0.5], [MIDDLE, 58.6], T.floor / 2),
    go('west terrace, end to end', [-76.2, 58.4], [-64.9, 58.4], T.floor),
    go('west doors', [MIDDLE, 58.6], [MIDDLE, 60.8], T.floor, 'blocked'),
    go('west side door', [-73.75, 59.2], [-73.75, 60.8], T.floor, 'blocked'),
    go('east steps', [east, L.foot + 0.5], [east, 116.2], L.floor / 2),
    go('east doors', [east, 116.2], [east, 114.6], L.floor, 'blocked'),
    go('north court', [-45.5, 76.2], [-57.6, 76.2]),
    go('south court', [-83.4, 76.6], [-83.4, 96.6]),
    go('under the fire escape', [-91.6, 75.2], [-86.4, 75.2]),
    go('southwest notch, west pocket', [-104.8, 108.0], [-99.4, 107.6]),
    go('southwest notch, east pocket', [-104.8, 115.4], [-98.8, 115.9]),
    go('southwest notch door', [-98.8, 115.9], [-97.0, 115.9], 0, 'blocked'),
    go('lobby doors', [-56.0, 123.0], [-56.0, 120.8], 0, 'blocked'),
  ];
}

export function buildHancock({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  bars(b);
  heights(b);
  westEntrance(b);
  fireEscape(b);
  auditorium(b);
  lobby(b);
  entryStrip(b);
  eastEntrance(b);
  southeast(b);
  southwest(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const T = TERRACE, L = LANDING;
  const ramp = (x, from, to, top) => ({ from: b.toScene(x, from), to: b.toScene(x, to), y0: 0, y1: top });
  const roof = (ring, [height]) => ({ height, ring: scene(ring) });
  return {
    height: H.tower[1],
    collision: collision(b),
    walk: [
      { ring: scene(rectangle(T.x0, T.x1, T.edge, FRONT)), y: T.floor },
      { ring: scene(rectangle(T.x0, T.x1, T.foot, T.edge + 0.05)), ramp: ramp(MIDDLE, T.foot, T.edge, T.floor) },
      { ring: scene(rectangle(L.x0, L.x1, LINK.z, L.edge)), y: L.floor },
      { ring: scene(rectangle(L.x0, L.x1, L.edge - 0.05, L.foot)), ramp: ramp(-70.5, L.foot, L.edge, L.floor) },
    ],
    // The whole footprint first, so no surveyed tree stands inside it. The courts are outside it: their trees stay
    roofs: [
      { height: 0.1, ring: scene(OUTLINE) },
      roof(BARS_RING, H.bars), roof(box(CENTER), H.center), roof(box(PENTHOUSE), H.penthouse), roof(box(TOWER), H.tower),
      roof(STRIP_RING, H.strip), roof(HALL_RING, H.hall), roof(LOBBY_RING, H.lobby), roof(LINK_RING, H.link),
      roof(SOUTHEAST_RING, H.southeast), roof(SOUTHWEST_RING, H.southwest), roof(SQUARE_BAY, H.bay), roof(ANGLED_BAY, H.bay),
    ],
    paved: [scene(rectangle(T.x0, T.x1, T.foot, FRONT)), scene(rectangle(L.x0, L.x1, LINK.z, L.foot))], // no grass or trees through the steps
    passages: passages(b),
    minimap: [scene(OUTLINE)],
  };
}
