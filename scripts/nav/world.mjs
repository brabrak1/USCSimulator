// Builds the game's real walk-blocking world outside the browser, by running
// the same code the game runs (buildings, hand-built landmarks, fountains,
// furniture, walkable surfaces). Used by the navigation generator and checks,
// so routes are validated against exactly what a character collides with.
// Nothing is drawn: the two browser features that code touches (downloading
// /data files and making a drawing canvas) are replaced by stand-ins here.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const dataPath = (file) => path.join(ROOT, 'public', 'data', file);
export const readData = async (file) => JSON.parse(await readFile(dataPath(file), 'utf8'));

function standIns() {
  // "/data/x.json" is read from public/data instead of the network
  globalThis.fetch = async (url) => {
    const file = path.join(ROOT, 'public', String(url).replace(/^\//, ''));
    try {
      const text = await readFile(file, 'utf8');
      return { ok: true, status: 200, json: async () => JSON.parse(text), text: async () => text, arrayBuffer: async () => (await readFile(file)).buffer };
    } catch {
      return { ok: false, status: 404, json: async () => { throw new Error(`missing ${url}`); } };
    }
  };
  // A canvas that accepts any drawing call and draws nothing
  const anything = () => new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : anything()), apply: () => anything(), set: () => true });
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => anything(), addEventListener() {} }), createElementNS: () => ({ style: {} }) };
}

// Returns { collision, surfaces, outlines, buildings, mesh } built by the game's own code
export async function loadWorld() {
  standIns();
  const quiet = console.log; console.log = () => {};
  try {
    const { loadBuildings } = await import('../../src/buildings.js');
    const { loadFountains } = await import('../../src/fountains.js');
    const { createFurniture } = await import('../../src/furniture.js');
    const { createCollision } = await import('../../src/controls/collision.js');
    const { createWalkSurfaces } = await import('../../src/player/walk-surfaces.js');
    const { PLAYER } = await import('../../src/config.js');
    const { loadBuildingRecords } = await import('../../src/building-sources.js');
    const { BOUNDS } = await import('../../src/projection.js');
    const warn = console.warn; console.warn = () => {};
    const buildings = await loadBuildings({});
    console.warn = warn;
    const records = await loadBuildingRecords();
    const fountains = await loadFountains();
    const furniture = createFurniture();
    const outlines = [...buildings.outlines, ...fountains.outlines, ...furniture.outlines];
    return {
      outlines, records, bounds: BOUNDS,
      collision: createCollision(outlines),
      surfaces: createWalkSurfaces([...buildings.walk, ...buildings.cuts], buildings.ceilings, { maxSlope: PLAYER.maxSlope }), // the same surfaces as the game, sunken places included
      walk: buildings.walk, cuts: buildings.cuts, ceilings: buildings.ceilings, // as plain data too (server/campus-data.mjs)
      buildings: buildings.mesh.userData.buildings,
      mesh: buildings.mesh, // the drawn buildings, for checks that look at surfaces
      counts: { buildings: buildings.outlines.length, fountains: fountains.outlines.length, furniture: furniture.outlines.length },
    };
  } finally { console.log = quiet; }
}
