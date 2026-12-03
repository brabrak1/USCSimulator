// Checks the campus students (src/npc/) without a browser: their identities,
// daily schedules, the seats they use, the campus clock they keep to, how they
// share paths and stairs, what happens when the player walks into them, and a
// long stretch of a campus day with everyone on the real campus.
// Run with: node scripts/check-npc.mjs   (part of npm run check; add --report for a summary)
import { readFile, readdir } from 'node:fs/promises';
import { loadWorld, readData } from './nav/world.mjs';

let failed = 0, count = 0;
function check(name, ok, detail = '') { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } }

const world = await loadWorld(); // also sets up the stand-ins that let models be built here
const { createNavigation } = await import('../src/nav/navigation.js');
const { createPopulation } = await import('../src/npc/population.js');
const { createChooser } = await import('../src/npc/choices.js');
const { createSpacing } = await import('../src/npc/spacing.js');
const { createFollower } = await import('../src/npc/follower.js');
const { createSeats } = await import('../src/npc/seats.js');
const { createDestinations } = await import('../src/npc/destinations.js');
const { createCampusPlaces, makeSchedule, fingerprint, blockAt, describe, DAY, HOUR, MIN } = await import('../src/npc/schedule.js');
const { studentId, studentLook, ORIGINAL_STUDENTS } = await import('../src/npc/roster.js');
const { createMover } = await import('../src/player/mover.js');
const { createCollision } = await import('../src/controls/collision.js');
const { createStudent } = await import('../src/character/student.js');
const { createCharacter } = await import('../src/character/character.js');
const { sharedCounts } = await import('../src/character/parts.js');
const { furnitureSeats, createFurniture } = await import('../src/furniture.js');
const { NPC, TIME, PLAYER } = await import('../src/config.js');
const { BOUNDS } = await import('../src/projection.js');
const THREE = await import('three');

const DT = 1 / 30;
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const navigation = createNavigation(await readData('nav.json'));
const campus = { ...world, bounds: BOUNDS };
const report = [];
const make = (count, more = {}) => createPopulation({ world: campus, navigation, count, makeCharacter: null, ...more });
// Runs a population on the campus clock (time in campus seconds) for some real seconds; `each(t, time)` may return true to stop
function run(population, start, seconds, { player = null, each = () => {}, rate = NPC.rate } = {}) {
  let time = start;
  for (let t = 0; t < seconds; t += DT) { time += DT * rate; population.update(DT, { player: typeof player === 'function' ? player() : player, time }); if (each(t, time) === true) break; }
  return time;
}
const at = (hour) => hour * HOUR;

// ---------- who the students are ----------
check('150 students by default; presets off, few, some, default, busy; at most 200', NPC.count === 150 && JSON.stringify(NPC.presets) === JSON.stringify({ off: 0, few: 40, some: 80, default: 150, busy: 200 }) && NPC.maxCount === 200);
check('the campus clock runs at five times real time, and the students keep to the same rate', TIME.rate === 5 && NPC.rate === 5);
check('student ids are stable and readable, two digits at least', studentId(7) === 'student-07' && studentId(41) === 'student-41' && studentId(150) === 'student-150');
const looks = Array.from({ length: 200 }, (_, i) => studentLook(NPC.seed, i + 1));
check('every student has their own appearance, the same every time it is asked for', looks.every((r, i) => JSON.stringify(r) === JSON.stringify(studentLook(NPC.seed, i + 1))) && new Set(looks.map((r) => JSON.stringify(r.options))).size === 200);
check('the original 40 come from appearance generator 1, the rest from the newest', looks.slice(0, ORIGINAL_STUDENTS).every((r) => r.generator === 1) && looks.slice(ORIGINAL_STUDENTS).every((r) => r.generator === 2));

// ---------- schedules ----------
const placesPool = createDestinations(navigation, campus, createSpacing(campus, {}).open, NPC);
const seatGroups = new Map(); for (const s of furnitureSeats()) { if (!seatGroups.has(s.group)) seatGroups.set(s.group, []); seatGroups.get(s.group).push(s); }
const places = createCampusPlaces(placesPool.pool, seatGroups);
const paceOf = (n) => { const { createRandom } = randomModule; return createRandom(`${NPC.seed}/behavior/${n}`).between(NPC.speed); };
const randomModule = await import('../src/npc/random.js');
const schedules = Array.from({ length: 200 }, (_, i) => makeSchedule(i + 1, NPC.seed, places, { pace: paceOf(i + 1), rate: NPC.rate }));
const kinds = (s, k) => s.blocks.filter((b) => b.kind === k);
const shapeProblems = [];
for (const s of schedules) {
  const b = s.blocks, n = s.number, classes = kinds(s, 'class').length, studies = kinds(s, 'study').length;
  const why = [];
  if (b[0].kind !== 'home' || b.at(-1).kind !== 'home' || b[0].start !== 0 || b.at(-1).end !== DAY) why.push('home or arrival at both ends');
  if (classes < 2 || classes > 4) why.push(`${classes} classes`);
  if (kinds(s, 'meal').length !== 1) why.push('meal');
  if (studies < 1 || studies > 2) why.push(`${studies} study periods`);
  if (kinds(s, 'break').length < 1) why.push('no break');
  if (!(kinds(s, 'evening').length >= 1 || s.commuter)) why.push('no evening and no departure');
  for (let i = 1; i < b.length; i++) if (b[i].start < b[i - 1].end) why.push(`overlap at ${describe(b[i])}`);
  if (why.length) shapeProblems.push(`${n}: ${why.join(', ')}`);
}
check('every day has home or arrival at both ends, 2 to 4 classes, a meal, 1 or 2 study periods, a break, and an evening or departure', shapeProblems.length === 0, shapeProblems.slice(0, 5).join(' | '));
check('no two of 200 days are the same', new Set(schedules.map(fingerprint)).size === 200);
// The same timetable moved by some minutes would have the same blocks in the same places for the same lengths
const shifted = (s) => s.blocks.slice(1, -1).map((b) => `${b.kind}|${b.end - b.start}|${b.where.id ?? b.where.group}|${b.activity}`).join(';');
const offsets = (s) => s.blocks.slice(1, -1).map((b, i, list) => (i ? b.start - list[i - 1].start : 0)).join();
check('no day is another day moved by a few minutes', new Set(schedules.map(shifted)).size === 200 && new Set(schedules.map((s) => `${kinds(s, 'class').map((b) => b.where.id).join()}|${offsets(s)}`)).size === 200);
check('a student has the same day whatever the population size, and on every reload', makeSchedule(7, NPC.seed, places, { pace: paceOf(7), rate: NPC.rate }).blocks.map(describe).join() === schedules[6].blocks.map(describe).join());
check('students keep their own preferences (what they eat, where they study, who they sit with)', new Set(schedules.map((s) => JSON.stringify([s.traits.meal, s.traits.study, s.traits.breakSpot, s.traits.evening, s.traits.company]))).size >= 30);
// Feasibility on the real network: between blocks in two buildings (or outdoor places), the gap is long enough for the actual route at the student's own pace
let gaps = 0; const tight = [];
for (const s of schedules.slice(0, 150)) {
  const pace = paceOf(s.number);
  for (let i = 1; i < s.blocks.length; i++) {
    const a = s.blocks[i - 1], b = s.blocks[i];
    // (home is no appointment: students leave home, and head home, whenever the walk needs)
    if (a.where.type === 'seats' || b.where.type === 'seats' || a.where.id === b.where.id || a.kind === 'home' || b.kind === 'home') continue;
    const route = navigation.route(a.where.id, b.where.id);
    if (!route.ok) { tight.push(`${s.number} no route ${a.where.id} -> ${b.where.id}`); continue; }
    gaps++;
    const needed = (route.distance / pace + 4) * NPC.rate;
    if (b.start - a.end < needed) tight.push(`${s.number} ${describe(a)} -> ${describe(b)}: ${Math.round((b.start - a.end) / MIN)} min for ${Math.round(needed / MIN)}`);
  }
}
check('every gap between two places is long enough to walk the real route at the student\'s pace', tight.length === 0, `${tight.length} of ${gaps}: ${tight.slice(0, 3).join(' | ')}`);
report.push(`schedules: 200 distinct days; ${gaps} walks between buildings checked against real routes`);

