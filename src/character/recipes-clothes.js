// Clothing recipes: upper-body shapes, lower-body shapes, and shoes. Each
// returns the pieces for the body parts it covers, built around the common
// skeleton, so sleeves and trouser legs follow the same joints on everyone.
//   colors: { main, second?, trim? } for clothes; { upper, sole, accent } for shoes.
import { BODY as B, piece, box, roundBox, ball, tube, torus, bar, loft, shell, band, panel, grow, shade } from './parts.js';

const TAU = Math.PI * 2, H = Math.PI / 2;

// The body under the clothes, as cross-sections (see loft in parts.js), each from its own joint
const CHEST = [[-0.09, 0.17, 0.131, 0.002, 2.4], [0.03, 0.158, 0.113, 0, 2.3], [0.17, 0.18, 0.126, 0.002, 2.4], [0.29, 0.2, 0.128, -0.003, 2.6], [0.352, 0.202, 0.12, -0.006, 2.5], [0.398, 0.166, 0.098, -0.008, 2.3], [0.436, 0.092, 0.078, -0.005, 2.1], [0.462, 0.062, 0.064, 0, 2]];
// The waist goes in under the hem of any top, so only the part below the hem takes a garment's thickness
const HIPS = [[-0.135, 0.11, 0.09], [-0.07, 0.158, 0.118, 0, 2.3], [-0.02, 0.148, 0.106, 0, 2.3], [0.1, 0.12, 0.085, 0, 2.3]];
const hipsWith = (by) => [...grow(HIPS.slice(0, 2), by), ...HIPS.slice(2)];
const ARM = [[-0.305, 0.036], [-0.27, 0.05], [-0.16, 0.057], [-0.085, 0.062], [-0.035, 0.054], [-0.006, 0.037], [0.008, 0.012]];
const FORE = [[-0.25, 0.034, 0.038], [-0.2, 0.039, 0.042], [-0.1, 0.05], [-0.02, 0.051], [0.025, 0.044], [0.045, 0.02]];
const THIGH = [[-0.475, 0.045], [-0.43, 0.066], [-0.27, 0.078, 0.082], [-0.12, 0.09, 0.098], [-0.05, 0.085, 0.092], [0, 0.066, 0.07], [0.02, 0.03]];
const SHIN = [[-0.38, 0.046, 0.05], [-0.3, 0.051, 0.056, -0.004], [-0.17, 0.063, 0.07, -0.01], [-0.06, 0.062, 0.067, -0.003], [0, 0.062, 0.066], [0.045, 0.036]];
// Trouser legs hang straighter than the leg inside them
const LEG = [[-0.372, 0.066, 0.071], [-0.25, 0.066, 0.072, -0.003], [-0.1, 0.073, 0.078, -0.004], [0, 0.073, 0.077], [0.045, 0.045]];

// Outlines stop short of the elbow and the knee, so no line crosses a limb there
const upperInk = { inkY: [-0.25, 1] }, foreInk = { inkY: [-1, -0.03] }, thighInk = { inkY: [-0.4, 0.02] }, shinInk = { inkY: [-1, -0.04] };
const wear = (sections, by, color, options, detail = { seg: 12 }) => piece(loft(by ? grow(sections, by) : sections, detail), color, [0, 0, 0], options);

const hand = (skin, side) => {
  const line = shade(skin, 0.55), fingers = [side * 0.003, -0.333, 0.006];
  return [
    piece(loft([[-0.325, 0.018, 0.036], [-0.29, 0.024, 0.042], [-0.25, 0.023, 0.036], [-0.215, 0.026, 0.031]], { seg: 10, sub: 1 }), skin),
    piece(roundBox(0.034, 0.062, 0.076, 0.014), skin, fingers, { rotate: [0, 0, side * -0.12] }),
    ...[-0.018, 0.001, 0.02].map((z) => piece(bar(0.0362, 0.046, 0.003), line, [fingers[0], fingers[1] - 0.004, fingers[2] + z], { rotate: [0, 0, side * -0.12], ink: false })), // between the fingers
    piece(roundBox(0.022, 0.058, 0.026, 0.01), skin, [side * -0.02, -0.29, 0.042], { rotate: [0.4, 0, side * -0.25] }), // thumb
  ];
};
const neck = (skin) => piece(tube(0.05, 0.06, 0.13, 12), skin, [0, 0.465, 0.0]);
const torso = (skin, color) => piece(loft(skin, { seg: 18 }), color);
const collar = (color, radius = 0.069, thick = 0.014, y = 0.45) => piece(torus(radius, thick, TAU, 18), color, [0, y, 0.002], { rotate: [H + 0.16, 0, 0] });
// A stand-up collar, a little open at the front
const standing = (color, tall = 0.055, open = 0.18) => piece(shell([[0.425, 0.092, 0.092, 0.002], [0.425 + tall, 0.076, 0.08, 0.0]], open, TAU - open, 0.012, { seg: 16, sub: 1 }), color);

