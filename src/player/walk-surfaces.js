// Places a character can stand that are not the flat ground: terraces,
// stair flights, ramps, decks and bridges. Only what is listed here (and the
// tops of solid obstacles, see controls/collision.js) can be stood on; a
// visible shape that is not listed is just scenery.
//   surface: { ring: [{x, z}, ...], y }                  a level platform
//            { ring, ramp: { from: {x, z}, to: {x, z}, y0, y1 } }
//              a slope (or a stair treated as a slope): height y0 at `from`,
//              y1 at `to`, level across
//   By default a surface is solid down to the ground: nothing walks
//   underneath it, and from below its side is a wall (a step up when low).
//   { ..., deck: thickness } makes it a slab instead, open underneath: its
//   underside is `thickness` below its top. A character can walk under it
//   while another stands on it; from below the underside is a ceiling.
// Which surface a character stands on depends on where its feet are: only
// surfaces at most `reach` (a step) above the feet count, so walking under a
// deck never lifts anyone onto it, and falling onto it lands on it.
// Sunken places (a courtyard below the street, a garage ramp, a tunnel) are cuts:
//   { ring, y, cut: true } or { ring, ramp, cut: true }   y below 0
//   Inside a cut the ground is the cut's floor, not 0, and ordinary surfaces
//   are ignored; only surfaces marked { below: true } (the stairs down into
//   it, the seats of a sunken bowl) count there. The cut's walls are its
//   edge: from its floor, the ground outside is a step up like any other.
//   A shape too intricate for rings of platforms (the Coliseum's bowl: its
//   seats, aisles and tunnels) can hand over a function instead:
//   { ring, levels: (x, z) => [{ top, bottom }, ...] } gives every level at a
//   point inside its ring (bottom: -Infinity when solid down, else the
//   underside of a slab), and is marked { below: true } inside a cut.
//   ceiling: { ring, height }  something overhead that a jump can bump into
// This file has no drawing or browser code, so it can be tested on its own.
const CELL = 16;
const EPS = 0.01;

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
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of item.ring) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); }
    item.box = [minX, minZ, maxX, maxZ];
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) {
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const key = `${cx},${cz}`;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(item);
      }
    }
  }
  return (x, z) => grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];
}
const holds = (item, x, z) => x >= item.box[0] && x <= item.box[2] && z >= item.box[1] && z <= item.box[3] && contains(item.ring, x, z);

export function createWalkSurfaces(surfaces = [], ceilings = [], { maxSlope = 40 } = {}) {
  const prepared = surfaces.map((surface) => {
    if (surface.levels) return { ...surface, top: -Infinity };
    if (!surface.ramp) return { ...surface, top: surface.y };
    const { from, to, y0, y1 } = surface.ramp;
    const dx = to.x - from.x, dz = to.z - from.z, lengthSq = dx * dx + dz * dz;
    const slope = (Math.atan2(Math.abs(y1 - y0), Math.sqrt(lengthSq)) * 180) / Math.PI;
    // Too steep to walk: treated as a solid block as tall as its top
    return { ...surface, top: Math.max(y0, y1), dx, dz, lengthSq, tooSteep: slope > maxSlope, slope };
  });
  const surfacesNear = index(prepared), ceilingsNear = index(ceilings.map((c) => ({ ...c })));

  const heightOf = (surface, x, z) => {
    if (!surface.ramp || surface.tooSteep) return surface.top;
    const { from, y0, y1 } = surface.ramp;
    const t = Math.max(0, Math.min(1, ((x - from.x) * surface.dx + (z - from.z) * surface.dz) / surface.lengthSq));
    return y0 + (y1 - y0) * t;
  };
  const bottomOf = (surface, top) => (surface.deck ? top - surface.deck : -Infinity);

  // What is under a spot: the base ground (0, or a cut's floor) and the
  // surfaces that count there, as { top, bottom } (calls fn for each)
  function levels(x, z, fn) {
    const near = surfacesNear(x, z);
    let cut = null, cutFloor = 0;
    for (const surface of near) {
      if (!surface.cut || !holds(surface, x, z)) continue;
      const floor = heightOf(surface, x, z);
      if (!cut || floor < cutFloor) { cut = surface; cutFloor = floor; }
    }
    const base = cut ? cutFloor : 0;
    fn(base, -Infinity);
    for (const surface of near) {
      if (surface.cut || !!surface.below !== !!cut || !holds(surface, x, z)) continue;
      if (surface.levels) { for (const level of surface.levels(x, z)) fn(level.top, level.bottom); continue; }
      const top = heightOf(surface, x, z);
      fn(top, bottomOf(surface, top));
    }
    return base;
  }

  return {
    // The height a body stands on at a spot. With no height given: the
    // highest surface there (0 = the ordinary ground). With `from` (the
    // feet): the highest surface at most `reach` above the feet, so a deck
    // overhead is not stood on.
    heightAt(x, z, from = Infinity, reach = 0) {
      let best = -Infinity;
      levels(x, z, (top) => { if (top <= from + reach + EPS && top > best) best = top; });
      return best;
    },
    // Is a body with its feet at `feet` and head at `head` kept out of this
    // spot by a surface: one whose top is more than `reach` above the feet
    // (too tall to step onto) and whose solid part overlaps the body
    blockedAt(x, z, feet, head, reach = 0) {
      let blocked = false;
      levels(x, z, (top, bottom) => { if (top > feet + reach + EPS && bottom < head - EPS) blocked = true; });
      return blocked;
    },
    // The lowest thing overhead that is above the given height (Infinity = open sky):
    // listed ceilings and the undersides of decks
    ceilingAbove(x, z, y) {
      let lowest = Infinity;
      for (const ceiling of ceilingsNear(x, z)) if (ceiling.height > y && ceiling.height < lowest && holds(ceiling, x, z)) lowest = ceiling.height;
      levels(x, z, (top, bottom) => { if (bottom > y - EPS && bottom < lowest) lowest = bottom; });
      return lowest;
    },
    // Every level at a spot, lowest first: [{ top, bottom }] (for checks and the development overlay)
    levelsAt(x, z) {
      const out = [];
      levels(x, z, (top, bottom) => out.push({ top, bottom }));
      return out.sort((a, b) => a.top - b.top);
    },
    surfaces: prepared,
    ceilings,
  };
}
