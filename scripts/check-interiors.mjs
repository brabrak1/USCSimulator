// Walks through every interior (src/interiors/index.js) with the game's own
// mover, walls and floors: in at each door, along each building's own routes
// (into every room, up every stair) and back, at a walk and at a run; pushes
// on the walls; and checks that every seat a student may take can be reached.
// Run with: node scripts/check-interiors.mjs [usc/THH ...]   (part of npm run check)
// With no buildings named, it splits them among four copies of itself that run at the same time.
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadWorld } from './nav/world.mjs';

const [part, parts] = process.argv.find((a) => /^\d+\/\d+$/.test(a))?.split('/').map(Number) ?? [0, 0], PARTS = 4;
if (!parts && !process.argv.some((a) => a.startsWith('usc/'))) {
  const codes = await Promise.all(Array.from({ length: PARTS }, (_, i) => new Promise((done) => spawn(process.execPath, [fileURLToPath(import.meta.url), `${i}/${PARTS}`], { stdio: 'inherit' }).on('close', done))));
  process.exit(codes.some(Boolean) ? 1 : 0);
}

let failed = 0, count = 0;
const outdoors = await loadWorld();
const { createMover } = await import('../src/player/mover.js');
const { createCollision } = await import('../src/controls/collision.js');
const { createWalkSurfaces } = await import('../src/player/walk-surfaces.js');
const { WALK_SPEED, RUN_SPEED, PLAYER } = await import('../src/config.js');
const { BUILDINGS } = await import('../src/interiors/index.js');
const { createWays, runToEnd } = await import('../src/interiors/ways.js');
const { accessPoints } = JSON.parse(await readFile(new URL('../public/data/nav.json', import.meta.url)));
const { createIndoorPeople, peopleDuring, spotAlong } = await import('../src/interiors/people.js');

