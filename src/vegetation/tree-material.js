// The one material shared by every tree. Each tree brings its own leaf color.
import * as THREE from 'three';

export function createTreeMaterial() {
  return new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true, // faceted, low-poly look
    roughness: 1,
    side: THREE.DoubleSide, // palm fronds and conifer skirts are seen from both sides
  });
}

// Makes a tree's own color tint only its leaves, not its trunk. Must be
// called AFTER the lighting has prepared the material for shadows, because
// both need to adjust how the material is drawn.
export function tintLeavesOnly(material) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = function (shader, renderer) {
    before?.call(this, shader, renderer);
    const target = 'vColor.rgb *= instanceColor.rgb;';
    if (!shader.vertexShader.includes('#include <color_vertex>')) {
      console.warn('Tree colors: could not find the color step; trunks will be tinted too.');
      return;
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float leaf;')
      .replace('#include <color_vertex>', THREE.ShaderChunk.color_vertex.replace(target, 'vColor.rgb *= mix( vec3( 1.0 ), instanceColor.rgb, leaf );'));
    if (!THREE.ShaderChunk.color_vertex.includes(target)) {
      console.warn('Tree colors: the color step has changed in this version of three.js; trunks will be tinted too.');
    }
  };
  material.customProgramCacheKey = () => 'tree-leaves-only';
  material.needsUpdate = true;
}
