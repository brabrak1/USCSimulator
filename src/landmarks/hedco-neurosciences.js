// Hedco Neurosciences Building (USC code HNB): a five-story brick block with
// continuous window bands folded into its walls, standing over a glass ground
// floor between four taller, grooved brick towers turned 45 degrees at its
// corners. Built from USC's footprint and entrance points, LiDAR roof heights
// and street photographs from five directions (see LANDMARKS.md).
// Measured: the outline of the ground floor and towers, the roofs of the body
// (22 m), the towers (26.2 m) and the penthouse (26.1 m), the doors' places.
// Read from photographs, about 0.3 m: the window bands, the ground floor's
// glass, the overhang's edge (3.9 m), the heights of flutes, plain band and
// crown grooves, the lettering.
// Guesses:
//   * the depth of the window bands (0.6 m) and of the flutes, recesses and
//     crown grooves (0.4 m), and how steeply their sills and heads slope;
//   * the foot of the lower recesses (0.5 m);
//   * the south tower's full height (LiDAR puts most of it at 22 m, a
//     photograph shows it as tall as the others);
//   * the ground-level gap behind the west tower is open; its ceiling, the
//     blank walls in it, and the 208-degree face's ground floor;
//   * the plain crowns on the towers' side faces, the penthouse's brick walls,
//     the copings, all doors' sizes and looks, how the glass is divided, colors.
// Everything stands at y = 0 and all doors are shut. Left out: the low brick
// walls, ramps and rails before the entrances (sizes unknown), planting, lamps.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'pardeeBrick', FLAT = 'gravel', GLASS = 'glassLight', DARK_GLASS = 'glass', METAL = 'darkFrame', DOOR = 'ahmansonRed';
const GROUND = -0.02; // walls start 2 cm down
const LAP = 0.05; // what stands on a roof starts this far below its surface

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Every ring
// runs with the outside on its right, as wall() wants it.
const X0 = -102.4, X1 = -75.1, Z0 = -220.8, Z1 = -193.45; // the body's four faces

// The ground floor, with the two necks that join it to the north and south
// towers. Beside each neck is an entrance notch under the body above.
const BASE = [
  [X1, -198.45], [X1, -214.3], [-77.0, -214.3], [-78.4, -215.66], // the +x face, then a notch
  [-76.4, -217.63], [-80.22, -221.42], [-82.21, -219.42], // the north neck, against its tower
  [-83.6, Z0], [-96.0, Z0], // the -z face, then the gap behind the west tower
  [X0, -214.3], [X0, -201.8], [-101.05, -200.48], // the -x face, then a notch
  [-103.01, -198.5], [-99.21, -194.73], [-97.25, -196.72], // the south neck
  [-96.0, -195.5], [-96.0, Z1], [-80.05, Z1], // the +z face, up to the east tower
];
const BASE_WALLS = [[1, 2], [2, 3], [6, 7], [8, 9], [10, 11], [14, 15], [15, 16]]; // its blank walls
const NECK_DOORS = [[3, 4, 'north tower, east notch'], [5, 6, 'north tower, west notch'], [11, 12, 'south tower, west notch'], [13, 14, 'south tower, east notch']];

// The floors above, from 3.9 m up. Each face runs far enough into the towers to
// close the window bands' set-back against them; the short diagonals are inside.
const BODY = [
  [X1, -197.4], [X1, -218.1], [-78.8, Z0], [-100.3, Z0],
  [X0, -218.7], [X0, -196.9], [-99.7, Z1], [-79.0, Z1],
];

// Each tower's sides in the order of SIDES, ending with its outer face
const SIDES = ['chamfer', 'flank', 'short', 'inner', 'short', 'flank', 'chamfer', 'outer'];
const TOWERS = {
  north: [[-75.6, -226.66], [-76.59, -226.66], [-80.1, -223.14], [-80.22, -221.42], [-76.4, -217.63], [-74.63, -217.72], [-71.14, -221.25], [-71.14, -222.23]],
  east: [[-71.1, -193.92], [-71.11, -194.92], [-73.83, -197.65], [-75.08, -198.44], [-80.04, -193.45], [-78.74, -192.21], [-76.53, -189.48], [-75.52, -189.49]],
  south: [[-103.81, -189.48], [-102.81, -189.48], [-99.33, -192.99], [-99.21, -194.73], [-103.01, -198.5], [-104.76, -198.42], [-108.24, -194.91], [-108.25, -193.91]],
  west: [[-108.31, -222.25], [-108.31, -221.24], [-104.8, -217.73], [-103.05, -217.05], [-98.7, -221.43], [-99.38, -223.17], [-102.9, -226.67], [-103.9, -226.68]],
};
const INNER = SIDES.indexOf('inner'), OUTER = SIDES.indexOf('outer');
const PENTHOUSE = { x0: -98.5, x1: -84.5, z0: -211.5, z1: -197.0 };

