// Shared building blocks for character bodies, hair, and clothes: simple
// shapes colored per piece, plus the things every character shares so a
// crowd stays cheap:
//   * one material for all body parts of all characters,
//   * one small lettering image per lettering color,
//   * one copy of each finished part shape (two students in the same shoes
//     use the very same shoe).
import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Body measurements in meters. Every character has this same skeleton, so
// every character can use the same animation.
export const BODY = {
  ankle: 0.085, shin: 0.42, thigh: 0.43, hipHalf: 0.095,
  spine: 0.065, // from the hips up to where the chest bends
  shoulder: 0.40, shoulderHalf: 0.2, upperArm: 0.28, forearm: 0.27,
  neck: 0.48, headCenter: 0.13,
};

export const shade = (hex, amount) => new THREE.Color(hex).multiplyScalar(amount);

// ---------- shapes ----------
// Bodies, hair and clothes are mostly "lofts": a smooth skin over a stack of
// cross-sections, each [y, halfWidth, halfDepth = halfWidth, z = 0, squareness = 2]
// (2 is an ellipse, more is boxier). The style, with its bands of light and
// ink outline, follows the characters of the user's own game destroyUCLA.
//
// A shape is worked out once (its normals, and its ink outline) and kept, so
// a crowd in all sorts of colors costs only copying it.
const TAU = Math.PI * 2;
const CREASE = 0.8; // edges sharper than this (radians) stay hard
export const INK = 0.0085; // meters the ink outline stands out round every shape
const INK_COLOR = new THREE.Color('#120B0C');

const kept = new Map(); // what it is -> { p, n, faces, inkP, inkN, inkFaces }: corners, which way each faces, and the triangles joining them
function keep(kind, args, make) {
  const key = `${kind}${JSON.stringify(args)}`;
  let shape = kept.get(key);
  if (!shape) {
    const g = make();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    const own = mergeVertices(g, 1e-4);
    // For the outline, every corner once, facing the average of all the faces round it
    const bare = new THREE.BufferGeometry();
    bare.setAttribute('position', g.attributes.position);
    bare.setIndex(g.index);
    const ink = mergeVertices(bare, 1e-4);
    ink.computeVertexNormals();
    shape = { p: own.attributes.position.array, n: own.attributes.normal.array, faces: own.index.array, inkP: ink.attributes.position.array, inkN: ink.attributes.normal.array, inkFaces: ink.index.array };
    kept.set(key, shape);
  }
  return shape;
}

