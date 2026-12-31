// Kaprielian Hall (USC code KAP): a four-storey brick block with upright strips
// of windows and pale stone panels, a pale stone parapet, two east corners
// that step down in brick terraces, and in each of those corners a slanted
// stone portal with columns, a big arched window and a bronze canopy.
// What the numbers rest on:
//   * measured: the plan (USC's footprint), the 15.9 m roof and the two roof
//     boxes' heights (LiDAR), the piers and the canopies' outline (floor plan);
//   * read off four photographs (reference/building-photos/usc-KAP), to about
//     0.4 m: the terraces (4.0, 7.9, 11.9 m), the parapet (17.1 m), the
//     windows, everything on the portals, the porch's and west beam's undersides.
// Guesses:
//   * the south end and southwest corner, which no photograph shows (they
//     repeat the north end), and the wall above the east porch;
//   * the third terrace's exact corner (one reading only);
//   * the window strips' places on the west side (3.05 m apart, centered);
//   * depths of recesses, bands and caps, the panes, the canopies' lattice
//     and little roofs, the portal's wedge stones, the columns' blocks;
//   * the porch's glass width and blank side walls, the west beam's depth and
//     the open space behind it, all doors' looks;
//   * the roof boxes' shape and finish, all colors.
// Left out: a light well by the northwest corner (floor plan only), the higher
// ground on the west, planting, plaques, and any name on the northeast portal.
import * as THREE from 'three';
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';

const BRICK = 'pardeeBrick', STONE = 'castStone', GLASS = 'glassLight', DARK = 'darkFrame', BRONZE = 'bronze', FLAT = 'gravel', PAVING = 'paving';

// ---------- plan ----------
// Local meters: (0, 0) is the middle of the east front, x runs north along it
// and z east out of it, so the building lies at z <= 0
const PLACE = { x: -497.455, z: -203.92, angle: 1.5615 };
const mirrored = (points) => points.map(([x, z]) => [-x, z]).reverse();
// Lines of walls run left to right as seen from outside
const NOTCH = [[-8.66, 0], [-8.66, -1.52], [-5.61, -1.52], [-5.61, -3.05], [5.61, -3.05], [5.61, -1.52], [8.66, -1.52], [8.66, 0]]; // the porch
const BACK = [
  [39.94, -31.36], [33.86, -31.36], [33.86, -37.45], [14.73, -37.45], [14.73, -35.93], [8.66, -35.93], [8.66, -34.41],
  [-8.66, -34.41], [-8.66, -35.93], [-14.73, -35.93], [-14.73, -37.45], [-27.8, -37.45], [-27.8, -31.36], [-33.87, -31.36], [-33.87, -28.32], [-39.94, -28.32],
];
const PORTAL = [[27.87, -6.65], [33.26, -12.05]]; // the slanted wall between the brick fins
const FINS = [[27.79, -5.49], [28.42, -6.11], ...PORTAL, [33.8, -11.51], [34.46, -12.18]];
// The northeast corner on each tier; the southeast one mirrors it
const CORNERS = [
  [[24.76, 0], [24.76, -1.52], [27.79, -1.52], ...FINS, [38.42, -12.18], [38.42, -15.22], [39.94, -15.22]],
  [[21.71, 0], [21.71, -1.52], [24.76, -1.52], [24.76, -3.05], [27.79, -3.05], ...FINS, [36.87, -12.18], [36.87, -15.22], [38.42, -15.22], [38.42, -18.21], [39.94, -18.21]],
  [[18.66, 0], [18.66, -1.52], [24.76, -1.52], [24.76, -4.57], [27.79, -4.57], ...FINS, [35.35, -12.18], [35.35, -15.22], [38.42, -15.22], [38.42, -21.26], [39.94, -21.26]],
  [[18.66, 0], [18.66, -1.52], [24.76, -1.52], [24.76, -9.09], [30.83, -15.22], [38.42, -15.22], [38.42, -21.26], [39.94, -21.26]],
];
const RINGS = CORNERS.map((corner) => [...NOTCH, ...corner, ...BACK, ...mirrored(corner)]);

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const TIERS = [[START, 4.0], [4.0, 7.9], [7.9, 11.9], [11.9, 15.2]]; // brick on each tier
const TOP = 17.1, ROOF = 15.9;
const CORNICE = { y0: 15.2, cap: 16.85, out: 0.04, capOut: 0.12, thick: 0.35 };
const ROOF_BOXES = [{ x0: -10.5, x1: 10, z0: -26.6, z1: -20.6, top: 20.3 }, { x0: -12.7, x1: -6.3, z0: -18.5, z1: -12.3, top: 18.7 }];

