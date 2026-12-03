// The campus students: makes them, places them where their day has them at
// the current campus time, runs them every frame, and takes them away again.
// Each student is kept in separate parts on purpose:
//   schedule.js   their day (made once from their own seed)
//   agent.js      what they decide, following that day
//   trips.js      the route and the seat or spot for each trip
//   follower.js   walking a route with the game's mover and collision
//   seats.js      the benches and table chairs, and who holds which
//   character/    the generated figure and its animation
// Nothing here reads the keyboard or the camera. The game hands in the
// player's position (for personal space and bumping into people), a
// viewpoint (for drawing cost), and the campus time.
//
// Cost (Phase 17, 150 students by default): neighbors are found through a
// grid of 4 m squares rebuilt each frame, so each student looks only at the
// people near them; students far from the viewpoint think every few frames
// (the time is carried over, so they cover the same ground); students inside
// buildings are only checked against their timetable. Route searches are
// handed out one at a time. Drawing: only the nearest students cast shadows,
// far ones are posed less often, and students inside are not drawn.
import { createMover } from '../player/mover.js';
import { createStudent } from '../character/student.js';
import { createRandom } from './random.js';
import { createDestinations } from './destinations.js';
import { createFollower } from './follower.js';
import { createSpacing } from './spacing.js';
import { createAgent } from './agent.js';
import { createChooser } from './choices.js';
import { createSeats } from './seats.js';
import { createTrips } from './trips.js';
import { createProps } from './props.js';
import { createCampusPlaces, makeSchedule, blockAt, blockAfter, absolute, DAY, MIN } from './schedule.js';
import { studentId, studentLook } from './roster.js';
import { furnitureSeats } from '../furniture.js';
import { NPC, PLAYER } from '../config.js';

const CELL = 4; // meters: the neighbor grid
const BODY = PLAYER.radius; // every student's body is the player's size

