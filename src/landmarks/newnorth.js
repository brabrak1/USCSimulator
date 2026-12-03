// New North Residential College (USC's records call the building EVK,
// Elisabeth von KleinSmid Memorial Residence Hall). One photograph shows its
// south front on McCarthy Way; see LANDMARKS.md. Only that front is built by
// hand:
//   * four stories: a pale stone ground floor with a recessed entrance
//     behind square piers (the notch in USC's footprint), then three brick
//     floors of wide windows on stone sill bands;
//   * a low tiled hip roof with broad eaves.
// The LiDAR survey supplies the heights, which the footprint data does not:
// the south wing's eaves are about 13.6 m up and its ridge 15.2 m; the wing
// joining it to Harris Hall is 12.6 m; the courtyard block to the east is
// 9 m. Every wall the photograph does not show keeps the ordinary
// brick-and-window treatment it had before.
import { Builder, rectangle } from './kit.js';
import { banded, row, stripes } from './kit-walls.js';
import { addWalls } from '../walls.js';
import { addFlatRoof } from '../roofs.js';
import { CAMPUS_GRID } from './campus-grid.js';

const SOUTH = { x0: 194.8, x1: 207.3, z0: 232.5, z1: 271.0, top: 13.6 }; // the wing in the photograph
const LINK = { x0: 207.3, x1: 233.3, z0: 245.0, z1: 256.3, top: 12.6 };
const REST = 9.0; // everything else (survey)
const GROUND = 3.6, FLOOR = 3.2;
const ENTRY = { z0: 246.1, z1: 257.2, depth: 2.4 }; // the recessed entrance

const inside = (box, x, z, pad = 0.4) => x > box.x0 - pad && x < box.x1 + pad && z > box.z0 - pad && z < box.z1 + pad;

export function buildNewNorth({ layers, record, index }) {
  const b = new Builder(layers, CAMPUS_GRID, index);
  const toGrid = (p) => [p.x * b.cos - p.z * b.sin, p.x * b.sin + p.z * b.cos];
  const toScene = (points) => points.map(([x, z]) => b.toScene(x, z));

  // The whole footprint at the height of the courtyard block, leaving out the
  // walls that belong to the two taller wings
  for (const [outer, ...holes] of record.polygons) {
    const mask = (ring) => ring.map((p, i) => {
      const [x0, z0] = toGrid(p), [x1, z1] = toGrid(ring[(i + 1) % ring.length]);
      const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      return inside(SOUTH, x, z) || inside(LINK, x, z) ? '0' : '1';
    }).join('');
    addFlatRoof(layers.roof, outer, holes, REST, index);
    addWalls(layers, outer, false, REST, false, index, 0, mask(outer));
    for (const hole of holes) addWalls(layers, hole, true, REST, false, index, 0, mask(hole));
  }

  // The wing joining the south wing to Harris Hall: ordinary walls, flat roof
  const link = toScene(rectangle(LINK.x0, LINK.x1, LINK.z0, LINK.z1));
  // rectangle() runs z1 side, x1 side, z0 side, x0 side. The z0 side faces
  // out; the z1 side and the x1 end stand above the 9 m courtyard block
  // (below that they are inside, or drawn with the footprint); the x0 end
  // is hidden against the south wing. (These once drew the two ends
  // instead, leaving the outward long side undrawn behind its collision.)
  addWalls(layers, link, false, LINK.top, false, index, 0, '0010');
  addWalls(layers, link, false, LINK.top, false, index, REST, '1100');
  addFlatRoof(layers.roof, link, [], LINK.top, index);

  // The south wing. Its ends and back keep the ordinary walls...
  const s = SOUTH, length = s.z1 - s.z0;
  const ring = toScene([[s.x0, s.z0], [s.x0, s.z1], [s.x1, s.z1], [s.x1, s.z0]]);
  addWalls(layers, ring, false, s.top, false, index, 0, '0111');
  // ...and the street front is the one in the photograph
  const upper = [0, 1, 2].flatMap((floor) => [
    { at: 1.7, y: GROUND + floor * FLOOR + 1.0, w: 1.1, h: 1.7, depth: 0.25, reveal: 'stone' },
    ...row(9, 3.1, length - 0.7, { y: GROUND + floor * FLOOR + 1.0, w: 2.7, h: 1.7, depth: 0.25, reveal: 'stone', bars: { across: 3, up: 1 }, barLayer: 'frame' }),
  ]);
  const entry = [0, 1, 2].map((i) => ({ at: ENTRY.z0 - s.z0 + 1.85 + i * 3.7, y: 0, w: 2.9, h: 3.0, depth: ENTRY.depth, reveal: 'stone', bars: { across: 2, up: 1 }, barLayer: 'darkFrame' }));
  const ground = [8.5, 28.6, 32.4, 36.2].map((at) => ({ at, y: 1.1, w: 2.3, h: 1.6, depth: 0.25, reveal: 'stone', bars: { across: 3, up: 1 }, barLayer: 'frame' }));
  const from = [s.x0, s.z0], to = [s.x0, s.z1];
  banded(b, [[0, GROUND, 'stone'], [GROUND, s.top - 0.6, 'brick'], [s.top - 0.6, s.top, 'stone']], from, to, [...upper, ...entry, ...ground]);
  stripes(b, 'stone', from, to, [0, 1, 2].map((floor) => GROUND + floor * FLOOR + 0.75), 0.25, upper);
  // Low tiled hip roof with broad eaves (survey: eaves 13.1 m, ridge 15.2 m)
  b.hipRoof(s.x0, s.x1, s.z0, s.z1, 13.3, 1.9, { overhang: 2.2, soffit: 'castStone', fascia: 0.3 });
  return { height: 15.2 };
}
