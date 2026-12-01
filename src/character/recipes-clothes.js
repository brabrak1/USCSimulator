// Clothing recipes: upper-body shapes, lower-body shapes, and shoes. Each
// returns the pieces for the body parts it covers, built around the common
// skeleton, so sleeves and trouser legs follow the same joints on everyone.
//   colors: { main, second?, trim? } for clothes; { upper, sole, accent } for shoes.
import { BODY as B, piece, box, roundBox, limb, ball, tube, shade } from './parts.js';

const hand = (skin, side) => [
  piece(ball(0.042), skin, [0, -B.forearm - 0.025, 0.004], { scale: [0.7, 1.15, 1] }),
  piece(ball(0.018), skin, [side * -0.022, -B.forearm - 0.02, 0.022], { scale: [1, 1.6, 1] }), // thumb
];
const neck = (skin) => piece(tube(0.05, 0.052, 0.09), skin, [0, 0.49, 0.005]);
const body = (color, width = 0.36) => piece(roundBox(width, 0.47, 0.225, 0.07), color, [0, 0.215, 0]);
const shoulders = (color) => [-1, 1].map((s) => piece(ball(0.062), color, [s * 0.178, B.shoulder - 0.002, 0], { scale: [1, 0.9, 1.05] }));
const longSleeves = (color, trim) => ({
  upperArm: () => [piece(limb(0.05, B.upperArm + 0.05), color, [0, -B.upperArm / 2, 0])],
  forearm: (skin, side) => [
    piece(limb(0.045, B.forearm + 0.03), color, [0, -B.forearm / 2 + 0.02, 0]),
    piece(tube(0.049, 0.049, 0.045), trim, [0, -B.forearm + 0.045, 0]), // cuff
    ...hand(skin, side),
  ],
});

// Each top: { chest(colors, skin), upperArm(skin), forearm(skin, side), logo: where "USC" goes, or absent }
export const TOPS = {
  // Hooded sweatshirt (the original player top)
  hoodie: (c) => ({
    chest: (skin) => [
      body(c.main),
      piece(box(0.37, 0.07, 0.235, 0.02), c.trim, [0, -0.005, 0]), // hem band
      piece(box(0.22, 0.1, 0.03, 0.01), c.trim, [0, 0.1, 0.107]), // front pocket
      piece(ball(1), c.main, [0, 0.455, -0.085], { scale: [0.165, 0.085, 0.115] }), // hood lying on the back
      piece(tube(0.075, 0.095, 0.06, 10), c.main, [0, 0.455, 0.0]), // collar
      neck(skin),
      ...[-1, 1].map((s) => piece(box(0.012, 0.1, 0.01, 0.003), '#F1EEE8', [s * 0.032, 0.375, 0.114])), // drawstrings
      ...shoulders(c.main),
    ],
    ...longSleeves(c.main, c.trim),
    logo: { front: [0.2, 0.091, 0.29], frontWithPack: [0.16, 0.073, 0.29], back: [0.24, 0.11, 0.27] },
  }),
  // Crewneck sweatshirt: ribbed collar, hem, and cuffs, no hood
  crewneck: (c) => ({
    chest: (skin) => [
      body(c.main),
      piece(box(0.368, 0.055, 0.232, 0.02), c.trim, [0, -0.008, 0]),
      piece(tube(0.066, 0.086, 0.035, 10), c.trim, [0, 0.452, 0.002]),
      neck(skin),
      ...shoulders(c.main),
    ],
    ...longSleeves(c.main, c.trim),
    logo: { front: [0.22, 0.1, 0.295], frontWithPack: [0.16, 0.073, 0.295], back: [0.24, 0.11, 0.27] },
  }),
  // T-shirt: short sleeves, bare forearms
  tee: (c) => ({
    chest: (skin) => [
      body(c.main, 0.35),
      piece(box(0.352, 0.02, 0.227, 0.008), c.trim, [0, -0.012, 0]),
      piece(tube(0.062, 0.078, 0.022, 10), c.trim, [0, 0.448, 0.004]),
      neck(skin),
      ...shoulders(c.main),
    ],
    upperArm: (skin) => [
      piece(limb(0.043, B.upperArm + 0.05), skin, [0, -B.upperArm / 2, 0]),
      piece(limb(0.054, 0.19), c.main, [0, -0.06, 0]), // the sleeve
      piece(tube(0.055, 0.056, 0.018), c.trim, [0, -0.148, 0]),
    ],
    forearm: (skin, side) => [piece(limb(0.04, B.forearm + 0.03), skin, [0, -B.forearm / 2 + 0.02, 0]), ...hand(skin, side)],
    logo: { front: [0.17, 0.077, 0.3], frontWithPack: [0.15, 0.068, 0.3], back: null },
  }),
  // Lightweight jacket worn open over a shirt (second color)
  jacket: (c) => ({
    chest: (skin) => [
      body(c.main),
      piece(box(0.105, 0.44, 0.03, 0.008), c.second, [0, 0.215, 0.1]), // the shirt showing down the front
      ...[-1, 1].map((s) => piece(box(0.022, 0.45, 0.034, 0.008), c.trim, [s * 0.062, 0.212, 0.101])), // jacket edges
      ...[-1, 1].map((s) => piece(box(0.075, 0.03, 0.06, 0.01), c.main, [s * 0.062, 0.448, 0.05], { rotate: [0.5, s * 0.5, s * -0.35] })), // collar
      piece(box(0.368, 0.05, 0.232, 0.018), c.trim, [0, -0.01, 0]),
      piece(tube(0.058, 0.07, 0.02, 10), c.second, [0, 0.446, 0.004]),
      neck(skin),
      ...shoulders(c.main),
    ],
    ...longSleeves(c.main, c.trim),
  }),
  // Layered: a quilted vest over a long-sleeved shirt (second color)
  'vest-layer': (c) => ({
    chest: (skin) => [
      body(c.main, 0.37),
      ...[0.06, 0.17, 0.28, 0.38].map((y) => piece(box(0.374, 0.01, 0.229, 0.004), c.trim, [0, y, 0])), // quilting
      piece(box(0.014, 0.45, 0.012, 0.004), '#D9D5CC', [0, 0.215, 0.114]), // zip
      piece(tube(0.07, 0.085, 0.065, 10), c.main, [0, 0.458, 0.0]), // stand-up collar
      neck(skin),
      ...shoulders(c.second),
    ],
    ...longSleeves(c.second, shade(c.second, 0.82)),
  }),
};

