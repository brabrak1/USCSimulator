// Links a building's door to the walking network with a short, explicit
// approach path, and proves a character can walk it. A door is never joined
// through a wall: every approach is walked both ways with the game's mover.
import { pointInRing } from '../vegetation/polygon-math.js';
import { HOLES } from '../controls/collision.js';

const DOOR_GAP = 0.75; // meters the arrival spot stands out from the wall
const REACH = 45; // meters: how far from a door to look for a path
const CELL = 20;

// Where someone stands just outside a door. The door point comes from
// survey data and should lie on the building's wall as the game models it.
// rings: the building's collision outline [[{x, z}, ...], ...]. A landmark's
// outline is many overlapping pieces (walls, piers, boxes; see
// landmarks/kit-solids.js), so inside means inside any piece (courtyard
// holes excepted), and the wall a door is on is the nearest edge with open
// ground on one side: seams between two pieces are skipped. Pieces that do
// not block a person at street level (lintels overhead, rails and kerbs
// lower than the waist) are left out.
export function doorFront(rings, x, z, maxOffWall = 6) {
  const walls = rings.filter((ring) => !(ring.y0 > 1.0) && !(ring.y1 < 1.0));
  const holes = walls.filter((ring) => HOLES.has(ring)), pieces = walls.filter((ring) => !HOLES.has(ring));
  const inside = (qx, qz) => pieces.some((ring) => pointInRing(qx, qz, ring)) && !holes.some((ring) => pointInRing(qx, qz, ring));
  const edges = [];
  for (const ring of walls) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const dx = b.x - a.x, dz = b.z - a.z, len = dx * dx + dz * dz;
      if (!len) continue;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len));
      const px = a.x + dx * t, pz = a.z + dz * t;
      edges.push({ px, pz, offWall: Math.hypot(x - px, z - pz), wx: dx / Math.sqrt(len), wz: dz / Math.sqrt(len) });
    }
  }
  edges.sort((p, q) => p.offWall - q.offWall);
  if (!edges.length || edges[0].offWall > maxOffWall) return { ok: false, why: edges.length ? `the surveyed door is ${edges[0].offWall.toFixed(1)} m from the building's walls as modeled` : 'the building has no outline' };
  for (const best of edges) {
    if (best.offWall > maxOffWall) break;
    // Outward is the side of the wall that is not inside the building
    let nx = best.wz, nz = -best.wx;
    if (inside(best.px + nx * 0.4, best.pz + nz * 0.4)) { nx = -nx; nz = -nz; }
    if (inside(best.px + nx * 0.4, best.pz + nz * 0.4)) continue; // a seam between two pieces
    return { ok: true, x: best.px + nx * DOOR_GAP, z: best.pz + nz * DOOR_GAP, nx, nz, offWall: best.offWall };
  }
  return { ok: false, why: 'the door is enclosed by the building on both sides (a courtyard or passage the game closes)' };
}

