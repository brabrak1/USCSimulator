// Corwin D. Denney Research Center (USC code DRB): a three-story white block
// with deep upright fins, sloped hoods over its windows, a brick base and three
// windowless brick towers. Built from USC's footprint and entrance points, LiDAR
// roof heights and street photographs from the northwest, southwest, southeast
// and north (see LANDMARKS.md).
// Measured: the outline, the west and south fins, the two piers, the doors'
// places, the main roof (11.6 m).
// Read from photographs, about 0.2 m: the three window rows, the hoods, the
// parapet's foot, the brick base; more loosely, the windows beside the north
// tower and the lettering.
// Guesses:
//   * the middle west tower's height (14.0 m: OpenStreetMap's; LiDAR says 11.6);
//   * all fins 0.36 m thick (the survey draws every other one thinner); the north
//     fins' places (copied from the south) and the number on the east block;
//   * the whole south end with its deep west bay, the east block's north side,
//     the south tower's slot, the flat ends of the west wall;
//   * the whole main entrance front: windows, glazed screen and door sizes;
//   * the two piers' height (3 m); what they carry is unknown, so nothing is drawn;
//   * the windows' depth (0.1 m) and divisions, both stair doors' looks, all colors.
// Everything stands at y = 0 and all doors are shut.
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';

const BRICK = 'pardeeBrick', WHITE = 'offWhite', FLAT = 'gravel', BAR = 'darkFrame', GLASS = 'glassLight', BIG_GLASS = 'glassLight', JOINT = 'paleGranite';
const SCENE = { x: 0, z: 0, angle: 0 }; // the building is square to the scene: x east, z south
const GROUND = -0.02; // walls start 2 cm down
const LAP = 0.05; // the tower's back starts this far below the roof

// ---------- heights ----------
const TOP = 11.6, TOWER_TOP = 14, PIER_TOP = 3;
const BASE = 1.2; // the brick's top
const ROWS = [[1.2, 2.05], [4.9, 5.9], [8.5, 9.5]]; // window sills and heads
// A hood's front lip, and where its underside and its slope meet the wall
const LOWER = { foot: 2.05, top: 2.2, wallFoot: 2.05, wallTop: 3.3 };
const MIDDLE = { foot: 5.7, top: 5.85, wallFoot: 5.9, wallTop: 6.95 };
const PARAPET = 9.6; // the foot of the parapet, flush with the fins

// ---------- plan ----------
const RECESS = 0.1; // the glass's depth in the wall
const DEPTH = 1.22, DEEP = 2.81; // how far the fins stand out; the southwest bay's depth
const HALF_FIN = 0.18;
// Fins as [start, end] along their wall, from their middles; lo, hi: the ends of the run
const fins = (middles, lo, hi) => middles.map((m, i) => [i === 0 ? lo : m - HALF_FIN, i === middles.length - 1 ? hi : m + HALF_FIN]);
const EAST_FINS = fins([-522.1, -519.225, -516.35, -513.475, -510.6], -522.3, -510.43);

// A face runs along x (at: its z) or along z (at: its x) and looks the way of
// `out`. Its depths (d) are measured into the building: the fins' fronts are at -depth.
const FINNED = [
  { axis: 'z', at: -541.83, out: -1, depth: DEPTH, fins: fins([-90.42, -86.25, -83.38, -80.52, -77.48, -74.45, -71.41, -68.37], -90.6, -68.19) },
  { axis: 'z', at: -541.83, out: -1, depth: DEPTH, fins: fins([-122.77, -119.75, -116.69, -113.64, -110.62, -107.59, -104.54, -100.44], -122.95, -100.27) },
  { axis: 'x', at: -58.81, out: 1, depth: DEPTH, fins: fins([-537.72, -534.67, -531.7, -528.2], -537.9, -528.01) },
  { axis: 'x', at: -60.4, out: 1, depth: DEEP, fins: [[-541.83, -541.45], [-537.9, -537.54]], drawn: 1 }, // the second fin is the south run's first
  { axis: 'x', at: -130.84, out: -1, depth: DEPTH, fins: fins([-541.63, -537.72, -534.67, -531.7, -528.2], -541.83, -528.05), openTop: true },
  { axis: 'x', at: -109.51, out: -1, depth: DEPTH, fins: EAST_FINS, buried: true }, // buried: the first fin's outer side is inside the main block
  { axis: 'x', at: -81.37, out: 1, depth: DEPTH, fins: EAST_FINS, buried: true, openTop: true },
];
const drawnFins = (f) => f.fins.slice(0, f.drawn);
const bays = (f) => f.fins.slice(1).map(([start], i) => [f.fins[i][1], start]);

