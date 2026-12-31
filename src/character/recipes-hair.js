// Hairstyles. Each is a recipe: given the height of the head's middle (hy)
// and a hair color, it returns the pieces of hair, which become part of the
// head and move with it. All sit on the same head (face.js), so any hairstyle
// fits any character. Hair stays above the eyebrows in front.
// The first piece is the close layer over the skull, which fits under a hat;
// pieces marked `crown` are on top or over the forehead and are left out under one.
import { piece, ball, loft, shell, lock, torus, shade } from './parts.js';

const TAU = Math.PI * 2, H = Math.PI / 2;
const lift = (sections, hy) => sections.map(([y, ...rest]) => [y + hy, ...rest]);

// The close layer: round the back and sides from `low` up, open at the face from angle `open`
const back = (hy, c, { low = -0.05, open = 1.12, by = 0 } = {}) => piece(shell(lift([[low, 0.118 + by, 0.122 + by, -0.012], [0.01, 0.13 + by, 0.137 + by, -0.008], [0.075, 0.134 + by, 0.142 + by, -0.006], [0.14, 0.108 + by, 0.118 + by, -0.008], [0.186, 0.03, 0.035, -0.012]], hy), open, TAU - open, 0.018, { seg: 18 }), c);
// Over the top, down to the hairline
const top = (hy, c, { by = 0, front = 0.1, z = 0.002 } = {}) => piece(loft(lift([[front, 0.122 + by, 0.131 + by, z], [0.14, 0.114 + by, 0.123 + by, z - 0.002], [0.178, 0.075 + by, 0.082 + by, z - 0.006], [0.2 + by, 0.008, 0.008, z - 0.01]], hy), { seg: 18 }), c, [0, 0, 0], { crown: true });
// Locks over the forehead: [x, y, tilt toward +x, length, width]
const fringe = (hy, c, list) => list.map(([x, y, tilt, long = 0.075, wide = 0.026]) => piece(lock(long, wide, 0.017), c, [x, hy + y, 0.138 - x * x * 3.2 - Math.max(0, y - 0.1) * 0.35], { rotate: [0.12, x * 2.2, tilt], crown: true }));
const strands = (c, amount) => shade(c, amount);

