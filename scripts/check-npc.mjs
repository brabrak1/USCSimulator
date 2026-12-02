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

// ---------- a made-up map: three places in a row, 40 m apart ----------
//   A (0,0) ---- B (40,0) ---- C (80,0)      D (40,40) joined to B
function tinyMap(names = ['a', 'b', 'c', 'd']) {
  const at = { a: [0, 0], b: [40, 0], c: [80, 0], d: [40, 40] };
  const edge = (a, b) => ({ id: `${a}-${b}`, a, b, points: [at[a], at[b]], length: Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]), world: 'ok', foot: 'yes' });
  return createNavigation({
    nodes: Object.entries(at).map(([id, [x, z]]) => ({ id, x, z })),
    edges: [edge('a', 'b'), edge('b', 'c'), edge('b', 'd')],
    buildings: [], accessPoints: [],
    places: names.map((id) => ({ id: `place/${id}`, name: id.toUpperCase(), status: 'verified', arrivals: [id] })),
  });
}
const wall = (x0, z0, x1, z1) => ({ rings: [[{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]] });
const flatWorld = (outlines = []) => ({ collision: createCollision(outlines), surfaces: null, bounds: null });
const settings = (more = {}) => ({ ...NPC, center: { x: 40, z: 0 }, radius: 500, hub: 'place/a', minTrip: 30, firstPause: [0.2, 0.4], pause: [2, 4], ...more });
const tiny = (options = {}) => createPopulation({ world: flatWorld(options.walls), navigation: options.navigation ?? tinyMap(options.places), count: options.count ?? 1, settings: settings(options.settings), makeCharacter: null });

{ // Waypoints, arrival, waiting, leaving again
  const population = tiny();
  check('a student is placed on an arrival point', population.spawn() === 1);
  const student = population.agents[0], body = student.body;
  check('a new student starts idle, standing still', student.state === 'idle');
  const seen = [], steps = []; let last = { x: body.x, z: body.z }, arrivedAt = null, pauseStart = null, pauses = [], trips = [];
  run(population, 240, { each(t) {
    if (seen.at(-1) !== student.state) {
      seen.push(student.state);
      if (student.state === 'walking') trips.push({ from: student.at.id, to: student.trip.destination.id, distance: student.trip.distance });
      if (student.state === 'waiting') { pauseStart = t; arrivedAt = { x: body.x, z: body.z }; const node = population.destinations.node(student.at.node); steps.push(gap(body, node)); }
      else if (pauseStart !== null) { pauses.push(t - pauseStart); pauseStart = null; }
    }
    if (student.state === 'waiting' && arrivedAt) check.moved = Math.max(check.moved ?? 0, gap(body, arrivedAt));
    steps.max = Math.max(steps.max ?? 0, gap(body, last)); last = { x: body.x, z: body.z };
  } });
  check('states run idle, choosing, walking, waiting, choosing, walking', seen.slice(0, 6).join(' ') === 'idle choosing walking waiting choosing walking', seen.slice(0, 8).join(' '));
  check('several trips are completed', student.info().trips >= 3, `${student.info().trips}`);
  check('every trip ends on its arrival point', steps.every((d) => d < 0.15), steps.map((d) => d.toFixed(2)).join(' '));
  check('a waiting student does not drift', (check.moved ?? 0) < 0.01, `${check.moved}`);
  check('pauses fall inside the set range', pauses.length >= 2 && pauses.every((p) => p >= 2 - 0.1 && p <= 4 + NPC.routeInterval + 0.2), pauses.map((p) => p.toFixed(1)).join(' '));
  check('no trip returns to where the student already is, or is negligible', trips.every((t) => t.from !== t.to && t.distance >= 30), JSON.stringify(trips.slice(0, 4)));
  check('nobody ever moves faster than their walking pace (no teleporting)', steps.max <= student.pace * DT * 1.05 + 1e-6, `${steps.max} per frame`);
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
  check('a corner is taken without circling or leaving the route', student.info().trips >= 1 && offLine < 0.6, `off the line by ${offLine.toFixed(2)} m`);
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
  const seen = [], reasons = new Set(); let backAt = null, crossed = false, movedWhileBlocked = 0, mark = null, fastest = 0, last = { ...origin };
  const watch = () => {
    if (seen.at(-1) !== student.state) { seen.push(student.state); mark = { x: student.body.x, z: student.body.z }; if (student.state === 'waiting' && backAt === null) backAt = gap(student.body, origin); }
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

{ // Personal space
  // Two students walking toward each other along the same line
  const population = tiny({ places: ['a', 'c'], count: 2, settings: { firstPause: [0.1, 0.2] } });
  population.spawn();
  const [one, two] = population.agents; let closest = Infinity;
  run(population, 90, { each() { closest = Math.min(closest, gap(one.body, two.body)); } });
  check('two students meeting head-on pass without overlapping', closest >= 0.6 && one.info().trips >= 1 && two.info().trips >= 1, `closest ${closest.toFixed(2)} m`);

  // The player standing on the route, in the open
  const open = tiny({ places: ['a', 'c'] });
  open.spawn();
  const walker = open.agents[0]; let nearPlayer = Infinity; const you = { x: 40, z: 0 };
  run(open, 60, { player: you, each() { nearPlayer = Math.min(nearPlayer, gap(walker.body, you)); return walker.info().trips >= 1; } });
  check('a student walks round a player standing in the way', nearPlayer >= 0.6 && walker.info().trips >= 1, `closest ${nearPlayer.toFixed(2)} m`);

  // The player standing in a gap too narrow to pass: wait, then turn back. No pushing through.
  const narrow = createPopulation({ world: flatWorld([wall(38, -8, 42, -0.5), wall(38, 0.5, 42, 8)]), navigation: tinyMap(['a', 'c']), count: 1, settings: settings(), makeCharacter: null });
  narrow.spawn();
  const polite = narrow.agents[0]; let nearest = Infinity;
  run(narrow, 150, { player: you, each() { nearest = Math.min(nearest, gap(polite.body, you)); } });
  check('with no room to pass, a student waits short of the player and never pushes through', nearest >= 0.55 && polite.info().trips === 0, `closest ${nearest.toFixed(2)} m`);
  check('the wait is reported and ends in turning back', polite.info().turnedBack >= 1 && polite.info().blocked >= 2);

  // Arriving at a shared destination: each takes their own waiting spot
  const shared = tiny({ places: ['a', 'c'], count: 2, settings: { firstPause: [0.1, 0.2], pause: [40, 41], spawnClearance: { player: 0, student: 0 } } });
  shared.spawn();
  const d = shared.destinations;
  check('each arrival point has a limited number of waiting spots', [0, 1, 2, 3, 4].map(() => d.claim('b', 'x')).join(',') === '0,1,2,3,-1');
  d.release('b', 'x');
  check('released waiting spots are free again', d.occupied('b') === 0);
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

  // Cleanup: the population goes; everything shared with other characters stays usable
  const keeper = createStudent(population.agents[0].record); // someone else with the very same look
  const player = createCharacter();
  let freed = 0;
  for (const figure of [keeper, player]) figure.group.traverse((o) => { if (o.isMesh) { o.geometry.addEventListener('dispose', () => freed++); o.material.addEventListener('dispose', () => freed++); } });
  const shared = JSON.stringify(sharedCounts());
  population.dispose(); again.dispose(); different.dispose(); other.dispose();
  check('removing the population takes its figures out of the scene', scene.children.length === 0 && population.students.length === 0);
  check('nothing shared with other characters is freed', freed === 0 && JSON.stringify(sharedCounts()) === shared);
  let drawable = true; keeper.group.traverse((o) => { if (o.isMesh && !(o.geometry.attributes.position?.count > 0)) drawable = false; });
  keeper.update(DT, { moved: 0.05, grounded: true, vy: 0 });
  check('a character with the same look still has its shapes and still animates', drawable);
  check('waiting spots are given back', population.destinations.pool.every((p) => p.arrivals.every((n) => population.destinations.occupied(n) === 0)));
  population.update(DT); // must be harmless after removal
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
{
  const population = createPopulation({ world, navigation, count: 10, makeCharacter: null });
  const pool = population.destinations.pool;
  check('the area has outdoor places and building entrances to go to', pool.filter((d) => d.kind === 'place').length >= 2 && pool.filter((d) => d.kind === 'building').length >= 10, `${pool.length}`);
  check('every destination is inside the chosen area', pool.every((d) => d.arrivals.every((n) => { const p = population.destinations.node(n); return Math.hypot(p.x - NPC.center.x, p.z - NPC.center.z) <= NPC.radius; })));
  let joined = true;
  for (const a of pool) for (const b of pool) if (a !== b && !navigation.route(a.id, b.id).ok) joined = false;
  check('every destination can be reached from every other', joined);
  const you = { x: 20, z: 8 };
  check('all ten students find a starting point', population.spawn({ keepClear: [{ x: you.x, z: you.z, radius: NPC.spawnClearance.player }] }) === 10);
  const agents = population.agents;
  check('nobody starts near the player, on top of another student, or inside something',
    agents.every((a) => gap(a.body, you) >= NPC.spawnClearance.player && !world.collision.isInsideBuilding(a.body.x, a.body.z) && agents.every((b) => a === b || gap(a.body, b.body) >= NPC.spawnClearance.student)));
  const first = agents.map((a) => a.info());

  const state = new Map(agents.map((a) => [a.id, { last: { x: a.body.x, z: a.body.z }, state: a.state }]));
  const trips = [], arrivals = []; let inside = 0, jump = 0, close = 0, frames = 0, highest = 0, lowest = 0, departures = [], lastSearches = 0, searchGap = Infinity, lastSearchAt = -1;
  const started = performance.now();
  run(population, 1200, { player: you, each(t) {
    frames++;
    const searches = population.info().searches;
    if (searches !== lastSearches) { if (lastSearchAt >= 0) searchGap = Math.min(searchGap, t - lastSearchAt); lastSearchAt = t; lastSearches = searches; }
    for (const a of agents) {
      const s = state.get(a.id), b = a.body;
      if (gap(b, s.last) > a.pace * DT * 1.05 + 1e-6) jump++;
      s.last.x = b.x; s.last.z = b.z;
      highest = Math.max(highest, b.y); lowest = Math.min(lowest, b.y);
      if (frames % 5 === 0 && world.collision.isInsideBuilding(b.x, b.z)) inside++;
      if (a.state !== s.state) {
        if (a.state === 'walking' && s.state === 'choosing') { trips.push({ id: a.id, from: a.at.id, to: a.trip.destination.id, node: a.trip.node, distance: a.trip.distance }); departures.push(t); }
        if (a.state === 'waiting' && s.state === 'walking') arrivals.push({ id: a.id, at: a.at, away: gap(b, population.destinations.node(a.at.node)) });
        s.state = a.state;
      }
    }
    for (let i = 0; i < agents.length; i++) for (let j = i + 1; j < agents.length; j++) if (gap(agents[i].body, agents[j].body) < 0.5) close++;
  } });
  const cost = (performance.now() - started) / frames;
  const infos = agents.map((a) => a.info());
  check('every student completes several trips in twenty minutes', infos.every((i) => i.trips >= 3), infos.map((i) => i.trips).join(' '));
  check('trips never go to the place the student is at, and are never negligible or enormous', trips.every((t) => t.from !== t.to && t.distance >= NPC.minTrip && t.distance <= NPC.maxTrip));
  check('every trip to a building ends at one of its verified doors', arrivals.every(({ at }) => { if (!at.id.startsWith('usc/')) return true; const door = doors.get(at.node.replace(/^a[pt]:/, '')); return door?.status === 'verified' && door.building === at.id; }));
  check('every trip to an outdoor place ends at one of its mapped arrival points', arrivals.every(({ at }) => at.id.startsWith('usc/') || navigation.places.find((p) => p.id === at.id).arrivals.includes(at.node)));
  check('students stop at the arrival point or a waiting spot just short of it', arrivals.every((a) => a.away <= (NPC.slots - 1) * NPC.slotSpacing + 0.2), `${Math.max(...arrivals.map((a) => a.away)).toFixed(2)} m`);
  check('nobody is ever inside a building', inside === 0, `${inside} samples`);
  check('nobody ever moves faster than their pace (no teleporting, no shoving)', jump === 0, `${jump} frames`);
  check('nobody sinks below the ground or ends up on a roof', lowest >= 0 && highest < 4, `heights ${lowest} to ${highest.toFixed(2)} m`);
  check('students rarely come within half a meter of each other', close / frames < 0.005, `${close} of ${frames} frames`);
  check('blockages are rare and nobody is left stranded', infos.reduce((n, i) => n + i.blocked, 0) <= 6 && infos.every((i) => i.rests === 0 && i.state !== 'resting'), JSON.stringify(infos.filter((i) => i.blocked)));
  check('route searches are spread out, one at a time', searchGap >= NPC.routeInterval - DT - 1e-9, `${searchGap.toFixed(3)} s apart at the closest`);
  check('students do not set off together', new Set(departures.slice(0, 10).map((t) => Math.round(t))).size >= 6);
  check('walking paces differ modestly', new Set(agents.map((a) => a.pace.toFixed(2))).size >= 6 && agents.every((a) => a.pace >= NPC.speed[0] && a.pace <= NPC.speed[1]));
  check('ten students cost little to think for', cost < 0.5, `${cost.toFixed(3)} ms a frame`);

  // The same seed plays out the same way; fewer students are the first of the same list
  const fewer = createPopulation({ world, navigation, count: 5, makeCharacter: null });
  fewer.spawn({ keepClear: [{ x: you.x, z: you.z, radius: NPC.spawnClearance.player }] });
  check('five students are the first five of the ten, in the same places', fewer.agents.every((a, i) => JSON.stringify(a.record) === JSON.stringify(agents[i].record) && a.info().at === first[i].at));
  report.push(`${pool.length} destinations: ${pool.map((d) => d.id.replace(/^usc\/|^place\//, '')).join(', ')}`);
  report.push(`20 simulated minutes, 10 students: ${trips.length} trips begun, ${arrivals.length} arrivals, ${infos.reduce((n, i) => n + i.blocked, 0)} blockages, ${infos.reduce((n, i) => n + i.turnedBack, 0)} turned back, ${infos.reduce((n, i) => n + i.noRoute, 0)} requests with no usable destination`);
  report.push(`pairs closer than 0.5 m in ${close} of ${frames} frames; heights walked ${lowest} to ${highest.toFixed(2)} m; ${population.info().searches} route searches; ${cost.toFixed(3)} ms of thinking per frame`);
  const used = new Map(); for (const t of trips) used.set(t.to, (used.get(t.to) ?? 0) + 1);
  report.push(`arrivals by destination: ${[...used].sort((a, b) => b[1] - a[1]).map(([id, n]) => `${id.replace(/^usc\/|^place\//, '')} ${n}`).join(', ')}`);
}

console.log(failed ? `${failed} of ${count} student checks FAILED` : `${count} student checks passed.`);
if (process.argv.includes('--report')) for (const line of report) console.log(`  ${line}`);
process.exit(failed ? 1 : 0);
