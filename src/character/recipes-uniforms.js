// Uniforms: the Trojan Marching Band's, and a DPS officer's cap. Recipes like
// the others (recipes-*.js); used by the minigames (src/minigames/) and never
// chosen for students, so they are not in the catalog.
//
// The band's is drawn from the band's own photographs of the 2020s (looked at,
// not copied in: uscband.usc.edu, flickr.com/photos/usctmb) and USC's account of
// the helmet (today.usc.edu, "Celebrates Its Spirited History"): a cardinal
// jacket under a white bib edged in gold that comes to a point below the waist,
// the Trojan head on it; white gauntlet cuffs with a gold stripe, white gloves;
// cardinal trousers with a gold stripe between two white ones; black shoes under
// white spats; a gold cape bordered in cardinal; dark glasses; and a gold helmet
// with an embossed visor, cheek guards and an ostrich plume from front to nape.
import { piece, ball, tube, torus, bar, loft, shell, patch, plate, roundBox, lock, shade } from './parts.js';
import { ARM, FORE, THIGH, SHOES, top, wear, hand, hips, upperInk, foreInk, thighInk, shinInk } from './recipes-clothes.js';

const TAU = Math.PI * 2, H = Math.PI / 2, SIDES = [-1, 1];
const GOLD = '#FFC20E', WHITE = '#F6F4F0', METAL = '#E9BC4A', ENGRAVED = '#8F661C';
const flat = { ink: false }, here = [0, 0, 0];

// ---------- the jacket, with its bib and cape ----------
// The bib's outline, half of it: [height, half width]; `by` comes in from the edge
const BIB = [[-0.135, 0.022], [-0.075, 0.104], [0.04, 0.113], [0.16, 0.127], [0.28, 0.145], [0.36, 0.156], [0.405, 0.142]];
const bib = (by) => BIB.map(([y, w], i) => { const half = Math.max(0.006, w - by); return [y + (i === 0 ? by * 1.05 : i === 1 ? by * 0.6 : 0), -half, half]; });
// The Trojan head, looking to the figure's left: rows [height, back edge, front edge]
const CREST = [[-0.086, -0.074, -0.04], [-0.06, -0.09, 0.0], [-0.01, -0.1, 0.03], [0.035, -0.096, 0.05], [0.066, -0.076, 0.07], [0.083, -0.045, 0.066], [0.092, -0.012, 0.045]];
const DOME = [[-0.02, -0.05, -0.018], [0.0, -0.053, 0.0], [0.012, -0.053, 0.064], [0.034, -0.044, 0.056], [0.05, -0.022, 0.036]];
const FACE = [[-0.084, -0.022, 0.028], [-0.066, -0.014, 0.05], [-0.042, 0.0, 0.052], [-0.03, 0.0, 0.066], [-0.006, 0.004, 0.058], [0.004, 0.004, 0.056]];
const NECK = [[-0.088, -0.05, -0.028], [-0.05, -0.054, -0.022], [-0.022, -0.052, -0.02]];
const moved = (rows, y, k) => rows.map(([a, b, c]) => [y + a * k, b * k, c * k]);

