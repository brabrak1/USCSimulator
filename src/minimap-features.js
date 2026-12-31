// What the corner map draws, taken from the saved map files with the game's
// own projection (no outside map service): lawns, plazas, water, roads,
// paths, and building outlines, in scene meters, each with a bounding box so
// only what is near gets drawn.
import { project } from './projection.js';
import { WAY_WIDTH } from './config.js';

const rings = (geometry) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []);
const lines = (geometry) => (geometry.type === 'LineString' ? [geometry.coordinates] : geometry.type === 'MultiLineString' ? geometry.coordinates : []);
const flat = (points) => { const out = new Float32Array(points.length * 2); points.forEach((p, i) => { out[i * 2] = p.x; out[i * 2 + 1] = p.z; }); return out; };
function boxed(shape) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const part of shape.parts) for (let i = 0; i < part.length; i += 2) { x0 = Math.min(x0, part[i]); x1 = Math.max(x1, part[i]); z0 = Math.min(z0, part[i + 1]); z1 = Math.max(z1, part[i + 1]); }
  return { ...shape, x0, x1, z0, z1 };
}
const areas = (features) => features.flatMap((f) => rings(f.geometry).map((polygon) => boxed({ parts: polygon.map((ring) => flat(ring.map(([lon, lat]) => project(lon, lat)))) })));
const ways = (features) => features.flatMap((f) => lines(f.geometry).map((line) => boxed({ width: WAY_WIDTH[f.properties.highway] ?? 3, parts: [flat(line.map(([lon, lat]) => project(lon, lat)))] })));

// One mark for the doors of a building that are side by side
const MERGE = 7; // meters
function spread(entrances) {
  const kept = [];
  for (const e of entrances) if (!kept.some((k) => k.id === e.id && Math.hypot(k.x - e.x, k.z - e.z) < MERGE)) kept.push(e);
  return kept;
}

// entrances: [{ id, x, z }], where one can go in
// mapFiles: { 'green.geojson': features, ... }; outlines: [{ id, rings: [[{x, z}]] }] from the loaded campus
export function buildMinimapFeatures({ mapFiles, outlines, entrances = [] }) {
  return {
    entrances: spread(entrances),
    lawns: areas(mapFiles['green.geojson'] ?? []),
    plazas: areas(mapFiles['plazas.geojson'] ?? []),
    water: areas(mapFiles['water.geojson'] ?? []),
    roads: ways(mapFiles['roads.geojson'] ?? []),
    paths: ways(mapFiles['paths.geojson'] ?? []),
    // Furniture and other small things are left off; a building's rings are filled together (courtyards stay open)
    // A landmark may give its own plan for the map (the Coliseum: its outside
    // edge, not the walls of its tunnels); otherwise rings that are only
    // overhead (a lintel) or low (a rail) are left off
    buildings: outlines.filter((o) => !String(o.id).startsWith('furniture/')).map((o) => boxed({ parts: (o.minimap ?? o.rings.filter((r) => !(r.y0 > 2) && !(r.y1 < 1.2))).map(flat) })).filter((b) => b.parts.length),
  };
}
