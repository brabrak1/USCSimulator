// School of Cinematic Arts, Building I (USC code SCI, 3470 McClintock Avenue),
// the Interactive Media Building: a three-storey middle wing between a crossing
// tower with a triple-arched porch on each side and a taller south block, a
// two-storey north wing, and a tiled corner tower over an open porch. Replaces
// cinema.js's shared builder for this building only; walls, rafters, lanterns and
// medallions follow cinema-scx.js so the complex still matches.
// Measured: the outline, piers and door places (USC's footprint and entrance
// points), the roof planes (LiDAR). Read from five street photographs, good to
// about 0.3 m: bands, windows, arches, moldings. The full list is in LANDMARKS.md.
// Guesses:
//   * the corner tower's height (17.8 m at its walls) and its upper windows; the
//     roof of the low shoulder beside it;
//   * the ground floor of the south block's east wall; which arcade bays are open at
//     the south end; the west window at x 249.3; the north porch's door;
//   * the yard: open to the sky, paved, empty, its front at x 185.5;
//   * the eaves' overhang (1.3 m), rafter sizes, the depth of every recess, plain
//     gravel in the roof wells, and all colors (by eye).
// Simplified: the ground is level, so the west and north porches lose the four steps,
// cheek walls and ramp in front of them; carving is plain raised plates. Left out:
// the yard wall's curved lift over one arch, the Muybridge statue and its planter,
// fences, hedges, benches, lamps, palms. All doors and gates are shut.
import { Builder, rectangle, circle } from './kit.js';
import { wall, openingOutline } from './kit-walls.js';
import { boxSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const PLASTER = 'stucco', STONE = 'stuccoStone', RED = 'redStone', TIMBER = 'timberBrown';
const GLASS = 'glassLight', METAL = 'darkFrame', IRON = 'black', DOOR = 'cream';
const LETTERING = '#6B5B47', NUMBER = '#0E0C0B'; // carved letters, as on the lane gateways; the house number

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const TOWER = { x0: 227.27, x1: 240.1, z0: -359.3, z1: -333.8 };
const MIDDLE = { x0: 206.05, x1: TOWER.x0, z0: -357.41, z1: -337.4 };
const SOUTH = { x0: 190.83, x1: MIDDLE.x0, z0: -359.03, z1: -334.1 };
const NORTH = { x0: TOWER.x1, x1: 253.65, z0: -358.05, z1: -335.2 };
const FRONT = { x0: NORTH.x1, x1: 256.6, z0: -355.02, z1: -338.26 }; // the north wing's middle steps out
const SHOULDER = { x0: 188.69, x1: SOUTH.x0, z0: -342.85, z1: -339.41 };
const CORNER = { x0: 187.35, x1: 194.0, z0: SHOULDER.z1, z1: -332.75 };
const YARD = { x0: 185.5, x1: SOUTH.x0, z0: -356.0, z1: SHOULDER.z0, thick: 0.4, top: 5.4 };
const COURT = { x0: YARD.x0 + YARD.thick, x1: YARD.x1, z0: YARD.z0 + YARD.thick, z1: YARD.z1 - YARD.thick };

// The covered places: outer face, inside of the front wall, back wall, inside of the two ends, ceiling
const WEST_PORCH = { front: TOWER.z0, inner: -358.45, back: -355.75, x0: 227.72, x1: 239.66, ceiling: 5.4 };
const EAST_PORCH = { front: TOWER.z1, inner: -334.72, back: -337.46, x0: 227.72, x1: 239.7, ceiling: 8.9 };
const ARCADE = { front: -334.04, inner: -334.65, back: MIDDLE.z1, x0: MIDDLE.x0, x1: MIDDLE.x1, ceiling: 5.0 };
const CORNER_PORCH = { x0: 188.05, x1: 193.37, z0: -338.8, z1: -333.46, ceiling: 5.0 };
const NORTH_PORCH = { back: FRONT.x1, inner: 257.9, front: 258.46, z0: -350.05, z1: -343.28, in0: -349.64, in1: -343.69, ceiling: 5.2 };
const LOGGIA = { x0: 229.0, x1: 238.6, inner: -334.15, back: -335.3, floor: 11.0, ceiling: 14.2 };

// Piers of the arcade (USC's footprint); the last stands against the tower
const ARCADE_PIERS = [[206.05, 206.43], [208.87, 209.48], [211.88, 212.49], [214.92, 215.53], [217.97, 218.57], [221.01, 221.61], [224.05, 224.64], [227.1, TOWER.x0]];

const FOOTPRINT = [
  [FRONT.x1, FRONT.z0], [FRONT.x1, NORTH_PORCH.z0], [NORTH_PORCH.front, NORTH_PORCH.z0], [NORTH_PORCH.front, NORTH_PORCH.z1], [FRONT.x1, NORTH_PORCH.z1],
  [FRONT.x1, FRONT.z1], [NORTH.x1, FRONT.z1], [NORTH.x1, NORTH.z1], [TOWER.x1, NORTH.z1], [TOWER.x1, TOWER.z1],
  [TOWER.x0, TOWER.z1], [TOWER.x0, ARCADE.front], [SOUTH.x1, ARCADE.front], [SOUTH.x1, SOUTH.z1], [CORNER.x1, SOUTH.z1], [CORNER.x1, CORNER.z1],
  [CORNER.x0, CORNER.z1], [CORNER.x0, CORNER.z0], [SHOULDER.x0, CORNER.z0], [SHOULDER.x0, YARD.z1], [YARD.x0, YARD.z1], [YARD.x0, YARD.z0], [SOUTH.x0, YARD.z0],
  [SOUTH.x0, SOUTH.z0], [SOUTH.x1, SOUTH.z0], [SOUTH.x1, MIDDLE.z0], [TOWER.x0, MIDDLE.z0], [TOWER.x0, TOWER.z0],
  [TOWER.x1, TOWER.z0], [TOWER.x1, NORTH.z0], [NORTH.x1, NORTH.z0], [NORTH.x1, FRONT.z0],
];

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under a door
// Roofs: height of the tiles at the wall line, slope, reach of the eaves
const TOWER_ROOF = { wall: 17.1, slope: 0.5, reach: 1.3 };
const MIDDLE_ROOF = { wall: 15.4, slope: 0.48, reach: 1.3, crest: 17.9, well: 15.3 };
const SOUTH_ROOF = { wall: 16.15, slope: 0.5, reach: 1.3, inset: 4.9 };
const NORTH_ROOF = { wall: 10.0, slope: 0.4, reach: 1.3 };
const CORNER_ROOF = { wall: 17.8, slope: 0.5, reach: 1.0 };
const PORCH_ROOF = { wall: 5.8, slope: 0.43, reach: 0.8 };
const SHOULDER_ROOF = { wall: 14.0, slope: 0.514, reach: 0.4 };
const THICK = 0.3; // from the tiles down to the soffit
const wallTop = (roof) => roof.wall - THICK + 0.05; // walls end just inside the roof's thickness
const RAFTER = { w: 0.14, h: 0.2, single: 0.85, pairs: 1.3, apart: 0.3 };

// Bands: [bottom, top, how far it stands out]
const BASE = [START, 0.95, 0.07];
const ASHLAR = [0.95, 3.1, 0.02], COURSE = [3.1, 3.2, 0.05];
const MIDDLE_ENTABLATURE = [[5.0, 5.15, 0.08], [5.15, 5.55, 0.03], [5.55, 5.75, 0.12]];
const SOUTH_LOWER = [5.2, 5.4, 0.06], SOUTH_SILL = [10.3, 10.5, 0.06];
const TOWER_TOP = [15.2, 15.5, 0.1];
const WEST_ENTABLATURE = [[6.2, 6.35, 0.1], [6.35, 6.98, 0.04], [6.98, 7.15, 0.16]];
const EAST_ENTABLATURE = [[9.65, 9.8, 0.1], [9.8, 10.5, 0.04], [10.5, 10.7, 0.16]];
const moulding = (roof) => [roof.wall - THICK - 0.85, roof.wall - THICK - 0.6, 0.08];

// ---------- faces ----------
// A wall's own measurements: `a` along it (the plan coordinate that changes), `o`
// out of it. dir: which way it runs with the outside on its right; skip: the side
// of a box standing on it that nobody sees.
const east = (z) => ({ at: (a, o = 0) => [a, z + o], out: [0, 0, 1], axis: [1, 0, 0], dir: 1, skip: 'back' });
const west = (z) => ({ at: (a, o = 0) => [a, z - o], out: [0, 0, -1], axis: [1, 0, 0], dir: -1, skip: 'front' });
const north = (x) => ({ at: (a, o = 0) => [x + o, a], out: [1, 0, 0], axis: [0, 0, 1], dir: -1, skip: 'left' });
const south = (x) => ({ at: (a, o = 0) => [x - o, a], out: [-1, 0, 0], axis: [0, 0, 1], dir: 1, skip: 'right' });

const point = (f, a, y, o = 0) => { const [x, z] = f.at(a, o); return [x, y, z]; };

function rect(b, layer, f, a0, a1, y0, y1, o = 0) {
  b.quad(layer, point(f, a0, y0, o), point(f, a1, y0, o), point(f, a1, y1, o), point(f, a0, y1, o), f.out);
}

// A box standing on a face, from `o0` to `o1` out of it. free: seen from behind too
function block(b, layer, f, a0, a1, y0, y1, o1, o0 = 0, free = false) {
  const [xa, za] = f.at(a0, o0), [xb, zb] = f.at(a1, o1);
  b.box(layer, Math.min(xa, xb), Math.max(xa, xb), y0, y1, Math.min(za, zb), Math.max(za, zb), { skip: free ? '' : f.skip, bottom: true });
}

// A straight strip on a wall between two points of it
function strip(b, layer, f, [a0, y0], [a1, y1], w, o) {
  const long = Math.hypot(a1 - a0, y1 - y0), da = (-(y1 - y0) / long) * (w / 2), dy = ((a1 - a0) / long) * (w / 2);
  b.quad(layer, point(f, a0 - da, y0 - dy, o), point(f, a1 - da, y1 - dy, o), point(f, a1 + da, y1 + dy, o), point(f, a0 + da, y0 + dy, o), f.out);
}

const ceiling = (b, x0, x1, z0, z1, y) => b.flat(PLASTER, rectangle(x0, x1, z0, z1), y, -1);
const floor = (b, x0, x1, z0, z1) => b.flat('paving', rectangle(x0, x1, z0, z1), 0.03);

// ---------- openings ----------
// { a: middle on the plan, y, w, h, arch, depth, fill, frame, sill, dress }.
// frame: width of the stone surround; sill: it runs along the bottom too;
// dress: what is drawn in the opening, once it is cut.

// The stone surround, with its outer and inner edges, standing from `from` to `out`
function surround(b, f, o, { from = 0, out = 0.06 } = {}) {
  const sill = o.sill ? o.frame : 0;
  const inner = openingOutline({ ...o, at: o.a });
  const outer = openingOutline({ ...o, at: o.a, y: o.y - sill, w: o.w + o.frame * 2, h: o.h + o.frame + sill });
  for (let i = 0; i < inner.length; i++) {
    if (i === 0 && !o.sill) continue; // open at the foot
    const j = (i + 1) % inner.length;
    b.quad(STONE, point(f, ...outer[i], out), point(f, ...outer[j], out), point(f, ...inner[j], out), point(f, ...inner[i], out), f.out);
    for (const [line, way] of [[outer, 1], [inner, -1]]) {
      const da = line[j][0] - line[i][0], dy = line[j][1] - line[i][1];
      b.quad(STONE, point(f, ...line[i], from), point(f, ...line[j], from), point(f, ...line[j], out), point(f, ...line[i], out), [f.axis[0] * dy * way, -da * way, f.axis[2] * dy * way]);
    }
  }
}

// A raised stone ring round the head of an arch, from its springing up. lo, hi:
// where it stops against the next arch's ring
function archRing(b, f, { a, y, w, h }, width, { lo = -Infinity, hi = Infinity, out = 0.06 } = {}) {
  const steps = 8, r = w / 2, spring = y + h - r; // the same steps as the opening it stands round
  const p = (i, outer, o) => {
    const t = (i / steps) * Math.PI, c = Math.cos(t);
    let R = r;
    if (outer) {
      R += width;
      if (c > 1e-6) R = Math.min(R, (hi - a) / c);
      if (c < -1e-6) R = Math.min(R, (lo - a) / c);
    }
    return point(f, a + c * R, spring + Math.sin(t) * R, o);
  };
  for (let i = 0; i < steps; i++) {
    const t = ((i + 0.5) / steps) * Math.PI, c = Math.cos(t), s = Math.sin(t);
    b.quad(STONE, p(i, false, out), p(i, true, out), p(i + 1, true, out), p(i + 1, false, out), f.out);
    b.quad(STONE, p(i, true, 0), p(i + 1, true, 0), p(i + 1, true, out), p(i, true, out), [f.axis[0] * c, s, f.axis[2] * c]);
    b.quad(STONE, p(i, false, 0), p(i + 1, false, 0), p(i + 1, false, out), p(i, false, out), [-f.axis[0] * c, -s, -f.axis[2] * c]);
  }
  for (const i of [0, steps]) b.quad(STONE, p(i, false, 0), p(i, true, 0), p(i, true, out), p(i, false, out), [0, -1, 0]);
}

// Dark metal bars over the glass. fan: rays in a round head instead of the grid
const panes = (across, up, { fan = false, door = false } = {}) => (b, f, o) => {
  const r = o.w / 2, spring = o.arch ? o.y + o.h - r : o.y + o.h, out = 0.03 - o.depth, t = 0.025;
  const half = (y) => (y > spring ? Math.sqrt(Math.max(0, r * r - (y - spring) ** 2)) * 0.97 : r);
  const head = (d) => (o.arch && !fan ? spring + Math.sqrt(r * r - d * d) * 0.97 : spring);
  for (const [l, k] of [[o.a - r, o.a - r + 0.07], [o.a + r - 0.07, o.a + r]]) rect(b, METAL, f, l, k, o.y, spring, out);
  rect(b, METAL, f, o.a - r, o.a + r, o.y, o.y + (door ? 0.28 : 0.07), out + 0.004);
  if (fan || !o.arch) rect(b, METAL, f, o.a - r, o.a + r, spring - 0.07, spring, out + 0.004);
  for (let i = 1; i < across; i++) {
    const d = -r + (o.w * i) / across, w = door && i * 2 === across ? 0.07 : t; // where the two leaves meet
    rect(b, METAL, f, o.a + d - w, o.a + d + w, o.y, head(d), out);
  }
  const top = fan ? spring : o.y + o.h;
  for (let i = 1; i < up; i++) {
    const y = o.y + ((top - o.y) * i) / up;
    rect(b, METAL, f, o.a - half(y), o.a + half(y), y - t, y + t, out + 0.004);
  }
  if (!fan) return;
  for (let k = 1; k < 8; k++) {
    const c = Math.cos((k / 8) * Math.PI), s = Math.sin((k / 8) * Math.PI);
    strip(b, METAL, f, [o.a + c * r * 0.3, spring + s * r * 0.3], [o.a + c * r * 0.97, spring + s * r * 0.97], 0.04, out);
  }
  for (let k = 0; k < 8; k++) {
    const at = (i) => [o.a + Math.cos((i / 8) * Math.PI) * r * 0.62, spring + Math.sin((i / 8) * Math.PI) * r * 0.62];
    strip(b, METAL, f, at(k), at(k + 1), 0.04, out + 0.004);
  }
};

// A flush door: thin dark joints round the leaf, and a handle
function leaf(b, f, o) {
  const l = o.a - o.w / 2, r = o.a + o.w / 2, top = o.y + o.h, t = 0.015, out = 0.01 - o.depth;
  rect(b, 'darkStone', f, l, l + t, 0, top - t, out);
  rect(b, 'darkStone', f, r - t, r, 0, top - t, out);
  rect(b, 'darkStone', f, l, r, top - t, top, out);
  rect(b, METAL, f, r - 0.14, r - 0.1, 0.95, 1.15, out + 0.01);
}

// A window's thin stone sill, then its bars
const silled = (dress) => (b, f, o) => {
  block(b, STONE, f, o.a - o.w / 2 - 0.08, o.a + o.w / 2 + 0.08, o.y - 0.12, o.y, 0.09);
  dress(b, f, o);
};

const plainWindow = (a, y, w, h, across = 3, up = 3) => ({ a, y, w, h, depth: 0.2, fill: GLASS, dress: silled(panes(across, up)) });
const framedWindow = (a, y, w, h, frame, arch, across = 3, up = 4) => ({ a, y, w, h, arch, depth: 0.2, fill: GLASS, frame, sill: true, dress: panes(across, up) });
const glassDoor = (a, w, h, frame = 0.15) => ({ a, y: 0, w, h, depth: 0.15, fill: GLASS, frame, dress: panes(w > 1.2 ? 4 : 2, 5, { door: true }) });
const archDoor = (a, h) => ({ a, y: 0, w: 2.0, h, arch: 'round', depth: 0.25, fill: GLASS, frame: 0.2, dress: panes(4, 6, { fan: true, door: true }) });
const plainDoor = (a, h) => ({ a, y: 0, w: 1.0, h, depth: 0.1, fill: DOOR, dress: leaf });
const blindArch = (a) => ({ a, y: 0.95, w: 1.4, h: 3.05, arch: 'round', depth: 0.12, fill: PLASTER, frame: 0.25 });
// An open arch between two edges, `h` high at its crown
const archway = (a0, a1, h, depth) => ({ a: (a0 + a1) / 2, y: 0, w: a1 - a0, h, arch: 'round', depth, fill: null });
// The same opening as seen from inside, on the back face of its wall
const seen = (openings) => openings.map(({ a, y, w, h, arch }) => ({ a, y, w, h, arch, depth: 0.002, fill: null }));

const WEST_ARCHES = [[228.53, 231.41], [232.25, 235.12], [235.96, 238.83]].map(([l, r]) => archway(l, r, 4.85, WEST_PORCH.inner - WEST_PORCH.front));
const EAST_ARCHES = [[228.76, 231.52], [232.42, 235.15], [236.06, 238.8]].map(([l, r]) => archway(l, r, 8.2, EAST_PORCH.front - EAST_PORCH.inner));
const LINK = archway(-337.24, -334.94, 4.05, EAST_PORCH.x0 - TOWER.x0); // from the east porch into the arcade
const ARCADE_ARCHES = ARCADE_PIERS.slice(1).map(([r], i) => { const l = ARCADE_PIERS[i][1]; return archway(l, r, 2.8 + (r - l) / 2, ARCADE.front - ARCADE.inner); });
const LOW_WALLS = [0, 2, 3, 4]; // the bays closed by a low wall; the second is open by guess, opposite a door
const CORNER_SOUTH = archway(-337.26, -334.95, 4.15, CORNER_PORCH.x0 - CORNER.x0), CORNER_EAST = archway(189.55, 191.85, 4.15, CORNER.z1 - CORNER_PORCH.z1);
const PORCH_ARCH = archway(-348.24, -345.05, 4.8, NORTH_PORCH.front - NORTH_PORCH.inner);
const slot = (a0, a1) => ({ ...archway(a0, a1, 3.1, NORTH_PORCH.front - NORTH_PORCH.inner), arch: undefined });
const PORCH_SLOTS = [slot(-344.6, -343.73), slot(-349.56, -348.69)];
const LOGGIA_ARCHES = [230.14, 233.79, 237.43].map((a) => ({ a, y: 11.2, w: 1.5, h: 2.4, arch: 'round', depth: TOWER.z1 - LOGGIA.inner, fill: null, frame: 0.2, sill: true }));

// Shut iron gates in the middle of the yard's wall, right up into the arch
function gates(b, f, o) {
  const r = o.w / 2, spring = o.y + o.h - r, mid = -YARD.thick / 2, n = 16, t = 0.018;
  for (let i = 0; i <= n; i++) {
    const d = -(r - 0.05) + ((2 * r - 0.1) * i) / n;
    block(b, IRON, f, o.a + d - t, o.a + d + t, 0.08, spring + Math.sqrt(r * r - d * d) * 0.96, mid + t, mid - t, true);
  }
  for (const y of [0.12, 1.25, spring]) block(b, IRON, f, o.a - r + 0.01, o.a + r - 0.01, y - 0.035, y + 0.035, mid + 0.03, mid - 0.03, true);
}
const YARD_ARCHES = [-352.2, -347.4].map((a) => ({ ...archway(a - 1.05, a + 1.05, 3.6, YARD.thick), frame: 0.3, dress: gates }));

// ---------- walls and bands ----------
// A wall with its openings cut out and dressed
function skin(b, layer, f, a0, a1, y0, y1, openings = []) {
  const [from, to] = f.dir > 0 ? [a0, a1] : [a1, a0];
  wall(b, layer, f.at(from), f.at(to), y0, y1, openings.map(({ frame, sill, dress, a, ...o }) => ({ ...o, at: (a - from) * f.dir, reveal: STONE })));
  for (const o of openings) {
    if (o.frame) surround(b, f, o);
    o.dress?.(b, f, o);
  }
}

// How much of a band between y0 and y1 an opening and its surround take out
function gapOf(o, y0, y1) {
  const frame = o.frame ?? 0, top = o.y + o.h + frame;
  if (o.y >= y1 || top <= y0) return null;
  let half = o.w / 2 + frame;
  const spring = o.y + o.h - o.w / 2;
  if (o.arch && y1 > spring) half = Math.sqrt(Math.max(0, half ** 2 - (Math.min(y1, top) - spring) ** 2)); // its ends tuck in behind the curve
  return [o.a - half, o.a + half];
}

// The stretches of a band that are left between the openings. ends: how the band meets
// the next wall at each end, in multiples of its own thickness (one of the two walls
// at an outward corner closes it)
function pieces({ a0, a1, ends = [0, 0], openings = [] }, [y0, y1, out]) {
  const lo = a0 + ends[0] * out, hi = a1 + ends[1] * out, list = [];
  const gaps = openings.map((o) => gapOf(o, y0, y1)).filter(Boolean).sort((p, q) => p[0] - q[0]);
  let start = lo;
  for (const [g0, g1] of [...gaps, [hi, hi]]) {
    if (g0 - start > 0.005) list.push([start, g0]);
    start = Math.max(start, g1);
  }
  return list;
}

function band(b, layer, run, size) {
  for (const [s, e] of pieces(run, size)) block(b, layer, run.f, s, e, size[0], size[1], size[2]);
}

// A band round the four sides of a block
function girdle(b, layer, { x0, x1, z0, z1 }, size) {
  for (const f of [east(z1), west(z0)]) band(b, layer, { f, a0: x0, a1: x1, ends: [-1, 1] }, size);
  for (const f of [north(x1), south(x0)]) band(b, layer, { f, a0: z0, a1: z1 }, size);
}

// The red foot, and the moldings, round a free-standing pier
function ring(b, layer, [x0, x1, z0, z1], [y0, y1, out]) {
  b.box(layer, x0 - out, x1 + out, y0, y1, z0 - out, z1 + out, { bottom: true });
}

// Thin joints of coursed stone over the ashlar
function joints(b, run) {
  const rows = 4, [y0, y1, out] = ASHLAR, high = (y1 - y0) / rows, stone = 0.95, t = 0.008, o = out + 0.01, line = 'birnkrantPanel';
  for (const [s, e] of pieces({ ...run, ends: [0, 0] }, ASHLAR)) {
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * high;
      if (r) rect(b, line, run.f, s, e, y - t, y + t, o);
      for (let a = (Math.ceil(s / stone) + (r % 2 ? 0.5 : 0)) * stone; a < e - 0.1; a += stone) if (a > s + 0.1) rect(b, line, run.f, a - t, a + t, y + t, y + high - t, o);
    }
  }
}

