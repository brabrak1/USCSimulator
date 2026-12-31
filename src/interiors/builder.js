// Collects the simple shapes a room is made of and turns them into one mesh
// per material, so a whole interior costs only a handful of draw calls.
// Everything is a prism: an outline on the floor plan standing between two
// heights. Shapes are given in the building's own meters (for New North, the
// campus grid: see landmarks/campus-grid.js); the group is turned to match.
//
// Indoor surfaces carry their own light: the color of each face is shaded
// once here by the way it faces, so rooms look the same at noon and midnight
// and cost nothing in shadows.
import * as THREE from 'three';

const TOP = 1, UNDER = 0.72;
const sideShade = (nx, nz) => 0.8 + 0.12 * Math.abs(nx) + (nz > 0 ? 0.03 : 0);
const REPEAT = { tile: 2.4, wood: 1.6, stone: 2.2, carpet: 1.2, mail: 0.9 }; // meters one copy of a texture covers

export class InteriorBuilder {
  constructor() {
    this.parts = new Map(); // material name -> { position, color, uv, index }
    this.solids = []; // { id, rings: [ring], y0, y1 } for controls/collision.js
  }

  part(name) {
    if (!this.parts.has(name)) this.parts.set(name, { position: [], color: [], uv: [], index: [] });
    return this.parts.get(name);
  }

  quad(name, points, uvs, color, shade) {
    const p = this.part(name), first = p.position.length / 3;
    const c = new THREE.Color(color).multiplyScalar(shade);
    points.forEach((v, i) => { p.position.push(...v); p.color.push(c.r, c.g, c.b); p.uv.push(...uvs[i]); });
    for (let i = 2; i < points.length; i++) p.index.push(first, first + i - 1, first + i);
  }

  // ring: [[x, z], ...] (convex). options: solid (blocks walkers), glow (no shading), top / under / sides: false to leave out
  prism(name, ring, y0, y1, color = '#ffffff', { solid = false, glow = false, top = true, under = true, sides = true } = {}) {
    let area = 0;
    ring.forEach(([x, z], i) => { const [u, w] = ring[(i + 1) % ring.length]; area += x * w - u * z; });
    const points = area > 0 ? [...ring].reverse() : ring; // counterclockwise seen from above
    const s = REPEAT[name] ?? 1;
    if (sides) points.forEach(([x, z], i) => {
      const [u, w] = points[(i + 1) % points.length], length = Math.hypot(u - x, w - z);
      if (length < 1e-6) return;
      const along = Math.abs(u - x) > Math.abs(w - z) ? x : z; // textures run on from one piece to the next
      this.quad(name, [[x, y0, z], [u, y0, w], [u, y1, w], [x, y1, z]],
        [[along / s, y0 / s], [(along + length) / s, y0 / s], [(along + length) / s, y1 / s], [along / s, y1 / s]],
        color, glow ? 1 : sideShade((w - z) / length, (u - x) / length));
    });
    const flat = (list, y, shade) => this.quad(name, list.map(([x, z]) => [x, y, z]), list.map(([x, z]) => [x / s, z / s]), color, shade);
    if (top) flat(points, y1, glow ? 1 : TOP);
    if (under) flat([...points].reverse(), y0, glow ? 1 : UNDER);
    if (solid) this.block(ring, y0, y1);
    return this;
  }

  box(name, x0, x1, y0, y1, z0, z1, color, options) {
    const [a, b] = x0 < x1 ? [x0, x1] : [x1, x0], [c, d] = z0 < z1 ? [z0, z1] : [z1, z0];
    return this.prism(name, [[a, c], [a, d], [b, d], [b, c]], y0, y1, color, options);
  }

  cylinder(name, x, z, radius, y0, y1, color, options = {}) {
    const n = options.segments ?? 16;
    return this.prism(name, Array.from({ length: n }, (_, i) => [x + radius * Math.cos((i / n) * Math.PI * 2), z + radius * Math.sin((i / n) * Math.PI * 2)]), y0, y1, color, options);
  }

  // One picture from the atlas (textures.js PICTURES), hung upright. (nx, nz): the way it faces; w, h in meters.
  // material: another texture to show a part of (a window's view)
  picture(cell, x, y, z, nx, nz, w, h, material = 'pictures') {
    const tx = nz * (w / 2), tz = -nx * (w / 2); // toward the viewer's right
    const [u0, v0, u1, v1] = cell;
    this.quad(material, [[x - tx, y - h / 2, z - tz], [x + tx, y - h / 2, z + tz], [x + tx, y + h / 2, z + tz], [x - tx, y + h / 2, z - tz]],
      [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], '#ffffff', 1);
    return this;
  }

  // Something in the way that is not drawn (or is drawn by other pieces)
  block(ring, y0, y1) {
    this.solids.push({ id: `interior/${this.solids.length}`, rings: [ring.map(([x, z]) => ({ x, z }))], y0, y1 });
    return this;
  }
  blockBox(x0, x1, y0, y1, z0, z1) { return this.block([[x0, z0], [x0, z1], [x1, z1], [x1, z0]], y0, y1); }

  // materials: { name: THREE.Material } -> one mesh each
  meshes(materials) {
    return [...this.parts].map(([name, p]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p.position, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(p.color, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
      g.setIndex(p.index);
      const mesh = new THREE.Mesh(g, materials[name]);
      mesh.name = `interior ${name}`;
      return mesh;
    });
  }
}