const longSleeves = (color, trim, { by = 0.008, cuff = 0.042 } = {}) => ({
  upperArm: () => [wear(ARM, by, color, upperInk)],
  forearm: (skin, side) => [
    wear(FORE, by + 0.002, color, foreInk),
    piece(tube(0.047 + by * 0.4, 0.043 + by * 0.4, cuff, 12), trim, [0, -0.222, 0]), // cuff
    piece(torus(0.05 + by, 0.004, 2.2, 8), shade(color, 0.6), [0, -0.05, 0], { rotate: [H + 0.35, 0, H - 1.1], ink: false }), // a fold at the elbow
    ...hand(skin, side),
  ],
});
const shortSleeves = (color, trim, { long = 0.16, wide = 0.012, flare = 0.006, hem = 0.016 } = {}) => {
  const sleeve = [[-long, 0.061 + wide + flare], [-0.075, 0.062 + wide], [-0.028, 0.053 + wide], [0.002, 0.039], [0.016, 0.012]];
  return {
    upperArm: (skin) => [
      wear(ARM, -0.004, skin, upperInk),
      piece(loft(sleeve, { seg: 12 }), color),
      piece(tube(0.063 + wide + flare, 0.064 + wide + flare, hem, 14), trim, [0, -long + hem / 2, 0], { ink: false }),
    ],
    forearm: (skin, side) => [wear(FORE, 0, skin, foreInk), ...hand(skin, side)],
  };
};

// Each top: { skin: the chest's surface, chest(skin color), upperArm(skin), forearm(skin, side), logo: where "USC" goes, or absent }
const top = (by, chest, sleeves, logo) => { const skin = grow(CHEST, by); return { skin, chest: (color) => [...chest(skin, color), neck(color)], ...sleeves, ...(logo ? { logo } : {}) }; };

