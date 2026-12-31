// Ethel Percy Andrus Gerontology Center (USC code GER): two tall brick storeys
// over an open arcade that can be walked all the way round, under a flat roof
// with a deep pale overhang, round a court open to the sky. Built from USC's
// footprint (which draws every pier) and entrance points, LiDAR roof heights,
// five street photographs and an aerial photograph (see LANDMARKS.md).
// Measured: the plan, all piers and so the arches' spacing and stepped sides,
// the court, most doors' places, the roofs (12.1, 12.4, 13.4 and 16.9 m).
// Read from photographs: the arches' height, the slots, the wall top (11.75 m),
// the overhang's soffit, the back walls on the north, west and south, the
// lettering; from the aerial, the domes, the wells and the court's brick rim.
// Guesses:
//   * the court's upper walls (slots like the outside) and its rim's height;
//   * the breezeway's flat ceiling; every ceiling over the walks (3.5 m, pale);
//   * the brick back walls in bays no photograph shows, all door sizes and looks;
//   * the soffit's incised rectangles: one to a slot, their size;
//   * the wells' depth and equipment, the penthouse's and roof box's walls, the
//     vent's place, the domes' shape; the paving; all colors (by eye).
// Adjusted: the 0.65 m gaps behind the court's north and south piers are filled
// with brick, so nobody gets stuck: those arches are alcoves. The west doors in
// the 7th and 8th bays stand up to 1.2 m from USC's points, as in the photograph.
// Everything stands at y = 0 and all doors are shut. Left out: the few steps on
// the east side, the hedges, the pattern in the paving.
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, wallSolids, openingPassages, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'andrusBrick', PALE = 'limestone', LINE = 'castStone', FLAT = 'gravel', DARK = 'darkFrame';

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const CEILING = 3.5; // over every covered walk; the upper walls start here
const EAVE = 11.75, SLAB = 12.1, DECK = 12.4; // the overhang's underside and top, and the main roof
const RIM = 12.75; // top of the brick round the court
const FLOOR = 0.03; // paving under the covered walks; the court shows the campus's own ground, with USC's planting beds

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const BLOCK = { x0: -289.55, x1: -228.95, z0: -429.59, z1: -387.18 };
const SLAB_EDGE = { x0: -292.55, x1: -225.95, z0: -432.59, z1: -384.18 };
const COURT = { x0: -270.9, x1: -247.61, z0: -415.23, z1: -401.02 };
const ROOMS = { x0: -287.45, x1: -231.07, z0: -427.48, z1: -389.29 }; // the ground floor's outer walls
const GAP = { x0: -272.35, x1: -246.14, z0: -416.95 }; // between its two legs: breezeway, court, and the walk behind the court's west piers
const ROOMS_RING = [
  [ROOMS.x1, ROOMS.z0], [ROOMS.x1, ROOMS.z1], [GAP.x1, ROOMS.z1], [GAP.x1, GAP.z0],
  [GAP.x0, GAP.z0], [GAP.x0, ROOMS.z1], [ROOMS.x0, ROOMS.z1], [ROOMS.x0, ROOMS.z0],
];
const THICK = 0.8, COURT_THICK = 0.79; // of the arcade walls
const EAST_ROW = COURT.z1 + COURT_THICK, WEST_ROW = COURT.z0 - COURT_THICK; // the far faces of the court's east and west walls

const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);
// What lies between a rectangle and a smaller one inside it, in four pieces
const around = (o, i) => [
  { ...o, z1: i.z0 }, { ...o, z0: i.z1 },
  { x0: o.x0, x1: i.x0, z0: i.z0, z1: i.z1 }, { x0: i.x1, x1: o.x1, z0: i.z0, z1: i.z1 },
];

