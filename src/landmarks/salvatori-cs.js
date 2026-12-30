// Henry Salvatori Computer Science Center (USC code SAL): a three-story block
// with four blank brick corner piers, deep white sunshades on wedge-shaped
// beams over bands of dark glass, and a low blank brick wing along its north
// side with an entrance at either end. Built from USC's footprint and entrance
// points, LiDAR roof heights, five street photographs and a 2024 aerial
// photograph (see LANDMARKS.md).
// Measured: the wall lines, the main roof (12.3 m), the wing's deck (4.0 m),
// the rooftop box's top (16.9 m), the doors' places.
// Read from photographs: the sunshades' and piers' tops, the 1.1 m fascias, the
// piers' inner edges, the 3 + 3 panes and the column between them, the
// lettering; from the aerial, the sunshades' depth and the box's plan.
// Guesses:
//   * the beams' depth at the wall (0.6 m) and their number on the long sides;
//   * the upper windows' sills (hidden by the fascias), and the pane counts of
//     the south and north sides (the south was only seen at a steep angle);
//   * every door's height, the southwest notch door's width, the look of every
//     door but the louvered one;
//   * the northwest pier's finish (it was netted), the depth of the two north
//     notches and the line of the north window wall (mirrored from the south);
//   * the rooftop box's plain white walls, the wing's roof color and the inside
//     of its parapet, the copings' thickness.
// Everything stands at y = 0 and all doors are shut. Left out: the ramp, low
// walls and railing along the south side, whose size is unknown.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'salvatoriBrick', WHITE = 'offWhite', FLAT = 'gravel', BAR = 'darkFrame', PANEL = 'darkStone';
const GROUND = -0.02; // walls start 2 cm down
const LAP = 0.05; // walls standing on a roof start this far below its surface

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const SOUTH = -296.05, NORTH = -277.4, WEST = -296.98, EAST = -249.6; // the piers' outer faces
const BAY = { x0: -291.5, x1: -282.0 }; // the window bays between the piers, east and west
const FRONT = { south: -296.46, north: -277.04, z0: -288.82, z1: -257.93 }; // the long window walls
const PIER_W = -290.5, PIER_E = -256.25; // the piers' faces toward the notches
const BACK = { se: -294.5, sw: -294.4, north: -279.0 }; // the notches' back walls
const WING = { north: -263.04, west: -293.99, east: -252.45 }; // its outer faces, and the fascias'
const EAST_DOORS = { z: -252.97, x: -267.2 }; // the recessed entrance walls, and where the brick ends begin
const WEST_DOORS = { z: -293.49, x: -265.65 };
const BOX = { x0: -291.5, x1: -282.6, z0: -279.8, z1: -264.4 }; // on the main roof

// back: the notch behind the pier; sx, sz: the way its street faces look
const PIERS = [
  { x0: SOUTH, x1: BAY.x0, z0: PIER_E, z1: EAST, sx: -1, sz: 1, back: BACK.se },
  { x0: BAY.x1, x1: NORTH, z0: PIER_E, z1: EAST, sx: 1, sz: 1, back: BACK.north, wing: EAST_DOORS.z },
  { x0: SOUTH, x1: BAY.x0, z0: WEST, z1: PIER_W, sx: -1, sz: -1, back: BACK.sw },
  { x0: BAY.x1, x1: NORTH, z0: WEST, z1: PIER_W, sx: 1, sz: -1, back: BACK.north, wing: WEST_DOORS.z },
];

// ---------- heights ----------
const ROOF = 12.3, PIER_TOP = 12.7, BOX_TOP = 16.9;
const DECK = 4.0, WING_TOP = 4.5, FASCIA_FOOT = 2.9;
const COPING = 0.08, LIP = 0.03, PARAPET = 0.3; // coping: height, how far it stands out; the wing parapet's thickness
const SHADES = [4.6, 8.5, 12.4], SHADE = 1.1, WEDGE = 0.6; // tops; the slab; the beams' depth below it at the wall
const SHADE_FOOT = SHADE + WEDGE; // from a sunshade's top down to its beams' lowest point

