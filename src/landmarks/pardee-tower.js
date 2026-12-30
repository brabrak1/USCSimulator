// Marianne and J. Douglas Pardee Tower (USC code PTD): an eight-story dormitory
// slab with a deep concrete grid on both long sides, a brick shaft at its west
// end, two taller brick shafts at its east end, a two-story brick wing with the
// entrance, and a one-story link to Marks Tower. Built from USC's footprint and
// entrance points, LiDAR roof heights, an aerial and street photographs
// (see LANDMARKS.md).
// Measured: the outline with the fins' places, the roof decks of the slab
// (22.7 m), the tall shaft (27.9 m) and the wing (6.8 m), most doors' places.
// Read from photographs, about 0.4 m: the parapets (24.6, 29.3, 26.2, 8.4 and
// 4.4 m), eight window rows 2.7 m apart, the shafts' windows, the wing's
// openings, the emblem and the lettering, the outside stair's sloping wall.
// Guesses:
//   * the fins', shelves' and parapets' thickness, the plinth's front;
//   * the tall shaft's east face (z 286: photographs say 285.5, LiDAR 287) and
//     the lower shaft's deck (25 m);
//   * the lowest window of each east shaft, and the blank south faces;
//   * the stair's steps and landing behind its wall, the link's deck;
//   * most doors' sizes and looks, the panes' divisions, all colors.
// Everything stands at y = 0 and all doors are shut. Left out: the entrance
// steps and planter, the low curb along the north brick, roof equipment, vents,
// lamps, bike racks, the storage door (wall unknown) and a higher brick corner
// that one photograph seems to show above the link.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'pardeeBrick', PALE = 'offWhite', BACK = 'paleGranite', FLAT = 'gravel', METAL = 'steel', GLASS = 'glassLight', DARK_GLASS = 'glass'; // BACK: the grid's recessed panels, a little darker so that its ribs show in shade
const GROUND = -0.02; // walls start 2 cm down
const LAP = 0.05; // what stands on a roof starts this far below its surface
const PARAPET = 0.3; // every parapet's thickness

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east.
// The concrete grid: fins 0.2 wide, 12 on the south and 9 on the north
const FIN = 0.1; // half a fin
const BAY = (277.66 - 235.35) / 11; // 3.846
const fin = (i) => 235.35 + BAY * i;
const SOUTH = { side: 's', c: 61.24, depth: 0.82, bays: 11 }; // c: the fins' fronts; depth: back to the glass
const NORTH = { side: 'n', c: 74.85, depth: 0.8, bays: 8 };
const GRID_END = fin(NORTH.bays) + FIN; // 266.22; plain brick from here on

const WEST_SHAFT = { x0: 65.75, x1: 73.85, z0: 232.49, z1: 235.25 };
const PLAIN_X = 74.18; // the plain north brick
const SLAB_END = 277.76;
const JOIN = 277.52; // where the shafts and the wing begin (the shafts' own 277.55, evened out)
const TALL = { x0: 69.0, x1: 74.82, z0: JOIN, z1: 286.0, deck: 27.9, top: 29.3 };
const LOWER = { x0: 64.45, x1: 69.0, z0: JOIN, z1: 284.2, deck: 25.0, top: 26.2 };
const WING = { x0: 61.4, x1: 81.45, z0: JOIN, z1: 295.18, deck: 6.8, top: 8.4 };
const COURT_Z = 282.62; // the south recess's east side, between the slab and the wing
const PORCH = { x0: TALL.x1, x1: 78.16, z0: JOIN, z1: 278.74, top: 3.5 }; // the entrance recess
const LINK = { x0: 66.05, x1: 69.55, z0: WING.z1, z1: 301.27, deck: 3.8, top: 4.4 };
const STAIR = { x0: 74.5, x1: WING.x1, z0: WING.z1, z1: 296.58, knee: 80.2, foot: 1.1, top: 5.2, landing: 4.15, wall: 0.2, steps: 24 };
const SLAB_DECK = 22.7, SLAB_TOP = 24.6;