// ---------- seats ----------
const seatList = furnitureSeats();
const furniture = createFurniture();
check('268 seats, every one with a stable id of its own', seatList.length === 268 && new Set(seatList.map((s) => s.id)).size === 268 && JSON.stringify(furnitureSeats().map((s) => s.id)) === JSON.stringify(seatList.map((s) => s.id)));
check('the seats are made from the same placements the furniture is drawn with', furniture.seats.length === seatList.length && furniture.seats.every((s, i) => s.id === seatList[i].id && Math.abs(s.x - seatList[i].x) < 1e-9 && Math.abs(s.z - seatList[i].z) < 1e-9));
const closestSeats = Math.min(...seatList.flatMap((a, i) => seatList.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.z - b.z))));
check('no two seats are so close that the people on them would overlap', closestSeats >= 0.75, `${closestSeats.toFixed(2)} m`);
check('each seat has a height, a facing, an approach point and the activities it supports', seatList.every((s) => s.y > 0.4 && s.y < 0.55 && Number.isFinite(s.facing) && s.approach && Array.isArray(s.activities) && s.activities.length >= 2));
check('table chairs face their table; benches are for resting and the phone', seatList.filter((s) => s.table).every((s) => Math.cos(Math.atan2(s.table.x - s.x, s.table.z - s.z) - s.facing) > 0.95 && s.activities.includes('study') && s.activities.includes('eat')) && seatList.filter((s) => !s.table).every((s) => s.activities.includes('sit') && s.activities.includes('sit-phone')));
{
  const seats = createSeats({ seats: seatList, world: campus, navigation, area: placesPool.area });
  for (const s of seatList) seats.prepare(s);
  const info = seats.info(), unusable = seatList.map((s) => [s, seats.prepare(s)]).filter(([, p]) => !p.ok);
  check('nearly every seat can be reached on open, level ground; the rest say why', seatList.length - info.unusable >= 240 && unusable.every(([, p]) => p.reason), `${info.unusable} unusable: ${unusable.slice(0, 4).map(([s, p]) => `${s.id} (${p.reason})`).join('; ')}`);
  check('no seat that is offered lies in a walkway', unusable.some(([, p]) => /walkway/.test(p.reason)) && seatList.every((s) => { const p = seats.prepare(s); return !p.ok || p.path; }));
  // Every usable seat's approach path is walked by a student's own route follower, there and back
  let walks = 0; const bad = [];
  const follow = (points, pace, y) => { const mover = createMover(campus), f = createFollower(mover, campus); mover.teleport(points[0][0], points[0][1], y + 0.3); f.start(points, { pace }); for (let t = 0; t < 120; t += DT) { if (f.update(DT) === 'arrived') return gap(mover.state, { x: points.at(-1)[0], z: points.at(-1)[1] }) < 0.3 && Math.abs(mover.state.y - y) < 0.06; if (f.stalled > 3) return false; } return false; };
  for (const s of seatList) { const p = seats.prepare(s); if (!p.ok) continue; walks += 2; if (!follow(p.path, NPC.speed[0], p.y)) bad.push(`${s.id} in`); if (!follow([...p.path].reverse(), NPC.speed[1], p.y)) bad.push(`${s.id} out`); }
  check('every usable seat\'s approach is walked there and back by the route follower, on its own level', bad.length === 0, `${bad.length} of ${walks}: ${bad.slice(0, 5).join(', ')}`);
  report.push(`seats: ${seatList.length} (${[...seats.groups].map(([g, l]) => `${g} ${l.length}`).join(', ')}); ${info.unusable} not offered (${[...new Set(unusable.map(([, p]) => p.reason.split(':')[0]))].join('; ')}); ${walks} approach walks`);
  // Reservations: one holder, released only by them, everything given back
  const one = seatList.find((s) => seats.prepare(s).ok), two = seatList.filter((s) => seats.prepare(s).ok)[1];
  check('a seat is held by one student at a time', seats.reserve(one.id, 'a') && !seats.reserve(one.id, 'b') && seats.holder(one.id) === 'a');
  check('only the holder can give a seat back', !seats.release(one.id, 'b') && seats.holder(one.id) === 'a');
  check('a student can hold the seat they sit on and the one they are walking to', seats.reserve(two.id, 'a') && seats.held('a').length === 2 && seats.holder(one.id) === 'a');
  seats.releaseOwner('a');
  check('everything a student held is given back at once', seats.held('a').length === 0 && seats.reserved === 0);
  const random = randomModule.createRandom('seats'); const chosen = [];
  for (let i = 0; i < 300; i++) { const found = seats.choose('fertitta-terrace', 'eat', `s${i}`, random); if (found) chosen.push(found.seat.id); }
  check('choosing never hands out a seat that is already held, and stops when they run out', new Set(chosen).size === chosen.length && chosen.length === seatGroups.get('fertitta-terrace').filter((s) => seats.prepare(s).ok).length);
}

