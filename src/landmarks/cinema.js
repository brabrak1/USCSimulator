// The School of Cinematic Arts complex: six buildings (USC codes SCA, SCB,
// SCC, SCE, SCI, SCX) in one Mediterranean style. Built from the photographs
// and site plan in "Additional Source Imagery/SCA images" (see LANDMARKS.md),
// the Look Around stops around the complex (87, 154, 30, 85, 103; reference
// only), USC's footprints, the 2024 aerial photo, and LiDAR heights.
//   * Every building: warm beige plaster over a terracotta base course with a
//     pale stone cap, pale stone string courses at the floor lines, blind
//     round arches along the ground floor, small windows in stone surrounds
//     above, a red-brown frieze under the eaves, and deep eaves with dark
//     exposed rafter tails under a hipped clay tile roof.
//   * The main building (SCA) is two blocks either side of a courtyard,
//     joined on its south side by a wing over a vaulted passage (LiDAR: a
//     roof at 15.5-19.7 m across the gap; Look Around stop 154: piers,
//     hanging lanterns, diamond paving). In the courtyard: one-storey arcades
//     along both long sides with a balustrade on top (USC's column outlines),
//     paving with ring-shaped bands, a ring of flowers, and the round fountain
//     that carries the Douglas Fairbanks statue (fountains.js and
//     statues.js). The three-arch entrance pavilion on 34th Street stands
//     between gated screens; a square tower rises at the south-west corner
//     (survey: 27.7 m).
//   * In front of the pavilion: a pale grey plaza with darker bands and a
//     circle, and the star the Hollywood Chamber of Commerce gave the school
//     for its 80th anniversary in 2009, the size of a Walk of Fame star
//     (placed from Look Around stop 87; its inscription is not drawn).
//   * Three gateways close the lanes between the buildings, each a round arch
//     with iron gates under a frieze lettered USC SCHOOL OF CINEMATIC ARTS.
// Window counts, floor heights, and the arcades' middle columns (USC's
// outline omits them) are estimates. Sound stage doors and the upper loggias
// are not modeled.
import { Builder, rectangle, circle } from './kit.js';
import { banded, row, wall, stripes } from './kit-walls.js';
import { boxSolid, wallSolids } from './kit-solids.js';
import { addRoof } from '../roofs.js';
import { wallsAround, signedArea, offsetRing } from './village.js';
import { CAMPUS_GRID } from './campus-grid.js';

// Height of the eaves (survey: main roof level, less the roof's own rise)
const EAVES = { 'usc/SCA': 20.2, 'usc/SCB': 15.6, 'usc/SCC': 12.4, 'usc/SCE': 12.2, 'usc/SCI': 17.2, 'usc/SCX': 10.4 };
const RISE = 3.6, GROUND = 4.8, FLOOR = 4.0;
const LETTERING = '#6B5B47'; // carved letters, darker than the stone

// Plaster with stone bands at the floor lines and a terracotta frieze under the eaves
function zonesFor(top) {
  const zones = [[0, 0.9, 'redStone'], [0.9, 1.1, 'stuccoStone'], [1.1, GROUND - 0.3, 'stucco'], [GROUND - 0.3, GROUND, 'stuccoStone']];
  if (top > 13) zones.push([GROUND, GROUND + FLOOR - 0.25, 'stucco'], [GROUND + FLOOR - 0.25, GROUND + FLOOR, 'stuccoStone'], [GROUND + FLOOR, top - 0.7, 'stucco']);
  else zones.push([GROUND, top - 0.7, 'stucco']);
  zones.push([top - 0.7, top, 'redStone']);
  return zones;
}

function openingsFor(top) {
  const floors = Math.max(1, Math.floor((top - GROUND - 0.6) / FLOOR));
  return (length) => {
    const bays = Math.floor(length / 4.4);
    if (bays < 1) return [];
    // Ground floor: blind arches (plaster set back in a stone surround), standing on the base course
    const list = row(bays, 0.5, length - 0.5, { y: 1.1, w: 2.1, h: 3.0, arch: 'round', depth: 0.22, fill: 'stucco', reveal: 'stuccoStone', frame: 0.15, frameLayer: 'stuccoStone' });
    for (let floor = 0; floor < floors; floor++) {
      const last = floor === floors - 1 && floors > 1;
      list.push(...row(bays, 0.5, length - 0.5, last
        ? { y: GROUND + floor * FLOOR + 1.0, w: 1.0, h: 1.7, arch: 'round', depth: 0.25, reveal: 'stucco', frame: 0.12, frameLayer: 'stuccoStone' }
        : { y: GROUND + floor * FLOOR + 1.0, w: 1.1, h: 1.6, depth: 0.25, reveal: 'stucco', frame: 0.14, frameLayer: 'stuccoStone', bars: { across: 2, up: 2 }, barLayer: 'darkFrame' }));
    }
    return list;
  };
}

