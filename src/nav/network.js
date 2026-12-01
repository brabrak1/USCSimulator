// Turns saved map paths into a walking network: junctions joined by
// connections. Pure data in, pure data out (no drawing, no game state), and
// the same input always gives the same network, whatever order it arrives in.
//
// How ways are joined: only where they share a map point exactly. In the
// map's own data two ways that meet share one point, so identical
// coordinates are a real junction. Ways that merely pass close by, run side
// by side, or cross at different heights (a bridge over a path) share no
// point and are never joined.
import { footAccess, elevation, kindOf, keptTags } from './tags.js';

const keyOf = ([lon, lat]) => `${lon.toFixed(7)},${lat.toFixed(7)}`;

// features: [{ id, properties, geometry: LineString }], project: (lon, lat) => { x, z }
// sources: [{ name: 'paths' | 'roads', features }]
export function buildNetwork(sources, project) {
  const report = { waysRead: 0, waysUsed: 0, skipped: {}, layerSeparated: [], roadsUsed: 0 };
  const skip = (why) => { report.skipped[why] = (report.skipped[why] ?? 0) + 1; };

  // 1. Choose the ways a pedestrian may use at all
  const ways = [];
  for (const { name, features } of sources) {
    for (const feature of features) {
      report.waysRead++;
      if (feature.geometry?.type !== 'LineString' || feature.geometry.coordinates.length < 2) { skip('not a line'); continue; }
      const tags = feature.properties ?? {};
      const access = footAccess(tags, name === 'roads');
      if (access.foot === 'no') { skip(access.why); continue; }
      ways.push({ id: String(feature.id), source: name, tags, access, ...elevation(tags), coordinates: feature.geometry.coordinates });
      if (name === 'roads') report.roadsUsed++;
    }
  }
  ways.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)); // input order must not matter
  report.waysUsed = ways.length;

  // 2. Find every point where ways meet or end
  const uses = new Map(); // point key -> [{ way, index, end, level }]
  for (const way of ways) {
    way.coordinates.forEach((coordinate, index) => {
      const key = keyOf(coordinate);
      if (!uses.has(key)) uses.set(key, []);
      uses.get(key).push({ way, index, end: index === 0 || index === way.coordinates.length - 1, level: way.level });
    });
  }
  // The junction a way's point belongs to. Normally one per map point. If
  // ways on different levels share a point in the middle of each (neither
  // ends there), they stay apart: one junction per level.
  const junctionKey = new Map(); // `${wayId}|${index}` -> junction key
  const junctionKeys = new Set();
  for (const [key, list] of [...uses].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const levels = new Set(list.map((use) => use.level));
    const apart = levels.size > 1 && list.every((use) => !use.end);
    if (apart) report.layerSeparated.push({ at: key, ways: [...new Set(list.map((use) => use.way.id))] });
    const isJunction = list.length > 1 || list[0].end;
    if (!isJunction) continue;
    for (const use of list) {
      const jk = apart ? `${key}@${use.level}` : key;
      // on a separated level a point is only a junction if two ways of that level meet there
      if (apart && list.filter((other) => other.level === use.level).length < 2) continue;
      junctionKey.set(`${use.way.id}|${use.index}`, jk);
      junctionKeys.add(jk);
    }
  }
  const nodes = [...junctionKeys].sort().map((key, i) => {
    const [lon, lat] = key.split('@')[0].split(',').map(Number);
    const { x, z } = project(lon, lat);
    return { id: `j${i}`, key, lon, lat, x: round(x), z: round(z) };
  });
  const nodeOf = new Map(nodes.map((node) => [node.key, node.id]));

  // 3. Cut each way at its junctions: one connection per piece
  const edges = [];
  for (const way of ways) {
    let start = 0, piece = 0;
    for (let i = 1; i < way.coordinates.length; i++) {
      const jk = junctionKey.get(`${way.id}|${i}`);
      if (!jk) continue;
      const points = way.coordinates.slice(start, i + 1).map(([lon, lat]) => { const p = project(lon, lat); return [round(p.x), round(p.z)]; });
      const a = nodeOf.get(junctionKey.get(`${way.id}|${start}`)), b = nodeOf.get(jk);
      const length = pathLength(points);
      if (a !== undefined && b !== undefined && length > 0.01) {
        edges.push({
          id: `${way.id}#${piece++}`, way: way.id, source: way.source, a, b, points, length: round(length),
          kind: kindOf(way.tags), level: way.level, structure: way.structure, foot: way.access.foot, footWhy: way.access.why,
          tags: keptTags(way.tags),
        });
      }
      start = i;
    }
  }
  return { nodes, edges, report };
}

export const round = (value) => Math.round(value * 1000) / 1000;
export function pathLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return total;
}

// Groups of junctions that can reach each other over the given connections
export function components(nodes, edges) {
  const parent = new Map(nodes.map((node) => [node.id, node.id]));
  const find = (id) => { while (parent.get(id) !== id) { parent.set(id, parent.get(parent.get(id))); id = parent.get(id); } return id; };
  for (const edge of edges) parent.set(find(edge.a), find(edge.b));
  const groups = new Map();
  for (const node of nodes) { const root = find(node.id); if (!groups.has(root)) groups.set(root, []); groups.get(root).push(node.id); }
  return [...groups.values()].sort((a, b) => b.length - a.length);
}