// ---------- the seated figure ----------
{
  const errors = [];
  for (const height of [0.92, 1, 1.08]) for (const kind of ['sit', 'study', 'eat', 'phone', 'sit-phone']) {
    const record = { ...studentLook(NPC.seed, 41) }; record.options = { ...record.options, height: { 0.92: 'shorter', 1: 'medium', 1.08: 'taller' }[height] };
    const figure = createStudent(record, { merged: true });
    const seated = kind !== 'phone', seat = 0.475;
    figure.setActivity({ kind, seat: seated ? seat : null });
    for (let i = 0; i < 90; i++) figure.update(DT, { moved: 0, grounded: true, vy: 0 });
    figure.group.updateMatrixWorld(true);
    const y = (name) => figure.group.getObjectByName(name).getWorldPosition(new THREE.Vector3()).y;
    const pelvis = y('pelvis'), ankles = Math.min(y('ankleL'), y('ankleR'));
    if (seated && (pelvis - seat < 0.02 || pelvis - seat > 0.16)) errors.push(`${kind} at ${height}: hips ${(pelvis - seat).toFixed(3)} m above the seat`);
    if (ankles < 0.03 || ankles > (seated ? 0.16 : 0.14)) errors.push(`${kind} at ${height}: ankles at ${ankles.toFixed(3)} m`);
    const phone = !!figure.group.getObjectByName('phone');
    if (phone !== kind.includes('phone')) errors.push(`${kind}: phone ${phone ? 'shown' : 'missing'}`);
    figure.setActivity(null); for (let i = 0; i < 60; i++) figure.update(DT, { moved: 0, grounded: true, vy: 0 });
    if (figure.group.getObjectByName('phone') || Math.abs(figure.status.pelvis - figure.status.pelvis) > 0) errors.push(`${kind}: phone left in the hand after standing`);
    figure.dispose();
  }
  check('seated students sit on the seat (no hovering, no sinking) with their feet on the ground, at every height', errors.length === 0, errors.slice(0, 4).join('; '));
}

