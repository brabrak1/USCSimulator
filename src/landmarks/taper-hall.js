// Mark Taper Hall of Humanities (USC code THH): a long four-story brick wing, a
// three-story office block on its southeast side with deep white bands and a
// white colonnade, and a windowless striped lecture block at the north with the
// main entrance. Built from USC's footprint and entrance points, LiDAR roof
// heights, four floor plans and five street photographs (see LANDMARKS.md).
// Measured: the plan, the doors' places, the roofs (15.4, 11.8, 9.5 m) and the
// four boxes on the main roof; from the floor plans, the colonnade's columns.
// Read from photographs, about 0.3 m: windows, white bands, courses, plaques.
// Guesses:
//   * the lecture block's east front: its courses are carried round from the
//     north; its south 7.75 m (the lobby) is plain plaster like the south side;
//   * the entrance pockets' height (2.9 m), and every door's look;
//   * the northwest pier cap's height, and the tall south stair window's;
//   * the office block's north end; its south stair tower's height and blank
//     brick; the narrower windows beside that tower;
//   * the main wing's two southernmost bays, the place and width of the narrow
//     windows at its northwest corner, the blank walls above the lower roofs;
//   * the colonnade corners' L shape, turned so that both beams rest on it;
//   * the pergola: an ESTIMATE from one photograph (about 0.7 m). Its inner
//     column rows and its cross beams' depth are made up. It is cut off at
//     x 226, the last part seen;
//   * how far roof edges stand out, the low north wall's thickness (drawn as a
//     closed block), all colors.
// Everything stands at y = 0 and all doors are shut. Left out: the basement
// stairs, the herringbone brickwork, benches, hedges and planters.
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'marksBrick', PALE = 'offWhite', STONE = 'limestone', GLASS = 'glassLight', BAR = 'darkFrame', FLAT = 'gravel';
const GROUND = -0.02; // walls start 2 cm down

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Every line
// runs with the outside on its right.
const WING = { x0: 163.5, x1: 248.4, z0: -27.8, z1: -11.2 };
const OFFICE = { x0: 144.55, x1: 182.2, z0: -19.95, z1: 6.0 };
const LECTURE = { x0: 229.65, x1: 257.75, z1: 5.65 };
const TOWER = { x: 142.73, z0: -4.0, z1: 2.4 }; // the office block's south stair
const NW_PIER = { x0: 246.25, x1: WING.x1, z0: -29.0, z1: WING.z0 };
const WING_LINE = [ // with the piers on its northwest and southwest corners
  [WING.x0, WING.z1], [WING.x1, WING.z1], [WING.x1, NW_PIER.z0], [NW_PIER.x0, NW_PIER.z0], [NW_PIER.x0, WING.z0],
  [163.95, WING.z0], [163.95, -28.1], [162.7, -28.1], [162.7, -25.07], [WING.x0, -25.07],
];
const LECTURE_LINE = [[LECTURE.x0, WING.z1], [LECTURE.x0, LECTURE.z1], [LECTURE.x1, LECTURE.z1], [LECTURE.x1, WING.z1], [WING.x1, WING.z1]];
const TOWER_LINE = [[OFFICE.x0, TOWER.z0], [TOWER.x, TOWER.z0], [TOWER.x, TOWER.z1], [OFFICE.x0, TOWER.z1]];

// The bands stand 1.2 m out from the office block, in two pieces either side of
// the stair tower: the west one stops at x 161, the east one at the main wing
const OUT = 1.2, BAND_END = 161;
const WEST_BAND = [[BAND_END, OFFICE.z0], [BAND_END, OFFICE.z0 - OUT], [OFFICE.x0 - OUT, OFFICE.z0 - OUT], [OFFICE.x0 - OUT, TOWER.z0]];
const EAST_BAND = [[OFFICE.x0 - OUT, TOWER.z1], [OFFICE.x0 - OUT, OFFICE.z1 + OUT], [OFFICE.x1 + OUT, OFFICE.z1 + OUT], [OFFICE.x1 + OUT, WING.z1]];
const BANDS = [
  { line: WEST_BAND, ring: [...WEST_BAND, [OFFICE.x0, TOWER.z0], [OFFICE.x0, OFFICE.z0]] },
  { line: EAST_BAND, ring: [...EAST_BAND, [OFFICE.x1, WING.z1], [OFFICE.x1, OFFICE.z1], [OFFICE.x0, OFFICE.z1], [OFFICE.x0, TOWER.z1]] },
];
const OFFICE_ROOF_LINE = [[WING.x0, OFFICE.z0], ...WEST_BAND, [TOWER.x, TOWER.z0], [TOWER.x, TOWER.z1], ...EAST_BAND];

