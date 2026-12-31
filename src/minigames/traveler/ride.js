// How Traveler carries a rider: speeds, turning, jumping, walls and stairs. No drawing (horse.js
// draws him, traveler.js puts the two together). It has the parts of the scooter's ride that
// walk-controls.js uses, so the player gets on and off him the same way.
//
// The body is a circle with two smaller ones ahead and behind (a horse is long): the middle one
// walks the campus like a person does, stairs and all, and the others push it off the walls.
import { createMover } from '../../player/mover.js';

export const HORSE = {
  canter: 13, gallop: 20, // top speeds, m/s: W, and with Shift (the scooter: 12, 20, 30)
  accel: 8, coast: 4.5, brake: 15, back: 1.6,
  turn: 2.9, turnFade: 9, pivot: 1.7, airTurn: 0.3, // radians a second; the speed at which turning has halved; on the spot; how much of it is left in the air
  radius: 0.45, height: 2.6, stepUp: 0.45, stepDown: 0.6, jumpHeight: 1.7, // the jump clears hedges, benches and low walls
  ends: [[0.95, 0.38], [-0.85, 0.38]], // the chest and the rump: meters ahead of the middle, and their radius
  seat: 0.86, // the rider's feet above the ground, were they standing in the saddle's place
  camera: 5.8, // meters the camera stays behind
  reach: 4.2, // meters from the statue at which E wakes him
  strike: 1.5, ahead: 0.7, // how near a student has to be to be sent flying, measured from this far ahead of the middle
};
// Waking up on the pedestal: seconds at which each part starts, and the leap down
export const WAKE = { up: 0.55, white: [0.35, 1.5], rear: [1.15, 2.55], leap: 2.5, land: 3.2, far: 4.9, high: 0.75, speed: 7 };
const PIECE = 0.25; // meters: the most he moves between two looks at the people round him
const toward = (v, to, most) => (v < to ? Math.min(to, v + most) : Math.max(to, v - most));

