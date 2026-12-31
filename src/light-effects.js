// The finishing pass of the richer lighting looks (lighting-looks.js): rays
// from the sun, a soft bloom round bright things, darker edges, and a little
// contrast. It works on the finished picture, so nothing in the scene knows
// about it, and with a look that has no effects it draws nothing at all.
//
// Rays and bloom are blurry, so they are worked out at a quarter of the
// screen's width and height; only the last step touches every pixel.
import * as THREE from 'three';

const VERTEX = 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const BRIGHT = `
  float light( vec3 c ) { return dot( c, vec3( 0.3, 0.59, 0.11 ) ); }
  vec3 bright( vec2 at ) { vec3 c = texture2D( picture, at ).rgb; return c * smoothstep( 0.72, 1.0, light( c ) ); }`;

export function createLightEffects(renderer, camera) {
  const size = new THREE.Vector2(), toSun = new THREE.Vector3(0, 1, 0), forward = new THREE.Vector3(), spot = new THREE.Vector3();
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  let picture = null, glow = null, settings = null;
  const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: VERTEX, fragmentShader });

  const gather = pass({ picture: { value: null }, sun: { value: new THREE.Vector3() }, reach: { value: new THREE.Vector2() }, rays: { value: 0 }, raysColor: { value: new THREE.Vector3() }, bloom: { value: 0 } }, `
    varying vec2 vAt; uniform sampler2D picture; uniform vec3 sun, raysColor; uniform vec2 reach; uniform float rays, bloom; ${BRIGHT}
    void main() {
      vec3 sum = vec3( 0.0 );
      for ( int i = 1; i <= 24; i ++ ) { float f = float( i ), a = f * 2.39996, r = sqrt( f / 24.0 ); sum += bright( vAt + vec2( cos( a ), sin( a ) ) * r * reach ) * ( 1.0 - 0.6 * r * r ); }
      vec3 glow = sum / 24.0 * bloom;
      if ( sun.z * rays > 0.001 ) {
        vec2 stride = ( sun.xy - vAt ) / 32.0 * 0.9, at = vAt + stride * fract( sin( dot( vAt, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
        vec3 beam = vec3( 0.0 ); float weight = 1.0;
        for ( int i = 0; i < 32; i ++ ) { at += stride; if ( at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0 ) beam += bright( at ) * weight; weight *= 0.94; }
        glow += beam / 14.0 * raysColor * rays * sun.z * ( 1.0 - smoothstep( 0.1, 1.1, distance( vAt, sun.xy ) ) );
      }
      gl_FragColor = vec4( glow, 1.0 );
    }`);
  const finish = pass({ picture: { value: null }, glow: { value: null }, vignette: { value: 0 }, contrast: { value: 0 }, shadowTint: { value: new THREE.Vector3() }, lightTint: { value: new THREE.Vector3() } }, `
    varying vec2 vAt; uniform sampler2D picture, glow; uniform vec3 shadowTint, lightTint; uniform float vignette, contrast;
    void main() {
      vec3 c = texture2D( picture, vAt ).rgb;
      c += ( 1.0 - c ) * texture2D( glow, vAt ).rgb;
      float l = dot( c, vec3( 0.3, 0.59, 0.11 ) );
      c = clamp( c + shadowTint * ( 1.0 - smoothstep( 0.0, 0.55, l ) ) + lightTint * smoothstep( 0.4, 1.0, l ), 0.0, 1.0 );
      c = mix( c, c * c * ( 3.0 - 2.0 * c ), contrast );
      vec2 off = vAt - 0.5; c *= 1.0 - vignette * smoothstep( 0.25, 0.85, length( off * vec2( 1.1, 1.0 ) ) );
      gl_FragColor = vec4( c, 1.0 );
    }`);

  function release() { picture?.dispose(); glow?.dispose(); picture = glow = null; }
  function fit() {
    renderer.getDrawingBufferSize(size);
    if (picture && picture.image.width === size.x && picture.image.height === size.y) return;
    release();
    picture = new THREE.FramebufferTexture(size.x, size.y);
    picture.minFilter = picture.magFilter = THREE.LinearFilter;
    glow = new THREE.WebGLRenderTarget(Math.max(1, size.x >> 2), Math.max(1, size.y >> 2), { depthBuffer: false });
    gather.uniforms.reach.value.set(0.05 * size.y / size.x, 0.05); // bloom reaches a twentieth of the picture's height
  }

  return {
    // effects: from applyLook, or null for none. direction: toward the sun
    set(effects, direction) {
      settings = effects;
      toSun.copy(direction);
      if (!settings) return release();
      gather.uniforms.rays.value = settings.rays; gather.uniforms.bloom.value = settings.bloom; gather.uniforms.raysColor.value.fromArray(settings.raysColor);
      finish.uniforms.vignette.value = settings.vignette; finish.uniforms.contrast.value = settings.contrast;
      finish.uniforms.shadowTint.value.fromArray(settings.shadowTint); finish.uniforms.lightTint.value.fromArray(settings.lightTint);
    },
    // Call right after the scene has been drawn to the screen
    render() {
      if (!settings) return;
      fit();
      renderer.copyFramebufferToTexture(picture);
      camera.getWorldDirection(forward);
      spot.copy(toSun).multiplyScalar(1000).add(camera.position).project(camera);
      gather.uniforms.sun.value.set(spot.x * 0.5 + 0.5, spot.y * 0.5 + 0.5, THREE.MathUtils.smoothstep(forward.dot(toSun), 0.2, 0.75));
      gather.uniforms.picture.value = finish.uniforms.picture.value = picture;
      finish.uniforms.glow.value = glow.texture;
      const counting = renderer.info.autoReset; // ?stats goes on counting the scene, not just this
      renderer.info.autoReset = false;
      quad.material = gather; renderer.setRenderTarget(glow); renderer.render(scene, flat);
      quad.material = finish; renderer.setRenderTarget(null); renderer.render(scene, flat);
      renderer.info.autoReset = counting;
    },
  };
}
