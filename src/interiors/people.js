// The students inside a building: they come in at its doors, walk to a seat
// (ways.js finds the way), sit through the class and leave again. Classrooms
// fill by the hour, from 8 to 9 in the evening, with some rooms empty; lobbies
// and offices have a few people at a time; dining halls fill at mealtimes.
//
// Where each one is depends only on the campus clock, the building and the
// seat, so every player indoors sees the same people without the server
// placing them, and nothing runs for a building nobody is in. (They are not the
// campus's own students, who go in at the same doors and are out of sight
// until they come out: npc/agent.js. One of those who goes in while a player is
// about takes a free seat, the same one for every player: follow.) A student
// waits a moment rather than walk into a player.
import { createVisuals } from '../npc/visuals.js';
import { createStudentSteps } from '../character/student.js';
import { studentId, studentLook } from '../npc/roster.js';
import { hash01 } from '../npc/random.js';
import { beside, createWays, runToEnd, TASTES } from './ways.js';
import { NPC, PLAYER } from '../config.js';

const HOUR = 3600, MIN = 60, DAY = 24 * HOUR;
export const LEAD = 25 * MIN; // how long before an hour its people are ready: the longest walk in, and being early
const MOST = 80; // people in a building at once
const PACE = [1.7, 2.5]; // meters a second, indoors
const SIDE = [0.12, 1.3]; // meters to the right of the middle of a hallway people walk, each their own, where there is room
const WORK = 5; // milliseconds a frame spent on finding out who comes and which way they go
const WAIT = 12; // seconds at most a student waits for the player to move out of the way
const SEEN = 13; // meters: people in other rooms are drawn only this near (through a doorway); a dining hall's rooms are open to each other
// What a room is used for: how likely it is in use in an hour, how full it is then, and from when to when
const USE = { class: { on: 0.62, full: [0.3, 0.75], hours: [8, 21] }, lobby: { on: 1, full: [0.2, 0.5], hours: [8, 23] }, office: { on: 0.45, full: [1, 1], hours: [9, 17] },
  dining: { on: 1, full: [0.08, 0.2], hours: [7, 22], meals: [[8, 9], [11, 14], [17, 20]], crowd: [0.35, 0.6] } }; // full: between meals
const useOf = (name) => (/^Dining/.test(name) ? USE.dining : name === 'Lobby' || name === 'Lounge' ? USE.lobby : /^(Office|Meeting)/.test(name) ? USE.office : USE.class);

// Who is in the building during one hour of one day: [{ seat, way, back, side, arrive, leave, pace, n }]. Times in campus seconds
export const peopleDuring = (plan, ways, hour) => runToEnd(peopleSteps(plan, ways, hour));
// The same, one person at a time
export function* peopleSteps(plan, ways, hour) {
  const people = [];
  for (const p of seatsTaken(plan, hour)) {
    const r = (what) => hash01(`${p.of}/${what}`);
    // In by one of the nearer doors, out by another perhaps, and not all the same way
    const near = ways.doors.map((_, i) => ({ i, far: ways.distance(p.seat, i) })).filter((d) => d.far !== null).sort((a, b) => a.far - b.far).slice(0, 2);
    if (!near.length) continue;
    const pick = (what) => ways.toSeat(p.seat, near[r(what) < 0.7 ? 0 : near.length - 1].i, Math.floor(r(`${what} way`) * TASTES)), side = SIDE[0] + (SIDE[1] - SIDE[0]) * r('side');
    const way = pick('in'), back = pick('out');
    ways.lane(way, side); ways.lane(back, -side); // everyone keeps right
    const meal = useOf(p.seat.room) === USE.dining, came = hour * HOUR + (r('early') * 25 - 5) * MIN; // people come to eat all through the hour
    const person = { seat: p.seat, way, back, side, pace: PACE[0] + (PACE[1] - PACE[0]) * r('pace'), n: 1000 + Math.floor(r('who') * 5000),
      arrive: meal ? came : hour * HOUR - r('early') * 5 * MIN, leave: meal ? came + (18 + r('late') * 14) * MIN : hour * HOUR + 48 * MIN + r('late') * 5 * MIN, activity: (meal ? ['sit', 'sit', 'sit-phone', 'sit'] : ['study', 'sit', 'sit-phone', 'study'])[Math.floor(r('doing') * 4)] };
    people.push(person);
    yield person;
  }
  return people;
}
// Which seats are taken in that hour: [{ seat, of }]
function seatsTaken(plan, hour) {
  const of = Math.floor(((hour * HOUR) % DAY) / HOUR), out = [], rooms = new Map();
  for (const seat of plan.seats) { if (!rooms.has(seat.room)) rooms.set(seat.room, []); rooms.get(seat.room).push(seat); }
  for (const [name, seats] of rooms) {
    const use = useOf(name), chance = (what) => hash01(`${plan.id}/${name}/${hour}/${what}`);
    if (of < use.hours[0] || of >= use.hours[1] || chance('on') >= use.on) continue;
    const [least, most] = use.meals?.some(([from, to]) => of >= from && of < to) ? use.crowd : use.full, share = least + (most - least) * chance('full');
    seats.forEach((seat, i) => { const u = chance(i); if (u < share) out.push({ seat, order: u / share, of: `${plan.id}/${name}/${hour}/${i}` }); });
  }
  // Too many: every room thinned by the same amount
  const keep = Math.min(1, MOST / Math.max(1, out.length));
  return out.filter((p) => p.order <= keep);
}

