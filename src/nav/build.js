// Assembles the whole navigation data set from saved map data and the game's
// collision world: network, validation, doors, approaches, places, coverage.
// Pure: the same inputs always give the same result (no clock, no randomness).
import { buildNetwork, components, pathLength, round } from './network.js';
import { validateNetwork, usable } from './validate.js';
import { createWalkTester } from './walk-test.js';
import { createApproachFinder } from './approach.js';
import { buildAccessPoints, buildRegistry, buildPlaces } from './destinations.js';

export const NAV_VERSION = 1;

// data: { paths, roads, entrances, landscape, outlineSources: { file: features } } (GeoJSON features)
// world: { collision, surfaces, bounds, outlines, records }
export function buildNavigation(data, world, project, overrides) {
  const network = buildNetwork([{ name: 'paths', features: data.paths }, { name: 'roads', features: data.roads }], project);
  const tester = createWalkTester(world);

  // Confirmed missing connections (overrides): joined to existing junctions, then walked like any other
  const dropped = [];
  for (const link of overrides.LINKS) {
    // Each end joins the nearest junction within 1.5 m, or cuts into a mapped
    // connection that passes within 1.5 m, or (only where the override says
    // so) stands free: the top of a stair that leads to a door and nowhere else.
    const ends = [0, 1].map((i) => joinEnd(network, link, i));
    if (ends.some((n) => !n)) { dropped.push({ id: link.id, why: 'an end is not within 1.5 m of a junction or a mapped connection' }); continue; }
    network.edges.push({ id: `override/${link.id}`, way: `override/${link.id}`, source: 'override', a: ends[0].id, b: ends[1].id, points: link.points, length: round(pathLength(link.points)), kind: 'walk', level: 0, structure: null, foot: 'yes', footWhy: 'override', tags: {}, override: link.why });
  }

  const mappedJunctions = network.nodes.length;
  const validation = validateNetwork(network, world, overrides.RULES);
  for (const edge of network.edges) if (edge.source === 'override' && edge.world !== 'ok') dropped.push({ id: edge.id, why: `a character cannot walk it: ${edge.worldWhy}` });
  for (const block of overrides.BLOCKED) {
    for (const edge of network.edges) if (edge.id === block.way || edge.way === block.way) { edge.world = 'blocked'; edge.worldWhy = `override: ${block.why}`; }
  }

  // Doors and their approaches
  const beds = data.landscape.filter((f) => ['Shrubs', 'Flowers', 'Ground Cover'].includes(f.properties.type) && f.geometry.type === 'Polygon')
    .map((f) => ({ type: f.properties.type.toLowerCase(), ring: f.geometry.coordinates[0].map(([lon, lat]) => project(lon, lat)) }));
  const walkable = network.edges.filter((edge) => usable(edge));
  const finder = createApproachFinder(walkable, tester, beds);
  const { accessPoints, cuts } = buildAccessPoints({ entrances: data.entrances, records: world.records, outlines: world.outlines, project, finder, tester, overrides: overrides.ACCESS_POINTS });
  addApproaches(network, accessPoints, cuts);

  const buildings = buildRegistry(world.records, accessPoints, overrides.CATEGORIES);

  // Which junctions can actually reach each other on usable connections
  const good = network.edges.filter((edge) => usable(edge));
  const touched = new Set(good.flatMap((edge) => [edge.a, edge.b]));
  const groups = components(network.nodes.filter((n) => touched.has(n.id)), good);
  const groupOf = new Map();
  groups.forEach((ids, i) => ids.forEach((id) => groupOf.set(id, i)));
  for (const node of network.nodes) node.area = groupOf.get(node.id) ?? -1; // 0 = the main connected area, -1 = not usable

  const outlineRings = new Map();
  for (const features of Object.values(data.outlineSources)) {
    for (const f of features) {
      const ring = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates[0][0] : null;
      if (ring) outlineRings.set(String(f.id), ring.map(([lon, lat]) => project(lon, lat)));
    }
  }
  const places = buildPlaces(overrides.PLACES, outlineRings, network.nodes.filter((n) => n.area === 0));

  const lengthOf = (list) => Math.round(list.reduce((sum, edge) => sum + edge.length, 0));
  const mapped = network.edges.filter((edge) => edge.kind !== 'approach');
  const count = (status) => accessPoints.filter((ap) => ap.status === status).length;
  return {
    version: NAV_VERSION,
    nodes: network.nodes.map(({ id, x, z, area, lon, lat }) => ({ id, x, z, area, lon, lat })),
    edges: network.edges,
    buildings, accessPoints, places,
    report: {
      source: network.report,
      generated: { junctions: mappedJunctions, connections: mapped.length, meters: lengthOf(mapped) },
      world: { ok: validation.ok, blocked: validation.blocked, unsupported: validation.unsupported, outside: validation.outside, levelStepsOnMap: validation.flatSteps.length, levelStepsWalkable: overrides.RULES?.levelSteps === 'walkable', stairs: network.edges.filter((e) => e.stairs && e.world === 'ok').map((e) => ({ id: e.id, climbs: e.climbs })) },
      usable: { connections: good.length, meters: lengthOf(good.filter((e) => e.kind !== 'approach')), areas: groups.length, mainAreaJunctions: groups[0]?.length ?? 0 },
      restricted: mapped.filter((e) => e.foot === 'restricted').length,
      doors: { surveyed: accessPoints.length, verified: count('verified'), provisional: count('provisional'), unresolved: count('unresolved'), excluded: count('excluded') },
      buildings: { listed: buildings.length, withVerifiedDoor: buildings.filter((b) => b.doors.verified > 0).length },
      overrides: { blocked: overrides.BLOCKED.length, links: overrides.LINKS.length, linksDropped: dropped, accessPoints: Object.keys(overrides.ACCESS_POINTS).length },
    },
  };
}

