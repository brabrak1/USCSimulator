// Parkside Apartments I (USC code PKS): two six-storey slabs set at right
// angles. On all four long sides floors 2 to 6 stand about 2 m out over an
// open arcade, in a pale concrete frame of columns, floor bands and diagonal
// braces. The ends are plain brick, three of them with an open stair behind a
// tall curved concrete fin, and a five-level glass bridge joins the slabs.
//   * measured: the plan (USC's footprint gives the cores, columns, middle
//     piers, fins and doors) and the roofs (LiDAR: 19.8 m, penthouse 23.4 m);
//   * from an aerial photograph: the bridge, the canopy, the penthouse, vents;
//   * from street photographs, about 0.4 m: every other height, and how far
//     each layer of the long faces stands out from the core.
// Guesses:
//   * the west wall of the east wing (brick like the other ends), the bridge's
//     south side (like its north side), the east wing's ground floor to the south;
//   * the upper window wall's place (1.35 m out, give or take 0.3);
//   * the same V of braces on every storey, the ground floor's included;
//   * the stairs' layout, the gates that shut them off at the ground, the
//     doors' looks, the canopy's height and posts, the size of the vents.
// Adjusted so that the building closes: the east wing's north core wall is
// 5 cm further south than surveyed, the bridge reaches both walls, the fins'
// plan runs back to the brick, and the beam ends are 2 cm deeper than the slab.
// Left out: the bins enclosure, ramps, bike racks, planters, banner, the plaque
// on the north fin, and the garden wall. All doors are shut; ground is y = 0.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under a door
const SOFFIT = 2.9; // underside of the upper floors
const BANDS = [[2.9, 3.95], [6.1, 7.15], [9.3, 10.35], [12.5, 13.55], [15.7, 16.75]];
const SLAB = [19.3, 19.8]; // the roof slab
const ROOF = SLAB[1];
const BEAM = [19.28, 20.0]; // the beam ends over the columns
const TOP = 23.4; // the penthouse

// ---------- the long faces ----------
// Each is drawn in its own coordinates: c along the wall (campus-grid x for the
// west wing, z for the east wing) and t, meters out from the core's face.
const UPPER = 1.35, MID_PIER = [1.0, 2.0], BAND = 2.05, COLUMN = [1.45, 2.25], EDGE = 2.3, BEAM_END = [1.6, 2.8], BRACE = [1.5, 1.9];
const COLUMN_HALF = 0.2, PIER_HALF = 0.205, BEAM_HALF = 0.225;
const CUT = 0.35; // the bands' lower corners, beside the columns
const END_BLOCK = 0.9; // how far the bands run on past the end columns

const A = { // the west wing, along x
  axis: 'x', c0: -375.4, c1: -321.35, k0: -354.7, k1: -344.0, // k: its two long core faces
  frames: [-375.55, -367.73, -360.0, -352.25, -344.5, -336.8, -329.0, -321.2],
  piers: [-356.1, -348.4], middle: -352.25,
};
const B = { // the east wing, along z
  axis: 'z', c0: -334.85, c1: -288.45, k0: -340.0, k1: -329.4,
  frames: [-334.95, -327.16, -319.4, -311.69, -303.98, -296.25, -288.35],
  piers: [-315.55, -307.85], middle: -311.69,
};
const PENTHOUSE = { x0: -345.0, x1: -329.3, z0: -353.4, z1: -345.2 };

// The bridge, its floors, and the blank brick panel and utility block beside it
const BRIDGE = { x0: -337.3, x1: -334.7, underside: 3.6, floors: [3.725, 7.05, 10.2, 13.4, 16.5], roof: 19.6, rail: 20.6 };
const PANEL = { c0: -335.1, c1: -328.95, t: 1.8 };
const UTILITY = { c0: -335.1, c1: -329.2, t: 1.7, doors: [-334.0, -330.0] };