const TOWER = { x0: -540.99, x1: -538.67, z0: -98.57, z1: -92.29 }; // the middle west one
const PIERS = [{ x0: -508.85, x1: -507.33, z0: -91.79, z1: -91.49 }, { x0: -508.88, x1: -507.35, z0: -99.18, z1: -98.88 }];
const MAIN_DOORS = [-97.03, -95.45, -93.99]; // z, on the wall at x -512.5
const NORTH_DOOR = -524.05, SOUTH_DOOR = -524.02; // x, in the towers' sides toward the notches
const DOOR = { w: 1.0, h: 2.15 };
const SCREEN = { z0: -98.38, z1: -92.51, top: 2.6 }; // between two small nibs in USC's outline

// The outline without the middle west tower: the walls (d 0), or out to the fins' fronts (d DEPTH)
const outline = (d) => [
  [-541.83, -130.84 - d], [-528.05, -130.84 - d], [-528.05, -129.98], [-526.32, -129.98], [-526.32, -130.92], [-522.96, -130.92],
  [-522.96, -124.7], [-525.15, -124.7], [-525.15, -122.88], [-522.3, -122.88],
  [-522.3, -109.51 - d], [-510.43, -109.51 - d], [-510.43, -104.56], [-512.5, -104.46],
  [-512.5, -86.43], [-510.43, -86.33], [-510.43, -81.37 + d], [-522.3, -81.37 + d],
  [-522.3, -68], [-525.12, -68], [-525.12, -66.18], [-522.93, -66.18],
  [-522.93, -59.95], [-526.29, -59.95], [-526.29, -60.89], [-528.01, -60.89], [-528.01, -58.81 + d],
  ...(d ? [[-541.83, -57.59], [-541.83, -68.19], [-543.05, -68.19], [-543.05, -90.6]] : [[-537.9, -58.81], [-537.9, -60.4], [-541.83, -60.4], [-541.83, -90.6]]),
  [-538.67, -90.6], [-538.67, -100.27],
  ...(d ? [[-543.05, -100.27], [-543.05, -122.95], [-541.83, -122.95]] : [[-541.83, -100.27]]),
];
const CORE = outline(0), WHOLE = outline(DEPTH);

// ---------- helpers ----------
const at = (f, s, y, d) => (f.axis === 'x' ? [s, y, f.at - f.out * d] : [f.at - f.out * d, y, s]);
const facing = (f, o, y = 0) => (f.axis === 'x' ? [0, y, f.out * o] : [f.out * o, y, 0]);
const alongX = (z, out) => ({ axis: 'x', at: z, out });
const alongZ = (x, out) => ({ axis: 'z', at: x, out });

