// Seeley G. Mudd Building (USC code SGM): a tower of white window bands between
// blank brick corners, standing on low, windowless brick blocks, and beside it
// the Neuroscience Pavilion, a brick upper storey on open piers.
// Measured: the plan, the pavilion's piers and the doors' places (USC's
// footprint and entrance points), the roofs (LiDAR), the tower's corners, fins
// and east edge (4th-floor plan).
// Read from photographs: seven window heads 3.95 m apart (0.5 m either way), the
// parapets (0.5), the cross walls' tops (0.4), the north band's head (0.4), the
// heights of both glass fronts (0.6), the pavilion's heights (0.3), the letters.
// Guesses:
//   * the spandrels' projection (1.0 m), the slot in the tower's white top, the
//     fins' foot (1 m either way), the core's brick;
//   * the cross walls' thickness (0.4 m), their north ends (just behind the
//     parapet), their full depth and the flat gravel between them;
//   * the walls no photograph shows (plain brick): the southeast block's east and
//     north walls, the link's sides, the backs of both slots;
//   * the recesses' heads (3.0 m; the west bay's is from a photograph), the two
//     door niches beside the west bay, all bars in the glass fronts, every door;
//   * the soffit under the tower's east strip (8.8 m);
//   * the pavilion's south end, west face and roof, and the filler that closes
//     the wedge between it and the Imaging Center.
// Everything stands at y = 0 and all doors are shut. Left out: the ramp and low
// walls at the west entrance, the steps and slatted fence in the north slot, the
// wall in front of the west bay, three round columns south of the Imaging Center
// (they suggest a cover nobody has photographed), and any skylights.
import { Builder, rectangle } from './kit.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const MUDD = 'lokerBrick', PAVILION_BRICK = 'marksBrick', WHITE = 'offWhite', PALE = 'limestone';
const GLASS = 'glassLight', BAR = 'darkFrame', FLAT = 'gravel', INK = '#0E0C0B', GOLD = '#D9B65C';
const GROUND = -0.02; // walls start 2 cm down
const LAP = 0.05; // walls standing on a roof start this far below its surface

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east
const NORTH = { x0: -55.6, x1: -23.4, z0: -359.65, z1: -309.55 }; // the north block
const CONNECTOR = { x0: -58.25, x1: -55.6, z0: -343.75, z1: -331.95 };
const TOWER = { x0: -85.3, x1: -58.25, z0: -353.55, z1: -325.3 };
const BASE = { east: -331.95, step: -331.55, dni: -81.64 }; // where the tower's foot ends; its step beside the Imaging Center
const CORE = { x0: -81.4, x1: -63.3, z0: -349.5, z1: -329.4 };
const BAY = { x0: -78.88, x1: -64.85, z0: -359.57, z1: TOWER.z0 }; // the west bay
const SOUTHWEST = { x0: -108.45, x1: -88.2, z0: -361.63, z1: -338.9 };
const SOUTHEAST = { x0: -108.33, x1: -88.05, z0: -330.27, z1: -310.46 };
const FRONT = -105.7; // the link's glass south front, between those two
const PAVILION = { x0: -98.6, x1: -60.4, z0: -306.6, z1: -300.7 };

// ---------- heights ----------
const H = { north: 9.7, northTop: 10.0, saw: 11.7, tower: 46.0, core: 51.3, bay: 9.8, link: 9.2, southwest: 7.8, southwestTop: 8.3, southeast: 7.5, southeastTop: 8.0 };
const DNI_ROOF = 8.9, STRIP_FOOT = 8.8; // the tower's east strip starts just inside the Imaging Center's roof
const HEAD = 3.0; // of the recesses
const UNDER = 3.3, PAVILION_TOP = 9.4; // the pavilion's upper storey

// ---------- the tower's window bands ----------
const HEADS = [16.0, 19.95, 23.9, 27.85, 31.8, 35.75, 39.7], BAND = 1.65, PANES = 13;
const SILL = HEADS[0] - BAND; // brick below it
const PROUD = 1.0, FIN = { deep: 1.35, foot: 13.9, top: 45.6 };
const FINS_X = [[-81.06, -80.33], [-63.24, -62.51]], FINS_Z = [[-349.42, -348.69], [-330.21, -329.48]];

// ---------- recesses ----------
// The west entrance (54): a porch behind a thin brick screen
const PORCH = { x0: -42.59, x1: -36.27, z0: -359.4, z1: -357.85, screen: -40.77 };
// The east entrance (62): open to the sky; `slope`: where its glass meets the parapet
const COURT = { x0: -42.38, x1: -36.3, z: -311.22, slope: -312.9 };
const BAY_RECESS = { x0: -74.31, x1: -69.45, z0: BAY.z0, z1: -357.32 };
const SOUTHWEST_RECESS = { x0: -99.64, x1: -94.97, z0: SOUTHWEST.z0, z1: -359.15 };
const NICHES = [{ x0: -80.17, x1: BAY.x0 }, { x0: BAY.x1, x1: -63.51 }].map((n) => ({ ...n, z0: TOWER.z0, z1: -353.07 }));
const SLOPE_TOP = FRONT + 1.6; // the south front's glass slopes back to here, at 45 degrees
const FRONT_TOP = 7.6, COURT_TOP = 8.0; // where the glass begins to slope

