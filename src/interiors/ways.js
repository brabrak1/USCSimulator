// How students find their way indoors. The floors of an interior are laid out
// as a grid of spots a person can stand on, up stairs and down slopes, and
// from each outside door the shortest way to every spot is worked out once, and
// a few others for people who would rather walk elsewhere.
// It uses the walls, furniture and floors the player walks with, so a new
// building needs no map of its own. No drawing code: scripts/check-interiors.mjs
// runs it for every building.
const CELL = 0.25, BODY = 0.27, STEP = 0.4;
const AROUND = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
const SPREAD = 1; // meters a person takes at least to move over to their side of a hallway, and back before a corner

export const TASTES = 3; // different ways worked out from each door
const DISLIKE = 1.1; // how much longer a step feels where a person would rather not walk
const LONGER = 1.2; // the most a way of one's own may be longer than the shortest
// A number from 0 to 1 that is always the same for the same three
function scatter(a, b, c) { let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// How little a person of that taste likes a place, 0 to 1, changing gently over some 5 m
function liking(x, z, taste) {
  const u = x / 5, v = z / 5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, top = scatter(i, j, taste) * (1 - a) + scatter(i + 1, j, taste) * a, low = scatter(i, j + 1, taste) * (1 - a) + scatter(i + 1, j + 1, taste) * a;
  return top * (1 - b) + low * b;
}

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

  // The spots of the grid that can be reached, whichever door from, and what is beside each: worked out once
  const nodes = [], byName = new Map(); // { id, i, j, x, z, y, beside: [[node, cost], ...] once looked at }
  function nodeAt(i, j, from) { // the spot at (i, j) as stepped to from a height, or null
    const x = origin.x + i * CELL, z = origin.z + j * CELL, y = world.surfaces.heightAt(x, z, from, STEP);
    if (Math.abs(y - from) > STEP) return null;
    const k = name(i, j, band(y)), old = byName.get(k);
    if (old) return old;
    if (!clear(i, j, x, z, y)) return null;
    const node = { id: nodes.length, i, j, x, z, y, beside: null };
    nodes.push(node); byName.set(k, node);
    return node;
  }
  function besides(node) {
    if (!node.beside) { node.beside = []; for (const [a, c, cost] of AROUND) { const m = nodeAt(node.i + a, node.j + c, node.y); if (m) node.beside.push([m, cost * CELL]); } }
    return node.beside;
  }

  function* prepare() {
    for (const [door, at] of doors.entries()) for (let taste = 0; taste < TASTES; taste++) {
      // The grid spot to start from: the nearest one that can be stood on
      const i0 = Math.round((at.x - origin.x) / CELL), j0 = Math.round((at.z - origin.z) / CELL);
      let start = null, off = Infinity;
      for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) {
        const d = Math.hypot(origin.x + (i0 + a) * CELL - at.x, origin.z + (j0 + c) * CELL - at.z), node = d < off ? nodeAt(i0 + a, j0 + c, at.y + 0.1) : null;
        if (node) { off = d; start = node; }
      }
      const far = [], from = [], done = [], buckets = [];
      if (start) { far[start.id] = off; buckets.push([start]); }
      // Nearest first, in rings a quarter of a cell apart
      let n = 0;
      for (let d = 0; d < buckets.length; d++) for (const node of buckets[d] ?? []) {
        if (done[node.id]) continue; done[node.id] = true;
        if (++n % 100 === 0) yield;
        for (const [m, cost] of besides(node)) {
          if (done[m.id]) continue;
          const f = far[node.id] + cost * (taste ? 1 + DISLIKE * liking(m.x, m.z, taste) : 1);
          if (far[m.id] <= f + 1e-6) continue;
          far[m.id] = f; from[m.id] = node;
          (buckets[Math.round((f - off) * 16)] ??= []).push(m);
        }
      }
      (fields[door] ??= []).push({ far, from });
      yield;
    }
  }
  function band(y) { return Math.round(y / 1.5); }
  function name(i, j, b) { return `${i},${j},${b}`; }
  // The spot nearest to a place, of those a door leads to
  function near({ far }, x, z, y, reach) {
    let best = null, off = reach; const i = Math.round((x - origin.x) / CELL), j = Math.round((z - origin.z) / CELL);
    for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) for (const f of [-1, 0, 1]) { const n = byName.get(name(i + a, j + c, band(y) + f)); if (n && far[n.id] !== undefined && Math.abs(n.y - y) < 0.5) { const d = Math.hypot(n.x - x, n.z - z); if (d < off) { off = d; best = n; } } }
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
  const id = (seat, door, taste = 0) => `${door}/${numbers.get(seat)}/${taste}`;
  function endOf(seat, door) {
    const k = id(seat, door);
    if (!ends.has(k)) { const first = seat.via[0] ?? seat; ends.set(k, fields[door] ? near(fields[door][0], first.x, first.z, seat.y, seat.via.length ? 0.75 : 1) : null); }
    return ends.get(k);
  }

  return {
    doors, prepare,
    // About how far a seat is from a door (null: no way), without working out the way
    distance: (seat, door) => { const end = endOf(seat, door); return end ? fields[door][0].far[end.id] : null; },
    // From door number `door` to a seat: { points: [{ x, y, z }, ...], length }, ending on the seat; null when there is none.
    // taste (0 to TASTES - 1): people do not all go the same way. 0 is the shortest; the others lean toward one part of an
    // open floor or another, or take another aisle or hallway where that is hardly longer
    toSeat(seat, door, taste = 0) {
      const k = id(seat, door, taste);
      if (known.has(k)) return known.get(k);
      const end = endOf(seat, door);
      let way = null;
      if (end) {
        const { from } = fields[door][taste], back = []; for (let n = end; n; n = from[n.id]) back.push(n);
        back.reverse();
        const points = [back[0]], look = taste ? 32 : 60; // corners only (of a way of one's own: kept closer to it)
        for (let i = 0; i < back.length - 1;) { let j = Math.min(back.length - 1, i + look); while (j > i + 1 && !straight(back[i], back[j])) j = i + Math.max(1, Math.floor((j - i) * 0.7)); points.push(back[j]); i = j; }
        // Nobody turns a corner on quite the same spot
        for (let i = 1; i < points.length - 1; i++) for (const share of [1, 0.6, 0.3]) {
          const turn = scatter(numbers.get(seat), i, 11 + door) * 2 * Math.PI, off = Math.min(0.3 + 0.6 * scatter(numbers.get(seat), i, 17 + taste), 0.3 * Math.min(apart(points[i - 1], points[i]), apart(points[i], points[i + 1]))) * share, p = points[i], x = p.x + Math.cos(turn) * off, z = p.z + Math.sin(turn) * off, y = world.surfaces.heightAt(x, z, p.y, STEP), q = { x, y, z };
          if (Math.abs(y - p.y) < 0.02 && free(x, z, y) && straight(points[i - 1], q) && straight(q, points[i + 1])) { points[i] = q; break; }
        }
        const to = [...points.map(({ x, y, z }) => ({ x, y, z })), ...seat.via.map((p) => ({ ...p, y: seat.y })), { x: seat.x, y: seat.y, z: seat.z }];
        let length = 0; for (let i = 1; i < to.length; i++) length += Math.hypot(to[i].x - to[i - 1].x, to[i].z - to[i - 1].z);
        way = { points: to, length, lanes: new Map() };
        if (taste) { const shortest = this.toSeat(seat, door); if (length > shortest.length * LONGER + 1) way = shortest; }
      }
      known.set(k, way);
      return way;
    },
    // Where there is room, people walk to one side of a way (side: meters to the right of someone walking toward
    // the seat; a little more or less from one stretch to the next). -> for each stretch of it, how far to the side one can keep without touching anything
    lane(way, side) {
      if (way.lanes.has(side)) return way.lanes.get(side);
      const lane = [];
      for (let i = 1; i < way.points.length; i++) {
        const a = way.points[i - 1], b = way.points[i], d = Math.hypot(b.x - a.x, b.z - a.z);
        let room = 0; const wish = side * (0.65 + 0.7 * scatter(Math.round(side * 1000), i, 7));
        if (d > SPREAD * 1.5 && i < way.points.length - 1) for (const share of [1, 0.75, 0.5, 0.3, 0.15]) {
          const n = Math.ceil(d / 0.2);
          let ok = true;
          for (let s = 1; s < n && ok; s++) { const p = beside(a, b, d, (d * s) / n, wish * share); ok = free(p.x, p.z, world.surfaces.heightAt(p.x, p.z, p.y + 0.2, STEP)); }
          if (ok) { room = wish * share; break; }
        }
        lane.push(room);
      }
      way.lanes.set(side, lane);
      return lane;
    },
  };
}
const apart = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
// The place `along` meters from a toward b (d apart), `side` meters to the right, moving over at both ends
export function beside(a, b, d, along, side) {
  const t = d ? Math.min(1, along / d) : 1, over = Math.max(SPREAD, Math.abs(side) * 1.7), u = Math.min(1, along / over, Math.max(0, d - along) / over), off = side * u * u * (3 - 2 * u);
  const dx = d ? (b.x - a.x) / d : 0, dz = d ? (b.z - a.z) / d : 1;
  return { x: a.x + (b.x - a.x) * t - dz * off, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t + dx * off, dx, dz };
}
export const runToEnd = (steps) => { let r; do r = steps.next(); while (!r.done); return r.value; };
