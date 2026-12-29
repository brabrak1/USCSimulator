// Town & Gown (USC code TGF): a low banquet hall under one long tile gable,
// with arched glazed doors between banded piers; a taller west block, brick
// below and off-white stucco above, under a tile hip roof; a flat-roofed strip
// west of that with two capped corner piers; a low eight-sided room at the
// northwest; and a plain service wing at the northeast that ends against
// Hubbard Hall. What the numbers rest on:
//   * measured: every wall line, the piers, the arches' centers and widths and
//     the entrance opening (USC's footprint and entrance points, jogs under
//     about 0.5 m dropped); the roof heights (LiDAR);
//   * read off four street photographs (reference/building-photos/usc-TGF), to
//     about 0.3 m: the brick bands, the arches' height, the string course, the
//     upper windows, the west window, the round window, the corner piers' caps
//     and the cornice under the hall's eaves; the chimney, to about 0.5 m.
// Guesses:
//   * the whole court side and east end beyond their openings' places: heights
//     and finish are copied from the south; the plain gable at the east end;
//   * nine blocks round each arch; the doors' glazing bars; pale glass;
//   * the entrance: recess depth, how far the portal stands out, the door, and
//     three steps where the photograph shows five or six (the ground is flat here);
//   * three upper windows over the entrance (foreshortened in the photograph);
//   * the ridge by which the eight-sided room's roof runs back to the strip's wall;
//   * the service wing's flat roofs (LiDAR slopes a little) and plain doors.
// Left out: the service yard's gate, drainpipes, wall lamps and house numbers,
// steps at the court doors, and any window not seen. Every door is shut.
import { Builder, rectangle } from './kit.js';
import { wall, stripes, openingOutline } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const BRICK = 'brick', DARK = 'darkBrick', PALE = 'limestone', STUCCO = 'offWhite', TAN = 'soffit', FLAT = 'gravel';

// ---------- plan and heights ----------
// Campus-grid meters: x toward campus north, z toward campus east
const HALL = { x0: -100.54, x1: -83.4, z0: 156.18, z1: 192.67, eave: 5.3, ridge: 8.3 };
const MIDDLE = (HALL.x0 + HALL.x1) / 2, HALF = (HALL.x1 - HALL.x0) / 2;
const hallRoof = (d) => HALL.ridge - ((HALL.ridge - HALL.eave) / HALF) * d; // the tiles' height, d meters from the ridge
const HIP = { x0: -102.04, x1: -82.56, z0: 147.06, z1: 156.18, eave: 7.4, fascia: 0.15, overhang: 0.4, ridge: 8.9 };
const STRIP = { x0: -100.63, step: -94.25, x1: -83.45, z0: 142.17, z1: 143.11, roof: 7.0, top: 7.3, parapet: 0.25 };
const OCTAGON = { wall: 4.6, eave: 4.7, ridge: 5.3, overhang: 0.35, peak: [-79.1, 144.945] };
// Its free sides, outside on the right: from the hip block's wall round to the strip's
const OCTAGON_SIDES = [[HIP.x1, 147.72], [-77.4, 147.72], [-76.27, 146.57], [-76.27, 143.31], [-77.43, 142.17], [-82.53, 142.17], [STRIP.x1, STRIP.z1]];
const OCTAGON_RING = [...OCTAGON_SIDES, [STRIP.x1, HIP.z0], [HIP.x1, HIP.z0]];
const LOW = { top: 4.2, ring: [
  [HALL.x1, 171.3], [HALL.x1, 192.24], [-76.92, 192.24], [-76.92, 187.71], [-75.35, 187.71],
  [-75.35, 184.8], [-68.8, 184.8], [-68.8, 175.61], [-78.6, 175.61], [-78.6, 171.3],
] };
// The service wing's taller leg. Hubbard Hall's south wall stands at x -64.98:
// the leg is drawn on to `drawn`, inside that wall, and has no end wall of its own.
const LEG = { x0: -78.6, x1: -64.9, drawn: -64.75, z0: 171.3, z1: 175.61, top: 5.0 };

const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under a door
const TILE_EDGE = 0.18, TUCK = 0.08; // the hall roof's thickness; its walls end this far below the tiles, inside it
const EAVE = 0.4, GABLE = 0.3; // how far that roof passes the walls
const ROOF_END = 153.4; // it runs west to here, where it is under the hip roof
const SEAM = 5.3; // brick below, stucco above
const BANDS = [1.4, 2.4, 3.25, 4.15], BAND = 0.2; // dark brick
const COURSE = { y0: 5.2, y1: 5.4, out: 0.08 }; // the string course
const CORNICE = { y0: 7.08, y1: STRIP.top, out: 0.12 }; // round the strip
const HALL_CORNICE = { y0: 4.92, y1: 5.06, out: 0.12 }; // under the hall's eaves

// ---------- piers ----------
const PIER = { south: -100.75, north: -83.15, cap: 4.4, top: 4.9 };
const SOUTH_PIERS = [[160.75, 161.65], [165.92, 166.83], [171.09, 172.01], [176.27, 177.18], [181.43, 182.35], [186.61, 187.53], [191.79, 192.7]];
const NORTH_PIERS = [[HIP.z1, 156.44], [160.71, 161.62], [165.88, 166.79]]; // the first reaches back to 155.99, inside the west block
const CORNER_PIERS = [{ x0: -100.8, x1: -99.95, z0: 141.95, z1: 142.8 }, { x0: -94.95, x1: -94.05, z0: 141.9, z1: 142.8 }];
const PIER_WALL = 7.35, PIER_CAP = 7.45, PIER_TIP = 7.8;

