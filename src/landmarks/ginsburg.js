// Dr. Allen and Charlotte Ginsburg Human-Centered Computation Hall (USC code
// GCS, number 1031): a five-storey block, brick at its west and east ends
// with separate windows in shallow upright panels, a glass wall with bronze
// fins along the rest of the street side, a covered open corner at the
// southeast, a white band over the ground floor and a thin overhanging eave.
// What the numbers rest on:
//   * measured: the plan (USC's footprint) and the 22.1 m roof (LiDAR);
//   * read off four photographs (reference/building-photos/usc-GCS), to about
//     0.4 m: the windows' places and heights, the band (readings run from 4.6
//     to 5.7 m), the porch, the sign wall, the glass bay and the loading door.
// Guesses:
//   * the whole northeast side, which no photograph shows finished: brick,
//     windows and band repeated in the street side's rhythm;
//   * the east end's window width and spacing (seen at a steep angle only);
//   * the fins' spacing and depth, the bronze lines' heights, the ground-floor
//     glass, the panes of the west bay, the brick panels' margins;
//   * how far the eave stands out (0.9 m, by eye), all depths of recesses;
//   * the glass follows the outline's 3 m step at the east corner;
//   * both 2.2 m notches stay open from the ground to the sky.
// Left out: the porch's steps and rails, where the main door is, any further
// run of the porch to the west, the boxes on the roof.
import { Builder } from './kit.js';
import { ringSolid, passage } from './kit-solids.js';

const BRICK = 'ginsburgBrick', GLASS = 'glassLight', BRONZE = 'bronze', DARK = 'darkFrame', WHITE = 'offWhite', STONE = 'castStone';

// ---------- plan ----------
// Local meters: the west corner is (0, 0); x runs along the street side to the
// southeast, z out of it toward the street, so the building lies at z <= 0
const PLACE = { x: -498.25, z: -143.95, angle: -0.4833 };
const OUTLINE = [
  [0, 0], [24.8, 0], [24.8, -2.71], [35.8, -2.71], [35.8, -4.9], [41.5, -4.9], [41.5, -2.71], [59.02, -2.71],
  [59.02, -8.44], [62.05, -8.44], [62.05, -26.98], [41.3, -26.98], [41.3, -24.75], [36.13, -24.75], [36.13, -26.98], [0, -26.98],
];
const PORCH = { x0: 55.4, x1: 59.02, z0: -8.44, z1: -2.71 }; // the open corner under the glass
const PORCH_PLAN = [[PORCH.x0, PORCH.z1], [PORCH.x1, PORCH.z1], [PORCH.x1, PORCH.z0], [PORCH.x0, PORCH.z0]];
// What stands on the ground: the outline without the porch
const GROUND_PLAN = [...OUTLINE.slice(0, 7), [PORCH.x0, PORCH.z1], [PORCH.x0, PORCH.z0], ...OUTLINE.slice(9)];
const GLASS_LINE = OUTLINE.slice(2, 10); // the glass wall, from the brick round to the east end
const GLASS_CORNERS = [[35.8, -2.71, 1, 1], [41.5, -2.71, -1, 1], [59.02, -2.71, 1, 1], [62.05, -8.44, 1, 1]]; // its outer corners, and which way they point

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const TOP = 22.1, EAVE = { y: 21.75, out: 0.9 }; // the eave's underside, and how far it stands out
const BAND = { y0: 4.9, y1: 5.4, out: 0.04 }; // the porch's soffit is the band's lower edge
const FLOOR_LINES = [[BAND.y1, 5.65], [9.28, 9.53], [13.28, 13.53], [17.28, 17.53], [21.5, EAVE.y]]; // bronze, across the glass

