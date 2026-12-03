// Builds one 3D student: a jointed, stylized figure about 1.75 m tall, facing
// +z, made from simple shapes colored per part. Each moving piece (head,
// chest, upper arm, shin...) is one mesh. Returns the joints for animator.js.
//
// Every character is built on the same skeleton (BODY in parts.js): the same
// joints at the same places. Hair, clothes, shoes, and extras are recipes
// laid over it (recipes-*.js), so any combination animates the same way.
// Height is a uniform scale of the whole figure; build and shoulder or hip
// width only widen the shapes around the joints.
// Reference pictures (proportions only): reference/characters/.
import * as THREE from 'three';
import { BODY, piece, box, ball, shade, bodyMaterial, partShape, letteringMaterial, letteringPlane } from './parts.js';
import { HAIR } from './recipes-hair.js';
import { TOPS, BOTTOMS, SHOES } from './recipes-clothes.js';
import { BACKPACKS, ACCESSORIES, HEADWEAR, BAGS } from './recipes-extras.js';
import { mergeFigureSteps, runSteps } from './merged.js';

export { BODY };

// What can be changed about a character's look. Pass any of these to
// createCharacter({ ... }); anything left out keeps the value here, which is
// the player's USC look. Generated students fill all of these from the
// catalog (appearance.js).
export const DEFAULT_LOOK = {
  skin: '#C9976B',
  hair: '#1F1A1C',
  hairstyle: 'short-swept',
  topShape: 'hoodie',
  top: '#990000', // main color of the top (USC cardinal)
  topSecond: null, // second color where the top has one (shirt under a jacket, sleeves under a vest)
  topTrim: null, // hems and cuffs; null = a darker shade of the top
  lettering: '#FFCC00', // "USC" across the chest (USC gold), or null for a plain top
  bottomShape: 'jeans',
  pants: '#2F4A7C',
  shoeShape: 'sneaker',
  shoes: '#F1EEE8',
  soles: '#B9B2A4',
  shoeAccent: null, // null = the top's color
  backpack: '#3A3D45', // a color, or null for no backpack
  backpackShape: 'classic',
  accessory: null, // 'glasses', 'cap', 'headphones', or null
  accessoryColor: '#2B2B2E',
  headwear: null, // 'cap', 'beanie', 'bucket-hat', or null (worn with any accessory)
  headwearColor: null,
  bag: null, // 'crossbody' or null
  bagColor: null,
  topStripe: null, // lines of a checked shirt, where the top has them
  scale: 1, // height: the whole figure, uniformly (1 = 1.75 m)
  build: 1, // width of torso and limbs
  shoulders: 1, // shoulder width
  hips: 1, // hip width
};

// Hair for this look. Under a cap, the hair on top of the head and over the
// forehead is left out so nothing pokes through; hair at the sides and back stays.
// A beanie or bucket hat covers the back of the crown too.
function hairPieces(look, hy) {
  const pieces = (HAIR[look.hairstyle] ?? HAIR['short-swept'])(hy, look.hair);
  const hat = look.headwear ?? (look.accessory === 'cap' ? 'cap' : null);
  if (!hat) return pieces;
  return pieces.filter((geometry, i) => {
    if (i === 0) return true; // the close layer over the skull fits under the hat
    geometry.computeBoundingBox();
    const b = geometry.boundingBox, y = (b.min.y + b.max.y) / 2, z = (b.min.z + b.max.z) / 2;
    if (hat === 'cap') return !(y > hy + 0.06 && z > -0.05);
    return !(y > hy + 0.05);
  });
}

