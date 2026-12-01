// One-time download of USC Facilities Planning & Management GIS layers
// (building footprints, trees, fountains, landscape areas).
// Run with:  npm run fetch-usc-gis
// Saves GeoJSON files into public/data/. Source: fpmgis.usc.edu
import { mkdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BBOX } from '../src/config.js';

const BASE = 'https://fpmgis.usc.edu/server/rest/services/USC_FPM';
const OUT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data');
const PAGE_SIZE = 1000; // records per request
const PAUSE_MS = 1500; // pause between requests, to be polite
const MAX_TRIES = 4;
const FEET_TO_METERS = 0.3048;

const clean = (value) => (value === null || value === '' || value === '<Null>' ? undefined : value);

const LAYERS = [
  {
    service: 'Building',
    file: 'usc-buildings.geojson',
    fields: ['BLD_CODE', 'BLDG_NAME', 'BldgFlrInt', 'HeightCalc', 'USCBuildingCategory', 'DisplayAsBuilding', 'SITE', 'YEAR_DEMO', 'YEAR_SOLD'],
    // Skip things that are not standing buildings
    skip: (a) =>
      a.YEAR_DEMO || a.SITE === 'DEMO' ? 'demolished'
      : a.DisplayAsBuilding === 'NO' ? 'not shown as a building'
      : ['Field', 'Gate'].includes(a.USCBuildingCategory) ? `category ${a.USCBuildingCategory}`
      : null,
    properties: (a) => ({
      code: clean(a.BLD_CODE),
      name: clean(a.BLDG_NAME),
      floors: a.BldgFlrInt || undefined,
      // USC's HeightCalc is in feet (it is always floors x 12 ft)
      height: a.HeightCalc ? Math.round(a.HeightCalc * FEET_TO_METERS * 10) / 10 : undefined,
      category: clean(a.USCBuildingCategory),
    }),
  },
  {
    service: 'Tree',
    file: 'usc-trees.geojson',
    fields: ['COMMONNAME', 'BOTANICALN', 'HEIGHT', 'DBH'],
    properties: (a) => ({
      name: clean(a.COMMONNAME),
      species: clean(a.BOTANICALN),
      height: clean(a.HEIGHT), // as recorded by USC (a size range in feet)
      trunk: clean(a.DBH), // trunk diameter as recorded by USC
    }),
  },
  {
    service: 'Fountain',
    file: 'usc-fountains.geojson',
    fields: ['NAME', 'DEMOLISHED', 'OPERATIONAL'],
    skip: (a) => (/^y/i.test(a.DEMOLISHED || '') ? 'demolished' : null),
    properties: (a) => ({ name: clean(a.NAME), operational: clean(a.OPERATIONAL) }),
  },
  {
    service: 'LandscapeArea',
    file: 'usc-landscape.geojson',
    fields: ['TYPE', 'PLANT_LEVEL'],
    properties: (a) => ({ type: clean(a.TYPE), plantLevel: clean(a.PLANT_LEVEL) }),
  },
  {
    // One point per door, as surveyed by USC. Used by the navigation network
    // (src/nav/), never drawn. `level` is the floor the door opens onto
    // ("1" = ground floor); `note` marks doors not meant for arriving
    // (emergency exits, staff-only, storage, utility).
    service: 'BuildingEntrance',
    file: 'usc-entrances.geojson',
    fields: ['TYPE', 'BLD_CODE', 'ACCESS_LVL', 'WHEEL_CHAIR_ACCESS', 'NOTE'],
    properties: (a) => ({
      code: clean(a.BLD_CODE),
      level: clean(a.ACCESS_LVL),
      door: clean(a.TYPE), // AUTO or MANUAL
      wheelchair: clean(a.WHEEL_CHAIR_ACCESS),
      note: clean(a.NOTE),
    }),
  },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const round = (n) => Math.round(n * 1e7) / 1e7; // about 1 cm

async function fetchJson(url, label) {
  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    let problem;
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'campus-model-script/1.0' } });
      const text = await res.text();
      if (res.ok && text.trimStart().startsWith('{')) {
        const json = JSON.parse(text);
        if (!json.error) return json;
        problem = json.error.message;
      } else {
        problem = `HTTP ${res.status}`;
      }
    } catch (err) {
      problem = err.message;
    }
    if (attempt === MAX_TRIES) throw new Error(`${label}: gave up after ${MAX_TRIES} tries (${problem})`);
    console.log(`  ${label}: server busy (${problem}). Retrying in ${5 * attempt}s...`);
    await sleep(5000 * attempt);
  }
}