// ---------- heights ----------
const TOP = { wing: 15.4, office: 11.8, lecture: 9.5 }, PIER_CAP = 16.1;
const DIP = 0.12; // the gravel lies this far below the roof edge
const EDGE = 0.4; // width of the roof edge
const COPING = { wing: { cap: 0.25, lip: 0.1 }, lecture: { cap: 0.4, lip: 0.05 }, office: { cap: 0, lip: 0 } }; // the office block's top band is its edge
const over = (top) => top - DIP - 0.05; // where a wall starts, above a lower roof
const PLANT = [
  { x0: 210.1, x1: 217.9, z0: -26.6, z1: -21.4, top: 18.5 },
  { x0: 229.5, x1: 234.0, z0: -22.6, z1: -16.5, top: 19.4 },
  { x0: 217.8, x1: 223.0, z0: -18.6, z1: -14.6, top: 18.7 },
  { x0: 174.3, x1: 179.0, z0: -21.4, z1: -16.8, top: 18.6 },
];
const LOW_WALL = { x0: WING.x1, x1: 250.4, z0: -29.0, z1: -20.0, top: 1.0 }; // round the basement stairs, which stay shut

// ---------- openings and patches: a0, a1 are their ends on the plan, along the wall ----------
const patch = (a0, a1, y0, y1, layer) => ({ a0, a1, y0, y1, layer });
const win = (a0, a1, [y0, y1], more = {}) => ({ a0, a1, y0, y1, depth: 0.12, across: Math.max(2, Math.round((a1 - a0) / 1.22)), rails: [y0 + (y1 - y0) * 0.35], ...more });
const door = (mid, w) => ({ a0: mid - w / 2, a1: mid + w / 2, y0: GROUND, y1: 2.4, depth: 0.06, across: 2, rails: [1.03], bar: 0.05, reveal: BAR });
const SILL = 1.1; // of the ground-floor windows, with brick below them
const groundFloor = (spans, head) => ({
  openings: spans.map(([a0, a1]) => win(a0, a1, [SILL, head], { reveal: PALE })),
  patches: spans.map(([a0, a1]) => patch(a0, a1, GROUND, SILL, BRICK)),
});

// The main wing: window rows, and spans between the piers' middles
const ROWS = [[SILL, 3.4], [4.95, 6.8], [8.3, 10.25], [11.7, 13.65]], WHITE_TOP = 3.7;
const LINES = [163.6, 169.7, 175.8, 181.8, 187.9, 193.95, 200.0, 206.1, 212.1, 218.1, 224.3, 230.4, 236.4]; // the first and the last two carry the spacing on
const SPANS = LINES.slice(1).map((x, i) => [(LINES[i] + x) / 2 - 2.45, (LINES[i] + x) / 2 + 2.45]);
const WEST_GROUND = SPANS.slice(0, 11), WEST_WHITE_END = 237.3; // the west door takes the twelfth bay's place
const NARROW = [239.4, 244.5].map((x) => [x - 0.6, x + 0.6]);
// Its east side is free from the office block's bands to the lecture block: the end windows are cut to fit
const EAST_SPANS = [[183.6, SPANS[3][1]], ...SPANS.slice(4, 10), [SPANS[10][0], 229.1]];
const NORTH_SPANS = [[-27.0, -24.7], [-23.2, -20.9], [-19.35, -17.0], [-15.5, -13.1]];
const SOUTH_COURSES = [[GROUND, WHITE_TOP, PALE], [7.9, 8.3, STONE], [10.1, 10.35, STONE], [10.6, 10.85, STONE], [11.15, 11.4, STONE], [13.0, 13.5, STONE]];
const SOUTH_WINDOWS = [[8.3, 10.1], [11.4, 13.0]].map((ys) => win(-22.4, -20.0, ys)); // between the courses, as in the photograph

