// Checks the minigames' rules (src/minigames/) without a browser: streaks and
// tiers, the band's songs and their charts, how key presses are judged, the DPS
// chase and guard duty, and that the band and the arcade cabinet stand on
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

if (failed) { console.error(`${failed} of ${count} minigame checks failed`); process.exit(1); }
console.log(`Minigames: all ${count} checks passed`);