// What lies open under the body: the four notches and the gap
const COVERED = [
  [[X1, -214.3], [-77.0, -214.3], [-78.4, -215.66], [-76.4, -217.63], [X1, -217.7]],
  [[-83.6, Z0], [-82.21, -219.42], [-80.84, Z0]],
  [[-96.0, Z0], [X0, -214.3], [X0, -217.7], [-99.33, Z0]],
  [[X0, -201.8], [-101.05, -200.48], [X0, -199.13]],
  [[-96.0, Z1], [-96.0, -195.5], [-97.25, -196.72], [-99.21, -194.73], [-99.3, Z1]],
];

// ---------- heights ----------
const EDGE = 3.9; // the overhang's lower edge
const BODY_TOP = 22, TOWER_TOP = 26.2, PENTHOUSE_TOP = 26.1;
const SUNK = 0.15; // how far the gravel lies below the copings
const SILLS = [5.85, 9.95, 14.05, 18.15], GLASS_H = 1.5; // the window bands
const SHOP = { foot: 0.3, sill: 0.4, head: 3.3, transom: 2.7 }; // the ground floor's glass
const FLUTES = { y0: 5.6, y1: 20.8 }, RECESS = { y0: 0.5, y1: 4.4 }, CROWN = 22;

// ---------- depths and widths ----------
const SET_BACK = 0.6, SILL_SLOPE = 0.6, HEAD_SLOPE = 0.8; // the window bands' folds
const PANE = 1.2, PIER = 0.35; // PIER: brick left at the ground floor's free corners
const FLUTE = 1.3, FLUTE_SHAPE = { depth: 0.4, inset: 0.4, sill: 1.0, head: 0.6 };
const RECESS_SHAPE = { depth: 0.4, inset: 0.4, sill: 0.8, head: 0.8 };
const GROOVE = 0.9, GROOVE_SHAPE = { depth: 0.4, inset: 0.3, sill: 0.5, head: 0 }, GROOVES = 5;
const HEAD_ONLY = { y0: 3.3, y1: 4.4, shape: { depth: 0.4, inset: 0.4, sill: 0.7, head: 0.4 } }; // a recess's head, fading into the wall below
const BODY_COPING = 0.3, TOWER_COPING = 0.6; // the towers' is wider than the grooves are deep

// ---------- doors: s is their middle, along the wall from its left end ----------
const FLUSH = { east: 3.91, west: 2.25 }; // single leaves on the outer faces
const GAP_DOOR = 1.77; // on the west tower's inner face

// ---------- upright faces ----------
// A face runs from `from` to `to`; s is the way along it, d a depth into the building
function plane(from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  return { from, to, length, dx, dz, at: (s, y, d = 0) => [from[0] + dx * s + dz * d, y, from[1] + dz * s - dx * d] };
}
const edgeOf = (ring, i) => plane(ring[i], ring[(i + 1) % ring.length]);

// A quad from [s, y, d] corners; n is [along, up, out]
const facet = (b, layer, f, points, [along, up, out]) =>
  b.quad(layer, ...points.map((p) => f.at(...p)), [f.dx * along - f.dz * out, up, f.dz * along + f.dx * out]);

const panel = (b, layer, f, s0, s1, y0, y1, d = 0) => {
  if (s1 - s0 > 0.005 && y1 - y0 > 0.005) facet(b, layer, f, [[s0, y0, d], [s1, y0, d], [s1, y1, d], [s0, y1, d]], [0, 0, 1]);
};

// Brick sloping from [d0, y0] up to [d1, y1], its courses at full height
function slope(b, f, s0, s1, [d0, y0], [d1, y1]) {
  const v = y0 + Math.hypot(d1 - d0, y1 - y0);
  b.quad(BRICK, [...f.at(s0, y0, d0), s0, y0], [...f.at(s1, y0, d0), s1, y0], [...f.at(s1, y1, d1), s1, v], [...f.at(s0, y1, d1), s0, v],
    [-f.dz * (y1 - y0), d1 - d0, f.dx * (y1 - y0)]);
}