// The office block
const LOW_BAND = [6.6, 8.3], TOP_BAND = [10.1, TOP.office], WHITE_BASE = [[GROUND, 4.9, PALE]];
const OFFICE_ROWS = [[SILL, 3.4], [4.9, LOW_BAND[0]], [8.4, TOP_BAND[0]]];
const between = (lines) => lines.slice(1).map((v, i) => [lines[i] + 0.58, v - 0.58]);
const OFFICE_WEST = [...between([145.1, 151.3, 157.4]), [157.98, 160.8]]; // an elevator stands behind the rest
const OFFICE_SOUTH = [...between([-18.96, -12.9, -6.87]), [-6.29, -4.4], [2.8, 4.7]]; // the last two beside the stair tower
const OFFICE_EAST = between([145.1, 151.2, 157.3, 163.3, 169.2, 175.3, 181.4]);
const OFFICE_NORTH = between([-10.95, -5.3, 0.35, 6.0]);

// The lecture block, and the entrance: three pockets between fins
const COURSES = [[3.8, 4.1, STONE], [5.2, 5.5, STONE], [6.6, 6.85, STONE], [7.55, 7.95, STONE]];
const PLASTER_END = 237.4;
const FINS = [[LECTURE.x0, 230.7], [232.54, 232.85], [234.67, 234.96], [236.82, PLASTER_END]];
const POCKETS = FINS.slice(1).map(([x], i) => [FINS[i][1], x]);
const POCKET_BACK = 4.63, POCKET_HEAD = 2.9;
const STAIR_WINDOW = win(-6.8, 0.1, [0.5, 6.6], { across: 4, rails: [2.5, 4.55] });

// The doors, where src/interiors/taper.js has them. They must not move
const MAIN_DOORS = [231.6, 233.76, 235.9].map((x) => door(x, 1.7));
const WEST_DOOR = 236, SOUTH_DOOR = -21.7, NOTCH_DOOR = 249.31;

// ---------- colonnade and pergola ----------
// Both: columns, and boxes [x0, x1, z0, z1, top] for the beams, which meet edge
// to edge and cover the column tops
const box4 = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
const COLONNADE = { x: 138.1, west: -26.0, east: 12.35, foot: 4.1, top: 5.2, thick: 0.5 };
const COLUMNS_S = [-18.96, -12.9, -6.87, -0.76, 5.28], COLUMNS_W = [145.1, 151.3, 157.4];
const WEST_END = 157.7, EAST_END = 145.4; // where its two short sides stop
const colonnade = (() => {
  const { x, west, east, thick: t } = COLONNADE, inner = x + t, wing = x + 1.3;
  return {
    columns: [
      ...COLUMNS_S.map((z) => box4(x, wing, z - t / 2, z + t / 2)),
      ...COLUMNS_W.map((c) => box4(c - 0.3, c + 0.3, west, west + 1.2)),
    ],
    corners: [ // L shapes
      [[x, west], [wing, west], [wing, west + t], [inner, west + t], [inner, west + 1.2], [x, west + 1.2]],
      [[x, east], [wing, east], [wing, east - t], [inner, east - t], [inner, east - 1.2], [x, east - 1.2]],
      [[EAST_END, east], [EAST_END - 1.3, east], [EAST_END - 1.3, east - t], [EAST_END - 0.6, east - t], [EAST_END - 0.6, east - 1.2], [EAST_END, east - 1.2]],
    ],
    beams: [
      box4(x, inner, west, east), box4(inner, WEST_END, west, west + t), box4(inner, EAST_END, east - t, east),
      ...COLUMNS_S.map((z) => box4(inner, z > TOWER.z0 && z < TOWER.z1 ? TOWER.x : OFFICE.x0, z - t / 2, z + t / 2)),
      ...COLUMNS_W.map((c) => box4(c - 0.3, c + 0.3, west + t, OFFICE.z0)),
      box4(EAST_END - 0.6, EAST_END, OFFICE.z1, east - t),
    ],
    area: [[x, west], [WEST_END, west], [WEST_END, OFFICE.z0], [OFFICE.x0, OFFICE.z0], [OFFICE.x0, OFFICE.z1], [EAST_END, OFFICE.z1], [EAST_END, east], [x, east]],
  };
})();
const PERGOLA = { x0: 217.3, x1: 226.0, z1: 10.6, foot: 3.9, top: 5.2, thick: 0.5, column: 1.2, crossTop: 4.9 };
const PERGOLA_ROWS = [10.35, 5.95, 1.55, -2.85, -7.25];
const BITE = 0.16; // its long beams run this far into the wall, past the glass of the windows they cross
const pergola = (() => {
  const { x0, x1, z1, thick: t, column } = PERGOLA;
  return {
    columns: PERGOLA_ROWS.flatMap((z) => [box4(x0, x0 + column, z - t / 2, z + t / 2), box4(x1 - column, x1, z - t / 2, z + t / 2)]),
    beams: [
      box4(x0, x0 + t, WING.z1, z1), box4(x1 - t, x1, WING.z1, z1),
      ...PERGOLA_ROWS.map((z, i) => ({ ...box4(x0 + t, x1 - t, z - t / 2, z + t / 2), ...(i ? { top: PERGOLA.crossTop } : {}) })),
    ],
  };
})();

