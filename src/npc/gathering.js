// Extra students for the menu's camera tour: when the tour comes to a new
// place, students who are indoors just then are put on walks through the view,
// so that every stop has people in it. Each gets a real route to a building
// nearby, starting part of the way along it, and goes back to their own day
// afterwards. Only used behind the menu (campus-students.js); once the visitor
// starts exploring everyone is placed afresh by the campus clock.
import { MIN } from './schedule.js';

const timeOfDay = (s) => ((s % 86400) + 86400) % 86400;

// view: { x, z, sees(x, y, z) } the camera and whether it has a clear sight of a point; options: NPC.tour
// A generator: one attempt at a time, so the work can be spread over frames.
export function* gather({ students, navigation, destinations, trips, world, random, time, view, options }) {
  const level = (x, z) => world.surfaces?.heightAt(x, z, Infinity, 0.45) ?? 0;
  const inSight = (x, z) => {
    const d = Math.hypot(x - view.x, z - view.z);
    return d >= options.nearest && d <= options.reach && view.sees(x, level(x, z) + 1, z);
  };
  const nodes = navigation.data.nodes.filter((n) => n.area === destinations.area && inSight(n.x, n.z));
  if (!nodes.length) return;
  // The nearer of two picks: more people where they are seen best
  const away = (n) => Math.hypot(n.x - view.x, n.z - view.z), any = () => nodes[Math.floor(random.next() * nodes.length)];
  const nodeNear = () => { const a = any(), b = any(); return away(a) < away(b) ? a : b; };
  yield;
  const outdoors = students.filter((s) => !s.agent.hidden).map((s) => s.agent);
  const wanted = Math.min(options.most, options.least + Math.round(nodes.length * options.perNode));
  let here = outdoors.filter(({ body: b }) => inSight(b.x, b.z)).length;
  // Those whose figure is already made come first: nothing to build for them
  const free = random.shuffle(students.filter((s) => s.agent.state === 'inside' && !s.agent.trip && !s.agent.pending)).sort((a, b) => !!b.figure - !!a.figure);
  // Then those still out on a walk from an earlier stop, now out of sight (such a walk ends at a door, so it holds no seat or spot)
  free.push(...random.shuffle(students.filter(({ agent: a }) => a.state === 'walking' && a.trip?.block.kind === 'errand' && a.trip.end.type === 'door' && !inSight(a.body.x, a.body.z))));
  const buildings = destinations.pool.filter((d) => d.kind === 'building');
  for (let tries = wanted * 5; here < wanted && free.length && tries > 0; tries--) {
    yield;
    const { agent } = free[0], node = nodeNear();
    const near = buildings.filter((d) => { const m = Math.hypot(d.x - node.x, d.z - node.z); return m > options.trip[0] && m < options.trip[1]; });
    if (!near.length) continue;
    const to = near[Math.floor(random.next() * near.length)], now = timeOfDay(time);
    const block = { index: -1, kind: 'errand', start: now, end: now + 20 * MIN, where: { type: 'building', id: to.id }, activity: 'inside' };
    // Planned as if they stood at the network point; nothing is moved until a good place on the route is found
    const plan = trips.plan({ id: agent.id, chooser: agent.chooser, traits: agent.traits, body: { x: node.x, y: level(node.x, node.z), z: node.z }, here: { type: 'spot', node: node.id } }, block, random);
    if (!plan.ok) continue;
    const meters = 1 + random.next() * Math.min(30, plan.distance * 0.5), at = pointAlong(plan.points, meters);
    if (!inSight(at.x, at.z) || outdoors.some((o) => Math.hypot(o.body.x - at.x, o.body.z - at.z) < options.apart)) continue;
    agent.placeWalking({ ...plan, day: Math.floor(time / 86400) }, meters / plan.distance, time);
    free.shift(); if (!outdoors.includes(agent)) outdoors.push(agent);
    here++;
  }
}

function pointAlong(points, meters) {
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i], l = Math.hypot(bx - ax, bz - az);
    if (l > 0 && meters <= l) return { x: ax + ((bx - ax) * meters) / l, z: az + ((bz - az) * meters) / l };
    meters -= l;
  }
  const [x, z] = points.at(-1);
  return { x, z };
}
