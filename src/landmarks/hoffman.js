// H. Leslie Hoffman Hall of Business Administration (USC code HOH): an
// eight-storey concrete slab between blank towers. Its long sides have ribbon
// glass set back behind balconies with pierced rails; a deep gap on each side
// parts the south block from the stair towers. Built from USC's footprint and
// entrance points, LiDAR roof heights (main roof 29.8, south block 34.7, stair
// towers 35.3) and street-level photographs, listed in LANDMARKS.md. Heights
// on the walls are read off the photographs, not measured.
// Inferred or estimated:
//   * the north tower's height (34.7; the survey misses it, photographs read
//     about 34.4) and its south edge (within about half a meter);
//   * the glass standing 1.3 m back, and the sizes of the rails' posts and bars;
//   * 14 slits a side: seven are seen, the rest continue their spacing;
//   * the east side below its top two floors, hidden by trees: a copy of the west.
// Guesses:
//   * the north recess's height (3.2) and the two lowest windows above it;
//   * the neck's windows below the top floor;
//   * the size of every door, and the doors' middle bars;
//   * how deep the ribbon glass sits in its own wall (0.1), and the gravel roofs.
// Simplified: the base's rough, ribbed concrete is flat color; four small fins
// on the south face, of unknown height, are left out; USC notes stairs at some
// entrances, but none are measured, so everything stands at y = 0.
// The interior is closed: every door is shut.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { boxSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

// Campus-grid meters: x toward campus north, z toward campus east.
const WEST = 101.95, EAST = 119.6; // the long outer faces
const SOUTH_BLOCK = { x0: -192.65, x1: -184.43, top: 34.7 };
const STAIRS = { x0: -181.39, x1: -177.0, top: 35.3 }; // two towers, either side of the core
const CORE = { z0: 109.0, z1: 112.55 }; // the core between them, and the neck to the south block
const MAIN = { x0: -177.0, x1: -154.6, roof: 29.8 };
const NORTH = { x0: -154.6, x1: -150.22, top: 34.7 }; // two halves, either side of the notch
const NOTCH = { z0: 109.86, z1: 111.69, wall: -151.15, top: 32.2 }; // wall: its window wall, set back
const RECESS = { back: -154.4, soffit: 3.2 }; // at the ground the notch runs further in

const FOOT = -0.02; // wall() leaves a 2 cm strip under a door; starting this low hides it

// The long sides of the main body
const BASE_TOP = 5.5; // top of the solid base, a level ledge
const SET_BACK = 1.3; // from the outer face to the glass wall
const FLOORS = [0, 1, 2, 3, 4, 5].map((k) => 9.15 + 3.52 * k); // the tops of the six balcony rails
const FASCIA = { y0: 29.17, y1: 30.3 };
const SLAB = { y0: -1.1, y1: -0.8 }; // the balcony floor, from the rail's top
const RAIL = { bar: -0.2, depth: 0.25 }; // underside of the top bar; depth of bar and posts
const POST = { n: 16, first: -176.3, pitch: 1.4, w: 0.45 };

