// Ronald Tutor Hall of Engineering (USC code RTH): five storeys of brick and
// buff stone. A striped curved bay with the entrance under it on the west, a
// stone bay hanging over the northwest corner, a glazed stair at the northeast,
// a terrace over an arcade and a deep porch on the south, and a walled service
// yard at the southeast. Built from USC's footprint and entrance points, LiDAR
// roof heights, five street photographs and an aerial (see LANDMARKS.md).
// Measured: the plan, the doors' places, the roof (24.2 m), the east block
// (27.4 m), the terrace (4.6 m).
// Read from photographs: parapets (24.7 and 25.3 m, readings differ by 0.7 m),
// the curve's 0.8 m stripes, storey bands, windows, the stone bay's overhang
// (within 0.5 m) and its four bays, the porch, the yard's walls.
// Guesses:
//   * the porch's rear piers, front pier size and depth; the arcade's piers and
//     the wall between its recorded doors; where the rail on the porch runs;
//   * the north door recess (two glazed doors, 3.6 m high, stone round them);
//   * the east wall's windows (two columns), the stair glass turning the corner;
//   * the inner edge of the east block; plain brick roof plant in two blocks;
//   * regular window pairs beside the stone bay, where a photograph hints at
//     three closer windows; the clerestory's narrow last light there;
//   * the thin brick courses' spacing, all doors' looks, parapet thickness, colors.
// Adjusted so that the building closes: the porch runs 0.34 m further east to
// meet the terrace, its rear piers stand inside its edge, and the curve's small
// windows are 0.35 m further north, to lie on one flat piece of the curve.
// Everything stands at y = 0 and all doors are shut. Left out: the porch's
// steps and planters, entrance 815 (no door is visible there), the equipment in
// the yard and on the roof.
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { wall, paneBars, courses, ledge, offset, parapets, railing } from './tutor-hall-parts.js';

const BRICK = 'sampleBrick', STONE = 'castStone', COPING = 'limestone', PALE = 'castStone', COURSE = 'darkBrick';
const GLASS = 'glassLight', BAR = 'darkFrame', METAL = 'steel', FLAT = 'gravel';

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const ROOF = 24.2, TOP = 24.7, HIGH = 25.3; // the gravel; brick parapets; the curve's and the stone bay's
const EAST_TOP = 27.4, PLANT_WEST = 27.8, PLANT_MIDDLE = 28.2;
const LAP = 0.05; // what stands on the roof starts this far below its surface
const PARAPET = 0.35; // thickness, a guess
const BANDS = [9.9, 14.7, 19.5], BAND = 0.25; // tops of the stone bands, and their height
const BASE = 5.3; // top of the north side's stone base, and of the terrace's parapet
const BAY_FOOT = 10.2;
const ENTRY = 4.4; // underside of the curve over the west entrance
const DECK = 4.6, SOFFIT = 4.15, RAIL_TOP = 5.9; // the terrace, its underside, its rail
const RECESS_TOP = 3.6;
const YARD_TOP = 4.45, YARD_FLOOR = 0.1;
const CLERESTORY = [20.2, 22.8];

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const S = -253.3, N = -223.8; // the main walls
const SW = { x: -250.66, z: -355.26 }; // the stone corner beside the porch
const PIER_Z = -357.71; // the brick pier's west face
const WEST = -357.77; // the main west wall, with the entrance screen
const BASE_WEST = { x: -228.85, z: -359.51 }; // the brick base under the stone bay
const BAY = { x0: -229.1, x1: -222.6, z0: -361, z1: -332.3 };
const FRAMED = -342.6; // on the south, stone framing west of here and brick east
const SE = { x: -250.44, z: -309.17 }, NE = { x: -228.6, z: -309.23 };
const EAST = { inner: -312, step: -307.82, stepX: -246.46, z: -305.05 }; // the stair and east block
const SLOT = { z: -305.48, x0: -239.44, x1: -235.11 }; // a shallow recess in its east wall
const DOORWAY = { x: -225.13, z0: -347.61, z1: -342.6 }; // the north door recess
const TERRACE = { x: -256.6, z0: SW.z, z1: -308.59, closed: -322.53, end: -252.15 }; // closed: a room east of here
const PORCH = { x0: -261.5, x1: S, z0: -359, z1: TERRACE.z0 };
const YARD = { x0: -255.8, x1: EAST.stepX, z1: -303.1, thick: 0.3 };
const PLANT = [{ x0: -249, x1: -229.5, z0: -356.5, z1: -342 }, { x0: -249, x1: -231, z0: -342, z1: EAST.inner }];

// The curved bay: a 38 m arc in twelve flat pieces, broken at its windows' bars
const CURVE = { x: -239.85, z: -322.5, r: 38 };
const ARC = [-231.5, -232.7, -234.1, -235.49, -236.89, -238.28, -239.67, -240.9, -242.2, -243.5, -244.8, -246.1, -247.95]
  .map((x) => [x, CURVE.z - Math.sqrt(CURVE.r ** 2 - (x - CURVE.x) ** 2)]);
const JAMB = 6; // the point at the entrance recess's south side
const CURVE_N = ARC[0][0], CURVE_S = ARC.at(-1)[0], JAMB_X = ARC[JAMB][0];
const SLIT = -358.5; // the glass slit beside the curve runs from here to the brick pier
const COLUMN = { x: -232, z: -359, r: 0.45 };