// An upright piece of a face at depth d
const panel = (b, layer, f, s0, s1, y0, y1, d = 0) => b.quad(layer, at(f, s0, y0, d), at(f, s1, y0, d), at(f, s1, y1, d), at(f, s0, y1, d), facing(f, 1));
// An upright piece running into the building at s, looking along the face (dir 1 or -1)
const side = (b, layer, f, s, dir, d0, d1, y0, y1) => b.quad(layer, at(f, s, y0, d0), at(f, s, y0, d1), at(f, s, y1, d1), at(f, s, y1, d0), f.axis === 'x' ? [dir, 0, 0] : [0, 0, dir]);
// A level or sloping piece from height y0 at depth d0 to y1 at d1, looking up (1) or down (-1)
const slab = (b, layer, f, s0, s1, d0, y0, d1, y1, up) => b.quad(layer, at(f, s0, y0, d0), at(f, s1, y0, d0), at(f, s1, y1, d1), at(f, s0, y1, d1), facing(f, (up * (y1 - y0)) / (d1 - d0), up));
// The part of the ground plan between two depths of a face
const planOf = (f, [s0, s1], d0, d1) => {
  const p = f.at - f.out * d0, q = f.at - f.out * d1, lo = Math.min(p, q), hi = Math.max(p, q);
  return f.axis === 'x' ? { x0: s0, x1: s1, z0: lo, z1: hi } : { x0: lo, x1: hi, z0: s0, z1: s1 };
};
const evenly = (n, s0, s1) => Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n);

// The sides of a recess in a wall
function lining(b, layer, f, s0, s1, y0, y1, sill = true) {
  side(b, layer, f, s0, 1, 0, RECESS, y0, y1);
  side(b, layer, f, s1, -1, 0, RECESS, y0, y1);
  slab(b, layer, f, s0, s1, 0, y1, RECESS, y1, -1);
  if (sill) slab(b, layer, f, s0, s1, 0, y0, RECESS, y0, 1);
}

// A dark-framed window set into a wall, with `lights` panes side by side
function windowIn(b, f, s0, s1, y0, y1, lights = 2) {
  const w = 0.05, d = RECESS - 0.02;
  lining(b, WHITE, f, s0, s1, y0, y1);
  panel(b, GLASS, f, s0, s1, y0, y1, RECESS);
  panel(b, BAR, f, s0, s1, y0, y0 + w, d);
  panel(b, BAR, f, s0, s1, y1 - w, y1, d);
  const lines = evenly(lights, s0 + w / 2, s1 - w / 2);
  for (const s of lines) panel(b, BAR, f, s - w / 2, s + w / 2, y0 + w, y1 - w, d);
}

// A flat wall up to the roof with rows of windows: panes are [start, end] along it
function windowWall(b, f, s0, s1, panes, { rows = ROWS, brick = true, from = GROUND, lights = 2 } = {}) {
  let y = from;
  if (brick) { panel(b, BRICK, f, s0, s1, y, BASE); y = BASE; }
  for (const [sill, head] of rows) {
    if (sill - y > 0.001) panel(b, WHITE, f, s0, s1, y, sill);
    let s = s0;
    for (const [p0, p1] of panes) {
      panel(b, WHITE, f, s, p0, sill, head);
      windowIn(b, f, p0, p1, sill, head, lights);
      s = p1;
    }
    panel(b, WHITE, f, s, s1, sill, head);
    y = head;
  }
  panel(b, WHITE, f, s0, s1, y, TOP);
}

// The same in equal bays, with thin upright joints between them
function flatWall(b, f, s0, s1, n, options) {
  const lines = evenly(n, s0, s1);
  windowWall(b, f, s0, s1, lines.slice(1).map((s, i) => [lines[i] + 0.15, s - 0.15]), options);
  for (const s of lines.slice(1, -1)) panel(b, JOINT, f, s - 0.015, s + 0.015, Math.max(BASE, options?.from ?? 0), TOP, -0.01);
}

// A brick wall with a shut door
function doorWall(b, f, s0, s1, mid) {
  const d0 = mid - DOOR.w / 2, d1 = mid + DOOR.w / 2;
  panel(b, BRICK, f, s0, d0, GROUND, TOP);
  panel(b, BRICK, f, d1, s1, GROUND, TOP);
  panel(b, BRICK, f, d0, d1, DOOR.h, TOP);
  lining(b, BAR, f, d0, d1, GROUND, DOOR.h, false);
  panel(b, BAR, f, d0, d1, GROUND, DOOR.h, RECESS);
  panel(b, BIG_GLASS, f, mid - 0.1, mid + 0.1, 1.1, 1.8, RECESS - 0.015);
}