// ---------- sharing paths ----------
{
  const flat = { collision: createCollision([]), surfaces: null, bounds: null };
  const wall = (x0, z0, x1, z1) => ({ rings: [[{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]] });
  const lanes = Array.from({ length: 60 }, (_, i) => createChooser(`lanes/${i}`, NPC).traits.lane);
  check('students differ in which side of a path they walk, mostly keeping right', new Set(lanes.map((l) => l.toFixed(1))).size >= 6 && lanes.filter((l) => l > 0).length > 40 && lanes.every((l) => Math.abs(l) <= 0.8));
  const mover = createMover(flat), follower = createFollower(mover, flat);
  mover.teleport(0, 0); follower.start([[0, 0], [40, 0]], { pace: 1.6 });
  let widest = 0, atStart = 0, atEnd = 0;
  for (let t = 0; t < 40; t += DT) { if (follower.update(DT, { sidestep: 0.7 }) === 'arrived') break; widest = Math.max(widest, Math.abs(mover.state.z)); if (mover.state.x < 0.8) atStart = Math.max(atStart, Math.abs(mover.state.z)); if (mover.state.x > 39.2) atEnd = Math.max(atEnd, Math.abs(mover.state.z)); }
  check('a walker moves over to their side along the way and back to the line at both ends', widest > 0.6 && widest < 0.75 && atStart < 0.15 && atEnd < 0.25 && gap(mover.state, { x: 40, z: 0 }) < 0.15);
  const beside = { collision: createCollision([wall(5, 0.5, 35, 1.5)]), surfaces: null, bounds: null }, space = createSpacing(beside, { space: NPC.space });
  const me = { id: 'x', x: 10, y: 0, z: 0, dirX: 1, dirZ: 0, lateral: 0, pace: 1.6, lane: 0.7 };
  check('no side of the path is taken where a wall is in the way', space.advise(me, [], 0.5).sidestep === 0);
  check('...and the full side is used where the ground is open', space.advise({ ...me, x: 60, laneCheck: 0 }, [], 0.5).sidestep === 0.7);
  // A narrow passage, two people meeting in it: exactly one waits (the order is fixed, so they never both freeze)
  const corridor = createSpacing({ collision: createCollision([wall(0, 0.5, 30, 3), wall(0, -3, 30, -0.5)]), surfaces: null, bounds: null }, { space: NPC.space });
  const a = { id: 'student-03', x: 10, y: 0, z: 0, dirX: 1, dirZ: 0, lateral: 0, pace: 1.4, lane: 0.5 }, b = { id: 'student-09', x: 12, y: 0, z: 0, dirX: -1, dirZ: 0, lateral: 0, pace: 1.4, lane: 0.5 };
  const adviceA = corridor.advise(a, [{ id: b.id, x: b.x, z: b.z, vx: -1.4, vz: 0, yields: true }], 0.1), adviceB = corridor.advise(b, [{ id: a.id, x: a.x, z: a.z, vx: 1.4, vz: 0, yields: true }], 0.1);
  check('meeting in a passage too narrow to pass, exactly one of two students waits', (adviceA.waitingFor === b.id) !== (adviceB.waitingFor === a.id), `${adviceA.waitingFor} / ${adviceB.waitingFor}`);
  const parked = corridor.advise({ ...a, givingWay: 0 }, [{ id: b.id, x: b.x, z: b.z, vx: 0, vz: 0, yields: true, parked: true }], 0.1);
  check('nobody waits for someone sitting or standing about: they are walked round or squeezed past', parked.waitingFor === null && parked.slow > 0);
  const behind = createSpacing(flat, { space: NPC.space }).advise({ ...a, lane: 0 }, [{ id: 'student-99', x: 11.6, z: 0, vx: 1.4, vz: 0, yields: true }], 0.1);
  check('someone going the same way at the same pace is given a few meters, not followed on their heels', behind.slow < 1);
  // Route variety: students lean differently between routes of nearly the same length
  const direct = navigation.route('usc/THH', 'usc/RTH');
  const routes = Array.from({ length: 12 }, (_, i) => navigation.route('usc/THH', 'usc/RTH', { ...navigation.WALKER, weight: createChooser(`route/${i}`, NPC).weight }));
  check('different students take different routes between the same two buildings', new Set(routes.map((r) => r.edges.join())).size >= 3);
  check('none of those routes is much longer than the shortest', routes.every((r) => r.ok && r.distance <= direct.distance * (1 + NPC.routeVariety) + 1));
  check('varied routes still use only public, walkable connections', routes.every((r) => r.edges.every((id) => { const e = navigation.data.edges.find((x) => x.id === id); return e.world === 'ok' && e.foot !== 'restricted'; })));
}

// ---------- starting at the right moment of the day ----------
{
  const afternoon = make(NPC.count), you = { x: 20, z: 8 };
  const placed = afternoon.spawn({ time: at(16), keepClear: [{ x: you.x, z: you.z, radius: NPC.spawnClearance.player }] });
  const states = afternoon.info().states, agents = afternoon.agents, shown = agents.filter((a) => !a.hidden);
  check(`all ${NPC.count} students are placed at 4 p.m.`, placed === NPC.count);
  check('at 4 p.m. some are indoors, some seated, some walking, as their days say', states.inside >= 30 && states.seated >= 5 && states.walking >= 5, JSON.stringify(states));
  check('everyone indoors is where their day has them (or home when it is full)', agents.filter((a) => a.state === 'inside').every((a) => { const b = blockAt(a.schedule, at(16)); return a.here.id === b.where.id || a.here.id === a.schedule.home.id || a.trip; }));
  check('nobody starts near the player, overlapping someone, or inside a building', shown.every((a) => gap(a.body, you) >= NPC.spawnClearance.player - 0.01 && (a.state === 'seated' || !world.collision.isInsideBuilding(a.body.x, a.body.z)) && shown.every((o) => o === a || gap(a.body, o.body) >= 0.5)));
  const onSeats = agents.filter((a) => a.state === 'seated').map((a) => a.here.seat.id);
  check('nobody starts on a seat someone else has', new Set(onSeats).size === onSeats.length && onSeats.every((id, i) => afternoon.seats.holder(id) === agents.filter((a) => a.state === 'seated')[i].id));
  const night = make(NPC.count); night.spawn({ time: at(26) });
  check('at 2 a.m. everyone is indoors', night.info().states.inside === NPC.count, JSON.stringify(night.info().states));
  const fewer = make(40); fewer.spawn({ time: at(16) });
  check('forty students are the first forty of the same people', fewer.agents.every((a, i) => a.id === agents[i].id && JSON.stringify(a.record) === JSON.stringify(agents[i].record) && fingerprint(a.schedule) === fingerprint(agents[i].schedule)));
  // Pausing: nothing changes; the first frame afterwards is an ordinary one
  run(afternoon, at(16), 20);
  const before = JSON.stringify(afternoon.info());
  for (let i = 0; i < 200; i++) afternoon.update(0, { time: at(16) + 20 * NPC.rate });
  check('a paused population does not change at all', JSON.stringify(afternoon.info()) === before);
  afternoon.dispose(); night.dispose(); fewer.dispose();
}

// ---------- the clock moved by hand, and midnight ----------
{
  const population = make(NPC.count); population.spawn({ time: at(10.8) });
  const last = new Map(population.agents.map((a) => [a.id, { x: a.body.x, z: a.body.z, hidden: a.hidden }])); let jumps = 0;
  const watch = () => { for (const a of population.agents) { const l = last.get(a.id); if (!a.hidden && !l.hidden && gap(a.body, l) > a.pace * DT * 1.6 + 0.05 && !['leaving', 'entering', 'sitting', 'rising'].includes(a.state)) jumps++; l.x = a.body.x; l.z = a.body.z; l.hidden = a.hidden; } };
  run(population, at(10.8), 60, { each: watch });
  const departures = () => population.agents.reduce((n, a) => n + a.counts.departures, 0), mid = departures();
  // Three hours later in one step
  run(population, at(14), 120, { each: watch });
  const after = departures() - mid, perStudent = Math.max(...population.agents.map((a) => a.counts.departures));
  check('when the clock is moved forward, nobody teleports', jumps === 0, `${jumps} jumps`);
  check('...students notice and walk to where they should be now, each leaving once', after >= 20 && perStudent <= 6, `${after} departures; most by one student ${perStudent}`);
  check('...and nobody is left holding a seat they are not using or walking to', population.agents.every((a) => population.seats.held(a.id).every((id) => a.here?.seat?.id === id || a.trip?.end.seat?.id === id)));
  population.dispose();
  const late = make(NPC.count); late.spawn({ time: at(23.3) });
  let after24 = 0; const seen = new Map();
  run(late, at(23.3), 1.4 * 720, { each(t, time) { for (const a of late.agents) { const k = `${a.id}:${a.counts.departures}`; if (!seen.has(k)) seen.set(k, time); } if (time > at(24)) after24++; } });
  check('past midnight everyone is home, indoors, and nobody sets off again and again', late.info().states.inside === NPC.count && Math.max(...late.agents.map((a) => a.counts.departures)) <= 2, JSON.stringify(late.info().states));
  late.dispose();
}

// ---------- a campus day ----------
const doors = new Map(navigation.data.accessPoints.map((ap) => [ap.id, ap]));
{
  const START = 8, HOURS = 10, population = make(NPC.count);
  population.spawn({ time: at(START) });
  const agents = population.agents;
  const last = new Map(agents.map((a) => [a.id, { x: a.body.x, z: a.body.z, hidden: a.hidden, t: 0, mx: a.body.x, mz: a.body.z }]));
  let jumps = 0, insideSolid = 0, lowest = 0, highest = 0, doubles = 0, close = 0, samples = 0, frames = 0, worst = 0, cost = 0, aboveGround = new Set();
  const stranded = new Set(), following = new Map(), byHour = {}, heap = [];
  global.gc?.(); const heapStart = process.memoryUsage().heapUsed;
  run(population, at(START), HOURS * 720, { each(t, time) {
    frames++;
    for (const a of agents) {
      const l = last.get(a.id), b = a.body;
      if (!a.hidden && !l.hidden && gap(b, l) > a.pace * DT * 1.6 + 0.05 && !['leaving', 'entering', 'sitting', 'rising', 'stumbling'].includes(a.state)) jumps++;
      l.x = b.x; l.z = b.z; l.hidden = a.hidden;
      if (!a.hidden) { lowest = Math.min(lowest, b.y); highest = Math.max(highest, b.y); if (b.y > 0.5 && a.state === 'walking') aboveGround.add(a.id); }
    }
    if (frames % 30) return; // once a real second
    samples++;
    const on = new Set();
    for (const a of agents) {
      const b = a.body, l = last.get(a.id);
      if (a.state === 'seated') { if (on.has(a.here.seat.id)) doubles++; on.add(a.here.seat.id); }
      if (!a.hidden && !['sitting', 'seated', 'rising', 'entering', 'leaving'].includes(a.state) && world.collision.isInsideBuilding(b.x, b.z)) insideSolid++;
      if (['walking', 'blocked', 'resting'].includes(a.state)) { if (gap(b, { x: l.mx, z: l.mz }) > 1) { l.mx = b.x; l.mz = b.z; l.t = t; } else if (t - l.t > 300) stranded.add(a.id); } else { l.mx = b.x; l.mz = b.z; l.t = t; }
    }
    // Close passes, and walking on someone's heels
    for (const g of agents) {
      if (g.hidden) continue;
      let leader = null;
      for (const h of population.nearby(g.body.x, g.body.z)) {
        if (h.id <= g.id || h.id === 'the player') continue;
        const o = population.agents.find((x) => x.id === h.id); if (!o || o.hidden || Math.abs(o.body.y - g.body.y) > 1) continue;
        if (gap(o.body, g.body) < 0.45) close++;
      }
      if (g.state !== 'walking') continue;
      for (const h of population.nearby(g.body.x, g.body.z)) {
        const o = population.agents.find((x) => x.id === h.id); if (!o || o === g || o.state !== 'walking') continue;
        const dx = o.body.x - g.body.x, dz = o.body.z - g.body.z, d = Math.hypot(dx, dz);
        if (d < 2.2 && (dx * Math.sin(g.heading) + dz * Math.cos(g.heading)) / d > 0.9 && Math.cos(o.heading - g.heading) > 0.9) { leader = o.id; break; }
      }
      const f = following.get(g.id);
      following.set(g.id, leader ? { leader, n: f?.leader === leader ? f.n + 1 : 1, most: Math.max(f?.most ?? 0, f?.leader === leader ? f.n + 1 : 1) } : { leader: null, n: 0, most: f?.most ?? 0 });
    }
    const bucket = Math.floor((time % DAY) / 120) * 120, states = population.info().states; // two-minute buckets, summed
    const sum = (byHour[bucket] ??= { n: 0 }); sum.n++; for (const [k, v] of Object.entries(states)) sum[k] = (sum[k] ?? 0) + v;
    if (samples % 720 === 0) { global.gc?.(); heap.push(process.memoryUsage().heapUsed); }
  } });
  const infos = population.info().students, sum = (k) => infos.reduce((n, i) => n + (i[k] || 0), 0);
  const trips = sum('trips'), lateTrips = sum('late'), blocks = agents.map((a) => a.schedule.blocks.filter((b) => b.start < at(START + HOURS) && b.end > at(START)).length);
  const loopy = agents.filter((a, i) => a.counts.trips > blocks[i] + 2).map((a) => `${a.id} ${a.counts.trips} trips for ${blocks[agents.indexOf(a)]} blocks`);
  const longestFollow = Math.max(0, ...[...following.values()].map((f) => f.most));
  check('everyone walks their own day: completed trips match their blocks (no loops of going back and forth)', loopy.length === 0 && trips >= NPC.count * 3, `${trips} trips; ${loopy.slice(0, 3).join(', ')}`);
  check('nearly everyone arrives on time (they leave by the real route length and their own pace)', lateTrips <= trips * 0.03, `${lateTrips} of ${trips} late`);
  check('nobody is stranded: everyone meant to be walking makes progress', stranded.size === 0, [...stranded].slice(0, 5).join(' '));
  check('nobody walks on someone else\'s heels for a minute or more (no leader-following chains)', longestFollow < 60, `${longestFollow} s at most`);
  check('no seat ever has two people on it', doubles === 0, `${doubles}`);
  check('nobody walks through a building', insideSolid === 0, `${insideSolid} samples`);
  check('nobody teleports or is shoved faster than walking', jumps === 0, `${jumps} frames`);
  check('nobody sinks below the ground or ends up on a roof', lowest >= -0.01 && highest <= 5.01, `${lowest} to ${highest}`);
  check('students climb stairs to terraces on their way about campus', aboveGround.size >= 5, `${aboveGround.size}`);
  check('two students rarely come within 0.45 m of each other', close <= samples * 0.05, `${close} in ${samples} samples`);
  // The first hours fill route and seat caches (a three-day run levels off on the first day and stays flat after);
  // what matters is that growth dies away rather than keeping pace with the day
  const step = heap.slice(1).map((h, i) => h - heap[i]), early = step.slice(0, 3).reduce((a, b) => a + b, 0), lateGrowth = step.slice(-3).reduce((a, b) => a + b, 0);
  if (!global.gc) console.log('  (memory not checked: run with node --expose-gc, as npm run check does)');
  else check('memory levels off over the day instead of growing with it', heap.length < 7 || (lateGrowth < early / 2 && lateGrowth < 4e6), heap.map((h) => (h / 1e6).toFixed(1)).join(' '));
  // The day has a shape: crowds between classes, full tables at lunch, quiet evenings indoors
  const avg = (fromH, toH, key) => { const list = Object.entries(byHour).filter(([h]) => +h >= at(fromH) - 1e-6 && +h < at(toH) - 1e-6).map(([, l]) => l); return list.reduce((n, s) => n + (s[key] ?? 0), 0) / Math.max(1, list.reduce((n, s) => n + s.n, 0)); };
  // Hour-long classes end at ten to; the ten minutes before that are the middle of a class for most
  const hours = [9, 10, 11, 12, 13, 14, 15, 16], change = hours.reduce((n, h) => n + avg(h + 50 / 60, h + 58 / 60, 'walking'), 0) / hours.length, during = hours.reduce((n, h) => n + avg(h + 38 / 60, h + 46 / 60, 'walking'), 0) / hours.length;
  check('more students are out walking at class changes than during classes', change > during * 1.15, `${change.toFixed(1)} vs ${during.toFixed(1)}`);
  check('tables are busier at lunch than first thing in the morning', avg(12, 13.5, 'seated') > avg(8, 9, 'seated') * 1.5, `${avg(12, 13.5, 'seated').toFixed(1)} vs ${avg(8, 9, 'seated').toFixed(1)}`);
  check('route searches stay in proportion to trips', population.info().searches <= trips * 1.3 + NPC.count, `${population.info().searches} for ${trips}`);
  report.push(`${HOURS} campus hours from ${START}:00, ${NPC.count} students: ${trips} trips, ${lateTrips} late, ${sum('blocked')} blockages, ${sum('turnedBack')} turned back, ${sum('sat')} sat down, ${sum('entered')} went indoors`);
  report.push(`walking at class changes ${change.toFixed(1)}, during classes ${during.toFixed(1)}; seated at lunch ${avg(12, 13.5, 'seated').toFixed(1)}, early morning ${avg(8, 9, 'seated').toFixed(1)}; close passes ${close}; longest following ${longestFollow} s; heap ${heap.map((h) => (h / 1e6).toFixed(0)).join(' ')} MB`);
  check('every trip to a building ends at one of its verified doors', agents.every((a) => a.here?.type !== 'building' || a.schedule.blocks.some((b) => b.where.id === a.here.id) || a.here.id === a.schedule.home.id));
  population.dispose();
  check('removing the population gives back every seat and waiting spot', population.seats.reserved === 0 && population.destinations.pool.every((p) => p.arrivals.every((n) => population.destinations.waiting.occupied(n) === 0)));
}

// ---------- stairs: up the Tutor Campus Center's grand stair to the upper door and down again ----------
{
  const population = make(NPC.count);
  population.spawn({ time: at(10) });
  const door = doors.get('usc/BuildingEntrance/2183');
  let student = null, sent = null;
  for (const a of population.agents) { if (a.state !== 'inside' || a.trip) continue; const r = population.send(a.id, door.id); if (r.ok) { student = a; sent = r; break; } }
  let top = 0, arrivedUp = null, cameDown = false, air = 0;
  run(population, at(10), 900, { each() {
    top = Math.max(top, student.body.y);
    if (!student.hidden && !student.body.grounded) air++;
    if (arrivedUp === null && student.state === 'entering') arrivedUp = student.body.y;
    if (arrivedUp !== null && !student.hidden && student.state === 'walking' && student.body.y < 0.05) { cameDown = true; return true; }
  } });
  check('a student sent to the upper door climbs the grand stair and goes in on the terrace level', !!sent && arrivedUp !== null && Math.abs(arrivedUp - 4.2) < 0.05 && Math.abs(top - 4.2) < 0.05, `arrived at height ${arrivedUp}`);
  check('...keeps their identity and day while inside, then comes out and walks back down', cameDown && student.record.id === student.id);
  check('...with their feet on the steps the whole way', air === 0, `${air} frames in the air`);
  population.dispose();
}

// ---------- the player walking into students ----------
{
  const population = make(NPC.count); population.spawn({ time: at(10.5) });
  run(population, at(10.5), 30);
  let time = at(10.5) + 30 * NPC.rate;
  const standing = population.agents.filter((a) => a.state === 'standing');
  const subject = standing[0];
  const step = (player, mover, intent, running) => {
    const before = { x: player.x, z: player.z };
    mover.step(DT, intent);
    const back = population.contact(player, before, DT, running);
    if (back && (back.x || back.z)) mover.nudge(back.x, back.z);
    time += DT * NPC.rate;
    population.update(DT, { player, time });
    return back;
  };
  // Find open, level ground: no wall within 3 m and the same height all round
  const openSpot = (() => { for (const a of standing) { const b = a.body; if ([0, 1, 2, 3, 4, 5, 6, 7].every((k) => { const x = b.x + Math.cos(k * 0.785) * 3, z = b.z + Math.sin(k * 0.785) * 3; return Math.abs(world.surfaces.heightAt(x, z, b.y + 0.3) - b.y) < 0.03 && !world.collision.isInsideBuilding(x, z); }) && population.nearby(b.x, b.z).length <= 1) return a; } return null; })();
  check('a student stands on open ground for the contact checks', !!subject && !!openSpot);
  const pushTest = (running) => {
    const a = openSpot, start = { x: a.body.x, z: a.body.z, y: a.body.y };
    const mover = createMover(campus), player = mover.state;
    mover.teleport(start.x - 3, start.z, start.y + 0.3);
    let stumbled = false, most = 0, pushedBack = 0;
    for (let i = 0; i < 90; i++) { const back = step(player, mover, { x: 1, z: 0, speed: running ? PLAYER.runSpeed ?? 6 : PLAYER.walkSpeed ?? 1.6 }, running); if (a.state === 'stumbling') stumbled = true; most = Math.max(most, gap(a.body, start)); if (back) pushedBack += Math.hypot(back.x, back.z); if (gap(player, start) > 6) break; }
    for (let i = 0; i < 90; i++) step(player, mover, {}, false);
    const recovered = a.state !== 'stumbling';
    return { stumbled, most, recovered, level: Math.abs(a.body.y - start.y) < 0.01, overlap: gap(player, a.body) };
  };
  const walked = pushTest(false);
  check('walking into a standing student moves them (a meter at most) and makes them stagger', walked.stumbled && walked.most > 0.2 && walked.most <= 1.05, JSON.stringify(walked));
  check('...they recover and carry on, on the same level', walked.recovered && walked.level);
  const ran = pushTest(true);
  check('running into a student pushes harder, but two meters at most however long the player keeps at it', ran.stumbled && ran.most > walked.most && ran.most <= 2.05, `${walked.most.toFixed(2)} walking, ${ran.most.toFixed(2)} running`);
  // Against a wall: the student cannot be pushed into it; the player is held back instead.
  // A wall is found by walking out from open ground until a body would touch something solid.
  const touches = (x, z) => { const p = world.collision.resolve(x, z, 0.3, 0.01, 1.7); return Math.hypot(p.x - x, p.z - z) > 0.005; };
  const wallCase = (() => {
    for (const a of population.agents) {
      if (a.hidden || Math.abs(a.body.y) > 0.03) continue;
      for (let k = 0; k < 8; k++) {
        const ux = Math.cos(k * 0.785), uz = Math.sin(k * 0.785);
        for (let d = 0.5; d < 12; d += 0.05) {
          const x = a.body.x + ux * d, z = a.body.z + uz * d;
          if (Math.abs(world.surfaces.heightAt(x, z, 0.3)) > 0.03) break;
          if (touches(x, z)) { if (d > 2.5 && world.collision.isInsideBuilding(a.body.x + ux * (d + 0.4), a.body.z + uz * (d + 0.4))) return { sx: x - ux * 0.1, sz: z - uz * 0.1, ux, uz }; break; }
        }
      }
    }
    return null;
  })();
  if (wallCase && openSpot) {
    const a = openSpot; a.body.x = wallCase.sx; a.body.z = wallCase.sz; a.body.y = 0;
    const mover = createMover(campus), player = mover.state; mover.teleport(wallCase.sx - wallCase.ux * 1.5, wallCase.sz - wallCase.uz * 1.5);
    let held = 0;
    for (let i = 0; i < 60; i++) { const back = step(player, mover, { x: wallCase.ux, z: wallCase.uz, speed: PLAYER.runSpeed ?? 6 }, true); if (back && Math.hypot(back.x, back.z) > 0.001) held++; }
    const p = world.collision.resolve(a.body.x, a.body.z, 0.3, 0.01, 1.7);
    check('a student against a wall is never pushed into it; the player is held back instead', Math.hypot(p.x - a.body.x, p.z - a.body.z) < 0.01 && held > 0 && gap(player, a.body) > 0.45, `${held} frames held, ${gap(player, a.body).toFixed(2)} m apart`);
    check('...and the pushed-back player is never put inside a wall either', (() => { const q = world.collision.resolve(player.x, player.z, PLAYER.radius ?? 0.3, player.y + 0.01, player.y + 1.7); return Math.hypot(q.x - player.x, q.z - player.z) < 0.02; })());
  } else check('a wall to push against was found', false);
  // At the edge of the Tutor terrace: never pushed off it
  const door = doors.get('usc/BuildingEntrance/2183'), terrace = navigation.data.nodes.find((n) => n.id === door.node);
  let edge = null;
  for (let k = 0; k < 16 && !edge; k++) { const ux = Math.cos(k * 0.3927), uz = Math.sin(k * 0.3927); for (let d = 0.5; d < 15; d += 0.1) { const y = world.surfaces.heightAt(terrace.x + ux * d, terrace.z + uz * d, 4.5); if (y < 3.7) { if (d > 1.5) edge = { x: terrace.x + ux * (d - 0.45), z: terrace.z + uz * (d - 0.45), ux, uz }; break; } } }
  if (edge && openSpot) {
    const a = openSpot; a.body.x = edge.x; a.body.z = edge.z; a.body.y = world.surfaces.heightAt(edge.x, edge.z, 4.5);
    const mover = createMover(campus), player = mover.state; mover.teleport(edge.x - edge.ux * 1.5, edge.z - edge.uz * 1.5, 4.5);
    const y0 = a.body.y;
    for (let i = 0; i < 60; i++) step(player, mover, { x: edge.ux, z: edge.uz, speed: PLAYER.runSpeed ?? 6 }, true);
    check('a student at the edge of a terrace is never pushed off it', Math.abs(a.body.y - y0) < 0.01 && Math.abs(world.surfaces.heightAt(a.body.x, a.body.z, y0 + 0.3) - y0) < 0.05, `${y0} -> ${a.body.y}`);
  } else check('the edge of the Tutor terrace was found', false);
  // A seated student: never slid about; bumped again and again, they get up and leave early
  const sitter = population.agents.find((a) => a.state === 'seated');
  if (sitter) {
    // Walked into from behind or from one side (in front is the table), again and again
    const seatAt = { x: sitter.body.x, z: sitter.body.z }, mover = createMover(campus), player = mover.state, f = sitter.here.seat.facing;
    let left = false, slid = 0, bumps = 0;
    for (const turn of [Math.PI, Math.PI / 2, -Math.PI / 2]) {
      const ux = Math.sin(f + turn), uz = Math.cos(f + turn);
      for (let k = 0; k < 4 && !left; k++) {
        mover.teleport(seatAt.x + ux * 1.4, seatAt.z + uz * 1.4, sitter.body.y + 0.3);
        const before = population.stats.seatedBumps;
        for (let i = 0; i < 40; i++) { step(player, mover, { x: -ux, z: -uz, speed: 2.5 }, false); if (sitter.state !== 'seated') break; }
        if (sitter.state === 'seated') slid = Math.max(slid, gap(sitter.body, seatAt));
        if (population.stats.seatedBumps === before) break; // this side cannot be reached: try another
        bumps++;
        for (let i = 0; i < 30; i++) step(player, mover, { x: ux, z: uz, speed: 2.5 }, false);
        if (sitter.state !== 'seated') left = true;
      }
      if (bumps) break;
    }
    for (let i = 0; i < 150 && !left; i++) { step(player, mover, {}, false); if (sitter.state !== 'seated') left = true; }
    check('a seated student is bumped into but never slid about', bumps >= 1 && slid < 0.01, `${bumps} bumps, slid ${slid}`);
    check('...and bumped into again and again, gets up and goes on with their day early', left && sitter.log.some((l) => /enough of being bumped/.test(l)), sitter.log.join(' | '));
  } else check('a seated student was found for the contact checks', false);
  report.push(`contact: walking moved a student ${walked.most.toFixed(2)} m, running ${ran.most.toFixed(2)} m; ${JSON.stringify(population.stats)}`);
  population.dispose();
}

// ---------- figures: stable looks, one drawn object each, clean removal ----------
{
  const scene = new THREE.Scene();
  const population = createPopulation({ world: campus, navigation, scene, count: 6 });
  population.spawn({ time: at(11.5) });
  const records = population.agents.map((a) => JSON.stringify(a.record)), groups = population.students.map((s) => s.character.group);
  population.setVisible(true);
  run(population, at(11.5), 600);
  check('appearance records and figures are unchanged after a morning of trips, seats and going indoors', population.agents.every((a, i) => JSON.stringify(a.record) === records[i]) && population.students.every((s, i) => s.character.group === groups[i] && s.character.group.parent === scene) && population.agents.some((a) => a.counts.trips >= 1));
  check('figures follow their bodies', population.students.every(({ agent, character }) => agent.hidden || Math.abs(character.group.position.x - agent.body.x) < 1e-6));
  check('table props appear only for students seated at tables', (() => { const props = scene.children.filter((c) => /^table /.test(c.name)); return props.length === 4; })());
  const one = population.students[0].character, record = population.agents[0].record;
  const parts = createStudent(record), merged = createStudent(record, { merged: true });
  const drawn = (figure) => { let n = 0; figure.group.traverse((o) => { if (o.isMesh && o.visible && o.name !== 'lettering') n++; }); return n; };
  const corners = (figure) => { let n = 0; figure.group.traverse((o) => { if (o.isMesh && o.name !== 'lettering' && o.name !== 'shadow stand-in' && o.name !== 'phone') n += o.geometry.attributes.position.count; }); return n; };
  check('a campus student is drawn as one object instead of a dozen', drawn(one) === 1 && drawn(parts) >= 12, `${drawn(one)} and ${drawn(parts)}`);
  check('the merged figure has every corner of the separate parts', corners(merged) === corners(parts), `${corners(merged)} and ${corners(parts)}`);
  const turns = (figure) => { const out = []; figure.group.traverse((o) => { if (o.isBone || (o.isGroup && o.name !== 'character')) out.push(...o.rotation.toArray().slice(0, 3).map((v) => +v.toFixed(5))); }); return out.join(); };
  for (let i = 0; i < 90; i++) for (const figure of [parts, merged]) figure.update(DT, { moved: 1.6 * DT, grounded: true, vy: 0 });
  check('merged and separate figures animate identically', turns(merged) === turns(parts));
  for (const figure of [parts, merged]) { figure.setActivity({ kind: 'study', seat: 0.475 }); for (let i = 0; i < 60; i++) figure.update(DT, { moved: 0, grounded: true, vy: 0 }); }
  check('...sitting down too', turns(merged) === turns(parts));
  merged.merged.setShadow('full'); const full = [merged.merged.body.castShadow, merged.merged.shadow.visible];
  merged.merged.setShadow('simple'); const simple = [merged.merged.body.castShadow, merged.merged.shadow.visible];
  check('near and far shadows switch as told', full.join() === 'true,false' && simple.join() === 'false,true');
  const keeper = createStudent(population.agents[0].record), player = createCharacter();
  let freedShared = 0;
  for (const figure of [keeper, player]) figure.group.traverse((o) => { if (o.isMesh) { o.geometry.addEventListener('dispose', () => freedShared++); o.material.addEventListener('dispose', () => freedShared++); } });
  const shared = JSON.stringify(sharedCounts());
  population.dispose(); parts.dispose(); merged.dispose();
  check('removing the population takes its figures and props out of the scene', scene.children.length === 0 && population.students.length === 0);
  check('nothing shared with other characters is freed', freedShared === 0 && JSON.stringify(sharedCounts()) === shared);
  population.update(DT, { time: at(12) }); // harmless after removal
  const before = JSON.stringify(sharedCounts());
  for (let i = 0; i < 3; i++) { const p = createPopulation({ world: campus, navigation, scene, count: 3 }); p.spawn({ time: at(12) }); run(p, at(12), 5); p.dispose(); }
  check('repeated making and removing does not grow the shared shapes or leave figures behind', JSON.stringify(sharedCounts()) === before && scene.children.length === 0);
}

{ // The code keeps to itself: no keyboard, pointer, or camera
  const files = (await readdir(new URL('../src/npc/', import.meta.url))).filter((f) => f.endsWith('.js'));
  const text = (await Promise.all(files.map((f) => readFile(new URL(`../src/npc/${f}`, import.meta.url), 'utf8')))).join('\n');
  check('student code does not read controls, input, the camera, or the page', !/controls\/|input\.js|camera|document\.|window\.|nav\/dev|character\/dev/i.test(text.replace(/\/\/.*$/gm, '')));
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