// ---------- openings (`on`: their center, a campus-grid coordinate) ----------
// trim: the width of the banded surround drawn by surround()
const archDoor = (on, w = 2.08, depth = 0.15) => ({ on, y: 0, w, h: 4.16, arch: 'round', depth, trim: 0.36, fill: 'glassLight', reveal: PALE, doors: true });
const WINDOW = { fill: 'glassLight', reveal: PALE, barLayer: TAN, barWidth: 0.03, depth: 0.15 };
const SOUTH_DOORS = [163.785, 174.13, 184.49].map((z) => archDoor(z));
const COURT_DOORS = [158.57, 163.75, 168.915].map((z) => archDoor(z));
const EAST_DOORS = [-96.36, -91.8, -87.24].map((x) => archDoor(x));
const BLOCK_DOORS = [149.825, 153.17].map((z) => archDoor(z, 2.13, 0.16));
const PLAIN_DOOR = { y: 0, w: 1.0, h: 2.1, depth: 0.1, fill: 'door', reveal: BRICK }; // USC entrances 1531 and 1533
const ENTRANCE = { z0: 150.71, z1: 152.53, z: 151.62, floor: 0.48, crown: 4.55, back: -101.2, trim: 0.4, proud: 0.35 };
const PORTAL = { on: ENTRANCE.z, y: ENTRANCE.floor, w: ENTRANCE.z1 - ENTRANCE.z0, h: ENTRANCE.crown - ENTRANCE.floor, arch: 'round', depth: ENTRANCE.back - HIP.x0, trim: ENTRANCE.trim, fill: STUCCO, reveal: PALE };
const SIDE_LIGHTS = [148.885, 154.355].map((z) => ({ ...WINDOW, on: z, y: 1.5, w: 0.45, h: 1.6, arch: 'round', bars: { across: 1, up: 2 } }));
const UPPER = [149.72, 151.62, 153.52].map((z) => ({ ...WINDOW, on: z, y: 5.7, w: 1.0, h: 1.4, bars: { across: 2, up: 2 } }));
const SHUTTER = 0.4;
const CORNER_WINDOW = { ...WINDOW, on: 144.75, y: 3.15, w: 0.8, h: 1.3, bars: { across: 2, up: 2 }, frame: 0.15, frameLayer: PALE };
const WEST_WINDOW = { ...WINDOW, on: -97.35, y: 3.4, w: 1.1, h: 2.45, arch: 'round', trim: 0.45, bars: { across: 2, up: 3 } }; // springs at the string course
const ROUND = { x: -79.95, y: 2.9, r: 0.275, square: 0.85 };
// The entrance steps, each a full slab under the next: [west edge, z0, z1, height]
const STEPS = [[-105.9, 147.5, 155.7, 0.16], [-105.55, 147.85, 155.35, 0.32], [-105.2, 148.2, 155.0, ENTRANCE.floor]];
const CHIMNEY = { x: -92.0, z: 147.2, half: 0.6, checks: 8.55, body: 10.35, top: 10.8 };

// ---------- helpers ----------
const axisOf = ([from, to]) => (from[0] === to[0] ? 1 : 0); // the coordinate that changes along a wall
const along = (run, on) => Math.abs(on - run[0][axisOf(run)]); // meters from the wall's left end

// A wall's own axes: x along it from its left end, z out of it
const face = (b, [from, to]) => new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index);
// A level rectangle on a wall, `out` in front of it
const rect = (f, layer, s0, s1, y0, y1, out) => f.quad(layer, [s0, y0, out, s0, y0], [s1, y0, out, s1, y0], [s1, y1, out, s1, y1], [s0, y1, out, s0, y1], [0, 0, 1]);

// A height range cut where the dark bands cross it: [bottom, top, layer]
function banding(y0, y1) {
  const out = [];
  let y = y0;
  for (const low of BANDS) {
    const a = Math.max(low, y0), c = Math.min(low + BAND, y1);
    if (c - a < 0.1) continue; // no slivers
    if (a > y) out.push([y, a, PALE]);
    out.push([a, c, DARK]);
    y = c;
  }
  if (y < y1) out.push([y, y1, PALE]);
  return out;
}

const clad = (b, layer, run, y0, y1, openings = []) => wall(b, layer, ...run, y0, y1, openings.map((o) => ({ ...o, at: along(run, o.on) })));

// Dark bands along a wall. At an arch each runs in under the surround, whose
// width shrinks with height, so no bare brick is left beside the curve.
function bands(b, run, openings = [], ys = BANDS) {
  for (const y of ys) {
    const gaps = openings.filter((o) => o.y < y + BAND && o.y + o.h > y).map((o) => {
      const r = o.w / 2 + (o.trim ?? o.frame ?? 0), over = o.arch ? y + BAND - (o.y + o.h - o.w / 2) : 0;
      return { at: along(run, o.on), w: 2 * (over > 0 ? Math.sqrt(Math.max(0, r * r - over * over)) : r), y, h: BAND };
    });
    stripes(b, DARK, ...run, [y], BAND, gaps);
  }
}