// Where one end of an override link joins the network (see LINKS in overrides.js)
function joinEnd(network, link, which) {
  const [x, z] = link.points.at(which ? -1 : 0), REACH = 1.5;
  const near = network.nodes.reduce((best, n) => (Math.hypot(n.x - x, n.z - z) < Math.hypot(best.x - x, best.z - z) ? n : best));
  if (Math.hypot(near.x - x, near.z - z) <= REACH) return near;
  const id = `x:${link.id}:${which ? 'b' : 'a'}`;
  const add = (px, pz) => { const node = { id, key: id, x: round(px), z: round(pz) }; network.nodes.push(node); return node; };
  // The nearest spot on a mapped connection
  let best = null;
  for (const edge of network.edges) {
    if (edge.source === 'override') continue;
    for (let i = 1; i < edge.points.length; i++) {
      const [ax, az] = edge.points[i - 1], [bx, bz] = edge.points[i], sx = bx - ax, sz = bz - az, len = sx * sx + sz * sz;
      const t = len ? Math.max(0, Math.min(1, ((x - ax) * sx + (z - az) * sz) / len)) : 0;
      const px = ax + sx * t, pz = az + sz * t, d = Math.hypot(x - px, z - pz);
      if (d <= REACH && (!best || d < best.d)) best = { edge, i, px, pz, d };
    }
  }
  if (best) {
    const node = add(best.px, best.pz), { edge, i } = best, here = [node.x, node.z];
    const first = [...edge.points.slice(0, i), here], second = [here, ...edge.points.slice(i)];
    network.edges.splice(network.edges.indexOf(edge), 1,
      { ...edge, id: `${edge.id}^0`, b: node.id, points: first, length: round(pathLength(first)), splitFrom: edge.id },
      { ...edge, id: `${edge.id}^1`, a: node.id, points: second, length: round(pathLength(second)), splitFrom: edge.id });
    return node;
  }
  return (link.freeEnd ?? []).includes(which ? 'b' : 'a') ? add(x, z) : null;
}

// Cuts connections where approaches join them and adds the approach links.
// A door gets a junction at its arrival spot ("ap:<id>").
function addApproaches(network, accessPoints, cuts) {
  const byId = new Map(accessPoints.map((ap) => [ap.id, ap]));
  const nodeAt = new Map(network.nodes.map((n) => [n.id, n]));
  const byEdge = new Map();
  for (const cut of cuts) { if (!byEdge.has(cut.edge)) byEdge.set(cut.edge, []); byEdge.get(cut.edge).push(cut); }
  const joinNode = new Map(); // access point id -> junction its approach lands on
  const kept = [];
  for (const edge of network.edges) {
    const list = byEdge.get(edge.id);
    if (!list) { kept.push(edge); continue; }
    list.sort((a, b) => a.segment - b.segment || a.t - b.t || (a.ap < b.ap ? -1 : 1));
    let points = [edge.points[0]], from = edge.a, piece = 0, segment = 1;
    const close = (cut, nodeId) => Math.hypot(nodeAt.get(nodeId).x - cut.x, nodeAt.get(nodeId).z - cut.z) < 0.4;
    const emit = (to) => { kept.push({ ...edge, id: `${edge.id}~${piece++}`, a: from, b: to, points, length: round(pathLength(points)), cutFrom: edge.id }); };
    for (const cut of list) {
      if (close(cut, edge.a)) { joinNode.set(cut.ap, edge.a); continue; }
      if (close(cut, edge.b)) { joinNode.set(cut.ap, edge.b); continue; }
      while (segment < cut.segment) points.push(edge.points[segment++]);
      const last = points.at(-1);
      if (Math.hypot(last[0] - cut.x, last[1] - cut.z) < 0.4 && from !== edge.a && points.length === 1) { joinNode.set(cut.ap, from); continue; } // same spot as the previous cut
      const id = `at:${cut.ap}`;
      const node = { id, key: id, x: cut.x, z: cut.z };
      network.nodes.push(node); nodeAt.set(id, node);
      points.push([cut.x, cut.z]);
      emit(id);
      joinNode.set(cut.ap, id);
      from = id; points = [[cut.x, cut.z]];
    }
    while (segment < edge.points.length) points.push(edge.points[segment++]);
    emit(edge.b);
  }
  network.edges = kept;
  for (const cut of cuts) {
    const ap = byId.get(cut.ap), door = { id: `ap:${ap.id}`, key: `ap:${ap.id}`, x: ap.arrive[0], z: ap.arrive[1] };
    network.nodes.push(door);
    ap.node = door.id;
    network.edges.push({ id: `approach:${ap.id}`, way: null, source: 'approach', a: door.id, b: joinNode.get(cut.ap), points: ap.approach.points, length: ap.approach.length, kind: 'approach', level: 0, structure: null, foot: 'yes', footWhy: 'door approach', tags: {}, world: 'ok', crosses: ap.approach.crosses });
  }
}
