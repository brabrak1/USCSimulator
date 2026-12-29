// Waite Phillips Hall of Education (USC code WPH): a square twelve-story
// tower of tan-orange brick, with narrow dark slots running nearly its full
// height between brick fins. Built from USC's footprint and the photographs
// listed in LANDMARKS.md (McCarthy Quad reference images):
//   * the outline is a 22.7 m square on the campus grid;
//   * its height, 45.4 m, is OpenStreetMap's;
//   * the brick runs to the top edge: no cornice, no pale bands;
//   * USC marks one entrance in the middle of the east side and one in the
//     middle of the west side.
// The interior is closed. Walking is blocked at the outer face of the walls;
// USC's outline follows every flute, up to 0.34 m behind it.
import { Builder, rectangle } from './kit.js';
import { row, wall } from './kit-walls.js';
import { boxSolid } from './kit-solids.js';
import { CAMPUS_GRID } from './campus-grid.js';

// Campus-grid meters: x toward campus north, z toward campus east
const TOWER = { x0: 193.55, x1: 216.25, z0: 48.35, z1: 71.07, top: 45.4 };

// The slots: 18 to a side. Each is one recess, not a window per floor.
const SLOTS = 18, PITCH = 1.216;
const SLOT_TOP = 44.3; // a guess: the height of the solid brick band above the slots
const SLOT = { y: 0.1, w: 0.42, h: SLOT_TOP - 0.1, depth: 0.3, reveal: 'phillipsBrick', fill: 'glass' };
const SLOTS_X = 204.955; // middle of the row on the east and west sides (194.62 to 215.29)

const DOOR_X = 204.95; // both entrances, from USC's entrance points
const DOOR = { y: 0, w: 1.5, h: 2.4, depth: 0.3, reveal: 'phillipsBrick', fill: 'glass' }; // the height is a guess
const OVER_DOOR = DOOR.h + 0.4; // where the slots above a door start (the 0.4 m of brick between is a guess)

// One side's row of slots, centered `middle` meters along the wall
const slots = (middle) => row(SLOTS, middle - (SLOTS * PITCH) / 2, middle + (SLOTS * PITCH) / 2, SLOT);

// The same with a doorway `door` meters along: slots that would run into it start above it
function slotsAndDoor(middle, door) {
  const clear = (DOOR.w + SLOT.w) / 2;
  const cut = slots(middle).map((o) => (Math.abs(o.at - door) < clear ? { ...o, y: OVER_DOOR, h: SLOT_TOP - OVER_DOOR } : o));
  return [...cut, { ...DOOR, at: door }];
}

export function buildWaitePhillips({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const { x0, x1, z0, z1, top } = TOWER;
  const side = (from, to, openings) => wall(b, 'phillipsBrick', from, to, 0, top, openings);
  side([x0, z1], [x1, z1], slotsAndDoor(SLOTS_X - x0, DOOR_X - x0)); // east
  side([x1, z0], [x0, z0], slotsAndDoor(x1 - SLOTS_X, x1 - DOOR_X)); // west
  side([x1, z1], [x1, z0], slots((z1 - z0) / 2)); // north
  side([x0, z0], [x0, z1], slots((z1 - z0) / 2)); // south
  b.flat('gravel', rectangle(x0, x1, z0, z1), top); // gravel is a guess: no photograph shows the roof
  return { height: top, collision: [boxSolid(b, x0, x1, z0, z1, -Infinity, top)] };
}
