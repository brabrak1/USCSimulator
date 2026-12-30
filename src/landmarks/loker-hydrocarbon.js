// Donald P. and Katherine B. Loker Hydrocarbon Institute (USC code LHI): a
// two-story brick laboratory with two pale windowless stair towers on the west,
// a taller brick tower over a striped stone portico, and a tile-roofed wing with
// a curved corner balcony. Stauffer Lecture Hall (usc/SLH, stauffer-lecture.js)
// stands in its northeast corner. What the numbers rest on:
//   * measured: the plan (USC's footprint turned onto the campus grid), the
//     entrance points, and the roofs' heights (LiDAR);
//   * read off photographs (reference/building-photos/usc-LHI, usc-SLH), to
//     about 0.2 to 0.5 m: every window, band, stripe and bay, the portico, the
//     balcony, the steps and the dock;
//   * by eye: the brick's color and the 0.4 m spacing of its dark header courses.
// Guesses:
//   * unseen: the lab's north wall, the low northeast block, the back block, the
//     tower's north and east faces, the wing's north side, the lab's third
//     south bay with the three slots under it;
//   * the portico's depth and doors, the doors in the main entrance and the east
//     doorway, all plain doors' sizes;
//   * the main entrance's step count and landing, the dock's depth and stair;
//   * the wording and size of the name on the west wall;
//   * the west planters' depth, every hedge's height, the rooftop screen, and
//     gravel on the flat roofs;
//   * the balcony's profile, its north post (mirrored), the porch's flat back wall.
// Adjusted: the wing's top floor stands back 0.4 m on the north too, so its eave
// covers it; the low block ends at z -131.6 all along, or the slot beside
// Stauffer would narrow to a trap; its door is 1.1 m wide to fit its wall; the
// wing's planter runs from the tower to the wing's own corner.
// Left out: the inscription over the portico (unreadable; its sunken panel is
// here), the equipment boxes, USC entrance 2230 beside the dock. The ground is
// flat, though the street lies a little lower. All doors are shut.
import { Builder, rectangle, spread } from './kit.js';
import { boxSolid, ringSolid, railSolids, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'lokerBrick', HEADER = 'darkBrick', STONE = 'castStone', PALE = 'offWhite';
const GLASS = 'glassLight', DARK = 'darkFrame', FLAT = 'gravel', RAIL = 'steel';
const GROUND = -0.02; // walls and ground-floor doors start 2 cm down

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Every line
// runs with the outside on its right: facing west x falls, facing east it
// rises, facing south z rises, facing north it falls.
const LAB = [
  [-171.4, -138.48], [-171.4, -154.26], [-168.65, -154.26], [-168.65, -167.45], [-176.79, -167.45], [-176.79, -164.65],
  [-195.6, -164.65], [-195.6, -164.9], [-201.9, -164.9], [-201.9, -138.48],
];
const LAB_PARAPETS = [ // broken where the pale towers rise through the roof
  [[-178.2, -138.48], ...LAB.slice(0, 6), [-182.92, -164.65]],
  [[-185.76, -164.65], [-189.4, -164.65]],
  LAB.slice(7),
];
const STAIR = { x0: -195.6, x1: -189.4, z0: -167.3, z1: -158.0, south: -164.9, north: -164.65 }; // south, north: the lab wall's line at either side
const FIN = { x0: -185.76, x1: -182.92, z0: -168.83, z1: -162.6, south: -164.65, north: -164.65 };
const JOIN = -193.8; // Stauffer's south wall and, east of z -130.36, the tower's and the wing's north side
const TOWER = [
  [-183.8, -138.48], [-207.37, -138.48], [-207.37, -128.93], [JOIN, -128.93],
  [JOIN, -130.36], [-187.36, -130.36], [-187.36, -131.6], [-183.8, -131.6],
];
const BACK = { x0: -183.8, x1: -178.2, z0: -138.48, z1: -131.6, top: 12.6 };
const LOW = [[-170.7, -131.6], [-170.7, -137.04], [-171.4, -137.04], [-171.4, -138.48], [-178.2, -138.48], [-178.2, -131.6]], LOW_TOP = 4.2;
const WING = { south: -205.85, north: -186.2, west: -128.93, east: -109.47 };
const ALCOVE = [[-186.2, -109.47], [-186.2, -112.75], [-192.13, -112.75], [-192.13, -114.82], [JOIN, -114.82]]; // the wing's north side beyond Stauffer
const PORTICO = { x0: -207.37, x1: -202.4, z0: -138.48, z1: -130.4, pierX: -205.57, pierZ: -135.4, top: 3.3 };
const PORTICO_PLAN = [[-207.37, -135.4], [-207.37, -130.4], [-202.4, -130.4], [-202.4, -138.48], [-205.57, -138.48], [-205.57, -135.4]];
const DOORWAY = { x0: -194.3, x1: -192.47, back: -112.3, top: 2.8, outer: [-195.1, -191.55], proud: 0.1 };

// ---------- heights ----------
const BAND = [3.55, 4.25], COPING = [8.3, 9.2]; // shared with Stauffer Lecture Hall
const TOP = COPING[1], LAB_DECK = 8.8, WING_DECK = 8.7, TOWER_DECK = 16.4, TOWER_TOP = 16.9, PALE_TOP = 12.3;
const OVER_LAB = 8.7; // walls above the lab's roof start here, just under it
const OVER_SLH = 8.1; // and those above Stauffer's (its deck is at 8.2)
const PARAPET = 0.35; // thickness
const COURSE = { every: 0.4, h: 0.05, out: 0.013 }; // dark header courses; shared with Stauffer
const STRIPES = { layer: HEADER, ys: [0.77, 1.45, 2.13, 2.81], h: 0.07 }; // on striped stone; shared too

// Bands flush with the walls: [bottom, top, layer]
const PLAIN = [[...BAND, STONE], [...COPING, STONE]];
const WING_BANDS = [[-1, 0.5, STONE], ...PLAIN];
const DOCK_BANDS = [[-1, BAND[1], PALE], [...COPING, STONE]];
const TOWER_BANDS = [[-1, BAND[1], STONE], [13.2, 14.0, STONE], [15.8, 15.9, STONE], [16.1, 16.2, STONE], [16.65, 18, STONE]];

// ---------- openings (on: their middle, a campus-grid coordinate; sizes include the frame) ----------
const opening = (on, w, y0, y1, more) => ({ on, w, y: y0, h: y1 - y0, depth: 0.2, fill: GLASS, frame: 0.13, ...more });
const slot = (on) => opening(on, 0.75, 1.0, 2.95);
const door = (on, w, y0, y1, more) => opening(on, w, y0, y1, { depth: 0.1, fill: DARK, frame: 0, door: true, ...more });
const TRANSOM = { rails: [0.25] };

const WING_BAYS = [-111.2, -114.4, -117.6, -120.8, -124.0, -127.2];
const WING_SOUTH = WING_BAYS.flatMap((z) => [opening(z, 1.7, 4.9, 7.5, TRANSOM), slot(z - 0.55), slot(z + 0.55)]);
const WING_EAST = [
  ...[-197.6, -193.35, -189.3].map((x) => opening(x, 1.7, 5.0, 7.4, TRANSOM)), ...[-197.6, -189.3].map((x) => opening(x, 1.7, 1.1, 3.1)),
  door((DOORWAY.x0 + DOORWAY.x1) / 2, DOORWAY.x1 - DOORWAY.x0, GROUND, DOORWAY.top, { depth: 0, fill: null }),
];
const TOWER_SOUTH = [
  ...[-135.75, -131.65].flatMap((z) => [
    ...[5.7, 9.8].map((y) => opening(z, 2.6, y, y + 3, { ...TRANSOM, mullion: 0.22 })),
    opening(z, 2.9, 14.3, 15.6, { depth: 0.07, fill: BRICK, frame: 0, reveal: BRICK }), // the recessed panels
  ]),
  door((PORTICO.pierZ + PORTICO.z1) / 2, PORTICO.z1 - PORTICO.pierZ, GROUND, PORTICO.top, { depth: 0, fill: null }),
  opening((PORTICO.pierZ + PORTICO.z1) / 2, PORTICO.z1 - PORTICO.pierZ, 3.45, 4.15, { depth: 0.08, fill: STONE, frame: 0 }), // where the inscription is
];
const TOWER_WEST = [
  ...[5.7, 9.8].map((y) => opening(-204.5, 1.4, y, y + 3, TRANSOM)),
  door((PORTICO.pierX + PORTICO.x1) / 2, PORTICO.x1 - PORTICO.pierX, GROUND, PORTICO.top, { depth: 0, fill: null }),
];
const LAB_SLOTS = [-145.6, -144.55, -143.5, -150.4, -149.4, -154.8, -153.8, -160.5, -159.5, -158.5].map(slot);

// Projecting window bays: w wide with n windows, standing `out` proud of the wall
const BAY = { y0: 4.9, y1: 7.6 };
const LAB_BAYS = [-144.4, -152.0, -159.6].map((on) => ({ on, w: 4.75, n: 3, out: 0.6 }));
const WEST_BAY = { on: -198.2, w: 1.8, n: 1, out: 0.35 };
const DOCK_BAY = { on: -179.85, w: 4.2, n: 3, out: 0.45 };
const behind = (bay) => opening(bay.on, bay.w, BAND[1], BAY.y1, { depth: 0, fill: STONE, frame: 0 }); // the pale panel under a bay, and the wall behind it

// ---------- the gable and the porch ----------
const RIDGE = { x: -200.1, y: 14.6 }, EAVES = [-206.25, -193.95], EAVE_Y = 11.8, ROOF_END = -109.2, TILE_EDGE = 0.2;
const roofAt = (x) => RIDGE.y - ((RIDGE.y - EAVE_Y) / (RIDGE.x - EAVES[0])) * Math.abs(x - RIDGE.x);
const UPPER = { south: -205.5, north: -194.2, east: -112.4 }; // the top floor's walls
const PIERS = [-112.8, -116.0, -119.2, -122.4, -125.6]; // midway between the windows below
const POSTS = [-203.4, -196.8], POST = { z: -109.8, half: 0.275 };
const BALCONY = { half: 2.9, deep: 1.3, gap: 2.7, floor: WING_DECK, under: 7.6, sides: 12, lip: 0.93 }; // gap: half its opening in the parapet
const RAIL_LINES = [9.35, 9.5, 9.65, 9.8];

// ---------- the west steps, the dock, the planters ----------
const STEPS = { x0: STAIR.x1, x1: FIN.x0, landing: -166.6, top: 0.75, risers: 5, run: 0.32 };
const DOCK = { x0: FIN.x1, x1: -176.79, z0: -167.2, z1: -164.65, top: 1.0, stair: 1.0, head: -165.8, risers: 6, run: 0.28 };
const PLANTERS = [ // edge: the free sides; rest: further corners along the building
  { edge: [[-195.6, -166.9], [-208.1, -166.9], [-208.1, -142.3], [-201.9, -142.3]], rest: [[-201.9, -164.9], [-195.6, -164.9]], top: 0.9, hedge: 1.4 },
  { edge: [[-205.85, -128.93], [-207.5, -128.93], [-207.5, -109.47], [-205.85, -109.47]], rest: [], top: 0.75, hedge: 1.15 },
  { edge: [[-168.65, -167.45], [-168.65, -169.5], [-176.79, -169.5], [-176.79, -167.45]], rest: [], top: 0.9, hedge: 1.4 },
];
const SCREEN = { x0: -196, x1: -177, z0: -157, z1: -142, top: 10.6 };

// ---------- helpers ----------
const sides = (points, closed = false) => points.slice(closed ? 0 : 1).map((p, i) => (closed ? [p, points[(i + 1) % points.length]] : [points[i], p]));

// A wall's own axes: x along it from `from`, z out of it
const frame = (b, [from, to]) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// The coordinate that changes along a wall, which way, and how far
function along([from, to]) {
  const axis = Math.abs(to[1] - from[1]) > Math.abs(to[0] - from[0]) ? 1 : 0, way = Math.sign(to[axis] - from[axis]);
  return { axis, way, length: Math.abs(to[axis] - from[axis]), at: (on) => (on - from[axis]) * way };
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

// One flat wall with flush bands and square openings, which may cross the
// bands. Brick parts carry the dark header courses. lines: { layer, ys, h },
// thin stripes that stop at openings; joints: spacing of upright joints.
function panel(b, run, y0, y1, { layer = BRICK, bands = [], openings = [], lines = null, joints = 0 } = {}) {
  const f = frame(b, run), { length, at } = along(run);
  const rect = (color, s0, s1, low, high, t = 0) => f.quad(color, [s0, low, t], [s1, low, t], [s1, high, t], [s0, high, t], [0, 0, 1]);
  const holes = openings.map((o) => {
    const s = at(o.on), e = o.frame, sill = o.door ? 0 : e; // a door's frame has no sill
    return { ...o, a: s - o.w / 2, c: s + o.w / 2, top: o.y + o.h, s0: s - o.w / 2 + e, s1: s + o.w / 2 - e, low: o.y + sill, high: o.y + o.h - e };
  }).sort((p, q) => p.a - q.a);

  // The surface, in level rows cut wherever a band or an opening begins or ends
  const cuts = [...bands.flatMap(([low, high]) => [low, high]), ...holes.flatMap((o) => [o.low, o.high])].filter((y) => y > y0 && y < y1);
  const levels = [y0, ...cuts, y1].sort((p, q) => p - q);
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1], high = levels[i], y = (low + high) / 2;
    if (high - low < 1e-4) continue;
    const color = bands.find(([p, q]) => y > p && y < q)?.[2] ?? layer;
    let start = 0;
    for (const o of holes) {
      if (y < o.low || y > o.high) continue;
      if (o.s0 - start > 1e-4) rect(color, start, o.s0, low, high);
      start = Math.max(start, o.s1);
    }
    if (length - start > 1e-4) rect(color, start, length, low, high);
  }

  // Thin level strips, broken at the openings and their frames
  const strip = (color, y, h, out) => {
    let start = 0;
    for (const { a, c } of [...holes.filter((o) => o.y < y + h && o.top > y), { a: length, c: length }]) {
      if (a - start > 0.05) rect(color, start, Math.min(a, length), y, y + h, out);
      start = Math.max(start, c);
    }
  };
  if (layer === BRICK) {
    for (let k = Math.max(1, Math.ceil(y0 / COURSE.every)); k * COURSE.every + COURSE.h < y1; k++) {
      const y = k * COURSE.every;
      if (!bands.some(([p, q]) => p < y + COURSE.h && q > y)) strip(HEADER, y, COURSE.h, COURSE.out);
    }
  }
  if (lines) for (const y of lines.ys) if (y > y0 && y + lines.h < y1) strip(lines.layer, y, lines.h, 0.012);
  if (joints) for (let s = joints; s < length - 0.3; s += joints) {
    const over = holes.find((o) => s > o.a - 0.05 && s < o.c + 0.05);
    rect('granite', s - 0.01, s + 0.01, over ? over.top : y0, y1, 0.012);
  }

  for (const o of holes) {
    const { s0, s1, low, high, depth, fill, reveal = STONE, rails = [], across = 1, mullion = 0 } = o, t = -depth;
    if (depth) {
      f.quad(reveal, [s0, low, 0], [s0, low, t], [s0, high, t], [s0, high, 0], [1, 0, 0]);
      f.quad(reveal, [s1, low, 0], [s1, low, t], [s1, high, t], [s1, high, 0], [-1, 0, 0]);
      f.quad(reveal, [s0, high, 0], [s1, high, 0], [s1, high, t], [s0, high, t], [0, -1, 0]);
      if (low > 0) f.quad(reveal, [s0, low, 0], [s1, low, 0], [s1, low, t], [s0, low, t], [0, 1, 0]);
    }
    if (fill) rect(fill, s0, s1, low, high, t);
    for (const k of rails) rect(o.railLayer ?? DARK, s0, s1, low + (high - low) * k - 0.03, low + (high - low) * k + 0.03, t + 0.03);
    for (let i = 1; i < across; i++) rect(DARK, s0 + ((s1 - s0) * i) / across - 0.03, s0 + ((s1 - s0) * i) / across + 0.03, low, high, t + 0.04);
    if (mullion) f.box(STONE, (s0 + s1 - mullion) / 2, (s0 + s1 + mullion) / 2, low, high, t, -0.03, { skip: 'back top' });
    if (o.frame) { // standing a little proud of the brick courses
      rect(STONE, o.a, s0, o.y, o.top, 0.025);
      rect(STONE, s1, o.c, o.y, o.top, 0.025);
      rect(STONE, s0, s1, high, o.top, 0.025);
      if (low > o.y) rect(STONE, s0, s1, o.y, low, 0.025);
    }
  }
}
const walls = (b, points, y0, y1, options) => { for (const run of sides(points)) panel(b, run, y0, y1, options); };