// Each bottom: { hips(), thigh(skin), shin(skin) }
export const BOTTOMS = {
  // Jeans with a turned cuff (the original)
  jeans: (c) => ({
    hips: () => [piece(box(0.3, 0.19, 0.19), c.main, [0, 0.01, 0])],
    thigh: () => [piece(limb(0.078, B.thigh + 0.07), c.main, [0, -B.thigh / 2, 0])],
    shin: () => [
      piece(limb(0.07, B.shin + 0.04), c.main, [0, -B.shin / 2 + 0.02, 0]),
      piece(tube(0.074, 0.076, 0.06), shade(c.main, 0.82), [0, -B.shin + 0.05, 0]),
    ],
  }),
  // Straight trousers, a little slimmer, no cuff
  trousers: (c) => ({
    hips: () => [piece(box(0.295, 0.19, 0.185), c.main, [0, 0.01, 0]), piece(box(0.3, 0.03, 0.19, 0.01), shade(c.main, 0.8), [0, 0.085, 0])], // belt line
    thigh: () => [piece(limb(0.074, B.thigh + 0.07), c.main, [0, -B.thigh / 2, 0])],
    shin: () => [
      piece(limb(0.064, B.shin + 0.04), c.main, [0, -B.shin / 2 + 0.02, 0]),
      piece(tube(0.066, 0.07, 0.07), c.main, [0, -B.shin + 0.045, 0]),
    ],
  }),
  // Shorts to above the knee, with ankle socks
  shorts: (c) => ({
    hips: () => [piece(box(0.3, 0.19, 0.19), c.main, [0, 0.01, 0])],
    thigh: (skin) => [
      piece(limb(0.068, B.thigh + 0.07), skin, [0, -B.thigh / 2, 0]),
      piece(limb(0.086, 0.31), c.main, [0, -0.105, 0]),
      piece(tube(0.0865, 0.0865, 0.02), shade(c.main, 0.9), [0, -0.25, 0]), // hem
    ],
    shin: (skin) => [
      piece(limb(0.06, B.shin + 0.04), skin, [0, -B.shin / 2 + 0.02, 0]),
      piece(tube(0.062, 0.066, 0.1), '#EDEAE2', [0, -B.shin + 0.06, 0]), // sock
    ],
  }),
  // Joggers: loose in the thigh, gathered at the ankle
  joggers: (c) => ({
    hips: () => [
      piece(box(0.305, 0.19, 0.195), c.main, [0, 0.01, 0]),
      ...[-1, 1].map((s) => piece(box(0.01, 0.07, 0.008, 0.003), '#EDEAE2', [s * 0.022, 0.045, 0.099])), // drawstring
    ],
    thigh: () => [piece(limb(0.083, B.thigh + 0.07), c.main, [0, -B.thigh / 2, 0])],
    shin: (skin) => [
      piece(limb(0.069, B.shin - 0.02), c.main, [0, -B.shin / 2 + 0.045, 0]),
      piece(tube(0.058, 0.06, 0.055), shade(c.main, 0.8), [0, -B.shin + 0.085, 0]), // gathered cuff
      piece(tube(0.05, 0.052, 0.07), skin, [0, -B.shin + 0.03, 0]), // a little ankle
    ],
  }),
};

