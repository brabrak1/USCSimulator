// Parkside International Residential College (USC code IRC): four-storey brick
// wings in the shape of a stretched S under tiled hip roofs, flat-topped bays
// (some solid, some carried over open arcades), a taller cross block with the
// arched main entrance, a round glass cafe and low halls to the south and
// east. What the numbers rest on:
//   * measured: the plan (USC's footprint, which gives every pier and column;
//     walls moved 10 cm at most, so that roofs of one pitch meet, and the
//     porch's north pier made 20 cm wider, flush with the block above), the
//     wings' eaves and ridges and the low halls' tops (LiDAR);
//   * from the 2024 aerial photograph, about 0.5 m: the chimneys, the
//     equipment well, the two south bays over the link, the entrance block's
//     tiled roof, and the unbroken north wing roof;
//   * from street photographs, about 0.4 to 1 m: the bays' tops (15.5), the
//     cafe's (4.2), the entrance arch's crown (5.5), every window and band.
// Guesses:
//   * the soffits (3.6), the walk roofs (4.2), the porch ceiling (5.8);
//   * the entrance block's eave (17.3): LiDAR gives 18.5 for it as a whole,
//     taken as the middle of the tiled slopes. It is full height over the
//     porch, because the aerial photograph shows its roof reaching over it;
//   * that the reddish ground round the entrance block's west end is brick
//     paving, not a low tiled roof. No photograph from the ground shows it;
//   * the upper floors over the walk through the north wing, and that the walk
//     is open; the west end porch's height, and that it is closed;
//   * the chimneys' size and height, the well's curb and depth;
//   * the round hall's window spacing, the door sizes, and all of the west
//     side, which repeats the windows of the sides that are known.
// Left out: the lettering over the entrance, the steps at the northeast door
// (everything is at y = 0), and a round striped shaft that may stand near the
// east hall. The interior is closed: every door is shut.
import { facadeRowFor } from '../facades.js';
import { Builder, circle, rectangle } from './kit.js';
import { wall, stripes } from './kit-walls.js';
import { boxSolid, ringSolid, wallSolids, passage } from './kit-solids.js';

// Local x runs along the south wing, to the east-southeast; z to the south-southwest
const PLACE = { x: -500, z: 150, angle: -0.488 };

// ---------- heights ----------
const SOFFIT = 3.6, GROUND = 4.2; // underside of the arcades; top of the ground storey and of the walk roofs
const SECOND = 7.4; // the floor above the entrance porch
const EAVE = 14.5, RIDGE = 18.2, FLAT = 15.5; // of the wings and the bays
const OVERHANG = 0.5, FASCIA = 0.25; // the edge board is part of the rise from eave to ridge
const EDGE = EAVE + FASCIA; // where the wings' tiles start
const BLOCK_EAVE = 17.3;
const SUNK = 0.1; // walls start this far down: wall() leaves a sliver under a door

// ---------- plan ----------
const block = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
const blocks = (list) => list.map((r) => block(...r));

// The wings, all 13.15 m wide so that their roofs meet along clean lines
const NORTH = block(-61.4, -13.2, -42.34, -29.19);
const EAST = block(-26.35, -13.2, NORTH.z1, 8.41);
const WEST = block(-21.47, -8.32, 14.27, 50.59);
const SOUTH = block(WEST.x1, 42.89, 37.44, WEST.z1);
const WINGS = [NORTH, EAST, WEST, SOUTH];

// The entrance block between them; the porch is the open ground floor of its east end
const PORCH = { x0: -7.3, x1: -2.93, z0: EAST.z1, z1: WEST.z0, inner: -4.26, ceiling: 5.8, beam: 0.5 };
const ENTRANCE = block(-31.73, PORCH.x1, PORCH.z0, PORCH.z1);
const ENTRANCE_GROUND = block(ENTRANCE.x0, PORCH.x0, PORCH.z0, PORCH.z1);

// The walk through the north wing: its wider north end, and the walk itself
const MOUTH = { x0: -45.74, x1: -41.33, z1: -39.38 }, WALK_X = -43.2;
const NORTH_GROUND = blocks([
  [NORTH.x0, MOUTH.x0, NORTH.z0, NORTH.z1], [MOUTH.x0, WALK_X, MOUTH.z1, NORTH.z1], [MOUTH.x1, NORTH.x1, NORTH.z0, NORTH.z1],
]);
const UNDER_NORTH = blocks([[MOUTH.x0, MOUTH.x1, NORTH.z0, MOUTH.z1], [WALK_X, MOUTH.x1, MOUTH.z1, NORTH.z1]]);