export function createHorseRide(world, settings = HORSE) {
  const mover = createMover(world, { radius: settings.radius, height: settings.height, stepUp: settings.stepUp, stepDown: settings.stepDown, jumpHeight: settings.jumpHeight });
  const s = mover.state;
  let riding = false, heading = 0, speed = 0, steer = 0, lean = 0, slope = 0, waking = null;

  // The ends of the horse clear of the walls: pushes the middle by however far they are inside one
  function clearEnds() {
    if (!world.collision) return;
    for (const [along, radius] of settings.ends) {
      const x = s.x + Math.sin(heading) * along, z = s.z + Math.cos(heading) * along;
      const free = world.collision.resolve(x, z, radius, s.y + settings.stepUp, s.y + 1.9);
      const dx = free.x - x, dz = free.z - z, d = Math.hypot(dx, dz);
      if (d > 0.002) { const k = Math.min(1, 0.4 / d); mover.nudge(dx * k, dz * k); }
    }
  }
  // Where the leap from the pedestal comes down
  const landing = (from) => ({ x: from.x + Math.sin(from.facing) * WAKE.far, z: from.z + Math.cos(from.facing) * WAKE.far });

  function wake(dt, spot) {
    waking.t += dt;
    const t = waking.t, to = landing(spot), k = Math.max(0, Math.min(1, (t - WAKE.leap) / (WAKE.land - WAKE.leap)));
    s.x = spot.x + (to.x - spot.x) * k; s.z = spot.z + (to.z - spot.z) * k;
    s.y = spot.top * (1 - k) + (waking.ground ?? 0) * k + WAKE.high * 4 * k * (1 - k);
    s.grounded = k === 0; s.vy = k > 0 ? (0.5 - k) * 12 : 0;
    s.landed = false;
    speed = k > 0 ? WAKE.speed : 0;
    if (k < 1) return;
    waking = null;
    mover.teleport(to.x, to.z, spot.top); // (nudged clear of anything there)
    s.landed = true;
  }

  // input: { forward: -1..1, steer: -1..1 (D = 1), sprint, jump }. people: as the scooter's (scooter/ride.js)
  function step(dt, input = {}, people = null) {
    if (dt <= 0) return;
    if (waking) { wake(dt, waking.spot); return; }
    const forward = riding ? Math.max(-1, Math.min(1, input.forward ?? 0)) : 0, want = riding ? Math.max(-1, Math.min(1, input.steer ?? 0)) : 0;
    const top = input.sprint ? settings.gallop : settings.canter;
    if (s.grounded) { // nothing to push against in the air
      if (forward > 0) speed = speed > top * forward ? toward(speed, top * forward, settings.coast * dt) : toward(speed, top * forward, (speed < 0 ? settings.brake : settings.accel * (1.15 - 0.6 * Math.max(0, speed) / settings.gallop)) * dt);
      else if (forward < 0) speed = speed > 0 ? toward(speed, 0, settings.brake * -forward * dt) : toward(speed, -settings.back, 3 * dt);
      else speed = toward(speed, 0, settings.coast * dt);
    }
    const v = Math.abs(speed);
    steer += (want - steer) * Math.min(1, dt * 8);
    heading -= steer * dt * ((settings.pivot + (settings.turn - settings.pivot) * Math.min(1, v / 2)) / (1 + v / settings.turnFade)) * (speed < -0.05 ? -1 : 1) * (s.grounded ? 1 : settings.airTurn);
    heading = Math.atan2(Math.sin(heading), Math.cos(heading));
    lean += (steer * Math.min(1, v / 10) * 0.14 - lean) * Math.min(1, dt * 6);

    const way = Math.sign(speed) || 1, x = Math.sin(heading) * way, z = Math.cos(heading) * way, fromX = s.x, fromZ = s.z;
    const pieces = Math.max(1, Math.ceil((v * dt) / PIECE)), h = dt / pieces;
    let landed = false, jumped = false, fall = 0;
    for (let i = 0; i < pieces; i++) {
      const before = { x: s.x, z: s.z };
      mover.step(h, { x, z, speed: v, jump: i === 0 && !!input.jump });
      if (s.landed) { landed = true; fall = s.landingSpeed; }
      jumped ||= s.jumped;
      clearEnds();
      const back = people?.(s, before, h);
      if (back && (back.x || back.z)) mover.nudge(back.x, back.z);
    }
    s.landed = landed; s.jumped = jumped; s.landingSpeed = fall;
    // Only what got through keeps its speed; along a wall he turns to follow it
    const mx = s.x - fromX, mz = s.z - fromZ, got = Math.hypot(mx, mz) / dt;
    if (got < v - 0.6) {
      speed = way * Math.min(v, got + 0.05);
      if (got > 1 && riding && speed > 0) { const along = Math.atan2(mx, mz) - heading; heading += Math.atan2(Math.sin(along), Math.cos(along)) * Math.min(1, dt * 8); }
    }
    // The ground under his fore and hind feet, for how he is pitched
    const under = (along) => { const y = mover.groundAt(s.x + Math.sin(heading) * along, s.z + Math.cos(heading) * along, s.y + 0.3); return Number.isFinite(y) && Math.abs(y - s.y) < 0.9 ? y : s.y; };
    const pitch = s.grounded ? Math.atan2(under(0.55) - under(-0.75), 1.3) : 0;
    slope += (Math.max(-0.45, Math.min(0.45, pitch)) - slope) * Math.min(1, dt * 9);
  }

  // Beside him, on whichever side has room; else where he stands. -> { x, z }
  function stepOffSpot() {
    const fx = Math.sin(heading), fz = Math.cos(heading), y = s.y;
    for (const [along, left] of [[0, 0.95], [0, -0.95], [-1.7, 0], [1.9, 0], [0, 0.6], [0, -0.6]]) {
      const x = s.x + fx * along + fz * left, z = s.z + fz * along - fx * left, c = world.collision;
      if (!c) return { x, z };
      if (c.isInsideBuilding(x, z, y) || c.raycast(s.x, s.z, x, z, y + 0.6, y + 0.6, 0.05) < 1) continue;
      const free = c.resolve(x, z, 0.32, y + 0.02, y + 1.75);
      if (Math.hypot(free.x - x, free.z - z) < 0.01) return { x, z };
    }
    return { x: s.x, z: s.z };
  }

  return {
    horse: true, // (the scooter's has none: walk-controls.js, main.js)
    seat: settings.seat, camera: settings.camera, strike: settings.strike, ahead: settings.ahead,
    mover, state: s,
    // On his back. spot: the statue's place (statue-spots.js), from which he wakes and leaps down
    mount() {
      if (riding || !waking) return false;
      riding = true;
      return true;
    },
    // Where he starts from: call before mounting
    wakeAt(spot, ground = 0) { waking = { t: 0, spot, ground }; heading = Math.atan2(Math.sin(spot.facing), Math.cos(spot.facing)); s.x = spot.x; s.y = spot.top; s.z = spot.z; s.vx = s.vy = s.vz = 0; s.grounded = true; speed = steer = lean = slope = 0; },
    dismount() {
      if (!riding) return null;
      riding = false; waking = null; speed = 0; steer = 0;
      return stepOffSpot();
    },
    step, landing,
    // Put somewhere directly (a correction from the server)
    place(x, z, h = 0, y = null) { waking = null; mover.teleport(x, z, Number.isFinite(y) ? y + 0.05 : Infinity); heading = h; speed = steer = lean = 0; },
    get riding() { return riding; },
    get waking() { return waking ? waking.t : null; }, // seconds into waking up, or null
    get heading() { return heading; }, set heading(v) { heading = v; },
    get speed() { return speed; }, get steer() { return steer; }, get lean() { return lean; }, get slope() { return slope; },
  };
}
