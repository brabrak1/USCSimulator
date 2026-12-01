// Shapes shared by the modeled fountains: rims, water surfaces, jets, bowls.
import * as THREE from 'three';

export const STONE = '#D9CFBD';
const toShape = (ring) => new THREE.Shape(ring.map((p) => new THREE.Vector2(p.x, -p.z)));

// Moves every side of an outline inward by `amount` meters
export function inset(ring, amount) {
  const n = ring.length;
  let area = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) area += ring[j].x * ring[i].z - ring[i].x * ring[j].z;
  const sign = area > 0 ? 1 : -1;
  return ring.map((here, i) => {
    const prev = ring[(i + n - 1) % n], next = ring[(i + 1) % n];
    const l1 = Math.hypot(here.x - prev.x, here.z - prev.z) || 1, l2 = Math.hypot(next.x - here.x, next.z - here.z) || 1;
    const n1x = (-(here.z - prev.z) / l1) * sign, n1z = ((here.x - prev.x) / l1) * sign;
    const n2x = (-(next.z - here.z) / l2) * sign, n2z = ((next.x - here.x) / l2) * sign;
    const scale = amount / Math.max(0.4, 1 + n1x * n2x + n1z * n2z);
    return { x: here.x + (n1x + n2x) * scale, z: here.z + (n1z + n2z) * scale };
  });
}

// A wall of the given height and thickness following an outline, with a flat top
export function rimGeometry(ring, thickness, height) {
  const shape = toShape(ring);
  shape.holes.push(new THREE.Path(inset(ring, thickness).map((p) => new THREE.Vector2(p.x, -p.z))));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2); // extruded upward
  return geometry;
}

export function waterGeometry(ring, y) {
  const geometry = new THREE.ShapeGeometry(toShape(ring));
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y, 0);
  const position = geometry.attributes.position;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) { uv[i * 2] = position.getX(i) / 7; uv[i * 2 + 1] = position.getZ(i) / 7; }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

// Soft light ripples that repeat seamlessly; slid slowly across the water
export function rippleTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2, v = (y / size) * Math.PI * 2;
      const wave = Math.sin(u * 2 + Math.sin(v * 3) * 1.3) * Math.sin(v * 2 + Math.sin(u * 2) * 1.1);
      const light = 232 + 22 * wave;
      image.data.set([light, light, 255, 255], (y * size + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.userData.owned = true; // freed with the fountains if loading is retried
  return texture;
}

// A thin jet of water: a narrow cone, base on the water
export function jetGeometry(x, z, y, height, radius = 0.07) {
  const geometry = new THREE.ConeGeometry(radius, height, 5, 1, true);
  geometry.translate(x, y + height / 2, z);
  return geometry;
}


// A jet that leaves the water at `from`, rises to `apex` meters, and lands at `to`
export function arcGeometry(from, to, y0, apex, y1 = y0) {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(from.x, y0, from.z),
    new THREE.Vector3((from.x + to.x) / 2, 2 * apex - (y0 + y1) / 2, (from.z + to.z) / 2),
    new THREE.Vector3(to.x, y1, to.z)
  );
  return new THREE.TubeGeometry(curve, 8, 0.04, 3, false);
}

// A round stone drum or bowl (r0 at the bottom, r1 at the top)
export function drumGeometry(cx, cz, r0, r1, y0, y1, sides = 14) {
  return new THREE.CylinderGeometry(r1, r0, y1 - y0, sides).translate(cx, (y0 + y1) / 2, cz);
}

// A level disc of water with the same ripple scale as the pools
export function discGeometry(cx, cz, r, y) {
  const disc = new THREE.CircleGeometry(r, 14);
  disc.rotateX(-Math.PI / 2);
  disc.translate(cx, y, cz);
  const uv = disc.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, disc.attributes.position.getX(i) / 7, disc.attributes.position.getZ(i) / 7);
  return disc;
}

export const centerOf = (ring) => ({ x: ring.reduce((sum, p) => sum + p.x, 0) / ring.length, z: ring.reduce((sum, p) => sum + p.z, 0) / ring.length });