// ---------- finned walls ----------
function hood(b, f, s0, s1, { foot, top, wallFoot, wallTop }) {
  panel(b, WHITE, f, s0, s1, foot, top, -f.depth);
  slab(b, WHITE, f, s0, s1, -f.depth, top, 0, wallTop, 1);
  slab(b, WHITE, f, s0, s1, -f.depth, foot, 0, wallFoot, -1);
}

// From the middle hood to the roof
function upperPart(b, f, s0, s1, lights) {
  hood(b, f, s0, s1, MIDDLE);
  const [sill, head] = ROWS[2];
  panel(b, WHITE, f, s0, s1, MIDDLE.wallTop, sill);
  windowIn(b, f, s0, s1, sill, head, lights);
  panel(b, WHITE, f, s0, s1, head, PARAPET);
  slab(b, WHITE, f, s0, s1, -f.depth, PARAPET, 0, PARAPET, -1);
  panel(b, WHITE, f, s0, s1, PARAPET, TOP, -f.depth);
}

// One side of a fin. A short fin's stops at the hood's underside, which rises toward the wall.
function finSide(b, f, s, sign, short) {
  side(b, WHITE, f, s, sign, -f.depth, 0, GROUND, short ? MIDDLE.foot : TOP);
  if (short) b.tri(WHITE, at(f, s, MIDDLE.foot, -f.depth), at(f, s, MIDDLE.foot, 0), at(f, s, MIDDLE.wallFoot, 0), f.axis === 'x' ? [sign, 0, 0] : [0, 0, sign]);
}

// openTop: the top story is one wide recess, and the inner fins end under its hood
function finnedWall(b, f) {
  drawnFins(f).forEach(([s0, s1], i) => {
    const short = f.openTop && i > 0 && i < f.fins.length - 1;
    panel(b, WHITE, f, s0, s1, GROUND, short ? MIDDLE.foot : TOP, -f.depth);
    if (!(f.buried && i === 0)) finSide(b, f, s0, -1, short);
    finSide(b, f, s1, 1, short);
  });
  for (const [s0, s1] of bays(f)) {
    panel(b, BRICK, f, s0, s1, GROUND, BASE);
    windowIn(b, f, s0, s1, ...ROWS[0]);
    hood(b, f, s0, s1, LOWER);
    panel(b, WHITE, f, s0, s1, LOWER.wallTop, ROWS[1][0]);
    windowIn(b, f, s0, s1, ...ROWS[1]);
    if (!f.openTop) upperPart(b, f, s0, s1, 2);
  }
  if (f.openTop) upperPart(b, f, f.fins[0][1], f.fins.at(-1)[0], 10);
}

// ---------- the other walls ----------
const plain = (b, layer, f, s0, s1) => panel(b, layer, f, s0, s1, GROUND, TOP);

