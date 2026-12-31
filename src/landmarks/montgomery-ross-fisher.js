// Montgomery Ross Fisher Building (USC code MRF), the Suzanne Dworak-Peck School
// of Social Work: four plain brick corner blocks, and between them on every side
// a concrete box with two rows of windows, standing out over a glazed ground
// floor that is set back. Built from USC's footprint and entrance points, LiDAR
// roof heights and street photographs (reference/building-specs/usc-MRF.json).
// Measured: the plan (squared to the campus grid, within 0.2 m), the roof deck
// (10.7 m), the raised middle roof (11.7 m), the penthouse (14.3 m), the doors' places.
// Read from photographs: the brick's top (11.0 m), the boxes' planes, ends and
// tops, both window rows, bay counts, fins, slots, columns, sign, shield, planter.
// Guesses:
//   * the north slots and the south face of the southeast block (they copy the
//     southwest block, without its sign);
//   * the look of the door in the south recess's west side (USC entrance 2106);
//   * the depth of slots, columns and parapets, the pane counts on the ground
//     floor, the raised roof's sides, the sizes of the flue and the vent box;
//   * all colors (by eye).
// The ground is flat at y = 0 and all doors are shut. Left out: the benches, the
// east planters, the number 669, the downpipes. The deck on the north side
// belongs to the Social Work Center.
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'hancockBrick', CONCRETE = 'lawConcrete', GLASS = 'glassLight', DARK = 'darkFrame';
const SOFFIT_COLOR = 'offWhite', METAL = 'granite', FLAT = 'gravel', LETTERS = '#0E0C0B', CARDINAL = '#990000';

// ---------- heights ----------
const GROUND = -0.02; // walls and doors start 2 cm down
const SOFFIT = 3.3, DECK = 10.7, BRICK_TOP = 11.0, BOX_TOP = 12.0, MIDDLE_TOP = 11.7, PENTHOUSE_TOP = 14.3;
const COPING = 0.08, COPING_OUT = 0.02; // the thin dark edge on the brick
const PARAPET = 0.35; // thickness

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. In the
// comments south means the x-low face, on West 34th Street.
const FOOTPRINT = [
  [284.55, 128.6], [293.65, 128.6], [293.65, 129.7], [303.85, 129.7], [303.85, 128.6], [313.0, 128.6],
  [313.0, 137.55], [311.9, 137.55], [311.9, 151.6], [313.0, 151.6], [313.0, 160.4],
  [303.85, 160.4], [303.85, 159.35], [293.65, 159.35], [293.65, 160.4], [284.55, 160.4],
  [284.55, 151.6], [286.1, 151.6], [286.1, 137.55], [284.55, 137.55],
];
const X = [284.55, 313.0], Z = [128.6, 160.4]; // the brick blocks' outer faces
const BLOCKS = [[284.55, 293.65], [303.85, 313.0]].flatMap(([x0, x1]) => [[128.6, 137.55], [151.6, 160.4]].map(([z0, z1]) => rectangle(x0, x1, z0, z1)));

// One side of the building. axis: the coordinate that is the same all over its
// face ('x' or 'z'); out: which way it looks; ends: its corners; wall: the brick's
// face; line, lo, hi: the concrete box's face and ends; recess: the glazing set back.
const SOUTH = { axis: 'x', out: -1, ends: Z, wall: X[0], line: 283.65, lo: 133.6, hi: 155.4, bays: 10, recess: { at: 286.1, lo: 137.55, hi: 151.6 } };
const NORTH = { axis: 'x', out: 1, ends: Z, wall: X[1], line: 313.75, lo: 133.9, hi: 155.4, bays: 10, recess: { at: 311.9, lo: 137.55, hi: 151.6 } };
const WEST = { axis: 'z', out: -1, ends: X, wall: Z[0], line: 127.85, lo: 291.4, hi: 306.2, bays: 8, recess: { at: 129.7, lo: 293.65, hi: 303.85 } };
const EAST = { axis: 'z', out: 1, ends: X, wall: Z[1], line: 161.3, lo: 291.4, hi: 306.2, bays: 8, recess: { at: 159.35, lo: 293.65, hi: 303.85 } };
const SIDES = [SOUTH, NORTH, WEST, EAST];

const MIDDLE = { x0: 289, x1: 306, z0: 140.5, z1: 149 };
const PENTHOUSE = { x0: 295.5, x1: 307, z0: 131.7, z1: 138.6 };