// From corners and faces to a finished shape, wound outward whatever order it was made in
function build(pos, idx) {
  let v = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
  }
  if (v < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return toCreasedNormals(g, CREASE);
}
const around = (a, hw, hd, n) => { const s = Math.sin(a), c = Math.cos(a), e = 2 / n; return [hw * Math.sign(s) * Math.abs(s) ** e, hd * Math.sign(c) * Math.abs(c) ** e]; };
// Extra sections between the given ones, on a smooth curve through them
function smooth(sections, sub) {
  const f = sections.map((s) => [s[0], s[1], s[2] ?? s[1], s[3] ?? 0, s[4] ?? 2]);
  if (sub < 2 || f.length < 3) return f;
  const out = [];
  for (let i = 0; i < f.length - 1; i++) {
    const a = f[Math.max(0, i - 1)], b = f[i], c = f[i + 1], d = f[Math.min(f.length - 1, i + 2)];
    for (let k = 0; k < sub; k++) {
      const t = k / sub;
      out.push(b.map((_, j) => { const v = 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); return j === 1 || j === 2 ? Math.max(0.002, v) : v; }));
    }
  }
  out.push(f.at(-1));
  return out;
}
export const loft = (sections, { seg = 12, sub = 1 } = {}) => keep('loft', [sections, seg, sub], () => {
  const rows = smooth(sections, sub), pos = [], idx = [];
  for (const [y, w, d, z, n] of rows) for (let i = 0; i < seg; i++) { const [x, q] = around((i / seg) * TAU, w, d, n); pos.push(x, y, z + q); }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + ((i + 1) % seg); idx.push(a, b, a + seg, b, b + seg, a + seg); }
  for (const [r, under] of [[0, true], [rows.length - 1, false]]) {
    const c = pos.length / 3;
    pos.push(0, rows[r][0], rows[r][3]);
    for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + ((i + 1) % seg); if (under) idx.push(c, b, a); else idx.push(c, a, b); }
  }
  return build(pos, idx);
});
// Part of a loft's skin, with thickness: hair, open jackets, straps, hoods.
// From angle a0 to a1: 0 is the front, going toward +x (the figure's left).
export const shell = (sections, a0, a1, thick = 0.012, { seg = 12, sub = 1 } = {}) => keep('shell', [sections, a0, a1, thick, seg, sub], () => {
  const rows = smooth(sections, sub), pos = [], idx = [], W = seg + 1, N = rows.length * W;
  const quad = (a, b, c, d) => idx.push(a, b, c, b, d, c);
  for (const t of [0, thick]) for (const [y, w, d, z, n] of rows) for (let i = 0; i <= seg; i++) { const [x, q] = around(a0 + ((a1 - a0) * i) / seg, Math.max(0.001, w - t), Math.max(0.001, d - t), n); pos.push(x, y, z + q); }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < seg; i++) { const a = r * W + i; quad(a, a + 1, a + W, a + W + 1); quad(N + a + 1, N + a, N + a + W + 1, N + a + W); }
  const L = (rows.length - 1) * W;
  for (let i = 0; i < seg; i++) { quad(N + i, N + i + 1, i, i + 1); quad(L + i, L + i + 1, N + L + i, N + L + i + 1); }
  for (let r = 0; r < rows.length - 1; r++) { const a = r * W, b = a + seg; quad(N + a, a, N + a + W, a + W); quad(b, N + b, b + W, N + b + W); }
  return build(pos, idx);
});
// The cross-section [halfWidth, halfDepth, z, squareness] of a loft at height y
export function sectionAt(sections, y) {
  const rows = smooth(sections, 4);
  let i = 0;
  while (i < rows.length - 2 && rows[i + 1][0] < y) i++;
  const [a, b] = [rows[i], rows[i + 1]], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0] || 1)));
  return a.slice(1).map((v, j) => v + (b[j + 1] - v) * t);
}
// How far forward a loft's skin is at (x, y): for things lying on the chest
export function skinDepth(sections, x, y) {
  const [w, d, z, n] = sectionAt(sections, y);
  return z + d * (1 - Math.min(1, Math.abs(x) / w) ** n) ** (1 / n);
}
export const grow = (sections, by) => sections.map(([y, w, d = w, ...rest]) => [y, w + by, d + by, ...rest]);
// A band right round a loft between two heights, standing out from it: hems, cuffs, belts, stripes
export function band(sections, y0, y1, out, { thick = out + 0.006, seg = 16 } = {}) {
  const row = (y) => { const [w, d, z, n] = sectionAt(sections, y); return [y, w + out, d + out, z, n]; };
  return shell([row(y0), row(y1)], 0, TAU, thick, { seg, sub: 1 });
}
// A panel lying on a loft's front (or back) from x0 to x1 and y0 to y1: pockets, plackets, jacket openings
export function panel(sections, x0, x1, y0, y1, out, { back = false, rows = 4, seg = 4 } = {}) {
  const [w, , , n] = sectionAt(sections, (y0 + y1) / 2);
  const angle = (x) => Math.sign(x) * Math.asin(Math.min(1, Math.abs(x) / w) ** (n / 2)) * (back ? -1 : 1) + (back ? Math.PI : 0);
  const list = [];
  for (let i = 0; i <= rows; i++) { const y = y0 + ((y1 - y0) * i) / rows, [hw, d, z, q] = sectionAt(sections, y); list.push([y, hw + out, d + out, z, q]); }
  const [a, b] = [angle(x0), angle(x1)].sort((p, q) => p - q);
  return shell(list, a, b, out + 0.008, { seg, sub: 1 });
}
// A thin plate between two sheets of points, front and back: rows of [x, y, z], the same number in each row
export const plate = (front, back) => keep('plate', [front, back], () => {
  const rows = front.length, W = front[0].length, N = rows * W, pos = [...front, ...back].flat(2), idx = [];
  const quad = (a, b, c, d) => idx.push(a, b, c, b, d, c);
  for (let r = 0; r < rows - 1; r++) for (let i = 0; i < W - 1; i++) { const a = r * W + i; quad(a, a + 1, a + W, a + W + 1); quad(N + a + 1, N + a, N + a + W + 1, N + a + W); }
  const L = (rows - 1) * W, e = W - 1;
  for (let i = 0; i < e; i++) { quad(N + i, N + i + 1, i, i + 1); quad(L + i, L + i + 1, N + L + i, N + L + i + 1); }
  for (let r = 0; r < rows - 1; r++) { const a = r * W, b = a + e; quad(N + a, a, N + a + W, a + W); quad(b, N + b, b + W, N + b + W); }
  return build(pos, idx);
});
// Cloth of any outline lying on a loft's front: rows [y, x0, x1], from one edge to the other
export function patch(sections, rows, out, { seg = 6, thick = 0.008 } = {}) {
  const sheet = (by) => rows.map(([y, x0, x1]) => Array.from({ length: seg + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / seg; return [x, y, skinDepth(sections, x, y) + by]; }));
  return plate(sheet(out), sheet(out - thick));
}
// A flat strap following points [y, z] in the plane x = 0, `wide` across x
export const ribbon = (points, wide, thick = 0.01) => keep('ribbon', [points, wide, thick], () => {
  const pos = [], idx = [], n = points.length, h = wide / 2, t = thick / 2;
  points.forEach(([y, z], i) => {
    const [ay, az] = points[Math.max(0, i - 1)], [by, bz] = points[Math.min(n - 1, i + 1)], l = Math.hypot(by - ay, bz - az) || 1, ny = -(bz - az) / l, nz = (by - ay) / l;
    pos.push(-h, y + ny * t, z + nz * t, h, y + ny * t, z + nz * t, h, y - ny * t, z - nz * t, -h, y - ny * t, z - nz * t);
  });
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + ((k + 1) % 4); idx.push(a, b, a + 4, b, b + 4, a + 4); }
  idx.push(0, 2, 1, 0, 3, 2); const e = (n - 1) * 4; idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
  return build(pos, idx);
});
// A pointed lock of hair hanging from its root at the origin
export const lock = (long, wide, deep = wide * 0.6) => loft([[-long, 0.003], [-long * 0.72, wide * 0.62, deep * 0.62], [-long * 0.35, wide, deep], [0, wide * 0.8, deep * 0.8], [long * 0.12, wide * 0.3, deep * 0.3]], { seg: 6, sub: 1 });
// A plain sharp-edged block, for lines too small to need rounding
export const bar = (w, h, d) => keep('bar', [w, h, d], () => new THREE.BoxGeometry(w, h, d));

