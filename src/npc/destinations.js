// Where campus students may go: the verified outdoor places and building
// doors of one area, all joined to each other by the walking network, plus
// who is waiting at each arrival point. It asks the navigation service
// (src/nav/) for every route and never invents a point of its own.
//
// A trip ends at a door-front or a place's path junction. So that students
// do not stand on top of each other there, each arrival point has a few
// waiting spots: the point itself, then spots set back along the route the
// student walked in on, which is a line the network has already walk-tested.

export function createDestinations(service, settings) {
  const { center, radius, hub, minTrip, maxTrip, slots, slotSpacing } = settings;
  const nodes = new Map(service.data.nodes.map((n) => [n.id, n]));
  const doors = new Map(service.data.accessPoints.map((ap) => [ap.id, ap]));
  const near = (p) => Math.hypot(p.x - center.x, p.z - center.z) <= radius;

  // The pool: every candidate must be verified, inside the area, and reachable from the hub
  const pool = [], rejected = [];
  const consider = (entry, arrivalNodes) => {
    const points = arrivalNodes.map((id) => nodes.get(id)).filter((n) => n && near(n));
    if (!points.length) return;
    const found = entry.id === hub ? { ok: true } : service.route(hub, entry.id);
    if (!found.ok) { rejected.push({ id: entry.id, reason: found.reason }); return; }
    pool.push({ ...entry, arrivals: points.map((n) => n.id) });
  };
  for (const place of service.places) {
    if (place.status === 'verified') consider({ id: place.id, name: place.name, kind: 'place' }, place.arrivals);
  }
  for (const building of service.buildings) {
    // Only verified doors count; provisional and unresolved ones are never used
    const verified = building.accessPoints.map((id) => doors.get(id)).filter((ap) => ap?.status === 'verified');
    if (verified.length) consider({ id: building.id, name: building.name ?? building.code, kind: 'building' }, verified.map((ap) => ap.node));
  }
  const byId = new Map(pool.map((d) => [d.id, d]));

  // ----- waiting spots -----
  const waiting = new Map(); // node id -> Map(spot number -> owner)
  function claim(node, owner, wanted) {
    if (!waiting.has(node)) waiting.set(node, new Map());
    const taken = waiting.get(node);
    for (let spot = wanted ?? 0; spot < (wanted === undefined ? slots : wanted + 1); spot++) {
      if (!taken.has(spot)) { taken.set(spot, owner); return spot; }
    }
    return -1;
  }
  function release(node, owner) {
    const taken = waiting.get(node);
    if (!taken) return;
    for (const [spot, who] of taken) if (who === owner) taken.delete(spot);
  }
  const occupied = (node) => waiting.get(node)?.size ?? 0;

  // Points a student may be placed on at the very start: arrival points of the pool
  function startingPoints() {
    const out = [];
    for (const d of pool) for (const id of d.arrivals) { const n = nodes.get(id); out.push({ destination: d.id, node: id, x: n.x, z: n.z }); }
    return out;
  }

  // Chooses the next trip for a student standing at `from` ({ id, node }).
  // Tries a few candidates; each route is checked before it is handed over.
  // -> { ok: true, destination, route, node, spot, stopShort } | { ok: false, reason, detail }
  function plan(from, random, owner, { avoid = [], tries = 3 } = {}) {
    const candidates = random.shuffle(pool.filter((d) => d.id !== from.id && !avoid.includes(d.id))).slice(0, tries);
    if (!candidates.length) return { ok: false, reason: 'no-candidates', detail: 'no other destination is available in this area' };
    let last = null;
    for (const destination of candidates) {
      const route = service.route({ node: from.node, name: 'where the student stands' }, destination.id);
      if (!route.ok) { last = { ok: false, reason: route.reason, detail: route.detail, destination: destination.id }; continue; }
      if (route.distance < minTrip || route.distance > maxTrip) { last = { ok: false, reason: 'trip-length', detail: `${destination.name} is ${route.distance} m away; trips are kept between ${minTrip} and ${maxTrip} m`, destination: destination.id }; continue; }
      const node = route.to.node;
      const spot = claim(node, owner);
      if (spot < 0) { last = { ok: false, reason: 'destination-full', detail: `every waiting spot at ${destination.name} is taken`, destination: destination.id }; continue; }
      return { ok: true, destination, route, node, spot, stopShort: spot * slotSpacing };
    }
    return last;
  }

  return { pool, rejected, byId, plan, claim, release, occupied, startingPoints, node: (id) => nodes.get(id) };
}
