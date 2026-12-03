// Places a character can stand that are not the flat ground: terraces,
// stair flights, ramps. Only what is listed here can be stood on; a visible
// shape that is not listed is just scenery (and its collision outline keeps
// characters out of it).
//   surface: { ring: [{x, z}, ...], y }                  a level platform
//            { ring, ramp: { from: {x, z}, to: {x, z}, y0, y1 } }
//              a slope (or a stair treated as a slope): height y0 at `from`,
//              y1 at `to`, level across
// Every surface is solid down to the ground: nothing walks underneath one.
// Sunken places (a courtyard below the street, a garage ramp) are cuts:
//   { ring, y, cut: true } or { ring, ramp, cut: true }   y below 0
//   Inside a cut the ground is the cut's floor, not 0, and ordinary surfaces
//   are ignored; only surfaces marked { below: true } (the stairs down into
//   it) count there. The cut's walls are its edge: from its floor, the
//   ground outside is a step up like any other.
//   ceiling: { ring, height }  something overhead that a jump can bump into
// This file has no drawing or browser code, so it can be tested on its own.
const CELL = 16;

function contains(ring, x, z) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

function index(items) {
  const grid = new Map();
  for (const item of items) {
    const xs = item.ring.map((p) => p.x), zs = item.ring.map((p) => p.z);
    for (let cx = Math.floor(Math.min(...xs) / CELL); cx <= Math.floor(Math.max(...xs) / CELL); cx++) {
      for (let cz = Math.floor(Math.min(...zs) / CELL); cz <= Math.floor(Math.max(...zs) / CELL); cz++) {
        const key = `${cx},${cz}`;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(item);
      }
    }
  }
  return (x, z) => grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];
}

export function createWalkSurfaces(surfaces = [], ceilings = [], { maxSlope = 40 } = {}) {
  const prepared = surfaces.map((surface) => {
    if (!surface.ramp) return { ...surface, top: surface.y };
    const { from, to, y0, y1 } = surface.ramp;
    const dx = to.x - from.x, dz = to.z - from.z, lengthSq = dx * dx + dz * dz;
    const slope = (Math.atan2(Math.abs(y1 - y0), Math.sqrt(lengthSq)) * 180) / Math.PI;
    // Too steep to walk: treated as a solid block as tall as its top
    return { ...surface, top: Math.max(y0, y1), dx, dz, lengthSq, tooSteep: slope > maxSlope, slope };
  });
  const surfacesNear = index(prepared), ceilingsNear = index(ceilings);

  const heightOf = (surface, x, z) => {
    if (!surface.ramp || surface.tooSteep) return surface.top;
    const { from, y0, y1 } = surface.ramp;
    const t = Math.max(0, Math.min(1, ((x - from.x) * surface.dx + (z - from.z) * surface.dz) / surface.lengthSq));
    return y0 + (y1 - y0) * t;
  };

  return {
    // Height of the walkable surface at a spot (0 = the ordinary ground)
    heightAt(x, z) {
      const near = surfacesNear(x, z);
      let cut = null;
      for (const surface of near) if (surface.cut && contains(surface.ring, x, z) && (!cut || heightOf(surface, x, z) < heightOf(cut, x, z))) cut = surface;
      if (cut) {
        let floor = heightOf(cut, x, z);
        for (const surface of near) if (surface.below && contains(surface.ring, x, z)) floor = Math.max(floor, heightOf(surface, x, z));
        return floor;
      }
      let height = 0;
      for (const surface of near) if (!surface.below && contains(surface.ring, x, z)) height = Math.max(height, heightOf(surface, x, z));
      return height;
    },
    // The lowest thing overhead that is above the given height (Infinity = open sky)
    ceilingAbove(x, z, y) {
      let lowest = Infinity;
      for (const ceiling of ceilingsNear(x, z)) if (ceiling.height > y && ceiling.height < lowest && contains(ceiling.ring, x, z)) lowest = ceiling.height;
      return lowest;
    },
    surfaces: prepared,
    ceilings,
  };
}