// Roof outlines, each run with the outside on its right. `edges` names what the
// parapet along each side is made of; null: no parapet, a taller wall is there.
const SLAB_ROOF = {
  ring: [
    [WEST_SHAFT.x1, WEST_SHAFT.z0], [WEST_SHAFT.x0, WEST_SHAFT.z0], [WEST_SHAFT.x0, WEST_SHAFT.z1], [SOUTH.c, WEST_SHAFT.z1],
    [SOUTH.c, SLAB_END], [LOWER.x0, SLAB_END], [LOWER.x0, JOIN], [PLAIN_X, JOIN],
    [PLAIN_X, GRID_END], [NORTH.c, GRID_END], [NORTH.c, WEST_SHAFT.z1], [WEST_SHAFT.x1, WEST_SHAFT.z1],
  ],
  edges: [BRICK, BRICK, PALE, PALE, PALE, null, null, BRICK, PALE, PALE, PALE, BRICK],
};
const shaftRing = ({ x0, x1, z0, z1 }) => [[x1, z0], [x0, z0], [x0, z1], [x1, z1]];
const WING_ROOF = {
  ring: [
    [WING.x1, JOIN], [TALL.x1, JOIN], [TALL.x1, TALL.z1], [TALL.x0, TALL.z1], [TALL.x0, LOWER.z1], [LOWER.x0, LOWER.z1],
    [LOWER.x0, COURT_Z], [WING.x0, COURT_Z], [WING.x0, WING.z1], [WING.x1, WING.z1],
  ],
  edges: [BRICK, null, null, null, null, null, BRICK, PALE, BRICK, BRICK],
};
// The drawn roof runs a few centimeters into Marks Tower's pointed end wall
// ((61.4, 298.75), (66.6, 299.6), (67.1, 299.85)) and up to its corner glass at x 67.1
const LINK_WALL_END = 299.55;
const LINK_ROOF = {
  ring: [[LINK.x1, LINK.z0], [LINK.x0, LINK.z0], [LINK.x0, LINK_WALL_END], [66.6, 299.64], [67.12, 299.9], [67.12, LINK.z1], [LINK.x1, LINK.z1]],
  edges: [null, BRICK, null, null, null, BRICK, BRICK],
};
const LINK_CORNER = 67.13; // the link's drawn end starts here, clear of the corner glass's bars
// Its solid stops 4 to 5 cm short of that wall
const LINK_CONTACT = [[LINK.x0, 299.46], [66.55, 299.54], [67.06, 299.79], [LINK_CORNER, 299.79], [LINK_CORNER, LINK.z1]];

const WING_SOLID = [
  [WING.x1, JOIN], [PORCH.x1, JOIN], [PORCH.x1, PORCH.z1], [PORCH.x0, PORCH.z1], ...WING_ROOF.ring.slice(2),
];
const FOOTPRINT = [
  ...SLAB_ROOF.ring.slice(0, 6), [LOWER.x0, COURT_Z], [WING.x0, COURT_Z], [WING.x0, WING.z1],
  [LINK.x0, LINK.z0], ...LINK_CONTACT, [LINK.x1, LINK.z1], [LINK.x1, LINK.z0],
  [STAIR.x0, STAIR.z0], [STAIR.x0, STAIR.z1], [STAIR.x1, STAIR.z1], [WING.x1, JOIN],
  [PORCH.x1, JOIN], [PORCH.x1, PORCH.z1], [PORCH.x0, PORCH.z1], [PORCH.x0, JOIN], ...SLAB_ROOF.ring.slice(7),
];

// ---------- the grid's heights and depths ----------
const STORY = 2.7, ROWS = 8;
const SILL = 2.55, HEAD = 3.9; // the lowest row's; the top row's head is the band's foot
const BAND = HEAD + STORY * (ROWS - 1); // 22.8
const SHELF = 0.15, SHELF_D = 0.05; // thickness, and how far its front is behind the fins'
const PLINTH = 1.3, PLINTH_D = 0.1;

// ---------- upright faces ----------
// A face looks n, s, e or w. c is its plane; s runs along it (z on the n and s
// faces, x on the e and w ones); d is a depth into the building.
const POINT = {
  n: (c, s, y, d) => [c - d, y, s], s: (c, s, y, d) => [c + d, y, s],
  e: (c, s, y, d) => [s, y, c - d], w: (c, s, y, d) => [s, y, c + d],
};
const OUT = { n: [1, 0, 0], s: [-1, 0, 0], e: [0, 0, 1], w: [0, 0, -1] };

