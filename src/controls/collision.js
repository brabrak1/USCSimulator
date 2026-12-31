// Height-aware collision. Every solid thing is a vertical prism: an outline
// on the ground plan standing between two heights. A body (a circle on the
// ground plan with a height range, from its feet to the top of its head) is
// only stopped by prisms its range overlaps, so it walks under an arch's
// lintel, is stopped by a low wall while standing, and passes over that wall
// once its feet are higher than the wall's top. A grid makes sure only
// nearby prisms are checked.
//
//   outlines: [{ id, height, rings, y0?, y1? }]
//     rings: [[{x, z}, ...], ...]. Rings of one outline that share a height
//       range make one solid together (even-odd, so courtyards are holes).
//     y0 / y1: the outline's bottom and top. Defaults: y0 = -Infinity (down
//       through any sunken ground below the street), y1 = height (Infinity
//       when there is none).
//     A ring may carry its own y0 / y1 (see solid() in landmarks/kit.js), so
//     one landmark can hand over a low rail, a lintel over a passage, and
//     full-height piers at once.
// Each query takes the body's height range; left out, it means a person
// standing on the street (feet at 0).
import { PLAYER } from '../config.js';

const EPS = 0.01; // a top this close under the feet does not block
const STANDING = [EPS, PLAYER.height];

const cellKey = (cx, cz) => (cx + 50000) * 100000 + (cz + 50000);

// Courtyards: rings that are holes in the building around them (marked by
// buildings.js from each footprint's polygons). Any other rings of one solid
// simply add up, so overlapping pieces of a landmark stay solid.
export const HOLES = new WeakSet();
export const markHoles = (polygons) => { for (const [, ...holes] of polygons ?? []) for (const hole of holes) HOLES.add(hole); };

function inRing(ring, x, z) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) hit = !hit;
  }
  return hit;
}
function inside(rings, x, z) {
  let filled = false;
  for (const ring of rings) if (inRing(ring, x, z)) { if (HOLES.has(ring)) return false; filled = true; }
  return filled;
}

// Distance from a point to the nearest edge of a solid's rings
function edgeDistance(rings, x, z) {
  let best = Infinity;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j], b = ring[i];
      const dx = b.x - a.x, dz = b.z - a.z, lengthSq = dx * dx + dz * dz;
      const t = lengthSq ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lengthSq)) : 0;
      best = Math.min(best, Math.hypot(x - a.x - t * dx, z - a.z - t * dz));
    }
  }
  return best;
}