export const HAIR = {
  // Short, straight, swept to one side (the original player haircut)
  'short-swept': (hy, c) => [
    back(hy, c),
    top(hy, c, { by: 0.004 }),
    piece(loft([[0, 0.06, 0.05], [0.03, 0.085, 0.07], [0.055, 0.07, 0.055], [0.068, 0.02, 0.02]], { seg: 12 }), c, [0.012, hy + 0.135, 0.045], { rotate: [0.35, 0, -0.18], crown: true }), // the volume over the forehead
    ...fringe(hy, c, [[-0.088, 0.115, 0.55, 0.06], [-0.055, 0.132, 0.95, 0.085, 0.03], [-0.012, 0.14, 1.15, 0.095, 0.03], [0.035, 0.138, 1.2, 0.085, 0.028]]),
    ...[[-0.04, 0.198, -0.03], [0.03, 0.2, -0.05]].map(([x, y, z]) => piece(lock(0.08, 0.026, 0.014), strands(c, 1.25), [x, hy + y, z], { rotate: [-1.25, 0.2, 0.2], crown: true, ink: false })),
  ],
  // Very short all over
  buzz: (hy, c) => [
    back(hy, shade(c, 1.15), { by: -0.008, low: -0.03 }),
    top(hy, shade(c, 1.15), { by: -0.007, front: 0.098 }),
  ],
  // Short and curly: a close layer with tight curls over the top
  'short-curly': (hy, c) => {
    const curls = [];
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4, t = i / 17, w = Math.sqrt(1 - (t * 0.95) ** 2) * 0.122;
      curls.push(piece(ball(0.04, 8), i % 3 ? c : shade(c, 1.2), [Math.sin(a) * w, hy + 0.105 + (1 - Math.sqrt(1 - (1 - t) * 0)) + t * 0.085, Math.cos(a) * w * 1.04 - 0.004], { crown: true }));
    }
    return [back(hy, c, { by: -0.004 }), top(hy, c, { by: 0.002 }), ...curls];
  },
  // Full, rounded curls with real volume
  'curly-volume': (hy, c) => {
    const lumps = [];
    for (let i = 0; i < 26; i++) {
      const t = (i + 0.5) / 26, a = i * 2.39996, y = -0.42 + t * 1.42, w = Math.sqrt(Math.max(0, 1 - y * y));
      const x = Math.sin(a) * w, z = Math.cos(a) * w;
      if (z > 0.25 && y < 0.45) continue; // the face stays clear
      lumps.push(piece(ball(0.058, 8), i % 4 ? c : shade(c, 1.22), [x * 0.142, hy + 0.082 + y * 0.11, z * 0.142 - 0.014], { crown: y > 0.2 }));
    }
    return [back(hy, c, { by: 0.018 }), top(hy, c, { by: 0.02, front: 0.108 }), ...lumps];
  },
  // Medium length, wavy, ending near the jaw
  'medium-wavy': (hy, c) => {
    const ends = [];
    for (let i = 0; i < 9; i++) { const a = 1.15 + (i / 8) * (TAU - 2.3); ends.push(piece(lock(0.085, 0.036, 0.024), i % 3 ? c : shade(c, 1.18), [Math.sin(a) * 0.138, hy - 0.075, Math.cos(a) * 0.138 - 0.012], { rotate: [Math.cos(a) * -0.45, a, Math.sin(a) * 0.45] })); }
    return [
      piece(shell(lift([[-0.1, 0.142, 0.138, -0.014], [-0.04, 0.136, 0.138, -0.012], [0.03, 0.142, 0.147, -0.008], [0.09, 0.138, 0.147, -0.006], [0.145, 0.108, 0.118, -0.008], [0.186, 0.03, 0.035, -0.012]], hy), 1.02, TAU - 1.02, 0.022, { seg: 20 }), c),
      top(hy, c, { by: 0.008 }),
      ...ends,
      ...fringe(hy, c, [[-0.03, 0.145, -0.95, 0.1, 0.03], [-0.075, 0.12, -0.5, 0.1, 0.028], [0.02, 0.146, 0.95, 0.1, 0.03], [0.07, 0.125, 0.55, 0.11, 0.028]]),
    ];
  },
  // Long and straight, past the shoulders, parted in the middle
  'long-straight': (hy, c) => [
    piece(shell(lift([[-0.31, 0.105, 0.07, -0.105], [-0.2, 0.128, 0.095, -0.075], [-0.1, 0.136, 0.125, -0.03], [0.02, 0.14, 0.146, -0.01], [0.09, 0.137, 0.146, -0.006], [0.145, 0.107, 0.117, -0.008], [0.186, 0.03, 0.035, -0.012]], hy), 1.25, TAU - 1.25, 0.024, { seg: 20 }), c),
    top(hy, c, { by: 0.007 }),
    ...[-1, 1].map((s) => piece(loft([[-0.3, 0.004], [-0.24, 0.022, 0.016], [-0.1, 0.03, 0.022], [0, 0.03, 0.022], [0.09, 0.02, 0.016], [0.12, 0.005]], { seg: 8 }), c, [s * 0.122, hy - 0.015, 0.05], { rotate: [0.04, s * 0.9, s * 0.02] })), // the front strands
    ...fringe(hy, c, [[-0.03, 0.148, -1.05, 0.11, 0.032], [-0.078, 0.122, -0.45, 0.1, 0.026], [0.03, 0.148, 1.05, 0.11, 0.032], [0.078, 0.122, 0.45, 0.1, 0.026]]),
    ...[-0.05, 0.045].map((x) => piece(loft([[-0.3, 0.003], [-0.15, 0.012, 0.004], [0.05, 0.012, 0.004], [0.1, 0.003]], { seg: 6, sub: 1 }), shade(c, 1.3), [x, hy - 0.02, -0.158], { ink: false, rotate: [-0.02, 0, 0] })), // a sheen down the back
  ],
  // Tied back in a ponytail
  ponytail: (hy, c) => [
    back(hy, c, { by: 0.001, open: 1.05 }),
    top(hy, c, { by: 0.004, front: 0.102 }),
    piece(torus(0.032, 0.012, TAU, 12), '#C9A227', [0, hy + 0.085, -0.158], { rotate: [0.5, 0, 0] }), // the tie
    piece(loft([[-0.27, 0.004], [-0.22, 0.03, 0.026], [-0.1, 0.05, 0.042], [-0.02, 0.044, 0.04], [0.03, 0.026, 0.026], [0.045, 0.01]], { seg: 12 }), c, [0, hy + 0.072, -0.185], { rotate: [0.14, 0, 0] }),
    ...fringe(hy, c, [[-0.05, 0.142, -0.9, 0.095, 0.026], [0.05, 0.142, 0.9, 0.095, 0.026]]),
    ...[-1, 1].map((s) => piece(lock(0.12, 0.014, 0.01), c, [s * 0.122, hy + 0.06, 0.06], { rotate: [0.05, s * 0.9, 0] })), // loose strands by the ears
  ],
  // Gathered into a bun on top
  'top-bun': (hy, c) => [
    back(hy, c, { open: 1.05 }),
    top(hy, c, { by: 0.003, front: 0.102 }),
    piece(torus(0.036, 0.012, TAU, 12), '#990000', [0, hy + 0.172, -0.036], { rotate: [H - 0.25, 0, 0], crown: true }),
    piece(loft([[-0.03, 0.03], [-0.004, 0.054], [0.026, 0.055], [0.048, 0.03], [0.055, 0.008]], { seg: 12 }), c, [0, hy + 0.193, -0.044], { rotate: [-0.25, 0, 0], crown: true }),
    ...fringe(hy, c, [[-0.045, 0.142, -0.95, 0.09, 0.024], [0.045, 0.142, 0.95, 0.09, 0.024]]),
    ...[-1, 1].map((s) => piece(lock(0.11, 0.013, 0.01), c, [s * 0.122, hy + 0.055, 0.062], { rotate: [0.05, s * 0.9, 0] })),
  ],
};