const PORCH_PIERS = [ // front, rear west, rear east
  { x0: -261.5, x1: -260.4, z0: -358.6, z1: -357.8 },
  { x0: S - 1.2, x1: S, z0: -358.8, z1: -357.6 },
  { x0: S - 1.2, x1: S, z0: -356.45, z1: PORCH.z1 },
];
const ARCADE_PIERS = [-348.6, -342.1, -335.65, -329.2].map((z) => ({ x0: TERRACE.x, x1: TERRACE.x + 0.9, z0: z - 0.45, z1: z + 0.45 }));

const every = (from, to, step) => Array.from({ length: Math.floor((to - from) / step + 1e-6) + 1 }, (_, i) => from + i * step);

// ---------- wall surfaces ----------
// Brick from y0 to y1 with stone bands whose tops are given
function banded(y0, y1, tops = BANDS) {
  const zones = [];
  let y = y0;
  for (const top of tops) {
    zones.push([y, top - BAND, BRICK], [top - BAND, top, STONE]);
    y = top;
  }
  return [...zones, [y, y1, BRICK]];
}
// The same with an all-stone top storey over the last band
const stoneTopped = (y0) => banded(y0, BANDS[2]).slice(0, -1).concat([[BANDS[2], TOP, STONE]]);
const clip = (zones, lo, hi) => zones.filter((z) => z[1] > lo + 1e-6 && z[0] < hi - 1e-6).map(([a, b, layer]) => [Math.max(a, lo), Math.min(b, hi), layer]);

// The curve: stone below 1.2 m, then brick and stone in turn up to its cap
const stripe = (i) => 1.2 + 0.8 * i, CAP_FOOT = stripe(29); // 24.4
const STRIPES = [[START, stripe(0), STONE], ...Array.from({ length: 29 }, (_, i) => [stripe(i), stripe(i + 1), i % 2 ? STONE : BRICK])];

// ---------- openings (lo, hi on the plan) ----------
const glazed = (lo, hi, y0, y1, { across = 1, rows = [], bars = [], ...more } = {}) => ({
  lo, hi, y0, y1, fill: GLASS, frame: BAR, reveal: STONE, depth: 0.3, bars: [...paneBars(lo, hi, y0, y1, BAR, { across, rows }), ...bars], ...more,
});
const glassDoor = (mid, w = 1.6, top = 2.9) => glazed(mid - w / 2, mid + w / 2, START, top, { across: 2, rows: [2.2], depth: 0.15, reveal: BRICK });
const metalDoor = (mid, w = 0.95) => ({ lo: mid - w / 2, hi: mid + w / 2, y0: START, y1: 2.15, fill: METAL, reveal: BAR, depth: 0.08 });
const brickWindow = (lo, w, sill, h, rows = []) => glazed(lo, lo + w, sill, sill + h, { rows: rows.map((r) => sill + r), reveal: BRICK });

// A pair of large windows over a metal spandrel, as in both stone bays
const SPANDREL = 0.85;
function framedPair(lo, hi, foot, top, depth) {
  const mid = (lo + hi) / 2, sill = foot + SPANDREL;
  return [
    { lo, hi, y0: foot, y1: sill, depth, fill: METAL, reveal: STONE, bars: [[mid - 0.02, mid + 0.02, foot, sill, BAR]] },
    glazed(lo, hi, sill, top, { across: 4, rows: [top - 0.8], depth, bars: [[mid - 0.12, mid + 0.12, sill, top, METAL, 0.05]] }),
  ];
}
// The top storey's strip of lights between stone piers
const clerestory = ([lo, hi], units = 2) => glazed(lo, hi, ...CLERESTORY, {
  across: units * 3, rows: [22.1], bars: units > 1 ? [[(lo + hi) / 2 - 0.12, (lo + hi) / 2 + 0.12, ...CLERESTORY, METAL, 0.05]] : [],
});
const between = (piers) => piers.slice(1).map((z, i) => [piers[i] + 0.45, z - 0.45]);
// A tall glazed strip with a bar every 0.8 m
const tallStrip = (lo, hi) => glazed(lo, hi, BASE, 24, { rows: every(BASE + 0.8, 23.6, 0.8), depth: 0.15, reveal: BRICK });

// ---------- west ----------
const WIDE_WINDOWS = [[6, 8.8], [10.8, 13.6], [15.6, 18.4], [20.4, 23.5]];
const SMALL_WINDOW = [-245.85, -245.05], SMALL_WINDOWS = [[0.6, 3.6], [6, 7.5], [10.8, 12.3], [15.6, 17.1]];

// One light of a window that runs over several pieces of the curve, from piece `first` to `last`
function curveLight(i, first, last, [y0, y1]) {
  const hi = ARC[i][0], lo = ARC[i + 1][0], bars = [];
  if (i > first) bars.push([hi - 0.03, hi, y0, y1, BAR]);
  if (i < last) bars.push([lo, lo + 0.03, y0, y1, BAR]);
  return glazed(lo, hi, y0, y1, { rows: [y0 + 0.7], bars, depth: 0.25, openStart: i > first, openEnd: i < last });
}

