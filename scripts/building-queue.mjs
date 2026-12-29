// The order for going over the campus building by building (.claude/agents/):
// the Coliseum first, then the University Park campus from south to north.
//   node scripts/building-queue.mjs          the queue, with what has been done
//   node scripts/building-queue.mjs --next 5 the ids of the next few
// Only campus counts: the block inside Exposition Boulevard, Vermont Avenue,
// Jefferson Boulevard and Figueroa Street, and the Coliseum. USC Village, the
// museums, fraternity row and USC's housing in the neighborhood are left out.
// Progress is kept in reference/building-progress.json (git-ignored):
//   { "usc/WPH": { "tier": "UPGRADE", "status": "done", "note": "" } }
// Needs reference/building-data/ (node scripts/dump-building.mjs --all).
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readData } from './nav/world.mjs';
import { project } from '../src/projection.js';

const REF = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'reference');
const roads = (await readData('roads.geojson')).features;
const street = (pattern) => roads.filter((f) => pattern.test(f.properties.name ?? '') && f.geometry.type === 'LineString').map((f) => f.geometry.coordinates.map(([lon, lat]) => project(lon, lat)));
// Where two streets meet: the closest pair of points on them
function corner(a, b) {
  let best = { d: Infinity };
  for (const p of a.flat()) for (const q of b.flat()) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < best.d) best = { d, x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }; }
  if (best.d > 40) throw new Error('two boundary streets do not meet in roads.geojson');
  return best;
}
const [expo, vermont, jefferson, figueroa] = [/Exposition Boulevard$/, /^South Vermont Avenue$/, /^West Jefferson Boulevard$/, /^South Figueroa Street$/].map(street);
const campus = [corner(expo, vermont), corner(vermont, jefferson), corner(jefferson, figueroa), corner(figueroa, expo)];
const inside = (x, z) => campus.reduce((hit, a, i) => { const b = campus[(i + 3) % 4]; return a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x ? !hit : hit; }, false);

const folder = path.join(REF, 'building-data');
const all = await Promise.all((await readdir(folder)).map(async (f) => JSON.parse(await readFile(path.join(folder, f), 'utf8'))));
const progress = JSON.parse(await readFile(path.join(REF, 'building-progress.json'), 'utf8').catch(() => '{}'));
const queue = [];
for (const b of all) {
  const ring = b.footprint.map(([outer]) => outer).sort((p, q) => q.length - p.length)[0];
  const x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const first = b.id === 'usc/CLS';
  if (!first && (!inside(x, z) || !(b.id.startsWith('usc/') || b.drawnBy !== 'automatic'))) continue;
  queue.push({ id: b.id, name: b.shortName ?? b.name, drawnBy: b.drawnBy, south: first ? Infinity : z, ...progress[b.id] });
}
queue.sort((a, b) => b.south - a.south);

const next = process.argv.indexOf('--next');
const left = queue.filter((b) => !b.status);
if (next > 0) console.log(left.slice(0, Number(process.argv[next + 1]) || 5).map((b) => b.id).join(' '));
else {
  queue.forEach((b, i) => console.log(`${String(i + 1).padStart(3)}  ${b.id.padEnd(15)} ${(b.status ?? '').padEnd(8)} ${(b.tier ?? '').padEnd(8)} ${b.drawnBy.padEnd(15)} ${b.name ?? ''}`));
  console.log(`${queue.length} buildings, ${left.length} to go`);
}
