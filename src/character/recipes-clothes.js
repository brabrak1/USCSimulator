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

  // ---------- catalog version 2 ----------
  // Short-sleeve polo: a flat two-piece collar, a buttoned placket, banded sleeves
  polo: (c) => ({
    chest: (skin) => [
      body(c.main, 0.352),
      piece(box(0.354, 0.022, 0.228, 0.008), c.main, [0, -0.012, 0]),
      piece(tube(0.064, 0.08, 0.03, 10), c.main, [0, 0.45, 0.002]), // collar band
      ...[-1, 1].map((s) => piece(box(0.07, 0.012, 0.075, 0.004), shade(c.main, 0.93), [s * 0.04, 0.447, 0.07], { rotate: [0.38, s * 0.62, s * -0.32] })), // collar points lying on the chest
      piece(box(0.036, 0.12, 0.012, 0.004), shade(c.main, 0.9), [0, 0.375, 0.113]), // placket
      ...[0.405, 0.365, 0.33].map((y) => piece(ball(0.0065), '#ECE8DF', [0, y, 0.12])),
      neck(skin),
      ...shoulders(c.main),
    ],
    upperArm: (skin) => [
      piece(limb(0.043, B.upperArm + 0.05), skin, [0, -B.upperArm / 2, 0]),
      piece(limb(0.053, 0.17), c.main, [0, -0.05, 0]),
      piece(tube(0.054, 0.054, 0.022), shade(c.main, 0.82), [0, -0.128, 0]), // ribbed band
    ],
    forearm: (skin, side) => [piece(limb(0.04, B.forearm + 0.03), skin, [0, -B.forearm / 2 + 0.02, 0]), ...hand(skin, side)],
  }),
  // Long-sleeve T-shirt: a tee's thin collar and hem, slim sleeves to the wrist without a cuff band
  'long-sleeve-tee': (c) => ({
    chest: (skin) => [
      body(c.main, 0.35),
      piece(box(0.352, 0.016, 0.227, 0.006), c.trim, [0, -0.014, 0]),
      piece(tube(0.06, 0.076, 0.018, 10), c.trim, [0, 0.447, 0.004]),
      neck(skin),
      ...shoulders(c.main),
    ],
    upperArm: () => [piece(limb(0.046, B.upperArm + 0.05), c.main, [0, -B.upperArm / 2, 0])],
    forearm: (skin, side) => [
      piece(limb(0.042, B.forearm + 0.02), c.main, [0, -B.forearm / 2 + 0.015, 0]),
      piece(tube(0.043, 0.044, 0.02), c.main, [0, -B.forearm + 0.03, 0]), // a little bunched at the wrist
      ...hand(skin, side),
    ],
    logo: { front: [0.17, 0.077, 0.3], frontWithPack: [0.15, 0.068, 0.3], back: null },
  }),
  // Oversized T-shirt: wide and long in the body, dropped shoulders, sleeves to the elbow
  'oversized-tee': (c) => ({
    chest: (skin) => [
      piece(roundBox(0.405, 0.535, 0.245, 0.075), c.main, [0, 0.182, 0]),
      piece(box(0.408, 0.02, 0.248, 0.008), c.trim, [0, -0.083, 0]), // hem, down over the hips
      piece(tube(0.064, 0.08, 0.02, 10), c.trim, [0, 0.448, 0.004]),
      neck(skin),
      ...[-1, 1].map((s) => piece(ball(0.07), c.main, [s * 0.19, B.shoulder - 0.03, 0], { scale: [1, 0.85, 1.05] })),
    ],
    upperArm: (skin) => [
      piece(limb(0.043, B.upperArm + 0.05), skin, [0, -B.upperArm / 2, 0]),
      piece(limb(0.066, 0.27), c.main, [0, -0.1, 0]), // wide sleeve to the elbow
      piece(tube(0.067, 0.07, 0.018), c.trim, [0, -0.225, 0]),
    ],
    forearm: (skin, side) => [piece(limb(0.04, B.forearm + 0.03), skin, [0, -B.forearm / 2 + 0.02, 0]), ...hand(skin, side)],
    logo: { front: [0.22, 0.1, 0.27], frontWithPack: [0.17, 0.077, 0.27], back: [0.26, 0.12, 0.25] },
  }),
  // Quarter-zip pullover: tall stand-up collar with a short zip down the front, ribbed hem and cuffs
  'quarter-zip': (c) => ({
    chest: (skin) => [
      body(c.main, 0.362),
      piece(box(0.366, 0.05, 0.231, 0.018), c.trim, [0, -0.008, 0]),
      piece(tube(0.069, 0.083, 0.085, 10), c.main, [0, 0.468, 0.0]), // stand-up collar
      piece(box(0.05, 0.13, 0.014, 0.005), c.trim, [0, 0.4, 0.111], { rotate: [-0.08, 0, 0] }), // the zip's opening
      piece(box(0.006, 0.13, 0.016, 0.002), '#C9C6BF', [0, 0.4, 0.113], { rotate: [-0.08, 0, 0] }), // zip teeth
      piece(box(0.014, 0.03, 0.012, 0.003), '#D9D5CC', [0.012, 0.47, 0.085]), // zip pull
      neck(skin),
      ...shoulders(c.main),
    ],
    ...longSleeves(c.main, c.trim),
  }),
  // An open overshirt (flannel, chambray, corduroy) over a T-shirt: point collar, two chest pockets, buttons down each edge, long tails
  overshirt: (c) => {
    const line = c.stripe ?? shade(c.main, 0.7);
    return {
      chest: (skin) => [
        body(c.main, 0.37),
        ...[0.05, 0.16, 0.27, 0.38].map((y) => piece(box(0.374, 0.012, 0.229, 0.004), line, [0, y, 0])), // the check's lines
        piece(box(0.13, 0.43, 0.03, 0.01), c.second, [0, 0.218, 0.103]), // the T-shirt down the front
        piece(tube(0.06, 0.074, 0.018, 10), c.second, [0, 0.446, 0.004]),
        ...[-1, 1].flatMap((s) => [
          piece(box(0.03, 0.47, 0.034, 0.008), c.main, [s * 0.08, 0.205, 0.104]), // the open fronts
          ...[0.08, 0.18, 0.28].map((y) => piece(ball(0.0075), line, [s * 0.08, y, 0.123])),
          piece(box(0.074, 0.075, 0.012, 0.004), shade(c.main, 0.9), [s * 0.125, 0.315, 0.116]), // chest pocket
          piece(box(0.078, 0.022, 0.016, 0.004), line, [s * 0.125, 0.355, 0.118]), // pocket flap
          piece(box(0.085, 0.014, 0.07, 0.004), c.main, [s * 0.06, 0.448, 0.065], { rotate: [0.45, s * 0.55, s * -0.5] }), // collar point
        ]),
        piece(box(0.372, 0.06, 0.228, 0.02), c.main, [0, -0.045, -0.004]), // shirt tails
        neck(skin),
        ...shoulders(c.main),
      ],
      upperArm: () => [
        piece(limb(0.052, B.upperArm + 0.05), c.main, [0, -B.upperArm / 2, 0]),
        piece(tube(0.0525, 0.0525, 0.012), line, [0, -0.12, 0]),
      ],
      forearm: (skin, side) => [
        piece(limb(0.044, B.forearm * 0.55), skin, [0, -B.forearm * 0.72, 0]), // bare below the rolled sleeve
        piece(limb(0.047, B.forearm * 0.5), c.main, [0, -B.forearm * 0.2, 0]),
        piece(tube(0.055, 0.055, 0.05), shade(c.main, 0.86), [0, -B.forearm * 0.44, 0]), // rolled cuff
        ...hand(skin, side),
      ],
    };
  },
  // Varsity jacket: wool body, contrasting sleeves, striped rib-knit collar, hem and cuffs, snaps, a chest letter
  varsity: (c) => {
    const rib = c.trim ?? shade(c.main, 0.75), band = c.main;
    const ribbed = (r0, r1, h, y) => [piece(tube(r0, r1, h, 12), rib, [0, y, 0]), piece(tube(r0 + 0.002, r1 + 0.002, h * 0.28, 12), band, [0, y, 0])];
    return {
      chest: (skin) => [
        piece(roundBox(0.38, 0.47, 0.235, 0.075), c.main, [0, 0.215, 0]),
        piece(box(0.384, 0.06, 0.24, 0.02), rib, [0, -0.012, 0]), // hem
        piece(box(0.386, 0.016, 0.242, 0.006), band, [0, -0.012, 0]),
        ...ribbed(0.072, 0.09, 0.05, 0.452), // collar
        piece(box(0.012, 0.44, 0.012, 0.004), shade(c.main, 0.7), [0, 0.215, 0.118]), // the closed front
        ...[0.06, 0.15, 0.24, 0.33].map((y) => piece(ball(0.009), rib, [0, y, 0.124])), // snaps
        piece(box(0.07, 0.085, 0.012, 0.012), rib, [-0.095, 0.33, 0.118]), // chest letter patch
        piece(box(0.05, 0.065, 0.014, 0.008), c.second, [-0.095, 0.33, 0.12]),
        neck(skin),
        ...[-1, 1].map((s) => piece(ball(0.066), c.second, [s * 0.182, B.shoulder - 0.002, 0], { scale: [1, 0.9, 1.05] })),
      ],
      upperArm: () => [piece(limb(0.056, B.upperArm + 0.05), c.second, [0, -B.upperArm / 2, 0])],
      forearm: (skin, side) => [
        piece(limb(0.05, B.forearm + 0.02), c.second, [0, -B.forearm / 2 + 0.025, 0]),
        piece(tube(0.05, 0.05, 0.05), rib, [0, -B.forearm + 0.045, 0]),
        piece(tube(0.052, 0.052, 0.014), band, [0, -B.forearm + 0.045, 0]),
        ...hand(skin, side),
      ],
    };
  },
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

  // ---------- catalog version 2 ----------
  // Cargo pants: roomy straight legs, a bellows pocket on the outer thigh, belt line
  cargo: (c) => ({
    sided: true,
    hips: () => [piece(box(0.31, 0.19, 0.195), c.main, [0, 0.01, 0]), piece(box(0.312, 0.03, 0.197, 0.01), shade(c.main, 0.78), [0, 0.085, 0])],
    thigh: (skin, side) => [
      piece(limb(0.086, B.thigh + 0.07), c.main, [0, -B.thigh / 2, 0]),
      piece(box(0.035, 0.12, 0.1, 0.012), shade(c.main, 0.92), [side * 0.088, -0.25, 0.005]), // pocket
      piece(box(0.039, 0.025, 0.104, 0.006), shade(c.main, 0.82), [side * 0.089, -0.19, 0.005]), // its flap
    ],
    shin: () => [
      piece(limb(0.077, B.shin + 0.04), c.main, [0, -B.shin / 2 + 0.02, 0]),
      piece(tube(0.079, 0.08, 0.05), shade(c.main, 0.86), [0, -B.shin + 0.045, 0]),
    ],
  }),
  // Athletic shorts: short and loose, a contrast stripe down the outside, a split hem; crew socks
  'athletic-shorts': (c) => ({
    sided: true,
    hips: () => [piece(box(0.305, 0.18, 0.195), c.main, [0, 0.015, 0]), piece(box(0.307, 0.03, 0.197, 0.01), shade(c.main, 0.8), [0, 0.09, 0])],
    thigh: (skin, side) => [
      piece(limb(0.068, B.thigh + 0.07), skin, [0, -B.thigh / 2, 0]),
      piece(tube(0.084, 0.098, 0.2, 10), c.main, [0, -0.07, 0]),
      piece(box(0.012, 0.19, 0.03, 0.004), '#F1EEE8', [side * 0.094, -0.07, 0]), // side stripe
      piece(box(0.02, 0.035, 0.02, 0.004), skin, [side * 0.097, -0.155, 0]), // the split at the hem
    ],
    shin: (skin) => [
      piece(limb(0.06, B.shin + 0.04), skin, [0, -B.shin / 2 + 0.02, 0]),
      piece(tube(0.062, 0.066, 0.16, 10), '#EDEAE2', [0, -B.shin + 0.09, 0]), // crew sock
      piece(tube(0.0625, 0.0625, 0.012, 10), shade(c.main, 1.1), [0, -B.shin + 0.155, 0]), // sock stripe
    ],
  }),
  // Pleated skirt to mid-thigh: a waistband at the hips and the pleated skirt
  // on each thigh, so it moves with the legs and lies over the lap when seated
  'pleated-skirt': (c) => ({
    hips: () => [
      piece(box(0.3, 0.17, 0.19), c.main, [0, 0.02, 0]),
      piece(box(0.304, 0.035, 0.194, 0.01), shade(c.main, 0.8), [0, 0.09, 0]), // waistband
    ],
    thigh: (skin) => {
      const pleats = [];
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; pleats.push(piece(box(0.012, 0.2, 0.016, 0.003), shade(c.main, 0.86), [Math.sin(a) * 0.106, -0.1, Math.cos(a) * 0.106], { rotate: [Math.cos(a) * -0.18, 0, Math.sin(a) * 0.18] })); }
      return [
        piece(limb(0.066, B.thigh + 0.07), skin, [0, -B.thigh / 2, 0]),
        piece(tube(0.088, 0.118, 0.22, 12), c.main, [0, -0.1, 0]), // flared skirt panel
        ...pleats,
      ];
    },
    shin: (skin) => [
      piece(limb(0.058, B.shin + 0.04), skin, [0, -B.shin / 2 + 0.02, 0]),
      piece(tube(0.06, 0.064, 0.1, 10), '#EDEAE2', [0, -B.shin + 0.06, 0]), // ankle sock
    ],
  }),
  // Wide-leg trousers: high waist, legs widening to a hem that covers the top of the shoe
  'wide-leg': (c) => ({
    hips: () => [piece(box(0.305, 0.2, 0.195), c.main, [0, 0.015, 0]), piece(box(0.307, 0.03, 0.197, 0.01), shade(c.main, 0.82), [0, 0.1, 0])],
    thigh: () => [piece(tube(0.088, 0.092, B.thigh + 0.05, 10), c.main, [0, -B.thigh / 2, 0])],
    shin: () => [
      piece(tube(0.092, 0.118, B.shin + 0.02, 12), c.main, [0, -B.shin / 2 + 0.03, 0]),
      piece(tube(0.119, 0.12, 0.02, 12), shade(c.main, 0.86), [0, -B.shin + 0.015, 0]), // hem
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

  // ---------- catalog version 2 ----------
  // Running shoe: a deep midsole that rises at the heel, a snug mesh upper, a swept stripe, a heel tab
  runner: (c) => [
    piece(box(0.1, 0.022, 0.27, 0.01), shade(c.sole, 0.7), [0, G + 0.011, 0.05]), // outsole
    piece(box(0.104, 0.034, 0.2, 0.014), c.sole, [0, G + 0.039, 0.0]), // heel stack
    piece(box(0.102, 0.026, 0.13, 0.012), c.sole, [0, G + 0.033, 0.12], { rotate: [0.12, 0, 0] }), // forefoot, tipping up at the toe
    piece(box(0.092, 0.062, 0.235, 0.03), c.upper, [0, G + 0.08, 0.05]),
    piece(box(0.088, 0.05, 0.09, 0.024), c.upper, [0, G + 0.115, -0.03]),
    piece(box(0.03, 0.045, 0.02, 0.008), c.accent, [0, G + 0.13, -0.08]), // heel tab
    piece(box(0.046, 0.01, 0.1, 0.004), shade(c.upper, 0.85), [0, G + 0.112, 0.07], { rotate: [0.38, 0, 0] }), // laces
    ...[-1, 1].map((s) => piece(box(0.006, 0.016, 0.13, 0.003), c.accent, [s * 0.047, G + 0.08, 0.04], { rotate: [0.32, 0, 0] })), // swept stripe
  ],
  // Chunky trainer: a thick two-layer stepped sole, a padded collar, overlays on the toe and sides
  chunky: (c) => [
    piece(box(0.118, 0.026, 0.282, 0.012), c.sole, [0, G + 0.013, 0.05]),
    piece(box(0.114, 0.026, 0.27, 0.012), shade(c.sole, 0.88), [0, G + 0.039, 0.048]),
    piece(box(0.106, 0.068, 0.25, 0.03), c.upper, [0, G + 0.083, 0.047]),
    piece(box(0.11, 0.035, 0.09, 0.016), c.accent ?? c.upper, [0, G + 0.065, 0.13]), // toe overlay
    ...[-1, 1].map((s) => piece(box(0.008, 0.04, 0.12, 0.004), c.accent ?? c.upper, [s * 0.054, G + 0.08, 0.02])), // side overlays
    piece(tube(0.058, 0.06, 0.05, 10), shade(c.upper, 0.92), [0, G + 0.13, -0.03], { scale: [1, 1, 1.15] }), // padded collar
    piece(box(0.05, 0.012, 0.1, 0.004), shade(c.upper, 0.8), [0, G + 0.122, 0.075], { rotate: [0.35, 0, 0] }),
  ],
  // Slides worn with socks: a flat sole, one wide strap over the instep, the sock up over the ankle
  slides: (c) => [
    piece(box(0.106, 0.03, 0.27, 0.012), c.sole, [0, G + 0.015, 0.05]),
    piece(box(0.088, 0.05, 0.235, 0.025), c.accent, [0, G + 0.054, 0.045]), // the socked foot
    piece(tube(0.05, 0.052, 0.09, 10), c.accent, [0, G + 0.105, -0.02]), // sock over the ankle
    piece(box(0.112, 0.045, 0.1, 0.014), c.upper, [0, G + 0.065, 0.08]), // the strap
    piece(box(0.06, 0.008, 0.07, 0.003), shade(c.upper, 1.35), [0, G + 0.089, 0.08]), // logo band on the strap
  ],
};
