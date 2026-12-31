// Distant students (100 to 180 m from the player while walking, farther in
// map view): every one of them in a single drawn object. Each is a plain,
// low figure of thirteen boxes in the student's own skin, hair, top, trouser
// and shoe colors, at their height and facing. Legs and arms swing on the
// graphics card from one number per student (where they are in their stride)
// and fold when they sit, so nothing is posed here. At 100 m a student is
// about a dozen pixels tall: the colors and the swing carry the likeness.
//
// A figure fades in or out (a scattered dither, like the grass blades thin
// out) where it starts or stops being drawn, so nobody pops in at the edge.
// No shadows: beyond 45 m students cast none.
import * as THREE from 'three';
import { patchShader } from '../shader-patch.js';

// Joints of the plain figure (meters, for a 1.75 m student; scaled per student)
const HIP = 0.935, KNEE = 0.505, SHOULDER = 1.39;
// Which part a box is colored as, and which joint turns it
const PART = { skin: 0, hair: 1, top: 2, pants: 3, shoes: 4 };
const LIMB = { body: 0, thighL: 1, thighR: 2, shinL: 3, shinR: 4, armL: 5, armR: 6, foreL: 7, foreR: 8 };

function figureGeometry() {
  const boxes = [];
  const add = (w, h, d, x, y, z, part, limb) => boxes.push({ w, h, d, x, y, z, part, limb });
  for (const [s, side] of [[1, 'L'], [-1, 'R']]) {
    const x = s * 0.095;
    add(0.11, 0.08, 0.25, x, 0.045, 0.035, PART.shoes, LIMB[`shin${side}`]);
    add(0.115, 0.43, 0.125, x, 0.3, 0, PART.pants, LIMB[`shin${side}`]);
    add(0.145, 0.44, 0.155, x, 0.72, 0, PART.pants, LIMB[`thigh${side}`]);
    add(0.095, 0.31, 0.105, s * 0.225, 1.235, 0, PART.top, LIMB[`arm${side}`]);
    add(0.08, 0.3, 0.09, s * 0.225, 0.93, 0, PART.skin, LIMB[`fore${side}`]);
  }
  add(0.31, 0.15, 0.19, 0, 0.93, 0, PART.pants, LIMB.body); // hips
  add(0.37, 0.5, 0.22, 0, 1.17, 0, PART.top, LIMB.body); // chest
  add(0.1, 0.08, 0.1, 0, 1.45, 0, PART.skin, LIMB.body); // neck
  add(0.22, 0.24, 0.23, 0, 1.6, 0.005, PART.skin, LIMB.body); // head
  add(0.25, 0.1, 0.26, 0, 1.745, -0.008, PART.hair, LIMB.body); // hair
  add(0.25, 0.17, 0.09, 0, 1.63, -0.09, PART.hair, LIMB.body); // back of the hair
  const position = [], normal = [], part = [], limb = [];
  for (const b of boxes) {
    const g = new THREE.BoxGeometry(b.w, b.h, b.d).toNonIndexed();
    g.translate(b.x, b.y, b.z);
    position.push(...g.attributes.position.array); normal.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) { part.push(b.part); limb.push(b.limb); }
    g.dispose();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(position.length).fill(1), 3)); // replaced per student in the shader
  geometry.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  geometry.setAttribute('aLimb', new THREE.Float32BufferAttribute(limb, 1));
  return geometry;
}

const COLORS = ['aSkin', 'aHair', 'aTop', 'aPants', 'aShoes'];

