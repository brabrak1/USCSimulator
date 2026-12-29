// Jane Hoffman Popovich and J. Kristoffer Popovich Hall (USC code JKP): a long
// three-story bar under a tile gable roof, brick below and pale stone above,
// with a lower gabled block at its northeast corner, a square tower, curved
// bays on three sides, and an open brick arcade between two corner pavilions
// along its west front. What the numbers rest on:
//   * measured: the body's outline and doors (USC's footprint and entrance
//     points), the roof heights (LiDAR), and the tower's tip (OpenStreetMap,
//     23.5 m; LiDAR reads 22.4);
//   * the plan of the arcade and the pavilions: OpenStreetMap's outline (way/406923922),
//     good to about half a meter. They are in neither USC's footprint nor the LiDAR;
//   * only their openings and heights come from the photographs, as do all
//     windows and the stages of the tower: about 1 m along a wall, 0.5 m in
//     height. The 5 m spacing of the arches and windows is firmer.
// Guesses:
//   * the arcade's flat top (5.6 m), and its middle arch no larger than the rest;
//   * the pavilions' east arch and plain short walls;
//   * the second-floor windows (one is clear in the photographs, the rest
//     repeat it) and the plain brick over the entrance;
//   * the spacing of the brick courses behind the arcade and on the north bow,
//     and of the fine joints in the upper stone;
//   * the northeast block's window spacing, and everything on the east side
//     beyond its outline, heights and doors;
//   * the north bow's window, the rotunda's lower windows, all door sizes but
//     the west entrance's, and gravel on every flat roof.
// The interior is closed: every door is shut.
import { Builder, rectangle, circle } from './kit.js';
import { wall, banded, stripes } from './kit-walls.js';
import { boxSolid, ringSolid, wallSolids, openingPassages, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

// ---------- plan ----------
// Campus-grid meters: x toward campus north, z toward campus east.
const MAIN = { x0: -101.63, x1: -35.78, z0: 285.1, z1: 302.2, eave: 13.4, ridge: 17.75 };
const NORTHEAST = { x0: -49.69, x1: -31.05, z0: 302.17, z1: 317.4, eave: 13.0, ridge: 16.8 };
const LINK = { x: -43.0, half: 6.7, eave: 13.4, ridge: 16.8 }; // the cross gable between the two; its ridge runs along z
const TOWER = { x0: -63.4, x1: -57.5, z0: 284.95, z1: 290.7, shaft: 19.4, open: 21.7, top: 23.5 };
const ENTRANCE = { x0: -71.77, x1: -64.88, x: -68.33, z: 286.3 }; // the recess, and its doors' middle

// Every outline runs with the outside on the right, the way wall() wants its two ends
const NORTH_BOW = [[-33.2, 302.17], [-32.9, 300.18], [-33.61, 297.19], [-34.58, 295.36], [-35.78, 295.36]];
const EAST_BOW = [
  [-81.46, 302.2], [-81.46, 308.29], [-77.7, 308.29], [-77.7, 307.72], [-71.1, 308.23],
  [-66.87, 307.84], [-62.77, 306.7], [-58.92, 304.87], [-56.79, 303.46], [-56.79, 302.18],
];
const CURVE = [[-104.66, 285.9], [-105.75, 289.33], [-106.14, 292.88], [-105.77, 296.45], [-104.68, 299.84]]; // the south rotunda's round part
const NOTCH = [[-101.63, 286.5], [-103.7, 286.5], [-103.7, 285.9]]; // the corner beside it, with a door
const OUTLINE = [
  [MAIN.x1, MAIN.z0], [ENTRANCE.x1, MAIN.z0], [ENTRANCE.x1, ENTRANCE.z], [ENTRANCE.x0, ENTRANCE.z], [ENTRANCE.x0, MAIN.z0], [MAIN.x0, MAIN.z0],
  ...NOTCH, ...CURVE, [MAIN.x0, 299.84], [MAIN.x0, MAIN.z1],
  ...EAST_BOW, [-51.84, 302.18], [-51.84, 301.82], [NORTHEAST.x0, 301.82],
  [NORTHEAST.x0, NORTHEAST.z1], [NORTHEAST.x1, NORTHEAST.z1], [NORTHEAST.x1, NORTHEAST.z0], ...NORTH_BOW,
];

// ---------- heights ----------
const STONE = 10.2; // brick below, cast stone above
const COURSES = [8.7, 10.0], COURSE = 0.15; // stone courses in the brick
const JOINTS = [10.75, 11.3, 11.85, 12.4, 12.95], JOINT = 0.04; // fine joints in the upper stone
const LOW = 5.5; // the striped stone behind the arcade ends here, out of sight just under the arcade's top
const LOW_BANDS = [0.8, 1.6, 2.4, 3.2, 4.0], LOW_BAND = 0.12; // its thin brick courses
const NORTH_BOW_TOP = 8.8, EAST_BOW_TOP = 13.3;
const START = -0.02; // walls start 2 cm down: wall() leaves a strip that high under a door
const OVERHANG = 0.5, TILE_EDGE = 0.18; // of the gable roofs, and their thickness at the edge

// ---------- windows and doors, without their place along the wall (`at`) ----------
const MODULE = Array.from({ length: 14 }, (_, k) => -33.33 - 5 * k); // the 5 m bays, x
const GLASS = { fill: 'glassLight', barLayer: 'darkFrame', reveal: 'castStone', depth: 0.25 };
const THIRD = { ...GLASS, y: 10.4, w: 3.1, h: 2.2, bars: { across: 4, up: 2 } };
const SECOND = { ...GLASS, y: 6.2, w: 1.6, h: 1.7, bars: { across: 2, up: 2 } };
const DOOR = { ...GLASS, y: 0, w: 1.0, h: 2.4, depth: 0.15, fill: 'darkFrame' };
const DOUBLE_DOOR = { ...GLASS, y: 0, w: 1.6, h: 2.4, depth: 0.15, bars: { across: 2, up: 1 } };
const WEST_WINDOWS = [-38.33, -43.33, -48.33, -53.33, -78.33, -83.33, -88.33, -93.33, -98.33];
const LOGGIA = { y: 10.4, w: ENTRANCE.x1 - ENTRANCE.x0, h: 2.4, depth: 1.2, fill: 'shadow', reveal: 'castStone' };

// ---------- the arcade and the pavilions ----------
const ARCADE = { z: 280.0, top: 5.6, ceiling: 4.9 }; // z: its front face; good to about half a meter, change it here only
const THICK = 0.7; // all their walls, and so the depth of every arch
const EAVE = 5.5, PEAK = 7.3, CEILING = 5.4, FASCIA = 0.25; // the pavilions
const PAVILION_WEST = 274.9; // their west face, z; their east face is on the line of the body's west wall
const NORTH = { x0: MAIN.x1, x1: -29.6 }, SOUTH = { x0: -107.5, x1: -100.83 };
const SOUTH_WALL_END = -104.66; // the south pavilion's east side is open from here to the building
const ARCH = { y: 0, w: 3.4, h: 4.4, arch: 'round', fill: null, reveal: 'brick', depth: THICK - 0.01 }; // the inner face's opening covers the last centimeter
const PIER_BASE = 0.7, IMPOST = [2.5, 2.7]; // stone at the foot of the piers, and just under the spring of the arches
const PROUD = 0.05;
const SLICES = 12; // collision steps under each arch: fine enough to walk through all but its low sides
// Drawn 10 cm into the ground, or the sliver wall() leaves under an opening shows as a line between the piers
const SUNK = 0.1, sunk = (o) => ({ ...o, y: o.y - SUNK, h: o.h + SUNK });
const arches = (centers) => centers.map((at) => ({ ...ARCH, at }));
const PAVILION_ENDS = [277.8, 282.2]; // arches in the pavilions' north and south faces, z

// Each wall of theirs. inner: the stretch of its inside face that shows,
// along the wall; trim: how far its stonework runs (one wall of each corner
// carries it round, the other stops against it).
const deep = MAIN.z0 - PAVILION_WEST, northWide = NORTH.x1 - NORTH.x0, southWide = SOUTH.x1 - SOUTH.x0, arcadeLong = NORTH.x0 - SOUTH.x1;
const CORNER = THICK + PROUD;
const ARCH_WALLS = [
  { name: 'Popovich arcade, arch', from: [NORTH.x0, ARCADE.z], to: [SOUTH.x1, ARCADE.z], top: ARCADE.top, inside: ARCADE.ceiling,
    openings: arches(Array.from({ length: 13 }, (_, k) => NORTH.x0 + 38.33 + 5 * k)), inner: [0, arcadeLong], trim: [PROUD, arcadeLong - PROUD], reach: 0.7 }, // short of the fountains in front
  { name: 'Popovich north pavilion, north arch', from: [NORTH.x1, MAIN.z0], to: [NORTH.x1, PAVILION_WEST], top: EAVE, inside: CEILING,
    openings: arches(PAVILION_ENDS.map((z) => MAIN.z0 - z).reverse()), inner: [THICK, deep - THICK], trim: [-PROUD, deep + PROUD] },
  { name: 'Popovich north pavilion, west arch', from: [NORTH.x1, PAVILION_WEST], to: [NORTH.x0, PAVILION_WEST], top: EAVE, inside: CEILING,
    openings: arches([NORTH.x1 + 32.7]), inner: [THICK, northWide - THICK], trim: [CORNER, northWide + PROUD] },
  { name: 'Popovich north pavilion, east arch', from: [NORTH.x0, MAIN.z0], to: [NORTH.x1, MAIN.z0], top: EAVE, inside: CEILING,
    openings: arches([-32.7 - NORTH.x0]), inner: [0, northWide - THICK], trim: [-PROUD, northWide - CORNER] },
  { name: 'Popovich south pavilion, south arch', from: [SOUTH.x0, PAVILION_WEST], to: [SOUTH.x0, MAIN.z0], top: EAVE, inside: CEILING,
    openings: arches(PAVILION_ENDS.map((z) => z - PAVILION_WEST)), inner: [THICK, deep - THICK], trim: [-PROUD, deep + PROUD] },
  { name: 'Popovich south pavilion, west arch', from: [SOUTH.x1, PAVILION_WEST], to: [SOUTH.x0, PAVILION_WEST], top: EAVE, inside: CEILING,
    openings: arches([SOUTH.x1 + 104.15]), inner: [THICK, southWide - THICK], trim: [-PROUD, southWide - CORNER] },
  { name: 'Popovich south pavilion, east wall', from: [SOUTH.x0, MAIN.z0], to: [SOUTH_WALL_END, MAIN.z0], top: EAVE, inside: CEILING,
    openings: [], inner: [THICK, SOUTH_WALL_END - SOUTH.x0], trim: [CORNER, SOUTH_WALL_END - SOUTH.x0 + PROUD] },
];
// The plain short walls between each pavilion's west face and the arcade: [x0, x1]
const SHORT_WALLS = [[NORTH.x0, NORTH.x0 + THICK], [SOUTH.x1 - THICK, SOUTH.x1]];

// A box between two points of a wall running along x or z
const boxBetween = (b, layer, [ax, az], [bx, bz], y0, y1, options) => b.box(layer, Math.min(ax, bx), Math.max(ax, bx), y0, y1, Math.min(az, bz), Math.max(az, bz), options);

function archWall(b, { from, to, top, inside, openings, inner: [i0, i1], trim }) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const p = (s, t) => [from[0] + dx * s + dz * t, from[1] + dz * s - dx * t]; // t: back into the wall
  wall(b, 'brick', from, to, START - SUNK, top, openings.map(sunk));
  wall(b, 'brick', p(i1, THICK), p(i0, THICK), START - SUNK, inside, openings.map((o) => ({ ...sunk(o), at: i1 - o.at, depth: 0.01 })));
  // Stone round every pier
  const stops = [0, ...openings.flatMap((o) => [o.at - o.w / 2, o.at + o.w / 2]), length];
  for (let i = 0; i < stops.length; i += 2) {
    const a = p(Math.max(stops[i] - PROUD, trim[0]), -PROUD), c = p(Math.min(stops[i + 1] + PROUD, trim[1]), THICK + PROUD);
    boxBetween(b, 'castStone', a, c, START - SUNK, PIER_BASE);
    if (openings.length) boxBetween(b, 'limestone', a, c, ...IMPOST, { bottom: true });
  }
}