// ---------- sunshades ----------
// axis: the way each runs, from a0 to a1; wall and edge: its back and its front
const SHADE_ROWS = [
  { axis: 'x', a0: BAY.x0, a1: BAY.x1, wall: EAST, edge: -247.4, bays: 6, tops: SHADES },
  { axis: 'x', a0: BAY.x0, a1: BAY.x1, wall: WEST, edge: -298.9, bays: 6, tops: SHADES },
  { axis: 'z', a0: FRONT.z0, a1: FRONT.z1, wall: FRONT.south, edge: -298.7, bays: 20, tops: SHADES },
  { axis: 'z', a0: FRONT.z0, a1: FRONT.z1, wall: FRONT.north, edge: -274.8, bays: 20, tops: SHADES.slice(1) },
];
const BEAM = 0.2; // their thickness
const shadePlan = ({ axis, a0, a1, wall: w, edge }) => {
  const lo = Math.min(w, edge), hi = Math.max(w, edge);
  return axis === 'x' ? { x0: a0, x1: a1, z0: lo, z1: hi } : { x0: lo, x1: hi, z0: a0, z1: a1 };
};

// ---------- openings (mid: their middle on the plan) ----------
const PANE_ROWS = [[0.3, 3.45], [4.65, 7.35], [8.55, 11.25]]; // sill and head on each floor
const GLASS_BACK = 0.15, TRANSOM = 0.7; // the glass's depth in the wall; the level bar's height above the sill
const windows = (from, to, across, rows = PANE_ROWS) => rows.map(([y, top]) => ({
  mid: (from + to) / 2, w: to - from, y, h: top - y, depth: GLASS_BACK, fill: 'glassLight', reveal: BAR,
  bars: { across, up: 0 }, barLayer: BAR, barWidth: 0.04,
}));
const COLUMN = { x: -286.75, half: 0.225, proud: 0.07 };
const BAY_WINDOWS = [
  ...windows(BAY.x0 + 0.1, COLUMN.x - COLUMN.half, 3),
  ...windows(COLUMN.x + COLUMN.half, BAY.x1 - 0.1, 3),
];
const SOUTH_WINDOWS = windows(-288.6, -258.15, 20);
const NORTH_WINDOWS = windows(-288.6, -258.15, 20, PANE_ROWS.slice(1));

const door = (mid, w, h = 2.2, more = {}) => ({ mid, w, y: GROUND, h: h - GROUND, depth: 0.1, fill: BAR, reveal: BRICK, ...more });
const PAIR = { bars: { across: 2, up: 0 }, barLayer: PANEL, barWidth: 0.02 }; // the line between two leaves
const GLASS_PAIR = { depth: 0.15, fill: 'glass', reveal: BAR, bars: { across: 2, up: 0 }, barLayer: BAR };
const LOUVERED = door(-273.55, 1.8, 2.2, PAIR);
const NORTH_DOORS = [door(-283.1, 0.9), door(-277.06, 0.9), door(-275.4, 0.9), LOUVERED, door(-256.6, 1.8, 2.2, PAIR)];
const EAST_ENTRANCES = [-270.28, -274.31].map((x) => door(x, 1.82, 2.3, GLASS_PAIR));
const WEST_ENTRANCES = [door(-274.27, 1.82, 2.3, GLASS_PAIR)];
const NOTCH_DOOR = door(-289.66, 1.0, 2.2, { reveal: WHITE });
const PIER_DOOR = door(-251.8, 0.9);

// ---------- helpers ----------
const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);

