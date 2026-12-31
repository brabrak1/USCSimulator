// The head every character shares: its shape, and a bold, simple face that
// still reads from across a plaza. Hair (recipes-hair.js) and headwear are
// built round this shape.
import * as THREE from 'three';
import { piece, ball, loft, roundBox, torus, bar, skinDepth, shade } from './parts.js';

// Cross-sections from the head's middle: chin, jaw, cheeks, brow, crown
const HEAD = [[-0.13, 0.04, 0.046, 0.044, 2.2], [-0.088, 0.083, 0.09, 0.022, 2.2], [-0.025, 0.113, 0.119, 0.008], [0.055, 0.122, 0.13], [0.125, 0.105, 0.112, -0.004], [0.172, 0.045, 0.05, -0.008], [0.182, 0.006, 0.006, -0.008]];
export const faceDepth = (x, y) => skinDepth(HEAD, x, y); // how far forward the face is, y from the head's middle

const EYE = { x: 0.046, y: 0.014 };
// Dark hair mostly goes with brown eyes; the lighter hair colors get lighter ones
function eyeColor(hair) {
  const c = new THREE.Color(hair), light = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
  return light > 0.3 ? '#4F7FA3' : light > 0.12 ? '#5E7D4E' : light > 0.035 ? '#7A4E2C' : '#54311D';
}

// Closed eyelids, in front of the eyes, measured from the lids' own joint: just above the eyes and inside the
// head. The animator folds that joint away (nothing shows) and opens it out for a blink (animator.js).
export const LIDS = { y: EYE.y + 0.029, z: faceDepth(EYE.x, EYE.y) - 0.03 };
export const lidPieces = (skin) => [-1, 1].flatMap((s) => [
  piece(ball(0.0285, 10), shade(skin, 0.93), [s * EYE.x, -0.029, 0.03], { scale: [0.98, 1.08, 0.54], rotate: [0, s * 0.34, 0], ink: false }),
  piece(torus(0.0235, 0.003, 1.9, 8), '#1A1112', [s * EYE.x, -0.029, 0.0395], { rotate: [0, s * 0.34, -Math.PI / 2 - 0.95], ink: false }), // lashes
]);

export function facePieces(look, hy) {
  const skin = look.skin, dark = '#1A1112', z = faceDepth(EYE.x, EYE.y);
  return [
    piece(loft(HEAD, { seg: 18, sub: 2 }), skin, [0, hy, 0]),
    ...[-1, 1].flatMap((s) => [
      piece(ball(0.03, 8), skin, [s * 0.12, hy - 0.004, -0.008], { scale: [0.45, 1.05, 0.75], rotate: [0, s * 0.3, 0] }), // ear
      piece(ball(0.016, 6), shade(skin, 0.68), [s * 0.131, hy - 0.002, -0.004], { scale: [0.3, 1.1, 0.7], ink: false }),
      piece(ball(0.0245, 10), '#FFFFFF', [s * EYE.x, hy + EYE.y, z - 0.004], { scale: [0.98, 1.12, 0.42], rotate: [0, s * 0.34, 0], ink: false }), // eye
      piece(ball(0.0185, 10), eyeColor(look.hair), [s * (EYE.x - 0.002), hy + EYE.y - 0.002, z + 0.002], { scale: [0.95, 1.12, 0.42], rotate: [0, s * 0.34, 0], ink: false }),
      piece(ball(0.0115, 8), dark, [s * (EYE.x - 0.002), hy + EYE.y - 0.002, z + 0.0058], { scale: [0.95, 1.12, 0.42], rotate: [0, s * 0.34, 0], ink: false }),
      piece(ball(0.0042, 6), '#FFFFFF', [s * (EYE.x - 0.002) + 0.005, hy + EYE.y + 0.006, z + 0.0095], { scale: [1, 1, 0.5], ink: false }), // the light in it
      piece(torus(0.0265, 0.0045, 2.3, 9), dark, [s * EYE.x, hy + EYE.y - 0.001, z + 0.0015], { rotate: [0, s * 0.34, 0.42], ink: false }), // upper lid
      piece(roundBox(0.055, 0.0135, 0.014, 0.005), shade(look.hair, 0.95), [s * 0.049, hy + 0.063, faceDepth(0.049, 0.063) - 0.001], { rotate: [0, s * 0.36, s * -0.1], ink: false }), // eyebrow
    ]),
    piece(loft([[-0.022, 0.014, 0.01], [-0.013, 0.02, 0.017], [0.004, 0.014, 0.014], [0.036, 0.007, 0.004]], { seg: 8 }), shade(skin, 1.04), [0, hy - 0.03, faceDepth(0, -0.03) + 0.002], { rotate: [-0.08, 0, 0], ink: false }), // nose
    piece(bar(0.028, 0.0045, 0.008), shade(skin, 0.5), [0, hy - 0.0535, faceDepth(0, -0.053) + 0.005], { ink: false }), // and its shadow
    piece(torus(0.036, 0.0042, 1.35, 9), shade(skin, 0.32), [0, hy - 0.046, faceDepth(0, -0.08) + 0.0085], { rotate: [0.18, 0, -Math.PI / 2 - 0.675], ink: false }), // a smile
    piece(bar(0.02, 0.0035, 0.004), shade(skin, 0.66), [0, hy - 0.099, faceDepth(0, -0.099) + 0.001], { ink: false }), // under the lip
  ];
}
