// The campus students: makes them, places them where their day has them at
// the current campus time, runs them every frame, and takes them away again.
// Each student is kept in separate parts on purpose:
//   schedule.js   their day (made once from their own seed)
//   agent.js      what they decide, following that day
//   trips.js      the route and the seat or spot for each trip
//   follower.js   walking a route with the game's mover and collision
//   seats.js      the benches and table chairs, and who holds which
//   visuals.js    what they look like on screen, by distance (figures only for those close enough)
//   intent.js     what they say when asked where they are going
// Nothing here reads the keyboard or the camera. The game hands in the
// player's position (personal space, bumping into people, asking them
// things), a viewpoint (map view), and the campus time.
//
// Every student is kept, all the time: their identity, look, pace, day, and
// where they are on it. What costs (the full figure, the mover and collision,
// avoiding people) is spent by distance from the player (or the map camera):
//   * within 115 m (left at 130 m) a student walks with the full mover and
//     avoidance, every frame within 45 m and every other frame beyond;
//   * farther out they glide along their checked route at their own pace,
//     every third frame (every sixth beyond 180 m), and keep to their day;
//   * indoors they are only checked against their timetable, every eighth frame.
// The time is carried over whenever a frame is skipped, so everyone covers
// the same ground and keeps the same day whatever their detail. Neighbors are
// found through a grid of 4 m squares (no one looks at the whole population),
// route searches are handed out a frame's budget at a time, and figures are
// made between frames (visuals.js).
import { createMover } from '../player/mover.js';
import { createStudentSteps } from '../character/student.js';
import { createRandom } from './random.js';
import { createDestinations } from './destinations.js';
import { createFollower } from './follower.js';
import { createSpacing } from './spacing.js';
import { createAgent } from './agent.js';
import { createChooser } from './choices.js';
import { createSeats } from './seats.js';
import { createTrips } from './trips.js';
import { gather } from './gathering.js';
import { createProps } from './props.js';
import { createVisuals } from './visuals.js';
import { createPlaceNames, describeIntent } from './intent.js';
import { createCampusPlaces, makeSchedule, blockAt, blockAfter, absolute, DAY, MIN } from './schedule.js';
import { studentId, studentLook, studentPace } from './roster.js';
import { furnitureSeats } from '../furniture.js';
import { NPC, PLAYER } from '../config.js';

const CELL = 4; // meters: the neighbor grid
const BODY = PLAYER.radius; // every student's body is the player's size
const TALKABLE = new Set(['walking', 'standing', 'seated', 'blocked', 'resting']); // can be asked where they are going

