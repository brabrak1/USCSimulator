// Walks one body along a route (a list of [x, z] points) using the game's
// ordinary mover, so walls, steps, and ramps behave as they do for the
// player. It knows nothing about destinations, looks, or drawing.
//
// Progress is measured as meters covered along the route, not by touching
// each point: the body aims at a spot a little way ahead on the line, so it
// rounds corners smoothly and can never circle a point it has just missed.

const LOOK_AHEAD = 0.9; // meters ahead on the line that the body aims at
const ARRIVE = 0.12; // close enough to the end to count as there
const TURN_RATE = 7; // how quickly the body turns to face where it is going

export function createFollower(mover) {
  const s = mover.state;
  let points = null, going = false, lengths = [], starts = [], total = 0, index = 0;
  let speed = 0, covered = 0, mark = 0, stalled = 0, lateral = 0, offset = 0;
  let heading = 0, dirX = 0, dirZ = 1;

  // points: [[x, z], ...] starting where the body stands. stopShort: meters before the last point to stop at.
  function start(route, { pace, stopShort = 0 }) {
    points = route.filter((p, i) => i === 0 || Math.hypot(p[0] - route[i - 1][0], p[1] - route[i - 1][1]) > 0.01);
    lengths = []; starts = []; total = 0;
    for (let i = 0; i + 1 < points.length; i++) {
      const length = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
      starts.push(total); lengths.push(length); total += length;
    }
    total = Math.max(0, total - stopShort);
    index = 0; going = true; speed = pace; covered = 0; mark = 0; stalled = 0; offset = 0; lateral = 0;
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
    // Which stretch of the route the body is on: move on once past its end,
    // or once alongside the next one (cutting a corner, or doubling back)
    let here = along(index);
    for (let guard = 0; guard < 8 && index + 1 < lengths.length; guard++) {
      const next = along(index + 1);
      if (!(here.raw >= 1 || (next.raw > 0 && next.raw < 1 && next.away <= here.away + 0.02))) break;
      index++; here = next;
    }
    covered = Math.max(covered, starts[index] + here.t * lengths[index]);
    lateral = here.side;
    dirX = here.ux; dirZ = here.uz;
    const remaining = total - covered;
    if (remaining <= ARRIVE) { finish(dt); return 'arrived'; }

    // Sidesteps ease in and out, and fade to nothing over the last two meters
    const wanted = sidestep * Math.min(1, remaining / 2);
    offset += (wanted - offset) * Math.min(1, dt * 3);
    const aim = pointAt(Math.min(total, covered + LOOK_AHEAD));
    const tx = aim.x - aim.uz * offset, tz = aim.z + aim.ux * offset;
    const dx = tx - s.x, dz = tz - s.z, reach = Math.hypot(dx, dz);
    // Ease down near the end, and never ask for more than reaches the aim point
    const pace = Math.min(speed * slow, Math.max(0.45, remaining * 2.5), dt > 0 ? reach / dt : 0);
    mover.step(dt, { x: dx, z: dz, speed: pace });
    if (reach > 0.05 && pace > 0.05) turnToward(Math.atan2(dx, dz), dt);

    if (covered > mark + 0.25) { mark = covered; stalled = 0; } else stalled += dt;
    return 'walking';
  }

  function turnToward(target, dt) {
    let turn = target - heading;
    turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2; // the short way round
    heading += turn * Math.min(1, dt * TURN_RATE);
  }

  function finish(dt) { going = false; mover.step(dt, {}); }

  return {
    start, update,
    stop() { going = false; },
    stand(dt) { mover.step(dt, {}); }, // a frame of standing still (gravity still applies)
    forgive() { stalled = 0; mark = covered; },
    get active() { return going; },
    get heading() { return heading; }, set heading(value) { heading = value; },
    get direction() { return { x: dirX, z: dirZ }; },
    get lateral() { return lateral; }, // meters to the right of the route line
    get covered() { return covered; }, get remaining() { return total - covered; },
    get stalled() { return stalled; }, // seconds since the last real progress
    // The way back: from where the body stands to where this route began
    walkedBack() { return points ? [[s.x, s.z], ...points.slice(0, index + 1).reverse()] : [[s.x, s.z]]; },
    // What is left: from where the body stands to the route's last point
    ahead() { return points ? [[s.x, s.z], ...points.slice(index + 1)] : [[s.x, s.z]]; },
  };
}