// The north wall's shallow band, with its three dark slots (posts: where the
// footprint has them, at one side of each end slot)
const NORTH_BAND = { z0: -352.5, z1: -316.8, head: 3.7, back: NORTH.x1 - 0.25, slot: NORTH.x1 - 0.5 };
const SLOTS = [[-352.5, -350.8], [-336.0, -333.15], [-318.5, -316.8]];
const SLOT_POSTS = [[-351.2, -350.8, NORTH.x1], [-334.85, -334.45, NORTH_BAND.back], [-318.5, -318.1, NORTH.x1]];

// ---------- the sawtooth top ----------
const THICK = 0.4; // the cross walls and the north block's parapet
const CROSS = [-351.3, -343.0, -334.6, -326.3, -317.9]; // the walls between the raised west and east ones
const RISE = 1.2; // the east wall steps up this far from the corner
const RAISED = [
  { x0: NORTH.x0, x1: NORTH.x1, z0: NORTH.z0, z1: NORTH.z0 + THICK },
  { x0: NORTH.x0, x1: COURT.x0, z0: NORTH.z1 - THICK, z1: NORTH.z1 },
  { x0: COURT.x1, x1: NORTH.x1 - RISE, z0: NORTH.z1 - THICK, z1: NORTH.z1 },
];
const CROSS_WALLS = CROSS.map((z) => ({ x0: NORTH.x0, x1: NORTH.x1 - THICK + 0.1, z0: z - THICK / 2, z1: z + THICK / 2 }));

// ---------- the pavilion's piers ----------
const PIER = { x: 0.855, z: 0.5, cap: 3.0 };
const OUTER = [-97.75, -91.67, -85.6, -79.5, -73.4, -67.35, -61.3];
const INNER = [-97.75, -91.67, -85.6, -73.45, -61.3]; // none before the Imaging Center's door
// The Imaging Center's east wall runs slightly askew, up to 0.87 m behind the
// pavilion. The pier at -73.45 is carried back to it: the gap behind would be
// just too narrow to walk through
const WEDGE = [[-80.69, PAVILION.z0], [-68.55, PAVILION.z0], [-68.55, -307.47]];
const PIERS = [
  ...OUTER.map((x) => ({ x0: x - PIER.x, x1: x + PIER.x, z0: PAVILION.z1 - 2 * PIER.z, z1: PAVILION.z1 })),
  ...INNER.map((x) => ({ x0: x - PIER.x, x1: x + PIER.x, z0: x === -73.45 ? -307.2 : PAVILION.z0, z1: PAVILION.z0 + 2 * PIER.z })),
];
const GROUPS = OUTER.slice(1).map((x, i) => (OUTER[i] + x) / 2); // the windows, midway between piers
const WINDOW = { half: 2.05, y0: 5.6, y1: 7.3, deep: 0.12, post: 0.3, trim: 0.15 };

// ---------- rings ----------
// In this order the outside of a ring lies on the right of each side
const box = ({ x0, x1, z0, z1 }) => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
const NORTH_ROOF = [
  [NORTH.x0, NORTH.z0], [NORTH.x0, NORTH.z1], [COURT.x0, NORTH.z1], [COURT.x0, COURT.slope],
  [COURT.x1, COURT.slope], [COURT.x1, NORTH.z1], [NORTH.x1, NORTH.z1], [NORTH.x1, NORTH.z0],
];
const linkRing = (south) => [
  [south, SOUTHWEST.z1], [south, SOUTHEAST.z0], [SOUTHEAST.x1, SOUTHEAST.z0], [SOUTHEAST.x1, BASE.step],
  [TOWER.x0, BASE.step], [TOWER.x0, -343.82], [SOUTHWEST.x1, -343.82], [SOUTHWEST.x1, SOUTHWEST.z1],
];
const LINK_BACK = -343.82; // the back of the south slot

// ---------- drawing helpers ----------
// The two ends of a wall facing one way, left to right as seen from outside
const ENDS = {
  north: (x, z0, z1) => [[x, z1], [x, z0]], south: (x, z0, z1) => [[x, z0], [x, z1]],
  east: (z, x0, x1) => [[x0, z], [x1, z]], west: (z, x0, x1) => [[x1, z], [x0, z]],
};

