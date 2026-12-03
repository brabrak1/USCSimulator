// How the drone flies: no drawing, keys, or page here (drone.js connects
// those), so the same code runs in the browser and in the checks.
//
// The drone keeps a velocity that eases toward what the keys ask for, so it
// speeds up, slows down and turns smoothly. W A S D move it level, relative
// to the view; E and Q climb and descend. It is a small body (DRONE.radius
// across, DRONE.half above and below its middle) that walls and buildings
// stop at its own height, using the game's height-aware collision: high
// enough, it passes over a roof; lower, the wall stops it. It never goes
// below what is under it (ground, terrace, roof), never above anything
// overhead, never above DRONE.ceiling, and never off the map. It moves in
// steps of at most STEP meters, so nothing is passed through at speed.
import { DRONE } from '../config.js';

const STEP = 0.2; // meters: the longest single move before walls and floors are looked at again
const EPS = 0.01;

// world: { collision, surfaces, bounds, people? } — the same the walker uses (filled in later is fine);
// people(x, z, low, high, radius) -> { x, z } pushed clear of anyone there, or null
export function createFlight(world, settings = DRONE) {
  const s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, moved: 0, blocked: false, floor: 0 };
  const r = settings.radius, half = settings.half;

  // The highest thing the drone could rest on at (x, z), from its underside at `bottom`
  function floorAt(x, z, bottom) {
    const surface = world.surfaces ? world.surfaces.heightAt(x, z, bottom, 0) : 0;
    const solid = world.collision?.supportAt ? world.collision.supportAt(x, z, bottom, EPS, r * 0.5) : -Infinity;
    return Math.max(Number.isFinite(surface) ? surface : 0, solid);
  }
  // The lowest thing overhead, from its top at `top`
  function ceilingAt(x, z, top) {
    const surface = world.surfaces ? world.surfaces.ceilingAbove(x, z, top) : Infinity;
    const solid = world.collision?.ceilingAt ? world.collision.ceilingAt(x, z, r * 0.8, top) : Infinity;
    return Math.min(surface, solid);
  }
  // Can the drone's middle be at (x, z) at height y? -> the spot it is pushed to, or null when a raised surface's side is in the way
  function fit(x, z, y) {
    if (world.collision) ({ x, z } = world.collision.resolve(x, z, r, y - half, y + half));
    // People (world.people, if given): flying low, it is pushed round them as round a post; walls still win
    const pushed = world.people?.(x, z, y - half, y + half, r);
    if (pushed) { ({ x, z } = pushed); if (world.collision) ({ x, z } = world.collision.resolve(x, z, r, y - half, y + half)); }
    if (world.surfaces?.blockedAt(x, z, y - half, y + half, 0)) return null;
    const b = world.bounds;
    if (b) {
      x = Math.max(b.minX + r + 1, Math.min(b.maxX - r - 1, x));
      z = Math.max(b.minZ + r + 1, Math.min(b.maxZ - r - 1, z));
    }
    return { x, z };
  }

  // Put it somewhere, still (taking off: at the player's chest)
  function place(x, y, z) {
    s.x = x; s.z = z;
    s.floor = floorAt(x, z, y - half + 0.3);
    s.y = Math.max(y, s.floor + half + settings.clearance);
    s.vx = s.vy = s.vz = 0; s.moved = 0; s.blocked = false;
  }

  // One frame. input: { forward, right, up: -1..1, fast: bool }; yaw: the view's direction (forward is (-sin, -cos))
  function step(dt, input = {}, yaw = 0) {
    s.moved = 0; s.blocked = false;
    if (!(dt > 0)) return s;
    const forward = input.forward ?? 0, right = input.right ?? 0, length = Math.hypot(forward, right);
    const speed = input.fast ? settings.fast : settings.speed, climb = input.fast ? settings.climbFast : settings.climb;
    const wantX = length ? ((-Math.sin(yaw) * forward + Math.cos(yaw) * right) / Math.max(1, length)) * speed : 0;
    const wantZ = length ? ((-Math.cos(yaw) * forward - Math.sin(yaw) * right) / Math.max(1, length)) * speed : 0;
    const wantY = Math.max(-1, Math.min(1, input.up ?? 0)) * climb;
    // Ease toward what is asked: quicker to brake than to speed up, so it stops where it is aimed
    const ease = (now, want, rate) => now + (want - now) * (1 - Math.exp(-rate * dt));
    const braking = Math.hypot(wantX, wantZ) < Math.hypot(s.vx, s.vz);
    s.vx = ease(s.vx, wantX, braking ? settings.brake : settings.accel);
    s.vz = ease(s.vz, wantZ, braking ? settings.brake : settings.accel);
    s.vy = ease(s.vy, wantY, settings.climbAccel);
    if (Math.abs(s.vx) < 1e-3 && !wantX) s.vx = 0;
    if (Math.abs(s.vz) < 1e-3 && !wantZ) s.vz = 0;
    if (Math.abs(s.vy) < 1e-3 && !wantY) s.vy = 0;

    const dx = s.vx * dt, dz = s.vz * dt, dy = s.vy * dt;
    const steps = Math.max(1, Math.ceil(Math.max(Math.hypot(dx, dz), Math.abs(dy)) / STEP));
    const startX = s.x, startZ = s.z, startY = s.y;
    for (let i = 0; i < steps; i++) {
      // Level: the whole move, else each direction alone (sliding along a wall)
      let moved = false;
      for (const [mx, mz] of [[dx / steps, dz / steps], [dx / steps, 0], [0, dz / steps]]) {
        if (!mx && !mz) continue;
        const next = fit(s.x + mx, s.z + mz, s.y);
        if (!next) continue;
        s.x = next.x; s.z = next.z; moved = true; break;
      }
      if ((dx || dz) && !moved) s.blocked = true;
      // Up and down: between what is below and what is above, and under the ceiling
      s.floor = floorAt(s.x, s.z, s.y - half + EPS);
      const lowest = s.floor + half + settings.clearance;
      const highest = Math.min(settings.ceiling, ceilingAt(s.x, s.z, s.y + half - EPS) - half - EPS);
      s.y = Math.max(lowest, Math.min(highest, s.y + dy / steps)); // squeezed (a low ceiling over a raised floor): the floor wins
    }
    // What a wall, a floor or the ceiling took away is taken off the velocity too
    const realX = (s.x - startX) / dt, realZ = (s.z - startZ) / dt, realY = (s.y - startY) / dt;
    if (Math.abs(realX) < Math.abs(s.vx) - 0.05) { s.vx = realX; s.blocked = true; }
    if (Math.abs(realZ) < Math.abs(s.vz) - 0.05) { s.vz = realZ; s.blocked = true; }
    if (Math.abs(realY) < Math.abs(s.vy) - 0.05) s.vy = realY;
    s.moved = Math.hypot(s.x - startX, s.z - startZ);
    return s;
  }

  return {
    state: s, place, step, floorAt,
    // The highest its middle may be at (x, z), starting from height y: under anything overhead and the height limit
    roomAbove: (x, z, y) => Math.min(settings.ceiling, ceilingAt(x, z, y + half - EPS) - half - EPS),
    get altitude() { return s.y - half - s.floor; }, // meters of air under it
    get speed() { return Math.hypot(s.vx, s.vz); },
  };
}