// line: the core face; o: which way is out (+1 or -1 on the other axis);
// upper, ground: the stretches with a window wall; doors: from USC's entrance points
const full = ({ c0, c1 }) => [[c0, c1]];
const face = (wing, line, o, more) => ({ wing, axis: wing.axis, line, o, upper: full(wing), ground: full(wing), ...more });
const A_WEST = face(A, A.k0, -1, { doors: [-340.6, -324.9], main: -333.7 });
const A_EAST = face(A, A.k1, 1, {
  doors: [-371.7, -365.3, -358.7, -353.3, -346.3, -339.7, -324.8],
  upper: [[A.c0, BRIDGE.x0], [PANEL.c1, A.c1]], ground: [[A.c0, UTILITY.c0], [UTILITY.c1, A.c1]], bridged: true,
});
const B_SOUTH = face(B, B.k0, -1, { doors: [-331.9, -324.2, -317.2, -310.9, -305.05, -298.1, -291.35] });
const B_NORTH = face(B, B.k1, 1, { doors: [-331.45, -330.4, -294.2] });
const FACES = [A_WEST, A_EAST, B_SOUTH, B_NORTH];
const BRIDGE_COLUMN = -336.8, BRIDGE_BAY = 5; // on A_EAST: the column under the bridge, and the bay the panel fills

// A point of a face, and a direction in its coordinates, in the Builder's meters
const at = (f, c, y, t) => (f.axis === 'x' ? [c, y, f.line + f.o * t] : [f.line + f.o * t, y, c]);
const vec = (f, c, y, t) => (f.axis === 'x' ? [c, y, f.o * t] : [f.o * t, y, c]);
const plan = (f, c, t) => { const [x, , z] = at(f, c, 0, t); return [x, z]; };
const strip = (f, c0, c1, t0, t1) => { const [ax, az] = plan(f, c0, t0), [bx, bz] = plan(f, c1, t1); return rectangle(Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz)); };

// An upright rectangle facing out, at distance t
const panel = (b, layer, f, c0, c1, y0, y1, t) => b.quad(layer, at(f, c0, y0, t), at(f, c1, y0, t), at(f, c1, y1, t), at(f, c0, y1, t), vec(f, 0, 0, 1));

// A box on a face. skip: any of 'in out low high top' (low, high: its ends along c)
function block(b, layer, f, c0, c1, y0, y1, t0, t1, { skip = '', bottom = false } = {}) {
  const no = (name) => skip.includes(name);
  if (!no('out')) panel(b, layer, f, c0, c1, y0, y1, t1);
  if (!no('in')) b.quad(layer, at(f, c0, y0, t0), at(f, c1, y0, t0), at(f, c1, y1, t0), at(f, c0, y1, t0), vec(f, 0, 0, -1));
  for (const [name, c, n] of [['low', c0, -1], ['high', c1, 1]]) {
    if (!no(name)) b.quad(layer, at(f, c, y0, t0), at(f, c, y0, t1), at(f, c, y1, t1), at(f, c, y1, t0), vec(f, n, 0, 0));
  }
  for (const [draw, y, n] of [[!no('top'), y1, 1], [bottom, y0, -1]]) {
    if (draw) b.quad(layer, at(f, c0, y, t0), at(f, c1, y, t0), at(f, c1, y, t1), at(f, c0, y, t1), [0, n, 0]);
  }
}

// wall() on a face, with its openings placed by c. It wants its ends left to right as seen from outside.
function faceWall(b, layer, f, c0, c1, t, y0, y1, openings = []) {
  const rising = f.axis === 'x' ? f.o > 0 : f.o < 0;
  const [from, to] = rising ? [c0, c1] : [c1, c0];
  wall(b, layer, plan(f, from, t), plan(f, to, t), y0, y1, openings.map((o) => ({ ...o, at: Math.abs(o.c - from) })));
}

// ---------- windows and doors ----------
const WINDOW = { w: 2.3, h: 1.25, depth: 0.12, fill: 'glass', reveal: 'darkFrame' };
const LIGHT = 0.6, BAR = 0.03; // half the wide middle light, half a bar
const SILL = 0.85; // of the upper windows, above the top of the band below them
const GROUND_SILL = 1.05;
const DOOR = { y: 0, w: 0.95, h: 2.1, depth: 0.1, fill: 'door', reveal: 'castStone' };
const MAIN_DOOR = { y: 0, w: 1.7, h: 2.2, depth: 0.1, fill: 'glassLight', reveal: 'darkFrame', bars: { across: 2, up: 1 }, barLayer: 'darkFrame' };
const CLEAR = 0.2, SHIFT = 1.9; // between a window and its neighbors; the furthest one may move to get it

// Two windows a bay
const windowCenters = (f) => f.wing.frames.slice(0, -1).flatMap((c) => [c + 2.1, c + 5.6]);