function arcade(b) {
  for (const w of ARCH_WALLS) archWall(b, w);
  const back = ARCADE.z + THICK, z0 = PAVILION_WEST;
  for (const [x0, x1] of SHORT_WALLS) {
    const north = x0 === NORTH.x0; // the outside is south of this one, north of the other
    if (north) {
      wall(b, 'brick', [x0, z0], [x0, ARCADE.z], START, EAVE);
      wall(b, 'brick', [x1, back], [x1, z0 + THICK], START, CEILING);
    } else {
      wall(b, 'brick', [x1, ARCADE.z], [x1, z0], START, EAVE);
      wall(b, 'brick', [x0, z0 + THICK], [x0, back], START, CEILING);
    }
    wall(b, 'brick', [x0, back], [x1, back], START, CEILING); // its end, beside the walk
    b.box('castStone', x0 - PROUD, x1 + PROUD, 0, PIER_BASE, z0 + CORNER, back + PROUD);
  }
  // The cut ends of the two east walls: beside the arcade's walk, and at the way to the door in the notch
  wall(b, 'brick', [NORTH.x0, MAIN.z0 - THICK], [NORTH.x0, MAIN.z0], START, CEILING);
  wall(b, 'brick', [SOUTH_WALL_END, MAIN.z0], [SOUTH_WALL_END, MAIN.z0 - THICK], START, EAVE);

  // The arcade's flat roof and pale ceiling (which runs on over the entrance recess)
  b.flat('gravel', rectangle(SOUTH.x1, NORTH.x0, ARCADE.z, MAIN.z0), ARCADE.top);
  b.flat('limestone', rectangle(SOUTH.x1, NORTH.x0, back, MAIN.z0), ARCADE.ceiling, -1);
  b.flat('limestone', rectangle(ENTRANCE.x0, ENTRANCE.x1, MAIN.z0, ENTRANCE.z), ARCADE.ceiling, -1);
  // The steps up from it to the pavilions' higher ceilings
  wall(b, 'brick', [SOUTH.x1, back], [SOUTH.x1, MAIN.z0], ARCADE.ceiling, CEILING);
  wall(b, 'brick', [NORTH.x0, MAIN.z0], [NORTH.x0, back], ARCADE.ceiling, CEILING);

  // Pavilion ceilings (their edges lie inside the walls) and roofs
  b.flat('castStone', rectangle(NORTH.x0, NORTH.x1 - 0.1, z0 + 0.1, MAIN.z0 - 0.1), CEILING, -1);
  b.flat('castStone', rectangle(SOUTH.x0 + 0.1, SOUTH.x1, z0 + 0.1, MAIN.z0), CEILING, -1);
  b.quad('castStone', [SOUTH_WALL_END, CEILING, MAIN.z0], [MAIN.x0, CEILING, MAIN.z0], [MAIN.x0, EAVE, MAIN.z0], [SOUTH_WALL_END, EAVE, MAIN.z0], [0, 0, 1]);
  for (const { x0, x1 } of [NORTH, SOUTH]) b.hipRoof(x0, x1, z0, MAIN.z0, EAVE, PEAK - EAVE - FASCIA, { overhang: 0.5, soffit: 'castStone', fascia: FASCIA });
}