// A recess with four sloping sides. Side by side, two of them meet in a sharp
// edge. head 0: open at the top.
function hopper(b, f, s0, s1, y0, y1, { depth: d, inset, sill, head }) {
  const a = s0 + inset, c = s1 - inset, lo = y0 + sill, hi = y1 - head;
  panel(b, BRICK, f, a, c, lo, hi, d);
  facet(b, BRICK, f, [[s0, y0, 0], [s1, y0, 0], [c, lo, d], [a, lo, d]], [0, d, sill]);
  if (head) facet(b, BRICK, f, [[a, hi, d], [c, hi, d], [s1, y1, 0], [s0, y1, 0]], [0, -d, head]);
  facet(b, BRICK, f, [[s0, y0, 0], [a, lo, d], [a, hi, d], [s0, y1, 0]], [d, 0, inset]);
  facet(b, BRICK, f, [[s1, y0, 0], [c, lo, d], [c, hi, d], [s1, y1, 0]], [-d, 0, inset]);
}

// n recesses side by side in the middle of a face, and the wall either side
function hoppers(b, f, n, width, y0, y1, shape) {
  const start = (f.length - n * width) / 2;
  panel(b, BRICK, f, 0, start, y0, y1);
  panel(b, BRICK, f, f.length - start, f.length, y0, y1);
  for (let i = 0; i < n; i++) hopper(b, f, start + i * width, start + (i + 1) * width, y0, y1, shape);
}

// Bars round a pane, with n lights and an optional level bar
function bars(b, f, s0, s1, y0, y1, d, n, transom, w = 0.07) {
  panel(b, METAL, f, s0, s1, y0, y0 + w, d);
  panel(b, METAL, f, s0, s1, y1 - w, y1, d);
  for (let i = 0; i <= n; i++) {
    const s = s0 + w / 2 + ((s1 - s0 - w) * i) / n;
    panel(b, METAL, f, s - w / 2, s + w / 2, y0 + w, y1 - w, d);
  }
  if (transom) panel(b, METAL, f, s0 + w, s1 - w, transom - w / 2, transom + w / 2, d - 0.01);
}

function glazing(b, f, s0, s1, y0, y1, transom) {
  panel(b, GLASS, f, s0, s1, y0, y1, SET_BACK);
  bars(b, f, s0, s1, y0, y1, SET_BACK - 0.02, Math.round((s1 - s0) / PANE), transom);
}

// A blank wall with one glazed door
function doorWall(b, f, top, s, w, h) {
  const depth = 0.12;
  wall(b, BRICK, f.from, f.to, GROUND, top, [{ at: s, y: 0, w, h, depth, fill: DARK_GLASS, reveal: METAL }]);
  bars(b, f, s - w / 2, s + w / 2, 0, h, depth - 0.02, w > 1.4 ? 2 : 1, 2.1, 0.09);
}

function flushDoor(b, f, s) {
  const half = 0.5, h = 2.2, w = 0.05;
  panel(b, DOOR, f, s - half, s + half, 0, h, -0.015);
  panel(b, METAL, f, s - half - w, s - half, 0, h + w, -0.02);
  panel(b, METAL, f, s + half, s + half + w, 0, h + w, -0.02);
  panel(b, METAL, f, s - half, s + half, h, h + w, -0.02);
}

// ---------- ground floor ----------
// A glass front between brick piers, under the sloping overhang. A face that
// runs into the east tower has no pier there.
function shopfront(b, from, to, pierAtStart, pierAtEnd) {
  const f = plane(from, to), s0 = pierAtStart ? PIER : 0, s1 = f.length - (pierAtEnd ? PIER : 0);
  const { foot, sill, head, transom } = SHOP;
  panel(b, BRICK, f, 0, s0, GROUND, EDGE);
  panel(b, BRICK, f, s1, f.length, GROUND, EDGE);
  panel(b, BRICK, f, s0, s1, GROUND, foot);
  slope(b, f, s0, s1, [0, foot], [SET_BACK, sill]);
  glazing(b, f, s0, s1, sill, head, transom);
  slope(b, f, s0, s1, [SET_BACK, head], [0, EDGE]);
  const cheek = (s, along) => facet(b, BRICK, f, [[s, foot, 0], [s, sill, SET_BACK], [s, head, SET_BACK], [s, EDGE, 0]], [along, 0, 0]);
  if (pierAtStart) cheek(s0, 1);
  if (pierAtEnd) cheek(s1, -1);
}

