// Hairstyles. Each is a recipe: given the height of the head's middle (hy)
// and a hair color, it returns the pieces of hair, which become part of the
// head and move with it. All sit on the same head, so any hairstyle fits any
// character. Hair stays above the eyebrows in front.
import * as THREE from 'three';
import { piece, box, ball, shade } from './parts.js';

// The close-fitting layer of hair over the skull, tipped back off the forehead
const cap = (hy, color, { cover = 0.56, tilt = 0.5, size = 0.117 } = {}) =>
  piece(new THREE.SphereGeometry(size, 12, 6, 0, Math.PI * 2, 0, Math.PI * cover), color, [0, hy + 0.012, -0.012], { scale: [0.97, 1.08, 1.04], rotate: [-tilt, 0, 0] });
const fringe = (hy, color, spots) => spots.map(([x, tilt, drop = 0]) => piece(box(0.05, 0.035, 0.07, 0.012), color, [x * 0.92, hy + 0.09 - drop, 0.076], { rotate: [0.5, 0, tilt] }));
const nape = (hy, color) => piece(box(0.14, 0.07, 0.04, 0.015), color, [0, hy - 0.045, -0.086], { rotate: [0.25, 0, 0] });

export const HAIR = {
  // Short, straight, swept to one side (the original player haircut)
  'short-swept': (hy, c) => [
    cap(hy, c),
    piece(ball(0.085), c, [0.004, hy + 0.092, -0.004], { scale: [1.05, 0.5, 1.15] }),
    ...fringe(hy, c, [[-0.05, 0.3], [0, -0.1], [0.05, -0.35], [0.085, -0.5]]),
    nape(hy, c),
  ],
  // Very short all over
  buzz: (hy, c) => [
    cap(hy, shade(c, 1.12), { cover: 0.5, tilt: 0.42, size: 0.1125 }),
    piece(box(0.13, 0.05, 0.03, 0.012), shade(c, 1.12), [0, hy - 0.03, -0.088], { rotate: [0.25, 0, 0] }),
  ],
  // Short and curly: a close layer with tight curls over the top and sides
  'short-curly': (hy, c) => {
    const curls = [piece(ball(0.045), c, [0, hy + 0.118, -0.005])];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; curls.push(piece(ball(0.04), i % 2 ? shade(c, 1.12) : c, [Math.sin(a) * 0.062, hy + 0.098, Math.cos(a) * 0.066 - 0.008])); }
    for (let i = 0; i < 9; i++) { const a = Math.PI * 0.42 + (i / 8) * Math.PI * 1.16; curls.push(piece(ball(0.037), i % 2 ? c : shade(c, 1.12), [Math.sin(a) * 0.098, hy + 0.045, Math.cos(a) * 0.1 - 0.012])); }
    return [cap(hy, c, { cover: 0.52, tilt: 0.45 }), ...curls, nape(hy, c)];
  },
  // Full, rounded curls with real volume
  'curly-volume': (hy, c) => {
    const lumps = [
      piece(ball(0.125), c, [0, hy + 0.1, -0.012], { scale: [1.12, 0.8, 1.1] }),
      piece(ball(0.1), c, [0, hy + 0.025, -0.085], { scale: [1.15, 1.05, 0.85] }),
      ...[-1, 1].map((s) => piece(ball(0.078), c, [s * 0.1, hy + 0.035, -0.03], { scale: [0.8, 1.1, 1.05] })),
    ];
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; lumps.push(piece(ball(0.046), i % 2 ? shade(c, 1.14) : c, [Math.sin(a) * 0.118, hy + 0.115 + 0.02 * Math.cos(a * 2), Math.cos(a) * 0.112 - 0.016])); }
    return lumps;
  },
  // Medium length, wavy, ending near the jaw
  'medium-wavy': (hy, c) => {
    const waves = [];
    for (let i = 0; i < 7; i++) { const a = Math.PI * 0.5 + (i / 6) * Math.PI; waves.push(piece(ball(0.04), i % 2 ? shade(c, 1.1) : c, [Math.sin(a) * 0.108, hy - 0.115 + 0.012 * (i % 2), Math.cos(a) * 0.1 - 0.02])); }
    return [
      cap(hy, c, { cover: 0.58, tilt: 0.38 }),
      piece(ball(0.085), c, [0, hy + 0.094, -0.006], { scale: [1.08, 0.5, 1.15] }),
      ...[-1, 1].map((s) => piece(box(0.045, 0.19, 0.135, 0.02), c, [s * 0.098, hy - 0.03, -0.014])),
      piece(box(0.2, 0.2, 0.07, 0.03), c, [0, hy - 0.04, -0.086]),
      ...waves,
      ...fringe(hy, c, [[-0.055, 0.45, 0.004], [0.0, 0.2], [0.06, -0.4, 0.004]]),
    ];
  },
  // Long and straight, past the shoulders, parted in the middle
  'long-straight': (hy, c) => [
    cap(hy, c, { cover: 0.58, tilt: 0.36 }),
    piece(ball(0.085), c, [0, hy + 0.094, -0.006], { scale: [1.08, 0.5, 1.15] }),
    ...[-1, 1].map((s) => piece(box(0.04, 0.3, 0.11, 0.018), c, [s * 0.101, hy - 0.085, -0.012])),
    piece(box(0.205, 0.37, 0.05, 0.022), c, [0, hy - 0.115, -0.097]),
    piece(box(0.19, 0.06, 0.04, 0.015), shade(c, 0.9), [0, hy - 0.29, -0.097]),
    ...[-1, 1].map((s) => piece(box(0.07, 0.03, 0.07, 0.012), c, [s * 0.045, hy + 0.092, 0.07], { rotate: [0.55, 0, s * -0.45] })),
  ],
  // Tied back in a ponytail
  ponytail: (hy, c) => [
    cap(hy, c, { cover: 0.57, tilt: 0.42 }),
    piece(ball(0.085), c, [0, hy + 0.09, -0.01], { scale: [1.04, 0.48, 1.12] }),
    piece(ball(0.03), shade(c, 0.8), [0, hy + 0.04, -0.118]), // the tie
    piece(box(0.066, 0.21, 0.06, 0.028), c, [0, hy - 0.06, -0.146], { rotate: [0.16, 0, 0] }),
    piece(ball(0.034), c, [0, hy - 0.16, -0.163]),
    ...fringe(hy, c, [[-0.045, 0.35, 0.006], [0.045, -0.35, 0.006]]),
    nape(hy, c),
  ],
  // Gathered into a bun on top
  'top-bun': (hy, c) => [
    cap(hy, c, { cover: 0.56, tilt: 0.44 }),
    piece(ball(0.085), c, [0, hy + 0.088, -0.01], { scale: [1.04, 0.46, 1.12] }),
    piece(ball(0.056), c, [0, hy + 0.158, -0.04], { scale: [1.05, 0.9, 1.05] }),
    piece(ball(0.03), shade(c, 0.82), [0, hy + 0.118, -0.036], { scale: [1.3, 0.5, 1.3] }),
    nape(hy, c),
  ],
};