// Where that person is at a time: { at: 'seat' | 'way' | 'gone', points, along } (along: meters from the first point)
export function whereIs(p, time, rate) {
  if (time >= p.arrive && time < p.leave) return { at: 'seat' };
  if (time < p.arrive) { const along = p.way.length - ((p.arrive - time) / rate) * p.pace; return along < 0 ? { at: 'gone' } : { at: 'way', points: p.way.points, along, back: false }; }
  const along = p.back.length - ((time - p.leave) / rate) * p.pace; // the same way, walked backward
  return along < 0 ? { at: 'gone' } : { at: 'way', points: p.back.points, along, back: true };
}
// lane: ways.js lane() of those points (optional)
export function spotAlong(points, along, lane = null) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], d = Math.hypot(b.x - a.x, b.z - a.z);
    if (along <= d || i === points.length - 1) return beside(a, b, d, along, lane?.[i - 1] ?? 0);
    along -= d;
  }
  return null;
}

// someoneAt(x, z, radius): is another player there (optional)
// scene: a group that is drawn only while the player is inside (null: nobody is drawn, for checks); onAdd, prepareCrowd: lighting (as campus-students.js)
export function createIndoorPeople({ plan, world, scene, onAdd, prepareCrowd, someoneAt = null }) {
  const ways = createWays(plan, world), prepare = ways.prepare(); let ready = false;
  const settings = { ...NPC, detail: { walk: { near: 12, mid: 26, far: 90, out: [2, 3, 5], prepare: 30, maxNear: 16, maxFigures: 45 } }, figureCache: 70 };
  const visuals = scene && createVisuals({ scene, onAdd, prepareCrowd, makeSteps: createStudentSteps, settings, capacity: MOST * 2 });
  const hours = new Map(); // hour -> its students
  const roomAt = (x, z, y) => { for (const r of rooms) if (Math.abs(y - r.y) < 1.7 && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return r.name; return null; };
  const rooms = plan.layout.rooms.map(({ name, rect: [x0, x1, z0, z1], y }) => ({ name, x0, x1, z0, z1, y }));
  let list = [], last = null, work = null, begun = false;
  const visitors = [], waiting = []; // students seen going in at a door (follow): inside, and not yet given a seat
  const asked = []; // hours whose people are still to be found out
  function* find() {
    while (!ready) { ready = !!prepare.next().done; yield; }
    while (asked.length) {
      const h = asked.shift(), people = hours.get(h), steps = peopleSteps(plan, ways, h);
      for (let r = steps.next(); !r.done; r = steps.next()) {
        if (hours.get(h) !== people) break; // over before it was found out
        if (r.value) { const one = make(r.value); people.push(one); list.push(one); }
        yield;
      }
    }
  }

  // A student from outside takes a free seat, in a room that is in use or the lobby, until the end of the hour's classes
  function seat({ n, door, at, pace = PACE[0] }, time, rate) {
    const outs = plan.spots.filter((s) => s.out), i = outs.reduce((best, s, k) => (Math.hypot(s.at.x - door.x, s.at.z - door.z) < Math.hypot(outs[best].at.x - door.x, outs[best].at.z - door.z) ? k : best), 0);
    // Which seat depends only on who, when and the hour's own people (not on what this player has seen), so that it is the
    // same for every player; only a seat that an earlier one took is left out
    const r = (what) => hash01(`${plan.id}/visitor/${n}/${Math.floor(at)}/${what}`), hour = Math.floor((at + 22 * MIN) / HOUR), leave = hour * HOUR + (48 + r('late') * 5) * MIN;
    if (time > leave) return;
    const now = seatsTaken(plan, hour).map((p) => p.seat), taken = new Set([...now, ...seatsTaken(plan, hour - 1).map((p) => p.seat)]), used = new Set(now.map((s) => s.room));
    const open = plan.seats.filter((s) => !taken.has(s) && ways.distance(s, i) !== null), rather = open.filter((s) => used.has(s.room) || useOf(s.room) === USE.lobby || useOf(s.room) === USE.dining), free = rather.length ? rather : open;
    let chosen = null;
    for (let k = 0; k < 12 && !chosen && free.length; k++) { const s = free[Math.floor(r(`seat ${k}`) * free.length)]; if (!visitors.some((v) => v.seat === s && v.leave > at)) chosen = s; }
    const way = chosen && ways.toSeat(chosen, i, Math.floor(r('way') * TASTES)), back = chosen && ways.toSeat(chosen, i, Math.floor(r('way back') * TASTES));
    if (!way) return;
    const speed = Math.min(PACE[1], Math.max(PACE[0], pace)), arrive = at + (way.length / speed) * rate;
    if (arrive > leave) return;
    const one = make({ seat: chosen, way, back, side: SIDE[0] + (SIDE[1] - SIDE[0]) * r('side'), pace: speed, n, arrive, leave, activity: ['study', 'sit', 'sit-phone', 'study'][Math.floor(r('doing') * 4)] });
    visitors.push(one); list.push(one);
  }

  function make(p) {
    const agent = {
      id: studentId(p.n), number: p.n, record: studentLook(NPC.seed, p.n), pace: p.pace, body: { x: 0, y: 0, z: 0, moved: 0, grounded: true, vy: 0, landed: false, landingSpeed: 0 },
      heading: 0, state: 'gone', activity: null, here: null, seat: null, hidden: true, trip: null, departAt: Infinity,
      get moving() { return this.state === 'walking' && this.body.moved > 0; },
    };
    return { ...p, agent, held: 0, fresh: true, figure: null, character: null, band: 3, fade: 0, away: Infinity };
  }

  return {
    ways,
    // player: the walker's feet; time: campus seconds; rate: campus seconds in a real one
    update(dt, player, time, rate) {
      if (!(dt > 0)) return;
      const hour = Math.floor((time + LEAD) / HOUR); // people set out for the next hour before it begins
      if (hour !== last) {
        last = hour;
        for (const [h, people] of hours) if (h < hour - 1 || h > hour) { if (visuals) for (const s of people) visuals.release(s); hours.delete(h); }
        const under = Math.floor(time / HOUR); // the hour under way first
        for (const h of under === hour ? [hour, hour - 1] : [hour - 1, hour]) if (!hours.has(h)) { hours.set(h, []); asked.push(h); }
        list = [...hours.values(), visitors].flat();
        work ??= find();
      }
      // A little at a time (more in the first frame, behind the black of the door)
      if (work) { const until = performance.now() + (begun ? WORK : WORK * 15); begun = true; while (work && performance.now() < until) if (work.next().done) work = null; }
      if (!work) while (waiting.length) seat(waiting.shift(), time, rate);
      for (let i = visitors.length - 1; i >= 0; i--) if (time > visitors[i].leave + HOUR / 3) { visuals?.release(visitors[i]); list.splice(list.indexOf(visitors[i]), 1); visitors.splice(i, 1); }
      const [px, pz] = plan.fromScene(player.x, player.z), mine = roomAt(px, pz, player.y);
      for (const s of list) {
        const { agent } = s, b = agent.body, is = whereIs(s, time - s.held * rate, rate);
        agent.hidden = is.at === 'gone';
        if (agent.hidden) { agent.state = 'gone'; s.fresh = true; if (time > s.leave) s.held = 0; continue; }
        const x = b.x, z = b.z;
        if (is.at === 'seat') {
          b.x = s.seat.x; b.y = s.seat.y; b.z = s.seat.z; agent.heading = s.seat.facing; agent.state = 'seated'; agent.activity = s.activity;
          agent.here = { type: 'seat', seat: { y: s.seat.y + s.seat.height } }; s.held = Math.max(0, s.held - dt);
        } else {
          const at = spotAlong(is.points, is.along, ways.lane(is.back ? s.back : s.way, is.back ? -s.side : s.side)), dir = is.back ? -1 : 1, fx = at.dx * dir, fz = at.dz * dir;
          // A player is in the way: wait a little (then carry on, and the player is moved aside: contact)
          const ox = player.x - b.x, oz = player.z - b.z;
          if (!s.fresh && s.held < WAIT && ((Math.abs(player.y - b.y) < 1.2 && Math.hypot(ox, oz) < 1 && ox * fx + oz * fz > 0.1) || someoneAt?.(b.x + fx * 0.6, b.z + fz * 0.6, 0.5))) { s.held += dt; b.moved = 0; agent.state = 'standing'; agent.here = null; continue; }
          b.x = at.x; b.z = at.z; b.y = world.surfaces.heightAt(at.x, at.z, at.y + 0.6, 0.3);
          const want = Math.atan2(fx, fz), turn = Math.atan2(Math.sin(want - agent.heading), Math.cos(want - agent.heading));
          agent.heading = s.fresh ? want : agent.heading + turn * Math.min(1, dt * 9);
          agent.state = 'walking'; agent.activity = null; agent.here = null;
        }
        b.moved = s.fresh ? 0 : Math.min(0.5, Math.hypot(b.x - x, b.z - z)); s.fresh = false;
        // Behind a wall: left out of the picture
        const [ux, uz] = plan.fromScene(b.x, b.z), theirs = agent.state === 'seated' ? s.seat.room : roomAt(ux, uz, b.y);
        if (theirs !== mine && Math.hypot(b.x - player.x, b.z - player.z) > (theirs === null || /^Dining/.test(theirs) || /^Dining/.test(mine) ? 45 : SEEN)) agent.hidden = true;
        if (Math.abs(b.y - player.y) > 2.4) agent.hidden = true;
      }
      visuals?.update(list, { focus: player, visible: true, dt, time });
    },
    // A campus student went in at a door. n: their number; door: where that door leads, inside; at: when (campus seconds)
    follow(who) { waiting.push(who); },
    // The player walking into someone on their feet: moved back out (walk-controls.js setPeople)
    contact(player, before, dt) {
      const result = { contacts: 0, pushed: 0, held: 0, x: 0, z: 0 }, reach = PLAYER.radius * 2;
      if (!(dt > 0)) return result;
      for (const { agent } of list) {
        const b = agent.body;
        if ((agent.state !== 'walking' && agent.state !== 'standing') || Math.abs(b.y - player.y) > 1.2) continue;
        const dx = b.x - player.x, dz = b.z - player.z, d = Math.hypot(dx, dz);
        if (d >= reach || d < 1e-4) continue;
        result.contacts++; result.held++; result.x -= (dx / d) * (reach - d); result.z -= (dz / d) * (reach - d);
      }
      return result;
    },
    get list() { return list; }, get visuals() { return visuals; },
    dispose() { visuals?.dispose(); },
  };
}
