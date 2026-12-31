// Alice and Eleonore Schoenfeld Symphonic Hall (USC code AES): a windowless cream
// plaster hall under a hipped clay tile roof, joined to the television center by a
// lower flat-roofed link. A steel deck and spiral stair stand in the recess east of
// the link, and a low walled terrace runs along the north side. Built from USC's
// footprint and entrance points, LiDAR roof heights and street photographs from four
// directions (see LANDMARKS.md).
// Measured: the plan, the roof's slopes and ridge, the link's height, the doors' places.
// Read from photographs: the eave, the first two wall joints, the terrace's heights,
// the deck, stair, ladder, lights, fittings and lettering.
// Guesses:
//   * the hall's south wall and the link's west wall, unseen: blank, with the three
//     shut doors USC's data gives (3721, 157, 594), their sizes and looks;
//   * the terrace's gravel top, the eave's overhang (0.35 m), the three western joints;
//   * which way the stair turns (a fair reading); what the panel behind the ladder is;
//   * the link's parapet thickness and roof level; all colors (by eye).
// The terrace is 2.3 m deep here; photographs give 3.1 m, but that would stand on the
// drawn sidewalk, whose edge is at x 260.65.
// Left out: dumpsters, the planter with its rail, globe lamp, bike racks, hedges, the
// west court's step. Everything stands at y = 0 and all doors are shut.
import { Builder, rectangle } from './kit.js';
import { boxSolid, passage, ringSolid } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const PLASTER = 'limestone', TRIM = 'cream', DARK = 'darkFrame', JOINT = 'castStone', SEAM = 'black', GRAVEL = 'gravel';
const INK = '#0E0C0B';

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const HALL = { x0: 242.6, x1: 258.28, z0: -149.51, z1: -127.85, soffit: 7.75, fascia: 0.45, overhang: 0.35, ridge: 10.95 };
const LINK = { x0: 236.51, x1: HALL.x0, z0: -142.49, z1: -129.64, top: 7.5, roof: 7.35, parapet: 0.2 };
const TERRACE = { x1: 260.6, wall: 0.2, top: 0.95, floor: 0.75, railLow: 1.05, railTop: 1.2, railWidth: 0.15 };
const DECK = { z1: HALL.z1, low: 4.35, top: 4.6, rail: 5.65 }; // between the link and the hall's east face
const STAIR = { x: 239.7, z: -127.18, r: 0.76, pole: 0.06, top: 5.75, treads: 22, rise: 0.2, turn: 33, first: 310, thick: 0.05 };
const FOOTPRINT = [
  [HALL.x0, HALL.z0], [HALL.x1, HALL.z0], [HALL.x1, HALL.z1], [HALL.x0, HALL.z1],
  [LINK.x1, LINK.z1], [LINK.x0, LINK.z1], [LINK.x0, LINK.z0], [LINK.x1, LINK.z0],
];
const START = -0.02; // walls start 2 cm down
const EAVE = HALL.soffit + HALL.fascia;

// ---------- upright faces ----------
// A side: which way it looks, and the axis its lengths are measured along
const NORTH = { along: 'z', sign: 1 }, SOUTH = { along: 'z', sign: -1 };
const EAST = { along: 'x', sign: 1 }, WEST = { along: 'x', sign: -1 };

// A flat rectangle looking toward `side`, `o` out from the plane it lies on
function panel(b, layer, side, plane, a0, a1, y0, y1, o = 0) {
  const p = plane + side.sign * o;
  const at = side.along === 'z' ? (a, y) => [p, y, a] : (a, y) => [a, y, p];
  b.quad(layer, at(a0, y0), at(a1, y0), at(a1, y1), at(a0, y1), side.along === 'z' ? [side.sign, 0, 0] : [0, 0, side.sign]);
}

// A box fixed to a wall, `depth` deep; its back is left out
function fixture(b, layer, side, plane, a0, a1, y0, y1, depth) {
  const p0 = Math.min(plane, plane + side.sign * depth), p1 = p0 + depth;
  if (side.along === 'z') b.box(layer, p0, p1, y0, y1, a0, a1, { bottom: true, skip: side.sign > 0 ? 'left' : 'right' });
  else b.box(layer, a0, a1, y0, y1, p0, p1, { bottom: true, skip: side.sign > 0 ? 'back' : 'front' });
}

