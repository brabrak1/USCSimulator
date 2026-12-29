// Leventhal School of Accounting (USC code ACC): a three-story brick hall whose
// west front has a cast-stone center with three stepped arches between two
// gabled wings, and a taller gabled block in the middle of the east side. A raised
// concrete walkway joins its third floor to Bridge Hall. What the numbers rest on:
//   * measured: the plan and the jambs of the arches (USC's footprint turned onto
//     the campus grid, jogs of 0.15 m or less dropped), the entrance points and
//     so both ends of the walkway, and the roof heights (LiDAR);
//   * read off photographs (reference/building-photos/usc-ACC and usc-BRI): every
//     opening, band and step, good to about 0.5 m. The 3.48 m bays are firmer.
// The roofs reconcile three sources. An aerial photograph shows a flat grey U: a
// strip across the building and an arm along both sides of the center block.
// LiDAR gives each range's outer slope and crest. Two street photographs show
// full gables at the west ends of the wings. So the wings are full gables only
// as far back as the strip; behind that the outer slope ends at its crest with an
// upright wall down to the flat roof. The west link keeps LiDAR's short inner
// slope, as the aerial shows 7 m of tile there and only 4.5 m on the ranges.
// Guesses:
//   * that upright wall and its stone; the full gable over the last 2.5 m of the
//     north range; the roofs' overhangs, and gravel on the flat roof;
//   * the lower southeast corner is from a photograph; LiDAR reads 14 to 16 m there;
//   * the depth and full width of the west steps; the doors' width; the glazing's panes;
//   * the lettering after "ELAINE AND KE", and the two outer pairs of windows over it;
//   * seven small blind arches under each west gable (6 to 8); the lattice's pattern;
//   * round heads on the north side's ground floor and in the two western south bays;
//   * the center block's second and third floors to the east;
//   * the walkway's twin posts and their size, its parapets' thickness and its rail.
// Left out: the ramp before the south wing, basement windows, a possible chimney,
// and the yard and shed to the east. The interior is closed: every door is shut.
import { Builder, rectangle } from './kit.js';
import { wall, openingOutline } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const STONE = 'castStone', PALE = 'limestone', BRICK = 'brick', DARK = 'darkFrame';

// ---------- plan and heights ----------
// Campus-grid meters: x toward campus north, z toward campus east.
const WEST = 43.32, FRONT = 43.86, EAST = 79.55; // the wings' west faces, the stone center between them, the corners' east faces
const EAVE = 14.0, CREST = 15.7; // the two ranges
const NORTH = { side: 1, out: -125.67, in: -135.13, ridge: -130.4, end: EAST };
const SOUTH = { side: -1, out: -159.8, in: -150.42, ridge: -155.11, end: 74.8 };
const LINK = { crest: 47.95, top: 15.4, back: 50.5 }; // back: where the flat roof starts
const CENTER = { x0: -150.76, x1: -134.61, z0: 57.5, z1: 79.84, eave: 16.0, ridge: 18.9 };
const MIDDLE = (CENTER.x0 + CENTER.x1) / 2, HALF = (CENTER.x1 - CENTER.x0) / 2;
const LOW = { eave: 9.1, top: 12.3 }; // the southeast corner: a lean-to against the center block
const RETURN = 77.0; // the north range is a full gable again from here to its east end

const rangeRoof = (r, x) => CREST - ((CREST - EAVE) / Math.abs(r.out - r.ridge)) * Math.abs(x - r.ridge);
const centerRoof = (d) => CENTER.ridge - ((CENTER.ridge - CENTER.eave) / HALF) * Math.abs(d);
const lowRoof = (x) => LOW.eave + ((LOW.top - LOW.eave) * (x - SOUTH.out)) / (CENTER.x0 - SOUTH.out);
const linkRoof = (z) => EAVE + ((LINK.top - EAVE) * (z - FRONT)) / (LINK.crest - FRONT);

const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under an opening
const TILE_EDGE = 0.18; // thickness of the roofs at their edge
const TUCK = 0.08; // walls end this far below the tiles, inside that thickness
const OVER = 0.35, GABLE = 0.25; // how far the roofs pass the walls, at eaves and at gable ends
const BASE = { y0: START, y1: 0.95, out: 0.04 };