function panel(b, layer, side, c, s0, s1, y0, y1, d = 0) {
  const p = POINT[side];
  b.quad(layer, p(c, s0, y0, d), p(c, s1, y0, d), p(c, s1, y1, d), p(c, s0, y1, d), OUT[side]);
}

// A metal frame round a pane, with uprights and level bars at the given places
function frame(b, side, c, { lo, hi, y0, y1 }, d, { uprights = [], levels = [], trim = METAL, width = 0.06 } = {}) {
  const piece = (s0, s1, ya, yb, depth = d) => panel(b, trim, side, c, s0, s1, ya, yb, depth);
  piece(lo, lo + width, y0, y1);
  piece(hi - width, hi, y0, y1);
  piece(lo + width, hi - width, y0, y0 + width);
  piece(lo + width, hi - width, y1 - width, y1);
  for (const s of uprights) piece(s - width / 2, s + width / 2, y0 + width, y1 - width);
  for (const y of levels) piece(lo + width, hi - width, y - width / 2, y + width / 2, d - 0.01);
}

// A wall between lo and hi with framed openings, each placed by its middle on the plan
function face(b, layer, side, c, lo, hi, y0, y1, openings = []) {
  const back = side === 'n' || side === 'w'; // seen from outside, these run toward smaller numbers
  const ends = side === 'n' || side === 's' ? [[c, lo], [c, hi]] : [[lo, c], [hi, c]];
  const [from, to] = back ? [ends[1], ends[0]] : ends;
  wall(b, layer, from, to, y0, y1, openings.map((o) => ({ ...o, at: back ? hi - o.mid : o.mid - lo })), { uStart: back ? -hi : lo });
  for (const o of openings) frame(b, side, c, { lo: o.mid - o.w / 2, hi: o.mid + o.w / 2, y0: o.y, y1: o.y + o.h }, o.depth - 0.02, o);
}

// ---------- openings ----------
const pane = (lo, hi, y0, y1, lights = 1, more = {}) => ({
  mid: (lo + hi) / 2, w: hi - lo, y: y0, h: y1 - y0, depth: 0.12, fill: GLASS, reveal: METAL,
  uprights: Array.from({ length: lights - 1 }, (_, i) => lo + ((hi - lo) * (i + 1)) / lights), ...more,
});
const door = (mid, w, h, more = {}) => pane(mid - w / 2, mid + w / 2, 0, h, 1, { depth: 0.1, trim: PALE, width: 0.08, ...more });
const shutDoor = (mid, more = {}) => door(mid, 0.95, 2.1, { fill: METAL, ...more }); // a plain metal leaf
const column = (mid, w, h, centers, more) => centers.map((y) => pane(mid - w / 2, mid + w / 2, y - h / 2, y + h / 2, 1, more));
const SHAFT_ROWS = [22.3, 19.6, 16.9, 14.2, 11.5]; // the middles of the east shafts' windows; the last is a guess on the north

const ENTRANCE = 76.5; // the main door's middle

// ---------- roofs ----------
// A flat roof inside a parapet: the parapet's top and back, and the roof itself
function crown(b, { ring, edges }, deck, top) {
  const n = ring.length;
  const lines = ring.map(([x, z], i) => { // each side, moved in by the parapet's thickness
    const q = ring[(i + 1) % n], l = Math.hypot(q[0] - x, q[1] - z), dx = (q[0] - x) / l, dz = (q[1] - z) / l;
    const t = edges[i] ? PARAPET : 0;
    return { x: x + dz * t, z: z - dx * t, dx, dz };
  });
  const inner = lines.map((m, i) => { // where it meets the side before
    const k = lines[(i + n - 1) % n];
    const s = ((m.x - k.x) * m.dz - (m.z - k.z) * m.dx) / (k.dx * m.dz - k.dz * m.dx);
    return [k.x + k.dx * s, k.z + k.dz * s];
  });
  edges.forEach((layer, i) => {
    if (!layer) return;
    const j = (i + 1) % n, at = ([x, z], y) => [x, y, z];
    b.quad(layer, at(ring[i], top), at(ring[j], top), at(inner[j], top), at(inner[i], top), [0, 1, 0]);
    b.quad(layer, at(inner[i], deck - LAP), at(inner[j], deck - LAP), at(inner[j], top), at(inner[i], top), [lines[i].dz, 0, -lines[i].dx]);
  });
  b.flat(FLAT, inner, deck);
}