// ---------- the body's walls ----------
// Brick with stone courses below, stone with fine joints above
function storeys(b, from, to, { y0 = START, top = MAIN.eave, openings = [] } = {}) {
  const inside = (ys, height) => ys.filter((y) => y > y0 && y + height < top);
  banded(b, y0 < STONE ? [[y0, STONE, 'brick'], [STONE, top, 'castStone']] : [[y0, top, 'castStone']], from, to, openings);
  stripes(b, 'castStone', from, to, inside(COURSES, COURSE), COURSE, openings);
  stripes(b, 'paleGranite', from, to, inside(JOINTS, JOINT), JOINT, openings);
}

// Cast stone with thin brick courses: what shows behind the arcade
function striped(b, from, to, top, openings = []) {
  wall(b, 'castStone', from, to, START, top, openings);
  stripes(b, 'brick', from, to, LOW_BANDS, LOW_BAND, openings);
}

// Third-floor windows on the 5 m bays, on a wall facing east from x0 to x1
const eastWindows = (x0, x1, opening = THIRD) => MODULE.filter((x) => x - opening.w / 2 > x0 + 0.3 && x + opening.w / 2 < x1 - 0.3).map((x) => ({ ...opening, at: x - x0 }));

function westFront(b) {
  const { x0, x1, z0 } = MAIN, e = ENTRANCE;
  striped(b, [x1, z0], [e.x1, z0], LOW);
  striped(b, [e.x0, z0], [x0, z0], LOW);
  // Above the arcade, in two pieces: the tower stands in front of the wall between them
  const upper = [...WEST_WINDOWS.flatMap((x) => [{ ...THIRD, x }, { ...SECOND, x }]), { ...LOGGIA, x: (e.x0 + e.x1) / 2 }];
  for (const [a, c] of [[x1, TOWER.x1], [TOWER.x0, x0]]) {
    storeys(b, [a, z0], [c, z0], { y0: LOW, openings: upper.filter((o) => o.x < a && o.x > c).map((o) => ({ ...o, at: a - o.x })) });
  }
  for (let i = 1; i <= 5; i++) b.cylinder('castStone', e.x0 + (LOGGIA.w * i) / 6, z0 + 0.25, 0.13, LOGGIA.y, LOGGIA.y + LOGGIA.h, { cap: false });

  // The entrance recess: a glazed screen in dark metal, with shut double doors in it
  const screen = { at: e.x1 - e.x, y: 0, w: 4.2, h: 4.2, depth: 0.12, fill: null, reveal: 'darkFrame' };
  striped(b, [e.x1, z0], [e.x1, e.z], ARCADE.ceiling);
  striped(b, [e.x0, e.z], [e.x0, z0], ARCADE.ceiling);
  striped(b, [e.x1, e.z], [e.x0, e.z], ARCADE.ceiling, [screen]);
  const half = screen.w / 2 + 0.1, pane = { ...GLASS, reveal: 'darkFrame', depth: 0.05 };
  wall(b, 'darkFrame', [e.x + half, e.z], [e.x - half, e.z], START, screen.h + 0.1, [
    { ...pane, at: half, y: 0, w: 2.4, h: 2.6, bars: { across: 2, up: 1 }, barWidth: 0.07 },
    ...[-1.65, 1.65].map((d) => ({ ...pane, at: half + d, y: 0.1, w: 0.8, h: 2.5, bars: { across: 1, up: 2 } })),
    { ...pane, at: half, y: 2.7, w: 4.1, h: 1.4, bars: { across: 4, up: 1 } },
  ], { inset: screen.depth });
  for (const [x, z] of COLUMNS) b.cylinder('castStone', x, z, COLUMN, 0, ARCADE.ceiling, { sides: 14, cap: false });
}
const COLUMNS = [[-65.75, 285.7], [-70.9, 285.7]], COLUMN = 0.35;

