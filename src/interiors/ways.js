// How students find their way indoors. The floors of an interior are laid out
// as a grid of spots a person can stand on, up stairs and down slopes, and
// from each outside door the shortest way to every spot is worked out once.
// It uses the walls, furniture and floors the player walks with, so a new
// building needs no map of its own. No drawing code: scripts/check-interiors.mjs
// runs it for every building.
const CELL = 0.25, BODY = 0.27, STEP = 0.4;
const AROUND = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
const SPREAD = 1; // meters a person takes to move over to their side of a hallway, and back before a corner

// world: { collision, surfaces } of the interior. Nothing can be asked before prepare() has run to its end:
// it is a generator, so that the game can do a little of it at a time.
export function createWays(plan, world) {
  const doors = plan.spots.filter((s) => s.out).map((s) => s.at), fields = [], origin = doors[0];
  const free = (x, z, y) => { if (!plan.contains(x, z)) return false; const r = world.collision.resolve(x, z, BODY, y + 0.42, y + 1.7); return Math.hypot(r.x - x, r.z - z) < 0.01; };
  const tested = new Map(); // the grid is the same from every door: each spot is tried once
  function clear(i, j, x, z, y) {
    const k = `${i},${j},${Math.round(y * 20)}`;
    let ok = tested.get(k);
    if (ok === undefined) tested.set(k, ok = free(x, z, y));
    return ok;
  }

  function* prepare() {
    for (const at of doors) {
      // The grid spot to start from: the nearest one that can be stood on
      const i0 = Math.round((at.x - origin.x) / CELL), j0 = Math.round((at.z - origin.z) / CELL);
      let start = null, off = Infinity;
      for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) {
        const i = i0 + a, j = j0 + c, x = origin.x + i * CELL, z = origin.z + j * CELL, y = world.surfaces.heightAt(x, z, at.y + 0.1, STEP), d = Math.hypot(x - at.x, z - at.z);
        if (d < off && clear(i, j, x, z, y)) { off = d; start = { x, z, y, far: d, from: null, i, j }; }
      }
      const seen = new Map(), buckets = [];
      if (start) { seen.set(key(start), start); buckets.push([start]); }
      // Nearest first, in rings a quarter of a cell apart
      let n = 0;
      for (let d = 0; d < buckets.length; d++) for (const from of buckets[d] ?? []) {
        if (from.done) continue; from.done = true;
        if (++n % 100 === 0) yield;
        for (const [a, c, cost] of AROUND) {
          const i = from.i + a, j = from.j + c, m = { i, j, x: origin.x + i * CELL, z: origin.z + j * CELL, y: 0, far: from.far + cost * CELL, from, done: false };
          m.y = world.surfaces.heightAt(m.x, m.z, from.y, STEP);
          if (Math.abs(m.y - from.y) > STEP) continue;
          const k = key(m), old = seen.get(k);
          if (old && old.far <= m.far + 1e-6) continue;
          if (!old && !clear(i, j, m.x, m.z, m.y)) continue;
          seen.set(k, m); const b = Math.round((m.far - start.far) * 16); (buckets[b] ??= []).push(m);
        }
      }
      fields.push({ at, seen });
      yield;
    }
  }
  function band(y) { return Math.round(y / 1.5); }
  function name(i, j, b) { return `${i},${j},${b}`; }
  function key(n) { return name(n.i, n.j, band(n.y)); }
  // The spot nearest to a place, of those a door leads to
  function near({ seen }, x, z, y, reach) {
    let best = null, off = reach; const i = Math.round((x - origin.x) / CELL), j = Math.round((z - origin.z) / CELL);
    for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) for (const f of [-1, 0, 1]) { const n = seen.get(name(i + a, j + c, band(y) + f)); if (n && Math.abs(n.y - y) < 0.5) { const d = Math.hypot(n.x - x, n.z - z); if (d < off) { off = d; best = n; } } }
    return best;
  }
  // Can one walk straight from a to b?
  function straight(a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.2);
    let y = a.y;
    for (let i = 1; i <= n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n, h = world.surfaces.heightAt(x, z, y, STEP); if (Math.abs(h - y) > STEP || !free(x, z, h)) return false; y = h; }
    return true;
  }
  const ends = new Map(), known = new Map(), numbers = new Map(plan.seats.map((seat, i) => [seat, i]));
  const id = (seat, door) => `${door}/${numbers.get(seat)}`;
  function endOf(seat, door) {
    const k = id(seat, door);
    if (!ends.has(k)) { const first = seat.via[0] ?? seat; ends.set(k, fields[door] ? near(fields[door], first.x, first.z, seat.y, seat.via.length ? 0.75 : 1) : null); }
    return ends.get(k);
  }

  return {
    doors, prepare,
    // About how far a seat is from a door (null: no way), without working out the way
    distance: (seat, door) => endOf(seat, door)?.far ?? null,
    // From door number `door` to a seat: { points: [{ x, y, z }, ...], length }, ending on the seat; null when there is none
    toSeat(seat, door) {
      const k = id(seat, door);
      if (known.has(k)) return known.get(k);
      const end = endOf(seat, door);
      let way = null;
      if (end) {
        const back = []; for (let n = end; n; n = n.from) back.push(n);
        back.reverse();
        const points = [back[0]]; // corners only
        for (let i = 0; i < back.length - 1;) { let j = Math.min(back.length - 1, i + 60); while (j > i + 1 && !straight(back[i], back[j])) j = i + Math.max(1, Math.floor((j - i) * 0.7)); points.push(back[j]); i = j; }
        const to = [...points.map(({ x, y, z }) => ({ x, y, z })), ...seat.via.map((p) => ({ ...p, y: seat.y })), { x: seat.x, y: seat.y, z: seat.z }];
        let length = 0; for (let i = 1; i < to.length; i++) length += Math.hypot(to[i].x - to[i - 1].x, to[i].z - to[i - 1].z);
        way = { points: to, length, lanes: new Map() };
      }
      known.set(k, way);
      return way;
    },
    // Where there is room, people walk to one side of a way (side: meters to the right of someone walking toward
    // the seat). -> for each stretch of it, how far to the side one can keep without touching anything
    lane(way, side) {
      if (way.lanes.has(side)) return way.lanes.get(side);
      const lane = [];
      for (let i = 1; i < way.points.length; i++) {
        const a = way.points[i - 1], b = way.points[i], d = Math.hypot(b.x - a.x, b.z - a.z);
        let room = 0;
        if (d > SPREAD * 1.5 && i < way.points.length - 1) for (const share of [1, 0.6, 0.3]) {
          const n = Math.ceil(d / 0.2);
          let ok = true;
          for (let s = 1; s < n && ok; s++) { const p = beside(a, b, d, (d * s) / n, side * share); ok = free(p.x, p.z, world.surfaces.heightAt(p.x, p.z, p.y + 0.2, STEP)); }
          if (ok) { room = side * share; break; }
        }
        lane.push(room);
      }
      way.lanes.set(side, lane);
      return lane;
    },
  };
}
// The place `along` meters from a toward b (d apart), `side` meters to the right, moving over at both ends
export function beside(a, b, d, along, side) {
  const t = d ? Math.min(1, along / d) : 1, u = Math.min(1, along / SPREAD, Math.max(0, d - along) / SPREAD), off = side * u * u * (3 - 2 * u);
  const dx = d ? (b.x - a.x) / d : 0, dz = d ? (b.z - a.z) / d : 1;
  return { x: a.x + (b.x - a.x) * t - dz * off, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t + dx * off, dx, dz };
}
export const runToEnd = (steps) => { let r; do r = steps.next(); while (!r.done); return r.value; };
