// Checks the minigames' rules (src/minigames/) without a browser: streaks and
// tiers, the band's songs and their charts, how key presses are judged, the DPS
// chase, guard duty and riding Traveler, and that the band and the arcade cabinet stand on
// open ground.
// Run with: npm run check-minigames   (part of npm run check)
import { statSync } from 'node:fs';
import { loadWorld } from './nav/world.mjs';

let failed = 0, count = 0;
const check = (name, ok, detail = '') => { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } };
const { createStreak, TIERS, STREAK, tierFor } = await import('../src/minigames/streak.js');
const { SONGS, readSong } = await import('../src/minigames/march.js');
const { LEVELS, TIMING, GRADES, makeChart, createPerformance } = await import('../src/minigames/rhythm.js');

// ---------- streaks ----------
check('tiers climb, each worth more', TIERS.every((t, i) => !i || (t.at > TIERS[i - 1].at && t.times > TIERS[i - 1].times)));
check('every tier starts exactly at its number of hits', TIERS.every((t, i) => tierFor(t.at) === i && tierFor(t.at - 1) === i - 1));
{
  const s = createStreak();
  let ups = 0;
  for (let i = 0; i < 10; i++) { if (s.hit().up) ups++; s.update(STREAK.window * 0.9); }
  check('hits inside the window keep one streak going', s.hits === 10 && s.tier === tierFor(10) && ups === tierFor(10) + 1, JSON.stringify([s.hits, ups]));
  const score = s.score, over = s.update(STREAK.window);
  check('then it ends once, with its score', over?.hits === 10 && over.score === score && s.hits === 0 && s.update(1) === null);
  const plain = createStreak().hit().points, again = createStreak().hit({ again: true }).points;
  check('hitting someone who is still down pays extra', again > plain);
}

// ---------- the band's songs ----------
check('every song has its own name', new Set(SONGS.map((s) => s.id)).size === SONGS.length);
for (const sheet of SONGS) {
  const song = readSong(sheet), id = sheet.id;
  check(`${id}: as many beats of chords as the song has, under a minute`, song.beats.length === sheet.beats && song.duration > 25 && song.duration < 50, String(song.duration));
  check(`${id}: notes come in order without overlapping, inside the song`, song.melody.every((n, i, all) => (!i || all[i - 1].t + all[i - 1].length <= n.t + 1e-9) && n.t >= 0 && n.t + n.length <= song.duration));
  check(`${id}: the player's trumpet has every note`, song.melody.every((n) => n.pitch >= 60 && n.pitch <= 84));
  check(`${id}: its sections are inside it`, sheet.parts.every((p) => p < sheet.beats));
  check(`${id}: its music is made`, statSync(new URL(`../public/sounds/band/${id}.m4a`, import.meta.url), { throwIfNoEntry: false })?.size > 1e5);
  for (const level of LEVELS) {
    const fresh = () => makeChart(song.melody, level), chart = fresh(), name = `${id}, ${level.id}`;
    check(`${name}: every lane is used and none past the last key`, new Set(chart.map((n) => n.lane)).size === level.keys.length && chart.every((n) => n.lane >= 0 && n.lane < level.keys.length));
    check(`${name}: no two notes closer than one press can tell apart`, chart.every((n, i) => !i || n.t - chart[i - 1].t > TIMING.good), String(Math.min(...chart.slice(1).map((n, i) => n.t - chart[i].t))));
    const perfect = createPerformance(chart);
    for (const n of chart) { perfect.pass(n.t); perfect.press(n.lane, n.t + 0.02); }
    check(`${name}: playing every note on time is a full score and the top grade`, perfect.accuracy === 1 && perfect.grade === GRADES[0] && perfect.best === chart.length);
    const absent = createPerformance(fresh()); absent.pass(song.duration + 1);
    check(`${name}: playing nothing misses everything`, absent.accuracy === 0 && absent.counts.missed === chart.length && absent.grade === GRADES.at(-1));
    const mash = createPerformance(fresh());
    for (let t = 0; t < song.duration; t += 0.1) { mash.pass(t); for (let k = 0; k < level.keys.length; k++) mash.press(k, t); }
    check(`${name}: mashing every key does not pass`, mash.accuracy < 0.5, String(mash.accuracy));
  }
}
check('it is Fight On: "Fight on for ol\' S-C" in B flat', readSong(SONGS[0]).melody.filter((n) => n.t >= 7.4 && n.t < 10.1).map((n) => n.pitch).join() === '65,77,74,75,72,74');
{
  const chart = [{ t: 1, lane: 0, result: null }], p = createPerformance(chart);
  check('too early or the wrong key is a honk', p.press(0, 1 - TIMING.good - 0.01).result === 'wrong' && p.press(1, 1).result === 'wrong');
  check('late but close is good, and a note counts once', p.press(0, 1 + TIMING.perfect + 0.02).result === 'good' && p.press(0, 1).result === 'wrong');
}

