// Albert S. Raubenheimer Music Faculty Memorial Building (USC code MUS): a
// four-story tan-pink brick tower between two lower wings, cut by tall narrow
// slots of glass, with white piers and a white half-octagon stair bay on each
// long side. Built from USC's footprint and entrance points, LiDAR heights and
// street photographs from four directions (see LANDMARKS.md).
// Measured: the outline, the slots' places on the long sides (notches in the
// footprint), the doors' places, the roofs (LiDAR 16.2, 7.7 and 7.2 m).
// Read from photographs: the parapets (0.6 m over the roofs), the bays' tops, the
// wing slots' heads, the plinth, the porch's top (3.5 to 3.7 m), the signs.
// Guesses:
//   * where the tower meets the east wing (z -89.7). LiDAR has it near -88 and the
//     photos put the slot there near -87; door 2146, seen in that slot, is at -89.2;
//   * the recesses in the tower's ends over the wing roofs: depth, white, two slots;
//   * the middle of the east and west faces, but for the doors and one slot;
//   * the slots' panes; the entrance's canopy and glazed door; all door sizes;
//   * the porch's windows, and all colors.
// Everything stands at y = 0 and all doors are shut. src/interiors uses all nine
// doors, so those, the porch doorway and the entrance recess must not move.
// Left out: the steps and rails at the east and west doors, the porch's lettering
// (unreadable), an odd 1.2 m notch in the record at z -93.7 on the north face
// (plain brick in the photographs), rooftop equipment, planting.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'lettersBrick', WHITE = 'offWhite', SLOT = 'slot', CREAM = 'cream', BAR = 'darkFrame', JOINT = 'castStone';
const LETTERS = '#0E0C0B';

// ---------- heights ----------
const GROUND = -0.02; // walls start 2 cm down
const FLOOR = 4.2, SPANDREL = 1.4; // of each story, dark glass below and light glass above
const COPING = 0.12, LIP = 0.03, PARAPET = 0.3; // the coping's height and overhang; the parapets' thickness
const WEST = { roof: 7.7, top: 8.3 }, TOWER = { roof: 16.2, top: 16.8 }, EAST = { roof: 7.2, top: 7.8 };
const BAY_TOP = 17.0, PLINTH = 0.5;
const PORCH = { top: 3.6, door: 2.5 };
const CANOPY = { soffit: 2.9, top: 3.2 };
const [WEST_WALL, TOWER_WALL, EAST_WALL] = [WEST, TOWER, EAST].map(({ top }) => top - COPING);

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const N = 257.95, S = 236.72, W = -118.55, E = -75.85;
const TW = -112.55, TE = -89.7; // the tower's west and east ends
const RECESS = { x0: 243.1, x1: 251.5, west: -109.4, east: -92.7 }; // cut into them, over the wing roofs
const ENTRY = { x0: S, x1: 239.04, z0: -104.82, z1: -100.36 }; // the south entrance, open to the sky
const PORCH_X = 236.19, DOORWAY = { x0: PORCH_X, x1: 236.97, z0: -91.36, z1: -89.47 };
const PORCH_Z = [-93.82, -86.96];

// All outlines run with the outside on the right
const NORTH_BAY = [[N, -101.62], [259.04, -101.62], [259.96, -102.43], [259.96, -104.25], [259.05, -105.07], [N, -105.07]];
const SOUTH_BAY = [[S, -97.27], [235.99, -97.27], [235.06, -96.37], [235.06, -94.74], [235.99, -93.82], [S, -93.82]];
const BAY_BACK = 0.4; // how far the bays' tops reach in over the roof, past the parapet

const TOWER_LINE = [
  [N, TW], [RECESS.x1, TW], [RECESS.x1, RECESS.west], [RECESS.x0, RECESS.west], [RECESS.x0, TW], [S, TW],
  [S, ENTRY.z0], [ENTRY.x1, ENTRY.z0], [ENTRY.x1, ENTRY.z1], [S, ENTRY.z1],
  [S, TE], [RECESS.x0, TE], [RECESS.x0, RECESS.east], [RECESS.x1, RECESS.east], [RECESS.x1, TE], [N, TE],
];
const WEST_LINE = [[N, TW], [N, W], [S, W], [S, TW]]; // three sides; the tower is the fourth
const EAST_LINE = [[S, TE], [S, E], [N, E], [N, TE]];