// The top, the back and the cut ends of a wall that rises above the roof behind it
function parapet(b, points, y0, y1, { closed = false, layer = STONE } = {}) {
  const inside = offset(points, PARAPET, closed), inner = sides(inside, closed);
  sides(points, closed).forEach(([p, q], i) => {
    const [ip, iq] = inner[i];
    b.quad(STONE, [p[0], y1, p[1]], [q[0], y1, q[1]], [iq[0], y1, iq[1]], [ip[0], y1, ip[1]], [0, 1, 0]);
    panel(b, [iq, ip], y0, y1, { layer });
  });
  if (!closed) for (const run of [[inside[0], points[0]], [points.at(-1), inside.at(-1)]]) panel(b, run, y0, y1, { layer });
  return inside;
}

// A projecting window bay: a stone box with its windows, on wedge brackets
function bay(b, run, { on, w, n, out }) {
  const f = frame(b, run), { axis, way, at } = along(run), s = at(on), { y0, y1 } = BAY;
  f.box(STONE, s - w / 2, s + w / 2, y0, y1, 0, out, { skip: 'front back', bottom: true });
  const [from, to] = offset(run, -out);
  from[axis] = on - (way * w) / 2;
  to[axis] = on + (way * w) / 2;
  const pitch = (w - 0.16) / n;
  panel(b, [from, to], y0, y1, { layer: STONE, openings: spread(n, on - (pitch * n) / 2, on + (pitch * n) / 2).map((p) => opening(p, pitch - 0.18, y0 + 0.2, y1 - 0.2, { ...TRANSOM, frame: 0, depth: 0.22 })) });
  for (let i = 0; i <= n; i++) {
    const a = s - w / 2 + ((w - 0.14) * i) / n, c = a + 0.14, foot = BAND[1], t = out - 0.05, low = 0.1;
    for (const [x, way] of [[a, -1], [c, 1]]) f.quad(STONE, [x, foot, 0], [x, foot, low], [x, y0, t], [x, y0, 0], [way, 0, 0]);
    f.quad(STONE, [a, foot, low], [c, foot, low], [c, y0, t], [a, y0, t], [0, -0.5, 1]);
    f.quad(STONE, [a, foot, 0], [c, foot, 0], [c, foot, low], [a, foot, low], [0, -1, 0]);
  }
}

