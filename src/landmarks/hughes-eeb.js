// Hughes Aircraft Electrical Engineering Center (USC code EEB): a five-storey
// brick block with quarter-round corners and long bands of windows, a round-
// cornered bay on either end, two blank brick towers joined to the ends by open
// landings, and two smaller towers either side of the north entrance. Built from
// USC's footprint and entrance points, LiDAR roof heights, seven street
// photographs and an aerial photograph (see LANDMARKS.md).
// Measured: the plan and its corners (radius 1.07 m), the main roof (22.1 m),
// the side towers (25.2 m), the roof core (25.8 m), the doors' places.
// Read from photographs: the parapet (23.0 m), the window bands with their
// deeper end lights, the bay windows, the landings' bands and rails, the
// lettering; from the aerial, the boxes on the roof.
// Guesses:
//   * the east end mirrors the west: bay windows, landings, rails;
//   * the landings' width and thickness, and the doors on them; the main west
//     wall's ground door stands under its landing;
//   * the north side's east window bands, the upper bands' ends on its west half;
//   * the entrance's doors, sidelights and upper windows, and its 1.1 m recess
//     carried up all floors; the small towers as tall as the big ones (LiDAR: 22.1 m);
//   * brick walls on the roof core, the towers' sunken tops and rims, the
//     parapets' thickness, the roof boxes' plain shapes and the two at 24.0 m;
//   * every door's size and look, and all colors (by eye).
// Adjusted so that the building closes: the small towers' corners against the
// entrance are square, and the east one's back is 5 cm further south.
// Everything stands at y = 0 and all doors are shut. Left out: the ramp, steps
// and rails at the west door, the pool and bamboo, the striped pillars.
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'hughesBrick', FLAT = 'gravel', GLASS = 'glassLight', BAR = 'darkFrame', PALE = 'castStone', RAIL = 'offWhite';

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const ROOF = 22.1, TOP = 23.0; // the gravel, and the parapet's top
const TOWER_TOP = 25.2, TOWER_FLOOR = 24.6, CORE_TOP = 25.8;
const RIM = 0.3; // thickness of the parapets and the towers' rims
const FLOORS = [1.0, 5.2, 9.4, 13.6, 17.8];
const SILL = 0.7, WINDOW = 1.95, DROP = 0.6; // above each floor; the bands' height; how much deeper the end lights go

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const R = 1.07, TOWER_R = 1.06, ARC = 8; // round corners, and the flat pieces in each
const BLOCK = { x0: -295.15, x1: -276.12, z0: -353.03, z1: -312.04 };
const RECESS = { x: -277.42, z0: -336.34, z1: -328.78 }; // in the block's north side, filled by the entrance link
const WEST_BAY = { x0: -291.49, x1: -284.99, z: -355.56 };
const EAST_BAY = { x0: -291.18, x1: -284.8, z: -309.51 };
const WEST_TOWER = { x0: -282.89, x1: -277.72, z0: -360.6, z1: -355.12 };
const EAST_TOWER = { x0: -282.66, x1: -277.49, z0: -309.98, z1: -304.51 };
const BACK = -274.82; // the small towers' backs, and the front of the link's wider part
const NW_TOWER = { x0: BACK, x1: -271.17, z0: -339.11, z1: -335.92 };
const NE_TOWER = { x0: BACK, x1: -271.13, z0: -329.23, z1: -326.03 };
const LINK_BACK = { x0: RECESS.x, x1: BACK, z0: RECESS.z0, z1: RECESS.z1 };
const LINK_FRONT = { x0: BACK, x1: -272.3, z0: NW_TOWER.z1, z1: NE_TOWER.z0 };
const CORE = { x0: -290.8, x1: RECESS.x, z0: -337.7, z1: -327.0 };
const LANDINGS = [ // between a tower and the block
  { x0: -281.5, x1: -278.8, z0: WEST_TOWER.z1, z1: BLOCK.z0 },
  { x0: -281.5, x1: -278.8, z0: BLOCK.z1, z1: EAST_TOWER.z0 },
];
const BOXES = [ // equipment on the roof
  { x0: -290.6, x1: -281.4, z0: -346.3, z1: -343.4, top: 25.4 },
  { x0: -291.5, x1: -283.0, z0: -350.8, z1: -347.8, top: 25.4 },
  { x0: -290.5, x1: -280.0, z0: -341.6, z1: -338.6, top: 24.0 },
  { x0: -290.6, x1: -284.3, z0: -325.6, z1: -323.6, top: 24.0 },
  { x0: -291.6, x1: -280.5, z0: -320.6, z1: -314.0, top: 26.0 },
];

