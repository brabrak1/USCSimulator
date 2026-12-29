// Ralph and Goldy Lewis Hall (USC code RGL): a long three-story brick bar with
// pale stone courses under a hipped tile roof with a flat top, and a lower
// brick block on its north side that holds a bowed stone portico with two
// round columns.
// Measured: every wall line, the portico piers and the doors' places (USC's
// footprint and entrance points, straightened by 0.15 m or less); the flat top
// at 15.9 m, the slopes and the front block's roof at 8.6 m (LiDAR).
// Read from photographs, to about 0.3 m: the eave, the west windows, the stone
// courses, the front block's parapet, the portico's heights and columns. The
// portico's curve is fitted to its slanted pier fronts in the footprint.
// Guesses:
//   * the whole south side and the southeast strip: windows, their spacing, the
//     height of the two small door piers;
//   * the north wall east of the portico, mostly behind trees: a repeat of the
//     windows that show; the five windows in the stone middle part;
//   * the east wall's windows, copied from the west (two are confirmed), and
//     its lower courses, behind the arcade; all plain doors' looks;
//   * the front block's west half, mirrored from the east; its second course;
//     its parapet's thickness and pale top;
//   * the sizes of the glass at the back of the portico, its flat back wall,
//     and gravel on the flat roofs;
//   * the depth of the eaves (0.35 m) and the size of the gutter.
// Left out: the lettering on the portico (it cannot be read), a stepped stone
// mass behind the columns whose shape is unclear, and a brick fin at the
// southeast corner that would reach into the arcade's walk. Everything stands
// at y = 0 and all doors are shut.
import { Builder, circle, rectangle } from './kit.js';
import { wall, banded, stripes } from './kit-walls.js';
import { boxSolid, ringSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { addInsetRoof } from '../roofs.js';

const STONE = 'castStone', PORTAL = 'limestone', METAL = 'darkFrame', FLAT = 'gravel';
const GROUND = -0.02; // walls start 2 cm down: wall() leaves a strip that high under a door

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east. Every line
// runs with the outside on its right.
// The Dauterive arcade's wall stands at z 248.5: nothing below 6 m may pass MAIN.z1.
const MAIN = { x0: -56.35, x1: -37.1, z0: 190.2, z1: 248.4 };
const STRIP = { x: -57.8, z0: 232.83, z1: 247.84 }; // the southeast strip; it ends inside the arcade wall's thickness
const FRONT = { x: -32.83, z0: 199.7, z1: 224.05 }; // the lower block on the north side
const BAY = { x: -32.36, west: [202.94, 206.4], east: [217.35, 220.8] }; // where it stands further out
const OPEN = { z0: 207.0, z1: 216.73 }; // between the portico's side piers
const ARC = { x: -44.43, z: 211.87, r: 14.1 }; // the circle its front follows
const onArc = (z) => [ARC.x + Math.sqrt(ARC.r ** 2 - (z - ARC.z) ** 2), z];
const ARC_PARTS = 14;
const OPEN_ARC = Array.from({ length: ARC_PARTS + 1 }, (_, i) => onArc(OPEN.z1 + ((OPEN.z0 - OPEN.z1) * i) / ARC_PARTS));
const BOW = [onArc(BAY.east[0]), ...OPEN_ARC, onArc(BAY.west[1])]; // with the fronts of both piers
const COLUMNS = [[-30.9, 210.17], [-30.9, 213.57]], COLUMN = 0.38, COLUMN_SIDES = 20;

const EAST_HALF = [[MAIN.x1, FRONT.z1], [FRONT.x, FRONT.z1], [FRONT.x, BAY.east[1]], [BAY.x, BAY.east[1]], [BAY.x, BAY.east[0]]];
const WEST_HALF = [[BAY.x, BAY.west[1]], [BAY.x, BAY.west[0]], [FRONT.x, BAY.west[0]], [FRONT.x, FRONT.z0], [MAIN.x1, FRONT.z0]];
const FRONT_EDGE = [...EAST_HALF, ...BOW, ...WEST_HALF];
const OUTLINE = [
  [MAIN.x1, MAIN.z0], [MAIN.x0, MAIN.z0], [MAIN.x0, STRIP.z0], [STRIP.x, STRIP.z0], [STRIP.x, STRIP.z1], [MAIN.x0, STRIP.z1], [MAIN.x0, MAIN.z1], [MAIN.x1, MAIN.z1],
  ...FRONT_EDGE,
];
const PORTICO = [...OPEN_ARC, [FRONT.x, OPEN.z0], [FRONT.x, OPEN.z1]]; // the open floor under the lintel
const PIERS = [
  [BOW[0], BOW[1], [FRONT.x, OPEN.z1], [FRONT.x, BAY.east[0]]],
  [BOW.at(-2), BOW.at(-1), [FRONT.x, BAY.west[1]], [FRONT.x, OPEN.z0]],
];
const DOOR_PIERS = [[204.02, 204.43], [206.35, 206.76]], DOOR_PIER = { x: -56.98, top: 2.65 }; // round the first south door

// ---------- heights ----------
const EAVE = 12.3, TOP = 15.9;
const FRONT_ROOF = 8.6, FRONT_TOP = 9.4, SOFFIT = 7.75, PARAPET = 0.3; // PARAPET: thickness
const STONE_FROM = 8.5; // the main wall's stone part, behind the portico, starts just under the roof in front of it
const HIDDEN = FRONT_ROOF - 0.05; // so do the walls above the front block

// The roof squares off the small notch at the southeast corner
const ROOF_PLAN = [[MAIN.x1, MAIN.z0], [MAIN.x0, MAIN.z0], [MAIN.x0, STRIP.z0], [STRIP.x, STRIP.z0], [STRIP.x, MAIN.z1], [MAIN.x1, MAIN.z1]];
const OVERHANG = 0.35, INSET = 7.35, PITCH = 0.49; // 7.35 x 0.49 = 3.6 m, from 12.3 up to 15.9

// ---------- stone courses: [bottom, height] ----------
const COURSES = [[2.7, 0.25], [5.14, 0.25], [11.4, 0.22]];
const LOW_COURSES = COURSES.slice(0, 2), TOP_COURSE = COURSES.slice(2);
const CORNER_COURSES = [[7.18, 0.22], [9.48, 0.2]]; // at the northwest and southwest corners only

// ---------- windows and doors (p: their middle, in x or z, whichever runs along the wall) ----------
const GLASS = { fill: 'glassLight', depth: 0.2, reveal: 'brick', barLayer: 'door', barWidth: 0.04, bars: { across: 2 } };
const WIDE = { ...GLASS, y: 9.7, w: 2.2, h: 1.65, bars: { across: 3 }, trim: true }; // trim: a stone sill and lintel
const NARROW = { ...GLASS, y: 9.7, w: 1.2, h: 1.65, trim: true };
const SECOND = { ...GLASS, y: 5.4, w: 1.25, h: 1.75, trim: true };
const GROUND_WINDOW = { ...GLASS, y: 1.0, w: 1.25, h: 1.65 };
const DOOR = { y: 0, w: 1.2, h: 2.4, depth: 0.15, fill: 'door', reveal: 'brick' };
const each = (opening, ...places) => places.map((p) => ({ ...opening, p }));

const END_WINDOWS = [...each(WIDE, -41.2, -44.35, -47.5, -50.65), ...each(NARROW, -38.5, -53.35), ...each(SECOND, -41.2, -44.35, -47.5, -50.65)];
const WEST = [
  ...END_WINDOWS,
  { ...GLASS, p: -41.2, y: 0, w: 1.3, h: 2.65 }, { ...GLASS, p: -44.35, y: 0, w: 1.25, h: 2.65 }, // a glazed door and the glass beside it
  { ...DOOR, p: -55.04, h: 2.65 },
];
const EAST = [...END_WINDOWS, ...each(DOOR, -45.42)]; // USC entrance 1526, on the arcade's walk
const SOUTH_BAYS = Array.from({ length: 12 }, (_, i) => 193.6 + 3.2 * i), STRIP_BAYS = [235.6, 238.8, 242.0, 245.2];
const SOUTH = [...each(WIDE, ...SOUTH_BAYS), ...each(SECOND, ...SOUTH_BAYS), ...each(DOOR, 205.38, 215.98, 218.04, 224.79, 227.39)];
const STRIP_WINDOWS = [...each(WIDE, ...STRIP_BAYS), ...each(SECOND, ...STRIP_BAYS)];
const NORTH_EAST_BAYS = [225.3, 228.4, 231.5, 234.6, 237.7, 240.8];
const NORTH = [
  ...each(WIDE, 195.25, 198.45, 201.65, ...NORTH_EAST_BAYS), ...each(NARROW, 243.9),
  ...each(SECOND, 195.25, 198.45, ...NORTH_EAST_BAYS), ...each(GROUND_WINDOW, 237.7),
];
const NORTH_MIDDLE = each({ ...WIDE, reveal: STONE, trim: false }, 205.67, 208.77, 211.87, 214.97, 218.07);
const BAY_WINDOWS = [204.6, 219.14].flatMap((p) => [{ ...SECOND, p, w: 1.2 }, { ...GROUND_WINDOW, p, w: 1.2 }]);
const DOWNSPOUTS = [-49.05, -42.8], DOWNSPOUT = 0.14;

// ---------- helpers ----------
// The openings that lie on a wall running along x or z, placed along it for wall()
function placed(from, to, openings) {
  const axis = from[0] === to[0] ? 1 : 0, low = Math.min(from[axis], to[axis]), high = Math.max(from[axis], to[axis]);
  return openings.filter(({ p }) => p > low && p < high).map((o) => ({ ...o, at: Math.abs(o.p - from[axis]) }));
}

function courses(b, from, to, list) {
  for (const [y, height] of list) stripes(b, STONE, from, to, [y], height);
}

// A sill under and a lintel over each upper window. from height `lowest` up only.
function trims(b, from, to, openings, lowest = 0) {
  const f = new Builder(b.layers, { ...b.toScene(...from), angle: b.place.angle + Math.atan2(from[1] - to[1], to[0] - from[0]) }, b.index); // x along the wall, z out of it
  for (const { at, y, w, h } of openings.filter((o) => o.trim)) {
    for (const low of [y - 0.2, y + h]) {
      if (low >= lowest) f.box(STONE, at - w / 2 - 0.1, at + w / 2 + 0.1, low, low + 0.2, 0, 0.05, { skip: 'back', bottom: true });
    }
  }
}

// One brick wall, whole from bottom to top, with its courses and openings
function brickWall(b, from, to, y0, y1, { openings = [], bands = COURSES, uStart = 0 } = {}) {
  const cut = placed(from, to, openings);
  wall(b, 'brick', from, to, y0, y1, cut, { uStart });
  courses(b, from, to, bands);
  trims(b, from, to, cut);
}

// A line of points moved into the building by d (out of it when negative), corners mitred
function offset(points, d, closed = false) {
  const n = points.length;
  const inward = (i) => {
    const p = points[(i + n) % n], q = points[(i + 1) % n], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[1] - p[1]) / length, (p[0] - q[0]) / length];
  };
  return points.map(([x, z], i) => {
    const after = inward(closed || i < n - 1 ? i : i - 1), before = closed || i > 0 ? inward(i - 1) : after;
    const k = d / (1 + before[0] * after[0] + before[1] * after[1]);
    return [x + (before[0] + after[0]) * k, z + (before[1] + after[1]) * k];
  });
}