// A flat raised plate for carving. pts: [[a, y], ...]; the first sees all the others
function plate(b, f, pts, out = 0.05) {
  let area = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const way = area > 0 ? 1 : -1;
  for (let i = 1; i < pts.length - 1; i++) b.tri(STONE, point(f, ...pts[0], out), point(f, ...pts[i], out), point(f, ...pts[i + 1], out), f.out);
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], da = q[0] - p[0], dy = q[1] - p[1];
    b.quad(STONE, point(f, ...p), point(f, ...q), point(f, ...q, out), point(f, ...p, out), [f.axis[0] * dy * way, -da * way, f.axis[2] * dy * way]);
  });
}

// The four carved spandrels of a triple arch, their tops at `top`
function spandrels(b, f, top, middles) {
  for (const [edge, k] of [[TOWER.x0, 1], [TOWER.x1, -1]]) {
    plate(b, f, [[0.2, 0], [1.3, 0], [1.1, -0.3], [0.55, -0.55], [0.35, -1.05], [0.2, -1.2]].map(([a, y]) => [edge + k * a, top + y]));
  }
  for (const a of middles) plate(b, f, [[-0.5, -0.3], [-0.35, -0.05], [0.35, -0.05], [0.5, -0.3], [0, -0.8]].map(([d, y]) => [a + d, top + y]));
}

