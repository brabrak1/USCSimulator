// The sculptures on the lawn east of Iovine and Young Hall: a wide steel cone
// standing on its point, a mirror-steel ball, a tall dark leaning stone, and a
// grey boulder.
// Positions, widths and heights are measured from one Look Around panorama (stop 318,
// on flat ground, good to about half a meter); stop 104, from the other
// side, puts the tall stone within about a meter of the same spot. How deep
// the stone and the boulder are, away from that camera, is a guess.
import { Builder, circle } from './kit.js';

// Local x runs to the right as seen from stop 318, z back toward it
const FACING = (82.5 * Math.PI) / 180;
const CONE = { x: -228.7, z: 231.2, r: 1.8, top: 1.28 };
const BALL = { x: -233.1, z: 228.0, r: 0.85 };
const STONE = { x: -229.4, z: 222.3 };
const BOULDER = { x: -222.9, z: 224.6 };

// The tall stone's outline in the photograph: height, left and right edge.
// Its left side is nearly upright and its right side slopes in.
const STONE_OUTLINE = [[0, -0.98, 0.98], [0.7, -0.97, 0.73], [1.32, -0.96, 0.51], [2.35, -0.87, 0.2], [2.85, -0.79, -0.01], [3.1, -0.65, -0.16], [3.2, -0.5, -0.3]];
// The boulder: height, half width, half depth, shift
const BOULDER_OUTLINE = [[0, 0.88, 0.6, 0], [0.3, 0.94, 0.66, 0.02], [0.6, 0.8, 0.55, -0.04], [0.8, 0.5, 0.34, -0.08], [0.85, 0.28, 0.18, -0.06]];

const oval = (cx, halfX, halfZ, y, sides, rough = 0) => circle(0, 0, 1, sides).map(([x, z], i) => { const r = 1 + rough * Math.sin(i * 2.3 + 1); return [cx + x * halfX * r, y, z * halfZ * r]; });
// Rings of points, one above the other, skinned into one closed shape
function stack(b, layer, rings) {
  for (let i = 0; i + 1 < rings.length; i++) b.loft(layer, rings[i], rings[i + 1]);
  const last = rings[rings.length - 1];
  b.flat(layer, last.map(([x, , z]) => [x, z]), last[0][1]);
}

function buildSculptures({ layers, index }) {
  const place = ({ x, z }) => new Builder(layers, { x, z, angle: FACING }, index);
  const solid = (b, ring, top) => Object.assign(ring.map(([x, , z]) => b.toScene(x, z)), { y0: -Infinity, y1: top });

  const cone = place(CONE);
  cone.cylinder('coneSteel', 0, 0, 0.12, 0, CONE.top - 0.06, { sides: 28, r1: CONE.r, cap: false });
  cone.cylinder('coneSteel', 0, 0, CONE.r, CONE.top - 0.06, CONE.top, { sides: 28 });

  const ball = place(BALL), rings = 12;
  stack(ball, 'steel', Array.from({ length: rings - 1 }, (_, i) => { const a = (Math.PI * (i + 1)) / rings; return oval(0, BALL.r * Math.sin(a), BALL.r * Math.sin(a), BALL.r * (1 - Math.cos(a)), 24); }));

  const stone = place(STONE), half = (l, r) => (r - l) / 2;
  stack(stone, 'sculptureStone', STONE_OUTLINE.map(([y, l, r]) => oval((l + r) / 2, half(l, r), half(l, r) * 0.65, y, 16)));

  const boulder = place(BOULDER);
  stack(boulder, 'granite', BOULDER_OUTLINE.map(([y, w, d, shift]) => oval(shift, w, d, y, 9, 0.07)));

  return {
    height: STONE_OUTLINE[STONE_OUTLINE.length - 1][0],
    collision: [
      solid(cone, oval(0, CONE.r, CONE.r, 0, 14), CONE.top), // its rim: the player walks into it at waist height
      solid(ball, oval(0, BALL.r, BALL.r, 0, 12), BALL.r * 2),
      solid(stone, oval(0, 0.98, 0.64, 0, 12), 3.2),
      solid(boulder, oval(0, 0.94, 0.66, 0, 9), 0.85),
    ],
  };
}

export const GARDEN_SCULPTURE_SITES = [{ id: 'landmark/iovine-young-sculptures', name: 'Sculptures east of Iovine and Young Hall', build: buildSculptures }];