// A flat sheet over a line on the plan: s along it, h up it, d out of it. back:
// how far its top leans back into the building.
function sheet(b, [from, to], y0, y1, back = 0) {
  const width = Math.hypot(to[0] - from[0], to[1] - from[1]), height = Math.hypot(y1 - y0, back);
  const dx = (to[0] - from[0]) / width, dz = (to[1] - from[1]) / width, rise = (y1 - y0) / height, lean = back / height;
  const n = [-dz * rise, lean, dx * rise];
  const at = (s, h, d) => [from[0] + dx * s + dz * lean * h + n[0] * d, y0 + rise * h + n[1] * d, from[1] + dz * s - dx * lean * h + n[2] * d];
  return {
    width, height,
    rect: (layer, s0, s1, h0, h1, d = 0) => b.quad(layer, at(s0, h0, d), at(s1, h0, d), at(s1, h1, d), at(s0, h1, d), n),
    // A level piece between two depths, looking up (1) or down (-1). For upright sheets
    ledge: (layer, s0, s1, d0, d1, h, up) => b.quad(layer, at(s0, h, d0), at(s1, h, d0), at(s1, h, d1), at(s0, h, d1), [0, up, 0]),
  };
}
function face(b, layer, ends, y0, y1) {
  const [p, q] = ends;
  if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-3 || y1 - y0 < 1e-3) return;
  const s = sheet(b, ends, y0, y1);
  s.rect(layer, 0, s.width, 0, s.height);
}

// A wall facing `way`, on the line `at`, from lo to hi. holes: [lo, hi, bottom, top] left open in it
function wall(b, way, at, lo, hi, y0, y1, { holes = [], layer = MUDD } = {}) {
  const piece = (from, to, low, high) => face(b, layer, ENDS[way](at, from, to), low, high);
  let start = lo;
  for (const [h0, h1, low, high] of [...holes].sort((p, q) => p[0] - q[0])) {
    piece(start, h0, y0, y1);
    piece(h0, h1, y0, low);
    piece(h0, h1, high, y1);
    start = h1;
  }
  piece(start, hi, y0, y1);
}

// The inside of a covered recess in a west wall
function recess(b, { x0, x1, z0, z1 }) {
  wall(b, 'west', z1, x0, x1, GROUND, HEAD);
  wall(b, 'north', x0, z0, z1, GROUND, HEAD);
  wall(b, 'south', x1, z0, z1, GROUND, HEAD);
  b.flat(WHITE, rectangle(x0, x1, z0, z1), HEAD, -1);
}
const mouth = ({ x0, x1 }) => [x0, x1, GROUND, HEAD]; // the hole it leaves in its wall

// A closed ring moved inward by d, corners mitred
function inset(ring, d) {
  const n = ring.length;
  const inward = (i) => {
    const p = ring[(i + n) % n], q = ring[(i + 1) % n], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[1] - p[1]) / length, (p[0] - q[0]) / length];
  };
  return ring.map(([x, z], i) => {
    const a = inward(i - 1), c = inward(i), k = d / (1 + a[0] * c[0] + a[1] * c[1]);
    return [x + (a[0] + c[0]) * k, z + (a[1] + c[1]) * k];
  });
}

// A flat roof with its parapet's top and back (just an edge where both heights are the same)
function crown(b, layer, ring, roof, top, thick = 0.3) {
  const inner = inset(ring, thick);
  ring.forEach((p, i) => {
    const j = (i + 1) % ring.length, q = ring[j];
    b.quad(layer, [p[0], top, p[1]], [q[0], top, q[1]], [inner[j][0], top, inner[j][1]], [inner[i][0], top, inner[i][1]], [0, 1, 0]);
    face(b, layer, [inner[j], inner[i]], roof, top);
  });
  b.flat(FLAT, inner, roof);
}

// A shut metal door standing 5 cm proud of the wall it is on (sizes a guess)
function door(b, x, z, way, half = 0.5, top = 2.2) {
  const slab = (layer, w, h, d) => {
    if (way === 'north' || way === 'south') {
      const [x0, x1] = way === 'north' ? [x, x + d] : [x - d, x];
      b.box(layer, x0, x1, GROUND, h, z - w, z + w, { skip: way === 'north' ? 'left' : 'right' });
    } else {
      const [z0, z1] = way === 'east' ? [z, z + d] : [z - d, z];
      b.box(layer, x - w, x + w, GROUND, h, z0, z1, { skip: way === 'east' ? 'back' : 'front' });
    }
  };
  slab('stuccoGrey', half + 0.05, top + 0.05, 0.025);
  slab(BAR, half, top, 0.05);
}

// A glass front in four panes, upright and then sloping back to a roof. leaves:
// the doors' middles along the wall; levels: the transoms, the lowest over the doors
function glassFront(b, way, at, lo, hi, { top, roof, back, leaves, half, levels }) {
  const ends = ENDS[way](at, lo, hi), front = sheet(b, ends, 0, top), slope = sheet(b, ends, top, roof, back);
  const W = front.width, axis = way === 'south' ? 1 : 0, along = (v) => Math.abs(v - ends[0][axis]), t = 0.05, d = 0.04;
  front.rect(GLASS, 0, W, 0, top);
  slope.rect(GLASS, 0, W, 0, slope.height);
  const upright = (s, s0, h0, h1) => s.rect(BAR, s0 - t, s0 + t, h0, h1, d);
  const lines = [1, 2, 3].map((i) => (W * i) / 4), mids = leaves.map(along);
  for (const s of [t, ...lines, W - t]) {
    upright(slope, s, 0, slope.height);
    upright(front, s, levels[0], top);
    if (!mids.some((m) => Math.abs(m - s) < half + 0.2)) upright(front, s, 0, levels[0]);
  }
  for (const h of [...levels, top - t]) front.rect(BAR, 0, W, h - t, h + t, d);
  slope.rect(BAR, 0, W, slope.height - 2 * t, slope.height, d);
  for (const m of mids) {
    for (const s of [m - half, m + half]) upright(front, s, 0, levels[0]);
    front.rect(BAR, m - half, m + half, 0, 0.25, d);
    front.rect('steel', m + half - 0.2, m + half - 0.16, 0.9, 1.4, d + 0.02); // the handle
  }
}