// A straight bar with a square section between any two points
function strut(b, p, q, half) {
  const d = q.map((v, k) => v - p[k]), length = Math.hypot(...d), level = Math.hypot(d[0], d[2]);
  const e = d.map((v) => v / length);
  const s = level < 1e-6 ? [1, 0, 0] : [-d[2] / level, 0, d[0] / level];
  const u = [-s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1]];
  const minus = (v) => v.map((n) => -n);
  const at = (o, i, j) => o.map((v, k) => v + (s[k] * i + u[k] * j) * half);
  for (const [n, i0, j0, i1, j1] of [[s, 1, -1, 1, 1], [minus(s), -1, -1, -1, 1], [u, -1, 1, 1, 1], [minus(u), -1, -1, 1, -1]]) {
    b.quad(DARK, at(p, i0, j0), at(q, i0, j0), at(q, i1, j1), at(p, i1, j1), n);
  }
  for (const [o, n] of [[p, minus(e)], [q, e]]) b.quad(DARK, at(o, -1, -1), at(o, 1, -1), at(o, 1, 1), at(o, -1, 1), n);
}

// ---------- the hall and the link ----------
const JOINTS = [-131.67, -135.3, -138.95, -142.6, -146.2]; // the first two measured, the rest at the same spacing

function hall(b) {
  const top = HALL.soffit + 0.01;
  panel(b, PLASTER, NORTH, HALL.x1, HALL.z0, HALL.z1, TERRACE.floor - 0.05, top); // the terrace hides its foot
  panel(b, PLASTER, EAST, HALL.z1, HALL.x0, HALL.x1, START, top);
  panel(b, PLASTER, WEST, HALL.z0, HALL.x0, HALL.x1, START, top);
  // The south wall: whole beside the link, and the strip over the link's roof
  panel(b, PLASTER, SOUTH, HALL.x0, HALL.z0, LINK.z0, START, top);
  panel(b, PLASTER, SOUTH, HALL.x0, LINK.z1, HALL.z1, START, top);
  panel(b, PLASTER, SOUTH, HALL.x0, LINK.z0, LINK.z1, LINK.roof - 0.05, top);
  for (const z of JOINTS) panel(b, JOINT, NORTH, HALL.x1, z - 0.0075, z + 0.0075, TERRACE.floor, HALL.soffit, 0.01);
  b.hipRoof(HALL.x0, HALL.x1, HALL.z0, HALL.z1, HALL.soffit, HALL.ridge - EAVE, { overhang: HALL.overhang, ridge: 'z', soffit: TRIM, fascia: HALL.fascia });
}

function link(b) {
  const { x0, x1, z0, z1, top, roof, parapet: t } = LINK;
  panel(b, PLASTER, EAST, z1, x0, x1, START, top);
  panel(b, PLASTER, WEST, z0, x0, x1, START, top); // the television center covers the south
  b.flat(GRAVEL, rectangle(x0 + t, x1, z0 + t, z1 - t), roof);
  // The parapet's inner faces and its flat top
  panel(b, PLASTER, EAST, z0 + t, x0 + t, x1, roof, top);
  panel(b, PLASTER, WEST, z1 - t, x0 + t, x1, roof, top);
  panel(b, PLASTER, NORTH, x0 + t, z0 + t, z1 - t, roof, top);
  b.flat(PLASTER, rectangle(x0, x1, z0, z0 + t), top);
  b.flat(PLASTER, rectangle(x0, x1, z1 - t, z1), top);
  b.flat(PLASTER, rectangle(x0, x0 + t, z0 + t, z1 - t), top);
}

