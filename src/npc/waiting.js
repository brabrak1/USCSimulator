// Where students stand once they have arrived. An arrival point (a door-front
// or a path junction) has a few waiting spots round it, so several people can
// be there without standing in a line or on top of each other.
//
// Spots are never guessed: each lies on or beside a connection of the
// walking network that leaves the arrival point (so on the path, within the
// width the game draws it), on the same level, and the straight line from the
// arrival point to it is checked against the game's collision. Stairs and
// slopes get no spots.

const ALONG = [1.3, 2.6], BESIDE = [0, 0.85, -0.85], STEP = 0.25;

// open(x, z, y): is this ground free and at this height? (spacing.js)
export function createWaiting(service, world, open, { slots }) {
  const nodes = new Map(service.data.nodes.map((n) => [n.id, n]));
  const leaving = new Map(); // node id -> the connections that start there, as point lists leading away
  for (const edge of service.data.edges) {
    if (edge.world !== 'ok' || edge.foot === 'restricted') continue;
    for (const [id, points] of [[edge.a, edge.points], [edge.b, [...edge.points].reverse()]]) {
      if (!leaving.has(id)) leaving.set(id, []);
      leaving.get(id).push(points);
    }
  }
  const level = (x, z) => world.surfaces?.heightAt(x, z) ?? 0;

  // The point `meters` along a line of points, and the direction there
  function along(points, meters) {
    let left = meters;
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i], length = Math.hypot(bx - ax, bz - az);
      if (left <= length && length > 0) return { x: ax + ((bx - ax) * left) / length, z: az + ((bz - az) * left) / length, ux: (bx - ax) / length, uz: (bz - az) / length };
      left -= length;
    }
    return null; // the connection is shorter than that
  }
  function clearLine(ax, az, bx, bz, y) {
    const length = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(length / STEP));
    for (let i = 1; i <= n; i++) if (!open(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, y)) return false;
    return true;
  }

  const found = new Map(); // node id -> [{ x, z }], the arrival point first
  function spotsAt(id) {
    if (found.has(id)) return found.get(id);
    const node = nodes.get(id), y = level(node.x, node.z), spots = [{ x: node.x, z: node.z }];
    for (const points of leaving.get(id) ?? []) {
      for (const meters of ALONG) {
        const at = along(points, meters);
        if (!at) break;
        for (const side of BESIDE) {
          const x = at.x - at.uz * side, z = at.z + at.ux * side;
          if (spots.length >= slots || spots.some((s) => Math.hypot(s.x - x, s.z - z) < 1.0)) continue;
          if (clearLine(node.x, node.z, x, z, y)) spots.push({ x, z });
        }
      }
    }
    found.set(id, spots);
    return spots;
  }

  const taken = new Map(); // node id -> Map(spot number -> owner)
  const standing = []; // every spot held right now, anywhere: { owner, id, x, z }
  // -> { number, x, z, node: { x, z } } or null when every spot is taken
  function claim(id, owner, only) {
    const spots = spotsAt(id);
    if (!taken.has(id)) taken.set(id, new Map());
    const held = taken.get(id);
    // Fill from the outside in, so the arrival point itself (the doorway) is the last to be stood on
    const order = only !== undefined ? [only] : [...spots.keys()].slice(1).concat(0);
    for (const number of order) {
      if (number >= spots.length || held.has(number)) continue;
      // Arrival points can be close together (two doors side by side): not within a pace of anyone already standing
      const spot = spots[number];
      if (standing.some((s) => s.owner !== owner && Math.hypot(s.x - spot.x, s.z - spot.z) < 0.9)) continue;
      held.set(number, owner);
      standing.push({ owner, id, x: spot.x, z: spot.z });
      const node = nodes.get(id);
      return { number, x: spots[number].x, z: spots[number].z, node: { x: node.x, z: node.z } };
    }
    return null;
  }
  function release(id, owner) {
    const held = taken.get(id);
    if (!held) return;
    for (const [number, who] of held) if (who === owner) held.delete(number);
    for (let i = standing.length - 1; i >= 0; i--) if (standing[i].owner === owner && standing[i].id === id) standing.splice(i, 1);
  }
  return { claim, release, spotsAt, occupied: (id) => taken.get(id)?.size ?? 0, capacity: (id) => spotsAt(id).length };
}
