// Birnkrant Residence Hall (USC code BSR): a thin nine-level slab of dorm
// rooms. Built from the photographs listed in LANDMARKS.md, USC's footprint,
// and LiDAR heights:
//   * the slab's roof is 23.6 m up (USC's 29.3 m is the top of the roof
//     penthouse, which the survey puts at 29.4 m);
//   * both long sides are grids of fourteen bays: a pale column on every bay
//     line from the ground to the roof, and between them, at every floor and
//     at the roof, a thin hood with a bowed front edge. The upper floors stand
//     just behind the columns; the ground floor is set back, which leaves a
//     covered walk along each side. The front (west, facing Leavey Library)
//     has a glazed lobby; the back (east) a low service block;
//   * each end has a narrower, slightly taller stair tower of blank pebbled
//     tan-grey panels with pale edges, banded at every floor, with a strip of
//     glass on its sides.
// Estimated: how far the hoods project (by eye from one wide-angle photo), the
// exact plane of the upper walls (from the columns), the letter sizes. No photo
// shows the service block or the back's ground floor, so both are plain.
import { Builder } from './kit.js';
import { wall, stripes } from './kit-walls.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { boxSolid } from './kit-solids.js';

const SLAB = { x0: 197.8, x1: 253.0 };
const LOW = { z0: 204.9, z1: 212.7 }; // the ground floor's walls (the doors in src/interiors depend on them)
const HIGH = { z0: 203.0, z1: 214.6 }; // the walls above it, just behind the columns
const ROOF = 23.6;
const TOWER = { z0: 205.4, z1: 212.2, top: 25.0, ends: [[192.8, 197.8], [253.0, 258.0]] };
const PENTHOUSE = { x0: 218.0, x1: 229.5, z0: 204.6, z1: 210.0, top: 29.3 };
const SERVICE = { x0: 215.3, x1: 235.6, step: 236.6, z1: 245.0, high: 4.5, low: 3.3 }; // the low block behind (survey)
const GROUND = 3.2, FLOOR = 2.55, LEVELS = 8;
const BAYS = 14, BAY = (SLAB.x1 - SLAB.x0) / BAYS; // USC's footprint outlines 13 of the columns, 3.95 m apart
const COLUMN = { half: 0.23, depth: 0.5 };
const HOOD = { corner: 1.5, middle: 2.0, thick: 0.22, gap: 0.06, segments: 6 }; // corner, middle: how far out from the upper wall (estimated)
const BACK = HIGH.z1 + HOOD.middle; // the back hoods' foremost line
const SOFFIT = GROUND - HOOD.thick; // the lowest hoods' underside, and the ceiling of the covered walks
const ROOF_EDGE = 0.3; // the roof slab's thickness
const SIGN_Y = 2.4; // top of the lobby glass; the pale strip over it carries the name
const PANEL = 'birnkrantPanel';
const floorY = (i) => GROUND + i * FLOOR;

// The columns of one long side: their edges in x, and the height they start
// from. Those at the back that meet the service block stand on top of it.
function columns(front) {
  return Array.from({ length: BAYS + 1 }, (_, i) => {
    const line = SLAB.x0 + i * BAY;
    const x = Math.min(Math.max(line, SLAB.x0 + COLUMN.half), SLAB.x1 - COLUMN.half); // the end ones stay flush with the slab's ends
    const y = !front && x > SERVICE.x0 && x < SERVICE.x1 ? SERVICE.high : 0;
    return { x0: x - COLUMN.half, x1: x + COLUMN.half, y };
  });
}