function medallion(b, f, a, y) {
  const round = (r, o) => circle(a, y, r, 12).map(([s, t]) => point(f, s, t, o));
  const back = round(0.17, 0), front = round(0.17, 0.05), middle = round(0.1, 0.065), c = point(f, a, y, 0.05), m = point(f, a, y, 0.065);
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12, turn = ((i + 0.5) / 12) * Math.PI * 2, cos = Math.cos(turn);
    b.quad(STONE, back[i], back[j], front[j], front[i], [f.axis[0] * cos, -Math.sin(turn), f.axis[2] * cos]); // circle() turns downward here
    b.tri(STONE, front[i], front[j], c, f.out);
    b.tri(PLASTER, middle[i], middle[j], m, f.out);
  }
}

// An iron lantern with its foot at height y, hanging from `top`
function lantern(b, x, z, y, top) {
  b.box(IRON, x - 0.015, x + 0.015, y + 0.8, top, z - 0.015, z + 0.015);
  b.cylinder(IRON, x, z, 0.22, y + 0.64, y + 0.82, { sides: 6, r1: 0.04 });
  b.cylinder('lanternGlass', x, z, 0.16, y + 0.12, y + 0.64, { sides: 6, r1: 0.2 });
  for (const [px, pz] of circle(x, z, 0.185, 6)) b.box(IRON, px - 0.012, px + 0.012, y + 0.12, y + 0.64, pz - 0.012, pz + 0.012);
  b.cylinder(IRON, x, z, 0.05, y, y + 0.12, { sides: 6, r1: 0.17 });
  b.flat(IRON, circle(x, z, 0.05, 6), y, -1);
}
// ...and one on a bracket from a wall
function bracketLantern(b, f, a, y) {
  block(b, IRON, f, a - 0.1, a + 0.1, y + 0.5, y + 1.15, 0.04);
  block(b, IRON, f, a - 0.02, a + 0.02, y + 1.0, y + 1.05, 0.47, 0.04);
  lantern(b, ...f.at(a, 0.45), y, y + 1.0);
}

// A low iron railing: two rails and upright bars, `o` out of the face
function railing(b, f, a0, a1, y0, y1, o) {
  const t = 0.012, n = Math.max(1, Math.round((a1 - a0) / 0.16));
  for (const y of [y0 + 0.05, y1 - 0.03]) block(b, IRON, f, a0, a1, y - 0.02, y + 0.02, o + 0.02, o - 0.02, true);
  for (let i = 1; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n; block(b, IRON, f, a - t, a + t, y0 + 0.07, y1 - 0.05, o + t, o - t, true); }
}