// ---------- window strips ----------
const HALF = 0.755, PITCH = 3.05; // half a strip's width, and their spacing
const PANEL_D = 0.12, GLASS_D = 0.22; // depths of the stone panels and the glass
const FLOOR = 3.95, SILL = 0.25, HEAD = 2.25; // each window above its floor
// Strips on the front, the ends and the stepped corners, by |x| or z
const STRIPS_X = [10.27, 13.32, 16.37, 19.42, 22.47, 25.515, 34.6];
const STRIPS_Z = [-5.3, -14.45, -17.45, -20.5, -23.55, -26.6, -29.65];
const WEST_DOOR = { x: -29.2, z: -31.36, w: 1.1, h: 2.2 }; // the shut exit door, in a ground-floor strip

// ---------- terraces ----------
// Brick caps along the exposed brick tops of tiers 1 to 3, clear of the strips
const CAP = { tall: 0.35, out: 0.05 };
const CAPS = [
  [[[23.225, 0], [24.76, 0], [24.76, -1.52]], [[26.27, -1.52], [27.79, -1.52], [27.79, -3.05]],
    [[36.87, -12.18], [38.42, -12.18], [38.42, -13.695]], [[38.42, -15.22], [39.94, -15.22], [39.94, -16.695]]],
  [[[20.175, 0], [21.71, 0], [21.71, -1.52]], [[26.27, -3.05], [27.79, -3.05], [27.79, -4.57]],
    [[35.35, -12.18], [36.87, -12.18], [36.87, -13.695]], [[38.42, -18.21], [39.94, -18.21], [39.94, -19.745]]],
  [[[26.27, -4.57], [27.79, -4.57], [27.79, -5.49], [28.42, -6.11]], [[33.8, -11.51], [34.46, -12.18], [35.35, -12.18], [35.35, -13.695]]],
];
// Their floors, run 13 cm in under the next tier's window strips
const TERRACES = [
  [rectangle(21.71, 24.76, -1.65, 0), rectangle(24.76, 27.79, -3.18, -1.52), rectangle(36.74, 38.42, -15.22, -12.18), rectangle(38.29, 39.94, -18.21, -15.22)],
  [rectangle(18.66, 21.71, -1.65, 0), rectangle(24.76, 27.79, -4.7, -3.05), rectangle(35.22, 36.87, -15.22, -12.18), rectangle(38.29, 39.94, -21.26, -18.21)],
  [[[24.76, -4.57], [27.79, -4.57], ...FINS, [35.35, -12.18], [35.35, -15.5], [30.4, -15.9], [24.2, -9.6], [24.2, -4.57]]],
];

// ---------- the portals, in the slanted wall's own meters ----------
// s along it, t out of it; the fins on both sides stand 0.77 out
const LENGTH = Math.hypot(PORTAL[1][0] - PORTAL[0][0], PORTAL[1][1] - PORTAL[0][1]), MID = LENGTH / 2; // 7.63
const FACE = 0.47, BACKSIDE = -0.33, BAND_T = 0.72; // the arch's stone face, its back, the bands' front
const ENTRY = { s0: 1.0, s1: 6.6, top: 2.4, doors: [2.75, 4.6], deep: 0.1 };
const COLUMNS = { at: [0.45, LENGTH - 0.45], r: 0.33, t: 0.36, small: 0.22, smallT: 0.25 };
const LEDGE = [3.7, 4.2], BAND = [6.6, 8.2];
const ARCH = { spring: 10.4, r: 1.95, steps: 16 };
const PROFILE = [ // the stepped skyline
  [0, 14], [MID - 1.9, 14], [MID - 1.9, 14.5], [MID - 0.85, 14.5], [MID - 0.85, 15],
  [MID + 0.85, 15], [MID + 0.85, 14.5], [MID + 1.9, 14.5], [MID + 1.9, 14], [LENGTH, 14],
];
const CANOPY = { half: 4.2, out: 2.7, y0: 2.45, y1: 3.3, eave: 3.15, peak: 3.8, wall: 0.79 };
const CANOPY_PLAN = [
  [MID - CANOPY.half, CANOPY.out], [MID + CANOPY.half, CANOPY.out], [MID + CANOPY.half, CANOPY.wall], [LENGTH, CANOPY.wall],
  [LENGTH, 0], [0, 0], [0, CANOPY.wall], [MID - CANOPY.half, CANOPY.wall],
];