// Drops corners that barely turn (within `tolerance` of the line through their
// neighbours), so the eaves follow the walls without tiny jogs
function simplify(ring, tolerance = 0.3) {
  const points = ring.slice();
  let changed = true;
  while (changed && points.length > 4) {
    changed = false;
    for (let i = 0; i < points.length && points.length > 4; i++) {
      const a = points[(i + points.length - 1) % points.length], p = points[i], c = points[(i + 1) % points.length];
      const length = Math.hypot(c.x - a.x, c.z - a.z) || 1;
      const off = Math.abs((c.x - a.x) * (a.z - p.z) - (a.x - p.x) * (c.z - a.z)) / length;
      if (off < tolerance || Math.hypot(p.x - a.x, p.z - a.z) < 0.15) { points.splice(i, 1); i--; changed = true; }
    }
  }
  return points;
}

const EAVE = { depth: 0.85, drop: 0.32, spacing: 0.8, rafter: 0.16, width: 0.1 };

// A rafter tail: a dark beam from the wall out under the eave, its top
// following the slope. p: [x, z] on the wall line; d: along the wall; n: out.
function rafter(b, p, d, n, yWall, yEnd, length = EAVE.depth - 0.06) {
  const w = EAVE.width / 2, h = EAVE.rafter;
  const at = (t, side, y) => [p[0] + n[0] * t + d[0] * side * w, y, p[1] + n[1] * t + d[1] * side * w];
  const yAt = (t) => yWall + (yEnd - yWall) * (t / EAVE.depth);
  const y0 = yAt(0), y1 = yAt(length);
  for (const side of [-1, 1]) b.quad('timberBrown', at(0, side, y0 - h), at(length, side, y1 - h), at(length, side, y1), at(0, side, y0), [d[0] * side, 0, d[1] * side]);
  b.quad('timberBrown', at(0, -1, y0 - h), at(0, 1, y0 - h), at(length, 1, y1 - h), at(length, -1, y1 - h), [0, -1, 0]);
  b.quad('timberBrown', at(length, -1, y1 - h), at(length, 1, y1 - h), at(length, 1, y1), at(length, -1, y1), [n[0], 0, n[1]]);
}

// Deep eaves along every wall of a ring: tiles sloping out from the roof's
// edge, a dark boarded underside, a fascia, and rafter tails
function eaves(b, ring, isHole, top) {
  const walls = simplify(ring);
  const outer = offsetRing(walls, -EAVE.depth, isHole); // mitred corners, or null where walls would cross
  const { depth, drop } = EAVE;
  for (let i = 0; i < walls.length; i++) {
    const a = walls[i], c = walls[(i + 1) % walls.length];
    const length = Math.hypot(c.x - a.x, c.z - a.z);
    if (length < 0.3) continue;
    const d = [(c.x - a.x) / length, (c.z - a.z) / length];
    // Outward: away from the building (and out of a courtyard ring's walls into the courtyard)
    const sign = (signedArea(walls) > 0 ? -1 : 1) * (isHole ? -1 : 1);
    const n = [-d[1] * sign, d[0] * sign];
    const A = outer ? outer[i] : { x: a.x + n[0] * depth, z: a.z + n[1] * depth };
    const C = outer ? outer[(i + 1) % walls.length] : { x: c.x + n[0] * depth, z: c.z + n[1] * depth };
    const up = [n[0] * drop, depth, n[1] * drop], down = [-n[0] * drop, -depth, -n[1] * drop];
    b.quad('roof', [a.x, top, a.z, 0, 0], [c.x, top, c.z, length, 0], [C.x, top - drop, C.z, length, depth], [A.x, top - drop, A.z, 0, depth], up);
    const under = top - 0.04;
    b.quad('timberBrown', [a.x, under, a.z], [c.x, under, c.z], [C.x, under - drop, C.z], [A.x, under - drop, A.z], down);
    b.quad('timberBrown', [A.x, top - drop - 0.18, A.z], [C.x, top - drop - 0.18, C.z], [C.x, top - drop, C.z], [A.x, top - drop, A.z], [n[0], 0, n[1]]);
    if (length < 1.6) continue;
    const count = Math.floor((length - 1.0) / EAVE.spacing);
    for (let k = 0; k <= count; k++) {
      const s = 0.5 + ((length - 1.0) * k) / Math.max(1, count);
      rafter(b, [a.x + d[0] * s, a.z + d[1] * s], d, n, under, under - drop);
    }
  }
}

export function buildCinema({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index); // straight in scene meters
  const eave = EAVES[record.id] ?? record.height - RISE;
  let height = eave + RISE;
  for (const [outer, ...holes] of record.polygons) {
    // The roof first: it decides how high the walls must reach
    const roofed = addRoof(layers.roof, layers.brick, outer, holes, 'hipped', eave, RISE, index);
    const top = roofed.wallTop;
    height = Math.max(height, top + (roofed.pitched ? RISE : 0));
    const zones = zonesFor(top);
    wallsAround(b, zones, outer, false, openingsFor(top));
    for (const hole of holes) wallsAround(b, zones, hole, true, openingsFor(top));
    if (Math.abs(signedArea(outer)) < 30) continue;
    eaves(b, outer, false, top);
    for (const hole of holes) eaves(b, hole, true, top);
  }
  return { height };
}

// ----- Shared pieces for the courtyard, the entrance, and the gateways (campus grid meters: x north, z east) -----