// Bays. out: which way each stands out from the wing behind it
const bays = (out, list) => blocks(list).map((r) => ({ ...r, out }));
const SOLID_BAYS = [
  ...bays([0, -1], [[-56.09, MOUTH.x0, -45.05, NORTH.z0], [MOUTH.x1, -30.86, -45.05, NORTH.z0], [-26.53, -16.19, -45.05, NORTH.z0]]),
  ...bays([0, 1], [[-56.05, -45.7, NORTH.z1, -26.52]]),
  ...bays([-1, 0], [[-24.17, WEST.x0, 17.82, 28.14], [-24.17, WEST.x0, 32.5, 42.84]]),
  ...bays([0, 1], [[-18.43, -8.1, SOUTH.z1, 53.28], [25.63, 35.95, SOUTH.z1, 53.18]]),
  ...bays([0, -1], [[11.01, 21.35, 34.74, SOUTH.z0]]), // behind the cafe
];
const [ARCHED_BAY, SOUTH_BAY] = bays([0, -1], [[-3.69, 6.65, 34.74, SOUTH.z0], [25.7, 36.05, 34.74, SOUTH.z0]]);
const ARCADE_BAYS = [
  ...bays([1, 0], [
    [WEST.x1, -5.59, 17.82, 28.15],
    [EAST.x1, -10.45, -34.54, -24.22], [EAST.x1, -10.45, -19.97, -9.53], [EAST.x1, -10.45, -5.13, 5.21],
  ]),
  ...bays([-1, 0], [[-28.99, EAST.x0, -19.9, -9.57], [-28.99, EAST.x0, -5.21, 5.13]]),
  ...bays([0, 1], [[-41.23, -30.89, NORTH.z1, -26.52]]),
  ARCHED_BAY, SOUTH_BAY,
];
// Over the link's roof; the first stands 3 cm in from the link's west wall
const LINK_BAYS = bays([0, 1], [[-3.7, 6.62, SOUTH.z1, 53.18], [10.95, 21.3, SOUTH.z1, 53.18]]);
const BAYS = [...SOLID_BAYS, ...ARCADE_BAYS, ...LINK_BAYS];

// Covered walks with a low roof, except where a bay stands over them
const WALKS = blocks([
  [WEST.x1, -5.59, WEST.z0, 34.74],
  [SOUTH.x0, 11.01, 34.74, SOUTH.z0],
  [21.35, 40.42, 34.74, SOUTH.z0],
  [40.42, SOUTH.x1, 35.36, SOUTH.z0], // its last corner, behind the east hall
  [EAST.x1, -10.45, -34.54, EAST.z1],
  [-28.99, EAST.x0, EAST.z0, EAST.z1],
  [-43.7, -28.99, NORTH.z1, -26.52], // ends just past its last column
  [-30.86, -26.53, -45.05, NORTH.z0], // the recess in the north front
  [MOUTH.x0, MOUTH.x1, -45.05, NORTH.z0],
]);
const COVERED = [...WALKS, ...UNDER_NORTH];

const PIERS = blocks([
  [-6.19, -5.59, 17.82, 20.86], [-6.19, -5.59, 25.12, 28.15],
  [-3.69, -0.04, 34.74, 35.36], [3.0, 6.65, 34.74, 35.36], [25.7, 28.75, 34.74, 35.36], [33.01, 36.05, 34.74, 35.36],
  ...[[-34.54, -31.52], [-27.25, -24.22], [-19.97, -16.93], [-12.57, -9.53], [-5.13, -2.08], [2.17, 5.21]].map((z) => [-11.05, -10.45, ...z]),
  ...[[-19.9, -16.86], [-12.61, -9.57], [-5.21, -2.16], [2.09, 5.13]].map((z) => [-28.99, -28.38, ...z]),
  [-41.23, -38.19, -27.13, -26.52], [-33.93, -30.89, -27.13, -26.52],
  [-43.81, -43.21, -42.38, -40.9],
]);
const COLUMN = 0.18, CAPITAL = { half: 0.23, height: 0.18 };
const COLUMNS = [
  [-5.9, 22.99], [-5.92, 30.34], [-5.92, 32.67], [-5.92, 35.04],
  [8.83, 35.04], [23.5, 35.0], [30.88, 35.04], [38.23, 35.04],
  ...[-29.39, -22.1, -14.74, -7.37, 0.04].map((z) => [-10.75, z]),
  ...[-26.79, -24.42, -22.09, -14.74, -7.38, -0.04].map((z) => [-28.67, z]),
  [-36.06, -26.8], [-43.41, -26.79], [-28.74, -44.77], [-43.51, -44.74],
];

// ---------- the low parts ----------
// Every ring runs with the outside on the right, the way wall() wants its ends
const arc = (cx, cz, r, from, to, steps) => Array.from({ length: steps + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / steps;
  return [cx + r * Math.cos(a), cz + r * Math.sin(a)];
});
const CAFE = { x: 16.18, z: 34.54, r: 4.84, glass: 4.4, back: 34.74, beam: 3.1, top: GROUND };
const cafeRing = (r) => [[CAFE.x + r, CAFE.back], ...arc(CAFE.x, CAFE.z, r, 0, -Math.PI, 16), [CAFE.x - r, CAFE.back]];
const CAFE_COLUMNS = [[11.71, 32.68], [12.76, 31.11], [14.34, 30.07], [16.22, 29.7], [18.04, 30.06], [19.59, 31.11], [20.67, 32.69]].map(([x, z]) => {
  const k = COLUMN / Math.hypot(CAFE.x - x, CAFE.z - z); // the footprint gives their outer edge
  return [x + (CAFE.x - x) * k, z + (CAFE.z - z) * k];
});
const ROUND = { x: 8.78, z: 59.86, r: 13.69, north: 57.13, top: 5.6 };
const ROUND_ARC = arc(ROUND.x, ROUND.z, ROUND.r, Math.PI, 0, 16);
const ROUND_RING = [[ROUND.x - ROUND.r, ROUND.north], ...ROUND_ARC, [ROUND.x + ROUND.r, ROUND.north]];
const LINK = block(-3.73, 21.3, SOUTH.z1, ROUND.north), STRIP = block(LINK.x1, 25.63, SOUTH.z1, 53.18), LINK_TOP = 4.7;
const LINK_RING = [[LINK.x0, LINK.z0], [LINK.x0, LINK.z1], [LINK.x1, LINK.z1], [LINK.x1, STRIP.z1], [STRIP.x1, STRIP.z1], [STRIP.x1, STRIP.z0]];
const HALL_TOP = 4.8;
const HALL = blocks([[SOUTH.x1, 53.27, 28.37, 53.18], [35.95, SOUTH.x1, SOUTH.z1, 53.18], [40.42, SOUTH.x1, 28.37, 35.36]]);
const HALL_RING = [[35.95, 53.18], [53.27, 53.18], [53.27, 28.37], [40.42, 28.37], [40.42, 35.36], [SOUTH.x1, 35.36], [SOUTH.x1, SOUTH.z1], [35.95, SOUTH.z1]];
const WEST_END_RING = [[NORTH.x0, -41.76], [-62.54, -41.7], [-63.43, -39.41], [-63.79, -35.26], [NORTH.x0, -35.26]];
// Low roofs that end level with the wall behind them
const LEVEL = [block(CAFE.x - CAFE.r, CAFE.x + CAFE.r, 29.7, CAFE.back), block(-63.79, NORTH.x0, -41.76, -35.26)];

