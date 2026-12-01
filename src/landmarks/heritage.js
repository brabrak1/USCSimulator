// Heritage Hall (USC code HER), home of USC athletics (1971).
// Built from photographs (see LANDMARKS.md): salmon brick walls set back
// behind a ring of tall, slender, pale concrete arches that run straight up
// into a thick flat roof with rounded corners. The middle of the long east
// side is a two-story glass wall, the main entrance.
// Walls follow the USC footprint; the roof follows OpenStreetMap's outline,
// which is 13.0 m high there. The arcade is confirmed on the entrance and
// courtyard sides and assumed on the two short ends.
import { Builder, rectangle } from './kit.js';
import { wall, row } from './kit-walls.js';

// Local (0, 0): middle of the long entrance side, level with the end blocks
const PLACE = { x: -117.54, z: -211.91, angle: 1.0794 };

const ROOF = { x0: -35.7, x1: 36.1, z0: -33.3, z1: 2.9, corner: 3.2, bottom: 11.6, top: 13 };
const ARCADE = { x0: -34.6, x1: 35.0, z0: -32.2, z1: 1.8, thick: 0.5 };
const END = { inner: 15.2, outer: 32.3, back: -29.5 }; // the two end blocks
const BAR = { front: -6.9, back: -22.7 }; // the narrower middle

// A rectangle with rounded corners, as [[x, z], ...]
function rounded({ x0, x1, z0, z1, corner }) {
  const points = [];
  const centers = [[x1 - corner, z1 - corner, 0], [x0 + corner, z1 - corner, 1], [x0 + corner, z0 + corner, 2], [x1 - corner, z0 + corner, 3]];
  for (const [cx, cz, quarter] of centers) {
    for (let i = 0; i <= 4; i++) {
      const a = (quarter + i / 4) * (Math.PI / 2);
      points.push([cx + Math.cos(a) * corner, cz + Math.sin(a) * corner]);
    }
  }
  return points;
}

function buildArcade(b) {
  const { x0, x1, z0, z1, thick } = ARCADE;
  const sides = [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]];
  for (const [from, to] of sides) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const count = Math.round(length / 3.87);
    const pitch = length / count;
    const arches = row(count, 0, length, { y: 0, w: pitch - 0.55, h: ROOF.bottom - 0.5, arch: 'round', depth: thick, fill: null, reveal: 'white' });
    wall(b, 'white', from, to, 0, ROOF.bottom, arches);
    // The inside face of the same arches: the same wall seen from behind
    const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length;
    const back = (p) => [p[0] + dz * thick, p[1] - dx * thick]; // moved inward by the wall's thickness
    wall(b, 'white', back(to), back(from), 0, ROOF.bottom, arches.map((o) => ({ ...o, depth: 0.01 })));
  }
}

function buildWalls(b) {
  const top = ROOF.bottom;
  const { inner, outer, back } = END;
  const windows = (length) => row(Math.max(1, Math.round(length / 4)), 1, length - 1, { y: 6.6, w: 1.6, h: 2.6, depth: 0.25, fill: 'glassLight', barLayer: 'darkFrame', bars: { across: 2, up: 1 } });
  // End blocks
  for (const side of [-1, 1]) {
    const a = side * inner, c = side * outer;
    const [x0, x1] = [Math.min(a, c), Math.max(a, c)];
    wall(b, 'brick', [x0, 0], [x1, 0], 0, top);
    wall(b, 'brick', [x1, back], [x0, back], 0, top);
    wall(b, 'brick', [x1, 0], [x1, back], 0, top, side > 0 ? windows(-back) : []);
    wall(b, 'brick', [x0, back], [x0, 0], 0, top, side < 0 ? windows(-back) : []);
  }
  // Middle: the glass entrance wall behind the five center arches, brick either side
  const width = inner * 2;
  const glass = { at: inner, y: 0, w: 19, h: 9.6, depth: 0.3, fill: 'glassLight', reveal: 'darkFrame', bars: { across: 10, up: 3 }, barLayer: 'darkFrame' };
  wall(b, 'brick', [-inner, BAR.front], [inner, BAR.front], 0, top, [glass]);
  b.box('darkFrame', -1.6, 1.6, 0, 2.6, BAR.front - 0.25, BAR.front - 0.15, { skip: 'back top' }); // doors
  // Courtyard side: glazing behind several arches
  wall(b, 'brick', [inner, BAR.back], [-inner, BAR.back], 0, top, row(4, 3, width - 3, { y: 0, w: 3.2, h: 6.4, depth: 0.3, fill: 'glassLight', bars: { across: 2, up: 2 }, barLayer: 'darkFrame' }));
  // Lettering: small dark metal letters on the brick, near the entrance corner
  b.sign('HERITAGE HALL', [inner + 2, 0], [inner + 11, 0], 4.6, 5.5, '#2B2622');
}

// The two smaller buildings that share Heritage Hall's code: plain brick
function buildAnnexes(layers, record, index) {
  const b = new Builder(layers, { x: 0, z: 0, angle: 0 }, index);
  record.polygons.slice(1).forEach(([outer], i) => {
    const points = outer.map((p) => [p.x, p.z]);
    b.prism('brick', points, 0, i === 0 ? 4.7 : 6.7, { capLayer: 'gravel' });
  });
}

export function buildHeritage({ layers, record, index }) {
  const b = new Builder(layers, PLACE, index);
  buildWalls(b);
  buildArcade(b);
  // Roof: thick pale slab with rounded corners, overhanging the arcade
  const outline = rounded(ROOF);
  b.prism('white', outline, ROOF.bottom, ROOF.top, { capLayer: 'gravel' });
  b.flat('white', outline, ROOF.bottom, -1);
  buildAnnexes(layers, record, index);
  return { height: ROOF.top };
}