// ---------- the north block ----------
function northBlock(b) {
  const N = NORTH, top = H.northTop, B = NORTH_BAND, P = PORCH, C = COURT;
  // North wall, its set-back band and the slots in it
  wall(b, 'north', N.x1, N.z0, N.z1, GROUND, top, { holes: [[B.z0, B.z1, GROUND, B.head]] });
  wall(b, 'north', B.back, B.z0, B.z1, GROUND, B.head, { holes: SLOTS.map(([z0, z1]) => [z0, z1, GROUND, B.head]) });
  wall(b, 'east', B.z0, B.slot, N.x1, GROUND, B.head);
  wall(b, 'west', B.z1, B.slot, N.x1, GROUND, B.head);
  b.flat(MUDD, rectangle(B.slot, N.x1, B.z0, B.z1), B.head, -1);
  for (const [z0, z1] of SLOTS) wall(b, 'north', B.slot, z0, z1, GROUND, B.head, { layer: BAR });
  wall(b, 'east', SLOTS[1][0], B.slot, B.back, GROUND, B.head);
  wall(b, 'west', SLOTS[1][1], B.slot, B.back, GROUND, B.head);
  for (const [z0, z1, x] of SLOT_POSTS) b.box(MUDD, B.slot, x, GROUND, B.head, z0, z1, { skip: 'top left' });

  // West wall and the porch behind it: the wall's foot is the screen
  wall(b, 'west', N.z0, N.x0, N.x1, GROUND, top, { holes: [[P.x0, P.screen, GROUND, HEAD]] });
  wall(b, 'south', P.screen, N.z0, P.z0, GROUND, HEAD);
  wall(b, 'east', P.z0, P.screen, P.x1, GROUND, HEAD);
  wall(b, 'west', P.z1, P.x0, P.x1, GROUND, HEAD);
  wall(b, 'north', P.x0, N.z0, P.z1, GROUND, HEAD);
  wall(b, 'south', P.x1, P.z0, P.z1, GROUND, HEAD);
  b.flat(WHITE, rectangle(P.x0, P.x1, P.z0, P.z1), HEAD, -1);
  b.flat(WHITE, rectangle(P.x0, P.screen, N.z0, P.z0), HEAD, -1);

  // East wall, open at the entrance court
  wall(b, 'east', N.z1, N.x0, C.x0, GROUND, top);
  wall(b, 'east', N.z1, C.x1, N.x1, GROUND, top);
  wall(b, 'north', C.x0, C.slope, N.z1, GROUND, top);
  wall(b, 'south', C.x1, C.slope, N.z1, GROUND, top);
  glassFront(b, 'east', C.z, C.x0, C.x1, { top: COURT_TOP, roof: top, back: C.z - C.slope, leaves: [-41.11], half: 0.5, levels: [2.3, 4.2, 6.1] });

  // South wall: to the ground in the north slot, then over the connector and the
  // Imaging Center (which leaves a narrow gap just east of the connector)
  wall(b, 'south', N.x0, N.z0, CONNECTOR.z0, GROUND, top);
  wall(b, 'south', N.x0, CONNECTOR.z0, CONNECTOR.z1, H.north - LAP, top);
  wall(b, 'south', N.x0, CONNECTOR.z1, -331.05, GROUND, top);
  wall(b, 'south', N.x0, -331.05, N.z1, DNI_ROOF - LAP, top);

  crown(b, MUDD, NORTH_ROOF, H.north, top, THICK);
  for (const r of RAISED) b.box(MUDD, r.x0, r.x1, top, H.saw, r.z0, r.z1);
  for (const r of CROSS_WALLS) {
    b.box(MUDD, r.x0, r.x1, H.north - LAP, H.saw, r.z0, r.z1, { skip: 'left' });
    wall(b, 'south', r.x0, r.z0, r.z1, top, H.saw); // flush with the south wall
  }

  const c = CONNECTOR;
  wall(b, 'west', c.z0, c.x0, c.x1, GROUND, H.north);
  wall(b, 'east', c.z1, c.x0, c.x1, GROUND, H.north);
  crown(b, MUDD, box(c), H.north, H.north);

  b.sign('SEELEY G. MUDD BUILDING', [-26.4, N.z0], [-30.4, N.z0], 3.4, 4.0, INK, true, 'sans'); // the letters fill half this height
  b.box('bronze', -27.6, -27.2, 1.5, 2.1, N.z0 - 0.03, N.z0, { skip: 'front', bottom: true });
}