// A block with its edges and corners cut at 45 degrees, shaded so they look rounded
export const roundBox = (w, h, d, r) => keep('box', [w, h, d, r], () => {
  const c = Math.min(r, Math.min(w, h, d) * 0.49) * 0.8, H = [w / 2, h / 2, d / 2], pos = [], idx = [];
  // Three corners at each of the eight: number k is the one on the face across axis k
  for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) pos.push((i >> a & 1 ? 1 : -1) * (H[a] - (a === k ? 0 : c)));
  const face = (list) => { // turned to face away from the middle
    const v = list.map((i) => pos.slice(i * 3, i * 3 + 3)), e = [0, 1, 2].map((j) => v[1][j] - v[0][j]), f = [0, 1, 2].map((j) => v[2][j] - v[0][j]);
    const out = (e[1] * f[2] - e[2] * f[1]) * v[0][0] + (e[2] * f[0] - e[0] * f[2]) * v[0][1] + (e[0] * f[1] - e[1] * f[0]) * v[0][2];
    const l = out < 0 ? [...list].reverse() : list;
    for (let i = 1; i < l.length - 1; i++) idx.push(l[0], l[i], l[i + 1]);
  };
  for (let k = 0; k < 3; k++) {
    const [a, b] = [0, 1, 2].filter((q) => q !== k), at = (i, side) => i * 3 + side;
    for (const s of [0, 1 << k]) face([s, s | 1 << a, s | 1 << a | 1 << b, s | 1 << b].map((i) => at(i, k)));
    for (const i of [0, 1 << a, 1 << b, 1 << a | 1 << b]) face([at(i, a), at(i, b), at(i | 1 << k, b), at(i | 1 << k, a)]);
  }
  for (let i = 0; i < 8; i++) face([i * 3, i * 3 + 1, i * 3 + 2]);
  return build(pos, idx);
});
export const box = (w, h, d, r = Math.min(w, h, d) * 0.3) => roundBox(w, h, d, r);
export const ball = (radius, sides = 10) => keep('ball', [radius, sides], () => new THREE.SphereGeometry(radius, sides, Math.max(4, Math.round(sides * 0.6))));
export const tube = (top, bottom, height, sides = 10) => keep('tube', [top, bottom, height, sides], () => new THREE.CylinderGeometry(top, bottom, height, sides));
export const torus = (radius, thick, arc = TAU, sides = 16) => keep('torus', [radius, thick, arc, sides], () => new THREE.TorusGeometry(radius, thick, thick > 0.008 ? 6 : 4, sides, arc));

