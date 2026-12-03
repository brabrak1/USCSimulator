// Three-dimensional grass on the lawns around the player: a soft carpet of
// broad, curved blades in overlapping clumps, reaching well into the
// distance and blending into the painted lawn beyond.
//   * Where: only on real lawn (grass-lawn-map.js), a small step in from
//     its edge, so paths, plazas, beds, water, and buildings stay clean.
//   * Stored in fixed squares of ground (grass-patches.js), each worked out
//     once and skipped when off screen. Nothing is repacked as you move.
//   * Three distances (grass-shader.js): near, every clump, detailed;
//     middle, fewer and simpler clumps spread wider; far, the lawn texture
//     alone, which the last blades have already matched in color.
//   * Detail is centered on the player, not the camera, so swinging the
//     camera around changes nothing. Views from high up (the drone, the tour) use simple clumps only, and
//     none from high up.
//   * Light: lit like the lawn, darker at the base, lighter at the tip, the
//     same on both faces. Blades receive shadows and cast none.
// Settings are in config.js (GRASS).
import * as THREE from 'three';
import { GRASS } from './config.js';
import { lawnMap } from './grass-lawn-map.js';
import { clumpGeometry } from './grass-blades.js';
import { createPatchStore } from './grass-patches.js';
import { patchGrassMaterial, keepAt } from './grass-shader.js';

const BUILD_BUDGET = 3; // milliseconds a frame may spend working out new patches
const JUMP = 12; // meters: a move this big in one frame is a teleport, not walking

