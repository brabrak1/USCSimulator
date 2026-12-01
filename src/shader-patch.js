// Adds a small change to how a built-in material is drawn, without
// disturbing changes others have made to it (the shadow system patches
// materials too). Call it AFTER lighting.addShadows has prepared the material.
export function patchShader(material, key, change) {
  const before = material.onBeforeCompile;
  const beforeKey = material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile = function (shader, renderer) {
    before?.call(this, shader, renderer);
    change(shader);
  };
  material.customProgramCacheKey = () => `${beforeKey ? beforeKey() : ''}|${key}`;
  material.needsUpdate = true;
}

// Smooth blotchy noise for shaders: value between 0 and 1, changing gradually
export const NOISE_GLSL = `
float hash21( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float smoothNoise( vec2 p ) {
  vec2 i = floor( p ), f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( hash21( i ), hash21( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hash21( i + vec2( 0.0, 1.0 ) ), hash21( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}`;
