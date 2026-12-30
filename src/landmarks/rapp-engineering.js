// Robert Glen Rapp Engineering Research Building (USC code RRB): two joined
// blocks. The lower north one has a cream front with two long window strips
// between blind brick ends; the taller south one is all brick, with recessed
// windows, an upper floor carried on piers at its east end and low lean-to
// wings along its south side. Built from USC's footprint and entrance points,
// an aerial and street photographs (reference/building-photos/usc-RRB).
//   * measured: the plan, the piers, the overhang's depth, the low enclosure;
//   * read from photographs, about 0.3 to 0.7 m: all heights (8.3 and 10.2 m;
//     LiDAR gives 7.9 m for the whole), windows, louvers, shutter, service
//     door; the roof boxes' places from the aerial (1 m).
// Guesses:
//   * the porch between the south wings: that it is roofed, its ceiling (3.5 m),
//     its level floor; the blank walls under the overhang and on the south wing;
//   * the third window over the overhang (repeats the other two), how deep the
//     south and east windows sit (0.7 m) and how far their heads slope;
//   * the north doors' steps, the west terrace's depth, the size and look of
//     every door, which panes have their blinds down;
//   * the fins' heights beside the shutter, a shutter that reaches the ground;
//   * the wording of the west lettering (its place is clear, its words are not);
//   * 0.4 m between the dark header courses, brick on the wings' sloping tops,
//     the parapets' thickness, the roof boxes' sizes, all colors (by eye).
// Adjusted: the north doors stand in the nearest window module, up to 0.45 m
// from their surveyed points; the southwest wing's west wall is in line with the
// tall wall (the footprint has it 5 cm further out).
// Left out: the southeast fence, pipes and greenhouse frame, the rails and steps
// on the south walk, all planting. The ground is flat and all doors are shut.
import { Builder, rectangle } from './kit.js';
import { boxSolid, railSolids, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'marksBrick', HEADER = 'darkBrick', CREAM = 'stucco', WHITE = 'offWhite', STONE = 'castStone';
const GLASS = 'glassLight', DARK = 'darkFrame', RAIL = 'steel', COPING = 'travertine';
const GROUND = -0.02; // walls and ground-floor doors start 2 cm down

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Every wall
// runs with the outside on its right: facing north z falls, facing west x falls,
// facing south z rises, facing east x rises.
const WEST = -163.5, EAST = -119.24; // both blocks' end walls
const NORTH = -128.1, JOIN = -150.4, SOUTH = -161.0; // the north front, where the blocks meet, the tall south wall
const UNDER = { wall: -159.75, z0: -135.65, soffit: 3.3 }; // the recessed ground floor at the east end
const PIERS = [[-130.78, -130.18], [-125.3, -124.7], [-119.83, EAST]];
const WING = { x: -162.36, z1: UNDER.z0, low: 6.7, high: 7.3 }; // high: where the sloping top meets the tall wall
const PORCH = { z0: -158.47, z1: -152.59, ceiling: 3.5 };
const SHED = { x0: -142.28, x1: -139.61, z1: -117.48, top: 1.6 }; // the storage enclosure
const BESIDE_LJS = -138.5; // Stabler Hall stands 0.2 m off the east wall north of here: nothing may project

// ---------- heights ----------
const NORTH_TOP = 8.3, NORTH_DECK = 8.0, NORTH_COPING = 8.15;
const TOP = 10.2, DECK = 9.8, SOLDIERS = 9.85; // SOLDIERS: foot of the course of upright bricks
const COURSE = { every: 0.4, h: 0.05, out: 0.013 }; // dark header courses, as on Loker next door
const PARAPET = { north: 0.3, south: 0.35 };

// ---------- the cream front ----------
const FRONT = { z0: -126.0, z1: -158.4, n: 31 }, MODULE = (FRONT.z0 - FRONT.z1) / FRONT.n;
const moduleZ = (i) => FRONT.z0 - i * MODULE;
const STRIP = [[1.8, 3.35], [5.4, 7.0]];
const NORTH_DOORS = [{ i: 0, sill: 0.45 }, { i: 7, sill: 0.45 }, { i: 12, sill: 0.45 }, { i: 28, sill: 0.9 }] // i: the module each fills
  .map((d) => ({ ...d, z: moduleZ(d.i + 0.5) }));
const LOWER_RUNS = [[1, 7], [8, 12], [13, 28], [29, FRONT.n]]; // the modules between the doors
const LANDING = { x: NORTH + 1.1, half: 0.7 };
const RISER = 0.15, DOOR_TREAD = 0.3;

// ---------- the west terrace ----------
const TERRACE = { x0: -134.0, x1: -130.7, z0: -167.7, top: 0.9, tread: 0.35, cheek: WEST - 0.4 };
const flightRun = (top, tread) => Math.round(top / RISER) * tread; // so the walkers' slope touches every step's front edge
const TERRACE_FOOT = TERRACE.x1 + flightRun(TERRACE.top, TERRACE.tread);

// ---------- openings (from, to: their two sides on the plan) ----------
const opening = (from, to, y0, y1, more) => ({ on: (from + to) / 2, w: Math.abs(to - from), y: y0, h: y1 - y0, depth: 0.15, fill: GLASS, reveal: BRICK, edge: 0.05, ...more });
const deep = (from, to, y0, y1, more) => opening(from, to, y0, y1, { depth: 0.7, drop: 0.3, head: CREAM, lights: 3, ...more });
const door = (mid) => opening(mid - 0.475, mid + 0.475, GROUND, 2.1, { depth: 0.1, fill: 'granite', reveal: DARK });
const steps = (n, from = 1) => Array.from({ length: n - from }, (_, i) => (i + from) / n);

const STAIR_WINDOW = opening(-133.2, -131.0, TERRACE.top, 8.0, { reveal: DARK, edge: 0.07, lights: 2, rails: steps(9, 3) });
const LOUVERS = opening(-148.74, -144.4, GROUND, 4.8, { depth: 0.4, fill: 'cream', edge: 0, rails: steps(24), bar: 0.025, barLayer: 'stuccoStone' });
const LOUVER_DOOR = -146.57;
const WEST_WINDOWS = [[-154.0, -151.0], [-158.0, -154.9]].map(([p, q]) => opening(p, q, 5.5, 7.2, { depth: 0.5, lights: 3 }));
const SOUTH_WINDOWS = [[-135.4, -131.0], [-129.9, -125.6], [-124.5, -120.1]].map(([p, q]) => deep(p, q, 5.6, 7.4));
const WING_DOORS = [-149.2, -143.45], WING_END_DOOR = -161.6, PORCH_DOOR = -157.8;
const WING_FACE = [
  opening(-163.1, -160.5, 5.4, 6.2, { lights: 3 }), opening(-152.2, -149.4, 5.4, 6.2, { lights: 3 }), opening(-157.7, -154.3, 4.8, 5.6, { lights: 3 }),
  ...WING_DOORS.map(door),
  opening(PORCH.z0, PORCH.z1, GROUND, PORCH.ceiling, { depth: 0, fill: null }),
];
const FINS = { x: [[-155.8, -155.2], [-151.2, -150.6]], z: -118.63, low: 5.0, high: 5.6 };
const SHUTTER = opening(-155.2, -151.2, GROUND, 5.0, { depth: 0.06, fill: WHITE, edge: 0, rails: steps(20), bar: 0.01, barLayer: 'paleGranite' });
const HOOD = { y0: 4.7, z: -118.9 };
const EAST_WINDOW = deep(-155.3, -151.6, 5.7, 7.3);
const SERVICE_DOOR = [ // the sectional door and the narrow leaf at its north end
  opening(-149.0, -145.7, GROUND, 3.6, { depth: 0.12, reveal: WHITE, edge: 0.1, lights: 3, rails: steps(6), barLayer: WHITE }),
  opening(-145.7, -144.8, GROUND, 3.6, { depth: 0.12, reveal: WHITE, edge: 0.1, rails: [0.65], barLayer: WHITE }),
];
const GATE = opening(-119.0, -117.72, GROUND, 1.45, { depth: 0.05, fill: 'timberBrown', edge: 0, lights: 7, bar: 0.008 });

const ROOF_BOX = { half: 0.6, h: 0.9 };
const ROOF_BOXES = [
  ...[-154.6, -150.3, -145.8, -142.1, -138.2, -134.3, -128.8, -123.4].map((z) => [-154.3, z, DECK]), [-157, -161.4, DECK], [-157, -157.9, DECK],
  [-143.6, -158.1, NORTH_DECK], [-143.6, -142.1, NORTH_DECK], [-141.1, -130.6, NORTH_DECK], [-146.6, -125.1, NORTH_DECK],
];

// ---------- helpers ----------
// A wall's own axes: x along it from `from`, z out of it
const frame = (b, [from, to]) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// How long a wall is, and how far along it a place on the plan lies
function along([from, to]) {
  const axis = Math.abs(to[1] - from[1]) > Math.abs(to[0] - from[0]) ? 1 : 0, way = Math.sign(to[axis] - from[axis]);
  return { length: Math.abs(to[axis] - from[axis]), at: (on) => (on - from[axis]) * way };
}

// An upright rectangle on a wall's axes, t out of it
const rect = (f, layer, s0, s1, y0, y1, t = 0) => f.quad(layer, [s0, y0, t], [s1, y0, t], [s1, y1, t], [s0, y1, t], [0, 0, 1]);

// One flat wall with square openings; brick carries the dark header courses
function panel(b, run, y0, y1, { layer = BRICK, openings = [], courses = layer === BRICK } = {}) {
  const f = frame(b, run), { length, at } = along(run);
  const holes = openings.map((o) => ({ ...o, s0: at(o.on) - o.w / 2, s1: at(o.on) + o.w / 2, low: o.y, high: o.y + o.h })).sort((p, q) => p.s0 - q.s0);
  // Level strips between the openings that reach into them
  const strip = (color, low, high, t, over) => {
    let start = 0;
    for (const o of [...holes.filter(over), { s0: length, s1: length }]) {
      if (o.s0 - start > 1e-4) rect(f, color, start, o.s0, low, high, t);
      start = Math.max(start, o.s1);
    }
  };
  const levels = [y0, ...holes.flatMap((o) => [o.low, o.high]).filter((y) => y > y0 && y < y1), y1].sort((p, q) => p - q);
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1], high = levels[i], y = (low + high) / 2;
    if (high - low > 1e-4) strip(layer, low, high, 0, (o) => o.low < y && o.high > y);
  }
  if (courses) for (let k = Math.max(1, Math.ceil(y0 / COURSE.every)); k * COURSE.every + COURSE.h < y1; k++) {
    const y = k * COURSE.every;
    strip(HEADER, y, y + COURSE.h, COURSE.out, (o) => o.low < y + COURSE.h && o.high > y);
  }
  for (const o of holes) recess(f, o);
}