// A brick wall with its bands, and the surround and joinery of its arches
function brickWall(b, run, y0, y1, openings = []) {
  clad(b, BRICK, run, y0, y1, openings);
  bands(b, run, openings, BANDS.filter((y) => y > y0 && y + BAND < y1));
  const f = face(b, run);
  for (const o of openings) if (o.doors) { surround(f, along(run, o.on), o); joinery(f, along(run, o.on), o); }
}

// Pale and dark blocks round an arch, 5 cm proud. The inner edge follows the
// eight straight pieces wall() cuts its arches with.
function surround(f, s, { y, w, h, trim }, out = 0.05) {
  const r = w / 2, R = r + trim, spring = y + h - r, blocks = 9, pieces = 8;
  for (const way of [-1, 1]) {
    const a = s + way * r, c = s + way * R;
    for (const [low, high, layer] of banding(y, spring)) {
      rect(f, layer, Math.min(a, c), Math.max(a, c), low, high, out);
      for (const [edge, n] of [[a, -way], [c, way]]) f.quad(layer, [edge, low, 0], [edge, low, out], [edge, high, out], [edge, high, 0], [n, 0, 0]);
    }
    if (y > 0) f.quad(PALE, [a, y, 0], [c, y, 0], [c, y, out], [a, y, out], [0, -1, 0]);
  }
  const step = Math.PI / pieces, inner = (a) => (r * Math.cos(step / 2)) / Math.cos((a % step) - step / 2);
  const cuts = [...Array.from({ length: blocks + 1 }, (_, i) => (i * Math.PI) / blocks), ...Array.from({ length: pieces }, (_, i) => i * step)]
    .sort((p, q) => p - q).filter((a, i, all) => !i || a - all[i - 1] > 1e-6);
  const p = (a, radius, t) => [s + Math.cos(a) * radius, spring + Math.sin(a) * radius, t];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], c = cuts[i], m = (a + c) / 2, layer = Math.floor((m * blocks) / Math.PI) % 2 ? DARK : PALE, n = [Math.cos(m), Math.sin(m), 0];
    f.quad(layer, p(a, inner(a), out), p(a, R, out), p(c, R, out), p(c, inner(c), out), [0, 0, 1]);
    f.quad(layer, p(a, R, 0), p(c, R, 0), p(c, R, out), p(a, R, out), n);
    f.quad(layer, p(a, inner(a), 0), p(c, inner(c), 0), p(c, inner(c), out), p(a, inner(a), out), n.map((v) => -v));
  }
}

// The tan frame in an arch: a glazed door between sidelights, a beam over
// them, and three lights in the arch. (Ends that run past the curve are inside the wall.)
function joinery(f, s, o) {
  const { y, w, h, depth } = o, r = w / 2, spring = y + h - r, t = 0.03 - depth, edge = 0.08, post = 0.5;
  const outer = openingOutline({ ...o, at: s }), inner = openingOutline({ ...o, at: s, w: w - edge * 2, h: h - edge });
  for (let i = 1; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    f.quad(TAN, [...outer[i], t], [...outer[j], t], [...inner[j], t], [...inner[i], t], [0, 0, 1]);
  }
  for (const way of [-1, 1]) {
    rect(f, TAN, s + way * post - 0.05, s + way * post + 0.05, y, spring + Math.sqrt(r * r - post * post), t);
    rect(f, TAN, s + way * 0.41 - 0.045, s + way * 0.41 + 0.045, y, 2.2, t); // the door's own sides
    rect(f, TAN, s + way * 0.13 - 0.015, s + way * 0.13 + 0.015, y, 2.2, t - 0.01);
  }
  rect(f, TAN, s - r, s + r, 2.2, 2.36, t + 0.02);
  rect(f, TAN, s - r, s + r, spring - 0.07, spring, t);
  rect(f, TAN, s - r, s + r, y, 0.25, t); // solid at the foot
  for (const bar of [0.75, 1.25, 1.75]) rect(f, TAN, s - r, s + r, bar - 0.015, bar + 0.015, t - 0.01);
}

// Diamonds filling a rectangle of a wall, standing corner to corner
function diamonds(f, layer, s0, s1, y0, y1, across, up, out) {
  const w = (s1 - s0) / across, h = (y1 - y0) / up;
  for (let i = 0; i < across; i++) for (let k = 0; k < up; k++) {
    const s = s0 + w * (i + 0.5), y = y0 + h * (k + 0.5);
    f.quad(layer, [s, y - h / 2, out], [s + w / 2, y, out], [s, y + h / 2, out], [s - w / 2, y, out], [0, 0, 1]);
  }
}

