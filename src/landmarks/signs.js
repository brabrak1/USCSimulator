// Lettering on buildings. All signs are painted onto one shared image and
// drawn as one mesh, so every sign together costs a single draw call.
import * as THREE from 'three';

const ROW = 64; // pixel height of one line of lettering in the shared image
const WIDTH = 1024;
const ROWS = 96; // lines in one column of it: many phones cannot use an image over 8192 pixels high

// signs: [{ text, corners: [bottomLeft, bottomRight, topRight, topLeft] as [x, y, z], color, fill }]
// fill: stretch the lettering to the sign's full width (for short words on big panels)
export function createSignMesh(signs) {
  if (!signs.length) return null;
  const canvas = document.createElement('canvas');
  const columns = Math.ceil(signs.length / ROWS), rows = Math.min(signs.length, ROWS);
  canvas.width = WIDTH * columns;
  canvas.height = ROW * rows;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const positions = [], uvs = [], normals = [];
  signs.forEach((sign, i) => {
    const row = i % ROWS, column = Math.floor(i / ROWS), middle = WIDTH * (column + 0.5);
    ctx.fillStyle = sign.color ?? '#2B2622';
    ctx.font = sign.font === 'sans' ? `700 ${ROW * 0.7}px 'Helvetica Neue', Arial, sans-serif` : `600 ${ROW * 0.62}px Georgia, 'Times New Roman', serif`;
    // Spread the letters out the way carved inscriptions are (modern lettering is set tight)
    const spaced = sign.font === 'sans' ? sign.text : sign.text.split('').join(' ');
    if (sign.fill) {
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