// ground: the group from ground.js. outlines: everything solid (buildings, fountains, furniture).
export function createGrass({ ground, outlines }) {
  const level = GRASS.levels[GRASS.quality] ?? GRASS.levels.medium;
  const started = performance.now();
  const onLawn = lawnMap(ground, outlines);
  console.log(`Grass: lawn map painted in ${Math.round(performance.now() - started)} ms`);
  // A clump may stand only where the lawn reaches a little way in every direction
  const m = GRASS.margin;
  const roomFor = (x, z) => onLawn(x, z) && onLawn(x + m, z) && onLawn(x - m, z) && onLawn(x, z + m) && onLawn(x, z - m);

  const common = { blades: level.blades, radius: GRASS.clumpRadius, bladeWidth: GRASS.bladeWidth, colors: GRASS.colors };
  const shapes = {
    detailed: clumpGeometry(common),
    simple: clumpGeometry({ ...common, keep: level.simpleBlades, simple: true, widen: GRASS.simpleWiden }),
  };
  const material = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  const materials = { detailed: material(), simple: material() };
  const group = new THREE.Group();
  group.name = 'grass blades';
  // Two stand-ins so the shadow system prepares both materials (see finish)
  for (const key of ['detailed', 'simple']) { const stand = new THREE.Mesh(new THREE.BufferGeometry(), materials[key]); stand.visible = false; group.add(stand); }
  const store = createPatchStore({ level, roomFor, shapes, materials, group });
  const SIZE = store.SIZE;
  const uniforms = { uGrassTime: { value: 0 }, uGrassCenter: { value: new THREE.Vector3(0, 0, 0) }, uGrassDetail: { value: level.detail } };

  // Call after lighting.addShadows(group)
  function finish() {
    patchGrassMaterial(materials.detailed, { simple: false, level, uniforms });
    patchGrassMaterial(materials.simple, { simple: true, level, uniforms });
  }

  const reach = level.far; // nothing is drawn beyond this
  const drawn = { detailed: 0, simple: 0, calls: 0 };
  let last = null, buildTime = 0, builds = 0;

  // The squares that could show grass from (x, z), nearest first
  function squaresAround(x, y, z, radius) {
    const list = [];
    for (let ix = Math.floor((x - radius) / SIZE); ix <= Math.floor((x + radius) / SIZE); ix++) {
      for (let iz = Math.floor((z - radius) / SIZE); iz <= Math.floor((z + radius) / SIZE); iz++) {
        const dx = Math.max(ix * SIZE - x, 0, x - (ix + 1) * SIZE), dz = Math.max(iz * SIZE - z, 0, z - (iz + 1) * SIZE);
        const nearest = Math.hypot(dx, y, dz);
        if (nearest <= radius) list.push({ ix, iz, nearest, farthest: Math.hypot(Math.max(Math.abs(ix * SIZE - x), Math.abs((ix + 1) * SIZE - x)), y, Math.max(Math.abs(iz * SIZE - z), Math.abs((iz + 1) * SIZE - z))) });
      }
    }
    return list.sort((a, b) => a.nearest - b.nearest);
  }

  // Works out every patch in reach of a spot right away (used before a place
  // is first shown: at loading, and after a teleport), so no lawn appears bare
  function prepare(x, z, y = 0) {
    for (const square of squaresAround(x, y, z, reach)) if (!store.get(square.ix, square.iz)) { const t = performance.now(); store.build(square.ix, square.iz); buildTime += performance.now() - t; builds++; }
  }

  // Every frame. focus: the player (walk mode), the drone, or the camera (the intro tour).
  // style: 'walk' = detail centered on the player at ground level;
  //        'map'  = simple clumps only, measured from the camera, none from high up.
  function update(focus, seconds, style = focus.y < 6 ? 'walk' : 'map') {
    uniforms.uGrassTime.value = seconds;
    const walk = style === 'walk', y = walk ? 0 : focus.y;
    uniforms.uGrassCenter.value.set(focus.x, y, focus.z);
    uniforms.uGrassDetail.value = walk ? level.detail : -1000;
    const jumped = !last || last.style !== style || Math.hypot(focus.x - last.x, focus.z - last.z) > JUMP;
    last = { x: focus.x, z: focus.z, style };
    drawn.detailed = drawn.simple = drawn.calls = 0;
    const seen = new Set();
    if (y < reach) {
      if (jumped) prepare(focus.x, focus.z, y);
      const frameStart = performance.now();
      const switchNear = level.detail - GRASS.blend / 2, switchFar = level.detail + GRASS.blend / 2;
      // A ring beyond what is drawn is worked out ahead of need, a little each frame
      for (const square of squaresAround(focus.x, y, focus.z, reach + SIZE)) {
        let patch = store.get(square.ix, square.iz);
        if (!patch) {
          if (performance.now() - frameStart > BUILD_BUDGET) continue;
          const t = performance.now(); patch = store.build(square.ix, square.iz); buildTime += performance.now() - t; builds++;
        }
        seen.add(patch);
        if (!patch.count) continue;
        const inReach = square.nearest < reach;
        // Detailed clumps: only where the patch comes inside the switch distance
        const showDetailed = walk && inReach && square.nearest < switchFar;
        patch.detailed.visible = showDetailed;
        if (showDetailed) { patch.detailed.geometry.instanceCount = store.countWithin(patch, keepAt(square.nearest, level)); drawn.detailed += patch.detailed.geometry.instanceCount; drawn.calls++; }
        // Simple clumps: where the patch reaches beyond it; thinner the farther its nearest edge is
        const showSimple = inReach && (!walk || square.farthest > switchNear);
        patch.simple.visible = showSimple;
        if (showSimple) { patch.simple.geometry.instanceCount = store.countWithin(patch, keepAt(walk ? Math.max(square.nearest, switchNear) : square.nearest, level)); drawn.simple += patch.simple.geometry.instanceCount; drawn.calls++; }
      }
    }
    // Patches out of range are hidden; the farthest are forgotten once there are too many
    for (const patch of store.patches.values()) {
      if (seen.has(patch) || !patch.count) continue;
      patch.detailed.visible = patch.simple.visible = false;
    }
    if (store.patches.size > level.maxPatches) {
      const far = [...store.patches.values()].filter((p) => !seen.has(p)).sort((a, b) => Math.hypot(b.cx - focus.x, b.cz - focus.z) - Math.hypot(a.cx - focus.x, a.cz - focus.z));
      for (const patch of far.slice(0, store.patches.size - level.maxPatches)) store.remove(patch);
    }
  }

  return {
    mesh: group, finish, update, prepare, onLawn,
    get count() { return drawn.detailed + drawn.simple; },
    // For measuring: what the grass costs right now (before off-screen patches are skipped)
    info: () => ({
      quality: GRASS.quality, far: level.far, patches: store.patches.size, withGrass: [...store.patches.values()].filter((p) => p.count).length,
      detailedClumps: drawn.detailed, simpleClumps: drawn.simple, patchDraws: drawn.calls,
      triangles: drawn.detailed * shapes.detailed.userData.triangles + drawn.simple * shapes.simple.userData.triangles,
      megabytes: Math.round(store.bytes / 104857.6) / 10, patchesBuilt: builds, buildMsEach: builds ? Math.round((buildTime / builds) * 10) / 10 : 0,
    }),
  };
}