// ---------- helpers ----------
const sides = (points, closed = false) => points.slice(closed ? 0 : 1).map((p, i) => (closed ? [p, points[(i + 1) % points.length]] : [points[i], p]));

// A line of points moved into the building by d (out of it when negative), corners mitred
function offset(points, d, closed) {
  const n = points.length;
  const inward = (i) => {
    const p = points[(i + n) % n], q = points[(i + 1) % n], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[1] - p[1]) / length, (p[0] - q[0]) / length];
  };
  return points.map(([x, z], i) => {
    const after = inward(closed || i < n - 1 ? i : i - 1), before = closed || i > 0 ? inward(i - 1) : after;
    const k = d / (1 + before[0] * after[0] + before[1] * after[1]);
    return [x + (before[0] + after[0]) * k, z + (before[1] + after[1]) * k];
  });
}

// One flat wall along x or z with flush bands and patches (later ones on top),
// and square openings set back into it, which may cross them
function panel(b, from, to, y0, y1, { layer = BRICK, bands = [], patches = [], openings = [] } = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), d = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const out = [-d[1], 0, d[0]], axis = Math.abs(d[0]) > 0.5 ? 0 : 1;
  const at = (s, y, t = 0) => [from[0] + d[0] * s - out[0] * t, y, from[1] + d[1] * s - out[2] * t];
  const rect = (color, s0, s1, low, high, t = 0) => b.quad(color, at(s0, low, t), at(s1, low, t), at(s1, high, t), at(s0, high, t), out);
  const measured = (o) => {
    const [s0, s1] = [o.a0, o.a1].map((v) => (v - from[axis]) * d[axis]).sort((p, q) => p - q);
    return { ...o, s0, s1 };
  };
  const holes = openings.map(measured).filter((o) => o.s0 > -1e-3 && o.s1 < length + 1e-3 && o.y0 > y0 - 1e-3 && o.y1 < y1 + 1e-3);
  const areas = patches.map(measured).map((o) => ({ ...o, s0: Math.max(0, o.s0), s1: Math.min(length, o.s1) })).filter((o) => o.s1 - o.s0 > 1e-3);

  const cuts = (values, low, high) => [low, ...values.filter((v) => v > low + 1e-4 && v < high - 1e-4), high].sort((p, q) => p - q);
  const levels = cuts([...bands.flatMap((r) => [r[0], r[1]]), ...[...holes, ...areas].flatMap((o) => [o.y0, o.y1])], y0, y1);
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1], high = levels[i], y = (low + high) / 2;
    if (high - low < 1e-4) continue;
    const level = (o) => y > o.y0 && y < o.y1, open = holes.filter(level), near = areas.filter(level);
    const base = bands.find((r) => y > r[0] && y < r[1])?.[2] ?? layer;
    const stops = cuts([...open, ...near].flatMap((o) => [o.s0, o.s1]), 0, length);
    for (let k = 1; k < stops.length; k++) {
      const s = (stops[k - 1] + stops[k]) / 2, here = (o) => s > o.s0 && s < o.s1;
      if (stops[k] - stops[k - 1] > 1e-4 && !open.some(here)) rect(near.filter(here).at(-1)?.layer ?? base, stops[k - 1], stops[k], low, high);
    }
  }

  // Glass, with a dark frame, uprights and rails 3 cm in front of it
  for (const { s0, s1, y0: low, y1: high, depth, across, rails, bar = 0.03, reveal = BRICK } of holes) {
    const frame = 0.07, t = depth - 0.03;
    b.quad(reveal, at(s0, low), at(s0, high), at(s0, high, depth), at(s0, low, depth), [d[0], 0, d[1]]);
    b.quad(reveal, at(s1, low), at(s1, high), at(s1, high, depth), at(s1, low, depth), [-d[0], 0, -d[1]]);
    b.quad(reveal, at(s0, high), at(s1, high), at(s1, high, depth), at(s0, high, depth), [0, -1, 0]);
    if (low > 0) b.quad(reveal, at(s0, low), at(s1, low), at(s1, low, depth), at(s0, low, depth), [0, 1, 0]);
    rect(GLASS, s0, s1, low, high, depth);
    rect(BAR, s0, s0 + frame, low, high, t);
    rect(BAR, s1 - frame, s1, low, high, t);
    rect(BAR, s0 + frame, s1 - frame, low, low + frame, t);
    rect(BAR, s0 + frame, s1 - frame, high - frame, high, t);
    for (let i = 1; i < across; i++) {
      const s = s0 + ((s1 - s0) * i) / across;
      rect(BAR, s - bar, s + bar, low + frame, high - frame, t);
    }
    for (const y of rails) rect(BAR, s0 + frame, s1 - frame, y - 0.025, y + 0.025, t + 0.01);
  }
}
const walls = (b, points, y0, y1, options) => { for (const [from, to] of sides(points)) panel(b, from, to, y0, y1, options); };