const FOOTPRINT = [
  [N, W], [S, W],
  [S, ENTRY.z0], [ENTRY.x1, ENTRY.z0], [ENTRY.x1, ENTRY.z1], [S, ENTRY.z1],
  ...SOUTH_BAY.slice(0, 5),
  [PORCH_X, PORCH_Z[0]], [PORCH_X, DOORWAY.z0], [DOORWAY.x1, DOORWAY.z0], [DOORWAY.x1, DOORWAY.z1], [PORCH_X, DOORWAY.z1], [PORCH_X, PORCH_Z[1]], [S, PORCH_Z[1]],
  [S, E], [N, E],
  ...NORTH_BAY,
];

// ---------- the faces ----------
// Each from its left end to its right, seen from outside. parts: [from, to, look,
// y0, y1], from and to measured in x or z along the face. The bays, the entrance
// recess and the porch stand in the gaps.
const NORTH_FACE = {
  from: [N, E], to: [N, W],
  parts: [
    [E, -88.5, BRICK, GROUND, EAST_WALL],
    [-88.5, TE, SLOT, GROUND, 6.9, { door: -89.2 }], [-88.5, TE, BRICK, 6.9, EAST_WALL],
    [TE, -94.1, BRICK, GROUND, TOWER_WALL],
    [-94.1, -95.31, SLOT, GROUND, TOWER_WALL],
    [-95.31, -97.16, WHITE, GROUND, TOWER_WALL],
    [-97.16, -98.38, SLOT, GROUND, TOWER_WALL],
    [-98.38, -100.41, WHITE, GROUND, TOWER_WALL],
    [-100.41, -101.62, SLOT, GROUND, TOWER_WALL],
    [-105.07, -106.29, SLOT, GROUND, TOWER_WALL],
    [-106.29, TW, BRICK, PLINTH - 0.1, TOWER_WALL], // down behind the plinth
    [TW, -113.77, SLOT, PLINTH, 7.4], [TW, -113.77, BRICK, 7.4, WEST_WALL],
    [-113.77, W, BRICK, PLINTH - 0.1, WEST_WALL],
  ],
};
const SOUTH_FACE = {
  from: [S, W], to: [S, E],
  parts: [
    [W, -113.88, BRICK, GROUND, WEST_WALL],
    [-113.88, -112.66, SLOT, GROUND, 7.4], [-113.88, -112.66, BRICK, 7.4, WEST_WALL],
    [-112.66, TW, BRICK, GROUND, WEST_WALL],
    [TW, -108.0, BRICK, GROUND, TOWER_WALL],
    [-108.0, -106.78, SLOT, GROUND, TOWER_WALL],
    [-106.78, ENTRY.z0, WHITE, GROUND, TOWER_WALL],
    [ENTRY.z1, -98.49, WHITE, GROUND, TOWER_WALL],
    [-98.49, -97.27, SLOT, GROUND, TOWER_WALL],
    [PORCH_Z[0], TE, BRICK, PORCH.top, TOWER_WALL],
    [TE, -88.5, SLOT, PORCH.top, 6.9], [TE, -88.5, BRICK, 6.9, EAST_WALL],
    [-88.5, PORCH_Z[1], BRICK, PORCH.top, EAST_WALL],
    [PORCH_Z[1], E, BRICK, GROUND, EAST_WALL],
  ],
};
const EAST_FACE = {
  from: [S, E], to: [N, E],
  parts: [
    [S, 244.37, BRICK, GROUND, EAST_WALL],
    [244.37, 245.43, SLOT, GROUND, EAST_WALL, { door: 244.9 }],
    [245.43, 249.23, WHITE, GROUND, EAST_WALL],
    [249.23, 250.29, SLOT, GROUND, EAST_WALL],
    [250.29, RECESS.x1, WHITE, GROUND, EAST_WALL],
    [RECESS.x1, N, BRICK, GROUND, EAST_WALL],
  ],
};
const WEST_FACE = {
  from: [N, W], to: [S, W],
  parts: [
    [N, RECESS.x1, BRICK, GROUND, WEST_WALL],
    [RECESS.x1, 250.8, WHITE, GROUND, WEST_WALL],
    [250.8, 249.7, SLOT, GROUND, WEST_WALL, { door: 250.25 }],
    [249.7, 245.3, WHITE, GROUND, WEST_WALL],
    [245.3, 244.2, SLOT, GROUND, WEST_WALL],
    [244.2, S, BRICK, GROUND, WEST_WALL],
  ],
};
// A face of one look from end to end
const plain = (from, to, look, y0, y1) => ({ from, to, parts: [[...(from[0] === to[0] ? [from[1], to[1]] : [from[0], to[0]]), look, y0, y1]] });
// The tower's ends over the wing roofs: brick corners, and a white recess with two slots
const recessWall = (from, to, slots, roof) => ({
  from, to,
  parts: [from[0], ...slots.flat(), to[0]].slice(0, -1).map((x, i, all) => [x, all[i + 1] ?? to[0], i % 2 ? SLOT : WHITE, roof, TOWER_WALL]),
});
const T = TOWER_LINE;
const TOWER_ENDS = [
  plain(T[0], T[1], BRICK, WEST.roof, TOWER_WALL),
  plain(T[1], T[2], WHITE, WEST.roof, TOWER_WALL),
  recessWall(T[2], T[3], [[250.8, 249.7], [245.3, 244.2]], WEST.roof),
  plain(T[3], T[4], WHITE, WEST.roof, TOWER_WALL),
  plain(T[4], T[5], BRICK, WEST.roof, TOWER_WALL),
  plain(T[10], T[11], BRICK, EAST.roof, TOWER_WALL),
  plain(T[11], T[12], WHITE, EAST.roof, TOWER_WALL),
  recessWall(T[12], T[13], [[244.37, 245.43], [249.23, 250.29]], EAST.roof),
  plain(T[13], T[14], WHITE, EAST.roof, TOWER_WALL),
  plain(T[14], T[15], BRICK, EAST.roof, TOWER_WALL),
];
const ENTRY_WALLS = [0, 1, 2].map((i) => plain(T[6 + i], T[7 + i], WHITE, GROUND, TOWER_WALL));