// ---------- the crossing tower ----------
function westPorch(b) {
  const P = WEST_PORCH, T = TOWER, f = west(P.front), back = west(P.back);
  skin(b, STONE, f, T.x0, T.x1, START, 7.15, WEST_ARCHES);
  skin(b, STONE, east(P.inner), P.x0, P.x1, START, P.ceiling, seen(WEST_ARCHES));
  const doors = [229.97, 233.7, 237.4].map((a) => archDoor(a, 4.0));
  skin(b, STONE, back, P.x0, P.x1, START, P.ceiling, doors); // USC entrances 766, 765, 986
  skin(b, STONE, north(P.x0), P.inner, P.back, START, P.ceiling);
  skin(b, STONE, south(P.x1), P.inner, P.back, START, P.ceiling);
  ceiling(b, P.x0, P.x1, P.inner, P.back, P.ceiling);
  floor(b, P.x0, P.x1, P.front, P.back);
  band(b, RED, { f: back, a0: P.x0, a1: P.x1, openings: doors }, BASE);

  const edges = [T.x0, ...WEST_ARCHES.flatMap((o) => [o.a - o.w / 2, o.a + o.w / 2]), T.x1];
  for (let i = 0; i < 4; i++) {
    const pier = [edges[i * 2], edges[i * 2 + 1], P.front, P.inner];
    ring(b, RED, pier, BASE);
    ring(b, STONE, pier, [3.25, 3.45, 0.08]);
  }
  for (const [x0, x1] of [[T.x0, P.x0], [P.x1, T.x1]]) b.box(RED, x0 - BASE[2], x1 + BASE[2], START, BASE[1], P.inner + BASE[2], P.back); // the side walls' foot
  WEST_ARCHES.forEach((o, i) => {
    archRing(b, f, o, 0.6, { lo: i ? (edges[i * 2] + edges[i * 2 + 1]) / 2 : undefined, hi: i < 2 ? (edges[i * 2 + 2] + edges[i * 2 + 3]) / 2 : undefined });
    lantern(b, o.a, (P.inner + P.back) / 2, 3.6, P.ceiling);
  });
  spandrels(b, f, 5.95, [231.83, 235.54]);
  // Back to the wings' walls on both returns
  for (const [y0, y1, out] of WEST_ENTABLATURE) b.box(STONE, T.x0 - out, T.x1 + out, y0, y1, P.front - out, MIDDLE.z0, { skip: 'front', bottom: true });
  b.sign('USC SCHOOL OF CINEMATIC ARTS', f.at(237.5, 0.04), f.at(230.0, 0.04), 6.47, 7.08, LETTERING, true); // capitals fill about half the sign: 0.35 tall
}

function eastPorch(b) {
  const P = EAST_PORCH, T = TOWER, f = east(P.front), back = east(P.back);
  skin(b, STONE, f, T.x0, T.x1, START, 10.7, EAST_ARCHES);
  skin(b, STONE, west(P.inner), P.x0, P.x1, START, P.ceiling, seen(EAST_ARCHES));
  const places = [230.16, 233.76, 237.41], doors = places.map((a) => archDoor(a, 3.9)), side = glassDoor(-336.56, 1.0, 2.4);
  skin(b, PLASTER, back, P.x0, P.x1, START, P.ceiling, [...doors, ...places.map((a) => framedWindow(a, 6.4, 1.15, 1.2, 0.15, undefined, 2, 2))]); // entrances 768, 767, 418
  skin(b, PLASTER, south(P.x1), P.back, P.inner, START, P.ceiling, [side]); // entrance 987
  skin(b, PLASTER, north(P.x0), P.back, P.inner, START, P.ceiling, seen([LINK]));
  ceiling(b, P.x0, P.x1, P.back, P.inner, P.ceiling);
  floor(b, T.x0, P.x1, P.back, P.front);
  band(b, RED, { f: back, a0: P.x0, a1: P.x1, openings: doors }, BASE);
  band(b, RED, { f: south(P.x1), a0: P.back, a1: P.inner, openings: [side] }, BASE);
  band(b, RED, { f: north(T.x1), a0: NORTH.z1, a1: P.inner }, BASE);
  for (const [z0, z1] of [[P.back, LINK.a - LINK.w / 2], [LINK.a + LINK.w / 2, P.inner - BASE[2]]]) b.box(RED, T.x0 - 0.03, P.x0 + 0.03, START, BASE[1], z0, z1); // either side of the arch into the arcade

  const edges = [T.x0, ...EAST_ARCHES.flatMap((o) => [o.a - o.w / 2, o.a + o.w / 2]), T.x1];
  for (let i = 0; i < 4; i++) {
    const pier = [edges[i * 2], edges[i * 2 + 1], P.inner, P.front];
    ring(b, RED, pier, BASE);
    ring(b, STONE, pier, [5.4, 5.52, 0.06]);
    ring(b, STONE, pier, [6.6, 6.85, 0.1]);
  }
  EAST_ARCHES.forEach((o, i) => archRing(b, f, o, 0.55, { lo: i ? (edges[i * 2] + edges[i * 2 + 1]) / 2 : undefined, hi: i < 2 ? (edges[i * 2 + 2] + edges[i * 2 + 3]) / 2 : undefined }));
  spandrels(b, f, 9.45, [231.97, 235.605]);
  for (const a of [231.96, 235.58]) bracketLantern(b, back, a, 3.8);
  for (const [y0, y1, out] of EAST_ENTABLATURE) b.box(STONE, T.x0 - out, T.x1 + out, y0, y1, MIDDLE.z1, P.front + out, { skip: 'back', bottom: true });
}

function tower(b) {
  const T = TOWER, top = wallTop(TOWER_ROOF);
  westPorch(b);
  eastPorch(b);
  // Street side, over the entablature
  skin(b, PLASTER, west(T.z0), T.x0, T.x1, 7.15, top, [236.9, 233.7, 230.5].flatMap((a) => [
    framedWindow(a, 7.35, 1.5, 2.3, 0.25, 'round', 4, 4), framedWindow(a, 11.8, 1.2, 1.95, 0.25, 'round', 4, 4)]));
  // Park side, with the loggia
  skin(b, PLASTER, east(T.z1), T.x0, T.x1, 10.7, top, LOGGIA_ARCHES);
  const L = LOGGIA;
  skin(b, PLASTER, west(L.inner), L.x0, L.x1, L.floor, L.ceiling, seen(LOGGIA_ARCHES));
  skin(b, PLASTER, east(L.back), L.x0, L.x1, L.floor, L.ceiling);
  skin(b, PLASTER, north(L.x0), L.back, L.inner, L.floor, L.ceiling);
  skin(b, PLASTER, south(L.x1), L.back, L.inner, L.floor, L.ceiling);
  ceiling(b, L.x0, L.x1, L.back, L.inner, L.ceiling);
  b.flat(STONE, rectangle(L.x0, L.x1, L.back, L.inner), L.floor);
  for (const o of LOGGIA_ARCHES) railing(b, east(T.z1), o.a - o.w / 2, o.a + o.w / 2, o.y, o.y + 0.5, -0.15);
  // The two returns: past the wings from the ground, and over their roofs
  for (const [f, z0, z1, over] of [[north(T.x1), NORTH.z0, NORTH.z1, 9.0], [south(T.x0), MIDDLE.z0, MIDDLE.z1, 14.0]]) {
    skin(b, STONE, f, T.z0, z0, START, 7.15);
    skin(b, PLASTER, f, T.z0, z0, 7.15, top);
    skin(b, PLASTER, f, z0, z1, over, top);
    skin(b, STONE, f, z1, T.z1, START, 10.7, f.skip === 'right' ? [LINK] : []);
    skin(b, PLASTER, f, z1, T.z1, 10.7, top);
  }
  girdle(b, STONE, T, TOWER_TOP);
}

// ---------- the middle wing and its arcade ----------
const UPPER_ROW = [222.75, 219.7, 216.66, 213.63, 210.6, 207.6];

function middleWest(b) {
  const M = MIDDLE, f = west(M.z0), back = 0.1, doorBay = 222.75;
  const arches = [207.4, 210.6, 213.63, 216.66, 219.7, 222.75, 225.8].map((a, i) => ({ a, y: 0, w: i ? 2.4 : 2.2, h: i ? 4.25 : 4.15, arch: 'round', depth: back, fill: PLASTER }));
  skin(b, PLASTER, f, M.x0, M.x1, START, wallTop(MIDDLE_ROOF), [
    ...arches,
    ...UPPER_ROW.flatMap((a) => [framedWindow(a, 6.95, 1.1, 1.8, 0.25, undefined, 3, 3), framedWindow(a, 11.9, 0.95, 1.7, 0.22, 'round')])]);
  band(b, RED, { f, a0: M.x0, a1: M.x1, openings: arches }, BASE);
  for (const o of arches) {
    archRing(b, f, o, 0.2);
    const l = o.a - o.w / 2, r = o.a + o.w / 2, foot = (s, e) => block(b, RED, f, s, e, START, BASE[1], 0.04 - back, -back);
    if (o.a !== doorBay) {
      foot(l, r);
      surround(b, f, { a: o.a, y: 1.3, w: 1.0, h: 1.7, frame: 0.12, sill: true }, { from: -back, out: 0.05 - back });
      continue;
    }
    const door = { a: o.a, y: 0, w: 1.0, h: 2.4, depth: back - 0.04, frame: 0.1 }; // entrance 2370
    foot(l, door.a - 0.6);
    foot(door.a + 0.6, r);
    block(b, DOOR, f, door.a - 0.5, door.a + 0.5, START, door.h, 0.04 - back, -back);
    leaf(b, f, door);
    surround(b, f, door, { from: -back, out: 0.06 - back });
  }
  // The pilasters end in caps at the arches' springing, with a medallion over each
  for (const a of [209.07, 212.11, 215.14, 218.18, 221.22, 224.27]) {
    block(b, RED, f, a - 0.35, a + 0.35, START, BASE[1], 0.4);
    block(b, STONE, f, a - 0.315, a + 0.315, BASE[1], 2.95, 0.35);
    block(b, STONE, f, a - 0.38, a + 0.38, 2.95, 3.15, 0.42);
    medallion(b, f, a, 4.5);
  }
  for (const size of [...MIDDLE_ENTABLATURE, moulding(MIDDLE_ROOF)]) band(b, STONE, { f, a0: M.x0, a1: M.x1 }, size);
}