// A wall pierced right through by open arches and seen from both sides (an
// arcade front, a screen, a gateway): outside on the right of from -> to,
// `thick` deep behind it, a terracotta base course on both faces that stops
// at each arch, and a flat top.
function throughWall(b, layer, from, to, y0, y1, openings, thick, { base = 0.9 } = {}) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const back = (p) => [p[0] + dz * thick, p[1] - dx * thick];
  const front = openings.map((o) => ({ ...o, fill: null, depth: thick }));
  const rear = openings.map((o) => ({ ...o, at: length - o.at, fill: null, depth: 0.002 }));
  wall(b, layer, from, to, y0, y1, front);
  wall(b, layer, back(to), back(from), y0, y1, rear);
  if (base) {
    stripes(b, 'redStone', from, to, [y0], base, front);
    stripes(b, 'redStone', back(to), back(from), [y0], base, rear);
  }
  const [bf, bt] = [back(from), back(to)];
  b.quad(layer, [from[0], y1, from[1]], [to[0], y1, to[1]], [bt[0], y1, bt[1]], [bf[0], y1, bf[1]], [0, 1, 0]);
  b.quad(layer, [from[0], y0, from[1]], [bf[0], y0, bf[1]], [bf[0], y1, bf[1]], [from[0], y1, from[1]], [-dx, 0, -dz]);
  b.quad(layer, [to[0], y0, to[1]], [bt[0], y0, bt[1]], [bt[0], y1, bt[1]], [to[0], y1, to[1]], [dx, 0, dz]);
  return { length, dx, dz, back };
}

// Iron bars along a straight, level line in the grid (a gate leaf, a grille),
// with rails; every other bar ends in a taller spear
function grille(b, a, c, y0, y1, { gap = 0.13 } = {}) {
  const length = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const n = Math.max(1, Math.round(length / gap)), t = 0.018;
  for (let i = 0; i <= n; i++) {
    const x = a[0] + ((c[0] - a[0]) * i) / n, z = a[1] + ((c[1] - a[1]) * i) / n;
    b.box('black', x - t, x + t, y0, y1 + (i % 2 ? 0.08 : 0.16), z - t, z + t);
  }
  const x0 = Math.min(a[0], c[0]) - t, x1 = Math.max(a[0], c[0]) + t, z0 = Math.min(a[1], c[1]) - t, z1 = Math.max(a[1], c[1]) + t;
  for (const y of [y0 + 0.15, (y0 + y1) / 2, y1 - 0.06]) b.box('black', x0, x1, y - 0.03, y + 0.03, z0, z1);
}

// A fan of iron bars filling a round arch's head, in the plane of a wall
// running along `d` (unit [x, z]) through `center` ([x, z] at the springing)
function fan(b, center, d, r, spring) {
  const n = [-d[1], d[0]], t = 0.02;
  const at = (s, y) => [center[0] + d[0] * s, y, center[1] + d[1] * s];
  const bar = (s0, y0, s1, y1) => {
    const len = Math.hypot(s1 - s0, y1 - y0) || 1, ps = (-(y1 - y0) / len) * t, py = ((s1 - s0) / len) * t;
    for (const side of [1, -1]) b.quad('black', at(s0 - ps, y0 - py), at(s1 - ps, y1 - py), at(s1 + ps, y1 + py), at(s0 + ps, y0 + py), [n[0] * side, 0, n[1] * side]);
  };
  for (let k = 1; k < 10; k++) { const a = (k / 10) * Math.PI; bar(0, spring, Math.cos(a) * r, spring + Math.sin(a) * r); }
  for (let k = 0; k < 8; k++) {
    const a0 = (k / 8) * Math.PI, a1 = ((k + 1) / 8) * Math.PI, q = r * 0.45;
    bar(Math.cos(a0) * q, spring + Math.sin(a0) * q, Math.cos(a1) * q, spring + Math.sin(a1) * q);
  }
  bar(-r, spring, r, spring);
}

// Gates across one arch, closed: bars up to the springing, a fan above
function closedGate(b, from, d, o, inset) {
  const s0 = o.at - o.w / 2 + 0.05, s1 = o.at + o.w / 2 - 0.05, spring = o.y + o.h - o.w / 2;
  const n = [-d[1], d[0]];
  const p = (s) => [from[0] + d[0] * s - n[0] * inset, from[1] + d[1] * s - n[1] * inset];
  grille(b, p(s0), p(s1), o.y, spring - 0.2);
  fan(b, p(o.at), d, o.w / 2 - 0.05, spring);
}

// A rafter row under a hip roof's overhang, all round a grid rectangle
function raftersAround(b, x0, x1, z0, z1, y, overhang, { sides = 'nsew' } = {}) {
  const yEnd = y - 0.02;
  const along = (a, c, p, d, n) => {
    const length = Math.abs(c - a), count = Math.floor((length - 0.6) / EAVE.spacing);
    for (let k = 0; k <= count; k++) {
      const s = Math.min(a, c) + 0.3 + ((length - 0.6) * k) / Math.max(1, count);
      rafter(b, p(s), d, n, y, yEnd, overhang - 0.05);
    }
  };
  if (sides.includes('n')) along(z0, z1, (s) => [x1, s], [0, 1], [1, 0]);
  if (sides.includes('s')) along(z0, z1, (s) => [x0, s], [0, 1], [-1, 0]);
  if (sides.includes('e')) along(x0, x1, (s) => [s, z1], [1, 0], [0, 1]);
  if (sides.includes('w')) along(x0, x1, (s) => [s, z0], [1, 0], [0, -1]);
}

