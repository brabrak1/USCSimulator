// The benches and table chairs campus students sit on (Phase 17): who holds
// which seat, and how to walk to it.
//
// Seats come from src/furniture.js (furnitureSeats), from the same placements
// the furniture is drawn with. Each has an approach point: where a student
// stands before sitting down and after getting up. A student sits down only
// after walking there, and the seat stays theirs (reserved) from the moment the
// trip is planned until they have stood up and left, so two students never
// head for the same seat.
//
// Getting from the walking network to an approach point is never assumed to
// be a straight line. The first time a seat is wanted, a short path is planned
// on a fine grid from a nearby network point to the approach point: every
// grid cell is checked against the game's own collision (the tables, benches,
// planters and walls), against every chair's place (nobody walks through a
// chair), and must be level with the approach point (so no path runs over a
// stair edge or a ledge). The plan is kept; a seat with no such path is never
// offered. scripts/check-npc.mjs walks every planned path with the mover.
const CELL = 0.25; // meters: the planning grid
const CLEARANCE = 0.36; // a body's radius and a little more
const CHAIR_ROOM = 0.32; // keep this far from any seat's middle, plus a body's radius
const REACH = 32; // meters: network points this close to an approach point are tried
const PAD = 7; // meters of grid round the network point and the approach point
const MAX_CELLS = 26000; // a plan that needs more than this many grid cells is given up