function arcade(b) {
  const A = ARCADE, f = east(A.front), back = east(A.back), deck = 5.4, parapet = 6.1;
  skin(b, PLASTER, f, A.x0, A.x1, START, parapet - 0.12, ARCADE_ARCHES);
  skin(b, PLASTER, west(A.inner), A.x0, A.x1, START, A.ceiling, seen(ARCADE_ARCHES));
  rect(b, PLASTER, south(A.x0), SOUTH.z1, A.front, START, parapet - 0.12); // it stands 6 cm in front of the south block
  const doors = [210.66, 222.83].map((a) => glassDoor(a, 1.6, 2.6)); // entrances 417 and 2372
  skin(b, PLASTER, back, A.x0, A.x1, START, A.ceiling, [...doors, ...[213.71, 216.75, 219.79].map((a) => framedWindow(a, 0.95, 1.3, 1.95, 0.15))]);
  band(b, RED, { f: back, a0: A.x0, a1: A.x1, openings: doors }, BASE);
  band(b, RED, { f: north(A.x0), a0: A.back, a1: A.inner }, BASE);
  ceiling(b, A.x0, A.x1, A.back, A.inner, A.ceiling);
  floor(b, A.x0, A.x1, A.back, A.front);
  for (const [x0, x1] of ARCADE_PIERS) {
    const pier = [x0, x1, A.inner, A.front];
    ring(b, RED, pier, BASE);
    ring(b, STONE, pier, [BASE[1], 2.65, 0.03]);
    ring(b, STONE, pier, [2.65, 2.85, 0.08]);
  }
  for (const o of ARCADE_ARCHES) archRing(b, f, o, 0.2);
  for (const i of LOW_WALLS) {
    const l = ARCADE_PIERS[i][1], r = ARCADE_PIERS[i + 1][0];
    b.box(RED, l, r, START, 0.75, -334.545, -334.145, { skip: 'left right' });
    b.box(STONE, l, r, 0.75, 0.85, -334.585, -334.105, { skip: 'left right', bottom: true });
  }

  // The terrace over it: parapet, columns, pergola
  const line = (A.front + A.inner) / 2;
  b.flat('paving', rectangle(A.x0, A.x1, A.back, A.inner), deck);
  skin(b, PLASTER, west(A.inner), A.x0, A.x1, deck, parapet - 0.12);
  b.box(STONE, A.x0, A.x1, parapet - 0.12, parapet, A.inner - 0.06, A.front + 0.06, { skip: 'right', bottom: true });
  const columns = [A.x0 + 0.3, ...ARCADE_PIERS.slice(1, -1).map(([l, r]) => (l + r) / 2), A.x1 - 0.3];
  for (const x of columns) {
    b.box(STONE, x - 0.23, x + 0.23, parapet, parapet + 0.12, line - 0.23, line + 0.23);
    b.cylinder(STONE, x, line, 0.17, parapet + 0.12, 8.43, { sides: 12, cap: false });
    b.box(STONE, x - 0.22, x + 0.22, 8.43, 8.55, line - 0.22, line + 0.22, { bottom: true });
  }
  for (let i = 1; i < columns.length; i++) railing(b, east(line), columns[i - 1] + 0.2, columns[i] - 0.2, parapet, parapet + 0.3, 0);
  b.box(TIMBER, A.x0, A.x1, 8.55, 8.8, line - 0.12, line + 0.12, { skip: 'left right', bottom: true });
  const count = Math.round((A.x1 - A.x0 - 0.5) / 0.45), fall = (9.3 - 8.8) / (line - A.back), high = 0.14;
  const z0 = A.back, z1 = line + 0.12 + 0.4, y = (z) => 8.8 + (line - z) * fall;
  for (let i = 0; i <= count; i++) {
    const x = A.x0 + 0.25 + ((A.x1 - A.x0 - 0.5) * i) / count, l = x - 0.05, r = x + 0.05;
    for (const [side, way] of [[l, -1], [r, 1]]) b.quad(TIMBER, [side, y(z0), z0], [side, y(z1), z1], [side, y(z1) + high, z1], [side, y(z0) + high, z0], [way, 0, 0]);
    b.quad(TIMBER, [l, y(z0) + high, z0], [r, y(z0) + high, z0], [r, y(z1) + high, z1], [l, y(z1) + high, z1], [0, 1, fall]);
    b.quad(TIMBER, [l, y(z0), z0], [r, y(z0), z0], [r, y(z1), z1], [l, y(z1), z1], [0, -1, -fall]);
    b.quad(TIMBER, [l, y(z1), z1], [r, y(z1), z1], [r, y(z1) + high, z1], [l, y(z1) + high, z1], [0, 0, 1]);
  }

  // The wing's wall behind: the terrace's doors, then the third floor
  skin(b, PLASTER, back, A.x0, A.x1, A.ceiling, wallTop(MIDDLE_ROOF), [
    ...ARCADE_ARCHES.map(({ a }) => ({ a, y: 5.45, w: 1.1, h: 2.95, depth: 0.15, fill: GLASS, dress: panes(2, 4, { door: true }) })),
    ...[225.7, ...UPPER_ROW].map((a) => framedWindow(a, 11.9, 0.95, 1.7, 0.22, 'round'))]);
  band(b, STONE, { f: back, a0: A.x0, a1: A.x1 }, moulding(MIDDLE_ROOF));
}

// ---------- the south block, its shoulder and the yard ----------
function southBlock(b) {
  const S = SOUTH, top = wallTop(SOUTH_ROOF), high = moulding(SOUTH_ROOF), H = SHOULDER;
  const bays = (list) => list.flatMap((a) => [blindArch(a), plainWindow(a, 6.9, 1.3, 2.5), plainWindow(a, 12.0, 1.1, 1.5)]);
  const door = plainDoor(-357.14, 2.2); // entrance 2373
  const runs = [
    { f: west(S.z0), a0: S.x0, a1: S.x1, ends: [-1, 1], openings: bays([194.0, 197.1, 200.2, 203.3]) },
    { f: south(S.x0), a0: S.z0, a1: H.z0, openings: [door, ...[-354.2, -351.2, -348.3, -345.4].flatMap((a) => [plainWindow(a, 6.9, 1.7, 2.4), plainWindow(a, 11.9, 1.6, 1.5)])] },
    { f: east(S.z1), a0: CORNER.x1, a1: S.x1, openings: bays([197.1, 200.2, 203.3]) },
    { f: north(S.x1), a0: S.z0, a1: MIDDLE.z0 },
  ];
  for (const run of runs) {
    skin(b, PLASTER, run.f, run.a0, run.a1, START, top, run.openings);
    band(b, RED, run, BASE);
    for (const size of [SOUTH_LOWER, SOUTH_SILL, high]) band(b, STONE, run, size);
  }
  // Over the shoulder and the middle wing's roof, then the end of the arcade and its terrace
  skin(b, PLASTER, south(S.x0), H.z0, H.z1, 14.5, top);
  band(b, STONE, { f: south(S.x0), a0: H.z0, a1: H.z1 }, high);
  skin(b, PLASTER, north(S.x1), MIDDLE.z0, MIDDLE.z1, 14.0, top);
  const end = { f: north(S.x1), a0: MIDDLE.z1, a1: S.z1 };
  skin(b, PLASTER, end.f, end.a0, end.a1, START, top);
  for (const size of [SOUTH_SILL, high]) band(b, STONE, end, size);
  b.cylinder(METAL, S.x0 - 0.17, S.z0 + 0.2, 0.05, 0, 15.8, { sides: 8, cap: false });

  // The low shoulder between the yard and the corner tower
  const low = { f: south(H.x0), a0: H.z0, a1: H.z1, openings: [plainDoor(-340.96, 2.4)] }; // entrance 2371
  skin(b, PLASTER, low.f, low.a0, low.a1, START, wallTop(SHOULDER_ROOF), low.openings);
  band(b, RED, low, BASE);
  for (const size of [SOUTH_LOWER, SOUTH_SILL]) band(b, STONE, low, size);
  const g = west(H.z0), rise = SHOULDER_ROOF.wall + (H.x1 - H.x0) * SHOULDER_ROOF.slope;
  skin(b, PLASTER, g, H.x0, H.x1, 5.0, 13.7);
  b.quad(PLASTER, point(g, H.x0, 13.7), point(g, H.x1, 13.7), point(g, H.x1, rise), point(g, H.x0, SHOULDER_ROOF.wall), g.out);
}