function curvedBay(b) {
  const inward = ([x, z]) => [(CURVE.x - x) / CURVE.r, (CURVE.z - z) / CURVE.r];
  const upper = clip(STRIPES, ENTRY, CAP_FOOT);
  wall(b, [CURVE_N, WEST], ARC[0], upper); // its north return
  let u = WEST - ARC[0][1];
  for (let i = 0; i < ARC.length - 1; i++) {
    const p = ARC[i], q = ARC[i + 1], openings = [];
    if (i >= 1 && i <= 5) openings.push(...WIDE_WINDOWS.map((y) => curveLight(i, 1, 5, y)));
    if (i >= 8 && i <= 10) openings.push(curveLight(i, 8, 10, WIDE_WINDOWS[3]));
    if (i === 10) openings.push(...SMALL_WINDOWS.map((y) => glazed(...SMALL_WINDOW, ...y, { depth: 0.25 })));
    wall(b, p, q, i < JAMB ? upper : STRIPES, openings, { u, inA: inward(p), inB: inward(q) });
    u += Math.hypot(q[0] - p[0], q[1] - p[1]);
  }
  // The south return and the slit, with a pair of bars at each floor
  const rows = [5, 9.8, 14.6, 19.4].flatMap((floor) => [floor - 0.25, floor + 0.25]).concat([2.7, 7.4, 12.2, 17, 21.8]);
  wall(b, ARC.at(-1), [CURVE_S, PIER_Z], STRIPES, [glazed(SLIT, PIER_Z, 0.5, 24, { rows, depth: 0.1 })], { u });

  // The plain stone cap, 0.3 m proud
  const foot = [[CURVE_N, WEST], ...ARC, [CURVE_S, PIER_Z]], rim = offset(foot, -0.3, false);
  const at = (p, y) => [p[0], y, p[1]];
  for (let i = 0; i < foot.length - 1; i++) {
    const p = rim[i], q = rim[i + 1];
    b.quad(STONE, at(p, CAP_FOOT), at(q, CAP_FOOT), at(q, HIGH), at(p, HIGH), [p[1] - q[1], 0, q[0] - p[0]]);
    b.quad(STONE, at(foot[i], CAP_FOOT), at(foot[i + 1], CAP_FOOT), at(q, CAP_FOOT), at(p, CAP_FOOT), [0, -1, 0]);
    b.quad(COPING, at(foot[i], HIGH), at(foot[i + 1], HIGH), at(q, HIGH), at(p, HIGH), [0, 1, 0]);
  }
  for (const i of [0, foot.length - 1]) b.quad(STONE, at(foot[i], CAP_FOOT), at(rim[i], CAP_FOOT), at(rim[i], HIGH), at(foot[i], HIGH), [0, 0, 1]);
}

const ENTRANCE_PLAN = [[CURVE_N, WEST], ...ARC.slice(0, JAMB + 1), [JAMB_X, WEST]];
const MAIN_DOOR = -237.8;

function westEntrance(b) {
  b.flat(PALE, ENTRANCE_PLAN, ENTRY, -1);
  b.flat('paving', ENTRANCE_PLAN, 0.03);
  b.cylinder(STONE, COLUMN.x, COLUMN.z, COLUMN.r, START, ENTRY, { sides: 16, cap: false });
  wall(b, [JAMB_X, WEST], ARC[JAMB], clip(STRIPES, START, ENTRY)); // the striped pier's side
  const d0 = MAIN_DOOR - 0.9, d1 = MAIN_DOOR + 0.9, head = 2.5, post = (x, layer = BAR, half = 0.03, top = 4.1) => [x - half, x + half, START, top, layer];
  wall(b, [CURVE_N, WEST], [JAMB_X, WEST], [[START, ENTRY, PALE]], [glazed(-239.5, -231.7, START, 4.1, {
    rows: [head], depth: 0.1, reveal: METAL,
    bars: [post(-235.2), post(-233.45), [d0, d1, START, 0.2, METAL, 0.04], ...[d0 + 0.05, MAIN_DOOR, d1 - 0.05].map((x) => [...post(x, METAL, 0.06, head), 0.05])],
  })]);
  wall(b, [BASE_WEST.x, WEST], [CURVE_N, WEST], banded(START, TOP, [BASE])); // the niche beside it
}

function brickPier(b) {
  const zones = [[START, 0.6, STONE], ...banded(0.6, TOP, [BASE, ...BANDS])];
  wall(b, [CURVE_S, PIER_Z], [SW.x, PIER_Z], zones);
  wall(b, [SW.x, PIER_Z], [SW.x, SW.z], zones);
  wall(b, [SW.x, SW.z], [S, SW.z], [[START, TOP, STONE]]);
  courses(b, COURSE, [SW.x, SW.z], [S, SW.z], every(0.6, 24, 0.6));
}

// ---------- the stone bay over the northwest corner ----------
const TIERS = [10.8, 15.6, 20.4]; // tops of its ledges
const BAY_STRIP = [-228.8, -227.7];