function longSide(b, front) {
  const out = front ? -1 : 1; // which way is outward along z
  const low = front ? LOW.z0 : LOW.z1, high = front ? HIGH.z0 : HIGH.z1;
  const face = (layer, z, y0, y1) => wall(b, layer, [front ? SLAB.x1 : SLAB.x0, z], [front ? SLAB.x0 : SLAB.x1, z], y0, y1);
  const zs = (p, q) => [Math.min(p, q), Math.max(p, q)];
  const inner = front ? 'front' : 'back'; // the side of a box that is turned to the building

  // Ground floor, set back: a glazed lobby at the front, plain wall at the back
  if (front) {
    face('glassLight', low, 0, SIGN_Y);
    face('limestone', low, SIGN_Y, GROUND);
    const middle = SLAB.x0 + 5.5 * BAY; // over the main entrance
    b.sign('CECELE AND MICHAEL C BIRNKRANT', [middle + 1.5, low], [middle - 1.5, low], 2.72, 2.9, '#0E0C0B', true);
    b.sign('RESIDENCE HALL', [middle + 0.75, low], [middle - 0.75, low], 2.48, 2.66, '#0E0C0B', true);
  } else face('travertine', low, 0, GROUND);
  b.box('white', SLAB.x0, SLAB.x1, SOFFIT, GROUND, ...zs(low, high), { skip: `top ${inner}`, bottom: true }); // ceiling of the covered walk

  // Upper floors: pebbled panels under a strip of windows, up to the roof slab
  for (let level = 0; level < LEVELS; level++) {
    const y = floorY(level);
    face('granite', high, y, y + 0.75);
    face('glassLight', high, y + 0.75, Math.min(y + FLOOR, ROOF - ROOF_EDGE));
  }

  // Columns: free-standing under the overhang, against the wall above it.
  // They stop 2 cm short of the roof so their tops do not flicker with the hoods'.
  const z = zs(high, high + out * COLUMN.depth);
  for (const { x0, x1, y } of columns(front)) {
    if (y < GROUND) b.box('white', x0, x1, y, GROUND, ...z, { skip: 'top' });
    b.box('white', x0, x1, Math.max(y, GROUND), ROOF - 0.02, ...z, { skip: inner });
  }

  // Hoods, one to a bay at every floor and at the roof
  for (let i = 0; i < BAYS; i++) {
    const x0 = SLAB.x0 + i * BAY + HOOD.gap / 2, x1 = SLAB.x0 + (i + 1) * BAY - HOOD.gap / 2;
    const plan = [[x0, high]];
    for (let k = 0; k <= HOOD.segments; k++) {
      const t = k / HOOD.segments, bow = 1 - (2 * t - 1) ** 2;
      plan.push([x0 + (x1 - x0) * t, high + out * (HOOD.corner + (HOOD.middle - HOOD.corner) * bow)]);
    }
    plan.push([x1, high]);
    for (let level = 0; level <= LEVELS; level++) {
      const y = floorY(level);
      if (!front && y < SERVICE.high && x0 > SERVICE.x0 && x1 < SERVICE.x1) continue; // buried in the service block
      b.prism('white', plan, y - HOOD.thick, y);
      b.flat('white', plan, y - HOOD.thick, -1);
    }
  }
}