// A lantern hanging on a rod from a ceiling at height `ceiling`
function lantern(b, x, z, ceiling, bottom) {
  b.box('black', x - 0.015, x + 0.015, bottom + 0.75, ceiling, z - 0.015, z + 0.015);
  b.cylinder('black', x, z, 0.05, bottom + 0.68, bottom + 0.75, { sides: 6, r1: 0.16 });
  b.cylinder('lanternGlass', x, z, 0.17, bottom + 0.12, bottom + 0.68, { sides: 6, r1: 0.2 });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; b.box('black', x + Math.cos(a) * 0.19 - 0.012, x + Math.cos(a) * 0.19 + 0.012, bottom + 0.12, bottom + 0.68, z - Math.sin(a) * 0.19 - 0.012, z - Math.sin(a) * 0.19 + 0.012); } // the frame's uprights
  b.cylinder('black', x, z, 0.06, bottom, bottom + 0.12, { sides: 6, r1: 0.17 });
}

// ----- The main courtyard -----
export const SCA_FOUNTAIN = { x: 234.2, z: -230.4 }; // middle of USC's fountain outline
// The entrance pavilion: USC's four pier outlines and the aerial photo's tile roof place it on the courtyard's
// axis (the fountain's, the star's), its front a little proud of the street screens; survey: 7.4-8.2 m with its roof
const PAVILION = { x0: 248.6, x1: 253.0, z0: -237.45, z1: -223.45, top: 6.0 };
const TOWER = { x0: 218.6, x1: 224.4, z0: -245.6, z1: -239.8, from: 18, shaft: 24.6, top: 27.7 };
const YARD = { x0: 225.2, x1: 248.6, z0: -239.6, z1: -221.3 }; // open courtyard, between the arcades
// The wing over the passage on the courtyard's south side (USC: the gap between the blocks; LiDAR: its roof)
const LINK = { x0: 211.5, x1: 224.8, z0: -234.8, z1: -226.0, ceiling: 5.0, eave: 15.6, rise: 3.4 };
// The arcades: front (column line) and back (the block's wall); piers from USC's column outlines, the middle run evenly spaced
const ARCADES = [{ front: -239.6, back: -242.6 }, { front: -221.3, back: -218.3 }];
const ARCADE = { x0: 225.1, x1: 252.4, top: 5.0, slab: 5.35, rail: 6.25, thick: 0.45 };
const ARCADE_PIERS = [[225.1, 225.6], [227.75, 228.25], [230.25, 230.75], [232.75, 233.25], [235.25, 235.75], [237.75, 238.25], [240.25, 240.75], [242.8, 243.7], [245.8, 246.7], [249.05, 249.55], [251.9, 252.4]];
// The entrance plaza and the star: the star from the bearings of Look Around stops 87 (289) and 277 (209), on
// the courtyard's axis; from stop 277 the bands make a grid of 3.2 x 3.4 m with the star in the middle of a
// square, a circular band runs about 5.5 m round it, and the paving reaches the kerb
const PLAZA = { x0: 253.1, x1: 264.3, z0: -238.5, z1: -221.5, r: 5.5, stepX: 3.2, stepZ: 3.4 };
const STAR = { x: 260.1, z: -230.45, half: 0.46 };

function buildArcade(b, { front, back }, solids, roofs) {
  const A = ARCADE, sign = Math.sign(front - back); // +1: the courtyard lies toward +z
  const from = sign > 0 ? [A.x0, front] : [A.x1, front], to = sign > 0 ? [A.x1, front] : [A.x0, front];
  const openings = [];
  for (let i = 0; i + 1 < ARCADE_PIERS.length; i++) {
    const l = ARCADE_PIERS[i][1], r = ARCADE_PIERS[i + 1][0];
    openings.push({ at: sign > 0 ? (l + r) / 2 - A.x0 : A.x1 - (l + r) / 2, y: 0, w: r - l, h: 4.0, arch: 'round', reveal: 'stuccoStone', frame: 0.12, frameLayer: 'stuccoStone' });
  }
  throughWall(b, 'stuccoStone', from, to, 0, A.top, openings, A.thick);
  const z0 = Math.min(back, front + sign * 0.15), z1 = Math.max(back, front + sign * 0.15);
  b.box('stuccoStone', A.x0, A.x1, A.top, A.slab, z0, z1, { bottom: true }); // the ceiling and the terrace above
  b.flat('paving', rectangle(A.x0, A.x1, Math.min(back, front), Math.max(back, front)), 0.03);
  // Balustrade along the front and across the street end
  const zc = front - sign * 0.2;
  const rail = (x0, x1, za, zb) => {
    b.box('stuccoStone', x0, x1, A.slab, A.slab + 0.1, za - 0.12, zb + 0.12);
    b.box('stuccoStone', x0, x1, A.rail - 0.14, A.rail, za - 0.13, zb + 0.13);
  };
  rail(A.x0, A.x1, zc, zc);
  for (let x = A.x0 + 0.2; x < A.x1 - 0.1; x += 0.32) b.box('stuccoStone', x - 0.06, x + 0.06, A.slab + 0.1, A.rail - 0.14, zc - 0.06, zc + 0.06);
  const xe = A.x1 - 0.2, za = Math.min(back, zc), zb = Math.max(back, zc);
  b.box('stuccoStone', xe - 0.12, xe + 0.12, A.slab, A.slab + 0.1, za, zb);
  b.box('stuccoStone', xe - 0.13, xe + 0.13, A.rail - 0.14, A.rail, za, zb);
  for (let z = za + 0.3; z < zb - 0.1; z += 0.32) b.box('stuccoStone', xe - 0.06, xe + 0.06, A.slab + 0.1, A.rail - 0.14, z - 0.06, z + 0.06);
  for (const [p0, p1] of ARCADE_PIERS) solids.push(boxSolid(b, p0, p1, front, front - sign * A.thick, -Infinity, A.top));
  solids.push(boxSolid(b, A.x0, A.x1, z0, z1, A.top, A.rail));
  roofs.push({ height: A.top, ring: rectangle(A.x0, A.x1, z0, z1).map(([x, z]) => b.toScene(x, z)) });
}