// ---------- doors: USC's entrance points. They must not move ----------
const DOOR_HEIGHT = 2.2, SINGLE = 0.9;
const SLOT_DEPTH = 0.2;
// The wall each stands on (left to right, seen from outside), and its middle.
// 2146, 2144 and 143 stand in slots, which draw them
const WALL_DOORS = [
  { id: 144, from: [DOORWAY.x1, DOORWAY.z0], to: [DOORWAY.x1, DOORWAY.z1], at: -90.4, w: 1.6, pair: true },
  { id: 307, from: SOUTH_BAY[2], to: SOUTH_BAY[3], at: -95.5, w: SINGLE },
  { id: 2145, from: NORTH_BAY[2], to: NORTH_BAY[3], at: -103.3, w: SINGLE },
  { id: 2147, ...EAST_FACE, at: 246.6, w: SINGLE },
  { id: 2148, ...EAST_FACE, at: 248.1, w: SINGLE },
  { id: 961, from: T[7], to: T[8], at: -102.6, w: 1.8, h: 2.4, pair: true, glazed: true },
];
const SLOT_DOORS = [{ id: 2146, ...NORTH_FACE, at: -89.2 }, { id: 2144, ...WEST_FACE, at: 250.25 }, { id: 143, ...EAST_FACE, at: 244.9 }];

// ---------- helpers ----------
const sides = (line, closed = true) => line.slice(0, closed ? undefined : -1).map((p, i) => [p, line[(i + 1) % line.length]]);

// A wall's own coordinates: s along it from its left end, y up, o out from its face
function facing(from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), d = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const axis = from[0] === to[0] ? 1 : 0;
  const spot = (s, o = 0) => [from[0] + d[0] * s - d[1] * o, from[1] + d[1] * s + d[0] * o];
  return { length, d, n: [-d[1], 0, d[0]], spot, along: (v) => Math.abs(v - from[axis]), at: (s, y, o) => { const [x, z] = spot(s, o); return [x, y, z]; } };
}
const rect = (b, layer, f, s0, s1, y0, y1, o = 0) => b.quad(layer, f.at(s0, y0, o), f.at(s1, y0, o), f.at(s1, y1, o), f.at(s0, y1, o), f.n);

// An outline moved into the building by d, its corners mitred. An open one keeps its ends square
function shift(line, d, closed = true) {
  const inward = sides(line, closed).map(([p, q]) => { const f = facing(p, q); return [-f.n[0], -f.n[2]]; });
  return line.map(([x, z], i) => {
    const m = inward[i - 1] ?? (closed ? inward.at(-1) : inward[0]), n = inward[i] ?? m;
    const k = d / (1 + m[0] * n[0] + m[1] * n[1]);
    return [x + (m[0] + n[0]) * k, z + (m[1] + n[1]) * k];
  });
}
// A level strip between two lines with the same corners
function strip(b, layer, line, other, y, up, closed = true) {
  const back = sides(other, closed);
  sides(line, closed).forEach(([p, q], i) => {
    const [r, s] = back[i];
    b.quad(layer, [p[0], y, p[1]], [q[0], y, q[1]], [s[0], y, s[1]], [r[0], y, r[1]], [0, up, 0]);
  });
}