// A wall along x facing east (out 1) or west (-1), and one along z facing north
// (1) or south (-1). Brick courses run on from one piece of a wall to the next.
function alongX(b, layer, z, x0, x1, out, y0, y1, openings = []) {
  const from = out > 0 ? x0 : x1, to = out > 0 ? x1 : x0;
  wall(b, layer, [from, z], [to, z], y0, y1, openings.map((o) => ({ ...o, at: Math.abs(o.mid - from) })), { uStart: out * from });
}
function alongZ(b, layer, x, z0, z1, out, y0, y1, openings = []) {
  const from = out > 0 ? z1 : z0, to = out > 0 ? z0 : z1;
  wall(b, layer, [x, from], [x, to], y0, y1, openings.map((o) => ({ ...o, at: Math.abs(o.mid - from) })), { uStart: -out * from });
}

// A pale upright strip wrapped round an outer corner that looks toward (sx, sz)
function cornerStrip(b, x, z, sx, sz, width, proud, top) {
  const span = (v, s) => [v + s * proud, v - s * (width - proud)].sort((p, q) => p - q);
  b.box(WHITE, ...span(x, sx), GROUND, top, ...span(z, sz));
}

// ---------- the parts ----------
function pier(b, p) {
  const { x0, x1, z0, z1, sx, sz, back, wing } = p, top = PIER_TOP - COPING, above = ROOF - LAP;
  const outX = sx > 0 ? x1 : x0, inX = sx > 0 ? x0 : x1, outZ = sz > 0 ? z1 : z0, inZ = sz > 0 ? z0 : z1;
  const low = wing === undefined ? GROUND : DECK - LAP; // the north piers rise through the wing's roof
  const between = (u, v) => [Math.min(u, v), Math.max(u, v)];

  alongX(b, BRICK, outZ, x0, x1, sz, GROUND, top); // east or west street face
  if (wing === undefined) alongZ(b, BRICK, outX, z0, z1, sx, GROUND, top);
  else {
    alongZ(b, BRICK, outX, ...between(wing, outZ), sx, GROUND, top, sz > 0 ? [PIER_DOOR] : []);
    alongZ(b, BRICK, outX, ...between(inZ, wing), sx, low, top);
  }
  alongX(b, BRICK, inZ, ...between(back, outX), -sz, low, top); // toward the notch
  alongX(b, BRICK, inZ, ...between(back, inX), -sz, above, top); // and what shows above the roof
  alongZ(b, BRICK, inX, z0, z1, -sx, above, top);
  b.box(WHITE, x0 - LIP, x1 + LIP, top, PIER_TOP, z0 - LIP, z1 + LIP, { bottom: true, topLayer: FLAT });

  // A dark joint down the middle of each street face, a downspout at the corner
  const half = 0.025, x = (x0 + x1) / 2, z = (z0 + z1) / 2, faceZ = outZ + sz * 0.015, faceX = outX + sx * 0.015;
  const foot = wing === undefined ? GROUND : WING_TOP; // below that, the wing's end wall meets the pier there
  b.quad(BAR, [x - half, GROUND, faceZ], [x + half, GROUND, faceZ], [x + half, top, faceZ], [x - half, top, faceZ], [0, 0, sz]);
  b.quad(BAR, [faceX, foot, z - half], [faceX, foot, z + half], [faceX, top, z + half], [faceX, top, z - half], [sx, 0, 0]);
  cornerStrip(b, outX, outZ, sx, sz, 0.12, 0.05, top);
}

function sunshade(b, row, top) {
  const { axis, a0, a1, wall: w, edge, bays } = row, r = shadePlan(row), out = Math.sign(edge - w), low = top - SHADE;
  // Against the wall it has no face, except the top one, which stands a little above the roof
  const against = axis === 'x' ? (out > 0 ? 'back' : 'front') : (out > 0 ? 'left' : 'right');
  b.box(WHITE, r.x0, r.x1, low, top, r.z0, r.z1, { skip: top > ROOF ? '' : against, bottom: true });

  const p = (s, o, y) => (axis === 'x' ? [s, y, o] : [o, y, s]);
  for (let i = 0; i <= bays; i++) {
    const s0 = a0 + ((a1 - a0 - BEAM) * i) / bays, s1 = s0 + BEAM;
    // Level with the fascia's foot at its edge, deepest at the back. All but the end ones run in to the glass.
    const back = i === 0 || i === bays ? w : w - out * GLASS_BACK, deep = low - WEDGE;
    for (const [s, n] of [[s0, -1], [s1, 1]]) b.tri(WHITE, p(s, edge, low), p(s, back, low), p(s, back, deep), p(n, 0, 0));
    b.quad(WHITE, p(s0, edge, low), p(s1, edge, low), p(s1, back, deep), p(s0, back, deep), p(0, out * WEDGE, -Math.abs(edge - back)));
  }
}

