// Moves one character through the world: walking, gravity, jumping, steps
// and ramps, walls, and things overhead. It knows nothing about keyboards,
// cameras, or drawing: each frame it is handed an "intent" (which way to go,
// how fast, whether jump was just pressed), so the same code can later move
// other characters.
//   world: { collision, surfaces, bounds }
//     collision: solid prisms with a bottom and a top (src/controls/collision.js).
//                A solid stops the body only where their height ranges overlap:
//                a low wall stops a standing body, not one whose feet are above it.
//     surfaces:  where a character can stand above the ground (walk-surfaces.js)
//     bounds:    { minX, maxX, minZ, maxZ }
// The body is a circle (radius) from the feet to the head (height). What it
// stands on is the highest of: the walkable surface at most a step above the
// feet, and the top of a solid it is over (its center within EDGE of the
// solid's edge) that is no higher than the feet. Solids are never stepped
// onto: getting onto a low wall takes a jump, and there is no climbing.
import { PLAYER } from '../config.js';

const MAX_STEP = 0.15; // move in small steps so nothing is skipped through
const EDGE = 0.15; // meters: a body whose center is this close to a solid's top edge is held up by it
const FLAT = { heightAt: () => 0, blockedAt: () => false, ceilingAbove: () => Infinity };

export function createMover(world = {}, options = {}) {
  const c = { ...PLAYER, ...options };
  const jumpSpeed = Math.sqrt(2 * c.gravity * c.jumpHeight);
  const state = {
    x: 0, y: 0, z: 0,
    vy: 0, // upward speed
    vx: 0, vz: 0, // the horizontal speed asked for (kept while in the air)
    grounded: true,
    // What happened in the latest step (for animation and sound):
    moved: 0, // meters actually covered along the ground (0 when pushing into a wall)
    jumped: false, landed: false, landingSpeed: 0,
  };
  let sinceGrounded = 0; // seconds since last standing on something
  let jumpWanted = 0; // seconds a jump press is still remembered

  const surfaces = () => world.surfaces ?? FLAT;

  // Can the body stand at (x, z) with its feet at y? A surface too tall to step onto keeps it out
  const blocked = (x, z, y) => surfaces().blockedAt(x, z, y, y + c.height, c.stepUp);

  // What the body would stand on at (x, z), coming from feet height y
  function groundAt(x, z, y) {
    const surface = surfaces().heightAt(x, z, y, c.stepUp);
    const solid = world.collision?.supportAt ? world.collision.supportAt(x, z, y, 0.02, EDGE) : -Infinity;
    return Math.max(surface, solid);
  }

  // The lowest thing overhead the head would bump into, from head height `head`
  function ceilingAt(x, z, head) {
    const surface = surfaces().ceilingAbove(x, z, head);
    const solid = world.collision?.ceilingAt ? world.collision.ceilingAt(x, z, c.radius * 0.8, head) : Infinity;
    return Math.min(surface, solid);
  }

  function place(x, z, y = state.y) {
    if (world.collision) ({ x, z } = world.collision.resolve(x, z, c.radius, y, y + c.height));
    const b = world.bounds;
    if (b) {
      x = Math.max(b.minX + c.radius, Math.min(b.maxX - c.radius, x));
      z = Math.max(b.minZ + c.radius, Math.min(b.maxZ - c.radius, z));
    }
    return { x, z };
  }

  // One small horizontal step. A ledge too tall to step onto acts as a wall:
  // try the whole move, then each direction alone, so the character slides along it.
  function slide(dx, dz) {
    const ahead = c.radius * 0.8;
    for (const [mx, mz] of [[dx, dz], [dx, 0], [0, dz]]) {
      if (mx === 0 && mz === 0) continue;
      const next = place(state.x + mx, state.z + mz);
      const reach = Math.hypot(mx, mz) || 1;
      // Check both the new spot and a little ahead of it, so the body does not overlap the ledge
      if (blocked(next.x, next.z, state.y) || blocked(next.x + (mx / reach) * ahead, next.z + (mz / reach) * ahead, state.y)) continue;
      state.x = next.x;
      state.z = next.z;
      return;
    }
  }

  function settle() { // after moving along the ground: follow steps and ramps, or start to fall
    const ground = groundAt(state.x, state.z, state.y);
    if (!state.grounded) return ground;
    if (ground >= state.y - c.stepDown) state.y = ground;
    else state.grounded = false; // walked off an edge
    return ground;
  }

  // intent: { x, z, speed, jump }. (x, z) is the direction to move on the
  // ground plan (any length; zero = stand still), speed in meters per second,
  // jump = true only on the frame the jump was pressed.
  function step(dt, intent = {}) {
    const startX = state.x, startZ = state.z;
    state.jumped = false; state.landed = false; state.landingSpeed = 0;

    const length = Math.hypot(intent.x ?? 0, intent.z ?? 0);
    const wantX = length ? (intent.x / length) * (intent.speed ?? 0) : 0;
    const wantZ = length ? (intent.z / length) * (intent.speed ?? 0) : 0;
    if (state.grounded) { state.vx = wantX; state.vz = wantZ; }
    else { // in the air: keep going, with limited steering
      const steer = Math.min(1, dt * 8 * c.airControl);
      state.vx += (wantX - state.vx) * steer;
      state.vz += (wantZ - state.vz) * steer;
    }

    if (intent.jump) jumpWanted = c.jumpBuffer;
    const dx = state.vx * dt, dz = state.vz * dt;
    // Small enough steps both ways: along the ground, and up or down (a jump's speed, or a long fall's)
    const vertical = Math.max(Math.abs(state.vy), state.grounded && jumpWanted > 0 ? jumpSpeed : 0) * dt;
    const steps = Math.max(1, Math.ceil(Math.max(Math.hypot(dx, dz), vertical) / MAX_STEP));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      // Jump: allowed on the ground and for a moment after leaving an edge
      if (jumpWanted > 0 && (state.grounded || sinceGrounded <= c.coyoteTime) && state.vy <= 0) {
        state.vy = jumpSpeed;
        state.grounded = false;
        state.jumped = true;
        jumpWanted = 0;
        sinceGrounded = Infinity; // one jump per take-off
      }
      if (dx || dz) slide(dx / steps, dz / steps);
      const ground = settle();
      if (state.grounded) {
        sinceGrounded = 0;
        state.vy = 0;
      } else {
        sinceGrounded += h;
        const before = state.y;
        // Exact for constant gravity, so a jump peaks at jumpHeight whatever the frame rate
        state.y += state.vy * h - 0.5 * c.gravity * h * h;
        state.vy -= c.gravity * h;
        const ceiling = ceilingAt(state.x, state.z, before + c.height - 0.01);
        if (state.vy > 0 && state.y + c.height > ceiling) { // bumped the head
          state.y = Math.max(before, ceiling - c.height);
          state.vy = 0;
        }
        if (state.vy <= 0 && state.y <= ground) { // landed
          state.landed = true;
          state.landingSpeed = -state.vy;
          state.y = ground;
          state.vy = 0;
          state.grounded = true;
          sinceGrounded = 0;
        } else if (world.collision && state.vy < 0) {
          // Falling past the top of a solid the body overlaps but is not over: slide off its edge
          ({ x: state.x, z: state.z } = place(state.x, state.z));
        }
      }
      jumpWanted = Math.max(0, jumpWanted - h);
    }
    state.moved = Math.hypot(state.x - startX, state.z - startZ);
    return state;
  }

  // Put the character somewhere, standing still on whatever is there. With
  // `from`, it stands on the highest surface no more than a step above that
  // height (under a deck rather than on it); without, on the highest surface.
  function teleport(x, z, from = Infinity) {
    state.y = Number.isFinite(from) ? from : 0;
    ({ x: state.x, z: state.z } = place(x, z, state.y));
    state.y = surfaces().heightAt(state.x, state.z, from, c.stepUp);
    ({ x: state.x, z: state.z } = place(state.x, state.z, state.y));
    state.vx = state.vz = state.vy = 0;
    state.grounded = true;
    state.moved = 0;
    sinceGrounded = 0;
    jumpWanted = 0;
  }

  // Shoved along the ground by (dx, dz) (someone the body walked into would not give way): the
  // same small sliding steps as walking, so walls, ledges and edges stop it the same way
  function nudge(dx, dz) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / MAX_STEP));
    for (let i = 0; i < steps; i++) { slide(dx / steps, dz / steps); if (state.grounded) settle(); }
  }

  // Set straight down at (x, z), on whatever is underfoot within a step of where the feet are now
  // (campus students far from the player glide along their checked route this way: npc/follower.js)
  function glideTo(x, z) {
    const moved = Math.hypot(x - state.x, z - state.z);
    state.x = x; state.z = z;
    const ground = groundAt(x, z, state.y);
    if (Number.isFinite(ground) && Math.abs(ground - state.y) <= c.stepUp + c.stepDown) state.y = ground;
    state.vx = state.vz = state.vy = 0;
    state.grounded = true;
    state.moved = moved;
    sinceGrounded = 0;
  }

  // groundAt: what a body coming from feet height `from` would stand on at (x, z) (the scooter looks ahead with it)
  return { state, step, teleport, nudge, glideTo, setWorld(next) { world = next; }, jumpSpeed, radius: c.radius, groundAt: (x, z, from = state.y) => groundAt(x, z, from) };
}
