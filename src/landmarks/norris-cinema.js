// Eileen L. Norris Cinema Theatre (USC code NCT; the Kenneth and Eileen Norris
// Cinema Center): one tall storey of pebbled panels between pale piers, under a
// flat roof that reaches 1.9 m past the walls and, on the campus-west front, out
// over an open portico on four cross-shaped columns. Built from USC's footprint
// and entrance points, LiDAR roof heights and four street photographs (see
// LANDMARKS.md).
// Measured: the walls, the entrance recess, every pier and column and their
// cross-shaped plans, the doors' places.
// Read from photographs: the soffit (9.1 m) and the fascia's top (10.5 m; LiDAR
// gives 10.1 at the edges, 10.8 inside), the slots in the middle three bays of
// both long sides, and the copper lantern boxes (3.2 to 4.4 m), one in each
// notch of a pier's or column's cross.
// Guesses:
//   * the roof's overhang (1.9 m, give or take 0.4), the spacing, width and depth
//     of the soffit's ribs and coffers, the size and number of fascia squares;
//   * the slots' width, every door's size and look, the entrance's width, its
//     bars, and one group of three leaves across its three surveyed points;
//   * the whole campus-east end: blank panels and two narrow shut doors;
//   * a flat gravel roof with a copper rim, and all colors (by eye).
// Adjusted: at the corners the pier's flat part along the wall is 0.64 m long
// (0.7 surveyed), so that USC entrance 147 has room for its door.
// Left out: planters, equipment on the roof, a possible sunken part of the roof
// (LiDAR 7.1 m), the panels' speckle, the pictures inside the entrance's glass.
// Everything stands at y = 0 and all doors are shut.
import { Builder, rectangle } from './kit.js';
import { boxSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const PANEL = 'birnkrantPanel', STONE = 'limestone', COPPER = 'copper', ROOF = 'gravel';
const GLASS = 'glassLight', METAL = 'darkFrame', SEAM = 'black';
const COFFER = 'castStone'; // the coffers' ceilings, a little darker so the ribs show in the shade
const SQUARE = 'verdeMarble'; // the darker middles of the fascia's squares

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const SOFFIT = 9.1, COFFER_Y = 9.4; // the ribs' undersides, and the ceilings between them
const WALL_TOP = COFFER_Y + 0.02; // walls and piers end just inside the slab
const EDGE_TOP = 9.5, TOP = 10.5; // the pale slab edge, then the copper fascia

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const WALLS = { x0: 145.7, x1: 167.2, z0: -79.15, z1: -42.75 };
const RECESS = { x0: 151.9, x1: 160.8, z0: WALLS.z0, z1: -77.8 }; // the entrance, open to the portico
const SLAB = { x0: 143.8, x1: 169.1, z0: -86.1, z1: -40.85 };
const PORTICO = { x0: SLAB.x0, x1: SLAB.x1, z0: SLAB.z0, z1: WALLS.z0 };
const SIDE_PIERS = [-73.9, -68.8, -63.6, -58.4, -53.2, -48.05]; // z
const EAST_PIERS = [152.0, 161.1]; // x
const COLUMNS = [145.7, 151.75, 160.85, 166.95], COLUMN_Z = -84.2;

// Every pier and column is a cross 1.2 m across with arms 0.3 m thick. In a
// wall only the arm that points out of it shows in full.
const HALF = 0.6, ARM = 0.15; // half the cross, half an arm's thickness
const PROUD = 0.05, NIB = 0.44; // how far the arm along the wall and the arm out of it stand before the wall
const CORNER = { arm: 0.25, flat: 0.64 }; // at a corner: how far each arm reaches back from it along the wall
const LANTERN = { size: 0.42, out: 0.41, y0: 3.2, y1: 4.4 }; // 3 cm inside the arms' tips

// A wall's own measurements: `a` along it (the plan coordinate that changes), `o`
// out of it. turn: which way round its outline runs (see skirt).
const xFace = (x, s) => ({ at: (a, o = 0) => [x + s * o, a], out: [s, 0, 0], along: [0, 0, 1], turn: -s });
const zFace = (z, s) => ({ at: (a, o = 0) => [a, z + s * o], out: [0, 0, s], along: [1, 0, 0], turn: s });
const SOUTH = xFace(WALLS.x0, -1), NORTH = xFace(WALLS.x1, 1), WEST = zFace(WALLS.z0, -1), EAST = zFace(WALLS.z1, 1);
const ENTRANCE_WALL = zFace(RECESS.z1, -1);

// The outer corners, and the recess's two, which have the same piers
const CORNERS = [
  [WALLS.x0, WALLS.z0, -1, -1], [RECESS.x0, WALLS.z0, 1, -1], [RECESS.x1, WALLS.z0, -1, -1], [WALLS.x1, WALLS.z0, 1, -1],
  [WALLS.x0, WALLS.z1, -1, 1], [WALLS.x1, WALLS.z1, 1, 1],
];

// ---------- openings (a: their middle on the plan) ----------
const DOOR_TOP = 2.1;
const SLOTS = [-66.15, -60.95, -55.8].map((a) => ({ a, w: 1.9, top: SOFFIT, depth: 0.2, fill: slot }));
const EAST_DOORS = [146.96, 166.16].map((a) => ({ a, w: 0.78, top: DOOR_TOP, depth: 0.1, fill: plainDoor })); // USC entrances 146, 147
const ENTRANCE = { a: 156.35, w: 6.9, top: SOFFIT, depth: 0.15, fill: entrance };
const LEAVES = { mid: 156.32, w: 0.9, top: 2.3, band: 2.75 }; // three leaves, one for each of entrances 148, 2149, 2150

// ---------- walls ----------
// An upright rectangle on a face, `o` out from it
function rect(b, layer, f, a0, a1, y0, y1, o = 0) {
  const [x0, z0] = f.at(a0, o), [x1, z1] = f.at(a1, o);
  b.quad(layer, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], f.out);
}

