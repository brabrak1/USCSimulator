// Things carried or worn on top: backpacks and small accessories. Backpack
// and neck pieces become part of the chest (they move with the torso); head
// pieces become part of the head.
import * as THREE from 'three';
import { piece, box, ball, tube, shade } from './parts.js';

export const BACKPACKS = {
  // Full-size school backpack (the original)
  classic: (color) => {
    const strap = shade(color, 0.75);
    return [
      piece(box(0.29, 0.37, 0.14, 0.05), color, [0, 0.235, -0.185]),
      piece(box(0.21, 0.15, 0.04, 0.015), shade(color, 1.25), [0, 0.15, -0.262]), // outer pocket
      piece(box(0.06, 0.02, 0.05, 0.008), strap, [0, 0.43, -0.185]), // carry handle
      ...[-1, 1].flatMap((s) => [
        piece(box(0.034, 0.36, 0.012, 0.004), strap, [s * 0.108, 0.26, 0.114]), // straps down the front
        piece(box(0.034, 0.02, 0.26, 0.006), strap, [s * 0.108, 0.452, -0.01]), // and over the shoulders
      ]),
    ];
  },
  // Smaller day pack with a rolled top
  slim: (color) => {
    const strap = shade(color, 0.72);
    return [
      piece(box(0.24, 0.3, 0.1, 0.04), color, [0, 0.25, -0.165]),
      piece(tube(0.03, 0.03, 0.23, 8), shade(color, 1.2), [0, 0.405, -0.165], { rotate: [0, 0, Math.PI / 2] }), // rolled top
      piece(box(0.03, 0.12, 0.012, 0.004), strap, [0, 0.33, -0.218]), // buckle strap
      ...[-1, 1].flatMap((s) => [
        piece(box(0.028, 0.34, 0.012, 0.004), strap, [s * 0.105, 0.27, 0.114]),
        piece(box(0.028, 0.02, 0.25, 0.006), strap, [s * 0.105, 0.452, -0.01]),
      ]),
    ];
  },
};

// Each accessory: { head?(hy, color), chest?(color) }
export const ACCESSORIES = {
  glasses: {
    head: (hy, color) => [
      ...[-1, 1].flatMap((s) => [
        piece(new THREE.TorusGeometry(0.018, 0.0035, 5, 12), color, [s * 0.04, hy + 0.012, 0.103]),
        piece(box(0.004, 0.006, 0.1, 0.001), color, [s * 0.088, hy + 0.016, 0.05], { rotate: [0, s * 0.16, 0] }), // arm over the ear
      ]),
      piece(box(0.022, 0.005, 0.004, 0.001), color, [0, hy + 0.016, 0.104]),
    ],
  },
  // Baseball cap, worn over short or tied-back hair
  cap: {
    head: (hy, color) => [
      piece(new THREE.SphereGeometry(0.127, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.47), color, [0, hy + 0.028, -0.01], { scale: [0.99, 1.04, 1.06], rotate: [-0.12, 0, 0] }),
      piece(tube(0.078, 0.078, 0.012, 12), shade(color, 0.85), [0, hy + 0.062, 0.125], { scale: [1, 1, 1.15], rotate: [0.12, 0, 0] }), // brim
      piece(ball(0.012), shade(color, 0.8), [0, hy + 0.162, -0.012]), // button on top
    ],
  },
  // Headphones resting around the neck
  headphones: {
    chest: (color) => [
      piece(new THREE.TorusGeometry(0.082, 0.011, 5, 14, Math.PI * 1.25), color, [0, 0.452, -0.012], { rotate: [Math.PI / 2, 0, Math.PI * 0.875 + Math.PI / 2] }),
      ...[-1, 1].map((s) => piece(tube(0.032, 0.032, 0.03, 10), shade(color, 1.3), [s * 0.07, 0.43, 0.058], { rotate: [0.3, 0, Math.PI / 2 + s * 0.5] })),
    ],
  },
};