// ---------- windows ----------
const WINDOW = 1.35, NARROW = 1.0; // widths; the narrow ones are on the east end
const HEADS = [8.6, 12.6, 16.6, 20.5], UPPER = HEADS.map((y) => [y - 2.4, y]);
const LOWER = [[1.0, 4.0]]; // one tall window under each column
const PANEL = { y0: 5.9, y1: 20.9, side: 0.2, deep: 0.1 }; // the shallow brick panel round each column
const DEEP = 0.3; // the glass, behind the brick round it
const STREET_COLUMNS = [2.6, 4.6, 7.8, 10.95, 12.9, 16.1, 19.35, 21.3]; // x
const WEST_COLUMNS = [-2.1, -5.2, -7.3, -10.5, -13.5, -15.5, -18.8]; // z
const RHYTHM = 4.175; // from a pair to the next single window: half the street side's 8.35 m repeat

// ---------- the west face's north end, measured from its left (north) corner ----------
const WEST_LENGTH = 26.98;
const BAY = { s1: WEST_LENGTH - 21.0, posts: [1.75, 3.55, 4.4], jamb: 0.35 };
// Thin level bars in each of its four columns of panes, above each floor line
const BAY_BARS = [[0.9, 3.1], [0.9], [0.9, 2.3, 3.1], [0.9, 3.1]];
const DOOR = { s0: WEST_LENGTH - 24.8, s1: WEST_LENGTH - 22.7, top: 3.2, deep: 0.2, rows: 6 };

const JOINTS = [1, 2, 3, 4, 5, 6, 7].map((k) => k * 0.61); // the dark level lines in the pale stone

// ---------- helpers ----------
const FRONT = [0, 0, 1];
const lengthOf = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const outOf = (p, q) => { const l = lengthOf(p, q); return [(p[1] - q[1]) / l, (q[0] - p[0]) / l]; };

// A wall's own axes: x along it from `from` (its left end seen from outside), z out of it
const frame = (b, from, to) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
const rect = (f, layer, s0, s1, y0, y1, z = 0) => f.quad(layer, [s0, y0, z], [s1, y0, z], [s1, y1, z], [s0, y1, z], FRONT);
const bar = (f, layer, s0, s1, y0, y1, out) => f.box(layer, s0, s1, y0, y1, 0, out, { skip: 'back', bottom: true }); // standing on the wall's face

// A flat piece of wall at depth z with square holes in upright columns: [{ s0, s1, rows: [[y0, y1], ...] }]
function pierced(f, layer, s0, s1, y0, y1, z, columns) {
  let s = s0;
  for (const column of [...columns].sort((p, q) => p.s0 - q.s0)) {
    rect(f, layer, s, column.s0, y0, y1, z);
    let y = y0;
    for (const [low, high] of column.rows) { if (low > y) rect(f, layer, column.s0, column.s1, y, low, z); y = high; }
    rect(f, layer, column.s0, column.s1, y, y1, z);
    s = column.s1;
  }
  rect(f, layer, s, s1, y0, y1, z);
}

// The four sides of a hole, from depth z0 back to z1
function reveal(f, layer, s0, s1, y0, y1, z0, z1) {
  f.quad(layer, [s0, y0, z0], [s0, y0, z1], [s0, y1, z1], [s0, y1, z0], [1, 0, 0]);
  f.quad(layer, [s1, y0, z0], [s1, y0, z1], [s1, y1, z1], [s1, y1, z0], [-1, 0, 0]);
  f.quad(layer, [s0, y1, z0], [s1, y1, z0], [s1, y1, z1], [s0, y1, z1], [0, -1, 0]);
  if (y0 > 0) f.quad(layer, [s0, y0, z0], [s1, y0, z0], [s1, y0, z1], [s0, y0, z1], [0, 1, 0]);
}

// A line of points moved out of the building by d, corners mitred
function outward(points, d, closed) {
  const n = points.length;
  return points.map(([x, z], i) => {
    const before = closed || i > 0 ? outOf(points[(i + n - 1) % n], points[i]) : null;
    const after = closed || i < n - 1 ? outOf(points[i], points[(i + 1) % n]) : null;
    const p = before ?? after, q = after ?? before, k = d / (1 + p[0] * q[0] + p[1] * q[1]);
    return [x + (p[0] + q[0]) * k, z + (p[1] + q[1]) * k];
  });
}