// A band standing `out` proud of a wall. lo and hi: how much further it runs at
// the end with the lower and the higher coordinate; cut: a stretch left out.
function band(b, run, { y0, y1, out }, { lo = 0, hi = 0, cut = null } = {}) {
  const [from, to] = run, axis = axisOf(run);
  const a0 = Math.min(from[axis], to[axis]) - lo, a1 = Math.max(from[axis], to[axis]) + hi;
  const outward = axis === 0 ? Math.sign(to[0] - from[0]) : Math.sign(from[1] - to[1]);
  const w = from[1 - axis], t0 = Math.min(w, w + outward * out), t1 = Math.max(w, w + outward * out);
  const skip = axis === 0 ? (outward > 0 ? 'back' : 'front') : outward > 0 ? 'left' : 'right';
  for (const [a, c] of cut ? [[a0, cut[0]], [cut[1], a1]] : [[a0, a1]]) {
    b.box(PALE, ...(axis === 0 ? [a, c, y0, y1, t0, t1] : [t0, t1, y0, y1, a, c]), { skip, bottom: true });
  }
}

// ---------- the hall ----------
function hall(b) {
  const { x0, x1, z0, z1, eave } = HALL, top = eave - TUCK, wing = LOW.ring[0][1], yard = LOW.ring[1][1];
  const south = [[x0, z0], [x0, z1]], east = [[x0, z1], [x1, z1]];
  brickWall(b, south, START, top, SOUTH_DOORS);
  brickWall(b, east, START, top, EAST_DOORS);
  // The court side; then above the service wing, and the short piece beyond it
  brickWall(b, [[x1, wing], [x1, z0]], START, top, COURT_DOORS);
  brickWall(b, [[x1, yard], [x1, wing]], LOW.top - 0.1, top);
  brickWall(b, [[x1, z1], [x1, yard]], START, top);
  band(b, south, HALL_CORNICE);
  band(b, [[x1, z1], [x1, z0]], HALL_CORNICE);

  // The last south pier stands 3 cm past the hall's corner, so its back shows
  for (const [a, c] of SOUTH_PIERS) pier(b, PIER.south, x0, a, c, c > z1 ? '' : 'right');
  for (const [a, c] of NORTH_PIERS) pier(b, x1, PIER.north, a, c, 'left');

  // The brick gable, and the two slopes: their west ends lie under the hip roof
  b.tri(BRICK, [x0, top, z1, x0, top], [x1, top, z1, x1, top], [MIDDLE, HALL.ridge - TUCK, z1, MIDDLE, HALL.ridge - TUCK], [0, 0, 1]);
  const a0 = ROOF_END, a1 = z1 + GABLE, d = HALF + EAVE, low = hallRoof(d), high = HALL.ridge, t = TILE_EDGE, long = Math.hypot(d, high - low);
  for (const side of [-1, 1]) {
    const x = MIDDLE + side * d;
    b.quad('roof', [x, low, a0, a0, 0], [x, low, a1, a1, 0], [MIDDLE, high, a1, a1, long], [MIDDLE, high, a0, a0, long], [side, 1, 0]);
    b.quad(PALE, [x, low - t, a0], [x, low - t, a1], [MIDDLE, high - t, a1], [MIDDLE, high - t, a0], [-side, -1, 0]);
    b.quad(PALE, [x, low - t, a0], [x, low - t, a1], [x, low, a1], [x, low, a0], [side, 0, 0]);
    b.quad(PALE, [x, low - t, a1], [x, low, a1], [MIDDLE, high, a1], [MIDDLE, high - t, a1], [0, 0, 1]);
  }
}

// A banded pier with a plain cap. skip: its side against the wall, or nothing
// to draw all four (the wall is then on the right)
function pier(b, x0, x1, z0, z1, skip) {
  for (const [low, high, layer] of banding(START, PIER.cap)) b.box(layer, x0, x1, low, high, z0, z1, { skip: `${skip} top` });
  const e = 0.04;
  b.box(PALE, skip === 'left' ? x0 : x0 - e, skip === 'left' ? x1 + e : x1, PIER.cap, PIER.top, z0 - e, z1 + e, { skip, bottom: true });
}

// ---------- the west block ----------
function hipBlock(b) {
  const h = HIP, oct = OCTAGON_SIDES[0][1], over = OCTAGON.wall - 0.1;
  const front = [[h.x0, h.z0], [h.x0, h.z1]], court = [[h.x1, h.z1], [h.x1, h.z0]];
  brickWall(b, front, START, SEAM, [PORTAL, ...SIDE_LIGHTS]);
  clad(b, STUCCO, front, SEAM, h.eave, UPPER);
  brickWall(b, [[h.x1, h.z1], [h.x1, oct]], START, SEAM, BLOCK_DOORS);
  clad(b, BRICK, [[h.x1, oct], [h.x1, h.z0]], over, SEAM); // above the eight-sided room
  clad(b, STUCCO, court, SEAM, h.eave);

  // East wall: brick either side of the hall, stucco right across, showing above the hall's roof
  const southeast = [[h.x0, h.z1], [HALL.x0, h.z1]], northeast = [[HALL.x1, h.z1], [h.x1, h.z1]];
  for (const run of [southeast, northeast]) brickWall(b, run, START, SEAM);
  clad(b, STUCCO, [[h.x0, h.z1], [h.x1, h.z1]], SEAM, h.eave);

  // West wall: above the eight-sided room, above the strip's flat roof, and down to the ground south of it
  const northwest = [[h.x1, h.z0], [STRIP.x1, h.z0]], southwest = [[STRIP.x0, h.z0], [h.x0, h.z0]];
  clad(b, BRICK, northwest, over, SEAM);
  clad(b, STUCCO, northwest, SEAM, h.eave);
  clad(b, STUCCO, [[STRIP.x1, h.z0], [STRIP.x0, h.z0]], STRIP.roof - 0.1, h.eave);
  brickWall(b, southwest, START, SEAM);
  clad(b, STUCCO, southwest, SEAM, h.eave);

  const out = COURSE.out;
  band(b, front, COURSE, { lo: out, hi: out });
  band(b, court, COURSE, { hi: out });
  band(b, northwest, COURSE, { hi: out });
  for (const run of [southeast, northeast, southwest]) band(b, run, COURSE);

  b.hipRoof(h.x0, h.x1, h.z0, h.z1, h.eave, h.ridge - h.eave - h.fascia, { overhang: h.overhang, soffit: PALE, fascia: h.fascia, ridge: 'x' });

  // Pale lattice shutters beside the upper windows
  const f = face(b, front);
  for (const { on, w, y, h: tall } of UPPER) for (const way of [-1, 1]) {
    const s = along(front, on) + way * (w / 2 + SHUTTER / 2), s0 = s - SHUTTER / 2, s1 = s + SHUTTER / 2;
    f.box(PALE, s0, s1, y, y + tall, 0, 0.04, { skip: 'back', bottom: true });
    diamonds(f, 'tanStucco', s0 + 0.04, s1 - 0.04, y + 0.05, y + tall - 0.05, 2, 7, 0.055);
  }
  entrance(b, f, along(front, ENTRANCE.z));
}