// The middle light and the bars, over the dark glass that wall() sets
function lights(b, f, c, y, t) {
  panel(b, 'glassLight', f, c - LIGHT, c + LIGHT, y, y + WINDOW.h, t - WINDOW.depth + 0.015);
  for (const m of [c - LIGHT, c + LIGHT]) panel(b, 'darkFrame', f, m - BAR, m + BAR, y, y + WINDOW.h, t - WINDOW.depth + 0.03);
}

// The ground floor's openings in one stretch of wall. A window too near a
// door moves just clear of it, or is dropped where there is no room.
function groundOpenings(f, [c0, c1]) {
  const inside = (c) => c > c0 && c < c1;
  const doors = [...f.doors.map((c) => ({ ...DOOR, c })), ...(f.main ? [{ ...MAIN_DOOR, c: f.main }] : [])].filter((d) => inside(d.c));
  const reach = (d) => (d.w + WINDOW.w) / 2 + CLEAR;
  const windows = [];
  for (const c of windowCenters(f).filter(inside)) {
    const fits = (p) => Math.abs(p - c) <= SHIFT && p - WINDOW.w / 2 > c0 + CLEAR && p + WINDOW.w / 2 < c1 - CLEAR
      && [...doors, ...windows].every((o) => Math.abs(p - o.c) >= reach(o) - 1e-6);
    const place = [c, ...doors.flatMap((d) => [d.c - reach(d), d.c + reach(d)])].filter(fits).sort((p, q) => Math.abs(p - c) - Math.abs(q - c))[0];
    if (place !== undefined) windows.push({ ...WINDOW, y: GROUND_SILL, c: place });
  }
  return { doors, windows };
}

// ---------- the ground floor ----------
function groundFloor(b, f) {
  for (const run of f.ground) {
    const { doors, windows } = groundOpenings(f, run);
    faceWall(b, 'limestone', f, ...run, 0, START, SOFFIT, [...doors, ...windows]);
    for (const { c } of windows) {
      lights(b, f, c, GROUND_SILL, 0);
      panel(b, 'castStone', f, c - WINDOW.w / 2, c + WINDOW.w / 2, 0.1, GROUND_SILL - 0.1, 0.015);
    }
    b.flat('offWhite', strip(f, ...run, 0, UPPER), SOFFIT, -1); // the arcade's ceiling
  }
}

// ---------- the frame ----------
const isEnd = (f, c) => c === f.wing.frames[0] || c === f.wing.frames.at(-1);
const underBridge = (f, c) => Boolean(f.bridged) && c === BRIDGE_COLUMN;

function columns(b, f) {
  for (const c of f.wing.frames) {
    const c0 = c - COLUMN_HALF, c1 = c + COLUMN_HALF, end = isEnd(f, c);
    block(b, 'offWhite', f, c0, c1, START, SOFFIT, ...COLUMN, { skip: 'top' });
    // Above the soffit they run back to the window wall. The end ones show their backs and tops.
    block(b, 'offWhite', f, c0, c1, SOFFIT, underBridge(f, c) ? BRIDGE.underside : SLAB[0], UPPER, COLUMN[1], { skip: end ? '' : 'in top', bottom: true });
    if (!underBridge(f, c)) block(b, 'offWhite', f, c - BEAM_HALF, c + BEAM_HALF, ...BEAM, ...BEAM_END, { bottom: true });
  }
}

// One band between two columns. cut0, cut1: whether each lower corner is cut off
function band(b, f, c0, c1, [y0, y1], cut0, cut1) {
  const k0 = cut0 ? CUT : 0, k1 = cut1 ? CUT : 0;
  const edge = [[c0, y0 + k0], [c0 + k0, y0], [c1 - k1, y0], [c1, y0 + k1], [c1, y1], [c0, y1]];
  const p = ([c, y], t = BAND) => at(f, c, y, t), out = vec(f, 0, 0, 1);
  b.quad('offWhite', p(edge[1]), p(edge[2]), p([c1 - k1, y1]), p([c0 + k0, y1]), out);
  if (cut0) b.quad('offWhite', p(edge[0]), p(edge[1]), p([c0 + k0, y1]), p(edge[5]), out);
  if (cut1) b.quad('offWhite', p(edge[2]), p(edge[3]), p(edge[4]), p([c1 - k1, y1]), out);
  const across = (i, j, n) => b.quad('offWhite', p(edge[i], UPPER), p(edge[j], UPPER), p(edge[j]), p(edge[i]), n);
  if (cut0) across(0, 1, vec(f, -1, -1, 0));
  across(1, 2, [0, -1, 0]);
  if (cut1) across(2, 3, vec(f, 1, -1, 0));
  across(4, 5, [0, 1, 0]);
}