// A roof: a pale edge along `line` (with a coping standing out where it has a
// lip), its back, and the gravel. rest: the gravel's corners against higher walls.
function crown(b, line, top, { cap, lip }, { closed = false, rest = [] } = {}) {
  const outer = offset(line, -lip, closed), inner = offset(line, EDGE, closed), back = sides(inner, closed), face = sides(outer, closed);
  const level = (p, q, r, s, y, up) => b.quad(PALE, [p[0], y, p[1]], [q[0], y, q[1]], [r[0], y, r[1]], [s[0], y, s[1]], [0, up, 0]);
  sides(line, closed).forEach(([p, q], i) => {
    const [op, oq] = face[i], [ip, iq] = back[i];
    if (cap) {
      panel(b, op, oq, top - cap, top, { layer: PALE });
      level(p, q, oq, op, top - cap, -1);
    }
    level(op, oq, iq, ip, top, 1);
    panel(b, iq, ip, top - DIP, top, { layer: PALE });
  });
  b.flat(FLAT, [...inner, ...rest], top - DIP);
}

// ---------- the main wing ----------
// Pale plaques on the piers, by turns low and high, and halfway up with a tall one at the top
function plaques(b, lines, z, out) {
  const tablet = (x, half, y0, y1) => b.box(STONE, x - half, x + half, y0, y1, Math.min(z, z + out * 0.04), Math.max(z, z + out * 0.04), { skip: out > 0 ? 'back' : 'front', bottom: true });
  lines.forEach((x, i) => {
    for (const y of i % 2 ? [8.5] : [5.1, 11.8]) tablet(x, 0.23, y - 0.23, y + 0.23);
    if (i % 2) tablet(x, 0.4, 13.8, 15.0);
  });
}

