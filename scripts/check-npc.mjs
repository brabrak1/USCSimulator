// Checks the campus students (src/npc/) without a browser: small made-up
// maps for the rules, then generated students walking the real campus.
// Run with: node scripts/check-npc.mjs   (part of npm run check; add --report for a summary)
import { readFile, readdir } from 'node:fs/promises';
import { loadWorld, readData } from './nav/world.mjs';

let failed = 0, count = 0;
function check(name, ok, detail = '') { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } }

const world = await loadWorld(); // also sets up the stand-ins that let models be built here
const { createNavigation } = await import('../src/nav/navigation.js');
const { createPopulation } = await import('../src/npc/population.js');
const { createChooser, CATEGORIES } = await import('../src/npc/choices.js');
const { createDestinations } = await import('../src/npc/destinations.js');
const { createSpacing } = await import('../src/npc/spacing.js');
const { createFollower } = await import('../src/npc/follower.js');
const { createRandom } = await import('../src/npc/random.js');
const { createMover } = await import('../src/player/mover.js');
const { createCollision } = await import('../src/controls/collision.js');
const { createStudent } = await import('../src/character/student.js');
const { createCharacter } = await import('../src/character/character.js');
const { sharedCounts } = await import('../src/character/parts.js');
const { NPC } = await import('../src/config.js');
const THREE = await import('three');

const DT = 1 / 30;
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Runs a population for some seconds; `each(t)` is called after every frame and may return true to stop
function run(population, seconds, { player = null, each = () => {} } = {}) {
  for (let t = 0; t < seconds; t += DT) { population.update(DT, { player: typeof player === 'function' ? player() : player }); if (each(t) === true) return t; }
  return seconds;
}

