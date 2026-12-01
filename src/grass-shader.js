// How grass clumps are placed, thinned with distance, tinted, and swayed on
// the graphics card. Two materials use this: one for the detailed clump
// (near) and one for the simple clump (middle distance). Both read the same
// clump list, and for every clump exactly one of the two draws it, so the
// swap from detailed to simple never doubles the grass.
import * as THREE from 'three';
import { GRASS, COLORS } from './config.js';
import { patchShader, NOISE_GLSL } from './shader-patch.js';

// The share of a lawn's clumps kept at a distance (1 = all). The same curve
// runs here (to decide how many clumps of a patch to send) and in the shader.
export function keepAt(distance, level) {
  if (distance <= level.full) return 1;
  if (distance < level.detail) {
    const t = (distance - level.full) / (level.detail - level.full), s = t * t * (3 - 2 * t);
    return 1 + (level.keepMid - 1) * s;
  }
  const t = Math.min(1, (distance - level.detail) / (level.far - level.detail));
  return level.keepMid + (level.keepFar - level.keepMid) * Math.pow(t, 0.6);
}

// uniforms: { uGrassTime, uGrassCenter (where detail is centered), uGrassDetail (distance where clumps turn simple) }
export function patchGrassMaterial(material, { simple, level, uniforms }) {
  const f = (value) => Number(value).toFixed(4);
  const lawn = new THREE.Color(COLORS.grass);
  const patches = 'mix( vec3( 0.90, 0.92, 0.86 ), vec3( 1.08, 1.07, 1.02 ), broad )'; // the lawn's own slow light and dark patches (ground.js)
  patchShader(material, simple ? 'grass-simple-3' : 'grass-detailed-3', (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aClump; attribute vec2 aTrait; attribute float aUp;
        uniform float uGrassTime; uniform vec3 uGrassCenter; uniform float uGrassDetail;
        ${NOISE_GLSL}
        float grassAway() { return length( vec3( aClump.x - uGrassCenter.x, uGrassCenter.y, aClump.y - uGrassCenter.z ) ); }
        float grassKeep( float away ) {
          if ( away <= ${f(level.full)} ) return 1.0;
          if ( away < ${f(level.detail)} ) return mix( 1.0, ${f(level.keepMid)}, smoothstep( ${f(level.full)}, ${f(level.detail)}, away ) );
          return mix( ${f(level.keepMid)}, ${f(level.keepFar)}, pow( clamp( ( away - ${f(level.detail)} ) / ${f(level.far - level.detail)}, 0.0, 1.0 ), 0.6 ) );
        }`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        {
          float seed = aTrait.y, awayC = grassAway();
          float broad = smoothNoise( aClump.xy / 30.0 ) * 0.6 + smoothNoise( aClump.xy / 8.0 + 17.0 ) * 0.4;
          vColor.rgb *= ${patches};
          // A little difference from clump to clump
          vColor.rgb *= vec3( 0.95 + 0.10 * seed, 0.96 + 0.07 * fract( seed * 5.3 ), 0.93 + 0.12 * fract( seed * 9.7 ) );
          // With distance, blades take on the lawn's own color so the two meet without a line
          vColor.rgb = mix( vColor.rgb, vec3( ${f(lawn.r)}, ${f(lawn.g)}, ${f(lawn.b)} ) * ${patches}, 0.85 * smoothstep( ${f(level.full)}, ${f(level.far * 0.8)}, awayC ) );
        }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        { float c = cos( aClump.w ), s = sin( aClump.w ); objectNormal = vec3( objectNormal.x * c - objectNormal.z * s, objectNormal.y, objectNormal.x * s + objectNormal.z * c ); }`)
      .replace('#include <begin_vertex>', `
        float turnC = cos( aClump.w ), turnS = sin( aClump.w );
        float seedV = aTrait.y, away = grassAway(), keep = grassKeep( away );
        // A clump leaves as its rank passes what this distance keeps; it shrinks away over a broad band, never all at once with its neighbours
        float grow = smoothstep( 0.0, 0.02 + 0.16 * keep, keep - aTrait.x * 0.999 );
        grow *= 1.0 - smoothstep( ${f(level.far * 0.84)}, ${f(level.far)}, away );
        // Each clump turns from detailed to simple at its own distance, spread over a band
        float turnsSimple = step( uGrassDetail + ( fract( seedV * 7.13 ) - 0.5 ) * ${f(GRASS.blend)}, away );
        grow *= ${simple ? 'turnsSimple' : '1.0 - turnsSimple'};
        // The clumps that remain spread wider and stand a little taller, so the lawn stays covered
        float wider = ( 1.0 + ${f(GRASS.farWiden)} * ( 1.0 - keep ) ) * ( 0.85 + 0.35 * fract( seedV * 3.7 ) );
        vec3 local = vec3( position.x * wider, position.y * aClump.z * ( 1.0 + 0.25 * ( 1.0 - keep ) ), position.z * wider ) * grow;
        vec3 transformed = vec3( local.x * turnC - local.z * turnS, local.y, local.x * turnS + local.z * turnC );
        // Wind: slow waves crossing the lawn together, each clump a little out of step
        float wave = sin( uGrassTime * 1.3 + aClump.x * 0.22 + aClump.y * 0.13 ) + 0.5 * sin( uGrassTime * 2.1 + aClump.x * 0.07 - aClump.y * 0.31 + seedV * 2.0 );
        float gust = 0.6 + 0.4 * smoothNoise( aClump.xy / 14.0 + uGrassTime * 0.12 );
        transformed.xz += aUp * aUp * aClump.z * ${f(GRASS.wind)} * wave * gust * vec2( 0.86, 0.5 );
        transformed.xz += aClump.xy;`);
    // Both faces of a blade are lit the same way (a blade's back must not go dark)
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'));
  });
}