// A thin square bar between two points [x, y, z] (not for upright ones)
function bar(b, [x0, y0, z0], [x1, y1, z1], r = 0.02) {
  const length = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / length, nz = (x1 - x0) / length;
  const p = (end, side, up) => (end ? [x1 + nx * r * side, y1 + r * up, z1 + nz * r * side] : [x0 + nx * r * side, y0 + r * up, z0 + nz * r * side]);
  for (const s of [-1, 1]) {
    b.quad(RAIL, p(0, s, -1), p(1, s, -1), p(1, s, 1), p(0, s, 1), [nx * s, 0, nz * s]);
    b.quad(RAIL, p(0, -1, s), p(1, -1, s), p(1, 1, s), p(0, 1, s), [0, s, 0]);
  }
}
const upright = (b, x, z, y0, y1, r = 0.025) => b.box(RAIL, x - r, x + r, y0, y1, z - r, z + r);

// A level railing along a line of points, standing at height y0. every: a post at each such point
function railing(b, points, y0, lines, every = 1) {
  for (const [p, q] of sides(points)) for (const y of lines) bar(b, [p[0], y, p[1]], [q[0], y, q[1]]);
  points.forEach(([x, z], i) => { if (i % every === 0) upright(b, x, z, y0, lines.at(-1)); });
}

