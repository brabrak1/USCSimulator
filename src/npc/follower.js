// Walks one body along a route (a list of [x, z] points) using the game's
// ordinary mover, so walls, steps, and ramps behave as they do for the
// player. It knows nothing about destinations, looks, or drawing.
//
// Progress is measured as meters covered along the route, not by touching
// each point: the body aims at a spot a little way ahead on the line, so it
// rounds corners smoothly and can never circle a point it has just missed.
//
// Two ways of walking the same route (population.js picks one per student):
//   update  near the player: the mover, collision, sidesteps round people,
//           easing off for sharp corners, stairs, and the end of the route
//   glide   far away: the body slides along the route line itself at its own
//           pace (the line was walk-tested when the network was built), with
//           any sidestep fading out over a few meters. Switching back simply
//           carries on from that point of the line: nothing is reset.

const LOOK_AHEAD = 0.9; // meters ahead on the line that the body aims at
const ARRIVE = 0.12; // close enough to the end to count as there
const FADE = 5; // meters from either end of a route over which a sidestep fades away
const TURN_RATE = 7; // how quickly the body turns to face where it is going
const CORNER = 2.5; // meters before a sharp turn in the route where the body starts easing off (more for a faster walker)
const CORNER_TIME = 0.9; // ...seconds of walking at their pace, when that is farther
const STAIR_PACE = 0.8; // share of the pace kept on a stair or a steep ramp
const STAIR_SPEED = 2.4; // and never faster than this on one, meters per second

