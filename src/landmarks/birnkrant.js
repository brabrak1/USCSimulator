// Birnkrant Residence Hall (USC code BSR): a thin nine-level slab of dorm
// rooms. Built from the two photographs listed in LANDMARKS.md, USC's
// footprint, and LiDAR heights:
//   * the slab's roof is 23.6 m up (USC's 29.3 m is the top of the roof
//     penthouse, which the survey puts at 29.4 m);
//   * both long sides are grids of balconies, one row per floor. The front
//     (west, facing Leavey Library) has pale hoods over a glazed lobby; the
//     back (east) has darker balcony fronts above a low service block;
//   * each end has a narrower, slightly taller stair tower of blank pale
//     brick, banded at every floor, with a strip of glass on its sides.
import { Builder } from './kit.js';
import { wall, stripes } from './kit-walls.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { boxSolid } from './kit-solids.js';

const SLAB = { x0: 197.8, x1: 253.0, z0: 204.0, z1: 213.6 };
const ROOF = 23.6;
const TOWER = { z0: 205.4, z1: 212.2, top: 25.0, ends: [[192.8, 197.8], [253.0, 258.0]] };
const PENTHOUSE = { x0: 218.0, x1: 229.5, z0: 204.6, z1: 210.0, top: 29.3 };
const GROUND = 3.2, FLOOR = 2.55, LEVELS = 8;
const BAYS = 12, DEPTH = 0.9; // balconies are this deep, inside the footprint
const floorY = (i) => GROUND + i * FLOOR;

function longSide(b, front) {
  const length = SLAB.x1 - SLAB.x0, bay = length / BAYS;
  const edge = front ? SLAB.z0 : SLAB.z1; // the balcony fronts
  const back = front ? edge + DEPTH : edge - DEPTH; // the wall behind them
  const from = front ? [SLAB.x1, back] : [SLAB.x0, back], to = front ? [SLAB.x0, back] : [SLAB.x1, back];
  const zs = [Math.min(edge, back), Math.max(edge, back)];
  // Ground floor: a glazed lobby behind columns at the front, plain wall at the back
  wall(b, front ? 'glass' : 'travertine', from, to, 0, GROUND);
  if (front) {
    for (let i = 0; i <= BAYS; i += 2) b.box('white', SLAB.x0 + i * bay - 0.25, SLAB.x0 + i * bay + 0.25, 0, GROUND, edge, edge + 0.5);
    // The dark frame around the entrance
    const door = SLAB.x0 + bay * 5;
    b.box('black', door - 2.6, door - 2.3, 0, 3.3, edge - 2.4, edge);
    b.box('black', door + 2.3, door + 2.6, 0, 3.3, edge - 2.4, edge);
    b.box('black', door - 2.6, door + 2.6, 3.3, 3.6, edge - 2.4, edge, { bottom: true });
  }
  for (let level = 0; level < LEVELS; level++) {
    const y = floorY(level);
    wall(b, front ? 'travertine' : 'darkStone', from, to, y, y + 0.75); // below the windows
    wall(b, 'glass', from, to, y + 0.75, y + FLOOR);
    for (let i = 0; i < BAYS; i++) {
      const x0 = SLAB.x0 + i * bay + 0.12, x1 = SLAB.x0 + (i + 1) * bay - 0.12;
      b.box('white', x0, x1, y - 0.22, y, zs[0], zs[1], { bottom: true }); // balcony floor, the hood of the room below
      if (!front) b.box('granite', x0, x1, y, y + 0.8, edge - 0.08, edge); // solid balcony front
    }
  }
  // Thin walls between neighbouring balconies
  for (let i = 0; i <= BAYS; i++) b.box('white', SLAB.x0 + i * bay - 0.1, SLAB.x0 + i * bay + 0.1, GROUND, ROOF, zs[0], zs[1]);
}