// ---------- the entrance ----------
// Three arches, each stepped back in three layers. w: width; t: meters behind the front
const ARCHES = [-137.915, -142.775, -147.635];
const FLOOR = 0.9, SPRING = 6.0;
const LAYERS = [{ w: 4.03, t: 0 }, { w: 3.58, t: 0.23 }, { w: 2.71, t: 0.56 }], GLASS = 0.74;
const crown = (w) => SPRING + w / 2;
const TRANSOM = [3.2, 4.1];
const STONE_TOP = 10.3;
// Five risers of 0.18 m: the landing is the top step. The slope walked on starts one
// tread before the lowest step, so it touches the front edge of every step.
const STEPS = { landing: 42.5, risers: 5, run: 0.35 };
const FOOT = STEPS.landing - STEPS.run * (STEPS.risers - 1), RAMP = FOOT - STEPS.run;

// ---------- the long sides ----------
const BAYS = [45.65, 49.15, 52.65, 56.1, 59.6, 63.1, 66.55, 70.05, 73.5], DOOR_BAY = 77.0;
const PIER = { x: -160.43, z0: 60.67, z1: 61.85, top: 13.65 };
const WALKWAY = { x0: -173.25, x1: SOUTH.out, z0: 57.0, z1: 59.1, soffit: 7.8, floor: 8.9, top: 9.7, rail: 10.2, side: 0.2, door: 58.0 };
const POSTS = [-169.3, -164.8].flatMap((x) => [57.35, 58.75].map((z) => [x, z])), POST = 0.25; // half their width

// ---------- openings (`on`: their center, a campus-grid coordinate) ----------
const sash = (on, w, y0, y1, across, up, more) => ({ depth: 0.2, fill: 'glass', barLayer: 'frame', barWidth: 0.025, on, w, y: y0, h: y1 - y0, bars: { across, up }, ...more });
const arched = (on, w, y0, y1, up) => sash(on, w, y0, y1, 4, up, { arch: 'round', fill: 'glassLight', frame: 0.2, frameLayer: 'heritageBrick' });

// ---------- helpers ----------
// The two ends of a wall, left to right as seen from outside
const facingWest = (xa, xb, z) => [[Math.max(xa, xb), z], [Math.min(xa, xb), z]];
const facingEast = (xa, xb, z) => [[Math.min(xa, xb), z], [Math.max(xa, xb), z]];
const facingSide = (side, x, za, zb) => (side > 0 ? [[x, zb], [x, za]] : [[x, za], [x, zb]]); // za < zb; side 1 looks north

const axisOf = ([from, to]) => (from[0] === to[0] ? 1 : 0); // the coordinate that changes along a wall
const along = (run, on) => Math.abs(on - run[0][axisOf(run)]); // meters from the wall's left end

// A wall's own axes: x along it from its left end, z out of it
const face = (b, [from, to]) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);

// A flat convex shape on a wall. points: [[along, y], ...]; out: meters in front of the wall
function flatShape(f, layer, points, out = 0) {
  const p = ([s, y]) => [s, y, out, s, y];
  for (let i = 1; i < points.length - 1; i++) f.tri(layer, p(points[0]), p(points[i]), p(points[i + 1]), [0, 0, 1]);
}
const plate = (f, layer, s0, s1, y0, y1, out) => flatShape(f, layer, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], out);
// The same for a wall along x, its points given as [x, y]
const shapeOn = (b, layer, run, points) => flatShape(face(b, run), layer, points.map(([x, y]) => [along(run, x), y]));

const clad = (b, layer, run, y0, y1, openings = []) => wall(b, layer, ...run, y0, y1, openings.map((o) => ({ reveal: layer, ...o, at: along(run, o.on) })));

// A band standing `out` proud of a wall. lo and hi: how much further it runs at the
// end with the lower and the higher coordinate; cut: a gap in it, for a door
function band(b, layer, run, { y0, y1, out }, { lo = 0, hi = 0, cut = null } = {}) {
  const [from, to] = run, axis = axisOf(run);
  const a0 = Math.min(from[axis], to[axis]) - lo, a1 = Math.max(from[axis], to[axis]) + hi;
  const outward = axis === 0 ? Math.sign(to[0] - from[0]) : Math.sign(from[1] - to[1]);
  const w = from[1 - axis], t0 = Math.min(w, w + outward * out), t1 = Math.max(w, w + outward * out);
  const skip = axis === 0 ? (outward > 0 ? 'back' : 'front') : outward > 0 ? 'left' : 'right';
  for (const [a, c] of cut ? [[a0, cut[0]], [cut[1], a1]] : [[a0, a1]]) {
    b.box(layer, ...(axis === 0 ? [a, c, y0, y1, t0, t1] : [t0, t1, y0, y1, a, c]), { skip, bottom: true });
  }
}

