// Traveler himself, made from the statue on Hahn Plaza: the statue's own surface is given bones
// (which part of it belongs to which is worked out from where it is), so he starts exactly as the
// statue stands and gait.js moves him from there. Over that: a mane, a saddle and reins. Turning
// from statue to horse is one number, `wake`: the coat breaks through in patches with gold edges.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STATUE_SPOTS } from '../../landmarks/statue-spots.js';
import { LEGS, SIZE, poseAt, strideAt } from './gait.js';
import { at, tube } from '../band-figures.js';

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const PIVOT = { neck: [0.66, 1.85], head: [1.2, 2.52], tail: [-1.2, 1.97], tip: [-1.6, 1.75] }; // [z, y]
const HANDS = [0.4, 2.46], BIT = [0.12, 2.17, 1.6], BEND = [0.335, 2.2, 0.93]; // BEND: where the reins pass the side of his neck
export const SADDLE = new THREE.Vector3(0, 2.13, 0.0); // where the rider sits, beside the body's bone

// ---------- the skin ----------
// The bones, in order: body, neck, head, tail, tip, then three for each of gait.js LEGS
const LEG_AT = 5, across = ([z, y], leg, j) => { // how far past joint j of a leg a point is, along the leg
  const [a, b, c] = [leg.joints[j - 1], leg.joints[j], leg.joints[j + 1]], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
  const n = Math.hypot(...u), m = Math.hypot(...v), d = [u[0] / n + v[0] / m, u[1] / n + v[1] / m], k = Math.hypot(...d);
  return ((z - b[0]) * d[0] + (y - b[1]) * d[1]) / k;
};
const fromLine = ([z, y], [az, ay], [bz, by]) => { const k = Math.max(0, Math.min(1, ((z - az) * (bz - az) + (y - ay) * (by - ay)) / ((bz - az) ** 2 + (by - ay) ** 2))); return Math.hypot(z - az - (bz - az) * k, y - ay - (by - ay) * k); };
// Which bones hold the point (x, y, z) of the statue, and how much -> [[bone, weight]], adding up to 1
export function holdOf(x, y, z) {
  if (z < -1.42 || (y > 1.85 && z < -1.2)) { const root = smooth(-1.18, -1.34, z), tip = smooth(1.9, 1.55, y) * smooth(-1.42, -1.5, z); return [[0, 1 - root], [3, root * (1 - tip)], [4, root * tip]]; }
  const i = (z < 0 ? 0 : 1) + (x > 0 ? 0 : 2), leg = LEGS[i];
  let held = 0;
  if (leg.hind) held = Math.max(smooth(1.24, 1.12, y), smooth(1.66, 1.16, y) * smooth(0.04, 0.2, Math.abs(x))) * smooth(-0.36, -0.62, z);
  else if (leg.side > 0) held = z < 0.95 ? Math.max(smooth(1.22, 1.12, y), smooth(1.58, 1.16, y) * smooth(0.04, 0.18, x)) * smooth(0.34, 0.46, z) : 0;
  else held = Math.max(smooth(1.2, 1.1, y), (1 - smooth(0.13, 0.26, fromLine([z, y], leg.joints[0], leg.joints[1]))) * smooth(0.0, 0.12, -x) * smooth(1.6, 1.4, y)) * smooth(0.34, 0.46, z);
  if (held > 0) {
    const lower = smooth(-0.07, 0.07, across([z, y], leg, 1)), hoof = smooth(-0.045, 0.045, across([z, y], leg, 2)) * lower, b = LEG_AT + i * 3;
    return [[0, 1 - held], [b, held * (1 - lower)], [b + 1, held * (lower - hoof)], [b + 2, held * hoof]];
  }
  const neck = z > 0.45 ? smooth(0.08, 0.6, (z - 0.55) * 0.55 + (y - 1.65) * 0.83) : 0, head = neck * smooth(-0.07, 0.1, (z - 1.2) * 0.85 + (y - 2.45) * 0.2);
  return [[0, 1 - neck], [1, neck - head], [2, head]];
}
let skin = null; // one geometry for every horse
function skinFrom(statue) {
  if (skin) return skin;
  let mesh = null;
  statue.traverse((child) => { mesh ??= child.isMesh ? child : null; });
  // As the statue stands on its pedestal: meters, feet at 0, +z ahead (statues.js)
  const model = statue.children[0], place = new THREE.Matrix4(), inside = new THREE.Matrix4();
  for (let o = mesh; o !== model.parent; o = o.parent) { o.updateMatrix(); place.premultiply(inside.copy(o.matrix)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', mesh.geometry.attributes.position.clone()); g.setAttribute('normal', mesh.geometry.attributes.normal.clone());
  if (mesh.geometry.index) g.setIndex(mesh.geometry.index.clone());
  g.applyMatrix4(place);
  const p = g.attributes.position, bones = new Uint16Array(p.count * 4), weights = new Float32Array(p.count * 4), hoof = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    holdOf(p.getX(i), p.getY(i), p.getZ(i)).forEach(([bone, weight], k) => { bones[i * 4 + k] = bone; weights[i * 4 + k] = weight; });
    const leg = LEGS.reduce((best, l) => (Math.hypot(p.getZ(i) - l.joints[3][0], p.getY(i) - l.joints[3][1], (p.getX(i) - l.side * 0.19)) < best ? Math.hypot(p.getZ(i) - l.joints[3][0], p.getY(i) - l.joints[3][1], (p.getX(i) - l.side * 0.19)) : best), Infinity);
    hoof[i] = smooth(0.17, 0.1, leg);
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(bones, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4)); g.setAttribute('aHoof', new THREE.BufferAttribute(hoof, 1));
  return (skin = g);
}

// ---------- the coat ----------
const vec = (color) => { const c = new THREE.Color(color); return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(', ')})`; };
const COAT = `
  float grain = tNoise(vRest * 4.0) * 0.62 + tNoise(vRest * 15.0) * 0.38;
  float ahead = uWake * 1.24 - 0.12 - grain;
  tLive = smoothstep(0.0, 0.03, ahead);
  tEdge = uWake <= 0.0 || uWake >= 1.0 ? 0.0 : smoothstep(0.09, 0.0, abs(ahead));
  vec3 coat = mix(${vec('#F6F3EC')}, ${vec('#8E8580')}, smoothstep(1.58, 1.84, vRest.z) * 0.75);
  coat = mix(coat, ${vec('#3A3330')}, vHoof);
  float inX = abs(vRest.z - 0.0), low = vRest.y - 1.5;
  if (inX < 0.46 && low > 0.0) coat = min(0.46 - inX, low) < 0.05 ? ${vec('#FFC72C')} : ${vec('#990000')}; // the saddle cloth
  float strap = min(abs(dot(vRest.zy - vec2(1.5, 2.36), vec2(0.78, -0.62)) ), abs(dot(vRest.zy - vec2(1.27, 2.6), vec2(0.86, -0.5))));
  if (strap < 0.016 && vRest.z > 1.22 && vRest.y > 2.1) coat = ${vec('#6E1414')}; // the bridle
  diffuseColor.rgb = mix(diffuseColor.rgb, coat, tLive);`;
function coat(like, lighting, target) {
  const material = like.clone(), wake = { value: 0 };
  target.material = material;
  lighting?.addShadows(target); // first: it prepares the material, and what follows is added to that
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uWake = wake;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aHoof; varying vec3 vRest; varying float vHoof;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position; vHoof = aHoof;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uWake; varying vec3 vRest; varying float vHoof; float tLive = 0.0, tEdge = 0.0;
float tHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float tNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(tHash(i), tHash(i + vec3(1,0,0)), f.x), mix(tHash(i + vec3(0,1,0)), tHash(i + vec3(1,1,0)), f.x), f.y), mix(mix(tHash(i + vec3(0,0,1)), tHash(i + vec3(1,0,1)), f.x), mix(tHash(i + vec3(0,1,1)), tHash(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>${COAT}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.62, 0.12) * tEdge * 2.4;');
  };
  material.customProgramCacheKey = () => 'traveler';
  return wake;
}

// ---------- mane, eyes, saddle ----------
const LEATHER = '#5A2E1A', HAIR = '#E6E0D2', GOLD = '#D9A62E';
let extras = null;
function extraShapes() {
  if (extras) return extras;
  const [nz, ny] = PIVOT.neck, [hz, hy] = PIVOT.head, crest = [[0.56, 2.12], [0.76, 2.34], [0.95, 2.6], [1.14, 2.83]], mane = [];
  for (let i = 0; i < 19; i++) {
    const t = (i / 18) * 2.999, k = Math.floor(t), f = t - k, z = crest[k][0] + (crest[k + 1][0] - crest[k][0]) * f, y = crest[k][1] + (crest[k + 1][1] - crest[k][1]) * f, long = 0.36 + 0.09 * Math.sin(i * 2.4);
    const lock = new THREE.ConeGeometry(0.075, long, 6).scale(0.42, 1, 1).rotateX(Math.PI).translate(0, -long / 2, 0); // hanging from its base
    mane.push(at(lock, HAIR, [0.02, y - ny + 0.045, z - nz], [0.42 + 0.12 * Math.sin(i * 1.7), 0, 0.5 + 0.13 * Math.sin(i * 3.1)]));
  }
  const brow = [-0.05, 0, 0.05].map((x, i) => at(new THREE.ConeGeometry(0.05, 0.3, 6).scale(1, 1, 0.45).rotateX(Math.PI).translate(0, -0.15, 0), HAIR, [x, 2.87 - hy, 1.27 - hz], [-0.72, 0, x * 3 + i * 0.05]));
  const face = [...brow];
  for (const x of [-1, 1]) face.push(at(new THREE.SphereGeometry(0.038, 10, 8), '#14100E', [x * 0.158, 2.53 - hy, 1.42 - hz]), at(new THREE.SphereGeometry(0.02, 8, 6), '#4A3B38', [x * 0.075, 2.17 - hy, 1.775 - hz]), at(new THREE.TorusGeometry(0.035, 0.008, 6, 12), GOLD, [x * BIT[0], BIT[1] - hy, BIT[2] - hz], [0, Math.PI / 2, 0]));
  const saddle = [
    at(new THREE.SphereGeometry(1, 16, 8).scale(0.21, 0.075, 0.3), LEATHER, [0, 2.09, 0]),
    at(new THREE.TorusGeometry(0.15, 0.035, 6, 14, Math.PI), LEATHER, [0, 2.06, 0.27], [-0.25, 0, 0]), at(new THREE.TorusGeometry(0.17, 0.04, 6, 14, Math.PI), LEATHER, [0, 2.06, -0.27], [0.4, 0, 0]),
    at(new THREE.SphereGeometry(0.035, 8, 6), GOLD, [0, 2.24, 0.24]),
  ];
  for (const x of [-1, 1]) saddle.push(at(new THREE.BoxGeometry(0.03, 0.4, 0.32), LEATHER, [x * 0.355, 1.85, 0.05], [0, 0, x * 0.42]), at(new THREE.BoxGeometry(0.02, 0.5, 0.035), '#3A1D10', [x * 0.43, 1.52, 0.1]), at(new THREE.TorusGeometry(0.075, 0.013, 6, 14), GOLD, [x * 0.43, 1.2, 0.1]));
  return (extras = { mane: mergeGeometries(mane), face: mergeGeometries(face), saddle: mergeGeometries(saddle), rein: at(tube(0.011, 0.011, 1, 5), '#3A1D10', [0, 0.5, 0]) });
}

// ---------- one horse ----------
// scene: where the statue stands (its surface is what he is made of). -> null when there is no statue
export function createHorse({ scene, lighting }) {
  const statue = scene.getObjectByName(`statue: ${STATUE_SPOTS.traveler.name}`);
  if (!statue) return null;
  let like = null;
  statue.traverse((child) => { like ??= child.isMesh ? child.material : null; });
  const group = new THREE.Group(), body = new THREE.Bone(), bones = [body], bone = (parent, [z, y], [pz, py]) => { const b = new THREE.Bone(); b.position.set(0, y - py, z - pz); parent.add(b); bones.push(b); return b; };
  group.name = 'Traveler'; body.name = 'body';
  const neck = bone(body, PIVOT.neck, [0, 0]), head = bone(neck, PIVOT.head, PIVOT.neck), tail = bone(body, PIVOT.tail, [0, 0]), tip = bone(tail, PIVOT.tip, PIVOT.tail);
  const legs = LEGS.map(({ joints: j }) => { const a = bone(body, j[0], [0, 0]), b = bone(a, j[1], j[0]); return [a, b, bone(b, j[2], j[1])]; });
  const mesh = new THREE.SkinnedMesh(skinFrom(statue)), wake = coat(like, lighting, mesh);
  mesh.name = 'traveler skin'; mesh.frustumCulled = false; // (its bounds are the statue's, not the galloping horse's)
  mesh.add(body);
  mesh.updateMatrixWorld(true); // the bones where they belong, before the skin is bound to them
  mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
  const shapes = extraShapes(), plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const mane = new THREE.Mesh(shapes.mane, plain), face = new THREE.Mesh(shapes.face, plain), saddle = new THREE.Mesh(shapes.saddle, plain), reins = [-1, 1, -1, 1].map(() => new THREE.Mesh(shapes.rein, plain));
  neck.add(mane); head.add(face); body.add(saddle, ...reins);
  for (const part of [mane, face, saddle, ...reins]) lighting?.addShadows(part);
  for (const part of reins) part.castShadow = false;
  group.add(mesh);
  scene.add(group);

  let phase = 0, amount = 0, air = 0, pace = 0, time = 0, woken = 0, size = 1;
  const down = [true, true, true, true], from = new THREE.Vector3(), to = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), turned = new THREE.Vector3();
  return {
    group, mesh, body,
    // Every frame. where: { x, y, z, heading, lean }; speed: m/s (negative backing); grounded, vy; rear: 0..1;
    // wake: 0 statue .. 1 alive (his pose loosens with it); live: 0 the statue's size .. 1 his own; onStep(leg): a hoof comes down
    pose(dt, { x, y, z, heading, lean = 0, slope = 0, speed = 0, steer = 0, grounded = true, vy = 0, rear = 0, wake: awake = 1, live = 1, onStep = null }) {
      time += dt; woken = awake;
      wake.value = awake;
      pace += (speed - pace) * Math.min(1, dt * 12);
      const moving = Math.abs(pace) > 0.15;
      amount += ((moving ? Math.min(1, 0.45 + Math.abs(pace) / 2) : 0) - amount) * Math.min(1, dt * 7);
      air += ((grounded ? 0 : 1) - air) * Math.min(1, dt * (grounded ? 14 : 10));
      if (grounded) phase += (pace * dt) / strideAt(pace);
      const p = poseAt({ phase, speed: pace, amount, air, vy, rear, slope, time }), loose = smooth(0.35, 0.95, awake);
      size = 1 + (SIZE - 1) * live;
      group.position.set(x, y, z);
      group.rotation.set(0, heading, 0);
      mesh.scale.setScalar(size);
      mesh.rotation.z = lean * loose;
      body.position.set(0, p.y * loose, p.z * loose); body.rotation.x = p.pitch * loose;
      neck.rotation.set(p.neck * loose, -steer * 0.16 * loose, 0); head.rotation.set(p.head * loose, -steer * 0.14 * loose, 0);
      tail.rotation.set(p.tail[0] * loose, 0, Math.sin(time * 1.3) * 0.06 * loose); tip.rotation.set(p.tail[1] * loose, 0, Math.sin(time * 1.3 - 0.9) * 0.12 * loose);
      legs.forEach((leg, i) => {
        const r = LEGS[i].rest, [a, b, c] = p.legs[i], da = a - r[0], db = b - r[1], dc = c - r[2];
        [1, 2].forEach((k) => { const rest = LEGS[i].joints, long = 1 + (LEGS[i].length[k - 1] / LEGS[i].bones[k - 1] - 1) * loose; leg[k].position.set(0, (rest[k][1] - rest[k - 1][1]) * long, (rest[k][0] - rest[k - 1][0]) * long); });
        leg[0].rotation.x = da * loose; leg[1].rotation.x = (db - da) * loose; leg[2].rotation.x = (dc - db) * loose;
        if (p.down[i] && !down[i] && moving && loose > 0.9) onStep?.(i);
        down[i] = p.down[i];
      });
      const dressed = smooth(0.45, 0.95, awake);
      for (const part of [mane, face, saddle]) part.visible = dressed > 0;
      mane.scale.setScalar(0.4 + 0.6 * dressed);
      // From the bit, which goes with the head, round the neck to the rider's hands, which go with the body
      reins.forEach((rein, i) => {
        rein.visible = dressed > 0.98;
        const side = i % 2 ? 1 : -1;
        to.set(side * BEND[0], BEND[1] - PIVOT.neck[1], BEND[2] - PIVOT.neck[0]).applyEuler(neck.rotation).add(neck.position);
        if (i < 2) from.set(side * BIT[0], BIT[1] - PIVOT.head[1], BIT[2] - PIVOT.head[0]).applyEuler(head.rotation).add(head.position).applyEuler(neck.rotation).add(neck.position);
        else from.set(side * 0.09, HANDS[1], HANDS[0]);
        rein.position.copy(from);
        turned.copy(to).sub(from);
        rein.scale.set(1, turned.length(), 1);
        rein.quaternion.setFromUnitVectors(UP, turned.normalize());
      });
    },
    // Puts a rider on him: `figure` is a character's group (character/character.js), its hips `pelvis` figure meters up
    seat(figure, pelvis) {
      group.updateMatrixWorld(true);
      from.copy(SADDLE).applyMatrix4(body.matrixWorld);
      body.getWorldQuaternion(figure.quaternion);
      from.sub(turned.set(0, pelvis * figure.scale.y, 0).applyQuaternion(figure.quaternion));
      figure.position.copy(from);
    },
    // A point on his skin as he stands now, for the dust. n: any whole number
    point(n, out) { const p = mesh.geometry.attributes.position; return mesh.getVertexPosition(((n * 7919) % p.count), out).applyMatrix4(mesh.matrixWorld); },
    get woken() { return woken; },
    get size() { return size; },
    show(yes) { group.visible = yes; },
    dispose() { group.removeFromParent(); mesh.material.dispose(); plain.dispose(); mesh.skeleton.dispose(); },
  };
}

// ---------- the empty pedestal ----------
// The statue is gone while anyone who got on him is still by the pedestal (this player: for the whole ride)
const holders = new Set();
export function holdStatue(scene, who, yes) {
  if (holders.has(who) === yes) return;
  if (yes) holders.add(who); else holders.delete(who);
  const statue = scene.getObjectByName(`statue: ${STATUE_SPOTS.traveler.name}`);
  if (statue) statue.visible = holders.size === 0;
}
