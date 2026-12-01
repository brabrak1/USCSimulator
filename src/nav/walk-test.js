// Tries a route the way a character would actually take it: the game's own
// mover is walked along the line, against the game's own walls and walkable
// surfaces. A connection counts as usable only if the walker gets there.
// No drawing and no keyboard: this runs the same in the browser and in checks.
import { createMover } from '../player/mover.js';
import { WALK_SPEED } from '../config.js';

const DT = 0.05; // seconds per step: 0.15 m at walking speed, the mover's own step size
const ARRIVE = 0.3; // meters: close enough to a point to count as reached
const STALL = 1.5; // seconds without getting closer before giving up

// world: { collision, surfaces, bounds }
export function createWalkTester(world, { maxDeviation = 2.5, startTolerance = 0.6 } = {}) {
  const mover = createMover(world);
  const state = mover.state;

  // Walks through points [[x, z], ...] in order.
  // -> { ok, why?, at?, maxDeviation, startY, endY }
  function walk(points) {
    const [sx, sz] = points[0];
    if (points.some((p) => outside(world.bounds, p))) return { ok: false, why: 'outside the map', maxDeviation: 0 };
    const inside = world.collision?.buildingAt(sx, sz);
    if (inside) return { ok: false, why: `starts inside ${inside}`, at: [sx, sz], maxDeviation: 0 };
    mover.teleport(sx, sz);
    if (Math.hypot(state.x - sx, state.z - sz) > startTolerance) return { ok: false, why: 'start is pressed against a wall', at: [sx, sz], maxDeviation: 0 };
    const startY = state.y;
    let worst = 0;
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [tx, tz] = points[i];
      const length = Math.hypot(tx - ax, tz - az) || 1;
      let best = Infinity, sinceBest = 0;
      const limit = length / WALK_SPEED * 3 + 4;
      for (let t = 0; ; t += DT) {
        const dx = tx - state.x, dz = tz - state.z, distance = Math.hypot(dx, dz);
        if (distance < ARRIVE) break;
        if (distance < best - 0.02) { best = distance; sinceBest = 0; } else sinceBest += DT;
        // how far the walker has been pushed off the line it was meant to follow
        const along = Math.max(0, Math.min(1, ((state.x - ax) * (tx - ax) + (state.z - az) * (tz - az)) / (length * length)));
        const off = Math.hypot(state.x - (ax + (tx - ax) * along), state.z - (az + (tz - az) * along));
        worst = Math.max(worst, off);
        if (sinceBest > STALL || t > limit || off > maxDeviation) {
          const blocker = nearestBlocker(world, state.x, state.z, dx / distance, dz / distance);
          return { ok: false, why: off > maxDeviation ? `pushed ${off.toFixed(1)} m off the line` : `stopped${blocker ? ` by ${blocker}` : ''}`, at: [round(state.x), round(state.z)], maxDeviation: round(worst), startY };
        }
        mover.step(DT, { x: dx, z: dz, speed: WALK_SPEED });
      }
    }
    return { ok: true, maxDeviation: round(worst), startY: round(startY), endY: round(state.y) };
  }
  return { walk, bothWays: (points) => ({ forward: walk(points), back: walk([...points].reverse()) }) };
}

const round = (value) => Math.round(value * 100) / 100;
const outside = (b, [x, z]) => !!b && (x < b.minX + 1 || x > b.maxX - 1 || z < b.minZ + 1 || z > b.maxZ - 1);

// What is stopping a stuck walker: the nearest wall's owner, a raised edge, or the edge of the map
function nearestBlocker(world, x, z, dx, dz) {
  const b = world.bounds;
  if (b && (x - b.minX < 0.5 || b.maxX - x < 0.5 || z - b.minZ < 0.5 || b.maxZ - z < 0.5)) return 'the edge of the map';
  for (const reach of [0.5, 1, 1.5, 2.5]) {
    const id = world.collision?.buildingAt(x + dx * reach, z + dz * reach);
    if (id) return id;
  }
  const here = world.surfaces?.heightAt(x, z) ?? 0, ahead = world.surfaces?.heightAt(x + dx * 0.6, z + dz * 0.6) ?? 0;
  if (ahead - here > 0.4) return `a ledge ${(ahead - here).toFixed(1)} m high`;
  let nearest = null, best = 1.0;
  for (const outline of world.outlines ?? []) {
    for (const ring of outline.rings) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], c = ring[(i + 1) % ring.length];
        const sx = c.x - a.x, sz = c.z - a.z, len = sx * sx + sz * sz;
        const t = len ? Math.max(0, Math.min(1, ((x - a.x) * sx + (z - a.z) * sz) / len)) : 0;
        const d = Math.hypot(x - (a.x + sx * t), z - (a.z + sz * t));
        if (d < best) { best = d; nearest = outline.id; }
      }
    }
  }
  return nearest;
}