// ---------- porch and west beam ----------
const PORCH = { soffit: 5.3, top: 7.9, piers: [-6.1, -3.05, 3.05, 6.1], half: 0.375, deep: 0.75, glass: 3.3, head: 5.0, doors: [-1.10, 0.98] };
const BEAM = { x: 14.73, z0: -37.45, z1: -37.0, y0: 6.15, y1: 7.9, pierX: [8.5, 10.0], pierZ: -36.75 };

// ---------- helpers ----------
const FRONT = [0, 0, 1];
const lengthOf = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const outOf = (p, q) => { const l = lengthOf(p, q); return [(p[1] - q[1]) / l, (q[0] - p[0]) / l]; };
const pairs = (points, visit) => { for (let i = 1; i < points.length; i++) visit(points[i - 1], points[i]); };

// A wall's own axes: x along it from `from` (its left end seen from outside), z out of it
const frame = (b, from, to) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
const rect = (f, layer, s0, s1, y0, y1, t = 0) => { if (s1 - s0 > 0.001 && y1 - y0 > 0.001) f.quad(layer, [s0, y0, t], [s1, y0, t], [s1, y1, t], [s0, y1, t], FRONT); };

// The four sides of a hole, from depth t0 back to t1
function reveal(f, layer, s0, s1, y0, y1, t0, t1) {
  f.quad(layer, [s0, y0, t0], [s0, y0, t1], [s0, y1, t1], [s0, y1, t0], [1, 0, 0]);
  f.quad(layer, [s1, y0, t0], [s1, y0, t1], [s1, y1, t1], [s1, y1, t0], [-1, 0, 0]);
  f.quad(layer, [s0, y1, t0], [s1, y1, t0], [s1, y1, t1], [s0, y1, t1], [0, -1, 0]);
  if (y0 > 0) f.quad(layer, [s0, y0, t0], [s1, y0, t0], [s1, y0, t1], [s0, y0, t1], [0, 1, 0]);
}

// A flat upright shape [[s, y], ...] at depth t, looking out (1) or back (-1)
function face(f, layer, points, t, way = 1) {
  const at = (i) => [points[i][0], points[i][1], t];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(points.map(([s, y]) => new THREE.Vector2(s, y)), [])) f.tri(layer, at(i), at(j), at(k), [0, 0, way]);
}

// A line of points moved out of the building by d (inward if negative), corners mitred
function outward(points, d, closed) {
  const n = points.length;
  return points.map(([x, z], i) => {
    const before = closed || i > 0 ? outOf(points[(i + n - 1) % n], points[i]) : null;
    const after = closed || i < n - 1 ? outOf(points[i], points[(i + 1) % n]) : null;
    const p = before ?? after, q = after ?? before, k = d / (1 + p[0] * q[0] + p[1] * q[1]);
    return [x + (p[0] + q[0]) * k, z + (p[1] + q[1]) * k];
  });
}

// A strip standing `out` proud along a line of walls, with its top and
// underside, and its ends where the line is not closed
function strip(b, layer, points, y0, y1, out, closed = false) {
  const edge = outward(points, out, closed), n = points.length, at = (p, y) => [p[0], y, p[1]];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, [nx, nz] = outOf(points[i], points[j]);
    b.quad(layer, at(edge[i], y0), at(edge[j], y0), at(edge[j], y1), at(edge[i], y1), [nx, 0, nz]);
    for (const [y, up] of [[y0, -1], [y1, 1]]) b.quad(layer, at(points[i], y), at(points[j], y), at(edge[j], y), at(edge[i], y), [0, up, 0]);
  }
  if (closed) return;
  for (const [i, j] of [[0, 1], [n - 1, n - 2]]) {
    const l = lengthOf(points[i], points[j]);
    b.quad(layer, at(points[i], y0), at(edge[i], y0), at(edge[i], y1), at(points[i], y1), [(points[i][0] - points[j][0]) / l, 0, (points[i][1] - points[j][1]) / l]);
  }
}

// Glass at depth t with flat metal bars 2 cm before it
function glazing(f, layer, s0, s1, y0, y1, t, uprights, levels, width = 0.08) {
  rect(f, GLASS, s0, s1, y0, y1, t);
  for (const s of uprights) rect(f, layer, s - width / 2, s + width / 2, y0, y1, t + 0.02);
  for (const y of levels) rect(f, layer, s0, s1, y - width / 2, y + width / 2, t + 0.03);
}