const OPEN = JSON.parse(await readFile(new URL('./entrances-with-doors.json', import.meta.url), 'utf8')).open; // no wall there to put a door in
const only = process.argv.slice(2).filter((a) => a.startsWith('usc/')), totals = { rooms: 0, seats: 0, triangles: 0 };
const clockText = (t) => `${Math.floor(t / 3600) % 24}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`;
let looked = 0;
for (const [index, building] of BUILDINGS.entries()) {
  if (parts && index % parts !== part) continue;
  if (only.length && !only.includes(building.id) && !only.includes(building.of)) continue;
  looked++;
  const plan = building.build(), world = { collision: createCollision(plan.outlines, { cell: 2 }), surfaces: createWalkSurfaces(plan.walk, plan.ceilings, { maxSlope: PLAYER.maxSlope }), bounds: outdoors.bounds };
  let bad = 0;
  const check = (name, ok, detail = '') => { count++; if (!ok) { failed++; if (++bad <= 6) console.error(`FAILED ${building.id}: ${name} ${detail}`); } };

  // points: the plan's own [x, z]; from: the feet's height at the first
  function walk(points, from, speed) {
    const mover = createMover(world), s = mover.state, first = plan.toScene(...points[0]);
    mover.teleport(first.x, first.z, from + 0.05);
    if (Math.hypot(s.x - first.x, s.z - first.z) > 0.1) return { ok: false, why: `cannot stand at ${points[0]}`, y: s.y };
    for (const [x, z] of points.slice(1)) {
      const to = plan.toScene(x, z);
      for (let best = Infinity, since = 0; ;) {
        const dx = to.x - s.x, dz = to.z - s.z, d = Math.hypot(dx, dz);
        if (d < 0.2) break;
        if (d < best - 0.01) { best = d; since = 0; } else if (++since > 90) return { ok: false, why: `stuck on the way to ${x.toFixed(1)}, ${z.toFixed(1)}`, y: s.y };
        mover.step(1 / 60, { x: dx, z: dz, speed });
      }
    }
    return { ok: true, y: s.y };
  }
  for (const { name, points, from, to } of plan.routes) for (const speed of [WALK_SPEED, RUN_SPEED]) for (const back of [false, true]) {
    if (speed === WALK_SPEED && back) continue; // back only at a run: the harder of the two
    const r = walk(back ? [...points].reverse() : points, back ? to : from, speed), end = back ? from : to;
    check(`${name}${back ? ', back' : ''} at ${speed} m/s`, r.ok && Math.abs(r.y - end) < 0.06, `${r.why ?? ''} height ${r.y?.toFixed(2)}, expected ${end}`);
  }
  // Every room is on a route, and nobody gets out through a wall or falls off a floor: pushed every way in each
  for (const room of plan.layout.rooms) {
    const [x0, x1, z0, z1] = room.rect;
    check(`${room.name} is on a route`, plan.routes.some((r) => r.points.some(([x, z], i) => x > x0 && x < x1 && z > z0 && z < z1 && Math.abs((i ? r.to : r.from) - room.y) < 1.6)));
  }
  const ends = plan.routes.map((r) => [...r.points[r.points.length - 1], r.to]), every = Math.max(1, Math.floor(ends.length / 6));
  for (const [x, z, y] of ends.filter((_, i) => i % every === 0)) for (let i = 0; i < 8; i++) {
    const mover = createMover(world), at = plan.toScene(x, z);
    mover.teleport(at.x, at.z, y + 0.05);
    for (let frame = 0; frame < 200; frame++) mover.step(1 / 60, { x: Math.cos((i * Math.PI) / 4), z: Math.sin((i * Math.PI) / 4), speed: RUN_SPEED, jump: frame % 50 === 0 });
    check(`pushing on the walls from ${x.toFixed(1)}, ${z.toFixed(1)}`, plan.contains(mover.state.x, mover.state.z) && mover.state.y > y - 1.6, JSON.stringify(mover.state));
  }
  // The doors: standable on both sides, moved nowhere by the walls there, and each way in has its way out
  for (const [name, spot, where] of [
    ...building.doors.flatMap((d) => [['outside a door', d.at, outdoors], ['inside a door', d.to, world]]),
    ...plan.spots.map((s) => [s.say, s.to ?? s.out, s.to ? world : outdoors]),
  ]) {
    const mover = createMover(where);
    mover.teleport(spot.x, spot.z, spot.y + 0.05);
    check(name, Math.hypot(mover.state.x - spot.x, mover.state.z - spot.z) < 0.15 && Math.abs(mover.state.y - spot.y) < 0.25, JSON.stringify([spot, mover.state.x, mover.state.y, mover.state.z]));
  }
  for (const door of building.doors) check('a way out leads back to each door', plan.spots.some((s) => s.out && Math.hypot(s.out.x - door.at.x, s.out.z - door.at.z) < door.radius) || (door.out && plan.spots.some((s) => s.out && Math.hypot(s.at.x - door.to.x, s.at.z - door.to.z) < 1.5)));
  // Every verified entrance of the building goes in (entrances.js; after a change to the walking network: scripts/build-interiors.mjs)
  const shut = accessPoints.filter((ap) => ap.building === (building.of ?? building.id) && ap.status === 'verified' && ap.arrive && !OPEN.includes(ap.id) && !BUILDINGS.some((other) => (other.of ?? other.id) === (building.of ?? building.id) && other.doors.some((d) => Math.hypot(d.at.x - ap.arrive[0], d.at.z - ap.arrive[1]) < d.radius)));
  check('every verified entrance goes in', !shut.length, shut.map((ap) => ap.id).join(' '));
  // It stands inside its own building (New North's wing is drawn by hand, a little off its surveyed outline)
  const record = outdoors.records.find((r) => r.id === (building.of ?? building.id)), corners = plan.layout.rooms.flatMap(({ rect: [x0, x1, z0, z1] }) => [[x0, z0], [x0, z1], [x1, z0], [x1, z1]].map(([x, z]) => plan.toScene(x, z)));
  const rings = (record.polygons ?? []).flat().map((r) => r.map((p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p)));
  const off = (p) => { let odd = false, near = Infinity; for (const r of rings) r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) odd = !odd; const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); near = Math.min(near, Math.hypot(a.x + t * dx - p.x, a.z + t * dz - p.z)); }); return odd ? 0 : near; };
  if (rings.length) check('its rooms stand inside the building', corners.every((p) => off(p) < (building.id === 'usc/EVK' ? 2.5 : 0.4)), `${Math.max(...corners.map(off)).toFixed(1)} m out`);
  const beside = outdoors.records.filter((r) => r.beside && r.id !== building.id).flatMap((r) => r.polygons.flat());
  if (beside.length) {
    const within = (r, p) => { let odd = false; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) odd = !odd; }); return odd; };
    const grid = plan.layout.rooms.flatMap(({ rect: [x0, x1, z0, z1] }) => [0.1, 0.5, 0.9].flatMap((u) => [0.1, 0.5, 0.9].map((v) => plan.toScene(x0 + u * (x1 - x0), z0 + v * (z1 - z0)))));
    check('its rooms stand clear of a building beside it', !grid.some((p) => beside.some((r) => within(r, p))));
  }
  // The students' ways to their seats (ways.js)
  const ways = createWays(plan, world); runToEnd(ways.prepare());
  const lost = plan.seats.filter((seat) => !ways.toSeat(seat, 0));
  check('every seat can be reached from the door', !lost.length, `${lost.length} of ${plan.seats.length} cannot, first in ${lost[0]?.room}`);
  // Students through a change of classes, frame by frame (people.js), with two from outside following (one from each end of
  // the doors): they come and go by the doors, never jump, never walk through a wall, and never share a seat
  if (plan.seats.length) {
    const crowd = createIndoorPeople({ plan, world, scene: null }), doors = plan.spots.filter((s) => s.out), rate = 8, dt = 0.1, wrong = {}, before = new Map();
    const note = (what, s, t) => { wrong[what] ??= `${clockText(t)} ${s.agent.state} ${plan.fromScene(s.agent.body.x, s.agent.body.z).map((v) => v.toFixed(1))}`; };
    const toDoor = (b) => Math.min(...doors.map((d) => Math.hypot(d.at.x - b.x, d.at.z - b.z)));
    let sat = 0, walked = 0, followed = 0;
    for (let i = 0; i < 600; i++) crowd.update(0.001, { x: doors[0].at.x, y: 60, z: doors[0].at.z }, 33.72 * 3600, rate); // everyone found out first
    for (let t = 33.72 * 3600; t < 34.12 * 3600; t += dt * rate) {
      if (Math.abs(t - 33.76 * 3600) < dt * rate * 0.5) for (const [n, d] of [[7, doors[0]], [8, doors.at(-1)]]) crowd.follow({ n, door: d.at, at: t, pace: 1.7 });
      crowd.update(dt, { x: doors[0].at.x, y: 60, z: doors[0].at.z }, t, rate);
      const seats = new Set();
      for (const s of crowd.list) {
        const { state, body: b } = s.agent, was = before.get(s);
        if (state === 'gone') { if (was && was.near > 2.5) note('vanishes away from a door', s, t); before.delete(s); continue; }
        if (state === 'seated') { sat++; if (seats.has(s.seat)) note('shares a seat', s, t); seats.add(s.seat); }
        if (state === 'walking') {
          walked++; if (s.n < 1000) followed |= s.n - 6;
          const row = Math.hypot((s.seat.via[0] ?? s.seat).x - s.seat.x, (s.seat.via[0] ?? s.seat).z - s.seat.z) + 0.8; // along the row they brush past chairs
          const clear = world.collision.resolve(b.x, b.z, 0.2, b.y + 0.42, b.y + 1.7), off = Math.hypot(clear.x - b.x, clear.z - b.z);
          if (off > (Math.hypot(b.x - s.seat.x, b.z - s.seat.z) < row ? 0.35 : 0.03)) note('walks through something', s, t);
        }
        if (!was && t > 33.725 * 3600 && toDoor(b) > 2.5) note('appears away from a door', s, t);
        if (was && Math.hypot(b.x - was.x, b.z - was.z) > (was.state === state ? s.pace * dt * 2 + 0.12 : 1)) note('jumps', s, t);
        before.set(s, { x: b.x, z: b.z, state, near: toDoor(b) });
      }
    }
    for (const what of ['vanishes away from a door', 'appears away from a door', 'jumps', 'walks through something', 'shares a seat']) check(`no student ${what}`, !wrong[what], wrong[what]);
    check('students sit and walk about', sat > 0 && walked > 0, `${sat} ${walked}`); check('students from outside come in', followed > 0);
    // Two players see the same students from outside in the same seats, though one came in later
    const seatsSeen = [33.8, 33.95].map((hour) => { const mine = createIndoorPeople({ plan, world, scene: null }); for (let n = 1; n <= 8; n++) mine.follow({ n, door: doors[n % doors.length].at, at: 33.7 * 3600 + n * 20, pace: 1.7 }); for (let i = 0; i < 400; i++) mine.update(0.001, { x: doors[0].at.x, y: 60, z: doors[0].at.z }, hour * 3600, rate); return mine.list.filter((s) => s.n <= 8).map((s) => `${s.n}:${plan.seats.indexOf(s.seat)}`).join(' '); });
    check('students from outside sit in the same seats for every player', seatsSeen[0] && seatsSeen[0] === seatsSeen[1], seatsSeen.join(' / '));
    // Not all the same way: of those who walk 8 m or more, hardly two keep to one line
    const trails = peopleDuring(plan, ways, 24 + 11).filter((p) => p.way.length > 8).map((p) => { const lane = ways.lane(p.way, p.side); return [0.3, 0.45, 0.6].map((u) => { const at = spotAlong(p.way.points, p.way.length * u, lane); return `${at.x.toFixed(1)},${at.z.toFixed(1)}`; }).join(' '); });
    check('they do not all walk the same line', new Set(trails).size >= trails.length * 0.85, `${new Set(trails).size} of ${trails.length}`);
    check('nobody is left at night', peopleDuring(plan, ways, 24 + 3).length === 0);
  }
  const triangles = [...plan.builder.parts.values()].reduce((n, p) => n + p.index.length / 3, 0);
  check('it stays light to draw', plan.builder.parts.size <= 10 && triangles < 90000, `${plan.builder.parts.size} draws, ${triangles} triangles`);
  totals.rooms += plan.layout.rooms.length; totals.seats += plan.seats.length; totals.triangles = Math.max(totals.triangles, triangles);
  if (only.length || bad) console.log(`${building.id} ${plan.name}: ${plan.layout.rooms.length} rooms, ${plan.seats.length} seats, ${triangles} triangles${bad ? `, ${bad} FAILED` : ''}`);
}
console.log(failed ? `${failed} of ${count} interior checks FAILED` : `Interior checks passed (${count}): ${looked} buildings, ${totals.rooms} rooms, ${totals.seats} seats, at most ${totals.triangles} triangles in one`);
process.exit(failed ? 1 : 0);