// Covered walks: the arcade's four sides, the breezeway, behind the court's west piers
const INNER = { x0: BLOCK.x0 + THICK, x1: BLOCK.x1 - THICK, z0: BLOCK.z0 + THICK, z1: BLOCK.z1 - THICK };
const COVERED = [
  ...around(INNER, ROOMS),
  { x0: GAP.x0, x1: GAP.x1, z0: EAST_ROW, z1: ROOMS.z1 },
  { x0: GAP.x0, x1: GAP.x1, z0: GAP.z0, z1: WEST_ROW },
];
// Their paving, which runs on through the arches
const PAVED = [
  ...around(BLOCK, ROOMS),
  { x0: GAP.x0, x1: GAP.x1, z0: COURT.z1, z1: ROOMS.z1 },
  { x0: GAP.x0, x1: GAP.x1, z0: GAP.z0, z1: COURT.z0 },
  { x0: GAP.x0, x1: COURT.x0, z0: COURT.z0, z1: COURT.z1 },
  { x0: COURT.x1, x1: GAP.x1, z0: COURT.z0, z1: COURT.z1 },
];

// ---------- arches ----------
// Round, with sides stepping in from both faces to the middle of the wall
const SPRING = 1.1, FACE_R = 1.935, STEP = 0.1, STEPS = 4, NARROW_R = FACE_R - STEP * STEPS;
const RING_R = 2.275; // the flush ring of upright bricks ends here; neighbors all but meet over the piers
const ARC = 10; // flat pieces in each arch (even, so that one corner is the crown)
const SLICES = 12; // collision steps under each arch
const ARCH = { y: 0, w: NARROW_R * 2, h: SPRING + NARROW_R, arch: 'round', fill: null };

const spaced = (n, mid, pitch) => Array.from({ length: n }, (_, i) => mid + (i - (n - 1) / 2) * pitch);
const LONG_BAYS = spaced(13, -259.2055, 4.559), SHORT_BAYS = spaced(9, -408.3925, 4.565);
const COURT_LONG = spaced(5, -259.24, 4.56), COURT_SHORT = spaced(3, -408.125, 4.57);

// Every line runs with the outside on its right. face, back: the stretch of the
// wall's two sides that shows; solid: the stretch that blocks, where another
// wall already blocks the corners.
const OUTER = [
  { name: 'east arcade', line: [[BLOCK.x0, BLOCK.z1], [BLOCK.x1, BLOCK.z1]], bays: LONG_BAYS, back: [INNER.x0, INNER.x1], slots: spaced(25, -259.22, 2.28) },
  { name: 'west arcade', line: [[BLOCK.x1, BLOCK.z0], [BLOCK.x0, BLOCK.z0]], bays: LONG_BAYS, back: [INNER.x0, INNER.x1], slots: spaced(25, -259.22, 2.28) },
  { name: 'north arcade', line: [[BLOCK.x1, BLOCK.z1], [BLOCK.x1, BLOCK.z0]], bays: SHORT_BAYS, back: [INNER.z0, INNER.z1], solid: [[BLOCK.x1, INNER.z1], [BLOCK.x1, INNER.z0]], slots: spaced(17, -408.39, 2.28) },
  { name: 'south arcade', line: [[BLOCK.x0, BLOCK.z0], [BLOCK.x0, BLOCK.z1]], bays: SHORT_BAYS, back: [INNER.z0, INNER.z1], solid: [[BLOCK.x0, INNER.z0], [BLOCK.x0, INNER.z1]], slots: spaced(17, -408.39, 2.28) },
].map((w) => ({ ...w, thick: THICK }));
const COURT_ROWS = [
  { name: 'court, east arch', line: [[GAP.x0, EAST_ROW], [GAP.x1, EAST_ROW]], bays: COURT_LONG, thick: COURT_THICK, back: [COURT.x0, COURT.x1] }, // seen from the breezeway
  { name: 'court, west arch', line: [[GAP.x0, COURT.z0], [GAP.x1, COURT.z0]], bays: COURT_LONG, thick: COURT_THICK, face: [COURT.x0, COURT.x1], back: [GAP.x0, GAP.x1] },
];
// The alcoves run back to the ground floor's own walls. door: in the back wall
const ALCOVES = [
  { line: [[COURT.x1, COURT.z0], [COURT.x1, COURT.z1]], bays: COURT_SHORT, thick: GAP.x1 - COURT.x1, door: -403.13 },
  { line: [[COURT.x0, COURT.z1], [COURT.x0, COURT.z0]], bays: COURT_SHORT, thick: COURT.x0 - GAP.x0 },
];
const COURT_WALLS = [ // above the arches, all facing the court
  { line: [[COURT.x1, COURT.z1], [COURT.x0, COURT.z1]], slots: spaced(9, -259.24, 2.28) },
  { line: [[COURT.x0, COURT.z0], [COURT.x1, COURT.z0]], slots: spaced(9, -259.24, 2.28) },
  { line: ALCOVES[0].line, slots: spaced(5, -408.125, 2.28) },
  { line: ALCOVES[1].line, slots: spaced(5, -408.125, 2.28) },
];

