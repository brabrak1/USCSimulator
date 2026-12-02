// Connects the campus students (src/npc/) to the running game: waits for the
// walking network, places the students out of sight, and shows them once the
// visitor is exploring. The student code itself never sees the camera; the
// camera is used here only to avoid placing someone where the visitor is looking.
import * as THREE from 'three';
import { NPC, START } from './config.js';
import { BOUNDS } from './projection.js';
import { loadNavigation } from './nav/navigation.js';
import { createPopulation } from './npc/population.js';

// count: a number, a preset name from NPC.presets, or nothing for the default
export function createCampusStudents({ scene, camera, lighting, count = NPC.count }) {
  const number = (value) => THREE.MathUtils.clamp(Math.floor(Number(NPC.presets[value] ?? value)) || 0, 0, NPC.maxCount);
  let wanted = number(count);
  let population = null, shown = false, latest = null, positionOf = null;

  // Called each time the campus has loaded. playerPosition() gives { x, z }.
  async function start(campus, playerPosition) {
    population?.dispose();
    population = null;
    latest = campus; positionOf = playerPosition;
    if (wanted <= 0) return;
    try {
      const navigation = await loadNavigation();
      if (latest !== campus) return; // the campus was reloaded while we waited
      const made = createPopulation({
        scene, navigation, count: wanted,
        world: { collision: campus.collision, surfaces: campus.surfaces, bounds: BOUNDS },
        onAdd: (group) => lighting.addShadows(group),
      });
      // Normally this happens behind the menu. If the visitor is already
      // exploring, nobody may appear where they are looking from close by.
      const you = shown ? playerPosition() : START;
      const inView = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const spot = new THREE.Vector3();
      const placed = made.spawn({
        keepClear: [{ x: you.x, z: you.z, radius: NPC.spawnClearance.player }],
        allow: shown ? (x, z) => spot.set(x, 1, z).distanceTo(camera.position) > 80 || !inView.containsPoint(spot) : undefined,
      });
      if (placed < wanted) console.warn(`Campus students: only ${placed} of ${wanted} could be placed.`);
      made.setVisible(shown);
      population = made;
    } catch (error) {
      console.warn('Campus students are off: the walking network could not be loaded. The campus itself is unaffected.', error);
    }
  }

  return {
    start,
    // The visitor has started exploring: students may be seen from now on
    show() { shown = true; population?.setVisible(true); },
    // One frame of exploring. player: { x, z }
    update(dt, player) { population?.update(dt, { player, viewpoint: camera.position }); },
    get population() { return population; },
    // Development: take everyone away and make a new population of this size (a number or a preset name)
    restart(value) { wanted = number(value); return latest ? start(latest, positionOf) : null; },
  };
}
