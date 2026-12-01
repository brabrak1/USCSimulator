// Makes the navigation data for future campus characters: public/data/nav.json.
// Run with: npm run nav     (add --report for the full lists)
// It reads the saved map files, builds the game's real collision world
// without a browser, walks every connection and door approach with the game's
// own mover, and writes the result. Running it twice gives the same file.
import { writeFile, readFile } from 'node:fs/promises';
import { loadWorld, readData, dataPath } from './nav/world.mjs';
import { buildNavigation } from '../src/nav/build.js';
import { project } from '../src/projection.js';
import * as overrides from '../src/nav/overrides.js';

export async function generate() {
  const world = await loadWorld();
  const features = async (file) => (await readData(file)).features;
  const data = {
    paths: await features('paths.geojson'), roads: await features('roads.geojson'),
    entrances: await features('usc-entrances.geojson'), landscape: await features('usc-landscape.geojson'),
    outlineSources: { green: await features('green.geojson'), plazas: await features('plazas.geojson'), water: await features('water.geojson') },
  };
  return { nav: buildNavigation(data, world, project, overrides), world };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { nav } = await generate();
  const text = JSON.stringify(nav);
  const file = dataPath('nav.json');
  const before = await readFile(file, 'utf8').catch(() => null);
  await writeFile(file, text);
  const r = nav.report;
  console.log(`Navigation data written: public/data/nav.json (${(text.length / 1024).toFixed(0)} KB)${before === text ? ', unchanged' : before ? ', CHANGED from the previous file' : ''}`);
  console.log(`  mapped:   ${r.generated.junctions} junctions, ${r.generated.connections} connections, ${(r.generated.meters / 1000).toFixed(1)} km (${r.source.roadsUsed} foot-permitted service roads included)`);
  console.log(`  in game:  ${r.world.ok} walkable, ${r.world.blocked} blocked, ${r.world.unsupported} unsupported (steps, bridges, other levels), ${r.world.outside} outside the map`);
  console.log(`  usable:   ${(r.usable.meters / 1000).toFixed(1)} km in ${r.usable.areas} separate areas; main area has ${r.usable.mainAreaJunctions} junctions; ${r.restricted} restricted connections left out`);
  console.log(`  doors:    ${r.doors.surveyed} surveyed; ${r.doors.verified} verified reachable, ${r.doors.provisional} provisional, ${r.doors.unresolved} unresolved, ${r.doors.excluded} not for arrival`);
  console.log(`  buildings: ${r.buildings.listed} listed, ${r.buildings.withVerifiedDoor} with at least one verified door`);
  if (process.argv.includes('--report')) {
    const why = {};
    for (const ap of nav.accessPoints) if (ap.status !== 'verified') { const key = `${ap.status}: ${ap.why.replace(/usc\/\w+|way\/\d+|relation\/\d+|furniture\/[\w-]+|landmark\/[\w-]+|[\d.]+ m/g, '…')}`; why[key] = (why[key] ?? 0) + 1; }
    console.log('\nDoors not verified, by reason:'); for (const [key, n] of Object.entries(why).sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${key}`);
    console.log('\nBlocked connections:'); for (const e of nav.edges.filter((e) => e.world === 'blocked')) console.log(`  ${e.id} ${e.tags.name ?? ''}: ${e.worldWhy}`);
    console.log('\nBuildings with a category but no verified door:'); for (const b of nav.buildings.filter((b) => b.categories.length && !b.doors.verified)) console.log(`  ${b.id} ${b.name} [${b.categories.map((c) => c.category)}] doors: ${JSON.stringify(b.doors)}`);
    console.log('\nPlaces:'); for (const p of nav.places) console.log(`  ${p.id}: ${p.status}, ${p.arrivals.length} arrival junctions${p.why ? ` (${p.why})` : ''}`);
  }
}
