// 2D collision against building outlines. Campus is flat, so walls are just
// line segments on the ground. A grid makes sure only nearby walls are checked.
const CELL = 20; // grid cell size in meters

const cellKey = (cx, cz) => (cx + 50000) * 100000 + (cz + 50000);

export function createCollision(outlines) {
  // Every wall segment as [ax, az, bx, bz]
  const segments = [];
  const grid = new Map(); // cell key -> list of segment indexes

  for (const outline of outlines) {
    for (const ring of outline.rings) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % ring.length];
        const index = segments.push([a.x, a.z, b.x, b.z]) - 1;
        const cx0 = Math.floor(Math.min(a.x, b.x) / CELL);
        const cx1 = Math.floor(Math.max(a.x, b.x) / CELL);
        const cz0 = Math.floor(Math.min(a.z, b.z) / CELL);
        const cz1 = Math.floor(Math.max(a.z, b.z) / CELL);
        for (let cx = cx0; cx <= cx1; cx++) {
          for (let cz = cz0; cz <= cz1; cz++) {
            const key = cellKey(cx, cz);
            if (!grid.has(key)) grid.set(key, []);
            grid.get(key).push(index);
          }
        }
      }
    }
  }

  // Calls fn(segment) once for each wall near the given rectangle
  const seen = new Uint32Array(segments.length);
  let stamp = 0;
  function forEachNear(minX, minZ, maxX, maxZ, fn) {
    stamp++;
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) {
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const list = grid.get(cellKey(cx, cz));
        if (!list) continue;
        for (const index of list) {
          if (seen[index] === stamp) continue;
          seen[index] = stamp;
          fn(segments[index]);
        }
      }
    }
  }

  // Pushes a circle out of any walls it overlaps. Because it is only pushed
  // straight away from the wall, leftover movement slides along the wall.
  function resolve(x, z, radius) {
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      forEachNear(x - radius, z - radius, x + radius, z + radius, ([ax, az, bx, bz]) => {
        const dx = bx - ax;
        const dz = bz - az;
        const lengthSq = dx * dx + dz * dz;
        // Closest point on the wall to the circle's center
        const t = lengthSq ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSq)) : 0;
        const px = ax + t * dx;
        const pz = az + t * dz;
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

  // How far along the line from (x0, z0) to (x1, z1) the first wall is:
  // 0 = at the start, 1 = no wall in the way.
  function raycast(x0, z0, x1, z1) {
    let nearest = 1;
    const rx = x1 - x0;
    const rz = z1 - z0;
    forEachNear(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), ([ax, az, bx, bz]) => {
      const sx = bx - ax;
      const sz = bz - az;
      const cross = rx * sz - rz * sx;
      if (Math.abs(cross) < 1e-9) return; // parallel
      const t = ((ax - x0) * sz - (az - z0) * sx) / cross; // along our line
      const u = ((ax - x0) * rz - (az - z0) * rx) / cross; // along the wall
      if (t >= 0 && t < nearest && u >= 0 && u <= 1) nearest = t;
    });
    return nearest;
  }

  // The id of the building the point is inside, or null (even-odd rule over its rings)
  function buildingAt(x, z) {
    for (const outline of outlines) {
      let inside = false;
      for (const ring of outline.rings) {
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const a = ring[i];
          const b = ring[j];
          if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
        }
      }
      if (inside) return outline.id;
    }
    return null;
  }
  const isInsideBuilding = (x, z) => buildingAt(x, z) !== null;

  return { resolve, raycast, isInsideBuilding, buildingAt, segmentCount: segments.length };
}