// ---------- north terrace ----------
function terrace(b) {
  const { x1, wall: t, top, floor, railLow, railTop, railWidth } = TERRACE, x0 = HALL.x1, { z0, z1 } = HALL;
  panel(b, PLASTER, NORTH, x1, z0, z1, START, top);
  panel(b, PLASTER, EAST, z1, x0, x1, START, top);
  panel(b, PLASTER, WEST, z0, x0, x1, START, top);
  panel(b, PLASTER, SOUTH, x1 - t, z0 + t, z1 - t, floor, top);
  panel(b, PLASTER, WEST, z1 - t, x0, x1 - t, floor, top);
  panel(b, PLASTER, EAST, z0 + t, x0, x1 - t, floor, top);
  b.flat(PLASTER, rectangle(x1 - t, x1, z0, z1), top);
  b.flat(PLASTER, rectangle(x0, x1 - t, z0, z0 + t), top);
  b.flat(PLASTER, rectangle(x0, x1 - t, z1 - t, z1), top);
  b.flat(GRAVEL, rectangle(x0, x1 - t, z0 + t, z1 - t), floor);

  // The dark rail along the middle of the wall's top, ending against the hall
  const x = x1 - t / 2, west = z0 + t / 2, east = z1 - t / 2, h = railWidth / 2;
  b.box(DARK, x - h, x + h, railLow, railTop, west - h, east + h, { bottom: true });
  for (const z of [west, east]) b.box(DARK, x0, x - h, railLow, railTop, z - h, z + h, { bottom: true, skip: 'left right' });
  const post = (px, pz) => b.box(DARK, px - 0.05, px + 0.05, top, railLow, pz - 0.05, pz + 0.05, { skip: 'top' });
  const spans = 11;
  for (let i = 0; i <= spans; i++) post(x, west + ((east - west) * i) / spans);
  for (const z of [west, east]) post((x0 + x) / 2, z);
}

// ---------- deck and ladder ----------
const RAIL_Z = DECK.z1 - 0.03;
const RAILED = [[236.6, 238.5], [240.2, 242.5]]; // open between them, to the stair

function deck(b) {
  b.box(DARK, LINK.x0, LINK.x1, DECK.low, DECK.top, LINK.z1, DECK.z1, { bottom: true, skip: 'back left right' });
  for (const [x0, x1] of RAILED) {
    for (const x of [x0, (x0 + x1) / 2, x1]) b.box(DARK, x - 0.025, x + 0.025, DECK.top, DECK.rail - 0.05, RAIL_Z - 0.025, RAIL_Z + 0.025, { skip: 'top' });
    for (const [low, high] of [[4.68, 4.72], [5.12, 5.16], [DECK.rail - 0.05, DECK.rail]]) {
      b.box(DARK, x0 - 0.025, x1 + 0.025, low, high, RAIL_Z - 0.025, RAIL_Z + 0.025, { bottom: true });
    }
    // Thin bars, as flat strips seen from both sides
    const n = Math.round((x1 - x0) / 0.12);
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      for (const side of [EAST, WEST]) panel(b, DARK, side, RAIL_Z, x - 0.0075, x + 0.0075, 4.72, DECK.rail - 0.05);
    }
  }
}

function ladder(b) {
  const x0 = 240.7, x1 = 241.2, z = LINK.z1 + 0.2, top = 8.5, half = 0.025;
  panel(b, DARK, EAST, LINK.z1, x0, x1, DECK.top, LINK.top, 0.02);
  const back = LINK.z1 - LINK.parapet / 2; // over the wall and down onto the parapet
  for (const x of [x0, x1]) {
    strut(b, [x, DECK.top, z], [x, top, z], half);
    strut(b, [x, top - half, z - half], [x, top - half, back - half], half);
    strut(b, [x, LINK.top, back], [x, top - 2 * half, back], half);
  }
  for (let y = DECK.top + 0.3; y < LINK.top + 0.1; y += 0.3) strut(b, [x0 + half, y, z], [x1 - half, y, z], 0.0125);
}

// ---------- spiral stair ----------
// The point at a campus bearing (0 = campus north, 90 = campus east) from the pole
const around = (bearing, r) => {
  const a = (bearing * Math.PI) / 180;
  return [STAIR.x + Math.cos(a) * r, STAIR.z + Math.sin(a) * r];
};