// ---------- the laboratory ----------
function lab(b) {
  const south = [[-201.9, -164.9], [-201.9, -138.48]], southwest = [[-195.6, -164.9], [-201.9, -164.9]];
  panel(b, south, GROUND, TOP, { bands: PLAIN, openings: [...LAB_SLOTS, ...LAB_BAYS.map(behind)] });
  for (const each of LAB_BAYS) bay(b, south, each);
  b.box(DARK, -202.07, -201.9, 0, TOP, -138.72, -138.55, { skip: 'right' }); // the downpipe at the tower's corner

  panel(b, southwest, GROUND, TOP, { bands: PLAIN, openings: [behind(WEST_BAY)] });
  bay(b, southwest, WEST_BAY);

  // Between the pale towers, over the entrance steps
  panel(b, [[-185.76, -164.65], [-189.4, -164.65]], GROUND, TOP, { bands: PLAIN, openings: [door(-187.6, 1.8, STEPS.top, 3.0, { fill: GLASS, frame: 0.12, across: 2 })] });

  // Over the loading dock
  const dock = [[DOCK.x1, DOCK.z1], [DOCK.x0, DOCK.z1]];
  panel(b, dock, GROUND, TOP, { bands: DOCK_BANDS, openings: [door(-179.85, 1.0, DOCK.top, 3.2), door(-181.7, 1.8, DOCK.top, 3.2, { across: 2 }), behind(DOCK_BAY)] });
  bay(b, dock, DOCK_BAY);

  // The northwest wing: south, west, north and east
  panel(b, [[-176.79, -167.45], [-176.79, -164.65]], GROUND, TOP, { bands: PLAIN });
  panel(b, [[-168.65, -167.45], [-176.79, -167.45]], GROUND, TOP, {
    bands: PLAIN, openings: [-171.1, -174.4].flatMap((x) => [opening(x, 1.6, 4.9, 7.5, TRANSOM), slot(x - 0.55), slot(x + 0.55)]),
  });
  const slats = Array.from({ length: 13 }, (_, i) => (i + 1) / 14);
  panel(b, [[-168.65, -154.26], [-168.65, -167.45]], GROUND, TOP, { bands: PLAIN, openings: [door(-155.3, 1.76, GROUND, 2.93, { frame: 0.13, rails: slats, railLayer: 'granite' })] });
  for (const z of [-158.8, -161.7, -164.6]) for (const [y0, y1] of [[0, BAND[0]], [BAND[1], COPING[0]]]) {
    b.quad(STONE, [-168.63, y0, z - 0.012], [-168.63, y0, z + 0.012], [-168.63, y1, z + 0.012], [-168.63, y1, z - 0.012], [1, 0, 0]);
  }
  panel(b, [[-171.4, -154.26], [-168.65, -154.26]], GROUND, TOP, { bands: PLAIN });

  // The north wall, and the east wall above the low block (guesses)
  panel(b, [[-171.4, -138.48], [-171.4, -154.26]], GROUND, TOP, { bands: PLAIN, openings: [-142.4, -146.4, -150.4].map((z) => opening(z, 1.6, 4.9, 7.5, TRANSOM)) });
  panel(b, [[-178.2, -138.48], [-171.4, -138.48]], LOW_TOP - 0.1, TOP, { bands: PLAIN });

  b.flat(FLAT, LAB, LAB_DECK);
  for (const line of LAB_PARAPETS) parapet(b, line, LAB_DECK, TOP);
  const s = SCREEN, lines = { layer: 'paleGranite', ys: [9.1, 9.4, 9.7, 10.0, 10.3], h: 0.06 };
  for (const run of sides([[s.x1, s.z0], [s.x0, s.z0], [s.x0, s.z1], [s.x1, s.z1]], true)) panel(b, run, LAB_DECK, s.top, { layer: PALE, lines });
  b.flat(FLAT, rectangle(s.x0, s.x1, s.z0, s.z1), s.top);
}

