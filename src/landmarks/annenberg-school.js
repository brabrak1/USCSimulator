// The Annenberg School for Communication building (USC code ASC; A. Quincy
// Jones, 1976 and 1980): tan lower walls under a projecting white concrete
// upper part with narrow slot windows between fins. The evidence:
//   * plan: USC's footprint. It is the ground wall line and what blocks walking;
//   * heights: LiDAR (13.4 m over most of it; the parts below differ). The
//     18.7 m used before was OpenStreetMap's height tag and fits only the
//     rooftop units; USC's own record says 14.6 m;
//   * faces: Look Around views from the west, northwest, south, east and
//     northeast, and two photographs of the west entrance on Wikimedia Commons
//     (see LANDMARKS.md).
// Read off the photographs, good to about 0.5 m: window and slot sizes, the
// floor lines. Good to 1 to 1.5 m: the east wing's base height and the south
// entrance's box. Guesses: how far the upper floor overhangs (about 1.8 m),
// the windows of the low north block, everything facing the courtyard or the
// southeast, the color of the southwest tower. Simplified: sloping and
// irregular roofs are flat boxes, and the white floor is carried straight over
// the footprint's small jogs, the stair recess on the south side included.
// Not modeled: the stairs, light wells, galleries, balcony, banners, and the
// round column under the east end.
import * as THREE from 'three';
import { Builder, rectangle } from './kit.js';
import { wall, row, stripes } from './kit-walls.js';
import { CAMPUS_GRID } from './campus-grid.js';

const TAN = 'birnkrantPanel', WHITE = 'white', GLASS = 'glassLight', BAR = 'darkFrame', ROOF = 'gravel';
const GROUND = -0.02;
const SHORT = 3; // walls shorter than this (the footprint's many small jogs) have no windows

// Everything below is in campus-grid meters: x toward campus north, z toward campus east.
// The west entrance: the two piers and the doors' wall between them, and the box over the forecourt
const ENTRY = { x0: 103.8, x1: 114.3, z: -172.0, back: -169.9 };
const BOX = { x0: 100.6, x1: 117.5, z0: -178.2, z1: -170.0, y0: 3.8, y1: 9.1 };
const RIBS = 0.5; // the ribbed underside hangs this far below the box

// Roof heights (LiDAR) and the lines between them
const TOP = { main: 13.4, east: 15.2, end: 14.3, low: 4.7, link: 8.2 };
const EAST = -116, END = -91.5; // the east wing starts at EAST; its lower end at END
const LOW = { x0: 116, z0: -145.2, z1: -118.9 }; // the low north block (z1 takes in its small stubs)
const LINK = { x0: 115, x1: 124.36, z1: -135 }; // the link, in that block's west corner
const UNITS = { // boxes standing on the roofs
  west: { x0: 114.5, x1: 122.5, z0: -165.3, z1: -156.7, y0: TOP.main, y1: 17.4 },
  tower: { x0: 94.75, x1: 99.1, z0: -166, z1: -157.75, y0: TOP.main, y1: 17.3 },
  east: { x0: 104, x1: 111.5, z0: -117, z1: END, y0: TOP.east, y1: 18.2 },
};

// The west part: two tan floors, then a white floor standing out over them
const FLOOR = 7.9;
const WINDOWS = [[0.6, 2.6], [4.7, 2.3]]; // [sill, height] of the gridded windows
const SLOT = { sill: 8.7, head: 12.6 };
const UPPER = { north: 125.45, south: 92.6, west: -171.85, end: -137.65 }; // its faces: just clear of the footprint's thin piers
// The east wing: a plain tan base, and one tall white part above
const BASE = 4.7, EAST_SILL = 5.3, UNDER_ROOF = 1.2;
const EAST_END = -79.65; // the white part's end, 1.8 m beyond the ground wall (z -81.47)

// The south entrance: glazed doors in the wall line, and a box over them
// (z1 ends inside the wing's wall there, closing a 0.4 m slot)
const PORCH = { x0: 99.4, x1: 101.95, z0: -123, z1: -109.06, y0: 5.2, y1: 13.0 };
const DOORS = { z0: -122.5, z1: -110, middle: -116.57, side: -124.06, head: 4.2 }; // middle, side: surveyed doors 3724 and 3725
const PORCH_RIBS = 0.4;

const BAY = 2.4, SLOT_WIDTH = 1.0;
const FIN = { w: 0.16, out: 0.35 };
const COFFER = { step: 1.2, w: 0.28, drop: 0.3 }; // ribs under the overhangs

