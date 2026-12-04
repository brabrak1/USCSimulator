// The electric scooter's behavior: where it is, finding open ground to
// summon it to, and riding it. No drawing, keys, or page here (scooter.js
// connects those), so the same code runs in the browser and in the checks.
//
// Riding: one speed along the scooter's heading. W accelerates toward the
// current mode's top speed, S brakes and, once stopped, backs up slowly, and
// nothing held lets it coast down. A and D steer, more sharply at low speed.
// Acceleration itself changes gradually, so starting, braking and changing
// mode never jolt. The game's ordinary mover (player/mover.js) moves it, with
// a wider body and only a curb's step, so walls, terrain and the map's edge
// stop it as they stop a walker; a stair or a steep ramp ahead is a wall to it.
// Hitting something takes off the speed that did not get through.
import { createMover } from '../player/mover.js';
import { SCOOTER } from '../config.js';

const MAX_GRADE = 0.3; // rise per meter of the ground just ahead it can ride (about 17 degrees): stairs are steeper
const LOOK = 0.6; // meters ahead (plus a frame's travel) the ground is looked at
const SAMPLE = 0.3, WINDOW = 0.6; // meters between looks at the ground ahead, and the stretch a slope is measured over
const JERK = 9; // how quickly the acceleration itself follows what is asked for (per second)
const STEER_RATE = 7; // how quickly the steering follows A and D
const STOPPED = 0.05; // m/s: slower than this counts as stopped
const PIECE = 0.25; // meters: the most it moves between two looks at the people round it