function stairTowers(b) {
  // North tower, the slot west of it and the door notch south of it
  plain(b, BRICK, alongX(-130.92, -1), -526.32, -522.96);
  plain(b, BRICK, alongZ(-522.96, 1), -130.92, -124.7);
  plain(b, BRICK, alongZ(-526.32, -1), -130.92, -129.98);
  doorWall(b, alongX(-124.7, 1), -525.15, -522.96, NORTH_DOOR);
  plain(b, WHITE, alongZ(-528.05, 1), -130.84, -129.98);
  windowWall(b, alongX(-129.98, -1), -528.05, -526.32, [[-527.85, -526.52]], { rows: [[0.3, 2.05], [3.9, 5.9], [7.6, 9.5]], brick: false, lights: 1 });
  plain(b, WHITE, alongZ(-525.15, 1), -124.7, -122.88);
  plain(b, WHITE, alongX(-122.88, -1), -525.15, -522.3);
  b.sign('CORWIN D. DENNEY', [-522.96, -125.1], [-522.96, -127.7], 2.35, 2.6, '#0E0C0B', false, 'sans');
  b.sign('RESEARCH CENTER', [-522.96, -125.1], [-522.96, -127.55], 2.0, 2.25, '#0E0C0B', false, 'sans');

  // South tower, its slot and its door notch
  plain(b, BRICK, alongX(-59.95, 1), -526.29, -522.93);
  plain(b, BRICK, alongZ(-522.93, 1), -66.18, -59.95);
  plain(b, BRICK, alongZ(-526.29, -1), -60.89, -59.95);
  doorWall(b, alongX(-66.18, -1), -525.12, -522.93, SOUTH_DOOR);
  plain(b, WHITE, alongZ(-528.01, 1), -60.89, -58.81);
  plain(b, WHITE, alongX(-60.89, 1), -528.01, -526.29);
  plain(b, WHITE, alongZ(-525.12, 1), -68, -66.18);
  plain(b, WHITE, alongX(-68, 1), -525.12, -522.3);
}

function westTower(b) {
  const { x0, x1, z0, z1 } = TOWER;
  b.box(BRICK, x0, x1, GROUND, TOWER_TOP, z0, z1, { skip: 'right', topLayer: FLAT });
  panel(b, BRICK, alongZ(x1, 1), z0, z1, TOP - LAP, TOWER_TOP); // its back, over the roof
  // The slots either side of it
  plain(b, WHITE, alongZ(x1, -1), z1, -90.6);
  plain(b, WHITE, alongZ(x1, -1), -100.27, z0);
  plain(b, WHITE, alongX(-90.6, -1), -541.83, x1);
  plain(b, WHITE, alongX(-100.27, 1), -541.83, x1);
}

function entranceFront(b) {
  const f = alongZ(-512.5, 1), ends = [-98.58, -92.31], { z0, z1, top } = SCREEN;
  flatWall(b, f, -104.46, ends[0], 2);
  flatWall(b, f, ends[1], -86.43, 2);
  flatWall(b, f, ...ends, 2, { rows: ROWS.slice(1), brick: false, from: top });
  // The glazed screen with its three doors
  panel(b, WHITE, f, ends[0], z0, GROUND, top);
  panel(b, WHITE, f, z1, ends[1], GROUND, top);
  lining(b, WHITE, f, z0, z1, GROUND, top, false);
  panel(b, BIG_GLASS, f, z0, z1, GROUND, top, RECESS);
  const bar = (s0, s1, y0, y1) => panel(b, BAR, f, s0, s1, y0, y1, RECESS - 0.02), w = 0.06;
  bar(z0, z0 + w, GROUND, top);
  bar(z1 - w, z1, GROUND, top);
  bar(z0 + w, z1 - w, top - w, top);
  bar(z0 + w, z1 - w, DOOR.h, DOOR.h + 0.08);
  for (const mid of MAIN_DOORS) {
    const s0 = mid - DOOR.w / 2, s1 = mid + DOOR.w / 2;
    bar(s0 - 0.08, s0, GROUND, DOOR.h);
    bar(s1, s1 + 0.08, GROUND, DOOR.h);
    bar(s0, s1, GROUND, 0.2);
    bar(s0, s1, 1.0, 1.06);
  }
  // The short returns beside it, 10 cm off square, and the east block's blank ends
  const cheek = (xa, za, xb, zb, n) => b.quad(WHITE, [xa, GROUND, za], [xb, GROUND, zb], [xb, TOP, zb], [xa, TOP, za], n);
  cheek(-510.43, -104.56, -512.5, -104.46, [0.05, 0, 1]);
  cheek(-512.5, -86.43, -510.43, -86.33, [0.05, 0, -1]);
  plain(b, WHITE, alongZ(-510.43, 1), -109.51, -104.56);
  plain(b, WHITE, alongZ(-510.43, 1), -86.33, -81.37);
  for (const p of PIERS) b.box(WHITE, p.x0, p.x1, GROUND, PIER_TOP, p.z0, p.z1);
}

