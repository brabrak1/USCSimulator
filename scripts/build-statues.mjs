// Makes the game-ready statue files in public/models/ from the untouched
// source scene in source-assets/usc-models.glb. Run with: npm run statues
//
// The source file is one combined scene (30 statue figures with pedestals,
// plus monuments, towers, site details, and tree shapes), exported with
// three.js in this app's own map coordinates. Only the figures listed in
// STATUES are extracted: the ones whose shape could be recognized as the
// named statue. For each one this script
//   1. gathers the figure's meshes (not the pedestal: the app has its own),
//   2. undoes the turn the source scene gave the figure, so every file
//      faces the same way (its front toward +z, "south" before the app turns
//      it), and stands it at the origin with its lowest point at height 0.
//      Which way a statue faces on campus is then decided in one place only:
//      `facing` in src/landmarks/statue-spots.js,
//   3. joins duplicated corner points and removes small loose pieces that
//      are not connected to the main body (it reports what it removed),
//   4. recomputes smooth shading from the cleaned surface,
//   5. writes one .glb with a single plain bronze-like surface.
// It never changes the source file. Nothing here re-sculpts a figure: pose
// and proportions are exactly the source's.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
const SOURCE = root + 'source-assets/usc-models.glb';
const OUT = root + 'public/models/';

// name in the source scene -> output file and surface (color, how metallic, how rough)
const STATUES = [
  { node: 'Tommy Trojan', file: 'tommy-trojan.glb', color: [0.33, 0.24, 0.16], metal: 0.65, rough: 0.55 },
  { node: 'Hecuba', file: 'hecuba.glb', color: [0.27, 0.3, 0.24], metal: 0.6, rough: 0.6 },
  { node: 'Neil Armstrong', file: 'neil-armstrong.glb', color: [0.3, 0.22, 0.15], metal: 0.65, rough: 0.55 },
  { node: 'Traveler', file: 'traveler.glb', color: [0.86, 0.85, 0.82], metal: 0.1, rough: 0.6 },
  { node: 'George Tirebiter', file: 'george-tirebiter.glb', color: [0.24, 0.19, 0.14], metal: 0.65, rough: 0.55 },
  { node: 'Douglas Fairbanks', file: 'douglas-fairbanks.glb', color: [0.3, 0.22, 0.15], metal: 0.65, rough: 0.55 },
];
const LOOSE_SHARE = 0.02; // a loose piece smaller than this share of the figure's triangles is removed

// ---------- reading the source ----------
const file = readFileSync(SOURCE);
const jsonLength = file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
const binary = file.subarray(20 + jsonLength + 8);

function readAccessor(index) {
  const accessor = gltf.accessors[index], view = gltf.bufferViews[accessor.bufferView];
  const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type];
  const Type = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[accessor.componentType];
  const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const stride = view.byteStride ?? Type.BYTES_PER_ELEMENT * size;
  const out = new Type(accessor.count * size);
  for (let i = 0; i < accessor.count; i++) {
    for (let k = 0; k < size; k++) {
      const at = start + i * stride + k * Type.BYTES_PER_ELEMENT;
      out[i * size + k] = Type === Float32Array ? binary.readFloatLE(at) : Type === Uint32Array ? binary.readUInt32LE(at) : Type === Uint16Array ? binary.readUInt16LE(at) : binary[at];
    }
  }
  return out;
}

