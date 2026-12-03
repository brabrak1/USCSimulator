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

// ---------- catalog version 2 ----------
// Headwear: { recipe: (hy, color) => pieces } on the head, with any accessory above
export const HEADWEAR = {
  cap: ACCESSORIES.cap.head,
  // Knit beanie: a tall soft crown over the head and a folded, ribbed cuff
  beanie: (hy, color) => {
    const ribs = [];
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; ribs.push(piece(box(0.008, 0.046, 0.008, 0.002), shade(color, 0.86), [Math.sin(a) * 0.124, hy + 0.035, Math.cos(a) * 0.126 - 0.01], { rotate: [0.1, 0, 0] })); }
    return [
      piece(new THREE.SphereGeometry(0.125, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), color, [0, hy + 0.035, -0.012], { scale: [1, 1.22, 1.06], rotate: [-0.16, 0, 0] }),
      piece(tube(0.123, 0.121, 0.05, 14), shade(color, 0.93), [0, hy + 0.035, -0.01], { scale: [1, 1, 1.03], rotate: [-0.1, 0, 0] }), // folded cuff
      ...ribs,
      piece(box(0.035, 0.012, 0.012, 0.004), shade(color, 1.2), [0, hy + 0.04, 0.115]), // little label on the cuff
    ];
  },
  // Bucket hat: a short round crown and a brim that slopes down all round
  'bucket-hat': (hy, color) => [
    piece(tube(0.098, 0.122, 0.085, 14), color, [0, hy + 0.105, -0.012]),
    piece(new THREE.SphereGeometry(0.098, 12, 4, 0, Math.PI * 2, 0, Math.PI * 0.18), color, [0, hy + 0.135, -0.012], { scale: [1, 0.6, 1] }), // the top
    piece(tube(0.124, 0.188, 0.028, 16), shade(color, 0.9), [0, hy + 0.055, -0.01], { scale: [1, 1, 1.04] }), // brim
    piece(tube(0.1235, 0.1235, 0.014, 14), shade(color, 0.75), [0, hy + 0.075, -0.012]), // band
  ],
};

// Bags worn across the body: part of the chest, so they move with the torso
export const BAGS = {
  // Crossbody bag: a strap from the right shoulder over the chest to a small bag at the left hip
  crossbody: (color) => {
    const strap = shade(color, 0.72);
    return [
      piece(box(0.03, 0.56, 0.01, 0.003), strap, [0.01, 0.24, 0.121], { rotate: [0, 0, 0.66] }), // across the chest
      piece(box(0.03, 0.52, 0.01, 0.003), strap, [0.01, 0.24, -0.121], { rotate: [0, 0, 0.66] }), // and across the back
      piece(box(0.03, 0.012, 0.25, 0.004), strap, [-0.155, 0.455, 0], { rotate: [0, 0, 0.35] }), // over the shoulder
      piece(box(0.17, 0.125, 0.06, 0.02), color, [0.13, 0.03, 0.13], { rotate: [0, -0.35, 0] }), // the bag
      piece(box(0.172, 0.05, 0.064, 0.014), shade(color, 0.85), [0.13, 0.075, 0.132], { rotate: [0, -0.35, 0] }), // its flap
      piece(box(0.02, 0.02, 0.012, 0.004), '#C9C6BF', [0.12, 0.055, 0.168], { rotate: [0, -0.35, 0] }), // clasp
    ];
  },
};
