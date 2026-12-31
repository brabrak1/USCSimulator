// Football uniforms: jersey over shoulder pads with a number front and back,
// knee-length pants with a stripe, long socks, cleats, and a helmet. Recipes
// like the others (recipes-*.js); used for the teams in the Coliseum and never
// chosen for students, so they are not in the catalog.
import { piece, ball, tube, torus, bar, loft, shell, band, panel, roundBox, ribbon, shade } from './parts.js';
import { CHEST, THIGH, SHIN, top, wear, hips, shortSleeves, thighInk, shinInk, SHOES } from './recipes-clothes.js';

const TAU = Math.PI * 2, H = Math.PI / 2;

// Block characters out of straight strokes: top, upper left, upper right, middle, lower left, lower right, bottom
const STROKES = { 0: 'tabcdg', 1: 'bd', 2: 'tbmcg', 3: 'tbmdg', 4: 'abmd', 5: 'tamdg', 6: 'tamcdg', 7: 'tbd', 8: 'tabmcdg', 9: 'tabmdg', U: 'abcdg', S: 'tamdg', C: 'tacg' };
// text sewn onto a surface (skin: its cross-sections), centered at height y; back: on the other side
export function lettering(text, skin, { y, tall, wide, gap = wide * 0.35, stroke = tall * 0.2, out = 0.004, back = false }, color) {
  const all = text.length * wide + (text.length - 1) * gap, mirror = back ? -1 : 1, pieces = [];
  [...text].forEach((c, i) => {
    const x0 = -all / 2 + i * (wide + gap), x1 = x0 + wide, half = tall / 2, s = stroke;
    const rect = { t: [x0, x1, half - s, half], g: [x0, x1, -half, -half + s], m: [x0, x1, -s / 2, s / 2], a: [x0, x0 + s, 0, half], c: [x0, x0 + s, -half, 0], b: [x1 - s, x1, 0, half], d: [x1 - s, x1, -half, 0] };
    for (const k of STROKES[c] ?? '') { const [a, b, lo, hi] = rect[k]; pieces.push(piece(panel(skin, a * mirror, b * mirror, y + lo, y + hi, out, { back, rows: 2, seg: 'tgm'.includes(k) ? 3 : 1 }), color, [0, 0, 0], { ink: false })); }
  });
  return pieces;
}

// c: { main, second (numbers and stripes), number }
const jersey = (c) => {
  const made = top(0.014, (s) => [
    piece(loft(s, { seg: 18 }), c.main),
    piece(band(s, -0.086, -0.07, 0.003), c.second, [0, 0, 0], { ink: false }),
    piece(torus(0.076, 0.013, TAU, 16), c.second, [0, 0.446, 0.002], { rotate: [H + 0.16, 0, 0] }), // collar
    piece(loft([[0.31, 0.235, 0.135, 0, 2.6], [0.36, 0.25, 0.135, 0, 2.6], [0.405, 0.21, 0.115, 0, 2.5], [0.44, 0.1, 0.08, 0, 2]], { seg: 18 }), c.main), // the pads under it
    ...[-1, 1].map((k) => piece(ball(0.098, 10), c.main, [k * 0.215, 0.372, 0], { scale: [1.05, 0.68, 1.12], rotate: [0, 0, k * -0.25] })), // over each shoulder
    ...lettering(c.number ?? '1', s, { y: 0.2, tall: 0.17, wide: 0.085, gap: 0.028, stroke: 0.028 }, c.second),
    ...lettering(c.number ?? '1', s, { y: 0.19, tall: 0.2, wide: 0.1, gap: 0.03, stroke: 0.032, out: 0.007, back: true }, c.second),
  ], (() => {
    const sleeves = shortSleeves(c.main, c.second, { long: 0.15, wide: 0.022, flare: 0.004, hem: 0.014 });
    return {
      upperArm: (skin) => [...sleeves.upperArm(skin), piece(tube(0.0865, 0.0885, 0.012, 14), c.second, [0, -0.105, 0], { ink: false })],
      forearm: (skin, side) => [...sleeves.forearm(skin, side), piece(tube(0.0465, 0.0445, 0.035, 12), '#F1EEE8', [0, -0.215, 0])], // wrist tape
    };
  })());
  return made;
};