// ---------- brick walls with their window strips ----------
// Where the strips stand on the front, ends and corners: from the lists above
function listedStrips(from, to) {
  const axis = Math.abs(from[1] - to[1]) < 0.001 ? 0 : Math.abs(from[0] - to[0]) < 0.001 ? 1 : -1;
  if (axis < 0) return evenStrips(from, to);
  const side = axis === 0 && from[0] < 0 ? -1 : 1, low = Math.min(from[axis], to[axis]) - 0.02, high = Math.max(from[axis], to[axis]) + 0.02;
  return (axis ? STRIPS_Z : STRIPS_X.map((x) => x * side)).filter((c) => c - HALF >= low && c + HALF <= high).map((c) => Math.abs(c - from[axis])).sort((p, q) => p - q);
}

// Elsewhere: evenly spaced, centered. The slanted fins are too short for any.
function evenStrips(from, to) {
  const length = lengthOf(from, to), n = Math.floor((length + 0.1) / PITCH);
  return Array.from({ length: n }, (_, i) => length / 2 + PITCH * (i - (n - 1) / 2));
}

function wallPiece(b, from, to, tier, strips) {
  const f = frame(b, from, to), [y0, y1] = TIERS[tier], sill = FLOOR * tier + SILL, head = FLOOR * tier + HEAD;
  let start = 0;
  for (const c of strips) {
    const s0 = c - HALF, s1 = c + HALF;
    rect(f, BRICK, start, s0, y0, y1);
    start = s1;
    for (const [s, way] of [[s0, 1], [s1, -1]]) f.quad(BRICK, [s, y0, 0], [s, y0, -PANEL_D], [s, y1, -PANEL_D], [s, y1, 0], [way, 0, 0]);
    if (tier === 3) f.quad(STONE, [s0, y1, 0], [s1, y1, 0], [s1, y1, -PANEL_D], [s0, y1, -PANEL_D], [0, -1, 0]);
    if (tier === 0 && from[1] === WEST_DOOR.z && to[1] === WEST_DOOR.z && Math.abs(from[0] - WEST_DOOR.x - c) < 0.3) {
      rect(f, STONE, s0, s1, y0, y1, -PANEL_D);
      westDoor(f, from[0] - WEST_DOOR.x);
      continue;
    }
    rect(f, STONE, s0, s1, y0, sill, -PANEL_D);
    rect(f, STONE, s0, s1, head, y1, -PANEL_D);
    reveal(f, STONE, s0, s1, sill, head, -PANEL_D, -GLASS_D);
    glazing(f, DARK, s0, s1, sill, head, -GLASS_D, [c], [sill + 0.65], 0.06);
  }
  rect(f, BRICK, start, lengthOf(from, to), y0, y1);
}

function westDoor(f, s) {
  const { w, h } = WEST_DOOR, t = 0.02 - PANEL_D;
  rect(f, DARK, s - w / 2 - 0.08, s + w / 2 + 0.08, START, h + 0.08, t);
  rect(f, BRONZE, s - w / 2, s + w / 2, START, h, t + 0.01);
  rect(f, DARK, s + w / 2 - 0.2, s + w / 2 - 0.12, 0.95, 1.2, t + 0.02); // handle
}

const isPortal = (p, q) => Math.abs(Math.abs(p[0] - q[0]) - 5.39) < 0.01 && Math.abs(Math.abs(p[1] - q[1]) - 5.4) < 0.01;

function walls(b) {
  CORNERS.forEach((corner, tier) => {
    for (const line of [[NOTCH.at(-1), ...corner, BACK[0]], [BACK.at(-1), ...mirrored(corner), NOTCH[0]]]) {
      pairs(line, (p, q) => { if (!isPortal(p, q)) wallPiece(b, p, q, tier, listedStrips(p, q)); });
    }
    pairs(BACK, (p, q) => wallPiece(b, p, q, tier, evenStrips(p, q)));
    if (tier > 1) pairs(NOTCH, (p, q) => wallPiece(b, p, q, tier, evenStrips(p, q))); // over the porch roof
  });
}

// ---------- terraces, parapet, roof ----------
function terraces(b) {
  const both = (points) => [points, mirrored(points)];
  TERRACES.forEach((floors, tier) => {
    for (const floor of floors) for (const ring of both(floor)) {
      b.flat(FLAT, ring, TIERS[tier][1]);
      b.flat(STONE, ring, TIERS[tier][1], -1); // closes the window strips' recesses from below
    }
  });
  CAPS.forEach((caps, tier) => { for (const cap of caps) for (const line of both(cap)) strip(b, BRICK, line, TIERS[tier][1] - CAP.tall, TIERS[tier][1], CAP.out); });
}