// ---------- openings ----------
// holes and bars: [lo, hi, bottom, top], with lo and hi measured on the plan
// along the wall. Holes that touch make one opening.
const HALF_BAR = 0.025, EDGE = 0.05; // half a mullion; the frame round each opening
const BAR_PROUD = 0.03; // how far the bars stand before the glass

// A band of `lights` panes. drop: how much deeper the two lights at each end are.
function band(lo, hi, sill, lights, { height = WINDOW, drop = 0 } = {}) {
  const w = (hi - lo) / lights, head = sill + height, foot = sill - drop;
  const ends = drop ? [[lo, lo + 2 * w], [hi - 2 * w, hi]] : [];
  return {
    fill: GLASS, depth: 0.08,
    holes: [[lo, hi, sill, head], ...ends.map((e) => [...e, foot, sill])],
    bars: [
      ...Array.from({ length: lights - 1 }, (_, i) => {
        const c = lo + w * (i + 1), deep = i === 0 || i === lights - 2;
        return [c - HALF_BAR, c + HALF_BAR, deep ? foot : sill, head];
      }),
      ...ends.map((e) => [...e, sill - HALF_BAR, sill + HALF_BAR]),
    ],
  };
}
const door = (mid, floor = START) => ({
  fill: 'door', depth: 0.1, bars: [], holes: [[mid - 0.475, mid + 0.475, floor, Math.max(floor, 0) + 2.1]],
});

const UPPER = FLOORS.slice(1);
const SOUTH_BANDS = FLOORS.map((y) => band(-351.75, -314.3, y + SILL, 33, { drop: DROP }));
const NORTH_WEST_BANDS = FLOORS.map((y, i) => (i ? band(-351.0, -339.0, y + SILL, 11) : band(-348.2, -339.0, y + SILL, 8)));
const NORTH_EAST_BANDS = FLOORS.map((y) => band(-326.0, -314.2, y + SILL, 10));
const BAY_WINDOWS = FLOORS.map((y) => band(-289.7, -286.1, y + SILL - DROP, 4, { height: WINDOW + DROP }));
const LANDING_DOOR = -280.15;
const landingDoors = UPPER.map((y) => door(LANDING_DOOR, y));

// The main doors, 0.8 m each, between two sidelights
const DOORS = [-333.15, -332.3], DOOR_HEAD = 2.3, SIDES = [-334.6, -330.85], POSTS = [-333.575, -332.725, -331.875];
const ENTRANCE = {
  fill: GLASS, depth: 0.1,
  holes: [[...SIDES, START, DOOR_HEAD]],
  bars: [
    ...POSTS.map((c) => [c - HALF_BAR, c + HALF_BAR, START, DOOR_HEAD]),
    ...[[START, 0.12], [1.0, 1.06]].map((ys) => [POSTS[0], POSTS[2], ...ys]), // the doors' feet and push bars
  ],
};
const ENTRANCE_MID = (LINK_FRONT.z0 + LINK_FRONT.z1) / 2;
const LINK_WINDOWS = UPPER.map((y) => band(ENTRANCE_MID - 2.5, ENTRANCE_MID + 2.5, y + SILL, 4));