// The breezeway's free-standing piers: a cross with stepped corners, 0.8 m across
const PIERS = [-392.13, -396.7].flatMap((z) => Array.from({ length: 6 }, (_, k) => [-270.64 + 4.556 * k, z]));
const PIER_HALF = 0.4;
const QUARTER = [[0.4, 0.1], [0.3, 0.1], [0.3, 0.2], [0.2, 0.2], [0.2, 0.3], [0.1, 0.3], [0.1, 0.4]];
const PIER_PLAN = [...QUARTER, ...QUARTER.map(([x, z]) => [-z, x]), ...QUARTER.map(([x, z]) => [-x, -z]), ...QUARTER.map(([x, z]) => [z, -x])];

// ---------- slot windows ----------
// Four brick steps lead in to the glass. Half width, bottom and top at step k:
const slotAt = (k) => ({ half: 0.725 - 0.1 * k, y0: 3.9 + 0.0875 * k, y1: 11.1 - 0.1 * k });
const SLOT_STEP = 0.08, TRANSOM = [7.4, 7.6];

// ---------- the ground floor's walls ----------
// glass: [from, to] glazed from floor to ceiling, with a pair of doors in the
// middle of `door`; doors: plain ones
const ROOM_WALLS = [
  { line: [[ROOMS.x1, ROOMS.z1], [ROOMS.x1, ROOMS.z0]], glass: [{ from: ROOMS.z0, to: -413.0 }], doors: [-390.19, -404.01, -406.03, -408.39] },
  { line: [[ROOMS.x1, ROOMS.z0], [ROOMS.x0, ROOMS.z0]], doors: [-258.4, -260.2],
    glass: [{ from: -234.1, to: ROOMS.x1 }, { from: -255.9, to: -253.3, door: -254.31 }, { from: -265.2, to: -263.0, door: -264.0 }] },
  { line: [[ROOMS.x0, ROOMS.z0], [ROOMS.x0, ROOMS.z1]], glass: [{ from: -401.5, to: -392.4 }], doors: [-406.18, -408.37] },
  { line: [[ROOMS.x0, ROOMS.z1], [GAP.x0, ROOMS.z1]] },
  { line: [[GAP.x1, ROOMS.z1], [ROOMS.x1, ROOMS.z1]] },
  // The breezeway's two sides
  { line: [[GAP.x1, EAST_ROW], [GAP.x1, ROOMS.z1]], doors: [-390.34] },
  { line: [[GAP.x0, ROOMS.z1], [GAP.x0, EAST_ROW]], doors: [-394.53] },
  // The walk behind the court's west piers, and its two ends
  { line: [[GAP.x0, GAP.z0], [GAP.x1, GAP.z0]], doors: [-254.56, -263.68] },
  { line: [[GAP.x1, GAP.z0], [GAP.x1, WEST_ROW]] },
  { line: [[GAP.x0, WEST_ROW], [GAP.x0, GAP.z0]] },
];
const DOOR = { w: 0.95, h: 2.2, frame: 0.06 }, PAIR = 1.7, HEAD = 2.3;

