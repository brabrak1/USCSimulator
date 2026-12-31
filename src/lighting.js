// Sun, shadows, fill light, fog, and the gradient sky (SPEC Phase 5), and
// how all of them change through the day (SPEC Phase 12): setDaylight()
// takes the look worked out in daylight.js and applies it. Nothing here
// knows what time it is.
import * as THREE from 'three';
import { CSM } from 'three/addons/csm/CSM.js';
import { SKY, SUN, LOOK } from './config.js';
import { createClouds } from './clouds.js';
import { applyLook, isLook } from './lighting-looks.js';
import { createLightEffects } from './light-effects.js';

export function createLighting(scene, camera, renderer) {
  // Colors and brightness handled the way a camera would (filmic look)
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = SUN.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // soft-edged shadows

  // Hemisphere fill: sky color from above, warm ground bounce from below
  const fill = new THREE.HemisphereLight(SKY.fill, SKY.groundBounce, SUN.fillIntensity);
  scene.add(fill);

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

  // What shaders share about the sun: its haze, and how brightly windows are lit
  const shared = {
    uSunWay: { value: new THREE.Vector3(0, 1, 0) }, uHaze: { value: 0 }, uHazeColor: { value: new THREE.Vector3(1, 1, 1) },
    uHazeReach: { value: LOOK.hazeReach }, uWindowsLit: { value: 0 },
  };
  // Every material in the light gets them here, at the moment the shadow system adds its own values (it notes each
  // finished shader in this list). Materials change how they are drawn in several ways of their own; this suits them all.
  const note = csm.shaders.set;
  csm.shaders.set = function (material, shader) {
    if (shader) addHaze(shader, shared);
    return note.call(this, material, shader);
  };

  // The sky: a huge ball around the camera, painted from the inside. The horizon's color low and the zenith's high,
  // a glow on the sun's side when it is low, and the sun itself, which crosses the sky with the campus clock.
  const horizonColor = new THREE.Color(SKY.horizon);
  const zenithColor = new THREE.Color(SKY.zenith);
  const skyUniforms = {
    horizon: { value: horizonColor }, zenith: { value: zenithColor }, sunWay: shared.uSunWay, curve: { value: 0.8 },
    glow: { value: 0 }, halo: { value: 0 }, glowColor: { value: new THREE.Color() }, disc: { value: 0 }, discColor: { value: new THREE.Color() },
    discEdge: { value: new THREE.Vector2(Math.cos(THREE.MathUtils.degToRad(LOOK.sunRadius)), Math.cos(THREE.MathUtils.degToRad(LOOK.sunRadius * 0.93))) },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(5000, 32, 48),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `
        varying vec3 vWay;
        uniform vec3 horizon, zenith, sunWay, glowColor, discColor; uniform vec2 discEdge; uniform float curve, glow, halo, disc;
        void main() {
          vec3 way = normalize( vWay );
          float up = clamp( way.y, 0.0, 1.0 ), toSun = max( dot( way, sunWay ), 0.0 );
          vec3 c = mix( horizon, zenith, pow( up, curve ) );
          float side = 0.5 + 0.5 * dot( way.xz, sunWay.xz ) / max( length( way.xz ) * length( sunWay.xz ), 0.0001 );
          c = mix( c, glowColor, clamp( glow * side * side * pow( 1.0 - up, 5.0 ), 0.0, 1.0 ) );
          c += glowColor * halo * ( pow( toSun, 10.0 ) * 0.35 + pow( toSun, 90.0 ) * 0.8 );
          c = mix( c, discColor, disc * smoothstep( discEdge.x, discEdge.y, toSun ) * smoothstep( - 0.004, 0.002, way.y ) ); // it sinks behind the horizon
          gl_FragColor = vec4( c, 1.0 );
          #include <colorspace_fragment>
        }`,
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

  // Night sky: stars over the upper half of the dome, and the moon. Both fade in after sunset.
  const starSpots = [];
  for (let i = 0, seed = 7; i < 650; i++) {
    const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const turn = next() * Math.PI * 2, height = 0.06 + next() * 0.94, flat = Math.sqrt(1 - height * height);
    starSpots.push(Math.cos(turn) * flat * 4800, height * 4800, Math.sin(turn) * flat * 4800);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starSpots, 3));
  // Stars and the moon sit just inside the sky dome. They are drawn with the depth test on, so
  // anything solid in front of them (a building, a tree, the character) hides them; the sky itself
  // writes no depth, so it never hides them.
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: '#DCE6FF', size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, depthTest: true, depthWrite: false, fog: false, toneMapped: false }));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(110, 28), new THREE.MeshBasicMaterial({ color: '#EEF2FF', transparent: true, opacity: 0, depthTest: true, depthWrite: false, fog: false, toneMapped: false }));
  for (const object of [stars, moon]) { object.renderOrder = -999; object.frustumCulled = false; object.visible = false; scene.add(object); }
  const moonWay = new THREE.Vector3();
  const clouds = createClouds(scene, camera); // drawn after the stars, so they hide the ones behind them

  const effects = createLightEffects(renderer, camera); // the finishing pass of the richer looks
  let look = LOOK.standard;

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

  // Materials that are being thrown away: forgotten here too
  function dropShadows(object) {
    object.traverse((child) => { if (child.isMesh && prepared.delete(child.material)) csm.shaders.delete(child.material); });
  }

  // Things that carry their own color whatever the light (lettering on
  // buildings, fountain spray) are dimmed with the day, or they would glow at night
  const unlit = new Map(); // material -> its daytime color
  function addUnlit(object) {
    object.traverse((child) => {
      const material = child.material;
      if (!material?.isMeshBasicMaterial || material.colorWrite === false || unlit.has(material)) return;
      unlit.set(material, material.color.clone());
    });
  }

  // Applies the light of one moment (from daylightAt in daylight.js), in the look chosen
  const direction = (azimuth, elevation, out) => {
    const a = THREE.MathUtils.degToRad(azimuth), e = THREE.MathUtils.degToRad(elevation);
    return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
  };
  const srgb = (color, [r, g, b]) => color.setRGB(r, g, b, THREE.SRGBColorSpace);
  let indoors = false, now = null, outdoorLight = 1; // inside a building (src/interiors/); the last daylight given
  function setDaylight(daylight) {
    const light = applyLook(look, daylight), extra = light.scene;
    direction(light.light.azimuth, light.light.elevation, towardSun);
    csm.lightDirection.copy(towardSun).negate();
    for (const sun of csm.lights) { srgb(sun.color, light.light.color); sun.intensity = light.light.strength; }
    srgb(fill.color, light.fill.sky); srgb(fill.groundColor, light.fill.ground); fill.intensity = light.fill.strength;
    renderer.toneMappingExposure = light.exposure;
    srgb(horizonColor, light.sky.horizon); srgb(zenithColor, light.sky.zenith);
    direction(extra.sun.azimuth, extra.sun.elevation, shared.uSunWay.value);
    skyUniforms.curve.value = extra.skyCurve; skyUniforms.glow.value = extra.glow; skyUniforms.halo.value = extra.halo; srgb(skyUniforms.glowColor.value, extra.glowColor);
    skyUniforms.disc.value = extra.disc.shown; srgb(skyUniforms.discColor.value, extra.disc.color);
    shared.uHaze.value = extra.haze; shared.uHazeColor.value.fromArray(extra.hazeColor); shared.uWindowsLit.value = extra.windows;
    effects.set(extra.effects, shared.uSunWay.value);
    scene.fog.color.copy(horizonColor);
    stars.material.opacity = light.stars * 0.9; stars.visible = light.stars > 0.01;
    moon.material.opacity = light.moonShown; moon.visible = light.moonShown > 0.01;
    direction(light.moon.azimuth, Math.max(12, light.moon.elevation), moonWay);
    for (const [material, day] of unlit) material.color.copy(day).multiplyScalar(light.unlit);
    outdoorLight = light.unlit;
    now = daylight;
    if (indoors) { // steady lamp light from above; only people are lit by it (interiors carry their own light)
      for (const sun of csm.lights) { sun.color.set('#FFF6E8'); sun.intensity = 1.1; }
      fill.color.set('#FFFFFF'); fill.groundColor.set('#CFC6B8'); fill.intensity = 2.4;
      renderer.toneMappingExposure = 1;
    }
    clouds.setDaylight(daylight); // clouds have their own shading, made for the plain daylight
  }

  // shadowReach: how far from the camera shadows are drawn, in meters
  let reach = 0;
  let near = 0;
  function update(shadowReach) {
    sky.position.copy(camera.position);
    stars.position.copy(camera.position);
    if (moon.visible) { moon.position.copy(camera.position).addScaledVector(moonWay, 4700); moon.lookAt(camera.position); }
    clouds.update();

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

  return {
    addShadows, dropShadows, addUnlit, setDaylight, update, onResize: () => csm.updateFrustums(),
    finish: effects.render, // call right after drawing the scene
    setIndoors(yes) { indoors = yes; if (now) setDaylight(now); },
    get outdoorLight() { return outdoorLight; }, // 1 by day, less after dark
    get look() { return look; },
    setLook(id) { if (isLook(id)) look = id; }, // takes effect with the next setDaylight
  };
}

// Haze: air lit by the sun between the camera and far things, most of all toward the sun
function addHaze(shader, shared) {
  Object.assign(shader.uniforms, shared);
  if (!shader.fragmentShader.includes('#include <fog_fragment>')) return;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec3 uSunWay, uHazeColor; uniform float uHaze, uHazeReach, uWindowsLit;')
    .replace('#include <fog_fragment>', `#include <fog_fragment>
#ifdef USE_FOG
  if ( uHaze > 0.0 ) {
    float hazeSun = max( dot( normalize( - vViewPosition ), normalize( ( viewMatrix * vec4( uSunWay, 0.0 ) ).xyz ) ), 0.0 );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, uHazeColor, uHaze * ( 1.0 - exp( - vFogDepth / uHazeReach ) ) * ( 0.22 + 0.78 * hazeSun * hazeSun * hazeSun ) );
  }
#endif`);
}
