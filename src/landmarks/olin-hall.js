// Olin Hall of Engineering (USC code OHE): two five-story slabs behind deep cream
// fins, two low brick blocks, and a taller brick and glass core joined to both
// slabs by open bridges. Built from USC's footprint and entrance points, LiDAR
// roof heights and street photographs from the east, north, west and south (see
// LANDMARKS.md).
// Measured: the five masses' outlines, the roofs (5.3, 19.7 and 23.6 m), the
// doors' places, the two door recesses of the south block.
// Read from photographs: the floor levels (0.3 m), the fins' spacing (1.63 m, 24
// bays, give or take one), the east slab's galleries (outer face to 0.4 m), the
// west slab's west fins (0.5 m), the north block's panes, fascias and canopy
// heights (0.3 m), the core's glazed south face.
// Guesses:
//   * the east slab's whole east face (copied from the west slab's west) and its
//     south end; the west slab's galleries' outer face (copied from the east's);
//   * the fins' and floor edges' thickness and chamfers, the gallery fins' depth
//     (0.6 m), the rails' bars, the posts under every fourth fin, the bars and
//     lintels of the slabs' windows, the ground floor's window heights;
//   * the south block's west and north walls, the recesses' heads (3.4 m) and
//     pale linings; the core's other faces and the bridges' depth;
//   * the canopies' far edges; every door's size and look; all colors.
// The ground is flat and all doors are shut. Left out: the entrance steps, ramps
// and low walls (the court is probably raised about 0.9 m, extent unknown), the
// north block's west lettering (unreadable) and its roof equipment.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'vivianBrick', PALE = 'offWhite', FLAT = 'gravel', BAR = 'darkFrame', GLASS = 'glassLight', DARK_GLASS = 'glass';
const GROUND = -0.02; // walls start 2 cm down
const SUNK = -0.1; // walls with an open recess start lower, so no sliver of wall crosses it
const LAP = 0.05; // walls run this far up behind a fascia

// ---------- heights ----------
const LEVELS = [5.3, 8.9, 12.5, 16.1, 19.7]; // floors 2 to 5 and the slabs' roof
const FLOORS = LEVELS.slice(0, 4), ROOF = LEVELS[4];
const EDGE = 0.35; // thickness of a floor edge
const SOFFIT = LEVELS[0] - EDGE; // 4.95: clear height under the galleries and bridges
const LOW_ROOF = 5.3, FASCIA_TOP = 5.7, FASCIA_FOOT = 5.2, GLASS_FASCIA_FOOT = 4.8;
const CORE_TOP = 23.6;
const CANOPY_FOOT = 3.4, CANOPY_TOP = 4.25, RECESS_TOP = 3.4;

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const CORE = { x0: -164.07, x1: -160.14, z0: -342.83, z1: -332.48 };
// court: the way the court lies. grid: the closed fins' outer face; gallery: the open side's
const WEST = { x0: -199.87, x1: -160.46, z0: -355.24, z1: -347.03, court: 1, grid: -356.8, gallery: -344.1 };
const EAST = { x0: -169.2, x1: -129.79, z0: -327.89, z1: -319.66, court: -1, grid: -318.1, gallery: -330.8 };
const SLABS = [WEST, EAST];
// Bridges from the core to the galleries. The west one ends with its slab.
WEST.bridge = { x0: CORE.x0, x1: WEST.x1, z0: WEST.gallery, z1: CORE.z0 };
EAST.bridge = { x0: CORE.x0, x1: CORE.x1, z0: CORE.z1, z1: EAST.gallery };
for (const s of SLABS) {
  s.closed = { x0: s.x0, x1: s.x1, z0: Math.min(s.z0, s.grid), z1: Math.max(s.z1, s.grid) }; // solid from the ground
  s.walk = s.court > 0 ? { x0: s.x0, x1: s.x1, z0: s.z1, z1: s.gallery } : { x0: s.x0, x1: s.x1, z0: s.gallery, z1: s.z0 }; // under the galleries
}

