// Shared building blocks for character bodies, hair, and clothes: simple
// shapes colored per piece, plus the things every character shares so a
// crowd stays cheap:
//   * one material for all body parts of all characters,
//   * one small lettering image per lettering color,
//   * one copy of each finished part shape (two students in the same shoes
//     use the very same shoe).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Body measurements in meters. Every character has this same skeleton, so
// every character can use the same animation.
export const BODY = {
  ankle: 0.085, shin: 0.42, thigh: 0.43, hipHalf: 0.095,
  spine: 0.065, // from the hips up to where the chest bends
  shoulder: 0.40, shoulderHalf: 0.2, upperArm: 0.28, forearm: 0.27,
  neck: 0.48, headCenter: 0.13,
};

export const shade = (hex, amount) => new THREE.Color(hex).multiplyScalar(amount);

// One piece of a body part: a shape, its color, and where it sits
export function piece(geometry, color, [x = 0, y = 0, z = 0] = [], { scale, rotate } = {}) {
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

export const box = (w, h, d, r = Math.min(w, h, d) * 0.3) => new RoundedBoxGeometry(w, h, d, 1, r);
export const roundBox = (w, h, d, r, segments = 2) => new RoundedBoxGeometry(w, h, d, segments, r);
export const limb = (radius, length) => new THREE.CapsuleGeometry(radius, Math.max(0.001, length - radius * 2), 2, 8);
export const ball = (radius) => new THREE.SphereGeometry(radius, 10, 8);
export const tube = (top, bottom, height, sides = 8) => new THREE.CylinderGeometry(top, bottom, height, sides);

// ---------- shared between all characters ----------
let material = null;
export function bodyMaterial() {
  material ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  return material;
}

const shapes = new Map(); // key -> finished part shape
// A finished part (several pieces merged, optionally widened), made once per distinct recipe.
// scratch: a Map for a figure that is about to be merged into one shape (merged.js). Its parts are only
// read once, so a part not already shared is made there instead and freed with it, rather than kept for
// the life of the page (150 campus students would otherwise keep over a thousand parts nobody draws).
export function partShape(key, makePieces, [sx = 1, sy = 1, sz = 1] = [], scratch = null) {
  let geometry = shapes.get(key) ?? scratch?.get(key);
  if (!geometry) {
    geometry = mergeGeometries(makePieces());
    if (sx !== 1 || sy !== 1 || sz !== 1) geometry.scale(sx, sy, sz);
    (scratch ?? shapes).set(key, geometry);
  }
  return geometry;
}

const letterings = new Map(); // color -> material
// "USC" drawn once per color onto a small see-through image
export function letteringMaterial(color) {
  let found = letterings.get(color);
  if (!found) {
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
    found = new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.4, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
    letterings.set(color, found);
  }
  return found;
}

const planes = new Map();
export function letteringPlane(width, height) {
  const key = `${width.toFixed(3)}x${height.toFixed(3)}`;
  if (!planes.has(key)) planes.set(key, new THREE.PlaneGeometry(width, height));
  return planes.get(key);
}

// How much is being shared right now (for the preview and checks)
export const sharedCounts = () => ({ partShapes: shapes.size, letteringImages: letterings.size, bodyMaterials: material ? 1 : 0 });
