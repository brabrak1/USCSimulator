// One campus student's behavior (Phase 17): following their own day
// (schedule.js) on the campus clock. It decides; it does not search for routes
// (trips.js), steer (follower.js), or draw (population.js).
//
//   inside ── leaving ──┐                       ┌── entering ── inside
//   seated ── rising ───┼── walking (blocked) ──┼── sitting ─── seated
//   standing ───────────┘                       └────────────── standing
//   any walking or standing state ── stumbling (bumped) ── back to it
//
// While doing a block (inside a building, on a seat, standing at a spot) the
// student plans the trip to the next block ahead of time: once the route is
// known, the departure time is worked out from the route's real length and
// the student's own pace, converted to campus time, with their own margin.
// Late (the route took longer than planned, the clock was moved, or the
// student was held up): they go straight away and do what is left of the
// block. Every meter is walked: nobody teleports. Going in or out of a door,
// and sitting down or standing up, are short scripted movements between two
// checked points (door-front and doorway, approach point and seat).
//
// The blocked-way rules are those of the first version: no progress for a
// while, stop and wait, carry on; a second failure, walk back the way they
// came and plan again from there; after a few failures, a long rest.
//
// Detail: near the player a student walks with the mover, collision and
// avoidance ('full'); far away they glide along the same checked route at the
// same pace ('light'), which costs a fraction as much (population.js decides).
//
// Asked where they are going (listen): a walking student finds a safe place
// to stop within a few meters (level ground, not on a stair, not in a
// doorway or a passage too narrow to get round them), eases to a halt and
// turns to the player; standing students turn; seated ones stay seated.
// Nothing about the trip changes: the route, the progress along it, the
// seat held, and the day all carry on when the player lets them go.
import { blockAt, blockAfter, absolute, timeOfDay, DAY, MIN } from './schedule.js';
import { hash01 } from './random.js';

const DOOR_SPEED = 0.9; // meters a second through a doorway
const SIT_TIME = 1.1; // seconds to sit down or stand up
const LEAD = 12 * MIN; // campus seconds before the estimated departure that the route is planned