// A strip standing `out` proud along a line of walls, with its top and
// underside, and its ends where the line is not closed
function strip(b, layer, points, y0, y1, out, closed = false) {
  const edge = outward(points, out, closed), n = points.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, [nx, nz] = outOf(points[i], points[j]), at = (p, y) => [p[0], y, p[1]];
    b.quad(layer, at(edge[i], y0), at(edge[j], y0), at(edge[j], y1), at(edge[i], y1), [nx, 0, nz]);
    for (const [y, up] of [[y0, -1], [y1, 1]]) b.quad(layer, at(points[i], y), at(points[j], y), at(edge[j], y), at(edge[i], y), [0, up, 0]);
  }
  if (closed) return;
  for (const [i, j, way] of [[0, 1, -1], [n - 1, n - 2, -1]]) {
    const l = lengthOf(points[i], points[j]), away = [((points[j][0] - points[i][0]) / l) * way, 0, ((points[j][1] - points[i][1]) / l) * way];
    b.quad(layer, [points[i][0], y0, points[i][1]], [edge[i][0], y0, edge[i][1]], [edge[i][0], y1, edge[i][1]], [points[i][0], y1, points[i][1]], away);
  }
}

// Window columns of a wall whose windows nobody has measured: pairs and single
// ones in turn, centered on it
function rhythm(length) {
  const n = Math.floor((length - 0.6) / RHYTHM), start = (length - n * RHYTHM) / 2;
  return Array.from({ length: n }, (_, i) => start + RHYTHM * (i + 0.5)).flatMap((s, i) => (i % 2 ? [s] : [s - 1, s + 1]));
}

// ---------- brick walls ----------
const holes = (columns, half, rows) => columns.map((s) => ({ s0: s - half, s1: s + half, rows }));

function windows(f, columns, w, rows, z) {
  for (const { s0, s1 } of holes(columns, w / 2, rows)) for (const [y0, y1] of rows) {
    reveal(f, DARK, s0, s1, y0, y1, z, z - DEEP);
    rect(f, GLASS, s0, s1, y0, y1, z - DEEP);
  }
}

// Above the band: each column of windows stands in a shallow panel of its own
function upperBrick(f, s0, s1, columns, w = WINDOW) {
  const half = w / 2 + PANEL.side, { y0, y1, deep } = PANEL;
  pierced(f, BRICK, s0, s1, BAND.y1, EAVE.y, 0, holes(columns, half, [[y0, y1]]));
  for (const s of columns) {
    reveal(f, BRICK, s - half, s + half, y0, y1, 0, -deep);
    pierced(f, BRICK, s - half, s + half, y0, y1, -deep, holes([s], w / 2, UPPER));
  }
  windows(f, columns, w, UPPER, -deep);
}

function lowerBrick(f, s0, s1, columns, more = []) {
  pierced(f, BRICK, s0, s1, START, BAND.y0, 0, [...holes(columns, WINDOW / 2, LOWER), ...more]);
  windows(f, columns, WINDOW, LOWER, 0);
}

function brickWall(b, from, to, columns) {
  const f = frame(b, from, to), length = lengthOf(from, to);
  lowerBrick(f, 0, length, columns);
  upperBrick(f, 0, length, columns);
}