// ---------- the tower ----------
// One side's window bands between its fins
function bands(b, ends) {
  const s = sheet(b, ends, 0, H.tower), W = s.width, half = 0.04;
  HEADS.forEach((head, i) => {
    const sill = head - BAND, next = i + 1 < HEADS.length ? HEADS[i + 1] - BAND : FIN.top;
    s.rect(GLASS, 0, W, sill, head);
    for (let k = 1; k < PANES; k++) s.rect(BAR, (W * k) / PANES - half, (W * k) / PANES + half, sill, head, 0.03);
    s.rect(BAR, 0, W, sill, sill + 0.08, 0.03);
    s.rect(BAR, 0, W, head - 0.08, head, 0.03);
    s.rect(WHITE, 0, W, head, next, PROUD); // the spandrel above it
    s.ledge(WHITE, 0, W, 0, PROUD, head, -1);
    s.ledge(WHITE, 0, W, 0, PROUD, next, 1);
  });
  s.rect(BAR, 0, W, 41.85, 42.15, PROUD + 0.03); // the thin slot in the white top
}

function tower(b) {
  const T = TOWER, top = H.tower;
  const middle = ([a, c]) => (a + c) / 2;
  const holeX = [middle(FINS_X[0]), middle(FINS_X[1]), SILL, FIN.top], holeZ = [middle(FINS_Z[0]), middle(FINS_Z[1]), SILL, FIN.top]; // their edges are behind the fins
  // West: over the bay, and to the ground on both sides of it
  const split = H.bay - LAP;
  wall(b, 'west', T.z0, T.x0, T.x1, split, top, { holes: [holeX] });
  wall(b, 'west', T.z0, T.x0, BAY.x0, GROUND, split, { holes: [mouth(NICHES[0])] });
  wall(b, 'west', T.z0, BAY.x1, T.x1, GROUND, split, { holes: [mouth(NICHES[1])] });
  NICHES.forEach((n) => recess(b, n));
  // North: in the slot, over the connector, over the Imaging Center
  const low = H.north - LAP;
  wall(b, 'north', T.x1, T.z0, T.z1, low, top, { holes: [holeZ] });
  wall(b, 'north', T.x1, T.z0, CONNECTOR.z0, GROUND, low);
  wall(b, 'north', T.x1, CONNECTOR.z1, T.z1, STRIP_FOOT, low);
  // South: in the slot, over the link, over the open ground beside it
  const over = H.link - LAP;
  wall(b, 'south', T.x0, T.z0, T.z1, over, top, { holes: [holeZ] });
  wall(b, 'south', T.x0, T.z0, LINK_BACK, GROUND, over);
  wall(b, 'south', T.x0, BASE.step, T.z1, STRIP_FOOT, over);
  // East: the strip over the Imaging Center and the open ground, its soffit, and the wall below
  wall(b, 'east', T.z1, T.x0, T.x1, STRIP_FOOT, top, { holes: [holeX] });
  b.flat(WHITE, rectangle(T.x0, BASE.dni + 0.14, BASE.step, T.z1), STRIP_FOOT, -1);
  wall(b, 'east', BASE.step, T.x0, BASE.dni + 0.14, GROUND, STRIP_FOOT);

  bands(b, ENDS.west(T.z0, FINS_X[0][1], FINS_X[1][0]));
  bands(b, ENDS.east(T.z1, FINS_X[0][1], FINS_X[1][0]));
  bands(b, ENDS.north(T.x1, FINS_Z[0][1], FINS_Z[1][0]));
  bands(b, ENDS.south(T.x0, FINS_Z[0][1], FINS_Z[1][0]));
  for (const f of FIN_BOXES) b.box(WHITE, f.x0, f.x1, FIN.foot, FIN.top, f.z0, f.z1, { skip: f.hidden, bottom: true });

  crown(b, MUDD, box(T), top, top);
  b.box(MUDD, CORE.x0, CORE.x1, top - LAP, H.core, CORE.z0, CORE.z1, { topLayer: FLAT });

  // The west bay
  wall(b, 'west', BAY.z0, BAY.x0, BAY.x1, GROUND, H.bay, { holes: [mouth(BAY_RECESS)] });
  wall(b, 'north', BAY.x1, BAY.z0, BAY.z1, GROUND, H.bay);
  wall(b, 'south', BAY.x0, BAY.z0, BAY.z1, GROUND, H.bay);
  recess(b, BAY_RECESS);
  crown(b, MUDD, box(BAY), H.bay, H.bay);
}
// What stands out of the tower's faces, d deep. spans: along x on the west and east, along z on the north and south
const standing = (spansX, spansZ, d) => [
  ...spansX.flatMap(([x0, x1]) => [
    { x0, x1, z0: TOWER.z0 - d, z1: TOWER.z0, hidden: 'front' }, { x0, x1, z0: TOWER.z1, z1: TOWER.z1 + d, hidden: 'back' },
  ]),
  ...spansZ.flatMap(([z0, z1]) => [
    { x0: TOWER.x1, x1: TOWER.x1 + d, z0, z1, hidden: 'left' }, { x0: TOWER.x0 - d, x1: TOWER.x0, z0, z1, hidden: 'right' },
  ]),
];
const FIN_BOXES = standing(FINS_X, FINS_Z, FIN.deep);
const SPANDREL_BOXES = standing([[FINS_X[0][1], FINS_X[1][0]]], [[FINS_Z[0][1], FINS_Z[1][0]]], PROUD);

