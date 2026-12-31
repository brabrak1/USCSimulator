// John Williams Scoring Stage (USC code JWS): a low eight-sided hall of blank
// dark red-brown brick under a hipped clay tile roof, between the Music Complex
// and the television center. No windows; a shut door on each west corner wall and
// gold lettering on two sides. Built from USC's footprint and entrance points,
// LiDAR roof heights and street photographs from four directions (see LANDMARKS.md).
// Measured: the plan, the roof's slopes and ridge, the doors' places.
// Read from photographs: the frieze, the eave's heights, the cream base at the
// northeast and west, the north door, both pieces of lettering.
// Guesses:
//   * the eave's overhang (0.4 m) and how far the doors are set back (0.1 m);
//   * the lower part of the south wall, unseen: blank brick, the base's top sloping;
//   * the southwest door, seen only at a steep angle: the north door mirrored;
//   * the cream underside of the lintel over each door bay, and all colors (by eye).
// Left out: small dark lettering over the southwest door (unreadable), the rise of
// the north walk, planters, lamps. The sunken court to the west is in music-complex.js.
// Everything stands at y = 0 and both doors are shut.
import { Builder } from './kit.js';
import { passage, ringSolid } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'scoringBrick', CREAM = 'limestone', DARK = 'darkStone', JOINT = 'darkFrame', LIP = 'tile';
const GOLD = '#D9B45B';

// ---------- heights ----------
const START = -0.02; // walls start 2 cm down
const FRIEZE = 4.88, SOFFIT = 5.06, FASCIA_TOP = 5.24, EAVE = 5.3, RIDGE = 7.45;
const DOOR_TOP = 2.15;

// ---------- plan ----------
// Campus-grid meters [x toward campus north, z toward campus east]. The corners run
// so that the outside is on the right of each side; base: the cream base's top there.
const CORNERS = [
  { at: [204.73, -137.16], base: 0.15 }, // south side, west end
  { at: [204.73, -125.02], base: 0.5 },
  { at: [207.8, -121.98], base: 0.5 },
  { at: [214.18, -121.98], base: 0.5 },
  { at: [217.19, -125.02], base: 0.5 },
  { at: [217.19, -137.16], base: 0.15 },
  { at: [213.96, -140.38], base: 0.15 },
  { at: [207.93, -140.38], base: 0.15 },
];
const FOOTPRINT = CORNERS.map((c) => c.at);
const EAVE_RING = [ // 0.4 m out from each wall
  [204.33, -137.33], [204.33, -124.85], [207.63, -121.58], [214.35, -121.58],
  [217.59, -124.85], [217.59, -137.33], [214.13, -140.78], [207.76, -140.78],
];
const RIDGE_WEST = [210.96, -134.15], RIDGE_EAST = [210.96, -128.21];

// One side of a ring: at(s, o) is the point `s` along it and `o` out from it
function sideOf(ring, i) {
  const from = ring[i], to = ring[(i + 1) % ring.length];
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  return {
    from, to, length, along: [dx, 0, dz], out: [-dz, 0, dx],
    at: (s, o = 0) => [from[0] + dx * s - dz * o, from[1] + dz * s + dx * o],
    // the other way round: how far along the side, and in from it, a point lies
    measure: ([x, z]) => [(x - from[0]) * dx + (z - from[1]) * dz, (x - from[0]) * dz - (z - from[1]) * dx],
  };
}
const WALLS = FOOTPRINT.map((_, i) => sideOf(FOOTPRINT, i));
const EAVES = EAVE_RING.map((_, i) => sideOf(EAVE_RING, i));
const SOUTHEAST = WALLS[1], NORTHWEST = WALLS[5], WEST = WALLS[6], SOUTHWEST = WALLS[7];

