// The Colich Track & Field Center (USC code CTF, opened 2022) at the
// south-west corner of Allyson Felix Field. Built from USC's photographs (see
// LANDMARKS.md), street photographs of the entrance and both street walls
// (reference/building-photos/usc-CTF), USC's footprint, and the 2023-24 LiDAR
// (12.8 m roof, 13.6 m at the highest; USC's record gives 4.5 m from its floor count):
//   * red-brown brick walls on a cast-stone base, two cast-stone bands and a
//     coping; on the two street walls one tall window beside the entrance, a
//     row of narrow ones, and an end block with a third row; a red tile eave
//     that stops at the end block;
//   * the entrance: a pavilion of brick piers round a tall pointed stone arch,
//     glazed, on the corner where USC's survey has the main door
//     (BuildingEntrance 1334), up seven risers between two planters.
// Heights and window places were measured in the photographs from the camera's
// recorded position. Guesses: the steps' depth, how far the canopy stands out,
// the hedges' height, the ground windows behind the trees, the window bars, and
// the whole rear (its windows, eave and roof, which may be lower than drawn).
// Left out: a metal street door on the west wall under the first narrow window
// (not among USC's entrances), the handrails, lamps, plaques and downpipes.
// Campus-grid meters (x north, z east).
import { Builder } from './kit.js';
import { wall, banded, row } from './kit-walls.js';
import { passage, ringSolid } from './kit-solids.js';
import { wallsAround, signedArea } from './village.js';
import { CAMPUS_GRID } from './campus-grid.js';

const TOP = 12.8, BASE = 1.0;
const BAND = [5.1, 9.1], BAND_TOP = [5.45, 9.8]; // the two stone bands: bottoms and tops (measured in extra-2-stop32.jpg)
const DOOR = [[-7.6, -355.7], [-5.2, -358.2]]; // the corner face with the main door

const LOWER = [[0, BASE, 'castStone'], [BASE, BAND[0], 'brick'], [BAND[0], BAND_TOP[0], 'castStone'], [BAND_TOP[0], BAND[1], 'brick']];
const UPPER = [[BAND[1], BAND_TOP[1], 'castStone'], [BAND_TOP[1], TOP - 0.5, 'brick'], [TOP - 0.5, TOP, 'castStone']];
const ZONES = [...LOWER, ...UPPER];

const FRAMED = { depth: 0.25, frame: 0.18, frameLayer: 'castStone', reveal: 'castStone', barLayer: 'darkFrame' };

// The street walls (the only two edges over 15 m), in meters from the
// entrance's end. The bays meet at small jogs in USC's outline.
const NARROW = { ...FRAMED, w: 1.0, bars: { across: 1, up: 2 }, barWidth: 0.03 };
const ground = (d) => ({ ...NARROW, d, y: 2.3, h: 1.5 });
const upper = (d) => ({ ...NARROW, d, y: 5.52, h: 2.28 });
const top = (d) => ({ ...NARROW, d, w: 0.9, y: 10.0, h: 1.6 });
const TILED = 12.86; // the tile eave stops here, at the end block
const STREET_BAYS = [
  { from: 0, to: 4.2, zones: [LOWER[0], [BASE, BAND[1], 'brick'], ...UPPER], windows: [{ ...FRAMED, d: 1.65, w: 2.1, y: 2.3, h: 5.2, frame: 0.3, fill: 'glassLight', bars: { across: 2, up: 4 } }] }, // no lower band
  { from: 4.2, to: TILED, zones: ZONES, windows: [6.05, 8.55, 11.05].flatMap((d) => [ground(d), upper(d)]) },
  { from: TILED, to: Infinity, zones: ZONES, windows: [14.7, 18.2].flatMap((d) => [ground(d), upper(d), top(d)]) },
];
const WEST_DOOR = 6.05; // the west wall has the metal street door here, not a ground window