function bands(b, f) {
  const { frames } = f.wing;
  BANDS.forEach((ys, level) => {
    for (let i = 0; i < frames.length - 1; i++) {
      if (f.bridged && i === BRIDGE_BAY) continue;
      // Above the lowest one, the band beside the bridge stops against its glass
      const stopped = f.bridged && i === BRIDGE_BAY - 1 && level > 0;
      band(b, f, frames[i] + COLUMN_HALF, stopped ? BRIDGE.x0 : frames[i + 1] - COLUMN_HALF, ys, true, !stopped);
    }
    const low = frames[0] - COLUMN_HALF, high = frames.at(-1) + COLUMN_HALF;
    block(b, 'offWhite', f, low - END_BLOCK, low, ...ys, ...COLUMN, { skip: 'high', bottom: true });
    block(b, 'offWhite', f, high, high + END_BLOCK, ...ys, ...COLUMN, { skip: 'low', bottom: true });
  });
}

// Each storey's free height between its bands: [bottom, top]
const STOREYS = [[START, SOFFIT], ...BANDS.map(([, y], i) => [y, BANDS[i + 1]?.[0] ?? SLAB[0]])];

// The braces of one storey: from the top of a middle pier down to the foot of the central column
const BRACE_SIZE = 0.35;
function braceLine(f, pier, [low, high]) {
  const { middle } = f.wing, y0 = Math.max(low, 0), side = Math.sign(pier - middle);
  const foot = middle + side * COLUMN_HALF, head = pier - side * PIER_HALF, run = Math.abs(head - foot);
  const h = BRACE_SIZE * Math.hypot(1, (high - y0) / run); // its upright thickness
  return { foot, head, y0, y1: high - h, h, side, run };
}

function braces(b, f) {
  STOREYS.forEach((storey, level) => {
    for (const pier of f.wing.piers) {
      block(b, 'offWhite', f, pier - PIER_HALF, pier + PIER_HALF, ...storey, level ? UPPER : MID_PIER[0], MID_PIER[1], { skip: level ? 'in top' : 'top' });
      const { foot, head, y0, y1, h, side, run } = braceLine(f, pier, storey), [t0, t1] = BRACE;
      const side4 = (t, n) => b.quad('offWhite', at(f, foot, y0, t), at(f, head, y1, t), at(f, head, y1 + h, t), at(f, foot, y0 + h, t), vec(f, 0, 0, n));
      side4(t1, 1);
      side4(t0, -1);
      for (const [up, n] of [[h, 1], [0, -1]]) {
        b.quad('offWhite', at(f, foot, y0 + up, t0), at(f, head, y1 + up, t0), at(f, head, y1 + up, t1), at(f, foot, y0 + up, t1), vec(f, -side * (y1 - y0) * n, run * n, 0));
      }
    }
  });
}

// ---------- the upper window walls ----------
function windowWalls(b, f) {
  BANDS.forEach(([y0, y1], level) => {
    const y = y1 + SILL, top = BANDS[level + 1]?.[0] ?? SLAB[0];
    for (const [c0, c1] of f.upper) {
      const centers = windowCenters(f).filter((c) => c - WINDOW.w / 2 > c0 && c + WINDOW.w / 2 < c1);
      faceWall(b, 'stuccoPale', f, c0, c1, UPPER, y0, top, centers.map((c) => ({ ...WINDOW, y, c })));
      for (const c of centers) lights(b, f, c, y, UPPER);
    }
  });
}

// ---------- ends and roofs ----------
function ends(b, wing) {
  const { axis, c0, c1, k0, k1 } = wing;
  const p = (c, y, k) => (axis === 'x' ? [c, y, k] : [k, y, c]);
  for (const [c, n] of [[c0, -1], [c1, 1]]) {
    const out = axis === 'x' ? [n, 0, 0] : [0, 0, n];
    b.quad('parksideBrick', p(c, START, k0), p(c, START, k1), p(c, ROOF, k1), p(c, ROOF, k0), out);
    for (const [a, e] of [[k0 - UPPER, k0], [k1, k1 + UPPER]]) b.quad('stuccoPale', p(c, SOFFIT, a), p(c, SOFFIT, e), p(c, SLAB[0], e), p(c, SLAB[0], a), out);
  }
}

