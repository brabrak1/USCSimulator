// Where a player may be put down: chosen on the starting map, or landing
// from the drone. A spot is good when it is inside the playable area, not in
// water, not inside a building, and the ordinary walker can stand exactly
// there (no wall, rail, bench, table, statue or fountain edge pushes it
// aside). A spot that is not good is moved to the nearest good one within
// SNAP meters; farther than that, the answer says why not, so the player can
// choose again. No drawing or page code: the checks use it as the game does.
import { createMover } from './player/mover.js';
import { PLAYER } from './config.js';

const SNAP = 3; // meters a chosen spot may be moved to reach good ground
const MARGIN = 3; // meters kept from the edge of the playable area
const RINGS = [0.4, 0.8, 1.2, 1.6, 2, 2.5, 3];

function contains(ring, x, z) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

// world: { collision, surfaces, bounds }; water: [[{x, z}, ...], ...] (pools and fountains from the map);
// nameOf(id): a building's readable name, for the messages
export function createSpawnFinder(world, { water = [], nameOf = () => null, snap = SNAP } = {}) {
  const mover = createMover(world);
  const s = mover.state;
  const wet = water.map((ring) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of ring) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    return { ring, box: [x0, z0, x1, z1] };
  });
  const inWater = (x, z) => wet.some(({ ring, box }) => x >= box[0] && x <= box[2] && z >= box[1] && z <= box[3] && contains(ring, x, z));

  // Is (x, z) itself good? from: the feet's height to look down from (Infinity = the highest surface there).
  // -> { ok, x, z, y } or { ok: false, why, building? }
  function test(x, z, from = Infinity) {
    const b = world.bounds;
    if (b && (x < b.minX + MARGIN || x > b.maxX - MARGIN || z < b.minZ + MARGIN || z > b.maxZ - MARGIN)) return { ok: false, why: 'outside' };
    if (inWater(x, z)) return { ok: false, why: 'water' };
    mover.teleport(x, z, from);
    const y = s.y;
    if (!Number.isFinite(y)) return { ok: false, why: 'blocked' };
    const building = world.collision?.buildingAt(x, z, y, PLAYER.height) ?? null;
    if (building) return { ok: false, why: 'building', building };
    if (Math.hypot(s.x - x, s.z - z) > 0.02) return { ok: false, why: 'blocked' }; // a wall, rail or piece of furniture is in the way
    return { ok: true, x, z, y };
  }

  // The spot asked for, or the nearest good one within `snap` meters.
  // -> { ok, x, z, y, snapped, moved } or { ok: false, why, building?, name?, message }
  function find(x, z, { from = Infinity, reach = snap } = {}) {
    const here = test(x, z, from);
    if (here.ok) return { ...here, snapped: false, moved: 0 };
    if (here.why !== 'outside') {
      for (const radius of RINGS) {
        if (radius > reach + 1e-9) break;
        const count = Math.max(8, Math.round(radius * 10));
        let best = null;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2, px = x + Math.sin(a) * radius, pz = z + Math.cos(a) * radius;
          const spot = test(px, pz, from);
          if (spot.ok && (!best || Math.abs(spot.y - (Number.isFinite(from) ? from : 0)) < Math.abs(best.y - (Number.isFinite(from) ? from : 0)))) best = spot;
        }
        if (best) return { ...best, snapped: true, moved: radius };
      }
    }
    const name = here.building ? nameOf(here.building) : null;
    return { ...here, name, message: messageFor(here.why, name) };
  }

  // The way to face on arrival: the direction with the longest clear view (up to 40 m), as a yaw (forward is (-sin, -cos))
  function facing(x, z, y = 0) {
    if (!world.collision) return 0;
    let best = 0, yaw = 0;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, tx = x - Math.sin(a) * 40, tz = z - Math.cos(a) * 40;
      const clear = world.collision.raycast(x, z, tx, tz, y + 1.5, y + 1.5, 0.2);
      if (clear > best + 0.01) { best = clear; yaw = a; }
    }
    return yaw;
  }

  return { find, test, facing, inWater };
}

export function messageFor(why, name) {
  if (why === 'outside') return 'That is outside the playable area. Choose a spot inside the highlighted campus.';
  if (why === 'water') return 'That spot is in water. Choose dry ground nearby.';
  if (why === 'building') return `${name ? `That is inside ${name}` : 'That is inside a building'}. Choose open ground: a path, lawn or plaza.`;
  return 'There is no room to stand there. Choose open ground nearby.';
}