function crown(b) {
  const ring = RINGS[3], inner = outward(ring, -CORNICE.thick, true), at = (p, y) => [p[0], y, p[1]];
  strip(b, STONE, ring, CORNICE.y0, CORNICE.cap, CORNICE.out, true);
  strip(b, STONE, ring, CORNICE.cap, TOP, CORNICE.capOut, true);
  ring.forEach((p, i) => { // the parapet's top and back
    const j = (i + 1) % ring.length, q = ring[j], [nx, nz] = outOf(p, q);
    b.quad(STONE, at(p, TOP), at(q, TOP), at(inner[j], TOP), at(inner[i], TOP), [0, 1, 0]);
    b.quad(STONE, at(inner[i], ROOF - 0.05), at(inner[j], ROOF - 0.05), at(inner[j], TOP), at(inner[i], TOP), [-nx, 0, -nz]);
  });
  b.flat(FLAT, inner, ROOF);
  for (const r of ROOF_BOXES) b.box(STONE, r.x0, r.x1, ROOF - 0.05, r.top, r.z0, r.z1, { topLayer: FLAT });
}

// ---------- the portals ----------
// A flat convex stone [[s, y], ...] standing out from t0 to t1
function raised(f, layer, points, t0, t1) {
  face(f, layer, points, t1);
  const cs = points.reduce((sum, p) => sum + p[0], 0) / points.length, cy = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    let n = [q[1] - p[1], p[0] - q[0], 0];
    if (n[0] * ((p[0] + q[0]) / 2 - cs) + n[1] * ((p[1] + q[1]) / 2 - cy) < 0) n = [-n[0], -n[1], 0];
    f.quad(layer, [...p, t0], [...q, t0], [...q, t1], [...p, t1], n);
  });
}

function column(f, s, t, r, y0, y1) {
  const h = 0.16, half = r + 0.03;
  f.cylinder(STONE, s, t, r, y0, y1, { sides: 14, r1: r * 0.88, cap: false });
  f.box(STONE, s - half, s + half, y0, y0 + h, t - half + 0.01, t + half - 0.04, { bottom: true });
  f.box(STONE, s - half, s + half, y1 - h, y1, t - half + 0.01, t + half - 0.04, { bottom: true });
}