// The level bar across each band of windows; face: the wall's plane, out: the way it looks
function transoms(b, axis, face, out, openings) {
  const t = face - out * (GLASS_BACK - 0.05), p = (s, y) => (axis === 'x' ? [s, y, t] : [t, y, s]);
  for (const o of openings) {
    const s0 = o.mid - o.w / 2, s1 = o.mid + o.w / 2, y = o.y + TRANSOM;
    b.quad(BAR, p(s0, y - 0.04), p(s1, y - 0.04), p(s1, y + 0.04), p(s0, y + 0.04), axis === 'x' ? [0, 0, out] : [out, 0, 0]);
  }
}

function mainBlock(b) {
  const f = FRONT, onWing = DECK - LAP;
  // The bays between the piers, each with a column up its middle
  for (const [z, out] of [[EAST, 1], [WEST, -1]]) {
    alongX(b, WHITE, z, BAY.x0, BAY.x1, out, GROUND, ROOF, BAY_WINDOWS);
    transoms(b, 'x', z, out, BAY_WINDOWS);
    const front = z + out * COLUMN.proud;
    SHADES.forEach((top, i) => {
      b.box(WHITE, COLUMN.x - COLUMN.half, COLUMN.x + COLUMN.half, i ? SHADES[i - 1] : GROUND, top - SHADE,
        Math.min(z, front), Math.max(z, front), { skip: out > 0 ? 'top back' : 'top front' });
    });
  }
  // The long window walls
  alongZ(b, WHITE, f.south, f.z0, f.z1, -1, GROUND, ROOF, SOUTH_WINDOWS);
  transoms(b, 'z', f.south, -1, SOUTH_WINDOWS);
  alongZ(b, WHITE, f.north, f.z0, f.z1, 1, onWing, ROOF, NORTH_WINDOWS);
  transoms(b, 'z', f.north, 1, NORTH_WINDOWS);
  // Their end walls, and the backs of the four notches
  alongX(b, WHITE, f.z1, f.south, BACK.se, 1, GROUND, ROOF);
  alongX(b, WHITE, f.z0, f.south, BACK.sw, -1, GROUND, ROOF);
  alongX(b, WHITE, f.z1, BACK.north, f.north, 1, onWing, ROOF);
  alongX(b, WHITE, f.z0, BACK.north, f.north, -1, onWing, ROOF);
  alongZ(b, WHITE, BACK.se, f.z1, PIER_E, -1, GROUND, ROOF);
  alongZ(b, WHITE, BACK.sw, PIER_W, f.z0, -1, GROUND, ROOF, [NOTCH_DOOR]);
  alongZ(b, WHITE, BACK.north, f.z1, PIER_E, 1, onWing, ROOF);
  alongZ(b, WHITE, BACK.north, PIER_W, f.z0, 1, onWing, ROOF);

  for (const p of PIERS) pier(b, p);
  for (const row of SHADE_ROWS) for (const top of row.tops) sunshade(b, row, top);
  b.flat(FLAT, MAIN_PLAN, ROOF);
  b.box(WHITE, BOX.x0, BOX.x1, ROOF, BOX_TOP, BOX.z0, BOX.z1, { topLayer: FLAT });
}

