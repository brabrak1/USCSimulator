// John Stauffer Hall of Science (USC code SHS): one pale precast block of five
// storeys, the same system of ribs, recessed panels and hooded windows as the
// Ahmanson Center to its south. The panel wall is in precast-panels.js. The
// walkway that meets the south wall is usc/ACX.
// Built from USC's footprint and entrance points, the LiDAR height and street
// photographs (see LANDMARKS.md).
// Measured: the outline, 15 bays of 1.52 m north and south and 11 east and west,
// the 0.3 m ribs, the 0.4 m recess, the parapet (21.1 m), and the places of the
// ground doors. Shared with Ahmanson: the five rows (0.8 m, then every 4.0 m).
// Read from photographs: the checkerboard on the west face, the heights in a cell.
// Guesses:
//   * the checkerboard on the north, south and east faces, seen only in part;
//   * the south door at the four upper walkway levels;
//   * the doors' size, recess and color, and the north door reaching the ground;
//   * how far the hoods stand out (0.15 m);
//   * the roof's level (20.5 m), its equipment, and the parapet's thickness.
// Everything stands at y = 0 and all doors are shut.
import { Builder, rectangle } from './kit.js';
import { boxSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { precastFace, precastRoof } from './precast-panels.js';

// Campus-grid meters: x toward campus north, z toward campus east. Outer face of the ribs.
const X0 = -163.82, X1 = -145.9, Z0 = -83.1, Z1 = -59.08;
const ROWS = [0.8, 4.8, 8.8, 12.8, 16.8]; // shared with the walkways and Ahmanson
const ROOF = 20.5, TOP = 21.1;

const LONG = 15, SHORT = 11; // bays: north and south, east and west
const PANELS = {
  module: 1.52, clear: 1.22, rows: ROWS, top: TOP,
  setback: 0, // the corner piers are flush with the ribs
  cell: { sill: 1.2, hoodTop: 3.2, depth: 0.4, apron: 0.35, slot: 0.3, proud: 0.15 },
  layers: { plinth: 'castStone', glass: 'glass', frame: 'steel' },
};

// The walkway meets the middle bay at every level (surveyed door at z -71.04,
// bay center -71.09)
const SOUTH_DOORS = ROWS.map((_, i) => ({ row: i + 1, bay: 8 }));
// Surveyed at z -72.62: the 9th bay from the left, which is the east end here
const NORTH_DOORS = [{ row: 1, bay: 9, foot: 0 }];

// Low equipment, none above the parapet: [x0, x1, z0, z1, height]
const EQUIPMENT = [
  [-161.2, -158.4, -80.4, -76.6, 0.45], [-153.6, -149.0, -79.6, -77.2, 0.4], [-157.6, -154.8, -73.8, -69.6, 0.5],
  [-151.8, -149.2, -71.4, -67.6, 0.4], [-160.8, -157.4, -65.6, -62.4, 0.45], [-153.2, -150.0, -64.2, -61.8, 0.35],
  [-156.6, -156.0, -69.6, -62.6, 0.25], [-156.5, -155.9, -80.0, -73.8, 0.25], // ducts
];

export function buildStaufferHall({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const face = (from, to, bays, doors = []) => precastFace(b, from, to, { ...PANELS, bays, doors });
  face([X0, Z0], [X0, Z1], LONG, SOUTH_DOORS);
  face([X0, Z1], [X1, Z1], SHORT); // east
  face([X1, Z1], [X1, Z0], LONG, NORTH_DOORS);
  face([X1, Z0], [X0, Z0], SHORT); // west
  precastRoof(b, { x0: X0, x1: X1, z0: Z0, z1: Z1 }, { roof: ROOF, top: TOP, thickness: 0.45 });
  for (const [x0, x1, z0, z1, h] of EQUIPMENT) b.box('steel', x0, x1, ROOF, ROOF + h, z0, z1);

  const ring = () => rectangle(X0, X1, Z0, Z1).map(([x, z]) => b.toScene(x, z));
  const blocked = (name, from, to) => passage(b, `Stauffer Hall, ${name}`, from, to, 0, 'blocked');
  const northDoor = -72.61, westWall = (X0 + X1) / 2;
  return {
    height: TOP,
    // The lowest hoods stand 15 cm out, 2.6 m up: over everyone's head, so left out
    collision: [boxSolid(b, X0, X1, Z0, Z1, -Infinity, TOP)],
    roofs: [{ height: 0.1, ring: ring() }, { height: TOP, ring: ring() }],
    passages: [
      blocked('north door', [X1 + 1.2, northDoor], [X1 - 1.2, northDoor]),
      blocked('west wall', [westWall, Z0 - 1.2], [westWall, Z0 + 1.2]),
    ],
    minimap: [ring()],
  };
}