const core = ({ axis, c0, c1, k0, k1 }) => (axis === 'x' ? { x0: c0, x1: c1, z0: k0, z1: k1 } : { x0: k0, x1: k1, z0: c0, z1: c1 });
const ringOf = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);
// The upper floors, to the outside of the columns
const outline = ({ axis, frames, k0, k1 }) => {
  const c0 = frames[0] - COLUMN_HALF, c1 = frames.at(-1) + COLUMN_HALF;
  return core({ axis, c0, c1, k0: k0 - COLUMN[1], k1: k1 + COLUMN[1] });
};

// Vents, placed from the aerial photograph; their size is a guess
const VENTS = [
  [-351.3, -349.5], [-360.3, -347.5], [-368.1, -353.0], [-368.1, -346.6],
  [-332.4, -325.8], [-338.5, -325.8], [-333.2, -318.0], [-338.5, -310.1], [-333.2, -302.6], [-331.9, -294.7], [-338.5, -294.7],
];
const VENT = { half: 0.4, high: 0.6 };

function roofs(b) {
  for (const f of FACES) {
    // The slab's pale edge. The brick panel takes its place beside the bridge.
    const runs = f.bridged ? [[A.c0, PANEL.c0], [PANEL.c1, A.c1]] : full(f.wing);
    for (const [c0, c1] of runs) block(b, 'offWhite', f, c0, c1, ...SLAB, 0, EDGE, { skip: 'in', bottom: true });
  }
  for (const wing of [A, B]) b.flat('gravel', ringOf(core(wing)), ROOF);
  const { x0, x1, z0, z1 } = PENTHOUSE;
  b.box('offWhite', x0, x1, ROOF, TOP, z0, z1, { topLayer: 'gravel' });
  for (const [x, z] of VENTS) b.box('steel', x - VENT.half, x + VENT.half, ROOF, ROOF + VENT.high, z - VENT.half, z + VENT.half);
}

// ---------- the bridge and the brick beside it ----------
const BRIDGE_Z = [A.k1 + UPPER, B.c0]; // from window wall to brick end wall

function bridge(b) {
  const { x0, x1, underside, floors, roof, rail } = BRIDGE, [z0, z1] = BRIDGE_Z;
  const open0 = A.k1 + EDGE; // clear of the west wing's roof slab
  for (const [line, o, start] of [[x0, -1, z0], [x1, 1, A.k1 + PANEL.t]]) {
    const f = { axis: 'z', line, o };
    panel(b, 'glassLight', f, start, z1, underside, roof, 0);
    for (let z = z1 - 0.5; z > start + 0.3; z -= 1) panel(b, 'darkFrame', f, z - 0.03, z + 0.03, underside, roof, 0.03);
    for (const y of floors) {
      block(b, 'offWhite', f, start, z1, y - 0.125, y + 0.125, 0, 0.06, { skip: 'in', bottom: true });
      panel(b, 'darkFrame', f, start, z1, y + 1.1, y + 1.15, 0.02);
    }
    block(b, 'offWhite', f, start, z1, roof - 0.25, roof, 0, 0.06, { skip: 'in', bottom: true });
    // The thin railing on its roof
    for (const y of [roof + 0.5, rail - 0.05]) block(b, 'darkFrame', f, open0, z1, y, y + 0.05, -0.1, -0.05, { bottom: true });
    for (let i = 0; i <= 5; i++) { const z = open0 + 0.05 + ((z1 - open0 - 0.1) * i) / 5; block(b, 'darkFrame', f, z - 0.025, z + 0.025, roof, rail - 0.05, -0.1, -0.05); }
  }
  b.flat('offWhite', rectangle(x0, x1, z0, z1), underside, -1);
  b.flat('castStone', rectangle(x0, x1, z0, z1), roof);

  // The west wing's wall below the bridge, between its last window and the brick
  const f = A_EAST, { c0, c1, t } = PANEL;
  faceWall(b, 'stuccoPale', f, x0, c0, UPPER, SOFFIT, underside + 0.05);
  block(b, 'parksideBrick', f, c0, c1, SOFFIT, ROOF, UPPER, t, { skip: 'in high top', bottom: true });
  b.flat('offWhite', strip(f, c0, c1, 0, t), ROOF);
  for (const [y] of BANDS.slice(1)) panel(b, 'darkStone', f, c0, c1, y, y + 0.06, t + 0.015); // joints at the floors
  block(b, 'limestone', f, UTILITY.c0, UTILITY.c1, START, SOFFIT, 0, UTILITY.t, { skip: 'in out top' });
  faceWall(b, 'limestone', f, UTILITY.c0, UTILITY.c1, UTILITY.t, START, SOFFIT, UTILITY.doors.map((c) => ({ ...DOOR, c })));
}