function buildLink(b, solids, roofs) {
  const L = LINK, width = L.z1 - L.z0, thick = 0.6;
  const arches = [{ at: 1.1, w: 1.7, h: 3.6 }, { at: 4.4, w: 2.6, h: 4.3 }, { at: 7.7, w: 1.7, h: 3.6 }]
    .map((o) => ({ ...o, y: 0, arch: 'round', reveal: 'stuccoStone', frame: 0.14, frameLayer: 'stuccoStone' }));
  const zones = [[L.ceiling, L.ceiling + 0.3, 'stuccoStone'], [L.ceiling + 0.3, L.eave - 0.7, 'stucco'], [L.eave - 0.7, L.eave, 'redStone']];
  const windows = [];
  for (let y = L.ceiling + 1.0; y + 1.6 < L.eave - 0.9; y += FLOOR) for (const at of [1.1, 4.4, 7.7]) windows.push({ at, y, w: 1.1, h: 1.6, depth: 0.25, reveal: 'stucco', frame: 0.14, frameLayer: 'stuccoStone', bars: { across: 2, up: 2 }, barLayer: 'darkFrame' });
  // North face (into the courtyard) and south face (onto the lane): an open arcade below, plaster and windows above
  for (const [from, to] of [[[L.x1, L.z1], [L.x1, L.z0]], [[L.x0, L.z0], [L.x0, L.z1]]]) {
    throughWall(b, 'stuccoStone', from, to, 0, L.ceiling, arches, thick);
    banded(b, zones, from, to, windows);
  }
  // Inside: two rows of piers carrying arches, a flat ceiling, lanterns down the middle, diamond paving
  const piers = [212.3, 214.8, 218.1, 221.4, 224.2].map((x, i, all) => (i === 0 ? [L.x0, x] : i === all.length - 1 ? [x, L.x1] : [x - 0.4, x + 0.4]));
  const bays = [];
  for (let i = 0; i + 1 < piers.length; i++) bays.push([piers[i][1], piers[i + 1][0]]);
  for (const [z, sign] of [[-231.8, 1], [-229.0, -1]]) {
    const from = sign > 0 ? [L.x0, z] : [L.x1, z], to = sign > 0 ? [L.x1, z] : [L.x0, z];
    const openings = bays.map(([l, r]) => ({ at: sign > 0 ? (l + r) / 2 - L.x0 : L.x1 - (l + r) / 2, y: 0, w: r - l, h: 4.3, arch: 'round', reveal: 'stuccoStone' }));
    throughWall(b, 'stuccoStone', from, to, 0, L.ceiling, openings, 0.8);
    for (const [p0, p1] of piers) solids.push(boxSolid(b, p0, p1, z, z - sign * 0.8, -Infinity, L.ceiling));
  }
  b.quad('stuccoStone', [L.x0, L.ceiling, L.z0], [L.x1, L.ceiling, L.z0], [L.x1, L.ceiling, L.z1], [L.x0, L.ceiling, L.z1], [0, -1, 0]);
  b.flat('paleGranite', rectangle(L.x0, L.x1, L.z0, L.z1), 0.03);
  const mid = (L.z0 + L.z1) / 2;
  for (const [l, r] of bays) {
    const x = (l + r) / 2;
    b.flat('slatePaving', [[x - 0.8, mid], [x, mid - 0.8], [x + 0.8, mid], [x, mid + 0.8]], 0.035);
    lantern(b, x, mid, L.ceiling, 3.2);
  }
  // Face piers (the arches' sides) block walking; the wing above blocks flying
  for (const x of [L.x1 - thick, L.x0]) {
    let s = 0;
    for (const o of [...arches, { at: width + 1, w: 0 }]) {
      const s1 = Math.min(width, o.at - o.w / 2);
      if (s1 - s > 0.05) solids.push(boxSolid(b, x, x + thick, x === L.x0 ? L.z0 + s : L.z1 - s1, x === L.x0 ? L.z0 + s1 : L.z1 - s, -Infinity, L.ceiling));
      s = o.at + o.w / 2;
    }
  }
  solids.push(boxSolid(b, L.x0, L.x1, L.z0, L.z1, L.ceiling, L.eave + L.rise));
  roofs.push({ height: L.ceiling, ring: rectangle(L.x0, L.x1, L.z0, L.z1).map(([x, z]) => b.toScene(x, z)) });
  // The roof: hipped, with the same deep eaves on its two open sides
  b.hipRoof(L.x0, L.x1, L.z0, L.z1, L.eave, L.rise, { overhang: EAVE.depth, soffit: 'timberBrown', fascia: 0.18 });
  raftersAround(b, L.x0, L.x1, L.z0, L.z1, L.eave, EAVE.depth, { sides: 'ns' });
}