// White concrete, with a thin level joint at every floor
function white(b, f, s0, s1, y0, y1) {
  rect(b, WHITE, f, s0, s1, y0, y1);
  for (let y = FLOOR; y < y1 - 0.3; y += FLOOR) if (y > y0 + 0.3) rect(b, JOINT, f, s0, s1, y - 0.02, y + 0.02, 0.01);
}

// A shut door: a dark frame round one charcoal leaf or two, or round glass
function door(b, f, { at, w, h = DOOR_HEIGHT, pair, glazed }, o = 0) {
  const s = f.along(at), s0 = s - w / 2, s1 = s + w / 2;
  if (!glazed) {
    rect(b, BAR, f, s0 - 0.06, s1 + 0.06, GROUND, h + 0.06, o + 0.012);
    rect(b, 'charcoal', f, s0, s1, GROUND, h, o + 0.025);
    if (pair) rect(b, JOINT, f, s - 0.01, s + 0.01, 0, h, o + 0.037);
    return;
  }
  rect(b, 'glassLight', f, s0, s1, GROUND, h, o + 0.015);
  const bar = (a, c, y0, y1) => rect(b, BAR, f, a, c, y0, y1, o + 0.03);
  for (const [a, c] of [[s0, s0 + 0.08], [s - 0.08, s + 0.08], [s1 - 0.08, s1]]) bar(a, c, GROUND, h);
  for (const [a, c] of [[s0 + 0.08, s - 0.08], [s + 0.08, s1 - 0.08]]) for (const [y0, y1] of [[GROUND, 0.2], [1.0, 1.07], [h - 0.1, h]]) bar(a, c, y0, y1);
}

// A slot of glass set 0.2 m into the wall. ends: the layers of its two sides
function slot(b, f, s0, s1, y0, y1, ends, doorAt) {
  const back = -SLOT_DEPTH, foot = doorAt === undefined ? y0 : DOOR_HEIGHT + 0.06;
  const pane = (layer, low, high) => { const a = Math.max(low, foot), c = Math.min(high, y1); if (c - a > 0.01) rect(b, layer, f, s0, s1, a, c, back); };
  const bar = (y) => { if (y > foot + 0.15 && y < y1 - 0.15) rect(b, BAR, f, s0, s1, y - 0.05, y + 0.05, back + 0.03); };
  for (let floor = 0; floor < y1; floor += FLOOR) {
    pane('glass', floor || GROUND, floor + SPANDREL);
    pane('glassLight', floor + SPANDREL, floor + FLOOR);
    for (const y of [floor, floor + SPANDREL, floor + 2 * SPANDREL]) bar(y);
  }
  for (const [a, c] of [[foot, foot + 0.1], [y1 - 0.1, y1]]) rect(b, BAR, f, s0, s1, a, c, back + 0.03);
  for (const [a, c] of [[s0, s0 + 0.06], [s1 - 0.06, s1]]) rect(b, BAR, f, a, c, foot, y1, back + 0.04);
  if (doorAt !== undefined) {
    rect(b, BAR, f, s0, s1, GROUND, foot, back);
    rect(b, 'charcoal', f, f.along(doorAt) - SINGLE / 2, f.along(doorAt) + SINGLE / 2, GROUND, DOOR_HEIGHT, back + 0.02);
  }
  // Its sides, head and sill
  for (const [s, layer, k] of [[s0, ends[0], 1], [s1, ends[1], -1]]) b.quad(layer, f.at(s, y0, back), f.at(s, y0, 0), f.at(s, y1, 0), f.at(s, y1, back), [f.d[0] * k, 0, f.d[1] * k]);
  for (const [y, layer, up] of [[y1, BAR, -1], ...(y0 > 0 ? [[y0, JOINT, 1]] : [])]) b.quad(layer, f.at(s0, y, back), f.at(s1, y, back), f.at(s1, y, 0), f.at(s0, y, 0), [0, up, 0]);
}