// world: { collision, surfaces, bounds } — the same the player's mover uses (filled in later is fine)
export function createScooterRide(world, settings = SCOOTER) {
  const mover = createMover(world, { radius: settings.radius, height: settings.height, stepUp: settings.stepUp, stepDown: settings.stepDown });
  const s = mover.state;
  let placed = false; // summoned at least once (there is only ever the one scooter)
  let riding = false;
  let heading = 0; // the way it points: atan2(x, z), as for the walker's body
  let speed = 0; // m/s along the heading (negative backing up)
  let accel = 0; // m/s each second, eased toward what the keys ask for
  let steer = 0; // -1 .. 1, eased toward A / D
  let mode = 0; // index into settings.modes: Eco on the first ride, then whatever was chosen last
  let bumped = 0; // speed lost against something in the last frame (m/s)
  let rest = 0; // seconds it has been stopped (S backs up only after a moment at rest)
  let lean = 0;

  // ---------- where it can go ----------
  // Can the scooter stand at (x, z) with its wheels on level ground at about height y? -> the ground height or null
  function standable(x, z, y, headingHere) {
    const { collision, surfaces, bounds } = world;
    if (bounds && (x < bounds.minX + 2 || x > bounds.maxX - 2 || z < bounds.minZ + 2 || z > bounds.maxZ - 2)) return null;
    const ground = mover.groundAt(x, z, y + 0.3);
    if (!Number.isFinite(ground) || Math.abs(ground - y) > 0.5) return null;
    if (collision) {
      if (collision.isInsideBuilding(x, z, ground, settings.height)) return null;
      const free = collision.resolve(x, z, settings.radius + 0.1, ground + 0.02, ground + settings.height);
      if (Math.hypot(free.x - x, free.z - z) > 0.01) return null; // up against a wall
    }
    if (surfaces?.blockedAt(x, z, ground, ground + settings.height, settings.stepUp)) return null;
    // Level under both wheels and both sides: not on a stair, a ramp, or a ledge's edge
    const fx = Math.sin(headingHere), fz = Math.cos(headingHere);
    for (const [along, across] of [[0.55, 0], [-0.55, 0], [0, 0.3], [0, -0.3]]) {
      const px = x + fx * along + fz * across, pz = z + fz * along - fx * across;
      if (Math.abs(mover.groundAt(px, pz, ground + 0.3) - ground) > 0.06) return null;
    }
    return ground;
  }

  // Is the straight line between two points clear of walls at knee height?
  const clear = (ax, az, bx, bz, y) => !world.collision || world.collision.raycast(ax, az, bx, bz, y + 0.4, y + 0.4, 0.05) >= 1;

  // Put the scooter on open ground near the player, ahead of where they look if possible.
  // player: { x, y, z }; facing: the view direction (yaw: forward is (-sin, -cos)); busy(x, z): someone is standing there.
  // Summoning again moves the same scooter. -> { ok, x, z } or { ok: false, why }
  function summon(player, facing, busy = () => false) {
    if (riding) return { ok: false, why: 'riding' };
    const forward = Math.atan2(-Math.sin(facing), -Math.cos(facing)); // as a heading
    const angles = [0.35, -0.35, 0.8, -0.8, 1.3, -1.3, 0, 1.9, -1.9, 2.5, -2.5, Math.PI];
    for (const distance of settings.summonAt) {
      for (const angle of angles) {
        const h = forward + angle, x = player.x + Math.sin(h) * distance, z = player.z + Math.cos(h) * distance;
        const ground = standable(x, z, player.y, forward);
        if (ground === null || !clear(player.x, player.z, x, z, player.y) || busy(x, z)) continue;
        mover.teleport(x, z, ground + 0.05);
        heading = forward; // pointing the way the player looks, ready to step on
        speed = 0; accel = 0; steer = 0; lean = 0;
        placed = true;
        return { ok: true, x: s.x, z: s.z };
      }
    }
    return { ok: false, why: 'no room' };
  }

  // Close enough to step on: within reach, about the same height, nothing between
  function canMount(player) {
    if (!placed || riding || Math.abs(speed) > 0.5) return false;
    if (Math.hypot(player.x - s.x, player.z - s.z) > settings.reach || Math.abs(player.y - s.y) > 0.6) return false;
    return clear(player.x, player.z, s.x, s.z, Math.max(player.y, s.y));
  }

  function mount() {
    if (!placed || riding) return false;
    riding = true;
    speed = 0; accel = 0; steer = 0;
    return true;
  }

  // Where the rider can step off: beside the deck (left, then right), behind, in front; else on the deck's own spot.
  // -> { x, z }
  function stepOffSpot() {
    const fx = Math.sin(heading), fz = Math.cos(heading);
    const options = [[0, 0.65], [0, -0.65], [-0.95, 0], [0.95, 0], [-0.7, 0.6], [-0.7, -0.6]];
    for (const [along, left] of options) {
      // along: meters ahead; left: meters to the rider's left, which is (cos h, -sin h)
      const x = s.x + fx * along + fz * left, z = s.z + fz * along - fx * left;
      if (!world.collision) return { x, z };
      if (world.collision.isInsideBuilding(x, z, s.y)) continue;
      const free = world.collision.resolve(x, z, 0.32, s.y + 0.02, s.y + 1.75);
      if (Math.hypot(free.x - x, free.z - z) > 0.01) continue;
      if (Math.abs(mover.groundAt(x, z, s.y + 0.3) - s.y) > 0.35) continue;
      if (!clear(s.x, s.z, x, z, s.y)) continue;
      return { x, z };
    }
    return { x: s.x, z: s.z };
  }

  // Off it, onto the ground beside it. jump: leaping off (the scooter rolls on and coasts to a stop).
  // -> where the rider stands, { x, z }
  function dismount({ jump = false } = {}) {
    if (!riding) return null;
    riding = false;
    steer = 0;
    if (!jump) { speed = 0; accel = 0; }
    return jump ? { x: s.x, z: s.z } : stepOffSpot();
  }

  // Next mode up, round to the first. Slowing to a lower top speed is gradual (see step).
  function cycleMode() { mode = (mode + 1) % settings.modes.length; return settings.modes[mode]; }

  // ---------- one frame ----------
  // input: { forward: -1..1 (W = 1, S = -1), steer: -1..1 (D = 1) }; ignored when nobody rides.
  // people(state, before, dt): { x, z } the body is pushed back by from running into someone (optional)
  function step(dt, input = {}, people = null) {
    if (!placed) return;
    bumped = 0;
    if (dt <= 0) return;
    const top = settings.modes[mode].top;
    const throttle = riding ? Math.max(-1, Math.min(1, input.forward ?? 0)) : 0;
    const wantSteer = riding ? Math.max(-1, Math.min(1, input.steer ?? 0)) : 0;
    // What the keys ask of the speed, in m/s each second
    const mine = settings.modes[mode];
    let target = 0;
    if (!riding) target = -Math.sign(speed) * settings.rollOut; // nobody on it: rolling to a stop
    else if (throttle > 0) {
      if (speed < -STOPPED) target = settings.brake; // stopping a backward roll first
      else if (speed > top) target = -settings.overTop; // just changed down: slowing to the new top speed
      else target = mine.accel * throttle * Math.max(0.15, Math.min(1, (top - speed) / (top * 0.3))); // pulling hard, easing off near the top
    } else if (throttle < 0) {
      if (speed > 0) target = settings.brake * throttle; // braking
      else if (rest >= settings.reverseAfter || speed < 0) target = speed > -settings.reverse ? -settings.reverseAccel : 0; // stopped a moment: backing up
    } else target = speed > top ? -settings.overTop : -Math.sign(speed) * settings.coast; // nothing held: coasting down
    const slowing = target * speed < 0;
    accel += (target - accel) * Math.min(1, dt * JERK);
    let next = speed + accel * dt;
    if (slowing && next * speed <= 0) { next = 0; accel = 0; } // braking or coasting comes to rest, never through into reverse
    if (throttle > 0 && speed <= top && next > top) { next = top; accel = 0; }
    if (speed > top && next < top && throttle >= 0) { next = top; accel = 0; } // eased down to the lower mode's top speed
    if (throttle < 0 && next < -settings.reverse) next = -settings.reverse;
    if (speed === 0 && target === 0) { next = 0; accel = 0; }
    speed = next;
    rest = speed === 0 ? rest + dt : 0;

    // Steering: quick at a walk, wide at speed; turning on the spot when stopped (the rider shuffles it round)
    steer += (wantSteer - steer) * Math.min(1, dt * STEER_RATE);
    const v = Math.abs(speed);
    const rate = (settings.pivot + (settings.turn - settings.pivot) * Math.min(1, v / 1.5)) / (1 + v / settings.turnFade);
    heading -= steer * rate * dt * (speed < -STOPPED ? -1 : 1); // D turns right: the heading angle decreases
    heading = Math.atan2(Math.sin(heading), Math.cos(heading));
    lean += (steer * Math.min(1, v / 6) * 0.2 - lean) * Math.min(1, dt * 6); // leaning into a turn

    if (v < 1e-4) { mover.step(dt, {}); return; }
    // A stair, a steep ramp or a drop just ahead: as good as a wall
    const dir = Math.sign(speed), fx = Math.sin(heading) * dir, fz = Math.cos(heading) * dir;
    // The ground is looked at every SAMPLE meters out to LOOK plus this frame's travel, and over any
    // WINDOW of it a rise or fall of more than a curb and steeper than MAX_GRADE is a stair, a steep ramp
    // or a ledge (a single curb, up or down, is fine: the mover steps it like a walker)
    if (s.grounded) {
      const ahead = LOOK + v * dt, limit = Math.max(settings.stepUp + 0.03, WINDOW * MAX_GRADE);
      const heights = [s.y];
      let steep = false;
      for (let d = SAMPLE; d < ahead + SAMPLE / 2 && !steep; d += SAMPLE) {
        const ground = mover.groundAt(s.x + fx * d, s.z + fz * d, heights.at(-1) + 0.3);
        heights.push(ground);
        const back = heights[Math.max(0, heights.length - 1 - WINDOW / SAMPLE)];
        if (!Number.isFinite(ground) || Math.abs(ground - back) > limit) steep = true;
      }
      if (steep) {
        bumped = v; speed = 0; accel = 0;
        mover.step(dt, {});
        return;
      }
    }
    const beforeX = s.x, beforeZ = s.z;
    // In pieces no longer than a body is wide, so nobody is passed straight through between two frames
    const pieces = people ? Math.max(1, Math.ceil((v * dt) / PIECE)) : 1, h = dt / pieces;
    for (let i = 0; i < pieces; i++) {
      const fromX = s.x, fromZ = s.z;
      mover.step(h, { x: fx, z: fz, speed: v });
      if (!people) continue;
      const back = people(s, { x: fromX, z: fromZ }, h);
      if (back && (back.x || back.z)) mover.nudge(back.x, back.z);
    }
    // Only the part of the move that got through keeps its speed: head-on into a wall stops it; at a
    // glancing angle it scrapes along, turning to follow the wall (a person in the way slows it too)
    const mx = s.x - beforeX, mz = s.z - beforeZ, got = Math.hypot(mx, mz) / dt;
    const kept = Math.max(0, Math.min(v, got + 0.05));
    if (kept < v - 0.3) {
      bumped = v - kept; speed = dir * kept; accel = Math.min(0, accel * dir) * dir;
      if (got > 0.5 && riding) {
        const along = Math.atan2(mx * dir, mz * dir);
        heading += Math.atan2(Math.sin(along - heading), Math.cos(along - heading)) * Math.min(1, dt * 10);
      }
    }
  }

  return {
    summon, canMount, mount, dismount, cycleMode, step,
    mover,
    state: s, // { x, y, z, grounded, ... } of the scooter
    get placed() { return placed; },
    get riding() { return riding; },
    get heading() { return heading; }, set heading(value) { heading = value; },
    get speed() { return speed; },
    get steer() { return steer; },
    get lean() { return lean; },
    get bumped() { return bumped; },
    get mode() { return settings.modes[mode]; },
    get modeIndex() { return mode; },
    get moving() { return Math.abs(speed) > STOPPED; },
    // Put it somewhere directly (a correction from the server, and the checks). y: the height it stands at, so
    // it stays on that floor where floors are stacked (a Coliseum tunnel under the stands); without y, the highest
    place(x, z, h = 0, y = null) { mover.teleport(x, z, Number.isFinite(y) ? y + 0.05 : Infinity); heading = h; speed = 0; accel = 0; steer = 0; lean = 0; placed = true; },
    // Gone (the server has no scooter for this player): B summons it again. Never while riding it.
    remove() { if (riding) return false; placed = false; speed = 0; accel = 0; steer = 0; lean = 0; return true; },
  };
}