// A stretch of flat wall with openings that start at the ground, in order along it
function panel(b, f, a0, a1, openings = []) {
  let start = a0;
  for (const { a, w, top, depth, fill } of openings) {
    const lo = a - w / 2, hi = a + w / 2;
    rect(b, PANEL, f, start, lo, START, WALL_TOP);
    rect(b, PANEL, f, lo, hi, top, WALL_TOP);
    for (const [p, way] of [[lo, 1], [hi, -1]]) { // the sides of the recess
      const [x0, z0] = f.at(p), [x1, z1] = f.at(p, -depth);
      b.quad(PANEL, [x0, START, z0], [x1, START, z1], [x1, top, z1], [x0, top, z0], f.along.map((v) => v * way));
    }
    const corner = (p, o) => { const [x, z] = f.at(p, o); return [x, top, z]; };
    b.quad(PANEL, corner(lo, 0), corner(hi, 0), corner(hi, -depth), corner(lo, -depth), [0, -1, 0]);
    fill(b, f, lo, hi, -depth);
    start = hi;
  }
  rect(b, PANEL, f, start, a1, START, WALL_TOP);
}

// A tall slot: a dark double door with glass above it, up to the soffit
function slot(b, f, lo, hi, o) {
  const mid = (lo + hi) / 2, bar = 0.07;
  rect(b, METAL, f, lo, hi, START, DOOR_TOP, o);
  rect(b, SEAM, f, mid - 0.015, mid + 0.015, START, DOOR_TOP, o + 0.015);
  rect(b, GLASS, f, lo, hi, DOOR_TOP, SOFFIT, o);
  for (const [a0, a1] of [[lo, lo + bar], [hi - bar, hi]]) rect(b, METAL, f, a0, a1, DOOR_TOP, SOFFIT, o + 0.03);
  for (const [y0, y1] of [[DOOR_TOP, DOOR_TOP + 0.12], [SOFFIT - bar, SOFFIT]]) rect(b, METAL, f, lo + bar, hi - bar, y0, y1, o + 0.03);
}

