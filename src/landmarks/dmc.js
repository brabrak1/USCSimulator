// The John Medicine Crow Center (USC code DMC, the former Von KleinSmid
// Center). Built from the photographs and courtyard plan listed in
// LANDMARKS.md, with sizes from USC's footprint and the LiDAR survey:
//   * two long brick wings and, between their north ends, a shorter
//     pavilion wing;
//   * one thin pale roof over all of it, 11.3 m up and hanging 3.3 m past
//     the walls, with a single opening over the courtyard;
//   * screens of tall round arches joining the two wings, on the 44 column
//     positions in USC's footprint (which the plan also shows): two rows
//     across the open south end, one across the north end, and a ring
//     around the courtyard.
// The 51 m tower is NOT built here. It is still drawn from its own record,
// exactly as before; the roof opening is cut to stand clear of it.
import { Builder, rectangle } from './kit.js';
import { wall, row } from './kit-walls.js';
import { addWalls } from '../walls.js';
import { CAMPUS_GRID } from './campus-grid.js';

const X0 = 95.0, X1 = 144.8; // south and north ends of the long wings
const WEST = { z0: 47.0, z1: 62.5 }, EAST = { z0: 110.2, z1: 125.7 }; // the two long wings
const SOFFIT = 10.4, TOP = 11.3; // underside and top of the roof (survey: 11.2-11.3 m)
const OVERHANG = 3.3; // survey: the roof edge is 3.2-3.4 m outside the walls
// The roof's opening over the courtyard (survey), pulled back 0.5-0.8 m on
// its north and west edges so that no part of the roof touches the tower
const COURT = { x0: 104.25, x1: 121.2, z0: 70.2, z1: 101.7 };

const STEP = 4.875; // spacing of the columns
const PIER = 1.1; // each column is 1.1 m square
const FIRST = 66.9; // the first column of every row (z); nine columns reach 105.9
const ARCH_TOP = 9.6;
const columnZ = (i) => FIRST + STEP * i;

// A screen of tall open arches from `from` to `to`, PIER thick, seen from
// both sides. centers: where each arch stands, measured from `from`.
function screen(b, from, to, centers, width = STEP - PIER) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
  const half = PIER / 2;
  const shift = (p, side) => [p[0] - dz * half * side, p[1] + dx * half * side];
  const arches = centers.map((at) => ({ at, y: 0, w: width, h: ARCH_TOP, arch: 'round', depth: PIER, fill: null, reveal: 'limestone' }));
  wall(b, 'brick', shift(from, 1), shift(to, 1), 0, SOFFIT, arches);
  wall(b, 'brick', shift(to, -1), shift(from, -1), 0, SOFFIT, arches.map((o) => ({ ...o, at: length - o.at, depth: 0.01 })));
}

// A long wall of tall narrow windows between brick fins
const fins = (length, blank) => row(Math.floor((length - blank * 2) / 1.5), blank, length - blank, { y: 0.8, w: 0.55, h: 8.9, depth: 0.45, reveal: 'brick', fill: 'glass' });

function wing(b, { z0, z1 }, outerFace) {
  const length = X1 - X0;
  // The three tall arched windows in the middle of the east wing's outer wall
  const arched = [-1, 0, 1].map((i) => ({ at: length / 2 + i * 4.9, y: 0, w: 3.7, h: 9.3, arch: 'round', depth: 0.9, reveal: 'limestone', fill: 'glass', bars: { across: 5, up: 1 }, barLayer: 'door', barWidth: 0.12 }));
  const west = z0 === WEST.z0;
  // West face (outside is toward -z), then east face
  wall(b, 'brick', [X1, z0], [X0, z0], 0, SOFFIT, west ? fins(length, 8) : fins(length, 3));
  wall(b, 'brick', [X0, z1], [X1, z1], 0, SOFFIT, west ? fins(length, 3) : outerFace ? arched : []);
  wall(b, 'brick', [X0, z0], [X0, z1], 0, SOFFIT); // south end: plain brick
  wall(b, 'brick', [X1, z1], [X1, z0], 0, SOFFIT); // north end
}

