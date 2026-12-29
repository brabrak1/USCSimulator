// The free-standing brick arch walls around Waite Phillips Hall: a square
// ring of four walls, seven round arches each, open to the sky, with bare
// ground between the ring and the tower.
// Every size here is an estimate read from street-level panoramas (Look
// Around stops 322, 245, 155, 61, 311 and 127); none is a survey. Least
// certain:
//   * the south wall between z 67 and 75 is inferred, not seen;
//   * most of the east wall is behind trees.
// The south wall is shared with the ring around the Social Sciences Building
// (SOS), which is not built. More walls can be added to LINES.
import { Builder, rectangle } from './kit.js';
import { wall } from './kit-walls.js';
import { wallSolids, openingPassages } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

const HEIGHT = 3.2;
const THICK = 0.75; // the walls, and so the depth of every arch
// Springing 0.35 m above the ground (the crown less half the width); limestone lining flush with the brick
const ARCH = { y: 0, w: 4.1, h: 2.4, arch: 'round', fill: null, reveal: 'limestone' };
const SLICES = 12; // collision steps under each arch: fine enough to walk through all but its low sides

// The west and east walls' arches. Read as 190.40 to 219.50, but there the
// last one touches the north wall, and wall() leaves out an arch less than
// 2 cm from a wall's end; so the row is centered, 2.5 cm further south.
const SIDE_ARCHES = [190.375, 195.225, 200.075, 204.925, 209.775, 214.625, 219.475];

// Campus-grid meters: x toward campus north, z toward campus east. Each wall
// is THICK deep and runs along its longer side; arches: their centers along it.
// closed: draw both ends (the other walls end against these).
const LINES = [
  { name: 'south', x0: 187.55, x1: 188.3, z0: 42.36, z1: 77.06, arches: [45.23, 50.06, 54.88, 59.71, 64.54, 69.36, 74.19], closed: true },
  { name: 'west', x0: 188.3, x1: 221.55, z0: 42.36, z1: 43.11, arches: SIDE_ARCHES },
  { name: 'east', x0: 188.3, x1: 221.55, z0: 76.31, z1: 77.06, arches: SIDE_ARCHES },
  { name: 'north', x0: 221.55, x1: 222.3, z0: 42.36, z1: 77.06, arches: [45.16, 50.01, 54.86, 59.71, 64.56, 69.41, 74.26], closed: true },
];

// One wall: draws it and returns what blocks walking and the ways through it
function archWall(b, { name, x0, x1, z0, z1, arches, closed }) {
  const alongX = x1 - x0 > z1 - z0;
  const start = alongX ? x0 : z0, length = alongX ? x1 - x0 : z1 - z0;
  // The two faces, each left to right as seen from its own side
  const [from, to] = alongX ? [[x0, z1], [x1, z1]] : [[x0, z0], [x0, z1]];
  const [backFrom, backTo] = alongX ? [[x1, z0], [x0, z0]] : [[x1, z1], [x1, z0]];
  const openings = arches.map((center) => ({ ...ARCH, at: center - start, depth: THICK }));
  // The walls start 2 cm down: wall() leaves a strip that high under an opening, which would show as a line across the ground
  wall(b, 'phillipsBrick', from, to, -0.02, HEIGHT, openings);
  wall(b, 'phillipsBrick', backFrom, backTo, -0.02, HEIGHT, openings.map((o) => ({ ...o, at: length - o.at, depth: 0.01 })));
  if (closed) {
    wall(b, 'phillipsBrick', backTo, from, 0, HEIGHT);
    wall(b, 'phillipsBrick', to, backFrom, 0, HEIGHT);
  }
  b.flat('phillipsBrick', rectangle(x0, x1, z0, z1), HEIGHT);
  return {
    collision: wallSolids(b, from, to, 0, HEIGHT, openings, THICK, { slices: SLICES }),
    passages: openingPassages(b, from, to, openings, THICK, { name: `Waite Phillips arcade, ${name} wall, arch`, inner: 0.9 }),
  };
}

function buildPhillipsArcade({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const walls = LINES.map((line) => archWall(b, line));
  return { height: HEIGHT, collision: walls.flatMap((w) => w.collision), passages: walls.flatMap((w) => w.passages) };
}

export const PHILLIPS_ARCADE_SITES = [{ id: 'landmark/phillips-arcade', name: 'Waite Phillips Hall arcade', build: buildPhillipsArcade }];