// ---------- the DPS chase ----------
{
  const { CHASE, createChase, officerSpeed, citation } = await import('../src/minigames/chase-rules.js');
  const run = (view, limit = 200) => { const c = createChase(); for (let t = 0; t < limit; t += 0.05) { const how = c.update(0.05, view); if (how) return { how, time: c.time, c }; } return { how: null }; };
  check('a tier starts the chase', TIERS.some((t) => t.name === CHASE.name));
  const seen = run({ seen: true, nearest: 20, speed: 12 }), gone = run({ seen: false, nearest: 80, speed: 12 }), held = run({ seen: true, nearest: 1, speed: 12 }), still = run({ seen: true, nearest: 1, speed: 0 });
  check('in sight but never reached: their shift ends', seen.how === 'shift' && Math.abs(seen.time - CHASE.shift) < 0.2);
  check('out of sight long enough gets away', gone.how === 'hidden' && Math.abs(gone.time - CHASE.grace - CHASE.hide) < 0.3, String(gone.time));
  check('within reach is caught, sooner standing still', held.how === 'caught' && still.how === 'caught' && still.time < held.time);
  check('more officers come with time, never too many', seen.c.units === CHASE.units && createChase().units === 1);
  check('the faster scooter modes can outrun them, the slowest cannot', officerSpeed(30, 10) < 30 && officerSpeed(20, 10) < 20 && officerSpeed(12, 10) > 12);
  check('the fine adds up', citation({ hits: 5, time: 20 }).every(([what, d]) => what && d > 0));
}

// ---------- guard duty ----------
{
  const { createGuard, NIGHTS, PAINT, COMPLAINTS, SPOTS, SCREEN } = await import('../src/minigames/guard-rules.js');
  // player(game): called every step
  const play = (player, seed) => { let s = seed; const random = () => (s = (s * 16807) % 2147483647) / 2147483647, g = createGuard({ random }); let t = 0; for (; !g.over && t < 400; t += 0.05) { g.update(0.05); player(g, t); } return { g, t }; };
  const shoutAt = (g, v) => { const p = g.at(v); return g.grab(p.x, p.y); };
  const good = [1, 2, 3, 4, 5].map((i) => play((g) => { const v = g.visitors.find((x) => x.kind === 'bruin' && x.phase !== 'hide' && x.t > 0.45); if (v) shoutAt(g, v); }, i * 991));
  check('a careful guard gets through the week unpainted', good.every(({ g }) => g.phase === 'won' && g.counts.missed === 0 && g.counts.wrong === 0), good.map(({ g }) => g.phase + g.counts.missed).join());
  check('the week takes a couple of minutes', good.every(({ t }) => t > 80 && t < 190), good.map(({ t }) => Math.round(t)).join());
  check('asleep on duty: he is painted', [7, 8].every((i) => { const { g } = play(() => {}, i); return g.why === 'paint' && g.paint === PAINT; }));
  check('shouting at every bush gets you relieved', [11, 12, 13].every((i) => { const { g } = play((x) => { const v = x.visitors[0]; if (v) shoutAt(x, v); }, i); return g.why === 'complaints' && g.complaints === COMPLAINTS; }));
  check('no two bushes can be mistaken for each other, and all are on the screen', SPOTS.every((a, i) => a.x > 14 && a.x < SCREEN.w - 14 && a.y < SCREEN.h - 9 && SPOTS.every((b, k) => i === k || Math.hypot(a.x - b.x, a.y - b.y) > 32)));
  check('the nights get harder', NIGHTS.every((n, i) => !i || (n.visitors > NIGHTS[i - 1].visitors && n.peek < NIGHTS[i - 1].peek)));
}