// The two pale windowless towers: down to the ground west of the lab, above its roof behind
const PALE_LOOK = { layer: PALE, joints: 2.4, lines: { layer: 'granite', ys: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => k * 1.2), h: 0.02 } };
function paleTower(b, { x0, x1, z0, z1, south, north }, openings = []) {
  const face = (from, to, y0, more) => panel(b, [from, to], y0, PALE_TOP, { ...PALE_LOOK, ...more });
  face([x1, z0], [x0, z0], GROUND);
  face([x0, z0], [x0, south], GROUND);
  face([x0, south], [x0, z1], OVER_LAB);
  face([x0, z1], [x1, z1], OVER_LAB);
  face([x1, z1], [x1, north], OVER_LAB);
  face([x1, north], [x1, z0], GROUND, { openings });
  b.flat(PALE, rectangle(x0, x1, z0, z1), PALE_TOP);
}

// ---------- the west steps and the dock ----------
function westSteps(b) {
  const { x0, x1, landing, top, risers, run } = STEPS, rise = top / risers, foot = landing - (risers - 1) * run;
  b.box(STONE, x0, x1, GROUND, top, landing, -164.65, { skip: 'front left right' });
  for (let i = 1; i < risers; i++) b.box(STONE, x0, x1, GROUND, top - i * rise, landing - i * run, landing - (i - 1) * run, { skip: 'front' });
  for (const x of [x0 + 0.09, x1 - 0.09]) {
    bar(b, [x, 1.0, foot], [x, top + 0.9, landing]);
    bar(b, [x, top + 0.9, landing], [x, top + 0.9, -164.8]);
    upright(b, x, foot + 0.05, 0, 1.0);
    upright(b, x, landing, top, top + 0.9);
  }
}

function dock(b) {
  const { x0, x1, z0, z1, top, stair, head, risers, run } = DOCK, x = x0 + stair, rise = top / risers;
  b.box(STONE, x, x1, GROUND, top, z0, z1, { skip: 'front right' });
  b.box(STONE, x0, x, GROUND, top, head, z1, { skip: 'front left right' });
  for (let i = 1; i < risers; i++) b.box(STONE, x0, x, GROUND, top - i * rise, head - i * run, head - (i - 1) * run, { skip: 'front left right' });
  railing(b, [[x + 0.05, z0 + 0.05], [x + 0.05, head]], top, [1.45, 1.9]);
}

// ---------- the tower, the block behind it and the low block ----------
function tower(b) {
  const P = PORTICO, look = { bands: TOWER_BANDS, lines: STRIPES }, top = TOWER_TOP;
  panel(b, [[-201.9, P.z0], [P.x0, P.z0]], GROUND, top, { ...look, openings: TOWER_WEST });
  panel(b, [[-183.8, P.z0], [-201.9, P.z0]], OVER_LAB, top, look);
  panel(b, [[P.x0, P.z0], [P.x0, WING.west]], GROUND, top, { ...look, openings: TOWER_SOUTH });
  panel(b, [[P.x0, WING.west], [WING.south, WING.west]], GROUND, top, look);
  // Above the wing: beside its top floor, then over its gable
  panel(b, [[WING.south, WING.west], [UPPER.south, WING.west]], TOP - 0.1, 11.5, look);
  panel(b, [[UPPER.north, WING.west], [JOIN, WING.west]], TOP - 0.1, 11.5, look);
  panel(b, [[WING.south, WING.west], [JOIN, WING.west]], 11.5, top, look);
  // Above Stauffer's roof, then down to the ground in the slot beside it
  walls(b, TOWER.slice(3, 6), OVER_SLH, top, look);
  walls(b, TOWER.slice(5, 8), GROUND, top, { ...look, bands: [[...BAND, STONE], ...TOWER_BANDS.slice(1)], lines: null });
  panel(b, [[-183.8, -131.6], [-183.8, P.z0]], BACK.top - 0.1, top, look);
  b.flat(FLAT, parapet(b, TOWER, TOWER_DECK, top, { closed: true }), TOWER_DECK);

  // The portico: back wall with its doors, the far side, and the corner pier's inner faces
  const inside = { layer: STONE, lines: STRIPES };
  panel(b, [[P.x1, P.z0], [P.x1, P.z1]], GROUND, P.top, { layer: STONE, openings: [door(-132.9, 2.3, GROUND, 2.6, { fill: GLASS, frame: 0.1, across: 2, rails: [0.4] }), door(-137.0, 1.0, GROUND, 2.3)] });
  panel(b, [[P.x1, P.z1], [P.x0, P.z1]], GROUND, P.top, inside);
  panel(b, [[P.pierX, P.pierZ], [P.pierX, P.z0]], GROUND, P.top, inside);
  panel(b, [[P.x0, P.pierZ], [P.pierX, P.pierZ]], GROUND, P.top, inside);
  b.flat(STONE, PORTICO_PLAN, P.top, -1);
  b.flat('paving', PORTICO_PLAN, 0.03);
  b.box('bronze', P.x0 - 0.035, P.x0, 1.5, 2.1, -137.2, -136.7, { skip: 'right', bottom: true });

  // The back block, with USC's storage door (entrance 2233) onto the slot
  const k = BACK, bands = [[...BAND, STONE], [k.top - 0.3, k.top + 1, STONE]];
  panel(b, [[k.x1, k.z0], [k.x0, k.z0]], OVER_LAB, k.top, { bands });
  panel(b, [[k.x0, k.z1], [k.x1, k.z1]], GROUND, k.top, { bands, openings: [door(-181.27, 1.0, GROUND, 2.2)] });
  panel(b, [[k.x1, k.z1], [k.x1, k.z0]], LOW_TOP - 0.1, k.top, { bands });
  b.flat(FLAT, rectangle(k.x0, k.x1, k.z0, k.z1), k.top);

  // The low northeast block
  walls(b, LOW.slice(0, 3), GROUND, LOW_TOP, { layer: STONE });
  panel(b, [LOW[2], LOW[3]], GROUND, LOW_TOP, { layer: STONE, openings: [door(-137.76, 1.1, GROUND, 2.4)] });
  panel(b, [LOW[5], LOW[0]], GROUND, LOW_TOP, { layer: STONE });
  b.flat(FLAT, LOW, LOW_TOP);
}