// Walls with no windows, by their middles: the slot in the south side (between
// two thin walls), the stair recess, the back of the thin north wall, and the
// wall the south box runs into
const BLANK = [[95.75, -141.6], [94.44, -141.6], [96.3, -156.7], [98.35, -157.75], [94.8, -159.15], [124.07, -105.8], [100.15, -109.1]];

export function buildAnnenbergSchool({ layers, record, index }) {
  const g = new Builder(layers, CAMPUS_GRID, index);
  const [outer, ...holes] = record.polygons[0].map((ring) => ring.map(toGrid));
  const court = holes[0];

  for (const [ring, isHole] of [[outer, false], ...holes.map((h) => [h, true])]) {
    const ordered = ringArea(ring) > 0 !== isHole ? [...ring].reverse() : ring; // the kit wants the outside on the right
    ordered.forEach((p, i) => {
      const q = ordered[(i + 1) % ordered.length], length = distance(p, q);
      if (length < 0.05) return;
      if (!isHole) {
        if (isPier(p, q)) return wall(g, TAN, p, q, 0, BOX.y0);
        if (isBack(p, q)) return entrance(g, p, q);
        if (length > 10 && [p, q].every(([, z]) => Math.abs(z + 170.04) < 0.15)) return westFront(g, p, q);
        if (length > 20 && [p, q].every(([x]) => Math.abs(x - 101.85) < 0.15)) return southFront(g, p, q);
      }
      const blank = BLANK.some((m) => distance(m, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]) < 0.4);
      for (const [a, b, zone] of pieces(p, q)) {
        const top = TOP[zone];
        if (zone === 'main') {
          tanWall(g, a, b, FLOOR, blank ? [] : WINDOWS);
          if (isHole) finned(g, a, b, FLOOR, top, SLOT); // elsewhere upperFloor() draws it
        } else if (zone === 'low' || zone === 'link') strip(g, a, b, GROUND, top);
        else {
          wall(g, TAN, a, b, GROUND, BASE);
          const [c, d] = zone === 'end' ? [a, b].map(pushOut) : [a, b];
          if (blank) wall(g, WHITE, c, d, BASE, top);
          else finned(g, c, d, BASE, top, { sill: EAST_SILL, head: top - UNDER_ROOF });
        }
      }
    });
  }

  upperFloor(g, outer, court);
  eastWing(g, outer);
  northBlocks(g, outer);
  rooftops(g);
  southPorch(g);

  // The box over the west forecourt, its ribbed underside, and the school's name
  g.box(WHITE, BOX.x0, BOX.x1, BOX.y0, BOX.y1, BOX.z0, BOX.z1, { bottom: true });
  for (const x of row(9, 0.4, BOX.x1 - BOX.x0 - 0.4, {}).map((o) => BOX.x0 + o.at)) g.box(WHITE, x - 0.18, x + 0.18, BOX.y0 - RIBS, BOX.y0, BOX.z0 + 0.3, BOX.z1, { bottom: true });
  g.sign('ANNENBERG SCHOOL FOR COMMUNICATION', [BOX.x1 - 1.4, BOX.z0], [BOX.x0 + 1.4, BOX.z0], 6.0, 6.55, '#0E0C0B');

  // No `collision`: the footprint blocks walking. Under the overhangs the
  // ground is open; trees must not grow through them.
  const under = FLOOR - COFFER.drop;
  const covered = [
    [BOX.y0 - RIBS, BOX.x0, BOX.x1, BOX.z0, BOX.z1],
    [PORCH.y0 - PORCH_RIBS, PORCH.x0, 101.85, PORCH.z0, PORCH.z1],
    [under, UPPER.south, BOX.x0, UPPER.west, -170.04],
    [under, BOX.x1, UPPER.north, UPPER.west, -170.04],
    [under, UPPER.south, 94.18, -170.04, UPPER.end],
    [under, 123.35, UPPER.north, -170.04, LOW.z0],
    [under, 94.18, 99.95, -159.25, -156.65], [under, 94.44, 95.75, -145.4, -137.7], [under, 101.83, 104.2, -135.2, -132.3], // the footprint's recesses under the white floor
    [BASE - COFFER.drop, 103.83, 114.27, -81.47, EAST_END],
  ].map(([height, x0, x1, z0, z1]) => ({ height, ring: rectangle(x0, x1, z0, z1).map(([x, z]) => g.toScene(x, z)) }));
  return { height: UNITS.east.y1, ceilings: covered, roofs: covered };
}