// One street wall from p to q ([x, z], left to right from outside).
// doorFirst: the entrance is at p's end (the south wall), not at q's (the west wall)
function streetWall(b, p, q, doorFirst) {
  const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const along = (s) => [p[0] + ((q[0] - p[0]) * s) / length, p[1] + ((q[1] - p[1]) * s) / length];
  const at = (d) => (doorFirst ? d : length - d);
  for (const { from, to, zones, windows } of STREET_BAYS) {
    const end = Math.min(to, length), s0 = Math.min(at(from), at(end)), s1 = Math.max(at(from), at(end));
    const openings = windows.filter((o) => doorFirst || o.d !== WEST_DOOR || o.y > BAND[0]).map((o) => ({ ...o, at: at(o.d) - s0 }));
    banded(b, zones, along(s0), along(s1), openings, { uStart: s0 });
  }
  eave(b, along(Math.min(at(0), at(TILED))), along(Math.max(at(0), at(TILED))), 11.55);
}

// A strip of tile standing 0.35 m out from a wall, falling 0.35 m from height
// y, closed below and at both ends. p, q: [x, z], left to right from outside.
function eave(b, p, q, y, out = 0.35, drop = 0.35) {
  const length = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / length, dz = (q[1] - p[1]) / length;
  const ox = -dz * out, oz = dx * out, low = y - drop;
  const pw = [p[0], y, p[1]], qw = [q[0], y, q[1]], pb = [p[0], low, p[1]], qb = [q[0], low, q[1]];
  const po = [p[0] + ox, low, p[1] + oz], qo = [q[0] + ox, low, q[1] + oz];
  b.quad('tile', pw, qw, qo, po, [ox, out, oz]);
  b.quad('tile', pb, qb, qo, po, [0, -1, 0]);
  b.tri('tile', pb, po, pw, [-dx, 0, -dz]);
  b.tri('tile', qb, qo, qw, [dx, 0, dz]);
}

// The entrance, in its own meters: s along the corner face (positive to the
// viewer's left from outside), t out of it from the door line
const HALF = 3.6, OUT = 1.4, PAVILION_TOP = TOP + 0.9;
const STONE = 2.7; // half the width of the stone middle; the brick piers stand either side
const ARCH = 1.7; // half the width of the arch
const PIER = [...LOWER, [BAND[1], PAVILION_TOP, 'limestone']];
const FLOOR = 1.0; // the door sill, about 1.0 to 1.2 m in the photographs
const STEPS = { half: 2.1, landing: 1.8, risers: 7, run: 0.33 }; // six treads below the landing
const PLANTER = { s0: STEPS.half, s1: 3.3, t0: OUT, t1: 2.4, top: 1.1, hedge: 1.7 };

