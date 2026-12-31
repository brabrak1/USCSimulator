// Things carried or worn on top: backpacks and small accessories. Backpack
// and neck pieces become part of the chest (they move with the torso); head
// pieces become part of the head.
import { piece, box, roundBox, ball, tube, torus, bar, loft, shell, ribbon, skinDepth, shade } from './parts.js';
import { faceDepth } from './face.js';

const TAU = Math.PI * 2, H = Math.PI / 2;

// A shoulder strap: up the front of the chest (skin: the top's surface), over the shoulder, down the back
function strap(skin, x, wide, color) {
  const out = 0.009, points = [];
  for (const y of [0.03, 0.12, 0.21, 0.29, 0.35, 0.39]) points.push([y, skinDepth(skin, x, y) + out]);
  points.push([0.442, 0.045], [0.456, 0.0], [0.442, -0.05]);
  for (const y of [0.39, 0.33]) points.push([y, -skinDepth(skin, x, y) - out]);
  return [-1, 1].map((s) => piece(ribbon(points, wide, 0.012), color, [s * x, 0, 0]));
}

export const BACKPACKS = {
  // Full-size school backpack (the original)
  classic: (color, skin) => {
    const dark = shade(color, 0.7), light = shade(color, 1.3);
    return [
      piece(loft([[0.01, 0.11, 0.05, 0, 3], [0.05, 0.145, 0.076, 0, 3.2], [0.2, 0.15, 0.08, 0, 3.2], [0.34, 0.14, 0.072, 0.006, 3], [0.41, 0.105, 0.05, 0.018, 2.6], [0.435, 0.04, 0.02, 0.024, 2]], { seg: 18 }), color, [0, 0, -0.212]),
      piece(loft([[0, 0.08, 0.02, 0, 3], [0.03, 0.108, 0.034, 0, 3], [0.12, 0.108, 0.034, 0, 3], [0.155, 0.08, 0.02, 0, 3]], { seg: 14 }), light, [0, 0.055, -0.286]), // outer pocket
      piece(bar(0.17, 0.006, 0.004), dark, [0, 0.175, -0.3215], { ink: false }), // its zip
      piece(torus(0.105, 0.0045, 2.6, 12), dark, [0, 0.265, -0.29], { rotate: [-0.05, 0, 0.27], ink: false }), // the main zip, over the top
      piece(torus(0.024, 0.007, Math.PI, 8), dark, [0, 0.425, -0.2]), // carry handle
      ...[-1, 1].map((s) => piece(roundBox(0.03, 0.1, 0.075, 0.012), shade(color, 0.82), [s * 0.15, 0.1, -0.21])), // side pockets
      ...strap(skin, 0.112, 0.036, dark),
    ];
  },
  // Smaller day pack with a rolled top
  slim: (color, skin) => {
    const dark = shade(color, 0.68);
    return [
      piece(loft([[0.05, 0.09, 0.036, 0, 3], [0.08, 0.118, 0.056, 0, 3.4], [0.36, 0.122, 0.054, 0.004, 3.4], [0.385, 0.11, 0.04, 0.006, 3]], { seg: 16 }), color, [0, 0, -0.192]),
      piece(tube(0.034, 0.034, 0.24, 12), shade(color, 1.22), [0, 0.395, -0.19], { rotate: [0, 0, H] }), // rolled top
      ...[-1, 1].flatMap((s) => [
        piece(roundBox(0.024, 0.2, 0.012, 0.004), dark, [s * 0.06, 0.29, -0.25], { ink: false }), // buckle straps
        piece(roundBox(0.03, 0.026, 0.016, 0.005), '#C9C6BF', [s * 0.06, 0.24, -0.253], { ink: false }),
      ]),
      ...strap(skin, 0.108, 0.03, dark),
    ];
  },
};

const cap = (hy, color) => [
  piece(loft([[0.072, 0.146, 0.156, -0.004], [0.115, 0.146, 0.156, -0.005], [0.165, 0.118, 0.127, -0.008], [0.202, 0.06, 0.065, -0.01], [0.214, 0.008, 0.008, -0.01]], { seg: 18 }), color, [0, hy, 0]),
  piece(loft([[0, 0.092, 0.115, 0, 2.5], [0.006, 0.094, 0.118, 0, 2.5], [0.012, 0.09, 0.113, 0, 2.5]], { seg: 18, sub: 1 }), shade(color, 0.82), [0, hy + 0.083, 0.155], { rotate: [0.2, 0, 0] }), // brim
  piece(ball(0.013, 8), shade(color, 0.75), [0, hy + 0.217, -0.01], { ink: false }), // button on top
  ...[0, H].map((a) => piece(torus(0.1485, 0.0025, Math.PI, 14), shade(color, 0.6), [0, hy + 0.072, -0.006], { rotate: [0, a, 0], scale: [a ? 1.05 : 1, 0.965, 1], ink: false })), // seams
  piece(roundBox(0.05, 0.04, 0.012, 0.006), '#F1EEE8', [0, hy + 0.135, 0.137], { rotate: [-0.42, 0, 0], ink: false }), // front badge
];