function groundFloor(b) {
  shopfront(b, BODY[0], BASE[1], false, true);
  shopfront(b, BASE[7], BASE[8], true, true);
  shopfront(b, BASE[9], BASE[10], true, true);
  shopfront(b, BASE[16], BODY[7], true, false);
  for (const [i, j] of BASE_WALLS) {
    const f = plane(BASE[i], BASE[j]);
    panel(b, BRICK, f, 0, f.length, GROUND, EDGE);
  }
  for (const [i, j] of NECK_DOORS) {
    const f = plane(BASE[i], BASE[j]);
    doorWall(b, f, EDGE, f.length / 2, 1.9, 2.7);
  }
  // Two neck corners stand out from under the floors above: close their tops
  b.flat('gravel', [[-80.84, -220.8], [-80.22, -221.42], [-79.59, -220.8]], EDGE);
  b.flat('gravel', [[-102.4, -199.12], [-103.01, -198.5], [-102.4, -197.89]], EDGE);
}

// ---------- roofs ----------
// The ring moved in by `t` meters along each side
function insetRing(ring, t) {
  const n = ring.length;
  const lines = ring.map((_, i) => {
    const f = edgeOf(ring, i), [x, , z] = f.at(0, 0, t[i]);
    return { x, z, dx: f.dx, dz: f.dz };
  });
  return lines.map((m, i) => { // where each side meets the one before
    const k = lines[(i + n - 1) % n];
    const s = ((m.x - k.x) * m.dz - (m.z - k.z) * m.dx) / (k.dx * m.dz - k.dz * m.dx);
    return [k.x + k.dx * s, k.z + k.dz * s];
  });
}

// A brick coping, notched where grooves run up through it (grooves[i] of them
// on side i), its back, and the gravel inside. t: the coping's width by side.
function crown(b, ring, top, t, grooves = []) {
  const inner = insetRing(ring, t), low = top - SUNK - LAP;
  ring.forEach((_, i) => {
    if (!t[i]) return; // this side is inside a tower
    const f = edgeOf(ring, i), p = inner[i], q = inner[(i + 1) % ring.length], count = grooves[i] ?? 0;
    const { depth, inset } = GROOVE_SHAPE, start = (f.length - count * GROOVE) / 2, edge = [[0, 0]];
    for (let k = 0; k < count; k++) {
      const s = start + k * GROOVE;
      edge.push([s, 0], [s + inset, depth], [s + GROOVE - inset, depth]);
    }
    if (count) edge.push([f.length - start, 0]);
    edge.push([f.length, 0]);
    b.flat(BRICK, [...edge.map(([s, d]) => { const [x, , z] = f.at(s, 0, d); return [x, z]; }), q, p], top);
    b.quad(BRICK, [p[0], low, p[1]], [q[0], low, q[1]], [q[0], top, q[1]], [p[0], top, p[1]], [f.dz, 0, -f.dx]);
  });
  b.flat(FLAT, inner, top - SUNK);
}

// ---------- the floors above ----------
function body(b) {
  for (let i = 0; i < BODY.length; i += 2) { // the four faces, without the diagonals
    const f = edgeOf(BODY, i), l = f.length;
    let y = EDGE;
    for (const sill of SILLS) {
      const head = sill + GLASS_H;
      panel(b, BRICK, f, 0, l, y, sill - SILL_SLOPE);
      slope(b, f, 0, l, [0, sill - SILL_SLOPE], [SET_BACK, sill]);
      glazing(b, f, 0, l, sill, head);
      y = head + HEAD_SLOPE;
      slope(b, f, 0, l, [SET_BACK, head], [0, y]);
    }
    panel(b, BRICK, f, 0, l, y, BODY_TOP);
  }
  b.flat(BRICK, BODY, EDGE, -1); // the ceiling of the notches and the gap
  crown(b, BODY, BODY_TOP, BODY.map((_, i) => (i % 2 ? 0 : BODY_COPING)));
  const p = PENTHOUSE;
  b.box(BRICK, p.x0, p.x1, BODY_TOP - SUNK - LAP, PENTHOUSE_TOP, p.z0, p.z1, { topLayer: FLAT });

  // The letters fill about half the height of their strip: 0.3 m, from 4.5 to 4.8
  const name = 'HEDCO NEUROSCIENCES BUILDING';
  b.sign(name, [-92.5, Z1], [-86.4, Z1], 4.35, 4.95, '#0E0C0B', true, 'sans');
  b.sign(name, [-85.95, Z0], [-92.05, Z0], 4.35, 4.95, '#0E0C0B', true, 'sans');
}