function wing(b) {
  const top = WING_TOP - COPING, n = WING.north, inner = n - PARAPET;
  alongZ(b, BRICK, n, WING.west, WING.east, 1, GROUND, top, NORTH_DOORS);
  // The louvered door's slats
  const slat = n - LOUVERED.depth + 0.055, half = LOUVERED.w / 2 - 0.08;
  for (const z of [LOUVERED.mid - half / 2 - 0.04, LOUVERED.mid + half / 2 + 0.04]) {
    for (let y = 0.15; y < 2.05; y += 0.16) {
      const z0 = z - half / 2, z1 = z + half / 2;
      b.quad(PANEL, [slat, y, z0], [slat, y, z1], [slat, y + 0.07, z1], [slat, y + 0.07, z0], [1, 0, 0]);
    }
  }
  // Either end: the brick corner, then the entrance set back under its white fascia
  for (const [e, z, out, doors] of [[EAST_DOORS, WING.east, 1, EAST_ENTRANCES], [WEST_DOORS, WING.west, -1, WEST_ENTRANCES]]) {
    const z0 = Math.min(e.z, z), z1 = Math.max(e.z, z), back = z - out * PARAPET;
    alongX(b, BRICK, z, e.x, n, out, GROUND, top);
    alongZ(b, BRICK, e.x, z0, z1, -1, GROUND, FASCIA_FOOT);
    alongX(b, PANEL, e.z, NORTH, e.x, out, GROUND, FASCIA_FOOT, doors);
    alongX(b, WHITE, z, NORTH, e.x, out, FASCIA_FOOT, top);
    b.flat(WHITE, rectangle(NORTH, e.x, z0, z1), FASCIA_FOOT, -1);
    // The parapet's inside face and its coping
    alongX(b, WHITE, back, NORTH, inner, -out, DECK - LAP, top);
    b.box(WHITE, NORTH, inner, top, WING_TOP, Math.min(back, z + out * LIP), Math.max(back, z + out * LIP), { skip: 'left right', bottom: true });
    cornerStrip(b, n, z, 1, out, 0.15, 0.03, top);
  }
  alongZ(b, WHITE, inner, WING.west + PARAPET, WING.east - PARAPET, -1, DECK - LAP, top);
  b.box(WHITE, inner, n + LIP, top, WING_TOP, WING.west - LIP, WING.east + LIP, { bottom: true });
  b.flat(FLAT, [
    [NORTH, WING.east - PARAPET], [inner, WING.east - PARAPET], [inner, WING.west + PARAPET], [NORTH, WING.west + PARAPET], ...WING_INNER,
  ], DECK);
}

function lettering(b) {
  // Capitals fill half of a sign's height, so these come out about 0.18 m tall
  const line = (text, x0, x1, y) => b.sign(text, [x0, WING.east], [x1, WING.east], y - 0.18, y + 0.18, '#1E1E20', true, 'sans');
  line('HENRY SALVATORI', -272.7, -270.8, 3.865);
  line('COMPUTER SCIENCE CENTER', -273.3, -270.2, 3.495);
  b.sign('941', [WING.north, -292.79], [WING.north, -293.21], 3.89, 4.25, '#1E1E20', true, 'sans');
}

// ---------- outlines ----------
// The main block's north edge from its northwest corner to its northeast one,
// notches included: where the wing meets it
const WING_INNER = [
  [NORTH, PIER_W], [BACK.north, PIER_W], [BACK.north, FRONT.z0], [FRONT.north, FRONT.z0],
  [FRONT.north, FRONT.z1], [BACK.north, FRONT.z1], [BACK.north, PIER_E], [NORTH, PIER_E],
];
// Its south edge, from the southeast corner to the southwest one
const SOUTH_EDGE = [
  [SOUTH, EAST], [SOUTH, PIER_E], [BACK.se, PIER_E], [BACK.se, FRONT.z1], [FRONT.south, FRONT.z1],
  [FRONT.south, FRONT.z0], [BACK.sw, FRONT.z0], [BACK.sw, PIER_W], [SOUTH, PIER_W], [SOUTH, WEST],
];
const MAIN_PLAN = [...SOUTH_EDGE, [NORTH, WEST], ...WING_INNER, [NORTH, EAST]];
// The wing's outer edge from the west entrance round to the east one, as it stands on the ground
const WING_EDGE = [
  [NORTH, WEST_DOORS.z], [WEST_DOORS.x, WEST_DOORS.z], [WEST_DOORS.x, WING.west], [WING.north, WING.west],
  [WING.north, WING.east], [EAST_DOORS.x, WING.east], [EAST_DOORS.x, EAST_DOORS.z], [NORTH, EAST_DOORS.z],
];
const WING_PLAN = [...WING_EDGE, ...[...WING_INNER].reverse()];
const OUTLINE = [...SOUTH_EDGE, [NORTH, WEST], ...WING_EDGE, [NORTH, EAST]];
const FASCIAS = [
  { x0: NORTH, x1: EAST_DOORS.x, z0: EAST_DOORS.z, z1: WING.east },
  { x0: NORTH, x1: WEST_DOORS.x, z0: WING.west, z1: WEST_DOORS.z },
];