// The door bays: 1.1 m wide, 0.3 m from the corner with the long side (USC
// entrances 155 and 154)
const BAY = { near: 0.3, far: 1.4, depth: 0.1 };
const BAYS = new Map([
  [NORTHWEST, [BAY.near, BAY.far]],
  [SOUTHWEST, [SOUTHWEST.length - BAY.far, SOUTHWEST.length - BAY.near]],
]);
// The stretches of a wall beside its door bay, or all of it
const stretches = (w) => (BAYS.has(w) ? [[0, BAYS.get(w)[0]], [BAYS.get(w)[1], w.length]] : [[0, w.length]]);

// ---------- walls ----------
const up = ([x, z], y) => [x, y, z];

// An upright rectangle on a side, `o` out from it
function rect(b, layer, w, s0, s1, y0, y1, o = 0) {
  const p = w.at(s0, o), q = w.at(s1, o);
  b.quad(layer, up(p, y0), up(q, y0), up(q, y1), up(p, y1), w.out);
}

function doorBay(b, w, [s0, s1]) {
  const o = -BAY.depth, gap = 0.04, line = 0.012;
  for (const [s, way] of [[s0, 1], [s1, -1]]) { // the brick sides of the recess
    const p = w.at(s), q = w.at(s, o);
    b.quad(BRICK, up(p, START), up(q, START), up(q, FRIEZE), up(p, FRIEZE), w.along.map((v) => v * way));
  }
  b.quad(CREAM, up(w.at(s0), FRIEZE), up(w.at(s1), FRIEZE), up(w.at(s1, o), FRIEZE), up(w.at(s0, o), FRIEZE), [0, -1, 0]);
  rect(b, DARK, w, s0, s1, START, DOOR_TOP, o);
  rect(b, CREAM, w, s0, s1, DOOR_TOP, FRIEZE, o);
  // The joint round the single leaf
  const top = DOOR_TOP - gap, proud = o + 0.015;
  rect(b, JOINT, w, s0 + gap, s0 + gap + line, START, top, proud);
  rect(b, JOINT, w, s1 - gap - line, s1 - gap, START, top, proud);
  rect(b, JOINT, w, s0 + gap, s1 - gap, top, top + line, proud);
}

function walls(b) {
  for (const w of WALLS) {
    for (const [s0, s1] of stretches(w)) rect(b, BRICK, w, s0, s1, START, FRIEZE);
    if (BAYS.has(w)) doorBay(b, w, BAYS.get(w));
    rect(b, CREAM, w, 0, w.length, FRIEZE, SOFFIT);
  }
}

// The cream base, a little proud of the brick, with its top and its ends at the doors
const BASE_OUT = 0.015;
function base(b) {
  // Its outer corners, where the faces of two neighboring sides meet
  const outer = WALLS.map((w, i) => {
    const [ax, , az] = WALLS.at(i - 1).out, [cx, , cz] = w.out, k = BASE_OUT / (1 + ax * cx + az * cz);
    return [w.from[0] + (ax + cx) * k, w.from[1] + (az + cz) * k];
  });
  WALLS.forEach((w, i) => {
    const next = (i + 1) % WALLS.length, h0 = CORNERS[i].base, h1 = CORNERS[next].base;
    const top = (s) => h0 + ((h1 - h0) * s) / w.length;
    for (const [s0, s1] of stretches(w)) {
      const p = w.at(s0), q = w.at(s1), y0 = top(s0), y1 = top(s1);
      const po = s0 === 0 ? outer[i] : w.at(s0, BASE_OUT), qo = s1 === w.length ? outer[next] : w.at(s1, BASE_OUT);
      b.quad(CREAM, up(po, START), up(qo, START), up(qo, y1), up(po, y0), w.out);
      b.quad(CREAM, up(p, y0), up(q, y1), up(qo, y1), up(po, y0), [0, 1, 0]);
      if (s0 !== 0) b.quad(CREAM, up(p, START), up(po, START), up(po, y0), up(p, y0), w.along.map((v) => -v));
      if (s1 !== w.length) b.quad(CREAM, up(q, START), up(qo, START), up(qo, y1), up(q, y1), w.along);
    }
  });
}

