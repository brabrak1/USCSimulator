// Stonier Hall (USC code STO): a three-story brick dormitory, H-shaped in plan,
// with a stone base and corner blocks on its south front, a tiled roof edge
// round a flat deck, and a stair in its south court (see LANDMARKS.md).
// Measured: the outline (USC's footprint, which an aerial photograph matches)
// and the places of the main, east and north doors.
// Read from photographs, about 0.5 m: every height, the east wall's windows,
// the south fronts' bays, the corner blocks, the frieze, the stair.
// Guesses:
//   * the tiled edge over the link; the parapet round the north court and at the
//     north ends, and the slope at the northeast corner; the 0.35 m eave;
//   * nine evenly spaced window columns on the east wall, and the same on the
//     west wall, of which only the south end is seen;
//   * all of the north court, and the north ends except the northwest corner;
//   * two window columns on each side of the south court; the link's windows
//     (hidden by trees) and the form of the main door;
//   * the downpipes' places, the corner blocks' sizes, the side walls' heights
//     along the stair, the brick back of the tiled edge, all colors.
// The ground is flat, so the grey base that grows toward the north on the real
// east wall is a low plinth here. All doors are shut. Left out: the lettering
// and sunken door on the east wing's south base, rooftop equipment, railings
// and planting, the house number.
import { Builder, circle, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'marksBrick', STONE = 'castStone', TAN = 'travertine', PLINTH_STONE = 'paleGranite', FLAT = 'gravel';
const GLASS = 'glassLight', FROSTED = 'steel';
const GROUND = -0.02; // walls start 2 cm down: wall() leaves a strip that high under an opening
const LAP = 0.05; // what stands on the deck starts this far below its surface

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east.
const S = -106.4, N = -71.4; // the wings' south and north ends
const W0 = -114.55, W1 = -104.5; // the west wing's long walls
const E0 = -99.05, E1 = -89.05; // the east wing's
const LS = -97.0, LN = -85.6; // the link's south and north walls
const COURT = (W1 + E0) / 2; // the courts' middle line

// The outline in two lines, each run with the outside on its right: the walls
// under the tiled eave, and those that end in a parapet
const EAVE_LINE = [[N, W0], [S, W0], [S, W1], [LS, W1], [LS, E0], [S, E0], [S, E1], [N, E1]];
const RUN = 2.4; // the tiled edge, measured in from the walls
const PARAPET_LINE = [[N, E1 - RUN], [N, E0], [LN, E0], [LN, W1], [N, W1], [N, W0 + RUN]];
const OUTLINE = [...EAVE_LINE, ...PARAPET_LINE.slice(1, 5)];

// ---------- heights ----------
const BASE = 1.7, BELT = 1.9, FRIEZE = 10.15, EAVE = 10.7, DECK = 11.4, CREST = 12.2;
const SILLS = [2.5, 5.5, 8.5], SASH = 1.5;
const OVERHANG = 0.35, FASCIA = 0.15; // the eave's underside is level at EAVE; its edge board carries the tiles
const TILE_FOOT = EAVE + FASCIA;
const PITCH = (CREST - TILE_FOOT) / (RUN + OVERHANG); // 0.49
const AT_WALL = TILE_FOOT + PITCH * OVERHANG; // 11.02: the tiles' height over the wall face
const PARAPET = { thick: 0.3, cap: 0.1, over: 0.05 };
const PARAPET_BRICK = CREST - PARAPET.cap;

const BLOCKS = { count: 15, long: 0.9, short: 0.55, out: 0.03 }; // each 0.55 m high

// ---------- the south court's stair ----------
// Eight risers of 0.1875 m; the landing is the top step. The slope walked on
// touches every step's front edge and meets the ground at `foot`.
const STAIR = { z0: -102.97, z1: -100.57, landing: -98.3, top: 1.5, risers: 8, run: 0.26 };
const RISE = STAIR.top / STAIR.risers;
const FIRST = STAIR.landing - STAIR.run * (STAIR.risers - 1); // -100.12, the lowest step's front
const FOOT = FIRST - STAIR.run; // -100.38
const DOOR_Z = (STAIR.z0 + STAIR.z1) / 2; // -101.77
// Side walls: from a pier at the foot up to the landing, then level to the building
const CHEEKS = [[STAIR.z0 - 0.5, STAIR.z0], [STAIR.z1, STAIR.z1 + 0.5]];
const CHEEK = { low: 1.0, high: 2.4, coping: 0.08, over: 0.04 };
const PIER = { long: 0.6, top: 1.2, cap: 0.1, out: 0.05 };
const ENTRY = { half: 1.0, top: 4.3, lintel: 3.9 }; // the pale wall round the main door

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

// A block standing `out` proud of a face: its front, top, underside and both ends
function block(b, layer, side, c, s0, s1, y0, y1, out) {
  const p = POINT[side], along = side === 'n' || side === 's' ? [0, 0, 1] : [1, 0, 0];
  panel(b, layer, side, c, s0, s1, y0, y1, -out);
  for (const [y, up] of [[y0, -1], [y1, 1]]) b.quad(layer, p(c, s0, y, 0), p(c, s1, y, 0), p(c, s1, y, -out), p(c, s0, y, -out), [0, up, 0]);
  for (const [s, way] of [[s0, -1], [s1, 1]]) b.quad(layer, p(c, s, y0, 0), p(c, s, y0, -out), p(c, s, y1, -out), p(c, s, y1, 0), along.map((v) => v * way));
}

// A window's or door's frame, with uprights and level bars at the given places
function frame(b, side, c, o) {
  const lo = o.mid - o.w / 2, hi = o.mid + o.w / 2, y0 = o.y, y1 = o.y + o.h, w = 0.08, trim = o.trim ?? TAN, front = o.depth - 0.03;
  const piece = (s0, s1, ya, yb, d = front) => panel(b, trim, side, c, s0, s1, ya, yb, d);
  piece(lo, lo + w, y0, y1);
  piece(hi - w, hi, y0, y1);
  piece(lo + w, hi - w, y0, y0 + w);
  piece(lo + w, hi - w, y1 - w, y1);
  for (const s of o.uprights ?? []) piece(s - 0.07, s + 0.07, y0 + w, y1 - w);
  for (const y of o.levels ?? []) piece(lo + w, hi - w, y - 0.025, y + 0.025, front - 0.01);
}

// A wall between lo and hi with framed openings, each placed by its middle on the plan
function face(b, layer, side, c, lo, hi, y0, y1, openings = []) {
  const back = side === 'n' || side === 'w'; // seen from outside, these run toward smaller numbers
  const ends = side === 'n' || side === 's' ? [[c, lo], [c, hi]] : [[lo, c], [hi, c]];
  const [from, to] = back ? [ends[1], ends[0]] : ends;
  wall(b, layer, from, to, y0, y1, openings.map((o) => ({ reveal: layer, ...o, at: back ? hi - o.mid : o.mid - lo })), { uStart: back ? -hi : lo });
  for (const o of openings) {
    frame(b, side, c, o);
    if (o.sill) block(b, o.sill, side, c, o.mid - o.w / 2 - 0.05, o.mid + o.w / 2 + 0.05, o.y - 0.1, o.y, 0.07);
  }
}

// ---------- lines round corners ----------
// Lines are lists of [x, z] along the grid's axes, with the outside on the right
const normal = ([ax, az], [bx, bz]) => [-Math.sign(bz - az), Math.sign(bx - ax)];

// The line moved out by d (in, below 0), its corners mitred
const offset = (line, d) => line.map((p, i) => {
  const ns = [i > 0 && normal(line[i - 1], p), i < line.length - 1 && normal(p, line[i + 1])].filter(Boolean);
  return [p[0] + d * ns.reduce((sum, n) => sum + n[0], 0), p[1] + d * ns.reduce((sum, n) => sum + n[1], 0)];
});

// A band along a line, `out` proud of it, closed at both ends. inner: where its
// back is (0 = on the line); back: draw that side too.
function strip(b, layer, line, y0, y1, out, { inner = 0, top = true, bottom = true, back = false } = {}) {
  const p = offset(line, inner), q = offset(line, out), last = line.length - 1, at = ([x, z], y) => [x, y, z];
  for (let i = 0; i < last; i++) {
    const [nx, nz] = normal(line[i], line[i + 1]);
    b.quad(layer, at(q[i], y0), at(q[i + 1], y0), at(q[i + 1], y1), at(q[i], y1), [nx, 0, nz]);
    if (back) b.quad(layer, at(p[i], y0), at(p[i + 1], y0), at(p[i + 1], y1), at(p[i], y1), [-nx, 0, -nz]);
    if (top) b.quad(layer, at(p[i], y1), at(p[i + 1], y1), at(q[i + 1], y1), at(q[i], y1), [0, 1, 0]);
    if (bottom) b.quad(layer, at(p[i], y0), at(p[i + 1], y0), at(q[i + 1], y0), at(q[i], y0), [0, -1, 0]);
  }
  for (const [i, j] of [[0, 1], [last, last - 1]]) {
    b.quad(layer, at(p[i], y0), at(q[i], y0), at(q[i], y1), at(p[i], y1), [line[i][0] - line[j][0], 0, line[i][1] - line[j][1]]);
  }
}

// ---------- openings (mid: a campus-grid coordinate) ----------
// Two sashes in one opening, set deep in the brick
const pair = (mid, y) => ({ mid, y, w: 1.8, h: SASH, depth: 0.25, fill: GLASS, uprights: [mid], levels: [y + SASH / 2], sill: BRICK });
const single = (mid, y, w, sill) => ({ mid, y, w, h: SASH, depth: 0.2, fill: GLASS, levels: [y + SASH / 2], sill });
const pairs = (columns) => columns.flatMap((mid) => SILLS.map((y) => pair(mid, y)));
const basement = (mid, w, more) => ({ mid, y: 0.45, w, h: 0.9, depth: 0.15, fill: FROSTED, ...more });
const plainDoor = (mid, w, h) => ({ mid, y: 0, w, h, depth: 0.12, fill: TAN, trim: STONE });

const COLUMNS = Array.from({ length: 9 }, (_, i) => -103.9 + 3.8 * i); // the long walls'
const EAST_DOOR = plainDoor(-79.4, 0.95, 2.05);
const NORTH_DOORS = [-109.6, -94.1]; // USC's entrance points 80 and 2190
const PIPES = [[-90, 0.4], [-83, 0.4], [-80.03, 2.2]]; // [x, foot]; the last one ends above the door, as photographed

// ---------- the walls ----------
function longWalls(b) {
  const windows = [...pairs(COLUMNS), ...COLUMNS.map((mid) => basement(mid, 1.8, { uprights: [mid] }))];
  face(b, BRICK, 'e', E1, S, N, GROUND, EAVE, [...windows, EAST_DOOR]);
  face(b, BRICK, 'w', W0, S, N, GROUND, EAVE, windows);
  const plinth = (from, to) => strip(b, PLINTH_STONE, [from, to], GROUND, 0.4, 0.04, { bottom: false });
  plinth([S, E1], [EAST_DOOR.mid - EAST_DOOR.w / 2, E1]);
  plinth([EAST_DOOR.mid + EAST_DOOR.w / 2, E1], [N, E1]);
  for (const [x, foot] of PIPES) { // clear of the frieze, up to the eave
    const z = E1 + 0.11, r = 0.05;
    b.cylinder(TAN, x, z, r, foot, EAVE, { sides: 6, cap: false });
    b.flat(TAN, circle(x, z, r, 6), foot, -1);
  }
}

// The south end of a wing: a stone base, three bays, a French window in the middle
function southFront(b, z0, z1, middle) {
  const outer = [middle - 2.4, middle + 2.4];
  face(b, STONE, 's', S, z0, z1, GROUND, BASE, outer.map((mid) => basement(mid, 1.0)));
  const french = { mid: middle, y: BELT, w: 1.2, h: 2.4, depth: 0.2, fill: GLASS, reveal: STONE, uprights: [middle], levels: [2.7, 3.5] };
  face(b, BRICK, 's', S, z0, z1, BASE, EAVE, [
    french,
    ...outer.map((mid) => single(mid, SILLS[0], 1.5, STONE)),
    ...[outer[0], middle, outer[1]].flatMap((mid) => SILLS.slice(1).map((y) => single(mid, y, 1.5, STONE))),
  ]);
  const head = french.y + french.h, half = french.w / 2;
  block(b, STONE, 's', S, middle - half - 0.22, middle - half, BELT, head, 0.06);
  block(b, STONE, 's', S, middle + half, middle + half + 0.22, BELT, head, 0.06);
  block(b, STONE, 's', S, middle - half - 0.3, middle + half + 0.3, head, head + 0.3, 0.1);
}

function southCourt(b) {
  for (const [side, c] of [['e', W1], ['w', E0]]) {
    face(b, STONE, side, c, S, LS, GROUND, BASE);
    face(b, BRICK, side, c, S, LS, BASE, EAVE, pairs([-103.6, -99.6]));
  }
  // The link: the main door in a pale wall, brick beside and above it
  const d0 = DOOR_Z - ENTRY.half, d1 = DOOR_Z + ENTRY.half;
  for (const [lo, hi] of [[W1, d0], [d1, E0]]) {
    face(b, STONE, 's', LS, lo, hi, GROUND, BASE);
    face(b, BRICK, 's', LS, lo, hi, BASE, ENTRY.top);
  }
  const door = { mid: DOOR_Z, y: STAIR.top, w: 1.5, h: ENTRY.lintel - STAIR.top, depth: 0.2, fill: 'door', uprights: [DOOR_Z] };
  face(b, STONE, 's', LS, d0, d1, GROUND, ENTRY.top, [door]);
  block(b, STONE, 's', LS, d0, DOOR_Z - door.w / 2, STAIR.top, ENTRY.lintel, 0.06);
  block(b, STONE, 's', LS, DOOR_Z + door.w / 2, d1, STAIR.top, ENTRY.lintel, 0.06);
  block(b, STONE, 's', LS, d0 - 0.1, d1 + 0.1, ENTRY.lintel, ENTRY.top, 0.1);
  face(b, BRICK, 's', LS, W1, E0, ENTRY.top, EAVE, [-1.25, 1.25].flatMap((d) => SILLS.slice(1).map((y) => single(DOOR_Z + d, y, 1.2, BRICK))));
  // The belt over the stone base, from one outer corner to the other, stopping at the door
  strip(b, STONE, [...EAVE_LINE.slice(1, 4), [LS, d0]], BASE, BELT, 0.05);
  strip(b, STONE, [[LS, d1], ...EAVE_LINE.slice(4, 7)], BASE, BELT, 0.05);
}

// Alternating stone blocks round the four front corners, from the belt to the frieze
function cornerBlocks(b) {
  const h = (FRIEZE - BELT) / BLOCKS.count;
  for (const i of [1, 2, 5, 6]) {
    const corner = EAVE_LINE[i], toward = (other, d) => corner.map((v, k) => v + Math.sign(other[k] - v) * d);
    for (let k = 0; k < BLOCKS.count; k++) {
      const [front, side] = k % 2 ? [BLOCKS.short, BLOCKS.long] : [BLOCKS.long, BLOCKS.short];
      const legs = i % 2 ? [side, front] : [front, side]; // the line reaches corners 1 and 5 from the side
      strip(b, STONE, [toward(EAVE_LINE[i - 1], legs[0]), corner, toward(EAVE_LINE[i + 1], legs[1])], BELT + h * k, BELT + h * (k + 1), BLOCKS.out);
    }
  }
}

function northSide(b) {
  // The court: plain windows, no eave
  const court = pairs([-83.2, -78.5, -73.8]);
  face(b, BRICK, 'e', W1, LN, N, GROUND, PARAPET_BRICK, court);
  face(b, BRICK, 'w', E0, LN, N, GROUND, PARAPET_BRICK, court);
  face(b, BRICK, 'n', LN, W1, E0, GROUND, PARAPET_BRICK, pairs([COURT]));
  // The wings' ends: level at the parapet, then down with the tiles at the outer corner
  [[W0, W1, W0, 1], [E0, E1, E1, -1]].forEach(([lo, hi, outer, inward], i) => {
    face(b, BRICK, 'n', N, lo, hi, GROUND, EAVE, [plainDoor(NORTH_DOORS[i], 1.0, 2.1)]);
    const crest = outer + inward * RUN, inner = inward > 0 ? hi : lo, eave = outer - inward * OVERHANG;
    panel(b, BRICK, 'n', N, Math.min(crest, inner), Math.max(crest, inner), EAVE, PARAPET_BRICK);
    b.quad(BRICK, [N, EAVE, outer], [N, EAVE, crest], [N, CREST, crest], [N, AT_WALL, outer], OUT.n);
    b.tri(STONE, [N, TILE_FOOT, outer], [N, TILE_FOOT, eave], [N, AT_WALL, outer], OUT.n); // the eave's end, above its edge board
  });
}

// ---------- the roof ----------
const crestLine = offset(EAVE_LINE, -RUN);

function roof(b) {
  // Eave: a level underside from the wall out, and an edge board
  strip(b, STONE, EAVE_LINE, EAVE, TILE_FOOT, OVERHANG, { top: false });
  // Tiles from the edge board up to the crest, and the brick back down to the deck.
  // Every slope has the same pitch, so neighbors share their hip or valley line.
  const eave = offset(EAVE_LINE, OVERHANG), long = Math.hypot(RUN + OVERHANG, CREST - TILE_FOOT);
  for (let i = 0; i < eave.length - 1; i++) {
    const [nx, nz] = normal(EAVE_LINE[i], EAVE_LINE[i + 1]), axis = nx ? 1 : 0;
    const at = (p, y, v) => [p[0], y, p[1], p[axis], v], up = ([x, z], y) => [x, y, z];
    b.quad('roof', at(eave[i], TILE_FOOT, 0), at(eave[i + 1], TILE_FOOT, 0), at(crestLine[i + 1], CREST, long), at(crestLine[i], CREST, long), [nx, 1, nz]);
    b.quad(BRICK, up(crestLine[i], DECK - LAP), up(crestLine[i + 1], DECK - LAP), up(crestLine[i + 1], CREST), up(crestLine[i], CREST), [-nx, 0, -nz]);
  }
  // Parapet: its inner side and its stone cap
  const inner = offset(PARAPET_LINE, -PARAPET.thick);
  for (let i = 0; i < inner.length - 1; i++) {
    const [nx, nz] = normal(PARAPET_LINE[i], PARAPET_LINE[i + 1]), up = ([x, z], y) => [x, y, z];
    b.quad(BRICK, up(inner[i], DECK - LAP), up(inner[i + 1], DECK - LAP), up(inner[i + 1], PARAPET_BRICK), up(inner[i], PARAPET_BRICK), [-nx, 0, -nz]);
  }
  strip(b, STONE, PARAPET_LINE, PARAPET_BRICK, CREST, PARAPET.over, { inner: -PARAPET.thick - PARAPET.over, back: true });
  b.flat(FLAT, [...crestLine.slice(1, 7), ...inner], DECK);
}

// ---------- the stair ----------
// An upright shape [[x, y], ...] (convex) between two z planes, closed all round
function extrude(b, layer, shape, z0, z1) {
  const next = (i) => shape[(i + 1) % shape.length];
  const turn = Math.sign(shape.reduce((sum, p, i) => sum + p[0] * next(i)[1] - next(i)[0] * p[1], 0));
  for (let i = 1; i < shape.length - 1; i++) {
    for (const [z, way] of [[z0, -1], [z1, 1]]) b.tri(layer, [...shape[0], z], [...shape[i], z], [...shape[i + 1], z], [0, 0, way]);
  }
  shape.forEach((p, i) => {
    const q = next(i);
    b.quad(layer, [...p, z0], [...q, z0], [...q, z1], [...p, z1], [(q[1] - p[1]) * turn, (p[0] - q[0]) * turn, 0]);
  });
}

const cheekTop = (x) => (x >= STAIR.landing ? CHEEK.high : CHEEK.low + ((CHEEK.high - CHEEK.low) * (x - FIRST)) / (STAIR.landing - FIRST));

function stair(b) {
  const { z0, z1, landing, top, risers, run } = STAIR;
  b.box(STONE, landing, LS, top - RISE - LAP, top, z0, z1, { skip: 'front back right' });
  for (let k = 1; k < risers; k++) {
    const x = landing - run * k, y = top - RISE * k;
    b.box(STONE, x, x + run, k === risers - 1 ? GROUND : y - RISE - LAP, y, z0, z1, { skip: 'front back right' });
  }
  const { low, high, coping, over } = CHEEK;
  for (const [c0, c1] of CHEEKS) {
    extrude(b, BRICK, [[FIRST, GROUND], [LS, GROUND], [LS, high], [landing, high], [FIRST, low]], c0, c1);
    extrude(b, STONE, [[FIRST, low], [landing, high], [landing, high + coping], [FIRST, low + coping]], c0 - over, c1 + over);
    extrude(b, STONE, [[landing, high], [LS, high], [LS, high + coping], [landing, high + coping]], c0 - over, c1 + over);
    const x0 = FIRST - PIER.long, shaft = PIER.top - PIER.cap, o = PIER.out, lip = o + 0.04;
    b.box(STONE, x0, FIRST, GROUND, shaft, c0 - o, c1 + o, { skip: 'top' });
    b.box(STONE, x0 - 0.04, FIRST + 0.04, shaft, PIER.top, c0 - lip, c1 + lip, { bottom: true });
  }
}

// ---------- walking ----------
function solids(b) {
  const box = (x0, x1, z0, z1, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const part = (STAIR.landing - FIRST) / 4;
  // The tiled edge above the deck, in two steps: [how far in from the walls, bottom, top]
  const skirt = [[0.8, DECK, 11.8], [1.6, 11.8, CREST]].flatMap(([inset, y0, y1]) => {
    const low = offset(EAVE_LINE, -inset);
    return low.slice(1).map((p, i) => ringSolid(b, [low[i], p, crestLine[i + 1], crestLine[i]], y0, y1));
  });
  const behind = offset(PARAPET_LINE, -PARAPET.thick);
  return [
    box(S, N, W0, W1, -Infinity, DECK),
    box(S, N, E0, E1, -Infinity, DECK),
    box(LS, LN, W1, E0, -Infinity, DECK),
    ...skirt,
    ...behind.slice(1).map((p, i) => ringSolid(b, [PARAPET_LINE[i], PARAPET_LINE[i + 1], p, behind[i]], DECK, CREST)),
    // The stair's side walls, each piece as high as the wall gets in it, and their piers
    ...CHEEKS.flatMap(([c0, c1]) => [
      box(FIRST - PIER.long, FIRST, c0 - PIER.out, c1 + PIER.out, -Infinity, PIER.top),
      ...[0, 1, 2, 3].map((i) => box(FIRST + part * i, FIRST + part * (i + 1), c0, c1, -Infinity, cheekTop(FIRST + part * (i + 1)) + CHEEK.coping)),
      box(STAIR.landing, LS, c0, c1, -Infinity, CHEEK.high + CHEEK.coping),
    ]),
  ];
}

function passages(b) {
  const go = (name, from, to, y = 0, kind = 'open') => passage(b, `Stonier Hall, ${name}`, from, to, y, kind);
  const half = (FOOT + STAIR.landing) / 2, top = STAIR.top, inside = LS - 0.45;
  const beside = [(W1 + CHEEKS[0][0]) / 2, (CHEEKS[1][1] + E0) / 2];
  return [
    go('between HSH and Stonier', [-107.4, -117.5], [-70.4, -117.5]),
    go('south court', [-108, DOOR_Z], [-101.1, DOOR_Z]),
    ...beside.map((z, i) => go(`beside the stair, ${i ? 'east' : 'west'}`, [-101.5, z], [inside, z])),
    // The stair in two halves, each given at its middle height, within a step of both ends
    go('court stair, lower half', [-101.1, DOOR_Z], [half, DOOR_Z], top / 4),
    go('court stair, upper half', [half, DOOR_Z], [inside, DOOR_Z], (top * 3) / 4),
    go('north court', [N + 1, COURT], [LN + 1, COURT]),
    go('main door', [inside, DOOR_Z], [LS + 1, DOOR_Z], top, 'blocked'),
    go('stair side wall', [-98.9, beside[0]], [-98.9, DOOR_Z], 0, 'blocked'),
    go('east door', [EAST_DOOR.mid, E1 + 1], [EAST_DOOR.mid, E1 - 1], 0, 'blocked'),
    ...NORTH_DOORS.map((z, i) => go(`${i ? 'east' : 'west'} wing's north door`, [N + 1, z], [N - 1, z], 0, 'blocked')),
  ];
}

export function buildStonier({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  longWalls(b);
  southFront(b, W0, W1, -109.55);
  southFront(b, E0, E1, -94.05);
  southCourt(b);
  cornerBlocks(b);
  northSide(b);
  strip(b, STONE, EAVE_LINE, FRIEZE, EAVE, 0.05, { top: false }); // the frieze, right under the eave
  roof(b);
  stair(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const { z0, z1, landing, top } = STAIR;
  const outline = scene(OUTLINE);
  return {
    height: CREST,
    collision: solids(b),
    walk: [
      { ring: scene(rectangle(landing, LS, z0, z1)), y: top },
      { ring: scene(rectangle(FOOT, landing + 0.05, z0, z1)), ramp: { from: b.toScene(FOOT, DOOR_Z), to: b.toScene(landing, DOOR_Z), y0: 0, y1: top } },
    ],
    // The footprint first, so no surveyed tree stands inside it, however short. Both courts stay open.
    roofs: [
      { height: 0.1, ring: outline },
      { height: DECK, ring: outline },
      ...EAVE_LINE.slice(1).map((p, i) => ({ height: CREST, ring: scene([EAVE_LINE[i], p, crestLine[i + 1], crestLine[i]]) })),
    ],
    paved: [scene(rectangle(FIRST - PIER.long, LS, CHEEKS[0][0], CHEEKS[1][1]))], // no grass or trees through the stair
    passages: passages(b),
    minimap: [outline],
  };
}
