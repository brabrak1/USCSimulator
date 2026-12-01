// Low 3D plants inside USC's "Shrubs" and "Flowers" beds. Only those two
// categories get 3D plants; lawns, ground cover, mulch, and dirt stay flat.
import * as THREE from 'three';
import { VEGETATION, FLOWER_COLORS } from '../config.js';
import { loadLandscape } from './landscape.js';
import { scatterInPolygon } from './planting-points.js';
import { seededRandom } from './tree-data.js';
import { createBuildingTest } from './polygon-math.js';
import { createShrubForm } from './tree-forms.js';

const SHRUB_GREENS = ['#4F7A3C', '#5C8A45', '#466F38', '#6A8F4E'];

export async function loadPlanting({ outlines = [], lighting }) {
  const { beds, report: landscapeReport } = await loadLandscape();
  if (landscapeReport.error) throw new Error(`landscape data: ${landscapeReport.error}`);

  const insideBuilding = createBuildingTest(outlines);
  const plants = []; // { x, z, width, height, color, rotation }
  const report = { shrubs: 0, flowers: 0, droppedInBuildings: 0, capped: false };

  for (const bed of beds) {
    const isShrubs = bed.type === 'Shrubs';
    if (!isShrubs && bed.type !== 'Flowers') continue;
    const spacing = isShrubs ? VEGETATION.shrubSpacing : VEGETATION.flowerSpacing;
    const margin = isShrubs ? VEGETATION.shrubEdgeMargin : VEGETATION.flowerEdgeMargin;
    // Each flower bed is planted mostly in one color, like a real massed bed
    const bedColor = FLOWER_COLORS[Math.floor(seededRandom(bed.id)() * FLOWER_COLORS.length)];

    for (const polygon of bed.polygons) {
      for (const point of scatterInPolygon(bed.id, polygon, spacing, margin)) {
        if (insideBuilding(point.x, point.z)) {
          report.droppedInBuildings++;
          continue;
        }
        if (plants.length >= VEGETATION.maxPlants) {
          report.capped = true;
          continue;
        }
        const random = point.random;
        if (isShrubs) {
          const width = 0.9 + random() * 0.9;
          plants.push({ ...point, width, height: 0.55 + random() * 0.6, color: SHRUB_GREENS[Math.floor(random() * SHRUB_GREENS.length)], rotation: random() * 6.28 });
          report.shrubs++;
        } else {
          const blooming = random() < 0.6;
          plants.push({ ...point, width: 0.35 + random() * 0.25, height: 0.2 + random() * 0.15, color: blooming ? bedColor : SHRUB_GREENS[1], rotation: random() * 6.28 });
          report.flowers++;
        }
      }
    }
  }

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
  const mesh = new THREE.InstancedMesh(createShrubForm(), material, Math.max(plants.length, 1));
  mesh.name = 'shrubs and flowers';
  mesh.count = plants.length;

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const color = new THREE.Color();
  plants.forEach((plant, i) => {
    matrix.compose(position.set(plant.x, 0, plant.z), turn.setFromAxisAngle(up, plant.rotation), scale.set(plant.width, plant.height, plant.width));
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.set(plant.color));
  });
  mesh.computeBoundingSphere(); // lets the whole batch be skipped when off screen

  // Low plants receive shadows but don't cast them: their shadows would be
  // tiny, and skipping them keeps every shadow pass cheaper.
  lighting.addShadows(mesh, { cast: false });

  console.log(
    `Planting: ${report.shrubs} shrubs and ${report.flowers} flower clumps placed inside their beds` +
      (report.droppedInBuildings ? `, ${report.droppedInBuildings} left out for being inside a building` : '') +
      (report.capped ? ` (stopped at the cap of ${VEGETATION.maxPlants})` : '')
  );
  return { mesh, report };
}
