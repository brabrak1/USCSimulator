// Builds the 3D student: a jointed, stylized figure about 1.75 m tall, facing
// +z. Made only from simple shapes colored per part, merged so each moving
// piece (head, chest, upper arm, shin...) is a single mesh sharing one
// material. Returns the joints for animator.js to pose.
// Reference pictures (proportions only): reference/characters/.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// What can be changed about a character's look. Pass any of these to
// createCharacter({ ... }); anything left out keeps the value here.
export const DEFAULT_LOOK = {
  skin: '#C9976B',
  hair: '#1F1A1C',
  top: '#990000', // the hoodie (USC cardinal)
  lettering: '#FFCC00', // "USC" across the chest (USC gold)
  pants: '#2F4A7C', // jeans
  shoes: '#F1EEE8',
  soles: '#B9B2A4',
  backpack: '#3A3D45', // a color, or null for no backpack
};

// Body measurements in meters
export const BODY = {
  ankle: 0.085, shin: 0.42, thigh: 0.43, hipHalf: 0.095,
  spine: 0.065, // from the hips up to where the chest bends
  shoulder: 0.40, shoulderHalf: 0.2, upperArm: 0.28, forearm: 0.27,
  neck: 0.48, headCenter: 0.13,
};

const shade = (hex, amount) => new THREE.Color(hex).multiplyScalar(amount);

