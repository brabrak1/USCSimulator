// Fewer draw calls for a model shown many times (other players' scooters and
// drones): within each group, the meshes that share a material become one
// mesh. Groups are left as they are, so whatever a model turns or hides (a
// wheel, the steering, a propeller, the kickstand) still moves as one piece;
// only plain meshes side by side in the same group are joined. A scooter goes
// from 36 meshes to about a dozen, a drone from 40 to about 16, and each
// mesh is drawn once for the view and once per shadow cascade.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// -> how many meshes were joined away
export function mergeParts(root) {
  let removed = 0;
  const parents = [];
  root.traverse((object) => { if (object.children.length > 1) parents.push(object); });
  for (const parent of parents) {
    const byMaterial = new Map();
    for (const child of parent.children) {
      // Only plain meshes with nothing hung on them, drawn as they are (no own visibility to keep)
      if (!child.isMesh || child.isSkinnedMesh || child.isInstancedMesh || child.children.length || !child.visible || Array.isArray(child.material)) continue;
      const key = `${child.material.uuid}|${child.castShadow}|${child.receiveShadow}|${child.renderOrder}`;
      if (!byMaterial.has(key)) byMaterial.set(key, []);
      byMaterial.get(key).push(child);
    }
    for (const meshes of byMaterial.values()) {
      if (meshes.length < 2) continue;
      const geometries = meshes.map((mesh) => {
        mesh.updateMatrix();
        let g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        g.applyMatrix4(mesh.matrix);
        for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
        g.morphAttributes = {};
        return g;
      });
      // Every part needs the same attributes to be joined: drop uv when some part has none
      if (!geometries.every((g) => g.attributes.uv)) for (const g of geometries) g.deleteAttribute('uv');
      const merged = mergeGeometries(geometries);
      for (const g of geometries) g.dispose();
      if (!merged) continue;
      merged.computeBoundingSphere();
      const first = meshes[0];
      const mesh = new THREE.Mesh(merged, first.material);
      mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow; mesh.renderOrder = first.renderOrder;
      mesh.name = `${first.name || 'part'} (joined)`;
      for (const old of meshes) { parent.remove(old); old.geometry.dispose(); }
      parent.add(mesh);
      removed += meshes.length - 1;
    }
  }
  return removed;
}

// Casting shadows on or off for a whole model (remembered, so nothing is walked when it does not change)
export function setCastShadow(model, cast) {
  if (model.castingShadow === cast) return;
  model.castingShadow = cast;
  model.group.traverse((child) => { if (child.isMesh && child.userData.castsShadow !== false) child.castShadow = cast; });
}