// What is left of a convex shape on the side of a line where nx s + ny y <= limit
function cutBy(points, nx, ny, limit) {
  const out = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], a = nx * p[0] + ny * p[1] - limit, c = nx * q[0] + ny * q[1] - limit;
    if (a <= 0) out.push(p);
    if (a * c < 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - c), p[1] + ((q[1] - p[1]) * a) / (a - c)]);
  });
  return out;
}

// The patterned brick: thin diagonal strips both ways over a rectangle, cut off at its edges
function lattice(f, s0, s1, y0, y1, { pitch = 0.8, width = 0.07, out = 0.02 } = {}) {
  const n = Math.SQRT1_2, step = pitch * n, shape = [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
  for (const ny of [n, -n]) {
    const zero = (n * (s0 + s1) + ny * (y0 + y1)) / 2, reach = (n * (s1 - s0 + y1 - y0)) / 2;
    for (let k = Math.ceil(-reach / step); k * step <= reach; k++) {
      const c = zero + k * step;
      flatShape(f, 'heritageBrick', cutBy(cutBy(shape, n, ny, c + width / 2), -n, -ny, width / 2 - c), out);
    }
  }
}

// The brick triangle over an end wall, with a band `depth` deep under its slopes.
// top: the roof's height at a distance from the middle; f: the wall's own axes
function gable(f, middle, half, top, layer, depth, out) {
  const high = (d) => top(d) - TUCK, low = (d) => top(d) - depth;
  flatShape(f, BRICK, [[middle - half, high(half)], [middle + half, high(half)], [middle, high(0)]]);
  for (const way of [-1, 1]) {
    const s = middle + way * half;
    f.quad(layer, [middle, low(0), out], [s, low(half), out], [s, high(half), out], [middle, high(0), out], [0, 0, 1]);
    f.quad(layer, [middle, low(0), 0], [s, low(half), 0], [s, low(half), out], [middle, low(0), out], [0, -1, 0]);
    f.quad(layer, [s, low(half), 0], [s, low(half), out], [s, high(half), out], [s, high(half), 0], [way, 0, 0]);
  }
}

// ---------- the west front ----------
function stoneCenter(b) {
  const run = facingWest(NORTH.in, SOUTH.in, FRONT), f = face(b, run);
  clad(b, STONE, run, START, STONE_TOP, ARCHES.map((on) => ({ on, y: FLOOR, w: LAYERS[0].w, h: crown(LAYERS[0].w) - FLOOR, arch: 'round', depth: LAYERS[1].t, fill: null })));
  clad(b, BRICK, run, STONE_TOP, EAVE - TUCK, ARCHES.flatMap((x) => [x - 0.85, x + 0.85].map((on) => sash(on, 1.4, 10.5, 12.2, 4, 3))));
  band(b, STONE, run, { y0: 13.3, y1: 13.76, out: 0.15 }); // its top just under the eave
  // In two pieces, as every sign has the same number of pixels
  b.sign('ELAINE AND KENNETH LEVENTHAL', [-136.7, FRONT], [-143.2, FRONT], 9.75, 10.17, '#3A3F45', true);
  b.sign('SCHOOL OF ACCOUNTING', [-143.45, FRONT], [-148.1, FRONT], 9.75, 10.17, '#3A3F45', true);
  ARCHES.forEach((x, i) => arch(f, along(run, x), i === 1));

  const long = NORTH.in - SOUTH.in, deep = FRONT - STEPS.landing;
  f.box(PALE, 0, long, 0, FLOOR, 0, deep, { skip: 'back' });
  f.stairs(PALE, 0, long, deep, (FLOOR * (STEPS.risers - 1)) / STEPS.risers, { steps: STEPS.risers - 1, run: STEPS.run });
}

// The layers of one arch behind the front wall (which cuts the first), and its glazing. s: its middle
function arch(f, s, doors) {
  const outline = (w, y = FLOOR) => openingOutline({ at: s, y, w, h: crown(w) - y, arch: 'round' });
  LAYERS.forEach(({ w, t }, k) => {
    if (!k) return;
    const outer = outline(LAYERS[k - 1].w), inner = outline(w), back = LAYERS[k + 1]?.t ?? GLASS, center = (FLOOR + crown(w)) / 2;
    inner.forEach((p, i) => {
      const j = (i + 1) % inner.length, q = inner[j], at = ([a, y], d) => [a, y, -d];
      if (i > 0) f.quad(STONE, at(p, t), at(outer[i], t), at(outer[j], t), at(q, t), [0, 0, 1]);
      f.quad(STONE, at(p, t), at(q, t), at(q, back), at(p, back), [s - (p[0] + q[0]) / 2, center - (p[1] + q[1]) / 2, 0]); // jambs, soffit, and the floor (i = 0)
    });
  });

  const { w } = LAYERS.at(-1), half = w / 2, glass = -GLASS, bars = glass + 0.04, thin = 0.025;
  const [low, high] = TRANSOM;
  const upright = (d, y0, y1, wide = thin) => plate(f, DARK, s + d - wide, s + d + wide, y0, y1, bars);
  const level = (d0, d1, y, wide = thin) => plate(f, DARK, s + d0, s + d1, y - wide, y + wide, bars);
  const panes = [1, 2, 3, 4].map((i) => (i / 5) * w - half);
  flatShape(f, 'glassLight', outline(w, high), glass);
  plate(f, 'glassLight', s - half, s + half, FLOOR, low, glass);
  f.box(DARK, s - half, s + half, low, high, glass, glass + 0.08, { skip: 'back left right', bottom: true });
  for (const d of panes) upright(d, high, SPRING + Math.sqrt(half * half - d * d) - 0.03);
  for (const y of [(high + SPRING) / 2, SPRING]) level(-half, half, y);
  if (doors) {
    const leaf = 0.95; // shut double doors, and a narrow light at each side
    for (const d of [-leaf, leaf]) upright(d, FLOOR, low, 0.05);
    upright(0, FLOOR, low, 0.07);
    level(-leaf, leaf, FLOOR + 0.12, 0.12);
    level(-leaf, leaf, low - 0.07, 0.07);
  } else {
    for (const d of panes) upright(d, FLOOR, low);
    for (const i of [1, 2, 3]) level(-half, half, FLOOR + ((low - FLOOR) * i) / 4);
  }
}

function wingFront(b, r) {
  const run = facingWest(r.out, r.in, WEST), f = face(b, run), half = Math.abs(r.out - r.ridge), middle = along(run, r.ridge), long = along(run, run[1][0]);
  const windows = [2.1, 0, -2.1].map((d) => sash(r.ridge + d, 1.4, 1.7, 3.95, 5, 5));
  const blind = [-3, -2, -1, 0, 1, 2, 3].map((d) => ({ on: r.ridge + d, w: 0.6, y: 12.85, h: 0.9, arch: 'round', depth: 0.1, fill: BRICK }));
  clad(b, BRICK, run, START, EAVE - TUCK, [...windows, ...blind]);
  band(b, STONE, run, BASE, r.side > 0 ? { hi: BASE.out } : { lo: BASE.out });
  band(b, STONE, facingWest(r.ridge + 3.0, r.ridge - 3.0, WEST), { y0: 3.95, y1: 4.55, out: 0.04 }); // over the three windows only (photo 4)
  // The toothed course
  band(b, PALE, run, { y0: 5.6, y1: 5.8, out: 0.1 });
  const teeth = Math.round(long / 0.32);
  for (let i = 0; i < teeth; i++) {
    const s = ((i + 0.5) * long) / teeth;
    f.box(PALE, s - 0.08, s + 0.08, 5.4, 5.6, 0, 0.08, { skip: 'back top', bottom: true });
  }
  lattice(f, middle - 3.2, middle + 3.2, 6.1, 12.5);
  gable(f, middle, half, (d) => rangeRoof(r, r.ridge + d), STONE, 0.5, 0.1);
  clad(b, BRICK, facingSide(-r.side, r.in, WEST, FRONT), START, EAVE - TUCK); // the corner by which the wing stands forward
}

// ---------- the long sides ----------
function longSide(b, r) {
  const south = r.side < 0, x = r.out, main = facingSide(r.side, x, WEST, r.end);
  const upper = (z) => !(south && z === 59.6); // the walkway lands beside this bay
  const openings = [
    ...BAYS.map((z, i) => (i < 2 ? sash(z, 1.4, 1.7, 3.9, 4, 4) : arched(z, 1.8, 1.45, 4.4, 4))),
    ...BAYS.filter(upper).flatMap((z) => [sash(z, 1.7, 5.8, 8.2, 4, 4), sash(z, 1.5, 9.9, 11.8, 4, 3)]),
  ];
  const entry = [
    { on: DOOR_BAY, w: 1.0, y: 0, h: 2.1, depth: 0.12, fill: 'door' },
    arched(DOOR_BAY, 1.9, 2.5, 4.5, 2),
    sash(DOOR_BAY, 0.95, 6.2, 8.2, 2, 4),
  ];
  if (south) {
    const w = WALKWAY;
    clad(b, BRICK, main, START, EAVE - TUCK, [...openings, { on: w.door, w: 1.0, y: w.floor, h: 2.2, depth: 0.12, fill: 'door' }]);
    clad(b, BRICK, facingSide(r.side, x, r.end, EAST), START, LOW.eave - TUCK, entry);
  } else {
    clad(b, BRICK, main, START, EAVE - TUCK, [...openings, ...entry, sash(DOOR_BAY, 1.5, 9.9, 11.8, 4, 3)]);
  }
  band(b, STONE, facingSide(r.side, x, WEST, EAST), BASE, { cut: [DOOR_BAY - 0.5, DOOR_BAY + 0.5] });
  band(b, STONE, facingSide(r.side, x, DOOR_BAY - 0.75, DOOR_BAY + 0.75), { y0: 2.1, y1: 2.5, out: 0.08 }); // the panel over the door
  if (!south) return;
  b.box(BRICK, PIER.x, x, START, PIER.top, PIER.z0, PIER.z1, { skip: 'right' });
  b.box(STONE, PIER.x - BASE.out, x, START, BASE.y1, PIER.z0 - BASE.out, PIER.z1 + BASE.out, { skip: 'right' });
  for (const [z, top] of [[64.8, 13.75], [71.7, 13.75], [79.4, 8.85]]) b.box('copper', x - 0.12, x, 0, top, z - 0.06, z + 0.06, { skip: 'right top' });
}

// ---------- the center block, and the east front ----------
function eastSide(b) {
  const c = CENTER, top = c.eave - TUCK, foot = EAVE - 0.05;
  // Its sides above the flat roof and the low corner, and the short pieces by which it stands out at the east
  clad(b, BRICK, facingSide(1, c.x1, c.z0, EAST), foot, top);
  clad(b, BRICK, facingSide(-1, c.x0, c.z0, SOUTH.end), foot, top);
  clad(b, BRICK, facingSide(-1, c.x0, SOUTH.end, EAST), LOW.top - TUCK, top);
  for (const [side, x] of [[1, c.x1], [-1, c.x0]]) {
    const run = facingSide(side, x, EAST, c.z1);
    clad(b, BRICK, run, START, top);
    band(b, STONE, run, BASE, { lo: -BASE.out });
  }
  const west = facingWest(c.x0, c.x1, c.z0);
  clad(b, BRICK, west, foot, top);
  gable(face(b, west), HALF, HALF, centerRoof, PALE, 0.35, 0.08);

  const run = facingEast(c.x0, c.x1, c.z1), rows = [[1.6, 4.6, 5], [5.9, 8.4, 4], [9.5, 12.0, 4], [13.0, 15.0, 3]];
  clad(b, BRICK, run, START, top, [-136.5, -139.6, -142.7, -145.8, -148.9].flatMap((x) => rows.map(([y0, y1, up]) => sash(x, 1.5, y0, y1, 4, up))));
  band(b, STONE, run, BASE, { lo: BASE.out, hi: BASE.out });
  gable(face(b, run), HALF, HALF, centerRoof, PALE, 0.35, 0.08);

  // The corners: the north one under the end of its range's gable, the south one under the lean-to
  const ne = facingEast(c.x1, NORTH.out, EAST), se = facingEast(SOUTH.out, c.x0, EAST), square = EAVE - TUCK;
  clad(b, BRICK, ne, START, square, [sash(-129.9, 0.95, 1.2, 3.0, 2, 4)]);
  shapeOn(b, BRICK, ne, [[c.x1, square], [NORTH.out, square], [NORTH.ridge, CREST - TUCK], [c.x1, rangeRoof(NORTH, c.x1) - TUCK]]);
  band(b, STONE, ne, BASE, { hi: BASE.out });
  clad(b, BRICK, se, START, LOW.eave - TUCK, [sash(-155.6, 0.95, 1.2, 3.0, 2, 4)]);
  shapeOn(b, BRICK, se, [[SOUTH.out, LOW.eave - TUCK], [c.x0, LOW.eave - TUCK], [c.x0, LOW.top - TUCK]]);
  band(b, STONE, se, BASE, { lo: BASE.out });

  // The end of the south range over the lean-to: its half gable, and beside it the edge of the flat roof
  const end = facingEast(SOUTH.out, c.x0, SOUTH.end), over = (x) => lowRoof(x) - 0.1;
  shapeOn(b, BRICK, end, [[SOUTH.out, over(SOUTH.out)], [SOUTH.ridge, over(SOUTH.ridge)], [SOUTH.ridge, CREST - TUCK], [SOUTH.out, square]]);
  shapeOn(b, BRICK, end, [[SOUTH.ridge, over(SOUTH.ridge)], [c.x0, over(c.x0)], [c.x0, EAVE], [SOUTH.ridge, EAVE]]);
}

// ---------- roofs ----------
// One slope of a tile roof, with stone closing its underside, its eave and its
// ends. axis: the way the ridge runs ('x' or 'z'), from a0 to a1; low and high:
// [the other coordinate, y] at the eave and at the ridge; closed: which ends to close.
function slope(b, axis, a0, a1, [cLow, yLow], [cHigh, yHigh], closed = [true, true]) {
  const p = (a, c, y, v = 0) => (axis === 'z' ? [c, y, a, a, v] : [a, y, c, a, v]);
  const n = (da, dy, dc) => (axis === 'z' ? [dc, dy, da] : [da, dy, dc]);
  const out = Math.sign(cLow - cHigh), long = Math.hypot(cLow - cHigh, yHigh - yLow), t = TILE_EDGE;
  b.quad('roof', p(a0, cLow, yLow, -long), p(a1, cLow, yLow, -long), p(a1, cHigh, yHigh), p(a0, cHigh, yHigh), n(0, 1, out));
  b.quad(STONE, p(a0, cLow, yLow - t), p(a1, cLow, yLow - t), p(a1, cHigh, yHigh - t), p(a0, cHigh, yHigh - t), n(0, -1, -out));
  b.quad(STONE, p(a0, cLow, yLow - t), p(a1, cLow, yLow - t), p(a1, cLow, yLow), p(a0, cLow, yLow), n(0, 0, out));
  [[a0, -1], [a1, 1]].forEach(([a, way], i) => {
    if (closed[i]) b.quad(STONE, p(a, cLow, yLow - t), p(a, cLow, yLow), p(a, cHigh, yHigh), p(a, cHigh, yHigh - t), n(way, 0, 0));
  });
}

function roofs(b) {
  const c = CENTER, sunk = EAVE - 0.02;
  for (const r of [NORTH, SOUTH]) {
    const s = r.side, crest = [r.ridge, CREST], at = (x) => [x, rangeRoof(r, x)], slabEnd = r.end + GABLE;
    slope(b, 'z', WEST - GABLE, slabEnd, at(r.out + s * OVER), crest);
    // The wing's inner slope, back to the flat roof, and its end there
    slope(b, 'z', WEST - GABLE, LINK.back, at(r.in - s * OVER), crest, [true, false]);
    b.tri(STONE, [r.ridge, sunk, LINK.back], [r.ridge, CREST, LINK.back], [r.in, sunk, LINK.back], [0, 0, 1]);
    // Behind it the upright wall from the crest down to the flat roof; the tiles' own edge runs on over the end wall
    const [stop, edge] = s > 0 ? [RETURN, RETURN] : [r.end, slabEnd], y = CREST - TILE_EDGE;
    b.quad(STONE, [r.ridge, sunk, LINK.back], [r.ridge, sunk, stop], [r.ridge, y, stop], [r.ridge, y, LINK.back], [-s, 0, 0]);
    b.quad(STONE, [r.ridge, y, LINK.back], [r.ridge, y, edge], [r.ridge, CREST, edge], [r.ridge, CREST, LINK.back], [-s, 0, 0]);
  }
  // The north range's full gable at its east end, against the center block
  const inner = [c.x1, rangeRoof(NORTH, c.x1)];
  slope(b, 'z', RETURN, EAST + GABLE, inner, [NORTH.ridge, CREST], [false, true]);
  b.quad(STONE, [inner[0], sunk, RETURN], [NORTH.ridge, sunk, RETURN], [NORTH.ridge, CREST, RETURN], [...inner, RETURN], [0, 0, -1]);

  // The west link. Both slopes run on under the wings' roofs, which cut them off along the valleys
  const [x0, x1] = [SOUTH.ridge + 0.7, NORTH.ridge - 0.7], top = [LINK.crest, LINK.top], open = [false, false];
  slope(b, 'x', x0, x1, [FRONT - OVER, linkRoof(FRONT - OVER)], top, open);
  slope(b, 'x', x0, x1, [LINK.back, EAVE], top, open);

  // The flat U
  b.flat('gravel', rectangle(SOUTH.ridge, NORTH.ridge, LINK.back, c.z0), EAVE);
  b.flat('gravel', rectangle(c.x1, NORTH.ridge, c.z0, RETURN), EAVE);
  b.flat('gravel', rectangle(SOUTH.ridge, c.x0, c.z0, SOUTH.end), EAVE);

  // The center block and the low corner
  for (const way of [-1, 1]) slope(b, 'z', c.z0 - GABLE, c.z1 + GABLE, [MIDDLE + way * (HALF + OVER), centerRoof(HALF + OVER)], [MIDDLE, c.ridge]);
  slope(b, 'z', SOUTH.end, EAST + GABLE, [SOUTH.out - OVER, lowRoof(SOUTH.out - OVER)], [c.x0, LOW.top]);
}

// ---------- the raised walkway to Bridge Hall ----------
// It stands outside both buildings' outlines and ends flat against Bridge Hall's
// north wall. Nothing leads up to it, so its deck is no place to stand.
function walkway(b) {
  const w = WALKWAY, layer = 'lawConcrete';
  b.box(layer, w.x0, w.x1, w.soffit, w.floor, w.z0, w.z1, { skip: 'right', bottom: true });
  for (const [z0, z1] of [[w.z0, w.z0 + w.side], [w.z1 - w.side, w.z1]]) {
    b.box(layer, w.x0, w.x1, w.floor, w.top, z0, z1, { skip: 'right' });
    const z = (z0 + z1) / 2, spans = 7;
    b.box(DARK, w.x0, w.x1, w.rail - 0.08, w.rail, z - 0.04, z + 0.04, { skip: 'left right', bottom: true });
    for (let i = 0; i <= spans; i++) {
      const x = w.x0 + 0.1 + ((w.x1 - w.x0 - 0.2) * i) / spans;
      b.box(DARK, x - 0.025, x + 0.025, w.top, w.rail - 0.08, z - 0.025, z + 0.025, { skip: 'top' });
    }
  }
  for (const [x, z] of POSTS) b.box(layer, x - POST, x + POST, START, w.soffit, z - POST, z + POST, { skip: 'top' });
}

function walkwaySolids(b) {
  const w = WALKWAY;
  return [
    boxSolid(b, w.x0, w.x1, w.z0, w.z1, w.soffit, w.top),
    ...POSTS.map(([x, z]) => boxSolid(b, x - POST, x + POST, z - POST, z + POST, -Infinity, w.soffit)),
  ];
}

// ---------- walking ----------
// The outline of one arch's recess, stepping in with its layers, from north to south
function notch(x) {
  const north = LAYERS.flatMap(({ w, t }, k) => [[w / 2, t], [w / 2, LAYERS[k + 1]?.t ?? GLASS]]);
  return [...north.map(([d, t]) => [x + d, FRONT + t]), ...[...north].reverse().map(([d, t]) => [x - d, FRONT + t])];
}

// Closed blocks at the outer face of the walls, but for the three recesses, open as
// far as their glass. The roofs are blocked in three steps each.
function collision(b) {
  const c = CENTER, N = NORTH, S = SOUTH, L = LINK;
  const part = (from, to, i) => from + ((to - from) * i) / 3;
  const steps = (y0, y1, ring) => [0, 1, 2].map((i) => boxSolid(b, ...ring(i), part(y0, y1, i), part(y0, y1, i + 1)));
  return [
    ringSolid(b, [
      [N.out, WEST], [N.in, WEST], [N.in, FRONT], ...ARCHES.flatMap(notch), [S.in, FRONT], [S.in, WEST], [S.out, WEST],
      [S.out, S.end], [c.x0, S.end], [c.x0, c.z1], [c.x1, c.z1], [c.x1, EAST], [N.out, EAST],
    ], -Infinity, EAVE),
    ...ARCHES.flatMap((x) => LAYERS.map(({ w, t }, k) => boxSolid(b, x - w / 2, x + w / 2, FRONT + t, FRONT + (LAYERS[k + 1]?.t ?? GLASS), crown(w), EAVE))),
    boxSolid(b, S.out, c.x0, S.end, EAST, -Infinity, LOW.eave),
    boxSolid(b, PIER.x, S.out, PIER.z0, PIER.z1, -Infinity, PIER.top),
    boxSolid(b, c.x0, c.x1, c.z0, c.z1, EAVE, c.eave),
    ...steps(c.eave, c.ridge, (i) => [part(c.x0, MIDDLE, i), part(c.x1, MIDDLE, i), c.z0, c.z1]),
    ...steps(LOW.eave, LOW.top, (i) => [part(S.out, c.x0, i), c.x0, S.end, EAST]),
    ...steps(EAVE, L.top, (i) => [S.in, N.in, part(FRONT, L.crest, i), part(L.back, L.crest, i)]),
    ...[N, S].flatMap((r) => [
      ...steps(EAVE, CREST, (i) => [part(r.out, r.ridge, i), r.ridge, WEST, r.end]),
      ...steps(EAVE, CREST, (i) => [r.ridge, part(r.in, r.ridge, i), WEST, L.back]),
    ]),
    ...steps(EAVE, CREST, (i) => [N.ridge, part(c.x1, N.ridge, i), RETURN, EAST]),
    ...walkwaySolids(b),
  ];
}

function passages(b) {
  const inside = FRONT + GLASS - 0.42;
  return [
    // Up the steps: given at half their height, within a step of both ends
    ...ARCHES.map((x, i) => passage(b, `Accounting west steps and arch ${i + 1}`, [x, RAMP - 0.4], [x, inside], FLOOR / 2)),
    ...ARCHES.map((x, i) => passage(b, `Accounting glass in arch ${i + 1}`, [x, inside], [x, inside + 1.5], FLOOR, 'blocked')),
    passage(b, 'Accounting north door', [NORTH.out + 1.2, DOOR_BAY], [NORTH.out - 1.2, DOOR_BAY], 0, 'blocked'),
    passage(b, 'Accounting south door', [SOUTH.out - 1.2, DOOR_BAY], [SOUTH.out + 1.2, DOOR_BAY], 0, 'blocked'),
    passage(b, 'Under the walkway between Accounting and Bridge Hall', [-162.3, 54], [-162.3, 66]),
    passage(b, 'Between the twin posts of the walkway', [-167, 58.05], [-162.6, 58.05]),
  ];
}

export function buildAccounting({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  stoneCenter(b);
  for (const r of [NORTH, SOUTH]) {
    wingFront(b, r);
    longSide(b, r);
  }
  eastSide(b);
  roofs(b);
  walkway(b); // drop this line, walkwaySolids and the WALKWAY and POSTS entries below to leave it out

  const c = CENTER, N = NORTH, S = SOUTH, w = WALKWAY;
  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = (x0, x1, z0, z1) => scene(rectangle(Math.min(x0, x1), Math.max(x0, x1), z0, z1));
  const outline = scene([
    [N.out, WEST], [N.in, WEST], [N.in, FRONT], [S.in, FRONT], [S.in, WEST], [S.out, WEST],
    [S.out, EAST], [c.x0, EAST], [c.x0, c.z1], [c.x1, c.z1], [c.x1, EAST], [N.out, EAST],
  ]);
  const wide = LAYERS[0].w / 2, x = MIDDLE;
  return {
    height: c.ridge,
    collision: collision(b),
    walk: [
      // The recess floors, a little over the landing so no seam is left
      ...ARCHES.map((at) => ({ ring: box(at - wide, at + wide, FRONT - 0.1, FRONT + GLASS), y: FLOOR })),
      { ring: box(S.in, N.in, STEPS.landing, FRONT), y: FLOOR },
      { ring: box(S.in, N.in, RAMP, STEPS.landing + 0.05), ramp: { from: b.toScene(x, RAMP), to: b.toScene(x, STEPS.landing), y0: 0, y1: FLOOR } },
    ],
    ceilings: [{ ring: box(w.x0, w.x1, w.z0, w.z1), height: w.soffit }],
    // The whole footprint first, so no surveyed tree stands inside it, however short
    roofs: [
      { height: 0.1, ring: outline },
      { height: EAVE, ring: box(S.in, N.in, FRONT, c.z0) },
      { height: EAVE, ring: box(c.x1, N.out, WEST, N.end) }, { height: EAVE, ring: box(S.out, c.x0, WEST, S.end) },
      { height: LOW.eave, ring: box(S.out, c.x0, S.end, EAST) }, { height: c.eave, ring: box(c.x0, c.x1, c.z0, c.z1) },
      { height: w.soffit, ring: box(w.x0, w.x1, w.z0, w.z1) },
    ],
    paved: [box(S.in, N.in, FOOT, FRONT)], // no grass or trees through the steps
    passages: passages(b),
    minimap: [outline],
  };
}