// One piece of a body part: a shape, its color, and where it sits
function piece(geometry, color, [x = 0, y = 0, z = 0] = [], { scale, rotate } = {}) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rotate ?? [0, 0, 0]))),
    new THREE.Vector3(...(scale ?? [1, 1, 1])),
  );
  g.applyMatrix4(m);
  g.deleteAttribute('uv');
  const c = new THREE.Color(color), colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) { colors[i] = c.r; colors[i + 1] = c.g; colors[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

const box = (w, h, d, r = Math.min(w, h, d) * 0.3) => new RoundedBoxGeometry(w, h, d, 1, r);
const limb = (radius, length) => new THREE.CapsuleGeometry(radius, length - radius * 2, 2, 8);
const ball = (radius) => new THREE.SphereGeometry(radius, 10, 8);

export function buildModel(options = {}) {
  const look = { ...DEFAULT_LOOK, ...options };
  const B = BODY;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const part = (name, pieces) => {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
    mesh.name = name;
    return mesh;
  };
  const joint = (name, parent, x, y, z) => {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };

  const group = new THREE.Group();
  group.name = 'character';
  const hipHeight = B.ankle + B.shin + B.thigh;
  const pelvis = joint('pelvis', group, 0, hipHeight, 0);
  const trim = shade(look.top, 0.78);

  // --- Hips ---
  pelvis.add(part('hips', [piece(box(0.3, 0.19, 0.19), look.pants, [0, 0.01, 0])]));

  // --- Chest: hoodie body, hem, pocket, hood, drawstrings, and the backpack ---
  const spine = joint('spine', pelvis, 0, B.spine, 0);
  const chest = [
    piece(new RoundedBoxGeometry(0.36, 0.47, 0.225, 2, 0.07), look.top, [0, 0.215, 0]),
    piece(box(0.37, 0.07, 0.235, 0.02), trim, [0, -0.005, 0]), // hem band
    piece(box(0.22, 0.1, 0.03, 0.01), trim, [0, 0.1, 0.107]), // front pocket
    piece(ball(1), look.top, [0, 0.455, -0.085], { scale: [0.165, 0.085, 0.115] }), // hood lying on the back
    piece(new THREE.CylinderGeometry(0.075, 0.095, 0.06, 10), look.top, [0, 0.455, 0.0]), // collar
    piece(new THREE.CylinderGeometry(0.05, 0.052, 0.09, 8), look.skin, [0, 0.49, 0.005]), // neck
    ...[-1, 1].map((s) => piece(box(0.012, 0.1, 0.01, 0.003), '#F1EEE8', [s * 0.032, 0.375, 0.114])), // drawstrings
    ...[-1, 1].map((s) => piece(ball(0.062), look.top, [s * 0.178, B.shoulder - 0.002, 0], { scale: [1, 0.9, 1.05] })), // shoulders
  ];
  if (look.backpack) {
    const strap = shade(look.backpack, 0.75);
    chest.push(
      piece(box(0.29, 0.37, 0.14, 0.05), look.backpack, [0, 0.235, -0.185]),
      piece(box(0.21, 0.15, 0.04, 0.015), shade(look.backpack, 1.25), [0, 0.15, -0.262]), // outer pocket
      piece(box(0.06, 0.02, 0.05, 0.008), strap, [0, 0.43, -0.185]), // carry handle
      ...[-1, 1].flatMap((s) => [
        piece(box(0.034, 0.36, 0.012, 0.004), strap, [s * 0.108, 0.26, 0.114]), // straps down the front
        piece(box(0.034, 0.02, 0.26, 0.006), strap, [s * 0.108, 0.452, -0.01]), // and over the shoulders
      ]),
    );
  }
  spine.add(part('chest', chest));
  // "USC" across the chest (and across the back when there is no backpack)
  const lettering = makeLettering(look.lettering);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(look.backpack ? 0.16 : 0.2, look.backpack ? 0.073 : 0.091), lettering);
  front.position.set(0, 0.29, 0.1145);
  front.name = 'lettering';
  spine.add(front);
  if (!look.backpack) {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.11), lettering);
    back.position.set(0, 0.27, -0.1145);
    back.rotation.y = Math.PI;
    back.name = 'lettering';
    spine.add(back);
  }

  // --- Head: face, ears, hair ---
  const head = joint('head', spine, 0, B.neck, 0);
  const hy = B.headCenter, brow = shade(look.hair, 1.1);
  head.add(part('head', [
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
    // Hair: a cap tipped back off the forehead, more on top, a swept fringe, and the back of the neck
    piece(new THREE.SphereGeometry(0.117, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), look.hair, [0, hy + 0.012, -0.012], { scale: [0.97, 1.08, 1.04], rotate: [-0.5, 0, 0] }),
    piece(ball(0.085), look.hair, [0.004, hy + 0.092, -0.004], { scale: [1.05, 0.5, 1.15] }),
    ...[[-0.05, 0.3], [0, -0.1], [0.05, -0.35], [0.085, -0.5]].map(([x, tilt]) => piece(box(0.05, 0.035, 0.07, 0.012), look.hair, [x * 0.92, hy + 0.09, 0.076], { rotate: [0.5, 0, tilt] })),
    piece(box(0.14, 0.07, 0.04, 0.015), look.hair, [0, hy - 0.045, -0.086], { rotate: [0.25, 0, 0] }),
  ]));

  // --- Arms ---
  const arm = (side, name) => {
    const shoulder = joint(`shoulder${name}`, spine, side * B.shoulderHalf, B.shoulder - 0.01, 0);
    shoulder.add(part(`upperArm${name}`, [piece(limb(0.05, B.upperArm + 0.05), look.top, [0, -B.upperArm / 2, 0])]));
    const elbow = joint(`elbow${name}`, shoulder, 0, -B.upperArm, 0);
    elbow.add(part(`forearm${name}`, [
      piece(limb(0.045, B.forearm + 0.03), look.top, [0, -B.forearm / 2 + 0.02, 0]),
      piece(new THREE.CylinderGeometry(0.049, 0.049, 0.045, 8), trim, [0, -B.forearm + 0.045, 0]), // cuff
      piece(ball(0.042), look.skin, [0, -B.forearm - 0.025, 0.004], { scale: [0.7, 1.15, 1] }), // hand
      piece(ball(0.018), look.skin, [side * -0.022, -B.forearm - 0.02, 0.022], { scale: [1, 1.6, 1] }), // thumb
    ]));
    return { shoulder, elbow };
  };
  const armL = arm(1, 'L'), armR = arm(-1, 'R');

  // --- Legs and sneakers ---
  const leg = (side, name) => {
    const hip = joint(`hip${name}`, pelvis, side * B.hipHalf, 0, 0);
    hip.add(part(`thigh${name}`, [piece(limb(0.078, B.thigh + 0.07), look.pants, [0, -B.thigh / 2, 0])]));
    const knee = joint(`knee${name}`, hip, 0, -B.thigh, 0);
    knee.add(part(`shin${name}`, [
      piece(limb(0.07, B.shin + 0.04), look.pants, [0, -B.shin / 2 + 0.02, 0]),
      piece(new THREE.CylinderGeometry(0.074, 0.076, 0.06, 8), shade(look.pants, 0.82), [0, -B.shin + 0.05, 0]), // cuff
    ]));
    const ankle = joint(`ankle${name}`, knee, 0, -B.shin, 0);
    const accent = look.top;
    ankle.add(part(`shoe${name}`, [
      piece(box(0.105, 0.03, 0.27, 0.012), look.soles, [0, -B.ankle + 0.015, 0.05]), // sole
      piece(box(0.098, 0.07, 0.25, 0.03), look.shoes, [0, -B.ankle + 0.06, 0.047]), // upper
      piece(box(0.094, 0.05, 0.1, 0.022), look.shoes, [0, -B.ankle + 0.095, -0.02]), // heel and collar
      piece(box(0.05, 0.012, 0.09, 0.004), shade(look.shoes, 0.8), [0, -B.ankle + 0.098, 0.075], { rotate: [0.35, 0, 0] }), // laces
      ...[-1, 1].map((s) => piece(box(0.006, 0.022, 0.1, 0.002), accent, [s * 0.05, -B.ankle + 0.058, 0.04])), // side stripe
    ]));
    return { hip, knee, ankle };
  };
  const legL = leg(1, 'L'), legR = leg(-1, 'R');

  return {
    group, look, material, hipHeight,
    joints: {
      pelvis, spine, head,
      shoulderL: armL.shoulder, elbowL: armL.elbow, shoulderR: armR.shoulder, elbowR: armR.elbow,
      hipL: legL.hip, kneeL: legL.knee, ankleL: legL.ankle, hipR: legR.hip, kneeR: legR.knee, ankleR: legR.ankle,
    },
    dispose() {
      group.traverse((child) => child.geometry?.dispose());
      material.dispose();
      lettering.map.dispose();
      lettering.dispose();
    },
  };
}

// "USC" drawn once onto a small see-through image
function makeLettering(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 116;
  const ctx = canvas.getContext('2d');
  ctx.font = "900 104px Georgia, 'Times New Roman', serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText('USC', 128, 62, 248);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.4, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
}