// ---------- stair fins ----------
// e runs outward from the brick end wall, l across it. ring0: where the
// surveyed sides start; low, high: each side's l there and at the corner.
// The stair is open from root (the brick) to start; the shell is closed.
const FINS = [
  { name: 'north', axis: 'x', root: A.c1, ring0: -320.9, start: -319.1, corner: -316.45, tip: -316.2, low: [-353.2, -352.8], high: [-349.4, -349.9], mid: -351.3 },
  { name: 'south', axis: 'x', root: A.c0, ring0: -375.85, start: -377.65, corner: -380.3, tip: -380.55, low: [-353.1, -352.65], high: [-349.3, -349.7], mid: -351.2 },
  { name: 'east', axis: 'z', root: B.c1, ring0: -288.05, start: -286.25, corner: -283.55, tip: -283.3, low: [-338.35, -337.9], high: [-334.6, -335.0], mid: -336.45 },
];
const FIN_TOP = 20.2, ROUND = 0.9, RIB = 0.2; // ROUND: size of the shell's round corners; RIB: half its width
const LANDINGS = [3.4, 6.6, 9.8, 13.0, 16.2], LANDING = 0.9, STEP = 0.2; // the landings' depth and thickness
const GATE = 2.1;

const finPoint = (fin, e, l) => (fin.axis === 'x' ? [e, l] : [l, e]);
const finSide = (fin, [l0, l1], e) => l0 + ((l1 - l0) * (e - fin.ring0)) / (fin.corner - fin.ring0);
function finBox(b, layer, fin, e0, e1, l0, l1, y0, y1, options) {
  const [ax, az] = finPoint(fin, e0, l0), [cx, cz] = finPoint(fin, e1, l1);
  b.box(layer, Math.min(ax, cx), Math.max(ax, cx), y0, y1, Math.min(az, cz), Math.max(az, cz), options);
}

// The plan that blocks walking: from the brick to the tip, rib included
const finRing = (fin) => [
  [fin.root, finSide(fin, fin.low, fin.root)], [fin.corner, fin.low[1]], [fin.tip, fin.mid - RIB],
  [fin.tip, fin.mid + RIB], [fin.corner, fin.high[1]], [fin.root, finSide(fin, fin.high, fin.root)],
].map(([e, l]) => finPoint(fin, e, l));

function shell(b, fin) {
  const { start, corner, tip, mid } = fin, dir = Math.sign(tip - corner);
  // A round corner between the side and the outer end, as [e, l] from the side to the end
  const rounded = (side, toMid) => Array.from({ length: 7 }, (_, i) => {
    const u = i / 6, e0 = corner - dir * ROUND, l0 = finSide(fin, side, e0), l2 = side[1] + toMid * ROUND;
    const mix = (p, q, r) => (1 - u) * (1 - u) * p + 2 * u * (1 - u) * q + u * u * r;
    return [mix(e0, corner, corner), mix(l0, side[1], l2)];
  });
  const points = [
    [start, finSide(fin, fin.low, start)], ...rounded(fin.low, 1),
    ...rounded(fin.high, -1).reverse(), [start, finSide(fin, fin.high, start)],
  ].map(([e, l]) => finPoint(fin, e, l));
  b.prism('offWhite', points, START, FIN_TOP);
  finBox(b, 'offWhite', fin, corner, tip, mid - RIB, mid + RIB, START, FIN_TOP);
}