// One piece of a body part: a shape, its color, and where it sits.
// ink: false leaves the outline off (eyes, buttons, lines drawn on a surface);
// inkY: [from, to] keeps it only between those heights of the shape, so a limb
// has no line across it where it meets the next one inside a joint.
export function piece(shape, color, [x = 0, y = 0, z = 0] = [], { scale, rotate, ink = true, inkY = null, crown = false } = {}) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rotate ?? [0, 0, 0]))),
    new THREE.Vector3(...(scale ?? [1, 1, 1])),
  );
  const e = m.elements, q = new THREE.Matrix3().getNormalMatrix(m).elements;
  const placed = (p, n, out) => { // moved into place, and pushed `out` meters outward
    const position = new Float32Array(p.length), normal = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) {
      const u = q[0] * n[i] + q[3] * n[i + 1] + q[6] * n[i + 2], v = q[1] * n[i] + q[4] * n[i + 1] + q[7] * n[i + 2], w = q[2] * n[i] + q[5] * n[i + 1] + q[8] * n[i + 2], l = Math.hypot(u, v, w) || 1;
      normal[i] = u / l; normal[i + 1] = v / l; normal[i + 2] = w / l;
      for (let k = 0; k < 3; k++) position[i + k] = e[k] * p[i] + e[k + 4] * p[i + 1] + e[k + 8] * p[i + 2] + e[k + 12] + normal[i + k] * out;
    }
    return [position, normal];
  };
  const [position, normal] = placed(shape.p, shape.n, 0);
  let outline = new Float32Array(0);
  const outlineFaces = [];
  if (ink) {
    const f = shape.inkFaces, high = (i) => shape.inkP[i * 3 + 1];
    [outline] = placed(shape.inkP, shape.inkN, INK);
    for (let i = 0; i < f.length; i += 3) {
      if (inkY && (Math.max(high(f[i]), high(f[i + 1]), high(f[i + 2])) < inkY[0] || Math.min(high(f[i]), high(f[i + 1]), high(f[i + 2])) > inkY[1])) continue;
      outlineFaces.push(f[i], f[i + 2], f[i + 1]); // turned inside out: only the far side shows, as a rim round the shape
    }
  }
  return { position, normal, faces: shape.faces, outline, outlineFaces, color: new THREE.Color(color), crown };
}

// ---------- shared between all characters ----------
// Light falls on characters in flat bands with a bright rim along edges facing
// up, instead of a smooth fade. It is the ordinary material with its light
// calculation changed, so campus shadows and daylight reach it like anything else.
const BANDS = `float toonBand( float d ) { return d > 0.42 ? 0.95 : d > 0.1 ? 0.52 : 0.0; }\n`;
export function toonShader(shader) {
  const physical = THREE.ShaderChunk.lights_physical_pars_fragment
    .replace('vec3 irradiance = dotNL * directLight.color;', 'vec3 irradiance = toonBand( dotNL ) * directLight.color;')
    .replace(/reflectedLight\.directSpecular \+= irradiance \* BRDF_GGX[^;]*;/, '');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <lights_physical_pars_fragment>', BANDS + physical)
    .replace('#include <opaque_fragment>', `{
      float edge = 1.0 - max( 0.0, dot( normalize( vViewPosition ), normal ) );
      outgoingLight *= 1.0 + 0.55 * smoothstep( 0.66, 0.70, edge ) * smoothstep( 0.0, 0.35, normal.y + normal.x * 0.3 );
    }
    #include <opaque_fragment>`);
}