function northEnd(b) {
  const { x1, z0, eave } = MAIN, n = NORTHEAST, bowSouth = NORTH_BOW.at(-1)[1];
  // The main gable, above and beside the bow
  const windows = [287.9, 291.7, 295.5, 299.3].map((z) => ({ ...THIRD, w: 2.3, bars: { across: 3, up: 2 }, at: n.z0 - z }));
  storeys(b, [x1, n.z0], [x1, z0], { y0: NORTH_BOW_TOP, openings: windows });
  wall(b, 'brick', [x1, bowSouth], [x1, z0], START, NORTH_BOW_TOP);
  stripes(b, 'castStone', [x1, bowSouth], [x1, z0], [COURSES[0]], COURSE);

  // The bow: stone with brick bands. Its door stands at USC's entrance point 967 (z 299.33)
  const along = ([ax, az], [cx, cz], z) => (Math.hypot(cx - ax, cz - az) * (z - az)) / (cz - az);
  NORTH_BOW.slice(1).forEach((to, i) => {
    const from = NORTH_BOW[i];
    const openings = i === 1 ? [{ ...DOOR, at: along(from, to, 299.33) }, { ...GLASS, at: along(from, to, 298.68), y: 5.6, w: 2.3, h: 2.2, bars: { across: 3, up: 2 } }] : [];
    wall(b, 'castStone', from, to, START, NORTH_BOW_TOP, openings);
    stripes(b, 'brick', from, to, [1, 2, 3, 4, 5, 6, 7, 8], COURSE, openings);
  });
  b.flat('gravel', [...NORTH_BOW, [x1, n.z0]], NORTH_BOW_TOP);

  // The northeast block: north face, then the short west wall beside and above the bow
  storeys(b, [n.x1, n.z1], [n.x1, n.z0], { top: n.eave, openings: [
    ...[305.5, 308.4, 311.2, 314.1].map((z) => ({ ...THIRD, w: 0.7, bars: { across: 1, up: 2 }, at: n.z1 - z })),
    { ...DOOR, at: n.z1 - 303.55 }, // entrance 1509, moved a little to clear the corner
  ] });
  storeys(b, [n.x1, n.z0], [x1, n.z0], { y0: NORTH_BOW_TOP, top: n.eave });
  wall(b, 'brick', [n.x1, n.z0], NORTH_BOW[0], START, NORTH_BOW_TOP);
  stripes(b, 'castStone', [n.x1, n.z0], NORTH_BOW[0], [COURSES[0]], COURSE);

  louver(b, x1, (MAIN.z0 + MAIN.z1) / 2, eave + 0.05, 2.5);
  louver(b, n.x1, 309.8, n.eave + 0.1, 1.4);
}

