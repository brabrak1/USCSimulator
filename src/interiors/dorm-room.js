// One bedroom of a residence hall, after USC Housing's drawings of the double
// and the single (reference/floor-plans/_housing-units): wardrobes along the
// hall wall, beds with their heads at the window, a desk at the foot of each,
// the refrigerator between them. The bedding, posters and rugs are made up.
import { PICTURES } from './textures.js';
import { bed, desk, chair } from './furniture.js';
import { LIGHT, STEEL, WHITE } from './kit.js';

// Everything a room can be dressed in; each room takes the next one
const STYLES = [
  { blanket: '#9a9a9a', pillow: '#b8402f', accent: '#5a9a48', poster: 'city', rug: null },
  { blanket: '#990000', pillow: '#ffcc00', accent: '#ffcc00', poster: 'fightOn', rug: '#a3201c' },
  { blanket: '#58b7ad', pillow: '#e8d24a', accent: '#d9487d', poster: 'photos', rug: '#e9e2d2', lights: true },
  { blanket: '#2f4a6d', pillow: '#e6e2d8', accent: '#3f86a0', poster: 'wave', rug: '#5b7f95' },
  { blanket: '#e5b8b0', pillow: '#c96b5f', accent: '#5a9a48', poster: 'flowers', rug: '#f0dcd2', lights: true },
  { blanket: '#3d3d42', pillow: '#d8573c', accent: '#d8573c', poster: 'sun', rug: '#55565c' },
  { blanket: '#6f8a5b', pillow: '#f0e6c8', accent: '#3e7a3c', poster: 'photos', rug: '#c9bd96', lights: true },
];

