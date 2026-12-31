// Lettering on buildings. All signs are painted onto one shared image and
// drawn as one mesh, so every sign together costs a single draw call.
import * as THREE from 'three';

const ROW = 64; // pixel height of one line of lettering in the shared image
const WIDTH = 1024;
const ROWS = 96; // lines in one column of it: many phones cannot use an image over 8192 pixels high

// signs: [{ text, corners: [bottomLeft, bottomRight, topRight, topLeft] as [x, y, z], color, fill }]
// fill: stretch the lettering to the sign's full width (for short words on big panels)
export function createSignMesh(all) {
  const signs = all.filter((sign) => !sign.paint);
  if (!signs.length) return null;
  const canvas = document.createElement('canvas');
  // The same lettering in several places is painted once
  const painted = new Map();
  const lineOf = signs.map((sign) => {
    const key = [sign.text, sign.color, sign.font, Boolean(sign.fill)].join('|');
    if (!painted.has(key)) painted.set(key, painted.size);
    return painted.get(key);
  });
  const columns = Math.ceil(painted.size / ROWS), rows = Math.min(painted.size, ROWS);
  canvas.width = WIDTH * columns;
  canvas.height = ROW * rows;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const positions = [], uvs = [], normals = [];
  signs.forEach((sign, s) => {
    const i = lineOf[s], first = lineOf.indexOf(i) === s;
    const row = i % ROWS, column = Math.floor(i / ROWS), middle = WIDTH * (column + 0.5);
    ctx.fillStyle = sign.color ?? '#2B2622';
    ctx.font = sign.font === 'sans' ? `700 ${ROW * 0.7}px 'Helvetica Neue', Arial, sans-serif` : `600 ${ROW * 0.62}px Georgia, 'Times New Roman', serif`;
    // Spread the letters out the way carved inscriptions are (modern lettering is set tight)
    const spaced = sign.font === 'sans' ? sign.text : sign.text.split('').join(' ');
    if (!first) { /* already painted */ } else if (sign.fill) {
      // Stretch the lettering across the whole sign (the sign's own shape then sets the letters' proportions)
      const scale = (WIDTH - 16) / ctx.measureText(spaced).width;
      ctx.save();
      ctx.translate(middle, 0);
      ctx.scale(scale, 1);
      ctx.fillText(spaced, 0, ROW * (row + 0.5));
      ctx.restore();
    } else ctx.fillText(spaced, middle, ROW * (row + 0.5), WIDTH - 16);
    const v1 = 1 - row / rows, v0 = 1 - (row + 1) / rows, u0 = column / columns, u1 = (column + 1) / columns;
    const [a, b, c, d] = sign.corners;
    const normal = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a))
      .cross(new THREE.Vector3().subVectors(new THREE.Vector3(...d), new THREE.Vector3(...a))).normalize();
    for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]]) {
      positions.push(...p);
      uvs.push(u, v);
      normals.push(normal.x, normal.y, normal.z);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.userData.owned = true; // freed with the buildings if loading is retried
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.35 }));
  mesh.name = 'signs';
  return mesh;
}

// Signs with their own artwork: { paint(ctx, w, h), art: 'name', size: [w, h] in pixels, corners }.
// They share one more image, packed in rows; signs with the same art share its place there.
const SHEET = 2048;
export function createPaintedSignMesh(all) {
  const signs = all.filter((sign) => sign.paint);
  if (!signs.length) return null;
  const places = new Map();
  let x = 0, y = 0, tall = 0;
  for (const { art, size: [w, h] } of [...signs].sort((a, b) => b.size[1] - a.size[1])) {
    if (places.has(art)) continue;
    if (x + w > SHEET) { x = 0; y += tall + 4; tall = 0; }
    places.set(art, { x, y });
    x += w + 4;
    tall = Math.max(tall, h);
  }
  const canvas = document.createElement('canvas');
  canvas.width = SHEET;
  canvas.height = y + tall;
  const ctx = canvas.getContext('2d'), positions = [], uvs = [], painted = new Set();
  for (const { paint, art, size: [w, h], corners: [a, b, c, d] } of signs) {
    const at = places.get(art);
    if (!painted.has(art)) {
      painted.add(art);
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
      paint(ctx, w, h);
      ctx.restore();
    }
    const u0 = at.x / SHEET, u1 = (at.x + w) / SHEET, v1 = 1 - at.y / canvas.height, v0 = 1 - (at.y + h) / canvas.height;
    for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]]) { positions.push(...p); uvs.push(u, v); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.userData.owned = true; // freed with the buildings if loading is retried
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.35 }));
  mesh.name = 'painted signs';
  return mesh;
}