const CAPE = [[-0.4, 0.285, 0.275], [-0.2, 0.268, 0.25], [0.05, 0.248, 0.212], [0.22, 0.24, 0.182], [0.34, 0.234, 0.152], [0.4, 0.2, 0.125], [0.432, 0.12, 0.096]];
const cape = (color) => {
  const wide = 1.16, edge = (a, b) => piece(shell(CAPE.map(([y, w, d]) => [y, w + 0.004, d + 0.004]), a, b, 0.018, { seg: 2 }), color, here, flat);
  return [
    piece(shell(CAPE, Math.PI - wide, Math.PI + wide, 0.01, { seg: 14 }), GOLD),
    edge(Math.PI - wide, Math.PI - wide + 0.17), edge(Math.PI + wide - 0.17, Math.PI + wide),
    piece(shell([[-0.402, 0.29, 0.28], [-0.35, 0.285, 0.273]], Math.PI - wide, Math.PI + wide, 0.018, { seg: 14 }), color, here, flat), // along the bottom
    ...[-0.6, -0.2, 0.2, 0.6].map((a) => piece(shell([[-0.35, 0.284, 0.273], [0.05, 0.249, 0.213], [0.3, 0.238, 0.166]], Math.PI + a - 0.012, Math.PI + a + 0.012, 0.008, { seg: 1 }), shade(GOLD, 0.78), here, flat)), // folds
  ];
};
const jacket = (c) => top(0.014, (s) => {
  const mark = (rows, color, out) => piece(patch(s, moved(rows, 0.205, 1.06), out, { seg: 4 }), color, here, flat);
  return [
    piece(loft(s, { seg: 18 }), c.main),
    piece(patch(s, bib(-0.01), 0.004, { seg: 8 }), c.main),
    piece(patch(s, bib(0), 0.009, { seg: 8 }), GOLD, here, flat),
    piece(patch(s, bib(0.023), 0.012, { seg: 8 }), c.main, here, flat),
    piece(patch(s, bib(0.03), 0.015, { seg: 8 }), WHITE, here, flat),
    mark(CREST, c.main, 0.018), mark(DOME, GOLD, 0.021), mark(NECK, GOLD, 0.021), mark(FACE, GOLD, 0.021),
    mark([[-0.004, 0.022, 0.05], [0.006, 0.018, 0.056]], c.main, 0.023), // the eye
    mark([[-0.05, 0.034, 0.053], [-0.044, 0.03, 0.054]], c.main, 0.023), // the mouth
    piece(shell([[0.418, 0.094, 0.094, 0.002], [0.476, 0.078, 0.082]], 0.16, TAU - 0.16, 0.012, { seg: 16, sub: 1 }), c.main), // standing collar
    piece(shell([[0.462, 0.0835, 0.0865, 0.001], [0.478, 0.08, 0.084]], 0.16, TAU - 0.16, 0.006, { seg: 16, sub: 1 }), GOLD, here, flat),
    ...SIDES.flatMap((k) => [ // the wing over each shoulder, its edge standing out past the sleeve
      piece(roundBox(0.13, 0.024, 0.17, 0.01), c.main, [k * 0.2, 0.405, -0.004], { rotate: [0, 0, k * -0.2] }),
      piece(bar(0.1, 0.006, 0.012), GOLD, [k * 0.192, 0.4195, 0.066], { rotate: [0, 0, k * -0.2], ink: false }),
    ]),
    ...cape(c.main),
  ];
}, {
  upperArm: () => [wear(ARM, 0.013, c.main, upperInk)],
  forearm: (skin, side) => [
    wear(FORE, 0.012, c.main, foreInk),
    piece(loft([[-0.232, 0.053, 0.056], [-0.115, 0.069, 0.072]], { seg: 14 }), WHITE), // the gauntlet
    piece(tube(0.0725, 0.0705, 0.02, 14), GOLD, [0, -0.1, 0], flat),
    piece(tube(0.0715, 0.0725, 0.008, 14), c.main, [0, -0.086, 0], flat),
    ...hand(WHITE, side),
  ],
});

// ---------- trousers and shoes ----------
const stripes = (side, x, y, tall, tilt) => [[0, 0.03, GOLD, 0.014], [-0.0235, 0.011, WHITE, 0.013], [0.0235, 0.011, WHITE, 0.013]]
  .map(([z, wide, color, out]) => piece(roundBox(out, tall, wide, 0.003), color, [side * x, y, z], { rotate: [0, 0, side * tilt], ink: false }));