export const TOPS = {
  // Hooded sweatshirt (the original player top)
  hoodie: (c) => top(0.015, (s) => [
    torso(s, c.main),
    piece(band(s, -0.088, -0.03, 0.004), c.trim), // hem band
    piece(panel(s, -0.105, 0.105, 0.0, 0.11, 0.008), shade(c.main, 0.9)), // front pocket
    ...[-1, 1].map((k) => piece(bar(0.006, 0.075, 0.006), shade(c.main, 0.55), [k * 0.093, 0.055, 0.135], { rotate: [0, 0, k * 0.35], ink: false })), // its slanted openings
    piece(torus(0.098, 0.034, TAU, 18), c.main, [0, 0.436, -0.014], { rotate: [H + 0.24, 0, 0], scale: [1.06, 1, 0.9] }), // the hood's edge round the neck
    piece(loft([[0.2, 0.02, 0.02, -0.13], [0.26, 0.085, 0.045, -0.142], [0.35, 0.12, 0.06, -0.13], [0.43, 0.118, 0.055, -0.095], [0.47, 0.06, 0.03, -0.08]], { seg: 14 }), c.main), // and the hood lying on the back
    ...[-1, 1].flatMap((k) => [
      piece(tube(0.0052, 0.0052, 0.12, 6), '#F1EEE8', [k * 0.036, 0.35, 0.137], { rotate: [-0.05, 0, k * 0.06], ink: false }), // drawstrings
      piece(tube(0.0065, 0.0065, 0.018, 6), shade('#F1EEE8', 0.7), [k * 0.04, 0.288, 0.14], { ink: false }),
    ]),
  ], longSleeves(c.main, c.trim, { by: 0.012 }), { front: [0.21, 0.094, 0.225], frontWithPack: [0.155, 0.07, 0.225], back: [0.24, 0.11, 0.13] }),

  // Crewneck sweatshirt: ribbed collar, hem, and cuffs, no hood
  crewneck: (c) => top(0.013, (s) => [
    torso(s, c.main),
    piece(band(s, -0.088, -0.035, 0.004), c.trim),
    collar(c.trim, 0.074, 0.016),
    piece(panel(s, -0.012, 0.012, 0.385, 0.415, 0.002, { rows: 1, seg: 1 }), c.trim, [0, 0, 0], { ink: false }), // the little stitched V
  ], longSleeves(c.main, c.trim, { by: 0.011 }), { front: [0.22, 0.1, 0.27], frontWithPack: [0.155, 0.07, 0.27], back: [0.24, 0.11, 0.27] }),

  // T-shirt: short sleeves, bare forearms
  tee: (c) => top(0.006, (s) => [
    torso(s, c.main),
    piece(band(s, -0.084, -0.07, 0.003), c.trim, [0, 0, 0], { ink: false }),
    collar(c.trim, 0.068, 0.01),
  ], shortSleeves(c.main, c.trim), { front: [0.19, 0.086, 0.275], frontWithPack: [0.15, 0.068, 0.275], back: null }),

  // Lightweight jacket worn open over a shirt (second color)
  jacket: (c) => top(0.016, (s) => [
    torso(grow(CHEST, 0.004), c.second),
    piece(shell(s.slice(0, 7), 0.42, TAU - 0.42, 0.016, { seg: 22 }), c.main), // the jacket, open down the front
    piece(shell(grow(s.slice(0, 2), 0.004), 0.42, TAU - 0.42, 0.012, { seg: 20, sub: 1 }), c.trim, [0, -0.004, 0], { scale: [1, 0.5, 1] }), // hem
    ...[-1, 1].flatMap((k) => [
      piece(panel(s, k * 0.066, k * 0.08, -0.05, 0.37, 0.005, { seg: 1, rows: 5 }), c.trim, [0, 0, 0], { ink: false }), // zip edges
      piece(roundBox(0.06, 0.018, 0.085, 0.006), c.main, [k * 0.072, 0.438, 0.055], { rotate: [0.6, k * 0.5, k * -0.55] }), // collar
      piece(panel(s, k * 0.095, k * 0.15, 0.03, 0.042, 0.004, { rows: 1, seg: 2 }), shade(c.main, 0.6), [0, 0, 0], { ink: false }), // pocket slit
    ]),
    collar(c.second, 0.066, 0.009),
  ], longSleeves(c.main, c.trim, { by: 0.012 })),

  // Layered: a quilted vest over a long-sleeved shirt (second color)
  'vest-layer': (c) => top(0.024, (s) => [
    torso(s, c.main),
    ...[0.03, 0.12, 0.21, 0.3].map((y) => piece(band(s, y - 0.004, y + 0.004, 0.002, { seg: 18 }), shade(c.main, 0.62), [0, 0, 0], { ink: false })), // quilting
    piece(panel(s, -0.006, 0.006, -0.07, 0.41, 0.005, { seg: 1, rows: 6 }), '#D9D5CC', [0, 0, 0], { ink: false }), // zip
    standing(c.main, 0.062, 0.1),
    ...[-1, 1].map((k) => piece(torus(0.076, 0.011, TAU, 14), shade(c.main, 0.75), [k * 0.193, 0.375, 0], { rotate: [0, H, 0] })), // armholes
  ], longSleeves(c.second, shade(c.second, 0.82), { by: 0.006 })),

  // ---------- catalog version 2 ----------
  // Short-sleeve polo: a flat two-piece collar, a buttoned placket, banded sleeves
  polo: (c) => top(0.007, (s) => [
    torso(s, c.main),
    piece(panel(s, -0.017, 0.017, 0.27, 0.42, 0.004, { seg: 2 }), shade(c.main, 0.88)), // placket
    ...[0.385, 0.345, 0.305].map((y) => piece(ball(0.006, 6), '#ECE8DF', [0, y, 0.128 - (y - 0.3) * 0.22], { ink: false })),
    piece(shell([[0.425, 0.088, 0.088, 0.004], [0.456, 0.07, 0.072, 0.002]], 0.35, TAU - 0.35, 0.012, { seg: 14, sub: 1 }), shade(c.main, 0.92)), // collar
    ...[-1, 1].map((k) => piece(roundBox(0.05, 0.014, 0.06, 0.005), shade(c.main, 0.92), [k * 0.044, 0.425, 0.083], { rotate: [0.75, k * 0.4, k * -0.3] })), // its points
  ], shortSleeves(c.main, shade(c.main, 0.78), { long: 0.15, flare: 0, hem: 0.022 })),

  // Long-sleeve T-shirt: a tee's thin collar and hem, slim sleeves to the wrist without a cuff band
  'long-sleeve-tee': (c) => top(0.006, (s) => [
    torso(s, c.main),
    piece(band(s, -0.084, -0.072, 0.003), c.trim, [0, 0, 0], { ink: false }),
    collar(c.trim, 0.067, 0.009),
  ], longSleeves(c.main, c.main, { by: 0.004, cuff: 0.022 }), { front: [0.19, 0.086, 0.275], frontWithPack: [0.15, 0.068, 0.275], back: null }),

  // Oversized T-shirt: wide and long in the body, dropped shoulders, sleeves to the elbow
  'oversized-tee': (c) => {
    const skin = [[-0.155, 0.206, 0.166, 0.002, 2.6], [-0.02, 0.19, 0.142, 0, 2.6], [0.17, 0.2, 0.144, 0, 2.6], [0.29, 0.213, 0.14, -0.004, 2.6], [0.355, 0.206, 0.128, -0.006, 2.5], [0.405, 0.158, 0.104, -0.008, 2.3], [0.44, 0.098, 0.084, -0.006, 2.1], [0.464, 0.064, 0.066, 0, 2]];
    return {
      skin,
      chest: (color) => [torso(skin, c.main), piece(band(skin, -0.158, -0.142, 0.003), c.trim, [0, 0, 0], { ink: false }), collar(c.trim, 0.069, 0.012), neck(color)],
      ...shortSleeves(c.main, c.trim, { long: 0.235, wide: 0.018, flare: 0.014 }),
      logo: { front: [0.24, 0.109, 0.25], frontWithPack: [0.165, 0.075, 0.25], back: [0.26, 0.12, 0.25] },
    };
  },

  // Quarter-zip pullover: tall stand-up collar with a short zip down the front, ribbed hem and cuffs
  'quarter-zip': (c) => top(0.012, (s) => [
    torso(s, c.main),
    piece(band(s, -0.088, -0.04, 0.004), c.trim),
    standing(c.main, 0.066, 0.2),
    piece(panel(s, -0.02, 0.02, 0.29, 0.43, 0.004, { seg: 2 }), c.trim, [0, 0, 0], { ink: false }), // the zip's opening
    piece(panel(s, -0.004, 0.004, 0.29, 0.43, 0.007, { seg: 1 }), '#D9D5CC', [0, 0, 0], { ink: false }), // zip teeth
    piece(box(0.013, 0.03, 0.01, 0.003), '#ECE8DF', [0.003, 0.33, 0.137], { ink: false }), // zip pull
  ], longSleeves(c.main, c.trim, { by: 0.011 })),

  // An open overshirt (flannel, chambray, corduroy) over a T-shirt: point collar, two chest pockets, buttons down each edge, long tails
  overshirt: (c) => {
    const line = c.stripe ?? shade(c.main, 0.7), open = 0.5;
    const skin = [[-0.135, 0.182, 0.136, 0, 2.5], ...grow(CHEST.slice(1), 0.018)];
    const lines = (y) => { const near = grow(skin, 0.0025); return piece(shell([y - 0.006, y + 0.006].map((q) => { const [w, d, z, n] = near.length && at(near, q); return [q, w, d, z, n]; }), open, TAU - open, 0.008, { seg: 20, sub: 1 }), line, [0, 0, 0], { ink: false }); };
    return {
      skin,
      chest: (color) => [
        torso(grow(CHEST, 0.004), c.second), // the T-shirt
        collar(c.second, 0.066, 0.009),
        piece(shell(skin.slice(0, 7), open, TAU - open, 0.016, { seg: 22 }), c.main),
        ...[-0.08, 0.02, 0.12, 0.22, 0.32].map(lines), // the check: lines across...
        ...[-0.13, 0.13].flatMap((x) => [false, true].map((back) => piece(panel(skin, x - 0.006, x + 0.006, -0.125, 0.36, 0.0025, { back, seg: 1, rows: 6 }), line, [0, 0, 0], { ink: false }))), // ...and down
        ...[-1, 1].flatMap((k) => [
          piece(panel(skin, k * 0.105, k * 0.165, 0.225, 0.3, 0.005, { seg: 2, rows: 2 }), shade(c.main, 0.88)), // chest pocket
          piece(roundBox(0.062, 0.016, 0.082, 0.006), c.main, [k * 0.07, 0.438, 0.06], { rotate: [0.62, k * 0.5, k * -0.55] }), // collar point
        ]),
        neck(color),
      ],
      upperArm: () => [wear(ARM, 0.012, c.main, upperInk), ...[-0.08, -0.18].map((y) => piece(band(grow(ARM, 0.012), y - 0.005, y + 0.005, 0.002, { seg: 12 }), line, [0, 0, 0], { ink: false }))],
      forearm: (skinColor, side) => [
        wear(FORE, 0, skinColor, foreInk),
        piece(loft([[-0.11, 0.063], [-0.04, 0.064], [0.02, 0.058], [0.045, 0.03]], { seg: 12 }), c.main, [0, 0, 0], foreInk), // rolled up
        piece(tube(0.067, 0.066, 0.045, 12), shade(c.main, 0.84), [0, -0.105, 0]), // the roll
        ...hand(skinColor, side),
      ],
    };
  },

  // Varsity jacket: wool body, contrasting sleeves, striped rib-knit collar, hem and cuffs, snaps, a chest letter
  varsity: (c) => {
    const rib = c.trim ?? shade(c.main, 0.75), striped = (s, y0, y1, out) => [piece(band(s, y0, y1, out), rib), ...[0.3, 0.62].map((t) => { const y = y0 + (y1 - y0) * t; return piece(band(s, y, y + 0.009, out + 0.002), c.main, [0, 0, 0], { ink: false }); })];
    return top(0.02, (s) => [
      torso(s, c.main),
      ...striped(s, -0.09, -0.032, 0.004),
      collar(rib, 0.077, 0.019),
      collar(c.main, 0.078, 0.0195, 0.4505),
      collar(rib, 0.0785, 0.019, 0.454),
      piece(panel(s, -0.003, 0.003, -0.03, 0.42, 0.003, { seg: 1, rows: 6 }), shade(c.main, 0.45), [0, 0, 0], { ink: false }), // the closed front
      ...[0.0, 0.085, 0.17, 0.255, 0.34].map((y) => piece(panel(s, 0.008, 0.024, y, y + 0.016, 0.005, { rows: 1, seg: 1 }), '#ECE8DF', [0, 0, 0], { ink: false })), // snaps
      piece(panel(s, 0.07, 0.14, 0.24, 0.325, 0.004, { rows: 2, seg: 2 }), rib), // chest letter patch
      piece(panel(s, 0.082, 0.128, 0.255, 0.31, 0.007, { rows: 2, seg: 2 }), c.main === '#990000' ? '#990000' : c.second, [0, 0, 0], { ink: false }),
      ...[-1, 1].map((k) => piece(panel(s, k * 0.085, k * 0.15, 0.04, 0.054, 0.004, { rows: 1, seg: 2 }), c.second, [0, 0, 0], { ink: false })), // pocket welts
    ], {
      upperArm: () => [wear(ARM, 0.015, c.second, upperInk)],
      forearm: (skin, side) => [
        wear(FORE, 0.014, c.second, foreInk),
        piece(tube(0.054, 0.049, 0.05, 12), rib, [0, -0.218, 0]),
        ...[-0.208, -0.228].map((y) => piece(tube(0.0555, 0.0545, 0.009, 12), c.main, [0, y, 0], { ink: false })),
        ...hand(skin, side),
      ],
    });
  },
};
function at(sections, y) { // the cross-section between two given ones
  let i = 0;
  while (i < sections.length - 2 && sections[i + 1][0] < y) i++;
  const a = sections[i], b = sections[i + 1], t = (y - a[0]) / (b[0] - a[0]);
  return [1, 2, 3, 4].map((j) => a[j] + (b[j] - a[j]) * t);
}