const ON_GROUND = [...NORTH_GROUND, EAST, WEST, SOUTH, ENTRANCE_GROUND, ...SOLID_BAYS];
const NEIGHBORS = [...ON_GROUND, ...COVERED, PORCH, LINK, STRIP, ...HALL, ...LEVEL];
const UPPER = [...WINGS, ...BAYS];

// ---------- stonework, roofs ----------
const LEDGE = { y: 4.0, out: 0.1 };
const CORNICE = { height: 0.5, out: 0.4 };
const COURSES = [7.95, 11.15], COURSE = 0.25; // just under the window sills of the bays
const PORCH_COURSES = [0.95, 1.9, 2.85, 3.8], PORCH_COURSE = 0.32;
const RUN_BACK = 1.3, NECK = 0.3; // a flat top runs back over the tiles behind it until they rise past it
const CHIMNEY = { half: 0.75, foot: 16, over: 1.3 }; // over: height above the ridge
const CHIMNEYS = [[-58, -36.2], [-44, -36.3], [-29.2, -36.3], [-19.3, -22.8], [-19.5, -8.2], [-15.2, 30], [-6, 43.5], [23.5, 43.5], [37.5, 43.8]];
const BLOCK_CHIMNEY = [-13.2, 11.2];
const WELL = { x0: 3.0, x1: 14.7, z0: 41.2, z1: 46.5, foot: 16.4, floor: 16.6, top: 18.5, curb: 0.3 };

const PITCH = (RIDGE - EDGE) / ((NORTH.z1 - NORTH.z0) / 2 + OVERHANG);
const BLOCK_RISE = PITCH * ((ENTRANCE.z1 - ENTRANCE.z0) / 2 + OVERHANG);
const BLOCK_RIDGE = BLOCK_EAVE + FASCIA + BLOCK_RISE; // 19.2

// ---------- openings ----------
const GLASS = { fill: 'glassLight', barLayer: 'darkFrame', reveal: 'limestone', barWidth: 0.03, depth: 0.2 };
const NORTHEAST_DOOR = { x: -14.75, z: NORTH.z0, opening: { ...GLASS, y: -SUNK, w: 1.8, h: 2.8 + SUNK, reveal: 'darkFrame', bars: { across: 2, up: 2 } } };
const ARCHED_WINDOW = { ...GLASS, x: 1.48, y: 4.3, w: 3.8, h: 2.55, arch: 'round', bars: { across: 4, up: 2 } };
const HALL_WINDOW = { ...GLASS, y: 1.0, w: 1.6, h: 2.8, arch: 'round', bars: { across: 2, up: 2 } };
const ARCH = { z: 11.435, w: 3.05, h: 5.5 }; // the entrance arch, and the doors' and window's middle behind it
const ENTRANCE_ARCH = { at: PORCH.z1 - ARCH.z, y: 0, w: ARCH.w, h: ARCH.h, arch: 'round', fill: null };

// ---------- walls painted by the facade shader ----------
const BRICK = '#AC5A43', STONE = '#E0D2B6';
const STRIPED = { material: 'striped', wall: BRICK, trim: STONE, stripes: [0.95, 0.32], style: 'none', floor: 3.6, bay: 3.2, win: [1.4, 1.6], sill: 1.0, panes: [1, 2], base: 0.7, cornice: 0, lintel: 0 };
const SASHES = { preset: 'revival', wall: BRICK, trim: STONE, style: 'sash', floor: 3.2, bay: 3.2, win: [1.4, 1.7], sill: 0.85, panes: [1, 2], base: 0, band: 0, cornice: 0.5, groundHeight: 0 };
const facadeRows = () => ({
  striped: facadeRowFor('usc/IRC striped', STRIPED), // under the arcades, and the piers
  ground: facadeRowFor('usc/IRC ground', { ...STRIPED, style: 'sash' }),
  upper: facadeRowFor('usc/IRC upper', SASHES),
  bay: facadeRowFor('usc/IRC bay', { ...SASHES, cornice: 0 }),
  plain: facadeRowFor('usc/IRC plain', { ...SASHES, style: 'none', cornice: 0 }),
  based: facadeRowFor('usc/IRC based', { ...SASHES, style: 'none', cornice: 0, base: 0.7 }), // plain brick on a stone base
});

// Unit direction of a wall, left to right as seen from outside; the outside is [-dz, dx]
function direction(from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return { length, dx: (to[0] - from[0]) / length, dz: (to[1] - from[1]) / length };
}