const trousers = (c) => ({
  sided: true, sidedShins: true,
  hips: () => [hips(0.006, c.main)],
  thigh: (skin, side) => [wear(THIGH, 0.007, c.main, thighInk), ...stripes(side, 0.0865, -0.245, 0.36, 0.055)],
  shin: (skin, side) => [
    piece(loft([[-0.392, 0.071, 0.077], [-0.25, 0.069, 0.074, -0.003], [-0.1, 0.074, 0.079, -0.004], [0, 0.074, 0.078], [0.045, 0.046]], { seg: 12 }), c.main, here, shinInk),
    ...stripes(side, 0.0695, -0.195, 0.392, 0.008),
  ],
});
const spats = () => {
  const black = { upper: '#17171A', sole: '#0E0E10', accent: '#17171A' }, G = -0.085;
  return [
    ...SHOES['slip-on'](black),
    piece(loft([[0.032, 0.055, 0.082, 0.004], [0.06, 0.056, 0.078, 0.004], [0.1, 0.053, 0.064, -0.006], [0.15, 0.054, 0.06, -0.01]], { seg: 16 }), WHITE, [0, G, -0.012]),
    piece(roundBox(0.092, 0.03, 0.1, 0.013), WHITE, [0, G + 0.068, 0.078], { rotate: [0.3, 0, 0] }), // over the instep
    ...SIDES.flatMap((k) => [0.055, 0.08, 0.105].map((y) => piece(ball(0.005, 6), '#2B2B2E', [k * 0.055, G + y, 0.012], flat))), // buttons
  ];
};

// ---------- the helmet ----------
// A plate round the brow from angle -a to a: bottom and top edge given per angle, leaning outward toward the top
function browPlate(a, low, high, out, thick) {
  const sheet = (by) => [0, 0.5, 1].map((t) => Array.from({ length: 17 }, (_, i) => {
    const q = -a + (2 * a * i) / 16, y = low(q) + (high(q) - low(q)) * t, w = 0.156 + by - Math.max(0, y - 0.09) * 0.22, d = 0.172 + by - Math.max(0, y - 0.09) * 0.2;
    return [Math.sin(q) * w, y, Math.cos(q) * d - 0.006];
  }));
  return plate(sheet(out), sheet(out - thick));
}
const helmet = (hy, color) => {
  const a = 1.42, low = (q) => 0.05 - 0.012 * Math.cos(q), high = (q) => 0.082 + 0.078 * Math.max(0, Math.cos(q)) ** 1.5;
  const at = [0, hy, 0], plume = [], reds = [color, shade(color, 1.28), shade(color, 0.8)];
  // The plume: thick tufts from over the brow, round the crown and down to the nape, with loose feathers
  for (let i = 0; i < 11; i++) {
    const t = i / 10, q = -0.42 + t * 2.4, r = 0.232 - 0.02 * t, y = hy + 0.05 + Math.cos(q) * r, z = -0.012 - Math.sin(q) * r, up = Math.PI - q;
    plume.push(piece(ball(0.07, 8), reds[i % 3], [0, y, z], { scale: [1.12 + 0.2 * Math.sin(t * Math.PI), 1.05, 0.86], rotate: [-q, 0, 0] }));
    const feather = (x, lean, side, long) => plume.push(piece(lock(long, 0.024), reds[(i + (x > 0 ? 1 : 2)) % 3], [x, y, z], { rotate: [up + lean, 0, side], ink: false }));
    for (const k of SIDES) { feather(k * 0.045, i % 2 ? 0.4 : -0.15, k * -0.42, 0.125); feather(k * 0.06, i % 2 ? -0.1 : 0.45, k * -0.95, 0.115); }
    feather(0, i % 2 ? -0.3 : 0.5, 0, 0.12);
  }
  const ring = (q, y, r) => piece(torus(r, 0.0035, TAU, 9), ENGRAVED, [Math.sin(q) * 0.162, hy + y, Math.cos(q) * 0.178 - 0.006], { rotate: [0, q, 0], ink: false });
  return [
    piece(loft([[0.05, 0.149, 0.16, -0.008], [0.1, 0.151, 0.162, -0.008], [0.15, 0.134, 0.144, -0.009], [0.195, 0.09, 0.098, -0.01], [0.216, 0.02, 0.02, -0.01]], { seg: 18 }), METAL, at),
    piece(shell([[-0.085, 0.128, 0.146, -0.014], [-0.02, 0.143, 0.158, -0.01], [0.06, 0.15, 0.161, -0.008]], 1.75, TAU - 1.75, 0.012, { seg: 12 }), METAL, at), // down the back of the neck
    piece(browPlate(a, low, high, 0.012, 0.012), METAL, at),
    piece(browPlate(a, low, (q) => low(q) + 0.011, 0.0155, 0.01), shade(METAL, 1.12), at, flat),
    piece(browPlate(a, (q) => high(q) - 0.009, high, 0.0155, 0.01), shade(METAL, 1.12), at, flat),
    // Its embossed scrolls
    ring(0, 0.106, 0.026), ring(0, 0.106, 0.012), ...SIDES.flatMap((k) => [ring(k * 0.36, 0.1, 0.021), ring(k * 0.36, 0.1, 0.009), ring(k * 0.67, 0.088, 0.016), ring(k * 0.94, 0.076, 0.011)]),
    ...SIDES.flatMap((k) => [
      piece(loft([[-0.1, 0.006, 0.014, 0.022], [-0.075, 0.007, 0.03, 0.014], [-0.03, 0.007, 0.026, 0], [0.01, 0.007, 0.034, -0.004], [0.052, 0.007, 0.036, -0.006]], { seg: 10 }), METAL, [k * 0.139, hy, 0.034], { rotate: [0, k * 0.42, k * 0.07] }), // cheek guard
      piece(torus(0.015, 0.0035, TAU, 8), ENGRAVED, [k * 0.1475, hy + 0.012, 0.03], { rotate: [0, H + k * -0.05, 0], ink: false }),
      piece(torus(0.011, 0.0035, TAU, 8), ENGRAVED, [k * 0.1465, hy - 0.062, 0.05], { rotate: [0, H + k * -0.05, 0], ink: false }),
      piece(bar(0.011, 0.012, 0.13), '#1A1A1D', [k * 0.088, hy - 0.112, 0.062], { rotate: [0.15, k * -0.85, 0], ink: false }), // chin strap
      piece(shell([[-0.017, 0.118, 0.143], [0.004, 0.124, 0.147], [0.034, 0.124, 0.146]], k * 0.4 - 0.31, k * 0.4 + 0.31, 0.01, { seg: 5, sub: 1 }), '#101013', at), // dark glasses
      piece(bar(0.036, 0.006, 0.004), '#5C6470', [k * 0.052, hy + 0.022, 0.1395], { rotate: [0, k * 0.4, k * 0.12], ink: false }), // the light on them
    ]),
    piece(bar(0.04, 0.009, 0.008), '#101013', [0, hy + 0.02, 0.144], flat),
    ...plume,
  ];
};