// Each bottom: { hips(), thigh(skin), shin(skin) }
const hips = (by, color) => piece(loft(hipsWith(by), { seg: 16 }), color, [0, 0, 0], { inkY: [-0.1, 1] });
const backPockets = (by, color) => [-1, 1].map((k) => piece(panel(hipsWith(by), k * 0.035, k * 0.105, -0.095, -0.03, 0.004, { back: true, rows: 2, seg: 2 }), color));
const sock = (tall, stripe) => [
  piece(tube(0.057, 0.054, tall, 12), '#F1EEE8', [0, -0.365 + tall / 2, -0.003], { scale: [1, 1, 1.06] }),
  ...(stripe ? [0.02, 0.04].map((d) => piece(tube(0.0585, 0.0585, 0.009, 12), stripe, [0, -0.365 + tall - d, -0.003], { scale: [1, 1, 1.06], ink: false })) : []),
];
const knee = (color, by) => piece(torus(0.072 + by, 0.0045, 1.5, 7), shade(color, 0.6), [0, -0.02, 0.003], { rotate: [H - 0.3, 0, H - 0.75], ink: false }); // a fold in the cloth at the knee

export const BOTTOMS = {
  // Jeans with a turned cuff (the original)
  jeans: (c) => ({
    hips: () => [hips(0.006, c.main), ...backPockets(0.006, shade(c.main, 0.85))],
    thigh: (skin, side = 1) => [wear(THIGH, 0.006, c.main, thighInk)],
    shin: () => [
      piece(loft(LEG, { seg: 12 }), c.main, [0, 0, 0], shinInk), knee(c.main, 0),
      piece(loft([[-0.385, 0.075, 0.08], [-0.33, 0.076, 0.081]], { seg: 14, sub: 1 }), shade(c.main, 1.45)), // the pale inside, turned up
    ],
  }),
  // Straight trousers, a little slimmer, no cuff
  trousers: (c) => ({
    hips: () => [hips(0.004, c.main), ...backPockets(0.004, shade(c.main, 0.86))],
    thigh: () => [wear(THIGH, 0.004, c.main, thighInk)],
    shin: () => [
      piece(loft([[-0.392, 0.062, 0.07], [-0.25, 0.06, 0.066, -0.003], [-0.1, 0.069, 0.074, -0.004], [0, 0.07, 0.074], [0.045, 0.042]], { seg: 12 }), c.main, [0, 0, 0], shinInk),
      knee(c.main, -0.003),
      piece(bar(0.003, 0.3, 0.003), shade(c.main, 0.7), [0, -0.22, 0.0705], { ink: false }), // pressed crease
    ],
  }),
  // Shorts to above the knee, with ankle socks
  shorts: (c) => ({
    hips: () => [hips(0.008, c.main), ...backPockets(0.008, shade(c.main, 0.86))],
    thigh: (skin) => [
      wear(THIGH, -0.004, skin, thighInk),
      piece(loft([[-0.3, 0.1, 0.108], [-0.15, 0.1, 0.11], [-0.05, 0.093, 0.103], [0, 0.07, 0.076], [0.02, 0.03]], { seg: 12 }), c.main, [0, 0, 0], { inkY: [-1, 0] }),
      piece(tube(0.102, 0.103, 0.022, 14), shade(c.main, 0.82), [0, -0.29, 0], { scale: [1, 1, 1.08], ink: false }), // hem
    ],
    shin: (skin) => [wear(SHIN, 0, skin, shinInk), ...sock(0.075)],
  }),
  // Joggers: loose in the thigh, gathered at the ankle
  joggers: (c) => ({
    hips: () => [
      hips(0.012, c.main),
      ...[-1, 1].map((k) => piece(tube(0.005, 0.005, 0.09, 6), '#EDEAE2', [k * 0.02, -0.03, 0.137], { rotate: [0, 0, k * 0.1], ink: false })), // drawstring
    ],
    thigh: () => [wear(THIGH, 0.012, c.main, thighInk)],
    shin: (skin) => [
      piece(tube(0.045, 0.045, 0.08, 10), skin, [0, -0.36, 0]), // a little ankle
      piece(loft([[-0.31, 0.058, 0.062], [-0.27, 0.07, 0.076], [-0.12, 0.078, 0.084, -0.004], [0, 0.078, 0.083], [0.045, 0.05]], { seg: 12 }), c.main, [0, 0, 0], shinInk),
      knee(c.main, 0.006),
      piece(tube(0.057, 0.054, 0.045, 12), shade(c.main, 0.78), [0, -0.317, 0]), // gathered cuff
    ],
  }),

  // ---------- catalog version 2 ----------
  // Cargo pants: roomy straight legs, a bellows pocket on the outer thigh
  cargo: (c) => ({
    sided: true,
    hips: () => [hips(0.012, c.main), ...backPockets(0.012, shade(c.main, 0.84))],
    thigh: (skin, side) => [
      wear(THIGH, 0.012, c.main, thighInk),
      piece(roundBox(0.032, 0.125, 0.105, 0.01), shade(c.main, 0.9), [side * 0.094, -0.27, 0.005], { rotate: [0, 0, side * -0.05] }), // pocket
      piece(roundBox(0.04, 0.032, 0.112, 0.008), shade(c.main, 0.78), [side * 0.097, -0.212, 0.005], { rotate: [0, 0, side * -0.05] }), // its flap
    ],
    shin: () => [
      piece(loft([[-0.388, 0.076, 0.082], [-0.25, 0.076, 0.082, -0.002], [-0.1, 0.082, 0.086, -0.003], [0, 0.08, 0.084], [0.045, 0.052]], { seg: 12 }), c.main, [0, 0, 0], shinInk),
      knee(c.main, 0.008),
      piece(tube(0.079, 0.078, 0.02, 14), shade(c.main, 0.8), [0, -0.376, 0], { scale: [1, 1, 1.07], ink: false }),
    ],
  }),
  // Athletic shorts: short and loose, a contrast stripe down the outside; crew socks
  'athletic-shorts': (c) => ({
    sided: true,
    hips: () => [hips(0.01, c.main)],
    thigh: (skin, side) => [
      wear(THIGH, -0.004, skin, thighInk),
      piece(loft([[-0.215, 0.112, 0.122], [-0.1, 0.104, 0.114], [-0.045, 0.094, 0.104], [0, 0.07, 0.076], [0.02, 0.03]], { seg: 12 }), c.main, [0, 0, 0], { inkY: [-1, 0] }),
      piece(roundBox(0.012, 0.19, 0.034, 0.004), '#F1EEE8', [side * 0.105, -0.115, 0], { rotate: [0, 0, side * 0.07], ink: false }), // side stripe
    ],
    shin: (skin) => [wear(SHIN, 0, skin, shinInk), ...sock(0.17, c.main)],
  }),
  // Pleated skirt to mid-thigh: a waistband at the hips and the pleated skirt
  // on each thigh, so it moves with the legs and lies over the lap when seated
  'pleated-skirt': (c) => ({
    hips: () => [hips(0.012, c.main)],
    thigh: (skin) => {
      const pleats = [];
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; pleats.push(piece(bar(0.007, 0.2, 0.006), shade(c.main, 0.62), [Math.sin(a) * 0.113, -0.11, Math.cos(a) * 0.121], { rotate: [Math.cos(a) * -0.13, 0, Math.sin(a) * 0.13], ink: false })); }
      return [
        wear(THIGH, -0.005, skin, thighInk),
        piece(loft([[-0.22, 0.127, 0.136], [-0.1, 0.112, 0.121], [-0.045, 0.098, 0.108], [0, 0.07, 0.078], [0.02, 0.03]], { seg: 14 }), c.main, [0, 0, 0], { inkY: [-1, -0.05] }), // flared skirt panel
        ...pleats,
      ];
    },
    shin: (skin) => [wear(SHIN, -0.002, skin, shinInk), ...sock(0.09)],
  }),
  // Wide-leg trousers: high waist, legs widening to a hem that covers the top of the shoe
  'wide-leg': (c) => ({
    hips: () => [hips(0.012, c.main), ...backPockets(0.012, shade(c.main, 0.86))],
    thigh: () => [piece(loft([[-0.47, 0.06], [-0.43, 0.088], [-0.27, 0.094, 0.098], [-0.12, 0.1, 0.108], [-0.05, 0.092, 0.1], [0, 0.07, 0.076], [0.02, 0.03]], { seg: 12 }), c.main, [0, 0, 0], thighInk)],
    shin: () => [
      piece(loft([[-0.4, 0.118, 0.128], [-0.25, 0.104, 0.112], [-0.1, 0.095, 0.1], [0, 0.092, 0.096], [0.045, 0.06]], { seg: 14 }), c.main, [0, 0, 0], shinInk),
      piece(tube(0.1185, 0.12, 0.016, 16), shade(c.main, 0.78), [0, -0.391, 0], { scale: [1, 1, 1.085], ink: false }), // hem
    ],
  }),
};