// A half-round dark louver lying on a north gable
function louver(b, x, z, y, r) {
  const face = x + 0.04, steps = 14;
  const p = (i) => [face, y + r * Math.sin((i / steps) * Math.PI), z + r * Math.cos((i / steps) * Math.PI)];
  for (let i = 0; i < steps; i++) b.tri('shadow', [face, y, z], p(i), p(i + 1), [1, 0, 0]);
  for (let h = 0.2; h < r - 0.15; h += 0.3) {
    const half = Math.sqrt(r * r - (h + 0.1) ** 2) - 0.03, slat = face + 0.03;
    b.quad('darkFrame', [slat, y + h, z - half], [slat, y + h, z + half], [slat, y + h + 0.1, z + half], [slat, y + h + 0.1, z - half], [1, 0, 0]);
  }
}

function eastSide(b) {
  const m = MAIN, n = NORTHEAST;
  storeys(b, [m.x0, m.z1], EAST_BOW[0], { openings: eastWindows(m.x0, EAST_BOW[0][0]) });
  // The bow: plain stone with third-floor glass; its door at entrance 344 (x -72.8)
  EAST_BOW.slice(1).forEach((to, i) => {
    const from = EAST_BOW[i], length = Math.hypot(to[0] - from[0], to[1] - from[1]), w = length - 0.9;
    const openings = length > 2 ? [{ ...THIRD, at: length / 2, w, bars: { across: Math.round(w / 0.8), up: 2 } }] : [];
    if (i === 3) openings.push({ ...DOUBLE_DOOR, at: (length * (-72.8 - from[0])) / (to[0] - from[0]) });
    wall(b, 'castStone', from, to, START, EAST_BOW_TOP, openings);
  });
  b.flat('gravel', EAST_BOW, EAST_BOW_TOP);
  // Between the bow and the northeast block, with a small step; its door at entrance 343 (x -54.58)
  const bow = EAST_BOW.at(-1), step = [-51.84, 302.18];
  storeys(b, bow, step, { openings: [...eastWindows(bow[0], step[0], { ...THIRD, w: 2.3, bars: { across: 3, up: 2 } }), { ...DOUBLE_DOOR, at: -54.58 - bow[0] }] });
  storeys(b, step, [step[0], 301.82]);
  storeys(b, [step[0], 301.82], [n.x0, 301.82], { top: m.eave + 0.1 }); // further in, so it reaches a little higher to meet the roof
  // The northeast block; its door at entrance 1508 (x -32.41)
  storeys(b, [n.x0, 301.82], [n.x0, n.z1], { top: n.eave, openings: [307.3, 312.3].map((z) => ({ ...THIRD, at: z - 301.82 })) });
  storeys(b, [n.x0, n.z1], [n.x1, n.z1], { top: n.eave, openings: [...eastWindows(n.x0, n.x1), { ...DOOR, at: -32.41 - n.x0 }] });
}

