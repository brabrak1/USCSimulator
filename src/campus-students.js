// Connects the campus students (src/npc/) to the running game: waits for the
// walking network, places the students where the campus clock says their day
// has them, and shows them once the visitor is exploring. The student code
// itself never sees the camera; the camera is used here only to avoid placing
// someone where the visitor is looking, and to judge how far away they are.
import * as THREE from 'three';
import { NPC, START } from './config.js';
import { BOUNDS } from './projection.js';
import { loadNavigation } from './nav/navigation.js';
import { createPopulation } from './npc/population.js';

// count: a number, a preset name from NPC.presets (off, few, some, default, busy), or nothing for the default
// clock: the campus clock (clock.js); students keep to its time, and stop with it
export function createCampusStudents({ scene, camera, lighting, clock, count = NPC.count }) {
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
        settings: { ...NPC, rate: clock.rate },
        world: { collision: campus.collision, surfaces: campus.surfaces, bounds: BOUNDS },
        onAdd: (group) => lighting.addShadows(group),
      });
      // Normally this happens behind the menu. If the visitor is already
      // exploring, nobody may appear where they are looking from close by.
      const you = shown ? playerPosition() : START;
      const inView = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const spot = new THREE.Vector3();
      const placed = made.spawn({
        time: clock.seconds, later: true, // figures are made a few at a time below, so the intro does not stall
        keepClear: [{ x: you.x, z: you.z, radius: NPC.spawnClearance.player }],
        allow: shown ? (x, z) => spot.set(x, 1, z).distanceTo(camera.position) > 80 || !inView.containsPoint(spot) : undefined,
      });
      if (placed < wanted) console.warn(`Campus students: only ${placed} of ${wanted} could be placed.`);
      made.setVisible(shown);
      population = made;
      // A few milliseconds of figure-making at a time, between frames, until everyone has one
      const dressSome = () => { if (population !== made) return; if (made.dress(8) > 0) setTimeout(dressSome, 0); };
      dressSome();
    } catch (error) {
      console.warn('Campus students are off: the walking network could not be loaded. The campus itself is unaffected.', error);
    }
  }

  return {
    start,
    // The visitor has started exploring: students may be seen from now on
    show() { shown = true; population?.setVisible(true); },
    // One frame of exploring. player: { x, y, z } while walking, or null in the map view
    update(dt, player) { population?.update(dt, { player, viewpoint: camera.position, time: clock.seconds, rate: clock.rate }); },
    // The player has just moved (walk-controls.js): bumping into students. -> { x, z } to push the player back by
    contact(player, before, dt, running) { return population ? population.contact(player, before, dt, running) : null; },
    get population() { return population; },
    // Development: take everyone away and make a new population of this size (a number or a preset name)
    restart(value) { wanted = number(value); return latest ? start(latest, positionOf) : null; },
  };
}