// A shader-painted wall that can also hold real openings. The shader measures
// from the middle of the wall, so the windows it paints sit evenly.
function clad(b, row, from, to, y0, y1, openings = []) {
  const { length } = direction(from, to);
  b.layers.facade.facade = [row, Math.max(0, y0), y1, length];
  wall(b, 'facade', from, to, y0, y1, openings, { uStart: -length / 2 });
  b.layers.facade.facade = null;
}

// The four sides of a block, cut wherever another block starts or stops
// covering them. Returns [{ from, to, by }]; by = the block just outside, or
// null where the side is free.
const PROBE = 0.05;
function stretches(rect, others) {
  const { x0, x1, z0, z1 } = rect;
  const corners = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
  return corners.flatMap((from, i) => {
    const { length, dx, dz } = direction(from, corners[(i + 1) % 4]);
    const px = from[0] - dz * PROBE, pz = from[1] + dx * PROBE; // just outside
    const spans = [];
    for (const o of others) {
      if (o === rect || (dx ? pz <= o.z0 || pz >= o.z1 : px <= o.x0 || px >= o.x1)) continue;
      const ends = dx ? [(o.x0 - from[0]) * dx, (o.x1 - from[0]) * dx] : [(o.z0 - from[1]) * dz, (o.z1 - from[1]) * dz];
      spans.push({ by: o, s0: Math.min(...ends), s1: Math.max(...ends) });
    }
    const stops = [0, length, ...spans.flatMap((s) => [s.s0, s.s1])].filter((s) => s >= 0 && s <= length).sort((p, q) => p - q);
    const runs = [];
    for (let k = 1; k < stops.length; k++) {
      const s0 = stops[k - 1], s1 = stops[k], middle = (s0 + s1) / 2;
      if (s1 - s0 < 0.01) continue;
      const by = spans.find((s) => s.s0 < middle && middle < s.s1)?.by ?? null;
      const last = runs.at(-1);
      if (last && last.by === by) last.s1 = s1;
      else runs.push({ by, s0, s1 });
    }
    const at = (s) => [from[0] + dx * s, from[1] + dz * s];
    return runs.map((r) => ({ by: r.by, from: at(r.s0), to: at(r.s1) }));
  });
}

// The plain stone over the stripes (and over the arcades), and the ledge that
// ends the ground storey. The ledge runs on past both ends, round the corners,
// and stands 1 cm proud of the walk roofs it runs onto.
function stoneCourse(b, from, to) {
  wall(b, 'limestone', from, to, SOFFIT, GROUND);
  const { dx, dz } = direction(from, to), e = LEDGE.out;
  const p = [from[0] - dx * e, from[1] - dz * e], q = [to[0] + (dx - dz) * e, to[1] + (dz + dx) * e];
  b.box('limestone', Math.min(p[0], q[0]), Math.max(p[0], q[0]), LEDGE.y, GROUND + 0.01, Math.min(p[1], q[1]), Math.max(p[1], q[1]), { bottom: true });
}

// ---------- ground storey and arcades ----------
function groundStorey(b, rows) {
  const door = NORTHEAST_DOOR;
  for (const rect of ON_GROUND) {
    for (const { from, to, by } of stretches(rect, NEIGHBORS)) {
      if (COVERED.includes(by)) clad(b, rows.striped, from, to, -SUNK, SOFFIT);
      else if (LEVEL.includes(by)) { // seen past both ends of the cafe's glass
        clad(b, rows.striped, from, to, -SUNK, SOFFIT);
        stoneCourse(b, from, to);
      }
      else if (!by) {
        const holds = from[1] === door.z && to[1] === door.z && from[0] > door.x && to[0] < door.x;
        clad(b, holds ? rows.striped : rows.ground, from, to, -SUNK, SOFFIT, holds ? [{ ...door.opening, at: from[0] - door.x }] : []);
        stoneCourse(b, from, to);
      }
    }
  }
}

function arcades(b, rows) {
  for (const pier of PIERS) for (const { from, to } of stretches(pier, [])) clad(b, rows.striped, from, to, -SUNK, SOFFIT);
  for (const [x, z] of COLUMNS) {
    const { half, height } = CAPITAL;
    b.cylinder('limestone', x, z, COLUMN, -SUNK, SOFFIT - height, { sides: 12, cap: false });
    b.box('limestone', x - half, x + half, SOFFIT - height, SOFFIT, z - half, z + half, { skip: 'top', bottom: true });
  }
  for (const { x0, x1, z0, z1 } of COVERED) b.flat('limestone', rectangle(x0, x1, z0, z1), SOFFIT, -1);
  for (const walk of WALKS) {
    b.flat('gravel', rectangle(walk.x0, walk.x1, walk.z0, walk.z1), GROUND);
    for (const { from, to, by } of stretches(walk, NEIGHBORS)) if (!by) stoneCourse(b, from, to); // the beam along its open sides
  }
}

// ---------- upper floors ----------
function upperFloors(b, rows) {
  for (const rect of UPPER) {
    const bay = BAYS.includes(rect);
    for (const { from, to, by } of stretches(rect, [...UPPER, ENTRANCE])) {
      if (by) continue;
      if (rect === ARCHED_BAY && from[1] === rect.z0 && to[1] === rect.z0) {
        clad(b, rows.plain, from, to, GROUND, SECOND, [{ ...ARCHED_WINDOW, at: from[0] - ARCHED_WINDOW.x }]);
        clad(b, rows.bay, from, to, SECOND, FLAT);
      } else clad(b, bay ? rows.bay : rows.upper, from, to, GROUND, bay ? FLAT : EAVE);
      if (bay) stripes(b, 'limestone', from, to, COURSES, COURSE);
    }
  }
}