// ---------- the south blocks and the link between them ----------
function southBlocks(b) {
  const W = SOUTHWEST, E = SOUTHEAST, wTop = H.southwestTop, eTop = H.southeastTop, link = H.link;
  wall(b, 'west', W.z0, W.x0, W.x1, GROUND, wTop, { holes: [mouth(SOUTHWEST_RECESS)] });
  recess(b, SOUTHWEST_RECESS);
  wall(b, 'south', W.x0, W.z0, W.z1, GROUND, wTop);
  wall(b, 'north', W.x1, W.z0, LINK_BACK, GROUND, wTop);
  wall(b, 'east', W.z1, W.x0, FRONT + 0.8, GROUND, wTop); // on past the glass, as far as it shows over the slope
  crown(b, MUDD, box(W), H.southwest, wTop);

  wall(b, 'south', E.x0, E.z0, E.z1, GROUND, eTop);
  wall(b, 'east', E.z1, E.x0, E.x1, GROUND, eTop);
  wall(b, 'north', E.x1, E.z0, E.z1, GROUND, eTop);
  wall(b, 'west', E.z0, E.x0, FRONT + 0.5, GROUND, eTop);
  crown(b, MUDD, box(E), H.southeast, eTop);

  // The link: glass to the south, brick in the slot and beside the Imaging Center
  glassFront(b, 'south', FRONT, W.z1, E.z0, { top: FRONT_TOP, roof: link, back: SLOPE_TOP - FRONT, leaves: [-335.5, -334.6, -333.7], half: 0.45, levels: [2.3, 4.0, 5.8] });
  wall(b, 'west', LINK_BACK, W.x1, TOWER.x0, GROUND, link);
  wall(b, 'east', BASE.step, E.x1, TOWER.x0, GROUND, link);
  wall(b, 'north', E.x1, BASE.step, E.z0, GROUND, link);
  // and what shows of it above both blocks, following the sloping glass
  wall(b, 'south', W.x1, LINK_BACK, W.z1, wTop - LAP, link);
  for (const [z, out, top, x1] of [[W.z1, -1, wTop - LAP, W.x1], [E.z0, 1, eTop - LAP, E.x1]]) {
    b.quad(MUDD, [FRONT + top - FRONT_TOP, top, z], [x1, top, z], [x1, link, z], [SLOPE_TOP, link, z], [0, 0, out]);
  }
  crown(b, MUDD, linkRing(SLOPE_TOP), link, link);

  b.sign('SEELEY G. MUDD BUILDING', [W.x0, -344.9], [W.x0, -341.2], 2.7, 3.3, INK, true, 'sans');
}

// ---------- doors: USC's entrance points (1316 and 1325 moved up to 0.2 m, clear of their recess's back) ----------
const DOORS = [
  [-41.47, PORCH.z1, 'west'], // 54
  [-82.6, BASE.step, 'east'], // 1034
  [BAY_RECESS.x0, -357.9, 'north'], [BAY_RECESS.x1, -357.9, 'south'], // 1315, 1316
  [-64.18, NICHES[1].z1, 'west'], [-79.52, NICHES[0].z1, 'west'], // 1317, 1318
  [-86.56, LINK_BACK, 'west'], [-57.04, CONNECTOR.z0, 'west'], // 1319, 1320
  [TOWER.x1, -352.2, 'north'], [TOWER.x1, -346.3, 'north'], [TOWER.x0, -346.6, 'south'], // 1321, 1322, 1323
  [SOUTHWEST.x1, -359.7, 'north'], // 1324
  [SOUTHWEST_RECESS.x1, -359.75, 'south'], [SOUTHWEST_RECESS.x0, -360.2, 'north'], // 1325, 1326
  [SOUTHEAST.x0, -311.9, 'south'], // 1327
];

