// The campus as the server's students need it: what a walker collides with and
// stands on, as plain data (building, fountain and furniture outlines; walkable
// surfaces; ceilings). scripts/build-spawn-grid.mjs saves it from the game's own
// world (scripts/nav/world.mjs) into server/data/campus.json.gz; the server
// rebuilds the same collision and surfaces from it without building any
// buildings, so it needs about 50 MB instead of about 280 MB. See students.mjs.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CAMPUS_FILE = path.join(HERE, 'data', 'campus.json.gz');
export const CAMPUS_VERSION = 1;

// world: loadWorld()'s result (outlines, walk, cuts, ceilings)
export function writeCampus(world, file = CAMPUS_FILE) {
  const data = { v: CAMPUS_VERSION, built: new Date().toISOString(), outlines: world.outlines, walk: [...world.walk, ...world.cuts], ceilings: world.ceilings };
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, gzipSync(JSON.stringify(data), { level: 9 }));
}

// -> { collision, surfaces, bounds, built } as the game's mover and students use them
export async function loadCampus(file = CAMPUS_FILE) {
  const data = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
  if (data.v !== CAMPUS_VERSION) throw new Error(`campus data version ${data.v}, expected ${CAMPUS_VERSION}`);
  const { createCollision } = await import('../src/controls/collision.js');
  const { createWalkSurfaces } = await import('../src/player/walk-surfaces.js');
  const { PLAYER } = await import('../src/config.js');
  const { BOUNDS } = await import('../src/projection.js');
  return { collision: createCollision(data.outlines), surfaces: createWalkSurfaces(data.walk, data.ceilings, { maxSlope: PLAYER.maxSlope }), bounds: BOUNDS, built: data.built };
}

// The walking network (public/data/nav.json in the repository, dist/data/nav.json in a built image)
export function readNavigationData() {
  for (const dir of [path.join(HERE, '..', 'public', 'data'), path.join(HERE, '..', 'dist', 'data')]) {
    const file = path.join(dir, 'nav.json');
    if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  }
  throw new Error('nav.json not found (public/data or dist/data)');
}