// edges: the connections a character may use; beds: [{ type, ring }] planting beds to keep out of
export function createApproachFinder(edges, tester, beds = []) {
  const grid = new Map();
  const cell = (v) => Math.floor(v / CELL);
  edges.forEach((edge) => {
    for (let i = 1; i < edge.points.length; i++) {
      const [ax, az] = edge.points[i - 1], [bx, bz] = edge.points[i];
      for (let cx = cell(Math.min(ax, bx)); cx <= cell(Math.max(ax, bx)); cx++) {
        for (let cz = cell(Math.min(az, bz)); cz <= cell(Math.max(az, bz)); cz++) {
          const key = `${cx},${cz}`;
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push({ edge, i, ax, az, bx, bz });
        }
      }
    }
  });
  const bedGrid = new Map();
  for (const bed of beds) {
    const xs = bed.ring.map((p) => p.x), zs = bed.ring.map((p) => p.z);
    for (let cx = cell(Math.min(...xs)); cx <= cell(Math.max(...xs)); cx++) {
      for (let cz = cell(Math.min(...zs)); cz <= cell(Math.max(...zs)); cz++) {
        const key = `${cx},${cz}`;
        if (!bedGrid.has(key)) bedGrid.set(key, []);
        bedGrid.get(key).push(bed);
      }
    }
  }
  const bedAt = (x, z) => (bedGrid.get(`${cell(x)},${cell(z)}`) ?? []).find((bed) => pointInRing(x, z, bed.ring))?.type ?? null;
  function bedsCrossed(ax, az, bx, bz) {
    const length = Math.hypot(bx - ax, bz - az), found = new Set();
    for (let d = 0.6; d < length - 0.3; d += 0.4) { // the first stride from the door is the doorstep
      const type = bedAt(ax + ((bx - ax) * d) / length, az + ((bz - az) * d) / length);
      if (type) found.add(type);
    }
    return [...found];
  }

  function nearby(x, z) {
    const seen = new Set(), out = [];
    for (let cx = cell(x - REACH); cx <= cell(x + REACH); cx++) {
      for (let cz = cell(z - REACH); cz <= cell(z + REACH); cz++) {
        for (const item of grid.get(`${cx},${cz}`) ?? []) { const id = `${item.edge.id}|${item.i}`; if (!seen.has(id)) { seen.add(id); out.push(item); } }
      }
    }
    return out;
  }

  // front: { x, z, nx, nz } from doorFront. -> { ok, points, edge, segment, t, length, crosses } | { ok: false, why }
  function find(front) {
    const segments = nearby(front.x, front.z), candidates = [];
    // 1. Straight out of the door: where that line first meets a path
    let hit = null;
    for (const s of segments) {
      const sx = s.bx - s.ax, sz = s.bz - s.az, cross = front.nx * sz - front.nz * sx;
      if (Math.abs(cross) < 1e-9) continue;
      const along = ((s.ax - front.x) * sz - (s.az - front.z) * sx) / cross, t = ((s.ax - front.x) * front.nz - (s.az - front.z) * front.nx) / cross;
      if (along > 0.2 && along <= REACH && t >= 0 && t <= 1 && (!hit || along < hit.distance)) hit = { ...s, t, distance: along };
    }
    if (hit) candidates.push(hit);
    // 2. The nearest point on each of the closest paths
    const nearest = new Map();
    for (const s of segments) {
      const sx = s.bx - s.ax, sz = s.bz - s.az, len = sx * sx + sz * sz;
      const t = len ? Math.max(0, Math.min(1, ((front.x - s.ax) * sx + (front.z - s.az) * sz) / len)) : 0;
      const distance = Math.hypot(front.x - (s.ax + sx * t), front.z - (s.az + sz * t));
      if (distance <= REACH && (!nearest.has(s.edge.id) || distance < nearest.get(s.edge.id).distance)) nearest.set(s.edge.id, { ...s, t, distance });
    }
    candidates.push(...[...nearest.values()].sort((a, b) => a.distance - b.distance || (a.edge.id < b.edge.id ? -1 : 1)).slice(0, 6));
    if (!candidates.length) return { ok: false, why: `no usable path within ${REACH} m of the door` };

    let throughBed = null, lastWhy = null;
    for (const c of candidates) {
      const qx = c.ax + (c.bx - c.ax) * c.t, qz = c.az + (c.bz - c.az) * c.t;
      const points = [[r3(front.x), r3(front.z)], [r3(qx), r3(qz)]];
      const walked = tester.bothWays(points);
      if (!walked.forward.ok || !walked.back.ok) { lastWhy = (walked.forward.ok ? walked.back : walked.forward).why; continue; }
      const crosses = bedsCrossed(front.x, front.z, qx, qz);
      const found = { ok: true, points, edge: c.edge, segment: c.i, t: c.t, length: r3(Math.hypot(qx - front.x, qz - front.z)), crosses };
      if (!crosses.length) return found;
      throughBed ??= found;
    }
    if (throughBed) return { ...throughBed, ok: false, provisional: true, why: `a character can walk it, but only across planting (${throughBed.crosses.join(', ')}); no mapped paved link was found` };
    return { ok: false, why: `no walkable line from the door to a path: ${lastWhy}` };
  }
  return { find };
}

const r3 = (value) => Math.round(value * 1000) / 1000;