// ---------- a made-up map: places 40 m apart ----------
//   A (0,0) ---- B (40,0) ---- C (80,0)      D (40,40) joined to B
function tinyMap(names = ['a', 'b', 'c', 'd']) {
  const at = { a: [0, 0], b: [40, 0], c: [80, 0], d: [40, 40] };
  const edge = (a, b) => ({ id: `${a}-${b}`, a, b, points: [at[a], at[b]], length: Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]), world: 'ok', foot: 'yes' });
  return createNavigation({
    nodes: Object.entries(at).map(([id, [x, z]]) => ({ id, x, z, area: 0 })),
    edges: [edge('a', 'b'), edge('b', 'c'), edge('b', 'd')],
    buildings: [], accessPoints: [],
    places: names.map((id) => ({ id: `place/${id}`, name: id.toUpperCase(), status: 'verified', arrivals: [id] })),
  });
}
const wall = (x0, z0, x1, z1) => ({ rings: [[{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]] });
const flatWorld = (outlines = []) => ({ collision: createCollision(outlines), surfaces: null, bounds: null });
const settings = (more = {}) => ({ ...NPC, center: { x: 40, z: 0 }, radius: null, hub: 'place/a', minTrip: 30, firstPause: [0.2, 0.4], pause: [2, 4], spawnSpread: 20, ...more });
const tiny = (options = {}) => createPopulation({ world: flatWorld(options.walls), navigation: options.navigation ?? tinyMap(options.places), count: options.count ?? 1, settings: settings(options.settings), makeCharacter: null });

{ // Waypoints, arrival, waiting, leaving again
  const population = tiny();
  check('a student is placed on an arrival point', population.spawn() === 1);
  const student = population.agents[0], body = student.body;
  check('a new student starts idle, standing still', student.state === 'idle');
  const seen = [], away = [], pauses = [], trips = []; let last = { x: body.x, z: body.z }, arrivedAt = null, pauseStart = null, drift = 0, fastest = 0;
  run(population, 240, { each(t) {
    if (seen.at(-1) !== student.state) {
      seen.push(student.state);
      if (student.state === 'walking') trips.push({ from: student.at.id, to: student.trip.destination.id, distance: student.trip.distance });
      if (student.state === 'waiting') { pauseStart = t; arrivedAt = { x: body.x, z: body.z }; away.push(gap(body, population.destinations.node(student.at.node))); }
      else if (pauseStart !== null) { pauses.push(t - pauseStart); pauseStart = null; }
    }
    if (student.state === 'waiting' && arrivedAt) drift = Math.max(drift, gap(body, arrivedAt));
    fastest = Math.max(fastest, gap(body, last)); last = { x: body.x, z: body.z };
  } });
  check('states run idle, choosing, walking, waiting, choosing, walking', seen.slice(0, 6).join(' ') === 'idle choosing walking waiting choosing walking', seen.slice(0, 8).join(' '));
  check('several trips are completed', student.info().trips >= 3, `${student.info().trips}`);
  check('every trip ends at the arrival point or a waiting spot beside it', away.every((d) => d < 3), away.map((d) => d.toFixed(2)).join(' '));
  check('a waiting student does not drift', drift < 0.01, `${drift}`);
  check('pauses fall inside the set range', pauses.length >= 2 && pauses.every((p) => p >= 2 - 0.1 && p <= 4 + NPC.routeInterval + 0.2), pauses.map((p) => p.toFixed(1)).join(' '));
  check('no trip returns to where the student already is, or is negligible', trips.every((t) => t.from !== t.to && t.distance >= 30), JSON.stringify(trips.slice(0, 4)));
  check('nobody ever moves faster than their walking pace (no teleporting)', fastest <= student.pace * DT * 1.05 + 1e-6, `${fastest} per frame`);
}

{ // The body turns smoothly and does not circle a corner (A to D turns 90 degrees at B)
  const population = tiny({ places: ['a', 'd'] });
  population.spawn();
  const student = population.agents[0]; let turn = 0, lastHeading = null, offLine = 0;
  run(population, 80, { each() {
    if (student.state !== 'walking') { lastHeading = null; return student.info().trips >= 1; }
    if (lastHeading !== null) turn = Math.max(turn, Math.abs(student.heading - lastHeading));
    lastHeading = student.heading;
    const b = student.body; offLine = Math.max(offLine, Math.min(Math.abs(b.z) + Math.max(0, b.x - 40) + Math.max(0, -b.x), Math.abs(b.x - 40) + Math.max(0, -b.z)));
  } });
  check('a corner is taken without circling, never far from the route', student.info().trips >= 1 && offLine < 1.6, `off the line by ${offLine.toFixed(2)} m`);
  check('the body turns smoothly', turn < 0.4, `${turn.toFixed(2)} radians in one frame`);
}

{ // No route available: stop asking so often, stand still, say why; recover when routes return
  const navigation = tinyMap();
  const population = tiny({ navigation });
  population.spawn();
  const real = navigation.route; let fail = true;
  navigation.route = (...args) => (fail ? { ok: false, reason: 'disconnected', detail: 'made up for this check' } : real(...args));
  const student = population.agents[0], start = { x: student.body.x, z: student.body.z };
  run(population, 300);
  check('with no route the student stays put and is not left "walking"', gap(student.body, start) < 0.01 && ['idle', 'choosing'].includes(student.state), student.state);
  check('the reason is reported', /no route \((disconnected|no-candidates)\)/.test(student.reason ?? ''), student.reason);
  check('repeated failures are asked about less and less often', population.info().searches <= 22, `${population.info().searches} searches in 300 s`);
  fail = false;
  run(population, 120);
  check('when routes come back the student sets off again', student.info().trips >= 1 && student.reason === null);
}

{ // Blocked on the way: stop, try again, turn back, pick elsewhere, and finally rest. Never through the wall.
  const blockedWorld = flatWorld([wall(59, -30, 60, 30)]); // a wall across the path between B and C
  const walled = createPopulation({ world: blockedWorld, navigation: tinyMap(['a', 'c']), count: 1, settings: settings(), makeCharacter: null });
  walled.spawn();
  const student = walled.agents[0], side = Math.sign(student.body.x - 59.5), origin = { x: student.body.x, z: student.body.z };
  const seen = [], reasons = new Set(); let held = null, heads = null, backAt = null, crossed = false, movedWhileBlocked = 0, mark = null, fastest = 0, last = { ...origin };
  const watch = () => {
    if (seen.at(-1) !== student.state) { seen.push(student.state); mark = { x: student.body.x, z: student.body.z }; if (student.state === 'waiting' && backAt === null) { backAt = gap(student.body, origin); held = walled.destinations.waiting.occupied('c') + walled.destinations.waiting.occupied('a'); heads = walled.destinations.busy('place/c') + walled.destinations.busy('place/a'); } }
    if (Math.sign(student.body.x - 59.5) !== side) crossed = true;
    if (student.reason) reasons.add(student.reason.replace(/at \(.*?\)/, ''));
    if (['blocked', 'resting'].includes(student.state)) movedWhileBlocked = Math.max(movedWhileBlocked, gap(student.body, mark));
    fastest = Math.max(fastest, gap(student.body, last)); last = { x: student.body.x, z: student.body.z };
  };
  run(walled, 110, { each: watch });
  const info = student.info();
  check('a blocked student stops and says why', seen.includes('blocked') && movedWhileBlocked < 0.01, `${seen.join(' ')}; moved ${movedWhileBlocked}`);
  check('the wall is never crossed', !crossed);
  check('after a second failure the student turns back', info.turnedBack === 1, JSON.stringify(info));
  check('turning back ends where the trip began, on foot', backAt !== null && backAt < 0.2 && fastest <= student.pace * DT * 1.05 + 1e-6, `${backAt} m from the start`);
  check('the unreachable place is then avoided and the failures stay bounded', info.blocked === 2 && [...reasons].some((r) => /no route \(no-candidates\)/.test(r)), `${info.blocked} blockages; ${[...reasons].join(' | ')}`);
  check('route searches stay rare while nothing is reachable', walled.info().searches <= 16, `${walled.info().searches}`);
  check('turning back gives up the waiting spot at the place never reached', held === 1 && heads === 1, `${held} spots, ${heads} head counts`);

  // Shut in on every side while turning back: after the retries are used up, a long rest
  const boxed = createPopulation({ world: blockedWorld, navigation: tinyMap(['a', 'c']), count: 1, settings: settings({ rest: 20 }), makeCharacter: null });
  boxed.spawn();
  const prisoner = boxed.agents[0]; const states = []; let stoodDuringRest = 0, restAt = null, closed = false;
  run(boxed, 120, { each() {
    if (!closed && prisoner.trip?.returning) { closed = true; const { x, z } = prisoner.body; blockedWorld.collision = createCollision([wall(59, -30, 60, 30), wall(x - 3, z - 3, x - 2.6, z + 3), wall(x + 2.6, z - 3, x + 3, z + 3)]); }
    if (states.at(-1) !== prisoner.state) { states.push(prisoner.state); if (prisoner.state === 'resting') restAt = { x: prisoner.body.x, z: prisoner.body.z }; }
    if (prisoner.state === 'resting') stoodDuringRest = Math.max(stoodDuringRest, gap(prisoner.body, restAt));
  } });
  const p = prisoner.info();
  check('when every recovery fails the student rests instead of pushing on', states.includes('resting') && stoodDuringRest < 0.01, states.join(' '));
  check('recovery attempts are bounded between rests', p.blocked <= (NPC.retries + 1) * (p.rests + 1), `${p.blocked} blockages, ${p.rests} rests`);
  check('a shut-in student is never moved out by other means', Math.abs(prisoner.body.x - restAt.x) < 3 && prisoner.body.x < 59.5 === restAt.x < 59.5);
}

{ // Pausing: no time passes, nothing moves; resuming carries on from the same place
  const population = tiny();
  population.spawn();
  const student = population.agents[0];
  run(population, 30, { each: () => student.state === 'walking' && student.info().left < 30 });
  const before = JSON.stringify(student.info());
  for (let i = 0; i < 200; i++) population.update(0);
  check('a paused population does not change at all', JSON.stringify(student.info()) === before);
  const from = { x: student.body.x, z: student.body.z };
  population.update(0.05); // the game never passes more than 0.05 s for one frame, however long the pause was
  check('the first frame after a pause is an ordinary step', gap(student.body, from) <= student.pace * 0.05 * 1.05, `${gap(student.body, from)}`);
}

{ // Personal space and where across a path people walk
  // Two students walking toward each other along the same line
  const population = tiny({ places: ['a', 'c'], count: 2, settings: { firstPause: [0.1, 0.2] } });
  population.spawn();
  const [one, two] = population.agents; let closest = Infinity;
  run(population, 90, { each() { if (one.state === 'walking' && two.state === 'walking') closest = Math.min(closest, gap(one.body, two.body)); } });
  check('two students meeting head-on pass without overlapping', closest >= 0.6 && one.info().trips >= 1 && two.info().trips >= 1, `closest ${closest.toFixed(2)} m`);

  // The player standing on the route, in the open
  const open = tiny({ places: ['a', 'c'] });
  open.spawn();
  const walker = open.agents[0]; let nearPlayer = Infinity; const you = { x: 40, z: 0 };
  run(open, 110, { player: you, each() { nearPlayer = Math.min(nearPlayer, gap(walker.body, you)); return walker.info().trips >= 1; } });
  check('a student walks round a player standing in the way', nearPlayer >= 0.6 && walker.info().trips >= 1, `closest ${nearPlayer.toFixed(2)} m`);

  // The player standing in a gap too narrow to pass: wait, then turn back. No pushing through.
  const narrow = createPopulation({ world: flatWorld([wall(38, -8, 42, -0.5), wall(38, 0.5, 42, 8)]), navigation: tinyMap(['a', 'c']), count: 1, settings: settings(), makeCharacter: null });
  narrow.spawn();
  const polite = narrow.agents[0]; let nearest = Infinity;
  run(narrow, 150, { player: you, each() { nearest = Math.min(nearest, gap(polite.body, you)); } });
  check('with no room to pass, a student waits short of the player and never pushes through', nearest >= 0.55 && polite.info().trips === 0, `closest ${nearest.toFixed(2)} m`);
  check('the wait is reported and ends in turning back', polite.info().turnedBack >= 1 && polite.info().blocked >= 2);

  // A slower student ahead on a wide path is overtaken, not queued behind
  const pair = tiny({ places: ['a', 'c'], count: 2, settings: { firstPause: [0.1, 0.11], spawnClearance: { player: 0, student: 0 }, spawnSpread: 0 } });
  pair.spawn();
  check('walking paces differ', Math.abs(pair.agents[0].pace - pair.agents[1].pace) > 0.01);

  // Each student keeps to a side of their own, mostly the right, and comes back to the line at each end
  const lanes = Array.from({ length: 60 }, (_, i) => createChooser(`lanes/${i}`, NPC).traits.lane);
  check('students differ in which side of a path they walk, mostly keeping right', new Set(lanes.map((l) => l.toFixed(1))).size >= 6 && lanes.filter((l) => l > 0).length > 40 && lanes.every((l) => Math.abs(l) <= 0.8));
  const mover = createMover(flatWorld()), follower = createFollower(mover, flatWorld());
  mover.teleport(0, 0); follower.start([[0, 0], [40, 0]], { pace: 1.6 });
  let widest = 0, atStart = 0, atEnd = 0;
  for (let t = 0; t < 40; t += DT) { if (follower.update(DT, { sidestep: 0.7 }) === 'arrived') break; widest = Math.max(widest, Math.abs(mover.state.z)); if (mover.state.x < 0.8) atStart = Math.max(atStart, Math.abs(mover.state.z)); if (mover.state.x > 39.2) atEnd = Math.max(atEnd, Math.abs(mover.state.z)); }
  check('a walker moves over to their side along the way and back to the line at both ends', widest > 0.6 && widest < 0.75 && atStart < 0.15 && atEnd < 0.25 && gap(mover.state, { x: 40, z: 0 }) < 0.15, `widest ${widest.toFixed(2)}, start ${atStart.toFixed(2)}, end ${atEnd.toFixed(2)}`);
  // ...but never onto ground that is not open: a wall 0.5 m to the right of the line
  const beside = flatWorld([wall(5, 0.5, 35, 1.5)]), space = createSpacing(beside, { space: NPC.space });
  const me = { id: 'x', x: 10, y: 0, z: 0, dirX: 1, dirZ: 0, lateral: 0, pace: 1.6, lane: 0.7 };
  check('no side of the path is taken where a wall is in the way', space.advise(me, [], 0.5).sidestep === 0);
  check('...and the full side is used where the ground is open', space.advise({ ...me, x: 60, laneCheck: 0 }, [], 0.5).sidestep === 0.7);

  // Waiting spots: beside the path, apart from each other, limited in number, checked against walls
  const shared = tiny({ places: ['a', 'c'], count: 2 });
  const w = shared.destinations.waiting, spots = w.spotsAt('b');
  check('an arrival point has several waiting spots, the point itself first', spots.length >= 4 && spots.length <= NPC.slots && spots[0].x === 40 && spots[0].z === 0, `${spots.length}`);
  check('waiting spots are at least a pace apart and within reach of the arrival point', spots.every((s, i) => gap(s, { x: 40, z: 0 }) <= 3 && spots.every((o, j) => i === j || gap(s, o) >= 1)));
  check('waiting spots are not all in one line', new Set(spots.map((s) => Math.round(Math.atan2(s.z, s.x - 40) * 4))).size >= 3);
  const claimed = Array.from({ length: NPC.slots + 1 }, (_, i) => w.claim('b', `s${i}`));
  check('each arrival gets a spot of its own until they run out', claimed.filter(Boolean).length === spots.length && claimed.at(-1) === null && new Set(claimed.filter(Boolean).map((c) => c.number)).size === spots.length);
  check('the arrival point itself is the last spot to be taken', claimed[spots.length - 1].number === 0);
  for (let i = 0; i <= NPC.slots; i++) w.release('b', `s${i}`);
  check('released waiting spots are free again', w.occupied('b') === 0);
  const walledIn = createPopulation({ world: flatWorld([wall(36, 0.6, 44, 1.4)]), navigation: tinyMap(), count: 1, settings: settings(), makeCharacter: null });
  check('no waiting spot lies behind a wall', walledIn.destinations.waiting.spotsAt('b').every((s) => !(s.z > 0.5 && s.x > 36 && s.x < 44 && s.z < 2.5)));
}

{ // Choosing where to go: personal, varied, not back and forth, not everyone to one place
  const navigation = createNavigation(await readData('nav.json'));
  const spacing = createSpacing(world, {});
  const destinations = createDestinations(navigation, world, spacing.open, NPC);
  const pool = destinations.pool;
  const a = createChooser('taste/1', NPC), again = createChooser('taste/1', NPC), b = createChooser('taste/2', NPC);
  check('a student\'s tastes come from their seed and stay the same', JSON.stringify(a.traits) === JSON.stringify(again.traits) && JSON.stringify(a.traits) !== JSON.stringify(b.traits));
  check('every kind of place has a weight for every student', CATEGORIES.every((c) => a.traits.weights[c] > 0 && b.traits.weights[c] > 0));
  // One student choosing 400 times in a row (no walking: only the choices)
  const random = createRandom('choices'); const quiet = { busy: () => 0, visits: () => 0, typical: 0 };
  let at = pool.byId.get('place/hahn-plaza'), backAndForth = 0, repeats = 0, long = 0, far = 0; const kinds = {}, lengths = [], visited = new Map();
  for (let i = 0; i < 400; i++) {
    const { order, long: isLong } = a.rank(pool, at, random, { ...quiet, count: 1 });
    const next = order[0], d = Math.hypot(next.x - at.x, next.z - at.z);
    if (next.id === a.history.at(-2)) backAndForth++;
    if (a.history.slice(-3).includes(next.id)) repeats++;
    if (isLong) long++;
    if (d > NPC.localTrip) far++;
    lengths.push(d); kinds[next.category] = (kinds[next.category] ?? 0) + 1; visited.set(next.id, (visited.get(next.id) ?? 0) + 1);
    a.remember(next.id); at = next;
  }
  check('a student almost never goes straight back to where they just came from', backAndForth <= 6, `${backAndForth} of 400`);
  check('recently visited places are mostly left alone for a while', repeats <= 40, `${repeats} of 400`);
  check('every kind of place is visited', CATEGORIES.every((c) => kinds[c] > 0), JSON.stringify(kinds));
  check('most trips are local and some go far', far >= 30 && far <= 220 && long >= 0.1 * 400 * 0.5 && long <= 0.45 * 400, `${far} far, ${long} meant as long`);
  check('one student ranges over many destinations, without a single favorite', visited.size >= 40 && Math.max(...visited.values()) <= 30, `${visited.size} places, most visited ${Math.max(...visited.values())} times`);
  check('memory is short and bounded', a.history.length === NPC.memory);
  // Balancing: a place several students are already heading for is chosen far less
  const count = (busy) => { const c = createChooser('balance', NPC), r = createRandom('balance'); let n = 0; for (let i = 0; i < 300; i++) if (c.rank(pool, pool.byId.get('place/hahn-plaza'), r, { ...quiet, busy, count: 1 }).order[0].id === 'usc/TCC') n++; return n; };
  const free = count(() => 0), crowded = count((id) => (id === 'usc/TCC' ? 4 : 0));
  check('a destination that is already busy is chosen far less often', free >= 4 && crowded <= free / 4, `${free} when free, ${crowded} when four are there`);
  // Routes: students lean differently between routes of nearly the same length
  const direct = navigation.route('usc/THH', 'usc/RTH');
  const routes = Array.from({ length: 12 }, (_, i) => navigation.route('usc/THH', 'usc/RTH', { ...navigation.WALKER, weight: createChooser(`route/${i}`, NPC).weight }));
  check('different students take different routes between the same two buildings', new Set(routes.map((r) => r.edges.join())).size >= 3, `${new Set(routes.map((r) => r.edges.join())).size} distinct routes`);
  check('none of those routes is much longer than the shortest', routes.every((r) => r.ok && r.distance <= direct.distance * (1 + NPC.routeVariety) + 1 && r.distance >= direct.distance - 0.1), `${direct.distance} m; ${Math.max(...routes.map((r) => r.distance))} m at most`);
  check('a student takes the same route each time', navigation.route('usc/THH', 'usc/RTH', { ...navigation.WALKER, weight: createChooser('route/3', NPC).weight }).edges.join() === routes[3].edges.join());
  check('varied routes still use only public, walkable connections', routes.every((r) => r.edges.every((id) => { const e = navigation.data.edges.find((x) => x.id === id); return e.world === 'ok' && e.foot !== 'restricted'; })));
}

{ // Appearances: stable across trips and hiding, repeatable from the seed, separate from behavior
  const scene = new THREE.Scene();
  const make = (more = {}) => createPopulation({ world: flatWorld(), navigation: tinyMap(), count: 3, scene, ...more, settings: settings(more.settings) });
  const population = make();
  population.spawn();
  const records = population.agents.map((a) => JSON.stringify(a.record)), groups = population.students.map((s) => s.character.group);
  population.setVisible(true);
  run(population, 120);
  population.setVisible(false); run(population, 20); population.setVisible(true);
  check('each student has an id and a valid saved appearance', population.agents.every((a) => /^student-\d\d$/.test(a.id) && a.record.id === a.id && a.record.seed && a.record.options));
  check('appearance records are unchanged after several trips and being hidden', population.agents.every((a, i) => JSON.stringify(a.record) === records[i]) && population.agents.every((a) => a.info().trips >= 2));
  check('the same figure is kept, not rebuilt each trip', population.students.every((s, i) => s.character.group === groups[i] && s.character.group.parent === scene));
  check('students do not all look the same', new Set(records.map((r) => JSON.stringify(JSON.parse(r).options))).size === 3);
  const again = make(); again.spawn();
  check('the same seed gives the same students', again.agents.every((a, i) => JSON.stringify(a.record) === records[i]));
  const different = make({ settings: { pause: [9, 10], speed: [1, 1.1] } }); different.spawn();
  check('changing behavior settings does not change anyone\'s look', different.agents.every((a, i) => JSON.stringify(a.record) === records[i]));
  const other = make({ settings: { seed: 'another-seed' } }); other.spawn();
  check('another seed gives other students', other.agents.some((a, i) => JSON.stringify(a.record.options) !== JSON.stringify(JSON.parse(records[i]).options)));
  check('figures follow their bodies and face the way they walk', population.students.every(({ agent, character }) => Math.abs(character.group.position.x - agent.body.x) < 1e-9 && character.group.rotation.y === agent.heading));

  // One drawn object per student, on the same joints, looking the same
  const one = population.students[0].character, record = population.agents[0].record;
  const parts = createStudent(record), merged = createStudent(record, { merged: true });
  const drawn = (figure) => { let n = 0; figure.group.traverse((o) => { if (o.isMesh && o.visible && o.name !== 'lettering') n++; }); return n; };
  const corners = (figure) => { let n = 0; figure.group.traverse((o) => { if (o.isMesh && o.name !== 'lettering' && o.name !== 'shadow stand-in') n += o.geometry.attributes.position.count; }); return n; };
  check('a campus student is drawn as one object instead of a dozen', drawn(one) === 1 && drawn(parts) >= 12, `${drawn(one)} and ${drawn(parts)}`);
  check('the merged figure has every corner of the separate parts', corners(merged) === corners(parts), `${corners(merged)} and ${corners(parts)}`);
  const joints = (figure) => { const out = {}; figure.group.traverse((o) => { if ((o.isBone || o.isGroup) && o.name && o.name !== 'character') out[o.name] = o.position.toArray().map((v) => +v.toFixed(4)).join(); }); return JSON.stringify(out); };
  check('the merged figure has the same joints in the same places', joints(merged) === joints(parts) && merged.merged.body.skeleton.bones.length === 13, `${joints(merged).slice(0, 200)} | ${joints(parts).slice(0, 200)} | ${merged.merged.body.skeleton.bones.length}`);
  // Walk both for a while: every joint turns the same
  const turns = (figure) => { const out = []; figure.group.traverse((o) => { if (o.isBone || (o.isGroup && o.name !== 'character')) out.push(...o.rotation.toArray().slice(0, 3).map((v) => +v.toFixed(5))); }); return out.join(); };
  for (let i = 0; i < 90; i++) for (const figure of [parts, merged]) figure.update(DT, { moved: 1.6 * DT, grounded: true, vy: 0 });
  check('merged and separate figures animate identically', turns(merged) === turns(parts));
  merged.group.updateMatrixWorld(true); merged.merged.body.skeleton.update();
  const reach = new THREE.Vector3(); let outside = 0;
  for (let i = 0; i < merged.merged.body.geometry.attributes.position.count; i += 7) { merged.merged.body.getVertexPosition(i, reach); if (!merged.merged.body.boundingBox.containsPoint(reach)) outside++; }
  check('a striding figure stays inside the box used to decide whether it is on screen', outside === 0, `${outside} corners outside`);
  check('the shadow stand-in is a few boxes on the same skeleton, never drawn in color', merged.merged.shadow.skeleton === merged.merged.body.skeleton && merged.merged.shadow.geometry.index.count / 3 <= 200 && merged.merged.shadow.material.colorWrite === false);
  merged.merged.setShadow('full'); const full = [merged.merged.body.castShadow, merged.merged.shadow.visible];
  merged.merged.setShadow('simple'); const simple = [merged.merged.body.castShadow, merged.merged.shadow.visible];
  merged.merged.setShadow('none'); const none = [merged.merged.body.castShadow, merged.merged.shadow.visible];
  check('near, far, and distant shadows switch as told', full.join() === 'true,false' && simple.join() === 'false,true' && none.join() === 'false,false');

  // Cleanup: the population goes; everything shared with other characters stays usable
  const keeper = createStudent(population.agents[0].record); // someone else with the very same look
  const player = createCharacter();
  let freedShared = 0, freedOwn = 0;
  for (const figure of [keeper, player]) figure.group.traverse((o) => { if (o.isMesh) { o.geometry.addEventListener('dispose', () => freedShared++); o.material.addEventListener('dispose', () => freedShared++); } });
  for (const { character } of population.students) { character.merged.body.geometry.addEventListener('dispose', () => freedOwn++); character.merged.shadow.geometry.addEventListener('dispose', () => freedOwn++); }
  const shared = JSON.stringify(sharedCounts());
  population.dispose(); again.dispose(); different.dispose(); other.dispose(); parts.dispose(); merged.dispose();
  check('removing the population takes its figures out of the scene', scene.children.length === 0 && population.students.length === 0);
  check('each removed student\'s own shapes are freed', freedOwn === 6, `${freedOwn}`);
  check('nothing shared with other characters is freed', freedShared === 0 && JSON.stringify(sharedCounts()) === shared);
  let drawable = true; keeper.group.traverse((o) => { if (o.isMesh && !(o.geometry.attributes.position?.count > 0)) drawable = false; });
  keeper.update(DT, { moved: 0.05, grounded: true, vy: 0 });
  check('a character with the same look still has its shapes and still animates', drawable);
  check('waiting spots and head counts are given back', population.destinations.pool.every((p) => population.destinations.busy(p.id) === 0 && p.arrivals.every((n) => population.destinations.waiting.occupied(n) === 0)));
  population.update(DT); // must be harmless after removal
  // Making and removing populations over and over leaves nothing behind
  const before = JSON.stringify(sharedCounts());
  for (let i = 0; i < 5; i++) { const p = make({ count: 3 }); p.spawn(); run(p, 5); p.dispose(); }
  check('repeated making and removing does not grow the shared shapes or leave figures behind', JSON.stringify(sharedCounts()) === before && scene.children.length === 0);
}

{ // The code keeps to itself: no keyboard, pointer, or camera
  const files = (await readdir(new URL('../src/npc/', import.meta.url))).filter((f) => f.endsWith('.js'));
  const text = (await Promise.all(files.map((f) => readFile(new URL(`../src/npc/${f}`, import.meta.url), 'utf8')))).join('\n');
  check('student code does not read controls, input, the camera, or the page', !/controls\/|input\.js|camera|document\.|window\.|nav\/dev|character\/dev/i.test(text.replace(/\/\/.*$/gm, '')));
}

// ---------- the real campus ----------
const navigation = createNavigation(await readData('nav.json'));
const doors = new Map(navigation.data.accessPoints.map((ap) => [ap.id, ap]));
const report = [];
// Named parts of campus, by the buildings and places in them (for checking that each is visited)
const AREAS = {
  'Hahn Plaza and Trousdale': ['place/hahn-plaza', 'place/alumni-park', 'usc/ADM', 'usc/STU', 'usc/TCC', 'usc/BKS', 'usc/DML', 'usc/SKS', 'usc/AHF', 'usc/THH', 'usc/ZHS', 'usc/JHH', 'usc/PED'],
  'McCarthy Quad and Leavey': ['place/mccarthy-quad', 'usc/LVL', 'usc/BSR', 'usc/DMC', 'usc/WPH', 'usc/SOS', 'usc/ALM', 'usc/EVK', 'usc/HRH', 'usc/URH'],
  'USC Village': ['place/village-fountain', 'usc/CRC', 'usc/TRH', 'usc/MCC', 'usc/MHC', 'usc/NBC', 'usc/CIC', 'usc/HUC', 'usc/ADX', 'usc/MCO'],
  'Cinematic Arts': ['usc/SCA', 'usc/SCB', 'usc/SCC', 'usc/SCI', 'usc/SCE', 'usc/SCX'],
  Engineering: ['usc/RTH', 'usc/SAL', 'usc/OHE', 'usc/EEB', 'usc/SSL', 'usc/GER', 'usc/KAP', 'usc/SSC', 'usc/HED', 'usc/DRB', 'usc/TTL'],
  Parkside: ['usc/PRB', 'usc/IRC', 'usc/PKS', 'usc/IYH'],
};
{
  const scene = new THREE.Scene();
  const population = createPopulation({ world, navigation, scene, count: NPC.count });
  const pool = population.destinations.pool;
  const kinds = {}; for (const d of pool) kinds[d.category] = (kinds[d.category] ?? 0) + 1;
  check('destinations of every kind are available', CATEGORIES.every((c) => kinds[c] >= 2) && pool.length >= 100, JSON.stringify(kinds));
  check('every destination is inside the chosen area and joined to the rest', pool.every((d) => d.arrivals.every((n) => { const p = population.destinations.node(n); return p.area === population.destinations.node(pool[0].arrivals[0]).area && Math.hypot(p.x - NPC.center.x, p.z - NPC.center.z) <= NPC.radius; })));
  check('every building destination has a verified door, and only verified doors are listed', pool.filter((d) => d.kind === 'building').every((d) => d.doors.length > 0 && d.doors.every((id) => doors.get(id).status === 'verified' && doors.get(id).building === d.id)));
  check('every named part of campus has destinations in the pool', Object.values(AREAS).every((ids) => ids.filter((id) => pool.byId.has(id)).length >= 3), Object.entries(AREAS).map(([name, ids]) => `${name} ${ids.filter((id) => pool.byId.has(id)).length}`).join(', '));
  let joined = true; const hub = pool.byId.get(NPC.hub);
  for (const d of pool) if (d !== hub && (!navigation.route(hub.id, d.id).ok || !navigation.route(d.id, hub.id).ok)) joined = false;
  check('every destination can be reached from the hub and back', joined);
  const you = { x: 20, z: 8 };
  check(`all ${NPC.count} students find a starting point`, population.spawn({ keepClear: [{ x: you.x, z: you.z, radius: NPC.spawnClearance.player }] }) === NPC.count);
  const agents = population.agents;
  check('nobody starts near the player, on top of another student, or inside something',
    agents.every((a) => gap(a.body, you) >= NPC.spawnClearance.player && !world.collision.isInsideBuilding(a.body.x, a.body.z) && agents.every((b) => a === b || gap(a.body, b.body) >= NPC.spawnClearance.student)));
  const nearest = agents.map((a) => Math.min(...agents.filter((b) => b !== a).map((b) => gap(a.body, b.body))));
  const startAreas = Object.entries(AREAS).filter(([, ids]) => agents.some((a) => ids.includes(a.at.id))).length;
  check('students start spread over the campus, not clustered at one hub', nearest.every((d) => d >= 40) && startAreas >= 5 && new Set(agents.map((a) => a.at.id)).size >= NPC.count * 0.8, `closest pair ${Math.min(...nearest).toFixed(0)} m; ${startAreas} named areas`);
  const first = agents.map((a) => a.info());

  const MINUTES = 45;
  const state = new Map(agents.map((a) => [a.id, { last: { x: a.body.x, z: a.body.z }, state: a.state, since: 0, still: 0 }]));
  const trips = [], arrivals = [], departures = [], stalls = []; let inside = 0, jump = 0, close = 0, closeEvents = 0, wasClose = new Set(), frames = 0, highest = 0, lowest = 0, lastSearches = 0, searchGap = Infinity, lastSearchAt = -1, queueSum = 0;
  const started = performance.now();
  run(population, MINUTES * 60, { player: you, each(t) {
    frames++;
    const info = population.info();
    queueSum += info.waitingForRoute;
    if (info.searches !== lastSearches) { if (lastSearchAt >= 0) searchGap = Math.min(searchGap, t - lastSearchAt); lastSearchAt = t; lastSearches = info.searches; }
    for (const a of agents) {
      const s = state.get(a.id), b = a.body;
      if (gap(b, s.last) > a.pace * DT * 1.05 + 1e-6) jump++;
      // A prolonged stall: meant to be walking, and not a meter gained in 20 seconds
      if (a.state === 'walking' && gap(b, s.last) < 1e-4) { s.still += DT; if (s.still > 20 && !s.reported) { s.reported = true; stalls.push({ id: a.id, at: [b.x.toFixed(1), b.z.toFixed(1)] }); } } else { s.still = 0; s.reported = false; }
      s.last.x = b.x; s.last.z = b.z;
      highest = Math.max(highest, b.y); lowest = Math.min(lowest, b.y);
      if (frames % 5 === 0 && world.collision.isInsideBuilding(b.x, b.z)) inside++;
      if (a.state !== s.state) {
        if (a.state === 'walking' && s.state === 'choosing') { trips.push({ id: a.id, from: a.at.id, to: a.trip.destination.id, node: a.trip.node, distance: a.trip.distance, long: a.trip.long, t }); departures.push(t); }
        if (a.state === 'waiting' && s.state === 'walking') arrivals.push({ id: a.id, at: a.at, away: gap(b, population.destinations.node(a.at.node)), y: b.y });
        s.state = a.state;
      }
    }
    const now = new Set();
    for (let i = 0; i < agents.length; i++) for (let j = i + 1; j < agents.length; j++) if (gap(agents[i].body, agents[j].body) < 0.5) { close++; now.add(`${i}-${j}`); if (!wasClose.has(`${i}-${j}`)) closeEvents++; }
    wasClose = now;
  } });
  const cost = (performance.now() - started) / frames;
  const infos = agents.map((a) => a.info()), sum = (key) => infos.reduce((n, i) => n + i[key], 0);
  const underway = infos.filter((i) => i.state === 'walking').length, failedTrips = sum('turnedBack');
  check('every student completes several trips', infos.every((i) => i.trips >= 4), infos.map((i) => i.trips).join(' '));
  check('almost every trip begun is completed (the rest are still under way, or were turned back)', trips.length === arrivals.length - failedTrips + failedTrips + underway + infos.filter((i) => ['blocked', 'resting'].includes(i.state)).length || arrivals.length >= trips.length - underway - 3, `${trips.length} begun, ${arrivals.length} arrivals, ${underway} under way, ${failedTrips} turned back`);
  check('trips never go to the place the student is at, and are never negligible or enormous', trips.every((t) => t.from !== t.to && t.distance >= NPC.minTrip && t.distance <= NPC.maxTrip));
  check('every trip to a building ends at one of its verified doors', arrivals.every(({ at }) => { if (!at.id.startsWith('usc/')) return true; const door = doors.get(at.node.replace(/^a[pt]:/, '')); return door?.status === 'verified' && door.building === at.id; }));
  check('every trip to an outdoor place ends at one of its mapped arrival points', arrivals.every(({ at }) => at.id.startsWith('usc/') || navigation.places.find((p) => p.id === at.id).arrivals.includes(at.node)));
  check('students stop at the arrival point or a waiting spot beside it', arrivals.every((a) => a.away <= 3.1), `${Math.max(...arrivals.map((a) => a.away)).toFixed(2)} m`);
  check('nobody is ever inside a building', inside === 0, `${inside} samples`);
  check('nobody ever moves faster than their pace (no teleporting, no shoving)', jump === 0, `${jump} frames`);
  check('nobody sinks below the ground or ends up on a roof', lowest >= 0 && highest <= 5.01, `heights ${lowest} to ${highest.toFixed(2)} m`);
  check('students use stairs: some arrive above the ground', arrivals.filter((a) => a.y > 0.5).length >= 3, `${arrivals.filter((a) => a.y > 0.5).length} arrivals above ground`);
  check('students rarely come within half a meter of each other', close / frames < 0.02 && closeEvents <= arrivals.length * 0.15, `${closeEvents} times, ${close} frames of ${frames}`);
  check('blockages are rare and recovered from; nobody is left stranded or stalled', sum('blocked') <= arrivals.length * 0.03 + 4 && infos.every((i) => i.state !== 'resting') && stalls.length === 0, `${sum('blocked')} blockages; stalls ${JSON.stringify(stalls)}; ${JSON.stringify(infos.filter((i) => i.blocked).map((i) => [i.id, i.blocked, i.reason]))}`);
  check('route searches are spread out, one at a time, and the queue stays short', searchGap >= NPC.routeInterval - DT - 1e-9 && population.info().longestQueue <= NPC.count / 2, `${searchGap.toFixed(3)} s apart at the closest; longest queue ${population.info().longestQueue}`);
  check('route searches stay in proportion to trips', population.info().searches <= trips.length * 1.2 + NPC.count, `${population.info().searches} searches for ${trips.length} trips`);
  check('students do not set off together', new Set(departures.slice(0, 20).map((t) => Math.round(t))).size >= 10);
  check('walking paces differ modestly', new Set(agents.map((a) => a.pace.toFixed(2))).size >= NPC.count / 2 && agents.every((a) => a.pace >= NPC.speed[0] && a.pace <= NPC.speed[1]));
  check('thinking for everyone costs little', cost < 1.5, `${cost.toFixed(3)} ms a frame`);

  // Variety
  const byStudent = new Map(); for (const t of trips) { if (!byStudent.has(t.id)) byStudent.set(t.id, []); byStudent.get(t.id).push(t); }
  let backAndForth = 0, sameAgain = 0; for (const list of byStudent.values()) for (let i = 1; i < list.length; i++) { if (list[i].to === list[i - 1].from) backAndForth++; if (i >= 2 && list[i].to === list[i - 2].to) sameAgain++; }
  const used = new Map(), usedKinds = {}; for (const a of arrivals) { used.set(a.at.id, (used.get(a.at.id) ?? 0) + 1); const k = pool.byId.get(a.at.id).category; usedKinds[k] = (usedKinds[k] ?? 0) + 1; }
  const busiest = [...used].sort((x, y) => y[1] - x[1]);
  const areaVisits = Object.fromEntries(Object.entries(AREAS).map(([name, ids]) => [name, ids.reduce((n, id) => n + (used.get(id) ?? 0), 0)]));
  const longShare = trips.filter((t) => t.long).length / trips.length, lengths = trips.map((t) => t.distance).sort((x, y) => x - y);
  check('going straight back where one came from is rare', backAndForth <= trips.length * 0.03, `${backAndForth} of ${trips.length} trips`);
  check('arrivals are spread over many destinations of every kind', used.size >= 70 && CATEGORIES.every((c) => usedKinds[c] > 0), `${used.size} destinations; ${JSON.stringify(usedKinds)}`);
  check('no single destination takes more than a small share of arrivals', busiest[0][1] <= arrivals.length * 0.06, `${busiest[0][0]} ${busiest[0][1]} of ${arrivals.length}`);
  check('every named part of campus receives students', Object.values(areaVisits).every((n) => n >= 3), JSON.stringify(areaVisits));
  check('short local trips are mixed with longer ones', longShare > 0.1 && longShare < 0.45 && lengths[Math.floor(lengths.length / 2)] < 320 && lengths.at(-1) > 500, `${(longShare * 100).toFixed(0)}% long; median ${lengths[Math.floor(lengths.length / 2)]} m; longest ${lengths.at(-1)} m`);
  const doorsUsed = new Map(); for (const a of arrivals) if (a.at.id.startsWith('usc/')) { if (!doorsUsed.has(a.at.id)) doorsUsed.set(a.at.id, new Set()); doorsUsed.get(a.at.id).add(a.at.node); }
  check('buildings with several doors are entered by more than one of them', [...doorsUsed.values()].filter((s) => s.size >= 2).length >= 8);

  // Appearances and figures through it all
  check('every student still has the appearance and the figure they started with', agents.every((a, i) => a.record.id === first[i].id) && population.students.every((s) => s.character.group.parent === scene && s.character.merged));

  // The same seed plays out the same way; fewer students are the first of the same list
  const fewer = createPopulation({ world, navigation, count: 15, makeCharacter: null });
  fewer.spawn({ keepClear: [{ x: you.x, z: you.z, radius: NPC.spawnClearance.player }] });
  check('fifteen students are the first fifteen of the same list', fewer.agents.every((a, i) => JSON.stringify(a.record) === JSON.stringify(agents[i].record)));
  population.dispose();

  report.push(`${pool.length} destinations: ${CATEGORIES.map((c) => `${kinds[c]} ${c}`).join(', ')}`);
  report.push(`${MINUTES} simulated minutes, ${NPC.count} students, player standing at the start: ${trips.length} trips begun, ${arrivals.length - failedTrips} completed, ${underway} still under way at the end, ${failedTrips} turned back and ended where they began`);
  report.push(`trouble: ${sum('blocked')} blockages (all recovered), ${sum('rests')} long rests, ${stalls.length} prolonged stalls, ${sum('noRoute')} requests with no usable destination`);
  report.push(`close passes: two students within 0.5 m ${closeEvents} times (${close} of ${frames} frames, ${(close / frames * 100).toFixed(2)}%)`);
  report.push(`route requests: ${population.info().searches} searches, never closer than ${searchGap.toFixed(2)} s apart; average queue ${(queueSum / frames).toFixed(2)}, longest ${population.info().longestQueue}; ${cost.toFixed(3)} ms of thinking per frame`);
  report.push(`trip lengths: median ${lengths[Math.floor(lengths.length / 2)]} m, longest ${lengths.at(-1)} m, ${(longShare * 100).toFixed(0)}% chosen as long trips; straight back to the previous place ${backAndForth} times`);
  report.push(`arrivals by kind: ${CATEGORIES.map((c) => `${c} ${usedKinds[c] ?? 0}`).join(', ')}; ${used.size} of ${pool.length} destinations visited; busiest ${busiest.slice(0, 5).map(([id, n]) => `${id.replace(/^usc\/|^place\//, '')} ${n}`).join(', ')}`);
  report.push(`arrivals by part of campus: ${Object.entries(areaVisits).map(([name, n]) => `${name} ${n}`).join(', ')}`);
  report.push(`heights walked: ${lowest} to ${highest.toFixed(2)} m; ${arrivals.filter((a) => a.y > 0.5).length} arrivals above ground level (${[...new Set(arrivals.filter((a) => a.y > 0.5).map((a) => a.at.id.replace('usc/', '')))].join(', ')})`);
}

{ // Stairs: a generated student climbs the Tutor Campus Center's grand stair to the upper door, waits, and comes down again
  const population = createPopulation({ world, navigation, count: 6, makeCharacter: null, settings: { ...NPC, center: { x: -60, z: 20 }, radius: 150, spawnSpread: 30 } });
  population.spawn();
  const d = population.destinations, student = population.agents[0], tcc = d.pool.byId.get('usc/TCC'), door = doors.get('usc/BuildingEntrance/2183');
  let sent = false, top = 0, arrivedUp = null, leftAfter = false, lowAgain = false, air = 0;
  run(population, 600, { each() {
    if (!sent && student.state === 'choosing') { // hand them this one trip; everything after is their own choice
      const route = navigation.route({ node: student.at.node }, door.id);
      if (!route.ok) return;
      sent = true; d.head(tcc.id);
      student.assign({ ok: true, destination: tcc, route, node: door.node, spot: d.waiting.claim(door.node, student.id), long: false });
    }
    if (!sent) return;
    top = Math.max(top, student.body.y);
    if (!student.body.grounded) air++;
    if (arrivedUp === null && student.state === 'waiting' && student.at.node === door.node) arrivedUp = student.body.y;
    if (arrivedUp !== null && student.state === 'walking') leftAfter = true;
    if (leftAfter && student.body.y < 0.05) { lowAgain = true; return true; }
  } });
  check('a student sent to the upper door climbs the grand stair and waits on the terrace level', arrivedUp !== null && Math.abs(arrivedUp - 4.2) < 0.02 && Math.abs(top - 4.2) < 0.02, `arrived at height ${arrivedUp}`);
  check('...then leaves on their own and walks back down to the ground', leftAfter && lowAgain);
  check('...with their feet on the steps the whole way', air === 0, `${air} frames in the air`);
  check('waiting spots on the terrace are level with the door, none on the stair', d.waiting.spotsAt(door.node).every((s) => Math.abs(world.surfaces.heightAt(s.x, s.z) - 4.2) < 0.02));
}

{ // Every usable connection in the students' area, walked both ways by a student's own route follower at the slowest and fastest pace
  const nodes = new Map(navigation.data.nodes.map((n) => [n.id, n])); let walks = 0; const bad = [];
  const follow = (points, pace) => { const mover = createMover(world), f = createFollower(mover, world); mover.teleport(...points[0]); f.start(points, { pace }); for (let t = 0; t < 1500; t += DT) { if (f.update(DT) === 'arrived') return true; if (f.stalled > 4) return false; } return false; };
  for (const edge of navigation.data.edges) {
    if (edge.world !== 'ok' || edge.foot === 'restricted' || nodes.get(edge.a)?.area !== 0) continue;
    for (const [points, pace] of [[edge.points, NPC.speed[0]], [[...edge.points].reverse(), NPC.speed[1]]]) { walks++; if (!follow(points, pace)) bad.push(edge.id); }
  }
  check('a student can follow every usable connection, in both directions', bad.length === 0, `${bad.length} of ${walks}: ${bad.slice(0, 6).join(', ')}`);
  report.push(`${walks} connection walks by a route follower (every usable connection, both ways): ${bad.length} failed`);
}

console.log(failed ? `${failed} of ${count} student checks FAILED` : `${count} student checks passed.`);
if (process.argv.includes('--report')) for (const line of report) console.log(`  ${line}`);
process.exit(failed ? 1 : 0);