// A level strip between two lines of points: the piece from point i to the next
function ledge(b, layer, outer, inner, i, y, up) {
  const j = (i + 1) % outer.length;
  b.quad(layer, [outer[i][0], y, outer[i][1]], [outer[j][0], y, outer[j][1]], [inner[j][0], y, inner[j][1]], [inner[i][0], y, inner[i][1]], [0, up, 0]);
}

// ---------- the main block ----------
function mainWalls(b) {
  const { x0, x1, z0, z1 } = MAIN;
  // West
  brickWall(b, [x1, z0], [x0, z0], GROUND, EAVE, { openings: WEST });
  courses(b, [x1, z0], [-38.5, z0], CORNER_COURSES);
  courses(b, [-53.2, z0], [x0, z0], CORNER_COURSES);
  for (const x of DOWNSPOUTS) b.box(METAL, x - DOWNSPOUT / 2, x + DOWNSPOUT / 2, GROUND, EAVE, z0 - DOWNSPOUT, z0, { skip: 'front top' });

  // South, with the strip and its two returns. The east return and the short
  // wall beside it stand behind the arcade's wall, so they carry no low courses.
  brickWall(b, [x0, z0], [x0, STRIP.z0], GROUND, EAVE, { openings: SOUTH });
  brickWall(b, [x0, STRIP.z0], [STRIP.x, STRIP.z0], GROUND, EAVE);
  brickWall(b, [STRIP.x, STRIP.z0], [STRIP.x, STRIP.z1], GROUND, EAVE, { openings: STRIP_WINDOWS });
  brickWall(b, [STRIP.x, STRIP.z1], [x0, STRIP.z1], GROUND, EAVE, { bands: TOP_COURSE });
  brickWall(b, [x0, STRIP.z1], [x0, z1], GROUND, EAVE, { bands: TOP_COURSE });
  for (const [a, c] of DOOR_PIERS) b.box(STONE, DOOR_PIER.x, x0, GROUND, DOOR_PIER.top, a, c, { skip: 'right' });

  // East. The arcade stands 0.1 m away, so below 6 m the courses are set flush
  // into the wall and serve as sills; only the upper stonework stands proud.
  const from = [x0, z1], to = [x1, z1], openings = placed(from, to, EAST);
  const [[low, lowHeight], [high, highHeight]] = LOW_COURSES;
  banded(b, [[GROUND, low, 'brick'], [low, low + lowHeight, STONE], [low + lowHeight, high, 'brick'], [high, high + highHeight, STONE], [high + highHeight, EAVE, 'brick']], from, to, openings);
  courses(b, from, to, TOP_COURSE);
  trims(b, from, to, openings, 6);

  // North: brick either side of a stone middle. Above the front block only the top shows.
  brickWall(b, [x1, z1], [x1, FRONT.z1], GROUND, EAVE, { openings: NORTH });
  brickWall(b, [x1, FRONT.z1], [x1, 219.8], HIDDEN, EAVE, { bands: TOP_COURSE, uStart: z1 - FRONT.z1 });
  const middle = [[x1, 219.8], [x1, 203.9]];
  wall(b, STONE, ...middle, STONE_FROM, EAVE, placed(...middle, NORTH_MIDDLE));
  brickWall(b, [x1, 203.9], [x1, FRONT.z0], HIDDEN, EAVE, { openings: NORTH, bands: TOP_COURSE });
  brickWall(b, [x1, FRONT.z0], [x1, z0], GROUND, EAVE, { openings: NORTH, uStart: 203.9 - FRONT.z0 });
  courses(b, [x1, 193.9], [x1, z0], CORNER_COURSES);
}

