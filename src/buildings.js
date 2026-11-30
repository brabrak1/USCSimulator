// Loads building footprints and extrudes them into one merged mesh.
// Also returns each building's outline in scene meters for collision (Phase 3).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { project } from './projection.js';
import { METERS_PER_LEVEL, DEFAULT_BUILDING_HEIGHT } from './config.js';

// Height rules, in priority order (SPEC section 3)
function buildingHeight(feature, overrides) {
  const override = Number(overrides[feature.id]); // keyed like "way/123456"
  if (override > 0) return override;
  const tagged = parseFloat(feature.properties.height); // handles "22.8" and "22.8 m"
  if (tagged > 0) return tagged;
  const levels = parseFloat(feature.properties['building:levels']);
  if (levels > 0) return levels * METERS_PER_LEVEL;
  return DEFAULT_BUILDING_HEIGHT;
}

// One GeoJSON ring ([lon, lat] pairs) -> [{x, z}] in meters, without the
// repeated closing point. Returns null if the ring is too small to be a shape.
function projectRing(ring) {
  const points = ring.map(([lon, lat]) => project(lon, lat));
  const first = points[0];
  const last = points[points.length - 1];
  if (points.length > 1 && first.x === last.x && first.z === last.z) points.pop();
  return points.length >= 3 ? points : null;
}

// Shapes are drawn in a flat x/y plane and later tipped onto the ground,
// so scene z becomes -y here.
const toVec2 = (points) => points.map((p) => new THREE.Vector2(p.x, -p.z));

export async function loadBuildings() {
  const [geojson, overrides] = await Promise.all([
    fetch('/data/buildings.geojson').then((r) => r.json()),
    fetch('/data/heights.json').then((r) => r.json()),
  ]);

  const geometries = [];
  const outlines = []; // { id, height, rings: [[{x, z}, ...], ...] }

  for (const feature of geojson.features) {
    const height = buildingHeight(feature, overrides);
    const osmId = Number(feature.id.split('/')[1]);
    // A building is one polygon, or several (MultiPolygon).
    // In each polygon the first ring is the outer wall; the rest are courtyards.
    const polygons =
      feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
    const outline = { id: feature.id, height, rings: [] };

    for (const polygon of polygons) {
      const outer = projectRing(polygon[0]);
      if (!outer) continue;
      const holes = polygon.slice(1).map(projectRing).filter(Boolean);

      const shape = new THREE.Shape(toVec2(outer));
      for (const hole of holes) shape.holes.push(new THREE.Path(toVec2(hole)));

      const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
      geometry.rotateX(-Math.PI / 2); // tip upright: extrusion now points up (+y)

      // Tag every vertex with its building's OSM ID (for clickable buildings later)
      const count = geometry.attributes.position.count;
      geometry.setAttribute('osmId', new THREE.BufferAttribute(new Uint32Array(count).fill(osmId), 1));
      geometries.push(geometry);

      outline.rings.push(outer, ...holes); // courtyard walls block walking too
    }
    if (outline.rings.length) outlines.push(outline);
  }

  const merged = mergeGeometries(geometries);
  for (const g of geometries) g.dispose();

  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ color: '#E8DCC4' }));
  mesh.name = 'buildings';
  return { mesh, outlines, count: outlines.length };
}