// ---------- the wing ----------
function wing(b) {
  const W = WING, D = DOORWAY, bands = WING_BANDS;
  panel(b, [[W.south, W.west], [W.south, W.east]], GROUND, TOP, { bands, openings: WING_SOUTH });
  panel(b, [[W.south, W.east], [W.north, W.east]], GROUND, TOP, {
    bands, openings: [...WING_EAST, opening(RIDGE.x, BALCONY.gap * 2, BALCONY.floor, TOP, { depth: 0, fill: null, frame: 0 })],
  });
  panel(b, [ALCOVE[0], ALCOVE[1]], GROUND, TOP, { bands, openings: [opening(-111.2, 1.6, 2.0, 4.0)] });
  walls(b, ALCOVE.slice(1, 4), GROUND, TOP, { bands });
  walls(b, ALCOVE.slice(3), OVER_SLH, TOP, { bands });
  b.box(DARK, -192.13, -191.97, 0, TOP, -114.79, -114.62, { skip: 'left' }); // the dark pipe where the two buildings meet

  // The stone doorway on the east, and its recess
  for (const [x0, x1] of [[D.outer[0], D.x0], [D.x1, D.outer[1]]]) b.box(STONE, x0, x1, GROUND, D.top, W.east, W.east + D.proud, { skip: 'back top' });
  b.box(STONE, ...D.outer, D.top, BAND[0], W.east, W.east + D.proud, { skip: 'back', bottom: true });
  panel(b, [[D.x0, W.east], [D.x0, D.back]], GROUND, D.top, { layer: STONE });
  panel(b, [[D.x1, D.back], [D.x1, W.east]], GROUND, D.top, { layer: STONE });
  panel(b, [[D.x0, D.back], [D.x1, D.back]], GROUND, D.top, { layer: STONE, openings: [door((D.x0 + D.x1) / 2, 1.2, GROUND, 2.3)] });
  const recess = rectangle(D.x0, D.x1, D.back, W.east);
  b.flat(STONE, recess, D.top, -1);
  b.flat('paving', recess, 0.03);

  // Roofs at the parapets: the open porch, and the flat part north of it
  b.flat(STONE, rectangle(W.south, JOIN, UPPER.east, W.east), WING_DECK);
  b.flat(FLAT, [[JOIN, W.east], ...ALCOVE], WING_DECK);
  parapet(b, [[W.south, UPPER.east], [W.south, W.east], [RIDGE.x - BALCONY.gap, W.east]], WING_DECK, TOP);
  parapet(b, [[RIDGE.x + BALCONY.gap, W.east], ...ALCOVE], WING_DECK, TOP);
  topFloor(b);
  balcony(b);
}

function topFloor(b) {
  const W = WING, U = UPPER, tuck = 0.09; // walls end this far below the tiles, inside the roof's thickness
  // Ledges either side of it, on top of the walls below
  b.flat(STONE, rectangle(W.south, U.south, W.west, U.east), TOP);
  b.flat(STONE, rectangle(U.north, JOIN, W.west, U.east), TOP);
  panel(b, [[JOIN, U.east], [JOIN, W.west]], OVER_SLH, TOP, { bands: PLAIN });
  panel(b, [[U.north, U.east], [JOIN, U.east]], WING_DECK, TOP, { layer: STONE });

  // South: windows between striped stone piers
  panel(b, [[U.south, W.west], [U.south, U.east]], TOP, roofAt(U.south) - tuck, { layer: STONE, openings: WING_BAYS.slice(1).map((z) => opening(z, 2.0, 9.45, 11.4, { frame: 0, across: 2 })) });
  for (const z of PIERS) {
    const x = U.south - 0.2;
    b.box(STONE, x, U.south, TOP, roofAt(x) - tuck, z - 0.35, z + 0.35, { skip: 'right top' });
    for (const y of [9.75, 10.35, 10.95]) b.quad(HEADER, [x - 0.012, y, z - 0.35], [x - 0.012, y, z + 0.35], [x - 0.012, y + 0.06, z + 0.35], [x - 0.012, y + 0.06, z - 0.35], [-1, 0, 0]);
  }
  // North: plain, with a band under the eave
  panel(b, [[U.north, U.east], [U.north, W.west]], TOP, roofAt(U.north) - tuck, { bands: [[11.3, 13, STONE]] });

  // The porch's back wall, up into the gable
  const back = [[U.south, U.east], [U.north, U.east]], square = 11.5, f = frame(b, back);
  panel(b, back, WING_DECK, square, { layer: STONE, openings: [door(RIDGE.x, 2.0, WING_DECK, 11.1, { fill: GLASS, frame: 0.1, across: 2 })] });
  const shape = [[U.south, square], [U.north, square], [U.north, roofAt(U.north) - tuck], [RIDGE.x, RIDGE.y - tuck], [U.south, roofAt(U.south) - tuck]].map(([x, y]) => [x - U.south, y, 0]);
  for (let i = 1; i < shape.length - 1; i++) f.tri(STONE, shape[0], shape[i], shape[i + 1], [0, 0, 1]);

  // Two posts, their tops cut to the slope
  for (const x of POSTS) {
    const ring = rectangle(x - POST.half, x + POST.half, POST.z - POST.half, POST.z + POST.half);
    b.loft(STONE, ring.map(([px, z]) => [px, WING_DECK, z]), ring.map(([px, z]) => [px, roofAt(px) - tuck, z]));
  }
  // The tiled roof, closed with stone below and at its edges
  const t = TILE_EDGE, z0 = W.west, z1 = ROOF_END, long = Math.hypot(RIDGE.x - EAVES[0], RIDGE.y - EAVE_Y), r = RIDGE;
  for (const x of EAVES) {
    const out = Math.sign(x - r.x);
    b.quad('roof', [x, EAVE_Y, z0, z0, 0], [x, EAVE_Y, z1, z1, 0], [r.x, r.y, z1, z1, long], [r.x, r.y, z0, z0, long], [out, 1, 0]);
    b.quad(STONE, [x, EAVE_Y - t, z0], [x, EAVE_Y - t, z1], [r.x, r.y - t, z1], [r.x, r.y - t, z0], [-out, -1, 0]);
    b.quad(STONE, [x, EAVE_Y - t, z0], [x, EAVE_Y - t, z1], [x, EAVE_Y, z1], [x, EAVE_Y, z0], [out, 0, 0]);
    b.quad(STONE, [x, EAVE_Y - t, z1], [r.x, r.y - t, z1], [r.x, r.y, z1], [x, EAVE_Y, z1], [0, 0, 1]);
  }
}

