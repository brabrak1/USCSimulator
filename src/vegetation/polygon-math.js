// Small geometry helpers for outlines on the ground (all in scene meters).

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

export function distanceToRing(x, z, ring) {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j];
    const b = ring[i];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lengthSq = dx * dx + dz * dz;
    const t = lengthSq ? clamp(((x - a.x) * dx + (z - a.z) * dz) / lengthSq, 0, 1) : 0;
    best = Math.min(best, Math.hypot(x - a.x - t * dx, z - a.z - t * dz));
  }
  return best;
}

// Looks up whether a point is inside a building, and how deep.
// outlines: [{ id, rings: [[{x, z}, ...], ...] }] as returned by buildings.js
export function createBuildingTest(outlines = []) {
  const boxed = outlines.map((outline) => {
    const box = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity };
    for (const ring of outline.rings) {
      for (const p of ring) {
        box.minX = Math.min(box.minX, p.x); box.maxX = Math.max(box.maxX, p.x);
        box.minZ = Math.min(box.minZ, p.z); box.maxZ = Math.max(box.maxZ, p.z);
      }
    }
    return { outline, box };
  });
  // Returns null if outside every building, else { id, depth } (meters from the nearest wall)
  return (x, z) => {
    for (const { outline, box } of boxed) {
      if (x < box.minX || x > box.maxX || z < box.minZ || z > box.maxZ) continue;
      let inside = false; // even-odd over all rings, so courtyards count as outside
      for (const ring of outline.rings) if (pointInRing(x, z, ring)) inside = !inside;
      if (!inside) continue;
      let depth = Infinity;
      for (const ring of outline.rings) depth = Math.min(depth, distanceToRing(x, z, ring));
      return { id: outline.id, depth };
    }
    return null;
  };
}