export function buildBirnkrant({ layers, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const bands = Array.from({ length: LEVELS + 1 }, (_, i) => floorY(i) - 0.25);
  longSide(b, true);
  longSide(b, false);
  // The slab's ends, banded like the towers, and its roof
  const slabEnds = [
    (walls) => [[SLAB.x0, walls.z0], [SLAB.x0, walls.z1]], // south
    (walls) => [[SLAB.x1, walls.z1], [SLAB.x1, walls.z0]], // north
  ];
  for (const end of slabEnds) {
    wall(b, PANEL, ...end(LOW), 0, GROUND);
    wall(b, PANEL, ...end(HIGH), GROUND, ROOF - ROOF_EDGE);
    stripes(b, 'white', ...end(HIGH), bands.filter((y) => y > GROUND), 0.25);
  }
  b.box('white', SLAB.x0, SLAB.x1, ROOF - ROOF_EDGE, ROOF, HIGH.z0, HIGH.z1, { topLayer: 'gravel' });
  b.box('white', PENTHOUSE.x0, PENTHOUSE.x1, ROOF, PENTHOUSE.top, PENTHOUSE.z0, PENTHOUSE.z1, { topLayer: 'gravel' });

  // Stair towers at the two ends
  for (const [x0, x1] of TOWER.ends) {
    const slot = [{ at: (x1 - x0) / 2, y: 0.4, w: 1.7, h: TOWER.top - 1.2, depth: 0.25, reveal: 'white', fill: 'glassLight', bars: { across: 1, up: 9 }, barLayer: 'white', barWidth: 0.1 }];
    const sides = [
      [[x1, TOWER.z0], [x0, TOWER.z0], slot], // west
      [[x0, TOWER.z1], [x1, TOWER.z1], slot], // east
      [[x0, TOWER.z0], [x0, TOWER.z1], []], // south
      [[x1, TOWER.z1], [x1, TOWER.z0], []], // north
    ];
    for (const [from, to, openings] of sides) {
      wall(b, PANEL, from, to, 0, TOWER.top, openings);
      stripes(b, 'white', from, to, bands, 0.25, openings);
    }
    // Pale edges of the blank end face, standing 6 cm out from it
    const south = x0 < SLAB.x0, x = south ? [x0 - 0.06, x0] : [x1, x1 + 0.06];
    for (const z of [TOWER.z0, TOWER.z1 - 0.3]) b.box('white', ...x, 0, TOWER.top, z, z + 0.3, { skip: south ? 'right' : 'left' });
    b.flat('gravel', [[x0, TOWER.z1], [x1, TOWER.z1], [x1, TOWER.z0], [x0, TOWER.z0]], TOWER.top);
  }

  // The low service block behind (survey: 4.5 m, and 3.3 m at its far end)
  b.box('stone', SERVICE.x0, SERVICE.x1, 0, SERVICE.high, LOW.z1, SERVICE.step, { skip: 'back', topLayer: 'gravel' });
  b.box('stone', SERVICE.x0, SERVICE.x1, 0, SERVICE.low, SERVICE.step, SERVICE.z1, { skip: 'back', topLayer: 'gravel' });
  const ring = (x0, x1, z0, z1) => boxSolid(b, x0, x1, z0, z1);
  return {
    height: PENTHOUSE.top,
    collision: collision(b),
    // Where no surveyed tree may stand or reach through: the service block, then under both rows of hoods
    roofs: [
      { height: 0.1, ring: ring(SERVICE.x0, SERVICE.x1, LOW.z1, SERVICE.z1) },
      { height: SOFFIT, ring: ring(SLAB.x0, SLAB.x1, HIGH.z0 - HOOD.middle, LOW.z0) },
      { height: SOFFIT, ring: ring(SLAB.x0, SLAB.x1, LOW.z1, BACK) },
    ],
  };
}

// What blocks walking, from the drawing's own measurements. USC's footprint,
// used before, closed the open walks under both long sides. Here the ground
// floor blocks at its own walls and each column by itself. The upper floors'
// overhang and the hoods are one solid on each side, out to the hoods'
// foremost line and starting at their underside, which roofs the walk.
function collision(b) {
  const { x0, x1 } = SLAB;
  const solids = [
    boxSolid(b, x0, x1, LOW.z0, LOW.z1, -Infinity, ROOF), // the slab, its lobby glass and back wall
    boxSolid(b, x0, x1, HIGH.z0 - HOOD.middle, LOW.z0, SOFFIT, ROOF), // overhang and hoods
    boxSolid(b, x0, SERVICE.x0, LOW.z1, BACK, SOFFIT, ROOF), boxSolid(b, SERVICE.x1, x1, LOW.z1, BACK, SOFFIT, ROOF),
    boxSolid(b, SERVICE.x0, SERVICE.x1, LOW.z1, BACK, -Infinity, ROOF), // the back's middle, down through the service block
    boxSolid(b, PENTHOUSE.x0, PENTHOUSE.x1, PENTHOUSE.z0, PENTHOUSE.z1, ROOF, PENTHOUSE.top),
    boxSolid(b, SERVICE.x0, SERVICE.x1, BACK, SERVICE.step, -Infinity, SERVICE.high), boxSolid(b, SERVICE.x0, SERVICE.x1, SERVICE.step, SERVICE.z1, -Infinity, SERVICE.low), // service block
  ];
  for (const front of [true, false]) {
    const near = front ? HIGH.z0 : HIGH.z1, far = near + (front ? -COLUMN.depth : COLUMN.depth);
    // Above the hoods' underside, and on the service block, a column is inside the overhang's solid
    for (const c of columns(front)) if (c.y === 0) solids.push(boxSolid(b, c.x0, c.x1, near, far, -Infinity, SOFFIT));
  }
  for (const [a, c] of TOWER.ends) solids.push(boxSolid(b, a, c, TOWER.z0, TOWER.z1, -Infinity, TOWER.top));
  return solids;
}