// ---------- the south end ----------
const RECESS = { y0: 10.5, y1: 12.9, deep: 0.6 }; // the rotunda's ring of columns, and the glass behind it
const CENTER = [-88.84, 292.89]; // of the rotunda's curve
const toward = (d) => CURVE.map(([x, z]) => { // the curve, d meters further in (negative: out)
  const r = Math.hypot(CENTER[0] - x, CENTER[1] - z);
  return [x + ((CENTER[0] - x) * d) / r, z + ((CENTER[1] - z) * d) / r];
});

function southEnd(b) {
  const { x0, z0, z1, eave } = MAIN, R = RECESS;
  // The main gable either side of the rotunda
  striped(b, [x0, z0], [x0, NOTCH[0][1]], LOW);
  storeys(b, [x0, z0], [x0, NOTCH[0][1]], { y0: LOW });
  storeys(b, [x0, CURVE.at(-1)[1]], [x0, z1]);

  // The straight parts: the notch, with its door at entrance 1505, and the east side
  wall(b, 'castStone', NOTCH[0], NOTCH[1], START, R.y1, [{ ...DOOR, at: NOTCH[0][0] + 102.6 }]);
  wall(b, 'castStone', NOTCH[1], NOTCH[2], START, R.y1);
  wall(b, 'castStone', NOTCH[2], CURVE[0], START, R.y1);
  wall(b, 'castStone', CURVE.at(-1), [x0, CURVE.at(-1)[1]], START, R.y1);

  // The curve: plain windows on two floors, then glass set back behind columns
  const inner = toward(R.deep), line = toward(0.25);
  for (let i = 1; i < CURVE.length; i++) {
    const from = CURVE[i - 1], to = CURVE[i], length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    wall(b, 'castStone', from, to, START, R.y0, [{ ...SECOND, at: length / 2 }, { ...SECOND, at: length / 2, y: 1.2, h: 2.2 }]);
    const glass = Math.hypot(inner[i][0] - inner[i - 1][0], inner[i][1] - inner[i - 1][1]);
    wall(b, 'darkFrame', inner[i - 1], inner[i], R.y0, R.y1, [{ ...GLASS, at: glass / 2, y: R.y0 + 0.05, w: glass - 0.1, h: R.y1 - R.y0 - 0.1, depth: 0.05, reveal: 'darkFrame', bars: { across: 3, up: 2 } }]);
    for (let k = i === 1 ? 0 : 1; k <= 3; k++) {
      const x = line[i - 1][0] + ((line[i][0] - line[i - 1][0]) * k) / 3, z = line[i - 1][1] + ((line[i][1] - line[i - 1][1]) * k) / 3;
      b.cylinder('castStone', x, z, 0.18, R.y0, R.y1, { cap: false });
    }
  }
  b.flat('castStone', [...CURVE, ...[...inner].reverse()], R.y0); // the ledge the columns stand on
  wall(b, 'castStone', CURVE[0], inner[0], R.y0, R.y1); // and the two ends of the recess, facing into it
  wall(b, 'castStone', inner.at(-1), CURVE.at(-1), R.y0, R.y1);
  // The cornice: one slab over it all, its underside closing the recess
  const out = 0.3, edge = toward(-out), first = [edge[0][0], CURVE[0][1] - out], last = [edge.at(-1)[0], CURVE.at(-1)[1] + out];
  const cornice = [[x0, NOTCH[0][1] - out], [NOTCH[1][0] + out, NOTCH[0][1] - out], [NOTCH[1][0] + out, first[1]], first, ...edge.slice(1, -1), last, [x0, last[1]]];
  b.prism('castStone', cornice, R.y1, eave, { capLayer: 'gravel' });
  b.flat('castStone', cornice, R.y1, -1);

  // The name, on the band under the columns
  const [a, c] = [CURVE[2], CURVE[3]], at = (f) => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f];
  b.sign('POPOVICH HALL', at(0.05), at(0.95), 9.45, 9.95, '#2B2622');
}