// Shoes: every sole's underside is exactly at the ground (BODY.ankle below the ankle joint)
const G = -B.ankle;
// A sole: the outline of a foot, `tall` high from y up
const sole = (color, tall, y = 0, wide = 0.052, options) => piece(loft([[0, wide - 0.003, 0.135, 0, 2.7], [tall * 0.5, wide, 0.139, 0, 2.7], [tall, wide - 0.001, 0.137, 0, 2.7]], { seg: 18, sub: 1 }), color, [0, G + y, 0.05], options);
// The upper, from heel to toe: `rise` lifts it, `fat` widens it
const upper = (color, y = 0.058, fat = 0, sections = [[-0.104, 0.03, 0.03], [-0.075, 0.043, 0.042], [0.0, 0.047, 0.044, -0.004], [0.075, 0.049, 0.036, 0.002], [0.13, 0.045, 0.029, 0.007], [0.162, 0.028, 0.018, 0.012]]) =>
  piece(loft(grow(sections, fat), { seg: 12 }), color, [0, G + y, 0.022], { rotate: [H, 0, 0] });
const ankleCollar = (color, y0, y1, wide = 0.045) => piece(loft([[y0, wide + 0.002, 0.058], [(y0 + y1) / 2, wide - 0.001, 0.052, -0.003], [y1, wide + 0.003, 0.054, -0.004]], { seg: 14, sub: 1 }), color, [0, G, -0.022]);
const laces = (color, y, tilt = 0.42, n = 3) => Array.from({ length: n }, (_, i) => piece(roundBox(0.05, 0.008, 0.011, 0.003), color, [0, G + y - i * 0.0105, 0.048 + i * 0.026], { rotate: [tilt, 0, 0], ink: false }));