// 4x4 matrices, column-major like glTF
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const out = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return out;
}
function localMatrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1], [sx, sy, sz] = node.scale ?? [1, 1, 1], [tx, ty, tz] = node.translation ?? [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

// Every triangle of the figure under one statue node, in scene meters
function figureTriangles(statueIndex) {
  const points = [];
  const visit = (index, parent, inFigure) => {
    const node = gltf.nodes[index];
    const matrix = multiply(parent, localMatrix(node));
    const figure = inFigure || /\(figure\)/.test(node.name ?? '');
    if (node.mesh !== undefined && figure) {
      for (const primitive of gltf.meshes[node.mesh].primitives) {
        const position = readAccessor(primitive.attributes.POSITION);
        const indices = primitive.indices !== undefined ? readAccessor(primitive.indices) : Uint32Array.from({ length: position.length / 3 }, (_, i) => i);
        for (const i of indices) {
          const x = position[i * 3], y = position[i * 3 + 1], z = position[i * 3 + 2];
          points.push(matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12], matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13], matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]);
        }
      }
    }
    for (const child of node.children ?? []) visit(child, matrix, figure);
  };
  visit(statueIndex, identity(), false);
  // The turn the source gave this figure (about the upright axis), undone here
  let yaw = 0;
  const seek = (index) => {
    const node = gltf.nodes[index];
    if (/\(figure\)/.test(node.name ?? '') && node.matrix) yaw = Math.atan2(node.matrix[8], node.matrix[10]);
    for (const child of node.children ?? []) seek(child);
  };
  seek(statueIndex);
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i], z = points[i + 2];
    points[i] = x * cos - z * sin;
    points[i + 2] = x * sin + z * cos;
  }
  points.sourceYaw = yaw;
  return points;
}

// ---------- cleaning ----------
function clean(points) {
  // Join corner points that sit at the same place (to 0.1 mm)
  const lookup = new Map(), position = [], index = [];
  for (let i = 0; i < points.length; i += 3) {
    const key = `${Math.round(points[i] * 1e4)},${Math.round(points[i + 1] * 1e4)},${Math.round(points[i + 2] * 1e4)}`;
    let id = lookup.get(key);
    if (id === undefined) { id = position.length / 3; lookup.set(key, id); position.push(points[i], points[i + 1], points[i + 2]); }
    index.push(id);
  }
  // Group triangles into connected pieces
  const parent = Int32Array.from({ length: position.length / 3 }, (_, i) => i);
  const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  for (let i = 0; i < index.length; i += 3) { parent[find(index[i])] = find(index[i + 1]); parent[find(index[i + 1])] = find(index[i + 2]); }
  const sizes = new Map();
  for (let i = 0; i < index.length; i += 3) sizes.set(find(index[i]), (sizes.get(find(index[i])) ?? 0) + 1);
  const total = index.length / 3;
  const kept = [], removed = [];
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2];
    const flat = a === b || b === c || a === c; // collapsed by the joining
    if (flat || sizes.get(find(a)) / total < LOOSE_SHARE) { if (!flat) removed.push(find(a)); continue; }
    kept.push(a, b, c);
  }
  // Drop unused points, move to the origin (middle in x and z, lowest point at 0)
  const remap = new Map(), finalPosition = [], finalIndex = [];
  for (const i of kept) {
    if (!remap.has(i)) { remap.set(i, finalPosition.length / 3); finalPosition.push(position[i * 3], position[i * 3 + 1], position[i * 3 + 2]); }
    finalIndex.push(remap.get(i));
  }
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < finalPosition.length; i++) { min[i % 3] = Math.min(min[i % 3], finalPosition[i]); max[i % 3] = Math.max(max[i % 3], finalPosition[i]); }
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (let i = 0; i < finalPosition.length; i++) finalPosition[i] -= origin[i % 3];
  // Smooth shading: each point's direction is the area-weighted average of its triangles'
  const normal = new Float32Array(finalPosition.length);
  for (let i = 0; i < finalIndex.length; i += 3) {
    const [a, b, c] = [finalIndex[i] * 3, finalIndex[i + 1] * 3, finalIndex[i + 2] * 3];
    const ux = finalPosition[b] - finalPosition[a], uy = finalPosition[b + 1] - finalPosition[a + 1], uz = finalPosition[b + 2] - finalPosition[a + 2];
    const vx = finalPosition[c] - finalPosition[a], vy = finalPosition[c + 1] - finalPosition[a + 1], vz = finalPosition[c + 2] - finalPosition[a + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const p of [a, b, c]) { normal[p] += n[0]; normal[p + 1] += n[1]; normal[p + 2] += n[2]; }
  }
  for (let i = 0; i < normal.length; i += 3) {
    const length = Math.hypot(normal[i], normal[i + 1], normal[i + 2]) || 1;
    normal[i] /= length; normal[i + 1] /= length; normal[i + 2] /= length;
  }
  return {
    position: Float32Array.from(finalPosition), normal, index: Uint32Array.from(finalIndex),
    size: max.map((v, i) => v - min[i]), origin, loosePieces: new Set(removed).size, looseTriangles: removed.length, joined: points.length / 3 - position.length / 3,
  };
}