function stair(b) {
  const { x, z, r, pole, top, treads, rise, turn, first, thick } = STAIR;
  b.cylinder(DARK, x, z, pole, START, top, { sides: 8 });

  const slab = (points, y) => {
    b.prism(DARK, points, y - thick, y);
    b.flat(DARK, points, y - thick, -1);
  };
  // The landing, out to the deck's edge
  const from = around(first - 90, r), to = around(first, r);
  slab([[x, z], from, [from[0], DECK.z1], [to[0], DECK.z1], to], DECK.top);
  // The treads go down clockwise as seen from above
  for (let i = 0; i < treads; i++) {
    const a0 = first + turn * i, a1 = a0 + turn, y = DECK.top - rise * (i + 1);
    slab([around(a0, 0.04), around(a0, r), around(a0 + turn / 2, r), around(a1, r), around(a1, 0.04)], y);
  }

  // The outer handrail, 0.9 m over the middle of each tread, on one upright a tread
  const railR = r - 0.02, height = 0.9;
  const railAt = (t) => { // t: treads down from the landing
    const [px, pz] = around(first + turn * t, railR);
    return [px, DECK.top + height - rise * (t + 0.5), pz];
  };
  for (let i = 0; i < treads; i++) {
    const p = railAt(i + 0.5);
    strut(b, [p[0], p[1] - height, p[2]], p, 0.0125);
  }
  for (let k = 0; k < treads * 2; k++) strut(b, railAt(k / 2), railAt((k + 1) / 2), 0.02);
  // Rails joining the deck's two inner posts to the handrail and the pole
  strut(b, [RAILED[1][0], DECK.rail - 0.025, RAIL_Z], railAt(0), 0.02);
  for (const y of [5.14, DECK.rail - 0.025]) strut(b, [RAILED[0][1], y, RAIL_Z], [x, y, z], 0.02);
}

// ---------- doors, fittings, lights ----------
// Flush shut doors: { side, plane, from, to, top, pair }
const DOORS = [
  { side: EAST, plane: LINK.z1, from: 238.75, to: 239.8, top: 2.2 }, // 595, seen
  { side: SOUTH, plane: HALL.x0, from: -129.55, to: -128.65, top: 2.25 }, // 258, seen
  { side: WEST, plane: LINK.z0, from: 238.88, to: 240.08, top: 2.2 }, // 594, unseen
  { side: SOUTH, plane: HALL.x0, from: -145.78, to: -143.88, top: 2.2, pair: true }, // 3721, unseen
  { side: SOUTH, plane: HALL.x0, from: -149.11, to: -148.21, top: 2.2 }, // 157, unseen
];
const LIGHTS = [ // their middles, at y 5.0
  [NORTH, HALL.x1, [-130.3, -139, -147.4]],
  [WEST, HALL.z0, [256.45, 245.5]],
];

function fittings(b) {
  for (const { side, plane, from, to, top, pair } of DOORS) {
    const gap = 0.05, line = 0.015, seam = (a0, a1, y0, y1) => panel(b, SEAM, side, plane, a0, a1, y0, y1, 0.02);
    panel(b, DARK, side, plane, from, to, START, top, 0.01);
    seam(from + gap, from + gap + line, START, top - gap);
    seam(to - gap - line, to - gap, START, top - gap);
    seam(from + gap, to - gap, top - gap, top - gap + line);
    if (pair) seam((from + to - line) / 2, (from + to + line) / 2, START, top - gap);
  }
  for (const [side, plane, places] of LIGHTS) for (const a of places) fixture(b, DARK, side, plane, a - 0.3, a + 0.3, 4.85, 5.15, 0.35);
  panel(b, DARK, WEST, HALL.z0, 243.1, 243.7, 1.5, 2.4, 0.015);

  // On the link's east wall: a cabinet, a louver and a small light
  fixture(b, 'steel', EAST, LINK.z1, 240.1, 240.95, 1, 1.95, 0.15);
  fixture(b, DARK, EAST, LINK.z1, 239.47, 239.73, 6.9, 7.1, 0.18);
  const louver = { x0: 241, x1: 242.15, y0: 0.3, y1: 1.4, slats: 8 }, pitch = (louver.y1 - louver.y0) / louver.slats;
  panel(b, DARK, EAST, LINK.z1, louver.x0, louver.x1, louver.y0, louver.y1, 0.01);
  for (let i = 0; i < louver.slats; i++) { // plaster-colored slats over dark gaps
    const y = louver.y0 + pitch * i;
    panel(b, PLASTER, EAST, LINK.z1, louver.x0 + 0.03, louver.x1 - 0.03, y + pitch * 0.5, y + pitch, 0.02);
  }
}