// ---------- roof ----------
// What each eave side rises to: the whole ridge on the two long sides, else its nearer end
const RISES_TO = [
  [RIDGE_EAST, RIDGE_WEST], [RIDGE_EAST], [RIDGE_EAST], [RIDGE_EAST],
  [RIDGE_WEST, RIDGE_EAST], [RIDGE_WEST], [RIDGE_WEST], [RIDGE_WEST],
];

function roof(b) {
  EAVES.forEach((e, i) => {
    // The closed eave: a level underside, the dark fascia, the tiles' edge
    const w = WALLS[i];
    b.quad(DARK, up(w.from, SOFFIT), up(w.to, SOFFIT), up(e.to, SOFFIT), up(e.from, SOFFIT), [0, -1, 0]);
    rect(b, DARK, e, 0, e.length, SOFFIT, FASCIA_TOP);
    rect(b, LIP, e, 0, e.length, FASCIA_TOP, EAVE);
    // The slope, its tiles laid along the eave and up the slope
    const rise = RIDGE - EAVE;
    const high = RISES_TO[i].map((p) => { const [s, run] = e.measure(p); return [p[0], RIDGE, p[1], s, Math.hypot(run, rise)]; });
    const low = [[...up(e.from, EAVE), 0, 0], [...up(e.to, EAVE), e.length, 0]];
    const run = e.measure(RISES_TO[i][0])[1], n = [e.out[0] * rise, run, e.out[2] * rise];
    if (high.length === 2) b.quad('roof', ...low, ...high, n);
    else b.tri('roof', ...low, high[0], n);
  });
}

// ---------- lettering ----------
// Two lines, each { text, s: from and to along the wall, y: the letters' middle }.
// Capitals fill half a sign's height, so 0.25 m letters need 0.5 m signs; the
// signs overlap, and the second line stands 1 cm further out.
const SIGN_HALF = 0.25;
const fromX = (x) => WEST.from[0] - x; // the west wall runs toward -x
const LETTERING = [
  [WEST, [
    { text: 'THE JOHN WILLIAMS', s: [fromX(212.42), fromX(209.48)], y: 2.01 },
    { text: 'SCORING STAGE', s: [fromX(212.11), fromX(209.79)], y: 1.65 },
  ]],
  [SOUTHEAST, [
    { text: 'THE JOHN WILLIAMS', s: [0.71, 3.61], y: 2.68 },
    { text: 'SCORING STAGE', s: [1.01, 3.3], y: 2.36 },
  ]],
];

function lettering(b) {
  for (const [w, lines] of LETTERING) {
    lines.forEach(({ text, s: [s0, s1], y }, i) => b.sign(text, w.at(s0, i * 0.01), w.at(s1, i * 0.01), y - SIGN_HALF, y + SIGN_HALF, GOLD, true, 'sans'));
  }
}

// ---------- walking ----------
function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Scoring Stage, ${name}`, from, to, 0, kind);
  return [
    go('gap beside the Music Complex', [203.64, -141], [203.64, -122]),
    go('north walk', [219.2, -139], [219.2, -124]),
    go('northwest door', [217.3, -138.47], [216.17, -137.34], 'blocked'),
    go('southwest door', [204.62, -138.47], [205.75, -137.34], 'blocked'),
  ];
}

export function buildScoringStage({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  walls(b);
  base(b);
  roof(b);
  lettering(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const outline = scene(FOOTPRINT);
  return {
    height: RIDGE,
    collision: [ringSolid(b, FOOTPRINT, -Infinity, RIDGE)], // the 0.1 m door recesses do not count
    // The solid ground plan first, so no surveyed tree stands inside
    roofs: [{ height: 0.1, ring: outline }, { height: EAVE, ring: scene(EAVE_RING) }],
    passages: passages(b),
    minimap: [outline],
  };
}
