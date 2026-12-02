// Personal space: how a walking student reacts to the people around them
// (other students and the player). It is deliberately simple. Each frame it
// answers two things for one walker: how much to slow down, and how far to
// step to one side of their route. It is not a crowd simulation.
//
// A sidestep is only suggested where the game's own collision says the
// ground there is open and level: never into a wall, a fountain, or over an edge.

export function createSpacing(world, { space = 0.8, radius = 0.3, reach = 1.1 } = {}) {
  const level = (x, z) => world.surfaces?.heightAt(x, z) ?? 0;
  function open(x, z, y) {
    if (world.collision) { const p = world.collision.resolve(x, z, radius); if (Math.hypot(p.x - x, p.z - z) > 0.01) return false; }
    return Math.abs(level(x, z) - y) <= 0.06;
  }
  // Is the ground open at this sidestep, here and for the next two meters?
  function clearAt(me, offset) {
    const rx = -me.dirZ, rz = me.dirX, shift = offset - me.lateral; // right-hand direction; how far from where we are
    for (const ahead of [0, 1, 2]) {
      for (const share of [0.5, 1]) {
        if (!open(me.x + me.dirX * ahead + rx * shift * share, me.z + me.dirZ * ahead + rz * shift * share, me.y)) return false;
      }
    }
    return true;
  }

  // me: { id, x, y, z, dirX, dirZ, lateral, pace } (kept by the caller between frames); others: [{ id, x, z, vx, vz, yields }]
  // -> { slow, sidestep, waitingFor }
  const lanes = []; // stretches of our route line taken up by people ahead, as [from, to] meters to the right
  function advise(me, others, dt = 0) {
    let slow = 1, waitingFor = null, nearest = null;
    if (me.givingWay > 0) { me.givingWay -= dt; slow = 0.3; } // once begun, giving way lasts a moment (no stop-start shuffle)
    lanes.length = 0;
    for (const other of others) {
      if (other.id === me.id) continue;
      const dx = other.x - me.x, dz = other.z - me.z, distance = Math.hypot(dx, dz);
      if (distance > 7.5) continue;
      const mustYield = other.yields !== true || me.id < other.id; // fixed, so two students never both freeze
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

      if (theirWay > me.pace * 0.6) {
        // Following someone: hang back rather than push past
        if (Math.abs(side) < space && ahead < 2.8) slow = Math.min(slow, Math.max(0.3, (distance - 0.7) / 1.3));
      } else if (ahead < (theirSpeed > 0.3 ? 7 : 3.5)) {
        // Standing ahead or coming toward us: note which part of our line they take up
        const onLine = side + me.lateral;
        if (Math.abs(onLine) < space + reach) lanes.push([onLine - space, onLine + space]);
        if (Math.abs(onLine) < space && (!nearest || distance < nearest.distance)) nearest = { distance, other, mustYield };
      }
      // Closing on someone just ahead: brake, down to a stop if need be
      if (mustYield && distance < 1.5 && ahead > 0.1 && Math.abs(side) < space && dx * wx + dz * wz < 0) {
        slow = Math.min(slow, Math.max(0, (distance - 0.65) / 0.85));
        if (slow < 0.2) waitingFor = other.id;
      }
    }

    // Someone is on our line: take the smallest sidestep that clears everyone and is open ground
    let sidestep = 0;
    if (!nearest) me.passing = null;
    else {
      const free = (o) => lanes.every(([from, to]) => o <= from + 0.01 || o >= to - 0.01);
      // People keep to the right unless the left is clearly the shorter way, and
      // once a side is chosen for someone it is kept, so two walkers never dither
      const cost = (o) => Math.abs(o) - (o > 0 ? 0.5 : 0) - (me.passing?.id === nearest.other.id && Math.sign(o) === me.passing.sign ? 2 : 0);
      const options = lanes.flat().filter((o) => Math.abs(o) <= reach && free(o)).sort((p, q) => cost(p) - cost(q));
      const usable = options.find((o) => clearAt(me, o));
      if (usable !== undefined) me.passing = { id: nearest.other.id, sign: Math.sign(usable) };
      if (usable !== undefined) sidestep = usable;
      else if (nearest.mustYield) { slow = Math.min(slow, Math.max(0, (nearest.distance - 0.75) / 1.2)); waitingFor = nearest.other.id; } // no room: wait
      else slow = Math.min(slow, 0.6); // no room, and the other student is the one waiting: squeeze past
    }
    return { slow, sidestep, waitingFor };
  }

  return { advise, open };
}