// ---------- the roof ----------
const COPING = { x0: COURT.x0 - THICK, x1: COURT.x1 + THICK, z0: COURT.z0 - THICK, z1: COURT.z1 + THICK };
const PENTHOUSE = { x0: -262.5, x1: -256.5, z0: -426.2, z1: -418.6, top: 16.9 };
const ROOF_BOX = { x0: -279, x1: -272.3, z0: -416, z1: -405, top: 13.4 };
const WELLS = [{ x0: -270, x1: -262.5, z0: -426.5, z1: -419 }, { x0: -256, x1: -247, z0: -426.5, z1: -419 }], WELL_FLOOR = 11.4;
const EQUIPMENT = [
  { x0: -268.9, x1: -266.2, z0: -425.4, z1: -420.2, top: 12.5 }, { x0: -265.3, x1: -263.6, z0: -424.2, z1: -421.0, top: 12.2 },
  { x0: -254.8, x1: -252.0, z0: -425.4, z1: -420.2, top: 12.5 }, { x0: -250.7, x1: -248.3, z0: -424.8, z1: -421.6, top: 12.2 },
];
const DECKS = [ // the main roof, round the wells and the court
  { ...BLOCK, z1: WELLS[0].z0 },
  ...[[BLOCK.x0, WELLS[0].x0], [WELLS[0].x1, WELLS[1].x0], [WELLS[1].x1, BLOCK.x1]].map(([x0, x1]) => ({ x0, x1, z0: WELLS[0].z0, z1: WELLS[0].z1 })),
  { ...BLOCK, z0: WELLS[0].z1, z1: COPING.z0 },
  { x0: BLOCK.x0, x1: COPING.x0, z0: COPING.z0, z1: COPING.z1 },
  { x0: COPING.x1, x1: BLOCK.x1, z0: COPING.z0, z1: COPING.z1 },
  { ...BLOCK, z0: COPING.z1 },
];
const DOMES = [
  [-240.8, -403.9], [-241.2, -399.5], [-245.2, -404], [-244.8, -399.5], [-263, -396.7], [-272.8, -404.0],
  [-272.7, -401.2], [-272.7, -398.4], [-277.3, -404.0], [-277.1, -401.3], [-277.1, -398.4],
];
const VENT = { x: -270.3, z: -389.5, r: 0.45, top: 15.6 };
const OVERHANG = around(SLAB_EDGE, BLOCK), RIM_TOP = around(COPING, COURT);

// ---------- helpers ----------
// A wall's own axes: x along it, z out of it
const frame = (b, [from, to]) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// Its length, and where a campus-grid coordinate falls along it
function along([from, to]) {
  const axis = Math.abs(to[1] - from[1]) > Math.abs(to[0] - from[0]) ? 1 : 0, way = Math.sign(to[axis] - from[axis]);
  return { length: Math.abs(to[axis] - from[axis]), at: (on) => (on - from[axis]) * way };
}
const ordered = (line, values) => values.map(along(line).at).sort((p, q) => p - q);

const pairs = (list) => list.flatMap((p, i) => (i % 2 ? [] : [[p, list[i + 1]]]));

// An upright rectangle in a wall's own axes, at z, looking out (side 1) or back (-1)
function rect(f, layer, s0, s1, y0, y1, z = 0, side = 1) {
  if (s1 - s0 > 1e-4) f.quad(layer, [s0, y0, z], [s1, y0, z], [s1, y1, z], [s0, y1, z], [0, 0, side]);
}

// ---------- arches ----------
const angles = Array.from({ length: ARC }, (_, i) => [(i / ARC) * Math.PI, ((i + 1) / ARC) * Math.PI]);

// Part of a flat ring over an arch centered at c, its bricks standing upright round it
function halfRing(f, c, r0, r1, z, side) {
  const p = (r, a) => [c + r * Math.cos(a), SPRING + r * Math.sin(a), z, r, a * RING_R];
  for (const [a0, a1] of angles) f.quad(BRICK, p(r0, a0), p(r1, a0), p(r1, a1), p(r0, a1), [0, 0, side]);
}

