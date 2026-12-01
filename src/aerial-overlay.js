// Optional inspection aid: lays the 2024 aerial photo over the ground so
// outlines and roofs can be compared with reality. Only loaded when the page
// address ends in ?aerial. Made by survey/make_aerial_overlay.py at the
// photo's own 0.6 m resolution; it covers exactly the map area.
import * as THREE from 'three';
import { BOUNDS } from './projection.js';

export function addAerialOverlay(scene) {
  const texture = new THREE.TextureLoader().load('/data/aerial-overlay.jpg');
  texture.colorSpace = THREE.SRGBColorSpace;
  const width = BOUNDS.maxX - BOUNDS.minX, depth = BOUNDS.maxZ - BOUNDS.minZ;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    // Drawn after the painted ground layers and before everything else, like them without depth
    new THREE.MeshBasicMaterial({ map: texture, depthTest: false, depthWrite: false, toneMapped: false })
  );
  mesh.rotation.x = -Math.PI / 2; // lie flat: the top of the photo points north
  mesh.position.set((BOUNDS.minX + BOUNDS.maxX) / 2, 0.1, (BOUNDS.minZ + BOUNDS.maxZ) / 2);
  mesh.renderOrder = -1;
  mesh.name = 'aerial overlay';
  scene.add(mesh);
}
