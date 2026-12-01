// Grass is kept in fixed squares of ground ("patches"). A patch's clumps are
// worked out once from its position (so a lawn is identical on every visit)
// and handed to the graphics card once; after that, moving around only
// changes how many of them are drawn. Each patch can be skipped entirely
// when it is off screen.
//   * Clumps are stored in rank order: drawing the first part of the list
//     thins the patch evenly, which is how distance detail works.
//   * A patch has two drawable forms sharing one clump list: detailed
//     clumps (near) and simple clumps (middle distance).
import * as THREE from 'three';
import { GRASS } from './config.js';

// A repeatable random number source for one patch
function seeded(ix, iz) {
  let state = (Math.imul(ix, 73856093) ^ Math.imul(iz, 19349663) ^ 0x9e3779b9) >>> 0;
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 2246822507) + 0x6d2b79f5) >>> 0;
    return ((state ^ (state >>> 13)) >>> 0) / 4294967296;
  };
}

// roomFor(x, z): may a clump stand here?  shapes: { detailed, simple } blade geometries
// materials: { detailed, simple }.  group: where patch meshes are added.
export function createPatchStore({ level, roomFor, shapes, materials, group }) {
  const SIZE = GRASS.patch;
  const patches = new Map();
  const keyOf = (ix, iz) => `${ix},${iz}`;
  let bytes = 0;

  function form(shape, material, clumps, traits, center, name) {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setIndex(shape.index);
    for (const attribute of ['position', 'normal', 'color', 'aUp']) geometry.setAttribute(attribute, shape.getAttribute(attribute));
    geometry.setAttribute('aClump', clumps); // x, z, height in meters, turn
    geometry.setAttribute('aTrait', traits); // rank, a random number
    // Blades rise above the ground and sway, so the bounds reach a little beyond the square
    geometry.boundingSphere = new THREE.Sphere(center, SIZE * 0.7072 + 1);
    geometry.instanceCount = 0;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.visible = false;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
    return mesh;
  }

  // Works out the clumps of one patch (a few milliseconds) and makes its two forms
  function build(ix, iz) {
    const random = seeded(ix, iz);
    const count = Math.round(level.clumpsPerSquareMeter * SIZE * SIZE);
    const place = new Float32Array(count * 4), trait = new Float32Array(count * 2);
    let n = 0;
    for (let i = 0; i < count; i++) {
      const x = (ix + random()) * SIZE, z = (iz + random()) * SIZE, spread = random(), turn = random() * Math.PI * 2, seed = random();
      if (!roomFor(x, z)) continue;
      // Lawn-scale variation: slightly taller, fuller areas and shorter ones
      const area = 0.88 + 0.24 * (0.5 + 0.5 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 1.7) * Math.cos(z * 0.19 + 1.3));
      place[n * 4] = x; place[n * 4 + 1] = z; place[n * 4 + 2] = GRASS.height * area * (1 + (spread * 2 - 1) * GRASS.heightVariation); place[n * 4 + 3] = turn;
      trait[n * 2] = i / count; trait[n * 2 + 1] = seed;
      n++;
    }
    const patch = { ix, iz, count: n, cx: (ix + 0.5) * SIZE, cz: (iz + 0.5) * SIZE, ranks: null, detailed: null, simple: null, bytes: 0 };
    if (n) {
      const clumps = new THREE.InstancedBufferAttribute(place.slice(0, n * 4), 4), traits = new THREE.InstancedBufferAttribute(trait.slice(0, n * 2), 2);
      const center = new THREE.Vector3(patch.cx, 0.2, patch.cz);
      patch.ranks = traits.array;
      patch.detailed = form(shapes.detailed, materials.detailed, clumps, traits, center, 'grass (detailed)');
      patch.simple = form(shapes.simple, materials.simple, clumps, traits, center, 'grass (simple)');
      patch.bytes = n * 24;
      bytes += patch.bytes;
    }
    patches.set(keyOf(ix, iz), patch);
    return patch;
  }

  // How many of a patch's clumps have a rank within `keep` (the list is in rank order)
  function countWithin(patch, keep) {
    let lo = 0, hi = patch.count;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (patch.ranks[mid * 2] <= keep) lo = mid + 1; else hi = mid; }
    return lo;
  }

  function remove(patch) {
    for (const mesh of [patch.detailed, patch.simple]) {
      if (!mesh) continue;
      group.remove(mesh);
      mesh.geometry.dispose(); // the shared blade shapes are not affected
    }
    bytes -= patch.bytes;
    patches.delete(keyOf(patch.ix, patch.iz));
  }

  return {
    SIZE, patches, build, remove, countWithin,
    get: (ix, iz) => patches.get(keyOf(ix, iz)),
    get bytes() { return bytes; },
  };
}