// ---------- towers ----------
function tower(b, name, ring) {
  SIDES.forEach((side, i) => {
    const f = edgeOf(ring, i), l = f.length;
    if (side === 'chamfer' || side === 'short') panel(b, BRICK, f, 0, l, GROUND, TOWER_TOP);
    else if (side === 'inner') {
      if (name === 'west') doorWall(b, f, TOWER_TOP, GAP_DOOR, 1.0, 2.5);
      else panel(b, BRICK, f, 0, l, name === 'east' ? GROUND : EDGE - LAP, TOWER_TOP); // a neck stands before the others
    } else {
      const n = side === 'outer' ? 3 : 2, door = side === 'outer' && FLUSH[name];
      if (door) { // no full recess behind the door, only a head above it
        panel(b, BRICK, f, 0, l, GROUND, HEAD_ONLY.y0);
        hoppers(b, f, 1, n * FLUTE, HEAD_ONLY.y0, HEAD_ONLY.y1, HEAD_ONLY.shape);
        flushDoor(b, f, door);
      } else {
        panel(b, BRICK, f, 0, l, GROUND, RECESS.y0);
        hoppers(b, f, n, FLUTE, RECESS.y0, RECESS.y1, RECESS_SHAPE);
      }
      panel(b, BRICK, f, 0, l, RECESS.y1, FLUTES.y0);
      hoppers(b, f, n, FLUTE, FLUTES.y0, FLUTES.y1, FLUTE_SHAPE);
      panel(b, BRICK, f, 0, l, FLUTES.y1, side === 'outer' ? CROWN : TOWER_TOP);
      if (side === 'outer') hoppers(b, f, GROOVES, GROOVE, CROWN, TOWER_TOP, GROOVE_SHAPE);
    }
  });
  crown(b, ring, TOWER_TOP, SIDES.map(() => TOWER_COPING), SIDES.map((side) => (side === 'outer' ? GROOVES : 0)));
}

// ---------- walking ----------
function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Hedco Neurosciences Building, ${name}`, from, to, 0, kind);
  const shut = (name, f, s) => { // straight at a door, from outside
    const spot = (d) => { const [x, , z] = f.at(s, 0, d); return [x, z]; };
    return go(name, spot(-0.8), spot(0.9), 'blocked');
  };
  return [
    go('north tower, east notch', [-73.9, -215.9], [-76.2, -215.9]),
    go('north tower, west notch', [-81.9, -222.9], [-81.9, -220.9]),
    go('south tower, west notch', [-105, -200], [-102.9, -200]),
    go('south tower, east notch', [-97.7, -192], [-97.7, -194.6]),
    go('gap behind the west tower', [-103.6, -214.8], [-97.1, -221.3]),
    ...NECK_DOORS.map(([i, j, name]) => { const f = plane(BASE[i], BASE[j]); return shut(`door, ${name}`, f, f.length / 2); }),
    shut('door, east tower', edgeOf(TOWERS.east, OUTER), FLUSH.east),
    shut('door, west tower', edgeOf(TOWERS.west, OUTER), FLUSH.west),
    shut('door in the gap', edgeOf(TOWERS.west, INNER), GAP_DOOR),
  ];
}

export function buildHedcoNeurosciences({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  groundFloor(b);
  body(b);
  for (const [name, ring] of Object.entries(TOWERS)) tower(b, name, ring);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const p = PENTHOUSE, towers = Object.values(TOWERS);
  const covered = COVERED.map((ring) => ({ height: EDGE, ring: scene(ring) }));
  return {
    height: TOWER_TOP,
    collision: [
      ringSolid(b, BASE, -Infinity, EDGE), // at the outer faces, over the glass front's set-back
      ringSolid(b, BODY, EDGE, BODY_TOP),
      boxSolid(b, p.x0, p.x1, p.z0, p.z1, BODY_TOP, PENTHOUSE_TOP),
      ...towers.map((ring) => ringSolid(b, ring, -Infinity, TOWER_TOP)),
    ],
    // The footprint first, so no surveyed tree stands inside it, however short
    roofs: [
      ...[BASE, ...towers].map((ring) => ({ height: 0.1, ring: scene(ring) })),
      { height: BODY_TOP, ring: scene(BODY) },
      ...towers.map((ring) => ({ height: TOWER_TOP, ring: scene(ring) })),
      { height: PENTHOUSE_TOP, ring: scene(rectangle(p.x0, p.x1, p.z0, p.z1)) },
      ...covered,
    ],
    ceilings: covered,
    passages: passages(b),
    minimap: [BODY, ...towers].map(scene),
  };
}