// The portal, the shut door at the back of the recess (whose sides, floor and
// arched top are the reveal of the front wall's opening), and the steps
function entrance(b, f, s) {
  const E = ENTRANCE, inner = openingOutline({ ...PORTAL, at: s });
  const outer = openingOutline({ ...PORTAL, at: s, w: PORTAL.w + E.trim * 2, h: PORTAL.h + E.trim }), center = (E.floor + E.crown) / 2;
  const p = ([a, y], t) => [a, y, t];
  for (let i = 1; i < inner.length; i++) {
    const j = (i + 1) % inner.length, away = [(inner[i][0] + inner[j][0]) / 2 - s, (inner[i][1] + inner[j][1]) / 2 - center, 0];
    f.quad(PALE, p(inner[i], E.proud), p(outer[i], E.proud), p(outer[j], E.proud), p(inner[j], E.proud), [0, 0, 1]);
    f.quad(PALE, p(outer[i], 0), p(outer[j], 0), p(outer[j], E.proud), p(outer[i], E.proud), away);
    f.quad(PALE, p(inner[i], 0), p(inner[j], 0), p(inner[j], E.proud), p(inner[i], E.proud), away.map((v) => -v));
  }
  const back = -PORTAL.depth;
  rect(f, TAN, s - 0.6, s + 0.6, E.floor, 2.65, back + 0.02);
  for (const way of [-1, 1]) rect(f, 'glassLight', s + way * 0.29 - 0.21, s + way * 0.29 + 0.21, E.floor + 0.4, 2.5, back + 0.04);
  for (const [x, z0, z1, top] of STEPS) b.box('redStone', x, HIP.x0, START, top, z0, z1, { skip: 'right' });
}

// ---------- the flat-roofed strip on the west ----------
function strip(b) {
  const { x0, step, x1, z0, z1, roof, top, parapet: t } = STRIP, back = HIP.z0;
  const south = [[x0, z0], [x0, back]], west = [[step, z0], [x0, z0]], jog = [[step, z1], [step, z0]], northwest = [[x1, z1], [step, z1]], north = [[x1, back], [x1, z1]];
  brickWall(b, south, START, SEAM, [CORNER_WINDOW]);
  for (const run of [jog, northwest]) brickWall(b, run, START, SEAM);
  clad(b, BRICK, north, OCTAGON.wall - 0.1, SEAM); // above the eight-sided room
  for (const run of [south, jog, northwest, north]) clad(b, STUCCO, run, SEAM, top);

  // The west face is one brick wall, so its window can rise past the string
  // course. The stucco lies 2 cm in front, cut round the arch; its cut edge is
  // under the surround and its ends are inside the two corner piers.
  brickWall(b, west, START, top, [WEST_WINDOW]);
  const f = face(b, west), s = along(west, WEST_WINDOW.on), R = WEST_WINDOW.w / 2 + WEST_WINDOW.trim, r = R - 0.03, n = 16;
  rect(f, STUCCO, 0, s - r, SEAM, top, 0.02);
  rect(f, STUCCO, s + r, step - x0, SEAM, top, 0.02);
  for (let i = 0; i < n; i++) {
    const [a, c] = [i, i + 1].map((k) => [s - r * Math.cos((k / n) * Math.PI), SEAM + r * Math.sin((k / n) * Math.PI)]);
    f.quad(STUCCO, [...a, 0.02], [...c, 0.02], [c[0], top, 0.02], [a[0], top, 0.02], [0, 0, 1]);
  }
  surround(f, s, WEST_WINDOW);

  // String course and cornice. At inside corners one of the two stops short.
  const out = COURSE.out;
  band(b, south, COURSE, { hi: -out });
  band(b, west, COURSE, { cut: [WEST_WINDOW.on - R, WEST_WINDOW.on + R] });
  band(b, north, COURSE, { hi: -out });
  for (const run of [south, west, north]) band(b, run, CORNICE);
  for (const spec of [COURSE, CORNICE]) {
    band(b, jog, spec, { hi: -spec.out });
    band(b, northwest, spec, { hi: spec.out });
  }

  // Flat roof, and the parapet's top and back
  b.flat(FLAT, [[x0, z0], [step, z0], [step, z1], [x1, z1], [x1, back], [x0, back]], roof);
  b.box(STUCCO, x0, x0 + t, roof, top, z0, back, { skip: 'left back front' });
  b.box(STUCCO, x0 + t, step - t, roof, top, z0, z0 + t, { skip: 'back left right' });
  b.box(STUCCO, step - t, step, roof, top, z0, z1 + t, { skip: 'back right' });
  b.box(STUCCO, step, x1 - t, roof, top, z1, z1 + t, { skip: 'back left right' });
  b.box(STUCCO, x1 - t, x1, roof, top, z1, back, { skip: 'back right front' });

  // The two corner piers: banded, then stucco, with a pointed cap
  for (const p of CORNER_PIERS) {
    const box = (layer, y0, y1, e, options) => b.box(layer, p.x0 - e, p.x1 + e, y0, y1, p.z0 - e, p.z1 + e, options);
    for (const [low, high, layer] of banding(START, COURSE.y0)) box(layer, low, high, 0, { skip: 'top' });
    box(PALE, COURSE.y0, COURSE.y1, 0.05, { bottom: true });
    box(STUCCO, COURSE.y1, PIER_WALL, 0, { skip: 'top' });
    box(PALE, PIER_WALL, PIER_CAP, 0.08, { bottom: true });
    b.pyramid(PALE, rectangle(p.x0 - 0.08, p.x1 + 0.08, p.z0 - 0.08, p.z1 + 0.08), PIER_CAP, [(p.x0 + p.x1) / 2, PIER_TIP, (p.z0 + p.z1) / 2]);
  }
}