export const SHOES = {
  // Low sneaker with a side stripe (the original)
  sneaker: (c) => [
    sole(c.sole, 0.03),
    upper(c.upper),
    ankleCollar(c.upper, 0.07, 0.112),
    piece(roundBox(0.036, 0.012, 0.085, 0.005), shade(c.upper, 0.82), [0, G + 0.1, 0.066], { rotate: [0.42, 0, 0], ink: false }), // tongue
    ...laces(shade(c.upper, 1.12), 0.115),
    ...[-1, 1].map((k) => piece(roundBox(0.007, 0.018, 0.085, 0.003), c.accent, [k * 0.0465, G + 0.06, 0.035], { rotate: [0.25, 0, 0], ink: false })),
  ],
  // High-top: canvas up over the ankle, pale toe cap
  'high-top': (c) => [
    sole(c.sole, 0.034),
    upper(c.upper),
    ankleCollar(c.upper, 0.065, 0.175),
    piece(loft([[0, 0.044, 0.05, 0, 2.2], [0.03, 0.036, 0.04, 0, 2.2], [0.04, 0.02, 0.02, 0, 2]], { seg: 12, sub: 1 }), c.sole, [0, G + 0.03, 0.14]), // toe cap
    ...laces(c.sole, 0.15, 0.75, 5),
    ...[-1, 1].map((k) => piece(ball(0.018, 8), c.accent, [k * 0.045, G + 0.13, -0.025], { scale: [0.28, 1, 1], ink: false })), // ankle patch
  ],
  // Flat slip-on
  'slip-on': (c) => [
    sole(c.sole, 0.036),
    upper(c.upper, 0.05, -0.002),
    ankleCollar(c.upper, 0.055, 0.092),
    ...[-1, 1].map((k) => piece(roundBox(0.008, 0.026, 0.036, 0.003), c.accent, [k * 0.044, G + 0.07, 0.02], { ink: false })), // elastic sides
  ],
  // Ankle boot with a thicker sole
  boot: (c) => [
    sole(c.sole, 0.042, 0, 0.055),
    piece(roundBox(0.1, 0.02, 0.09, 0.006), c.sole, [0, G + 0.05, -0.04]), // heel
    upper(c.upper, 0.074, 0.003),
    ankleCollar(c.upper, 0.085, 0.19, 0.05),
    ...laces(c.accent, 0.165, 0.75, 4),
  ],

  // ---------- catalog version 2 ----------
  // Running shoe: a deep midsole that rises at the heel, a snug mesh upper, a swept stripe, a heel tab
  runner: (c) => [
    sole(shade(c.sole, 0.6), 0.014),
    sole(c.sole, 0.034, 0.012, 0.054),
    upper(c.upper, 0.07, -0.002),
    ankleCollar(c.upper, 0.08, 0.122),
    piece(roundBox(0.03, 0.045, 0.018, 0.007), c.accent, [0, G + 0.125, -0.078]), // heel tab
    ...laces(c.accent, 0.127),
    ...[-1, 1].map((k) => piece(roundBox(0.007, 0.015, 0.11, 0.003), c.accent, [k * 0.045, G + 0.076, 0.035], { rotate: [0.4, 0, 0], ink: false })), // swept stripe
  ],
  // Chunky trainer: a thick two-layer stepped sole, a padded collar, overlays on the toe and sides
  chunky: (c) => [
    sole(shade(c.sole, 0.84), 0.03, 0, 0.058),
    sole(c.sole, 0.028, 0.028, 0.061),
    upper(c.upper, 0.082, 0.004),
    piece(loft([[0, 0.05, 0.05, 0, 2.3], [0.026, 0.042, 0.042, 0, 2.2]], { seg: 12, sub: 1 }), c.accent ?? c.upper, [0, G + 0.054, 0.134]), // toe overlay
    ...[-1, 1].map((k) => piece(roundBox(0.01, 0.036, 0.1, 0.004), c.accent ?? c.upper, [k * 0.051, G + 0.086, 0.01], { ink: false })), // side overlays
    ankleCollar(shade(c.upper, 0.88), 0.095, 0.142, 0.052), // padded collar
    ...laces(shade(c.upper, 0.7), 0.14),
  ],
  // Slides worn with socks: a flat sole, one wide strap over the instep, the sock up over the ankle
  slides: (c) => [
    sole(c.sole, 0.034, 0, 0.056),
    upper(c.accent, 0.058, -0.003), // the socked foot
    ankleCollar(c.accent, 0.065, 0.15, 0.047),
    piece(shell([[0, 0.057, 0.05, 0, 2.2], [0.095, 0.054, 0.042, 0.006, 2.2]], 1.45, TAU - 1.45, 0.012, { seg: 12, sub: 1 }), c.upper, [0, G + 0.054, 0.05], { rotate: [H, 0, 0] }), // the strap
    piece(roundBox(0.045, 0.008, 0.05, 0.003), shade(c.upper, 1.5), [0, G + 0.105, 0.088], { rotate: [0.1, 0, 0], ink: false }), // logo band on the strap
  ],
};

// For uniforms built on the same body (recipes-football.js)
export { CHEST, ARM, FORE, THIGH, SHIN, LEG, top, wear, hand, hips, shortSleeves, upperInk, foreInk, thighInk, shinInk };
