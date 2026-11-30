// Extrudes building records into one merged mesh, and returns each
// building's outline in scene meters for collision.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadBuildingRecords } from './building-sources.js';

// Shapes are drawn in a flat x/y plane and later tipped onto the ground,
// so scene z becomes -y here.
const toVec2 = (points) => points.map((p) => new THREE.Vector2(p.x, -p.z));

export async function loadBuildings() {
  const records = await loadBuildingRecords();
  const geometries = [];
  const outlines = []; // { id, height, rings: [[{x, z}, ...], ...] }

  records.forEach((record, index) => {
    const outline = { id: record.id, height: record.height, rings: [] };

    // In each polygon the first ring is the outer wall; the rest are courtyards
    for (const [outer, ...holes] of record.polygons) {
      const shape = new THREE.Shape(toVec2(outer));
      for (const hole of holes) shape.holes.push(new THREE.Path(toVec2(hole)));

      const geometry = new THREE.ExtrudeGeometry(shape, { depth: record.height, bevelEnabled: false });
      geometry.rotateX(-Math.PI / 2); // tip upright: extrusion now points up (+y)

      // Tag every vertex with its building's position in the `buildings` list
      // below (for clickable buildings and labels later)
      const count = geometry.attributes.position.count;
      geometry.setAttribute('buildingIndex', new THREE.BufferAttribute(new Uint16Array(count).fill(index), 1));
      geometries.push(geometry);

      outline.rings.push(outer, ...holes); // courtyard walls block walking too
    }
    outlines.push(outline);
  });

  const merged = mergeGeometries(geometries);
  for (const g of geometries) g.dispose();

  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ color: '#E8DCC4' }));
  mesh.name = 'buildings';
  // Look up a building from a vertex's buildingIndex: id, source, code, name, height
  mesh.userData.buildings = records.map(({ id, source, code, name, shortName, height }) => ({
    id, source, code, name, shortName, height,
  }));
  return { mesh, outlines, count: records.length };
}