// ---------- lettering ----------
// Capitals fill half a sign's height, so 0.25 m letters need 0.5 m signs; the
// signs overlap, and the second line stands 1 cm further out.
const SIGN_HALF = 0.25, LINES = [3.225, 2.875];
const NAMES = [ // where the first line starts and ends, left to right as read
  [NORTH, HALL.x1, -135.7, -141],
  [WEST, HALL.z0, 248.4, 243.15],
  [EAST, HALL.z1, 243, 248.2],
];

function lettering(b) {
  const write = (text, side, plane, from, to, y, o) => {
    const p = plane + side.sign * o, at = (a) => (side.along === 'z' ? [p, a] : [a, p]);
    b.sign(text, at(from), at(to), y - SIGN_HALF, y + SIGN_HALF, INK, true, 'sans');
  };
  for (const [side, plane, from, to] of NAMES) {
    write('ALICE AND ELEONORE SCHOENFELD', side, plane, from, to, LINES[0], 0);
    write('SYMPHONIC HALL', side, plane, from, from + Math.sign(to - from) * 2.5, LINES[1], 0.01);
  }
  // The street number, over the letter A
  write('3450', WEST, HALL.z0, 257.95, 257.2, 3.075, 0);
  write('A', WEST, HALL.z0, 257.7, 257.45, 2.775, 0.01);
}

// ---------- walking ----------
function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Schoenfeld Hall, ${name}`, from, to, 0, kind);
  return [
    go('recess under the deck', [237.5, -126.3], [237.5, -129]),
    go('east walk', [235.5, -125.6], [244, -125.6]),
    go('west court', [240.3, -151.5], [240.3, -144]),
    go('door 595', [239.27, -129], [239.27, -130.6], 'blocked'),
    go('door 594', [239.48, -143.4], [239.48, -141.6], 'blocked'),
    go('door 3721', [241.7, -144.83], [243.5, -144.83], 'blocked'),
    go('door 157', [241.7, -148.66], [243.5, -148.66], 'blocked'),
    go('north terrace', [261.4, -138.7], [259.4, -138.7], 'blocked'),
  ];
}

export function buildSchoenfeldHall({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  hall(b);
  link(b);
  terrace(b);
  deck(b);
  ladder(b);
  stair(b);
  fittings(b);
  lettering(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const outline = scene(FOOTPRINT), o = HALL.overhang;
  const deckRing = scene(rectangle(LINK.x0, LINK.x1, LINK.z1, DECK.z1));
  const stairRing = Array.from({ length: 12 }, (_, i) => around(i * 30, 0.82));
  return {
    height: HALL.ridge,
    collision: [
      ringSolid(b, FOOTPRINT, -Infinity, HALL.ridge),
      boxSolid(b, HALL.x1, TERRACE.x1, HALL.z0, HALL.z1, -Infinity, 1.25), // too high to jump onto
      ringSolid(b, stairRing, -Infinity, STAIR.top), // too tight to climb
      boxSolid(b, LINK.x0, LINK.x1, LINK.z1, DECK.z1, DECK.low, DECK.top),
    ],
    roofs: [
      // The solid ground plan first, so no surveyed tree stands inside
      { height: 0.1, ring: outline },
      { height: 0.1, ring: scene(rectangle(HALL.x1, TERRACE.x1, HALL.z0, HALL.z1)) },
      { height: EAVE, ring: scene(rectangle(HALL.x0 - o, HALL.x1 + o, HALL.z0 - o, HALL.z1 + o)) },
      { height: LINK.top, ring: scene(rectangle(LINK.x0, LINK.x1, LINK.z0, LINK.z1)) },
      { height: DECK.low, ring: deckRing },
    ],
    ceilings: [{ ring: deckRing, height: DECK.low }], // under the deck
    passages: passages(b),
    minimap: [outline],
  };
}