// world: the same { collision, surfaces } the mover uses (only looked at, to aim sensibly)
export function createFollower(mover, world = {}) {
  const body = mover.radius ?? 0.3;
  const s = mover.state;
  let points = null, going = false, lengths = [], starts = [], total = 0, index = 0;
  let speed = 0, covered = 0, mark = 0, stalled = 0, lateral = 0, offset = 0;
  let heading = 0, dirX = 0, dirZ = 1;
  let markX = 0, markZ = 0;
  let regains = 0, regainedAt = -9;
  let skirt = 0, skirtBy = 0; // seconds left of walking round the side of something in the way; meters right of the line to aim
  let regain = 0, still = 0, keepToLine = -1; // seconds left of heading back to the line; seconds not moving at all; no sidestep before this many meters
  let direct = -1, directIndex = 0; // >= 0 while heading straight for the next point (see update)
  let gliding = false, drift = 0; // gliding: see glide; drift: meters right of the line while gliding, fading out
  let climbCheck = 0, climbing = false; // a stair or ramp just ahead (checked a few times a second)

  // points: [[x, z], ...] starting where the body stands. stopShort: meters before the last point to stop at.
  function start(route, { pace, stopShort = 0 }) {
    points = route.filter((p, i) => i === 0 || Math.hypot(p[0] - route[i - 1][0], p[1] - route[i - 1][1]) > 0.01);
    lengths = []; starts = []; total = 0;
    for (let i = 0; i + 1 < points.length; i++) {
      const length = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
      starts.push(total); lengths.push(length); total += length;
    }
    total = Math.max(0, total - stopShort);
    index = 0; going = true; gliding = false; drift = 0; climbCheck = 0; climbing = false; regain = 0; skirt = 0; regains = 0; regainedAt = -9; still = 0; keepToLine = -1; direct = -1; directIndex = 0; markX = s.x; markZ = s.z; speed = pace; covered = 0; mark = 0; stalled = 0; offset = 0; lateral = 0;
  }

  // Where the body is relative to one stretch: how far along (0..1), and how far to its right
  function along(i) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1], length = lengths[i];
    const ux = (bx - ax) / length, uz = (bz - az) / length;
    const raw = ((s.x - ax) * ux + (s.z - az) * uz) / length, t = Math.max(0, Math.min(1, raw));
    const px = ax + ux * length * t, pz = az + uz * length * t;
    return { raw, t, ux, uz, away: Math.hypot(s.x - px, s.z - pz), side: (s.x - ax) * -uz + (s.z - az) * ux };
  }

  // The point `meters` along the route, and the direction of travel there
  function pointAt(meters) {
    let i = index;
    while (i + 1 < lengths.length && starts[i + 1] <= meters) i++;
    const t = Math.max(0, Math.min(1, (meters - starts[i]) / lengths[i]));
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, ux: (bx - ax) / lengths[i], uz: (bz - az) / lengths[i] };
  }

  // One frame. slow: 0..1 share of the pace to use; sidestep: meters to the right of the line to aim for.
  // -> 'walking' | 'arrived'
  function update(dt, { slow = 1, sidestep = 0 } = {}) {
    if (!going) return 'arrived';
    if (lengths.length === 0) { finish(dt); return 'arrived'; }
    if (gliding) { gliding = false; offset = drift; direct = -1; regain = 0; still = 0; } // back from gliding: on from the same point
    // Which stretch of the route the body is on: move on once past its end,
    // or once alongside the next one (cutting a corner, or doubling back)
    let here = along(index);
    for (let guard = 0; guard < 8 && index + 1 < lengths.length; guard++) {
      const next = along(index + 1);
      const atEnd = (1 - here.raw) * lengths[index] < 0.1; // within a hand's width of this stretch's end counts as there
      if (!(atEnd || (next.raw > 0 && next.raw < 1 && next.away <= here.away + 0.02))) break;
      index++; here = next;
    }
    covered = Math.max(covered, starts[index] + here.t * lengths[index]);
    lateral = here.side;
    dirX = here.ux; dirZ = here.uz;
    const remaining = total - covered;
    // There, or as near as a body can stand when the last point is tight against a wall
    if (remaining <= ARRIVE || (remaining < 0.45 && stalled > 0.5)) { finish(dt); return 'arrived'; }

    // Sidesteps ease in and out, and fade to nothing toward either end of the
    // route, where it leaves or reaches a door or a waiting spot
    const wanted = covered < keepToLine ? 0 : sidestep * Math.max(0, Math.min(1, (remaining - 1) / FADE, covered / FADE, (covered - keepToLine) / FADE + 0.001));
    offset += (wanted - offset) * Math.min(1, dt * 3);
    // Normally: a spot a little ahead on the line. But where the line passes
    // close to a wall, the body can come to rest against it short of that
    // spot. Then it does what the network's own walk test did when it proved
    // this stretch: head straight for the next point of the route and slide
    // along the wall, until it is clear.
    if (stalled > 0.35 && direct < 0) direct = covered;
    if (direct >= 0 && (covered > direct + 2.5 || index !== directIndex)) { if (covered > direct + 2.5) direct = -1; directIndex = index; }
    // Stopped dead (walking beside the line led into a corner): go back to the
    // line itself, a step behind, and carry on from there
    // (twice at most in one place: after that it counts as blocked, and the student decides what to do)
    if (covered > regainedAt + 3) regains = 0;
    // The second time, already pushed well to one side of the line (sliding along something that
    // stands across it), it walks round that side instead: wide of the line, a little way ahead
    if (still > 0.8 && regain <= 0 && skirt <= 0 && regains < 2) {
      if (regains === 1 && Math.abs(lateral) > 0.5) { skirt = 1.2; skirtBy = lateral + Math.sign(lateral) * 1.2; }
      else { regain = 1.5; keepToLine = covered + 8; } // and stay on the line for the next few meters
      regains++; regainedAt = covered; still = 0;
    }
    let tx, tz;
    if (skirt > 0) {
      skirt -= dt;
      const aim = pointAt(Math.min(total, covered + 1.5));
      tx = aim.x - aim.uz * skirtBy; tz = aim.z + aim.ux * skirtBy; offset = 0;
    } else if (regain > 0) {
      regain -= dt;
      const back = pointAt(Math.max(0, covered - 0.7));
      tx = back.x; tz = back.z; offset = 0;
      if (Math.hypot(tx - s.x, tz - s.z) < 0.12) regain = 0;
    } else if (direct >= 0) { [tx, tz] = points[Math.min(points.length - 1, index + 1)]; offset = 0; }
    else {
      const aim = pointAt(Math.min(total, covered + LOOK_AHEAD));
      tx = aim.x - aim.uz * offset; tz = aim.z + aim.ux * offset;
      // Some mapped lines run within a body's width of a wall, where the spot
      // ahead cannot be stood on. There, too, head for the next point of the route.
      if (world.collision) {
        const free = world.collision.resolve(aim.x, aim.z, body, s.y + 0.01, s.y + 1.75);
        if (Math.hypot(free.x - aim.x, free.z - aim.z) > 0.02) { direct = covered; directIndex = index; [tx, tz] = points[Math.min(points.length - 1, index + 1)]; offset = 0; }
      }
    }
    const dx = tx - s.x, dz = tz - s.z, reach = Math.hypot(dx, dz);
    // Ease down near the end, and never ask for more than reaches the aim point; ease off for a sharp turn just ahead, and on stairs
    const pace = Math.min(speed * slow * easing(dt), Math.max(0.45, remaining * 1.8), dt > 0 ? reach / dt : 0);
    mover.step(dt, { x: dx, z: dz, speed: pace });
    // Asked to walk, and going nowhere (under 5% of the pace, but never more than 0.125 m/s: creeping
    // round a wall's corner is still getting somewhere, however fast the walker)
    still = pace > 0.3 && s.moved < dt * Math.min(0.125, pace * 0.05) ? still + dt : 0;
    if (reach > 0.05 && pace > 0.05) turnToward(Math.atan2(dx, dz), dt);

    // Progress is meters gained along the route, or the body really getting
    // somewhere (working its way round a corner the line cuts close to)
    if (covered > mark + 0.25 || (regains < 2 && regain <= 0 && Math.hypot(s.x - markX, s.z - markZ) > 0.4)) { mark = covered; markX = s.x; markZ = s.z; stalled = 0; } else stalled += dt;
    return 'walking';
  }

  // Share of the pace to keep: less before a sharp turn in the route (the sharper and nearer, the slower), and on a stair or steep ramp
  function easing(dt) {
    let keep = 1;
    const corner = Math.max(CORNER, speed * CORNER_TIME);
    for (let i = index; i + 1 < lengths.length && starts[i + 1] - covered < corner; i++) {
      const before = starts[i + 1] - covered;
      if (before < 0) continue;
      const [ax, az] = points[i], [bx, bz] = points[i + 1], [cx, cz] = points[i + 2];
      const turn = Math.acos(Math.max(-1, Math.min(1, ((bx - ax) * (cx - bx) + (bz - az) * (cz - bz)) / (lengths[i] * lengths[i + 1]))));
      if (turn < 0.6 || lengths[i + 1] < 0.4) continue; // gentle, or a tiny jog in the line
      const slowest = Math.max(0.55, 1 - turn * 0.28);
      keep = Math.min(keep, 1 - (1 - slowest) * Math.min(1, (corner - before) / (corner - 0.6)));
    }
    climbCheck -= dt;
    if (climbCheck <= 0 && world.surfaces) {
      climbCheck = 0.25;
      const ahead = pointAt(Math.min(total, covered + 1));
      climbing = Math.abs(world.surfaces.heightAt(ahead.x, ahead.z, s.y + 0.3, 0.45) - s.y) > 0.12;
    }
    return climbing ? Math.min(keep, STAIR_PACE, speed > 0 ? STAIR_SPEED / speed : 1) : keep;
  }

  // Far from the player: slide along the route line at the student's pace (see the top of this file). -> 'walking' | 'arrived'
  function glide(dt) {
    if (!going) return 'arrived';
    if (lengths.length === 0) { going = false; s.moved = 0; return 'arrived'; }
    if (!gliding) {
      // From walking with the mover: on from the nearest point of the line, with any sidestep fading out
      gliding = true;
      const here = along(index);
      covered = Math.max(covered, starts[index] + here.t * lengths[index]);
      drift = Math.max(-1.2, Math.min(1.2, here.side));
    }
    const fromX = s.x, fromZ = s.z;
    let left = speed * dt;
    while (left > 1e-6 && covered < total) {
      const step = Math.min(left, 0.5);
      left -= step;
      covered = Math.min(total, covered + step);
      while (index + 1 < lengths.length && starts[index + 1] <= covered) index++;
      drift *= Math.max(0, 1 - step * 0.8);
      const p = pointAt(covered);
      mover.glideTo(p.x - p.uz * drift, p.z + p.ux * drift);
      dirX = p.ux; dirZ = p.uz;
    }
    s.moved = Math.hypot(s.x - fromX, s.z - fromZ);
    lateral = drift; mark = covered; markX = s.x; markZ = s.z; stalled = 0; still = 0;
    if (s.moved > 1e-4) turnToward(Math.atan2(dirX, dirZ), dt);
    if (total - covered <= ARRIVE) { going = false; return 'arrived'; }
    return 'walking';
  }

  function turnToward(target, dt) {
    let turn = target - heading;
    turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2; // the short way round
    heading += turn * Math.min(1, dt * TURN_RATE);
  }

  function finish(dt) { going = false; mover.step(dt, {}); }

  return {
    start, update, glide,
    stop() { going = false; },
    get gliding() { return gliding; },
    stand(dt) { mover.step(dt, {}); }, // a frame of standing still (gravity still applies)
    forgive() { stalled = 0; mark = covered; markX = s.x; markZ = s.z; },
    get active() { return going; },
    get heading() { return heading; }, set heading(value) { heading = value; },
    get direction() { return { x: dirX, z: dirZ }; },
    get lateral() { return lateral; }, // meters to the right of the route line
    get covered() { return covered; }, get remaining() { return total - covered; },
    get stalled() { return stalled; }, // seconds since the last real progress
    // The way back: from where the body stands to where this route began
    // Back along the ground already covered, at most `most` meters (a few steps back, not the whole way)
    walkedBack(most = Infinity) {
      if (!points) return [[s.x, s.z]];
      const out = [[s.x, s.z]];
      let left = most;
      for (let i = index; i >= 0 && left > 0; i--) {
        const [px, pz] = out.at(-1), [qx, qz] = points[i], l = Math.hypot(qx - px, qz - pz);
        if (l <= left) { out.push(points[i]); left -= l; } else { const k = left / l; out.push([px + (qx - px) * k, pz + (qz - pz) * k]); left = 0; }
      }
      return out;
    },
    // What is left: from where the body stands to the route's last point
    ahead() { return points ? [[s.x, s.z], ...points.slice(index + 1)] : [[s.x, s.z]]; },
  };
}
