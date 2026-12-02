// The places whose names can be announced (SPEC Phase 14), built from what
// the game already knows: building identities (USC code and name), USC's
// surveyed doors, building outlines, and named parks and plazas on the map.
// The hand-edited part is below: better names, areas, and places to skip.
import { project } from './projection.js';
import { LANDMARK_BUILDINGS } from './landmarks/index.js';

// Better names than the records carry, by USC code
const NAMES = {
  DML: 'Doheny Memorial Library', ADM: 'Bovard Administration Building', TCC: 'Ronald Tutor Campus Center',
  DAB: 'Dick Wolf Drama Center', DMC: 'Dr. Joseph Medicine Crow Center', JHH: 'Hubbard Hall', CUB: 'USC Credit Union',
  DCC: 'Davidson Continuing Education Center', LVL: 'Leavey Library', STU: 'Student Union', BKS: 'USC Bookstore',
  THH: 'Taper Hall', VPD: 'Dauterive Hall', JFF: 'Fertitta Hall', ALM: 'Widney Alumni House', HER: 'Heritage Hall',
  EVK: 'Elisabeth von KleinSmid Residence Hall', BSR: 'Birnkrant Residence Hall', GFS: 'Grace Ford Salvatori Hall',
  ACC: 'Leventhal School of Accounting', SKS: 'Sample Hall', CLS: 'Los Angeles Memorial Coliseum',
};
// Not announced: sheds, trailers, and utility buildings nobody goes to see
const SKIP = new Set(['FTO', 'HAS', 'TRF']);
// Named outdoor areas. Parks and plazas come from the saved map by their id;
// `circle` areas have no outline on the map and are drawn round a known point.
const AREAS = [
  { id: 'way/154906727', file: 'green.geojson', name: 'McCarthy Quad' },
  { id: 'way/154906676', file: 'green.geojson', name: 'Alumni Park' },
  { id: 'way/154906798', file: 'green.geojson', name: 'Associates Park' },
  { id: 'way/727000078', file: 'green.geojson', name: 'Great Lawn' },
  { id: 'way/154906721', file: 'green.geojson', name: 'Hutton Park' },
  { id: 'way/79876375', file: 'green.geojson', name: 'Jesse A. Brewer Jr. Park' },
  { id: 'way/172470301', file: 'green.geojson', name: 'Exposition Park Rose Garden' },
  { id: 'way/140790287', file: 'green.geojson', name: 'Dedeaux Field' },
  { id: 'way/442277347', file: 'plazas.geojson', name: 'Hahn Plaza' },
  { id: 'way/175666298', file: 'plazas.geojson', name: 'Pardee Plaza' },
  { id: 'relation/6584129', file: 'plazas.geojson', name: "Queen's Courtyard" },
  { id: 'relation/6584128', file: 'plazas.geojson', name: 'Herbert Plaza' },
  { id: 'relation/6584127', file: 'plazas.geojson', name: 'Bogardus Courtyard' },
  // The Village's central plaza: 55 m round its fountain (the plaza itself has no outline on the map)
  { id: 'area/usc-village', around: 'way/642008252', file: 'water.geojson', radius: 55, name: 'USC Village' },
];
const WALL_STEP = 7; // meters between the points taken along a building's walls

const tidy = (name) => {
  const text = String(name).split(';')[0].replace(/\s+/g, ' ').trim();
  // Records in capitals are put in title case; the rest are left as written
  return text === text.toUpperCase() ? text.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\bUsc\b/g, 'USC') : text;
};
const outer = (geometry) => (geometry.type === 'Polygon' ? geometry.coordinates[0] : geometry.type === 'MultiPolygon' ? geometry.coordinates[0][0] : null);

// buildingList: [{ id, code, name, partOf }]; outlines: [{ id, rings }];
// entrances: features of usc-entrances.geojson; mapFiles: { 'green.geojson': features, ... }
export function buildPlaces({ buildingList, outlines, entrances, mapFiles }) {
  const places = [];
  const doors = new Map();
  for (const feature of entrances) {
    const { code } = feature.properties;
    if (!code) continue;
    if (!doors.has(code)) doors.set(code, []);
    doors.get(code).push(project(...feature.geometry.coordinates));
  }
  const rings = new Map(outlines.map((o) => [o.id, o.rings]));
  for (const b of buildingList) {
    if (!b.name || b.partOf || (b.code && SKIP.has(b.code)) || !rings.has(b.id)) continue;
    const points = [...(doors.get(b.code) ?? [])];
    for (const ring of rings.get(b.id)) {
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i], q = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / WALL_STEP));
        for (let k = 0; k < n; k++) points.push({ x: p.x + ((q.x - p.x) * k) / n, z: p.z + ((q.z - p.z) * k) / n });
      }
    }
    places.push({ id: b.id, name: NAMES[b.code] ?? tidy(b.name), code: b.code ?? null, landmark: !!LANDMARK_BUILDINGS[b.id], points });
  }
  for (const area of AREAS) {
    const feature = (mapFiles[area.file] ?? []).find((f) => String(f.id) === (area.around ?? area.id));
    const ring = feature && outer(feature.geometry)?.map(([lon, lat]) => project(lon, lat));
    if (!ring) continue; // not in the saved map: left out rather than guessed
    if (area.radius) {
      const x = ring.reduce((s, p) => s + p.x, 0) / ring.length, z = ring.reduce((s, p) => s + p.z, 0) / ring.length;
      places.push({ id: area.id, name: area.name, circle: { x, z, radius: area.radius } });
    } else places.push({ id: area.id, name: area.name, ring });
  }
  return places;
}
