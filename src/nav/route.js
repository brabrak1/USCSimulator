// Finds walking routes between destinations on the validated network.
// Knows nothing about drawing, input, characters' looks, or the clock.
//
// A route always runs from an arrival point to an arrival point: a verified
// door, or an outdoor place's junction. It never ends at a building's middle
// or at the nearest wall. When no honest route exists, the answer says why.
import { usable } from './validate.js';

// The default walker: on foot, public ways only.
// A profile may also carry `weight(edge)`: a factor (1 or a little more) that
// makes this walker like some connections less, so different walkers choose
// different routes among those of nearly the same length. Distances reported
// are always true meters.
export const WALKER = { allowRestricted: false };

// What can be asked for:
//   'usc/THH'                         a building (any of its verified doors)
//   'usc/BuildingEntrance/123'        one door
//   'place/mccarthy-quad'             an outdoor place
//   { building: 'usc/THH', room: '101' }   a future classroom or dorm room:
//        resolved to its building's doors; the room itself is not modeled
//   { node: 'j592' }                  one junction or door-front of the network,
//        for a character already standing on it (the end of an earlier route)
export function createRouter(nav) {
  const nodes = new Map(nav.nodes.map((n) => [n.id, n]));
  const buildings = new Map(nav.buildings.map((b) => [b.id, b]));
  const doors = new Map(nav.accessPoints.map((ap) => [ap.id, ap]));
  const places = new Map(nav.places.map((p) => [p.id, p]));
  const adjacency = (allowed) => {
    const out = new Map();
    for (const edge of nav.edges) {
      if (!allowed(edge)) continue;
      if (!out.has(edge.a)) out.set(edge.a, []);
      if (!out.has(edge.b)) out.set(edge.b, []);
      out.get(edge.a).push({ to: edge.b, edge, forward: true });
      out.get(edge.b).push({ to: edge.a, edge, forward: false });
    }
    return out;
  };
  const graphs = new Map();
  const graphFor = (name, allowed) => { if (!graphs.has(name)) graphs.set(name, adjacency(allowed)); return graphs.get(name); };

  // -> { ok, name, ends: [{ node, door?, place? }], room? } | { ok: false, reason, detail }
  function resolve(ref) {
    if (ref && typeof ref === 'object' && ref.node !== undefined) {
      if (!nodes.has(ref.node)) return { ok: false, reason: 'unknown-destination', detail: `the network has no point ${JSON.stringify(ref.node)}` };
      return { ok: true, name: ref.name ?? 'a point on the network', ends: [{ node: ref.node }] };
    }
    const room = typeof ref === 'object' && ref !== null ? ref.room : undefined;
    const id = typeof ref === 'object' && ref !== null ? ref.building ?? ref.id : ref;
    if (doors.has(id)) {
      const ap = doors.get(id);
      if (ap.status !== 'verified') return { ok: false, reason: 'door-not-verified', detail: `${id} is ${ap.status}: ${ap.why}` };
      return { ok: true, name: `${buildings.get(ap.building)?.name ?? ap.building} door`, building: ap.building, ends: [{ node: ap.node, door: ap.id }] };
    }
    if (buildings.has(id)) {
      const b = buildings.get(id);
      const own = b.accessPoints.map((apId) => doors.get(apId));
      const verified = own.filter((ap) => ap.status === 'verified');
      if (!own.length) return { ok: false, reason: 'no-door-data', detail: `${b.name ?? id} has no surveyed doors; its entrances are unresolved` };
      if (!verified.length) return { ok: false, reason: 'no-verified-door', detail: `${b.name ?? id}: none of its ${own.length} surveyed doors is verified reachable (${summarize(own)})` };
      const preferred = verified.filter((ap) => ap.primary);
      return { ok: true, name: b.name ?? id, building: id, room, ends: (preferred.length ? preferred : verified).map((ap) => ({ node: ap.node, door: ap.id })) };
    }
    if (places.has(id)) {
      const p = places.get(id);
      if (p.status !== 'verified') return { ok: false, reason: 'place-unresolved', detail: `${p.name}: ${p.why}` };
      return { ok: true, name: p.name, ends: p.arrivals.map((node) => ({ node, place: id })) };
    }
    return { ok: false, reason: 'unknown-destination', detail: `nothing is registered as ${JSON.stringify(ref)}` };
  }

  // Shortest path by distance from any start to any goal
  function search(graph, starts, goals, weight) {
    const goal = new Map(goals.map((g) => [g.node, g]));
    const best = new Map(), from = new Map(), queue = new Heap();
    for (const s of starts) { best.set(s.node, 0); queue.push(0, s.node); }
    while (queue.size) {
      const [distance, id] = queue.pop();
      if (distance > (best.get(id) ?? Infinity)) continue;
      if (goal.has(id)) {
        const steps = [];
        for (let at = id; from.has(at); at = from.get(at).prev) steps.unshift(from.get(at));
        const first = steps.length ? steps[0].prev : id;
        return { distance, steps, start: starts.find((s) => s.node === first), end: goal.get(id) };
      }
      for (const link of graph.get(id) ?? []) {
        const next = distance + (weight ? link.edge.length * weight(link.edge) : link.edge.length);
        if (next < (best.get(link.to) ?? Infinity)) { best.set(link.to, next); from.set(link.to, { prev: id, ...link }); queue.push(next, link.to); }
      }
    }
    return null;
  }

  // -> { ok: true, distance, points: [[x, z], ...], edges: [ids], from, to, arrival }
  //  | { ok: false, reason, detail }
  function route(fromRef, toRef, profile = WALKER) {
    const a = resolve(fromRef), b = resolve(toRef);
    if (!a.ok) return { ok: false, reason: a.reason, detail: `start: ${a.detail}` };
    if (!b.ok) return { ok: false, reason: b.reason, detail: `destination: ${b.detail}` };
    const key = profile.allowRestricted ? 'restricted' : 'public';
    const found = search(graphFor(key, (edge) => usable(edge, profile)), a.ends, b.ends, profile.weight);
    if (!found) return { ok: false, reason: 'disconnected', detail: explain(a, b, profile) };
    const points = [];
    const start = nodes.get(found.start.node);
    points.push([start.x, start.z]);
    for (const step of found.steps) {
      const line = step.forward ? step.edge.points : [...step.edge.points].reverse();
      for (let i = 1; i < line.length; i++) points.push(line[i]);
    }
    return {
      ok: true, distance: Math.round(found.steps.reduce((sum, s) => sum + s.edge.length, 0) * 10) / 10, points, edges: found.steps.map((s) => s.edge.id),
      from: { name: a.name, ...found.start }, to: { name: b.name, ...found.end },
      // What happens at the end. Outdoor routing stops at the door; going
      // inside (to a classroom or a dorm room) belongs to a later feature.
      arrival: b.building
        ? { at: 'door', door: found.end.door, building: b.building, room: b.room ?? null, interior: 'not modeled: the route ends at this door' }
        : { at: 'outdoor place', place: found.end.place },
    };
  }

  // Why two reachable-looking ends have no route: try again with each rule relaxed
  function explain(a, b, profile) {
    const relaxations = [
      ['restricted ways (private or customers-only)', (e) => e.world === 'ok'],
      ['steps the game has no stair surface for', (e) => e.world === 'ok' || e.flatInGame],
      ['bridges, tunnels, and other levels the game does not model', (e) => e.world === 'ok' || e.world === 'unsupported'],
      ['connections blocked by walls or objects in the game', (e) => e.world !== 'outside'],
    ];
    for (const [what, allowed] of relaxations) {
      const found = search(adjacency(allowed), a.ends, b.ends);
      if (!found) continue;
      const culprits = found.steps.filter((s) => !usable(s.edge, profile)).map((s) => `${s.edge.id}${s.edge.tags?.name ? ` (${s.edge.tags.name})` : ''}: ${s.edge.worldWhy ?? s.edge.footWhy}`);
      return `${a.name} and ${b.name} are joined only through ${what}: ${[...new Set(culprits)].slice(0, 4).join('; ')}`;
    }
    return `${a.name} and ${b.name} are in separate parts of the mapped network; no mapped connection joins them`;
  }

  const summarize = (list) => Object.entries(list.reduce((count, ap) => ({ ...count, [ap.status]: (count[ap.status] ?? 0) + 1 }), {})).map(([status, n]) => `${n} ${status}`).join(', ');

  return { route, resolve, nodes, buildings, doors, places };
}

// A small priority queue (smallest first)
class Heap {
  constructor() { this.items = []; }
  get size() { return this.items.length; }
  push(priority, value) {
    const items = this.items; items.push([priority, value]);
    for (let i = items.length - 1; i > 0;) { const p = (i - 1) >> 1; if (items[p][0] <= items[i][0]) break; [items[p], items[i]] = [items[i], items[p]]; i = p; }
  }
  pop() {
    const items = this.items, top = items[0], last = items.pop();
    if (items.length) {
      items[0] = last;
      for (let i = 0; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < items.length && items[l][0] < items[m][0]) m = l; if (r < items.length && items[r][0] < items[m][0]) m = r; if (m === i) break; [items[m], items[i]] = [items[i], items[m]]; i = m; }
    }
    return top;
  }
}