// ---------- the ground walls ----------

const PIERS = [[ENTRY.x0, ENTRY.x0 + 0.4], [ENTRY.x1 - 0.4, ENTRY.x1]]; // each 0.4 m wide in USC's footprint
const isPier = (p, q) => PIERS.some(([a, c]) => [p, q].every(([x, z]) => x >= a - 0.05 && x <= c + 0.05 && z >= ENTRY.z - 0.05 && z <= ENTRY.back + 0.15));
const isBack = (p, q) => [p, q].every(([x, z]) => Math.abs(z - ENTRY.back) < 0.2 && x > ENTRY.x0 && x < ENTRY.x1);

// Which roof covers a place inside the footprint
function zoneOf([x, z]) {
  if (z > END) return 'end';
  if (z > EAST) return 'east';
  if (z < LOW.z0 || z > LOW.z1 || x < LINK.x0) return 'main';
  if (z < LINK.z1) return x < LINK.x1 ? 'link' : 'low';
  return x < LOW.x0 ? 'main' : 'low';
}

// A wall of the footprint cut where the roof height behind it changes: [from, to, zone]
function pieces(p, q) {
  const length = distance(p, q), inX = (q[1] - p[1]) / length, inZ = -(q[0] - p[0]) / length; // into the building
  const cuts = [0, 1];
  for (const [axis, lines] of [[1, [LOW.z0, LINK.z1, LOW.z1, EAST, END]], [0, [LINK.x0, LOW.x0, LINK.x1]]]) {
    for (const line of lines) if ((p[axis] - line) * (q[axis] - line) < 0) cuts.push((line - p[axis]) / (q[axis] - p[axis]));
  }
  cuts.sort((a, b) => a - b);
  const out = [];
  for (let i = 1; i < cuts.length; i++) {
    const middle = mix(p, q, (cuts[i - 1] + cuts[i]) / 2);
    const zone = zoneOf([middle[0] + inX * 0.05, middle[1] + inZ * 0.05]);
    if (out.length && out.at(-1)[2] === zone) out.at(-1)[1] = mix(p, q, cuts[i]);
    else out.push([mix(p, q, cuts[i - 1]), mix(p, q, cuts[i]), zone]);
  }
  return out;
}

// A tan wall with separate gridded windows, 4 to 5 m wide where there is room
function tanWall(g, from, to, top, rows) {
  const length = distance(from, to);
  const n = length < SHORT ? 0 : Math.max(1, Math.round(length / 6.5));
  const w = Math.min(5, length / n - 1.4);
  wall(g, TAN, from, to, GROUND, top, n ? rows.flatMap(([y, h]) => row(n, 0, length, gridded(y, w, h))) : []);
}
const gridded = (y, w, h) => ({ y, w, h, depth: 0.2, fill: GLASS, reveal: TAN, bars: { across: Math.max(2, Math.round(w / 1.2)), up: 2 }, barLayer: WHITE, barWidth: 0.035 });

// The west face beside the entrance: full height outside the box, and under it
// only up to its underside (the box covers the rest)
function westFront(g, p, q) {
  const north = p[0] > BOX.x1, middle = [north ? BOX.x1 : BOX.x0, (p[1] + q[1]) / 2];
  const [open, hidden] = north ? [[p, middle], [middle, q]] : [[middle, q], [p, middle]];
  tanWall(g, ...open, FLOOR, WINDOWS);
  tanWall(g, ...hidden, BOX.y0, [[0.6, 2.3]]);
}

// The doors' wall between the piers: glass in dark frames up to the ribs, and
// the wall behind the ribs closed up to the box
function entrance(g, from, to) {
  const length = distance(from, to), head = BOX.y0 - RIBS;
  wall(g, BAR, from, to, 0, head, [{ at: length / 2, y: 0.1, w: length - 0.3, h: head - 0.45, depth: 0.08, fill: GLASS, reveal: BAR, bars: { across: 8, up: 2 }, barLayer: BAR }]);
  wall(g, WHITE, from, to, head, BOX.y0);
  g.flat(WHITE, rectangle(ENTRY.x0 + 0.3, ENTRY.x1 - 0.3, BOX.z1, ENTRY.back + 0.06), BOX.y0, -1);
}