const NORTH = { x0: -150.57, x1: -127.4, z0: -358.1, z1: -334.88 };
const SOUTH = { x0: -202.34, x1: -179.09, z0: -340.03, z1: -316.75 };
const NORTH_RECESS = { x0: -179.93, x1: SOUTH.x1, z0: -333.1, z1: -327.8 };
const WEST_RECESS = { x0: -197.5, x1: -194.65, z0: SOUTH.z0, z1: -339.23 };
const RECESSES = [NORTH_RECESS, WEST_RECESS];
const SOUTH_PLAN = [
  [SOUTH.x0, SOUTH.z1], [SOUTH.x1, SOUTH.z1], [SOUTH.x1, NORTH_RECESS.z1], [NORTH_RECESS.x0, NORTH_RECESS.z1], [NORTH_RECESS.x0, NORTH_RECESS.z0],
  [SOUTH.x1, NORTH_RECESS.z0], [SOUTH.x1, SOUTH.z0], [WEST_RECESS.x1, SOUTH.z0], [WEST_RECESS.x1, WEST_RECESS.z1], [WEST_RECESS.x0, WEST_RECESS.z1],
  [WEST_RECESS.x0, SOUTH.z0], [SOUTH.x0, SOUTH.z0],
];

const MAIN_CANOPY = { x0: WEST.x1, x1: NORTH.x0, z0: -347.2, z1: -334.9 };
// Its solid goes round the core's corner, which stands 0.32 m inside the slab
const MAIN_CANOPY_RING = [
  [MAIN_CANOPY.x0, MAIN_CANOPY.z0], [MAIN_CANOPY.x0, CORE.z0], [CORE.x1, CORE.z0], [CORE.x1, MAIN_CANOPY.z1],
  [MAIN_CANOPY.x1, MAIN_CANOPY.z1], [MAIN_CANOPY.x1, MAIN_CANOPY.z0],
];
const EAST_CANOPY = { x0: -137, x1: -132.1, z0: NORTH.z1, z1: EAST.z0 };

// ---------- the fin grid ----------
const BAYS = 24, FIN = 0.3, FIN_DEPTH = 0.6; // FIN_DEPTH: on the galleries; the closed sides' fins run back to the windows
const CHAMFER = { w: 0.16, h: 0.3 };
const END_PIER = 0.6;
const HEAD = 0.4; // pale lintel over the slabs' windows
const finsOf = ({ x0, x1 }) => Array.from({ length: BAYS + 1 }, (_, i) => x0 + FIN / 2 + ((x1 - x0 - FIN) * i) / BAYS);
const POST = 0.3;
const postsOf = (s) => finsOf(s).filter((_, i) => i % 4 === 0).map((x) => {
  const z0 = s.court > 0 ? s.gallery - POST : s.gallery;
  return { x0: x - POST / 2, x1: x + POST / 2, z0, z1: z0 + POST };
});

const RAIL_BARS = [0.35, 0.65, 0.96], RAIL = 0.04;

// ---------- doors (mid: their middle on the plan) ----------
const leaf = (mid, w = 1.0, more = {}) => ({ mid, w, y: 0, h: 2.2, depth: 0.12, fill: GLASS, reveal: BAR, leaf: true, pair: w > 1.4, ...more });
const pair = (mid) => leaf(mid, 1.8);
const utility = (mid) => leaf(mid, 1.0, { fill: 'stuccoGrey' });
WEST.doors = [pair(-198.45), leaf(-192.24), leaf(-190.65), ...[-186.31, -181.76, -177.04, -172.63, -167.85].map(pair), leaf(-163.49), utility(-161.91)];
EAST.doors = [pair(-131.11), pair(-134.41), pair(-160.03), utility(-167.67)]; // the first leads to the building's interior

// ---------- helpers ----------
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);

