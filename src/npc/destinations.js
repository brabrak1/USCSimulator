// Where campus students may go: every verified outdoor place and building
// door in the connected walking network (within reach of the campus), what
// kind of place each is, and how busy each is right now. It asks the
// navigation service (src/nav/) for every route and never invents a point.
// Buildings without a verified door are simply not here.
import { createWaiting } from './waiting.js';

const KINDS = ['residential', 'library', 'dining', 'academic']; // a building counts as the first of these it is listed as

export function createDestinations(service, world, open, settings) {
  const { center, radius, hub, minTrip, maxTrip } = settings;
  const nodes = new Map(service.data.nodes.map((n) => [n.id, n]));
  const doors = new Map(service.data.accessPoints.map((ap) => [ap.id, ap]));
  const waiting = createWaiting(service, world, open, settings);
  const hubEnds = service.resolve(hub);
  const mainArea = hubEnds.ok ? nodes.get(hubEnds.ends[0].node)?.area : 0; // only places joined to the hub by usable connections
  const near = (p) => radius == null || Math.hypot(p.x - center.x, p.z - center.z) <= radius;

  const pool = [];
  const consider = (entry, arrivalNodes) => {
    const points = arrivalNodes.map((id) => nodes.get(id)).filter((n) => n && n.area === mainArea && near(n));
    if (!points.length) return;
    pool.push({ ...entry, arrivals: points.map((n) => n.id), x: points.reduce((s, n) => s + n.x, 0) / points.length, z: points.reduce((s, n) => s + n.z, 0) / points.length });
  };
  for (const place of service.places) {
    if (place.status === 'verified') consider({ id: place.id, name: place.name, kind: 'place', category: 'gathering' }, place.arrivals);
  }
  for (const building of service.buildings) {
    // Only verified doors count; provisional and unresolved ones are never used
    const verified = building.accessPoints.map((id) => doors.get(id)).filter((ap) => ap?.status === 'verified');
    if (!verified.length) continue;
    const category = KINDS.find((kind) => building.categories.some((c) => c.category === kind)) ?? 'other';
    consider({ id: building.id, code: building.code, name: building.name ?? building.code, kind: 'building', category, doors: verified.map((ap) => ap.id) }, verified.map((ap) => ap.node));
  }
  pool.byId = new Map(pool.map((d) => [d.id, d]));

  // How busy each destination is: students there or on their way, and arrivals so far
  const busy = new Map(), visits = new Map();
  let arrivals = 0;
  const context = () => ({ busy: (id) => busy.get(id) ?? 0, visits: (id) => visits.get(id) ?? 0, typical: arrivals / Math.max(1, pool.length) });
  const head = (id) => busy.set(id, (busy.get(id) ?? 0) + 1);
  const depart = (id) => busy.set(id, Math.max(0, (busy.get(id) ?? 0) - 1));
  const arrived = (id) => { visits.set(id, (visits.get(id) ?? 0) + 1); arrivals++; };

  // Points a student may be placed on at the very start: arrival points of the pool
  function startingPoints() {
    const out = [];
    for (const d of pool) for (const id of d.arrivals) { const n = nodes.get(id); out.push({ destination: d.id, node: id, x: n.x, z: n.z }); }
    return out;
  }

  // Chooses the next trip for a student standing at `from` ({ id, node }).
  // The student's chooser ranks a few candidates; each route is checked before it is handed over.
  // -> { ok: true, destination, route, node, spot, long } | { ok: false, reason, detail, destination? }
  function plan(from, chooser, random, owner, { avoid = [] } = {}) {
    const here = nodes.get(from.node);
    const { order, long } = chooser.rank(pool, { id: from.id, x: here.x, z: here.z }, random, { ...context(), avoid, count: settings.tries });
    if (!order.length) return { ok: false, reason: 'no-candidates', detail: 'no other destination is in reach from here' };
    const profile = { ...service.WALKER, weight: chooser.weight };
    const start = { node: from.node, name: 'where the student stands' };
    let last = null;
    for (const destination of order) {
      let route = service.route(start, destination.id, profile);
      if (!route.ok) { last = { ok: false, reason: route.reason, detail: route.detail, destination: destination.id }; continue; }
      if (route.distance < minTrip || route.distance > maxTrip) { last = { ok: false, reason: 'trip-length', detail: `${destination.name} is ${route.distance} m away; trips are kept between ${minTrip} and ${maxTrip} m`, destination: destination.id }; continue; }
      // People do not all use the nearest door: sometimes another verified door of the building, if it is not much farther
      if (destination.doors?.length > 1 && random.next() < settings.otherDoor) {
        const door = destination.doors[Math.floor(random.next() * destination.doors.length)];
        const other = doors.get(door).node === route.to.node ? null : service.route(start, door, profile);
        if (other?.ok && other.distance <= route.distance * 1.3 + 25 && other.distance <= maxTrip) route = other;
      }
      let spot = waiting.claim(route.to.node, owner);
      // The nearest door is full: another verified door of the same building, if it is not much farther
      for (const door of spot ? [] : destination.doors ?? []) {
        if (doors.get(door).node === route.to.node) continue;
        const other = service.route(start, door, profile);
        if (!other.ok || other.distance > route.distance * 1.5 + 30 || other.distance > maxTrip) continue;
        spot = waiting.claim(other.to.node, owner);
        if (spot) { route = other; break; }
      }
      if (!spot) { last = { ok: false, reason: 'destination-full', detail: `every waiting spot at ${destination.name} is taken`, destination: destination.id }; continue; }
      head(destination.id);
      return { ok: true, destination, route, node: route.to.node, spot, long };
    }
    return last;
  }

  return { pool, plan, waiting, startingPoints, depart, arrived, head, area: mainArea, busy: (id) => busy.get(id) ?? 0, visits: (id) => visits.get(id) ?? 0, node: (id) => nodes.get(id) };
}
