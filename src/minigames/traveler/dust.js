// Gold dust: what Traveler turns into when his rider gets off, and what he is made of again on his pedestal.
import * as THREE from 'three';

const COUNT = 900;
export function createDust(scene) {
  let points = null, left = 0, total = 1;
  const v = new Float32Array(COUNT * 3), at = new THREE.Vector3();
  function make() {
    const c = document.createElement('canvas'), g = (c.width = c.height = 32, c.getContext('2d')), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,240,190,.8)'); r.addColorStop(1, 'rgba(255,200,60,0)');
    g.fillStyle = r; g.fillRect(0, 0, 32, 32);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    points = new THREE.Points(geometry, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), color: '#FFC72C', size: 0.08, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    points.name = 'gold dust'; points.frustumCulled = false;
    scene.add(points);
  }
  return {
    // From the surface of a horse (horse.js point), carried along by (vx, vz)
    burst(horse, { vx = 0, vz = 0, seconds = 1.7, lift = 1 } = {}) {
      if (!points) make();
      horse.group.updateMatrixWorld(true);
      const p = points.geometry.attributes.position, r = () => Math.random() * 2 - 1;
      for (let i = 0; i < COUNT; i++) {
        horse.point(i + Math.floor(Math.random() * 7000), at);
        p.setXYZ(i, at.x, at.y, at.z);
        const fast = 0.3 + Math.random();
        v[i * 3] = vx * fast * 0.7 + r() * 0.9; v[i * 3 + 1] = (0.5 + Math.random() * 1.8) * lift; v[i * 3 + 2] = vz * fast * 0.7 + r() * 0.9;
      }
      total = left = seconds; points.visible = true;
    },
    update(dt) {
      if (left <= 0) return;
      left -= dt;
      const a = points.geometry.attributes.position.array, drag = Math.max(0, 1 - dt * 1.8);
      for (let i = 0; i < COUNT * 3; i += 3) {
        const swirl = Math.sin(left * 5 + i) * dt * 1.4;
        v[i] = v[i] * drag + swirl; v[i + 2] = v[i + 2] * drag + Math.cos(left * 5 + i) * dt * 1.4;
        a[i] += v[i] * dt; a[i + 1] += v[i + 1] * dt; a[i + 2] += v[i + 2] * dt;
      }
      points.geometry.attributes.position.needsUpdate = true;
      points.material.opacity = Math.min(1, (left / total) * 1.5);
      points.visible = left > 0;
    },
  };
}