function chimney(b) {
  const { x, z, half: h, checks, body, top } = CHIMNEY, size = 0.3;
  b.box(BRICK, x - h, x + h, STRIP.roof - 0.1, body, z - h, z + h, { skip: 'top' });
  const corners = [[x - h, z - h], [x - h, z + h], [x + h, z + h], [x + h, z - h]];
  corners.forEach((from, k) => {
    const f = face(b, [from, corners[(k + 1) % 4]]);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
      if ((i + j) % 2 === 0) rect(f, PALE, i * size, (i + 1) * size, checks + j * size, checks + (j + 1) * size, 0.015);
    }
  });
  b.box(PALE, x - h - 0.1, x + h + 0.1, body, body + 0.15, z - h - 0.1, z + h + 0.1, { bottom: true });
  b.box(PALE, x - h + 0.15, x + h - 0.15, body + 0.15, top, z - h + 0.15, z + h - 0.15);
}

// ---------- the eight-sided room ----------
// A line of points moved out of the building by d, its corners mitred
function outset(points, d) {
  const last = points.length - 2;
  const normal = (i) => {
    const [p, q] = [points[i], points[i + 1]], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(p[1] - q[1]) / length, (q[0] - p[0]) / length];
  };
  return points.map(([x, z], i) => {
    const n = normal(Math.min(i, last)), m = normal(Math.max(i - 1, 0)), k = d / (1 + n[0] * m[0] + n[1] * m[1]);
    return [x + (n[0] + m[0]) * k, z + (n[1] + m[1]) * k];
  });
}

function octagon(b) {
  const O = OCTAGON, [px, pz] = O.peak;
  for (let i = 1; i < OCTAGON_SIDES.length; i++) {
    const run = [OCTAGON_SIDES[i - 1], OCTAGON_SIDES[i]], f = face(b, run), length = Math.hypot(run[1][0] - run[0][0], run[1][1] - run[0][1]);
    const isWest = run[0][1] === STRIP.z0 && run[1][1] === STRIP.z0;
    wall(b, BRICK, ...run, START, O.wall);
    // No fourth band: the frieze of diamonds stands there
    bands(b, run, isWest ? [{ on: ROUND.x, y: ROUND.y - ROUND.square / 2, w: ROUND.square, h: ROUND.square }] : [], BANDS.slice(0, 3));
    diamonds(f, 'heritageBrick', 0, length, 4.1, 4.5, Math.max(1, Math.round(length / 0.4)), 1, 0.02);
    if (isWest) roundWindow(f, along(run, ROUND.x));
  }

  // The roof: every side slopes up to one point, and from there a short ridge runs
  // back to the strip's wall. The eaves end against the walls of the two taller blocks.
  const eave = outset(OCTAGON_SIDES, O.overhang), [a, c] = eave.slice(-2), t = (STRIP.z1 - a[1]) / (c[1] - a[1]);
  eave[eave.length - 1] = [a[0] + (c[0] - a[0]) * t, STRIP.z1];
  const edge = eave[0][1], joint = O.eave + ((O.ridge - O.eave) * (edge - HIP.z0)) / (edge - pz); // the east slope's height at the hip block's corner
  const rim = [...eave.map(([x, z]) => [x, O.eave, z]), [STRIP.x1, O.ridge, pz], [STRIP.x1, joint, HIP.z0], [HIP.x1, joint, HIP.z0]];
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % rim.length], length = Math.hypot(q[0] - p[0], q[2] - p[2]);
    const u = ((px - p[0]) * (q[0] - p[0]) + (pz - p[2]) * (q[2] - p[2])) / length, v = Math.sqrt(Math.max(0, (px - p[0]) ** 2 + (pz - p[2]) ** 2 - u * u));
    b.tri('roof', [...p, 0, 0], [...q, length, 0], [px, O.ridge, pz, u, v], [0, 1, 0]);
  });
  b.flat(PALE, [...eave, [STRIP.x1, STRIP.z1], [STRIP.x1, HIP.z0], [HIP.x1, HIP.z0]], O.wall, -1);
  for (let i = 1; i < eave.length; i++) wall(b, PALE, eave[i - 1], eave[i], O.wall, O.eave);
}