// Openings. The larger windows have the lighter glass, or their dark bars would not show.
const DARK = { reveal: 'darkFrame', barLayer: 'darkFrame', barWidth: 0.03 };
const SLIT = { ...DARK, y: 3.27, w: 0.36, h: 1.2, depth: 0.2, fill: 'glass' };
const SLITS = Array.from({ length: 14 }, (_, i) => ({ ...SLIT, at: 2.1 + 1.4 * i }));
const RIBBON = { ...DARK, at: 11.2, w: 22.0, depth: 0.1, fill: 'glassLight', bars: { across: 13, up: 1 } };
const RIBBONS = [{ ...RIBBON, y: 5.55, h: 2.2 }, ...FLOORS.map((r) => ({ ...RIBBON, y: r - 0.75, h: 2.85 }))];
const NOTCH_WINDOWS = FLOORS.map((r) => ({ ...DARK, at: 0.915, y: r - 0.05, w: 1.6, h: 2.1, depth: 0.12, fill: 'glassLight', bars: { across: 1, up: 2 } }));
const NECK_WINDOWS = FLOORS.map((r) => ({ ...DARK, at: 1.52, y: r - 0.75, w: 2.4, h: 2.1, depth: 0.15, fill: 'glassLight' }));
const DOOR = { ...DARK, y: 0, h: 2.4, depth: 0.15, fill: 'glass' };
const DOUBLE = { ...DOOR, bars: { across: 2, up: 1 } };
const RECESS_DOOR = { ...DOUBLE, at: 0.915, w: 1.5 };
const NECK_DOOR = { ...DOOR, at: 1.52, w: 1.5 };
const STAIR_DOOR = { ...DOOR, w: 1.0, h: 2.2 };
const SOUTH_DOOR = { ...DOUBLE, w: 1.8 };
const DOORS_Z = { westStair: 105.29, eastStair: 116.26, south: 110.78 }; // from USC's entrance points

// The parts of each tower: [z0, z1]
const WEST_STAIR = [WEST, CORE.z0], EAST_STAIR = [CORE.z1, EAST];
const WEST_HALF = [WEST, NOTCH.z0], EAST_HALF = [NOTCH.z1, EAST];

// Concrete walls named by the way they face. Each takes its place, its two
// ends (lower first), its bottom and top, and its openings.
function walls(b) {
  const draw = (from, to, y0, y1, openings = []) => wall(b, 'lawConcrete', from, to, y0, y1, openings);
  return {
    east: (z, x0, x1, ...rest) => draw([x0, z], [x1, z], ...rest),
    west: (z, x0, x1, ...rest) => draw([x1, z], [x0, z], ...rest),
    north: (x, z0, z1, ...rest) => draw([x, z1], [x, z0], ...rest),
    south: (x, z0, z1, ...rest) => draw([x, z0], [x, z1], ...rest),
  };
}

// One long side of the main body: the base with its slits, the glass wall
// behind the balconies, and the roof's edge. Balcony ends butt against the
// towers and backs against the glass wall, so those faces are left out.
function longSide(b, w, facing) {
  const west = facing === 'west';
  const outer = west ? WEST : EAST, inward = west ? 1 : -1;
  const strip = (depth) => [Math.min(outer, outer + inward * depth), Math.max(outer, outer + inward * depth)];
  const { x0, x1 } = MAIN, full = strip(SET_BACK), rail = strip(RAIL.depth);
  const ends = 'left right', against = west ? ' front' : ' back';

  w[facing](outer, x0, x1, FOOT, BASE_TOP, SLITS);
  b.flat('lawConcrete', rectangle(x0, x1, ...full), BASE_TOP);
  // Starts a little below the ledge: wall() draws no sill for an opening within 5 cm of its foot
  w[facing](outer + inward * SET_BACK, x0, x1, BASE_TOP - 0.1, FASCIA.y0, RIBBONS);
  for (const r of FLOORS) {
    b.box('castStone', x0, x1, r + SLAB.y0, r + SLAB.y1, ...full, { skip: ends + against, bottom: true });
    b.box('castStone', x0, x1, r + RAIL.bar, r, ...rail, { skip: ends, bottom: true });
    for (let i = 0; i < POST.n; i++) {
      const x = POST.first + POST.pitch * i;
      b.box('castStone', x - POST.w / 2, x + POST.w / 2, r + SLAB.y1, r + RAIL.bar, ...rail, { skip: 'top' });
    }
  }
  b.box('castStone', x0, x1, FASCIA.y0, FASCIA.y1, ...full, { skip: ends, bottom: true }); // its back shows above the roof
}