// ---------- the Neuroscience Pavilion ----------
function pavilion(b) {
  const P = PAVILION, foot = UNDER, top = PAVILION_TOP - 0.1, layer = PAVILION_BRICK, z = P.z1;
  for (const p of PIERS) {
    b.box(layer, p.x0, p.x1, GROUND, PIER.cap, p.z0, p.z1, { skip: 'top' });
    b.box(PALE, p.x0 - 0.03, p.x1 + 0.03, PIER.cap, UNDER, p.z0 - 0.03, p.z1 + 0.03, { bottom: true });
  }
  b.flat(WHITE, box(P), UNDER, -1);

  // East front: three panes between each pair of piers, in pale surrounds
  const w = WINDOW, spans = GROUPS.map((x) => [x - w.half, x + w.half]);
  wall(b, 'east', z, P.x0, P.x1, foot, top, { layer, holes: spans.map(([x0, x1]) => [x0, x1, w.y0, w.y1]) });
  for (const [x0, x1] of spans) {
    const back = z - w.deep, pane = (x1 - x0 - 2 * w.post) / 3;
    wall(b, 'east', back, x0, x1, w.y0, w.y1, { layer: GLASS });
    wall(b, 'north', x0, back, z, w.y0, w.y1, { layer: PALE });
    wall(b, 'south', x1, back, z, w.y0, w.y1, { layer: PALE });
    b.flat(PALE, rectangle(x0, x1, back, z), w.y0, 1);
    b.flat(PALE, rectangle(x0, x1, back, z), w.y1, -1);
    for (const x of [x0 + pane, x1 - pane - w.post]) b.box(PALE, x, x + w.post, w.y0, w.y1, back, z + 0.02, { skip: 'back top' });
    const proud = [z, z + 0.04], t = w.trim;
    b.box(PALE, x0 - t, x1 + t, 5.2, w.y0, ...proud, { skip: 'back' }); // the panel from the band up to the sill
    b.box(PALE, x0 - t, x1 + t, w.y1, w.y1 + t, ...proud, { skip: 'back', bottom: true });
    b.box(PALE, x0 - t, x0, w.y0, w.y1, ...proud, { skip: 'back top' });
    b.box(PALE, x1, x1 + t, w.y0, w.y1, ...proud, { skip: 'back top' });
  }
  b.box(PALE, P.x0, spans.at(-1)[1] + w.trim, 4.9, 5.2, z, z + 0.06, { skip: 'back', bottom: true }); // it stops short of the plain north corner
  for (const y of [7.75, 8.6]) wall(b, 'east', z + 0.015, P.x0, P.x1, y, y + 0.04, { layer: BAR }); // the joints above
  b.sign('DORNSIFE NEUROSCIENCE PAVILION', [-72.5, z], [-67.4, z], 3.6, 4.2, GOLD, true, 'sans');

  wall(b, 'north', P.x1, P.z0, P.z1, foot, top, { layer });
  wall(b, 'south', P.x0, P.z0, P.z1, foot, top, { layer });
  wall(b, 'west', P.z0, P.x0, P.x1, foot, top, { layer });
  // A thin pale coping round a flat roof
  const edge = { x0: P.x0 - 0.05, x1: P.x1 + 0.05, z0: P.z0 - 0.05, z1: P.z1 + 0.05 };
  b.box(PALE, edge.x0, edge.x1, top, PAVILION_TOP, edge.z0, edge.z1, { skip: 'top', bottom: true });
  crown(b, PALE, box(edge), PAVILION_TOP, PAVILION_TOP, 0.35);

  // The filler in the wedge behind it, level with the Imaging Center's roof
  b.flat(FLAT, WEDGE, DNI_ROOF);
  b.flat(WHITE, WEDGE, UNDER, -1);
  wall(b, 'north', WEDGE[2][0], WEDGE[2][1], P.z0, UNDER, DNI_ROOF, { layer });
}

// ---------- walking ----------
const N = NORTH, S = SOUTHWEST;
// What stands on the ground, at the outer faces of the walls: [ring, top]
const GROUND_SOLIDS = [
  [[
    [N.x0, N.z0], [N.x0, N.z1], [COURT.x0, N.z1], [COURT.x0, COURT.z], [COURT.x1, COURT.z], [COURT.x1, N.z1], [N.x1, N.z1], [N.x1, N.z0],
    [PORCH.screen, N.z0], [PORCH.screen, PORCH.z0], [PORCH.x1, PORCH.z0], [PORCH.x1, PORCH.z1], [PORCH.x0, PORCH.z1], [PORCH.x0, N.z0],
  ], H.northTop],
  [box(CONNECTOR), H.north],
  [[
    [TOWER.x0, TOWER.z0], [TOWER.x0, BASE.step], [BASE.dni, BASE.step], [BASE.dni, BASE.east], [TOWER.x1, BASE.east], [TOWER.x1, TOWER.z0],
    [NICHES[1].x1, TOWER.z0], [NICHES[1].x1, NICHES[1].z1], [NICHES[1].x0, NICHES[1].z1], [NICHES[1].x0, TOWER.z0],
    [NICHES[0].x1, TOWER.z0], [NICHES[0].x1, NICHES[0].z1], [NICHES[0].x0, NICHES[0].z1], [NICHES[0].x0, TOWER.z0],
  ], STRIP_FOOT],
  [[
    [BAY.x0, BAY.z0], [BAY.x0, BAY.z1], [BAY.x1, BAY.z1], [BAY.x1, BAY.z0],
    [BAY_RECESS.x1, BAY.z0], [BAY_RECESS.x1, BAY_RECESS.z1], [BAY_RECESS.x0, BAY_RECESS.z1], [BAY_RECESS.x0, BAY.z0],
  ], H.bay],
  [linkRing(FRONT), H.link],
  [[
    [S.x0, S.z0], [S.x0, S.z1], [S.x1, S.z1], [S.x1, S.z0],
    [SOUTHWEST_RECESS.x1, S.z0], [SOUTHWEST_RECESS.x1, SOUTHWEST_RECESS.z1], [SOUTHWEST_RECESS.x0, SOUTHWEST_RECESS.z1], [SOUTHWEST_RECESS.x0, S.z0],
  ], H.southwestTop],
  [box(SOUTHEAST), H.southeastTop],
];
// Covered ground: [ring, underside, top of what is overhead]
const PORCH_RING = [[PORCH.x0, N.z0], [PORCH.x0, PORCH.z1], [PORCH.x1, PORCH.z1], [PORCH.x1, PORCH.z0], [PORCH.screen, PORCH.z0], [PORCH.screen, N.z0]];
const COVERED = [
  [PORCH_RING, HEAD, H.northTop], [box(BAY_RECESS), HEAD, H.bay], [box(SOUTHWEST_RECESS), HEAD, H.southwestTop],
  ...NICHES.map((n) => [box(n), HEAD, STRIP_FOOT]),
  [box(PAVILION), UNDER, PAVILION_TOP], [WEDGE, UNDER, DNI_ROOF],
];
const OVERHANG = rectangle(TOWER.x0, BASE.dni, BASE.step, TOWER.z1); // the open ground under the tower's east strip