function mainRoof(b) {
  const eaves = offset(ROOF_PLAN, -OVERHANG, true);
  // Four tile slopes up to a flat top. (The full inset fits this outline, so no fallback is needed.)
  addInsetRoof(b.layers.roof, eaves.map(([x, z]) => b.toScene(x, z)), EAVE, b.index, INSET, PITCH);
  b.flat(FLAT, offset(eaves, INSET + 0.15, true), TOP + 0.02); // the grey top, inside a narrow edge of tile (aerial photograph)
  b.flat(METAL, eaves, EAVE, -1); // the underside of the eaves

  // The gutter: a closed channel round the eaves, its top meeting the tiles
  const out = offset(ROOF_PLAN, -OVERHANG - 0.12, true), lip = offset(ROOF_PLAN, -OVERHANG + 0.08, true), low = EAVE - 0.12, high = EAVE + 0.04;
  out.forEach((p, i) => {
    const j = (i + 1) % out.length;
    wall(b, METAL, p, out[j], low, high);
    wall(b, METAL, eaves[j], eaves[i], low, EAVE); // its back, facing the wall
    ledge(b, METAL, out, lip, i, high, 1);
    ledge(b, METAL, out, eaves, i, low, -1);
  });
}

// ---------- the front block and its portico ----------
function frontBlock(b) {
  for (const half of [EAST_HALF, WEST_HALF]) {
    for (let i = 1; i < half.length; i++) brickWall(b, half[i - 1], half[i], GROUND, FRONT_TOP, { openings: BAY_WINDOWS, bands: LOW_COURSES });
  }

  // The parapet runs in one line round the block and the bowed lintel: its top
  // and its back, then the flat roof inside it
  const inner = offset(FRONT_EDGE, PARAPET), first = EAST_HALF.length - 1, last = first + BOW.length; // first to last: the stone sides
  for (let i = 0; i < FRONT_EDGE.length - 1; i++) {
    const stone = i >= first && i <= last;
    ledge(b, stone ? PORTAL : STONE, FRONT_EDGE, inner, i, FRONT_TOP, 1);
    wall(b, stone ? PORTAL : 'brick', inner[i + 1], inner[i], FRONT_ROOF, FRONT_TOP);
  }
  b.flat(FLAT, inner, FRONT_ROOF);
}

