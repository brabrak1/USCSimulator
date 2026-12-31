// New North Residential College (USC's records call the building EVK,
// Elisabeth von KleinSmid Memorial Residence Hall). Photographs show its south
// front on McCarthy Way, both ends of that wing, and the outside of the
// courtyard block; see LANDMARKS.md.
//   * South wing: a pale stone ground floor with a recessed entrance behind
//     piers (the notch in USC's footprint), then three brick floors of nine
//     windows between thin stone bands, blank pale ends, and a low tiled hip
//     roof with broad eaves.
//   * Courtyard block: three floors of wide windows, two gray panel walls at
//     its corner entrances, a pale flat roof.
//   * Link wing and lobby wing: no photograph shows them, nor the back of the
//     south wing. They keep ordinary walls;
//     the lobby wing is too low for a row of windows, so it is plain brick.
// The LiDAR survey supplies the heights, which the footprint data does not:
// the south wing's eaves are about 13.6 m up and its ridge 15.2 m; the wing
// joining it to Harris Hall is 12.6 m; the lobby wing behind that is 3.3 m;
// the courtyard block to the east is 9 m.
// Guesses: window widths and centers on the south front, the pale corner
// strips' width and the bands' thickness (all from photo proportions), and
// every color. The survey also gives 3.1 m near the two panel walls, but the
// photographs show them close to the main roof's height, so they stay at 9 m.
// Left out: the courtyard block's roof overhang and its entrance canopies,
// whose depths are not known.
import { Builder, rectangle } from './kit.js';
import { banded, row, stripes, wall } from './kit-walls.js';
import { ringSolid } from './kit-solids.js';
import { addFacadeWalls, addWalls } from '../walls.js';
import { addFlatRoof } from '../roofs.js';
import { facadeRowFor } from '../facades.js';
import { CAMPUS_GRID } from './campus-grid.js';

const SOUTH = { x0: 194.8, x1: 207.3, z0: 232.5, z1: 271.0, top: 13.6 }; // the wing on McCarthy Way
const LINK = { x0: 207.3, x1: 233.3, z0: 245.0, z1: 256.3, top: 12.6 };
const REST = 9.0; // the courtyard block (survey)
const LOW = 3.3; // the lobby wing behind the link wing (survey)
const EAVE = 13.3; // underside of the south wing's eaves
const GROUND = 3.6, FLOOR = 3.2;
const ENTRY = { z0: 246.1, z1: 257.2, depth: 2.4 }; // the recessed entrance
const STRIP = 1.2; // width of the pale strip at each end of the front (estimated from a photo)

// The courtyard block's walls (colors by eye); the same design as College Residence Hall
const COURT_WALL = { preset: 'midBrick', wall: '#B87C60', trim: '#E2D9C6', frame: '#EAE6DD', style: 'square', floor: 3.0, bay: 3.6, win: [2.6, 1.75], sill: 1.05, panes: [3, 1], band: 0.7, cornice: 0.2 };
const COURT_PANELS = { material: 'concrete', wall: '#A79C8E', trim: '#E2D9C6', style: 'none', base: 0.3, cornice: 0.2 };
const PANEL_WALLS = [[392.4, -80.4], [364.8, -28.3]]; // scene middles of the gray walls beside entrances 616 and 615

const inside = (box, x, z, pad) => x > box.x0 - pad && x < box.x1 + pad && z > box.z0 - pad && z < box.z1 + pad;