// One side of an arcade wall, from s0 to s1, up to the ceiling's height
function archedFace(f, z, side, [s0, s1], centers) {
  const between = (r) => pairs([s0, ...centers.flatMap((c) => [c - r, c + r]), s1]);
  for (const [a, c] of between(FACE_R)) rect(f, BRICK, a, c, START, SPRING, z, side);
  for (const [a, c] of between(RING_R)) rect(f, BRICK, a, c, SPRING, CEILING, z, side);
  for (const c of centers) {
    halfRing(f, c, FACE_R, RING_R, z, side);
    for (const [a0, a1] of angles) { // the wall over the ring
      const x0 = c + RING_R * Math.cos(a0), x1 = c + RING_R * Math.cos(a1);
      f.quad(BRICK, [x0, SPRING + RING_R * Math.sin(a0), z], [x1, SPRING + RING_R * Math.sin(a1), z], [x1, CEILING, z], [x0, CEILING, z], [0, 0, side]);
    }
  }
}

// The inside of an arch. bands: [radius, z of its front, z of its back], front to back
function throat(f, c, bands) {
  bands.forEach(([r, z0, z1], i) => {
    for (const s of [-1, 1]) f.quad(BRICK, [c + s * r, START, z0], [c + s * r, START, z1], [c + s * r, SPRING, z1], [c + s * r, SPRING, z0], [-s, 0, 0]);
    for (const [a0, a1] of angles) {
      const p = (a, z) => [c + r * Math.cos(a), SPRING + r * Math.sin(a), z, z, SPRING + a * r], middle = (a0 + a1) / 2;
      f.quad(BRICK, p(a0, z0), p(a0, z1), p(a1, z1), p(a1, z0), [-Math.cos(middle), -Math.sin(middle), 0]);
    }
    if (i === bands.length - 1) return;
    // The step to the next band
    const next = bands[i + 1][0], low = Math.min(r, next), high = Math.max(r, next), side = next < r ? 1 : -1;
    rect(f, BRICK, c - high, c - low, START, SPRING, z1, side);
    rect(f, BRICK, c + low, c + high, START, SPRING, z1, side);
    halfRing(f, c, low, high, z1, side);
  });
}

const SIDE_STEPS = Array.from({ length: STEPS }, (_, k) => FACE_R - STEP * k);
const RADII = [...SIDE_STEPS, NARROW_R, ...[...SIDE_STEPS].reverse()];
const bandsThrough = (thick) => RADII.map((r, i) => [r, (-thick * i) / RADII.length, (-thick * (i + 1)) / RADII.length]);

function arcadeWall(b, { line, bays, thick, face, back }) {
  const f = frame(b, line), { length } = along(line), centers = ordered(line, bays), bands = bandsThrough(thick);
  archedFace(f, 0, 1, face ? ordered(line, face) : [0, length], centers);
  archedFace(f, -thick, -1, ordered(line, back), centers);
  for (const c of centers) throat(f, c, bands);
}

// Arches with a wall close behind them: they step in once, then run straight back
function alcoves(b, { line, bays, thick, door }) {
  const f = frame(b, line), { length, at } = along(line), centers = ordered(line, bays), step = COURT_THICK / RADII.length;
  const bands = [...SIDE_STEPS.map((r, i) => [r, -step * i, -step * (i + 1)]), [NARROW_R, -step * STEPS, -thick]];
  archedFace(f, 0, 1, [0, length], centers);
  for (const c of centers) {
    throat(f, c, bands);
    rect(f, BRICK, c - NARROW_R, c + NARROW_R, START, SPRING, -thick);
    const p = (a) => [c + NARROW_R * Math.cos(a), SPRING + NARROW_R * Math.sin(a), -thick];
    for (const [a0, a1] of angles) f.tri(BRICK, [c, SPRING, -thick], p(a0), p(a1), [0, 0, 1]);
  }
  if (door !== undefined) plainDoor(f, at(door), -thick);
}

// ---------- the ground floor ----------
// A shut door standing 2 to 4 cm before the wall at z
function plainDoor(f, s, z = 0) {
  const half = DOOR.w / 2, e = DOOR.frame;
  f.box(DARK, s - half - e, s + half + e, 0, DOOR.h + e, z, z + 0.02, { skip: 'back' });
  f.box('darkStone', s - half, s + half, 0, DOOR.h, z, z + 0.04, { skip: 'back' });
}