// merged: draw the whole figure as one object (see merged.js). The joints,
// the look, and the animation are the same either way.
export const buildModel = (options = {}, flags = {}) => runSteps(buildModelSteps(options, flags));
// The same, a few parts at a time: it pauses (yields) after each body part, so
// a campus student's figure can be made over several frames (npc/visuals.js)
export function* buildModelSteps(options = {}, { merged = false } = {}) {
  const look = { ...DEFAULT_LOOK, ...options };
  const B = BODY, material = bodyMaterial();
  const topColors = { main: look.top, second: look.topSecond ?? look.top, trim: look.topTrim ?? shade(look.top, 0.78), stripe: look.topStripe };
  const top = (TOPS[look.topShape] ?? TOPS.hoodie)(topColors);
  const bottom = (BOTTOMS[look.bottomShape] ?? BOTTOMS.jeans)({ main: look.pants });
  const shoeColors = { upper: look.shoes, sole: look.soles, accent: look.shoeAccent ?? look.top };
  const accessory = ACCESSORIES[look.accessory] ?? {};
  const hex = (color) => (color?.isColor ? `#${color.getHexString()}` : color);
  const key = (...values) => values.map(hex).join('|');
  const limbWide = [look.build, 1, look.build];
  const chestWide = [look.build * look.shoulders, 1, look.build];

  const scratch = merged ? new Map() : null; // parts made only for this merged figure (see partShape)
  const part = (name, shapeKey, makePieces, wide) => {
    const mesh = new THREE.Mesh(partShape(`${name}|${shapeKey}|${(wide ?? []).join(',')}`, makePieces, wide, scratch), material);
    mesh.name = name;
    return mesh;
  };
  const joint = (name, parent, x, y, z) => {
    const group = merged ? new THREE.Bone() : new THREE.Group();
    group.name = name;
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };

  const group = new THREE.Group();
  group.name = 'character';
  group.scale.setScalar(look.scale);
  const hipHeight = B.ankle + B.shin + B.thigh;
  const pelvis = joint('pelvis', group, 0, hipHeight, 0);
  const topKey = key(look.topShape, topColors.main, topColors.second, topColors.trim, ...(look.topStripe ? [look.topStripe] : []));

  // --- Hips ---
  pelvis.add(part('hips', key(look.bottomShape, look.pants), () => bottom.hips(), [look.build * look.hips, 1, look.build]));

  yield;
  // --- Chest: the top, the neck, a backpack, anything worn round the neck ---
  const spine = joint('spine', pelvis, 0, B.spine, 0);
  const bag = BAGS[look.bag];
  spine.add(part('chest', key(topKey, look.skin, look.backpack && look.backpackShape, look.backpack, accessory.chest && look.accessory, accessory.chest && look.accessoryColor, ...(bag ? [look.bag, look.bagColor] : [])), () => [
    ...top.chest(look.skin),
    ...(look.backpack ? (BACKPACKS[look.backpackShape] ?? BACKPACKS.classic)(look.backpack) : []),
    ...(accessory.chest ? accessory.chest(look.accessoryColor) : []),
    ...(bag ? bag(look.bagColor ?? '#222226') : []),
  ], chestWide));
  // "USC" across the chest (and across the back when there is no backpack), on tops that carry it
  if (look.lettering && top.logo) {
    const lettering = letteringMaterial(look.lettering);
    const depth = 0.1145 * chestWide[2], wide = chestWide[0];
    const [fw, fh, fy] = look.backpack ? top.logo.frontWithPack : top.logo.front;
    const front = new THREE.Mesh(letteringPlane(fw * wide, fh), lettering);
    front.position.set(0, fy, depth);
    front.name = 'lettering';
    spine.add(front);
    if (!look.backpack && top.logo.back) {
      const [bw, bh, by] = top.logo.back;
      const back = new THREE.Mesh(letteringPlane(bw * wide, bh), lettering);
      back.position.set(0, by, -depth);
      back.rotation.y = Math.PI;
      back.name = 'lettering';
      spine.add(back);
    }
  }

  yield;
  // --- Head: face, ears, hair, anything worn on the head ---
  const head = joint('head', spine, 0, B.neck, 0);
  const hy = B.headCenter, brow = shade(look.hair, 1.1);
  const hat = HEADWEAR[look.headwear];
  head.add(part('head', key(look.skin, look.hairstyle, look.hair, accessory.head && look.accessory, accessory.head && look.accessoryColor, ...(hat ? [look.headwear, look.headwearColor] : [])), () => [
    piece(ball(0.108), look.skin, [0, hy, 0], { scale: [0.94, 1.12, 1] }),
    piece(ball(0.03), look.skin, [0, hy - 0.088, 0.03], { scale: [1.7, 0.9, 1.6] }), // chin and jaw
    ...[-1, 1].flatMap((s) => [
      piece(ball(0.03), shade(look.skin, 0.95), [s * 0.1, hy - 0.005, -0.005], { scale: [0.45, 1, 0.7] }), // ear
      piece(ball(0.0125), '#F4F1EC', [s * 0.04, hy + 0.012, 0.094], { scale: [1.25, 1, 0.6] }), // eye
      piece(ball(0.0085), '#1C1614', [s * 0.04, hy + 0.012, 0.1], { scale: [1, 1.1, 0.5] }), // pupil
      piece(box(0.042, 0.011, 0.014, 0.003), brow, [s * 0.041, hy + 0.04, 0.097], { rotate: [0, 0, s * -0.1] }), // eyebrow
    ]),
    piece(box(0.024, 0.042, 0.034, 0.008), shade(look.skin, 0.93), [0, hy - 0.016, 0.105], { rotate: [-0.25, 0, 0] }), // nose
    piece(box(0.04, 0.007, 0.01, 0.002), shade(look.skin, 0.62), [0, hy - 0.058, 0.095]), // mouth
    ...hairPieces(look, hy),
    ...(accessory.head ? accessory.head(hy, look.accessoryColor) : []),
    ...(hat ? hat(hy, look.headwearColor ?? '#3A3C42') : []),
  ]));

  yield;
  // --- Arms ---
  const arm = (side, name) => {
    const shoulder = joint(`shoulder${name}`, spine, side * B.shoulderHalf * chestWide[0], B.shoulder - 0.01, 0);
    shoulder.add(part('upperArm', key(topKey, look.skin), () => top.upperArm(look.skin), limbWide));
    const elbow = joint(`elbow${name}`, shoulder, 0, -B.upperArm, 0);
    elbow.add(part(`forearm${name}`, key(topKey, look.skin), () => top.forearm(look.skin, side), limbWide));
    return { shoulder, elbow };
  };
  const armL = arm(1, 'L');
  yield;
  const armR = arm(-1, 'R');
  yield;

  // --- Legs and shoes ---
  const leg = (side, name) => {
    const hip = joint(`hip${name}`, pelvis, side * B.hipHalf * look.hips, 0, 0);
    // Bottoms with something on the outer side only (a cargo pocket, a stripe) have a left and a right thigh
    hip.add(part('thigh', key(look.bottomShape, look.pants, look.skin, ...(bottom.sided ? [side] : [])), () => bottom.thigh(look.skin, side), limbWide));
    const knee = joint(`knee${name}`, hip, 0, -B.thigh, 0);
    knee.add(part('shin', key(look.bottomShape, look.pants, look.skin), () => bottom.shin(look.skin), limbWide));
    const ankle = joint(`ankle${name}`, knee, 0, -B.shin, 0);
    ankle.add(part('shoe', key(look.shoeShape, shoeColors.upper, shoeColors.sole, shoeColors.accent), () => (SHOES[look.shoeShape] ?? SHOES.sneaker)(shoeColors)));
    return { hip, knee, ankle };
  };
  const legL = leg(1, 'L');
  yield;
  const legR = leg(-1, 'R');
  yield;

  const single = merged ? yield* mergeFigureSteps({ group, material }) : null;
  if (scratch) { for (const geometry of scratch.values()) geometry.dispose(); scratch.clear(); } // copied into the merged shape

  return {
    group, look, material, hipHeight, merged: single,
    joints: {
      pelvis, spine, head,
      shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow,
      hipL: legL.hip, kneeL: legL.knee, ankleL: legL.ankle, hipR: legR.hip, kneeR: legR.knee, ankleR: legR.ankle,
    },
    // Shapes, the material, and lettering images are shared between
    // characters and kept for the life of the page, so there is nothing of
    // this character's own to free: removing its group from the scene is enough.
    // A merged figure also has one shape of its own, which goes with it.
    dispose() { group.removeFromParent(); single?.dispose(); },
  };
}