// The south wall line at the second entrance: tan wall with door 3725, then
// the glazed doors under the box, then what shows of the wall above the box
function southFront(g, p, q) {
  const at = (z) => mix(p, q, (z - p[1]) / (q[1] - p[1]));
  const a = at(PORCH.z0), d0 = at(DOORS.z0), d1 = at(DOORS.z1);
  wall(g, TAN, p, a, GROUND, FLOOR, [
    ...WINDOWS.map(([y, h], floor) => (floor ? { ...gridded(y, 5, h), at: 3.7 } : { ...gridded(y, 3.4, h), at: 2.9 })),
    { at: -126.81 - p[1], y: 0, w: 1.0, h: 2.4, depth: 0.2, fill: GLASS, reveal: BAR, bars: { across: 1, up: 1 }, barLayer: BAR }, // surveyed door 3726
    { at: DOORS.side - p[1], y: 0, w: 1.6, h: 2.4, depth: 0.2, fill: GLASS, reveal: BAR, bars: { across: 2, up: 1 }, barLayer: BAR },
  ]);
  wall(g, TAN, a, d0, GROUND, PORCH.y0);
  const pane = (from, to, y, h, across, up) => ({ at: (from + to) / 2 - DOORS.z0, w: to - from, y, h, depth: 0.08, fill: GLASS, reveal: BAR, bars: { across, up }, barLayer: BAR });
  const { middle, z0, z1 } = DOORS;
  wall(g, BAR, d0, d1, GROUND, DOORS.head, [
    pane(z0 + 0.15, middle - 1.15, 0.1, 3.9, 4, 3),
    pane(middle - 1, middle + 1, 0, 2.4, 2, 1),
    pane(middle - 1, middle + 1, 2.5, 1.5, 2, 1),
    pane(middle + 1.15, z1 - 0.15, 0.1, 3.9, 4, 3),
  ]);
  wall(g, TAN, d0, d1, DOORS.head, PORCH.y0);
  wall(g, TAN, d1, q, GROUND, PORCH.y0);
  wall(g, WHITE, a, at(EAST), PORCH.y1, TOP.main);
  wall(g, WHITE, at(EAST), q, PORCH.y1, TOP.east);
}

// ---------- the white parts ----------

// A white wall with a slot window in each bay and a fin on either side of it
function finned(g, from, to, foot, top, { sill, head }) {
  const length = distance(from, to);
  if (length < SHORT) return wall(g, WHITE, from, to, foot, top);
  const y = Math.max(sill, foot + 0.3);
  const slots = row(Math.max(1, Math.floor(length / BAY)), 0, length, { y, w: SLOT_WIDTH, h: head - y, depth: 0.2, fill: GLASS, reveal: WHITE, bars: { across: 1, up: 2 }, barLayer: WHITE });
  wall(g, WHITE, from, to, foot, top, slots);
  for (const { at } of slots) for (const side of [-1, 1]) fin(g, from, to, at + side * (SLOT_WIDTH / 2 + FIN.w / 2 + 0.02), foot, top);
}

// An upright white fin standing out from a wall, closed on every side that shows
function fin(g, from, to, at, y0, y1) {
  const length = distance(from, to), dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const out = [-dz, 0, dx];
  const p = (s, y, t) => [from[0] + dx * s + out[0] * t, y, from[1] + dz * s + out[2] * t, s, y];
  const a = at - FIN.w / 2, b = at + FIN.w / 2, t = FIN.out;
  g.quad(WHITE, p(a, y0, t), p(b, y0, t), p(b, y1, t), p(a, y1, t), out);
  g.quad(WHITE, p(a, y0, 0), p(a, y0, t), p(a, y1, t), p(a, y1, 0), [-dx, 0, -dz]);
  g.quad(WHITE, p(b, y0, t), p(b, y0, 0), p(b, y1, 0), p(b, y1, t), [dx, 0, dz]);
  g.quad(WHITE, p(a, y1, 0), p(b, y1, 0), p(b, y1, t), p(a, y1, t), [0, 1, 0]);
  g.quad(WHITE, p(a, y0, 0), p(b, y0, 0), p(b, y0, t), p(a, y0, t), [0, -1, 0]);
}