function portal(b, from, to, { flip = false, name = null } = {}) {
  const f = frame(b, from, to), { s0, s1, top, deep } = ENTRY, L = LENGTH;
  const doors = ENTRY.doors.map((s) => (flip ? L - s : s)), left = flip ? L - s1 : s0, right = flip ? L - s0 : s1;

  // Ground floor: glass and two double doors in a bronze frame
  rect(f, STONE, 0, left, START, top);
  rect(f, STONE, right, L, START, top);
  rect(f, STONE, 0, L, top, LEDGE[0]);
  reveal(f, BRONZE, left, right, START, top, 0, -deep);
  glazing(f, BRONZE, left, right, START, top, -deep, [left + 0.05, right - 0.05, ...doors.flatMap((s) => [s - 0.9, s, s + 0.9])], [0.1, top - 0.06], 0.12);
  for (const s of doors) for (const side of [-0.12, 0.12]) rect(f, DARK, s + side - 0.02, s + side + 0.02, 0.9, 1.4, 0.05 - deep); // pulls

  // Second and third floor glass behind the columns, up into the arch
  const g0 = 0.78, g1 = L - 0.78, bars = [g0 + 0.04, MID - 1.95, MID - 0.65, MID + 0.65, MID + 1.95, g1 - 0.04];
  for (const [y0, y1, level] of [[LEDGE[1], BAND[0], 5.7], [BAND[1], ARCH.spring, 9.5]]) {
    rect(f, STONE, 0, g0, y0, y1);
    rect(f, STONE, g1, L, y0, y1);
    glazing(f, DARK, g0, g1, y0, y1, 0, bars, [y0 + 0.04, level, y1 - 0.04]);
  }
  const arc = Array.from({ length: ARCH.steps + 1 }, (_, i) => {
    const a = Math.PI * (1 - i / ARCH.steps);
    return [MID + Math.cos(a) * ARCH.r, ARCH.spring + Math.sin(a) * ARCH.r];
  });
  face(f, GLASS, arc, 0);
  const rise = (s) => Math.sqrt(ARCH.r ** 2 - s ** 2);
  for (const s of [-0.65, 0.65]) rect(f, DARK, MID + s - 0.04, MID + s + 0.04, ARCH.spring, ARCH.spring + rise(0.69), 0.02);
  rect(f, DARK, MID - rise(0.94), MID + rise(0.94), ARCH.spring + 0.86, ARCH.spring + 0.94, 0.03);

  // Bands, and the columns between them
  f.box(STONE, 0, L, ...LEDGE, 0, BAND_T, { skip: 'back left right', bottom: true });
  f.box(STONE, 0, L, ...BAND, 0, BAND_T, { skip: 'back left right', bottom: true });
  for (const s of COLUMNS.at) {
    column(f, s, COLUMNS.t, COLUMNS.r, START, LEDGE[0]);
    column(f, s, COLUMNS.t, COLUMNS.r, LEDGE[1], BAND[0]);
    column(f, s, COLUMNS.smallT, COLUMNS.small, BAND[1], ARCH.spring);
  }

  // The arch's stone screen, closed all round where it stands above the terrace
  const low = TIERS[2][1] - 0.05;
  face(f, STONE, [[0, ARCH.spring], ...arc, [L, ARCH.spring], ...[...PROFILE].reverse()], FACE);
  face(f, STONE, [[L, low], [0, low], ...PROFILE], BACKSIDE, -1);
  for (const [a, z] of [[0, MID - ARCH.r], [MID + ARCH.r, L]]) f.quad(STONE, [a, ARCH.spring, 0], [z, ARCH.spring, 0], [z, ARCH.spring, FACE], [a, ARCH.spring, FACE], [0, -1, 0]);
  pairs(arc, (p, q) => f.quad(STONE, [...p, 0], [...q, 0], [...q, FACE], [...p, FACE], [MID - (p[0] + q[0]) / 2, ARCH.spring - (p[1] + q[1]) / 2, 0]));
  pairs([[0, low], ...PROFILE, [L, low]], (p, q) => {
    const n = p[1] === q[1] ? [0, 1, 0] : [q[1] > p[1] ? -1 : 1, 0, 0];
    f.quad(STONE, [...p, BACKSIDE], [...q, BACKSIDE], [...q, FACE], [...p, FACE], n);
  });
  // The fan: nine wedges, the keystone tallest
  const reach = [null, null, 3.4, 2.95, 2.6];
  for (let k = -4; k <= 4; k++) {
    const point = (degrees, r) => { const a = (degrees * Math.PI) / 180; return [MID + Math.cos(a) * r, ARCH.spring + Math.sin(a) * r]; };
    const a0 = 90 + 20 * k - 9.3, a1 = 90 + 20 * k + 9.3;
    const outer = (a) => {
      if (Math.abs(k) > 1) return reach[Math.abs(k)];
      if (k === 0) return 4.6 / Math.sin((a * Math.PI) / 180); // level with the skyline
      return Math.abs(a - 90) < 15 ? 4.1 / Math.sin((a * Math.PI) / 180) : 3.95;
    };
    raised(f, STONE, [point(a0, ARCH.r), point(a0, outer(a0)), point(a1, outer(a1)), point(a1, ARCH.r)], FACE, FACE + 0.1);
  }
  // The capitals fill less than half a sign's height: 0.7 m gives letters 0.3 m high
  if (name) f.sign(name, [MID - 2.4, BAND_T], [MID + 2.4, BAND_T], 6.9, 7.6, '#0E0C0B', true);
  canopy(f);
}

// A bar of the lattice in an upright plane, seen from both sides.
// at(a, y): the plane's own place -> local corner; n: which way it looks
function lath(f, at, n, [a0, y0], [a1, y1], width = 0.05) {
  const l = Math.hypot(a1 - a0, y1 - y0), da = (-(y1 - y0) / l) * (width / 2), dy = ((a1 - a0) / l) * (width / 2);
  const corners = [at(a0 + da, y0 + dy), at(a1 + da, y1 + dy), at(a1 - da, y1 - dy), at(a0 - da, y0 - dy)];
  f.quad(BRONZE, ...corners, n);
  f.quad(BRONZE, ...corners, n.map((v) => -v));
}

