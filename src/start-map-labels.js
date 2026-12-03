// The names on the starting map (ui/start-map.js), from what the game
// already loads: the named buildings and outdoor places of discovery-places.js
// (USC's records and the saved map), the parks and plazas on the map, and the
// street names in roads.geojson and paths.geojson. No outside map service.
import { project } from './projection.js';

// Residence halls and apartments, by name (shown in their own color)
const RESIDENCE = /residen|apartment|tower\b|honors college|gardens|new north|annenberg house|marks hall|webb|pardee tower|nemirovsky|mcmorrow|cowlings|irani|priam|turing|tuscany|sorbonne|troy hall|the moon|villas|gateway|icon plaza/i;
// Street kinds worth naming, most important first
const STREET_RANK = { primary: 4, secondary: 4, tertiary: 3, residential: 2, unclassified: 2, pedestrian: 3, footway: 1, path: 1, service: 0 };

// Statue bases and the like are named for the statue: "Tommy Trojan (pedestal)" -> "Tommy Trojan"
export const cleanName = (name) => String(name).replace(/\s*\((pedestal|base)\)$/i, '');
const lines = (geometry) => (geometry.type === 'LineString' ? [geometry.coordinates] : geometry.type === 'MultiLineString' ? geometry.coordinates : []);
const rings = (geometry) => (geometry.type === 'Polygon' ? [geometry.coordinates[0]] : geometry.type === 'MultiPolygon' ? geometry.coordinates.map((p) => p[0]) : []);

// The middle of a ring (by area) and its area
function centroid(ring) {
  let a = 0, cx = 0, cz = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const p = ring[j], q = ring[i], f = p.x * q.z - q.x * p.z;
    a += f; cx += (p.x + q.x) * f; cz += (p.z + q.z) * f;
  }
  if (Math.abs(a) < 1e-6) return { x: ring[0].x, z: ring[0].z, area: 0 };
  return { x: cx / (3 * a), z: cz / (3 * a), area: Math.abs(a) / 2 };
}

// places: from discovery-places.js; outlines: [{ id, rings, minimap? }]; mapFiles: { 'roads.geojson': features, ... }
// -> { places: [{ text, x, z, kind, rank, area }], streets: [{ text, rank, parts: [[{x, z}]] }] }
export function buildStartLabels({ places, outlines, mapFiles }) {
  const byId = new Map(outlines.map((o) => [o.id, o.minimap ?? o.rings]));
  const out = [], named = new Set();
  for (const place of places) {
    if (place.circle) { out.push({ text: place.name, x: place.circle.x, z: place.circle.z, kind: 'area', rank: 6, area: Math.PI * place.circle.radius ** 2, major: true }); named.add(place.name); continue; }
    if (place.ring) { const c = centroid(place.ring); out.push({ text: place.name, x: c.x, z: c.z, kind: 'area', rank: 4, area: c.area }); named.add(place.name); continue; }
    const shapes = byId.get(place.id);
    if (!shapes?.length) continue;
    const biggest = shapes.map(centroid).sort((a, b) => b.area - a.area)[0];
    const residence = RESIDENCE.test(place.name);
    out.push({ text: cleanName(place.name), x: biggest.x, z: biggest.z, kind: residence ? 'residence' : 'building', landmark: !!place.landmark, rank: (place.landmark ? 3 : 1) + (residence ? 1 : 0) + Math.min(2, biggest.area / 3000), area: biggest.area, id: place.id });
    named.add(place.name);
  }
  // Other named parks, fields and plazas on the map
  for (const file of ['green.geojson', 'plazas.geojson']) {
    for (const f of mapFiles[file] ?? []) {
      const name = f.properties?.name;
      if (!name || named.has(name)) continue;
      const shape = rings(f.geometry).map((r) => centroid(r.map(([lon, lat]) => project(lon, lat)))).sort((a, b) => b.area - a.area)[0];
      if (!shape || shape.area < 300) continue;
      out.push({ text: name, x: shape.x, z: shape.z, kind: 'area', rank: name === 'Exposition Park' ? 6 : 3.5, area: shape.area, major: name === 'Exposition Park' });
      named.add(name);
    }
  }
  // Streets: every named way, grouped by name (the label goes on the longest stretch in view)
  const streets = new Map();
  for (const file of ['roads.geojson', 'paths.geojson']) {
    for (const f of mapFiles[file] ?? []) {
      const name = f.properties?.name;
      if (!name || /[^\x00-\x7F]/.test(name)) continue; // names in other languages left off
      const rank = STREET_RANK[f.properties.highway] ?? 1;
      if (!streets.has(name)) streets.set(name, { text: name.replace(/^(South|West|North|East) /, ''), rank, parts: [] });
      const street = streets.get(name);
      street.rank = Math.max(street.rank, rank);
      for (const line of lines(f.geometry)) street.parts.push(line.map(([lon, lat]) => project(lon, lat)));
    }
  }
  return { places: out, streets: [...streets.values()] };
}
