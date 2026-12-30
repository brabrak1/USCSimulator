// Ahmanson Center for Biological Research (USC code ACB): its two pale precast
// blocks, five storeys of ribbed panels on a plain plinth. The panel wall is in
// precast-panels.js. The red middle tower and all walkways are usc/ACX.
// Built from USC's footprint and entrance points, LiDAR roof heights and street
// photographs (see LANDMARKS.md).
// Measured: both outlines, 11 bays of 1.523 m a side, the roof (20.7 m) and
// parapet (21.2 m), and the two walkway doors' places. Read from photographs, to
// about 0.2 m: the five rows (first at 0.8 m, then every 4.0 m).
// Guesses:
//   * the east block's north face, which no photograph shows, and the parts of
//     the west block's east and west faces that are hidden: the same pattern;
//   * a door at all five walkway levels, and the doors' size, recess and color;
//   * the roof equipment's sizes and heights;
//   * the parapet's thickness.
// Everything stands at y = 0 and all doors are shut. The walkways bring the
// floors at 0.8, 4.8, 8.8, 12.8 and 16.8 m to the doors' feet.
import { Builder, rectangle } from './kit.js';
import { boxSolid, passage } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { precastFace, precastRoof } from './precast-panels.js';

// Campus-grid meters: x toward campus north, z toward campus east. Outer face of the ribs.
const WEST = { x0: -194.41, x1: -176.69, z0: -98.36, z1: -80.565 };
const EAST = { x0: -203.38, x1: -185.655, z0: -64.8, z1: -47.0 };
const ROWS = [0.8, 4.8, 8.8, 12.8, 16.8]; // shared with the walkways and Stauffer Hall
const ROOF = 20.7, TOP = 21.2;

// The walkways end at the 8th bay of the west block's east face (surveyed door
// at x -182.46, bay center -182.50) and of the east block's north face (z -58.96, -58.95)
const DOORS = ROWS.map((_, i) => ({ row: i + 1, bay: 8 }));

// Low equipment, none above the parapet: [x0, x1, z0, z1, height]
const WEST_EQUIPMENT = [[-191.2, -187.6, -88.2, -84.4, 0.45], [-185.8, -183.4, -87.4, -83.2, 0.4], [-181.4, -179.4, -87.0, -84.6, 0.35]];
const EAST_EQUIPMENT = [[-196.4, -192.8, -61.6, -58.2, 0.45], [-195.6, -193.4, -56.8, -53.6, 0.4], [-196.2, -193.0, -52.0, -49.4, 0.35]];

// doors: which faces have them
function block(b, { x0, x1, z0, z1 }, equipment, { north = [], east = [] }) {
  const face = (from, to, doors = []) => precastFace(b, from, to, { rows: ROWS, top: TOP, doors });
  face([x0, z0], [x0, z1]); // south
  face([x0, z1], [x1, z1], east);
  face([x1, z1], [x1, z0], north);
  face([x1, z0], [x0, z0]); // west
  precastRoof(b, { x0, x1, z0, z1 }, { roof: ROOF, top: TOP });
  for (const [ex0, ex1, ez0, ez1, h] of equipment) b.box('steel', ex0, ex1, ROOF, ROOF + h, ez0, ez1);
}

export function buildAhmanson({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  block(b, WEST, WEST_EQUIPMENT, { east: DOORS });
  block(b, EAST, EAST_EQUIPMENT, { north: DOORS });

  const blocks = [WEST, EAST];
  const rings = () => blocks.map(({ x0, x1, z0, z1 }) => rectangle(x0, x1, z0, z1).map(([x, z]) => b.toScene(x, z)));
  return {
    height: TOP,
    // The lowest hoods stand 12 cm out, 2.6 m up: over everyone's head, so left out
    collision: blocks.map(({ x0, x1, z0, z1 }) => boxSolid(b, x0, x1, z0, z1, -Infinity, TOP)),
    roofs: [...rings().map((ring) => ({ height: 0.1, ring })), ...rings().map((ring) => ({ height: TOP, ring }))],
    passages: blocks.map(({ x0, z0, z1 }, i) => passage(b, `Ahmanson Center, ${i ? 'east' : 'west'} block, south wall`, [x0 - 1.2, (z0 + z1) / 2], [x0 + 1.2, (z0 + z1) / 2], 0, 'blocked')),
    minimap: rings(),
  };
}