// Glazing from floor to ceiling, in dark bars; a pair of doors where `door` is given
function glazing(f, s0, s1, door) {
  rect(f, 'glassLight', s0, s1, START, CEILING);
  const n = Math.max(1, Math.round((s1 - s0) / 1.2));
  const posts = door === undefined ? Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n) : [s0, door - PAIR / 2, door, door + PAIR / 2, s1];
  for (const s of posts) f.box(DARK, Math.max(s0, s - 0.04), Math.min(s1, s + 0.04), START, CEILING, 0, 0.05, { skip: 'back top' });
  for (const [y0, y1] of [[START, 0.12], [HEAD, HEAD + 0.08]]) f.box(DARK, s0, s1, y0, y1, 0, 0.035, { skip: 'back', bottom: true });
}

function roomWall(b, { line, glass = [], doors = [] }) {
  const f = frame(b, line), { length, at } = along(line);
  const panes = glass.map(({ from, to, door }) => [...ordered(line, [from, to]), door]).sort((p, q) => p[0] - q[0]);
  for (const [a, c] of pairs([0, ...panes.flatMap(([s0, s1]) => [s0, s1]), length])) rect(f, BRICK, a, c, START, CEILING);
  for (const [s0, s1, door] of panes) glazing(f, s0, s1, door === undefined ? undefined : at(door));
  for (const on of doors) plainDoor(f, at(on));
}

function groundFloor(b) {
  for (const w of ROOM_WALLS) roomWall(b, w);
  for (const w of [...OUTER, ...COURT_ROWS]) arcadeWall(b, w);
  for (const w of ALCOVES) alcoves(b, w);
  for (const [x, z] of PIERS) b.prism(BRICK, PIER_PLAN.map(([px, pz]) => [x + px, z + pz]), START, CEILING, { cap: false });
  for (const r of COVERED) b.flat(PALE, plan(r), CEILING, -1);
  for (const r of PAVED) b.flat('paving', plan(r), FLOOR);
}

// ---------- the upper floors ----------
function slot(f, c) {
  for (let k = 0; k <= STEPS; k++) {
    const { half, y0, y1 } = slotAt(k), z0 = -SLOT_STEP * k, z1 = z0 - SLOT_STEP;
    // The four sides of this step
    for (const s of [-1, 1]) f.quad(BRICK, [c + s * half, y0, z0], [c + s * half, y0, z1], [c + s * half, y1, z1], [c + s * half, y1, z0], [-s, 0, 0]);
    for (const [y, up] of [[y0, 1], [y1, -1]]) f.quad(BRICK, [c - half, y, z0], [c + half, y, z0], [c + half, y, z1], [c - half, y, z1], [0, up, 0]);
    if (k === STEPS) {
      rect(f, 'glass', c - half, c + half, y0, y1, z1);
      rect(f, DARK, c - half, c + half, ...TRANSOM, z1 + 0.03);
      return;
    }
    // Its face, round the next step
    const next = slotAt(k + 1);
    rect(f, BRICK, c - half, c - next.half, y0, y1, z1);
    rect(f, BRICK, c + next.half, c + half, y0, y1, z1);
    rect(f, BRICK, c - next.half, c + next.half, y0, next.y0, z1);
    rect(f, BRICK, c - next.half, c + next.half, next.y1, y1, z1);
  }
}

function slotWall(b, { line, slots }, top) {
  const f = frame(b, line), { length } = along(line), centers = ordered(line, slots), { half, y0, y1 } = slotAt(0);
  for (const [a, c] of pairs([0, ...centers.flatMap((s) => [s - half, s + half]), length])) rect(f, BRICK, a, c, CEILING, top);
  for (const c of centers) {
    rect(f, BRICK, c - half, c + half, CEILING, y0);
    rect(f, BRICK, c - half, c + half, y1, top);
    slot(f, c);
  }
}