// 34th Street front either side of the pavilion: arched screens with closed iron gates
function buildScreens(b, solids) {
  const x = ARCADE.x1, thick = 0.45, o = (at, w) => ({ at, y: 0, w, h: 3.9, arch: 'round', reveal: 'stuccoStone', frame: 0.12, frameLayer: 'stuccoStone' });
  for (const [z0, z1, openings] of [[PAVILION.z0, ARCADES[0].back, [o(1.1, 1.7), o(3.85, 2.0)]], [ARCADES[1].back, PAVILION.z1, [o(1.3, 2.1), o(4.07, 1.75)]]]) {
    const from = [x, z0], to = [x, z1]; // runs toward -z: the street (+x) on its right
    throughWall(b, 'stuccoStone', from, to, 0, ARCADE.slab, openings, thick);
    b.box('stuccoStone', x - thick - 0.1, x + 0.12, ARCADE.slab, ARCADE.slab + 0.25, Math.min(z0, z1), Math.max(z0, z1));
    for (const opening of openings) closedGate(b, from, [0, Math.sign(z1 - z0)], opening, thick / 2);
    solids.push(boxSolid(b, x - thick, x, z0, z1, -Infinity, ARCADE.slab + 0.25));
  }
}

function buildPavilion(b, solids, roofs) {
  const p = PAVILION, width = p.z1 - p.z0, thick = 0.6;
  const arches = row(3, 0.7, width - 0.7, { y: 0, w: 3.2, h: 4.6, arch: 'round', reveal: 'stuccoStone', frame: 0.16, frameLayer: 'stuccoStone' });
  throughWall(b, 'stuccoStone', [p.x1, p.z1], [p.x1, p.z0], 0, p.top, arches, thick); // north face, on the plaza
  throughWall(b, 'stuccoStone', [p.x0, p.z0], [p.x0, p.z1], 0, p.top, arches, thick); // south face, on the courtyard
  throughWall(b, 'stuccoStone', [p.x0, p.z1], [p.x1, p.z1], 0, p.top, [], thick);
  throughWall(b, 'stuccoStone', [p.x1, p.z0], [p.x0, p.z0], 0, p.top, [], thick);
  // Closed eaves inside (the soffit's underside is the ceiling), rafter tails under the overhang
  b.hipRoof(p.x0, p.x1, p.z0, p.z1, p.top, 1.7, { overhang: 0.5, soffit: 'timberBrown', fascia: 0.25 });
  raftersAround(b, p.x0, p.x1, p.z0, p.z1, p.top, 0.5);
  // Gates stand open, folded back against each north arch's sides
  for (const o of arches) {
    for (const edge of [-1, 1]) {
      const z = p.z1 - (o.at + edge * (o.w / 2 - 0.08));
      grille(b, [p.x1 - thick - 0.05, z], [p.x1 - thick - 1.6, z], 0, 3.2);
    }
    lantern(b, (p.x0 + p.x1) / 2, p.z1 - o.at, p.top, 3.6);
  }
  // Walking: the piers of both arched faces and the two side walls
  let s = 0;
  for (const o of [...arches, { at: width + 1, w: 0 }]) {
    const s1 = Math.min(width, o.at - o.w / 2);
    if (s1 - s > 0.05) {
      solids.push(boxSolid(b, p.x1 - thick, p.x1, p.z1 - s1, p.z1 - s, -Infinity, p.top + 2));
      solids.push(boxSolid(b, p.x0, p.x0 + thick, p.z0 + s, p.z0 + s1, -Infinity, p.top + 2));
    }
    s = o.at + o.w / 2;
  }
  solids.push(boxSolid(b, p.x0, p.x1, p.z1 - thick, p.z1, -Infinity, p.top + 2), boxSolid(b, p.x0, p.x1, p.z0, p.z0 + thick, -Infinity, p.top + 2));
  roofs.push({ height: p.top, ring: rectangle(p.x0, p.x1, p.z0, p.z1).map(([x, z]) => b.toScene(x, z)) });
}