// Square concrete columns, 0.45 m. The south ones stand free, 0.8 m before the glass.
const COLUMN = 0.45, BEAM_UNDER = 2.85;
const SOUTH_COLUMNS = [140.55, 148.75].map((z) => ({ x0: 284.85, x1: 285.3, z0: z - COLUMN / 2, z1: z + COLUMN / 2 }));
const WALL_COLUMNS = [ // these touch the glazing
  ...[140.55, 148.75].map((z) => ({ x0: 311.9, x1: 311.9 + COLUMN, z0: z - COLUMN / 2, z1: z + COLUMN / 2 })),
  { x0: 298.75 - COLUMN / 2, x1: 298.75 + COLUMN / 2, z0: 129.7 - COLUMN, z1: 129.7 },
  { x0: 298.75 - COLUMN / 2, x1: 298.75 + COLUMN / 2, z0: 159.35, z1: 159.35 + COLUMN },
];

// The planter and its hedge, against the southwest block. Its narrow end stops
// short of the way out from the door in the recess's side.
const PLANTER = [[282.3, 129.0], [284.55, 129.0], [284.55, 137.3], [283.6, 137.3], [283.6, 140.3], [282.3, 140.3]];
const HEDGE = [[282.5, 129.2], [284.55, 129.2], [284.55, 137.1], [283.4, 137.1], [283.4, 140.1], [282.5, 140.1]];
const PLANTER_TOP = 0.45, HEDGE_TOP = 0.85;
const PAVED_SOUTH = [[283.6, 137.55], [286.1, 137.55], [286.1, 151.6], [282.0, 151.6], [282.0, 140.3], [283.6, 140.3]];

// ---------- openings ----------
// A hole in a wall: lo to hi along it, y0 to y1, `depth` deep. posts, rails: the
// middles of its upright and level bars; extras: [layer, lo, hi, y0, y1, proud]
// panels before the glass; frame: the width of the dark edge all round.
const FRAME = 0.05, HALF_BAR = 0.03;
const between = (n, from, to) => Array.from({ length: n - 1 }, (_, i) => from + ((to - from) * (i + 1)) / n);

// A tall slot window, with a grey metal door at its foot where `sill` is null
const SLOT = { half: 0.6, top: 10.0, panes: 5, depth: 0.25 }, DOOR = { half: 0.55, top: 2.15, panel: 2.75 };
function slot(on, sill = null) {
  const door = sill === null, d = DOOR;
  return {
    lo: on - SLOT.half, hi: on + SLOT.half, y0: door ? GROUND : sill, y1: SLOT.top, depth: SLOT.depth, reveal: BRICK, frame: FRAME,
    rails: between(SLOT.panes, door ? d.panel : sill, SLOT.top),
    extras: door ? [
      [METAL, on - d.half, on + d.half, GROUND, d.top, 0.02],
      [DARK, on - d.half, on + d.half, d.top, d.panel, 0.02],
      [DARK, on + 0.36, on + 0.41, 0.9, 1.4, 0.04], // the pull handle
    ] : [],
  };
}
const UTILITY_DOOR = { lo: 290.85, hi: 292.75, y0: GROUND, y1: 2.2, depth: 0.1, fill: 'bronze', reveal: BRICK, frame: FRAME, posts: [291.8] };
SOUTH.holes = [slot(132.35, 3.4), slot(156.65, 3.4)];
NORTH.holes = [slot(132.35, 3.4), slot(156.65, 3.4)];
WEST.holes = [slot(289.1, 2.3), slot(308.3), UTILITY_DOOR];
EAST.holes = [slot(289.3), slot(308.55)];