// The west part's white floor, one plan over all the jogs below: its faces,
// roof, and a level underside right across, which closes the tops of the tan
// walls and piers as well as the overhangs
function upperFloor(g, outer, court) {
  const { north: n, south: s, west: w, end } = UPPER, top = TOP.main;
  const middle = crossings(outer, end)[0], corner = crossings(outer, EAST)[0], step = crossings(outer, EAST).at(-1);
  const plan = [[n, w], [s, w], [s, end], [middle, end], [corner, EAST], [step, EAST], [step, LOW.z1], [LOW.x0, LOW.z1], [LOW.x0, LINK.z1], [LINK.x0, LINK.z1], [LINK.x0, LOW.z0], [n, LOW.z0]];
  level(g, ROOF, plan, top, 1, court);
  level(g, WHITE, plan, FLOOR, -1, court);

  const face = (from, to, foot = FLOOR) => finned(g, from, to, foot, top, SLOT);
  face([n, w], [BOX.x1, w]);
  face([BOX.x1, w], [BOX.x0, w], BOX.y1); // standing on the entrance box
  face([BOX.x0, w], [s, w]);
  face([s, w], [s, end]);
  face([s, end], [middle, end]);
  face([middle, end], [crossings(outer, PORCH.z0)[0], PORCH.z0]); // the south box covers the rest
  face([step, EAST], [step, LOW.z1]);
  face([step, LOW.z1], [LOW.x0, LOW.z1], TOP.low);
  face([LOW.x0, LOW.z1], [LOW.x0, LINK.z1], TOP.low);
  face([LOW.x0, LINK.z1], [LINK.x0, LINK.z1], TOP.link);
  face([LINK.x0, LINK.z1], [LINK.x0, LOW.z0], TOP.link);
  face([LINK.x0, LOW.z0], [n, LOW.z0]); // over the link, and the end of the north overhang
  face([n, LOW.z0], [n, w]);

  // One pier of the footprint stands 0.6 m farther out than the white floor: its top
  g.flat(TAN, rectangle(92.02, s, -154.47, -152.14), FLOOR);

  // Coffers: ribs across the overhangs and one along the middle of each
  const y = FLOOR - COFFER.drop, half = COFFER.w / 2, y2 = y + 0.04;
  const rib = (x0, x1, z0, z1, foot) => g.box(WHITE, x0, x1, foot, FLOOR, z0, z1, { skip: 'top', bottom: true });
  for (const [x0, x1] of [[s + 0.1, BOX.x0 - 0.1], [BOX.x1 + 0.1, n - 0.1]]) {
    for (const x of spaced(x0, x1)) rib(x - half, x + half, w, -170.04, y);
    rib(x0, x1, -171.05, -170.83, y2);
  }
  for (const z of spaced(-169.4, end - 0.1)) {
    if (z > -154.7 && z < -151.9) continue; // inside that pier
    rib(s, z < -152.14 ? 94.75 : 94.18, z - half, z + half, y);
  }
  rib(93.45, 93.67, -169.4, end - 0.1, y2);
  for (const z of spaced(-169.4, LOW.z0 - 0.1)) rib(123.3, n, z - half, z + half, y);
  rib(124.28, 124.5, -169.4, LOW.z0 - 0.1, y2);
}

// The east wing's roofs, the steps between them, and the overhang at its end
const pushOut = (p) => (p[1] > -81.6 ? [p[0], EAST_END] : p); // the end wall's corners, moved out to the overhang
function eastWing(g, outer) {
  level(g, ROOF, clip(clip(outer, (p) => p[1] - EAST), (p) => END - p[1]), TOP.east);
  level(g, ROOF, clip(outer, (p) => p[1] - END).map(pushOut), TOP.end);
  const west = crossings(outer, EAST), end = crossings(outer, END), unit = UNITS.east;
  wall(g, WHITE, [west.at(-1), EAST], [unit.x1, EAST], TOP.main, TOP.east);
  wall(g, WHITE, [unit.x0, EAST], [west[0], EAST], TOP.main, TOP.east);
  wall(g, WHITE, [end[0], END], [end.at(-1), END], TOP.end, TOP.east);

  const x0 = 103.83, x1 = 114.27, z0 = -81.5, foot = BASE - COFFER.drop;
  g.flat(WHITE, rectangle(x0, x1, z0, EAST_END), BASE, -1);
  for (const x of spaced(x0 + 0.1, x1 - 0.1)) g.box(WHITE, x - COFFER.w / 2, x + COFFER.w / 2, foot, BASE, z0, EAST_END, { skip: 'top', bottom: true });
  g.box(WHITE, x0 + 0.1, x1 - 0.1, foot + 0.04, BASE, -80.68, -80.46, { skip: 'top', bottom: true });
}