// An upright face: axis = the way it runs, plane = where it stands, out = the way
// it looks (1 or -1). s is measured along it, d back into the building.
const face = (axis, plane, out) => ({ axis, plane, out });
const at = (f, s, y, d = 0) => (f.axis === 'x' ? [s, y, f.plane - f.out * d] : [f.plane - f.out * d, y, s]);
const toward = (f, s, y, out) => (f.axis === 'x' ? [s, y, f.out * out] : [f.out * out, y, s]);

const rect = (b, layer, f, s0, s1, y0, y1, d = 0, look = 1) => b.quad(layer, at(f, s0, y0, d), at(f, s1, y0, d), at(f, s1, y1, d), at(f, s0, y1, d), toward(f, 0, 0, look));
// A piece running back from the face at s, looking along it (1 or -1)
const side = (b, layer, f, s, look, d0, d1, y0, y1) => b.quad(layer, at(f, s, y0, d0), at(f, s, y0, d1), at(f, s, y1, d1), at(f, s, y1, d0), toward(f, look, 0, 0));
const level = (b, layer, f, s0, s1, d0, d1, y, up) => b.quad(layer, at(f, s0, y, d0), at(f, s1, y, d0), at(f, s1, y, d1), at(f, s0, y, d1), [0, up, 0]);

// A wall from s0 to s1 (s0 < s1), with the frames of its doors
function wallOn(b, layer, f, s0, s1, y0, y1, openings = []) {
  const along = f.axis === 'x', from = along === f.out > 0 ? s0 : s1, to = from === s0 ? s1 : s0;
  const spot = (s) => (along ? [s, f.plane] : [f.plane, s]);
  wall(b, layer, spot(from), spot(to), y0, y1, openings.map((o) => ({ ...o, at: Math.abs(o.mid - from) })), { uStart: (along ? 1 : -1) * f.out * from });
  for (const o of openings) {
    if (!o.leaf) continue;
    const a = o.mid - o.w / 2, z = o.mid + o.w / 2, top = o.y + o.h, t = 0.09, d = o.depth - 0.02;
    rect(b, BAR, f, a, a + t, o.y, top, d);
    rect(b, BAR, f, z - t, z, o.y, top, d);
    rect(b, BAR, f, a + t, z - t, top - t, top, d);
    if (o.pair) rect(b, BAR, f, o.mid - t / 2, o.mid + t / 2, o.y, top - t, d);
  }
}

// ---------- the slabs ----------
// The cream grid in front of one long side. f: its outer face; depth: from there
// back to the slab's wall. open: a gallery behind short fins, starting at floor 2.
function finGrid(b, s, f, depth, open) {
  const fins = finsOf(s), back = open ? FIN_DEPTH : depth, foot = open ? SOFFIT : GROUND, half = FIN / 2;
  for (const x of fins) {
    rect(b, PALE, f, x - half, x + half, foot, ROOF);
    side(b, PALE, f, x - half, -1, 0, back, foot, ROOF);
    side(b, PALE, f, x + half, 1, 0, back, foot, ROOF);
    if (open) rect(b, PALE, f, x - half, x + half, foot, ROOF, back, -1);
  }
  for (const y of LEVELS) {
    level(b, PALE, f, s.x0, s.x1, 0, depth, y, 1);
    level(b, PALE, f, s.x0, s.x1, 0, depth, y - EDGE, -1);
    if (!open) continue; // the closed grid's end fins cover the floors' ends
    side(b, PALE, f, s.x0, -1, back, depth, y - EDGE, y);
    side(b, PALE, f, s.x1, 1, back, depth, y - EDGE, y);
  }
  const stories = FLOORS.map((y, i) => [y, LEVELS[i + 1] - EDGE]);
  for (let i = 0; i < BAYS; i++) {
    const a = fins[i] + half, z = fins[i + 1] - half;
    for (const y of LEVELS) rect(b, PALE, f, a, z, y - EDGE, y);
    for (const [low, high] of stories) {
      for (const [x, dir] of [[a, 1], [z, -1]]) {
        chamfer(b, f, x, dir, high, -1, back, open);
        chamfer(b, f, x, dir, low, 1, back, open);
      }
    }
    if (!open) for (const [x, dir] of [[a, 1], [z, -1]]) chamfer(b, f, x, dir, SOFFIT, -1, back, open);
  }
}