function plainDoor(b, f, lo, hi, o) {
  rect(b, METAL, f, lo, hi, START, DOOR_TOP, o);
}

// The main entrance: glass in dark metal, with the doors under a deep dark band
function entrance(b, f, lo, hi, o) {
  const { mid, w, top, band } = LEAVES, d0 = mid - 1.5 * w, d1 = mid + 1.5 * w, half = 0.05, t = o + 0.04;
  const upright = (a, y0, y1) => rect(b, METAL, f, a - half, a + half, y0, y1, t);
  const rail = (a0, a1, y0, y1) => rect(b, METAL, f, a0 + half, a1 - half, y0, y1, t);
  rect(b, GLASS, f, lo, hi, START, SOFFIT, o);
  rect(b, METAL, f, lo, hi, top, band, t);
  const below = [lo + half, d0, d0 + w, d1 - w, d1, hi - half], above = [lo + half, d0, mid, d1, hi - half];
  below.forEach((a, i) => {
    upright(a, START, top);
    if (i) rail(below[i - 1], a, START, 0.18);
    if (i >= 2 && i <= 4) rail(below[i - 1], a, 1.0, 1.06); // the leaves' push bars
  });
  above.forEach((a, i) => {
    upright(a, band, SOFFIT);
    if (!i) return;
    rail(above[i - 1], a, 5.85, 5.95);
    rail(above[i - 1], a, SOFFIT - 0.1, SOFFIT);
  });
}

function walls(b) {
  const { x0, x1, z0, z1 } = WALLS, end = CORNER.flat;
  // Wall is drawn only between the piers' flat parts
  const bays = (from, to, piers) => [from + end, ...piers.flatMap((p) => [p - HALF, p + HALF]), to - end];
  const run = (f, edges, openings) => {
    for (let i = 0; i < edges.length; i += 2) panel(b, f, edges[i], edges[i + 1], openings.filter((o) => o.a > edges[i] && o.a < edges[i + 1]));
  };
  for (const f of [SOUTH, NORTH]) run(f, bays(z0, z1, SIDE_PIERS), SLOTS);
  run(EAST, bays(x0, x1, EAST_PIERS), EAST_DOORS);
  panel(b, WEST, x0 + end, RECESS.x0 - end);
  panel(b, WEST, RECESS.x1 + end, x1 - end);
  // The recess: its two sides, behind the corner piers, and the entrance
  panel(b, xFace(RECESS.x0, 1), RECESS.z0 + end, RECESS.z1);
  panel(b, xFace(RECESS.x1, -1), RECESS.z0 + end, RECESS.z1);
  panel(b, ENTRANCE_WALL, RECESS.x0, RECESS.x1, [ENTRANCE]);
}

// ---------- piers, columns, lanterns ----------
// Upright faces along an open line of [x, z] points. turn: 1 when the outside is
// on the right of the way they run (x to the right, z toward the viewer), else -1.
function skirt(b, layer, points, turn, y0, y1) {
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i];
    b.quad(layer, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [(az - bz) * turn, 0, (bx - ax) * turn]);
  }
}

// A closed box between two opposite corners [x, z]
function block(b, layer, [xa, za], [xb, zb], y0, y1) {
  b.box(layer, Math.min(xa, xb), Math.max(xa, xb), y0, y1, Math.min(za, zb), Math.max(za, zb), { bottom: true });
}
const lantern = (b, p, q) => block(b, COPPER, p, q, LANTERN.y0, LANTERN.y1);

function pier(b, f, mid) {
  const plan = [[-HALF, 0], [-HALF, PROUD], [-ARM, PROUD], [-ARM, NIB], [ARM, NIB], [ARM, PROUD], [HALF, PROUD], [HALF, 0]];
  skirt(b, STONE, plan.map(([a, o]) => f.at(mid + a, o)), f.turn, START, WALL_TOP);
  for (const s of [-1, 1]) lantern(b, f.at(mid + s * ARM), f.at(mid + s * (ARM + LANTERN.size), LANTERN.out));
}