// ---------- walking ----------
function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Salvatori, ${name}`, from, to, 0, kind);
  const notch = (PIER_E + FRONT.z1) / 2, west = WEST_ENTRANCES[0].mid;
  return [
    go('southeast notch', [-297.2, notch], [-294.9, notch]),
    go('southwest notch', [-297.2, NOTCH_DOOR.mid], [-294.8, NOTCH_DOOR.mid]),
    go('southwest notch door', [-294.8, NOTCH_DOOR.mid], [-293.2, NOTCH_DOOR.mid], 'blocked'),
    ...EAST_ENTRANCES.flatMap(({ mid }, i) => [
      go(`east entrance ${i + 1}, under the fascia`, [mid, -251.2], [mid, -252.6]),
      go(`east entrance ${i + 1}, doors`, [mid, -252.6], [mid, -254.2], 'blocked'),
    ]),
    go('west entrance, under the fascia', [west, -295.2], [west, -293.86]),
    go('west entrance, doors', [west, -293.86], [west, -292.3], 'blocked'),
    ...NORTH_DOORS.map(({ mid }, i) => go(`north door ${i + 1}`, [-262.3, mid], [-264.3, mid], 'blocked')),
    go('northeast pier door', [-276.7, PIER_DOOR.mid], [-278.6, PIER_DOOR.mid], 'blocked'),
  ];
}

export function buildSalvatoriCS({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  mainBlock(b);
  wing(b);
  lettering(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  // Covered ground: under the lowest sunshades and the two entrance fascias
  const covered = [
    ...SHADE_ROWS.filter((row) => row.tops[0] === SHADES[0]).map((row) => ({ height: SHADES[0] - SHADE_FOOT, ring: scene(plan(shadePlan(row))) })),
    ...FASCIAS.map((r) => ({ height: FASCIA_FOOT, ring: scene(plan(r)) })),
  ];
  return {
    height: BOX_TOP,
    collision: [
      ringSolid(b, MAIN_PLAN, -Infinity, ROOF),
      ringSolid(b, WING_PLAN, -Infinity, WING_TOP),
      boxSolid(b, BOX.x0, BOX.x1, BOX.z0, BOX.z1, ROOF, BOX_TOP),
      // Overhead: each sunshade from its beams' lowest point up, and the fascias
      ...SHADE_ROWS.flatMap((row) => {
        const r = shadePlan(row);
        return row.tops.map((top) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, top - SHADE_FOOT, top));
      }),
      ...FASCIAS.map((r) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, FASCIA_FOOT, WING_TOP)),
    ],
    // The whole outline first, so no surveyed tree stands inside it, however short
    roofs: [
      { height: 0.1, ring: scene(OUTLINE) },
      { height: WING_TOP, ring: scene(WING_PLAN) }, { height: ROOF, ring: scene(MAIN_PLAN) }, { height: BOX_TOP, ring: scene(plan(BOX)) },
      ...covered,
    ],
    ceilings: covered,
    passages: passages(b),
    minimap: [scene(OUTLINE)],
  };
}