// A fin widening into a floor edge at one corner of a bay. dir, up: from that
// corner toward the bay's middle.
function chamfer(b, f, s, dir, y, up, depth, open) {
  const { w, h } = CHAMFER, tip = s + dir * w, end = y + up * h;
  b.tri(PALE, at(f, s, y), at(f, tip, y), at(f, s, end), toward(f, 0, 0, 1));
  b.quad(PALE, at(f, tip, y), at(f, s, end), at(f, s, end, depth), at(f, tip, y, depth), toward(f, dir * h, up * w, 0));
  if (open) b.tri(PALE, at(f, s, y, depth), at(f, tip, y, depth), at(f, s, end, depth), toward(f, 0, 0, -1));
}

// A band of windows on the slab's wall from sill to head, a pale lintel up to
// `top`, thin uprights at the given places and one level bar
function windowBand(b, s, f, sill, head, top, uprights) {
  rect(b, DARK_GLASS, f, s.x0, s.x1, sill, head);
  rect(b, PALE, f, s.x0, s.x1, head, top);
  const clamp = (x) => Math.min(Math.max(x, s.x0), s.x1);
  for (const x of uprights) rect(b, BAR, f, clamp(x - 0.04), clamp(x + 0.04), sill, head, -0.03);
  rect(b, BAR, f, s.x0, s.x1, head - 0.78, head - 0.7, -0.04);
}

// Dark rails round the edge of a gallery or bridge, on every upper floor
function rails(b, x0, x1, z0, z1) {
  for (const y of FLOORS) for (const h of RAIL_BARS) b.box(BAR, x0, x1, y + h, y + h + RAIL, z0, z1, { bottom: true });
}

function galleryRails(b, s) {
  const fins = finsOf(s), { bridge } = s, z = s.gallery - s.court * (FIN_DEPTH / 2), z0 = z - RAIL / 2, z1 = z + RAIL / 2;
  // From end to end, open where the bridge joins; there it turns the corner to the bridge's own rails
  const from = bridge.x0 + 0.05 + RAIL, to = bridge.x1 - 0.05 - RAIL;
  rails(b, fins[0], from, z0, z1);
  if (fins[BAYS] - to > 0.1) rails(b, to, fins[BAYS], z0, z1);
  for (const x of [from - RAIL, to]) rails(b, x, x + RAIL, Math.min(z, s.gallery), Math.max(z, s.gallery));
  for (let i = 0; i < BAYS; i++) {
    const x = (fins[i] + fins[i + 1]) / 2;
    if (x > from && x < to) continue;
    for (const y of FLOORS) b.box(BAR, x - 0.015, x + 0.015, y, y + RAIL_BARS[2], z0, z1, { skip: 'top' });
  }
  // Across the galleries' open ends, from the slab's wall to the last fin
  const inner = s.court > 0 ? [s.z1, s.gallery - FIN_DEPTH] : [s.gallery + FIN_DEPTH, s.z0];
  rails(b, s.x0 + 0.05, s.x0 + 0.05 + RAIL, ...inner);
  rails(b, s.x1 - 0.05 - RAIL, s.x1 - 0.05, ...inner);
}

