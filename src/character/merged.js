// Turns one built character into a single drawn object. The figure keeps
// every joint and animates exactly as before: each body part still turns
// rigidly with its own joint. What changes is how it is handed to the
// graphics card: one shape with a small skeleton instead of fourteen separate
// shapes, so a student costs one draw call (and one per shadow) instead of
// about fourteen. Used for campus students; the player is left as it was.
import * as THREE from 'three';
import { inkedMesh } from './parts.js';

// What draws the shadow of a figure that is not close: one plain box per body
// part, on the same skeleton. It is never seen itself. Shadows are drawn once
// per shadow range, so a full figure's shadow costs several times the figure.
let shadowOnly = null;
const SHADOW_FIT = 0.9; // each box is a little smaller than its part, so the shadow is not fat

const PAD = 0.45; // meters added round the standing figure, so a swinging arm or a stride is never culled

// Runs a list of steps (a generator) to the end and gives back what it returns
export function runSteps(steps) {
  let result = steps.next();
  while (!result.done) result = steps.next();
  return result.value;
}

// model: what buildModel() returned, built with bones for joints and not yet posed
export const mergeFigure = (model) => runSteps(mergeFigureSteps(model));
// The same, a few parts at a time: it pauses (yields) between parts, so the
// campus can make a figure over several frames without a long one (visuals.js)
export function* mergeFigureSteps(model) {
  const { group } = model;
  const scale = group.scale.x;
  group.scale.setScalar(1);
  group.position.set(0, 0, 0);
  group.rotation.set(0, 0, 0);
  group.updateMatrixWorld(true);

  const bones = [];
  group.traverse((object) => { if (object.isBone) bones.push(object); });
  const parts = [];
  group.traverse((object) => { if (object.isMesh && object.name !== 'lettering') parts.push(object); });

  // Every part's corners, moved from its joint's space into the figure's, and tagged with its joint
  const total = parts.reduce((sum, part) => sum + part.geometry.attributes.position.count, 0);
  // Compact where it costs nothing to see: normals in signed bytes, colors in 16 bits (they are linear, so 8 would band dark clothes)
  const position = new Float32Array(total * 3), normal = new Int8Array(total * 3), color = new Uint16Array(total * 3);
  const skinIndex = new Uint8Array(total * 4), skinWeight = new Uint8Array(total * 4);
  const p = new THREE.Vector3(), n = new THREE.Vector3(), turn = new THREE.Matrix3();
  let at = 0;
  let done = 0;
  const starts = []; // each part's first corner
  for (const part of parts) {
    if (done && done % 5 === 0) yield;
    done++;
    starts.push(at);
    const g = part.geometry, joint = bones.indexOf(part.parent);
    turn.getNormalMatrix(part.matrixWorld);
    for (let i = 0; i < g.attributes.position.count; i++, at++) {
      p.fromBufferAttribute(g.attributes.position, i).applyMatrix4(part.matrixWorld).toArray(position, at * 3);
      n.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(turn).normalize();
      normal[at * 3] = Math.round(n.x * 127); normal[at * 3 + 1] = Math.round(n.y * 127); normal[at * 3 + 2] = Math.round(n.z * 127);
      color[at * 3] = Math.round(g.attributes.color.getX(i) * 65535); color[at * 3 + 1] = Math.round(g.attributes.color.getY(i) * 65535); color[at * 3 + 2] = Math.round(g.attributes.color.getZ(i) * 65535);
      skinIndex[at * 4] = joint; skinWeight[at * 4] = 255; // wholly this joint's: parts stay rigid
    }
  }
  // Every part's own surface first, then every part's ink outline, so the outline is the tail of the shape
  // and can be left off (parts.js, inkedMesh)
  const triangles = parts.reduce((sum, part) => sum + part.geometry.index.count, 0) / 3;
  const index = new (total > 65535 ? Uint32Array : Uint16Array)(triangles * 3);
  let next = 0, solid = 0;
  for (const outline of [false, true]) {
    parts.forEach(({ geometry: g }, k) => {
      const list = g.index.array, ink = g.userData.inkFrom;
      for (let i = outline ? ink : 0; i < (outline ? list.length : ink); i++) index[next++] = list[i] + starts[k];
    });
    if (!outline) solid = next;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3, true));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3, true));
  geometry.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
  geometry.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4, true));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.userData.inkFrom = solid;
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += PAD;
  geometry.computeBoundingBox();
  geometry.boundingBox.expandByScalar(PAD);
  yield;

  // The shadow stand-in: a box round each part
  const boxes = new THREE.BufferGeometry(), corners = [], owners = [], faces = [];
  for (const part of parts) {
    part.geometry.computeBoundingBox();
    const box = part.geometry.boundingBox.clone().applyMatrix4(part.matrixWorld), middle = box.getCenter(new THREE.Vector3()), half = box.getSize(new THREE.Vector3()).multiplyScalar(SHADOW_FIT / 2);
    const first = corners.length / 3, joint = bones.indexOf(part.parent);
    for (let i = 0; i < 8; i++) { corners.push(middle.x + (i & 1 ? half.x : -half.x), middle.y + (i & 2 ? half.y : -half.y), middle.z + (i & 4 ? half.z : -half.z)); owners.push(joint, 0, 0, 0); }
    for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) faces.push(first + a, first + b, first + c, first + a, first + c, first + d);
  }
  boxes.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  boxes.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(owners), 4));
  boxes.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(owners.length).map((_, i) => (i % 4 ? 0 : 255)), 4, true));
  boxes.setIndex(faces);

  for (const part of parts) part.removeFromParent(); // their shapes are shared with other characters and stay as they are
  parts.length = 0; // and this figure keeps no hold on them (the functions returned below would otherwise keep the list alive)
  const body = inkedMesh(new THREE.SkinnedMesh(geometry, model.material));
  body.name = 'body';
  body.boundingSphere = geometry.boundingSphere.clone(); // the padded standing figure, not re-measured every pose
  body.boundingBox = geometry.boundingBox.clone();
  group.add(body);
  body.bind(new THREE.Skeleton(bones)); // bound in the standing pose just measured
  shadowOnly ??= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  const shadow = new THREE.SkinnedMesh(boxes, shadowOnly);
  shadow.name = 'shadow stand-in';
  shadow.boundingSphere = body.boundingSphere.clone(); shadow.boundingBox = body.boundingBox.clone();
  shadow.visible = false; shadow.castShadow = true; shadow.renderOrder = -1;
  group.add(shadow);
  shadow.bind(body.skeleton);
  group.scale.setScalar(scale);

  return {
    body, shadow,
    triangles,
    showInk: body.userData.showInk, // the outline, on or off
    // Which shadow to cast: 'full' (the figure itself), 'simple' (the boxes), or 'none'
    setShadow(kind) { body.castShadow = kind === 'full'; shadow.visible = kind === 'simple'; },
    // This figure's own shape and skeleton are nobody else's: free them with the figure
    dispose() { geometry.dispose(); boxes.dispose(); body.skeleton.dispose(); },
  };
}