// What stands in an opening: its sides, glass or door, and bars.
// drop: how much lower the head is at the glass than at the wall's face
function recess(f, { s0, s1, low, high, depth, fill, reveal, head = reveal, drop = 0, edge, lights = 1, rails = [], bar = 0.03, barLayer = DARK }) {
  const t = -depth, top = high - drop;
  if (depth) {
    f.quad(reveal, [s0, low, 0], [s0, low, t], [s0, top, t], [s0, high, 0], [1, 0, 0]);
    f.quad(reveal, [s1, low, 0], [s1, low, t], [s1, top, t], [s1, high, 0], [-1, 0, 0]);
    f.quad(head, [s0, high, 0], [s1, high, 0], [s1, top, t], [s0, top, t], [0, -1, 0]);
    if (low > 0) f.quad(reveal, [s0, low, 0], [s1, low, 0], [s1, low, t], [s0, low, t], [0, 1, 0]);
  }
  if (!fill) return;
  rect(f, fill, s0, s1, low, top, t);
  if (edge) {
    rect(f, barLayer, s0, s0 + edge, low, top, t + 0.03);
    rect(f, barLayer, s1 - edge, s1, low, top, t + 0.03);
    rect(f, barLayer, s0 + edge, s1 - edge, low, low + edge, t + 0.03);
    rect(f, barLayer, s0 + edge, s1 - edge, top - edge, top, t + 0.03);
  }
  for (const k of rails) { const y = low + (top - low) * k; rect(f, barLayer, s0 + edge, s1 - edge, y - bar, y + bar, t + 0.02); }
  for (let i = 1; i < lights; i++) { const s = s0 + ((s1 - s0) * i) / lights; rect(f, barLayer, s - bar, s + bar, low + edge, top - edge, t + 0.04); }
}

