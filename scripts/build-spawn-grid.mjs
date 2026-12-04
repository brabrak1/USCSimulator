// Builds the multiplayer server's data from the game's own world:
//   server/data/spawn-grid.bin   where players may be put down (server/spawn-grid.mjs)
//   server/data/campus.json.gz   what the campus students walk on and around (server/campus-data.mjs)
// The spawn grid Runs the game's own spawn finder
// over the real collision world at the middle of every half-meter cell of the
// campus, and then checks a sample of points against the finder directly.
//   node scripts/build-spawn-grid.mjs        (npm run spawn-grid; about half a minute)
// Run it again after changing the map, buildings or furniture. The Docker
// image builds it fresh; without the file, the server builds the whole world instead.
import { loadWorld, readData } from './nav/world.mjs';
import { createSpawnFinder } from '../src/spawn.js';
import { createMover } from '../src/player/mover.js';
import { project } from '../src/projection.js';
import { PLAYER } from '../src/config.js';
import { statSync } from 'node:fs';
import { writeCampus, CAMPUS_FILE } from '../server/campus-data.mjs';
import { GRID_FILE, REASONS, writeGrid, readGrid, createGridSpawnFinder } from '../server/spawn-grid.mjs';

const CELL = 0.5;
const NONE = -32768;
const started = performance.now();
const world = await loadWorld();
writeCampus(world);
const waterFile = await readData('water.geojson').catch(() => ({ features: [] }));
const water = (waterFile.features ?? [])
  .flatMap((f) => (f.geometry?.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry?.type === 'MultiPolygon' ? f.geometry.coordinates.map((p) => p[0]) : []))
  .map((ring) => ring.map(([lon, lat]) => project(lon, lat)));
const shape = { collision: world.collision, surfaces: world.surfaces, bounds: world.bounds };
const finder = createSpawnFinder(shape, { water });
const mover = createMover(shape);
const surfaces = world.surfaces;

const b = world.bounds;
const cols = Math.ceil((b.maxX - b.minX) / CELL), rows = Math.ceil((b.maxZ - b.minZ) / CELL);
const cells = new Int16Array(cols * rows);
const extraIndex = [], extraY = [];
const cm = (y) => Math.max(NONE + 16, Math.min(32767, Math.round(y * 100)));
const counts = { good: 0, lower: 0 };
for (const why of REASONS.slice(1)) counts[why] = 0;

for (let r = 0; r < rows; r++) {
  const z = b.minZ + (r + 0.5) * CELL;
  for (let c = 0; c < cols; c++) {
    const x = b.minX + (c + 0.5) * CELL, i = r * cols + c;
    const top = finder.test(x, z);
    if (top.ok) { cells[i] = cm(top.y); counts.good++; } else { cells[i] = NONE + Math.max(1, REASONS.indexOf(top.why)); counts[top.why] = (counts[top.why] ?? 0) + 1; }
    if (top.why === 'outside' || top.why === 'water') continue;
    // Lower ground under this spot (below a deck, a bridge, a stair): each surface beneath the last
    mover.teleport(x, z, Infinity);
    let above = mover.state.y;
    for (let level = 0; level < 3 && Number.isFinite(above); level++) {
      const y = surfaces.heightAt(x, z, above - PLAYER.stepUp - 0.3, 0);
      if (!Number.isFinite(y) || y > above - 0.3) break;
      const spot = finder.test(x, z, y + 0.05);
      if (spot.ok && Math.abs(spot.y - y) < 0.1) { extraIndex.push(i); extraY.push(cm(spot.y)); counts.lower++; }
      above = y;
    }
  }
}

writeGrid(GRID_FILE, { cell: CELL, minX: b.minX, minZ: b.minZ, cols, rows, stepUp: PLAYER.stepUp, built: new Date().toISOString() },
  cells, { index: Uint32Array.from(extraIndex), y: Int16Array.from(extraY) });

// Check: the grid's answers are spots the game's own finder accepts, at the same height
const grid = createGridSpawnFinder(readGrid(GRID_FILE));
let tried = 0, agreed = 0, refusedBoth = 0, onlyGame = 0, mismatch = [], refusedSent = [], sentCount = 0, sentMoved = [];
for (let n = 0; n < 4000; n++) {
  const x = b.minX + Math.random() * (b.maxX - b.minX), z = b.minZ + Math.random() * (b.maxZ - b.minZ);
  const fromGrid = grid(x, z), fromGame = finder.find(x, z);
  tried++;
  if (!fromGrid.ok && !fromGame.ok) { refusedBoth++; continue; }
  if (fromGrid.ok) {
    const check = finder.test(fromGrid.x, fromGrid.z);
    if (check.ok && Math.abs(check.y - fromGrid.y) < 0.02) agreed++;
    else mismatch.push({ x, z, grid: fromGrid, game: check });
    // The real flow: the starting map (the game's finder) picks a spot and sends it; the server must accept it, within half a cell
    if (fromGame.ok) { const sent = grid(fromGame.x, fromGame.z); if (!sent.ok || sent.moved > 1) refusedSent.push({ x: fromGame.x, z: fromGame.z, sent }); else { sentCount++; sentMoved.push(sent.moved); } }
  } else onlyGame++; // the game finds ground the grid misses (a sliver between cell middles): refused, never wrongly placed
}
const kb = Math.round(statSync(GRID_FILE).size / 1024);
console.log(`spawn grid: ${cols} x ${rows} cells of ${CELL} m, ${counts.good} good, ${counts.lower} lower levels; ${kb} KB on disk; ${Math.round((performance.now() - started) / 1000)} s`);
console.log(`campus data for the students: ${Math.round(statSync(CAMPUS_FILE).size / 1024)} KB`);
console.log(`  refused: ${REASONS.slice(1).map((why) => `${why} ${counts[why]}`).join(', ')}`);
console.log(`  check: ${tried} random points, ${agreed} placed on ground the game's finder accepts, ${refusedBoth} refused by both, ${onlyGame} refused only by the grid, ${mismatch.length} grid spots the game's finder would not accept`);
sentMoved.sort((a, b) => a - b);
const pct = (q) => sentMoved[Math.min(sentMoved.length - 1, Math.floor(q * sentMoved.length))].toFixed(2);
console.log(`  spots the starting map chose: ${sentCount} accepted by the server, moved median ${pct(0.5)} m, 99th percentile ${pct(0.99)} m, most ${sentMoved.at(-1).toFixed(2)} m; refused or moved over 1 m: ${refusedSent.length}`);
if (refusedSent.length) console.log(refusedSent.slice(0, 5));
// A wrongly placed player fails the build; a rare refusal (good ground narrower than a cell: the player chooses again) does not
if (mismatch.length || refusedSent.length > sentCount * 0.01) { console.log(mismatch.slice(0, 5)); process.exit(1); }