let material = null;
export function bodyMaterial() {
  if (material) return material;
  material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  // The shadow system sets its own onBeforeCompile on materials when they join the scene: ours runs after whatever it sets
  let other = null;
  const both = function (shader, renderer) { other?.call(this, shader, renderer); toonShader(shader); };
  Object.defineProperty(material, 'onBeforeCompile', { get: () => both, set: (f) => { other = f; }, configurable: true });
  material.customProgramCacheKey = () => 'character-toon-1';
  return material;
}

const shapes = new Map(); // key -> finished part shape
// A finished part (several pieces merged, optionally widened), made once per distinct recipe.
// scratch: a Map for a figure that is about to be merged into one shape (merged.js). Its parts are only
// read once, so a part not already shared is made there instead and freed with it, rather than kept for
// the life of the page (150 campus students would otherwise keep over a thousand parts nobody draws).
export function partShape(key, makePieces, [sx = 1, sy = 1, sz = 1] = [], scratch = null, lowest = -Infinity) {
  let geometry = shapes.get(key) ?? scratch?.get(key);
  if (!geometry) {
    geometry = joinPieces(makePieces(), lowest);
    if (sx !== 1 || sy !== 1 || sz !== 1) geometry.scale(sx, sy, sz);
    (scratch ?? shapes).set(key, geometry);
  }
  return geometry;
}
// All the pieces, then all their outlines: the outline is the tail of the
// shape, from userData.inkFrom on, so it can be left off (showInk below).
// lowest: nothing goes below this height (the outline of a shoe, at the ground)
function joinPieces(pieces, lowest) {
  const count = (list) => pieces.reduce((sum, p) => sum + p[list].length, 0);
  const all = count('position') + count('outline'), solid = count('faces');
  const position = new Float32Array(all), normal = new Float32Array(all), color = new Float32Array(all), index = new Uint16Array(solid + count('outlineFaces'));
  let at = 0, face = 0;
  const add = (corners, faces, tint) => {
    position.set(corners, at);
    for (let i = 0; i < corners.length; i += 3) tint.toArray(color, at + i);
    for (let i = 0; i < faces.length; i++) index[face++] = faces[i] + at / 3;
    at += corners.length;
  };
  for (const p of pieces) { normal.set(p.normal, at); add(p.position, p.faces, p.color); }
  for (const p of pieces) { for (let i = 1; i < p.outline.length; i += 3) normal[at + i] = -1; add(p.outline, p.outlineFaces, INK_COLOR); }
  if (lowest > -Infinity) for (let i = 1; i < all; i += 3) if (position[i] < lowest) position[i] = lowest;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.userData.inkFrom = solid;
  return geometry;
}

// Draws a mesh without its outline in shadow passes (the outline is inside out: it would shade the
// figure itself), and lets the outline be switched off for a figure far enough away not to show it
export function inkedMesh(mesh) {
  const geometry = mesh.geometry, from = geometry.userData.inkFrom;
  let shown = true;
  const range = (full) => geometry.setDrawRange(0, full ? Infinity : from);
  mesh.onBeforeShadow = () => range(false);
  mesh.onAfterShadow = () => range(shown);
  mesh.userData.showInk = (on) => { if (on !== shown) { shown = on; range(on); } };
  return mesh;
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
// The lettering's own piece of cloth: a small grid curved to lie on the chest.
// depthAt(x, y): how far out the chest is there; key: names that chest
export function letteringPlane(width, height, depthAt, key) {
  const id = `${width.toFixed(3)}x${height.toFixed(3)}|${key}`;
  if (!planes.has(id)) {
    const g = new THREE.PlaneGeometry(width, height, 8, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, depthAt(p.getX(i), p.getY(i)));
    g.computeVertexNormals();
    planes.set(id, g);
  }
  return planes.get(id);
}

// How much is being shared right now (for the preview and checks)
export const sharedCounts = () => ({ partShapes: shapes.size, letteringImages: letterings.size, bodyMaterials: material ? 1 : 0 });