// r: { side: which way the room lies from the hall along x (1 or -1), hall: x of its face of the hall wall, window: x of the
//   outside wall's inner face, z0, z1, flip: the door is at the z1 end, wall: thickness of the hall wall, y: floor,
//   height: floor to ceiling, index: into the plan's `rooms` (and what it is dressed in), single: one bed }
// Its doorway (1.0 x 2.1, its middle 0.8 from the end) is cut by the building's own hall wall.
export function dormRoom({ b, placer, windowOn }, r) {
  const { index, hall, y, height, single } = r;
  // a runs from the hall wall to the window and c from the door's side wall to the other
  const s = STYLES[index % STYLES.length], other = STYLES[(index * 3 + 4) % STYLES.length];
  const depth = Math.abs(r.window - hall), W = r.z1 - r.z0;
  const map = (a, c) => [hall + r.side * a, r.flip ? r.z1 - c : r.z0 + c];
  const put = placer(map, y), across = placer((a, c) => map(c, a), y); // across: the same room, turned a quarter
  const picture = (cell, a, up, c, da, dc, w, h) => { const [x, z] = map(a, c); b.picture(cell, x, y + up, z, da * r.side, r.flip ? -dc : dc, w, h); };
  // The door stands open against the side wall; its number is beside it in the hall
  put('wood', 0.02, 0.98, 0, 2.08, 0.24, 0.285, '#b98548'); put('plain', 0.86, 0.92, 0.98, 1.04, 0.285, 0.34, STEEL);
  const [, dz] = map(0, 1.52);
  b.picture(PICTURES.room(index), hall - r.side * (r.wall + 0.02), y + 1.55, dz, -r.side, 0, 0.3, 0.3);
  // Wardrobes and cupboards the rest of the way along the hall wall
  put('wood', 0, 0.6, 0, 2.35, 1.5, W, '#dcae6c'); put.block(0, 0.6, 0, 2.35, 1.5, W);
  const doors = 4, each = (W - 1.5) / doors;
  for (let i = 0; i < doors; i++) {
    if (i) put('plain', 0.6, 0.604, 0.05, 2.3, 1.5 + i * each - 0.006, 1.5 + i * each + 0.006, '#7d5a30');
    put('plain', 0.6, 0.62, 1.1, 1.2, 1.5 + i * each + (i % 2 ? 0.05 : each - 0.07), 1.5 + i * each + (i % 2 ? 0.07 : each - 0.05), STEEL);
  }
  put('plain', 0.6, 0.604, 1.75, 1.76, 1.5, W, '#7d5a30');
  // The window
  const [wx, wz] = map(depth, W / 2);
  windowOn(wx, wz, -r.side, 0, 2.3, y + 0.95, y + 2.35, { across: 2, color: '#4a4d52' });
  put('plain', depth - 0.05, depth, 0.85, 0.92, W / 2 - 1.2, W / 2 + 1.2, WHITE);
  put('plain', depth / 2 - 0.3, depth / 2 + 0.3, height - 0.02, height, W / 2 - 0.3, W / 2 + 0.3, LIGHT, { glow: true });
  const fridge = (a, c, p = put) => { p('plain', a - 0.27, a + 0.27, 0.02, 0.85, c - 0.27, c + 0.27, '#2b2d31'); p('plain', a - 0.24, a + 0.24, 0.85, 1.12, c - 0.25, c + 0.25, '#3b3e43'); p.block(a - 0.27, a + 0.27, 0, 1.12, c - 0.27, c + 0.27); };
  const twinkle = (c, dc) => { for (let i = 0; i < 16; i++) put('plain', depth - 2.6 + i * 0.16, depth - 2.57 + i * 0.16, 2.2 - 0.12 * Math.sin((i % 5) * 0.628), 2.23 - 0.12 * Math.sin((i % 5) * 0.628), c, c + dc * 0.03, '#ffe7a3', { glow: true }); };
  if (single) {
    bed(across, 2.12, 0.06, depth - 0.04, depth - 1.0, s); put.block(depth - 1.0, depth, 0, 0.78, 0, 2.12);
    desk(across, W - 0.68, W - 0.02, 1.3, 2.5, s); put.block(1.3, 2.5, 0, 1.16, W - 0.68, W);
    chair(across, W - 0.95, 1.9, { facing: 1 }); put.block(1.7, 2.1, 0, 0.85, W - 1.14, W - 0.76);
    put('wood', 3.1, 4.1, 0, 0.8, W - 0.5, W, '#d9a862'); for (const y of [0.27, 0.53]) put('plain', 3.12, 4.08, y, y + 0.012, W - 0.505, W - 0.5, '#7d5a30'); put.block(3.1, 4.1, 0, 0.8, W - 0.5, W);
    put('plain', 3.5, 3.7, 0.8, 0.95, W - 0.35, W - 0.15, s.accent);
    fridge(2.0, 0.3);
    picture(PICTURES[s.poster], 2.6, 1.6, W - 0.015, 0, -1, PICTURES[s.poster][2] - PICTURES[s.poster][0] > 0.2 ? 1.3 : 0.7, 0.7);
    picture(PICTURES[other.poster], 3.3, 1.65, 0.015, 0, 1, PICTURES[other.poster][2] - PICTURES[other.poster][0] > 0.2 ? 1.3 : 0.7, 0.7);
    if (s.lights) twinkle(W, -1);
  } else {
    for (const [near, far, style] of [[0.03, 0.98, s], [W - 0.03, W - 0.98, other]]) {
      const lo = Math.min(near, far), hi = Math.max(near, far), dc = Math.sign(far - near);
      bed(put, depth - 2.1, depth - 0.06, near, far, style); put.block(depth - 2.12, depth, 0, 0.78, lo, hi);
      desk(put, depth - 2.78, depth - 2.12, near, far + dc * 0.05, { accent: style.accent }); put.block(depth - 2.78, depth - 2.12, 0, 1.16, lo, hi);
      const c = near + dc * 0.45; chair(put, depth - 3.02, c, { facing: 1 }); put.block(depth - 3.2, depth - 2.85, 0, 0.85, c - 0.18, c + 0.18);
      const cell = PICTURES[style.poster], broad = cell[2] - cell[0] > 0.2;
      picture(cell, depth - 1.3, 1.65, near - dc * 0.015, 0, dc, broad ? 1.4 : 0.75, broad ? 0.7 : 0.75);
      if (style.lights) twinkle(near - dc * 0.03, dc);
    }
    fridge(depth - 0.32, W / 2);
  }
  if (s.rug) put('carpet', depth - 2.7, depth - 1.1, 0.006, 0.02, W / 2 - 0.62, W / 2 + 0.62, s.rug);
}