function face(b, { from, to, parts }) {
  const f = facing(from, to);
  // What a slot's side is made of: the wall next to it. The bays, which are not in the lists, are white
  const beside = (v, own) => (parts.some(([p, q, look]) => look === BRICK && (p === v) !== (q === v) && !(own.includes(p) && own.includes(q))) ? BRICK : WHITE);
  for (const [p, q, look, y0, y1, extra] of parts) {
    const s0 = f.along(p), s1 = f.along(q);
    if (look === SLOT) slot(b, f, s0, s1, y0, y1, [beside(p, [p, q]), beside(q, [p, q])], extra?.door);
    else if (look === WHITE) white(b, f, s0, s1, y0, y1);
    else rect(b, BRICK, f, s0, s1, y0, y1);
  }
}

// ---------- roofs ----------
// The parapet over a wall: a thin dark coping, and the brick behind it down to the roof
function parapet(b, line, { roof, top }, closed) {
  const lip = shift(line, -LIP, closed), inner = shift(line, PARAPET, closed), low = top - COPING;
  for (const [p, q] of sides(lip, closed)) wall(b, BAR, p, q, low, top);
  for (const [p, q] of sides(inner, closed)) wall(b, BRICK, q, p, roof, top);
  strip(b, BAR, lip, line, low, -1, closed);
  strip(b, BAR, lip, inner, top, 1, closed);
  if (!closed) { // the overhang's two open ends, against the tower
    for (const [p, q, next] of [[line[0], lip[0], line[1]], [line.at(-1), lip.at(-1), line.at(-2)]]) {
      const { d } = facing(p, next);
      b.quad(BAR, [p[0], low, p[1]], [q[0], low, q[1]], [q[0], top, q[1]], [p[0], top, p[1]], [-d[0], 0, -d[1]]);
    }
  }
  return inner;
}

function roofs(b) {
  const west = parapet(b, WEST_LINE, WEST, false), east = parapet(b, EAST_LINE, EAST, false), tower = parapet(b, TOWER_LINE, TOWER, true);
  // The wing roofs run on into the tower's recesses
  b.flat('gravel', [...west, T[4], T[3], T[2], T[1]], WEST.roof);
  b.flat('gravel', [...east, T[14], T[13], T[12], T[11]], EAST.roof);
  b.flat('gravel', tower, TOWER.roof);
}

// A stair bay, standing a little above the tower's parapet
function bay(b, line, inward) {
  const low = BAY_TOP - COPING;
  for (const [p, q] of sides(line, false)) { const f = facing(p, q); white(b, f, 0, f.length, GROUND, low); }
  const [first, last] = [line[0], line.at(-1)], back = [[last[0] + inward, last[1]], [first[0] + inward, first[1]]];
  for (const [p, q] of sides([last, ...back, first], false)) { const f = facing(p, q); rect(b, WHITE, f, 0, f.length, TOWER.roof, low); }
  const ring = [...line, ...back], lip = shift(collinear(ring), -LIP);
  for (const [p, q] of sides(lip)) wall(b, BAR, p, q, low, BAY_TOP);
  strip(b, BAR, lip, collinear(ring), low, -1);
  strip(b, BAR, lip, shift(collinear(ring), 0.12), BAY_TOP, 1);
  b.flat('gravel', shift(collinear(ring), 0.12), BAY_TOP);
}
// The same ring without the two corners where the bay leaves the wall: its sides run straight on
const collinear = (ring) => ring.filter((_, i) => i !== 0 && i !== 5);

// ---------- the south side's porch and entrance ----------
const SUNK = 0.1; // the porch is drawn 10 cm into the ground, or a sliver would show under its doorway
function porch(b) {
  const [z0, z1] = PORCH_Z, middle = (DOORWAY.z0 + DOORWAY.z1) / 2;
  wall(b, CREAM, [PORCH_X, z0], [PORCH_X, z1], -SUNK, PORCH.top, [
    { at: middle - z0, y: -SUNK, w: DOORWAY.z1 - DOORWAY.z0, h: PORCH.door + SUNK, depth: DOORWAY.x1 - DOORWAY.x0, fill: CREAM, reveal: CREAM },
    ...[-92.73, -88.07].map((z) => ({ at: z - z0, y: 1.0, w: 0.9, h: 1.4, depth: 0.1, fill: 'glass', reveal: CREAM })),
  ]);
  wall(b, CREAM, [PORCH_X, z1], [S, z1], GROUND, PORCH.top); // its east end; the west one stands against the bay
  b.flat(CREAM, rectangle(PORCH_X, S, z0, z1), PORCH.top);
}