// cell: grid cell size in meters (small rooms full of furniture want small cells)
export function createCollision(outlines, { cell: CELL = 20 } = {}) {
  // solids: { id, rings, y0, y1, box: [minX, minZ, maxX, maxZ] }
  const solids = [];
  for (const outline of outlines) {
    const groups = new Map();
    for (const ring of outline.rings) {
      if (!ring || ring.length < 3) continue;
      if (typeof ring[0]?.x !== 'number') throw new Error(`collision: ${outline.id} has a ring that is not a list of {x, z} points (a list of rings spread in by mistake?)`);
      const y0 = ring.y0 ?? outline.y0 ?? -Infinity;
      const y1 = ring.y1 ?? outline.y1 ?? (Number.isFinite(outline.height) ? outline.height : Infinity);
      const key = `${y0}|${y1}`;
      if (!groups.has(key)) groups.set(key, { id: outline.id, rings: [], y0, y1 });
      groups.get(key).rings.push(ring);
    }
    for (const solid of groups.values()) {
      const xs = solid.rings.flat().map((p) => p.x), zs = solid.rings.flat().map((p) => p.z);
      solid.box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
      solids.push(solid);
    }
  }

  // Every wall segment as [ax, az, bx, bz, y0, y1, solid index]
  const segments = [];
  const segmentGrid = new Map(), solidGrid = new Map();
  const addToGrid = (grid, minX, minZ, maxX, maxZ, index) => {
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) {
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const key = cellKey(cx, cz);
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(index);
      }
    }
  };
  solids.forEach((solid, s) => {
    addToGrid(solidGrid, ...solid.box, s);
    for (const ring of solid.rings) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        const index = segments.push([a.x, a.z, b.x, b.z, solid.y0, solid.y1, s]) - 1;
        addToGrid(segmentGrid, Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z), index);
      }
    }
  });

  // Calls fn(item, index) once for each grid entry near the given rectangle
  const near = (grid, list) => {
    const seen = new Uint32Array(list.length);
    let stamp = 0;
    return (minX, minZ, maxX, maxZ, fn) => {
      stamp++;
      for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) {
        for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
          const cell = grid.get(cellKey(cx, cz));
          if (!cell) continue;
          for (const index of cell) {
            if (seen[index] === stamp) continue;
            seen[index] = stamp;
            fn(list[index], index);
          }
        }
      }
    };
  };
  const segmentsNear = near(segmentGrid, segments), solidsNear = near(solidGrid, solids);
  const overlaps = (y0, y1, low, high) => y1 > low + EPS && y0 < high - EPS;

  // Pushes a circle out of every wall whose height range overlaps [low, high].
  // Because it is only pushed straight away from the wall, leftover movement
  // slides along the wall.
  function resolve(x, z, radius, low = STANDING[0], high = STANDING[1]) {
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      segmentsNear(x - radius, z - radius, x + radius, z + radius, ([ax, az, bx, bz, y0, y1]) => {
        if (!overlaps(y0, y1, low, high)) return;
        const dx = bx - ax, dz = bz - az, lengthSq = dx * dx + dz * dz;
        // Closest point on the wall to the circle's center
        const t = lengthSq ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSq)) : 0;
        const px = ax + t * dx, pz = az + t * dz;
        const distance = Math.hypot(x - px, z - pz);
        if (distance >= radius || distance === 0) return;
        const push = (radius - distance) / distance;
        x += (x - px) * push;
        z += (z - pz) * push;
        moved = true;
      });
      if (!moved) break;
    }
    return { x, z };
  }

  // How far along the line from (x0, y0, z0) to (x1, y1, z1) the first wall
  // is: 0 = at the start, 1 = nothing in the way. A wall counts where its
  // height range comes within `pad` of the line's height at that point.
  // Without heights, the line runs at a standing person's height range.
  function raycast(x0, z0, x1, z1, y0 = null, y1 = y0, pad = 0) {
    let nearest = 1;
    const rx = x1 - x0, rz = z1 - z0;
    segmentsNear(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), ([ax, az, bx, bz, w0, w1]) => {
      const sx = bx - ax, sz = bz - az;
      const cross = rx * sz - rz * sx;
      if (Math.abs(cross) < 1e-9) return; // parallel
      const t = ((ax - x0) * sz - (az - z0) * sx) / cross; // along our line
      const u = ((ax - x0) * rz - (az - z0) * rx) / cross; // along the wall
      if (t < 0 || t >= nearest || u < 0 || u > 1) return;
      if (y0 === null ? !overlaps(w0, w1, ...STANDING) : !overlaps(w0, w1, y0 + (y1 - y0) * t - pad, y0 + (y1 - y0) * t + pad)) return;
      nearest = t;
    });
    return nearest;
  }

  // The solid whose footprint holds the point and whose height range
  // overlaps [low, high] (a body standing there), or null
  function solidAt(x, z, low = STANDING[0], high = STANDING[1]) {
    let found = null;
    solidsNear(x, z, x, z, (solid) => {
      if (found || !overlaps(solid.y0, solid.y1, low, high)) return;
      const [minX, minZ, maxX, maxZ] = solid.box;
      if (x < minX || x > maxX || z < minZ || z > maxZ) return;
      if (inside(solid.rings, x, z)) found = solid;
    });
    return found;
  }
  // The id of what a body standing at (x, z) with its feet at `feet` would be inside, or null
  const buildingAt = (x, z, feet = 0, height = PLAYER.height) => solidAt(x, z, feet + EPS, feet + height)?.id ?? null;
  const isInsideBuilding = (x, z, feet, height) => buildingAt(x, z, feet, height) !== null;

  // The highest solid top a body can be held up by: at most `reach` above
  // the feet, with the body's center over the solid or within `margin` of
  // its edge. -Infinity when there is none.
  function supportAt(x, z, feet, reach = EPS, margin = 0) {
    let best = -Infinity;
    solidsNear(x - margin, z - margin, x + margin, z + margin, (solid) => {
      if (solid.y1 > feet + reach || solid.y1 <= best || !Number.isFinite(solid.y1)) return;
      const [minX, minZ, maxX, maxZ] = solid.box;
      if (x < minX - margin || x > maxX + margin || z < minZ - margin || z > maxZ + margin) return;
      if (inside(solid.rings, x, z) || (margin > 0 && edgeDistance(solid.rings, x, z) <= margin)) best = solid.y1;
    });
    return best;
  }

  // The lowest solid underside above `head` that a circle of this radius
  // would bump into (Infinity = nothing overhead)
  function ceilingAt(x, z, radius, head) {
    let lowest = Infinity;
    solidsNear(x - radius, z - radius, x + radius, z + radius, (solid) => {
      if (solid.y0 < head - EPS || solid.y0 >= lowest) return;
      const [minX, minZ, maxX, maxZ] = solid.box;
      if (x < minX - radius || x > maxX + radius || z < minZ - radius || z > maxZ + radius) return;
      if (inside(solid.rings, x, z) || edgeDistance(solid.rings, x, z) < radius) lowest = solid.y0;
    });
    return lowest;
  }

  // Every solid near a rectangle (for the development overlay)
  function solidsIn(minX, minZ, maxX, maxZ) {
    const out = [];
    solidsNear(minX, minZ, maxX, maxZ, (solid) => out.push(solid));
    return out;
  }

  return { resolve, raycast, isInsideBuilding, buildingAt, solidAt, supportAt, ceilingAt, solidsIn, solids, segmentCount: segments.length };
}