// The plaza in front of the pavilion: pale grey slabs, darker bands in a grid
// and a circle, and the star set into it
function buildPlaza(b) {
  const P = PLAZA, inside = (x, z) => x > P.x0 && x < P.x1 && z > P.z0 && z < P.z1;
  b.flat('plazaPale', rectangle(P.x0, P.x1, P.z0, P.z1), 0.032);
  for (let k = -4; k <= 4; k++) {
    const x = STAR.x + (k + 0.5) * P.stepX, z = STAR.z + (k + 0.5) * P.stepZ;
    if (x - 0.15 > P.x0 && x + 0.15 < P.x1) b.flat('plazaBand', rectangle(x - 0.15, x + 0.15, P.z0, P.z1), 0.036);
    if (z - 0.15 > P.z0 && z + 0.15 < P.z1) b.flat('plazaBand', rectangle(P.x0, P.x1, z - 0.15, z + 0.15), 0.036);
  }
  const inner = circle(STAR.x, STAR.z, P.r - 0.18, 48), outer = circle(STAR.x, STAR.z, P.r + 0.18, 48);
  for (let i = 0; i < 48; i++) {
    const j = (i + 1) % 48;
    const q = [inner[i], outer[i], outer[j], inner[j]];
    if (q.every(([x, z]) => inside(x, z))) b.flat('plazaBand', q, 0.04);
  }
  // The star: coral-pink terrazzo with a brass edge on a charcoal square, a brass emblem below it
  const S = STAR;
  b.flat('brass', rectangle(S.x - S.half - 0.015, S.x + S.half + 0.015, S.z - S.half - 0.015, S.z + S.half + 0.015), 0.042);
  b.flat('charcoal', rectangle(S.x - S.half, S.x + S.half, S.z - S.half, S.z + S.half), 0.044);
  const star = (r) => Array.from({ length: 10 }, (_, k) => {
    const a = Math.PI + (k * Math.PI) / 5, radius = k % 2 ? r * 0.4 : r; // first point toward the pavilion
    return [S.x - 0.06 + Math.cos(a) * radius, S.z + Math.sin(a) * radius];
  });
  b.flat('brass', star(0.33), 0.046);
  b.flat('starPink', star(0.3), 0.05);
  b.flat('brass', circle(S.x + 0.33, S.z, 0.075, 16), 0.05);
  for (const dz of [-0.07, 0.07]) b.flat('brass', rectangle(S.x - 0.075, S.x - 0.045, S.z + dz - 0.05, S.z + dz + 0.05), 0.054); // the lettering, as two short brass lines
}