// A coping on a parapet, and the parapet's back below it down to the roof.
// inner: which side of the box looks over the roof
function coping(b, layer, [x0, x1, z0, z1], inner, y0, y1, deck) {
  b.box(layer, x0, x1, y0, y1, z0, z1, { bottom: true });
  const [p, q, n] = {
    left: [[x0, z0], [x0, z1], [-1, 0, 0]], right: [[x1, z0], [x1, z1], [1, 0, 0]],
    back: [[x0, z0], [x1, z0], [0, 0, -1]], front: [[x0, z1], [x1, z1], [0, 0, 1]],
  }[inner];
  const foot = deck - 0.02;
  b.quad(BRICK, [p[0], foot, p[1]], [q[0], foot, q[1]], [q[0], y0, q[1]], [p[0], y0, p[1]], n);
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

// Steps going down to the north from a platform's edge at x; the platform is the first
function flight(b, x, z0, z1, top, tread) {
  const n = Math.round(top / RISER);
  for (let i = 1; i < n; i++) b.box(STONE, x + (i - 1) * tread, x + i * tread, GROUND, top - i * RISER, z0, z1, { skip: 'left' });
}

// ---------- the north block ----------
// A strip of windows between two module lines: white posts and rails, one bar a
// quarter down from the head, and a pale blind behind some of the panes
function windowStrip(f, i0, i1, [y0, y1], row) {
  const a = i0 * MODULE, c = i1 * MODULE, t = -0.12, bar = y1 - (y1 - y0) / 4;
  for (let i = i0; i < i1; i++) rect(f, (i * 7 + row * 3) % 5 < 2 ? 'paleGranite' : GLASS, i * MODULE, (i + 1) * MODULE, y0, y1, t);
  for (let i = i0; i <= i1; i++) rect(f, WHITE, Math.max(a, i * MODULE - 0.06), Math.min(c, i * MODULE + 0.06), y0, y1, t + 0.06);
  for (const [low, high] of [[y0, y0 + 0.06], [bar - 0.03, bar + 0.03], [y1 - 0.06, y1]]) rect(f, WHITE, a, c, low, high, t + 0.04);
}

function northFront(b) {
  panel(b, [[NORTH, EAST], [NORTH, FRONT.z0]], GROUND, NORTH_COPING);
  panel(b, [[NORTH, FRONT.z1], [NORTH, WEST]], GROUND, NORTH_COPING);

  const run = [[NORTH, FRONT.z0], [NORTH, FRONT.z1]], f = frame(b, run), [lower, upper] = STRIP;
  const gap = (i0, i1, [y0, y1], more) => opening(moduleZ(i0), moduleZ(i1), y0, y1, { depth: 0.12, reveal: WHITE, fill: null, ...more });
  panel(b, run, GROUND, NORTH_COPING, {
    layer: CREAM,
    openings: [
      gap(0, FRONT.n, upper), ...LOWER_RUNS.map(([i0, i1]) => gap(i0, i1, lower)),
      ...NORTH_DOORS.map((d) => gap(d.i, d.i + 1, [d.sill, lower[1]], { depth: 0.05, fill: WHITE, edge: 0 })),
    ],
  });
  windowStrip(f, 0, FRONT.n, upper, 1);
  for (const [i0, i1] of LOWER_RUNS) windowStrip(f, i0, i1, lower, 0);

  // Faint upright joints between the cream panels, two modules apart
  for (let i = 2; i < FRONT.n; i += 2) {
    const s = i * MODULE, byDoor = NORTH_DOORS.some((d) => d.i === i || d.i === i - 1);
    for (const [y0, y1] of [...(byDoor ? [] : [[0, lower[0]]]), [lower[1], upper[0]], [upper[1], NORTH_COPING]]) rect(f, COPING, s - 0.015, s + 0.015, y0, y1, 0.012);
  }

  // White doors, marked by the gap round each leaf and a handle; landings and steps
  for (const { i, sill, z } of NORTH_DOORS) {
    const s = (i + 0.5) * MODULE, half = 0.475, head = sill + 2.1, t = -0.038;
    rect(f, 'granite', s - half, s - half + 0.02, sill, head, t);
    rect(f, 'granite', s + half - 0.02, s + half, sill, head, t);
    rect(f, 'granite', s - half + 0.02, s + half - 0.02, head - 0.02, head, t);
    rect(f, 'granite', s + 0.28, s + 0.4, sill + 1.0, sill + 1.05, t);
    b.box(STONE, NORTH, LANDING.x, GROUND, sill, z - LANDING.half, z + LANDING.half, { skip: 'left' });
    flight(b, LANDING.x, z - LANDING.half, z + LANDING.half, sill, DOOR_TREAD);
  }
}

function northBlock(b) {
  northFront(b);

  // West: a tall strip of glass over the terrace, and a recess filled with louvers
  const west = [[NORTH, WEST], [JOIN, WEST]], f = frame(b, west), { at } = along(west);
  panel(b, west, GROUND, NORTH_COPING, { openings: [STAIR_WINDOW, LOUVERS] });
  const w = STAIR_WINDOW, mid = at(w.on), foot = w.y, t = -w.depth;
  for (const k of [1, 2]) rect(f, DARK, mid + 0.03, mid + w.w / 2 - w.edge, foot + (w.h * k) / 9 - 0.03, foot + (w.h * k) / 9 + 0.03, t + 0.02);
  rect(f, DARK, mid - w.w / 2 + w.edge, mid - 0.03, foot + w.edge, foot + 0.25, t + 0.02); // the door's foot, in the north half
  rect(f, RAIL, mid - 0.16, mid - 0.12, foot + 0.85, foot + 1.25, t + 0.05); // and its handle
  const s = at(LOUVER_DOOR), back = -LOUVERS.depth;
  rect(f, DARK, s - 0.5, s + 0.5, GROUND, 2.15, back + 0.035);
  rect(f, STONE, s - 0.475, s + 0.475, GROUND, 2.12, back + 0.05);

  // East: no courses and a flush coping beside Stabler Hall
  panel(b, [[JOIN, EAST], [BESIDE_LJS, EAST]], GROUND, NORTH_COPING, { openings: SERVICE_DOOR });
  panel(b, [[BESIDE_LJS, EAST], [NORTH, EAST]], GROUND, NORTH_COPING, { courses: false });

  const p = PARAPET.north, out = 0.04, heights = [NORTH_COPING, NORTH_TOP, NORTH_DECK];
  coping(b, COPING, [NORTH - p, NORTH + out, WEST - out, EAST], 'left', ...heights);
  coping(b, COPING, [JOIN, NORTH - p, WEST - out, WEST + p], 'front', ...heights);
  coping(b, COPING, [JOIN, BESIDE_LJS, EAST - p, EAST + out], 'back', ...heights);
  coping(b, COPING, [BESIDE_LJS, NORTH - p, EAST - p, EAST], 'back', ...heights);
  b.flat('gravel', rectangle(JOIN, NORTH - p, WEST + p, EAST - p), NORTH_DECK);

  // The storage enclosure
  const e = SHED;
  panel(b, [[e.x0, EAST], [e.x0, e.z1]], GROUND, e.top, { openings: [GATE] });
  panel(b, [[e.x0, e.z1], [e.x1, e.z1]], GROUND, e.top);
  panel(b, [[e.x1, e.z1], [e.x1, EAST]], GROUND, e.top);
  b.flat(HEADER, rectangle(e.x0, e.x1, EAST, e.z1), e.top);
}

function terrace(b) {
  const { x0, x1, z0, top, tread, cheek } = TERRACE, z = z0 + 0.1;
  b.box(STONE, x0, x1, GROUND, top, z0, WEST, { skip: 'front' });
  flight(b, x1, z0, cheek, top, tread);
  b.box(WHITE, x1, TERRACE_FOOT, GROUND, top, cheek, WEST, { skip: 'left front' });
  for (const up of [0.45, 0.9]) {
    bar(b, [x0 + 0.05, top + up, z], [x1, top + up, z]);
    bar(b, [x1, top + up, z], [TERRACE_FOOT, up, z]);
  }
  for (const [x, y] of [[x0 + 0.05, top], [x1, top], [TERRACE_FOOT, 0]]) b.box(RAIL, x - 0.025, x + 0.025, y, y + 0.92, z - 0.025, z + 0.025);
}

// ---------- the south block ----------
function southBlock(b) {
  panel(b, [[JOIN, WEST], [SOUTH, WEST]], GROUND, SOLDIERS, { openings: WEST_WINDOWS });
  panel(b, [[SOUTH, WEST], [SOUTH, UNDER.z0]], WING.high - 0.05, SOLDIERS); // above the wings
  panel(b, [[SOUTH, UNDER.z0], [SOUTH, EAST]], UNDER.soffit, SOLDIERS, { openings: SOUTH_WINDOWS });
  panel(b, [[SOUTH, EAST], [JOIN, EAST]], GROUND, SOLDIERS, { openings: [SHUTTER, EAST_WINDOW] }); // with the end pier's side
  panel(b, [[JOIN, EAST], [JOIN, WEST]], NORTH_DECK - 0.05, SOLDIERS); // above the north block's roof

  // The course of upright bricks all round, with a groove between every pair
  const p = PARAPET.south, out = 0.03, heights = [SOLDIERS, TOP, DECK];
  const x0 = SOUTH - out, x1 = JOIN + out, z0 = WEST - out, z1 = EAST + out;
  coping(b, HEADER, [x0, x1, z0, WEST + p], 'front', ...heights);
  coping(b, HEADER, [x0, x1, EAST - p, z1], 'back', ...heights);
  coping(b, HEADER, [x0, SOUTH + p, WEST + p, EAST - p], 'right', ...heights);
  coping(b, HEADER, [JOIN - p, x1, WEST + p, EAST - p], 'left', ...heights);
  const corners = [[x1, z1], [x1, z0], [x0, z0], [x0, z1]];
  corners.forEach((from, i) => {
    const run = [from, corners[(i + 1) % 4]], f = frame(b, run), { length } = along(run);
    for (let s = 0.2; s < length - 0.1; s += 0.2) rect(f, 'stablerGroove', s - 0.01, s + 0.01, SOLDIERS + 0.02, TOP - 0.02, 0.012);
  });
  b.flat(CREAM, rectangle(SOUTH + p, JOIN - p, WEST + p, EAST - p), DECK);

  // Under the overhang
  const { wall, z0: end, soffit } = UNDER;
  panel(b, [[wall, end], [wall, PIERS[2][0]]], GROUND, soffit);
  b.flat(CREAM, rectangle(SOUTH, wall, end, EAST), soffit, -1);
  PIERS.forEach(([a, c], i) => {
    panel(b, [[wall, a], [SOUTH, a]], GROUND, soffit);
    panel(b, [[SOUTH, a], [SOUTH, c]], GROUND, soffit);
    if (i < 2) panel(b, [[SOUTH, c], [wall, c]], GROUND, soffit);
  });

  // East: the shutter's hood between two fins with sloping tops
  const { z, low, high } = FINS;
  for (const [a, c] of FINS.x) {
    panel(b, [[a, EAST], [a, z]], GROUND, low);
    panel(b, [[a, z], [c, z]], GROUND, low);
    panel(b, [[c, z], [c, EAST]], GROUND, low);
    for (const [x, n] of [[a, -1], [c, 1]]) b.tri(BRICK, [x, low, EAST], [x, low, z], [x, high, EAST], [n, 0, 0]);
    const slope = Math.hypot(high - low, z - EAST);
    b.quad(BRICK, [a, low, z, a, 0], [c, low, z, c, 0], [c, high, EAST, c, slope], [a, high, EAST, a, slope], [0, 1, 1]);
  }
  b.box(WHITE, FINS.x[0][1], FINS.x[1][0], HOOD.y0, FINS.low, EAST, HOOD.z, { skip: 'back left right', bottom: true });
}

function wings(b) {
  const { x, z1, low, high } = WING, P = PORCH;
  panel(b, [[x, WEST], [x, z1]], GROUND, low, { openings: WING_FACE });
  panel(b, [[SOUTH, WEST], [x, WEST]], GROUND, low);
  // The east end; below the soffit it runs on to the recessed wall
  panel(b, [[x, z1], [UNDER.wall, z1]], GROUND, UNDER.soffit, { openings: [door(WING_END_DOOR)] });
  panel(b, [[x, z1], [SOUTH, z1]], UNDER.soffit, low);
  // The sloping top and its shoulders
  const slope = Math.hypot(high - low, SOUTH - x);
  b.quad(BRICK, [x, low, WEST, WEST, 0], [x, low, z1, z1, 0], [SOUTH, high, z1, z1, slope], [SOUTH, high, WEST, WEST, slope], [-1, 1, 0]);
  const y = 6.8, tip = SOUTH - ((high - y - COURSE.h) / (high - low)) * (SOUTH - x); // the one header course that fits on them
  for (const [z, n] of [[WEST, -1], [z1, 1]]) {
    b.tri(BRICK, [SOUTH, low, z], [x, low, z], [SOUTH, high, z], [0, 0, n]);
    const t = z + n * COURSE.out;
    b.quad(HEADER, [SOUTH, y, t], [tip, y, t], [tip, y + COURSE.h, t], [SOUTH, y + COURSE.h, t], [0, 0, n]);
  }

  // The porch between them
  panel(b, [[SOUTH, P.z0], [SOUTH, P.z1]], GROUND, P.ceiling, { openings: [door(PORCH_DOOR)] });
  panel(b, [[x, P.z0], [SOUTH, P.z0]], GROUND, P.ceiling);
  panel(b, [[SOUTH, P.z1], [x, P.z1]], GROUND, P.ceiling);
  const plan = rectangle(x, SOUTH, P.z0, P.z1);
  b.flat(CREAM, plan, P.ceiling, -1);
  b.flat('paving', plan, 0.03);
}

// ---------- walking ----------
// Closed blocks side by side on the ground: [x0, x1, z0, z1, top]
const BLOCKS = [
  [JOIN, NORTH, WEST, EAST, NORTH_TOP],
  [SOUTH, JOIN, WEST, UNDER.z0, TOP],
  [UNDER.wall, JOIN, UNDER.z0, EAST, TOP],
  ...PIERS.map(([z0, z1]) => [SOUTH, UNDER.wall, z0, z1, UNDER.soffit]),
  [WING.x, SOUTH, WEST, PORCH.z0, WING.high],
  [WING.x, SOUTH, PORCH.z1, WING.z1, WING.high],
  [SHED.x0, SHED.x1, EAST, SHED.z1, SHED.top],
  ...FINS.x.map(([x0, x1]) => [x0, x1, EAST, FINS.z, FINS.high]),
];
const OVERHANG = [SOUTH, UNDER.wall, UNDER.z0, EAST], PORCH_PLAN = [WING.x, SOUTH, PORCH.z0, PORCH.z1];

function collision(b) {
  const T = TERRACE, z = T.z0 + 0.1, n = 3, dx = (TERRACE_FOOT - T.x1) / n;
  return [
    ...BLOCKS.map(([x0, x1, z0, z1, top]) => boxSolid(b, x0, x1, z0, z1, -Infinity, top)),
    boxSolid(b, ...OVERHANG, UNDER.soffit, TOP),
    boxSolid(b, ...PORCH_PLAN, PORCH.ceiling, WING.high),
    boxSolid(b, FINS.x[0][1], FINS.x[1][0], EAST, HOOD.z, HOOD.y0, FINS.low),
    ...ROOF_BOXES.map(([x, bz, deck]) => boxSolid(b, x - ROOF_BOX.half, x + ROOF_BOX.half, bz - ROOF_BOX.half, bz + ROOF_BOX.half, deck, deck + ROOF_BOX.h)),
    // The terrace's cheek wall, and its rail: level, then down the steps in three pieces
    boxSolid(b, T.x1, TERRACE_FOOT, T.cheek, WEST, -Infinity, T.top),
    ...railSolids(b, [[T.x0, z], [T.x1, z]], 0, T.top + 0.92, 0.06),
    ...Array.from({ length: n }, (_, i) => railSolids(b, [[T.x1 + dx * i, z], [T.x1 + dx * (i + 1), z]], 0, T.top * (1 - (i + 0.5) / n) + 0.92, 0.06)).flat(),
  ];
}

function passages(b) {
  const go = (name, from, to, y = 0, kind = 'open') => passage(b, `Rapp Engineering, ${name}`, from, to, y, kind);
  const under = (SOUTH + UNDER.wall) / 2, ends = [UNDER.z0, ...PIERS.flat()], porch = (PORCH.z0 + PORCH.z1) / 2, stepsZ = (TERRACE.z0 + TERRACE.cheek) / 2;
  return [
    ...[0, 1, 2].flatMap((i) => {
      const z0 = ends[i * 2], z1 = ends[i * 2 + 1], mid = (z0 + z1) / 2;
      return [
        go(`overhang, bay ${i + 1}`, [SOUTH - 1.3, mid], [under, mid]),
        go(`overhang, along bay ${i + 1}`, [under, z0 + 0.5], [under, z1 - 0.5]),
      ];
    }),
    ...PIERS.map(([z0, z1], i) => ({ ...go(`overhang, pier ${i + 1}`, [SOUTH - 1.3, (z0 + z1) / 2], [UNDER.wall + 0.5, (z0 + z1) / 2], 0, 'pier'), c: b.toScene(under, (z0 + z1) / 2) })),
    go('south porch', [WING.x - 1.2, porch], [SOUTH - 0.5, porch]),
    go('south porch door', [SOUTH - 0.8, PORCH_DOOR], [SOUTH + 0.8, PORCH_DOOR], 0, 'blocked'),
    go('between the east wall and the tank', [-149.3, -118.55], [-143.1, -118.55]),
    go('service door', [-147.4, -118.6], [-147.4, -120.4], 0, 'blocked'),
    // Up the steps: each is given at half its height, within a step of both its ends
    go('west steps', [TERRACE_FOOT + 1, stepsZ], [STAIR_WINDOW.on, stepsZ], TERRACE.top / 2),
    go('west door', [STAIR_WINDOW.on, WEST - 1.1], [STAIR_WINDOW.on, WEST + 1], TERRACE.top, 'blocked'),
    ...NORTH_DOORS.flatMap(({ sill, z }, i) => [
      go(`north steps ${i + 1}`, [LANDING.x + flightRun(sill, DOOR_TREAD) + 0.6, z], [NORTH + 0.6, z], sill / 2),
      go(`north door ${i + 1}`, [NORTH + 0.6, z], [NORTH - 1, z], sill, 'blocked'),
    ]),
  ];
}

export function buildRappEngineering({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  northBlock(b);
  terrace(b);
  southBlock(b);
  wings(b);
  for (const [x, z, deck] of ROOF_BOXES) b.box('steel', x - ROOF_BOX.half, x + ROOF_BOX.half, deck, deck + ROOF_BOX.h, z - ROOF_BOX.half, z + ROOF_BOX.half);
  // The name on the west wall (wording guessed), and the small plaque beside it
  b.sign('ROBERT GLEN RAPP', [-158.3, WEST], [-161.1, WEST], 3.15, 3.45, '#1E1E20', false, 'sans');
  b.sign('ENGINEERING RESEARCH BUILDING', [-158.3, WEST], [-161.1, WEST], 2.8, 3.1, '#1E1E20', false, 'sans');
  b.box('black', -162.0, -161.6, 1.4, 1.85, WEST - 0.03, WEST, { skip: 'front', bottom: true });

  const T = TERRACE, box = (x0, x1, z0, z1) => rectangle(x0, x1, z0, z1).map(([x, z]) => b.toScene(x, z));
  const ramp = (foot, head, z, y1) => ({ from: b.toScene(foot, z), to: b.toScene(head, z), y0: 0, y1 });
  const overhang = { height: UNDER.soffit, ring: box(...OVERHANG) }, porch = { height: PORCH.ceiling, ring: box(...PORCH_PLAN) };
  const landings = NORTH_DOORS.map(({ sill, z }) => ({ sill, z, z0: z - LANDING.half, z1: z + LANDING.half, foot: LANDING.x + flightRun(sill, DOOR_TREAD) }));
  const outline = [[NORTH, EAST], [NORTH, WEST], [WING.x, WEST], [WING.x, WING.z1], [SOUTH, WING.z1], [SOUTH, EAST]].map(([x, z]) => b.toScene(x, z));
  return {
    height: TOP,
    collision: collision(b),
    walk: [
      { ring: box(T.x0, T.x1, T.z0, WEST), y: T.top },
      { ring: box(T.x1 - 0.05, TERRACE_FOOT, T.z0, T.cheek), ramp: ramp(TERRACE_FOOT, T.x1, T.z0, T.top) },
      ...landings.flatMap(({ sill, z, z0, z1, foot }) => [
        { ring: box(NORTH, LANDING.x, z0, z1), y: sill },
        { ring: box(LANDING.x - 0.05, foot, z0, z1), ramp: ramp(foot, LANDING.x, z, sill) },
      ]),
    ],
    ceilings: [overhang, porch],
    roofs: [
      // The solid ground plan first, so no surveyed tree stands inside it, however short
      ...BLOCKS.map(([x0, x1, z0, z1]) => ({ height: 0.1, ring: box(x0, x1, z0, z1) })),
      ...BLOCKS.map(([x0, x1, z0, z1, top]) => ({ height: top, ring: box(x0, x1, z0, z1) })),
      overhang, porch,
    ],
    paved: [ // no grass or trees through these
      box(T.x0, TERRACE_FOOT, T.z0, WEST), porch.ring, overhang.ring,
      ...landings.map(({ z0, z1, foot }) => box(NORTH, foot, z0, z1)),
    ],
    passages: passages(b),
    minimap: [outline, box(SHED.x0, SHED.x1, EAST, SHED.z1)],
  };
}
