// Things on the table in front of a seated student (Phase 17): a book or a
// laptop while studying, a meal and a drink while eating. One instanced shape
// per kind of thing, so all of them together cost a handful of draw calls
// however many students are sitting; placed each frame from the seats in use.
import * as THREE from 'three';

const MAX = 300;

function colored(geometry, hex) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const c = new THREE.Color(hex), colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.deleteAttribute('uv');
  return g;
}
const merge = (parts) => {
  const out = new THREE.BufferGeometry(), all = parts.map((p) => p.toNonIndexed ? p : p);
  const count = all.reduce((s, g) => s + g.attributes.position.count, 0);
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), color = new Float32Array(count * 3);
  let at = 0;
  for (const g of all) { position.set(g.attributes.position.array, at * 3); normal.set(g.attributes.normal.array, at * 3); color.set(g.attributes.color.array, at * 3); at += g.attributes.position.count; }
  out.setAttribute('position', new THREE.BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  out.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return out;
};
const box = (w, h, d, x, y, z, hex, turn = 0) => colored(new THREE.BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z), hex);
const cup = (r0, r1, h, x, y, z, hex) => colored(new THREE.CylinderGeometry(r1, r0, h, 10).translate(x, y, z), hex);

// Each in its own meters: x across, y up from the table top, z away from the sitter
const SHAPES = {
  book: () => merge([box(0.3, 0.02, 0.22, 0, 0.01, 0, '#F2EFE6'), box(0.006, 0.024, 0.22, 0, 0.012, 0, '#8A7F6C'), box(0.14, 0.018, 0.2, 0.2, 0.009, 0.02, '#2F4A7C', 0.4)]),
  laptop: () => merge([box(0.32, 0.016, 0.22, 0, 0.008, 0, '#A9ADB3'), box(0.32, 0.21, 0.012, 0, 0.11, 0.11, '#9DA1A7'), box(0.29, 0.18, 0.004, 0, 0.11, 0.103, '#24364F')]),
  meal: () => merge([box(0.36, 0.015, 0.26, 0, 0.008, 0, '#C9A468'), box(0.2, 0.05, 0.14, -0.04, 0.035, 0, '#EFEAE0'), box(0.12, 0.03, 0.09, -0.04, 0.07, 0, '#B5603A'), cup(0.035, 0.04, 0.13, 0.13, 0.08, 0.04, '#B3202A')]),
  drink: () => merge([cup(0.033, 0.04, 0.14, 0, 0.07, 0, '#F2EFE6'), cup(0.041, 0.041, 0.03, 0, 0.12, 0, '#5C3D27')]),
};

// prepare(mesh): lighting for each kind (shadows on the table things, like everything else)
export function createProps(scene, prepare = null) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const meshes = {};
  for (const [name, make] of Object.entries(SHAPES)) {
    const mesh = new THREE.InstancedMesh(make(), material, MAX);
    mesh.name = `table ${name}s`; mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true;
    meshes[name] = mesh;
    scene.add(mesh);
    prepare?.(mesh);
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  return {
    // items: [{ kind, seat }] for seated students at tables this frame
    update(items) {
      const used = { book: 0, laptop: 0, meal: 0, drink: 0 };
      for (const { kind, seat } of items) {
        const mesh = meshes[kind];
        if (!mesh || used[kind] >= MAX || !seat.table) continue;
        // Between the sitter and the table's middle, on the table top, turned to face them
        const dx = seat.table.x - seat.x, dz = seat.table.z - seat.z, d = Math.hypot(dx, dz) || 1;
        p.set(seat.x + (dx / d) * 0.5, seat.table.top, seat.z + (dz / d) * 0.5);
        q.setFromAxisAngle(up, seat.facing);
        mesh.setMatrixAt(used[kind]++, m.compose(p, q, one));
      }
      for (const [kind, mesh] of Object.entries(meshes)) { mesh.count = used[kind]; mesh.instanceMatrix.needsUpdate = true; }
    },
    meshes: Object.values(meshes),
    dispose() { for (const mesh of Object.values(meshes)) { mesh.removeFromParent(); mesh.geometry.dispose(); } material.dispose(); },
  };
}