export function buildBirnkrant({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  longSide(b, true);
  longSide(b, false);
  // The slab's ends and its roof, which hangs over the top balconies
  wall(b, 'travertine', [SLAB.x0, SLAB.z0 + DEPTH], [SLAB.x0, SLAB.z1 - DEPTH], 0, ROOF);
  wall(b, 'travertine', [SLAB.x1, SLAB.z1 - DEPTH], [SLAB.x1, SLAB.z0 + DEPTH], 0, ROOF);
  b.box('white', SLAB.x0, SLAB.x1, ROOF - 0.3, ROOF, SLAB.z0, SLAB.z1, { bottom: true, topLayer: 'gravel' });
  b.box('white', PENTHOUSE.x0, PENTHOUSE.x1, ROOF, PENTHOUSE.top, PENTHOUSE.z0, PENTHOUSE.z1, { topLayer: 'gravel' });

  // Stair towers at the two ends
  const bands = Array.from({ length: LEVELS + 1 }, (_, i) => floorY(i) - 0.25);
  for (const [x0, x1] of TOWER.ends) {
    const slot = [{ at: (x1 - x0) / 2, y: 0.4, w: 1.7, h: TOWER.top - 1.2, depth: 0.25, reveal: 'white', fill: 'glass', bars: { across: 1, up: 9 }, barLayer: 'white', barWidth: 0.1 }];
    const sides = [
      [[x1, TOWER.z0], [x0, TOWER.z0], slot], // west
      [[x0, TOWER.z1], [x1, TOWER.z1], slot], // east
      [[x0, TOWER.z0], [x0, TOWER.z1], []], // south
      [[x1, TOWER.z1], [x1, TOWER.z0], []], // north
    ];
    for (const [from, to, openings] of sides) {
      wall(b, 'travertine', from, to, 0, TOWER.top, openings);
      stripes(b, 'white', from, to, bands, 0.25, openings);
    }
    b.flat('gravel', [[x0, TOWER.z1], [x1, TOWER.z1], [x1, TOWER.z0], [x0, TOWER.z0]], TOWER.top);
  }

  // The low service block behind (survey: 4.5 m, and 3.3 m at its far end)
  b.box('stone', 215.3, 235.6, 0, 4.5, SLAB.z1, 236.6, { skip: 'back', topLayer: 'gravel' });
  b.box('stone', 215.3, 235.6, 0, 3.3, 236.6, 245.0, { skip: 'back', topLayer: 'gravel' });
  return { height: PENTHOUSE.top, collision: collision(b) };
}

// What blocks walking, from the drawing's own measurements. USC's footprint,
// used before, runs along the balcony fronts, so it closed the open walk
// under the front balconies (between the lobby glass and its columns) and
// let a body through the entrance frame that stands out from the front.
// Above the ground floor the balconies are solid (out of reach); their
// undersides roof the walk.
function collision(b) {
  const { x0, x1, z0, z1 } = SLAB, bay = (x1 - x0) / BAYS;
  const hood = GROUND - 0.22; // the first balcony floor's underside
  const door = x0 + bay * 5, edge = z0;
  const solids = [
    boxSolid(b, x0, x1, z0 + DEPTH, z1 - DEPTH, -Infinity, ROOF), // the slab, its lobby glass and back wall
    boxSolid(b, x0, x1, z0, z0 + DEPTH, hood, ROOF), boxSolid(b, x0, x1, z1 - DEPTH, z1, hood, ROOF), // balconies
    boxSolid(b, PENTHOUSE.x0, PENTHOUSE.x1, PENTHOUSE.z0, PENTHOUSE.z1, ROOF, PENTHOUSE.top),
    boxSolid(b, door - 2.6, door - 2.3, edge - 2.4, edge, -Infinity, 3.3), boxSolid(b, door + 2.3, door + 2.6, edge - 2.4, edge, -Infinity, 3.3), // entrance frame
    boxSolid(b, door - 2.6, door + 2.6, edge - 2.4, edge, 3.3, 3.6),
    boxSolid(b, 215.3, 235.6, z1 - DEPTH, 236.6, -Infinity, 4.5), boxSolid(b, 215.3, 235.6, 236.6, 245.0, -Infinity, 3.3), // service block
  ];
  for (let i = 0; i <= BAYS; i += 2) solids.push(boxSolid(b, x0 + i * bay - 0.25, x0 + i * bay + 0.25, edge, edge + 0.5, -Infinity, GROUND));
  for (const [a, c] of TOWER.ends) solids.push(boxSolid(b, a, c, TOWER.z0, TOWER.z1, -Infinity, TOWER.top));
  return solids;
}