// The flat top of a bay: a slab with cream edges and gravel on top, running
// back into the hip roof behind it, and a strip closing the chink under it
function flatTops(b) {
  const c = CORNICE.out;
  for (const { x0, x1, z0, z1, out: [ox, oz] } of BAYS) {
    b.box('limestone', x0 - (ox > 0 ? RUN_BACK : c), x1 + (ox < 0 ? RUN_BACK : c), FLAT - CORNICE.height, FLAT, z0 - (oz > 0 ? RUN_BACK : c), z1 + (oz < 0 ? RUN_BACK : c), { bottom: true, topLayer: 'gravel' });
    const nx = ox > 0 ? [x0 - NECK, x0] : ox < 0 ? [x1, x1 + NECK] : [x0, x1];
    const nz = oz > 0 ? [z0 - NECK, z0] : oz < 0 ? [z1, z1 + NECK] : [z0, z1];
    b.box('limestone', ...nx, EAVE + 0.1, FLAT - CORNICE.height, ...nz, { skip: 'top' });
  }
}

// ---------- the entrance block ----------
function entranceBlock(b, rows) {
  const { x0, x1, z0, z1 } = ENTRANCE, top = BLOCK_EAVE;
  // North side, from its east end; then the west end, and the south side from there
  clad(b, rows.upper, [x1, z0], [EAST.x1, z0], SECOND, top);
  clad(b, rows.bay, [PORCH.x0, z0], [EAST.x1, z0], GROUND, SECOND);
  clad(b, rows.plain, [EAST.x1, z0], [EAST.x0, z0], EAVE, top); // over the east wing's roof
  for (const [from, to] of [[[EAST.x0, z0], [x0, z0]], [[x0, z0], [x0, z1]], [[x0, z1], [WEST.x0, z1]]]) {
    clad(b, rows.bay, from, to, GROUND, SECOND);
    clad(b, rows.upper, from, to, SECOND, top);
  }
  clad(b, rows.plain, [WEST.x0, z1], [WEST.x1, z1], EAVE, top); // over the west wing's
  clad(b, rows.plain, [WEST.x1, z1], [PORCH.x0, z1], GROUND, SECOND);
  clad(b, rows.upper, [WEST.x1, z1], [x1, z1], SECOND, top);
  clad(b, rows.upper, [x1, z1], [x1, z0], SECOND, top);
  b.hipRoof(x0, x1, z0, z1, top, BLOCK_RISE, { overhang: OVERHANG, ridge: 'x', soffit: 'limestone', fascia: FASCIA });
}

function porch(b, rows) {
  const { x0, x1, z0, z1, inner, ceiling, beam } = PORCH, thick = x1 - inner;
  const open = { ...ENTRANCE_ARCH, y: -SUNK, h: ARCH.h + SUNK, reveal: 'facade' };
  // The front with its arch, outside and inside. The inner face's opening covers the last centimeter
  clad(b, rows.based, [x1, z1], [x1, z0], -SUNK, SECOND, [{ ...open, depth: thick - 0.01 }]);
  stripes(b, 'limestone', [x1, z1], [x1, z0], PORCH_COURSES, PORCH_COURSE, [open]);
  clad(b, rows.based, [inner, z0], [inner, z1], -SUNK, ceiling, [{ ...open, at: ARCH.z - z0, depth: 0.01 }]);
  stripes(b, 'limestone', [inner, z0], [inner, z1], PORCH_COURSES, PORCH_COURSE, [{ ...open, at: ARCH.z - z0 }]);
  b.box('limestone', x1, x1 + 0.06, 6.1, 6.9, z0, z1, { skip: 'left', bottom: true }); // the band for the lettering
  // Its two sides: a pier, then an opening under a stone beam
  for (const [z, pier, over] of [[z0, [[x1, z0], [inner, z0]], [[inner, z0], [x0, z0]]], [z1, [[inner, z1], [x1, z1]], [[x0, z1], [inner, z1]]]]) {
    clad(b, rows.based, ...pier, -SUNK, SECOND);
    stripes(b, 'limestone', ...pier, PORCH_COURSES, PORCH_COURSE);
    stoneCourse(b, ...over);
    clad(b, rows.plain, ...over, GROUND, SECOND);
    const back = z === z0 ? z0 + beam : z1 - beam;
    clad(b, rows.plain, ...(z === z0 ? [[x0, back], [inner, back]] : [[inner, back], [x0, back]]), SOFFIT, ceiling);
    b.flat('limestone', rectangle(x0, inner, Math.min(z, back), Math.max(z, back)), SOFFIT, -1);
  }
  b.flat('limestone', rectangle(x0, inner, z0 + beam, z1 - beam), ceiling, -1);
  // The back wall: shut glass doors, a stone rail over them, and an arched window
  const at = z1 - ARCH.z;
  const openings = [
    { ...GLASS, at, y: -SUNK, w: 2.4, h: 3.0 + SUNK, reveal: 'darkFrame', bars: { across: 2, up: 1 }, barWidth: 0.05 },
    { ...GLASS, at, y: 4.65, w: 2.6, h: 1.1, arch: 'segment', bars: { across: 3, up: 1 } },
  ];
  clad(b, rows.based, [x0, z1], [x0, z0], -SUNK, ceiling, openings);
  stripes(b, 'limestone', [x0, z1], [x0, z0], PORCH_COURSES.slice(0, 3), PORCH_COURSE, openings);
  b.box('limestone', x0, x0 + 0.1, SOFFIT, 4.6, z0 + beam, z1 - beam, { skip: 'left', bottom: true });
}