function mainBlock(b) {
  for (const f of FINNED) finnedWall(b, f);
  plain(b, WHITE, alongZ(-537.9, -1), -60.4, -58.81); // the deep southwest bay's east side, up to the fin
  // Flat walls: the two either side of the east block, and the ends of the west front
  flatWall(b, alongZ(-522.3, 1), -122.88, -110.73, 4);
  flatWall(b, alongZ(-522.3, 1), -80.15, -68, 4);
  flatWall(b, alongZ(-541.83, -1), -130.84, -122.95, 3);
  flatWall(b, alongZ(-541.83, -1), -68.19, -60.4, 3);
  b.flat(FLAT, WHOLE, TOP);
}

// ---------- walking ----------
function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Denney, ${name}`, from, to, 0, kind);
  return [
    go('north stair notch', [-521.5, -123.79], [-524.6, -123.79]),
    go('south stair notch', [-521.5, -67.09], [-524.6, -67.09]),
    go('slot south of the west tower', [-544, -91.44], [-539.3, -91.44]),
    go('slot north of the west tower', [-544, -99.42], [-539.3, -99.42]),
    go('slot beside the north tower', [-527.18, -133], [-527.18, -130.6]),
    go('slot beside the south tower', [-527.15, -56.8], [-527.15, -60.2]),
    go('west bay', [-544, -69.89], [-542.4, -69.89]),
    go('deep southwest bay', [-539.67, -56.8], [-539.67, -59.8]),
    go('between the piers', [-506.5, -95.45], [-511.8, -95.45]),
    go('south pier', [-508.1, -92.4], [-508.1, -90.9], 'blocked'),
    go('north pier', [-508.1, -99.8], [-508.1, -98.3], 'blocked'),
    ...MAIN_DOORS.map((z, i) => go(`main door ${i + 1}`, [-511.6, z], [-513.6, z], 'blocked')),
    go('north stair door', [NORTH_DOOR, -123.8], [NORTH_DOOR, -125.7], 'blocked'),
    go('south stair door', [SOUTH_DOOR, -67.1], [SOUTH_DOOR, -65.2], 'blocked'),
  ];
}

export function buildDenney({ layers, index }) {
  const b = new Builder(layers, SCENE, index);
  mainBlock(b);
  stairTowers(b);
  westTower(b);
  entranceFront(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const plan = (r) => scene(rectangle(r.x0, r.x1, r.z0, r.z1));
  const box = (r, y0, y1) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, y0, y1);
  const finPlans = FINNED.flatMap((f) => drawnFins(f).map((s) => planOf(f, s, -f.depth, 0)));
  const bayPlans = FINNED.flatMap((f) => bays(f).map((s) => planOf(f, s, -f.depth, 0)));
  const covered = bayPlans.map((r) => ({ height: LOWER.foot, ring: plan(r) }));
  return {
    height: TOWER_TOP,
    collision: [
      ringSolid(b, CORE, -Infinity, TOP),
      box(TOWER, -Infinity, TOWER_TOP),
      ...finPlans.map((r) => box(r, -Infinity, TOP)),
      ...bayPlans.map((r) => box(r, LOWER.foot, TOP)), // overhead: hoods and parapet, from the lowest underside up
      ...PIERS.map((r) => box(r, -Infinity, PIER_TOP)),
    ],
    // The whole outline first, so no surveyed tree stands inside it, however short
    roofs: [
      { height: 0.1, ring: scene(WHOLE) }, { height: 0.1, ring: plan(TOWER) },
      { height: TOP, ring: scene(WHOLE) }, { height: TOWER_TOP, ring: plan(TOWER) },
      ...PIERS.map((r) => ({ height: PIER_TOP, ring: plan(r) })),
      ...covered,
    ],
    ceilings: covered,
    passages: passages(b),
    minimap: [scene(WHOLE), plan(TOWER)],
  };
}