function yard(b) {
  const Y = YARD, C = COURT, cap = 5.2;
  const runs = [
    { f: west(Y.z0), a0: Y.x0, a1: Y.x1, ends: [-1, 0] },
    { f: south(Y.x0), a0: Y.z0, a1: Y.z1, openings: YARD_ARCHES },
    { f: east(Y.z1), a0: Y.x0, a1: SHOULDER.x0, ends: [-1, 0] },
  ];
  for (const run of runs) {
    skin(b, PLASTER, run.f, run.a0, run.a1, START, cap, run.openings);
    band(b, RED, run, BASE);
    band(b, STONE, run, [2.85, 3.0, 0.05]);
  }
  skin(b, PLASTER, north(C.x0), C.z0, C.z1, START, cap, seen(YARD_ARCHES));
  skin(b, PLASTER, east(C.z0), C.x0, C.x1, START, cap);
  skin(b, PLASTER, west(C.z1), C.x0, C.x1, START, cap);
  const t = 0.08;
  b.box(STONE, Y.x0 - t, C.x0 + t, cap, Y.top, Y.z0 - t, Y.z1 + t, { bottom: true });
  for (const [z0, z1] of [[Y.z0 - t, C.z0 + t], [C.z1 - t, Y.z1 + t]]) b.box(STONE, C.x0 + t, Y.x1, cap, Y.top, z0, z1, { skip: 'left right', bottom: true });
  floor(b, C.x0, C.x1, C.z0, C.z1);
  for (const o of YARD_ARCHES) floor(b, Y.x0, C.x0, o.a - o.w / 2, o.a + o.w / 2);
}

// ---------- the corner tower over its porch ----------
function cornerTower(b) {
  const C = CORNER, P = CORNER_PORCH, top = wallTop(CORNER_ROOF), split = 5.2;
  const window = (a) => framedWindow(a, 11.8, 1.2, 1.9, 0.22, 'round'); // a guess: this part is behind trees
  const S = { f: south(C.x0), a0: C.z0, a1: C.z1 }, E = { f: east(C.z1), a0: C.x0, a1: C.x1, ends: [-1, 1] };
  for (const [run, arch, a] of [[S, CORNER_SOUTH, (C.z0 + C.z1) / 2], [E, CORNER_EAST, (C.x0 + C.x1) / 2]]) {
    skin(b, STONE, run.f, run.a0, run.a1, START, split, [arch]);
    skin(b, PLASTER, run.f, run.a0, run.a1, split, top, [window(a)]);
    archRing(b, run.f, arch, 0.25);
  }
  // Its two other sides: beside the shoulder and the south block, then over their roofs
  const W = { f: west(C.z0), a0: C.x0, a1: SHOULDER.x0, ends: [-1, 0] }, N = { f: north(C.x1), a0: SOUTH.z1, a1: C.z1 };
  for (const [run, over] of [[W, 13.7], [N, 15.5]]) {
    skin(b, STONE, run.f, run.a0, run.a1, START, split);
    skin(b, PLASTER, run.f, run.a0, run.a1, split, over);
    band(b, RED, run, BASE);
  }
  skin(b, PLASTER, W.f, C.x0, C.x1, 13.7, top);
  skin(b, PLASTER, N.f, C.z0, C.z1, 15.5, top);
  for (const run of [S, E, W, N]) band(b, STONE, run, [split, 5.7, 0.1]);
  girdle(b, STONE, C, moulding(CORNER_ROOF));

  // Inside the porch
  skin(b, STONE, north(P.x0), P.z0, P.z1, START, P.ceiling, seen([CORNER_SOUTH]));
  skin(b, STONE, west(P.z1), P.x0, P.x1, START, P.ceiling, seen([CORNER_EAST]));
  const inner = { f: east(P.z0), a0: P.x0, a1: P.x1 }, back = { f: south(P.x1), a0: P.z0, a1: P.z1, openings: [glassDoor(-336.11, 1.8, 2.6)] }; // entrance 277
  for (const run of [inner, back]) {
    skin(b, STONE, run.f, run.a0, run.a1, START, P.ceiling, run.openings);
    band(b, RED, run, BASE);
  }
  ceiling(b, P.x0, P.x1, P.z0, P.z1, P.ceiling);
  floor(b, C.x0, P.x1, P.z0, C.z1);
  const out = BASE[2], foot = (x0, x1, z0, z1) => b.box(RED, x0, x1, START, BASE[1], z0, z1);
  const [z0, z1] = [CORNER_SOUTH.a - CORNER_SOUTH.w / 2, CORNER_SOUTH.a + CORNER_SOUTH.w / 2], [x0, x1] = [CORNER_EAST.a - CORNER_EAST.w / 2, CORNER_EAST.a + CORNER_EAST.w / 2];
  foot(C.x0 - out, x0 + out, P.z1 - out, C.z1 + out);
  foot(C.x0 - out, P.x0 + out, z1 - out, P.z1 - out);
  foot(x1 - out, C.x1 + out, P.z1 - out, C.z1 + out);
  foot(C.x0 - out, P.x0 + out, C.z0, z0 + out);
}

// ---------- the north wing and its porch ----------
const archedLow = (a, w, h) => framedWindow(a, 1.25, w, h, 0.35, 'round');

function northWing(b) {
  const M = NORTH, F = FRONT, P = NORTH_PORCH, top = wallTop(NORTH_ROOF), high = moulding(NORTH_ROOF);
  const small = (a) => [plainWindow(a, 6.9, 0.8, 0.85, 2, 2), archedLow(a, 0.9, 1.95)];
  const runs = [
    { f: east(M.z1), a0: M.x0, a1: M.x1, ends: [0, 1], openings: [251.3, 248.5, 245.4].flatMap((a) => [plainWindow(a, 6.6, 1.3, 1.65), archedLow(a, 1.2, 2.2)]) },
    { f: north(M.x1), a0: F.z1, a1: M.z1, openings: small(-336.9) },
    { f: east(F.z1), a0: F.x0, a1: F.x1, ends: [0, 1], openings: small(255.1) },
    { f: west(F.z0), a0: F.x0, a1: F.x1, ends: [0, 1], openings: small(255.1) },
    { f: north(M.x1), a0: M.z0, a1: F.z0, openings: small(-356.5) },
    { f: west(M.z0), a0: M.x0, a1: M.x1, ends: [0, 1], openings: [244.7, 249.3].flatMap((a) => [plainWindow(a, 6.9, 1.7, 1.7, 4, 3), archedLow(a, 1.2, 2.2)]) },
  ];
  const door = glassDoor(-346.63, 1.8, 2.6); // entrance 996
  const ends = [-352.5, -340.8].map((a) => [plainWindow(a, 7.4, 1.0, 1.0, 2, 2), archedLow(a, 1.2, 2.2)]);
  const whole = { f: north(F.x1), a0: F.z0, a1: F.z1, openings: [door, ...ends.flat()] };
  for (const run of [...runs, whole]) {
    skin(b, PLASTER, run.f, run.a0, run.a1, START, top, run.openings);
    band(b, STONE, run, high);
  }
  // Below, the porch interrupts the north face
  for (const run of [...runs, { f: whole.f, a0: F.z0, a1: P.z0, openings: ends[0] }, { f: whole.f, a0: P.z1, a1: F.z1, openings: ends[1] }]) {
    band(b, RED, run, BASE);
    band(b, STONE, run, ASHLAR);
    band(b, STONE, run, COURSE);
    joints(b, run);
  }
  band(b, RED, { f: whole.f, a0: P.in0, a1: P.in1, openings: [door] }, BASE);
  for (const z of [F.z0 - 0.17, F.z1 + 0.17]) b.cylinder(METAL, M.x1 + 0.17, z, 0.05, 0, 9.65, { sides: 8, cap: false });
  b.sign('3470', west(M.z0).at(242.45), west(M.z0).at(241.55), 3.57, 4.27, NUMBER, true); // 0.35 tall
}

function northPorch(b) {
  const P = NORTH_PORCH, f = north(P.front), openings = [PORCH_ARCH, ...PORCH_SLOTS], top = wallTop(PORCH_ROOF), out = BASE[2];
  skin(b, STONE, f, P.z0, P.z1, START, top, openings);
  skin(b, STONE, south(P.inner), P.in0, P.in1, START, P.ceiling, seen(openings));
  skin(b, STONE, east(P.z1), P.back, P.front, START, top);
  skin(b, STONE, west(P.z0), P.back, P.front, START, top);
  skin(b, STONE, west(P.in1), P.back, P.inner, START, P.ceiling);
  skin(b, STONE, east(P.in0), P.back, P.inner, START, P.ceiling);
  ceiling(b, P.back, P.inner, P.in0, P.in1, P.ceiling);
  floor(b, P.back, P.front, P.in0, P.in1);
  archRing(b, f, PORCH_ARCH, 0.5);
  // Red sandstone round the two columns and down the slots' outer sides; a stone cap over it
  const arch = [PORCH_ARCH.a - PORCH_ARCH.w / 2, PORCH_ARCH.a + PORCH_ARCH.w / 2], edges = PORCH_SLOTS.map((o) => [o.a - o.w / 2, o.a + o.w / 2]);
  for (const [z0, z1] of [[arch[1], edges[0][0]], [edges[1][1], arch[0]]]) {
    ring(b, RED, [P.inner, P.front, z0, z1], [START, 3.05, 0.02]);
    ring(b, STONE, [P.inner, P.front, z0, z1], [3.05, 3.2, 0.06]);
  }
  for (const side of [west(edges[0][1]), east(edges[1][0])]) rect(b, RED, side, P.inner, P.front, 0, 3.08, 0.01);
  // The foot of the side walls
  for (const [z0, z1, i0, i1] of [[edges[0][1], P.z1 + out, P.in1 - out, P.z1 + out], [P.z0 - out, edges[1][0], P.z0 - out, P.in0 + out]]) {
    b.box(RED, P.inner, P.front + out, START, BASE[1], z0, z1);
    b.box(RED, P.back, P.inner, START, BASE[1], i0, i1);
  }
  for (const a of [-344.02, -349.31]) plate(b, f, [[a - 0.28, 4.35], [a + 0.28, 4.35], [a + 0.28, 5.05], [a - 0.28, 5.05]]);
}