// One sloping flight between (l0, y0) and (l1, y1), e0 to e1 wide
function flight(b, fin, e0, e1, l0, y0, l1, y1) {
  const p = (e, l, y) => { const [x, z] = finPoint(fin, e, l); return [x, y, z]; };
  const n = (e, y, l) => { const [x, z] = finPoint(fin, e, l); return [x, y, z]; };
  const s = Math.sign(l1 - l0), run = Math.abs(l1 - l0), rise = y1 - y0;
  for (const [drop, up] of [[0, 1], [STEP, -1]]) {
    b.quad('darkFrame', p(e0, l0, y0 - drop), p(e1, l0, y0 - drop), p(e1, l1, y1 - drop), p(e0, l1, y1 - drop), n(0, run * up, -s * rise * up));
  }
  for (const [e, other] of [[e0, e1], [e1, e0]]) {
    b.quad('darkFrame', p(e, l0, y0 - STEP), p(e, l1, y1 - STEP), p(e, l1, y1), p(e, l0, y0), n(e - other, 0, 0));
  }
}

// A railing across the gap at l, facing both ways: two rails and thin uprights
function railing(b, fin, l, y0, y1, uprights) {
  const { root, start } = fin, side = 0.02;
  for (const y of [y0 + (y1 - y0) / 2, y1 - 0.05]) finBox(b, 'darkFrame', fin, root, start, l - side, l + side, y, y + 0.05, { bottom: true });
  for (let i = 0; i < uprights; i++) {
    const e = root + ((start - root) * (i + 0.5)) / uprights;
    finBox(b, 'darkFrame', fin, e - 0.02, e + 0.02, l - 0.015, l + 0.015, y0, y1 - 0.05, { skip: 'top' });
  }
}

function stairs(b, fin) {
  const { root, start } = fin, low = finSide(fin, fin.low, start), high = finSide(fin, fin.high, start);
  const middle = (root + start) / 2, dir = Math.sign(start - root);
  const near = [root + dir * 0.05, middle - dir * 0.05], far = [middle + dir * 0.05, start - dir * 0.05]; // the two flights, side by side
  LANDINGS.forEach((y, i) => {
    const below = i ? LANDINGS[i - 1] : 0, half = (below + y) / 2;
    finBox(b, 'darkFrame', fin, root, start, high - LANDING, high, y - STEP, y, { bottom: true });
    finBox(b, 'darkFrame', fin, root, start, low, low + LANDING, half - STEP, half, { bottom: true });
    flight(b, fin, ...near, high - LANDING, below, low + LANDING, half);
    flight(b, fin, ...far, low + LANDING, half, high - LANDING, y);
    railing(b, fin, high - 0.05, y, y + 1.05, 5);
    railing(b, fin, low + 0.05, half, half + 1.05, 5);
  });
  // The gates at the ground, just outside the stair, and the slab over it
  for (const l of [low - 0.03, high + 0.03]) railing(b, fin, l, 0.05, GATE, 14);
  finBox(b, 'offWhite', fin, root, start, low, high, SLAB[0], 19.6, { bottom: true });
}

// ---------- the main entrance's canopy ----------
const CANOPY = { x0: -333.8, x1: -329.8, z0: -360.3, z1: A.k0 - BAND, y0: 2.85, y1: 3.05 }; // runs back to the band
const POST = 0.06, CANOPY_POSTS = [CANOPY.x0 + 0.15, CANOPY.x1 - 0.15].map((x) => ({ x0: x - POST, x1: x + POST, z0: CANOPY.z0 + 0.09, z1: CANOPY.z0 + 0.21 }));

function canopy(b) {
  const { x0, x1, z0, z1, y0, y1 } = CANOPY;
  b.box('offWhite', x0, x1, y0, y1, z0, z1, { bottom: true });
  for (const p of CANOPY_POSTS) b.box('steel', p.x0, p.x1, START, y0, p.z0, p.z1, { skip: 'top' });
}

// ---------- walking ----------
// Each ground-floor brace as steps under its slope, so one can walk below its high end
const BRACE_STEPS = 4;
function braceSolids(b, f) {
  return f.wing.piers.flatMap((pier) => {
    const { foot, head, y0, y1, h } = braceLine(f, pier, STOREYS[0]);
    return Array.from({ length: BRACE_STEPS }, (_, i) => {
      const c = (k) => foot + ((head - foot) * k) / BRACE_STEPS, y = (k) => y0 + ((y1 - y0) * k) / BRACE_STEPS;
      return ringSolid(b, strip(f, c(i), c(i + 1), ...BRACE), i ? y(i) : -Infinity, y(i + 1) + h);
    });
  });
}

const bridgePlan = { x0: BRIDGE.x0, x1: BRIDGE.x1, z0: A.k1 + COLUMN[1], z1: B.c0 };
const utilityRing = strip(A_EAST, UTILITY.c0, UTILITY.c1, 0, UTILITY.t);