// The ground-floor glazing. Its panes are about 1.2 to 1.4 m wide.
const HEAD = 3.1, SILL = 0.9, TRANSOM = 2.2;
const glazing = (lo, hi, panes, more) => ({ lo, hi, y0: SILL, y1: HEAD, depth: 0.1, frame: FRAME, posts: between(panes, lo, hi), ...more });
const LEAF = 0.9, LEAVES = [142.8, 143.7, 144.6, 145.5], DOORS_END = 146.4; // two pairs of glass doors
const leaf = (z, i) => {
  const a = z + HALF_BAR, c = z + LEAF - HALF_BAR, pull = i % 2 ? a + 0.13 : c - 0.17; // handles where each pair meets
  return [
    [DARK, a, a + 0.07, GROUND, TRANSOM, 0.025], [DARK, c - 0.07, c, GROUND, TRANSOM, 0.025],
    [DARK, a + 0.07, c - 0.07, GROUND, 0.25, 0.025], [DARK, a + 0.07, c - 0.07, TRANSOM - 0.12, TRANSOM, 0.025],
    ['steel', pull, pull + 0.04, 0.9, 1.3, 0.05],
  ];
};
const { lo: S0, hi: S1 } = SOUTH.recess;
SOUTH.recess.holes = [glazing(S0, S1, 1, {
  y0: GROUND, rails: [TRANSOM], extras: LEAVES.flatMap(leaf),
  posts: [...between(4, S0, LEAVES[0]), ...LEAVES, DOORS_END, ...between(4, DOORS_END, S1)],
})];
NORTH.recess.holes = [
  glazing(S0, 140.55 - COLUMN / 2, 2, { rails: [TRANSOM] }),
  glazing(140.55 + COLUMN / 2, 148.75 - COLUMN / 2, 6, { rails: [TRANSOM] }),
  glazing(148.75 + COLUMN / 2, S1, 2, { rails: [TRANSOM] }),
];
for (const { recess } of [WEST, EAST]) {
  recess.holes = [glazing(recess.lo, 298.75 - COLUMN / 2, 4), glazing(298.75 + COLUMN / 2, recess.hi, 4)];
}

// The boxes' two rows: the glass, and the dark strip over it
const ROWS = [{ glass: [4.8, 6.2], strip: [6.45, 6.75] }, { glass: [8.3, 9.6], strip: [9.85, 10.15] }];
const PIER = 0.5, FIN = { half: 0.09, out: 0.2, below: 0.25 };

// ---------- drawing ----------
// A flat face: points (s, y, t) with s along it (a plan coordinate) and t out of it
const face = (axis, at, out) => ({
  axis, at, out,
  p: axis === 'x' ? (s, y, t = 0) => [at + out * t, y, s] : (s, y, t = 0) => [s, y, at + out * t],
  normal: axis === 'x' ? [out, 0, 0] : [0, 0, out],
  along: axis === 'x' ? [0, 0, 1] : [1, 0, 0],
});
const across = (axis) => (axis === 'x' ? 'z' : 'x');

const rect = (b, f, layer, lo, hi, y0, y1, t = 0) => b.quad(layer, f.p(lo, y0, t), f.p(hi, y0, t), f.p(hi, y1, t), f.p(lo, y1, t), f.normal);

// A box standing on a face, from t0 to t1 out of it (negative: behind it)
function block(b, f, layer, lo, hi, y0, y1, t0, t1, options) {
  const [d0, d1] = [f.at + f.out * t0, f.at + f.out * t1].sort((p, q) => p - q);
  if (f.axis === 'x') b.box(layer, d0, d1, y0, y1, lo, hi, options);
  else b.box(layer, lo, hi, y0, y1, d0, d1, options);
}

// A wall with its holes cut out, in level rows. A hole marked `gap` is only left out.
function panel(b, f, layer, lo, hi, y0, y1, holes = []) {
  const sorted = [...holes].sort((p, q) => p.lo - q.lo);
  const levels = [y0, y1, ...holes.flatMap((o) => [o.y0, o.y1]).filter((y) => y > y0 && y < y1)].sort((p, q) => p - q);
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1], high = levels[i], y = (low + high) / 2;
    if (high - low < 1e-4) continue;
    let start = lo;
    for (const o of sorted) {
      if (y < o.y0 || y > o.y1) continue;
      if (o.lo - start > 1e-4) rect(b, f, layer, start, o.lo, low, high);
      start = Math.max(start, o.hi);
    }
    if (hi - start > 1e-4) rect(b, f, layer, start, hi, low, high);
  }
  for (const o of holes) if (!o.gap) filling(b, f, o);
}