function collision(b) {
  const over = (r, y0, y1) => boxSolid(b, r.x0, r.x1, r.z0, r.z1, y0, y1);
  return [
    ...GROUND_SOLIDS.map(([ring, top]) => ringSolid(b, ring, -Infinity, top)),
    ...PIERS.map((p) => over(p, -Infinity, UNDER)),
    ...COVERED.map(([ring, y0, y1]) => ringSolid(b, ring, y0, y1)),
    over(TOWER, STRIP_FOOT, H.tower), over(CORE, H.tower, H.core),
    ...FIN_BOXES.map((f) => over(f, FIN.foot, FIN.top)),
    ...SPANDREL_BOXES.map((f) => over(f, HEADS[0], FIN.top)),
    ...RAISED.map((r) => over(r, H.northTop, H.saw)), ...CROSS_WALLS.map((r) => over(r, H.north, H.saw)),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Seeley G. Mudd, ${name}`, from, to, 0, kind);
  return [
    go('north slot', [-57.0, -361.5], [-57.0, -344.6]),
    go('south slot', [-86.8, -362.8], [-86.8, -344.6]),
    go('west entrance porch', [-41.7, -361.0], [-41.7, -358.5]),
    go('west entrance screen', [-38.5, -361.0], [-38.5, -358.5], 'blocked'),
    go('west entrance door', [-41.47, -358.5], [-41.47, -356.5], 'blocked'),
    go('east entrance court', [-39.3, -308.4], [-39.3, -310.6]),
    go('east entrance door', [-41.11, -310.5], [-41.11, -312.5], 'blocked'),
    go('west bay recess', [-71.9, -361.0], [-71.9, -358.0]),
    go('southwest block recess', [-97.3, -363.0], [-97.3, -359.8]),
    go('south glass front', [-109.6, -334.6], [-106.4, -334.6]),
    go('space south of the Imaging Center', [-84.5, -309.0], [-84.5, -324.0]),
    go('under the tower', [-83.4, -324.0], [-83.4, -330.9]),
    go('pavilion walk', [-100.0, -303.7], [-59.0, -303.7]),
    go('through the pavilion', [-88.6, -299.3], [-88.6, -308.6]),
    go('to the Imaging Center\'s east door', [-65.5, -299.3], [-65.5, -308.6]),
  ];
}

export function buildSeeleyMudd({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  northBlock(b);
  tower(b);
  southBlocks(b);
  for (const [x, z, way] of DOORS) door(b, x, z, way);
  pavilion(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const roof = (r, height) => ({ height, ring: scene(box(r)) });
  const covered = [...COVERED.map(([ring, height]) => ({ height, ring: scene(ring) })), { height: STRIP_FOOT, ring: scene(OVERHANG) }];
  const strips = [
    { x0: TOWER.x1, x1: NORTH.x0, z0: NORTH.z0, z1: CONNECTOR.z0 }, { x0: SOUTHWEST.x1, x1: TOWER.x0, z0: SOUTHWEST.z0, z1: LINK_BACK }, // both slots
    { x0: COURT.x0, x1: COURT.x1, z0: COURT.z, z1: NORTH.z1 }, { x0: SOUTHWEST.x0, x1: FRONT, z0: SOUTHWEST.z1, z1: SOUTHEAST.z0 }, // both glass fronts
  ];
  return {
    height: H.core,
    collision: collision(b),
    // The solid ground plan first, so no surveyed tree stands inside it, however short
    roofs: [
      ...GROUND_SOLIDS.map(([ring]) => ({ height: 0.1, ring: scene(ring) })), ...PIERS.map((p) => roof(p, 0.1)),
      ...GROUND_SOLIDS.map(([ring, height]) => ({ height, ring: scene(ring) })),
      roof(TOWER, H.tower), roof(CORE, H.core), roof(PAVILION, PAVILION_TOP),
      ...covered,
    ],
    ceilings: covered,
    paved: [...strips.map((r) => scene(box(r))), scene(box(PAVILION))], // no grass or trees in the slots, before the glass or under the pavilion
    passages: passages(b),
    minimap: [NORTH_ROOF, box(CONNECTOR), box(TOWER), box(BAY), linkRing(FRONT), box(SOUTHWEST), box(SOUTHEAST), box(PAVILION)].map(scene),
  };
}
