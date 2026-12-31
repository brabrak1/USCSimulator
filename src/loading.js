// Loads the whole campus in one coordinated pass and reports real progress.
// Nothing is shown to the visitor until everything here has finished (or has
// been skipped because it is optional and failed).
//   required: ground, buildings (and the collision built from them)
//   optional: fountains, Village furniture, statues, trees, shrubs and flowers
// Independent parts load at the same time; trees and planting wait for the
// buildings, because nothing may be planted inside a building.
import { loadBuildings } from './buildings.js';
import { loadGround, addGrassVariation } from './ground.js';
import { createColiseumGroundMask } from './coliseum-ground.js';
import { loadTrees } from './trees.js';
import { loadPlanting } from './vegetation/planting.js';
import { loadStatues } from './landmarks/statues.js';
import { loadFountains } from './fountains.js';
import { createFurniture } from './furniture.js';
import { createGrass } from './grass.js';
import { createCollision } from './controls/collision.js';
import { createWalkSurfaces } from './player/walk-surfaces.js';
import { PLAYER, START } from './config.js';

const TIMEOUT = 30000; // ms before a stage that never answers is given up on
// Share of the loading bar each stage is worth (they add up to 100)
const WEIGHT = { ground: 18, buildings: 30, extras: 6, statues: 4, trees: 22, planting: 10, warmUp: 10 };

// For testing (development only): ?fail=buildings or ?fail=trees breaks a stage, ?slow=2000 delays each one
const params = new URLSearchParams(import.meta.env.DEV ? window.location.search : '');
const failing = () => (window.__failStages ?? params.get('fail') ?? '').split(','); // read each time, so a retry can succeed
const slow = Number(params.get('slow')) || 0;

function stage(name, work) {
  const run = async () => {
    if (slow) await new Promise((resolve) => setTimeout(resolve, slow));
    if (failing().includes(name)) throw new Error(`"${name}" was made to fail for testing`);
    return work();
  };
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error(`"${name}" took too long to load`)), TIMEOUT));
  return Promise.race([run(), timeout]);
}

function dispose(object) {
  object.traverse((child) => {
    child.geometry?.dispose();
    for (const material of [child.material].flat()) {
      if (!material) continue;
      // Shared textures (made once in main.js) are kept; a part's own are freed
      if (material.map?.userData.owned) material.map.dispose();
      if (material.alphaMap?.userData.owned) material.alphaMap.dispose();
      material.dispose();
    }
  });
}

// Returns the loaded campus. Throws if a required part fails, after removing
// anything it had already added, so a retry starts clean.
export async function loadCampus({ scene, lighting, textures, onProgress }) {
  const added = [];
  let done = 0;
  const add = (object, shadows) => {
    scene.add(object);
    added.push(object);
    if (shadows) lighting.addShadows(object, shadows);
    lighting.addUnlit(object); // lettering and spray carry their own color: dimmed at night
    return object;
  };
  const finished = (name, text) => {
    done += WEIGHT[name];
    onProgress(done / 100, text);
  };
  const optional = (name, text, work) =>
    stage(name, work).catch((error) => {
      console.error(`Optional part "${name}" could not be loaded; the campus is shown without it.`, error);
      return null;
    }).finally(() => finished(name, text));

  try {
    onProgress(0, 'Laying out the campus');
    const [ground, buildings, fountains, statues] = await Promise.all([
      stage('ground', () => loadGround(textures)).then((result) => { finished('ground', 'Raising buildings'); return result; }),
      stage('buildings', () => loadBuildings(textures)).then((result) => { finished('buildings', 'Planting trees'); return result; }),
      optional('extras', null, async () => ({ fountains: await loadFountains(), furniture: createFurniture() })),
      optional('statues', null, () => loadStatues()),
    ]);
    add(ground, { cast: false });
    addGrassVariation(ground);
    add(buildings.mesh, {});
    buildings.finish(); // after the shadow system has prepared the materials
    add(createColiseumGroundMask(buildings.cuts.map((cut) => cut.ring)), null); // the ground round the Coliseum's bowl and every other sunken place
    const outlines = [...buildings.outlines];
    if (fountains) {
      // Only the larger solid pieces cast shadows: every shadow caster is drawn again for each shadow map
      add(fountains.fountains.group, { cast: false });
      add(fountains.furniture.group, { cast: false });
      for (const caster of [fountains.fountains.castsShadow, ...fountains.furniture.castsShadow]) if (caster) caster.castShadow = true;
      outlines.push(...fountains.fountains.outlines, ...fountains.furniture.outlines);
    }
    for (const { object } of statues ?? []) add(object, {});
    const collision = createCollision(outlines);
    const surfaces = createWalkSurfaces([...buildings.walk, ...buildings.cuts], buildings.ceilings, { maxSlope: PLAYER.maxSlope });

    // Grass blades near the camera, only on real lawn. Optional: without them the lawns are simply flat.
    let grass = null;
    try {
      grass = createGrass({ ground, outlines: [...outlines, ...buildings.paved.map((ring) => ({ id: 'paved', rings: [ring] }))] });
      add(grass.mesh, { cast: false });
      grass.finish();
      grass.prepare(START.x, START.z); // the lawns around the starting spot are ready before anything is shown
    } catch (error) {
      console.error('Grass blades could not be prepared; lawns are shown flat.', error);
      grass = null;
    }

    // Fountains and furniture stand in the open; trees only need to avoid buildings
    const [trees, planting] = await Promise.all([
      optional('trees', 'Planting trees', () => loadTrees({ outlines: buildings.outlines, roofs: buildings.roofs, lighting })),
      optional('planting', 'Preparing the first view', () => loadPlanting({ outlines: buildings.outlines, lighting })),
    ]);
    if (trees) add(trees.group);
    if (planting) add(planting.mesh);

    return {
      collision, surfaces, trees, statues: statues ?? [],
      // For the minimap and place names: every building's ground outline and identity
      buildingOutlines: buildings.outlines, buildingList: buildings.mesh.userData.buildings,
      buildingCount: buildings.count,
      updateWater: fountains ? fountains.fountains.update : () => {},
      grass,
      // Called once the first views have been drawn behind the loading screen
      warmedUp() { finished('warmUp', 'Ready'); },
      dispose() { for (const object of added) { scene.remove(object); dispose(object); } },
    };
  } catch (error) {
    for (const object of added) { scene.remove(object); dispose(object); }
    throw error;
  }
}