// ---------- tiled roofs ----------
// A sloping face, its tiles laid along x or z. points: [[x, y, z], ...]; n: the way it looks
function tiles(b, points, n) {
  const up = Math.hypot(1, 1 / PITCH);
  const [p, q, r, s] = points.map(([x, y, z]) => [x, y, z, n[0] ? z : x, y * up]);
  if (s) b.quad('roof', p, q, r, s, n);
  else b.tri('roof', p, q, r, n);
}

// The eaves of two joined wings: a level underside and an upright edge board
function eaves(b, ring) {
  b.prism('limestone', ring, EAVE, EDGE, { cap: false });
  b.flat('limestone', ring, EAVE, -1);
}

function wingRoofs(b) {
  const o = OVERHANG, E = EDGE, R = RIDGE;
  const grown = ({ x0, x1, z0, z1 }) => ({ x0: x0 - o, x1: x1 + o, z0: z0 - o, z1: z1 + o, x: (x0 + x1) / 2, z: (z0 + z1) / 2 });
  const n = grown(NORTH), e = grown(EAST), w = grown(WEST), s = grown(SOUTH);
  const half = n.z - n.z0; // the same for all four: hips and valleys run at 45 degrees on the plan
  // Both roofs run on into the entrance block until its own tiles have risen past their ridges
  const into = (RIDGE - BLOCK_EAVE - FASCIA) / PITCH - o + 0.1;
  const eastEnd = ENTRANCE.z0 + into, westStart = ENTRANCE.z1 - into;

  // North and east wings: a hip at the outer corner, a valley at the inner one
  eaves(b, [[n.x0, n.z0], [n.x1, n.z0], [n.x1, ENTRANCE.z0], [e.x0, ENTRANCE.z0], [e.x0, n.z1], [n.x0, n.z1]]);
  tiles(b, [[n.x0, E, n.z0], [n.x1, E, n.z0], [e.x, R, n.z], [n.x0 + half, R, n.z]], [0, 1, -1]);
  tiles(b, [[n.x0, E, n.z0], [n.x0, E, n.z1], [n.x0 + half, R, n.z]], [-1, 1, 0]);
  tiles(b, [[n.x0, E, n.z1], [e.x0, E, n.z1], [e.x, R, n.z], [n.x0 + half, R, n.z]], [0, 1, 1]);
  tiles(b, [[n.x1, E, n.z0], [n.x1, E, eastEnd], [e.x, R, eastEnd], [e.x, R, n.z]], [1, 1, 0]);
  tiles(b, [[e.x0, E, n.z1], [e.x0, E, eastEnd], [e.x, R, eastEnd], [e.x, R, n.z]], [-1, 1, 0]);

  // West and south wings, the same way round
  eaves(b, [[w.x0, ENTRANCE.z1], [w.x1, ENTRANCE.z1], [w.x1, s.z0], [s.x1, s.z0], [s.x1, s.z1], [w.x0, s.z1]]);
  tiles(b, [[w.x0, E, westStart], [w.x0, E, s.z1], [w.x, R, s.z], [w.x, R, westStart]], [-1, 1, 0]);
  tiles(b, [[w.x1, E, westStart], [w.x1, E, s.z0], [w.x, R, s.z], [w.x, R, westStart]], [1, 1, 0]);
  tiles(b, [[s.x1, E, s.z0], [s.x1, E, s.z1], [s.x1 - half, R, s.z]], [1, 1, 0]);
  // The south wing's two long slopes, each cut round the equipment well
  for (const [eave, start, edge, face] of [[s.z0, w.x1, WELL.z0, -1], [s.z1, w.x0, WELL.z1, 1]]) {
    const y = E + PITCH * Math.abs(edge - eave), look = [0, 1, face];
    tiles(b, [[start, E, eave], [WELL.x0, E, eave], [WELL.x0, R, s.z], [w.x, R, s.z]], look);
    tiles(b, [[WELL.x0, E, eave], [WELL.x1, E, eave], [WELL.x1, y, edge], [WELL.x0, y, edge]], look);
    tiles(b, [[WELL.x1, E, eave], [s.x1, E, eave], [s.x1 - half, R, s.z], [WELL.x1, R, s.z]], look);
  }
  const well = rectangle(WELL.x0, WELL.x1, WELL.z0, WELL.z1);
  b.prism('limestone', well, WELL.foot, WELL.top, { cap: false });
  sunkenTop(b, well, WELL.top, WELL.floor, WELL.curb, 'darkStone');
}

function chimneys(b) {
  const { half, foot, over } = CHIMNEY;
  for (const [x, z, top] of [...CHIMNEYS.map((p) => [...p, RIDGE + over]), [...BLOCK_CHIMNEY, BLOCK_RIDGE + over]]) {
    b.box('brick', x - half, x + half, foot, top - 0.2, z - half, z + half, { skip: 'top' });
    b.box('limestone', x - half - 0.08, x + half + 0.08, top - 0.2, top, z - half - 0.08, z + half + 0.08, { bottom: true }); // pale from the air
  }
}