// The balcony's curve from south to north, shrunk by k toward the middle of its foot on the wall
function balconyArc(k) {
  const { half, deep, sides: n } = BALCONY, r = (half * half + deep * deep) / (2 * deep), sweep = Math.asin(half / r);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = sweep * ((2 * i) / n - 1);
    return [RIDGE.x + Math.sin(a) * r * k, WING.east + (Math.cos(a) * r - (r - deep)) * k];
  });
}

function balcony(b) {
  const B = BALCONY, skin = (k0, y0, k1, y1, normal) => {
    const p = balconyArc(k0), q = balconyArc(k1);
    for (let i = 1; i < p.length; i++) {
      const out = [(p[i][0] + p[i - 1][0]) / 2 - RIDGE.x, (p[i][1] + p[i - 1][1]) / 2 - WING.east + 1.5]; // away from a point behind the wall
      b.quad(STONE, [p[i - 1][0], y0, p[i - 1][1]], [p[i][0], y0, p[i][1]], [q[i][0], y1, q[i][1]], [q[i - 1][0], y1, q[i - 1][1]], normal(out));
    }
  };
  skin(1, 7.95, 1, TOP, ([x, z]) => [x, 0, z]);
  skin(0.9, 7.7, 1, 7.95, ([x, z]) => [x, -2, z]);
  skin(0.65, B.under, 0.9, 7.7, () => [0, -1, 0]);
  b.flat(STONE, balconyArc(0.65), B.under, -1);
  skin(1, TOP, B.lip, TOP, () => [0, 1, 0]);
  skin(B.lip, B.floor, B.lip, TOP, ([x, z]) => [-x, 0, -z]);
  b.flat(STONE, balconyArc(B.lip), B.floor);

  // The railing: along the porch's south edge, round the balcony, and on to the flat roof
  const x = WING.south + 0.17, z = WING.east - 0.17, curve = balconyArc(0.965);
  railing(b, [[x, UPPER.east + 0.05], [x, z], [curve[0][0], z]], TOP, RAIL_LINES);
  railing(b, curve, TOP, RAIL_LINES, 2);
  railing(b, [[curve.at(-1)[0], z], [JOIN, z]], TOP, RAIL_LINES);
}

// ---------- planters ----------
const planterPlan = ({ edge, rest }) => [...edge, ...rest];
function planter(b, { edge, rest, top, hedge }) {
  const under = top - 0.15, outer = offset(edge, -0.06), inner = offset(edge, 0.3), out = sides(outer), into = sides(inner);
  sides(edge).forEach(([p, q], i) => {
    const [op, oq] = out[i], [ip, iq] = into[i];
    panel(b, [p, q], GROUND, under, { layer: STONE });
    panel(b, [op, oq], under, top, { layer: STONE });
    b.quad(STONE, [p[0], under, p[1]], [q[0], under, q[1]], [oq[0], under, oq[1]], [op[0], under, op[1]], [0, -1, 0]);
    b.quad(STONE, [ip[0], top, ip[1]], [iq[0], top, iq[1]], [oq[0], top, oq[1]], [op[0], top, op[1]], [0, 1, 0]);
    panel(b, [ip, iq], top - 0.02, hedge, { layer: 'hedge' });
  });
  // The cap's two ends
  for (const run of [[edge[0], outer[0]], [outer.at(-1), edge.at(-1)]]) panel(b, run, under, top, { layer: STONE });
  b.flat('hedge', [...inner, ...rest], hedge);
}

// ---------- walking ----------
// Closed blocks at the outer face of the walls, side by side on the ground. The
// portico and the east doorway are open to their shut doors.
const WING_PLAN = [[WING.south, WING.west], [WING.south, WING.east], [DOORWAY.x0, WING.east], [DOORWAY.x0, DOORWAY.back], [DOORWAY.x1, DOORWAY.back], [DOORWAY.x1, WING.east], ...ALCOVE, [JOIN, WING.west]];
const TOWER_FOOT = [TOWER[0], [PORTICO.x1, PORTICO.z0], [PORTICO.x1, PORTICO.z1], [PORTICO.x0, PORTICO.z1], ...TOWER.slice(2)];

function collision(b) {
  const P = PORTICO, D = DOORWAY, U = UPPER, k = BACK, s = SCREEN, all = -Infinity;
  const third = (i) => EAVE_Y + ((RIDGE.y - EAVE_Y) * i) / 3, reach = RIDGE.x - EAVES[0];
  const bays = (list, box) => list.map((o) => box(o.on - o.w / 2, o.on + o.w / 2, o.out));
  return [
    ringSolid(b, LAB, all, TOP),
    ...[STAIR, FIN].flatMap((t) => [
      boxSolid(b, t.x0, t.x1, t.z0, t.north, all, PALE_TOP), // stops at the lab's west wall
      boxSolid(b, t.x0, t.x1, t.north, t.z1, TOP, PALE_TOP),
    ]),
    ringSolid(b, TOWER_FOOT, all, P.top),
    boxSolid(b, P.x0, P.pierX, P.z0, P.pierZ, all, P.top),
    ringSolid(b, TOWER, P.top, TOWER_TOP),
    boxSolid(b, k.x0, k.x1, k.z0, k.z1, all, k.top),
    ringSolid(b, LOW, all, LOW_TOP),
    ringSolid(b, WING_PLAN, all, TOP),
    boxSolid(b, D.x0, D.x1, D.back, WING.east, D.top, TOP),
    ringSolid(b, balconyArc(1), BALCONY.under, TOP),
    boxSolid(b, U.south, U.north, WING.west, U.east, TOP, EAVE_Y),
    ...[0, 1, 2].map((i) => boxSolid(b, RIDGE.x - (reach * (3 - i)) / 3, RIDGE.x + (reach * (3 - i)) / 3, WING.west, ROOF_END, third(i), third(i + 1))),
    boxSolid(b, s.x0, s.x1, s.z0, s.z1, TOP, s.top),
    ...bays(LAB_BAYS, (z0, z1, out) => boxSolid(b, -201.9 - out, -201.9, z0, z1, BAY.y0, BAY.y1)),
    ...bays([WEST_BAY], (x0, x1, out) => boxSolid(b, x0, x1, -164.9 - out, -164.9, BAY.y0, BAY.y1)),
    ...bays([DOCK_BAY], (x0, x1, out) => boxSolid(b, x0, x1, DOCK.z1 - out, DOCK.z1, BAY.y0, BAY.y1)),
    ...PLANTERS.map((p) => ringSolid(b, planterPlan(p), all, p.hedge)),
    ...railSolids(b, [[DOCK.x0 + DOCK.stair + 0.05, DOCK.z0], [DOCK.x0 + DOCK.stair + 0.05, DOCK.head]], DOCK.top, 1.9, 0.06),
  ];
}