// ---------- the concrete grid ----------
function grid(b, { side, c, depth, bays }) {
  const p = POINT[side], end = fin(bays) + FIN;
  const level = (s0, s1, d0, y, up) => b.quad(PALE, p(c, s0, y, d0), p(c, s1, y, d0), p(c, s1, y, depth), p(c, s0, y, depth), [0, up, 0]);
  const flank = (s, out, d1, y0, y1) => b.quad(PALE, p(c, s, y0, 0), p(c, s, y0, d1), p(c, s, y1, d1), p(c, s, y1, 0), [0, 0, out]);
  for (let i = 0; i <= bays; i++) {
    const z0 = fin(i) - FIN, z1 = fin(i) + FIN;
    panel(b, PALE, side, c, z0, z1, GROUND, BAND);
    for (const [z, out, open] of [[z0, -1, i > 0], [z1, 1, i < bays]]) { // the end fins' outer sides belong to the end walls
      if (!open) continue;
      flank(z, out, PLINTH_D, GROUND, PLINTH);
      flank(z, out, depth, PLINTH, BAND);
    }
  }
  panel(b, PALE, side, c, fin(0) - FIN, end, BAND, SLAB_TOP); // the blank band on top
  for (let i = 0; i < bays; i++) {
    const lo = fin(i) + FIN, hi = fin(i + 1) - FIN, q = (hi - lo) / 4;
    panel(b, PALE, side, c, lo, hi, GROUND, PLINTH, PLINTH_D);
    level(lo, hi, PLINTH_D, PLINTH, 1);
    level(lo, hi, 0, BAND, -1);
    for (let k = 0; k < ROWS; k++) {
      const y0 = SILL + STORY * k, y1 = HEAD + STORY * k;
      panel(b, BACK, side, c, lo, hi, k ? y1 - STORY + SHELF : PLINTH, y0, depth);
      panel(b, DARK_GLASS, side, c, lo, lo + q, y0, y1, depth); // the outer lights look darker
      panel(b, GLASS, side, c, lo + q, hi - q, y0, y1, depth);
      panel(b, DARK_GLASS, side, c, hi - q, hi, y0, y1, depth);
      frame(b, side, c, { lo, hi, y0, y1 }, depth - 0.03, { uprights: [lo + q, hi - q] });
      if (k === ROWS - 1) continue; // the band closes the top row
      panel(b, PALE, side, c, lo, hi, y1, y1 + SHELF, SHELF_D);
      level(lo, hi, SHELF_D, y1, -1);
      level(lo, hi, SHELF_D, y1 + SHELF, 1);
    }
  }
}

function slab(b) {
  grid(b, SOUTH);
  grid(b, NORTH);
  const w = WEST_SHAFT;
  // West end: a brick shaft with one column of windows, blank concrete either side
  face(b, PALE, 'w', w.z1, SOUTH.c, w.x0, GROUND, SLAB_TOP);
  face(b, PALE, 'w', w.z1, w.x1, NORTH.c, GROUND, SLAB_TOP);
  const eight = Array.from({ length: 8 }, (_, k) => 3.5 + STORY * k);
  face(b, BRICK, 'w', w.z0, w.x0, w.x1, GROUND, SLAB_TOP, column(67.7, 1.2, 1.4, eight, { trim: PALE, reveal: PALE, width: 0.09 }));
  face(b, BRICK, 's', w.x0, w.z0, w.z1, GROUND, SLAB_TOP);
  face(b, BRICK, 'n', w.x1, w.z0, w.z1, GROUND, SLAB_TOP, [door(234.0, 0.95, 2.2, { fill: 'castStone', reveal: PALE })]);
  // North: the last fin's outer side, then blank brick. East: blank concrete
  face(b, PALE, 'e', GRID_END, PLAIN_X, NORTH.c, GROUND, SLAB_TOP);
  face(b, BRICK, 'n', PLAIN_X, GRID_END, JOIN, GROUND, SLAB_TOP);
  face(b, PALE, 'e', SLAB_END, SOUTH.c, LOWER.x0, GROUND, SLAB_TOP);
  crown(b, SLAB_ROOF, SLAB_DECK, SLAB_TOP);
  // The east parapet's end shows 6 cm past the lower shaft's corner
  panel(b, PALE, 'n', LOWER.x0, SLAB_END - PARAPET, JOIN, SLAB_DECK - LAP, SLAB_TOP);
}