function roundWindow(f, s) {
  const { y, r, square } = ROUND, sides = 16, out = 0.05;
  f.box(PALE, s - square / 2, s + square / 2, y - square / 2, y + square / 2, 0, out, { skip: 'back', bottom: true });
  const p = (i) => [s + Math.cos((i / sides) * 2 * Math.PI) * r, y + Math.sin((i / sides) * 2 * Math.PI) * r, out + 0.015];
  for (let i = 0; i < sides; i++) f.tri('glass', [s, y, out + 0.015], p(i), p(i + 1), [0, 0, 1]);
  rect(f, 'frame', s - 0.015, s + 0.015, y - r, y + r, out + 0.03);
  rect(f, 'frame', s - r, s + r, y - 0.015, y + 0.015, out + 0.03);
}

// ---------- the service wing ----------
function serviceWing(b) {
  const L = LEG, ring = LOW.ring;
  // The low part's six walls on the yard, in the ring's order (outside on the right)
  for (let i = 1; i <= 6; i++) clad(b, BRICK, [ring[i], ring[i + 1]], START, LOW.top, i === 1 ? [{ ...PLAIN_DOOR, on: -77.87 }] : []);
  clad(b, BRICK, [[L.x0, L.z0], [HALL.x1, L.z0]], START, LOW.top, [{ ...PLAIN_DOOR, on: -82.26 }]);
  b.flat(FLAT, ring, LOW.top);

  // The taller leg: no end wall at Hubbard Hall
  const corner = ring[7][0];
  clad(b, BRICK, [[L.drawn, L.z0], [L.x0, L.z0]], START, L.top);
  clad(b, BRICK, [[L.x0, L.z0], [L.x0, L.z1]], LOW.top - 0.1, L.top);
  clad(b, BRICK, [[L.x0, L.z1], [corner, L.z1]], LOW.top - 0.1, L.top);
  clad(b, BRICK, [[corner, L.z1], [L.drawn, L.z1]], START, L.top);
  b.flat(FLAT, rectangle(L.x0, L.drawn, L.z0, L.z1), L.top);
}

// ---------- walking ----------
const STEP_COUNT = 3; // each tiled roof is blocked as three steps
const [SOUTH_PIER, NORTH_PIER] = CORNER_PIERS;
// The strip with its two corner piers in one ring, as solids must not overlap on the ground
const STRIP_RING = [
  [STRIP.x0, HIP.z0], [STRIP.x0, SOUTH_PIER.z1], [SOUTH_PIER.x0, SOUTH_PIER.z1], [SOUTH_PIER.x0, SOUTH_PIER.z0], [SOUTH_PIER.x1, SOUTH_PIER.z0], [SOUTH_PIER.x1, STRIP.z0],
  [NORTH_PIER.x0, STRIP.z0], [NORTH_PIER.x0, NORTH_PIER.z0], [NORTH_PIER.x1, NORTH_PIER.z0], [NORTH_PIER.x1, NORTH_PIER.z1], [STRIP.step, NORTH_PIER.z1], [STRIP.step, STRIP.z1],
  [STRIP.x1, STRIP.z1], [STRIP.x1, HIP.z0],
];

