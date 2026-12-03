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
// nameOf(id): a building's readable name, for the messages; people(x, z): true when someone stands there
export function createSpawnFinder(world, { water = [], nameOf = () => null, people = () => false, snap = SNAP } = {}) {
  const mover = createMover(world);
  const s = mover.state;
  const wet = water.map((ring) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of ring) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    return { ring, box: [x0, z0, x1, z1] };
  });
  const inWater = (x, z) => wet.some(({ ring, box }) => x >= box[0] && x <= box[2] && z >= box[1] && z <= box[3] && contains(ring, x, z));

  // Is (x, z) itself good? from: the feet's height to look down from (Infinity = the highest surface there).
  // accept(spot): a further rule (landing: nothing between the drone and the spot) -> false refuses it as 'covered'.
  // -> { ok, x, z, y } or { ok: false, why, building? }
  function test(x, z, from = Infinity, accept = null) {
    const b = world.bounds;
    if (b && (x < b.minX + MARGIN || x > b.maxX - MARGIN || z < b.minZ + MARGIN || z > b.maxZ - MARGIN)) return { ok: false, why: 'outside' };
    if (inWater(x, z)) return { ok: false, why: 'water' };
    mover.teleport(x, z, from);
    const y = s.y;
    if (!Number.isFinite(y)) return { ok: false, why: 'blocked' };
    const building = world.collision?.buildingAt(x, z, y, PLAYER.height) ?? null;
    if (building) return { ok: false, why: 'building', building };
    const spot = { ok: true, x, z, y };
    if (accept && !accept(spot)) return { ok: false, why: 'covered' }; // the further rule's reason comes first: it says most
    if (Math.hypot(s.x - x, s.z - z) > 0.02) return { ok: false, why: 'blocked' }; // a wall, rail or piece of furniture is in the way
    // Room for the head: nothing overhead (a deck, a stair's underside, a low roof) below the top of the head
    if ((world.surfaces?.ceilingAbove(x, z, y + 0.05) ?? Infinity) < y + PLAYER.height) return { ok: false, why: 'blocked' };
    if (people(x, z)) return { ok: false, why: 'people' };
    return spot;
  }

  // The spot asked for, or the nearest good one within `snap` meters.
  // -> { ok, x, z, y, snapped, moved } or { ok: false, why, building?, name?, message }
  function find(x, z, { from = Infinity, reach = snap, accept = null } = {}) {
    const here = test(x, z, from, accept);
    if (here.ok) return { ...here, snapped: false, moved: 0 };
    // Just past the edge's margin: look from the nearest point inside it (still within reach of the point asked for)
    let cx = x, cz = z, inward = 0;
    const b = world.bounds;
    if (here.why === 'outside' && b) {
      cx = Math.max(b.minX + MARGIN + 0.05, Math.min(b.maxX - MARGIN - 0.05, x));
      cz = Math.max(b.minZ + MARGIN + 0.05, Math.min(b.maxZ - MARGIN - 0.05, z));
      inward = Math.hypot(cx - x, cz - z);
    }
    if (here.why !== 'outside' || inward <= reach) {
      const height = (spot) => Math.abs(spot.y - (Number.isFinite(from) ? from : 0));
      for (const radius of [0, ...RINGS]) {
        if (radius + inward > reach + 1e-9) break;
        if (radius === 0 && !inward) continue; // the point itself was tried above
        const count = radius ? Math.max(8, Math.round(radius * 10)) : 1;
        let best = null;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2, px = cx + Math.sin(a) * radius, pz = cz + Math.cos(a) * radius;
          if (Math.hypot(px - x, pz - z) > reach + 1e-9) continue;
          const spot = test(px, pz, from, accept);
          if (spot.ok && (!best || height(spot) < height(best))) best = spot;
        }
        if (best) return { ...best, snapped: true, moved: Math.hypot(best.x - x, best.z - z) };
      }
    }
    // Near the edge, the reason is what was found just inside it (a building, water), if anything
    const why = inward && inward <= reach ? test(cx, cz, from, accept) : here;
    const reason = why.ok ? here : why;
    const name = reason.building ? nameOf(reason.building) : null;
    return { ...reason, name, message: messageFor(reason.why, name) };
  }

  // Where the drone may come down to a walker. underside: the bottom of the drone (the spot must be at or
  // below it); origin: { x, z } the drone's middle. On top of find's rules, the way down must be open:
  // nothing overhead between the spot and the drone (it cannot land under a roof or a deck it is above),
  // and nothing in the way across at the drone's height to a spot snapped to one side.
  function landing(x, z, { underside, reach = snap, radius = 0.3 } = {}) {
    const open = (spot) => {
      const head = spot.y + PLAYER.height;
      if (spot.y > underside + 0.2) return false;
      if ((world.surfaces?.ceilingAbove(spot.x, spot.z, spot.y + 0.05) ?? Infinity) < underside + 0.05) return false;
      if ((world.collision?.ceilingAt?.(spot.x, spot.z, radius, head) ?? Infinity) < underside + 0.05) return false;
      // Across to a spot to one side, at the drone's own height (its body: the underside up to 0.3 m above)
      if (Math.hypot(spot.x - x, spot.z - z) > 0.01 && world.collision && world.collision.raycast(x, z, spot.x, spot.z, underside + 0.15, underside + 0.15, 0.13) < 1) return false;
      return true;
    };
    return find(x, z, { from: underside, reach, accept: open });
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

  return { find, landing, test, facing, inWater };
}

export function messageFor(why, name) {
  if (why === 'outside') return 'That is outside the playable area. Choose a spot inside the highlighted campus.';
  if (why === 'water') return 'That spot is in water. Choose dry ground nearby.';
  if (why === 'building') return `${name ? `That is inside ${name}` : 'That is inside a building'}. Choose open ground: a path, lawn or plaza.`;
  if (why === 'people') return 'Someone is standing there. Choose a spot beside them.';
  if (why === 'covered') return 'Something is in the way above that spot. Choose open ground.';
  return 'There is no room to stand there. Choose open ground nearby.';
}