function entrance(b) {
  for (const part of ENTRY_WALLS) face(b, part);
  b.box(WHITE, ENTRY.x0, ENTRY.x1, CANOPY.soffit, CANOPY.top, ENTRY.z0, ENTRY.z1, { skip: 'right front back' });
  b.flat(JOINT, rectangle(ENTRY.x0, ENTRY.x1, ENTRY.z0, ENTRY.z1), CANOPY.soffit, -1);
}

// ---------- signs ----------
// [text, width, y0, y1]: the whole line's height, the letters about half of it
const NAME = (top, w) => [
  ['ALBERT S. RAUBENHEIMER', w, top - 0.4, top],
  ['MUSIC FACULTY', w * 0.52, top - 0.75, top - 0.43],
  ['MEMORIAL BUILDING', w * 0.67, top - 1.08, top - 0.76],
];
function signs(b) {
  const line = (x, z, turn) => ([text, w, y0, y1]) => b.sign(text, [x, z - (turn * w) / 2], [x, z + (turn * w) / 2], y0, y1, LETTERS, true, 'sans');
  [...NAME(4.1, 3.4), ['840', 0.36, 2.15, 2.45]].forEach(line(N, -115.9, -1));
  NAME(3.95, 3.8).forEach(line(S, -110.3, 1));
}

// ---------- walking ----------
function collision(b) {
  const box = (x0, x1, z0, z1, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  return [
    // The whole outline up to the lower wing's roof, then each mass by itself
    ringSolid(b, FOOTPRINT, -Infinity, EAST.roof),
    box(S, N, W, TW, EAST.roof, WEST.top),
    box(S, N, TE, E, EAST.roof, EAST.top),
    ringSolid(b, TOWER_LINE, EAST.roof, TOWER.top),
    ...[NORTH_BAY, SOUTH_BAY].map((ring) => ringSolid(b, ring, EAST.roof, BAY_TOP)),
    // Overhead: the entrance canopy, and the porch over its doorway
    box(ENTRY.x0, ENTRY.x1, ENTRY.z0, ENTRY.z1, CANOPY.soffit, CANOPY.top),
    box(DOORWAY.x0, DOORWAY.x1, DOORWAY.z0, DOORWAY.z1, PORCH.door, PORCH.top),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Raubenheimer, ${name}`, from, to, 0, kind);
  return [
    go('south entrance recess', [235.2, -102.6], [238.4, -102.6]),
    go('south porch doorway', [235.2, -90.4], [236.55, -90.4]),
    ...[...WALL_DOORS, ...SLOT_DOORS].map(({ id, from, to, at }) => {
      const f = facing(from, to), s = f.along(at);
      return go(`door ${id}`, f.spot(s, 0.9), f.spot(s, -0.9), 'blocked');
    }),
  ];
}

export function buildRaubenheimer({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  for (const part of [NORTH_FACE, SOUTH_FACE, EAST_FACE, WEST_FACE, ...TOWER_ENDS]) face(b, part);
  roofs(b);
  bay(b, NORTH_BAY, -BAY_BACK);
  bay(b, SOUTH_BAY, BAY_BACK);
  porch(b);
  entrance(b);
  for (const d of WALL_DOORS) door(b, facing(d.from, d.to), d);
  b.box('granite', N, N + 0.03, GROUND, PLINTH, W, -106.29, { skip: 'left' }); // the plinth, on the north side only
  signs(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const at = (height, points) => ({ height, ring: scene(points) });
  const plan = ({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1);
  const covered = [at(CANOPY.soffit, plan(ENTRY)), at(PORCH.door, plan(DOORWAY))];
  return {
    height: TOWER.top, // the stair bays reach 17 m
    collision: collision(b),
    // The ground plan first, so no surveyed tree stands inside; then the real roofs; then the covered places
    roofs: [
      at(0.1, FOOTPRINT),
      at(WEST.roof, rectangle(S, N, W, TW)), at(TOWER.roof, TOWER_LINE), at(EAST.roof, rectangle(S, N, TE, E)),
      ...[NORTH_BAY, SOUTH_BAY].map((ring) => at(BAY_TOP, ring)),
      at(PORCH.top, rectangle(PORCH_X, S, ...PORCH_Z)),
      ...covered,
    ],
    ceilings: covered,
    paved: [ENTRY, DOORWAY].map((r) => scene(plan(r))), // no grass or trees in the recess and the doorway
    passages: passages(b),
    minimap: [scene(FOOTPRINT)],
  };
}