function collision(b) {
  const box = ({ x0, x1, z0, z1 }, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  return [
    ...[A, B].flatMap((wing) => [box(core(wing), -Infinity, SOFFIT), box(outline(wing), SOFFIT, ROOF)]),
    box(PENTHOUSE, ROOF, TOP),
    ringSolid(b, utilityRing, -Infinity, SOFFIT),
    ...FACES.flatMap((f) => [
      ...f.wing.frames.map((c) => ringSolid(b, strip(f, c - COLUMN_HALF, c + COLUMN_HALF, ...COLUMN), -Infinity, SOFFIT)),
      ...f.wing.piers.map((c) => ringSolid(b, strip(f, c - PIER_HALF, c + PIER_HALF, ...MID_PIER), -Infinity, SOFFIT)),
      ...braceSolids(b, f),
    ]),
    ...FINS.map((fin) => ringSolid(b, finRing(fin), -Infinity, FIN_TOP)),
    box(bridgePlan, BRIDGE.underside, BRIDGE.roof),
    box(CANOPY, CANOPY.y0, CANOPY.y1),
    ...CANOPY_POSTS.map((p) => box(p, -Infinity, CANOPY.y0)),
  ];
}

function passages(b) {
  const walks = [ // each face's name, a middle pier to pass, and the middle of a free bay
    [A_WEST, 'west wing, west arcade', -356.1, -363.9], [A_EAST, 'west wing, east arcade', -356.1, -363.9],
    [B_SOUTH, 'east wing, south arcade', -315.55, -300.1], [B_NORTH, 'east wing, north arcade', -315.55, -300.1],
  ];
  const north = FINS[0], gate = (north.root + north.start) / 2, side = finSide(north, north.high, gate);
  const under = (BRIDGE_Z[0] + BRIDGE_Z[1]) / 2;
  return [
    ...walks.flatMap(([f, name, pier, bay]) => [
      passage(b, `Parkside Apartments, ${name}, past a middle pier`, plan(f, pier - 1.8, 0.5), plan(f, pier + 1.8, 0.5)),
      passage(b, `Parkside Apartments, ${name}, between two columns`, plan(f, bay, 3.3), plan(f, bay, 0.7)),
    ]),
    passage(b, 'Parkside Apartments, under the bridge', [BRIDGE.x0 - 1.5, under], [BRIDGE.x1 + 1.5, under]),
    passage(b, 'Parkside Apartments, main entrance doors', plan(A_WEST, A_WEST.main, 0.7), plan(A_WEST, A_WEST.main, -1.2), 0, 'blocked'),
    passage(b, 'Parkside Apartments, north stair gate', [gate, side + 1.0], [gate, side - 1.2], 0, 'blocked'),
  ];
}

export function buildParksideApartments({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  for (const f of FACES) {
    groundFloor(b, f);
    windowWalls(b, f);
    columns(b, f);
    bands(b, f);
    braces(b, f);
  }
  ends(b, A);
  ends(b, B);
  roofs(b);
  bridge(b);
  for (const fin of FINS) { shell(b, fin); stairs(b, fin); }
  canopy(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const upper = [A, B].map((wing) => scene(ringOf(outline(wing))));
  const fins = FINS.map((fin) => scene(finRing(fin)));
  const link = scene(ringOf(bridgePlan)), cover = scene(ringOf(CANOPY));
  const covered = [
    ...FACES.flatMap((f) => f.ground.map((run) => ({ height: SOFFIT, ring: scene(strip(f, ...run, 0, COLUMN[1])) }))),
    { height: BRIDGE.underside, ring: link },
    { height: CANOPY.y0, ring: cover },
  ];
  return {
    height: TOP,
    collision: collision(b),
    // First the solid ground plan, so no surveyed tree stands inside; then the real roofs; then the soffits
    roofs: [
      ...[...[A, B].map((wing) => scene(ringOf(core(wing)))), scene(utilityRing), ...fins].map((ring) => ({ height: 0.1, ring })),
      ...upper.map((ring) => ({ height: ROOF, ring })),
      { height: TOP, ring: scene(ringOf(PENTHOUSE)) },
      ...fins.map((ring) => ({ height: FIN_TOP, ring })),
      { height: BRIDGE.roof, ring: link },
      ...covered,
    ],
    ceilings: covered,
    passages: passages(b),
    minimap: [...upper, ...fins, link],
  };
}