// A DPS officer's peaked cap: a wide flat crown, a band with a badge, a shiny peak
const officerCap = (hy, color) => [
  piece(loft([[0.07, 0.146, 0.156, -0.005], [0.115, 0.147, 0.157, -0.005]], { seg: 18 }), shade(color, 0.55), [0, hy, 0]),
  piece(loft([[0.112, 0.147, 0.157, -0.004], [0.165, 0.182, 0.19, 0.004], [0.185, 0.17, 0.178, 0.002], [0.196, 0.06, 0.065, -0.002]], { seg: 20 }), color, [0, hy, 0], { rotate: [-0.05, 0, 0] }),
  piece(loft([[0, 0.1, 0.082, 0, 2.4], [0.012, 0.098, 0.08, 0, 2.4]], { seg: 16, sub: 1 }), '#0C0E14', [0, hy + 0.07, 0.142], { rotate: [0.3, 0, 0] }),
  piece(roundBox(0.036, 0.046, 0.012, 0.005), GOLD, [0, hy + 0.14, 0.166], { rotate: [0.25, 0, 0], ink: false }),
];

export const UNIFORMS = { tops: { 'band-jacket': jacket }, bottoms: { 'band-trousers': trousers }, shoes: { spats }, headwear: { 'band-helmet': helmet, 'officer-cap': officerCap } };

// Worn over someone's own look
export const BAND_UNIFORM = { topShape: 'band-jacket', top: '#8A1024', topSecond: null, topTrim: null, topStripe: null, lettering: null, number: null, bottomShape: 'band-trousers', pants: '#8A1024',
  shoeShape: 'spats', shoes: '#17171A', soles: '#0E0E10', shoeAccent: '#17171A', backpack: null, bag: null, accessory: null, headwear: 'band-helmet', headwearColor: '#8E1730' };