export function buildNewNorth({ layers, record, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const toGrid = (p) => [p.x * b.cos - p.z * b.sin, p.x * b.sin + p.z * b.cos];
  const toScene = (points) => points.map(([x, z]) => b.toScene(x, z));
  const s = SOUTH;

  // USC's outline without its sliver, 0.35 m wide and 7 m long, that sticks out
  // toward the street at the west corner (scene 293.7,-56.05 and 293.39,-56.22:
  // no photo shows anything there), and without the 0.4 m step on the south
  // wing's back, where the drawn wall is straight
  const outline = record.polygons[0][0].map(toGrid)
    .filter(([x, z]) => x > 190 && !(x > 207.6 && x < 207.8 && z > 260 && z < 271));
  // Without the sliver the end would run slantwise, up to 0.36 m behind the drawn wall: put the corner back
  const near = (p, x, z) => Math.hypot(p[0] - x, p[1] - z) < 0.2;
  const street = outline.findIndex((p, i) => {
    const q = outline[(i + 1) % outline.length];
    return (near(p, 194.84, 232.86) && near(q, 207.22, 232.49)) || (near(q, 194.84, 232.86) && near(p, 207.22, 232.49));
  });
  outline.splice(street + 1, 0, [s.x0, s.z0]);

  // The courtyard block: the outline east of the south wing, closed against
  // that wing's end. Its corner there is moved 7 cm onto the wing's own, so
  // no slot is left between them.
  const court = outline.filter(([x, z]) => z > 270.6 && !(x > 210 && z < 271.3))
    .map(([x, z]) => (Math.hypot(x - s.x1, z - s.z1) < 0.15 ? [s.x1, s.z1] : [x, z]));
  const courtMask = court.map(([x0, z0], i) => {
    const [x1, z1] = court[(i + 1) % court.length];
    return inside(SOUTH, (x0 + x1) / 2, (z0 + z1) / 2, 0.01) ? '0' : '1'; // hidden against the wing's end
  }).join('');
  const windows = facadeRowFor('usc/EVK court', COURT_WALL), panels = facadeRowFor('usc/EVK panels', COURT_PANELS);
  const rowFacing = (facing, mx, mz) => (PANEL_WALLS.some(([x, z]) => Math.hypot(mx - x, mz - z) < 1) ? panels : windows);
  addFacadeWalls(layers.facade, toScene(court), false, REST, windows, index, 0, courtMask, rowFacing);
  addFlatRoof(layers.concrete, toScene(court), [], REST, index);

  // The lobby wing: the outline behind the link wing, closed along that wing's
  // back and the south wing's. Those two edges are not drawn; the taller walls
  // stand there.
  const low = [
    [LINK.x0, LINK.z1], [LINK.x1, LINK.z1],
    ...outline.filter(([x, z]) => x > 210 && z > 256.5 && z < 271.3),
    [LINK.x0, 258.04],
  ];
  const lowMask = low.map((_, i) => (i === 0 || i === low.length - 1 ? '0' : '1')).join('');
  addWalls(layers, toScene(low), false, LOW, false, index, 0, lowMask);
  addFlatRoof(layers.roof, toScene(low), [], LOW, index);

  // The wing joining the south wing to Harris Hall: ordinary walls, flat roof.
  // rectangle() runs z1 side, x1 side, z0 side, x0 side. The z0 side faces out
  // and the x1 end stands free, both from the ground; the z1 side stands above
  // the lobby wing; the x0 end is hidden against the south wing.
  const link = toScene(rectangle(LINK.x0, LINK.x1, LINK.z0, LINK.z1));
  addWalls(layers, link, false, LINK.top, false, index, 0, '0110');
  addWalls(layers, link, false, LINK.top, false, index, LOW, '1000');
  addFlatRoof(layers.roof, link, [], LINK.top, index);

  // The south wing. Its back keeps the ordinary walls, its ends are blank and pale...
  const ring = toScene([[s.x0, s.z0], [s.x0, s.z1], [s.x1, s.z1], [s.x1, s.z0]]);
  addWalls(layers, ring, false, s.top, false, index, 0, '0010');
  wall(b, 'stone', [s.x0, s.z1], [s.x1, s.z1], 0, s.top);
  wall(b, 'stone', [s.x1, s.z0], [s.x0, s.z0], 0, s.top);
  // ...and the street front is the one in the photographs: on each upper floor
  // a narrow window at either end and seven wide ones between
  const wide = { depth: 0.25, reveal: 'stone', bars: { across: 3, up: 1 }, barLayer: 'frame' };
  const narrow = { ...wide, bars: { across: 2, up: 1 } };
  const upper = [0, 1, 2].flatMap((floor) => {
    const y = GROUND + floor * FLOOR + 1.0, h = 1.7;
    return [
      ...[2.0, 36.5].map((at) => ({ ...narrow, at, y, w: 1.4, h })),
      ...row(7, 3.5, 35.0, { ...wide, y, w: 2.8, h }),
    ];
  });
  const entry = [0, 1, 2].map((i) => ({ at: ENTRY.z0 - s.z0 + 1.85 + i * 3.7, y: 0, w: 2.9, h: 3.0, depth: ENTRY.depth, reveal: 'stone', bars: { across: 2, up: 1 }, barLayer: 'darkFrame' }));
  const ground = [[2.0, 1.4], [5.75, 2.3], [10.25, 2.7], [28.25, 2.7], [32.75, 1.0], [36.5, 1.4]]
    .map(([at, w]) => ({ ...(w > 1.4 ? wide : narrow), at, y: 1.1, w, h: 1.6 }));
  const from = [s.x0, s.z0], to = [s.x0, s.z1];
  banded(b, [[0, GROUND, 'stone'], [GROUND, s.top, 'brick']], from, to, [...upper, ...entry, ...ground]);
  const floors = [0, 1, 2].map((floor) => GROUND + floor * FLOOR);
  stripes(b, 'stone', from, to, floors.map((y) => y + 0.75), 0.25, upper); // sills
  stripes(b, 'stone', from, to, floors.map((y) => y + 2.72), 0.12, upper); // heads (thickness by eye)
  // The pale strip at each end of the brick, up to the eaves. It stops at the
  // wall's face, so its end does not lie over the wing's end wall.
  for (const z of [s.z0, s.z1 - STRIP]) b.box('stone', s.x0 - 0.06, s.x0, GROUND, EAVE, z, z + STRIP, { skip: 'top right', bottom: true });
  // Low tiled hip roof with broad eaves (survey: ridge 15.2 m)
  b.hipRoof(s.x0, s.x1, s.z0, s.z1, EAVE, 1.6, { overhang: 2.2, soffit: 'castStone', fascia: 0.3 });

  // What blocks walking: the outline, whose notch runs just behind the front
  // doors, and the stone drawn between and beside the three entrance openings
  // (as deep as they are). The outline's notch flares toward the street; the
  // two outer pieces fill it out to the drawn openings.
  const glass = s.x0 + ENTRY.depth;
  const [first, second, third] = entry.map((o) => [s.z0 + o.at - o.w / 2, s.z0 + o.at + o.w / 2]);
  const entranceStone = [
    [[s.x0, 245.5], [glass, 246.1], [glass, first[0]], [s.x0, first[0]]],
    rectangle(s.x0, glass, first[1], second[0]),
    rectangle(s.x0, glass, second[1], third[0]),
    [[s.x0, third[1]], [glass, third[1]], [glass, 257.2], [s.x0, 257.75]],
  ];
  return { height: 15.2, collision: [toScene(outline), ...entranceStone.map((points) => ringSolid(b, points, -Infinity, s.top))] };
}