// sx, sz: the way out of the building at this corner
function cornerPier(b, [cx, cz, sx, sz]) {
  const at = (p, q) => [cx + sx * p, cz + sz * q], { arm, flat } = CORNER, { size, out } = LANTERN;
  const plan = [
    [-flat, 0], [-flat, PROUD], [-arm, PROUD], [-arm, NIB], [PROUD, NIB], [PROUD, PROUD],
    [NIB, PROUD], [NIB, -arm], [PROUD, -arm], [PROUD, -flat], [0, -flat],
  ];
  skirt(b, STONE, plan.map((p) => at(...p)), sx * sz, START, WALL_TOP);
  lantern(b, at(PROUD, PROUD), at(out, out));
  lantern(b, at(-arm, 0), at(-arm - size, out));
  lantern(b, at(0, -arm), at(out, -arm - size));
}

function column(b, x) {
  const z = COLUMN_Z, a = ARM, h = HALF, tip = ARM + LANTERN.size;
  const cross = [[a, h], [a, a], [h, a], [h, -a], [a, -a], [a, -h], [-a, -h], [-a, -a], [-h, -a], [-h, a], [-a, a], [-a, h]];
  // The beams above are wider than the arms, so the top needs no cap
  b.prism(STONE, cross.map(([p, q]) => [x + p, z + q]), START, SOFFIT + 0.02, { cap: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) lantern(b, [x + sx * a, z + sz * a], [x + sx * tip, z + sz * tip]);
}

// ---------- the soffit ----------
const rib = (mid, w = 0.2) => [mid - w / 2, mid + w / 2];
// The ribs that divide from..to into n equal parts
const ribs = (from, to, n) => Array.from({ length: n - 1 }, (_, i) => rib(from + ((to - from) * (i + 1)) / n));
const EDGE_BEAM = 0.25, HALF_RIB = 0.1; // the beam round the slab's edge; the ribs where two parts of the soffit meet
const EDGES = { x0: [SLAB.x0, SLAB.x0 + EDGE_BEAM], x1: [SLAB.x1 - EDGE_BEAM, SLAB.x1], z0: [SLAB.z0, SLAB.z0 + EDGE_BEAM], z1: [SLAB.z1 - EDGE_BEAM, SLAB.z1] };
const MIDDLE_RIBS = ribs(COLUMNS[1], COLUMNS[2], 7); // these run on into the recess

// The strips left between ribs, from lo to hi
function gaps(lo, hi, taken) {
  const out = [];
  let from = lo;
  for (const [a, c] of [...taken, [hi, hi]]) {
    if (a - from > 1e-6) out.push([from, a]);
    from = c;
  }
  return out;
}

// One rectangle of soffit. xs, zs: its ribs' extents across x and across z, in
// order. Where a hollow meets the rectangle's own edge there must be a wall.
function coffers(b, { x0, x1, z0, z1 }, xs, zs) {
  const under = (layer, [xa, xb], [za, zb], y) => b.flat(layer, rectangle(xa, xb, za, zb), y, -1);
  const across = gaps(x0, x1, xs), down = gaps(z0, z1, zs);
  for (const r of zs) under(STONE, [x0, x1], r, SOFFIT);
  for (const gz of down) {
    for (const r of xs) under(STONE, r, gz, SOFFIT);
    for (const gx of across) {
      under(COFFER, gx, gz, COFFER_Y);
      gx.forEach((x, i) => {
        if (x !== x0 && x !== x1) b.quad(STONE, [x, SOFFIT, gz[0]], [x, SOFFIT, gz[1]], [x, COFFER_Y, gz[1]], [x, COFFER_Y, gz[0]], [i ? -1 : 1, 0, 0]);
      });
      gz.forEach((z, i) => {
        if (z !== z0 && z !== z1) b.quad(STONE, [gx[0], SOFFIT, z], [gx[1], SOFFIT, z], [gx[1], COFFER_Y, z], [gx[0], COFFER_Y, z], [0, 0, i ? -1 : 1]);
      });
    }
  }
}

function soffit(b) {
  const W = WALLS, S = SLAB, [c0, c1, c2, c3] = COLUMNS;
  const start = (p) => [p, p + HALF_RIB], end = (p) => [p - HALF_RIB, p];

  // Square coffers over the portico, with broader beams over the columns
  const beam = (p) => rib(p, 0.4), wallBeam = [W.z0 - 0.15, W.z0];
  coffers(b, PORTICO,
    [EDGES.x0, beam(c0), ...ribs(c0, c1, 5), beam(c1), ...MIDDLE_RIBS, beam(c2), ...ribs(c2, c3, 5), beam(c3), EDGES.x1],
    [EDGES.z0, beam(COLUMN_Z), ...ribs(COLUMN_Z, W.z0, 4), wallBeam]);
  coffers(b, RECESS, MIDDLE_RIBS, [start(RECESS.z0)]);

  // Ribs straight out from the walls under the other three eaves, one over each
  // pier. marks: wall end, piers, wall end; counts: how many parts between them
  const over = (marks, counts) => counts.flatMap((n, i) => [...(i ? [rib(marks[i])] : []), ...ribs(marks[i], marks[i + 1], n)]);
  const sideRibs = [start(W.z0), ...over([W.z0, ...SIDE_PIERS, W.z1], [4, 4, 4, 4, 4, 4, 4]), end(W.z1)];
  const eastRibs = [start(W.x0), ...over([W.x0, ...EAST_PIERS, W.x1], [5, 7, 5]), end(W.x1)];
  coffers(b, { x0: S.x0, x1: W.x0, z0: W.z0, z1: W.z1 }, [EDGES.x0], sideRibs);
  coffers(b, { x0: W.x1, x1: S.x1, z0: W.z0, z1: W.z1 }, [EDGES.x1], sideRibs);
  coffers(b, { x0: W.x0, x1: W.x1, z0: W.z1, z1: S.z1 }, eastRibs, [EDGES.z1]);
  // and the two corners between them
  coffers(b, { x0: S.x0, x1: W.x0, z0: W.z1, z1: S.z1 }, [EDGES.x0, end(W.x0)], [start(W.z1), EDGES.z1]);
  coffers(b, { x0: W.x1, x1: S.x1, z0: W.z1, z1: S.z1 }, [start(W.x1), EDGES.x1], [start(W.z1), EDGES.z1]);
}

// ---------- the roof ----------
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);
const SQUARES = { pitch: 0.9, half: 0.3, middle: 0.16, out: 0.04 }, RIM = 0.3;