// Thin lines drawn on the overhang's underside: one rectangle over each slot
function soffitLines(b, { line, slots }) {
  const f = frame(b, line), y = EAVE - 0.012, half = 0.85, z0 = 1.0, z1 = 2.1, t = 0.03;
  for (const c of ordered(line, slots)) {
    for (const z of [z0, z1 - t]) f.flat(LINE, rectangle(c - half, c + half, z, z + t), y, -1);
    for (const s of [c - half, c + half - t]) f.flat(LINE, rectangle(s, s + t, z0 + t, z1 - t), y, -1);
  }
}

function upperFloors(b) {
  for (const w of OUTER) {
    slotWall(b, w, EAVE);
    soffitLines(b, w);
  }
  for (const w of COURT_WALLS) slotWall(b, w, RIM);
  // Capitals fill about half of a sign's height, so these come out about 0.2 m tall
  b.sign('ETHEL PERCY ANDRUS GERONTOLOGY CENTER', [-262.9, BLOCK.z1], [-255.5, BLOCK.z1], 3.42, 3.82, '#3B3027', false, 'sans');
  b.sign('3715', [-229.98, BLOCK.z1], [-229.42, BLOCK.z1], 3.0, 3.4, '#3B3027', true, 'sans');
}

// ---------- the roof ----------
function roof(b) {
  const box = (layer, r, y0, y1, options) => b.box(layer, r.x0, r.x1, y0, y1, r.z0, r.z1, options);
  // The overhanging slab: underside, edge, top, and the step up to the main roof
  for (const r of OVERHANG) {
    b.flat(PALE, plan(r), EAVE, -1);
    b.flat(PALE, plan(r), SLAB);
  }
  box(PALE, SLAB_EDGE, EAVE, SLAB, { skip: 'top' });
  box(PALE, BLOCK, SLAB, DECK, { skip: 'top' });
  for (const r of DECKS) b.flat(FLAT, plan(r), DECK);
  // The brick rim of the court (its inner side is the court's own walls)
  box(BRICK, COPING, DECK, RIM, { skip: 'top' });
  for (const r of RIM_TOP) b.flat(BRICK, plan(r), RIM);

  for (const { x0, x1, z0, z1 } of WELLS) {
    const side = ([ax, az], [cx, cz], n) => b.quad(PALE, [ax, WELL_FLOOR, az], [cx, WELL_FLOOR, cz], [cx, DECK, cz], [ax, DECK, az], n);
    side([x0, z0], [x1, z0], [0, 0, 1]);
    side([x0, z1], [x1, z1], [0, 0, -1]);
    side([x0, z0], [x0, z1], [1, 0, 0]);
    side([x1, z0], [x1, z1], [-1, 0, 0]);
    b.flat(FLAT, rectangle(x0, x1, z0, z1), WELL_FLOOR);
  }
  for (const r of EQUIPMENT) box('steel', r, WELL_FLOOR, r.top);
  box(PALE, PENTHOUSE, DECK, PENTHOUSE.top, { topLayer: FLAT });
  box(LINE, ROOF_BOX, DECK, ROOF_BOX.top, { topLayer: FLAT });
  for (const [x, z] of DOMES) b.dome('offWhite', x, z, 0.75, DECK, { sides: 10, rings: 3, squash: 0.5 });
  b.cylinder('steel', VENT.x, VENT.z, VENT.r, DECK, VENT.top, { sides: 12 });
}

// ---------- walking ----------
const openings = (line, bays) => ordered(line, bays).map((at) => ({ ...ARCH, at }));