export function createSeats({ seats = [], world, navigation, area = null }) {
  const byId = new Map(seats.map((s) => [s.id, s]));
  const groups = new Map();
  for (const seat of seats) { if (!groups.has(seat.group)) groups.set(seat.group, []); groups.get(seat.group).push(seat); }
  const level = (x, z, from = Infinity) => world.surfaces?.heightAt(x, z, from, 0.45) ?? 0;

  // Network points, by grid square, for finding the ones near a seat
  const nodes = (navigation?.data.nodes ?? []).filter((n) => area === null || n.area === area);
  const nodeGrid = new Map();
  for (const n of nodes) { const key = `${Math.floor(n.x / 20)},${Math.floor(n.z / 20)}`; if (!nodeGrid.has(key)) nodeGrid.set(key, []); nodeGrid.get(key).push(n); }
  function nodesNear(x, z, r) {
    const out = [];
    for (let i = Math.floor((x - r) / 20); i <= Math.floor((x + r) / 20); i++) for (let j = Math.floor((z - r) / 20); j <= Math.floor((z + r) / 20); j++) for (const n of nodeGrid.get(`${i},${j}`) ?? []) { const d = Math.hypot(n.x - x, n.z - z); if (d <= r) out.push([d, n]); }
    return out.sort((a, b) => a[0] - b[0]).map(([, n]) => n);
  }

  // Walking routes by grid square: a seat right beside one would put whoever sits there in everyone's way
  const WALKWAY = 0.7; // meters from a route's line to a seat's middle: closer, and walkers would brush the sitter
  const segGrid = new Map();
  for (const e of navigation?.data.edges ?? []) {
    const pts = e.points ?? [];
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      for (let gx = Math.floor((Math.min(ax, bx) - 1) / 8); gx <= Math.floor((Math.max(ax, bx) + 1) / 8); gx++) for (let gz = Math.floor((Math.min(az, bz) - 1) / 8); gz <= Math.floor((Math.max(az, bz) + 1) / 8); gz++) {
        const key = `${gx},${gz}`; if (!segGrid.has(key)) segGrid.set(key, []); segGrid.get(key).push([ax, az, bx, bz]);
      }
    }
  }
  const routeGap = (x, z) => {
    let best = Infinity;
    for (const [ax, az, bx, bz] of segGrid.get(`${Math.floor(x / 8)},${Math.floor(z / 8)}`) ?? []) {
      const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return best;
  };

  // Seats' middles near a point (nobody plans a path through a chair)
  const seatGrid = new Map();
  for (const s of seats) { const key = `${Math.floor(s.x / 8)},${Math.floor(s.z / 8)}`; if (!seatGrid.has(key)) seatGrid.set(key, []); seatGrid.get(key).push(s); }
  const nearChair = (x, z, room) => {
    for (let i = Math.floor((x - 1) / 8); i <= Math.floor((x + 1) / 8); i++) for (let j = Math.floor((z - 1) / 8); j <= Math.floor((z + 1) / 8); j++) for (const s of seatGrid.get(`${i},${j}`) ?? []) if (Math.hypot(s.x - x, s.z - z) < room) return true;
    return false;
  };
  // Can a standing body be here, on ground level with y?
  const freeAt = new Map();
  function free(x, z, y) {
    const key = `${Math.round(x / CELL)},${Math.round(z / CELL)},${y.toFixed(2)}`;
    let ok = freeAt.get(key);
    if (ok === undefined) {
      ok = Math.abs(level(x, z, y) - y) <= 0.06 && !nearChair(x, z, CHAIR_ROOM + CLEARANCE - 0.06);
      if (ok && world.collision) { const p = world.collision.resolve(x, z, CLEARANCE, y + 0.01, y + 1.75); ok = Math.hypot(p.x - x, p.z - z) < 0.005; }
      freeAt.set(key, ok);
    }
    return ok;
  }
  const clearLine = (ax, az, bx, bz, y) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.12));
    for (let i = 0; i <= n; i++) if (!free(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, y)) return false;
    return true;
  };

  // A* on the grid from (ax, az) to (bx, bz), both at height y. -> [[x, z], ...] or null
  function plan(ax, az, bx, bz, y) {
    if (clearLine(ax, az, bx, bz, y)) return [[ax, az], [bx, bz]];
    const minX = Math.min(ax, bx) - PAD, minZ = Math.min(az, bz) - PAD;
    const w = Math.ceil((Math.max(ax, bx) + PAD - minX) / CELL) + 1, h = Math.ceil((Math.max(az, bz) + PAD - minZ) / CELL) + 1;
    const at = (i, j) => [minX + i * CELL, minZ + j * CELL];
    const start = [Math.round((ax - minX) / CELL), Math.round((az - minZ) / CELL)], goal = [Math.round((bx - minX) / CELL), Math.round((bz - minZ) / CELL)];
    const index = (i, j) => j * w + i;
    const cost = new Map([[index(...start), 0]]), from = new Map(), open = new Heap();
    open.push(0, start);
    const done = new Set();
    let reached = null, expanded = 0;
    while (open.size && expanded < MAX_CELLS) {
      const [, [i, j]] = open.pop();
      const id = index(i, j);
      if (done.has(id)) continue;
      done.add(id); expanded++;
      if (i === goal[0] && j === goal[1]) { reached = id; break; }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= w || nj >= h) continue;
        const nid = index(ni, nj);
        if (done.has(nid)) continue;
        const isGoal = ni === goal[0] && nj === goal[1];
        if (!isGoal && !free(...at(ni, nj), y)) continue;
        if (di && dj && (!free(...at(i + di, j), y) || !free(...at(i, j + dj), y))) continue; // no cutting a corner
        const g = cost.get(id) + (di && dj ? Math.SQRT2 : 1);
        if (g < (cost.get(nid) ?? Infinity)) { cost.set(nid, g); from.set(nid, id); open.push(g + Math.hypot(goal[0] - ni, goal[1] - nj), [ni, nj]); }
      }
    }
    if (reached === null) return null;
    const cells = [];
    for (let id = reached; id !== undefined; id = from.get(id)) cells.unshift(at(id % w, Math.floor(id / w)));
    cells[0] = [ax, az]; cells[cells.length - 1] = [bx, bz];
    // Straighten: keep a point only where the straight line past it would not be clear
    const path = [cells[0]];
    let k = 0;
    while (k < cells.length - 1) {
      let far = k + 1;
      for (let m = cells.length - 1; m > k + 1; m--) if (clearLine(cells[k][0], cells[k][1], cells[m][0], cells[m][1], y)) { far = m; break; }
      path.push(cells[far]); k = far;
    }
    return path;
  }

  // How to reach a seat from the network: { ok, node, path: [[x, z] network point ... approach], length, y, approach }
  // or { ok: false, reason }. Worked out once per seat.
  const prepared = new Map();
  function prepare(seat) {
    if (prepared.has(seat.id)) return prepared.get(seat.id);
    let result = { ok: false, reason: 'no approach point beside the seat is open, level ground' };
    // The furniture's own approach point first; if that is not open ground (a
    // planter or a fountain's rim is there), points turned to either side of it
    const ax = seat.approach.x - seat.x, az = seat.approach.z - seat.z, reach = Math.hypot(ax, az);
    const options = [[0, 1], [0.5, 1], [-0.5, 1], [0.9, 1], [-0.9, 1], [0, 1.2], [0.5, 1.2], [-0.5, 1.2]].map(([turn, scale]) => {
      const c = Math.cos(turn), s = Math.sin(turn);
      return { x: seat.x + (ax * c + az * s) * scale, z: seat.z + (-ax * s + az * c) * scale, turned: turn !== 0 || scale !== 1 };
    });
    const y = level(seat.approach.x, seat.approach.z);
    if (Math.abs(level(seat.x, seat.z, y + 0.5) - y) > 0.06) result = { ok: false, reason: 'the seat is not on the same level as the ground beside it' };
    else if (routeGap(seat.x, seat.z) < WALKWAY) result = { ok: false, reason: 'the seat is in a walkway: whoever sat there would be in everyone\'s way' };
    else for (const approach of options) {
      const { x, z } = approach;
      if (!free(x, z, y) || Math.hypot(x - seat.x, z - seat.z) < reach * 0.8) continue;
      let tries = 0, found = null;
      for (const node of nodesNear(x, z, REACH)) {
        if (Math.abs(level(node.x, node.z, y) - y) > 0.06) continue;
        if (tries++ >= 4) break;
        const path = plan(node.x, node.z, x, z, y);
        if (!path) continue;
        let length = 0;
        for (let i = 1; i < path.length; i++) length += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
        if (length > Math.hypot(node.x - x, node.z - z) * 2.2 + 6) continue; // a long way round: try another network point
        found = { ok: true, node: node.id, path, length, y, approach: { x, z }, turned: approach.turned };
        break;
      }
      if (found) { result = found; break; }
      result = { ok: false, reason: 'no network point within reach of the approach point has a clear, level path to it' };
    }
    prepared.set(seat.id, result);
    return result;
  }

  // ---------- who holds which seat ----------
  const holders = new Map(); // seat id -> owner id
  const holding = new Map(); // owner id -> Set of seat ids (the one they sit on, and the one they are on their way to)
  function reserve(seatId, owner) {
    const held = holders.get(seatId);
    if (held && held !== owner) return false;
    holders.set(seatId, owner);
    if (!holding.has(owner)) holding.set(owner, new Set());
    holding.get(owner).add(seatId);
    return true;
  }
  function release(seatId, owner) {
    if (holders.get(seatId) !== owner) return false;
    holders.delete(seatId);
    const mine = holding.get(owner); mine?.delete(seatId); if (mine && !mine.size) holding.delete(owner);
    return true;
  }
  const releaseOwner = (owner) => { for (const seatId of [...(holding.get(owner) ?? [])]) release(seatId, owner); };

  // Find and reserve a free seat in a group that suits the activity and can be walked to.
  //   avoid(seat): a further test (e.g. "a table someone else is already at" for a student who likes to be alone)
  //   random: the student's own random numbers; budget: at most this many seats newly planned in one call
  // -> { seat, access } or null
  function choose(group, activity, owner, random, { prefer = null, budget = 3 } = {}) {
    const list = groups.get(group) ?? [];
    const candidates = list.filter((s) => s.activities.includes(activity) && !holders.has(s.id) && prepared.get(s.id)?.ok !== false);
    if (!candidates.length) return null;
    // People spread out: a table nobody is at is liked better, unless the student likes company
    const busyTable = (s) => list.some((o) => o.furniture === s.furniture && o.id !== s.id && holders.has(o.id));
    const order = candidates.map((s) => [random.next() + (busyTable(s) ? (prefer === 'company' ? -0.6 : 0.7) : 0), s]).sort((a, b) => a[0] - b[0]).map(([, s]) => s);
    let planned = 0;
    for (const seat of order) {
      if (!prepared.has(seat.id)) { if (planned >= budget) continue; planned++; }
      const access = prepare(seat);
      if (!access.ok) continue;
      if (reserve(seat.id, owner)) return { seat, access };
    }
    return null;
  }

  // Plans one more seat's approach, if any is left (called in quiet frames, so nobody waits for it later)
  let warm = 0;
  const warmUp = () => { while (warm < seats.length && prepared.has(seats[warm].id)) warm++; if (warm < seats.length) prepare(seats[warm]); return warm < seats.length; };

  return {
    all: seats, byId, groups, prepare, reserve, release, releaseOwner, choose, free, warmUp,
    // A clear, level path between two points on one level, as planned for seats (or null)
    path: (ax, az, bx, bz, y) => plan(ax, az, bx, bz, y),
    // Is the straight line between two points open, level ground clear of every chair?
    clear: (ax, az, bx, bz, y) => clearLine(ax, az, bx, bz, y),
    holder: (seatId) => holders.get(seatId) ?? null,
    held: (owner) => [...(holding.get(owner) ?? [])], // every seat this student holds
    get reserved() { return holders.size; },
    // Development and checks: everything about the seats right now
    info: () => ({ seats: seats.length, reserved: holders.size, planned: prepared.size, unusable: [...prepared.values()].filter((p) => !p.ok).length }),
  };
}

// A small priority queue (smallest first)
class Heap {
  constructor() { this.items = []; }
  get size() { return this.items.length; }
  push(priority, value) {
    const items = this.items; items.push([priority, value]);
    for (let i = items.length - 1; i > 0;) { const p = (i - 1) >> 1; if (items[p][0] <= items[i][0]) break; [items[p], items[i]] = [items[i], items[p]]; i = p; }
  }
  pop() {
    const items = this.items, top = items[0], last = items.pop();
    if (items.length) {
      items[0] = last;
      for (let i = 0; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < items.length && items[l][0] < items[m][0]) m = l; if (r < items.length && items[r][0] < items[m][0]) m = r; if (m === i) break; [items[m], items[i]] = [items[i], items[m]]; i = m; }
    }
    return top;
  }
}