// ---------- the west face: brick, and the glass bay over the loading door ----------
function westFace(b) {
  const f = frame(b, [0, -WEST_LENGTH], [0, 0]), columns = WEST_COLUMNS.map((z) => z + WEST_LENGTH);
  lowerBrick(f, 0, WEST_LENGTH, columns, [{ s0: DOOR.s0, s1: DOOR.s1, rows: [[START, DOOR.top]] }]);
  upperBrick(f, BAY.s1, WEST_LENGTH, columns);

  rect(f, GLASS, 0, BAY.s1, BAND.y1, EAVE.y);
  bar(f, DARK, 0, 0.12, BAND.y1, EAVE.y, 0.12);
  bar(f, DARK, BAY.s1 - BAY.jamb, BAY.s1, BAND.y1, EAVE.y, 0.12);
  for (const s of BAY.posts) bar(f, DARK, s - 0.05, s + 0.05, BAND.y1, EAVE.y, 0.1);
  for (const [y0, y1] of FLOOR_LINES) bar(f, DARK, 0.12, BAY.s1 - BAY.jamb, y0 + 0.04, y1 - 0.04, 0.08);
  const sides = [0.12, ...BAY.posts, BAY.s1 - BAY.jamb];
  for (const [floor] of FLOOR_LINES.slice(0, 4)) {
    BAY_BARS.forEach((ys, i) => { for (const y of ys) rect(f, DARK, sides[i], sides[i + 1], floor + y - 0.03, floor + y + 0.03, 0.03); });
  }

  // The roll-up door, shut: two pale panes a row
  const { s0, s1, top, deep, rows } = DOOR;
  reveal(f, DARK, s0, s1, START, top, 0, -deep);
  rect(f, WHITE, s0, s1, START, top, -deep);
  const z = 0.03 - deep, middle = (s0 + s1) / 2;
  for (const s of [s0 + 0.05, middle, s1 - 0.05]) rect(f, DARK, s - 0.05, s + 0.05, START, top, z);
  for (let i = 0; i <= rows; i++) {
    const y = 0.05 + ((top - 0.15) * i) / rows;
    rect(f, DARK, s0, s1, y - 0.05, y + 0.05, z + 0.01);
  }
  rect(f, DARK, s0, s1, top - 0.1, top, z + 0.02);
}

// ---------- glass ----------
// The glass wall over the band: panes, bronze fins, a thin bar beside each fin
function glassWall(b) {
  for (let i = 1; i < GLASS_LINE.length; i++) {
    const from = GLASS_LINE[i - 1], to = GLASS_LINE[i], f = frame(b, from, to), length = lengthOf(from, to);
    rect(f, GLASS, 0, length, BAND.y1, EAVE.y);
    const n = Math.max(1, Math.round(length / 1.5)), step = length / n;
    for (let k = 0; k < n; k++) {
      if (k) bar(f, BRONZE, step * k - 0.04, step * k + 0.04, BAND.y1, EAVE.y, 0.25);
      const s = step * (k + 0.3);
      rect(f, DARK, s - 0.025, s + 0.025, BAND.y1, EAVE.y, 0.03);
    }
  }
  for (const [y0, y1] of FLOOR_LINES) strip(b, BRONZE, GLASS_LINE, y0, y1, 0.18);
  // A square post on each outer corner
  for (const [x, z, dx, dz] of GLASS_CORNERS) {
    const span = (at, way) => [at - 0.1 * way, at + 0.22 * way].sort((p, q) => p - q);
    b.box(BRONZE, ...span(x, dx), BAND.y1, EAVE.y, ...span(z, dz), { skip: 'top', bottom: true });
  }
}

// Ground-floor glass up to the band
function storefront(b, from, to) {
  const f = frame(b, from, to), length = lengthOf(from, to), n = Math.max(1, Math.round(length / 1.6));
  rect(f, GLASS, 0, length, START, BAND.y0);
  for (let k = 0; k <= n; k++) {
    const s = Math.min(length - 0.04, Math.max(0.04, (length * k) / n));
    bar(f, BRONZE, s - 0.04, s + 0.04, START, BAND.y0, 0.05);
  }
  for (const [y0, y1] of [[START, 0.12], [2.9, 2.98], [BAND.y0 - 0.1, BAND.y0]]) bar(f, BRONZE, 0, length, y0, y1, 0.04);
}

