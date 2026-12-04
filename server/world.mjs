// The campus as the server needs it: only to check where players may be put
// down. It builds the same collision world as the game (scripts/nav/world.mjs
// runs the game's own building, fountain and furniture code without drawing)
// and asks the game's own spawn finder (src/spawn.js), so a spot the starting
// map accepts is a spot the server accepts. About a second and 280 MB at
// start-up, too much for a small server: there the precomputed spawn grid
// (spawn-grid.mjs, MP_WORLD=grid) answers instead. MP_WORLD=full uses this.

// -> findSpawn(x, z, { people, from }) -> as spawn.js find(): { ok, x, y, z } or { ok: false, why, message }
export async function loadSpawnFinder() {
  const fetchBefore = globalThis.fetch; // world.mjs reads the map files through a stand-in fetch; put the real one back after
  try {
    const { loadWorld, readData } = await import('../scripts/nav/world.mjs');
    const { createSpawnFinder } = await import('../src/spawn.js');
    const { project } = await import('../src/projection.js');
    const world = await loadWorld();
    const waterFile = await readData('water.geojson').catch(() => ({ features: [] }));
    // Pools and fountains, as main.js reads them for the starting map
    const water = (waterFile.features ?? [])
      .flatMap((f) => (f.geometry?.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry?.type === 'MultiPolygon' ? f.geometry.coordinates.map((p) => p[0]) : []))
      .map((ring) => ring.map(([lon, lat]) => project(lon, lat)));
    let people = () => false; // who is standing where, for the request being answered
    const finder = createSpawnFinder({ collision: world.collision, surfaces: world.surfaces, bounds: world.bounds }, { water, people: (x, z) => people(x, z) });
    return (x, z, { people: standing = () => false, from = Infinity } = {}) => {
      people = standing;
      try { return finder.find(x, z, { from }); } finally { people = () => false; }
    };
  } finally {
    if (fetchBefore) globalThis.fetch = fetchBefore;
  }
}