function stoneBay(b) {
  const { x0, x1, z0, z1 } = BAY, zones = [[BAY_FOOT, HIGH, STONE]], lines = every(11.1, 24.9, 0.6);
  const pairs = TIERS.flatMap((foot) => [0, 1, 2, 3].flatMap((i) => framedPair(z0 + 1.45 + 6.45 * i, z0 + 6.9 + 6.45 * i, foot, foot + 4.05, 0.4)));
  const strips = TIERS.flatMap((foot) => [
    { lo: BAY_STRIP[0], hi: BAY_STRIP[1], y0: foot, y1: foot + SPANDREL, depth: 0.3, fill: METAL, reveal: STONE },
    glazed(...BAY_STRIP, foot + SPANDREL, foot + 4.05, { rows: [foot + 3.25] }),
  ]);
  for (const [from, to, openings] of [
    [[N, z1], [x1, z1], []], [[x1, z1], [x1, z0], pairs], [[x1, z0], [x0, z0], strips], [[x0, z0], [x0, WEST], []],
  ]) {
    wall(b, from, to, zones, openings);
    courses(b, COURSE, from, to, lines, openings);
  }
  for (const top of TIERS) {
    ledge(b, STONE, [x1, z1], [x1, z0], top - 0.3, top, 0.12);
    ledge(b, STONE, [BAY_STRIP[1] + 0.3, z0], [x0, z0], top - 0.3, top, 0.35);
  }
  for (const r of OVERHANGS) b.flat(STONE, rectangle(...r), BAY_FOOT, -1);
}
const OVERHANGS = [ // what hangs past the walls below: x0, x1, z0, z1
  [N, BAY.x1, BAY.z0, BAY.z1], [BAY.x0, N, BAY.z0, BASE_WEST.z], [BAY.x0, BASE_WEST.x, BASE_WEST.z, WEST],
];

// ---------- north ----------
const BASE_COURSES = [0.5, 1.1, 1.7, 2.3, 2.9, 3.5];
const NORTH_PAIRS = [-315.55, -321.95, -328.4];
const NORTH_LIGHTS = [[-316.25, -310.7], [-322.7, -317.15], [-329.3, -323.6]];

function northSide(b) {
  // Brick between the stone bay and the stair, on a stone base with narrow slots
  const from = [N, NE.z], to = [N, BAY.z1], base = [START, BASE, STONE];
  const slots = every(0, 19.25, 1.75).map((d) => ({ lo: -311.975 - d, hi: -311.625 - d, y0: 1.8, y1: 3.65, depth: 0.2, fill: GLASS, reveal: STONE }));
  const windows = NORTH_PAIRS.flatMap((lo) => [6.1, 10.9, 15.7].flatMap((sill) => [0, 2.5].map((d) => brickWindow(lo + d, 1.55, sill, 2.8))));
  const lights = [...NORTH_LIGHTS.map((r) => clerestory(r)), clerestory([-332.1, -330.2], 1)];
  wall(b, from, to, [base, ...stoneTopped(BASE)], [...slots, ...windows, ...lights]);
  courses(b, COURSE, from, to, BASE_COURSES, slots);
  courses(b, COURSE, from, to, [20.8, 21.4, 22], lights);

  // Under the stone bay, with the door recess
  const low = [base, [BASE, BAY_FOOT, BRICK]], corner = [N, BASE_WEST.z];
  const recess = { lo: DOORWAY.z0, hi: DOORWAY.z1, y0: START, y1: RECESS_TOP, depth: N - DOORWAY.x, fill: null, reveal: STONE };
  wall(b, to, corner, low, [recess]);
  courses(b, COURSE, to, corner, BASE_COURSES, [recess]);
  wall(b, [DOORWAY.x, DOORWAY.z1], [DOORWAY.x, DOORWAY.z0], [[START, RECESS_TOP, STONE]], [-345.85, -344.4].map((z) => ({ ...glassDoor(z, 1.3, 2.4), reveal: STONE })));
  b.flat('paving', rectangle(DOORWAY.x, N, DOORWAY.z0, DOORWAY.z1), 0.03);
  for (const [p, q] of [[corner, [BASE_WEST.x, BASE_WEST.z]], [[BASE_WEST.x, BASE_WEST.z], [BASE_WEST.x, WEST]]]) {
    wall(b, p, q, low);
    courses(b, COURSE, p, q, BASE_COURSES);
  }

  // The return to the stair block, with its glazed strip
  wall(b, [NE.x, NE.z], from, [base, ...banded(BASE, TOP)], [tallStrip(NE.x, -226.4)]);
  courses(b, COURSE, [NE.x, NE.z], from, BASE_COURSES);
}

// ---------- the stair and the east side ----------
const STAIR = { z0: -308.6, x0: -230, foot: 3, top: 22.4, floors: [7.8, 12.7, 17.6] };

// The stair's glass on one of its two walls: four stacks of four rows
function stairGlass(lo, hi, across, cornerBar, ends) {
  const edges = [STAIR.foot, ...STAIR.floors, STAIR.top];
  const rows = edges.slice(1).flatMap((top, i) => [1, 2, 3].map((k) => edges[i] + ((top - edges[i]) * k) / 4));
  return glazed(lo, hi, STAIR.foot, STAIR.top, {
    across, rows, depth: 0.08, reveal: BAR, ...ends,
    bars: [[...cornerBar, STAIR.foot, STAIR.top, BAR], ...STAIR.floors.map((y) => [lo, hi, y - 0.15, y + 0.15, PALE, 0.05])],
  });
}