function collision(b) {
  const box = (r, y0, y1) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, y0, y1);
  return [
    // The ground floor: rooms, arcade walls with their arches open, the breezeway's piers
    ringSolid(b, ROOMS_RING, -Infinity, CEILING),
    ...[...OUTER, ...COURT_ROWS, ...ALCOVES].flatMap(({ line, solid = line, bays, thick }) => wallSolids(b, ...solid, 0, CEILING, openings(solid, bays), thick, { slices: SLICES })),
    ...PIERS.map(([x, z]) => boxSolid(b, x - PIER_HALF, x + PIER_HALF, z - PIER_HALF, z + PIER_HALF, -Infinity, CEILING)),
    // Overhead: the upper floors, the court's rim, the overhang, what stands on the roof
    ...DECKS.map((r) => box(r, CEILING, DECK)),
    ...WELLS.map((r) => box(r, CEILING, WELL_FLOOR)),
    ...RIM_TOP.map((r) => box(r, CEILING, RIM)),
    ...OVERHANG.map((r) => box(r, EAVE, SLAB)),
    ...EQUIPMENT.map((r) => box(r, WELL_FLOOR, r.top)),
    ...[PENTHOUSE, ROOF_BOX].map((r) => box(r, DECK, r.top)),
    boxSolid(b, VENT.x - VENT.r, VENT.x + VENT.r, VENT.z - VENT.r, VENT.z + VENT.r, DECK, VENT.top),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Gerontology Center, ${name}`, from, to, 0, kind);
  const through = ({ name, line, bays, thick }, inner) => openingPassages(b, ...line, openings(line, bays), thick, { name: `Gerontology Center, ${name}`, reach: 0.9, inner }).filter((p) => p.kind === 'open');
  const middle = (p, q) => (p + q) / 2;
  const n = middle(ROOMS.x1, INNER.x1), s = middle(ROOMS.x0, INNER.x0), w = middle(ROOMS.z0, INNER.z0), e = middle(ROOMS.z1, INNER.z1);
  const walk = middle(GAP.z0, WEST_ROW), beside = middle(GAP.x0, PIERS[0][0] - PIER_HALF);
  return [
    ...OUTER.flatMap((row) => through(row, 0.65)), // to the middle of the walk
    through(COURT_ROWS[0], 0.9), through(COURT_ROWS[1], 0.46),
    ...COURT_SHORT.flatMap((z, i) => [
      go(`court, north alcove ${i + 1}`, [COURT.x1 - 0.9, z], [GAP.x1 - 0.45, z]),
      go(`court, south alcove ${i + 1}`, [COURT.x0 + 0.9, z], [GAP.x0 + 0.45, z]),
    ]),
    go('north walk', [n, w], [n, e]),
    go('west walk', [n, w], [s, w]),
    go('south walk', [s, w], [s, e]),
    go('east walk', [s, e], [n, e]),
    go('breezeway, street to court', [COURT_LONG[2], BLOCK.z1 + 0.9], [COURT_LONG[2], COURT.z1 - 0.7]),
    go('breezeway, beside its south wall', [beside, e], [beside, EAST_ROW + 0.6]),
    go('walk behind the court', [GAP.x0 + 0.6, walk], [GAP.x1 - 0.6, walk]),
    go('west doors', [-254.31, w], [-254.31, ROOMS.z0 + 1.5], 'blocked'),
    go('north wall, glazing', [n, -420.0], [ROOMS.x1 - 1.5, -420.0], 'blocked'),
    go('east pier', [middle(LONG_BAYS[5], LONG_BAYS[6]), BLOCK.z1 + 0.9], [middle(LONG_BAYS[5], LONG_BAYS[6]), e], 'blocked'),
  ].flat();
}

export function buildGerontology({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  groundFloor(b);
  upperFloors(b);
  roof(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const at = (height) => (r) => ({ height, ring: scene(plan(r)) });
  const covered = [...COVERED.map(at(CEILING)), ...OVERHANG.map(at(EAVE))];
  return {
    height: PENTHOUSE.top,
    collision: collision(b),
    // First the solid ground plan, so no surveyed tree stands inside; then the
    // real roofs; then the undersides. The court is left out: its trees stay.
    roofs: [
      { height: 0.1, ring: scene(ROOMS_RING) },
      ...around(BLOCK, COURT).map(at(DECK)),
      ...OVERHANG.map(at(SLAB)),
      ...[PENTHOUSE, ROOF_BOX].map((r) => at(r.top)(r)),
      ...covered,
    ],
    ceilings: covered,
    paved: PAVED.map((r) => scene(plan(r))), // no grass or trees on the covered floors
    passages: passages(b),
    minimap: [scene(plan(BLOCK)), scene(plan(COURT))], // the court shows as a hole
  };
}
