// Slow clouds drifting across the sky. Each cloud is a few soft, flattened
// low-poly puffs (the same faceted look as the trees), drawn as a handful of
// instanced shapes, so the whole sky costs a few draw calls.
//
// They take their colors from the light of the moment (setDaylight gets the
// same description lighting.js applies): bright white by day, warm on the
// side facing a low sun, dim blue-grey at night. They are drawn after the
// stars and the moon and in front of them, so a cloud hides the stars behind
// it; anything solid nearer than a cloud (a building, a tree) still hides the
// cloud. They fade out as the map camera climbs toward them, so they never
// cover the campus from above.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CLOUDS } from './config.js';

export function createClouds(scene, camera) {
  const random = seeded(CLOUDS.seed);
  // A few cloud shapes; every cloud in the sky is one of them, scaled
  const shapes = Array.from({ length: CLOUDS.shapes }, () => cloudShape(random));
  // No distance haze: it would wash every cloud out to the color of the horizon
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, depthWrite: true, fog: false, toneMapped: false });
  const meshes = shapes.map((geometry) => {
    const mesh = new THREE.InstancedMesh(geometry, material, Math.ceil(CLOUDS.count / CLOUDS.shapes));
    mesh.renderOrder = -998; // after the stars and moon (-999), before everything else that is see-through
    mesh.frustumCulled = false;
    mesh.name = 'clouds';
    scene.add(mesh);
    return mesh;
  });
  // Where each cloud sits in the repeating square of sky around the camera
  const clouds = Array.from({ length: CLOUDS.count }, (_, i) => ({
    mesh: meshes[i % meshes.length], slot: Math.floor(i / meshes.length),
    x: (random() - 0.5) * CLOUDS.tile, z: (random() - 0.5) * CLOUDS.tile,
    y: CLOUDS.altitude[0] + random() * (CLOUDS.altitude[1] - CLOUDS.altitude[0]),
    scale: CLOUDS.scale[0] + random() * (CLOUDS.scale[1] - CLOUDS.scale[0]),
  }));
  const wind = THREE.MathUtils.degToRad(CLOUDS.windFrom + 180); // the way they travel, compass degrees
  const drift = new THREE.Vector2(Math.sin(wind), -Math.cos(wind)).multiplyScalar(CLOUDS.speed);
  const travelled = new THREE.Vector2();
  const matrix = new THREE.Matrix4(), place = new THREE.Vector3(), size = new THREE.Vector3(), turn = new THREE.Quaternion();
  let last = performance.now();

  // Shading: each vertex lit by the sky's fill light and the sun (or moon),
  // worked out again whenever the light changes. No rotation per cloud, so one
  // shading per shape serves every cloud of that shape.
  const toward = new THREE.Vector3(), level = new THREE.Vector3(), normal = new THREE.Vector3(), shade = new THREE.Color();
  function setDaylight(light) {
    const a = THREE.MathUtils.degToRad(light.light.azimuth), e = THREE.MathUtils.degToRad(light.light.elevation);
    toward.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    const fill = light.fill.sky, ground = light.fill.ground, sun = light.light.color, horizon = light.sky.horizon;
    const fillStrength = light.fill.strength * CLOUDS.fill, sunStrength = light.light.strength * CLOUDS.sun;
    // Around sunset (and dawn) the low sun lights clouds from underneath in the
    // horizon's warm color, most of all on the side facing it
    const low = light.sun.elevation, glow = CLOUDS.glow * smooth(-6, 2, low) * (1 - smooth(5, 15, low));
    const sunAzimuth = THREE.MathUtils.degToRad(light.sun.azimuth);
    level.set(Math.sin(sunAzimuth), 0, -Math.cos(sunAzimuth));
    const dim = 1 - CLOUDS.nightDim * light.darkness; // subdued at night
    for (const geometry of shapes) {
      const normals = geometry.attributes.normal, colors = geometry.attributes.color;
      for (let i = 0; i < normals.count; i++) {
        normal.fromBufferAttribute(normals, i);
        const up = normal.y, lit = Math.max(0, normal.dot(toward));
        const sky = fillStrength * (CLOUDS.ambient + (1 - CLOUDS.ambient) * (0.5 + 0.5 * up));
        const bounce = fillStrength * CLOUDS.bounce * Math.max(0, -up);
        // Worked out as the color shown on screen, then stored as the linear color three.js expects
        const warm = glow * (0.5 + 0.5 * Math.max(0, normal.dot(level)));
        const shown = [0, 1, 2].map((c) => Math.min(1, (fill[c] * sky + ground[c] * bounce + sun[c] * sunStrength * lit + horizon[c] * warm) * dim));
        shade.setRGB(shown[0], shown[1], shown[2], THREE.SRGBColorSpace).toArray(colors.array, i * 3);
      }
      colors.needsUpdate = true;
    }
  }

  // Once a frame: drift with the wind (real time, not campus time) and keep
  // the clouds spread round wherever the camera is
  function update() {
    const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    travelled.addScaledVector(drift, dt);
    const fade = 1 - THREE.MathUtils.smoothstep(camera.position.y, CLOUDS.fadeFrom, CLOUDS.fadeTo);
    material.opacity = fade;
    for (const mesh of meshes) mesh.visible = fade > 0.01;
    if (fade <= 0.01) return;
    const half = CLOUDS.tile / 2;
    for (const cloud of clouds) {
      // Wrapped into the square of sky centred on the camera
      const x = camera.position.x + wrap(cloud.x + travelled.x - camera.position.x, half);
      const z = camera.position.z + wrap(cloud.z + travelled.y - camera.position.z, half);
      matrix.compose(place.set(x, cloud.y, z), turn, size.setScalar(cloud.scale));
      cloud.mesh.setMatrixAt(cloud.slot, matrix);
    }
    for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
  }

  return { setDaylight, update };
}

// One cloud: puffs in a loose row, wider than tall, flattish underneath
function cloudShape(random) {
  const puffs = [];
  const count = 4 + Math.floor(random() * 4);
  const length = CLOUDS.size * (0.7 + random() * 0.6);
  for (let i = 0; i < count; i++) {
    const along = (i / (count - 1) - 0.5) * length;
    const middle = 1 - Math.abs(along) / length; // bigger in the middle
    const r = CLOUDS.size * (0.16 + 0.14 * middle + random() * 0.06);
    const puff = new THREE.IcosahedronGeometry(r, 1);
    puff.scale(1.15, 0.55, 1);
    puff.translate(along, r * 0.55 * 0.35 + random() * r * 0.15, (random() - 0.5) * r * 0.8);
    puffs.push(puff);
  }
  const geometry = mergeGeometries(puffs);
  puffs.forEach((p) => p.dispose());
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(1), 3));
  return geometry;
}

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const wrap = (value, half) => ((((value + half) % (half * 2)) + half * 2) % (half * 2)) - half;
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