// ---------- the roofs ----------
// Tiles over a flat shape of plan points, on the slope that rises inward from the wall line through p
function tiles(b, p, out, roof, points) {
  const at = ([x, z]) => { const inward = (p[0] - x) * out[0] + (p[1] - z) * out[1]; return [x, roof.wall + roof.slope * inward, z, x * out[1] - z * out[0], inward * Math.hypot(1, roof.slope)]; };
  const n = [out[0] * roof.slope, 1, out[1] * roof.slope], corners = points.map(at);
  for (let i = 1; i < corners.length - 1; i++) b.tri('roof', corners[0], corners[i], corners[i + 1], n);
}

// A rafter tail from [x, z] on the wall line, out along n, under a soffit that falls by `slope`
function rafter(b, [x, z], n, y, slope, reach) {
  const d = [-n[1], n[0]], w = RAFTER.w / 2, end = reach - 0.06;
  const at = (t, side, dy) => [x + n[0] * t + d[0] * side * w, y - slope * t + dy, z + n[1] * t + d[1] * side * w];
  for (const side of [-1, 1]) b.quad(TIMBER, at(0, side, -RAFTER.h), at(end, side, -RAFTER.h), at(end, side, 0), at(0, side, 0), [d[0] * side, 0, d[1] * side]);
  b.quad(TIMBER, at(0, -1, -RAFTER.h), at(0, 1, -RAFTER.h), at(end, 1, -RAFTER.h), at(end, -1, -RAFTER.h), [0, -1, 0]);
  b.quad(TIMBER, at(end, -1, -RAFTER.h), at(end, 1, -RAFTER.h), at(end, 1, 0), at(end, -1, 0), [n[0], 0, n[1]]);
}

// Eaves along a path of wall corners, outside on the right: tiles out from the wall
// line, a red boarded soffit, a dark edge board, rafter tails. closed: the path runs
// all the way round. hidden: where no rafter shows, inside another roof.
function eaves(b, path, roof, { closed = false, pairs = false, tails = true, hidden = () => false } = {}) {
  const count = closed ? path.length : path.length - 1, { slope, reach } = roof, under = roof.wall - THICK;
  const edges = Array.from({ length: count }, (_, i) => {
    const p = path[i], q = path[(i + 1) % path.length], length = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / length, (q[1] - p[1]) / length];
    return { p, q, d, out: [-d[1], d[0]], length };
  });
  const meet = (e, g) => (!e || !g ? 'end' : e.d[0] * g.d[1] - e.d[1] * g.d[0] < 0 ? 'outward' : 'inward');
  const trim = { outward: 0.35, inward: reach + 0.2, end: 0.35 }; // clear of the next wall's eaves at an inward corner
  const show = (spot, n, fall, far) => { if (tails && !hidden(spot)) rafter(b, spot, n, under, fall, far); };
  edges.forEach((e, i) => {
    const prev = closed ? edges[(i + count - 1) % count] : edges[i - 1], next = closed ? edges[(i + 1) % count] : edges[i + 1];
    const far = (p, g) => [0, 1].map((k) => p[k] + (e.out[k] + (g ? g.out[k] : 0)) * reach);
    const A = far(e.p, prev), B = far(e.q, next), drop = slope * reach, at = ([x, z], y) => [x, y, z];
    tiles(b, e.p, e.out, roof, [e.p, e.q, B, A]);
    b.quad(RED, at(e.p, under), at(e.q, under), at(B, under - drop), at(A, under - drop), [-e.out[0] * slope, -1, -e.out[1] * slope]);
    b.quad(TIMBER, at(A, under - drop), at(B, under - drop), at(B, roof.wall - drop), at(A, roof.wall - drop), [e.out[0], 0, e.out[1]]);
    for (const [open, p, P, way] of [[!prev, e.p, A, -1], [!next, e.q, B, 1]]) {
      if (open) b.quad(TIMBER, at(p, under), at(P, under - drop), at(P, roof.wall - drop), at(p, roof.wall), [e.d[0] * way, 0, e.d[1] * way]);
    }
    const s0 = trim[meet(prev, e)], s1 = e.length - trim[meet(e, next)], n = Math.round((s1 - s0) / (pairs ? RAFTER.pairs : RAFTER.single));
    if (s1 < s0) return;
    for (let k = 0; k <= n; k++) {
      const s = s0 + ((s1 - s0) * k) / Math.max(1, n);
      for (const ds of pairs ? [-RAFTER.apart / 2, RAFTER.apart / 2] : [0]) show([e.p[0] + e.d[0] * (s + ds), e.p[1] + e.d[1] * (s + ds)], e.out, slope, reach);
    }
    if (meet(prev, e) === 'outward') show(e.p, [(e.out[0] + prev.out[0]) / Math.SQRT2, (e.out[1] + prev.out[1]) / Math.SQRT2], slope / Math.SQRT2, reach * Math.SQRT2); // out along the hip
  });
}

const ringOf = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);
const shrink = ({ x0, x1, z0, z1 }, by) => ({ x0: x0 + by, x1: x1 - by, z0: z0 + by, z1: z1 - by });

// The four slopes of a hipped roof from the wall line to `inset` in from it
function hips(b, block4, roof, inset) {
  const outer = ringOf(block4), inner = ringOf(shrink(block4, inset)), outs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  outs.forEach((out, i) => { const j = (i + 1) % 4; tiles(b, outer[i], out, roof, [outer[i], outer[j], inner[j], inner[i]]); });
}

function roofs(b) {
  const T = TOWER, M = MIDDLE, S = SOUTH, N = NORTH, F = FRONT, C = CORNER, H = SHOULDER, P = NORTH_PORCH;
  // Crossing tower; the middle wing's roof runs up into its south eaves
  eaves(b, ringOf(T), TOWER_ROOF, { closed: true, hidden: ([x, z]) => x < T.x0 + 0.01 && z > -355.2 && z < -339.6 });
  hips(b, T, TOWER_ROOF, (T.x1 - T.x0) / 2);

  // Middle wing: a slope on each side up to a crest, and a flat well between. The slopes run on
  // into the two higher roofs until those cover them
  const R = MIDDLE_ROOF, up = (R.crest - R.wall) / R.slope;
  const x0 = S.x1 - (R.crest - SOUTH_ROOF.wall) / SOUTH_ROOF.slope - 0.05, x1 = T.x0 + (R.crest - TOWER_ROOF.wall) / TOWER_ROOF.slope + 0.05;
  eaves(b, [[M.x0, M.z1], [M.x1, M.z1]], R);
  eaves(b, [[M.x1, M.z0], [M.x0, M.z0]], R);
  tiles(b, [M.x0, M.z1], [0, 1], R, [[x0, M.z1], [x1, M.z1], [x1, M.z1 - up], [x0, M.z1 - up]]);
  tiles(b, [M.x0, M.z0], [0, -1], R, [[x0, M.z0], [x1, M.z0], [x1, M.z0 + up], [x0, M.z0 + up]]);
  rect(b, PLASTER, east(M.z0 + up), x0, x1, R.well, R.crest);
  rect(b, PLASTER, west(M.z1 - up), x0, x1, R.well, R.crest);
  b.flat('gravel', rectangle(M.x0, M.x1, M.z0 + up, M.z1 - up), R.well);

  // South block: hips cut off by a flat gravel top
  eaves(b, ringOf(S), SOUTH_ROOF, { closed: true, hidden: ([x, z]) => (x > S.x1 - 0.01 && z > -356.6 && z < -338.2) || (z > -339.6 && x < 194.2) });
  hips(b, S, SOUTH_ROOF, SOUTH_ROOF.inset);
  b.flat('gravel', ringOf(shrink(S, SOUTH_ROOF.inset)), SOUTH_ROOF.wall + SOUTH_ROOF.slope * SOUTH_ROOF.inset);

  // Corner tower and the shoulder beside it
  eaves(b, ringOf(C), CORNER_ROOF, { closed: true, hidden: ([x, z]) => (x > 193.9 && z < -335.4) || (z < -339.3 && x > 192.1) });
  hips(b, C, CORNER_ROOF, (C.x1 - C.x0) / 2);
  eaves(b, [[H.x0, H.z0], [H.x0, H.z1]], SHOULDER_ROOF, { tails: false });
  tiles(b, [H.x0, H.z0], [-1, 0], SHOULDER_ROOF, [[H.x0, H.z0], [H.x0, H.z1], [H.x1, H.z1], [H.x1, H.z0]]);

  // North wing: two hips running into one another, one line of eaves round both
  eaves(b, [[N.x0, N.z1], [N.x1, N.z1], [N.x1, F.z1], [F.x1, F.z1], [F.x1, F.z0], [N.x1, F.z0], [N.x1, N.z0], [N.x0, N.z0]], NORTH_ROOF, { pairs: true });
  const slopes = ({ x0: from, x1: end, z0, z1 }) => {
    const mid = (z0 + z1) / 2, apex = [end - (z1 - z0) / 2, mid];
    tiles(b, [end, z1], [0, 1], NORTH_ROOF, [[from, z1], [end, z1], apex, [from, mid]]);
    tiles(b, [end, z1], [1, 0], NORTH_ROOF, [[end, z1], [end, z0], apex]);
    tiles(b, [end, z0], [0, -1], NORTH_ROOF, [[end, z0], [from, z0], [from, mid], apex]);
  };
  slopes(N);
  slopes({ ...F, x0: 244 });

  // North porch, hipped on three sides against the wing
  eaves(b, [[P.back, P.z1], [P.front, P.z1], [P.front, P.z0], [P.back, P.z0]], PORCH_ROOF);
  const deep = P.front - P.back;
  tiles(b, [P.front, P.z1], [0, 1], PORCH_ROOF, [[P.back, P.z1], [P.front, P.z1], [P.back, P.z1 - deep]]);
  tiles(b, [P.front, P.z1], [1, 0], PORCH_ROOF, [[P.front, P.z1], [P.front, P.z0], [P.back, P.z0 + deep], [P.back, P.z1 - deep]]);
  tiles(b, [P.front, P.z0], [0, -1], PORCH_ROOF, [[P.front, P.z0], [P.back, P.z0], [P.back, P.z0 + deep]]);
}