// ---------- outlines ----------
// Corners [x, z, radius, openings of the wall that follows], walked with the
// outside on the right hand. Gives the points, and each piece's openings.
function outline(corners, closed = true) {
  const points = [], pieces = [], n = corners.length;
  const toward = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  corners.forEach((p, i) => {
    const [x, z, r = 0, openings = []] = p;
    if (!r) { points.push([x, z]); pieces.push(openings); return; }
    const d0 = toward(corners[(i + n - 1) % n], p), d1 = toward(p, corners[(i + 1) % n]);
    const cx = x + (d1[0] - d0[0]) * r, cz = z + (d1[1] - d0[1]) * r;
    for (let k = 0; k <= ARC; k++) {
      const a = (k / ARC) * (Math.PI / 2), c = Math.cos(a) * r, s = Math.sin(a) * r;
      points.push([cx - d1[0] * c + d0[0] * s, cz - d1[1] * c + d0[1] * s]);
      pieces.push(k === ARC ? openings : []);
    }
  });
  return { points, pieces, closed };
}

// The same outline moved in by `d`
function inset({ points, pieces, closed }, d) {
  const n = points.length;
  const out = (i) => { // of the piece after point i
    const p = points[i], q = points[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
  };
  return {
    closed, pieces: pieces.map(() => []),
    points: points.map(([x, z], i) => {
      const a = out(closed || i ? (i + n - 1) % n : 0), b = out(closed || i < n - 1 ? i : n - 2);
      const k = d / (1 + a[0] * b[0] + a[1] * b[1]);
      return [x - (a[0] + b[0]) * k, z - (a[1] + b[1]) * k];
    }),
  };
}

// The block with both bays, from the recess's west side round to its east side
const BLOCK_LINE = outline([
  [RECESS.x, RECESS.z0],
  [BLOCK.x1, RECESS.z0, R, NORTH_WEST_BANDS],
  [BLOCK.x1, BLOCK.z0, R, [door(-280.3), ...landingDoors]],
  [WEST_BAY.x1, BLOCK.z0, 0, [door(-353.75)]],
  [WEST_BAY.x1, WEST_BAY.z, R, BAY_WINDOWS],
  [WEST_BAY.x0, WEST_BAY.z, R],
  [WEST_BAY.x0, BLOCK.z0],
  [BLOCK.x0, BLOCK.z0, R, SOUTH_BANDS],
  [BLOCK.x0, BLOCK.z1, R],
  [EAST_BAY.x0, BLOCK.z1],
  [EAST_BAY.x0, EAST_BAY.z, R, BAY_WINDOWS],
  [EAST_BAY.x1, EAST_BAY.z, R, [door(-311.3)]],
  [EAST_BAY.x1, BLOCK.z1, 0, [door(-279.58), ...landingDoors]],
  [BLOCK.x1, BLOCK.z1, R, NORTH_EAST_BANDS],
  [BLOCK.x1, RECESS.z1, R],
  [RECESS.x, RECESS.z1],
], false);

// A tower. Its brick begins and ends at the first corner, which is kept on the
// side toward the block. radii: of the corners in the order below.
const towerLine = ({ x0, x1, z0, z1 }, openings, first = 0, radii = [TOWER_R, TOWER_R, TOWER_R, TOWER_R]) => {
  const corners = [[x1, z1], [x1, z0], [x0, z0], [x0, z1]].map((p, i) => [...p, radii[i], openings[i] ?? []]);
  return outline([...corners.slice(first), ...corners.slice(0, first)]);
};
const SIDE_TOWERS = [
  towerLine(WEST_TOWER, [[], [], [], [door(-280.68)]]), // in its east face
  towerLine(EAST_TOWER, [[], [door(-279.96)]], 2), // in its west face
];
// The small towers' solid plans, square where they meet the entrance link, and
// the part of their walls that can be seen
const SMALL_TOWERS = [
  towerLine(NW_TOWER, [], 0, [TOWER_R, TOWER_R, TOWER_R, 0]),
  towerLine(NE_TOWER, [], 0, [TOWER_R, TOWER_R, 0, TOWER_R]),
];
const SMALL_TOWER_WALLS = [
  outline([
    [LINK_FRONT.x1, NW_TOWER.z1], [NW_TOWER.x1, NW_TOWER.z1, TOWER_R], [NW_TOWER.x1, NW_TOWER.z0, TOWER_R],
    [NW_TOWER.x0, NW_TOWER.z0, TOWER_R], [NW_TOWER.x0, RECESS.z0],
  ], false),
  outline([
    [NE_TOWER.x0, RECESS.z1], [NE_TOWER.x0, NE_TOWER.z1, TOWER_R], [NE_TOWER.x1, NE_TOWER.z1, TOWER_R],
    [NE_TOWER.x1, NE_TOWER.z0, TOWER_R], [LINK_FRONT.x1, NE_TOWER.z0],
  ], false),
];

// ---------- drawing ----------
const BRICK_LENGTH = 0.44; // of the facade shader's brickwork (facades.js)
const steps = (values) => [...values].sort((p, q) => p - q).filter((v, i, all) => !i || v - all[i - 1] > 1e-6);

// One straight piece of wall from p to q ([x, z]), with its openings cut out on
// a grid of cells. u: where the brick pattern starts; scale: its stretch;
// side -1 looks to the left hand instead (the backs of parapets).
function piece(b, p, q, y0, y1, openings, u, scale, side) {
  const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const d = [(q[0] - p[0]) / length, (q[1] - p[1]) / length], out = [-d[1] * side, 0, d[0] * side];
  const at = (s, y, t = 0) => [p[0] + d[0] * s - out[0] * t, y, p[1] + d[1] * s - out[2] * t, u + s * scale, y];
  const rect = (layer, s0, s1, ya, yb, t = 0) => b.quad(layer, at(s0, ya, t), at(s1, ya, t), at(s1, yb, t), at(s0, yb, t), out);
  const axis = Math.abs(d[0]) > Math.abs(d[1]) ? 0 : 1;
  const along = ([lo, hi, ya, yb]) => [...[(lo - p[axis]) * d[axis], (hi - p[axis]) * d[axis]].sort((m, n) => m - n), ya, yb];

  const holes = openings.flatMap((o) => o.holes.map((h) => ({ o, r: along(h) })));
  const ss = steps([0, length, ...holes.flatMap(({ r }) => [r[0], r[1]])]), ys = steps([y0, y1, ...holes.flatMap(({ r }) => [r[2], r[3]])]);
  const grid = ss.slice(1).map((s1, i) => ys.slice(1).map((top, j) => {
    const s = (ss[i] + s1) / 2, y = (ys[j] + top) / 2;
    return holes.find(({ r }) => s > r[0] && s < r[1] && y > r[2] && y < r[3])?.o ?? null;
  }));
  grid.forEach((column, i) => column.forEach((o, j) => {
    const s0 = ss[i], s1 = ss[i + 1], ya = ys[j], yb = ys[j + 1];
    if (!o) { rect(BRICK, s0, s1, ya, yb); return; }
    rect(o.fill, s0, s1, ya, yb, o.depth);
    // Where the next cell is brick: the side of the recess, and the frame's edge
    const front = o.depth - BAR_PROUD;
    for (const [n, s, inner] of [[-1, s0, s0 + EDGE], [1, s1, s1 - EDGE]]) {
      if (grid[i + n]?.[j] !== null) continue;
      b.quad(BAR, at(s, ya), at(s, yb), at(s, yb, o.depth), at(s, ya, o.depth), [-n * d[0], 0, -n * d[1]]);
      rect(BAR, Math.min(s, inner), Math.max(s, inner), ya, yb, front);
    }
    for (const [n, y, inner] of [[-1, ya, ya + EDGE], [1, yb, yb - EDGE]]) {
      if (column[j + n] !== null) continue;
      b.quad(BAR, at(s0, y), at(s1, y), at(s1, y, o.depth), at(s0, y, o.depth), [0, -n, 0]);
      rect(BAR, s0, s1, Math.min(y, inner), Math.max(y, inner), front);
    }
  }));
  for (const o of openings) for (const bar of o.bars) rect(BAR, ...along(bar), o.depth - BAR_PROUD);
  return length * scale;
}

// Brick all along an outline. The courses run on from flat wall into curve and
// back; round a closed outline they are stretched a little to meet end to end.
function walls(b, { points, pieces, closed }, y0, y1, side = 1) {
  const n = points.length, count = closed ? n : n - 1;
  let scale = 1, u = 0;
  if (closed) {
    const around = points.reduce((sum, p, i) => sum + Math.hypot(points[(i + 1) % n][0] - p[0], points[(i + 1) % n][1] - p[1]), 0);
    scale = (Math.round(around / BRICK_LENGTH) * BRICK_LENGTH) / around;
  }
  for (let i = 0; i < count; i++) u += piece(b, points[i], points[(i + 1) % n], y0, y1, pieces[i], u, scale, side);
}

// The top and the back of a parapet standing round a sunken roof
function parapet(b, line, floor, top) {
  const inner = inset(line, RIM), n = line.points.length;
  const p = ([x, z]) => [x, top, z];
  for (let i = 0; i < (line.closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    b.quad(BRICK, p(line.points[i]), p(line.points[j]), p(inner.points[j]), p(inner.points[i]), [0, 1, 0]);
  }
  walls(b, inner, floor, top, -1);
  b.flat(FLAT, inner.points, floor);
}

function block(b) {
  walls(b, BLOCK_LINE, START, TOP);
  parapet(b, BLOCK_LINE, ROOF, TOP);
  b.box(BRICK, CORE.x0, CORE.x1, ROOF, CORE_TOP, CORE.z0, CORE.z1, { topLayer: FLAT });
  for (const r of BOXES) b.box('steel', r.x0, r.x1, ROOF, r.top, r.z0, r.z1);
  // Capitals fill half of a sign's height, so these come out about 0.25 m tall (4.55 to 4.8)
  b.sign('HUGHES AIRCRAFT ELECTRICAL ENGINEERING CENTER', [BLOCK.x0, -337.65], [BLOCK.x0, -328.65], 4.425, 4.925, '#3B3027', false, 'sans');
}

function towers(b) {
  for (const line of [...SIDE_TOWERS, ...SMALL_TOWER_WALLS]) walls(b, line, START, TOWER_TOP);
  for (const line of [...SIDE_TOWERS, ...SMALL_TOWERS]) parapet(b, line, TOWER_FLOOR, TOWER_TOP);
}

function entrance(b) {
  const { x0, x1, z0, z1 } = LINK_BACK, f = LINK_FRONT;
  const straight = (from, to, openings = []) => walls(b, { points: [from, to], pieces: [openings, []], closed: false }, START, TOWER_TOP);
  straight([f.x1, f.z1], [f.x1, f.z0], [ENTRANCE, ...LINK_WINDOWS]);
  straight([x1, z0], [x0, z0]); // the ends of the niches behind the small towers
  straight([x0, z1], [x1, z1]);
  for (const r of [LINK_BACK, LINK_FRONT]) b.flat(FLAT, plan(r), TOWER_TOP);
}

// Brick bands on both sides of a landing, from 0.9 m below its floor to 0.5 m above
const BELOW = 0.9, ABOVE = 0.5, BAND_THICK = 0.2;
const RAILS = 4, RAIL_TOP = 1.6, RAIL_SIZE = 0.05; // the top rail's height above the floor
const LANDING_ROOF = 21.1; // underside of the brick that closes the top
const SOFFIT = UPPER[0] - BELOW;

function landing(b, { x0, x1, z0, z1 }) {
  const ground = rectangle(x0, x1, z0, z1);
  for (const floor of UPPER) {
    b.flat(PALE, ground, floor - BELOW, -1);
    b.flat(PALE, rectangle(x0 + BAND_THICK, x1 - BAND_THICK, z0, z1), floor);
    for (const x of [x0, x1 - BAND_THICK]) {
      b.box(BRICK, x, x + BAND_THICK, floor - BELOW, floor + ABOVE, z0, z1, { skip: 'front back' });
      const mid = x + BAND_THICK / 2, half = RAIL_SIZE / 2;
      for (let i = 1; i <= RAILS; i++) {
        const y = floor + ABOVE + ((RAIL_TOP - ABOVE) * i) / RAILS;
        b.box(RAIL, mid - half, mid + half, y - RAIL_SIZE, y, z0, z1, { skip: 'front back', bottom: true });
      }
      for (const z of [z0 + 0.1, (z0 + z1) / 2, z1 - 0.1]) {
        b.box(RAIL, mid - 0.015, mid + 0.015, floor + ABOVE, floor + RAIL_TOP - RAIL_SIZE, z - 0.02, z + 0.02, { skip: 'top' });
      }
    }
  }
  b.flat(PALE, ground, LANDING_ROOF, -1);
  b.box(BRICK, x0, x1, LANDING_ROOF, TOP, z0, z1, { skip: 'front back', topLayer: FLAT });
}

// ---------- walking ----------
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);

function collision(b) {
  const box = ({ x0, x1, z0, z1 }, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  return [
    ringSolid(b, BLOCK_LINE.points, -Infinity, TOP),
    ...[...SIDE_TOWERS, ...SMALL_TOWERS].map(({ points }) => ringSolid(b, points, -Infinity, TOWER_TOP)),
    ...[LINK_BACK, LINK_FRONT].map((r) => box(r, -Infinity, TOWER_TOP)),
    box(CORE, ROOF, CORE_TOP),
    ...BOXES.map((r) => box(r, ROOF, r.top)),
    // The landings are overhead only: each brick band, and the closed top
    ...LANDINGS.flatMap((r) => [...UPPER.map((floor) => box(r, floor - BELOW, floor + ABOVE)), box(r, LANDING_ROOF, TOP)]),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Hughes Electrical Engineering, ${name}`, from, to, 0, kind);
  const under = LANDINGS.map((r) => (r.z0 + r.z1) / 2), niche = (BLOCK.x1 + BACK) / 2;
  const westGap = (WEST_BAY.x1 + WEST_TOWER.x0) / 2, eastGap = (EAST_BAY.x1 + EAST_TOWER.x0) / 2;
  const main = (DOORS[0] + DOORS[1]) / 2;
  return [
    go('under the west landings', [-283.5, under[0]], [-276.5, under[0]]),
    go('under the east landings', [-283.5, under[1]], [-276.5, under[1]]),
    go('between the west bay and its tower', [westGap, -357.2], [westGap, under[0]]),
    go('between the east bay and its tower', [eastGap, -307.9], [eastGap, under[1]]),
    go('niche behind the northwest tower', [niche, -340.6], [niche, -337.9]),
    go('niche behind the northeast tower', [niche, -324.6], [niche, -327.3]),
    go('north entrance recess', [-269.8, main], [-271.8, main]),
    go('main doors', [-271.2, main], [-273.6, main], 'blocked'),
    go('south wall', [-296.3, -333.0], [-293.9, -333.0], 'blocked'),
    go('west tower door', [-280.68, under[0]], [-280.68, -356.6], 'blocked'),
  ];
}

export function buildHughesEeb({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  block(b);
  towers(b);
  entrance(b);
  for (const r of LANDINGS) landing(b, r);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const main = scene(BLOCK_LINE.points), overhead = LANDINGS.map((r) => scene(plan(r)));
  const tall = [...[...SIDE_TOWERS, ...SMALL_TOWERS].map(({ points }) => scene(points)), ...[LINK_BACK, LINK_FRONT].map((r) => scene(plan(r)))];
  const covered = overhead.map((ring) => ({ height: SOFFIT, ring }));
  return {
    height: Math.max(CORE_TOP, ...BOXES.map((r) => r.top)),
    collision: collision(b),
    // First the solid ground plan, so no surveyed tree stands inside; then the real roofs; then the soffits
    roofs: [
      ...[main, ...tall].map((ring) => ({ height: 0.1, ring })),
      { height: TOP, ring: main },
      ...tall.map((ring) => ({ height: TOWER_TOP, ring })),
      { height: CORE_TOP, ring: scene(plan(CORE)) },
      ...BOXES.map((r) => ({ height: r.top, ring: scene(plan(r)) })),
      ...overhead.map((ring) => ({ height: TOP, ring })),
      ...covered,
    ],
    ceilings: covered,
    passages: passages(b),
    minimap: [main, ...tall, ...overhead],
  };
}
