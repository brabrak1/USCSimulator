// One campus student's behavior: where they are, where they are going, and
// what they do when something goes wrong. It decides; it does not search for
// routes (destinations.js), steer (follower.js), or draw (population.js).
//
//   idle -> choosing -> walking -> waiting -> choosing -> ...
//                          |
//                       blocked -> walking (carry on, or turn back) ... -> resting
//
// A student never teleports and never walks through anything: every meter is
// walked with the game's mover. If a way is blocked they stop, wait a little,
// carry on, and on a second failure walk back the way they came and pick
// somewhere else. After a few failures they stand still for a long rest.

export function createAgent({ id, record, random, chooser, mover, follower, spacing, destinations, settings, requestRoute }) {
  const pace = random.between(settings.speed);
  const body = mover.state;
  const me = { id, x: 0, y: 0, z: 0, dirX: 0, dirZ: 1, lateral: 0, pace, lane: chooser.traits.lane };
  let facing = null; // the way to turn while waiting, or null
  let state = 'idle', timer = 0, reason = null, waitingFor = null;
  let at = null; // { id, node }: the destination and arrival point the student stands at
  let tail = []; // from where they stand to that arrival point (they may be at a waiting spot short of it)
  let trip = null, attempts = 0, progressMark = 0, failures = 0;
  const avoid = []; // destinations that recently could not be reached
  const counts = { trips: 0, longTrips: 0, blocked: 0, noRoute: 0, turnedBack: 0, rests: 0 };
  const remember = (destination) => { if (!destination) return; avoid.push(destination); while (avoid.length > 3) avoid.shift(); };

  // Put the student on a verified arrival point before they are first shown
  function place(spot, heading) {
    mover.teleport(spot.x, spot.z);
    follower.heading = heading;
    at = { id: spot.destination, node: spot.node };
    destinations.head(at.id);
    tail = [[body.x, body.z]];
    state = 'idle'; timer = random.between(settings.firstPause);
  }

  function choose() { state = 'choosing'; requestRoute(api); }

  // The answer to a route request (from population.js, a little later)
  function assign(plan) {
    if (state !== 'choosing') { if (plan.ok) { destinations.waiting.release(plan.node, id); destinations.depart(plan.destination.id); } return; }
    if (!plan.ok) {
      counts.noRoute++; failures++;
      reason = `no route (${plan.reason}): ${plan.detail}`;
      remember(plan.destination);
      if (plan.reason === 'no-candidates') avoid.length = 0; // everything has been tried: next time, start afresh
      state = 'idle'; timer = random.between(settings.noRouteCooldown) * Math.min(4, failures); // ask less and less often
      return;
    }
    failures = 0; reason = null; attempts = 0; progressMark = 0;
    trip = { destination: plan.destination, node: plan.node, spot: plan.spot, distance: plan.route.distance, long: plan.long, origin: at, originTail: tail, returning: false };
    // From where they stand to the arrival point they are at, along the route, then to their waiting spot
    follower.start([...tail, ...plan.route.points, [plan.spot.x, plan.spot.z]], { pace });
    facing = null;
    state = 'walking';
  }

  function arrive() {
    if (trip.returning) {
      // Back where the trip began: give up the spot held at the place never reached
      destinations.waiting.release(trip.node, id);
      destinations.depart(trip.destination.id);
      remember(trip.destination.id);
      at = trip.origin; tail = trip.originTail;
    } else {
      const { spot } = trip;
      destinations.waiting.release(trip.origin.node, id);
      destinations.depart(trip.origin.id);
      destinations.arrived(trip.destination.id);
      chooser.remember(trip.destination.id);
      at = { id: trip.destination.id, node: trip.node };
      tail = spot.number === 0 ? [[body.x, body.z]] : [[body.x, body.z], [spot.node.x, spot.node.z]];
      // Stand loosely facing the others who wait here (or back the way they came), each in their own way
      const toward = spot.number === 0 ? follower.heading + Math.PI : Math.atan2(spot.node.x - body.x, spot.node.z - body.z);
      facing = toward + chooser.traits.turn;
      counts.trips++;
      if (trip.long) counts.longTrips++;
    }
    trip = null; attempts = 0;
    state = 'waiting'; timer = random.between(settings.pause);
  }

  function block(why) {
    counts.blocked++; attempts++; reason = why;
    if (attempts > settings.retries) { state = 'resting'; timer = settings.rest; counts.rests++; }
    else { state = 'blocked'; timer = random.between(settings.cooldown); }
  }

  function recover() {
    if (attempts >= 2 && !trip.returning) {
      // Second failure on the way out: walk back along the ground already covered
      trip.returning = true; counts.turnedBack++;
      follower.start(follower.walkedBack(), { pace });
    } else follower.forgive();
    progressMark = follower.covered;
    state = 'walking';
  }

  // others: everyone nearby as { id, x, z, vx, vz, yields } (see spacing.js)
  function update(dt, others) {
    if (state === 'walking') {
      me.x = body.x; me.y = body.y; me.z = body.z; me.lateral = follower.lateral;
      ({ x: me.dirX, z: me.dirZ } = follower.direction);
      const advice = spacing.advise(me, others, dt);
      waitingFor = advice.waitingFor;
      if (follower.update(dt, advice) === 'arrived') return arrive();
      if (attempts && follower.covered - progressMark > 3) { attempts = 0; reason = null; } // properly under way again
      if (follower.stalled > settings.patience) {
        block(waitingFor ? `waiting for ${waitingFor}, who is in the way` : `no progress at (${body.x.toFixed(1)}, ${body.z.toFixed(1)}): something solid is in the way`);
      }
      return;
    }
    follower.stand(dt);
    if (facing !== null && state === 'waiting') { // turn to it gently
      let turn = facing - follower.heading;
      turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
      follower.heading += turn * Math.min(1, dt * 2.5);
    }
    timer -= dt;
    if (timer > 0 || state === 'choosing') return;
    if (state === 'idle' || state === 'waiting') choose();
    else if (state === 'blocked') recover();
    else if (state === 'resting') { attempts = 0; recover(); }
  }

  const api = {
    id, record, pace, chooser, update, place, assign,
    // Development: accept a trip handed over from outside, if standing somewhere (see population.send)
    take(plan) { if (state !== 'idle' && state !== 'waiting') return false; state = 'choosing'; assign(plan); return state === 'walking'; },
    get state() { return state; },
    get reason() { return reason; }, // the latest problem, in words; null when all is well
    get at() { return at; },
    get trip() { return trip; },
    get avoid() { return avoid; },
    get body() { return body; },
    get heading() { return follower.heading; },
    // Everything needed to understand what this student is doing
    info: () => ({ id, state, reason, at: at?.id, to: trip?.destination.id ?? null, returning: !!trip?.returning, left: trip ? Math.round(follower.remaining) : 0, attempts, ...counts, x: +body.x.toFixed(2), y: +body.y.toFixed(2), z: +body.z.toFixed(2) }),
    // Lets go of every waiting spot (used when the population is removed)
    leave() {
      if (trip) { destinations.waiting.release(trip.node, id); destinations.waiting.release(trip.origin.node, id); destinations.depart(trip.destination.id); destinations.depart(trip.origin.id); }
      else if (at) { destinations.waiting.release(at.node, id); destinations.depart(at.id); }
      follower.stop(); state = 'gone';
    },
  };
  return api;
}