function slab(b, s) {
  const { x0, x1, z0, z1, court } = s;
  const courtWall = face('x', court > 0 ? z1 : z0, court), streetWall = face('x', court > 0 ? z0 : z1, -court);
  finGrid(b, s, face('x', s.grid, -court), Math.abs(s.grid - streetWall.plane), false);
  finGrid(b, s, face('x', s.gallery, court), Math.abs(s.gallery - courtWall.plane), true);

  const fins = finsOf(s), middles = fins.slice(1).map((x, i) => (x + fins[i]) / 2);
  FLOORS.forEach((y, i) => {
    const top = LEVELS[i + 1] - EDGE;
    windowBand(b, s, streetWall, y, top - HEAD, top, middles);
    windowBand(b, s, courtWall, y, top - HEAD, top, [...fins, ...middles]);
  });
  rect(b, PALE, streetWall, x0, x1, GROUND, 0.5);
  windowBand(b, s, streetWall, 0.5, SOFFIT - HEAD, SOFFIT, middles);
  wallOn(b, BRICK, courtWall, x0, x1, GROUND, SOFFIT, s.doors);

  for (const [x, out] of [[x0, -1], [x1, 1]]) { // blank brick ends between cream piers
    const f = face('z', x, out);
    rect(b, PALE, f, z0, z0 + END_PIER, GROUND, ROOF);
    rect(b, BRICK, f, z0 + END_PIER, z1 - END_PIER, GROUND, ROOF);
    rect(b, PALE, f, z1 - END_PIER, z1, GROUND, ROOF);
  }
  b.flat(PALE, rectangle(x0, x0 + FIN, z0, z1), ROOF);
  b.flat(FLAT, rectangle(x0 + FIN, x1 - FIN, z0, z1), ROOF);
  b.flat(PALE, rectangle(x1 - FIN, x1, z0, z1), ROOF);

  for (const p of postsOf(s)) b.box(PALE, p.x0, p.x1, GROUND, SOFFIT, p.z0, p.z1, { skip: 'top' });
  galleryRails(b, s);

  // The bridges to the core, the last one a roof
  const g = s.bridge;
  for (const y of LEVELS) b.box(PALE, g.x0, g.x1, y - EDGE, y, g.z0, g.z1, { skip: 'front back', bottom: true });
  rails(b, g.x0 + 0.05, g.x0 + 0.05 + RAIL, g.z0, g.z1);
  rails(b, g.x1 - 0.05 - RAIL, g.x1 - 0.05, g.z0, g.z1);
}

// ---------- the core ----------
function core(b) {
  const { x0, x1, z0, z1 } = CORE, south = face('z', x0, -1), glassFoot = LEVELS[0];
  wallOn(b, BRICK, south, z0, z1, GROUND, glassFoot, [leaf(-333.54)]);
  rect(b, GLASS, south, z0, z1, glassFoot, ROOF);
  rect(b, BRICK, south, z0, z1, ROOF, CORE_TOP);
  for (let i = 0; i <= 6; i++) { // six panes wide
    const z = z0 + ((z1 - z0) * i) / 6;
    rect(b, BAR, south, Math.max(z - 0.04, z0), Math.min(z + 0.04, z1), glassFoot, ROOF, -0.02);
  }
  for (const y of LEVELS) { // floor lines, and a thin bar halfway up each story
    const low = y === glassFoot ? y : y - 0.2;
    rect(b, BAR, south, z0, z1, low, low + (y === glassFoot ? 0.1 : 0.2), -0.03);
    if (y < ROOF) rect(b, BAR, south, z0, z1, y + 1.7, y + 1.76, -0.03);
  }
  b.box(BRICK, x0, x1, GROUND, CORE_TOP, z0, z1, { skip: 'left', topLayer: FLAT });
}