// world: { collision, surfaces, bounds } as the player's mover uses.
// navigation: the service from src/nav/navigation.js.
// scene is optional (checks run without drawing anything). onAdd(group): each new figure (shadows);
// prepareCrowd(mesh): the distant figures (lighting). makeSteps: makes one figure a few parts at a time.
export function createPopulation({ world, navigation, scene = null, onAdd = null, onFirstFigure = null, prepareCrowd = null, count = NPC.count, settings = NPC, makeCharacter = undefined, makeSteps = createStudentSteps, seats: seatList = furnitureSeats() }) {
  settings = { ...settings }; // a copy of its own: the clock's rate is followed below
  if (makeCharacter === null) makeSteps = null; // checks: no figures at all
  else if (makeCharacter) makeSteps = function* (record, options) { return makeCharacter(record, options); }; // a plain maker: all at once
  const spacing = createSpacing(world, { space: settings.space });
  const destinations = createDestinations(navigation, world, spacing.open, settings);
  const seats = createSeats({ seats: seatList, world, navigation, area: destinations.area });
  const trips = createTrips({ navigation, world, destinations, seats, spacing, settings });
  const places = createCampusPlaces(destinations.pool, seats.groups, navigation);
  const names = createPlaceNames(navigation);
  const drawing = !!(scene && makeSteps);
  const props = drawing ? createProps(scene, prepareCrowd) : null;
  const visuals = drawing ? createVisuals({ scene, onAdd, onFirstFigure, prepareCrowd, makeSteps, settings, capacity: Math.max(1, count) }) : null;
  const students = []; // { agent, pick, detail, ... } (visuals.js adds what it draws them with)
  const queue = []; // agents waiting for a route
  const queued = new Set();
  const bodies = []; // everyone outdoors this frame, for personal space (one reused record per student)
  const grid = new Map(), usedCells = [];
  const agentById = new Map(), studentOf = new Map();
  let clock = 0, frame = 0, nextSearch = 0, searches = 0, longestQueue = 0, visible = false, shortBy = 0, slowestSearch = 0, searchMs = 0;
  let playerBody = null, campusTime = (settings.startHour ?? 16) * 3600;
  const playerRecord = { id: 'the player', x: 0, z: 0, vx: 0, vz: 0, yields: false, free: false, parked: false, full: true };
  const playerRecords = new Map(); // the server's population: one record per player on campus (all are 'the player' to students)
  const stats = { contacts: 0, pushes: 0, resisted: 0, separations: 0, seatedBumps: 0 };

  const requestRoute = (agent) => { if (queued.has(agent)) return; queued.add(agent); queue.push(agent); longestQueue = Math.max(longestQueue, queue.length); };

  // ---------- making the students ----------
  // time: the campus time they start at (seconds since the first midnight).
  // keepClear: [{ x, z, radius }] spots nobody may start standing at (the player);
  // allow(x, z): an extra test for anyone who would be visible there.
  function spawn(options = {}) { const steps = spawnSteps(options); while (!steps.next().done); return students.length; }
  // The same, one student at a time (the game makes them between frames while the intro plays)
  function* spawnSteps({ time = campusTime, keepClear = [], allow = () => true } = {}) {
    campusTime = time;
    for (let n = 1; n <= count; n++) {
      const id = studentId(n);
      const record = studentLook(settings.seed, n);
      const { pace, random: behavior } = studentPace(settings.seed, n, settings); // their own pace, for life
      const schedule = makeSchedule(n, settings.seed, places, { pace, rate: settings.scheduleRate ?? NPC.rate }); // the same day whatever the clock's speed
      const chooser = createChooser(`${settings.seed}/student/${n}`, settings); // lasting tastes, from a seed of their own
      const mover = createMover(world);
      const agent = createAgent({ id, number: n, record, schedule, pace, random: behavior, chooser, mover, follower: createFollower(mover, world), spacing, settings, requestRoute, trips, seats, shift: (agent, dx, dz) => shift(agent, dx, dz) });
      const pick = createRandom(`${settings.seed}/trips/${id}`);
      if (!placeByTime(agent, pick, time, keepClear, allow)) { shortBy++; yield; continue; }
      const student = { agent, pick, detail: 'full', owedThink: 0, turn: n, figure: null, character: null, band: 3, fade: 0, away: Infinity };
      student.near = { id, x: 0, z: 0, vx: 0, vz: 0, yields: true, parked: false, free: false, full: true };
      students.push(student); agentById.set(id, agent); studentOf.set(agent, student);
      yield;
    }
  }
  // Puts one student where their day has them now: inside, seated, standing about, or part of the way along a walk
  function placeByTime(agent, pick, time, keepClear, allow) {
    const block = blockAt(agent.schedule, time), day = Math.floor(time / DAY);
    const fits = (p) => p.hidden || (keepClear.every((k) => Math.hypot(p.at.x - k.x, p.at.z - k.z) >= k.radius) && allow(p.at.x, p.at.z));
    let placement = trips.placeFor(agent, block, pick);
    if (placement && !fits(placement)) { trips.release({ ok: true, end: placement.here.type === 'seat' ? { type: 'seat', seat: placement.here.seat } : { type: 'spot', node: placement.here.node } }, agent.id); placement = null; }
    if (!placement) placement = fallbackPlacement(agent, block, pick, fits); // the block's place is full: inside their home instead
    if (!placement) return false;
    agent.place(placement, block, time);
    // Already on the way to the next block?
    const next = blockAfter(agent.schedule, block), nextDay = next.index === 0 ? day + 1 : day;
    if (next.where.type === block.where.type && (next.where.id ?? next.where.group) === (block.where.id ?? block.where.group)) return true;
    const startsIn = absolute(nextDay * DAY, next.start) - time;
    const roughWalk = (Math.hypot(250, 250) / agent.pace) * settings.rate;
    if (startsIn > roughWalk * 1.6) return true;
    const plan = trips.plan(agent, next, pick);
    if (!plan.ok) return true;
    if (!(plan.distance > 0)) { trips.release(plan, agent.id); return true; } // already there: no walk to be part of the way along
    const walk = (plan.distance / agent.pace) * settings.rate + agent.traits.margin;
    const share = 1 - (startsIn - agent.traits.margin) / walk;
    if (share <= 0.02) { trips.release(plan, agent.id); return true; }
    // Where along the route they would be; a step or two back or on where someone already stands
    const point = (at) => pointAlong(plan.points, plan.distance * at), first = Math.min(0.92, share);
    const taken = ({ x, z }) => students.some(({ agent: o }) => !o.hidden && Math.hypot(o.body.x - x, o.body.z - z) < settings.space);
    const along = [0, -1, 1, -2, 2, -3, 3].map((m) => first + m / plan.distance).find((at) => at > 0 && at <= 0.92 && !taken(point(at))) ?? first;
    // Must be clear of the player and (when shown) out of view
    if (!fits({ at: point(along) })) { trips.release(plan, agent.id); return true; }
    releaseHolding(agent);
    agent.placeWalking({ ...plan, day: nextDay, due: absolute(nextDay * DAY, next.start) }, along, time);
    return true;
  }
  function fallbackPlacement(agent, block, pick, fits) {
    const home = agent.schedule.home;
    const placement = home.type === 'building' ? trips.placeFor(agent, { ...block, where: home, activity: 'inside' }, pick) : null;
    return placement && fits(placement) ? placement : null;
  }
  function releaseHolding(agent) {
    const here = agent.here;
    if (here?.type === 'seat') seats.release(here.seat.id, agent.id);
    if (here?.type === 'spot') destinations.waiting.release(here.node, agent.id);
  }
  const pointAlong = (points, meters) => {
    for (let i = 1; i < points.length; i++) { const l = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]); if (meters <= l) { const k = meters / (l || 1); return { x: points[i - 1][0] + (points[i][0] - points[i - 1][0]) * k, z: points[i - 1][1] + (points[i][1] - points[i - 1][1]) * k }; } meters -= l; }
    const [x, z] = points.at(-1); return { x, z };
  };

  // ---------- the neighbor grid ----------
  function rebuildGrid() {
    for (const list of usedCells) list.length = 0;
    usedCells.length = 0;
    for (const b of bodies) {
      const key = cellKey(b.x, b.z);
      let list = grid.get(key);
      if (!list) grid.set(key, list = []);
      if (!list.length) usedCells.push(list);
      list.push(b);
    }
  }
  const cellKey = (x, z) => (Math.floor(x / CELL) + 4096) * 8192 + (Math.floor(z / CELL) + 4096);
  const near = [];
  // Everyone within about 8 m of a point (the 5 by 5 squares round it)
  function nearby(x, z) {
    near.length = 0;
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const list = grid.get((cx + i + 4096) * 8192 + (cz + j + 4096)); if (list) for (const b of list) near.push(b); }
    return near;
  }

  // ---------- bodies touching: the player and students, students and students ----------
  // Moves a student by (dx, dz) only onto open, level ground clear of everyone
  // else: never into a wall or furniture, up or down a step, off an edge, onto
  // a stair's slope, or into another person. Returns the share of the move made.
  // A shove lasts while the player keeps at it (and a moment after): from where it began, a student
  // gives at most SHOVE.walk meters to someone walking into them, SHOVE.run to someone running, then braces
  const SHOVE = { walk: 1, run: 2, lasts: 2.5 };
  const shoves = new Map(); // agent id -> { x, z, until, limit }
  function shift(agent, dx, dz) {
    const b = agent.body, shove = shoves.get(agent.id);
    if (shove && clock > shove.until) shoves.delete(agent.id);
    const held = shoves.has(agent.id) ? shove : null;
    for (const share of [1, 0.5, 0.25]) {
      const x = b.x + dx * share, z = b.z + dz * share;
      if (held && Math.hypot(x - held.x, z - held.z) > held.limit && Math.hypot(x - held.x, z - held.z) > Math.hypot(b.x - held.x, b.z - held.z)) continue;
      if (!safeAt(agent, x, z)) continue;
      b.x = x; b.z = z;
      return share;
    }
    return 0;
  }
  function safeAt(agent, x, z) {
    const b = agent.body, bounds = world.bounds;
    if (bounds && (x < bounds.minX + BODY || x > bounds.maxX - BODY || z < bounds.minZ + BODY || z > bounds.maxZ - BODY)) return false;
    if (world.collision) { const p = world.collision.resolve(x, z, BODY, b.y + 0.01, b.y + PLAYER.height); if (Math.hypot(p.x - x, p.z - z) > 0.005) return false; }
    const ground = world.surfaces ? world.surfaces.heightAt(x, z, b.y, PLAYER.stepUp) : 0;
    if (Math.abs(ground - b.y) > 0.04) return false; // level ground only: no step, drop, or stair
    if (world.surfaces) { const ahead = world.surfaces.heightAt(x + Math.sign(x - b.x) * 0.25, z + Math.sign(z - b.z) * 0.25, b.y, PLAYER.stepUp); if (Math.abs(ahead - b.y) > 0.04) return false; } // and not right at an edge
    for (const other of nearby(x, z)) if (other.id !== agent.id && Math.hypot(other.x - x, other.z - z) < BODY * 2 - 0.06) return false;
    return true;
  }
  // The player has just moved: where they overlap a student, the student is
  // pushed back (harder at a run) and staggers for a moment; where the student
  // cannot be moved (seated, in a doorway, against a wall), the player is held.
  //   player: { x, y, z } (not changed); before: { x, z } before this frame's move
  // -> { contacts, pushed, held, x, z }: x, z is how far to push the player back (walk-controls.js
  //    moves them through the mover, so walls and edges still stop them)
  function contact(player, before, dt, running = false) {
    const result = { contacts: 0, pushed: 0, held: 0, x: 0, z: 0 }; // x, z: how far the player is pushed back
    if (!(dt > 0)) return result;
    const vx = (player.x - before.x) / dt, vz = (player.z - before.z) / dt;
    for (const other of nearby(player.x, player.z)) {
      if (other.id === 'the player') continue;
      const agent = agentById.get(other.id);
      if (!agent || agent.hidden || agent.flung) continue; // (flung: knocked flying by a scooter, minigames/bowling.js)
      const b = agent.body;
      if (Math.abs(b.y - player.y) > 1.2) continue; // one is on a terrace above the other
      let dx = b.x - player.x, dz = b.z - player.z, d = Math.hypot(dx, dz);
      const reach = BODY * 2;
      if (d >= reach) continue;
      if (d < 1e-4) { const s = Math.hypot(vx, vz) || 1; dx = vx / s; dz = vz / s; d = 1e-4; } else { dx /= d; dz /= d; }
      result.contacts++; stats.contacts++;
      const overlap = reach - d;
      const closing = Math.max(0, vx * dx + vz * dz); // how fast the player was moving into them
      const fixed = !['walking', 'standing', 'stumbling', 'blocked', 'resting', 'idle'].includes(agent.state);
      let made = 0;
      if (!fixed) {
        // A shove begins (or goes on): it is measured from where the student stood when it began
        const shove = shoves.get(agent.id);
        if (!shove || clock > shove.until) shoves.set(agent.id, { x: b.x, z: b.z, until: clock + SHOVE.lasts, limit: running ? SHOVE.run : SHOVE.walk });
        else { shove.until = clock + SHOVE.lasts; if (running) shove.limit = SHOVE.run; }
        made = shift(agent, dx * overlap, dz * overlap) * overlap;
        if (closing > 0.4) {
          // Knocked back: a short stagger away from the player, stronger at a run, never more than a few steps
          const speed = Math.min(running ? 3.4 : 1.7, 0.5 + closing * (running ? 0.45 : 0.5));
          agent.bump(dx * speed, dz * speed, running ? 0.75 : 0.5, campusTime);
          if (made > 0) { result.pushed++; stats.pushes++; }
        }
      } else if (closing > 0.4) { agent.bump(0, 0, 0, campusTime); if (agent.state === 'seated') stats.seatedBumps++; }
      // Whatever the student could not give, the player cannot take
      const left = overlap - made;
      if (left > 0.001) {
        result.x -= dx * left; result.z -= dz * left;
        result.held++; stats.resisted++;
      }
    }
    return result;
  }
  // Students who still overlap after steering (a squeeze in a narrow place) are eased apart, a little each frame
  // (only near the player: far away nobody can see it, and they glide along their routes anyway)
  function separate() {
    for (const a of bodies) {
      if (a.id === 'the player' || !a.free || !a.full) continue;
      for (const b of nearby(a.x, a.z)) {
        if (b === a || b.id === 'the player' || !b.full || (b.free && b.id < a.id)) continue;
        const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), gap = BODY * 2 - 0.08;
        if (d >= gap || d < 1e-6) continue;
        const push = Math.min(0.04, (gap - d) / (b.free ? 2 : 1));
        const agent = agentById.get(a.id);
        if (shift(agent, (dx / d) * push, (dz / d) * push) > 0) { stats.separations++; a.x = agent.body.x; a.z = agent.body.z; }
        if (b.free) { const other = agentById.get(b.id); if (shift(other, (-dx / d) * push, (-dz / d) * push) > 0) { b.x = other.body.x; b.z = other.body.z; } }
      }
    }
  }

  // ---------- asking a student where they are going ----------
  // The one student the player is facing and close enough to ask (or null): within `reach` meters, inside
  // the cone of the player's view, on the same level, with no wall between. accept(agent): extra condition.
  function talkTarget(player, yaw, accept = () => true) {
    if (!player) return null;
    const talk = settings.talk ?? NPC.talk;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw); // the way the player's view faces (walk-controls.js)
    let best = null, bestScore = Infinity;
    for (const other of nearby(player.x, player.z)) {
      if (other.id === 'the player') continue;
      const agent = agentById.get(other.id);
      if (!agent || agent.hidden || !TALKABLE.has(agent.state) || !accept(agent)) continue;
      const b = agent.body, dx = b.x - player.x, dz = b.z - player.z, d = Math.hypot(dx, dz);
      if (d > talk.reach || Math.abs(b.y - player.y) > 1) continue;
      const angle = d < 0.05 ? 0 : Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d)));
      if (angle > talk.cone) continue;
      if (world.collision && world.collision.raycast(player.x, player.z, b.x, b.z, player.y + 1.2, b.y + 1.2) < 0.999) continue; // a wall between
      const score = d + angle * 1.5;
      if (score < bestScore) { bestScore = score; best = agent; }
    }
    return best;
  }

  // ---------- each frame ----------
  // dt: real seconds (0 while paused: nothing happens). time: campus seconds.
  // player: { x, y, z } or null. viewpoint: { x, y, z } of the camera.
  // players: [{ id, x, z }] everyone on campus, instead of player (the multiplayer server runs the students for
  // all of them: detail is measured from the nearest, and students keep their distance from each one).
  // mode: 'walk' (detail is measured from the player) or 'map' (from the camera).
  // inView(x, y, z): whether a point is on screen (optional; figures out of view are posed less).
  // playerIndoors: the player is inside a building (src/interiors/), so nobody outside makes way. The server is not
  // told, but sees it: a player standing where on campus only walls stand.
  const indoors = (p) => !!world.collision?.solidAt?.(p.x, p.z, (p.y ?? 0) + 0.5, (p.y ?? 0) + 1.5);
  function update(dt, { player = null, players = null, viewpoint = null, time = null, rate = null, mode = 'walk', inView = null, playerIndoors = false } = {}) {
    if (!(dt > 0) || !students.length) return;
    if (rate > 0) settings.rate = rate; // the clock was sped up or slowed down (development)
    clock += dt; frame++;
    campusTime = time ?? campusTime + dt * settings.rate;
    // Route searches: one at least every routeInterval, more in the same frame while they are quick and many are waiting.
    // In quiet frames a seat's approach is planned ahead.
    searchMs = 0;
    if (!queue.length || clock < nextSearch) seats.warmUp();
    if (queue.length && clock >= nextSearch) {
      const started = now();
      for (let n = 0; queue.length && (n === 0 || (queue.length > 4 && now() - started < (settings.searchBudget ?? 1.5) * 0.5)); ) {
        const agent = queue.shift(); queued.delete(agent);
        if (!agent.pending) continue;
        searches++; n++;
        const t = now();
        agent.assign(trips.plan(agent, agent.pending.block, studentOf.get(agent).pick), campusTime);
        slowestSearch = Math.max(slowestSearch, now() - t);
      }
      searchMs = now() - started;
      nextSearch = clock + settings.routeInterval;
    }
    // Everyone outdoors, where they are and how they move
    const focus = mode === 'map' ? (viewpoint ?? player) : (player ?? viewpoint);
    const foci = players ?? (focus ? [focus] : null);
    const awayFrom = (b) => {
      let best = Infinity;
      for (const f of foci) { const d = mode === 'map' && !players ? Math.hypot(b.x - f.x, b.y - f.y, b.z - f.z) : Math.hypot(b.x - f.x, b.z - f.z); if (d < best) best = d; }
      return best;
    };
    const sim = settings.sim ?? NPC.sim;
    bodies.length = 0;
    for (const student of students) {
      const { agent } = student;
      // Detail: full near the focus, light far from it (left a little farther out than it is entered)
      const b = agent.body, away = foci ? awayFrom(b) : 0;
      student.simAway = away;
      student.detail = !foci || agent.listening || away < sim.full || (student.detail === 'full' && away < sim.fullOut) ? 'full' : 'light';
      if (agent.hidden || agent.flung) continue;
      const r = student.near, moving = b.moved / dt;
      r.x = b.x; r.z = b.z;
      r.vx = agent.moving ? Math.sin(agent.heading) * moving : 0; r.vz = agent.moving ? Math.cos(agent.heading) * moving : 0;
      const state = agent.state;
      r.parked = state === 'seated' || state === 'standing' || agent.halted;
      r.free = state === 'walking' || state === 'standing' || state === 'stumbling' || state === 'blocked' || state === 'resting';
      r.full = student.detail === 'full';
      bodies.push(r);
    }
    if (players) {
      for (const p of players) {
        if (indoors(p)) continue; // walls between: nobody outside makes way
        let r = playerRecords.get(p.id);
        if (!r) playerRecords.set(p.id, r = { id: 'the player', x: p.x, z: p.z, vx: 0, vz: 0, yields: false, free: false, parked: false, full: true, seen: 0 });
        r.vx = (p.x - r.x) / dt; r.vz = (p.z - r.z) / dt; r.x = p.x; r.z = p.z; r.seen = frame;
        bodies.push(r);
      }
      for (const [id, r] of playerRecords) if (r.seen !== frame) playerRecords.delete(id);
    } else if (player && !playerIndoors) {
      const p = playerRecord;
      p.vx = playerBody ? (player.x - playerBody.x) / dt : 0; p.vz = playerBody ? (player.z - playerBody.z) / dt : 0;
      playerBody = playerBody ?? { x: 0, z: 0 }; playerBody.x = player.x; playerBody.z = player.z;
      p.x = player.x; p.z = player.z;
      bodies.push(p);
    } else playerBody = null;
    rebuildGrid();
    const thinkStart = now();
    let thinking = 0, full = 0;
    for (const student of students) {
      const { agent } = student, away = student.simAway;
      if (agent.flung) { student.owedThink = 0; agent.body.moved = 0; continue; } // in the air: their day waits for them
      // Far away or indoors: think less often, with the time carried over
      const every = agent.hidden ? sim.insideEvery : student.detail === 'full' ? (away < (settings.detail?.walk?.near ?? 45) ? sim.nearEvery : sim.midEvery) : away < (settings.detail?.walk?.far ?? 180) ? sim.farEvery : sim.beyondEvery;
      student.owedThink += dt;
      if (every > 1 && (frame + student.turn) % every) continue;
      const b = agent.body;
      agent.update(student.owedThink, campusTime, student.detail === 'full' && !agent.hidden ? nearby(b.x, b.z) : [], student.detail);
      student.owedThink = 0; thinking++;
      if (student.detail === 'full') full++;
    }
    separate();
    const drawStart = now();
    if (visuals) {
      visuals.update(students, { focus: mode === 'map' ? viewpoint ?? player : player ?? viewpoint, mode, visible, dt, time: campusTime, inView });
      props?.update(visuals.shown.filter((s) => s.figure && s.agent.state === 'seated' && s.away < 60 && s.agent.here?.seat.table).map((s) => ({ kind: propFor(s.agent), seat: s.agent.here.seat })).filter((p) => p.kind));
    }
    const end = now();
    lastFrame = { thinking, fullDetail: full, outdoors: bodies.length - (players ? players.length : player ? 1 : 0), searchMs, thinkMs: drawStart - thinkStart, drawMs: end - drawStart };
    worst.search = Math.max(worst.search, searchMs); worst.think = Math.max(worst.think, drawStart - thinkStart); worst.draw = Math.max(worst.draw, end - drawStart);
  }
  let lastFrame = { thinking: 0, fullDetail: 0, outdoors: 0, searchMs: 0, thinkMs: 0, drawMs: 0 };
  const worst = { search: 0, think: 0, draw: 0 }; // the slowest frame's share of each, for measuring
  const propFor = (agent) => (agent.activity === 'eat' ? 'meal' : agent.activity === 'study' ? (agent.number % 3 === 0 ? 'book' : 'laptop') : agent.activity === 'sit-phone' || agent.activity === 'sit' ? (agent.number % 4 === 0 ? 'drink' : null) : null);
  const now = () => (globalThis.performance ?? Date).now();

  // Development and checks: give one student who is doing a block a trip of
  // its own, to a destination ('usc/TCC'), a door ('usc/BuildingEntrance/2183')
  // or a place. The route is found and checked like any other; nothing is moved.
  // Afterwards they return to their day as if late.
  function send(id, target) {
    const agent = agentById.get(id), student = agent && studentOf.get(agent);
    if (!agent || !['inside', 'seated', 'standing'].includes(agent.state) || agent.trip || agent.pending) return { ok: false, reason: 'not-available' };
    const door = navigation.data.accessPoints.find((ap) => ap.id === target);
    const where = door ? { type: 'door', id: target, building: door.building } : target.startsWith('place/') ? { type: 'place', id: target } : { type: 'building', id: target };
    const block = { index: -1, kind: 'errand', start: timeOfDayOf(campusTime), end: timeOfDayOf(campusTime) + 20 * MIN, where, activity: where.type === 'place' ? 'stand' : 'inside' };
    const plan = trips.plan(agent, block, student.pick);
    if (!plan.ok) return plan;
    agent.errand(plan, campusTime);
    return { ok: true, distance: plan.distance };
  }
  const timeOfDayOf = (s) => ((s % DAY) + DAY) % DAY;

  function setVisible(show) { visible = show; }

  // Takes every student away and gives back every seat and waiting spot.
  // Shapes, the body material, and lettering are shared with the player and the preview, so none of those are freed here.
  function dispose() {
    for (const { agent } of students) agent.leave();
    visuals?.dispose();
    students.length = 0; queue.length = 0; queued.clear(); agentById.clear(); studentOf.clear(); shoves.clear();
    bodies.length = 0; grid.clear(); usedCells.length = 0;
    props?.dispose();
  }

  const api = {
    spawn, spawnSteps, update, contact, setVisible, dispose, send, talkTarget, destinations, seats, trips, places, names,
    // What a student would say if asked where they are going now (intent.js)
    describe: (agent) => describeIntent(agent, names),
    // The menu's tour: brings students into view, one attempt at a time (gathering.js)
    gather: (view, options) => gather({ students, navigation, destinations, trips, world, random: createRandom(`${settings.seed}/tour/${frame}`), time: campusTime, view, options }),
    // A student by id, and their record of everything drawn for them (figure, band, ...)
    agent: (id) => agentById.get(id) ?? null,
    studentOf: (agent) => studentOf.get(agent) ?? null,
    get students() { return students; },
    get agents() { return students.map((s) => s.agent); },
    get visible() { return visible; },
    get time() { return campusTime; },
    get visuals() { return visuals; },
    // Everything drawn for the students that is always in the scene (for preparing shaders ahead of time)
    get drawn() { return [...(visuals ? [visuals.crowd.mesh] : []), ...(props?.meshes ?? [])]; },
    get stats() { return { ...stats, ...lastFrame, worst: { ...worst }, ...(visuals?.stats() ?? {}), shown: visuals ? visuals.shown.length : 0, searches, longestQueue, waitingForRoute: queue.length, slowestSearch, routeCache: trips.routeCache }; },
    nearby: (x, z) => [...nearby(x, z)],
    resetWorst() { worst.search = worst.think = worst.draw = 0; },
    // For the console and the checks: what everyone is doing
    info: () => {
      const states = {}, activities = {};
      for (const { agent } of students) { states[agent.state] = (states[agent.state] ?? 0) + 1; if (agent.activity) activities[agent.activity] = (activities[agent.activity] ?? 0) + 1; }
      return { count: students.length, shortBy, searches, waitingForRoute: queue.length, longestQueue, destinations: destinations.pool.length, seats: seats.info(), states, activities, students: students.map((s) => s.agent.info()) };
    },
  };
  return api;
}