function shafts(b) {
  const t = TALL, l = LOWER, onSlab = SLAB_DECK - LAP, onWing = WING.deck - LAP;
  // The tall one
  face(b, BRICK, 'w', t.z0, t.x0, PLAIN_X, onSlab, t.top);
  face(b, BRICK, 'w', t.z0, PLAIN_X, t.x1, GROUND, t.top);
  face(b, BRICK, 'n', t.x1, t.z0, t.z1, onWing, t.top, column(283.1, 0.9, 1.3, SHAFT_ROWS));
  face(b, BRICK, 'e', t.z1, t.x0, t.x1, onWing, t.top);
  face(b, BRICK, 's', t.x0, t.z0, l.z1, l.deck - LAP, t.top);
  face(b, BRICK, 's', t.x0, l.z1, t.z1, onWing, t.top);
  crown(b, { ring: shaftRing(t), edges: [BRICK, BRICK, BRICK, BRICK] }, t.deck, t.top);
  // The lower one, south of it
  face(b, BRICK, 'w', l.z0, l.x0, l.x1, onSlab, l.top);
  face(b, BRICK, 's', l.x0, l.z0, SLAB_END, SLAB_TOP, l.top);
  face(b, BRICK, 's', l.x0, SLAB_END, COURT_Z, GROUND, l.top);
  face(b, BRICK, 's', l.x0, COURT_Z, l.z1, onWing, l.top);
  face(b, BRICK, 'e', l.z1, l.x0, l.x1, onWing, l.top, column(68.2, 0.5, 1.2, SHAFT_ROWS, { width: 0.05 }));
  crown(b, { ring: shaftRing(l), edges: [BRICK, BRICK, BRICK, null] }, l.deck, l.top);
}

// ---------- the wing ----------
function entrance(b) {
  const p = PORCH, x = WING.x1;
  face(b, BRICK, 'w', JOIN, p.x1, x, GROUND, WING.top);
  face(b, BRICK, 'w', JOIN, p.x0, p.x1, p.top, WING.top, [pane(75.3, 77.5, 4.3, 6.9, 4, { levels: [5.1] })]);
  // The door recess: its sides, its back with a glazed double door, its soffit
  face(b, BRICK, 'n', p.x0, p.z0, p.z1, GROUND, p.top);
  face(b, BRICK, 's', p.x1, p.z0, p.z1, GROUND, p.top);
  face(b, BRICK, 'w', p.z1, p.x0, p.x1, GROUND, p.top, [door(ENTRANCE, 1.9, 3.0, { uprights: [ENTRANCE], levels: [2.3], trim: METAL })]);
  b.flat(PALE, rectangle(p.x0, p.x1, p.z0, p.z1), p.top, -1);

  // The residential college's emblem: a gold square, a cardinal shield, a gold star
  b.box('gold', 78.2, 80.1, 4.7, 6.6, JOIN - 0.03, JOIN, { skip: 'front', bottom: true });
  const fan = (layer, cx, cy, points, d) => points.forEach(([px, py], i) => {
    const [qx, qy] = points[(i + 1) % points.length], at = (dx, dy) => [cx + dx, cy + dy, JOIN - d];
    b.tri(layer, at(0, 0), at(px, py), at(qx, qy), OUT.w);
  });
  fan('cardinal', 79.15, 5.8, [[-0.42, 0.5], [0.42, 0.5], [0.42, -0.05], [0.26, -0.38], [0, -0.6], [-0.26, -0.38], [-0.42, -0.05]], 0.04);
  fan('gold', 79.15, 5.85, Array.from({ length: 8 }, (_, i) => {
    const r = i % 2 ? 0.08 : 0.3, a = (i * Math.PI) / 4;
    return [r * Math.cos(a), r * Math.sin(a)];
  }), 0.05);
  b.sign('PARDEE TOWER', [80.4, JOIN], [78.2, JOIN], 3.0, 3.2, '#4A4A4C');
}