// The sides of a hole, and the glass, panels and bars in it
function filling(b, f, { lo, hi, y0, y1, depth, fill = GLASS, reveal = CONCRETE, frame = 0, posts = [], rails = [], extras = [] }) {
  const t = -depth, onGround = y0 <= 0;
  for (const [s, way] of [[lo, 1], [hi, -1]]) b.quad(reveal, f.p(s, y0), f.p(s, y1), f.p(s, y1, t), f.p(s, y0, t), f.along.map((v) => v * way));
  b.quad(reveal, f.p(lo, y1), f.p(hi, y1), f.p(hi, y1, t), f.p(lo, y1, t), [0, -1, 0]);
  if (!onGround) b.quad(reveal, f.p(lo, y0), f.p(hi, y0), f.p(hi, y0, t), f.p(lo, y0, t), [0, 1, 0]);
  rect(b, f, fill, lo, hi, y0, y1, t);
  for (const [layer, s0, s1, low, high, proud] of extras) rect(b, f, layer, s0, s1, low, high, t + proud);
  if (frame) {
    rect(b, f, DARK, lo, lo + frame, y0, y1, t + 0.03);
    rect(b, f, DARK, hi - frame, hi, y0, y1, t + 0.03);
    rect(b, f, DARK, lo + frame, hi - frame, y1 - frame, y1, t + 0.03);
    if (!onGround) rect(b, f, DARK, lo + frame, hi - frame, y0, y0 + frame, t + 0.03);
  }
  for (const s of posts) rect(b, f, DARK, s - HALF_BAR, s + HALF_BAR, y0, y1 - frame, t + 0.035);
  for (const y of rails) rect(b, f, DARK, lo + frame, hi - frame, y - HALF_BAR, y + HALF_BAR, t + 0.04);
}

// The brick on one side: both corner blocks, up to and behind the concrete box
function brickwork(b, side) {
  const { axis, out, ends, wall, lo, hi, recess, holes } = side, f = face(axis, wall, out);
  const under = BRICK_TOP - COPING, back = face(axis, wall - out * PARAPET, -out);
  // [the block's start and end, and the stretch of it outside the box]
  for (const [s0, s1, a, c] of [[ends[0], recess.lo, ends[0], lo], [recess.hi, ends[1], hi, ends[1]]]) {
    const behindBox = { gap: true, lo: Math.max(s0, lo), hi: Math.min(s1, hi), y0: SOFFIT, y1: BRICK_TOP };
    panel(b, f, BRICK, s0, s1, GROUND, under + 0.03, [behindBox, ...holes.filter((o) => o.lo > s0 && o.hi < s1)]);
    // The parapet's back and coping. At the corners the south and north sides
    // run through, and the west and east ones stop against them.
    const low = a === ends[0], through = axis === 'x', corner = PARAPET + COPING_OUT;
    rect(b, back, BRICK, low ? a + PARAPET : a, low ? c : c - PARAPET, DECK, under);
    const c0 = low ? (through ? a - COPING_OUT : a + corner) : a, c1 = low ? c : through ? c + COPING_OUT : c - corner;
    block(b, f, DARK, c0, c1, under, BRICK_TOP, -PARAPET - COPING_OUT, COPING_OUT, { bottom: true });
  }
  // The recess: its brick ends, and the glazing in concrete
  const [d0, d1] = [wall, recess.at].sort((p, q) => p - q);
  // USC entrance 2106 opens from the southwest block into the south recess
  const plainDoor = { lo: 284.85, hi: 285.75, y0: GROUND, y1: 2.1, depth: 0.08, fill: METAL, reveal: DARK };
  panel(b, face(across(axis), recess.lo, 1), BRICK, d0, d1, GROUND, SOFFIT, side === SOUTH ? [plainDoor] : []);
  panel(b, face(across(axis), recess.hi, -1), BRICK, d0, d1, GROUND, SOFFIT);
  panel(b, face(axis, recess.at, out), CONCRETE, recess.lo, recess.hi, GROUND, SOFFIT, recess.holes);
}

// Everything a box covers, from its face back to the brick and the glazing
function covered({ axis, wall, line, lo, hi, recess }) {
  const ring = [[line, lo], [line, hi], [wall, hi], [wall, recess.hi], [recess.at, recess.hi], [recess.at, recess.lo], [wall, recess.lo], [wall, lo]];
  return axis === 'x' ? ring : ring.map(([d, s]) => [s, d]);
}