// ---------- writing ----------
function writeGlb(path, mesh, surface, name) {
  const pad = (buffer, fill = 0) => (buffer.length % 4 ? Buffer.concat([buffer, Buffer.alloc(4 - (buffer.length % 4), fill)]) : buffer);
  const parts = [Buffer.from(mesh.position.buffer), Buffer.from(mesh.normal.buffer), Buffer.from(mesh.index.buffer)];
  const offsets = [0, parts[0].length, parts[0].length + parts[1].length];
  const bin = pad(Buffer.concat(parts));
  const json = {
    asset: { version: '2.0', generator: 'USC Simulator scripts/build-statues.mjs' },
    extras: { source: 'source-assets/usc-models.glb', statue: name, note: 'figure only; cleaned, not re-sculpted' },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name, mesh: 0 }],
    meshes: [{ name, primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: 0 }] }],
    materials: [{ name: 'statue surface', pbrMetallicRoughness: { baseColorFactor: [...surface.color, 1], metallicFactor: surface.metal, roughnessFactor: surface.rough } }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [
      { buffer: 0, byteOffset: offsets[0], byteLength: parts[0].length, target: 34962 },
      { buffer: 0, byteOffset: offsets[1], byteLength: parts[1].length, target: 34962 },
      { buffer: 0, byteOffset: offsets[2], byteLength: parts[2].length, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: mesh.position.length / 3, type: 'VEC3', min: [-mesh.size[0] / 2, 0, -mesh.size[2] / 2], max: [mesh.size[0] / 2, mesh.size[1], mesh.size[2] / 2] },
      { bufferView: 1, componentType: 5126, count: mesh.normal.length / 3, type: 'VEC3' },
      { bufferView: 2, componentType: 5125, count: mesh.index.length, type: 'SCALAR' },
    ],
  };
  const jsonChunk = pad(Buffer.from(JSON.stringify(json)), 0x20);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + jsonChunk.length + 8 + bin.length, 8);
  const chunk = (type, data) => { const head = Buffer.alloc(8); head.writeUInt32LE(data.length, 0); head.writeUInt32LE(type, 4); return Buffer.concat([head, data]); };
  writeFileSync(path, Buffer.concat([header, chunk(0x4e4f534a, jsonChunk), chunk(0x004e4942, bin)]));
}

mkdirSync(OUT, { recursive: true });
for (const statue of STATUES) {
  const index = gltf.nodes.findIndex((node) => node.name === statue.node);
  if (index < 0) { console.log(`${statue.node}: not in the source file`); continue; }
  const triangles = figureTriangles(index);
  const mesh = clean(triangles);
  writeGlb(OUT + statue.file, mesh, statue, statue.node);
  const r = (v) => v.toFixed(2);
  console.log(`${statue.file}: ${mesh.index.length / 3} triangles, ${r(mesh.size[0])} x ${r(mesh.size[1])} x ${r(mesh.size[2])} m as supplied, source turn ${r(triangles.sourceYaw)} rad undone, source foot ${r(mesh.origin[1])} m up; joined ${mesh.joined} duplicate points; removed ${mesh.loosePieces} loose pieces (${mesh.looseTriangles} triangles)`);
}