export function createAgent({ id, number, record, schedule, pace: given, random, chooser, mover, follower, spacing, settings, requestRoute, trips, seats, shift = null }) {
  const pace = given ?? random.between(settings.speed);
  const body = mover.state;
  const traits = schedule.traits;
  const me = { id, x: 0, y: 0, z: 0, dirX: 0, dirZ: 1, lateral: 0, pace, lane: chooser.traits.lane };
  let state = 'idle', timer = 0, reason = null, waitingFor = null;
  let here = null; // where they are while doing a block: { type: 'building' | 'seat' | 'spot' | 'loose', ... }
  let doing = null; // { block, day }: the block being done here (null while travelling)
  let activity = null; // what the figure is doing: 'inside', 'eat', 'study', 'sit', 'sit-phone', 'phone', 'stand' or null
  let trip = null; // the trip under way, or planned and waiting for its departure time
  let pending = null; // { block, day } a route has been asked for
  let departAt = Infinity; // campus seconds
  let move = null; // a scripted movement: { from, to, time, length, then }
  let stumble = null; // { vx, vz, time, resume }
  let bumps = []; // campus times a seated student was bumped into lately
  let hidden = false;
  let listening = null; // being asked where they are going: { x, z } of who asks, and how stopping is going
  let attempts = 0, progressMark = 0, failures = 0, lastNow = null, retryAt = -Infinity;
  const counts = { trips: 0, late: 0, lateBy: 0, blocked: 0, noRoute: 0, turnedBack: 0, rests: 0, entered: 0, sat: 0, bumped: 0, standIns: 0, departures: 0, asked: 0 };
  const log = []; // the latest few things that happened, for the console

  const key = (block, day) => `${day}:${block.index}`;
  const note = (text, now) => { log.push(`${now == null ? '' : clockText(now)} ${text}`); while (log.length > 8) log.shift(); };
  const samePlace = (a, b) => a.type === b.type && (a.id ?? a.group) === (b.id ?? b.group);
  // Does where the student is now serve this block? (the same building, seat group, or place)
  // (Having arrived for the block counts, even where the trip ended somewhere else because the seats were full.)
  const serves = (block, day) => here && doing !== null && ((doing.block === block && doing.day === day) ||
    (here.type === 'building' && block.where.type === 'building' && here.id === block.where.id) ||
    (here.type === 'seat' && block.where.type === 'seats' && here.group === block.where.group) ||
    (here.type === 'spot' && block.where.type === 'place' && here.place === block.where.id));

  // ---------- placing at the start ----------
  // placement: from trips.placeFor (or null: stand where they are put)
  function place(placement, block, now, heading = 0) {
    here = placement.here; doing = { block, day: Math.floor(now / DAY) };
    const { x, z, y } = placement.at;
    mover.teleport(x, z, y ?? Infinity);
    if (placement.seated) { body.x = x; body.z = z; body.y = y ?? body.y; }
    follower.heading = placement.heading ?? heading;
    hidden = !!placement.hidden;
    activity = placement.activity ?? block.activity;
    state = placement.hidden ? 'inside' : placement.seated ? 'seated' : 'standing';
    if (placement.seated) counts.sat++;
    lastNow = now;
  }
  // Placed on the way somewhere, part of the way along a planned trip
  function placeWalking(plan, share, now) {
    trip = plan; here = null; doing = null; activity = null; hidden = false;
    const points = plan.points;
    let left = plan.distance * share, i = 1;
    for (; i < points.length; i++) { const l = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]); if (left <= l) break; left -= l; }
    i = Math.min(i, points.length - 1);
    const [ax, az] = points[i - 1], [bx, bz] = points[i], l = Math.hypot(bx - ax, bz - az) || 1;
    const x = ax + ((bx - ax) * left) / l, z = az + ((bz - az) * left) / l;
    mover.teleport(x, z);
    follower.heading = Math.atan2(bx - ax, bz - az);
    follower.start([[body.x, body.z], ...points.slice(i)], { pace });
    state = 'walking'; departAt = now; lastNow = now; counts.departures++;
  }

  // ---------- planning ----------
  let early = false; // the planned trip is to be taken straight away
  function ask(block, day) { pending = { block, day }; requestRoute(api); }
  // The answer to a route request (from population.js, a little later)
  function assign(plan, now) {
    const asked = pending;
    pending = null;
    if (!asked) { trips.release(plan, id); return; }
    if (!plan.ok) {
      counts.noRoute++; failures++;
      reason = `no route (${plan.reason}): ${plan.detail}`;
      retryAt = now + Math.min(4, failures) * 2 * MIN; // ask less and less often
      note(`no route to ${asked.block.kind}: ${plan.reason}`, now);
      return;
    }
    failures = 0; reason = null;
    if (plan.block !== plan.original) counts.standIns++;
    trip = { ...plan, day: asked.day };
    // Leave so as to arrive on time: the route's real length at this student's pace, on the campus clock,
    // with the scripted bits (doorways, sitting down) and their own margin
    const travel = (plan.distance / pace + 4) * settings.rate + traits.margin;
    const start = absolute(asked.day * DAY, asked.block.start);
    const block = doing?.block;
    const endHere = block && block.kind !== 'home' ? absolute(doing.day * DAY, block.end) : Infinity;
    // With time to spare they do not all walk out the moment a class ends: each takes their own while to pack
    // up and go (the same for a student and block every day), never so long that it makes them late
    const linger = (settings.linger ?? 0) * hash01(`${id}/linger/${block?.index ?? -1}`) ** 1.5;
    departAt = early ? now : Math.min(start - travel, endHere + linger);
    early = false;
    trip.due = start;
  }

  // ---------- leaving and arriving ----------
  function depart(now) {
    counts.departures++; trip.left = now;
    attempts = 0; progressMark = 0;
    note(`leaves for ${trip.block.kind} (${trip.block.activity})`, now);
    const first = trip.points;
    if (here?.type === 'building') {
      // Out through the door: appear in the doorway and step out to the door-front
      const from = trip.exit.from, to = { x: first[0][0], z: first[0][1] };
      mover.teleport(from.x, from.z); hidden = false;
      follower.heading = Math.atan2(to.x - from.x, to.z - from.z);
      startMove(from, to, 'leaving', () => startWalking());
    } else if (here?.type === 'seat') {
      // Stand up and step back to the approach point, then walk on
      const seat = here.seat, approach = here.access.approach;
      activity = null;
      startMove({ x: body.x, z: body.z }, approach, 'rising', () => { seats.release(seat.id, id); startWalking(); }, SIT_TIME);
    } else {
      if (here?.type === 'spot') trips.release({ ok: true, end: { type: 'spot', node: here.node } }, id);
      startWalking();
    }
    here = null; doing = null;
  }
  function startWalking() {
    activity = null;
    follower.start([[body.x, body.z], ...trip.points], { pace });
    state = 'walking';
  }
  function arrive(now) {
    const end = trip.end, block = trip.block;
    counts.trips++;
    const due = trip.due ?? now;
    if (now > due + MIN) {
      counts.late++; counts.lateBy += now - due;
      const left = trip.left ?? now, planned = (trip.distance / pace + 4) * settings.rate;
      note(`late by ${Math.round((now - due) / MIN)} min (left ${clockText(left)}, walk planned ${Math.round(planned / MIN)} min, took ${Math.round((now - left) / MIN)})`, now);
    }
    doing = { block: trip.original ?? block, day: trip.day }; // the block of their day this trip was for (a stand-in place counts)
    activity = block.activity;
    if (end.type === 'door') {
      here = { type: 'building', id: end.building, door: end.door };
      startMove({ x: body.x, z: body.z }, end.to, 'entering', () => { hidden = true; state = 'inside'; counts.entered++; activity = 'inside'; });
    } else if (end.type === 'seat') {
      here = { type: 'seat', seat: end.seat, access: end.access, group: end.seat.group };
      activity = end.activity;
      follower.heading = end.seat.facing; // turned to sit as they step in
      startMove({ x: body.x, z: body.z }, { x: end.seat.x, z: end.seat.z }, 'sitting', () => { state = 'seated'; counts.sat++; }, SIT_TIME);
    } else {
      here = { type: 'spot', node: end.node, spot: end.spot, place: end.place };
      state = 'standing';
      facing = Math.atan2(end.spot.node.x - body.x, end.spot.node.z - body.z) + chooser.traits.turn;
    }
    note(`arrives: ${block.kind} ${activity}`, now);
    trip = null; departAt = Infinity;
  }
  let facing = null;

  // A scripted movement between two checked points, at walking speed or over a set time
  function startMove(from, to, name, then, time = null) {
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    move = { from, to, length, time: time ?? Math.max(0.2, length / DOOR_SPEED), t: 0, then };
    state = name;
  }
  function stepMove(dt) {
    move.t += dt;
    const k = Math.min(1, move.t / move.time);
    const x = move.from.x + (move.to.x - move.from.x) * k, z = move.from.z + (move.to.z - move.from.z) * k;
    body.moved = Math.hypot(x - body.x, z - body.z);
    body.x = x; body.z = z; body.vy = 0; body.grounded = true;
    if (state === 'leaving' || state === 'entering') { if (move.length > 0.05) follower.heading = Math.atan2(move.to.x - move.from.x, move.to.z - move.from.z); }
    else if (state === 'rising' && here === null) { /* stands up facing the table, then turns to walk */ }
    if (k >= 1) { const then = move.then; move = null; then(); }
  }

  // ---------- trouble on the way ----------
  function block(why, now) {
    counts.blocked++; attempts++; reason = why;
    if (attempts > settings.retries) { state = 'resting'; timer = settings.rest; counts.rests++; note('rests: every way on is blocked', now); }
    else { state = 'blocked'; timer = random.between(settings.cooldown); }
  }
  function recover(now) {
    if (attempts >= 2 && !trip.returning) {
      // Second failure: walk back along the ground already covered, then plan again from there
      trip.returning = true; counts.turnedBack++;
      follower.start(follower.walkedBack(settings.backOff ?? 6), { pace });
      note('turns back', now);
    } else follower.forgive();
    progressMark = follower.covered;
    state = 'walking';
  }
  // Back where the turned-back trip began: give up what it held and stand there (planned again from here)
  function strand(now) {
    trips.release(trip, id);
    trip = null; here = { type: 'loose' }; doing = null; activity = 'stand'; state = 'standing';
    retryAt = now + random.between(settings.cooldown) * settings.rate;
  }

  // ---------- being bumped (see contact in population.js) ----------
  // push: meters a second, away from whoever bumped them; seconds: how long they are off balance
  function bump(vx, vz, seconds, now) {
    counts.bumped++;
    if (state === 'seated' || state === 'sitting' || state === 'rising') {
      // Seated people are not slid about. Bumped into again and again, they get up and go on with their day early
      bumps = bumps.filter((t) => now - t < 2 * MIN); bumps.push(now);
      if (state === 'seated' && bumps.length >= 3 && !trip && !pending) { bumps = []; note('has had enough of being bumped and gets up', now); leaveEarly = true; }
      return 'seated';
    }
    if (state === 'inside' || state === 'leaving' || state === 'entering') return 'ignored';
    if (stumble) { stumble.vx = vx; stumble.vz = vz; stumble.time = Math.max(stumble.time, seconds); return 'stumbling'; }
    stumble = { vx, vz, time: seconds, resume: state };
    state = 'stumbling';
    note('is bumped', now);
    return 'stumbling';
  }

  // ---------- being asked where they are going (conversation.js) ----------
  // from: { x, z } of the person asking (called again each frame while they talk, as they move)
  function listen(from, now) {
    if (!listening) {
      listening = { x: from.x, z: from.z, startCovered: follower.covered, stopping: false, walkOn: false, ease: 1 };
      counts.asked++;
      note('is asked where they are going', now);
    } else { listening.x = from.x; listening.z = from.z; }
  }
  // The player has gone, or the longest pause is over: back to what they were doing
  function stopListening(now) {
    if (!listening) return;
    listening = null;
    if (state === 'walking') follower.forgive(); // the pause is not a blockage
    note('carries on', now);
  }
  // Is where a walking student stands a fair place to stop for a moment?
  function safeToStop() {
    const b = body, dx = me.dirX, dz = me.dirZ;
    if (trip?.exit?.type === 'door' && follower.covered < 3) return false; // just out of a door
    if (trip?.end?.type === 'door' && follower.remaining < 3) return false; // about to go in
    if (trip?.end?.type === 'seat' && follower.remaining < 2) return false; // stepping in among the chairs
    const open = (x, z) => spacing.open(x, z, b.y);
    for (const k of [-0.7, 0.7]) if (!open(b.x + dx * k, b.z + dz * k)) return false; // level and clear a step either way: not on a stair or ramp
    const rx = -dz, rz = dx; // room to get round them on one side at least
    return open(b.x + rx * 0.9, b.z + rz * 0.9) || open(b.x - rx * 0.9, b.z - rz * 0.9);
  }
  function faceListener(dt, rate = 4) {
    let turn = Math.atan2(listening.x - body.x, listening.z - body.z) - follower.heading;
    turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
    follower.heading += turn * Math.min(1, dt * rate);
  }

  // ---------- each frame ----------
  // now: campus seconds; others: people nearby as { id, x, z, vx, vz, yields } (see spacing.js)
  // detail: 'full' near the player, 'light' far away (see the top of this file)
  function update(dt, now, others, detail = 'full') {
    // The clock moved by much more than this frame's worth (set by hand): plans made for the old time are dropped
    if (lastNow !== null && Math.abs(now - lastNow - dt * settings.rate) > 10 * MIN) rethink(now);
    lastNow = now;

    if (move) { stepMove(dt); return; }
    if (state === 'stumbling') {
      // Pushed back over open, level ground only (population.js checks every step); the push dies away
      const dx = stumble.vx * dt, dz = stumble.vz * dt, made = shift ? shift(api, dx, dz) : 0;
      body.moved = Math.hypot(dx, dz) * made; body.vy = 0; body.grounded = true;
      if (made === 0) { stumble.vx = 0; stumble.vz = 0; }
      stumble.vx *= Math.max(0, 1 - dt * 5); stumble.vz *= Math.max(0, 1 - dt * 5);
      stumble.time -= dt;
      if (stumble.time <= 0) { state = stumble.resume; stumble = null; if (state === 'walking') { follower.start(follower.ahead(), { pace }); follower.forgive(); } }
      return;
    }
    if (state === 'walking') {
      if (detail === 'light' && !listening) {
        waitingFor = null;
        if (follower.glide(dt) === 'arrived') return trip.returning ? strand(now) : arrive(now);
        return;
      }
      me.x = body.x; me.y = body.y; me.z = body.z; me.lateral = follower.lateral;
      ({ x: me.dirX, z: me.dirZ } = follower.direction);
      const advice = spacing.advise(me, others, dt);
      waitingFor = advice.waitingFor;
      if (listening) {
        // Asked a question: walk on to a safe place to stop (a few meters at most), then ease to a halt and turn to them
        if (!listening.stopping && !listening.walkOn) {
          if (safeToStop()) listening.stopping = true;
          else if (follower.covered - listening.startCovered > (settings.talk?.safeSearch ?? 6)) listening.walkOn = true; // a long stair: answer on the way
        }
        if (listening.stopping) {
          listening.ease = Math.max(0, listening.ease - dt / 0.5);
          if (listening.ease > 0.02) follower.update(dt, { ...advice, slow: Math.min(advice.slow, listening.ease) });
          else { follower.stand(dt); body.moved = 0; }
          if (listening.ease < 0.5) faceListener(dt);
          return;
        }
      }
      if (follower.update(dt, advice) === 'arrived') return trip.returning ? strand(now) : arrive(now);
      if (attempts && follower.covered - progressMark > 3) { attempts = 0; reason = null; }
      if (follower.stalled > settings.patience) block(waitingFor ? `waiting for ${waitingFor}, who is in the way` : `no progress at (${body.x.toFixed(1)}, ${body.z.toFixed(1)}): something solid is in the way`, now);
      return;
    }
    if (state === 'blocked' || state === 'resting') {
      if (detail === 'full') follower.stand(dt);
      if (listening) faceListener(dt);
      timer -= dt;
      if (timer <= 0) { if (state === 'resting') attempts = 0; recover(now); }
      return;
    }
    if (state === 'standing') {
      if (detail === 'full') follower.stand(dt);
      if (listening) faceListener(dt, 3);
      else if (facing !== null) { let turn = facing - follower.heading; turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2; follower.heading += turn * Math.min(1, dt * 2.5); }
    }
    if (state === 'seated' || state === 'inside' || state === 'standing' || state === 'idle') plan(now);
  }

  // Doing a block: ask for the next trip in good time, and leave when it is time
  let leaveEarly = false;
  function plan(now) {
    if (trip) { if (now >= departAt && !listening) depart(now); return; } // answering the player first
    if (pending || now < retryAt) return;
    let day = Math.floor(now / DAY), current = blockAt(schedule, now);
    // Arrived early for the next block (in the gap before it, or after leaving the last one early): that is the block now
    { const ahead = blockAfter(schedule, current), aheadDay = ahead.index === 0 ? day + 1 : day;
      if (doing && doing.block === ahead && doing.day === aheadDay) { current = ahead; day = aheadDay; } }
    if (leaveEarly) { // off to the next block now, whenever it starts
      leaveEarly = false;
      const next = blockAfter(schedule, current);
      if (!samePlace(next.where, current.where)) { ask(next, next.index === 0 ? day + 1 : day); early = true; return; }
    }
    // Somewhere that does not serve the block they should be at (late, the clock moved, plans changed): go now
    if (!serves(current, day)) {
      if (doing && samePlace(doing.block.where, current.where)) { doing = { block: current, day }; return; }
      // That block is already over (they were held up, or the clock moved): on to the next one instead
      if (timeOfDay(now) >= current.end) { const next = blockAfter(schedule, current); return ask(next, next.index === 0 ? day + 1 : day); }
      return ask(current, day);
    }
    if (doing.block !== current || doing.day !== day) { doing = { block: current, day }; if (current.activity !== 'inside' && here?.type !== 'building') activity = here?.type === 'seat' && !here.seat.activities.includes(current.activity) ? 'sit-phone' : current.activity; }
    const next = blockAfter(schedule, current);
    const nextDay = next.index === 0 ? day + 1 : day;
    if (samePlace(next.where, current.where)) return; // nothing to walk to (home tonight and home tomorrow morning)
    const startsIn = absolute(nextDay * DAY, next.start) - now;
    // A rough walk time (twice the straight line at the slowest pace) decides when to ask; the real one decides when to leave
    if (startsIn <= LEAD + estimate(next) + (traits.margin ?? 0)) ask(next, nextDay);
  }
  // A generous walk time to a block: the straight line stretched by 80% (campus paths wind), at 90% of their pace
  const estimate = (block) => {
    const crow = block.at ? Math.hypot(block.at.x - body.x, block.at.z - body.z) : 600;
    return ((crow * 1.8 + 40) / (pace * 0.9) + 4) * settings.rate;
  };

  // The clock was set by hand: drop what was planned for the old time; anyone doing something carries on
  // until they see it is the wrong time, then walks (no one is moved)
  function rethink(now) {
    if (pending) pending = null;
    if (trip && state !== 'walking' && state !== 'leaving' && state !== 'rising' && !move) { trips.release(trip, id); trip = null; departAt = Infinity; }
    retryAt = -Infinity;
    note('notices the time has changed', now);
  }

  // Development and checks: a trip handed over from outside (population.send), taken at once
  function errand(plan, now) {
    trip = { ...plan, day: Math.floor(now / DAY), due: now }; departAt = now; pending = null;
  }

  const api = {
    id, number, record, schedule, traits, pace, chooser, update, place, placeWalking, assign, bump, errand, listen, stopListening,
    get listening() { return !!listening; },
    get halted() { return !!listening && (state !== 'walking' || (listening.stopping && listening.ease <= 0.02)); }, // stood still for the player
    get gliding() { return follower.gliding; },
    get covered() { return follower.covered; },
    get remaining() { return follower.remaining; },
    get state() { return state; },
    get activity() { return activity; },
    get hidden() { return hidden; },
    get here() { return here; },
    get doing() { return doing; },
    get trip() { return trip; },
    get pending() { return pending; },
    get departAt() { return departAt; },
    get reason() { return reason; },
    get body() { return body; },
    get heading() { return follower.heading; },
    get seat() { return here?.type === 'seat' ? here.seat : trip?.end.type === 'seat' ? trip.end.seat : null; },
    get moving() { return state === 'walking' || state === 'stumbling' || !!move; },
    get log() { return log; },
    counts,
    // Everything needed to understand what this student is doing
    info: () => ({ id, state, activity, reason, doing: doing ? `${doing.block.kind} ${doing.block.activity}` : null, at: here?.type === 'building' ? here.id : here?.type === 'seat' ? here.seat.id : here?.type === 'spot' ? here.place : here?.type ?? null, to: trip ? `${trip.block.kind} at ${trip.end.building ?? trip.end.seat?.id ?? trip.end.place}` : null, departs: Number.isFinite(departAt) ? clockText(departAt) : null, left: state === 'walking' ? Math.round(follower.remaining) : 0, ...counts, x: +body.x.toFixed(2), y: +body.y.toFixed(2), z: +body.z.toFixed(2) }),
    // Lets go of every seat and waiting spot (used when the population is removed)
    leave() {
      if (trip) trips.release(trip, id);
      if (here?.type === 'seat') seats.release(here.seat.id, id);
      if (here?.type === 'spot') trips.release({ ok: true, end: { type: 'spot', node: here.node } }, id);
      seats.releaseOwner(id);
      follower.stop(); move = null; state = 'gone'; here = null; trip = null; listening = null;
    },
  };
  return api;
}

const clockText = (seconds) => { const t = timeOfDay(seconds), m = Math.floor(t / 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