function wing(b) {
  const w = WING, line = WING_LINE, top = TOP.wing - COPING.wing.cap;
  const upper = (spans) => ROWS.slice(1).flatMap((ys) => spans.map(([a0, a1]) => win(a0, a1, ys)));
  // East side: above the office block, free, above the lecture block
  panel(b, line[0], [OFFICE.x1, w.z1], over(TOP.office), top);
  const east = groundFloor(EAST_SPANS, ROWS[0][1]);
  panel(b, [OFFICE.x1, w.z1], [LECTURE.x0, w.z1], GROUND, top, { bands: [[GROUND, WHITE_TOP, PALE]], patches: east.patches, openings: [...east.openings, ...upper(EAST_SPANS)] });
  panel(b, [LECTURE.x0, w.z1], line[1], over(TOP.lecture), top);
  // North end, with the corner pier
  panel(b, line[1], line[2], GROUND, top, { openings: NORTH_SPANS.map(([a0, a1]) => win(a0, a1, ROWS[3])) });
  walls(b, line.slice(2, 5), GROUND, top);
  // West side
  const west = groundFloor(WEST_GROUND, ROWS[0][1]);
  panel(b, line[4], line[5], GROUND, top, {
    patches: [patch(line[5][0], WEST_WHITE_END, GROUND, WHITE_TOP, PALE), ...west.patches],
    openings: [...west.openings, ...upper([...SPANS, ...NARROW]), door(WEST_DOOR, 1.6)],
  });
  // South end, with its pier, down to the office block and above it
  walls(b, line.slice(5), GROUND, top, { bands: SOUTH_COURSES });
  panel(b, line[9], [w.x0, OFFICE.z0], GROUND, top, { bands: SOUTH_COURSES, openings: [door(SOUTH_DOOR, 1.5), ...SOUTH_WINDOWS] });
  panel(b, [w.x0, OFFICE.z0], line[0], over(TOP.office), top, { bands: SOUTH_COURSES });

  plaques(b, LINES.slice(1, 12), w.z0, -1);
  plaques(b, LINES.slice(4, 11), w.z1, 1);

  crown(b, line, TOP.wing, COPING.wing, { closed: true });
  // The northwest pier's cap covers the coping there
  const p = NW_PIER, lap = COPING.wing.lip + 0.02;
  b.box(PALE, p.x0 - lap, p.x1 + lap, top - 0.02, PIER_CAP, p.z0 - lap, p.z1 + lap, { bottom: true });
  for (const r of PLANT) b.box(PALE, r.x0, r.x1, over(TOP.wing), r.top, r.z0, r.z1, { topLayer: FLAT });
  const l = LOW_WALL;
  b.box(PALE, l.x0, l.x1, GROUND, l.top, l.z0, l.z1, { skip: 'left' });
}

// ---------- the office block ----------
function office(b) {
  const o = OFFICE;
  // A wall under and between the bands, which hide the rest of it
  const face = (from, to, spans) => {
    const ground = groundFloor(spans, OFFICE_ROWS[0][1]);
    const openings = [...ground.openings, ...OFFICE_ROWS.slice(1).flatMap((ys) => spans.map(([a0, a1]) => win(a0, a1, ys)))];
    panel(b, from, to, GROUND, LOW_BAND[0], { bands: WHITE_BASE, patches: ground.patches, openings });
    panel(b, from, to, LOW_BAND[1], TOP_BAND[0], { openings });
  };
  panel(b, [WING.x0, o.z0], [BAND_END, o.z0], GROUND, TOP.office, { bands: WHITE_BASE });
  face([BAND_END, o.z0], [o.x0, o.z0], OFFICE_WEST);
  face([o.x0, o.z0], [o.x0, TOWER.z0], OFFICE_SOUTH.slice(0, 3));
  walls(b, TOWER_LINE, GROUND, TOP.office, { bands: WHITE_BASE });
  face([o.x0, TOWER.z1], [o.x0, o.z1], OFFICE_SOUTH.slice(3));
  face([o.x0, o.z1], [o.x1, o.z1], OFFICE_EAST);
  face([o.x1, o.z1], [o.x1, WING.z1], OFFICE_NORTH);

  for (const { line, ring } of BANDS) {
    for (const [y0, y1] of [LOW_BAND, TOP_BAND]) {
      walls(b, line, y0, y1, { layer: PALE });
      b.flat(PALE, ring, y0, -1);
    }
    b.flat(PALE, ring, LOW_BAND[1], 1);
  }
  crown(b, OFFICE_ROOF_LINE, TOP.office, COPING.office, { rest: [[WING.x0, WING.z1]] });
}