// A tower's wall against the main body: it shows above the roof, and beside
// the balconies from the ledge up. side: 'north' or 'south'
function besideMain(w, side, x, [z0, z1], top) {
  const inWest = WEST + SET_BACK, inEast = EAST - SET_BACK;
  if (z0 === WEST) w[side](x, WEST, inWest, BASE_TOP, top);
  if (z1 === EAST) w[side](x, inEast, EAST, BASE_TOP, top);
  w[side](x, Math.max(z0, inWest), Math.min(z1, inEast), MAIN.roof, top);
}

function northTower(b, w) {
  const { x0, x1, top } = NORTH;
  w.west(WEST, x0, x1, FOOT, top);
  w.east(EAST, x0, x1, FOOT, top);
  for (const half of [WEST_HALF, EAST_HALF]) {
    w.north(x1, ...half, FOOT, top);
    besideMain(w, 'south', x0, half, top);
    b.flat('gravel', rectangle(x0, x1, ...half), top);
  }
  // The halves' inner sides, wherever the block between them leaves them open:
  // in the recess, in front of the window wall, and above the block's roof
  for (const [side, z] of [['east', NOTCH.z0], ['west', NOTCH.z1]]) {
    w[side](z, RECESS.back, x1, FOOT, RECESS.soffit);
    w[side](z, NOTCH.wall, x1, RECESS.soffit, NOTCH.top);
    w[side](z, x0, x1, NOTCH.top, top);
  }
  // The block between them, over the recess
  const across = [NOTCH.z0, NOTCH.z1];
  w.north(NOTCH.wall, ...across, RECESS.soffit, NOTCH.top, NOTCH_WINDOWS);
  w.south(x0, ...across, MAIN.roof, NOTCH.top);
  b.flat('gravel', rectangle(x0, NOTCH.wall, ...across), NOTCH.top);
  b.flat('lawConcrete', rectangle(RECESS.back, NOTCH.wall, ...across), RECESS.soffit, -1);
  w.north(RECESS.back, ...across, FOOT, RECESS.soffit, [RECESS_DOOR]);
}

function stairTowers(b, w) {
  const { x0, x1, top } = STAIRS;
  w.west(WEST, x0, x1, FOOT, top);
  w.east(EAST, x0, x1, FOOT, top);
  w.east(CORE.z0, x0, x1, MAIN.roof, top); // the inner sides, above the core's roof
  w.west(CORE.z1, x0, x1, MAIN.roof, top);
  for (const [tower, doorZ] of [[WEST_STAIR, DOORS_Z.westStair], [EAST_STAIR, DOORS_Z.eastStair]]) {
    w.south(x0, ...tower, FOOT, top, [{ ...STAIR_DOOR, at: doorZ - tower[0] }]);
    besideMain(w, 'north', x1, tower, top);
    b.flat('gravel', rectangle(x0, x1, ...tower), top);
  }
}

// The south block, and the neck that joins it to the core between the two gaps
function southBlock(b, w) {
  const { x0, x1, top } = SOUTH_BLOCK;
  w.west(WEST, x0, x1, FOOT, top);
  w.east(EAST, x0, x1, FOOT, top);
  w.south(x0, WEST, EAST, FOOT, top, [{ ...SOUTH_DOOR, at: DOORS_Z.south - WEST }]);
  w.north(x1, WEST, CORE.z0, FOOT, top);
  w.north(x1, CORE.z1, EAST, FOOT, top);
  w.north(x1, CORE.z0, CORE.z1, MAIN.roof, top); // above the neck
  b.flat('gravel', rectangle(x0, x1, WEST, EAST), top);
  w.west(CORE.z0, x1, STAIRS.x0, FOOT, MAIN.roof, [...NECK_WINDOWS, NECK_DOOR]);
  w.east(CORE.z1, x1, STAIRS.x0, FOOT, MAIN.roof, [...NECK_WINDOWS, NECK_DOOR]);
}