function eastSide(b) {
  const zones = banded(START, EAST_TOP, [BASE, ...BANDS]), over = [[ROOF - LAP, EAST_TOP, BRICK]], { inner, step, stepX, z } = EAST;
  // The main block's narrow east end, over the terrace and then down to the yard
  wall(b, [S, SE.z], [TERRACE.end, SE.z], banded(BASE - LAP, TOP));
  wall(b, [TERRACE.end, SE.z], [SE.x, SE.z], banded(START, TOP, [BASE, ...BANDS]), [tallStrip(TERRACE.end, SE.x)], { u: TERRACE.end - S });
  // The east block, from the south round to the north
  wall(b, [SE.x, inner], [SE.x, SE.z], over);
  wall(b, [SE.x, SE.z], [SE.x, step], zones);
  wall(b, [SE.x, step], [stepX, step], zones);
  wall(b, [stepX, step], [stepX, z], zones);
  const recess = { lo: SLOT.x0, hi: SLOT.x1, y0: START, y1: ROOF, depth: z - SLOT.z, fill: null, reveal: BRICK };
  wall(b, [stepX, z], [SLOT.x1, z], zones, [metalDoor(-242.8), recess]);
  wall(b, [SLOT.x0, SLOT.z], [SLOT.x1, SLOT.z], banded(START, ROOF, [BASE, ...BANDS]), [
    metalDoor(-235.8), metalDoor(-238.4), // two columns of narrow windows: a guess
    ...[6.1, 10.9, 15.7, 20.5].flatMap((sill) => [-238.65, -236.6].map((lo) => ({ ...brickWindow(lo, 0.7, sill, 2.4), depth: 0.15 }))),
  ]);
  const corner = [NE.x, z], mitre = [-1, -1]; // the glass turns the corner
  wall(b, [SLOT.x1, z], corner, zones, [stairGlass(STAIR.x0, NE.x, 1, [NE.x - 0.05, NE.x], { openEnd: true })], { inB: mitre });
  wall(b, corner, [NE.x, NE.z], zones, [stairGlass(STAIR.z0, z, 2, [z - 0.05, z], { openStart: true })], { u: NE.x - SLOT.x1, inA: mitre });
  ledge(b, STONE, [STAIR.x0, z], [NE.x + 0.06, z], 2.9, STAIR.foot, 0.06);
  ledge(b, STONE, corner, [NE.x, STAIR.z0], 2.9, STAIR.foot, 0.06);
  wall(b, [NE.x, NE.z], [NE.x, inner], over);
  // What shows of its west side beside the roof plant
  wall(b, [NE.x, inner], [PLANT[1].x1, inner], over);
  wall(b, [PLANT[1].x0, inner], [SE.x, inner], over);
  b.flat(FLAT, EAST_PLAN, EAST_TOP);
}

// ---------- south ----------
const SOUTH_PAIRS = [0, 1, 2, 3, 4].map((i) => -340.7 + 6.45 * i);
const SOUTH_PIERS = [-342.1, -335.65, -329.2, -322.9, -316.4, -310];
const FRAMED_BAYS = [[-354.46, -348.6], [-347.8, -343.4]];

function southSide(b) {
  const from = [S, SW.z], mid = [S, FRAMED], to = [S, SE.z];
  // The arcade's back wall
  wall(b, from, [S, TERRACE.closed], [[START, DECK, BRICK]], [-347.6, -345.7, -338.4, -328.5].map((z) => glassDoor(z)));
  // The stone-framed bays
  const tiers = [[DECK, BANDS[0] - 0.3], [BANDS[0], BANDS[1] - 0.3], [BANDS[1], BANDS[2] - 0.3], [BANDS[2], 23.5]];
  const pairs = tiers.flatMap(([foot, top]) => FRAMED_BAYS.flatMap(([lo, hi]) => framedPair(lo, hi, foot, top, 0.3)));
  wall(b, from, mid, [[DECK, TOP, STONE]], pairs);
  courses(b, COURSE, from, mid, every(5.1, 23, 0.6), pairs);
  for (const top of BANDS) ledge(b, STONE, from, mid, top - 0.3, top, 0.12);
  // Brick with window pairs, and the clerestory
  const windows = SOUTH_PAIRS.flatMap((lo) => [6, 10.7, 15.4].flatMap((sill) => [0, 2.4].map((d) => brickWindow(lo + d, 1.45, sill, 2.45, [1.75]))));
  const lights = between(SOUTH_PIERS).map((r) => clerestory(r));
  wall(b, mid, to, stoneTopped(DECK), [...windows, ...lights]);
  courses(b, COURSE, mid, to, [20.8, 21.4, 22], lights);
}

// ---------- terrace, arcade and porch ----------
const ROOM_WINDOWS = [[-321.47, -319.75], [-319.04, -317.32], [-315.08, -313.36], [-312.64, -310.9]];
const PILASTERS = [[-322.45, -321.65], [-319.7, -319.09], [-316.7, -315.7], [-313.31, -312.69], [-310.7, -309.8]];
const EDGE = 0.25; // the terrace parapet's thickness