// ---------- the lecture block ----------
function lecture(b) {
  const top = TOP.lecture - COPING.lecture.cap, front = LECTURE.z1, line = LECTURE_LINE, plaster = { layer: PALE };
  panel(b, line[0], line[1], GROUND, top, { layer: PALE, openings: [STAIR_WINDOW] });
  // The entrance: fins, with the pockets' sides, backs and ceilings between them
  for (const [x0, x1] of FINS) panel(b, [x0, front], [x1, front], GROUND, POCKET_HEAD, plaster);
  POCKETS.forEach(([x0, x1], i) => {
    panel(b, [x0, front], [x0, POCKET_BACK], GROUND, POCKET_HEAD, plaster);
    panel(b, [x0, POCKET_BACK], [x1, POCKET_BACK], GROUND, POCKET_HEAD, { layer: PALE, openings: [MAIN_DOORS[i]] });
    panel(b, [x1, POCKET_BACK], [x1, front], GROUND, POCKET_HEAD, plaster);
    b.flat(PALE, rectangle(x0, x1, POCKET_BACK, front), POCKET_HEAD, -1);
  });
  panel(b, [LECTURE.x0, front], [PLASTER_END, front], POCKET_HEAD, top, plaster);
  // Brick with pale courses round the lecture halls
  panel(b, [PLASTER_END, front], line[2], GROUND, top, { bands: COURSES });
  panel(b, line[2], line[3], GROUND, top, { bands: COURSES });
  panel(b, line[3], line[4], GROUND, top, { bands: COURSES, openings: [door(NOTCH_DOOR, 1.5)] });
  crown(b, line, TOP.lecture, COPING.lecture, { rest: [[WING.x1, WING.z1]] });
}

// ---------- colonnade and pergola ----------
function frames(b) {
  const beam = (r, foot, top, bite = 0) => b.box(PALE, r.x0, r.x1, foot, r.top ?? top, r.z0 - bite, r.z1, { bottom: true });
  for (const r of colonnade.columns) b.box(PALE, r.x0, r.x1, GROUND, COLONNADE.foot, r.z0, r.z1, { skip: 'top' });
  for (const ring of colonnade.corners) b.prism(PALE, ring, GROUND, COLONNADE.foot, { cap: false });
  for (const r of colonnade.beams) beam(r, COLONNADE.foot, COLONNADE.top);
  for (const r of pergola.columns) b.box(PALE, r.x0, r.x1, GROUND, PERGOLA.foot, r.z0, r.z1, { skip: 'top' });
  pergola.beams.forEach((r, i) => beam(r, PERGOLA.foot, PERGOLA.top, i < 2 ? BITE : 0));
}

// ---------- walking ----------
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);
// The ground plans, meeting edge to edge. The three entrance pockets stay open
const OFFICE_RING = [[WING.x0, OFFICE.z0], [WING.x0, WING.z1], [OFFICE.x1, WING.z1], [OFFICE.x1, OFFICE.z1], [OFFICE.x0, OFFICE.z1], ...[...TOWER_LINE].reverse(), [OFFICE.x0, OFFICE.z0]];
const LECTURE_RING = [
  [LECTURE.x0, WING.z1], [LECTURE.x0, LECTURE.z1],
  ...POCKETS.flatMap(([x0, x1]) => [[x0, LECTURE.z1], [x0, POCKET_BACK], [x1, POCKET_BACK], [x1, LECTURE.z1]]),
  [LECTURE.x1, LECTURE.z1], [LECTURE.x1, WING.z1],
];

