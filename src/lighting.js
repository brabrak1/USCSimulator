// Sun, shadows, fill light, fog, and the gradient sky (SPEC Phase 5).
import * as THREE from 'three';
import { CSM } from 'three/addons/csm/CSM.js';
import { SKY, SUN } from './config.js';

export function createLighting(scene, camera, renderer) {
  // Colors and brightness handled the way a camera would (filmic look)
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = SUN.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // soft-edged shadows

  // Hemisphere fill: sky color from above, warm ground bounce from below
  scene.add(new THREE.HemisphereLight(SKY.fill, SKY.groundBounce, SUN.fillIntensity));

  // Where the sun is in the sky. azimuth: compass direction (0 = north,
  // 90 = east, 180 = south, 270 = west). elevation: degrees above the horizon.
  const azimuth = THREE.MathUtils.degToRad(SUN.azimuth);
  const elevation = THREE.MathUtils.degToRad(SUN.elevation);
  const towardSun = new THREE.Vector3(
    Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    -Math.cos(azimuth) * Math.cos(elevation)
  );

  // The sun, with cascaded shadow maps: several shadow maps at increasing
  // sizes, so shadows are sharp near the camera and still reach far away.
  const csm = new CSM({
    camera,
    parent: scene,
    cascades: 4,
    mode: 'practical',
    maxFar: 500,
    shadowMapSize: 2048,
    shadowBias: -0.00005,
    lightDirection: towardSun.clone().negate(),
    lightIntensity: SUN.intensity,
    lightNear: 1,
    lightFar: 4000,
    lightMargin: 400,
  });
  csm.fade = true; // blend between cascades instead of a hard line
  for (const light of csm.lights) {
    light.color.set(SUN.color);
    light.shadow.normalBias = 0.02;
  }

  // Light fog toward the edges, the same color as the sky at the horizon
  scene.fog = new THREE.Fog(SKY.horizon, 300, 3000);

  // Gradient sky: a huge ball around the camera, painted from the inside.
  // Each point is colored by its height: horizon color low, zenith color high.
  const skyGeometry = new THREE.SphereGeometry(5000, 32, 48);
  const skyPositions = skyGeometry.attributes.position;
  const skyColors = new Float32Array(skyPositions.count * 3);
  const horizonColor = new THREE.Color(SKY.horizon);
  const zenithColor = new THREE.Color(SKY.zenith);
  const mixed = new THREE.Color();
  for (let i = 0; i < skyPositions.count; i++) {
    const height = THREE.MathUtils.clamp(skyPositions.getY(i) / 5000, 0, 1);
    mixed.copy(horizonColor).lerp(zenithColor, Math.pow(height, 0.8));
    mixed.toArray(skyColors, i * 3);
  }
  skyGeometry.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const sky = new THREE.Mesh(
    skyGeometry,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false, // fog isn't tone mapped either, so the two meet seamlessly
      side: THREE.BackSide,
      depthTest: false,
      depthWrite: false,
      fog: false,
    })
  );
  sky.name = 'sky';
  sky.renderOrder = -1000; // drawn first, behind everything
  sky.frustumCulled = false;
  scene.add(sky);
  scene.background = null;

  const prepared = new Set();

  // Makes everything inside `object` take part in sun shadows.
  function addShadows(object, { cast = true, receive = true } = {}) {
    object.traverse((child) => {
      if (!child.isMesh || !child.material.isMeshStandardMaterial) return;
      child.castShadow = cast;
      child.receiveShadow = receive;
      if (!prepared.has(child.material)) {
        csm.setupMaterial(child.material);
        prepared.add(child.material);
      }
    });
  }

  // shadowReach: how far from the camera shadows are drawn, in meters
  let reach = 0;
  let near = 0;
  function update(shadowReach) {
    sky.position.copy(camera.position);

    // Higher up, push the fog further away so the map stays clear
    const height = camera.position.y;
    scene.fog.near = 300 + height * 2;
    scene.fog.far = Math.min(7500, 2500 + height * 5);

    if (Math.abs(shadowReach - reach) > reach * 0.05 || camera.near !== near) {
      reach = shadowReach;
      near = camera.near;
      csm.maxFar = shadowReach;
      csm.updateFrustums();
    }
    csm.update();
  }

  return { addShadows, update, onResize: () => csm.updateFrustums() };
}