function stonePier(b, { x0, x1, z0, z1 }, top = SOFFIT) {
  b.box(STONE, x0, x1, START, top, z0, z1, { skip: 'top' });
  for (const [p, q] of [[[x0, z0], [x0, z1]], [[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]]]) courses(b, COURSE, p, q, every(0.7, 3.5, 0.7));
}

function terrace(b) {
  const { x, z0, z1, closed, end } = TERRACE, inner = z1 - EDGE;
  // The closed room at the east end
  const zones = [[START, SOFFIT, BRICK]];
  wall(b, [S, closed], [x, closed], zones);
  wall(b, [x, closed], [x, z1], zones, ROOM_WINDOWS.map((r) => glazed(...r, 0.6, 3.7, { across: 2, rows: [3], depth: 0.2 })));
  wall(b, [x, z1], [end, z1], zones);
  wall(b, [end, z1], [end, SE.z], [...zones, [SOFFIT, BASE, STONE]]);
  for (const [a, c] of PILASTERS) {
    b.box(STONE, x - 0.08, x, START, SOFFIT, a, c, { skip: 'right top' });
    courses(b, COURSE, [x - 0.08, a], [x - 0.08, c], every(0.7, 3.5, 0.7));
  }
  for (const r of ARCADE_PIERS) stonePier(b, r);

  // The slab, and the parapet with its one brick course; a solid stone end beside the main block
  b.flat(PALE, rectangle(x, S, z0, closed), SOFFIT, -1);
  b.flat('paving', rectangle(x + EDGE, S + 0.3, z0, inner), DECK); // on under the lowest windows' recesses
  b.flat('paving', rectangle(x, S, z0, closed), 0.03);
  b.box(STONE, x, x + EDGE, SOFFIT, BASE, z0, z1, { skip: 'back', topLayer: COPING });
  b.box(STONE, x + EDGE, S, SOFFIT, BASE, inner, z1, { skip: 'left right', topLayer: COPING });
  b.box(STONE, S, end, SOFFIT, BASE, SE.z, z1, { skip: 'back right', topLayer: COPING });
  courses(b, COURSE, [x, z0], [x, z1], [4.7]);
  courses(b, COURSE, [x, z1], [end, z1], [4.7]);
  // The pilasters' tops stand 8 cm before the slab
  for (const [a, c] of PILASTERS) b.quad(STONE, [x - 0.08, SOFFIT, a], [x - 0.08, SOFFIT, c], [x, SOFFIT, c], [x, SOFFIT, a], [0, 1, 0]);
}

function porch(b) {
  const { x0, x1, z0, z1 } = PORCH;
  for (const r of PORCH_PIERS) stonePier(b, r);
  b.box(STONE, x0, x1, SOFFIT, BASE, z0, z1, { skip: 'front', bottom: true, topLayer: COPING });
  b.quad(STONE, [x0, SOFFIT, z1], [TERRACE.x, SOFFIT, z1], [TERRACE.x, BASE, z1], [x0, BASE, z1], [0, 0, 1]);
  b.quad(STONE, [TERRACE.x, DECK, z1], [x1, DECK, z1], [x1, BASE, z1], [TERRACE.x, BASE, z1], [0, 0, 1]); // over the terrace
  for (const [p, q] of [[[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]], [[x0, z1], [TERRACE.x, z1]], [[x1, z1], [x1, z0]]]) courses(b, COURSE, p, q, [4.7]);
  b.flat('paving', rectangle(x0, x1, z0, z1), 0.03);
  // One rail round the porch roof beside the building and on along the terrace
  const line = TERRACE.x + 0.12, west = z0 + 0.12, east = TERRACE.z1 - 0.12;
  railing(b, METAL, [[x1 - 0.12, z1 - 0.05], [x1 - 0.12, west], [line, west], [line, east], [TERRACE.end - 0.12, east]], BASE, RAIL_TOP);
}

// ---------- the service yard ----------
const YARD_DOOR = [-255.4, -253.9];

function yard(b) {
  const { x0, x1, z1, thick: t } = YARD, west = TERRACE.z1, top = YARD_TOP - 0.07;
  const [lo, hi] = YARD_DOOR, mid = (lo + hi) / 2, head = 4.1;
  const door = {
    lo, hi, y0: START, y1: head, depth: 0.06, fill: METAL, reveal: BAR,
    bars: [
      [mid - 0.015, mid + 0.015, START, head, BAR, 0.02], [lo, hi, 2.28, 2.32, BAR, 0.02],
      [lo + 0.12, mid - 0.1, 0.35, 1.95, BAR, 0.02], [mid + 0.1, hi - 0.12, 0.35, 1.95, BAR, 0.02], // louvers
    ],
  };
  const outside = [[START, top, BRICK]], inside = [[YARD_FLOOR - LAP, top, BRICK]];
  wall(b, [x0, west], [x0, z1], outside);
  wall(b, [x0, z1], [x1, z1], outside, [door]);
  wall(b, [x1, z1], [x1, EAST.z], outside);
  wall(b, [x0 + t, z1 - t], [x0 + t, west], inside);
  wall(b, [x1 - t, z1 - t], [x0 + t, z1 - t], inside);
  wall(b, [x1 - t, EAST.z], [x1 - t, z1 - t], inside);
  wall(b, [x1, EAST.z], [x1 - t, EAST.z], inside);
  for (const y of [0.85, 1.3]) { // two brick courses standing out
    ledge(b, BRICK, [x0, west], [x0, z1 + 0.03], y, y + 0.1, 0.03);
    ledge(b, BRICK, [x0, z1], [lo, z1], y, y + 0.1, 0.03);
    ledge(b, BRICK, [hi, z1], [x1, z1], y, y + 0.1, 0.03);
    ledge(b, BRICK, [x1, z1 + 0.03], [x1, EAST.z], y, y + 0.1, 0.03);
  }
  const o = 0.04; // the dark metal cap
  b.box(BAR, x0 - o, x0 + t + o, top, YARD_TOP, west, z1 + o, { bottom: true });
  b.box(BAR, x0 + t + o, x1 + o, top, YARD_TOP, z1 - t - o, z1 + o, { bottom: true, skip: 'left' });
  b.box(BAR, x1 - t - o, x1 + o, top, YARD_TOP, EAST.z, z1 - t - o, { bottom: true, skip: 'front' });
  b.flat(FLAT, YARD_PLAN, YARD_FLOOR);
}