// ---------- roofs ----------
// One slope of a tile roof whose ridge runs along x, from its eave (ze, ye) up
// to (zt, yt), with stone closing its underside, its eave and its two ends
function slope(b, x0, x1, ze, ye, zt, yt) {
  const out = Math.sign(ze - zt), up = Math.hypot(zt - ze, yt - ye), t = TILE_EDGE;
  b.quad('roof', [x0, ye, ze, x0, 0], [x1, ye, ze, x1, 0], [x1, yt, zt, x1, up], [x0, yt, zt, x0, up], [0, 1, out]);
  b.quad('castStone', [x0, ye - t, ze], [x1, ye - t, ze], [x1, yt - t, zt], [x0, yt - t, zt], [0, -1, -out]);
  b.quad('castStone', [x0, ye - t, ze], [x1, ye - t, ze], [x1, ye, ze], [x0, ye, ze], [0, 0, out]);
  for (const [x, n] of [[x0, -1], [x1, 1]]) b.quad('castStone', [x, ye - t, ze], [x, ye, ze], [x, yt, zt], [x, yt - t, zt], [n, 0, 0]);
}

function roofs(b) {
  const m = MAIN, n = NORTHEAST, t = TOWER;
  const shape = ({ z0, z1, eave, ridge }) => { const middle = (z0 + z1) / 2, pitch = (ridge - eave) / (middle - z0); return { middle, pitch, low: eave - pitch * OVERHANG }; };
  const main = shape(m), side = shape(n);
  // The main roof. Its west slope is cut round the tower.
  slope(b, m.x0 - OVERHANG, m.x1 + OVERHANG, m.z1 + OVERHANG, main.low, main.middle, m.ridge);
  slope(b, m.x0 - OVERHANG, t.x0, m.z0 - OVERHANG, main.low, main.middle, m.ridge);
  slope(b, t.x1, m.x1 + OVERHANG, m.z0 - OVERHANG, main.low, main.middle, m.ridge);
  slope(b, t.x0, t.x1, t.z1, m.ridge - main.pitch * (main.middle - t.z1), main.middle, m.ridge);
  // The northeast block's
  slope(b, n.x0 - OVERHANG, n.x1 + OVERHANG, n.z0 - OVERHANG, side.low, side.middle, n.ridge);
  slope(b, n.x0 - OVERHANG, n.x1 + OVERHANG, n.z1 + OVERHANG, side.low, side.middle, n.ridge);
  for (const { x0, x1, z0, z1, eave, ridge } of [m, n]) for (const [x, face] of [[x0, -1], [x1, 1]]) {
    b.tri('castStone', [x, eave, z0], [x, eave, z1], [x, ridge, (z0 + z1) / 2], [face, 0, 0]);
  }

  // The cross gable: each side is the triangle between its own ridge and the
  // low point of the valley where the other two roofs meet, so no gap is left.
  // (Its eaves run on 0.4 m past LINK.half to reach that point.)
  const valleyZ = (m.ridge - n.eave + main.pitch * main.middle + side.pitch * n.z0) / (main.pitch + side.pitch);
  const valleyY = m.ridge - main.pitch * (valleyZ - main.middle);
  const reach = ((LINK.ridge - valleyY) * LINK.half) / (LINK.ridge - LINK.eave);
  const start = main.middle + (m.ridge - LINK.ridge) / main.pitch, end = side.middle, rise = Math.hypot(reach, LINK.ridge - valleyY);
  for (const face of [-1, 1]) {
    b.tri('roof', [LINK.x, LINK.ridge, start, start, rise], [LINK.x, LINK.ridge, end, end, rise], [LINK.x + face * reach, valleyY, valleyZ, valleyZ, 0], [face, 1, 0]);
  }
  // The chinks under the main roof's edge where the northeast roof runs in below it
  for (const [x, z, face] of [[n.x0, 301.82, -1], [m.x1, n.z0, 1]]) {
    b.quad('castStone', [x, n.eave - 0.05, z], [x, valleyY - 0.1, valleyZ], [x, valleyY, valleyZ], [x, m.ridge - main.pitch * (z - main.middle), z], [face, 0, 0]);
  }
}

function tower(b) {
  const { x0, x1, z0, z1, shaft, open, top } = TOWER, wallLine = MAIN.z0;
  const faces = [ // from: where each face starts to show
    { ends: [[x1, z0], [x0, z0]], from: ARCADE.top },
    { ends: [[x0, z0], [x0, z1]], from: 13 },
    { ends: [[x1, z1], [x1, z0]], from: 13 },
    { ends: [[x0, z1], [x1, z1]], from: 16 },
  ];
  for (const { ends: [p, q], from } of faces) {
    const middle = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
    wall(b, 'castStone', p, q, from, shaft, [{ at: middle, y: 16.2, w: 0.9, h: 2.6, depth: 0.35, fill: 'shadow', reveal: 'castStone' }]);
  }
  // The edges by which it stands proud of the west wall
  wall(b, 'castStone', [x0, z0], [x0, wallLine], ARCADE.top, 13);
  wall(b, 'castStone', [x1, wallLine], [x1, z0], ARCADE.top, 13);
  b.flat('castStone', rectangle(x0, x1, z0, z1), shaft);
  // The open belvedere: corner posts, two slim columns a side, a tile cap
  const post = 0.7, third = (a, c) => [a + (c - a) / 3, a + ((c - a) * 2) / 3];
  for (const x of [x0, x1 - post]) for (const z of [z0, z1 - post]) b.box('castStone', x, x + post, shaft, open, z, z + post, { skip: 'top' });
  const slim = [
    ...third(x0, x1).flatMap((x) => [[x, z0 + 0.3], [x, z1 - 0.3]]),
    ...third(z0, z1).flatMap((z) => [[x0 + 0.3, z], [x1 - 0.3, z]]),
  ];
  for (const [x, z] of slim) b.cylinder('castStone', x, z, 0.13, shaft, open, { cap: false });
  b.hipRoof(x0, x1, z0, z1, open, top - open - 0.2, { overhang: 0.5, soffit: 'castStone', fascia: 0.2 });
}