const world = await loadWorld();
const { createSpawnFinder } = await import('../src/spawn.js');
const { BAND, SLOT } = await import('../src/minigames/band-figures.js');
const spawn = createSpawnFinder(world);
const open = (x, z) => { const s = spawn.test(x, z); return s.ok && Math.abs(s.y) < 0.05; };
let blocked = 0;
for (let i = 0; i < BAND.files; i++) for (let k = -2; k < BAND.ranks; k++) if (!open(BAND.x + (i - (BAND.files - 1) / 2) * BAND.across, BAND.z + (k - (BAND.ranks - 1) / 2) * BAND.deep)) blocked++;
check('the band and the ground in front of it are clear', blocked === 0 && open(SLOT.x, SLOT.z), String(blocked));
check('the arcade cabinet and the spot in front of it are on open ground', open(7, 5.5) && open(7 + Math.sin(0.296) * 1.4, 5.5 + Math.cos(0.296) * 1.4));

// ---------- Traveler ----------
{
  const { LEGS, poseAt, strideAt } = await import('../src/minigames/traveler/gait.js');
  const { createHorseRide, HORSE, WAKE } = await import('../src/minigames/traveler/ride.js');
  const { holdOf } = await import('../src/minigames/traveler/horse.js');
  const { STATUE_SPOTS: { traveler: spot } } = await import('../src/landmarks/statue-spots.js');
  const { BOUNDS } = await import('../src/projection.js');
  const { createMoveGuard } = await import('../server/movement.mjs');
  const { NET } = await import('../src/net/settings.js');
  const { MODE } = await import('../src/net/protocol.js');
  // His skin: every point is held, wholly, and his four hooves by four different legs
  let loose = 0;
  for (let x = -0.45; x <= 0.45; x += 0.05) for (let y = 0; y <= 2.9; y += 0.05) for (let z = -1.85; z <= 1.85; z += 0.05) { const h = holdOf(x, y, z); if (h.length > 4 || h.some(([, w]) => w < -1e-9) || Math.abs(h.reduce((n, [, w]) => n + w, 0) - 1) > 1e-9) loose++; }
  check('Traveler: every point of the statue is wholly held by its bones', loose === 0, String(loose));
  check('Traveler: each hoof belongs to its own leg', LEGS.every((l, i) => { const [bone, w] = holdOf(l.side * 0.18, l.joints[3][1], l.joints[3][0]).sort((p, q) => q[1] - p[1])[0]; return bone === 5 + i * 3 + 2 && w > 0.95; }));
  // Where the hooves are in every pose: on the ground or above it, and one at least on it at a walk
  let deepest = 0, floating = 0, jump = 0;
  for (const speed of [0, 1.4, 3, 5, 9, 13, 20]) {
    let before = null;
    for (let i = 0; i < 120; i++) {
      const p = poseAt({ speed, phase: i / 120, amount: speed ? 1 : 0 }), c = Math.cos(p.pitch), s = Math.sin(p.pitch);
      const feet = LEGS.map((l, k) => { let [z, y] = l.joints[0]; p.legs[k].forEach((a, n) => { z -= Math.sin(a) * l.length[n]; y -= Math.cos(a) * l.length[n]; }); return y * c - z * s + p.y; });
      deepest = Math.min(deepest, ...feet);
      if (speed <= 1.4 && Math.min(...feet) > 0.08) floating++;
      if (before) jump = Math.max(jump, ...p.legs.flatMap((l, k) => l.map((a, n) => Math.abs(a - before[k][n]))));
      before = p.legs;
    }
  }
  check('Traveler: his hooves never go through the ground', deepest > -0.09, deepest.toFixed(3));
  check('Traveler: at a walk he is always standing on something', floating === 0, String(floating));
  check('Traveler: his legs move smoothly through a stride', jump < 0.35, jump.toFixed(2));
  check('Traveler: longer strides the faster he goes', strideAt(20) > strideAt(13) && strideAt(13) > strideAt(2));

  // The whole ride on the real campus, as the server sees it (15 reports a second)
  const dt = 1 / 60, ride = createHorseRide({ ...world, bounds: BOUNDS }), s = ride.state, guard = createMoveGuard(NET.movement);
  let now = 0, frame = 0, refused = [];
  const memory = guard.start({ x: spot.x - 3, y: 0, z: spot.z + 1, m: MODE.walk }, now), report = (m = MODE.horse) => { const why = guard.check(memory, { x: s.x, y: s.y, z: s.z, m }, null, now); if (why) refused.push(why); };
  const run = (seconds, input, each) => { for (let i = 0; i < seconds * 60; i++) { ride.step(dt, typeof input === 'function' ? input(i) : input); now += dt; if (frame++ % 4 === 0) report(); each?.(); } };
  check('Traveler cannot be ridden before he wakes', ride.mount() === false);
  ride.wakeAt(spot, 0); check('Traveler is mounted from his pedestal', ride.mount() && s.y === spot.top);
  run(WAKE.land + 0.05, { forward: 1 });
  const to = ride.landing(spot);
  check('Traveler leaps down onto open ground', ride.waking === null && Math.abs(s.y) < 0.05 && Math.hypot(s.x - to.x, s.z - to.z) < 1, JSON.stringify([s.x, s.y, s.z]));
  // Down Trousdale Parkway (north-east of the plaza to the south-west), on the flat
  const flat = createHorseRide({ collision: null, surfaces: null, bounds: BOUNDS });
  const speedAfter = (seconds, sprint) => { flat.wakeAt(spot, 0); flat.mount(); for (let i = 0; i < WAKE.land * 60 + 3; i++) flat.step(dt); flat.place(0, 0, 0); for (let i = 0; i < seconds * 60; i++) flat.step(dt, { forward: 1, sprint }); const v = flat.speed; flat.dismount(); return v; };
  check('Traveler canters faster than the scooter in Eco, and gallops with Shift', Math.abs(speedAfter(5, false) - HORSE.canter) < 0.1 && HORSE.canter > 12 && Math.abs(speedAfter(6, true) - HORSE.gallop) < 0.1);
  { // over a low wall, and stopped by a tall one
    const { createCollision } = await import('../src/controls/collision.js');
    const wall = (height) => createCollision([{ id: 'wall', rings: [[[-20, 20], [20, 20], [20, 20.4], [-20, 20.4]].map(([x, z]) => ({ x, z }))], base: 0, height }]);
    const over = (height, leap) => { const r = createHorseRide({ collision: wall(height), surfaces: null, bounds: BOUNDS }); r.wakeAt(spot, 0); r.mount(); r.place(0, 0, 0); let high = 0; for (let i = 0; i < 300; i++) { r.step(dt, { forward: 1, jump: leap && r.state.z > 14.5 && r.state.z < 15 }); high = Math.max(high, r.state.y); } return { z: r.state.z, high, speed: r.speed }; };
    const low = over(1, true), walked = over(1, false), tall = over(4, true);
    check('Traveler jumps a wall a meter high', low.z > 25 && low.high > 1.5, JSON.stringify(low));
    check('...but does not walk through it, and a tall one stops him', walked.z < 19.8 && tall.z < 19.8 && walked.speed < 1, JSON.stringify([walked, tall]));
  }
  // Riding about at random for a minute and a half: never inside a building, never refused by the server
  let seed = 7, inside = 0, far = 0, steer = 0;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, start = { x: s.x, z: s.z };
  run(90, (i) => { if (i % 50 === 0) steer = random() * 2 - 1; return { forward: 1, steer, sprint: Math.floor(i / 300) % 2 === 1, jump: i % 110 === 0 }; }, () => { if (world.collision.isInsideBuilding(s.x, s.z, s.y + 0.5, 1)) inside++; far = Math.max(far, Math.hypot(s.x - start.x, s.z - start.z)); });
  check('Traveler goes about campus without entering a building', inside === 0 && far > 60, JSON.stringify([inside, Math.round(far)]));
  check('the server believes all of it: the leap, the gallop and the jumps', refused.length === 0, JSON.stringify(refused.slice(0, 5)));
  const off = ride.dismount(), free = world.collision.resolve(off.x, off.z, 0.3, s.y + 0.02, s.y + 1.75);
  check('Traveler lets his rider down clear of the walls', !ride.riding && Math.hypot(free.x - off.x, free.z - off.z) < 0.05);
  check('the server refuses getting on him anywhere else', guard.check(guard.start({ x: 100, y: 0, z: 100, m: MODE.walk }, 0), { x: 100, y: 0, z: 100, m: MODE.horse }, null, 1) === 'mount');
}

if (failed) { console.error(`${failed} of ${count} minigame checks failed`); process.exit(1); }
console.log(`Minigames: all ${count} checks passed`);
