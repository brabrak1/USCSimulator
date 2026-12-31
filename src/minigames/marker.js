// A marked spot on the ground: a glowing ring.
import * as THREE from 'three';

let ring = null;
export function createMarker(scene, { radius = 1.6, color = '#FFCC00' } = {}) {
  ring ??= new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2);
  const group = new THREE.Group();
  const flat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const mark = new THREE.Mesh(ring, flat);
  mark.position.y = 0.13; // above every ground layer
  mark.renderOrder = 2;
  group.add(mark);
  group.visible = false;
  scene.add(group);
  let time = 0;
  return {
    group,
    show(x, y, z) { group.position.set(x, y, z); group.visible = true; },
    hide() { group.visible = false; },
    update(dt) { if (!group.visible) return; time += dt; const s = radius * (1 + 0.06 * Math.sin(time * 3)); mark.scale.set(s, 1, s); },
  };
}