function roof(b) {
  const { x0, x1, z0, z1 } = SLAB, y = (EDGE_TOP + TOP) / 2, { pitch, half, middle, out } = SQUARES;
  b.prism(STONE, plan(SLAB), SOFFIT, EDGE_TOP, { cap: false });
  b.prism(COPPER, plan(SLAB), EDGE_TOP, TOP, { cap: false });
  for (const [f, a0, a1] of [[xFace(x0, -1), z0, z1], [xFace(x1, 1), z0, z1], [zFace(z0, -1), x0, x1], [zFace(z1, 1), x0, x1]]) {
    const n = Math.round((a1 - a0) / pitch);
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / n;
      block(b, COPPER, f.at(a - half), f.at(a + half, out), y - half, y + half);
      rect(b, SQUARE, f, a - middle, a + middle, y - middle, y + middle, out + 0.012);
    }
  }
  // A copper rim round the gravel, side by side at one height
  const inner = { x0: x0 + RIM, x1: x1 - RIM, z0: z0 + RIM, z1: z1 - RIM };
  for (const r of [{ x0, x1, z0, z1: inner.z0 }, { x0, x1, z0: inner.z1, z1 }, { ...inner, x0, x1: inner.x0 }, { ...inner, x0: inner.x1, x1 }]) b.flat(COPPER, plan(r), TOP);
  b.flat(ROOF, plan(inner), TOP);
}