// ---------- the low parts ----------
// A flat roof lying `top - floor` below the top of its stone edge, which is
// `thick` wide. ring: closed, with the outside on the right.
function sunkenTop(b, ring, top, floor, thick = 0.25, layer = 'gravel') {
  const n = ring.length;
  const outs = ring.map((p, i) => { const { dx, dz } = direction(p, ring[(i + 1) % n]); return [-dz, dx]; });
  const inner = ring.map(([x, z], i) => { // mitered at the corners
    const p = outs[(i + n - 1) % n], q = outs[i], k = thick / (1 + p[0] * q[0] + p[1] * q[1]);
    return [x - (p[0] + q[0]) * k, z - (p[1] + q[1]) * k];
  });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = ring[i], q = ring[j], a = inner[i], c = inner[j];
    b.quad('limestone', [p[0], top, p[1]], [q[0], top, q[1]], [c[0], top, c[1]], [a[0], top, a[1]], [0, 1, 0]);
    b.quad('limestone', [a[0], floor, a[1]], [c[0], floor, c[1]], [c[0], top, c[1]], [a[0], top, a[1]], [-outs[i][0], 0, -outs[i][1]]);
  }
  b.flat(layer, inner, floor);
}

const CAP = 0.4, RIM = 0.3; // the halls' stone caps, and how far their roofs lie below the top
function lowWall(b, rows, from, to, top, openings = []) {
  clad(b, rows.based, from, to, -SUNK, top - CAP, openings);
  wall(b, 'limestone', from, to, top - CAP, top);
}

function lowHalls(b, rows) {
  // The round south hall, an arched window in every second side
  const r = ROUND, west = r.x - r.r, east = r.x + r.r;
  lowWall(b, rows, ROUND_RING[0], ROUND_ARC[0], r.top);
  ROUND_ARC.slice(1).forEach((to, i) => {
    const from = ROUND_ARC[i];
    lowWall(b, rows, from, to, r.top, i % 2 ? [{ ...HALL_WINDOW, at: direction(from, to).length / 2 }] : []);
  });
  lowWall(b, rows, ROUND_ARC.at(-1), [east, r.north], r.top);
  lowWall(b, rows, [east, r.north], [LINK.x1, r.north], r.top);
  lowWall(b, rows, [LINK.x0, r.north], [west, r.north], r.top);
  wall(b, 'limestone', [LINK.x1, r.north], [LINK.x0, r.north], LINK_TOP - RIM, r.top); // over the link's roof
  sunkenTop(b, ROUND_RING, r.top, r.top - RIM);
  // The slightly raised middle of its roof
  b.prism('limestone', [[r.x - 5.4, r.north + 0.5], ...arc(r.x, r.z, 5.4, Math.PI, 0, 14), [r.x + 5.4, r.north + 0.5]], r.top - RIM, r.top - 0.05, { capLayer: 'gravel' });

  // The link and the strip beside it
  lowWall(b, rows, LINK_RING[0], LINK_RING[1], LINK_TOP);
  lowWall(b, rows, LINK_RING[2], LINK_RING[3], LINK_TOP);
  lowWall(b, rows, LINK_RING[3], LINK_RING[4], LINK_TOP);
  sunkenTop(b, LINK_RING, LINK_TOP, LINK_TOP - RIM);

  // The east hall: every side but the two against the south wing
  for (let i = 0; i < 5; i++) lowWall(b, rows, HALL_RING[i], HALL_RING[i + 1], HALL_TOP);
  lowWall(b, rows, HALL_RING[5], [SOUTH.x1, SOUTH.z0], HALL_TOP);
  sunkenTop(b, HALL_RING, HALL_TOP, HALL_TOP - RIM);

  // The west end porch
  for (let i = 1; i < WEST_END_RING.length; i++) {
    clad(b, rows.striped, WEST_END_RING[i - 1], WEST_END_RING[i], -SUNK, SOFFIT);
    wall(b, 'limestone', WEST_END_RING[i - 1], WEST_END_RING[i], SOFFIT, GROUND);
  }
  sunkenTop(b, WEST_END_RING, GROUND, GROUND - RIM);
}

function cafe(b) {
  const { beam, top } = CAFE, glass = cafeRing(CAFE.glass), edge = cafeRing(CAFE.r);
  for (let i = 1; i < glass.length; i++) {
    const { length } = direction(glass[i - 1], glass[i]);
    const pane = { ...GLASS, at: length / 2, y: 0.15, w: length - 0.1, h: beam - 0.25, depth: 0.04, reveal: 'darkFrame', bars: { across: 1, up: 2 } };
    wall(b, 'darkFrame', glass[i - 1], glass[i], -SUNK, beam, length > 0.5 ? [pane] : []);
    wall(b, 'limestone', edge[i - 1], edge[i], beam, top);
  }
  for (const [x, z] of CAFE_COLUMNS) b.cylinder('limestone', x, z, COLUMN, -SUNK, beam, { sides: 12, cap: false });
  b.flat('limestone', edge, beam, -1);
  sunkenTop(b, edge, top, top - RIM);
}