// ---------- walking ----------
// The arcade and the pavilions block by the lists that draw them, and every
// arch is open. The body blocks at its outline, with the entrance recess open
// to the shut doors. Each entrance column joins the recess's side wall in one
// solid, as the space between is too narrow for a body.
function collision(b) {
  const e = ENTRANCE, m = MAIN, back = ARCADE.z + THICK;
  return [
    ringSolid(b, OUTLINE, -Infinity, m.ridge),
    boxSolid(b, e.x0, e.x1, m.z0, e.z, ARCADE.ceiling, m.eave),
    boxSolid(b, TOWER.x0, TOWER.x1, TOWER.z0, TOWER.z1, ARCADE.top, TOWER.top),
    ...ARCH_WALLS.flatMap((w) => wallSolids(b, w.from, w.to, 0, w.top, w.openings, THICK, { slices: SLICES })),
    ...SHORT_WALLS.map(([x0, x1]) => boxSolid(b, x0, x1, PAVILION_WEST + THICK, back, -Infinity, EAVE)),
    ...COLUMNS.map(([x, z]) => ringSolid(b, circle(x, z, COLUMN, 12), -Infinity, ARCADE.ceiling)),
    boxSolid(b, COLUMNS[0][0], e.x1, COLUMNS[0][1], e.z, -Infinity, ARCADE.ceiling),
    boxSolid(b, e.x0, COLUMNS[1][0], COLUMNS[1][1], e.z, -Infinity, ARCADE.ceiling),
    // Overhead: the arcade's roof and the pavilions'
    boxSolid(b, SOUTH.x1, NORTH.x0, back, m.z0, ARCADE.ceiling, ARCADE.top),
    ...[NORTH, SOUTH].map(({ x0, x1 }) => boxSolid(b, x0, x1, PAVILION_WEST, m.z0, CEILING, PEAK)),
  ];
}

function passages(b) {
  const middle = (ARCADE.z + THICK + MAIN.z0) / 2, e = ENTRANCE;
  return [
    ...ARCH_WALLS.flatMap((w, i) => openingPassages(b, w.from, w.to, w.openings, THICK, { name: w.name, reach: w.reach ?? 1.2, inner: 1.2 })
      .filter((p) => i === 0 || p.kind === 'open')), // the pavilions' corner piers have another wall right behind them
    passage(b, 'Popovich arcade walk, end to end through both pavilions', [-31.8, middle], [-105.4, middle]),
    passage(b, 'Popovich entrance recess', [e.x, middle], [e.x, e.z - 0.4]),
    passage(b, 'Popovich entrance doors', [e.x, middle], [e.x, e.z + 1.2], 0, 'blocked'),
    passage(b, 'Popovich south pavilion to the door in the notch', [-102.6, middle], [-102.6, 286.0]),
    passage(b, 'Popovich door in the notch', [-102.6, middle], [-102.6, 287.7], 0, 'blocked'),
  ];
}

export function buildPopovich({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  arcade(b);
  westFront(b);
  northEnd(b);
  eastSide(b);
  southEnd(b);
  roofs(b);
  tower(b);

  const scene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const walkRing = scene(rectangle(SOUTH.x1, NORTH.x0, ARCADE.z, MAIN.z0));
  const pavilionRings = [NORTH, SOUTH].map(({ x0, x1 }) => scene(rectangle(x0, x1, PAVILION_WEST, MAIN.z0)));
  return {
    height: TOWER.top,
    collision: collision(b),
    ceilings: [
      { ring: walkRing, height: ARCADE.ceiling },
      { ring: scene(rectangle(ENTRANCE.x0, ENTRANCE.x1, MAIN.z0, ENTRANCE.z)), height: ARCADE.ceiling },
      ...pavilionRings.map((ring) => ({ ring, height: CEILING })),
    ],
    // The covered places count as roofs too, so no surveyed tree is planted inside them
    roofs: [{ height: ARCADE.ceiling, ring: walkRing }, ...pavilionRings.map((ring) => ({ height: CEILING, ring })), { height: MAIN.eave, ring: scene(OUTLINE) }],
    passages: passages(b),
    minimap: [scene(OUTLINE), walkRing, ...pavilionRings],
  };
}