function concreteBox(b, side) {
  const { axis, out, wall, line, lo, hi, bays } = side, f = face(axis, line, out);
  const pitch = (hi - lo - PIER * 2) / bays, edge = (i) => lo + PIER + pitch * i;
  const holes = ROWS.flatMap(({ glass, strip }) => Array.from({ length: bays }, (_, i) => {
    const span = { lo: edge(i) + (i ? FIN.half : 0), hi: edge(i + 1) - (i < bays - 1 ? FIN.half : 0) };
    return [
      { ...span, y0: glass[0], y1: glass[1], depth: 0.35, frame: FRAME },
      { ...span, y0: strip[0], y1: strip[1], depth: 0.2, fill: DARK },
    ];
  })).flat();
  panel(b, f, CONCRETE, lo, hi, SOFFIT, DECK, holes);
  for (const { glass, strip } of ROWS) {
    for (let i = 1; i < bays; i++) block(b, f, CONCRETE, edge(i) - FIN.half, edge(i) + FIN.half, glass[0] - FIN.below, strip[1], 0, FIN.out, { bottom: true });
  }
  // The ends, the underside, and the parapet: a front and two legs that reach
  // over the brick, whose own parapet stops against them
  const deep = Math.abs(line - wall), [d0, d1] = [wall, line].sort((p, q) => p - q);
  for (const [s, way] of [[lo, -1], [hi, 1]]) rect(b, face(across(axis), s, way), CONCRETE, d0, d1, SOFFIT, DECK);
  b.flat(SOFFIT_COLOR, covered(side), SOFFIT, -1);
  block(b, f, CONCRETE, lo, hi, DECK, BOX_TOP, -PARAPET, 0);
  for (const s of [lo, hi - PARAPET]) block(b, f, CONCRETE, s, s + PARAPET, DECK, BOX_TOP, -deep - PARAPET, -PARAPET);
}

// The footprint's rectangle with the four boxes added
const OUTLINE = [
  [X[0], Z[0]], [WEST.lo, Z[0]], [WEST.lo, WEST.line], [WEST.hi, WEST.line], [WEST.hi, Z[0]],
  [X[1], Z[0]], [X[1], NORTH.lo], [NORTH.line, NORTH.lo], [NORTH.line, NORTH.hi], [X[1], NORTH.hi],
  [X[1], Z[1]], [EAST.hi, Z[1]], [EAST.hi, EAST.line], [EAST.lo, EAST.line], [EAST.lo, Z[1]],
  [X[0], Z[1]], [X[0], SOUTH.hi], [SOUTH.line, SOUTH.hi], [SOUTH.line, SOUTH.lo], [X[0], SOUTH.lo],
];

function roof(b) {
  const m = MIDDLE, p = PENTHOUSE, cap = 0.1;
  b.flat(FLAT, OUTLINE, DECK);
  b.box(CONCRETE, m.x0, m.x1, DECK, MIDDLE_TOP, m.z0, m.z1, { topLayer: FLAT });
  b.box('stucco', p.x0, p.x1, DECK, PENTHOUSE_TOP - cap, p.z0, p.z1, { skip: 'top' });
  b.box(DARK, p.x0 - 0.04, p.x1 + 0.04, PENTHOUSE_TOP - cap, PENTHOUSE_TOP, p.z0 - 0.04, p.z1 + 0.04, { bottom: true, topLayer: FLAT });
  b.cylinder('steel', 303.5, 133.2, 0.14, PENTHOUSE_TOP, 15.2, { sides: 8 });
  b.box('steel', 300.1, 300.8, PENTHOUSE_TOP, 14.95, 133.0, 133.7);
}

// The green-bronze shield with an open book, on the south box
function shield(b) {
  const f = face('x', SOUTH.line, -1), mid = 144.5, y = 4.05, w = 0.4, h = 0.45, r = 0.18, proud = 0.06, steps = 4;
  const edge = [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([sx, sy, quarter]) => Array.from({ length: steps + 1 }, (_, i) => {
    const a = (quarter + i / steps) * (Math.PI / 2);
    return [mid + sx * (w - r) + Math.cos(a) * r, y + sy * (h - r) + Math.sin(a) * r];
  }));
  edge.forEach(([s0, y0], i) => {
    const [s1, y1] = edge[(i + 1) % edge.length];
    b.tri('bronzeGreen', f.p(mid, y, proud), f.p(s0, y0, proud), f.p(s1, y1, proud), f.normal);
    b.quad('bronzeGreen', f.p(s0, y0), f.p(s1, y1), f.p(s1, y1, proud), f.p(s0, y0, proud), [0, (y0 + y1) / 2 - y, (s0 + s1) / 2 - mid]);
  });
  for (const [s0, s1] of [[-0.23, -0.02], [0.02, 0.23]]) rect(b, f, METAL, mid + s0, mid + s1, y - 0.13, y + 0.17, proud + 0.012);
}