// ---------- pale stone: the sign wall and the east end's ground floor ----------
function stoneWall(b, from, to) {
  const f = frame(b, from, to), length = lengthOf(from, to);
  rect(f, STONE, 0, length, START, BAND.y0);
  for (const y of JOINTS) rect(f, 'darkStone', 0, length, y - 0.015, y + 0.015, 0.015);
  return f;
}

function porch(b) {
  const { x0, x1, z0, z1 } = PORCH;
  storefront(b, [x0, z1], [x0, z0]);
  const f = stoneWall(b, [x0, z0], OUTLINE[9]);
  // Lettering is squeezed unless a sign is 16 times as long as it is high; the capitals fill half its height
  const lines = [['DR. ALLEN AND CHARLOTTE GINSBURG', 3.34], ['HUMAN-CENTERED COMPUTATION HALL', 3.12]];
  for (const [text, y] of lines) f.sign(text, [2.3, 0.02], [6.3, 0.02], y, y + 0.25, '#0E0C0B', false, 'sans');
  b.flat(WHITE, PORCH_PLAN, BAND.y0, -1);
  b.flat('paving', PORCH_PLAN, 0.03);
  b.sign('1031', [x1 - 0.95, z1 + BAND.out], [x1 - 0.15, z1 + BAND.out], BAND.y0, BAND.y1, '#0E0C0B', true, 'sans');
}

// ---------- walking ----------
function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Ginsburg Hall, ${name}`, from, to, 0, kind);
  return [
    go('porch from the street', [57.2, -1.3], [57.2, -7.6]),
    go('porch to the east', [56.2, -5.5], [60.6, -5.5]),
    go('street-side notch', [38.65, -1.3], [38.65, -4.1]),
    go('northeast notch', [38.7, -27.4], [38.7, -25.5]),
    go('sign wall', [57.2, -7.4], [57.2, -9.6], 'blocked'),
    go('porch storefront', [56.4, -5.5], [54.2, -5.5], 'blocked'),
    go('loading door', [-1.2, -23.75], [1.2, -23.75], 'blocked'),
  ];
}

export function buildGinsburg({ layers, index }) {
  const b = new Builder(layers, PLACE, index), P = OUTLINE;

  brickWall(b, P[0], P[1], STREET_COLUMNS);
  brickWall(b, P[1], P[2], []); // the brick's side, where the glass stands back
  for (const i of [2, 3, 4, 5]) storefront(b, P[i], P[i + 1]);
  storefront(b, P[6], [PORCH.x0, PORCH.z1]);
  glassWall(b);
  porch(b);
  stoneWall(b, P[9], P[10]);
  const east = lengthOf(P[9], P[10]);
  upperBrick(frame(b, P[9], P[10]), 0, east, rhythm(east), NARROW);
  // The northeast side and its notch
  for (const i of [10, 11, 12, 13, 14]) brickWall(b, P[i], P[(i + 1) % P.length], i === 11 || i === 13 ? [] : rhythm(lengthOf(P[i], P[(i + 1) % P.length])));
  westFace(b);

  strip(b, WHITE, P, BAND.y0, BAND.y1, BAND.out, true);
  strip(b, BRONZE, P, EAVE.y, TOP, EAVE.out, true);
  b.flat('gravel', P, TOP);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const ground = scene(GROUND_PLAN), covered = { height: BAND.y0, ring: scene(PORCH_PLAN) };
  return {
    height: TOP,
    collision: [
      ringSolid(b, GROUND_PLAN, -Infinity, TOP),
      ringSolid(b, PORCH_PLAN, BAND.y0, TOP), // the glass corner, overhead only
    ],
    // First the solid ground plan, so no surveyed tree stands inside; then the real roof; then the porch's soffit
    roofs: [{ height: 0.1, ring: ground }, { height: TOP, ring: scene(outward(P, EAVE.out, true)) }, covered],
    ceilings: [covered],
    paved: [scene(PORCH_PLAN)], // no grass or trees in the porch
    passages: passages(b),
    minimap: [scene(P)],
  };
}