// capacity: the most students ever drawn this way. prepare(material, mesh): lighting.addShadows, so the
// figures receive shadows like everything else (the patch here is added after it, as shader-patch.js asks)
export function createCrowd({ scene, capacity, prepare = null }) {
  const geometry = figureGeometry();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, capacity));
  mesh.name = 'distant students';
  mesh.count = 0;
  mesh.frustumCulled = false; // they are spread over the campus; one box round them all would always be in view
  mesh.castShadow = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const pose = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('aPose', pose);
  const colors = COLORS.map((name) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, a); return a; });
  scene?.add(mesh);
  prepare?.(mesh);
  patchShader(material, 'distant-students-1', (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aPart; attribute float aLimb; attribute vec4 aPose;
        attribute vec3 aSkin; attribute vec3 aHair; attribute vec3 aTop; attribute vec3 aPants; attribute vec3 aShoes;
        varying float vFade;
        mat3 turnX( float a ) { float c = cos( a ), s = sin( a ); return mat3( 1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c ); }
        // The turn of each joint for this student: aPose = ( stride phase, how much they are walking, seat height or -1, fade )
        void limbTurns( out mat3 thigh, out mat3 knee, out mat3 arm, out mat3 fore ) {
          float left = ( aLimb == 1.0 || aLimb == 3.0 || aLimb == 5.0 || aLimb == 7.0 ) ? 0.0 : 3.14159265;
          float ph = aPose.x + left, amount = aPose.y, sat = step( 0.0, aPose.z );
          float swing = sin( ph );
          thigh = turnX( mix( -0.52 * amount * swing, -1.45, sat ) );
          knee = turnX( mix( amount * 0.95 * pow( max( 0.0, cos( ph + 0.55 ) ), 1.4 ), 1.45, sat ) );
          arm = turnX( mix( 0.5 * amount * swing, -0.35, sat ) );
          fore = turnX( mix( -0.25 * amount, -0.9, sat ) );
        }
        vec3 limbMove( vec3 p, mat3 thigh, mat3 knee, mat3 arm, mat3 fore ) {
          vec3 hip = vec3( 0.0, ${HIP.toFixed(3)}, 0.0 ), kneeAt = vec3( 0.0, ${KNEE.toFixed(3)}, 0.0 ), shoulder = vec3( 0.0, ${SHOULDER.toFixed(3)}, 0.0 ), elbow = vec3( 0.0, ${(SHOULDER - 0.31).toFixed(3)}, 0.0 );
          if ( aLimb == 3.0 || aLimb == 4.0 ) { p = kneeAt + knee * ( p - kneeAt ); p = hip + thigh * ( p - hip ); }
          else if ( aLimb == 1.0 || aLimb == 2.0 ) p = hip + thigh * ( p - hip );
          else if ( aLimb == 7.0 || aLimb == 8.0 ) { p = elbow + fore * ( p - elbow ); p = shoulder + arm * ( p - shoulder ); }
          else if ( aLimb == 5.0 || aLimb == 6.0 ) p = shoulder + arm * ( p - shoulder );
          // Seated: the whole figure lowered so the hips rest on the seat
          p.y -= step( 0.0, aPose.z ) * ( ${HIP.toFixed(3)} - ( aPose.z + 0.075 ) );
          return p;
        }
        mat3 limbNormalTurn( mat3 thigh, mat3 knee, mat3 arm, mat3 fore ) {
          if ( aLimb == 3.0 || aLimb == 4.0 ) return thigh * knee;
          if ( aLimb == 1.0 || aLimb == 2.0 ) return thigh;
          if ( aLimb == 7.0 || aLimb == 8.0 ) return arm * fore;
          if ( aLimb == 5.0 || aLimb == 6.0 ) return arm;
          return mat3( 1.0 );
        }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        mat3 tThigh, tKnee, tArm, tFore;
        limbTurns( tThigh, tKnee, tArm, tFore );
        objectNormal = limbNormalTurn( tThigh, tKnee, tArm, tFore ) * objectNormal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed = limbMove( transformed, tThigh, tKnee, tArm, tFore );
        vFade = aPose.w;`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        vColor.rgb = aPart < 0.5 ? aSkin : aPart < 1.5 ? aHair : aPart < 2.5 ? aTop : aPart < 3.5 ? aPants : aShoes;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vFade;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if ( vFade < 0.999 ) { float d = fract( sin( dot( floor( gl_FragCoord.xy ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); if ( d >= vFade ) discard; }`);
  });

  const matrix = new THREE.Matrix4(), place = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let n = 0;
  return {
    mesh,
    // Starts a frame's list of distant students
    begin() { n = 0; },
    // One student this frame. tint: Float32Array(15) in the order skin, hair, top, trousers, shoes (linear);
    // phase: stride phase in radians; amount: 0 standing .. 1 walking; seat: seat height (m) or -1; fade 0..1
    add(x, y, z, heading, scale, tint, phase, amount, seat, fade) {
      if (n >= capacity) return false;
      place.set(x, y, z); turn.setFromAxisAngle(up, heading); size.setScalar(scale);
      matrix.compose(place, turn, size);
      mesh.setMatrixAt(n, matrix);
      pose.array[n * 4] = phase; pose.array[n * 4 + 1] = amount; pose.array[n * 4 + 2] = seat; pose.array[n * 4 + 3] = fade;
      for (let k = 0; k < 5; k++) { const a = colors[k].array; a[n * 3] = tint[k * 3]; a[n * 3 + 1] = tint[k * 3 + 1]; a[n * 3 + 2] = tint[k * 3 + 2]; }
      n++;
      return true;
    },
    // Ends the frame: only the students added are drawn
    end() {
      mesh.count = n;
      if (n) { mesh.instanceMatrix.needsUpdate = true; pose.needsUpdate = true; for (const a of colors) a.needsUpdate = true; }
    },
    get count() { return n; },
    dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose(); },
  };
}

// The five colors of the plain figure, from a resolved look (character/appearance.js)
export function crowdColors(look) {
  const out = new Float32Array(15), c = new THREE.Color();
  const hat = look.headwear ? (look.headwearColor ?? '#3A3C42') : look.accessory === 'cap' ? look.accessoryColor : null;
  [look.skin, hat ?? look.hair, look.top, look.pants, look.shoes].forEach((hex, k) => { c.set(hex ?? '#888888'); out[k * 3] = c.r; out[k * 3 + 1] = c.g; out[k * 3 + 2] = c.b; });
  return out;
}

export const CROWD_JOINTS = { HIP, KNEE, SHOULDER };
