// Small things to build props from: a plain solid, and a painted sign.
import * as THREE from 'three';

// lines: [[text, how far down (0..1), font]]
export function sign(lines, width, height, background, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = Math.round((256 * height) / width);
  const c = canvas.getContext('2d');
  c.fillStyle = background; c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const [text, y, font] of lines) { c.font = font; c.fillText(text, 128, canvas.height * y, 236); }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map, roughness: 0.8 }));
}
export const solid = (geometry, color, x, y, z) => { const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.7 })); m.position.set(x, y, z); return m; };