// Shoes: every sole's underside is exactly at the ground (BODY.ankle below the ankle joint)
const G = -B.ankle;
export const SHOES = {
  // Low sneaker with a side stripe (the original)
  sneaker: (c) => [
    piece(box(0.105, 0.03, 0.27, 0.012), c.sole, [0, G + 0.015, 0.05]),
    piece(box(0.098, 0.07, 0.25, 0.03), c.upper, [0, G + 0.06, 0.047]),
    piece(box(0.094, 0.05, 0.1, 0.022), c.upper, [0, G + 0.095, -0.02]),
    piece(box(0.05, 0.012, 0.09, 0.004), shade(c.upper, 0.8), [0, G + 0.098, 0.075], { rotate: [0.35, 0, 0] }), // laces
    ...[-1, 1].map((s) => piece(box(0.006, 0.022, 0.1, 0.002), c.accent, [s * 0.05, G + 0.058, 0.04])),
  ],
  // High-top: canvas up over the ankle, pale toe cap
  'high-top': (c) => [
    piece(box(0.106, 0.034, 0.272, 0.012), c.sole, [0, G + 0.017, 0.05]),
    piece(box(0.098, 0.07, 0.25, 0.03), c.upper, [0, G + 0.062, 0.047]),
    piece(box(0.096, 0.115, 0.115, 0.024), c.upper, [0, G + 0.118, -0.016]), // ankle collar
    piece(box(0.1, 0.045, 0.07, 0.02), c.sole, [0, G + 0.05, 0.142]), // toe cap
    piece(box(0.046, 0.012, 0.1, 0.004), c.sole, [0, G + 0.104, 0.07], { rotate: [0.42, 0, 0] }), // laces
    ...[-1, 1].map((s) => piece(ball(0.016), c.accent, [s * 0.049, G + 0.125, -0.02], { scale: [0.3, 1, 1] })), // ankle patch
  ],
  // Flat slip-on
  'slip-on': (c) => [
    piece(box(0.105, 0.036, 0.268, 0.012), c.sole, [0, G + 0.018, 0.05]),
    piece(box(0.098, 0.05, 0.25, 0.022), c.upper, [0, G + 0.055, 0.047]),
    piece(box(0.092, 0.035, 0.09, 0.016), c.upper, [0, G + 0.078, -0.024]),
    ...[-1, 1].map((s) => piece(box(0.006, 0.026, 0.04, 0.002), c.accent, [s * 0.05, G + 0.066, 0.03])), // elastic sides
  ],
  // Ankle boot with a thicker sole
  boot: (c) => [
    piece(box(0.108, 0.042, 0.275, 0.012), c.sole, [0, G + 0.021, 0.05]),
    piece(box(0.1, 0.075, 0.255, 0.03), c.upper, [0, G + 0.072, 0.048]),
    piece(box(0.097, 0.13, 0.118, 0.026), c.upper, [0, G + 0.128, -0.014]),
    piece(box(0.044, 0.012, 0.1, 0.004), c.accent, [0, G + 0.112, 0.068], { rotate: [0.45, 0, 0] }),
  ],
};