const pants = (c) => ({
  sided: true,
  hips: () => [hips(0.008, c.main), piece(tube(0.156, 0.16, 0.024, 18), '#2a2422', [0, -0.012, 0], { scale: [1, 1, 0.76] })], // belt
  thigh: (skin, side) => [
    wear(THIGH, 0.006, c.main, thighInk),
    piece(roundBox(0.012, 0.36, 0.03, 0.004), '#990000', [side * 0.09, -0.2, 0], { rotate: [0, 0, side * 0.045], ink: false }),
    piece(roundBox(0.07, 0.16, 0.02, 0.009), shade(c.main, 0.93), [0, -0.24, 0.084], { rotate: [0.05, 0, 0], ink: false }), // thigh pad
  ],
  shin: (skin) => [
    wear(SHIN, 0.004, '#F1EEE8', shinInk), // long socks
    piece(loft([[-0.1, 0.071, 0.077], [-0.05, 0.073, 0.079], [0.01, 0.072, 0.077], [0.045, 0.045]], { seg: 12 }), c.main, [0, 0, 0], { inkY: [-1, -0.03] }), // over the knee
    ...[-0.17, -0.2].map((y) => piece(tube(0.0695, 0.069, 0.014, 12), '#990000', [0, y, -0.009], { scale: [1, 1, 1.1], ink: false })),
  ],
});

const helmet = (hy, color) => {
  const mask = '#d9d5cc', cage = (y, z = 0) => piece(torus(0.158, 0.0065, 2.1, 14), mask, [0, hy + y, z], { scale: [1, 1.12, 1], rotate: [H, 0, H - 1.05], ink: false });
  const over = [];
  for (let i = 0; i <= 12; i++) { const a = -0.35 + (i / 12) * 3.2, r = 1.012; over.push([hy + 0.06 + Math.cos(a - 0.95) * 0.17 * r, -0.008 - Math.sin(a - 0.95) * 0.181 * r]); }
  return [
    piece(shell([[-0.115, 0.118, 0.12, -0.02], [-0.06, 0.15, 0.158, -0.014], [0.03, 0.166, 0.177, -0.01], [0.095, 0.162, 0.174, -0.008]], 0.98, TAU - 0.98, 0.022, { seg: 20 }), color, [0, hy, 0]),
    piece(loft([[0.082, 0.163, 0.176, -0.008], [0.13, 0.152, 0.165, -0.009], [0.185, 0.115, 0.125, -0.01], [0.222, 0.055, 0.06, -0.01], [0.23, 0.01, 0.01, -0.01]], { seg: 20 }), color, [0, hy, 0]),
    piece(ribbon(over, 0.034, 0.006), '#FFCC00', [0, 0, 0], { ink: false }), // stripe over the top
    ...[-1, 1].flatMap((s) => [
      piece(ball(0.018, 8), '#1c1012', [s * 0.163, hy - 0.004, -0.012], { scale: [0.35, 1, 1], ink: false }), // ear hole
      piece(tube(0.0062, 0.0062, 0.075, 6), mask, [s * 0.045, hy - 0.075, 0.168], { ink: false }),
      piece(tube(0.0062, 0.0062, 0.075, 6), mask, [s * 0.118, hy - 0.075, 0.115], { ink: false }),
      piece(bar(0.012, 0.012, 0.11), '#f1eee8', [s * 0.095, hy - 0.115, 0.06], { rotate: [0, s * 0.6, 0], ink: false }), // chin strap
    ]),
    cage(-0.04), cage(-0.075), cage(-0.11, -0.008),
  ];
};

const cleats = (c) => [
  ...SHOES.sneaker(c),
  ...[-1, 1].flatMap((k) => [-0.05, 0.05, 0.12].map((z) => piece(bar(0.014, 0.01, 0.016), '#2a2422', [k * 0.034, -0.082, 0.02 + z], { ink: false }))),
];

export const FOOTBALL = { tops: { 'football-jersey': jersey }, bottoms: { 'football-pants': pants }, shoes: { cleats }, headwear: { 'football-helmet': helmet } };

// The ball, along z: leather, two white rings, and laces on top
export const footballPieces = () => [
  piece(loft([[-0.142, 0.006], [-0.125, 0.026], [-0.08, 0.062], [0, 0.085], [0.08, 0.062], [0.125, 0.026], [0.142, 0.006]], { seg: 12 }), '#7A3F24', [0, 0, 0], { rotate: [H, 0, 0] }),
  ...[-0.088, 0.088].map((z) => piece(tube(0.0575, 0.0575, 0.012, 14), '#F1EEE8', [0, 0, z], { rotate: [H, 0, 0], ink: false })),
  piece(bar(0.008, 0.006, 0.075), '#F1EEE8', [0, 0.085, 0], { ink: false }),
  ...[-0.027, -0.009, 0.009, 0.027].map((z) => piece(bar(0.028, 0.006, 0.006), '#F1EEE8', [0, 0.085, z], { ink: false })),
];