function groundWorks(b) {
  for (const c of [...SOUTH_COLUMNS, ...WALL_COLUMNS]) b.box(CONCRETE, c.x0, c.x1, GROUND, SOFFIT, c.z0, c.z1, { skip: 'top' });
  for (const c of SOUTH_COLUMNS) b.box(CONCRETE, c.x1, SOUTH.recess.at, BEAM_UNDER, SOFFIT, c.z0, c.z1, { skip: 'top left right', bottom: true });
  b.prism(CONCRETE, PLANTER, GROUND, PLANTER_TOP);
  b.prism('hedge', HEDGE, PLANTER_TOP - 0.02, HEDGE_TOP);
  b.flat('paving', PAVED_SOUTH, 0.03);
}

function lettering(b) {
  // Letters fill less than half of a sign's height; `true` fits each to its width
  const line = (text, z0, z1, y0, y1, color) => b.sign(text, [X[0], z0], [X[0], z1], y0, y1, color, true);
  line('USC', 131.7, 132.6, 1.96, 2.52, CARDINAL);
  line('Suzanne Dworak-Peck', 132.7, 136.0, 1.985, 2.465, LETTERS);
  line('School of Social Work', 132.6, 134.5, 1.675, 1.945, LETTERS);
}

// ---------- walking ----------
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);

function collision(b) {
  const box = ({ x0, x1, z0, z1 }, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  return [
    ringSolid(b, FOOTPRINT, -Infinity, BRICK_TOP),
    ...[...SOUTH_COLUMNS, ...WALL_COLUMNS].map((c) => box(c, -Infinity, SOFFIT)),
    ...SOUTH_COLUMNS.map((c) => box({ ...c, x0: c.x1, x1: SOUTH.recess.at }, BEAM_UNDER, SOFFIT)),
    ringSolid(b, PLANTER, -Infinity, HEDGE_TOP),
    ...SIDES.map((side) => ringSolid(b, covered(side), SOFFIT, BOX_TOP)), // overhead only
    box(MIDDLE, BRICK_TOP, MIDDLE_TOP),
    box(PENTHOUSE, BRICK_TOP, PENTHOUSE_TOP),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Montgomery Ross Fisher, ${name}`, from, to, 0, kind);
  return [
    go('south recess', [282.6, 144.6], [285.7, 144.6]),
    go('behind the west column', [285.7, 138.6], [285.7, 142.4]),
    go('behind the east column', [285.7, 146.8], [285.7, 150.8]),
    go('between the planter and the column', [284.2, 142.0], [284.2, 138.5]),
    go('north recess', [314.4, 144.6], [312.4, 144.6]),
    go('west recess', [296.2, 127.2], [296.2, 129.2]),
    go('east recess', [296.2, 161.9], [296.2, 159.85]),
    go('main doors', [285.6, 144.6], [287.4, 144.6], 'blocked'),
    go('west wall', [286.5, 127.8], [286.5, 129.6], 'blocked'),
  ];
}

export function buildMontgomeryRossFisher({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  for (const side of SIDES) {
    brickwork(b, side);
    concreteBox(b, side);
  }
  roof(b);
  shield(b);
  groundWorks(b);
  lettering(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const soffits = SIDES.map((side) => ({ height: SOFFIT, ring: scene(covered(side)) }));
  return {
    height: PENTHOUSE_TOP,
    collision: collision(b),
    // First the solid ground plan, so no surveyed tree stands inside; then the real roofs; then the soffits
    roofs: [
      { height: 0.1, ring: scene(FOOTPRINT) },
      ...BLOCKS.map((ring) => ({ height: BRICK_TOP, ring: scene(ring) })),
      { height: DECK, ring: scene(FOOTPRINT) },
      ...soffits.map(({ ring }) => ({ height: BOX_TOP, ring })),
      { height: MIDDLE_TOP, ring: scene(plan(MIDDLE)) },
      { height: PENTHOUSE_TOP, ring: scene(plan(PENTHOUSE)) },
      ...soffits,
    ],
    ceilings: soffits,
    paved: [scene(PAVED_SOUTH)], // no grass or trees before the main doors
    passages: passages(b),
    minimap: [scene(OUTLINE)],
  };
}