// The low north block and the link: roofs, and the link's two faces above the low roof
function northBlocks(g, outer) {
  const low = clip(clip(clip(outer, (p) => p[1] - LOW.z0), (p) => LOW.z1 - p[1]), (p) => p[0] - LOW.x0);
  level(g, ROOF, low, TOP.low);
  g.flat(ROOF, rectangle(LINK.x0, LINK.x1, LOW.z0, LINK.z1), TOP.link);
  strip(g, [LOW.x0, LINK.z1], [LINK.x1, LINK.z1], TOP.low, TOP.link);
  strip(g, [LINK.x1, LINK.z1], [LINK.x1, LOW.z0], TOP.low, TOP.link);
}

// A white wall with one strip window under the roof edge
function strip(g, from, to, foot, top) {
  const length = distance(from, to), w = length - 0.8;
  wall(g, WHITE, from, to, foot, top, length < SHORT ? [] : [{ at: length / 2, y: top - 1.5, w, h: 1.2, depth: 0.2, fill: GLASS, reveal: WHITE, bars: { across: Math.max(2, Math.round(w / 1.5)), up: 1 }, barLayer: BAR }]);
}

// The rooftop units: tan boxes with level ribs (photos from the south and northeast)
function rooftops(g) {
  const { east } = UNITS;
  g.box(TAN, east.x0, east.x1, TOP.main, TOP.east, east.z0, EAST, { skip: 'front top' }); // its foot, over the lower roof
  for (const { x0, x1, z0, z1, y0, y1 } of Object.values(UNITS)) {
    g.box(TAN, x0, x1, y0, y1, z0, z1, { topLayer: ROOF });
    const ys = [];
    for (let y = y0 + 0.4; y < y1 - 0.2; y += 0.5) ys.push(y);
    const [a, b, c, d] = rectangle(x0, x1, z0, z1);
    for (const [from, to] of [[a, b], [b, c], [c, d], [d, a]]) stripes(g, ROOF, from, to, ys, 0.12);
  }
}

// The lettered box over the south doors, ribbed underneath
function southPorch(g) {
  const { x0, x1, z0, z1, y0, y1 } = PORCH;
  g.box(WHITE, x0, x1, y0, y1, z0, z1, { skip: 'right front', bottom: true }); // those two are inside the building
  for (const { at: z } of row(9, z0 + 0.3, z1 - 0.3, {})) g.box(WHITE, x0 + 0.2, 101.84, y0 - PORCH_RIBS, y0, z - 0.15, z + 0.15, { skip: 'top', bottom: true });
  g.sign('ANNENBERG SCHOOL FOR COMMUNICATION', [x0, z0 + 1.2], [x0, z1 - 1.2], 5.9, 6.4, '#0E0C0B');
}

// ---------- plan helpers ----------

// Scene meters -> campus-grid meters (the inverse of CAMPUS_GRID's turn)
function toGrid(p) {
  const c = Math.cos(CAMPUS_GRID.angle), s = Math.sin(CAMPUS_GRID.angle);
  const x = p.x - CAMPUS_GRID.x, z = p.z - CAMPUS_GRID.z;
  return [x * c - z * s, x * s + z * c];
}
const distance = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const ringArea = (ring) => ring.reduce((a, p, i) => { const q = ring[(i + 1) % ring.length]; return a + (p[0] * q[1] - q[0] * p[1]); }, 0) / 2;
const spaced = (from, to) => row(Math.round((to - from) / COFFER.step), from, to, {}).map((o) => o.at);

// Where the line z = `z` crosses an outline: x values from south to north
function crossings(ring, z) {
  const xs = [];
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if (p[1] > z !== q[1] > z) xs.push(mix(p, q, (z - p[1]) / (q[1] - p[1]))[0]); });
  return xs.sort((a, b) => a - b);
}

// The part of an outline on one side of a line (side > 0 is kept). Every use
// here ends up crossing its line exactly twice, so one clean ring comes out.
function clip(ring, side) {
  const out = [];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], a = side(p), b = side(q);
    if (a > 0) out.push(p);
    if (a > 0 !== b > 0) out.push(mix(p, q, a / (a - b)));
  });
  return out;
}

// A level surface with an open court in it; up: 1 faces up, -1 down
function level(g, layer, ring, y, up = 1, hole = null) {
  const vectors = (points) => points.map(([x, z]) => new THREE.Vector2(x, z));
  const holes = hole ? [hole] : [], all = [ring, ...holes].flat();
  for (const face of THREE.ShapeUtils.triangulateShape(vectors(ring), holes.map(vectors))) {
    g.tri(layer, ...face.map((i) => [all[i][0], y, all[i][1], all[i][0], all[i][1]]), [0, up, 0]);
  }
}