// world: { collision, surfaces, bounds } as the player's mover uses.
// navigation: the service from src/nav/navigation.js.
// scene and onAdd are optional (checks run without drawing anything).
export function createPopulation({ world, navigation, scene = null, onAdd = null, count = NPC.count, settings = NPC, makeCharacter = createStudent, seats: seatList = furnitureSeats() }) {
  settings = { ...settings }; // a copy of its own: the clock's rate is followed below
  const spacing = createSpacing(world, { space: settings.space });
  const destinations = createDestinations(navigation, world, spacing.open, settings);
  const seats = createSeats({ seats: seatList, world, navigation, area: destinations.area });
  const trips = createTrips({ navigation, world, destinations, seats, spacing, settings });
  const places = createCampusPlaces(destinations.pool, seats.groups);
  const props = scene && makeCharacter ? createProps(scene) : null;
  const students = []; // { agent, character, ... }
  const queue = []; // agents waiting for a route
  const bodies = []; // everyone outdoors this frame, for personal space
  const grid = new Map();
  let clock = 0, frame = 0, nextSearch = 0, searches = 0, longestQueue = 0, visible = false, shortBy = 0, slowestSearch = 0;
  let playerBody = null, campusTime = (settings.startHour ?? 16) * 3600;
  const stats = { contacts: 0, pushes: 0, resisted: 0, separations: 0, seatedBumps: 0 };

  const requestRoute = (agent) => { if (!queue.includes(agent)) queue.push(agent); longestQueue = Math.max(longestQueue, queue.length); };

  // ---------- making the students ----------
  // time: the campus time they start at (seconds since the first midnight).
  // keepClear: [{ x, z, radius }] spots nobody may start standing at (the player);
  // allow(x, z): an extra test for anyone who would be visible there.
  // later: make the figures afterwards, a few at a time (dress), instead of all at once here
  function spawn({ time = campusTime, keepClear = [], allow = () => true, later = false } = {}) {
    campusTime = time;
    for (let n = 1; n <= count; n++) {
      const id = studentId(n);
      const record = studentLook(settings.seed, n);
      const behavior = createRandom(`${settings.seed}/behavior/${n}`);
      const pace = behavior.between(settings.speed);
      const schedule = makeSchedule(n, settings.seed, places, { pace, rate: settings.scheduleRate ?? NPC.rate }); // the same day whatever the clock's speed
      const chooser = createChooser(`${settings.seed}/student/${n}`, settings); // lasting tastes, from a seed of their own
      const mover = createMover(world);
      const agent = createAgent({ id, number: n, record, schedule, pace, random: behavior, chooser, mover, follower: createFollower(mover, world), spacing, settings, requestRoute, trips, seats, shift: (agent, dx, dz) => shift(agent, dx, dz) });
      const pick = createRandom(`${settings.seed}/trips/${id}`);
      if (!placeByTime(agent, pick, time, keepClear, allow)) { shortBy++; continue; }
      const student = { agent, character: null, pick, shadow: null, away: 0, owedTime: 0, owedMeters: 0, owedThink: 0, turn: n, look: null };
      students.push(student);
      if (!later) dressOne(student);
    }
    return students.length;
  }
  // Builds a student's figure (its look never changes; only when it is made)
  function dressOne(student) {
    if (student.character || !makeCharacter) return;
    const character = student.character = makeCharacter(student.agent.record, { merged: settings.mergedFigures });
    character.setWalkSpeed?.(student.agent.pace);
    character.group.visible = false;
    pose(student, 0);
    scene?.add(character.group);
    onAdd?.(character.group);
    character.group.visible = visible && !student.agent.hidden;
  }
  // Makes figures for students who have none yet, for at most `ms` milliseconds. -> how many are still to make
  function dress(ms = 8) {
    const until = now() + ms; let left = 0;
    for (const student of students) { if (student.character || !makeCharacter) continue; if (now() < until) dressOne(student); else left++; }
    return left;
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
    const walk = (plan.distance / agent.pace) * settings.rate + agent.traits.margin;
    const share = 1 - (startsIn - agent.traits.margin) / walk;
    if (share <= 0.02) { trips.release(plan, agent.id); return true; }
    const along = Math.min(0.92, share);
    // Where along the route they would be: must be clear of the player and (when shown) out of view
    const probe = pointAlong(plan.points, plan.distance * along);
    if (!fits({ at: probe })) { trips.release(plan, agent.id); return true; }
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

  // ---------- drawing ----------
  // What the figure is doing, from what the student is doing
  function activityOf(agent) {
    const s = agent.state;
    if (s === 'stumbling') return { kind: 'stagger', seat: null };
    if (s === 'seated' || s === 'sitting') { const seat = agent.here?.seat ?? agent.seat; return seat ? { kind: agent.activity ?? 'sit', seat: seat.y - agent.body.y } : null; }
    if (s === 'standing' && agent.activity === 'phone') return { kind: 'phone', seat: null };
    return null;
  }
  function pose(student, dt) {
    const { agent, character } = student, b = agent.body;
    character.group.position.set(b.x, b.y, b.z);
    character.group.rotation.y = agent.heading;
    character.setActivity?.(activityOf(agent));
    character.update(dt, b);
  }
  // Far-off figures have their joints posed every other frame; the time and
  // ground covered in the skipped frame are carried over, so strides still match.
  const carried = { moved: 0, grounded: true, vy: 0, landed: false, landingSpeed: 0 };
  function poseFar(student, dt) {
    const { agent, character } = student, b = agent.body, group = character.group;
    group.position.set(b.x, b.y, b.z);
    group.rotation.y = agent.heading;
    student.owedTime += dt; student.owedMeters += b.moved;
    if ((frame + student.turn) % 2) return;
    character.setActivity?.(activityOf(agent));
    carried.moved = student.owedMeters; carried.grounded = b.grounded; carried.vy = b.vy;
    character.update(student.owedTime, carried);
    student.owedTime = 0; student.owedMeters = 0;
  }
  // Shadows go to the nearest students only: their own up close, a plain stand-in farther off, none beyond
  function detail(viewpoint) {
    const shown = [];
    for (const student of students) {
      if (!student.character) continue;
      const b = student.agent.body, group = student.character.group;
      const away = viewpoint ? Math.hypot(b.x - viewpoint.x, b.y - viewpoint.y, b.z - viewpoint.z) : 0;
      student.away = away;
      group.visible = visible && !student.agent.hidden && away <= settings.drawRange;
      if (group.visible) shown.push(student);
    }
    shown.sort((a, b) => a.away - b.away);
    shown.forEach((student, rank) => {
      const shadow = rank < settings.fullShadows && student.away <= settings.fullShadowRange ? 'full' : rank < settings.shadowBudget && student.away <= settings.shadowRange ? 'simple' : 'none';
      setShadow(student, shadow);
    });
    for (const student of students) if (student.character && !student.character.group.visible) setShadow(student, 'none');
    return shown.length;
  }
  function setShadow(student, shadow) {
    if (shadow === student.shadow) return;
    student.shadow = shadow;
    const merged = student.character.merged, group = student.character.group;
    if (merged) merged.setShadow(shadow);
    else group.traverse((part) => { if (part.isMesh) part.castShadow = shadow === 'full'; });
    group.traverse((part) => { if (part.name === 'lettering' || part.name === 'phone') part.castShadow = false; }); // flat on the body or tiny: no shadow of their own
  }

  // ---------- the neighbor grid ----------
  function rebuildGrid() {
    grid.clear();
    for (const b of bodies) { const key = cellKey(b.x, b.z); let list = grid.get(key); if (!list) grid.set(key, list = []); list.push(b); }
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
  const agentById = new Map();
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
      if (!agent || agent.hidden) continue;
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
  function separate() {
    for (const a of bodies) {
      if (a.id === 'the player' || !a.free) continue;
      for (const b of nearby(a.x, a.z)) {
        if (b === a || b.id === 'the player' || (b.free && b.id < a.id)) continue;
        const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), gap = BODY * 2 - 0.08;
        if (d >= gap || d < 1e-6) continue;
        const push = Math.min(0.04, (gap - d) / (b.free ? 2 : 1));
        const agent = agentById.get(a.id);
        if (shift(agent, (dx / d) * push, (dz / d) * push) > 0) { stats.separations++; a.x = agent.body.x; a.z = agent.body.z; }
        if (b.free) { const other = agentById.get(b.id); if (shift(other, (-dx / d) * push, (-dz / d) * push) > 0) { b.x = other.body.x; b.z = other.body.z; } }
      }
    }
  }

  // ---------- each frame ----------
  // dt: real seconds (0 while paused: nothing happens). time: campus seconds.
  // player: { x, y, z } or null. viewpoint: { x, y, z } of whoever is looking.
  function update(dt, { player = null, viewpoint = null, time = null, rate = null } = {}) {
    if (!(dt > 0) || !students.length) return;
    if (rate > 0) settings.rate = rate; // the clock was sped up or slowed down (development)
    clock += dt; frame++;
    campusTime = time ?? campusTime + dt * settings.rate;
    // Route searches are handed out one at a time, spaced apart; in quiet frames a seat's approach is planned ahead
    if (!queue.length || clock < nextSearch) seats.warmUp();
    if (queue.length && clock >= nextSearch) {
      const agent = queue.shift();
      nextSearch = clock + settings.routeInterval;
      if (agent.pending) {
        searches++;
        const started = now();
        const student = students.find((s) => s.agent === agent);
        agent.assign(trips.plan(agent, agent.pending.block, student.pick), campusTime);
        slowestSearch = Math.max(slowestSearch, now() - started);
      }
    }
    // Everyone outdoors, where they are and how they move
    bodies.length = 0;
    for (const { agent } of students) {
      if (agent.hidden) continue;
      const b = agent.body, moving = b.moved / dt;
      bodies.push({ id: agent.id, x: b.x, z: b.z, vx: agent.moving ? Math.sin(agent.heading) * moving : 0, vz: agent.moving ? Math.cos(agent.heading) * moving : 0, yields: true, parked: agent.state === 'seated' || agent.state === 'standing', free: ['walking', 'standing', 'stumbling', 'blocked', 'resting'].includes(agent.state) });
    }
    if (player) {
      const vx = playerBody ? (player.x - playerBody.x) / dt : 0, vz = playerBody ? (player.z - playerBody.z) / dt : 0;
      playerBody = { x: player.x, z: player.z };
      bodies.push({ id: 'the player', x: player.x, z: player.z, vx, vz, yields: false, free: false });
    } else playerBody = null;
    rebuildGrid();
    const focus = viewpoint ?? player;
    let thinking = 0;
    for (const student of students) {
      const { agent } = student, b = agent.body;
      // Far away or indoors: think less often, with the time carried over
      const away = focus ? Math.hypot(b.x - focus.x, b.z - focus.z) : 0;
      const every = agent.hidden ? 8 : away > settings.thinkRange ? 3 : 1;
      student.owedThink += dt;
      if (every > 1 && (frame + student.turn) % every) continue;
      agent.update(student.owedThink, campusTime, nearby(b.x, b.z));
      student.owedThink = 0; thinking++;
    }
    separate();
    let shown = 0;
    if (makeCharacter) {
      for (const student of students) {
        if (student.agent.hidden || !student.character) continue;
        if (student.away > settings.fullAnimationRange) poseFar(student, dt);
        else { pose(student, dt + student.owedTime); student.owedTime = 0; student.owedMeters = 0; }
      }
      shown = detail(viewpoint);
      props?.update(students.filter((s) => s.agent.state === 'seated' && s.character?.group.visible && s.away < 60 && s.agent.here?.seat.table).map((s) => ({ kind: propFor(s.agent), seat: s.agent.here.seat })).filter((p) => p.kind));
    }
    lastFrame = { thinking, shown, outdoors: bodies.length - (player ? 1 : 0) };
  }
  let lastFrame = { thinking: 0, shown: 0, outdoors: 0 };
  const propFor = (agent) => (agent.activity === 'eat' ? 'meal' : agent.activity === 'study' ? (agent.number % 3 === 0 ? 'book' : 'laptop') : agent.activity === 'sit-phone' || agent.activity === 'sit' ? (agent.number % 4 === 0 ? 'drink' : null) : null);
  const now = () => (globalThis.performance ?? Date).now();

  // Development and checks: give one student who is doing a block a trip of
  // its own, to a destination ('usc/TCC'), a door ('usc/BuildingEntrance/2183')
  // or a place. The route is found and checked like any other; nothing is moved.
  // Afterwards they return to their day as if late.
  function send(studentId, target) {
    const student = students.find((s) => s.agent.id === studentId), agent = student?.agent;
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

  function setVisible(show) {
    visible = show;
    for (const { agent, character } of students) if (character) character.group.visible = show && !agent.hidden;
  }

  // Takes every student away and gives back every seat and waiting spot.
  // Shapes, the body material, and lettering are shared with the player and the preview, so none of those are freed here.
  function dispose() {
    for (const { agent, character } of students) { agent.leave(); character?.dispose(); }
    students.length = 0; queue.length = 0; agentById.clear(); shoves.clear();
    props?.dispose();
  }

  const api = {
    spawn, dress, update, contact, setVisible, dispose, send, destinations, seats, trips, places,
    get students() { return students; },
    get agents() { return students.map((s) => s.agent); },
    get visible() { return visible; },
    get time() { return campusTime; },
    get stats() { return { ...stats, ...lastFrame, searches, longestQueue, waitingForRoute: queue.length, slowestSearch }; },
    nearby: (x, z) => [...nearby(x, z)],
    // For the console and the checks: what everyone is doing
    info: () => {
      const states = {}, activities = {};
      for (const { agent } of students) { states[agent.state] = (states[agent.state] ?? 0) + 1; if (agent.activity) activities[agent.activity] = (activities[agent.activity] ?? 0) + 1; }
      return { count: students.length, shortBy, searches, waitingForRoute: queue.length, longestQueue, destinations: destinations.pool.length, seats: seats.info(), states, activities, students: students.map((s) => s.agent.info()) };
    },
  };
  // Kept up to date as students are made
  const push = students.push.bind(students);
  students.push = (...items) => { for (const s of items) agentById.set(s.agent.id, s.agent); return push(...items); };
  return api;
}
