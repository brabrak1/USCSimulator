// Personal space: how a walking student reacts to the people around them
// (other students and the player), and where across a path they walk. It is
// deliberately simple. Each frame it answers two things for one walker: how
// much to slow down, and how far to one side of their route to walk. It is
// not a crowd simulation, and bodies do not physically block each other.
//
// Nobody is ever sent sideways onto ground that the game's own collision
// does not show as open and level with the path: not into a wall, a
// fountain, off a stair, or over an edge.

export function createSpacing(world, { space = 0.9, radius = 0.3, reach = 1.3 } = {}) {
  const level = (x, z) => world.surfaces?.heightAt(x, z) ?? 0;
  const unblocked = (x, z, margin = 0) => { if (!world.collision) return true; const y = level(x, z), p = world.collision.resolve(x, z, radius + margin, y + 0.01, y + 1.75); return Math.hypot(p.x - x, p.z - z) <= 0.01; };
  // Free ground at this height (used for waiting spots)
  const open = (x, z, y) => unblocked(x, z) && Math.abs(level(x, z) - y) <= 0.06;
  // Is the ground open `offset` meters to the right of the route, here and for
  // the next few meters, and level with the route beside it (stairs are level across)?
  function clearAt(me, offset) {
    const rx = -me.dirZ, rz = me.dirX; // right-hand direction
    const lineX = me.x - rx * me.lateral, lineZ = me.z - rz * me.lateral; // the spot on the route beside us
    for (const ahead of [0, 1, 2, 3.5]) {
      const bx = lineX + me.dirX * ahead, bz = lineZ + me.dirZ * ahead, onRoute = level(bx, bz);
      for (const share of [0.5, 1]) {
        const x = bx + rx * offset * share, z = bz + rz * offset * share;
        if (!unblocked(x, z, 0.12) || Math.abs(level(x, z) - onRoute) > 0.06) return false; // with a little to spare
      }
    }
    return true;
  }
  // The student's own side of the path, as far as there is room for it (checked a few times a second)
  function lane(me, dt) {
    me.laneCheck = (me.laneCheck ?? 0) - dt;
    if (me.laneCheck <= 0) {
      me.laneCheck = 0.3;
      me.laneNow = [me.lane, me.lane / 2].find((o) => Math.abs(o) > 0.05 && clearAt(me, o)) ?? 0;
    }
    return me.laneNow ?? 0;
  }

  // me: { id, x, y, z, dirX, dirZ, lateral, pace, lane } (kept by the caller between frames);
  // others: [{ id, x, z, vx, vz, yields, parked }]   ->   { slow, sidestep, waitingFor }
  //   parked: sitting down or standing about, with nowhere to be soon: walked round, or squeezed past, never waited for
  const lanes = []; // stretches of our route line taken up by people ahead, as [from, to] meters to the right
  function advise(me, others, dt = 0) {
    let slow = 1, waitingFor = null, nearest = null;
    if (me.givingWay > 0) { me.givingWay -= dt; slow = 0.3; } // once begun, giving way lasts a moment (no stop-start shuffle)
    const own = lane(me, dt);
    lanes.length = 0;
    for (const other of others) {
      if (other.id === me.id) continue;
      const dx = other.x - me.x, dz = other.z - me.z, distance = Math.hypot(dx, dz);
      if (distance > 7.5) continue;
      const mustYield = !other.parked && (other.yields !== true || me.id < other.id); // fixed, so two students never both freeze
      const ahead = dx * me.dirX + dz * me.dirZ;
      const side = dx * -me.dirZ + dz * me.dirX; // + = to our right
      const theirSpeed = Math.hypot(other.vx, other.vz), theirWay = other.vx * me.dirX + other.vz * me.dirZ;

      // Paths about to cross: the one who yields slows and lets the other go first
      const wx = other.vx - me.dirX * me.pace, wz = other.vz - me.dirZ * me.pace, closing = wx * wx + wz * wz;
      if (mustYield && theirSpeed > 0.3 && theirWay > -0.7 * theirSpeed && theirWay < 0.6 * theirSpeed) {
        const when = closing > 0.01 ? -(dx * wx + dz * wz) / closing : -1;
        if (when > 0 && when < 3 && Math.hypot(dx + wx * when, dz + wz * when) < space * 1.25) { slow = Math.min(slow, 0.3); me.givingWay = 0.8; }
      }
      if (ahead < -0.1) continue; // behind us: theirs to deal with

      const onLine = side + me.lateral; // where they are relative to our route line
      const sameWay = theirWay > me.pace * 0.6, slower = theirWay < me.pace - 0.08;
      if (sameWay && !slower) {
        // Someone going our way at our own pace: drop back to a few meters (strangers do not walk on each other's heels)
        if (Math.abs(side) < space && ahead < 3.4) slow = Math.min(slow, Math.max(0.5, (distance - 2) / 1.4));
      } else if (ahead < (theirSpeed > 0.3 && !sameWay ? 7 : 3.5)) {
        // Standing ahead, coming toward us, or walking our way more slowly: note which part of our line they take up
        if (Math.abs(onLine - own) < space + reach) lanes.push([onLine - space, onLine + space]);
        if (Math.abs(onLine - own) < space && (!nearest || distance < nearest.distance)) nearest = { distance, other, mustYield, sameWay };
      }
      // Closing on someone just ahead: brake, down to a stop if need be
      // (only someone really in front: a person already being passed, half a pace to one side, is no reason to stop)
      if (mustYield && distance < 1.5 && ahead > 0.1 && Math.abs(side) < 0.55 && dx * wx + dz * wz < 0) {
        slow = Math.min(slow, Math.max(sameWay ? 0.3 : 0, (distance - 0.65) / 0.85));
        if (slow < 0.2) waitingFor = other.id;
      }
    }

    // Someone is in our way: the smallest move from our own side that clears everyone and is open ground
    let sidestep = own;
    if (!nearest) me.passing = null;
    else {
      const free = (o) => lanes.every(([from, to]) => o <= from + 0.01 || o >= to - 0.01);
      // People keep to the right unless the left is clearly the shorter way, and
      // once a side is chosen for someone it is kept, so two walkers never dither
      const cost = (o) => Math.abs(o - own) - (o > own ? 0.5 : 0) - (me.passing?.id === nearest.other.id && Math.sign(o - own) === me.passing.sign ? 2 : 0);
      const options = lanes.flat().filter((o) => Math.abs(o) <= reach && free(o)).sort((p, q) => cost(p) - cost(q));
      const usable = options.find((o) => clearAt(me, o));
      if (usable !== undefined) { sidestep = usable; me.passing = { id: nearest.other.id, sign: Math.sign(usable - own) }; }
      else if (nearest.sameWay) slow = Math.min(slow, Math.max(0.3, (nearest.distance - 0.7) / 1.3)); // no room to overtake: follow
      else if (nearest.mustYield) { slow = Math.min(slow, Math.max(0, (nearest.distance - 0.75) / 1.2)); waitingFor = nearest.other.id; } // no room: wait
      else slow = Math.min(slow, 0.6); // no room, and the other student is the one waiting: squeeze past
    }
    return { slow, sidestep, waitingFor };
  }

  return { advise, open };
}