// ---------- the low blocks ----------
// Openings by wall; `glassNorth`: the deeper fascia over the north block's glass
function lowBlock(b, r, { north = [], south = [], east = [], west = [] }, glassNorth) {
  const { x0, x1, z0, z1 } = r, top = FASCIA_FOOT + LAP, northFoot = glassNorth ? GLASS_FASCIA_FOOT : FASCIA_FOOT;
  wallOn(b, BRICK, face('z', x1, 1), z0, z1, SUNK, northFoot + LAP, north);
  wallOn(b, BRICK, face('z', x0, -1), z0, z1, GROUND, top, south);
  wallOn(b, BRICK, face('x', z1, 1), x0, x1, GROUND, top, east);
  wallOn(b, BRICK, face('x', z0, -1), x0, x1, SUNK, top, west);
  const out = 0.04, t = 0.3; // the fascia: proud of the brick, and its thickness as a parapet
  b.box(PALE, x1 - t, x1 + out, northFoot, FASCIA_TOP, z0 - out, z1 + out, { bottom: true });
  b.box(PALE, x0 - out, x0 + t, FASCIA_FOOT, FASCIA_TOP, z0 - out, z1 + out, { bottom: true });
  b.box(PALE, x0 + t, x1 - t, FASCIA_FOOT, FASCIA_TOP, z1 - t, z1 + out, { bottom: true, skip: 'left right' });
  b.box(PALE, x0 + t, x1 - t, FASCIA_FOOT, FASCIA_TOP, z0 - out, z0 + t, { bottom: true, skip: 'left right' });
  b.flat(FLAT, rectangle(x0 + t, x1 - t, z0 + t, z1 - t), LOW_ROOF);
}

const PANES = 15, PANE = 1.45;
const GLAZING = { mid: (NORTH.z0 + NORTH.z1) / 2, w: PANES * PANE, y: 0.4, h: 4.42, depth: 0.12, fill: GLASS, reveal: BAR };

function northBlock(b) {
  lowBlock(b, NORTH, { north: [GLAZING], south: [leaf(-346.12), leaf(-344.58), leaf(-335.72)], east: [pair(-134.3)] }, true);
  const f = face('z', NORTH.x1, 1), z0 = GLAZING.mid - GLAZING.w / 2, z1 = GLAZING.mid + GLAZING.w / 2;
  const foot = GLAZING.y, head = GLASS_FASCIA_FOOT; // the wall's opening ends 2 cm higher, behind the fascia
  for (let i = 0; i <= PANES; i++) {
    const z = z0 + PANE * i;
    rect(b, BAR, f, Math.max(z - 0.05, z0), Math.min(z + 0.05, z1), foot, head, 0.08);
  }
  for (const y of [foot, 3.0]) rect(b, BAR, f, z0, z1, y, y + 0.08, 0.06);
}

// A recess with a shut pair of doors at its back, open to the ground
const recess = (s0, s1, depth) => ({ mid: (s0 + s1) / 2, w: s1 - s0, y: SUNK, h: RECESS_TOP - SUNK, depth, fill: null, reveal: PALE });

function southBlock(b) {
  const n = NORTH_RECESS, w = WEST_RECESS;
  lowBlock(b, SOUTH, { north: [recess(n.z0, n.z1, n.x1 - n.x0)], west: [recess(w.x0, w.x1, w.z1 - w.z0)] }, false);
  wallOn(b, BRICK, face('z', n.x0, 1), n.z0, n.z1, GROUND, RECESS_TOP, [pair(-331.6)]);
  wallOn(b, BRICK, face('x', w.z1, -1), w.x0, w.x1, GROUND, RECESS_TOP, [pair(-196.06)]);
}

function canopies(b) {
  const m = MAIN_CANOPY, e = EAST_CANOPY;
  b.box(PALE, m.x0, m.x1, CANOPY_FOOT, CANOPY_TOP, m.z0, m.z1, { skip: 'right', bottom: true });
  b.box(PALE, e.x0, e.x1, CANOPY_FOOT, CANOPY_TOP, e.z0, e.z1, { skip: 'front back', bottom: true });
  b.sign('3650', [-152.5, m.z0], [-153.5, m.z0], 3.63, 4.03, '#34363A', false, 'sans');
}