export function buildColich({ layers, record, index }) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index);
  const g = new Builder(layers, CAMPUS_GRID, index);
  const [p0, p1] = DOOR, len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const ux = (p1[0] - p0[0]) / len, uz = (p1[1] - p0[1]) / len, ox = uz, oz = -ux; // outward: away from the building (it lies to the north-east)
  const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
  const at = (s, t) => [mid[0] + ux * s + ox * t, mid[1] + uz * s + oz * t];

  // ---------- the building ----------
  const door = DOOR.map(([x, z]) => g.toScene(x, z)), doorMid = g.toScene(...mid);
  const near = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 0.4;
  const isDoor = (p, q) => (near(p, door[0]) && near(q, door[1])) || (near(p, door[1]) && near(q, door[0]));
  const isStreet = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) > 15;
  // The rear: an approximation, in the street walls' heights
  const windows = (length) => {
    const n = Math.floor((length - 1) / 3.2);
    if (n < 1) return [];
    const w = (y, h) => row(n, 0.5, length - 0.5, { ...FRAMED, y, w: 1.3, h, bars: { across: 2, up: 3 } });
    return [...w(1.4, 2.6), ...w(5.6, 2.3), ...w(10.0, 1.6)];
  };
  for (const [outer] of record.polygons) {
    wallsAround(b, ZONES, outer, false, windows, (p, q) => isDoor(p, q) || isStreet(p, q));
    b.flat('gravel', outer.map((p) => [p.x, p.z]), TOP - 0.3);
    // The edges in order, each left to right from outside: ... south street
    // wall, east end, the curved rear, north end, west street wall, entrance
    const ordered = signedArea(outer) > 0 ? [...outer].reverse() : outer, n = ordered.length;
    const edge = (i) => [ordered[i % n], ordered[(i + 1) % n]];
    // The parapet's back, above the gravel
    for (let i = 0; i < n; i++) {
      const [p, q] = edge(i), l = Math.hypot(q.x - p.x, q.z - p.z);
      if (l < 0.01) continue;
      const back = [-(q.z - p.z) / l, 0, (q.x - p.x) / l], low = TOP - 0.3;
      b.quad('castStone', [p.x, low, p.z], [q.x, low, q.z], [q.x, TOP, q.z], [p.x, TOP, p.z], back);
    }
    let south = 0, west = 0;
    for (let i = 0; i < n; i++) {
      const [p, q] = edge(i);
      if (!isStreet(p, q)) continue;
      const doorFirst = Math.hypot(p.x - doorMid.x, p.z - doorMid.z) < Math.hypot(q.x - doorMid.x, q.z - doorMid.z);
      if (doorFirst) south = i; else west = i;
      streetWall(b, [p.x, p.z], [q.x, q.z], doorFirst);
    }
    // The rear's tile edge along the coping: not on the end blocks, which are
    // the short end face and the first facet of the curve at either end
    for (let i = south + 3; i < (west > south ? west : west + n) - 2; i++) {
      const [p, q] = edge(i);
      eave(b, [p.x, p.z], [q.x, q.z], TOP);
    }
  }

  // ---------- the entrance pavilion ----------
  // Brick piers with stone caps either side of a stone middle with the arch.
  // The kit puts the outside on the right of from -> to.
  const front = (s0, s1, zones, openings) => banded(g, zones, at(s0, OUT), at(s1, OUT), openings);
  const under = FLOOR - 0.02; // wall() leaves a 2 cm sliver below an opening: hidden under the floor
  front(HALF, STONE, PIER);
  front(-STONE, -HALF, PIER);
  front(STONE, -STONE, [[0, under, 'castStone'], [under, PAVILION_TOP, 'limestone']], [
    // The glass stands on the surveyed door line, at the back of the deep stone arch
    { at: STONE, y: FLOOR, w: ARCH * 2, h: 8.4, arch: 'pointed', depth: OUT - 0.02, fill: 'glassLight', reveal: 'limestone', frame: 0.4, frameLayer: 'castStone', bars: { across: 4, up: 5 }, barLayer: 'darkFrame' },
  ]);
  const fa = at(-HALF, OUT), fb = at(HALF, OUT), ba = at(-HALF, -0.2), bb = at(HALF, -0.2);
  banded(g, PIER, fa, ba);
  banded(g, PIER, bb, fb);
  wall(g, 'limestone', ba, bb, TOP - 0.35, PAVILION_TOP); // its back, above the roof
  g.flat('gravel', [fa, fb, bb, ba], PAVILION_TOP);

  // A box in the entrance's own meters; soffit: also close it below
  const box = (s0, s1, t0, t1) => [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)];
  const block = (layer, s0, s1, t0, t1, y0, y1, soffit = false) => {
    g.prism(layer, box(s0, s1, t0, t1), y0, y1);
    if (soffit) g.flat(layer, box(s0, s1, t0, t1), y0, -1);
  };

  // The pair of glass doors, just in front of the glass and its bars (which end at t 0.06)
  const leaf = { half: 0.9, top: 3.7, t0: 0.03, t1: 0.11, glass: 0.08 };
  const pane = (s, y) => { const [x, z] = at(s, leaf.glass); return [x, y, z]; };
  g.quad('glassLight', pane(leaf.half, FLOOR), pane(-leaf.half, FLOOR), pane(-leaf.half, leaf.top), pane(leaf.half, leaf.top), [ox, 0, oz]);
  for (const side of [-1, 1]) {
    for (const [s0, s1] of [[0.01, 0.09], [leaf.half - 0.1, leaf.half]]) block('darkFrame', side * s0, side * s1, leaf.t0, leaf.t1, FLOOR, leaf.top);
    block('darkFrame', side * 0.09, side * (leaf.half - 0.1), leaf.t0, leaf.t1, FLOOR, FLOOR + 0.2);
    block('darkFrame', side * 0.09, side * (leaf.half - 0.1), leaf.t0, leaf.t1, leaf.top - 0.12, leaf.top, true);
  }

  // The canopy (a centimeter clear of the arch's sides) and the lettering
  block('darkFrame', -ARCH + 0.01, ARCH - 0.01, 0.03, 2.2, 5.45, 5.57, true);
  g.sign('COLICH TRACK & FIELD CENTER', at(2.3, OUT), at(-2.3, OUT), 12.3, 12.7, '#0E0C0B', true);
  g.sign('3564', at(3.4, OUT), at(2.9, OUT), 5.15, 5.4, '#0E0C0B', true); // on the left pier's stone band

  // The floor in the arch, the landing, six treads and the planters
  const { half, landing, risers, run } = STEPS;
  g.flat('castStone', box(-ARCH, ARCH, 0, OUT), FLOOR);
  block('castStone', -half, half, OUT, landing, 0, FLOOR);
  for (let i = 1; i < risers; i++) block('castStone', -half, half, landing + (i - 1) * run, landing + i * run, 0, FLOOR * (1 - i / risers));
  const P = PLANTER, rim = 0.12;
  for (const side of [-1, 1]) {
    block('castStone', side * P.s0, side * P.s1, P.t0, P.t1, 0, P.top);
    block('hedge', side * (P.s0 + rim), side * (P.s1 - rim), P.t0 + rim, P.t1 - rim, P.top, P.hedge);
  }

  // ---------- walking ----------
  const scene = (points) => points.map(([x, z]) => g.toScene(x, z));
  // Only the pavilion's two sides block walking: the arched doorway between them stays open to the door
  const sides = [scene(box(-HALF, -1.75, OUT, -0.2)), scene(box(1.75, HALF, OUT, -0.2))];
  // The planters block up to the top of their hedges, so nobody stands inside one
  const planters = [-1, 1].map((side) => ringSolid(g, box(side * P.s0, side * P.s1, P.t0, P.t1), -Infinity, P.hedge));
  const foot = landing + risers * run, middle = (landing + foot) / 2; // the slope touches every step's front edge and meets the ground one tread beyond the last
  const go = (name, from, to, y, kind) => passage(g, `Colich Center, ${name}`, at(0, from), at(0, to), y, kind);
  return {
    height: PAVILION_TOP,
    collision: [...record.polygons.flat(), ...sides, ...planters],
    walk: [
      { ring: scene(box(-1.75, 1.75, -0.1, OUT + 0.05)), y: FLOOR },
      { ring: scene(box(-half, half, OUT, landing + 0.05)), y: FLOOR },
      { ring: scene(box(-half, half, landing, foot)), ramp: { from: g.toScene(...at(0, foot)), to: g.toScene(...at(0, landing)), y0: 0, y1: FLOOR } },
    ],
    ceilings: [{ height: BAND_TOP[0], ring: scene(box(-1.75, 1.75, 0, OUT)) }],
    paved: [box(-ARCH, ARCH, 0, OUT), box(-P.s1, P.s1, OUT, P.t1), box(-half, half, P.t1, foot)].map(scene), // no grass or trees through these
    passages: [ // each half of the steps is given at its middle height, within a step of both its ends
      go('steps, lower half', foot + 0.8, middle, FLOOR / 4, 'open'),
      go('steps, upper half, to the door', middle, 0.45, (FLOOR * 3) / 4, 'open'),
      go('main doors', 0.45, -1.2, FLOOR, 'blocked'),
    ],
    minimap: [...record.polygons.flat(), ...sides], // without the planters, as before
  };
}