// USC's outline on the grid, without the four fins
const OUTLINE = [
  [-150.22, 101.95], [-150.22, 109.86], [-154.4, 109.86], [-154.4, 111.69], [-150.22, 111.69], [-150.22, 119.6],
  [-181.39, 119.6], [-181.39, 112.55], [-184.43, 112.55], [-184.43, 119.6], [-192.65, 119.6], [-192.65, 101.95],
  [-184.43, 101.95], [-184.43, 109.0], [-181.39, 109.0], [-181.39, 101.95],
];

// The two gaps and the north recess can be walked into, as dead ends
const passages = (b) => [
  passage(b, 'Hoffman Hall west gap', [-182.91, 100.75], [-182.91, 107.8]),
  passage(b, 'Hoffman Hall east gap', [-182.91, 120.8], [-182.91, 113.75]),
  passage(b, 'Hoffman Hall north recess', [-149.02, 110.775], [-153.4, 110.775]),
  passage(b, 'Hoffman Hall north doors', [-153.4, 110.775], [-155.6, 110.775], 0, 'blocked'),
  passage(b, 'Hoffman Hall south doors', [-193.85, 110.775], [-191.45, 110.775], 0, 'blocked'),
];

export function buildHoffman({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const w = walls(b);
  longSide(b, w, 'west');
  longSide(b, w, 'east');
  b.flat('gravel', rectangle(MAIN.x0, MAIN.x1, WEST + SET_BACK, EAST - SET_BACK), MAIN.roof);
  b.flat('gravel', rectangle(SOUTH_BLOCK.x1, MAIN.x0, CORE.z0, CORE.z1), MAIN.roof); // core and neck
  northTower(b, w);
  stairTowers(b, w);
  southBlock(b, w);

  // Each block as [x0, x1, z0, z1], at the outer face of its walls. The
  // balconies count as solid: nobody can reach them.
  const main = [MAIN.x0, RECESS.back, WEST, EAST];
  const coreAndNeck = [SOUTH_BLOCK.x1, STAIRS.x1, CORE.z0, CORE.z1];
  const northHalves = [WEST_HALF, EAST_HALF].map((half) => [NORTH.x0, NORTH.x1, ...half]);
  const stairs = [WEST_STAIR, EAST_STAIR].map((tower) => [STAIRS.x0, STAIRS.x1, ...tower]);
  const south = [SOUTH_BLOCK.x0, SOUTH_BLOCK.x1, WEST, EAST];

  const scene = (ring) => ring.map(([x, z]) => b.toScene(x, z));
  const roof = (block, height) => ({ height, ring: scene(rectangle(...block)) });
  const underSoffit = [RECESS.back, NOTCH.wall, NOTCH.z0, NOTCH.z1];
  return {
    height: STAIRS.top,
    collision: [
      boxSolid(b, ...main, -Infinity, FASCIA.y1),
      ...northHalves.map((half) => boxSolid(b, ...half, -Infinity, NORTH.top)),
      boxSolid(b, NORTH.x0, NOTCH.wall, NOTCH.z0, NOTCH.z1, RECESS.soffit, NOTCH.top),
      ...stairs.map((tower) => boxSolid(b, ...tower, -Infinity, STAIRS.top)),
      boxSolid(b, ...coreAndNeck, -Infinity, MAIN.roof),
      boxSolid(b, ...south, -Infinity, SOUTH_BLOCK.top),
    ],
    ceilings: [roof(underSoffit, RECESS.soffit)],
    roofs: [
      roof(underSoffit, RECESS.soffit), // so that a tree recorded inside the recess is left out
      roof(main, MAIN.roof),
      roof(coreAndNeck, MAIN.roof),
      ...northHalves.map((half) => roof(half, NORTH.top)),
      ...stairs.map((tower) => roof(tower, STAIRS.top)),
      roof(south, SOUTH_BLOCK.top),
    ],
    passages: passages(b),
    minimap: [scene(OUTLINE)],
  };
}