function portico(b) {
  // The outer sides, up to the parapet's top, and the bowed front: full height
  // at the two piers, only the lintel between them
  wall(b, PORTAL, EAST_HALF.at(-1), BOW[0], GROUND, FRONT_TOP);
  wall(b, PORTAL, BOW.at(-1), WEST_HALF[0], GROUND, FRONT_TOP);
  for (let i = 1; i < BOW.length; i++) wall(b, PORTAL, BOW[i - 1], BOW[i], i === 1 || i === BOW.length - 1 ? GROUND : SOFFIT, FRONT_TOP);
  // The piers' inner sides, the underside, the columns
  wall(b, PORTAL, OPEN_ARC[0], [FRONT.x, OPEN.z1], GROUND, SOFFIT);
  wall(b, PORTAL, [FRONT.x, OPEN.z0], OPEN_ARC.at(-1), GROUND, SOFFIT);
  b.flat(PORTAL, PORTICO, SOFFIT, -1);
  for (const [x, z] of COLUMNS) b.cylinder(PORTAL, x, z, COLUMN, GROUND, SOFFIT, { sides: COLUMN_SIDES, cap: false });

  // The back wall: a tall glazed center with shut doors in it, and a door with glass above it either side
  const pane = { ...GLASS, reveal: STONE, barLayer: METAL };
  wall(b, STONE, [FRONT.x, OPEN.z1], [FRONT.x, OPEN.z0], GROUND, SOFFIT, [
    { ...pane, at: 4.86, y: 0, w: 4.06, h: 6.9, depth: 0.39, bars: { across: 4, up: 4 } },
    ...[1.1, 8.61].flatMap((at) => [{ ...pane, at, y: 0, w: 1.5, h: 2.6 }, { ...pane, at, y: 5.6, w: 1.5, h: 1.7 }]),
  ]);
  const glass = FRONT.x - 0.39, face = glass + 0.09, half = 1.0, top = 2.6; // the double doors stand 9 cm proud of the glass
  b.box(METAL, glass, face, GROUND, top, ARC.z - half, ARC.z + half, { skip: 'left right' });
  wall(b, METAL, [face, ARC.z + half], [face, ARC.z - half], GROUND, top, [0.53, 1.47].map((at) => ({ at, y: 0.12, w: 0.8, h: 2.3, depth: 0.03, fill: 'glassLight', reveal: METAL })));
}