function wing(b) {
  const w = WING, l = LINK;
  entrance(b);
  face(b, BRICK, 'n', w.x1, w.z0, w.z1, GROUND, w.top);
  // East: beside the link, above it, and up to the stair (which draws the rest)
  face(b, BRICK, 'e', w.z1, w.x0, l.x0, GROUND, w.top, [shutDoor(62.3)]);
  face(b, BRICK, 'e', w.z1, l.x0, l.x1, l.deck - LAP, w.top, [pane(66.1, 67.6, 4.9, 6.9, 2)]);
  face(b, BRICK, 'e', w.z1, l.x1, STAIR.x0, GROUND, w.top, [pane(70.0, 74.4, 0.3, 3.7, 4), pane(70.0, 74.4, 4.6, 6.9, 4, { levels: [5.35] })]);
  // South: white, with a thin dark brick band. West: the recess behind the slab
  face(b, PALE, 's', w.x0, COURT_Z, w.z1, GROUND, w.top, [shutDoor(290.9, { reveal: PALE, trim: 'darkStone' })]);
  b.box('darkBrick', w.x0 - 0.02, w.x0, 4.2, 4.4, COURT_Z, w.z1, { skip: 'right', bottom: true });
  face(b, BRICK, 'w', COURT_Z, w.x0, LOWER.x0, GROUND, w.top, [shutDoor(62.1), pane(62.1, 63.3, 5.2, 6.6, 2)]);
  crown(b, WING_ROOF, w.deck, w.top);
}

// ---------- the outside stair ----------
const alongStair = (x) => Math.min(1, (x - STAIR.x0) / (STAIR.knee - STAIR.x0));
const stairWallTop = (x) => STAIR.foot + (STAIR.top - STAIR.foot) * alongStair(x);

function stair(b) {
  const { x0, x1, z0, z1, knee, foot, top, landing, steps } = STAIR, zi = z1 - STAIR.wall, xi = x1 - STAIR.wall;
  // The outer wall with its sloping top: outside, inside, foot, and the north return
  b.quad(BRICK, [x0, GROUND, z1], [knee, GROUND, z1], [knee, top, z1], [x0, foot, z1], OUT.e);
  panel(b, BRICK, 'e', z1, knee, x1, GROUND, top);
  b.quad(BRICK, [x0, GROUND, zi], [knee, landing + GROUND, zi], [knee, top, zi], [x0, foot, zi], OUT.w);
  panel(b, BRICK, 'w', zi, knee, xi, landing + GROUND, top);
  panel(b, BRICK, 's', x0, zi, z1, GROUND, foot);
  panel(b, BRICK, 'n', x1, z0, z1, GROUND, top);
  panel(b, BRICK, 's', xi, z0, zi, landing + GROUND, top);
  const long = Math.hypot(knee - x0, top - foot);
  b.quad(BRICK, [x0, foot, zi, zi, 0], [x0, foot, z1, z1, 0], [knee, top, z1, z1, long], [knee, top, zi, zi, long], [foot - top, knee - x0, 0]);
  b.flat(BRICK, rectangle(knee, x1, zi, z1), top);
  b.flat(BRICK, rectangle(xi, x1, z0, zi), top);
  // Steps up to a landing at the door
  const run = (knee - x0) / steps, rise = landing / steps;
  for (let i = 0; i < steps; i++) {
    panel(b, PALE, 's', x0 + i * run, z0, zi, i ? i * rise : GROUND, (i + 1) * rise);
    b.flat(PALE, rectangle(x0 + i * run, i === steps - 1 ? xi : x0 + (i + 1) * run, z0, zi), (i + 1) * rise);
  }
  // The wing's wall behind them, from the steps up
  const near = knee - 0.1;
  b.quad(BRICK, [x0, GROUND, z0], [near, landing * alongStair(near) + GROUND, z0], [near, WING.top, z0], [x0, WING.top, z0], OUT.e);
  face(b, BRICK, 'e', z0, near, x1, landing + GROUND, WING.top, [pane(80.2, 81.2, landing, 6.25, 1, { depth: 0.1, fill: METAL, trim: 'darkStone' })]);
}