// Each accessory: { head?(hy, color), chest?(color) }
export const ACCESSORIES = {
  glasses: {
    head: (hy, color) => [
      ...[-1, 1].flatMap((s) => [
        piece(torus(0.032, 0.0042, TAU, 16), color, [s * 0.047, hy + 0.013, faceDepth(0.047, 0.013) + 0.013], { rotate: [0, s * 0.24, 0], ink: false }),
        piece(bar(0.005, 0.008, 0.13), color, [s * 0.108, hy + 0.02, 0.05], { rotate: [0, s * -0.36, 0], ink: false }), // arm over the ear
      ]),
      piece(bar(0.026, 0.006, 0.006), color, [0, hy + 0.019, faceDepth(0, 0.019) + 0.012], { ink: false }),
    ],
  },
  // Baseball cap, worn over short or tied-back hair
  cap: { head: cap },
  // Headphones resting around the neck
  headphones: {
    chest: (color) => [
      piece(torus(0.094, 0.013, Math.PI * 1.25, 16), color, [0, 0.455, -0.012], { rotate: [H + 0.1, 0, Math.PI * 0.875 + H] }),
      ...[-1, 1].flatMap((s) => [
        piece(tube(0.038, 0.038, 0.032, 12), color, [s * 0.078, 0.435, 0.07], { rotate: [0.3, 0, H + s * 0.5] }),
        piece(tube(0.03, 0.03, 0.036, 12), shade(color, 3), [s * 0.0785, 0.435, 0.07], { rotate: [0.3, 0, H + s * 0.5], ink: false }),
      ]),
    ],
  },
};

// ---------- catalog version 2 ----------
// Headwear: { recipe: (hy, color) => pieces } on the head, with any accessory above
export const HEADWEAR = {
  cap,
  // Knit beanie: a tall soft crown over the head and a folded, ribbed cuff
  beanie: (hy, color) => {
    const ribs = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; ribs.push(piece(bar(0.005, 0.05, 0.006), shade(color, 0.62), [Math.sin(a) * 0.1545, hy + 0.09, Math.cos(a) * 0.1645 - 0.007], { rotate: [0, a, 0], ink: false })); }
    return [
      piece(loft([[0.08, 0.142, 0.152, -0.006], [0.14, 0.136, 0.146, -0.01], [0.2, 0.1, 0.108, -0.018], [0.236, 0.05, 0.054, -0.024], [0.247, 0.01, 0.01, -0.026]], { seg: 18 }), color, [0, hy, 0]),
      piece(loft([[0.058, 0.147, 0.157, -0.007], [0.072, 0.153, 0.163, -0.007], [0.108, 0.153, 0.163, -0.007], [0.12, 0.146, 0.156, -0.008]], { seg: 20, sub: 1 }), shade(color, 0.9), [0, hy, 0]), // folded cuff
      ...ribs,
      piece(roundBox(0.04, 0.024, 0.012, 0.004), '#F1EEE8', [0, hy + 0.09, 0.156], { ink: false }), // little label on the cuff
    ];
  },
  // Bucket hat: a short round crown and a brim that slopes down all round
  'bucket-hat': (hy, color) => [
    piece(loft([[0.07, 0.146, 0.155, -0.006], [0.15, 0.128, 0.137, -0.008], [0.195, 0.112, 0.12, -0.01], [0.206, 0.07, 0.075, -0.01]], { seg: 18, sub: 1 }), color, [0, hy, 0]),
    piece(shell([[0.045, 0.215, 0.224, -0.006], [0.085, 0.142, 0.151, -0.006]], 0, TAU, 0.01, { seg: 22, sub: 1 }), shade(color, 0.9), [0, hy, 0]), // brim
    piece(tube(0.1465, 0.1485, 0.02, 20), shade(color, 0.65), [0, hy + 0.092, -0.006], { scale: [0.99, 1, 1.055], ink: false }), // band
  ],
};

// Bags worn across the body: part of the chest, so they move with the torso
export const BAGS = {
  // Crossbody bag: a strap from the right shoulder over the chest to a small bag at the left hip
  crossbody: (color) => {
    const dark = shade(color, 0.72), loop = [], turned = { rotate: [0, -0.5, 0] };
    for (let i = 0; i <= 20; i++) { const a = (i / 20) * TAU, s = Math.sin(a), c = Math.cos(a); loop.push([Math.sign(c) * Math.abs(c) ** 0.8 * 0.29, Math.sign(s) * Math.abs(s) ** 0.7 * 0.158]); }
    return [
      piece(ribbon(loop, 0.028, 0.01), dark, [0.005, 0.205, -0.002], { rotate: [0, 0, 0.6] }),
      piece(roundBox(0.18, 0.125, 0.065, 0.024), color, [0.145, 0.0, 0.135], turned), // the bag
      piece(roundBox(0.186, 0.062, 0.073, 0.018), shade(color, 0.84), [0.145, 0.037, 0.135], turned), // its flap
      piece(box(0.024, 0.024, 0.012, 0.004), '#D9D5CC', [0.163, 0.005, 0.171], { ...turned, ink: false }), // clasp
    ];
  },
};