// ---------- walking ----------
// Closed blocks at the outer faces of the walls, side by side on the ground.
// The portico is open between its piers and columns as far as its back wall,
// whose shallow center recess counts as solid.
function collision(b) {
  const { x0, x1, z0, z1 } = MAIN, step = (TOP - EAVE) / 3, eaves = offset(ROOF_PLAN, -OVERHANG, true);
  return [
    boxSolid(b, x0, x1, z0, z1, -Infinity, EAVE),
    boxSolid(b, STRIP.x, x0, STRIP.z0, STRIP.z1, -Infinity, EAVE),
    boxSolid(b, x1, FRONT.x, FRONT.z0, FRONT.z1, -Infinity, FRONT_TOP),
    ...[BAY.west, BAY.east].map(([a, c]) => boxSolid(b, FRONT.x, BAY.x, a, c, -Infinity, FRONT_TOP)),
    ...PIERS.map((ring) => ringSolid(b, ring, -Infinity, FRONT_TOP)),
    ...COLUMNS.map(([x, z]) => ringSolid(b, circle(x, z, COLUMN, COLUMN_SIDES), -Infinity, SOFFIT)),
    ringSolid(b, PORTICO, SOFFIT, FRONT_TOP),
    ...DOOR_PIERS.map(([a, c]) => boxSolid(b, DOOR_PIER.x, x0, a, c, -Infinity, DOOR_PIER.top)),
    // The tiled roof as three steps, for whatever flies onto it
    ringSolid(b, eaves, EAVE, EAVE + step),
    ...[1, 2].map((i) => {
      const inset = (INSET * i) / 3 - OVERHANG;
      return boxSolid(b, x0 + inset, x1 - inset, z0 + inset, z1 - inset, EAVE + step * i, EAVE + step * (i + 1));
    }),
  ];
}