// ---------- walking ----------
// Closed blocks at the outer face of the walls, each pier and column on its
// own. Whatever stands over an arcade blocks from its underside up.
function collision(b) {
  const box = ({ x0, x1, z0, z1 }, y0, y1) => boxSolid(b, x0, x1, z0, z1, y0, y1);
  const p = PORCH, up = -Infinity;
  return [
    ...[...NORTH_GROUND, EAST, WEST, SOUTH].map((r) => box(r, up, RIDGE)),
    ...SOLID_BAYS.map((r) => box(r, up, FLAT)),
    box(ENTRANCE_GROUND, up, BLOCK_RIDGE),
    ...PIERS.map((r) => box(r, up, SOFFIT)),
    ...COLUMNS.map(([x, z]) => ringSolid(b, circle(x, z, COLUMN, 12), up, SOFFIT)),
    ringSolid(b, cafeRing(CAFE.r), up, CAFE.top),
    ringSolid(b, ROUND_RING, up, ROUND.top),
    ...[LINK, STRIP].map((r) => box(r, up, LINK_TOP)),
    ...HALL.map((r) => box(r, up, HALL_TOP)),
    ringSolid(b, WEST_END_RING, up, GROUND),
    ...wallSolids(b, [p.x1, p.z1], [p.x1, p.z0], 0, p.ceiling, [ENTRANCE_ARCH], p.x1 - p.inner, { slices: 8 }),
    // Overhead
    ...UNDER_NORTH.map((r) => box(r, SOFFIT, RIDGE)),
    ...ARCADE_BAYS.map((r) => box(r, SOFFIT, FLAT)),
    ...LINK_BAYS.map((r) => box(r, LINK_TOP, FLAT)),
    ...WALKS.map((r) => box(r, SOFFIT, GROUND)),
    boxSolid(b, p.x0, p.inner, p.z0, p.z0 + p.beam, SOFFIT, p.ceiling),
    boxSolid(b, p.x0, p.inner, p.z1 - p.beam, p.z1, SOFFIT, p.ceiling),
    box(p, p.ceiling, BLOCK_RIDGE),
  ];
}

const passages = (b) => [
  passage(b, 'Parkside International entrance arch', [-1.4, ARCH.z], [-5.8, ARCH.z]),
  passage(b, 'Parkside International entrance porch, north side', [-5.78, 7], [-5.78, 9.8]),
  passage(b, 'Parkside International entrance porch, south side to the west wing walk', [-6.8, 13], [-6.8, 16]),
  passage(b, 'Parkside International entrance doors', [-5.8, ARCH.z], [-8.6, ARCH.z], 0, 'blocked'),
  passage(b, 'Parkside International west wing walk, north gap', [-4, 16], [-7.2, 16]),
  passage(b, 'Parkside International west wing walk, south end', [-7.2, 33], [-7.2, 36.2]),
  passage(b, 'Parkside International south wing arcade, west gap', [1.48, 33.5], [1.48, 36.3]),
  passage(b, 'Parkside International south wing arcade, east gap', [29.72, 33.5], [29.72, 36.3]),
  passage(b, 'Parkside International south wing arcade, east corner', [39.4, 36.4], [42.1, 36.4]),
  passage(b, 'Parkside International east wing, east arcade, south gap', [-9.2, 6.8], [-12.2, 6.8]),
  passage(b, 'Parkside International east wing, east arcade, north end', [-12.1, -36], [-12.1, -33]),
  passage(b, 'Parkside International east wing, west arcade, gap', [-30.2, -8.56], [-27.4, -8.56]),
  passage(b, 'Parkside International north wing arcade, gap', [-37.2, -25.3], [-37.2, -28.2]),
  passage(b, 'Parkside International north front recess', [-29.9, -46.2], [-29.9, -43.4]),
  passage(b, 'Parkside International walk through the north wing', [-42.26, -46.2], [-42.26, -25.3]),
];

export function buildParksideInternational({ layers, index }) {
  const b = new Builder(layers, PLACE, index);
  const rows = facadeRows();
  groundStorey(b, rows);
  arcades(b, rows);
  upperFloors(b, rows);
  flatTops(b);
  entranceBlock(b, rows);
  porch(b, rows);
  wingRoofs(b);
  chimneys(b);
  lowHalls(b, rows);
  cafe(b);

  const scene = (ring) => ring.map(([x, z]) => b.toScene(x, z));
  const ringOf = ({ x0, x1, z0, z1 }) => scene(rectangle(x0, x1, z0, z1));
  const low = [[cafeRing(CAFE.r), CAFE.top], [ROUND_RING, ROUND.top], [WEST_END_RING, GROUND]].map(([ring, height]) => ({ ring: scene(ring), height }));
  const standing = [...ON_GROUND, LINK, STRIP, ...HALL].map(ringOf).concat(low.map((l) => l.ring));
  const under = [ // the open covered places
    ...COVERED.map((r) => ({ ring: ringOf(r), height: SOFFIT })),
    { ring: ringOf({ ...PORCH, x1: PORCH.inner, z0: PORCH.z0 + PORCH.beam, z1: PORCH.z1 - PORCH.beam }), height: PORCH.ceiling },
  ];
  return {
    height: BLOCK_RIDGE,
    collision: collision(b),
    ceilings: under,
    roofs: [
      ...standing.map((ring) => ({ height: 0.1, ring })), // no tree stands inside
      ...WINGS.map((r) => ({ height: RIDGE, ring: ringOf(r) })),
      ...BAYS.map((r) => ({ height: FLAT, ring: ringOf(r) })),
      { height: BLOCK_RIDGE, ring: ringOf(ENTRANCE) },
      ...low,
      ...[LINK, STRIP].map((r) => ({ height: LINK_TOP, ring: ringOf(r) })),
      ...HALL.map((r) => ({ height: HALL_TOP, ring: ringOf(r) })),
      ...under, // so no tree is left under an arcade
      { height: PORCH.ceiling, ring: ringOf(PORCH) },
    ],
    passages: passages(b),
    minimap: [...standing, ...[...COVERED, PORCH].map(ringOf)],
  };
}