// ---------- roof ----------
const ROOF_EDGES = [ // each point, with the parapet along the edge after it (null: the taller east block)
  [S, SW.z, TOP, BRICK], [S, SE.z, TOP, BRICK], [SE.x, SE.z, null], [SE.x, EAST.inner, null], [NE.x, EAST.inner, null],
  [NE.x, NE.z, TOP, BRICK], [N, NE.z, TOP, BRICK],
  [N, BAY.z1, HIGH, STONE], [BAY.x1, BAY.z1, HIGH, STONE], [BAY.x1, BAY.z0, HIGH, STONE], [BAY.x0, BAY.z0, HIGH, STONE],
  [BAY.x0, WEST, TOP, BRICK], [CURVE_N, WEST, HIGH, STONE], ...ARC.map((p) => [...p, HIGH, STONE]),
  [CURVE_S, PIER_Z, TOP, BRICK], [SW.x, PIER_Z, TOP, BRICK], [SW.x, SW.z, TOP, STONE],
];

function roof(b) {
  parapets(b, ROOF_EDGES, ROOF, PARAPET, FLAT, COPING);
  const [west, middle] = PLANT, low = ROOF - LAP;
  const upright = (z, x0, x1, y0, y1, out) => b.quad(BRICK, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, out]);
  b.box(BRICK, west.x0, west.x1, low, PLANT_WEST, west.z0, west.z1, { skip: 'front', topLayer: FLAT });
  upright(west.z1, middle.x1, west.x1, low, PLANT_WEST, 1); // the end that stands north of the middle block
  b.box(BRICK, middle.x0, middle.x1, low, PLANT_MIDDLE, middle.z0, middle.z1, { skip: 'front back', topLayer: FLAT });
  upright(middle.z0, middle.x0, middle.x1, PLANT_WEST, PLANT_MIDDLE, -1);
  upright(middle.z1, middle.x0, middle.x1, EAST_TOP, PLANT_MIDDLE, 1);
  for (const z of [-340.5, -334, -327.5]) b.flat('offWhite', rectangle(-247.7, -241.2, z, z + 4.6), PLANT_MIDDLE + 0.03); // three pale squares in the aerial
}

// ---------- walking ----------
const MAIN_PLAN = [ // the main block on the ground, without the recess under the curve and the north doorway
  [S, SW.z], [S, SE.z], [SE.x, SE.z], [SE.x, EAST.inner], [NE.x, EAST.inner], [NE.x, NE.z], [N, NE.z],
  [N, DOORWAY.z1], [DOORWAY.x, DOORWAY.z1], [DOORWAY.x, DOORWAY.z0], [N, DOORWAY.z0],
  [N, BASE_WEST.z], [BASE_WEST.x, BASE_WEST.z], [BASE_WEST.x, WEST], [JAMB_X, WEST], ...ARC.slice(JAMB),
  [CURVE_S, PIER_Z], [SW.x, PIER_Z], [SW.x, SW.z],
];
const EAST_PLAN = [
  [SE.x, EAST.inner], [SE.x, EAST.step], [EAST.stepX, EAST.step], [EAST.stepX, EAST.z], [NE.x, EAST.z], [NE.x, EAST.inner],
];
const ROOM_PLAN = [ // the closed end of the terrace
  [TERRACE.x, TERRACE.closed], [TERRACE.x, TERRACE.z1], [TERRACE.end, TERRACE.z1], [TERRACE.end, SE.z], [S, SE.z], [S, TERRACE.closed],
];
const YARD_PLAN = [
  [YARD.x0, TERRACE.z1], [YARD.x0, YARD.z1], [YARD.x1, YARD.z1], [YARD.x1, EAST.step], [SE.x, EAST.step], [SE.x, SE.z], [TERRACE.end, SE.z], [TERRACE.end, TERRACE.z1],
];
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);
const ARCADE_PLAN = rectangle(TERRACE.x, S, TERRACE.z0, TERRACE.closed);
const DOORWAY_PLAN = rectangle(DOORWAY.x, N, DOORWAY.z0, DOORWAY.z1);