// ---------- walking ----------
// The portico and the recess are open ground at y 0. The arms that stand 0.44 m
// before the walls, the recess's sides included, do not block.
const FOOTPRINT = [
  [WALLS.x0, WALLS.z1], [WALLS.x1, WALLS.z1], [WALLS.x1, WALLS.z0], [RECESS.x1, RECESS.z0],
  [RECESS.x1, RECESS.z1], [RECESS.x0, RECESS.z1], [RECESS.x0, RECESS.z0], [WALLS.x0, WALLS.z0],
];
const COLUMN_PLANS = COLUMNS.map((x) => ({ x0: x - HALF, x1: x + HALF, z0: COLUMN_Z - HALF, z1: COLUMN_Z + HALF }));
const COVERED = [
  PORTICO, RECESS,
  { x0: SLAB.x0, x1: WALLS.x0, z0: WALLS.z0, z1: SLAB.z1 }, { x0: WALLS.x1, x1: SLAB.x1, z0: WALLS.z0, z1: SLAB.z1 },
  { x0: WALLS.x0, x1: WALLS.x1, z0: WALLS.z1, z1: SLAB.z1 },
];

function collision(b) {
  const box = ({ x0, x1, z0, z1 }, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const standing = [
    { ...WALLS, z0: RECESS.z1 }, // the hall, then the two blocks either side of the recess
    { ...WALLS, x1: RECESS.x0, z1: RECESS.z1 }, { ...WALLS, x0: RECESS.x1, z1: RECESS.z1 },
    ...COLUMN_PLANS,
  ];
  return [...standing.map((r) => box(r, -Infinity, SOFFIT)), box(SLAB, SOFFIT, TOP)];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Norris Cinema, ${name}`, from, to, 0, kind);
  const { x0, x1, z1 } = WALLS, door = LEAVES.mid;
  return [
    go('along the portico', [x0 - 0.8, -81.5], [x1 + 0.8, -81.5]),
    go('between the middle columns into the entrance recess', [door, -85.5], [door, RECESS.z1 - 0.5]),
    ...COLUMNS.map((x, i) => go(`portico column ${i + 1}`, [x, COLUMN_Z - 1.4], [x, COLUMN_Z + 1.4], 'blocked')),
    go('main doors', [door, RECESS.z1 - 0.6], [door, RECESS.z1 + 1], 'blocked'),
    go('front wall south of the recess', [148.8, -80.4], [148.8, -78.2], 'blocked'),
    ...SLOTS.flatMap(({ a }, i) => [
      go(`south slot door ${i + 1}`, [x0 - 1, a], [x0 + 1, a], 'blocked'),
      go(`north slot door ${i + 1}`, [x1 + 1, a], [x1 - 1, a], 'blocked'),
    ]),
    ...EAST_DOORS.map(({ a }, i) => go(`east door ${i + 1}`, [a, z1 + 1], [a, z1 - 1], 'blocked')),
  ];
}

export function buildNorrisCinema({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  walls(b);
  for (const f of [SOUTH, NORTH]) for (const z of SIDE_PIERS) pier(b, f, z);
  for (const x of EAST_PIERS) pier(b, EAST, x);
  for (const c of CORNERS) cornerPier(b, c);
  for (const x of COLUMNS) column(b, x);
  soffit(b);
  roof(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const outline = scene(FOOTPRINT), covered = COVERED.map((r) => ({ height: SOFFIT, ring: scene(plan(r)) }));
  return {
    height: TOP,
    collision: collision(b),
    // The solid ground plan first, so no surveyed tree stands inside; then the slab, then its underside
    roofs: [{ height: 0.1, ring: outline }, { height: TOP, ring: scene(plan(SLAB)) }, ...covered],
    ceilings: covered,
    paved: [PORTICO, RECESS].map((r) => scene(plan(r))), // no grass or trees under the portico
    passages: passages(b),
    minimap: [outline, ...COLUMN_PLANS.map((r) => scene(plan(r)))],
  };
}