function collision(b) {
  const box = (r, y0, y1) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, y0, y1);
  return [
    ringSolid(b, WING_LINE, -Infinity, TOP.wing), ringSolid(b, OFFICE_RING, -Infinity, TOP.office), ringSolid(b, LECTURE_RING, -Infinity, TOP.lecture),
    box(NW_PIER, TOP.wing, PIER_CAP), ...PLANT.map((r) => box(r, TOP.wing, r.top)), box(LOW_WALL, -Infinity, LOW_WALL.top),
    // Overhead only: the walls over the pockets, the office block's bands, the beams
    ...POCKETS.map(([x0, x1]) => boxSolid(b, x0, x1, POCKET_BACK, LECTURE.z1, POCKET_HEAD, TOP.lecture)),
    ...BANDS.flatMap(({ ring }) => [LOW_BAND, TOP_BAND].map(([y0, y1]) => ringSolid(b, ring, y0, y1))),
    ...colonnade.beams.map((r) => box(r, COLONNADE.foot, COLONNADE.top)),
    ...pergola.beams.map((r) => box(r, PERGOLA.foot, r.top ?? PERGOLA.top)),
    ...colonnade.columns.map((r) => box(r, -Infinity, COLONNADE.foot)),
    ...colonnade.corners.map((ring) => ringSolid(b, ring, -Infinity, COLONNADE.foot)),
    ...pergola.columns.map((r) => box(r, -Infinity, PERGOLA.foot)),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Taper Hall, ${name}`, from, to, 0, kind);
  return [
    ...MAIN_DOORS.flatMap(({ a0, a1 }, i) => {
      const x = (a0 + a1) / 2;
      return [go(`entrance pocket ${i + 1}`, [x, 7.4], [x, 5.2]), go(`main door ${i + 1}`, [x, 7.0], [x, 3.4], 'blocked')];
    }),
    go('west door', [WEST_DOOR, -29.4], [WEST_DOOR, -26.4], 'blocked'),
    go('south door', [161.6, SOUTH_DOOR], [164.8, SOUTH_DOOR], 'blocked'),
    go('north notch', [254.5, -13.5], [NOTCH_DOOR, -12.2]),
    go('north notch door', [NOTCH_DOOR, -13.0], [NOTCH_DOOR, -9.8], 'blocked'),
    go('colonnade, west side to the south door', [142, -22], [162, -22]),
    go('colonnade, south side', [141, -22], [141, 9]),
    go('colonnade, between two columns', [136.6, -22.2], [141, -22.2]),
    go('colonnade, east end', [141, 9], [147.6, 9]),
    go('under the north overhang', [182.8, 9], [182.8, -9.6]),
    go('pergola, along it', [221.6, 12.4], [221.6, -10.2]),
    go('pergola, across it', [215.8, -0.6], [227.8, -0.6]),
  ];
}

export function buildTaperHall({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  wing(b);
  office(b);
  lecture(b);
  frames(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const main = scene(WING_LINE), offices = scene(OFFICE_RING), halls = scene(LECTURE_RING);
  const overhangs = BANDS.map(({ ring }) => scene(ring)), covered = [
    ...overhangs.map((ring) => ({ height: LOW_BAND[0], ring })),
    ...POCKETS.map(([x0, x1]) => ({ height: POCKET_HEAD, ring: scene(rectangle(x0, x1, POCKET_BACK, LECTURE.z1)) })),
  ];
  return {
    height: Math.max(...PLANT.map((r) => r.top)),
    collision: collision(b),
    // First the ground plans with the colonnade and the pergola, so no surveyed tree stands inside; then the real roofs; then the soffits
    roofs: [
      ...[main, offices, halls, scene(colonnade.area), scene(rectangle(PERGOLA.x0, PERGOLA.x1, WING.z1, PERGOLA.z1))].map((ring) => ({ height: 0.1, ring })),
      { height: TOP.wing, ring: main }, { height: TOP.office, ring: offices }, { height: TOP.lecture, ring: halls },
      ...overhangs.map((ring) => ({ height: TOP.office, ring })),
      ...PLANT.map((r) => ({ height: r.top, ring: scene(plan(r)) })),
      ...covered,
    ],
    ceilings: covered,
    passages: passages(b),
    minimap: [main, offices, halls],
  };
}