export function buildDmc({ layers, record, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  wing(b, WEST, false);
  wing(b, EAST, true);
  b.sign('Dr. Joseph Medicine Crow', [X0 + 4, EAST.z1], [X0 + 12.5, EAST.z1], 3.75, 4.2, '#3A2A22');
  b.sign('Center for International and Public Affairs', [X0 + 4, EAST.z1], [X0 + 17, EAST.z1], 3.15, 3.6, '#3A2A22');

  // The pavilion wing keeps its ordinary brick-and-window walls: no
  // photograph shows it. It is the record's only outline between the wings.
  const pavilion = record.polygons.map(([outer]) => outer).find((ring) => {
    const z = ring.reduce((sum, p) => sum + p.x * b.sin + p.z * b.cos, 0) / ring.length; // grid z
    return ring.length <= 6 && z > WEST.z1 && z < EAST.z0;
  });
  if (pavilion) addWalls(layers, pavilion, false, SOFFIT, false, index);

  // Screens of arches. Across the two ends they run from wing to wing.
  const between = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => columnZ(i) + STEP / 2 - WEST.z1);
  const endBay = (FIRST - PIER / 2 - WEST.z1) / 2;
  const across = [endBay, ...between, EAST.z0 - WEST.z1 - endBay];
  for (const x of [X0 + PIER / 2, 100.5, X1 - PIER / 2]) screen(b, [x, WEST.z1], [x, EAST.z0], across);
  // Around the courtyard: the north side, then the two sides (five arches each)
  screen(b, [125, FIRST - PIER / 2], [125, columnZ(8) + PIER / 2], between.map((s) => s - (FIRST - PIER / 2 - WEST.z1)));
  const side = [0, 1, 2, 3, 4].map((i) => PIER + (STEP - PIER) / 2 + STEP * i);
  for (const z of [FIRST, columnZ(8)]) screen(b, [100.5 - PIER / 2, z], [125 + PIER / 2, z], side);

  // The roof: four slabs around the courtyard opening
  const out = { x0: X0 - OVERHANG, x1: X1 + OVERHANG, z0: WEST.z0 - OVERHANG, z1: EAST.z1 + OVERHANG };
  const slabs = [
    [out.x0, COURT.x0, out.z0, out.z1],
    [COURT.x1, out.x1, out.z0, out.z1],
    [COURT.x0, COURT.x1, out.z0, COURT.z0],
    [COURT.x0, COURT.x1, COURT.z1, out.z1],
  ];
  for (const [x0, x1, z0, z1] of slabs) b.box('limestone', x0, x1, SOFFIT, TOP, z0, z1, { bottom: true, topLayer: 'gravel' });

  // Walking: the wings, the pavilion, the tower's base, and every column
  // block; the arches between columns stay open.
  const collision = [...record.polygons.flat()];
  const columns = new Map();
  const column = (x, z) => columns.set(`${x.toFixed(1)},${z.toFixed(1)}`, [x, z]);
  for (let i = 0; i < 9; i++) for (const x of [X0 + PIER / 2, 100.5, 125, X1 - PIER / 2]) column(x, columnZ(i));
  for (let i = 1; i < 5; i++) for (const z of [FIRST, columnZ(8)]) column(100.5 + STEP * i, z);
  for (const [x, z] of columns.values()) collision.push(rectangle(x - PIER / 2, x + PIER / 2, z - PIER / 2, z + PIER / 2).map(([px, pz]) => b.toScene(px, pz)));
  // Roofed areas, so that no tree pokes up through the roof
  const roofs = slabs.map(([x0, x1, z0, z1]) => ({ height: SOFFIT, ring: rectangle(x0, x1, z0, z1).map(([px, pz]) => b.toScene(px, pz)) }));
  return { height: TOP, collision, roofs };
}