// ---------- walking ----------
// Solids at the outer faces. On the ground none overlaps another.
function collision(b) {
  const box = (r, y0, y1) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, y0, y1), all = -Infinity;
  return [
    ...SLABS.map((s) => box(s.closed, all, ROOF)),
    box(NORTH, all, FASCIA_TOP),
    ringSolid(b, SOUTH_PLAN, all, FASCIA_TOP),
    box(CORE, all, CORE_TOP),
    ...SLABS.flatMap(postsOf).map((r) => box(r, all, SOFFIT)),
    // Overhead, from the undersides up
    ...SLABS.flatMap((s) => [box(s.walk, SOFFIT, ROOF), box(s.bridge, SOFFIT, ROOF)]),
    ...RECESSES.map((r) => box(r, RECESS_TOP, FASCIA_TOP)),
    ringSolid(b, MAIN_CANOPY_RING, CANOPY_FOOT, CANOPY_TOP),
    box(EAST_CANOPY, CANOPY_FOOT, CANOPY_TOP),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Olin Hall, ${name}`, from, to, 0, kind);
  const post = postsOf(EAST)[3], px = (post.x0 + post.x1) / 2, pz = (post.z0 + post.z1) / 2;
  return [
    go('under the 3650 canopy into the court', [-155.5, -348.8], [-155.5, -339.5]),
    go('west gallery walk, south half', [-199, -345.8], [-180, -345.8]),
    go('west gallery walk, north half', [-180, -345.8], [-159.5, -345.8]),
    go('east gallery walk, south half', [-168.5, -329.2], [-149, -329.2]),
    go('east gallery walk, north half', [-149, -329.2], [-131, -329.2]),
    go('gap west of the core', [-166, -343.46], [-158.5, -343.46]),
    go('gap east of the core', [-166, -331.64], [-158.5, -331.64]),
    go('under the east canopy', [-138.5, -333], [-130.5, -333]),
    go('between the west slab and the south block', [-201, -342], [-180, -342]),
    go('south block, west recess', [-196.06, -341.3], [-196.06, -339.75]),
    go('south block, north recess', [-177.8, -331.6], [-179.4, -331.6]),
    go('south block, west doors', [-196.06, -341.3], [-196.06, -338], 'blocked'),
    go('south block, north doors', [-177.8, -331.6], [-181.2, -331.6], 'blocked'),
    go('north block, main door', [-151.8, -344.58], [-149.2, -344.58], 'blocked'),
    go('north block, east doors', [-134.3, -333.6], [-134.3, -336.2], 'blocked'),
    go('east slab, north doors', [-131.11, -329.2], [-131.11, -326.5], 'blocked'),
    go('core, south door', [-165.3, -333.54], [-162.8, -333.54], 'blocked'),
    { ...go('east gallery post', [px, pz + 1.1], [px, pz - 1.1], 'pier'), c: b.toScene(px, pz) },
  ];
}

export function buildOlinHall({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  for (const s of SLABS) slab(b, s);
  core(b);
  northBlock(b);
  southBlock(b);
  canopies(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z)), under = (height) => (r) => ({ height, ring: scene(plan(r)) });
  const masses = [
    ...SLABS.map((s) => ({ height: ROOF, ring: scene(plan(s.closed)) })),
    { height: LOW_ROOF, ring: scene(plan(NORTH)) }, { height: LOW_ROOF, ring: scene(SOUTH_PLAN) },
    { height: CORE_TOP, ring: scene(plan(CORE)) },
  ];
  const covered = [
    ...SLABS.flatMap((s) => [s.walk, s.bridge]).map(under(SOFFIT)),
    { height: CANOPY_FOOT, ring: scene(MAIN_CANOPY_RING) }, under(CANOPY_FOOT)(EAST_CANOPY),
    ...RECESSES.map(under(RECESS_TOP)),
  ];
  return {
    height: CORE_TOP,
    collision: collision(b),
    // The solid masses first, so no surveyed tree stands inside one, however short
    roofs: [...masses.map(({ ring }) => ({ height: 0.1, ring })), ...masses, ...covered],
    ceilings: covered,
    passages: passages(b),
    minimap: [
      ...SLABS.map((s) => scene(rectangle(s.x0, s.x1, Math.min(s.grid, s.gallery), Math.max(s.grid, s.gallery)))),
      ...masses.slice(2).map(({ ring }) => ring),
    ],
  };
}