function buildCourtyard({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const solids = [], roofs = [];
  const { x: cx, z: cz } = SCA_FOUNTAIN;
  // Paving: pale stone with two red rings around the fountain (rings do not overlap, so nothing flickers)
  const ring = (layer, r0, r1) => {
    const inner = circle(cx, cz, r0, 32), outer = circle(cx, cz, r1, 32);
    for (let i = 0; i < 32; i++) {
      const j = (i + 1) % 32;
      b.quad(layer, [inner[i][0], 0.03, inner[i][1]], [outer[i][0], 0.03, outer[i][1]], [outer[j][0], 0.03, outer[j][1]], [inner[j][0], 0.03, inner[j][1]], [0, 1, 0]);
    }
  };
  ring('paving', 4.3, 6.2); ring('redStone', 6.2, 6.7); ring('paving', 6.7, 8.2); ring('redStone', 8.2, 8.6); ring('paving', 8.6, 9.0); // inside the arcades
  // The ring of flowers around the basin, behind a low kerb: red and gold by turns
  const petals = circle(cx, cz, 4.1, 24), stems = circle(cx, cz, 2.9, 24);
  for (let i = 0; i < 24; i++) {
    const j = (i + 1) % 24;
    b.quad(i % 3 === 0 ? 'gold' : 'cardinal', [stems[i][0], 0.34, stems[i][1]], [petals[i][0], 0.22, petals[i][1]], [petals[j][0], 0.22, petals[j][1]], [stems[j][0], 0.34, stems[j][1]], [0, 1, 0]);
  }
  b.loft('redStone', circle(cx, cz, 4.3, 24).map(([x, z]) => [x, 0, z]), circle(cx, cz, 4.1, 24).map(([x, z]) => [x, 0.28, z]));

  buildPavilion(b, solids, roofs);
  for (const arcade of ARCADES) buildArcade(b, arcade, solids, roofs);
  buildScreens(b, solids);
  buildLink(b, solids, roofs);
  buildPlaza(b);

  // The tower at the south-west corner: plaster shaft above the roofs, an open arched top, tile cap on rafters
  const t = TOWER, side = t.x1 - t.x0;
  const faces = [[[t.x0, t.z1], [t.x1, t.z1]], [[t.x1, t.z1], [t.x1, t.z0]], [[t.x1, t.z0], [t.x0, t.z0]], [[t.x0, t.z0], [t.x0, t.z1]]];
  for (const [from, to] of faces) {
    banded(b, [[t.from, t.shaft - 0.4, 'stucco'], [t.shaft - 0.4, t.shaft, 'stuccoStone']], from, to, row(3, 0.6, side - 0.6, { y: t.shaft - 3.4, w: 1.0, h: 2.4, arch: 'round', depth: 0.6, fill: 'shadow', reveal: 'stuccoStone' }));
  }
  b.hipRoof(t.x0, t.x1, t.z0, t.z1, t.shaft, t.top - t.shaft - 0.25, { overhang: 0.7, soffit: 'timberBrown' });
  raftersAround(b, t.x0, t.x1, t.z0, t.z1, t.shaft, 0.7);
  return { height: t.top, collision: solids, roofs };
}

// The three gateways that close the lanes between the buildings (Look Around
// stops 85, 30 and 154): a tall round arch in a stone surround with a stone
// transom at its springing and an iron fan above it, a narrow side gate either
// side, stone panels in the spandrels, a stone frieze lettered on the outer
// face, and a cornice. The main gates stand open, swung back inside; the side
// gates are shut. Each runs with the outside on its right.
const GATEWAYS = [
  { name: 'east', from: [204.9, -192.3], to: [211.9, -192.3] }, // the lane between SCE and the main building, at its east end
  { name: 'west', from: [211.1, -269.2], to: [204.8, -269.2] }, // the same lane, at its west end
  { name: 'south', from: [185.5, -233.4], to: [185.5, -227.3] }, // between SCX and SCE, onto the street to the south
];
const GATE = { w: 3.4, h: 5.9, transom: 4.2, // the transom sits at the arch's springing (h - w / 2)
  side: 2.4, sideW: 0.7, sideH: 3.7, top: 7.5, cornice: 7.85, thick: 0.6 };

// A box against a straight grid wall: s along it from `from`, t back into it (negative: standing proud)
function boxAlong(b, layer, from, d, s0, s1, t0, t1, y0, y1, options) {
  const n = [-d[1], d[0]];
  const p = (s, t) => [from[0] + d[0] * s - n[0] * t, from[1] + d[1] * s - n[1] * t];
  const a = p(s0, t0), c = p(s1, t1);
  b.box(layer, Math.min(a[0], c[0]), Math.max(a[0], c[0]), y0, y1, Math.min(a[1], c[1]), Math.max(a[1], c[1]), options);
}

function buildGateways({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const solids = [];
  for (const { from, to } of GATEWAYS) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]), mid = length / 2;
    const arch = { at: mid, y: 0, w: GATE.w, h: GATE.h, arch: 'round', reveal: 'stuccoStone', frame: 0.3, frameLayer: 'stuccoStone', fill: null };
    const sides = [-1, 1].map((k) => ({ at: mid + k * GATE.side, y: 0, w: GATE.sideW, h: GATE.sideH, reveal: 'stuccoStone', fill: null }));
    const { dx, dz, back } = throughWall(b, 'stucco', from, to, 0, GATE.top, [arch, ...sides], GATE.thick);
    const d = [dx, dz];
    stripes(b, 'stuccoStone', from, to, [GATE.top - 0.95], 0.95, []);
    stripes(b, 'stuccoStone', back(to), back(from), [GATE.top - 0.95], 0.95, []);
    boxAlong(b, 'stuccoStone', from, d, -0.15, length + 0.15, -0.15, GATE.thick + 0.15, GATE.top, GATE.cornice, { bottom: true });
    b.sign('USC SCHOOL OF CINEMATIC ARTS', [from[0] + dx * 0.35, from[1] + dz * 0.35], [to[0] - dx * 0.35, to[1] - dz * 0.35], GATE.top - 0.8, GATE.top - 0.22, LETTERING);
    // A stone band across the whole gateway at the springing, the transom across the arch, the fan over it,
    // and the carved panels either side of the arch's head
    stripes(b, 'stuccoStone', from, to, [GATE.transom], 0.25, [arch, ...sides].map((o) => ({ ...o, frame: o.frame ?? 0 })));
    stripes(b, 'stuccoStone', back(to), back(from), [GATE.transom], 0.25, [arch, ...sides].map((o) => ({ ...o, at: length - o.at, frame: o.frame ?? 0 })));
    boxAlong(b, 'stuccoStone', from, d, mid - GATE.w / 2, mid + GATE.w / 2, -0.04, GATE.thick + 0.04, GATE.transom, GATE.transom + 0.25, { bottom: true });
    fan(b, [from[0] + dx * mid + dz * (GATE.thick / 2), from[1] + dz * mid - dx * (GATE.thick / 2)], d, GATE.w / 2 - 0.08, GATE.h - GATE.w / 2); // from the arch's springing (the transom hides its foot)
    for (const k of [-1, 1]) boxAlong(b, 'stuccoStone', from, d, mid + k * 2.35 - 0.45, mid + k * 2.35 + 0.45, -0.07, 0, 4.9, 5.9);
    // Main gates open, swung back inside; side gates shut, in the middle of the wall
    const n = [-dz, dx];
    for (const edge of [-1, 1]) {
      const s = mid + edge * (GATE.w / 2 - 0.05);
      const p = (t) => [from[0] + dx * s - n[0] * t, from[1] + dz * s - n[1] * t];
      grille(b, p(GATE.thick + 0.05), p(GATE.thick + 1.65), 0, GATE.transom - 0.3);
    }
    for (const o of sides) {
      const p = (s) => [from[0] + dx * s - n[0] * (GATE.thick / 2), from[1] + dz * s - n[1] * (GATE.thick / 2)];
      grille(b, p(o.at - o.w / 2 + 0.04), p(o.at + o.w / 2 - 0.04), 0, o.h - 0.25);
    }
    solids.push(...wallSolids(b, from, to, 0, GATE.cornice, [arch], GATE.thick)); // the side gates are shut: solid
  }
  return { height: GATE.cornice, collision: solids };
}

export const CINEMA_BUILDINGS = Object.fromEntries(Object.keys(EAVES).map((id) => [id, buildCinema]));
export const CINEMA_SITES = [
  { id: 'landmark/sca-courtyard', name: 'School of Cinematic Arts courtyard', build: buildCourtyard },
  { id: 'landmark/sca-gateways', name: 'School of Cinematic Arts gateways', build: buildGateways },
];
export { YARD as SCA_COURTYARD };