function canopy(f) {
  const { half, out, y0, y1, eave, peak, wall } = CANOPY, a = MID - half, z = MID + half, rail = 0.08;
  f.flat(PAVING, CANOPY_PLAN, 0.03);
  f.flat(BRONZE, CANOPY_PLAN, y0, -1); // level soffit, 5 cm thick
  f.flat(BRONZE, CANOPY_PLAN, y0 + 0.05, 1);
  // Rails along the front and both sides
  for (const [low, high] of [[y0, y0 + 0.1], [y1 - rail, y1]]) {
    f.box(BRONZE, a, z, low, high, out - rail, out, { bottom: true });
    for (const s of [a, z - rail]) f.box(BRONZE, s, s + rail, low, high, wall, out - rail, { bottom: true, skip: 'front' });
  }
  // Panels of crossed bars
  const panels = (at, n, from, to, count) => {
    for (let i = 0; i <= count; i++) {
      const p = from + ((to - from) * i) / count;
      lath(f, at, n, [p, y0 + 0.1], [p, y1 - rail], 0.07);
      if (i === count) break;
      const q = from + ((to - from) * (i + 1)) / count;
      lath(f, at, n, [p, y0 + 0.1], [q, y1 - rail]);
      lath(f, at, n, [p, y1 - rail], [q, y0 + 0.1]);
    }
  };
  panels((s, y) => [s, y, out - rail / 2], FRONT, a + 0.035, z - 0.035, 7);
  for (const s of [a + rail / 2, z - rail / 2]) panels((t, y) => [s, y, t], [1, 0, 0], wall + 0.035, out - 0.05, 2);
  // Four low pyramid roofs on thin posts behind them
  const t0 = wall + 0.02, t1 = out - 0.15, first = a + 0.12, step = (z - a - 0.24) / 4;
  for (let i = 0; i <= 4; i++) {
    const s = first + step * i;
    for (const t of [t0 + 0.04, t1 - 0.04]) f.box(DARK, s - 0.03, s + 0.03, y0 + 0.05, eave, t - 0.03, t + 0.03, { skip: 'top' });
    if (i === 4) break;
    const ring = rectangle(s, s + step, t0, t1);
    f.flat(DARK, ring, eave, -1);
    f.pyramid(DARK, ring, eave, [s + step / 2, peak, (t0 + t1) / 2]);
  }
}

// ---------- the east porch ----------
function porch(b) {
  const { soffit, top, piers, half, deep, glass, head, doors } = PORCH;
  pairs(NOTCH, (p, q) => {
    const f = frame(b, p, q), length = lengthOf(p, q);
    if (length < 11) { rect(f, BRICK, 0, length, START, soffit); return; }
    const s0 = length / 2 - glass, s1 = length / 2 + glass, at = doors.map((x) => x + length / 2);
    rect(f, BRICK, 0, s0, START, soffit);
    rect(f, BRICK, s1, length, START, soffit);
    rect(f, STONE, s0, s1, head, soffit);
    reveal(f, BRONZE, s0, s1, START, head, 0, -0.1);
    glazing(f, BRONZE, s0, s1, START, head, -0.1, [s0 + 0.05, s1 - 0.05, ...at.flatMap((s) => [s - 0.9, s, s + 0.9])], [0.1, 2.4, head - 0.06], 0.1);
    for (const s of at) for (const side of [-0.12, 0.12]) rect(f, DARK, s + side - 0.02, s + side + 0.02, 0.9, 1.4, -0.05);
  });
  b.flat(PAVING, NOTCH, 0.03);
  b.flat(STONE, NOTCH, soffit, -1);
  // The roof runs 13 cm in under the window strips above it
  b.flat(FLAT, [[-8.66, 0], [-8.66, -1.65], [-5.74, -1.65], [-5.74, -3.18], [5.74, -3.18], [5.74, -1.65], [8.66, -1.65], [8.66, 0]], top);
  b.quad(STONE, [-8.66, soffit, 0], [8.66, soffit, 0], [8.66, top, 0], [-8.66, top, 0], FRONT);
  for (const x of piers) b.box(BRICK, x - half, x + half, START, soffit, -deep, 0, { skip: 'top' });
}

function westBeam(b) {
  const { x, z0, z1, y0, y1, pierX, pierZ } = BEAM;
  b.box(STONE, -x, x, y0, y1, z0, z1, { skip: 'left right', bottom: true });
  for (const [p, q] of [pierX, [-pierX[1], -pierX[0]]]) b.box(BRICK, p, q, START, y0, z0, pierZ);
}