function passages(b) {
  const go = (name, from, to, kind = 'open') => passage(b, `Lewis Hall portico, ${name}`, from, to, 0, kind);
  const outside = -29.0, inside = FRONT.x + 0.55;
  return [
    go('west way in', [outside, 208.7], [inside, 208.7]),
    go('middle way in', [outside, ARC.z], [inside, ARC.z]),
    go('east way in', [outside, 215.05], [inside, 215.05]),
    go('behind the columns', [inside, OPEN.z0 + 0.6], [inside, OPEN.z1 - 0.6]),
    go('middle doors', [inside, ARC.z], [FRONT.x - 1.2, ARC.z], 'blocked'),
    go('west door', [inside, OPEN.z1 - 8.61], [FRONT.x - 1.2, OPEN.z1 - 8.61], 'blocked'),
    go('east door', [inside, OPEN.z1 - 1.1], [FRONT.x - 1.2, OPEN.z1 - 1.1], 'blocked'),
    ...COLUMNS.map(([x, z], i) => ({ ...go(`${i ? 'east' : 'west'} column`, [outside, z], [inside, z], 'pier'), c: b.toScene(x, z) })),
  ];
}

export function buildLewisHall({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  mainWalls(b);
  mainRoof(b);
  frontBlock(b);
  portico(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const outline = scene(OUTLINE), porticoRing = scene(PORTICO);
  return {
    height: TOP,
    collision: collision(b),
    ceilings: [{ ring: porticoRing, height: SOFFIT }],
    // The first keeps every tree out of the building and the portico
    roofs: [
      { height: 0.1, ring: outline },
      { height: EAVE, ring: scene(offset(ROOF_PLAN, -OVERHANG, true)) },
      { height: FRONT_TOP, ring: scene(rectangle(MAIN.x1, FRONT.x, FRONT.z0, FRONT.z1)) },
      { height: SOFFIT, ring: porticoRing },
    ],
    paved: [porticoRing], // no grass on the portico's floor
    passages: passages(b),
    minimap: [outline],
  };
}
