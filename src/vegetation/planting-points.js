// Works out where the 3D shrubs and flowers go inside planting beds.
// No drawing happens here, so the rules can be checked on their own.
import { seededRandom } from './tree-data.js';
import { pointInRing, distanceToRing } from './polygon-math.js';

// True if (x, z) is inside the polygon ([outer, ...holes]), outside its
// holes, and at least `margin` meters from every edge.
export function insideWithMargin(x, z, polygon, margin) {
  if (!pointInRing(x, z, polygon[0])) return false;
  for (let i = 1; i < polygon.length; i++) if (pointInRing(x, z, polygon[i])) return false;
  for (const ring of polygon) if (distanceToRing(x, z, ring) < margin) return false;
  return true;
}

// Plant positions inside one bed: a grid with each point nudged a little.
// The nudges depend only on the bed's ID and the grid square, so the result
// is the same on every load.
export function scatterInPolygon(id, polygon, spacing, margin) {
  const outer = polygon[0];
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const p of outer) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
  }
  const points = [];
  for (let i = Math.floor(minX / spacing); i <= Math.ceil(maxX / spacing); i++) {
    for (let j = Math.floor(minZ / spacing); j <= Math.ceil(maxZ / spacing); j++) {
      const random = seededRandom(`${id}:${i}:${j}`);
      const x = (i + 0.15 + random() * 0.7) * spacing;
      const z = (j + 0.15 + random() * 0.7) * spacing;
      if (insideWithMargin(x, z, polygon, margin)) points.push({ x, z, random });
    }
  }
  return points;
}