// Signed area of a ring; Esri outer rings are clockwise (negative here)
function ringArea(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return sum / 2;
}

function pointInRing([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Esri geometry -> GeoJSON geometry
function toGeoJsonGeometry(geometry) {
  if (!geometry) return null;
  if ('x' in geometry) return { type: 'Point', coordinates: [round(geometry.x), round(geometry.y)] };
  if (!geometry.rings) return null;
  const rings = geometry.rings.map((ring) => ring.map(([x, y]) => [round(x), round(y)]));
  const outers = rings.filter((ring) => ringArea(ring) < 0).map((ring) => [ring]);
  const holes = rings.filter((ring) => ringArea(ring) >= 0);
  if (!outers.length) return null;
  for (const hole of holes) {
    const owner = outers.find((polygon) => pointInRing(hole[0], polygon[0])) ?? outers[0];
    owner.push(hole);
  }
  return outers.length === 1
    ? { type: 'Polygon', coordinates: outers[0] }
    : { type: 'MultiPolygon', coordinates: outers };
}

async function fetchLayer(layer) {
  const features = [];
  const skipped = {};
  for (let offset = 0; ; offset += PAGE_SIZE) {
    if (offset > 0) await sleep(PAUSE_MS);
    const params = new URLSearchParams({
      where: '1=1',
      geometry: `${BBOX.west},${BBOX.south},${BBOX.east},${BBOX.north}`,
      geometryType: 'esriGeometryEnvelope',
      inSR: '4326',
      spatialRel: 'esriSpatialRelIntersects',
      outFields: ['OBJECTID', ...layer.fields].join(','),
      outSR: '4326', // plain latitude / longitude
      orderByFields: 'OBJECTID',
      resultOffset: String(offset),
      resultRecordCount: String(PAGE_SIZE),
      f: 'json',
    });
    const page = await fetchJson(`${BASE}/${layer.service}/FeatureServer/0/query?${params}`, layer.file);
    for (const item of page.features) {
      const reason = layer.skip?.(item.attributes);
      if (reason) {
        skipped[reason] = (skipped[reason] || 0) + 1;
        continue;
      }
      const geometry = toGeoJsonGeometry(item.geometry);
      if (!geometry) continue;
      features.push({
        type: 'Feature',
        id: `usc/${layer.service}/${item.attributes.OBJECTID}`,
        properties: JSON.parse(JSON.stringify(layer.properties(item.attributes))), // drops empty values
        geometry,
      });
    }
    console.log(`  ${layer.file}: got ${page.features.length} records (offset ${offset})`);
    if (page.features.length < PAGE_SIZE && !page.exceededTransferLimit) break;
  }
  return { features, skipped };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const summary = [];
  // To refresh only some files, name them: npm run fetch-usc-gis -- usc-entrances.geojson
  const only = process.argv.slice(2);
  const wanted = only.length ? LAYERS.filter((layer) => only.includes(layer.file)) : LAYERS;
  for (const [i, layer] of wanted.entries()) {
    if (i > 0) await sleep(PAUSE_MS);
    console.log(`Fetching ${layer.file}...`);
    const { features, skipped } = await fetchLayer(layer);
    const file = path.join(OUT_DIR, layer.file);
    await writeFile(file, JSON.stringify({ type: 'FeatureCollection', features }));
    summary.push([layer.file, features.length, (await stat(file)).size, skipped]);
  }
  console.log('\nItems per layer:');
  for (const [file, count, size, skipped] of summary) {
    const notes = Object.entries(skipped).map(([reason, n]) => `${n} ${reason}`).join(', ');
    console.log(`  ${file.padEnd(24)} ${String(count).padStart(5)}  ${(size / 1024).toFixed(0).padStart(5)} KB${notes ? `  (skipped: ${notes})` : ''}`);
  }
}

main().catch((err) => {
  console.error('\nFailed:', err.message);
  process.exit(1);
});