function stairSolids(b) { // slices, each as high as the sloping wall gets in it
  const { x0, x1, z0, z1, knee } = STAIR, n = 6, out = [boxSolid(b, knee, x1, z0, z1, -Infinity, STAIR.top)];
  for (let i = 0; i < n; i++) {
    const a = x0 + ((knee - x0) * i) / n, c = x0 + ((knee - x0) * (i + 1)) / n;
    out.push(boxSolid(b, a, c, z0, z1, -Infinity, stairWallTop(c)));
  }
  return out;
}

// ---------- the link to Marks Tower ----------
function link(b) {
  const l = LINK, y0 = 0.3, y1 = 3.2, d0 = 299.625, d1 = 300.575, post = 0.06;
  face(b, BRICK, 'n', l.x1, l.z0, l.z1, GROUND, l.top, [
    pane(295.5, d0 - post, y0, y1, 4),
    door((d0 + d1) / 2, d1 - d0, y1, { depth: 0.12, levels: [2.2], trim: METAL }),
    pane(d1 + post, 300.9, y0, y1),
  ]);
  for (const z of [d0 - post, d1]) panel(b, METAL, 'n', l.x1, z, z + post, GROUND, y1, -0.015); // over the brick between them
  face(b, BRICK, 'e', l.z1, LINK_CORNER, l.x1, GROUND, l.top);
  face(b, BRICK, 's', l.x0, l.z0, LINK_WALL_END, GROUND, l.top, [door(297.0, 0.95, 2.2)]);
  crown(b, LINK_ROOF, l.deck, l.top);
}

// ---------- walking ----------
function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Pardee Tower, ${name}`, from, to, 0, kind);
  return [
    go('entrance recess', [ENTRANCE, 276.3], [ENTRANCE, 278.2]),
    go('recess between the slab and the wing', [60.4, 280.2], [63.6, 280.2]),
    go('court beside Marks Tower', [60.4, 297], [65.2, 297]),
    go('between the link and the outside stair', [72, 298], [72, 295.8]),
    go('main door', [ENTRANCE, 278.2], [ENTRANCE, 280.2], 'blocked'),
    go('west shaft door', [74.7, 234], [72.7, 234], 'blocked'),
    go('link north door', [70.4, 300.1], [68.4, 300.1], 'blocked'),
    go('link south door', [65.2, 297], [67.2, 297], 'blocked'),
    go('wing south door', [60.6, 290.9], [62.6, 290.9], 'blocked'),
    go('foot of the outside stair', [73.7, 295.9], [75.7, 295.9], 'blocked'),
  ];
}

export function buildPardeeTower({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  slab(b);
  shafts(b);
  wing(b);
  stair(b);
  link(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = ({ x0, x1, z0, z1 }) => scene(rectangle(x0, x1, z0, z1));
  const outline = scene(FOOTPRINT);
  const linkSolid = [[LINK.x1, LINK.z0], [LINK.x0, LINK.z0], ...LINK_CONTACT, [LINK.x1, LINK.z1]];
  const porch = { height: PORCH.top, ring: box(PORCH) };
  return {
    height: TALL.top,
    collision: [
      ringSolid(b, SLAB_ROOF.ring, -Infinity, SLAB_TOP), // at the fins' fronts: a plinth fills the bays
      boxSolid(b, TALL.x0, TALL.x1, TALL.z0, TALL.z1, -Infinity, TALL.top),
      boxSolid(b, LOWER.x0, LOWER.x1, LOWER.z0, LOWER.z1, -Infinity, LOWER.top),
      ringSolid(b, WING_SOLID, -Infinity, WING.top),
      boxSolid(b, PORCH.x0, PORCH.x1, PORCH.z0, PORCH.z1, PORCH.top, WING.top),
      ...stairSolids(b),
      ringSolid(b, linkSolid, -Infinity, LINK.top),
    ],
    // The footprint first, so no surveyed tree stands inside it, however short
    roofs: [
      { height: 0.1, ring: outline },
      { height: SLAB_DECK, ring: scene(SLAB_ROOF.ring) },
      { height: TALL.deck, ring: box(TALL) },
      { height: LOWER.deck, ring: box(LOWER) },
      { height: WING.deck, ring: scene(WING_ROOF.ring) },
      { height: LINK.deck, ring: scene(linkSolid) },
      porch,
    ],
    ceilings: [porch],
    passages: passages(b),
    minimap: [outline],
  };
}
