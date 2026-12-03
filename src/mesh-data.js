// Collects triangles (positions, normals, texture coordinates, and which
// building they belong to) and turns them into one mesh.
import * as THREE from 'three';

export class MeshData {
  constructor() {
    this.positions = [];
    this.normals = [];
    this.uvs = [];
    this.buildingIndexes = [];
    // Optional flat colors: set `color` (a THREE.Color) before adding
    // triangles and each corner is painted with it.
    this.colors = [];
    this.color = null;
    // Optional facade data (facades.js): set `facade` to [row, bottom, top, length]
    // before adding triangles and each corner carries it
    this.facades = [];
    this.facade = null;
  }

  // Adds a triangle. Each corner is [x, y, z, u, v]. The corners are
  // reordered if needed so the triangle faces the direction (fx, fy, fz).
  triangle(a, b, c, fx, fy, fz, buildingIndex) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const length = Math.hypot(nx, ny, nz);
    if (length === 0) return;
    nx /= length; ny /= length; nz /= length;
    const flip = nx * fx + ny * fy + nz * fz < 0;
    if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    for (const p of flip ? [a, c, b] : [a, b, c]) {
      this.positions.push(p[0], p[1], p[2]);
      this.normals.push(nx, ny, nz);
      this.uvs.push(p[3], p[4]);
      this.buildingIndexes.push(buildingIndex);
      if (this.color) this.colors.push(this.color.r, this.color.g, this.color.b);
      if (this.facade) this.facades.push(...this.facade);
    }
  }

  // Adds a four-cornered face (corners given in order around its edge)
  quad(a, b, c, d, fx, fy, fz, buildingIndex) {
    this.triangle(a, b, c, fx, fy, fz, buildingIndex);
    this.triangle(a, c, d, fx, fy, fz, buildingIndex);
  }

  // Adds a ready-made flat shape lying in the ground plane, lifted to height y.
  // Texture coordinates are simply the position in meters.
  flatShape(shapeGeometry, y, buildingIndex) {
    const geometry = shapeGeometry.index ? shapeGeometry.toNonIndexed() : shapeGeometry;
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      // The shape was drawn with scene z as -y (see buildings.js)
      const x = position.getX(i);
      const z = -position.getY(i);
      this.positions.push(x, y, z);
      this.normals.push(0, 1, 0);
      this.uvs.push(x, z);
      this.buildingIndexes.push(buildingIndex);
      if (this.color) this.colors.push(this.color.r, this.color.g, this.color.b);
    }
    // Make sure each triangle faces up
    const p = this.positions;
    for (let i = p.length - position.count * 3; i < p.length; i += 9) {
      const cross = (p[i + 5] - p[i + 2]) * (p[i + 6] - p[i]) - (p[i + 3] - p[i]) * (p[i + 8] - p[i + 2]);
      if (cross < 0) {
        for (let k = 0; k < 3; k++) [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]];
        const u = this.uvs;
        const j = (i / 3) * 2;
        [u[j + 2], u[j + 4]] = [u[j + 4], u[j + 2]];
        [u[j + 3], u[j + 5]] = [u[j + 5], u[j + 3]];
      }
    }
    geometry.dispose();
  }

  toMesh(name, material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    if (this.colors.length) geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    if (this.facades.length) geometry.setAttribute('facade', new THREE.Float32BufferAttribute(this.facades, 4));
    geometry.setAttribute('buildingIndex', new THREE.Uint16BufferAttribute(this.buildingIndexes, 1));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    return mesh;
  }
}
