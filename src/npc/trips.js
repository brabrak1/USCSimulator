// Plans each trip a campus student makes from one block of their day to the
// next (Phase 17): from where they are (inside a building, on a seat, at a
// waiting spot, or standing somewhere after a detour) to where the next block
// is, and what they do on arrival. Every route comes from the navigation
// service; seats and waiting spots are reserved here when the trip is
// planned and handed back by the agent when it is over or abandoned.
//
//   trip: { ok, block, points: [[x, z], ...] (from the network point beside
//           the student to the end), distance (meters, prefix included),
//           exit: how the student leaves where they are, end: what they reach }
//     exit: { type: 'door', door, from: {x, z} } | { type: 'seat', path } | { type: 'spot' } | { type: 'loose' }
//     end:  { type: 'door', door, building, to: {x, z} } | { type: 'seat', seat, access } | { type: 'spot', node, spot, place }
// It never moves anyone (agent.js does).

export function createTrips({ navigation, world, destinations, seats, spacing, settings }) {
  const nodes = new Map(navigation.data.nodes.map((n) => [n.id, n]));
  const doors = new Map(navigation.data.accessPoints.map((ap) => [ap.id, ap]));
  const area = destinations.area;
  const level = (x, z, from = Infinity) => world.surfaces?.heightAt(x, z, from, 0.45) ?? 0;
  const profileFor = (agent) => ({ ...navigation.WALKER, weight: agent.chooser.weight });
  // Routes are remembered per student, start and end: a student's leanings never change and every day
  // repeats, so the same trip tomorrow needs no search. The oldest are forgotten first.
  const cache = new Map(), limit = settings.routeCache ?? 4000;
  const refKey = (ref) => (typeof ref === 'string' ? ref : ref.node ? `n:${ref.node}` : `${ref.x},${ref.z}`);
  let hits = 0, misses = 0;
  function findRoute(agent, from, to) {
    const key = `${agent.id}|${refKey(from)}|${refKey(to)}`;
    let found = cache.get(key);
    if (found) { cache.delete(key); cache.set(key, found); hits++; return found; }
    found = navigation.route(from, to, profileFor(agent));
    misses++;
    if (found.ok) { cache.set(key, found); if (cache.size > limit) cache.delete(cache.keys().next().value); }
    return found;
  }

  // Network points by grid square (for a student standing off the network)
  const grid = new Map();
  for (const n of navigation.data.nodes) {
    if (area !== undefined && n.area !== area) continue;
    const key = `${Math.floor(n.x / 20)},${Math.floor(n.z / 20)}`;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(n);
  }
  const clear = (ax, az, bx, bz, y) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25));
    for (let i = 1; i <= n; i++) if (!spacing.open(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, y)) return false;
    return true;
  };
  // The nearest network point a straight, clear, level walk away (or null)
  function nearestNode(x, z, y = level(x, z)) {
    const found = [];
    for (let r = 20; r <= 60 && !found.length; r += 20) {
      for (let i = Math.floor((x - r) / 20); i <= Math.floor((x + r) / 20); i++) for (let j = Math.floor((z - r) / 20); j <= Math.floor((z + r) / 20); j++) for (const n of grid.get(`${i},${j}`) ?? []) { const d = Math.hypot(n.x - x, n.z - z); if (d <= r) found.push([d, n]); }
    }
    found.sort((a, b) => a[0] - b[0]);
    for (const [, n] of found.slice(0, 8)) if (Math.abs(level(n.x, n.z, y + 0.3) - y) < 0.3 && clear(x, z, n.x, n.z, y)) return { node: n, path: [[x, z], [n.x, n.z]] };
    // No straight walk (among tables, say): a path planned round what is in the way
    for (const [, n] of found.slice(0, 4)) {
      if (Math.abs(level(n.x, n.z, y + 0.3) - y) > 0.06) continue;
      const path = seats.path(x, z, n.x, n.z, y);
      if (path) return { node: n, path };
    }
    return null;
  }

  // Where a student steps when going in or out of a door: from the door-front
  // point to just short of the surveyed door, stopping short of any wall
  const thresholds = new Map();
  function threshold(doorId) {
    if (thresholds.has(doorId)) return thresholds.get(doorId);
    const ap = doors.get(doorId), node = nodes.get(ap.node);
    const dx = ap.x - node.x, dz = ap.z - node.z, length = Math.hypot(dx, dz);
    let reach = Math.max(0, length - 0.3);
    if (world.collision && reach > 0.05) {
      const y = level(node.x, node.z);
      const hit = world.collision.raycast(node.x, node.z, node.x + (dx / length) * (reach + 0.3), node.z + (dz / length) * (reach + 0.3), y + 0.3, y + 0.3);
      reach = Math.max(0, Math.min(reach, hit * (reach + 0.3) - 0.35));
    }
    const to = length > 0.01 ? { x: node.x + (dx / length) * reach, z: node.z + (dz / length) * reach } : { x: node.x, z: node.z };
    const result = { node: ap.node, from: { x: node.x, z: node.z }, to };
    thresholds.set(doorId, result);
    return result;
  }

  // ---------- where the trip starts ----------
  // -> { ref (for the router), exit, prefix: [[x, z], ...] before the network point }
  function startOf(agent) {
    const here = agent.here, b = agent.body;
    if (here?.type === 'building') return { ref: here.id, exit: { type: 'door' }, prefix: [] }; // the router picks the best door
    if (here?.type === 'seat') return { ref: { node: here.access.node }, exit: { type: 'seat' }, prefix: [...here.access.path].reverse().slice(0, -1) };
    if (here?.type === 'spot') return { ref: { node: here.node }, exit: { type: 'spot' }, prefix: [[b.x, b.z]] };
    const near = nearestNode(b.x, b.z, b.y);
    if (!near) return null;
    return { ref: { node: near.node.id }, exit: { type: 'loose' }, prefix: near.path.slice(0, -1) };
  }

  // ---------- where it ends ----------
  // A destination of the block, reserved for the student: { ref, end, suffix: [[x, z], ...] after the network point } or null
  function endOf(agent, block, random, start) {
    const w = block.where;
    if (w.type === 'door') { // one particular door (development and checks)
      const route = findRoute(agent, start.ref, w.id);
      if (!route.ok) return { failed: route };
      return { route, end: { type: 'door', door: w.id, building: w.building, to: threshold(w.id).to }, suffix: [] };
    }
    if (w.type === 'building') {
      let route = findRoute(agent, start.ref, w.id);
      if (!route.ok) return { failed: route };
      // People do not all use the nearest door: sometimes another verified door, if it is not much farther
      const dest = destinations.pool.byId.get(w.id);
      if (dest?.doors?.length > 1 && random.next() < settings.otherDoor) {
        const door = dest.doors[Math.floor(random.next() * dest.doors.length)];
        if (doors.get(door).node !== route.to.node) { const other = findRoute(agent, start.ref, door); if (other.ok && other.distance <= route.distance * 1.3 + 25) route = other; }
      }
      const door = route.to.door, t = threshold(door);
      return { route, end: { type: 'door', door, building: w.id, to: t.to }, suffix: [] };
    }
    if (w.type === 'seats') {
      const wanted = [w.group, ...Object.keys(settings.seatFallback?.[w.group] ?? {})];
      for (const group of [...wanted, ...[...seats.groups.keys()].filter((g) => !wanted.includes(g))]) {
        const activity = seats.groups.get(group)?.some((s) => s.activities.includes(block.activity)) ? block.activity : 'sit-phone';
        const found = seats.choose(group, activity, agent.id, random, { prefer: agent.traits.company ? 'company' : null });
        if (!found) continue;
        const route = findRoute(agent, start.ref, { node: found.access.node });
        if (!route.ok) { seats.release(found.seat.id, agent.id); continue; }
        return { route, end: { type: 'seat', seat: found.seat, access: found.access, activity }, suffix: found.access.path.slice(1) };
      }
      return null; // every seat taken or out of reach: the caller finds somewhere to stand instead
    }
    // An outdoor place: a waiting spot at one of its arrival points
    const route = findRoute(agent, start.ref, w.id);
    if (!route.ok) return { failed: route };
    let spot = destinations.waiting.claim(route.to.node, agent.id);
    if (!spot) {
      const place = navigation.places.find((p) => p.id === w.id);
      for (const node of place?.arrivals ?? []) { if (node === route.to.node) continue; spot = destinations.waiting.claim(node, agent.id); if (spot) { const other = findRoute(agent, start.ref, { node }); if (other.ok) return { route: other, end: { type: 'spot', node, spot, place: w.id }, suffix: [[spot.x, spot.z]] }; destinations.waiting.release(node, agent.id); spot = null; } }
    }
    if (!spot) return null;
    return { route, end: { type: 'spot', node: route.to.node, spot, place: w.id }, suffix: [[spot.x, spot.z]] };
  }

  // The whole trip for one block. -> trip (see top) or { ok: false, reason, detail }
  function plan(agent, block, random) {
    const start = startOf(agent);
    if (!start) return { ok: false, reason: 'off-network', detail: `no network point is a clear walk from (${agent.body.x.toFixed(1)}, ${agent.body.z.toFixed(1)})` };
    let end = endOf(agent, block, random, start);
    let standIn = null;
    if (!end) {
      // Seats full (or a place's spots full): stand about at the outdoor place nearest to where the block was
      const near = nearestPlace(block, agent);
      standIn = { ...block, where: { type: 'place', id: near.id }, activity: agent.traits.phone > 0.3 ? 'phone' : 'stand' };
      end = endOf(agent, standIn, random, start);
      if (!end) return { ok: false, reason: 'destination-full', detail: `nowhere free for the ${block.kind} block, and ${near.name} is full too` };
    }
    if (end.failed) return { ok: false, reason: end.failed.reason, detail: end.failed.detail };
    const { route } = end;
    let exit = start.exit;
    if (exit.type === 'door') { const t = threshold(route.from.door); exit = { type: 'door', door: route.from.door, from: t.to }; }
    let points = [...start.prefix, ...route.points, ...end.suffix];
    // Leaving or reaching a seat: no detour to the network point beside it when a straight,
    // open line (clear of tables and chairs) reaches further along the route
    if (exit.type === 'seat') points = cut(points, start.prefix.length, agent.here.access.y);
    if (end.end.type === 'seat') points = cut(points.reverse(), end.suffix.length, end.end.access.y).reverse();
    let distance = 0;
    for (let i = 1; i < points.length; i++) distance += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    return { ok: true, block: standIn ?? block, original: block, points, distance, routeDistance: route.distance, exit, end: end.end, edges: route.edges };
  }

  // points[k - 1] is where the path near the seat meets the route (points[k] is the network point):
  // skip ahead to the furthest of the next few route points that is a clear, level line away
  function cut(points, k, y) {
    if (k < 1 || k >= points.length - 1) return points;
    const [ax, az] = points[k - 1];
    let reach = k;
    for (let j = k + 1; j < Math.min(points.length, k + 6); j++) {
      const [bx, bz] = points[j];
      if (Math.hypot(bx - ax, bz - az) > 40) break;
      if (Math.abs(level(bx, bz, y + 0.3) - y) > 0.06 || !seats.clear(ax, az, bx, bz, y)) continue;
      reach = j;
    }
    return reach > k ? [...points.slice(0, k), ...points.slice(reach)] : points;
  }

  function nearestPlace(block, agent) {
    const target = block.where.type === 'seats' ? centerOf(seats.groups.get(block.where.group)) : agent.body;
    let best = null;
    for (const p of navigation.places) if (p.status === 'verified' && destinations.pool.byId.has(p.id)) { const d = Math.hypot(p.x - target.x, p.z - target.z); if (!best || d < best[0]) best = [d, p]; }
    return best[1];
  }
  const centerOf = (list) => ({ x: list.reduce((s, p) => s + p.x, 0) / list.length, z: list.reduce((s, p) => s + p.z, 0) / list.length });

  // Gives back what an unfinished trip held (its seat or waiting spot)
  function release(trip, owner) {
    if (!trip?.ok) return;
    if (trip.end.type === 'seat') seats.release(trip.end.seat.id, owner);
    if (trip.end.type === 'spot') destinations.waiting.release(trip.end.node, owner);
  }

  // ---------- placing a student where their day has them (at the start) ----------
  // -> { here, at: { x, z, y? }, heading, activity } or null when the block's place is full
  function placeFor(agent, block, random) {
    const w = block.where;
    if (w.type === 'building') {
      const dest = destinations.pool.byId.get(w.id);
      if (!dest?.doors?.length) return null;
      const door = dest.doors[Math.floor(random.next() * dest.doors.length)], t = threshold(door);
      return { here: { type: 'building', id: w.id, door, node: t.node }, at: t.to, hidden: true, activity: 'inside' };
    }
    if (w.type === 'seats') {
      const activity = block.activity;
      const found = seats.choose(w.group, activity, agent.id, random, { prefer: agent.traits.company ? 'company' : null, budget: 6 });
      if (!found) return null;
      return { here: { type: 'seat', seat: found.seat, access: found.access, group: w.group }, at: { x: found.seat.x, z: found.seat.z, y: found.access.y }, heading: found.seat.facing, activity, seated: true };
    }
    const place = navigation.places.find((p) => p.id === w.id);
    for (const node of random.shuffle(place?.arrivals ?? [])) {
      const spot = destinations.waiting.claim(node, agent.id);
      if (spot) return { here: { type: 'spot', node, spot, place: w.id }, at: { x: spot.x, z: spot.z }, heading: random.next() * Math.PI * 2, activity: block.activity };
    }
    return null;
  }

  return { plan, release, placeFor, threshold, nearestNode, get routeCache() { return { size: cache.size, hits, misses }; } };
}