function collision(b) {
  const h = HALL, k = HIP, E = ENTRANCE, O = OCTAGON, C = CHIMNEY;
  const steps = Array.from({ length: STEP_COUNT }, (_, i) => i / STEP_COUNT), mix = (a, c, t) => a + (c - a) * t, up = 1 / STEP_COUNT;
  return [
    boxSolid(b, h.x0, h.x1, h.z0, h.z1, -Infinity, h.eave),
    ...steps.map((t) => boxSolid(b, MIDDLE - HALF * (1 - t), MIDDLE + HALF * (1 - t), h.z0, h.z1, mix(h.eave, h.ridge, t), mix(h.eave, h.ridge, t + up))),
    ...SOUTH_PIERS.map(([z0, z1]) => boxSolid(b, PIER.south, h.x0, z0, z1, -Infinity, PIER.top)),
    ...NORTH_PIERS.map(([z0, z1]) => boxSolid(b, h.x1, PIER.north, z0, z1, -Infinity, PIER.top)),
    // The west block, its entrance recess open as far as the shut door
    ringSolid(b, [[k.x0, k.z0], [k.x0, E.z0], [E.back, E.z0], [E.back, E.z1], [k.x0, E.z1], [k.x0, k.z1], [k.x1, k.z1], [k.x1, k.z0]], -Infinity, E.crown),
    boxSolid(b, k.x0, k.x1, k.z0, k.z1, E.crown, k.eave),
    ...steps.map((t) => {
      const inset = ((k.z1 - k.z0) / 2) * t;
      return boxSolid(b, k.x0 + inset, k.x1 - inset, k.z0 + inset, k.z1 - inset, mix(k.eave, k.ridge, t), mix(k.eave, k.ridge, t + up));
    }),
    // The portal: two legs, and the arch over the way in
    boxSolid(b, k.x0 - E.proud, k.x0, E.z0 - E.trim, E.z0, -Infinity, E.crown + E.trim),
    boxSolid(b, k.x0 - E.proud, k.x0, E.z1, E.z1 + E.trim, -Infinity, E.crown + E.trim),
    boxSolid(b, k.x0 - E.proud, k.x0, E.z0, E.z1, E.crown, E.crown + E.trim),
    ringSolid(b, STRIP_RING, -Infinity, STRIP.top),
    boxSolid(b, C.x - C.half, C.x + C.half, C.z - C.half, C.z + C.half, STRIP.roof, C.top),
    ringSolid(b, OCTAGON_RING, -Infinity, O.eave),
    // Its roof shrinks toward the peak, but stays against the strip's wall
    ...steps.map((t) => ringSolid(b, OCTAGON_RING.map(([x, z]) => [x === STRIP.x1 ? x : mix(x, O.peak[0], t), mix(z, O.peak[1], t)]), mix(O.eave, O.ridge, t), mix(O.eave, O.ridge, t + up))),
    ringSolid(b, LOW.ring, -Infinity, LOW.top),
    boxSolid(b, LEG.x0, LEG.x1, LEG.z0, LEG.z1, -Infinity, LEG.top),
  ];
}

function passages(b) {
  const go = (name, from, to, y = 0, kind = 'open') => passage(b, `Town & Gown, ${name}`, from, to, y, kind);
  const E = ENTRANCE, inside = E.back - 0.42;
  return [
    go('entrance steps and recess', [STEPS[0][0] - 0.5, E.z], [inside, E.z], E.floor / 2), // given at half height, within a step of both ends
    go('entrance door', [inside, E.z], [E.back + 1.2, E.z], E.floor, 'blocked'),
    go('court, west way in', [-70.5, 140.5], [-70.5, 151.5]),
    go('court, toward Hubbard Hall', [-81.5, 155.4], [-67, 155.4]),
    go('south door', [HALL.x0 - 1.2, SOUTH_DOORS[0].on], [HALL.x0 + 1.2, SOUTH_DOORS[0].on], 0, 'blocked'),
    go('court door', [HALL.x1 + 1.2, COURT_DOORS[1].on], [HALL.x1 - 1.2, COURT_DOORS[1].on], 0, 'blocked'),
    go('east door', [EAST_DOORS[1].on, HALL.z1 + 1.2], [EAST_DOORS[1].on, HALL.z1 - 1.2], 0, 'blocked'),
  ];
}

// The whole building's edge; the court stays outside it
const OUTLINE = [
  [STRIP.x0, STRIP.z0], [STRIP.x0, HIP.z0], [HIP.x0, HIP.z0], [HIP.x0, HIP.z1], [HALL.x0, HALL.z0], [HALL.x0, HALL.z1], [HALL.x1, HALL.z1],
  ...LOW.ring.slice(1, 8), [LEG.x1, LEG.z1], [LEG.x1, LEG.z0], [HALL.x1, LEG.z0], [HALL.x1, HIP.z1], [HIP.x1, HIP.z1],
  ...OCTAGON_SIDES, [STRIP.step, STRIP.z1], [STRIP.step, STRIP.z0],
];

export function buildTownGown({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  hall(b);
  hipBlock(b);
  strip(b);
  chimney(b);
  octagon(b);
  serviceWing(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const box = ({ x0, x1, z0, z1 }) => scene(rectangle(x0, x1, z0, z1));
  const E = ENTRANCE, outline = scene(OUTLINE);
  const steps = STEPS.map(([x, z0, z1, y]) => ({ ring: scene(rectangle(x, HIP.x0, z0, z1)), y }));
  return {
    height: HIP.ridge,
    collision: collision(b),
    walk: [...steps, { ring: scene(rectangle(HIP.x0 - 0.1, E.back, E.z0, E.z1)), y: E.floor }], // a little over the landing, so no seam is left
    ceilings: [{ ring: scene(rectangle(HIP.x0 - E.proud, E.back, E.z0, E.z1)), height: E.crown }],
    // The whole footprint first, so no surveyed tree stands inside it, however short
    roofs: [
      { height: 0.1, ring: outline },
      { height: HALL.ridge, ring: box(HALL) }, { height: HIP.ridge, ring: box(HIP) }, { height: STRIP.top, ring: scene(STRIP_RING) },
      { height: OCTAGON.ridge, ring: scene(OCTAGON_RING) }, { height: LOW.top, ring: scene(LOW.ring) }, { height: LEG.top, ring: box(LEG) },
    ],
    paved: [steps[0].ring], // no grass or trees through the steps
    passages: passages(b),
    minimap: [outline],
  };
}
