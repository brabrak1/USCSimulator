// Writes one small, readable JSON file per building for the building-researcher
// agent (.claude/agents/), which cannot search the one-line files in public/data.
//   node scripts/dump-building.mjs usc/WPH [more ids]   those buildings
//   node scripts/dump-building.mjs --all                every building
// Files go to reference/building-data/ (git-ignored): usc/WPH -> usc-WPH.json.
// Heights and outlines come from the game's own code (nav/world.mjs), so they
// are what is drawn. Run it again after changing buildings or map data.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWorld, readData } from './nav/world.mjs';
import { projectRing } from '../src/projection.js';
import { FACADES } from '../src/facade-profiles.js';
import { LANDMARK_BUILDINGS } from '../src/landmarks/index.js';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'reference', 'building-data');
const NEIGHBORS = 8, WITHIN = 80; // the nearest few, up to this many meters away

const args = process.argv.slice(2);
if (!args.length) { console.error('Usage: node scripts/dump-building.mjs <record id>... | --all'); process.exit(1); }

const world = await loadWorld();
const survey = (await readData('survey-buildings.json')).buildings;
const heightsFile = await readData('heights.json');
const { accessPoints } = await readData('nav.json');
const raw = new Map();
for (const f of (await readData('buildings.geojson')).features) raw.set(f.id, f);
for (const f of (await readData('usc-buildings.geojson')).features) raw.set(`usc/${f.properties.code}`, f);
const drawn = new Map(world.buildings.map((b) => [b.id, b])); // heights after landmarks have corrected them
const hosts = world.records.filter((r) => !r.renderOnly);

const round = (n) => Math.round(n * 100) / 100;
const points = (ring) => ring.map((p) => [round(p.x), round(p.z)]);
const heightOf = (record) => drawn.get(record.id)?.height ?? record.height;

function pointToRing(p, ring) {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j], b = ring[i], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz;
    const t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l)) : 0;
    best = Math.min(best, Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz));
  }
  return best;
}
// Shortest gap between two buildings' outer walls
function gap(a, b) {
  let best = Infinity;
  for (const [p] of a.polygons) for (const [q] of b.polygons) {
    for (const v of p) best = Math.min(best, pointToRing(v, q));
    for (const v of q) best = Math.min(best, pointToRing(v, p));
  }
  return best;
}
// The outline's convex hull (Andrew's monotone chain)
function hull(all) {
  const sorted = [...all].sort((a, b) => a.x - b.x || a.z - b.z);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length > 1) {
        const a = out[out.length - 2], b = out[out.length - 1];
        if ((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}
// The smallest rectangle round the outline: true width and depth of a turned
// building. It always lies along one side of the hull, not of the outline
// itself: a fluted wall's own edges can all be slightly askew.
function rectangle(record) {
  const all = hull(record.polygons.flatMap(([outer]) => outer));
  let best = null;
  for (let i = 0, j = all.length - 1; i < all.length; j = i++) {
    const angle = Math.atan2(all[i].z - all[j].z, all[i].x - all[j].x), c = Math.cos(angle), s = Math.sin(angle);
    const u = all.map((p) => p.x * c + p.z * s), v = all.map((p) => p.z * c - p.x * s);
    const w = Math.max(...u) - Math.min(...u), d = Math.max(...v) - Math.min(...v);
    if (!best || w * d < best.area) best = { area: w * d, long: round(Math.max(w, d)), short: round(Math.min(w, d)) };
  }
  return { long: best.long, short: best.short };
}
const area = (ring) => Math.abs(ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + p.x * q.z - q.x * p.z; }, 0)) / 2;

function heightSource(record) {
  if (LANDMARK_BUILDINGS[record.id]) return 'landmark builder (or the record, if the builder returns none)';
  if (heightsFile[record.id]) return 'heights.json';
  if (record.heightFrom) return `OpenStreetMap height of ${record.heightFrom}`;
  return record.source === 'usc' ? 'usc-buildings.geojson (height or floors)' : 'OpenStreetMap tags, or the default';
}

function describe(record) {
  const feature = raw.get(record.id);
  const geometry = feature && (feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates);
  const near = hosts.filter((r) => r !== record)
    .map((r) => ({ r, gap: gap(record, r) })).filter((n) => n.gap <= WITHIN)
    .sort((a, b) => a.gap - b.gap).slice(0, NEIGHBORS);
  return {
    id: record.id, name: record.name ?? null, shortName: record.shortName ?? null, source: record.source,
    units: 'scene meters: [x east, z south]; heights above y = 0',
    drawnBy: LANDMARK_BUILDINGS[record.id] ? 'landmark' : FACADES[record.id] ? 'facade profile' : 'automatic',
    drawnHeight: round(heightOf(record)), heightSource: heightSource(record),
    dataFields: feature?.properties ?? null, osmTags: record.osmTags ?? null,
    smallestRectangle: rectangle(record), outerArea: round(record.polygons.reduce((sum, [outer]) => sum + area(outer), 0)),
    // First ring of each polygon is the outer wall, the rest are courtyards
    footprint: record.polygons.map((rings) => rings.map(points)),
    sourceFootprint: geometry?.map((rings) => rings.map(projectRing).filter(Boolean).map(points)) ?? null,
    parts: world.records.filter((r) => r.partOf === record.id).map((r) => ({ id: r.id, minHeight: r.minHeight ?? 0, height: r.height, footprint: r.polygons.map((rings) => rings.map(points)) })),
    entrances: accessPoints.filter((p) => p.building === record.id).map((p) => ({ id: p.id, at: [round(p.x), round(p.z)], level: p.level ?? null, note: p.note ?? null })),
    facadeProfile: FACADES[record.id] ?? null,
    lidar: survey[record.id] ?? null,
    neighbors: near.map(({ r, gap: g }) => ({ id: r.id, name: r.shortName ?? r.name ?? null, gap: round(g), height: round(heightOf(r)) })),
  };
}

// Indented, but with each [x, z] on one line, so it can be read in pages
const text = (value) => `${JSON.stringify(value, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, '[$1, $2]')}\n`;

const wanted = args.includes('--all') ? hosts : args.map((id) => hosts.find((r) => r.id === id) ?? id);
const unknown = wanted.filter((r) => typeof r === 'string');
if (unknown.length) { console.error(`No building with this id: ${unknown.join(', ')}`); process.exit(1); }
await mkdir(OUT, { recursive: true });
await Promise.all(wanted.map((record) => writeFile(path.join(OUT, `${record.id.replaceAll('/', '-')}.json`), text(describe(record)))));
console.log(`${wanted.length} building file${wanted.length === 1 ? '' : 's'} written to reference/building-data/`);