function collision(b) {
  const box = ({ x0, x1, z0, z1 }, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const { x, z0, z1 } = TERRACE, [west, middle] = PLANT;
  const column = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2).map((a) => [COLUMN.x + Math.cos(a) * COLUMN.r, COLUMN.z + Math.sin(a) * COLUMN.r]);
  return [
    ringSolid(b, MAIN_PLAN, -Infinity, TOP),
    ringSolid(b, EAST_PLAN, -Infinity, EAST_TOP), // over the shallow recess in its east wall
    ringSolid(b, ROOM_PLAN, -Infinity, DECK),
    ringSolid(b, YARD_PLAN, -Infinity, YARD_TOP), // shut: solid all through
    ringSolid(b, column, -Infinity, ENTRY),
    ...[...PORCH_PIERS, ...ARCADE_PIERS].map((r) => box(r, -Infinity, SOFFIT)),
    // Overhead only
    ringSolid(b, ENTRANCE_PLAN, ENTRY, HIGH),
    ringSolid(b, DOORWAY_PLAN, RECESS_TOP, TOP),
    box(BAY, BAY_FOOT, HIGH),
    ringSolid(b, ARCADE_PLAN, SOFFIT, DECK),
    box(PORCH, SOFFIT, BASE),
    boxSolid(b, x, x + EDGE, z0, z1, DECK, BASE), // the terrace's parapet
    box(west, ROOF, PLANT_WEST), box(middle, ROOF, PLANT_MIDDLE),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Tutor Hall, ${name}`, from, to, 0, kind);
  const behind = (COLUMN.z + COLUMN.r + WEST) / 2, aisle = (ARCADE_PIERS[0].x1 + S) / 2;
  const porchGap = (PORCH_PIERS[1].z1 + PORCH_PIERS[2].z0) / 2;
  return [
    go('west entrance recess', [-235, -362], [-235, -358.4]),
    go('behind the entrance column', [-230.4, behind], [-234, behind]),
    go('niche north of the entrance', [-230.2, -362], [-230.2, -358.4]),
    go('porch, from the south', [-262.6, -356.6], [-255.2, -356.6]),
    go('between the porch\'s rear piers', [-255.4, porchGap], [-251.6, porchGap]),
    go('from the porch into the arcade', [-255.5, -357], [-255.2, -353]),
    go('along the arcade', [aisle, -354.4], [aisle, -323.3]),
    ...ARCADE_PIERS.slice(1).map((r, i) => go(`arcade, bay ${i + 1}`, [-257.8, (ARCADE_PIERS[i].z1 + r.z0) / 2], [aisle, (ARCADE_PIERS[i].z1 + r.z0) / 2])),
    go('north door recess', [-222, -345.1], [-224.6, -345.1]),
    go('west main door', [MAIN_DOOR, -358.6], [MAIN_DOOR, -356.5], 'blocked'),
    go('curved wall', [-243, -361.8], [-243, -359], 'blocked'),
    go('an arcade door', [aisle, -338.4], [-252, -338.4], 'blocked'),
    go('a north door', [-224.4, -345.85], [-226.4, -345.85], 'blocked'),
    go('an east door', [-242.8, -304], [-242.8, -306.5], 'blocked'),
    go('yard door', [-254.65, -302], [-254.65, -304.5], 'blocked'),
  ];
}

export function buildTutorHall({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  for (const part of [curvedBay, westEntrance, brickPier, stoneBay, northSide, eastSide, southSide, terrace, porch, yard, roof]) part(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const [main, east, room, yardRing, entrance, doorway, arcade, porchRing, bay] = [
    MAIN_PLAN, EAST_PLAN, ROOM_PLAN, YARD_PLAN, ENTRANCE_PLAN, DOORWAY_PLAN, ARCADE_PLAN, plan(PORCH), plan(BAY),
  ].map(scene);
  const covered = [
    { height: ENTRY, ring: entrance }, { height: SOFFIT, ring: porchRing }, { height: SOFFIT, ring: arcade }, { height: RECESS_TOP, ring: doorway },
    ...OVERHANGS.map((r) => ({ height: BAY_FOOT, ring: scene(rectangle(...r)) })),
  ];
  return {
    height: PLANT_MIDDLE,
    collision: collision(b),
    // First the solid ground plan, so no surveyed tree stands inside; then the real roofs; then the soffits
    roofs: [
      ...[main, east, room, yardRing].map((ring) => ({ height: 0.1, ring })),
      ...[main, entrance, doorway, bay].map((ring) => ({ height: ROOF, ring })),
      { height: EAST_TOP, ring: east },
      { height: PLANT_WEST, ring: scene(plan(PLANT[0])) }, { height: PLANT_MIDDLE, ring: scene(plan(PLANT[1])) },
      { height: DECK, ring: room }, { height: DECK, ring: arcade }, { height: BASE, ring: porchRing }, { height: YARD_TOP, ring: yardRing },
      ...covered,
    ],
    ceilings: covered,
    paved: [entrance, doorway, arcade, porchRing], // no grass or trees on the covered floors
    passages: passages(b),
    minimap: [main, east, room, yardRing, entrance, doorway, arcade, porchRing],
  };
}
