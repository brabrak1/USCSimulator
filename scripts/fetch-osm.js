// One-time download of campus data from OpenStreetMap (via the Overpass API).
// Run with:  npm run fetch-osm
// Saves one GeoJSON file per layer into public/data/.
import { mkdir, writeFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import osmtogeojson from 'osmtogeojson';
import { BBOX } from '../src/config.js';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const OUT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data');
const PAUSE_MS = 3000; // pause between layers, to be polite to the free server
const MAX_TRIES = 5;

const bbox = `${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east}`;
const isArea = (g) => g.type === 'Polygon' || g.type === 'MultiPolygon';
const isLine = (g) => g.type === 'LineString' || g.type === 'MultiLineString';
const oneOf = (value, list) => list.includes(value);

// Each layer: the Overpass statements to run, and a filter that keeps only
// the features we asked for (Overpass also returns helper pieces of relations).
const LAYERS = [
  {
    file: 'buildings.geojson',
    query: ['way["building"]', 'relation["building"]'],
    keep: (p, g) => p.building && isArea(g),
  },
  {
    // Pieces of a building with their own height (towers, wings)
    file: 'building-parts.geojson',
    query: ['way["building:part"]', 'relation["building:part"]'],
    keep: (p, g) => p['building:part'] && p['building:part'] !== 'no' && isArea(g),
  },
  {
    file: 'roads.geojson',
    query: ['way["highway"~"^(primary|secondary|tertiary|residential|service)$"]'],
    keep: (p, g) => oneOf(p.highway, ['primary', 'secondary', 'tertiary', 'residential', 'service']) && isLine(g),
  },
  {
    file: 'paths.geojson',
    query: ['way["highway"~"^(footway|pedestrian|path|cycleway|steps)$"]'],
    keep: (p, g) => oneOf(p.highway, ['footway', 'pedestrian', 'path', 'cycleway', 'steps']) && isLine(g),
  },
  {
    file: 'green.geojson',
    query: [
      'way["landuse"="grass"]', 'relation["landuse"="grass"]',
      'way["leisure"~"^(park|garden|pitch)$"]', 'relation["leisure"~"^(park|garden|pitch)$"]',
      'way["natural"="wood"]', 'relation["natural"="wood"]',
    ],
    keep: (p, g) =>
      (p.landuse === 'grass' || oneOf(p.leisure, ['park', 'garden', 'pitch']) || p.natural === 'wood') && isArea(g),
  },
  {
    file: 'plazas.geojson',
    query: [
      'way["area:highway"]', 'relation["area:highway"]',
      'way["place"="square"]', 'relation["place"="square"]',
      'way["highway"="pedestrian"]["area"="yes"]', 'relation["highway"="pedestrian"]',
    ],
    keep: (p, g) => (p['area:highway'] || p.place === 'square' || p.highway === 'pedestrian') && isArea(g),
  },
  {
    file: 'trees.geojson',
    query: ['node["natural"="tree"]'],
    keep: (p, g) => p.natural === 'tree' && g.type === 'Point',
  },
  {
    file: 'water.geojson',
    query: [
      'way["natural"="water"]', 'relation["natural"="water"]',
      'node["amenity"="fountain"]', 'way["amenity"="fountain"]', 'relation["amenity"="fountain"]',
    ],
    keep: (p, g) => (p.natural === 'water' && isArea(g)) || p.amenity === 'fountain',
  },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function buildQuery(statements) {
  const body = statements.map((s) => `  ${s}(${bbox});`).join('\n');
  // "out body" = the items with tags; ">; out skel" = the points that shape them
  return `[out:json][timeout:90];\n(\n${body}\n);\nout body;\n>;\nout skel qt;`;
}

async function fetchOverpass(query, label) {
  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    let problem;
    try {
      const res = await fetch(OVERPASS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'osm-campus-model-script/1.0',
        },
        body: 'data=' + encodeURIComponent(query),
      });
      const text = await res.text();
      if (res.ok && text.trimStart().startsWith('{')) {
        const json = JSON.parse(text);
        // Overpass reports timeouts inside a "remark" on an otherwise OK reply
        if (!json.remark || !/error|timed out/i.test(json.remark)) return json;
        problem = json.remark;
      } else {
        problem = `HTTP ${res.status}`;
      }
    } catch (err) {
      problem = err.message;
    }
    if (attempt === MAX_TRIES) throw new Error(`${label}: gave up after ${MAX_TRIES} tries (${problem})`);
    const wait = 10000 * attempt;
    console.log(`  ${label}: Overpass busy (${problem}). Retrying in ${wait / 1000}s...`);
    await sleep(wait);
  }
}

function round(coords) {
  // 7 decimals is about 1 cm; keeps files small
  return typeof coords[0] === 'number' ? coords.map((n) => Math.round(n * 1e7) / 1e7) : coords.map(round);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  console.log(`Bounding box (S,W,N,E): ${bbox}\n`);
  const counts = [];

  // To re-download only some layers, name them:
  //   npm run fetch-osm -- building-parts.geojson
  const wanted = process.argv.slice(2);
  const layers = wanted.length ? LAYERS.filter((layer) => wanted.includes(layer.file)) : LAYERS;
  if (!layers.length) throw new Error(`No such layer. Choose from: ${LAYERS.map((l) => l.file).join(', ')}`);

  for (const [i, layer] of layers.entries()) {
    if (i > 0) await sleep(PAUSE_MS);
    console.log(`Fetching ${layer.file}...`);
    const osm = await fetchOverpass(buildQuery(layer.query), layer.file);
    const geojson = osmtogeojson(osm, { flatProperties: true });
    const features = geojson.features
      .filter((f) => f.geometry && layer.keep(f.properties, f.geometry))
      .map((f) => ({
        type: 'Feature',
        id: f.id, // e.g. "way/123456"
        properties: f.properties,
        geometry: { type: f.geometry.type, coordinates: round(f.geometry.coordinates) },
      }));
    const out = { type: 'FeatureCollection', features };
    await writeFile(path.join(OUT_DIR, layer.file), JSON.stringify(out));
    counts.push([layer.file, features.length]);
  }

  console.log('\nItems per layer:');
  for (const [file, n] of counts) console.log(`  ${file.padEnd(20)} ${String(n).padStart(6)}`);

  let total = 0;
  for (const file of await readdir(OUT_DIR)) total += (await stat(path.join(OUT_DIR, file))).size;
  console.log(`\nTotal size of public/data/: ${(total / 1024 / 1024).toFixed(2)} MB`);
}

main().catch((err) => {
  console.error('\nFailed:', err.message);
  process.exit(1);
});
