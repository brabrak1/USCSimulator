// The fence round the campus: black iron pickets between brick piers, on a low
// concrete curb, from street photographs. It is only drawn: it blocks nobody,
// so you can walk straight through it (the user asked for that).
// Where it stands comes from scripts/campus-fence.mjs, which leaves it open at
// gates, roads and paths. Heights and the spacing of the piers are by eye.
import * as THREE from 'three';
import { Builder } from './kit.js';
import { CAMPUS_GRID } from './campus-grid.js';
import { FENCE_RUNS } from './campus-fence-runs.js';

const PIER = { half: 0.31, top: 1.98, every: 6 }; // meters
const TOP = 1.8; // the pickets' points
const RAILS = [[0.2, 0.25], [1.3, 1.34], [1.53, 1.57]];
const APART = 0.012; // the pickets are two sheets this far either side of the middle, so they have some thickness

function buildFence({ layers, index }) {
  const { cos, sin } = { cos: Math.cos(CAMPUS_GRID.angle), sin: Math.sin(CAMPUS_GRID.angle) };
  layers.fence ??= [];
  let corner = ''; // where the last piece ended: a corner shared by two pieces has one pier
  for (const [n0, e0, n1, e1] of FENCE_RUNS) {
    const x0 = n0 * cos + e0 * sin, z0 = -n0 * sin + e0 * cos, x1 = n1 * cos + e1 * sin, z1 = -n1 * sin + e1 * cos;
    const long = Math.hypot(x1 - x0, z1 - z0);
    const b = new Builder(layers, { x: x0, z: z0, angle: Math.atan2(-(z1 - z0), x1 - x0) }, index); // x along the fence
    b.box('castStone', 0, long, 0, 0.12, -0.09, 0.09);
    for (const [y0, y1] of RAILS) b.box('black', 0, long, y0, y1, -0.02, 0.02, { bottom: true, skip: 'left right' });
    const bays = Math.max(1, Math.round(long / PIER.every));
    const joined = corner === `${n0},${e0}`;
    corner = `${n1},${e1}`;
    for (let i = joined ? 1 : 0; i <= bays; i++) {
      const x = Math.max(PIER.half, Math.min(long - PIER.half, (long * i) / bays)), h = PIER.half;
      b.box('castStone', x - h - 0.03, x + h + 0.03, 0, 0.16, -h - 0.03, h + 0.03);
      b.box('parksideBrick', x - h, x + h, 0.16, PIER.top, -h, h, { skip: 'top' });
      b.box('castStone', x - h - 0.02, x + h + 0.02, 1.62, 1.72, -h - 0.02, h + 0.02, { bottom: true });
      b.box('castStone', x - h - 0.06, x + h + 0.06, PIER.top, PIER.top + 0.12, -h - 0.06, h + 0.06, { bottom: true });
    }
    for (const z of [-APART, APART]) layers.fence.push({ from: b.toScene(0, z), to: b.toScene(long, z), long });
  }
  return { height: PIER.top + 0.12 };
}

// Seven pickets to the meter with pointed tops, and a ring between each pair under the top rail
function picketTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 1024;
  const ctx = canvas.getContext('2d'), up = canvas.height / TOP, across = canvas.width;
  ctx.fillStyle = ctx.strokeStyle = '#ffffff';
  for (let i = 0; i < 7; i++) {
    const x = ((i + 0.5) / 7) * across, half = 0.0095 * across;
    ctx.fillRect(x - half, (TOP - 1.7) * up, half * 2, 1.7 * up);
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + half * 1.9, 0.09 * up); ctx.lineTo(x, 0.13 * up); ctx.lineTo(x - half * 1.9, 0.09 * up); ctx.fill();
    ctx.lineWidth = 0.011 * across;
    ctx.beginPath(); ctx.ellipse((i / 7) * across, (TOP - 1.435) * up, 0.052 * across, 0.085 * up, 0, 0, Math.PI * 2); ctx.stroke();
    if (!i) { ctx.beginPath(); ctx.ellipse(across, (TOP - 1.435) * up, 0.052 * across, 0.085 * up, 0, 0, Math.PI * 2); ctx.stroke(); }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.userData.owned = true; // freed with the campus (loading.js)
  return texture;
}

// All the pickets as one drawn object. Far off they blend into a thin grey veil instead of flickering.
export function createFenceMesh(sheets) {
  if (!sheets?.length) return null;
  const position = [], normal = [], uv = [];
  for (const { from, to, long } of sheets) {
    const nx = -(to.z - from.z) / long, nz = (to.x - from.x) / long;
    for (const [p, y, u] of [[from, 0, 0], [to, 0, long], [to, TOP, long], [from, 0, 0], [to, TOP, long], [from, TOP, 0]]) { position.push(p.x, y, p.z); normal.push(nx, 0, nz); uv.push(u, y / TOP); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#17181A', alphaMap: picketTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  mesh.name = 'campus fence';
  return mesh;
}

export const CAMPUS_FENCE_SITES = [{ id: 'landmark/campus-fence', name: 'Campus fence', build: buildFence }];