// ---------- walking ----------
// Solid masses: [x0, x1, z0, z1, top]. They touch but do not overlap
const MASSES = [
  [MIDDLE.x0, MIDDLE.x1, MIDDLE.z0, MIDDLE.z1, 17.9],
  [TOWER.x0, TOWER.x1, WEST_PORCH.back, EAST_PORCH.back, 20.3],
  [NORTH.x0, NORTH.x1, NORTH.z0, NORTH.z1, 14.5],
  [FRONT.x0, FRONT.x1, FRONT.z0, FRONT.z1, 13.3],
  [SOUTH.x0, SOUTH.x1, SOUTH.z0, CORNER.z0, 18.6],
  [CORNER_PORCH.x1, SOUTH.x1, CORNER.z0, SOUTH.z1, 18.6],
  [SHOULDER.x0, SHOULDER.x1, SHOULDER.z0, SHOULDER.z1, 15],
];
// The covered places: [x0, x1, z0, z1, underside, top]
const COVERS = [
  [TOWER.x0, TOWER.x1, WEST_PORCH.front, WEST_PORCH.back, WEST_PORCH.ceiling, 17.1],
  [TOWER.x0, TOWER.x1, EAST_PORCH.back, EAST_PORCH.front, EAST_PORCH.ceiling, 17.1],
  [ARCADE.x0, ARCADE.x1, ARCADE.back, ARCADE.front, ARCADE.ceiling, 6.1],
  [CORNER.x0, CORNER.x1, CORNER.z0, CORNER.z1, CORNER_PORCH.ceiling, 17.8],
  [NORTH_PORCH.back, NORTH_PORCH.front, NORTH_PORCH.z0, NORTH_PORCH.z1, NORTH_PORCH.ceiling, 6.6],
];

// What is left of a wall from a0 to a1 between its open arches
function between(a0, a1, openings) {
  const list = [];
  let start = a0;
  for (const o of [...openings].sort((p, q) => p.a - q.a)) { list.push([start, o.a - o.w / 2]); start = o.a + o.w / 2; }
  return [...list, [start, a1]];
}

function collision(b) {
  const T = TOWER, W = WEST_PORCH, E = EAST_PORCH, A = ARCADE, C = CORNER, P = CORNER_PORCH, N = NORTH_PORCH, Y = YARD, K = COURT, solids = [];
  const add = (x0, x1, z0, z1, top, bottom = -Infinity) => solids.push(boxSolid(b, x0, x1, z0, z1, bottom, top));
  for (const [x0, x1, z0, z1, top] of MASSES) add(x0, x1, z0, z1, top);
  for (const [x0, x1, z0, z1, under, top] of COVERS) add(x0, x1, z0, z1, top, under);
  for (const [l, r] of between(T.x0, T.x1, WEST_ARCHES)) add(l, r, W.front, W.inner, W.ceiling);
  for (const [l, r] of [[T.x0, W.x0], [W.x1, T.x1]]) add(l, r, W.inner, W.back, W.ceiling);
  for (const [l, r] of between(T.x0, T.x1, EAST_ARCHES)) add(l, r, E.inner, E.front, E.ceiling);
  add(E.x1, T.x1, E.back, E.inner, E.ceiling);
  for (const [l, r] of between(E.back, E.inner, [LINK])) add(T.x0, E.x0, l, r, E.ceiling);
  for (const [l, r] of ARCADE_PIERS) add(l, r, A.inner, A.front, A.ceiling);
  for (const i of LOW_WALLS) add(ARCADE_PIERS[i][1], ARCADE_PIERS[i + 1][0], -334.545, -334.145, 0.85);
  // Corner porch: the wall beside the shoulder, the front wall's two ends, the corner pier, the north pier
  const [near, far] = between(P.z0, P.z1, [CORNER_SOUTH]), [pier, last] = between(C.x0, C.x1, [CORNER_EAST]);
  add(C.x0, P.x1, C.z0, P.z0, P.ceiling);
  for (const [l, r] of [near, far]) add(C.x0, P.x0, l, r, P.ceiling);
  for (const [l, r] of [pier, last]) add(l, r, P.z1, C.z1, P.ceiling);
  add(P.x1, C.x1, SOUTH.z1, P.z1, P.ceiling); // behind the north pier, or a narrow slot would stay open
  for (const [l, r] of between(N.z0, N.z1, [PORCH_ARCH, ...PORCH_SLOTS])) add(N.inner, N.front, l, r, N.ceiling);
  for (const [l, r] of [[N.z0, N.in0], [N.in1, N.z1]]) add(N.back, N.inner, l, r, N.ceiling);
  // The yard's walls, closed across their gates
  add(Y.x0, K.x0, Y.z0, Y.z1, Y.top);
  add(K.x0, Y.x1, Y.z0, K.z0, Y.top);
  add(K.x0, Y.x1, K.z1, Y.z1, Y.top);
  return solids;
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Interactive Media Building, ${name}`, from, to, 0, kind);
  const pier = (WEST_ARCHES[0].a + WEST_ARCHES[0].w / 2 + WEST_ARCHES[1].a - WEST_ARCHES[1].w / 2) / 2;
  return [
    ...WEST_ARCHES.map(({ a }, i) => go(`west porch arch ${i + 1}`, [a, WEST_PORCH.front - 1.3], [a, -357.0])),
    ...EAST_ARCHES.map(({ a }, i) => go(`east porch arch ${i + 1}`, [a, EAST_PORCH.front + 1.3], [a, -335.9])),
    go('east porch into the arcade', [229.5, LINK.a], [225.5, LINK.a]),
    go('along the arcade', [226, -336.0], [207.5, -336.0]),
    ...ARCADE_ARCHES.filter((_, i) => !LOW_WALLS.includes(i)).map(({ a }, i) => go(`arcade open bay ${i + 1}`, [a, ARCADE.front + 1.2], [a, -336.0])),
    go('corner porch, south arch', [CORNER.x0 - 1.2, CORNER_SOUTH.a], [190.5, CORNER_SOUTH.a]),
    go('corner porch, east arch', [CORNER_EAST.a, CORNER.z1 + 1.2], [CORNER_EAST.a, -335.5]),
    go('north porch arch', [NORTH_PORCH.front + 1.3, PORCH_ARCH.a], [257.25, PORCH_ARCH.a]),
    ...PORCH_SLOTS.map(({ a }, i) => go(`north porch side opening ${i + 1}`, [NORTH_PORCH.front + 1.3, a], [257.25, a])),
    go('west porch pier', [pier, WEST_PORCH.front - 1.2], [pier, -357.2], 'blocked'),
    go('south yard gate', [YARD.x0 - 1, YARD_ARCHES[0].a], [COURT.x0 + 1, YARD_ARCHES[0].a], 'blocked'),
    go('low arcade wall', [ARCADE_ARCHES[3].a, ARCADE.front + 1.2], [ARCADE_ARCHES[3].a, -336.0], 'blocked'),
  ];
}

export function buildInteractiveMedia({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  tower(b);
  middleWest(b);
  arcade(b);
  southBlock(b);
  yard(b);
  cornerTower(b);
  northWing(b);
  northPorch(b);
  roofs(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z)), box = ([x0, x1, z0, z1]) => scene(rectangle(x0, x1, z0, z1));
  return {
    height: 20.3,
    collision: collision(b),
    // The solid masses' ground plan first, so no surveyed tree stands inside; then real heights, the
    // terrace, and the undersides of the covered places. Nothing over the yard
    roofs: [
      ...MASSES.map((m) => ({ height: 0.1, ring: box(m) })),
      ...MASSES.map((m) => ({ height: m[4], ring: box(m) })),
      { height: 5.4, ring: box(COVERS[2]) },
      ...COVERS.map((c) => ({ height: c[4], ring: box(c) })),
    ],
    ceilings: COVERS.map((c) => ({ height: c[4], ring: box(c) })),
    paved: [...COVERS.map(box), box([COURT.x0, COURT.x1, COURT.z0, COURT.z1])], // no grass or trees on these floors
    passages: passages(b),
    minimap: [scene(FOOTPRINT)],
  };
}