// ---------- walking ----------
function passages(b, portals) {
  const go = (name, from, to, kind = 'open', on = b) => passage(on, `Kaprielian Hall, ${name}`, from, to, 0, kind);
  return [
    go('porch to its doors', [0, 1.2], [0, -2.5]),
    go('porch, behind the north piers', [7.6, -1.135], [2.0, -1.135]),
    go('porch, behind the south piers', [-7.6, -1.135], [-2.0, -1.135]),
    go('west recess, behind the north pier', [12, -36.34], [7.5, -36.34]),
    go('west recess, behind the south pier', [-12, -36.34], [-7.5, -36.34]),
    ...PORCH.doors.map((x, i) => go(`porch doors ${i + 1}`, [x, -2.4], [x, -4.2], 'blocked')),
    go('west exit door', [WEST_DOOR.x, -32.1], [WEST_DOOR.x, -30.2], 'blocked'),
    go('northeast terrace', [26.3, -0.5], [26.3, -2.7], 'blocked'),
    go('southeast terrace', [-26.3, -0.5], [-26.3, -2.7], 'blocked'),
    ...portals.flatMap(({ f, name, doors }) => doors.flatMap((s, i) => [
      go(`${name} canopy to doors ${i + 1}`, [s, 3.6], [s, 0.6], 'open', f),
      go(`${name} doors ${i + 1}`, [s, 0.6], [s, -1.2], 'blocked', f),
    ])),
  ];
}

export function buildKaprielian({ layers, index }) {
  const b = new Builder(layers, PLACE, index), SOUTH = mirrored(PORTAL);
  walls(b);
  terraces(b);
  crown(b);
  portal(b, ...PORTAL);
  portal(b, ...SOUTH, { flip: true, name: 'KAPRIELIAN HALL' });
  porch(b);
  westBeam(b);

  const scene = (points, on = b) => points.map(([x, z]) => on.toScene(x, z));
  const portals = [
    { name: 'northeast', f: frame(b, ...PORTAL), doors: ENTRY.doors },
    { name: 'southeast', f: frame(b, ...SOUTH), doors: ENTRY.doors.map((s) => LENGTH - s) },
  ];
  const rings = RINGS.map((ring) => scene(ring));
  const porchRoof = { height: PORCH.soffit, ring: scene(NOTCH) };
  const canopies = portals.map(({ f }) => ({ height: CANOPY.y0, ring: scene(CANOPY_PLAN, f) }));
  const levels = [4.0, 7.9, 11.9, TOP], { x, z0, z1, y0, y1, pierX, pierZ } = BEAM;
  return {
    height: ROOF_BOXES[0].top,
    collision: [
      ...RINGS.map((ring, i) => ringSolid(b, ring, i ? levels[i - 1] : -Infinity, levels[i])),
      ...ROOF_BOXES.map((r) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, ROOF, r.top)),
      ringSolid(b, NOTCH, PORCH.soffit, PORCH.top),
      ...PORCH.piers.map((p) => boxSolid(b, p - PORCH.half, p + PORCH.half, -PORCH.deep, 0, -Infinity, PORCH.soffit)),
      boxSolid(b, -x, x, z0, z1, y0, y1),
      ...[1, -1].map((side) => boxSolid(b, side * pierX[0], side * pierX[1], z0, pierZ, -Infinity, y0)),
      ...portals.flatMap(({ f }) => [
        // Columns, closed back to the wall behind them and to the fin beside them
        boxSolid(f, 0.02, 0.8, 0.02, BAND_T, -Infinity, LEDGE[0]),
        boxSolid(f, LENGTH - 0.8, LENGTH - 0.02, 0.02, BAND_T, -Infinity, LEDGE[0]),
        boxSolid(f, 0, LENGTH, 0.02, BAND_T, LEDGE[0], BAND[1]),
        boxSolid(f, 0, LENGTH, BACKSIDE, FACE, BAND[1], 14),
        ringSolid(f, CANOPY_PLAN, CANOPY.y0, CANOPY.y1),
      ]),
    ],
    // The solid ground plan first, so no surveyed tree stands inside; then the
    // tiers; then the undersides of what one can walk under
    roofs: [
      { height: 0.1, ring: rings[0] }, ...rings.map((ring, i) => ({ height: levels[i], ring })),
      porchRoof, ...canopies, { height: y0, ring: scene(rectangle(-x, x, z0, z1)) },
    ],
    ceilings: [porchRoof, ...canopies],
    paved: [porchRoof.ring, ...canopies.map(({ ring }) => ring)], // no grass or trees there
    passages: passages(b, portals),
    minimap: [rings[0]],
  };
}