function passages(b) {
  const go = (name, from, to, y = 0, kind = 'open') => passage(b, `Loker Hydrocarbon, ${name}`, from, to, y, kind);
  const stair = DOCK.x0 + DOCK.stair / 2, x = (DOORWAY.x0 + DOORWAY.x1) / 2;
  return [
    go('portico, south opening', [-208.6, -132.9], [-204.0, -132.9]),
    go('portico, west opening', [-203.98, -139.9], [-203.98, -136.9]),
    go('portico, behind the corner pier', [-203.98, -136.9], [-203.98, -132.9]),
    go('portico, corner pier', [-208.4, -137.0], [-204.6, -137.0], 0, 'blocked'),
    go('portico doors', [-203.5, -132.9], [-201.2, -132.9], 0, 'blocked'),
    go('east doorway', [x, -108.2], [x, -111.8]),
    go('east doorway, its door', [x, -111.8], [x, -113.6], 0, 'blocked'),
    go('under the balcony', [-203.6, -108.9], [-196.6, -108.9]),
    go('slot beside Stauffer', [-170.0, -130.98], [-186.8, -130.98]),
    // Up the steps: each is given at half its height, within a step of both its ends
    go('west steps', [-187.6, -168.8], [-187.6, -165.2], STEPS.top / 2),
    go('west doors', [-187.6, -165.2], [-187.6, -163.4], STEPS.top, 'blocked'),
    go('dock stair, lower half', [stair, -167.9], [stair, -166.64], DOCK.top / 4),
    go('dock stair, upper half', [stair, -166.64], [stair, -165.3], (DOCK.top * 3) / 4),
  ];
}

const OUTLINE = [
  ...LAB.slice(0, 6), [FIN.x1, FIN.north], [FIN.x1, FIN.z0], [FIN.x0, FIN.z0], [FIN.x0, FIN.south],
  [STAIR.x1, STAIR.north], [STAIR.x1, STAIR.z0], [STAIR.x0, STAIR.z0], ...LAB.slice(7), TOWER[1], TOWER[2],
  [WING.south, WING.west], [WING.south, WING.east], ...ALCOVE, ...TOWER.slice(4, 7), LOW[0], LOW[1], LOW[2],
];

export function buildLokerHydrocarbon({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  lab(b);
  paleTower(b, STAIR);
  paleTower(b, FIN, [door(-168.1, 0.9, GROUND, 2.1)]); // USC entrance 2228
  // The name, on the lower south part of the stair tower's west face
  b.sign('DONALD P. & KATHERINE B. LOKER', [-191.2, STAIR.z0], [-195.3, STAIR.z0], 2.2, 2.5, '#1E1E20', false, 'sans');
  b.sign('HYDROCARBON INSTITUTE', [-192.4, STAIR.z0], [-195.3, STAIR.z0], 1.85, 2.15, '#1E1E20', false, 'sans');
  westSteps(b);
  dock(b);
  tower(b);
  wing(b);
  for (const p of PLANTERS) planter(b, p);

  const S = STEPS, K = DOCK, x = K.x0 + K.stair, D = DOORWAY;
  const scene = (points) => points.map(([px, z]) => b.toScene(px, z));
  const box = (x0, x1, z0, z1) => scene(rectangle(x0, x1, z0, z1));
  const ramp = (px, from, to, y1) => ({ from: b.toScene(px, from), to: b.toScene(px, to), y0: 0, y1 });
  const foot = S.landing - S.risers * S.run, dockFoot = K.head - K.risers * K.run; // so the slopes touch every step's front edge
  const portico = scene(PORTICO_PLAN), recess = box(D.x0, D.x1, D.back, WING.east), bowl = scene(balconyArc(1));
  return {
    height: TOWER_TOP,
    collision: collision(b),
    walk: [
      { ring: box(S.x0, S.x1, S.landing, -164.65), y: S.top },
      { ring: box(S.x0, S.x1, foot, S.landing + 0.05), ramp: ramp(S.x0, foot, S.landing, S.top) },
      { ring: box(x, K.x1, K.z0, K.z1), y: K.top },
      { ring: box(K.x0, x + 0.01, K.head, K.z1), y: K.top },
      { ring: box(K.x0, x, dockFoot, K.head + 0.05), ramp: ramp(K.x0, dockFoot, K.head, K.top) },
    ],
    ceilings: [{ ring: portico, height: PORTICO.top }, { ring: recess, height: D.top }, { ring: bowl, height: BALCONY.under }],
    roofs: [
      { height: 0.1, ring: scene(OUTLINE) }, // the whole footprint first, so no surveyed tree stands inside it, however short
      { height: LOW_TOP, ring: scene(LOW) }, { height: TOP, ring: scene(LAB) }, { height: TOP, ring: scene(WING_PLAN) },
      ...[STAIR, FIN].map((t) => ({ height: PALE_TOP, ring: box(t.x0, t.x1, t.z0, t.z1) })),
      { height: BACK.top, ring: box(BACK.x0, BACK.x1, BACK.z0, BACK.z1) }, { height: TOWER_TOP, ring: scene(TOWER) },
      { height: EAVE_Y, ring: box(...EAVES, WING.west, ROOF_END) }, { height: RIDGE.y, ring: box(RIDGE.x - 2, RIDGE.x + 2, WING.west, ROOF_END) },
      { height: PORTICO.top, ring: portico }, { height: D.top, ring: recess }, { height: BALCONY.under, ring: bowl },
    ],
    paved: [box(S.x0, S.x1, foot, -164.65), box(K.x0, K.x1, dockFoot, K.z1), portico, recess], // no grass or trees through these
    passages: passages(b),
    minimap: [scene(OUTLINE)],
  };
}
