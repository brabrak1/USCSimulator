// A load test of the multiplayer server with simulated players: real
// WebSocket clients speaking the real protocol. Each joins, is put down by the
// server, and then plays at the browser's send rate: walking, running and
// jumping, riding a summoned scooter, flying the drone (take-off, flight,
// landing), and asking once for a new appearance. Half of them gather in one
// place (the worst case for the server's interest management and for each
// browser); the rest are spread over campus. Once all are in, one more tries
// to join and must be told the campus is full.
//
// It measures what the server does (its own /mp/metrics: memory, CPU, tick
// time, messages and bytes) and what each player receives. It does not
// measure browsers drawing: see scripts/check-render-crowd.mjs for that.
//
//   npm run server                      (in another terminal; or with the Fly settings:
//                                        MP_WORLD=grid node --max-old-space-size=200 server/index.mjs)
//   npm run load-test                   100 players for 60 s against localhost:8787
//   node scripts/load-test-multiplayer.mjs --url wss://host/mp --clients 100 --seconds 120 --crowd 0.5 --at 20,8 --json out.json
// Against a remote server, /mp/metrics answers only with MP_METRICS=1 there; without it only the
// client side is measured. Do not point this at a server you do not run.
import { PROTOCOL_VERSION } from '../src/net/protocol.js';
import WebSocket from 'ws';
import { writeFileSync } from 'node:fs';

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const URL_ = arg('url', 'ws://localhost:8787/mp');
const CLIENTS = Number(arg('clients', 100));
const SECONDS = Number(arg('seconds', 60));
const CROWD = Number(arg('crowd', 0.5)); // share of players gathered in one place
const JSON_OUT = arg('json', null);
const ORIGIN = arg('origin', null);
const metricsUrl = URL_.replace(/^ws/, 'http').replace(/\/mp$/, '/mp/metrics');
const [gx, gz] = String(arg('at', '20,8')).split(',').map(Number); // where the crowd gathers (default Trousdale Parkway, open ground)
const GATHER = { x: gx, z: gz };
const RATE = 15; // states a second, as a browser
const MODE = { walk: 0, ride: 1, droneUp: 2, drone: 3, droneDown: 4, droneVanish: 5 };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const r2 = (v) => Math.round(v * 100) / 100;

const totals = { corrections: {}, refusedSpawns: 0, errors: 0, appearancesSeen: 0, adds: 0, removes: 0, closed: {} };

function createBot(index, { crowd, does }) {
  const kind = crowd ? 'crowd' : 'spread';
  const bot = { index, kind, bytesIn: 0, bytesOut: 0, msgsIn: 0, msgsOut: 0, entries: 0, seen: new Set(), rtts: [], joined: false, spawned: false, corrections: 0, closedWith: null };
  const ws = new WebSocket(URL_, ORIGIN ? { headers: { Origin: ORIGIN } } : {});
  bot.ws = ws;
  const send = (m) => { if (ws.readyState !== 1) return; const text = JSON.stringify(m); bot.bytesOut += text.length; bot.msgsOut++; ws.send(text); };
  let s = null, ack = 0, q = 0, sc = 0, scSent = null, phase = { name: 'walk', until: 0 }, heading = Math.random() * Math.PI * 2, home = null;
  let spawnTries = 0, appearanceAt = performance.now() + 5000 + Math.random() * SECONDS * 800, timer = null, pinger = null;

  const joined = new Promise((resolve) => { bot.resolveJoin = resolve; });
  ws.on('open', () => send({ t: 'hello', v: PROTOCOL_VERSION, name: `Load ${index}` }));
  ws.on('close', (code) => { bot.closedWith = code; totals.closed[code] = (totals.closed[code] ?? 0) + 1; clearInterval(timer); clearInterval(pinger); bot.resolveJoin(false); });
  ws.on('error', () => { totals.errors++; });
  ws.on('message', (data) => {
    bot.bytesIn += data.length; bot.msgsIn++;
    const m = JSON.parse(data);
    if (m.t === 'welcome') { bot.joined = true; bot.nid = m.nid; requestSpawn(); pinger = setInterval(() => send({ t: 'ping', c: performance.now() }), 5000); }
    else if (m.t === 'spawned') {
      if (!m.ok) { totals.refusedSpawns++; if (++spawnTries < 20) setTimeout(requestSpawn, 600); return; }
      s = { x: m.x, y: m.y, z: m.z, h: m.h ?? 0, m: MODE.walk, g: 1, vy: 0, l: 0 }; home = { ...s };
      bot.spawned = true; bot.resolveJoin(true);
      timer = setInterval(step, 1000 / RATE);
    } else if (m.t === 'c') { // corrected: go back to where the server believes, and say so
      bot.corrections++; totals.corrections[m.why] = (totals.corrections[m.why] ?? 0) + 1;
      ack = m.id; Object.assign(s, { x: m.x, y: m.y, z: m.z, m: m.m, g: 1, vy: 0 }); sc = m.sc || 0; scSent = null;
      phase = { name: m.m === MODE.ride ? 'ride' : 'walk', until: performance.now() + 2000 };
    } else if (m.t === 'u') { bot.entries += m.e?.length ?? 0; }
    else if (m.t === 'add') { totals.adds += m.p?.length ?? 0; for (const p of m.p ?? []) { bot.seen.add(p.n); if (p.ap) totals.appearancesSeen++; } }
    else if (m.t === 'rm') { totals.removes += m.n.length; for (const n of m.n) bot.seen.delete(n); }
    else if (m.t === 'ap') totals.appearancesSeen++;
    else if (m.t === 'pong') bot.rtts.push(performance.now() - m.c);
  });

  function requestSpawn() {
    const a = Math.random() * Math.PI * 2, d = crowd ? Math.random() * 8 : 40 + Math.random() * 260;
    send({ t: 'spawn', r: spawnTries + 1, x: r2(GATHER.x + Math.sin(a) * d), z: r2(GATHER.z + Math.cos(a) * d), h: r2(a) });
  }

  // One state report, as a browser sends it
  function step() {
    const now = performance.now(), dt = 1 / RATE;
    if (now > phase.until) nextPhase(now);
    const p = phase.name;
    if (p === 'walk' || p === 'run' || p === 'jump') {
      const speed = p === 'run' ? 6 : 2.5;
      heading += (Math.random() - 0.5) * 0.3;
      if (Math.hypot(s.x - home.x, s.z - home.z) > (kind === 'crowd' ? 10 : 80)) heading = Math.atan2(-(home.x - s.x), -(home.z - s.z)); // stay in the gathering, or near home (on the map)
      s.x -= Math.sin(heading) * speed * dt; s.z -= Math.cos(heading) * speed * dt; s.h = heading;
      if (p === 'jump') { s.vy -= 9.8 * dt; s.y += s.vy * dt; if (s.y <= home.y) { s.y = home.y; s.vy = 0; s.g = 1; phase.until = 0; } else s.g = 0; }
      s.l = p === 'run' ? 0.4 : 0;
    } else if (p === 'summon') {
      sc = [r2(s.x + 1.2), s.y, r2(s.z), r2(s.h)]; phase.until = 0;
    } else if (p === 'mount') {
      s.x = sc[0]; s.z = sc[2]; s.m = MODE.ride; phase.until = Math.min(phase.until, now + 8000); phase.name = 'ride';
    } else if (p === 'ride') {
      heading += 0.05; s.x -= Math.sin(heading) * 8 * dt; s.z -= Math.cos(heading) * 8 * dt; s.h = heading; s.l = 0.2;
      sc = [r2(s.x), s.y, r2(s.z), r2(s.h)];
    } else if (p === 'dismount') { s.m = MODE.walk; s.x += 0.6; phase.until = 0; }
    else if (p === 'up') { s.m = MODE.droneUp; s.y += 6 * dt; if (s.y > home.y + 12) { s.m = MODE.drone; phase = { name: 'fly', until: now + 6000 }; } }
    else if (p === 'fly') { heading += 0.04; s.x -= Math.sin(heading) * 10 * dt; s.z -= Math.cos(heading) * 10 * dt; s.h = heading; }
    else if (p === 'down') { s.m = MODE.droneDown; s.y = Math.max(home.y, s.y - 8 * dt); if (s.y === home.y) { s.m = MODE.droneVanish; phase = { name: 'vanish', until: now + 400 }; } }
    else if (p === 'vanish') { /* the drone shrinks away */ }
    if (now > appearanceAt) { send({ t: 'newap' }); appearanceAt = Infinity; }
    const scChanged = JSON.stringify(sc) !== JSON.stringify(scSent);
    send({ t: 'st', q: ++q, x: r2(s.x), y: r2(s.y), z: r2(s.z), h: Math.round(s.h * 1000) / 1000, m: s.m, g: s.g, vy: r2(s.vy), l: s.l, ack, ...(scChanged ? { sc } : {}) });
    if (scChanged) scSent = sc;
  }

  function nextPhase(now) {
    const was = phase.name;
    const hold = (name, ms) => { phase = { name, until: now + ms }; };
    if (was === 'vanish') { s.m = MODE.walk; s.y = home.y; return hold('walk', 3000); }
    if (was === 'fly') return hold('down', 10000);
    if (was === 'summon') return hold('mount', 100);
    if (was === 'ride') return hold('dismount', 100);
    if (does === 'scooter' && s.m === MODE.walk && Math.random() < 0.5) return hold('summon', 100); // brought beside, then ridden
    if (does === 'drone' && s.m === MODE.walk && Math.random() < 0.4) return hold('up', 10000);
    const roll = Math.random();
    if (roll < 0.15 && s.g) { s.vy = 4.5; s.g = 0; return hold('jump', 2000); }
    return roll < 0.45 ? hold('run', 1500 + Math.random() * 2000) : hold('walk', 2000 + Math.random() * 4000);
  }

  bot.joined_ = joined;
  bot.stop = () => { clearInterval(timer); clearInterval(pinger); try { ws.close(1000); } catch { /* closed */ } };
  return bot;
}

async function metrics() {
  try { const r = await fetch(metricsUrl); return r.ok ? await r.json() : null; } catch { return null; }
}

// ---------- run ----------
// Where each plays (gathered or spread) and what they do besides walking (every fifth rides, the next flies)
const kinds = Array.from({ length: CLIENTS }, (_, i) => ({ crowd: i < CLIENTS * CROWD, does: i % 5 === 0 ? 'scooter' : i % 5 === 1 ? 'drone' : 'walk' }));
console.log(`load test: ${CLIENTS} players against ${URL_} for ${SECONDS} s (${kinds.filter((k) => k.crowd).length} gathered in one place; ${kinds.filter((k) => k.does === 'scooter').length} ride scooters, ${kinds.filter((k) => k.does === 'drone').length} fly drones)`);
const before = await metrics();
const bots = [];
const joinStarted = performance.now();
for (let i = 0; i < CLIENTS; i++) { bots.push(createBot(i, kinds[i])); await wait(20); } // a busy minute, not one instant
const results = await Promise.all(bots.map((b) => b.joined_));
const joinSeconds = (performance.now() - joinStarted) / 1000;
console.log(`  ${results.filter(Boolean).length} of ${CLIENTS} joined and were put down in ${joinSeconds.toFixed(1)} s`);

// One more than capacity: must be told the campus is full
let extraClosed = null;
{
  const extra = new WebSocket(URL_, ORIGIN ? { headers: { Origin: ORIGIN } } : {});
  extraClosed = await new Promise((resolve) => {
    extra.on('open', () => extra.send(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, name: 'One too many' })));
    extra.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'welcome') resolve('welcomed'); });
    extra.on('close', (code) => resolve(code));
    extra.on('error', () => {});
    setTimeout(() => resolve('timeout'), 5000);
  });
  extra.terminate();
}
console.log(`  one more player: ${extraClosed === 4001 ? 'refused, campus full (4001)' : `NOT refused as full (${extraClosed})`}`);

// Measure over the steady part
const samples = [];
const start = await metrics(), startAt = performance.now();
const byteMark = bots.map((b) => ({ in: b.bytesIn, out: b.bytesOut, msgs: b.msgsIn }));
for (let t = 0; t < SECONDS; t += 5) {
  await wait(5000);
  const m = await metrics();
  if (m) samples.push({ t: (performance.now() - startAt) / 1000, rss: m.process.rss, heap: m.process.heapUsed, cpu: m.process.cpuUserMs + m.process.cpuSystemMs, tick: m.tick, online: m.online });
  const last = samples.at(-1);
  if (last) process.stdout.write(`  ${Math.round(last.t)} s: ${last.online} online, rss ${(last.rss / 1048576).toFixed(0)} MB, heap ${(last.heap / 1048576).toFixed(0)} MB\n`);
}
const end = await metrics(), elapsed = (performance.now() - startAt) / 1000;

// ---------- report ----------
const per = bots.map((b, i) => ({ kind: b.kind, inKBs: (b.bytesIn - byteMark[i].in) / 1024 / elapsed, outKBs: (b.bytesOut - byteMark[i].out) / 1024 / elapsed, msgs: (b.msgsIn - byteMark[i].msgs) / elapsed, seen: b.seen.size, rtt: b.rtts.length ? Math.min(...b.rtts) : null, rttMax: b.rtts.length ? Math.max(...b.rtts) : null, corrections: b.corrections }));
const stat = (list) => { const v = list.filter((x) => x !== null).sort((a, b) => a - b); return { mean: v.reduce((a, b) => a + b, 0) / (v.length || 1), p50: v[Math.floor(v.length / 2)] ?? 0, max: v.at(-1) ?? 0 }; };
const crowdIn = stat(per.filter((p) => p.kind === 'crowd').map((p) => p.inKBs)), spreadIn = stat(per.filter((p) => p.kind !== 'crowd').map((p) => p.inKBs));
const report = {
  setup: { url: URL_, clients: CLIENTS, seconds: elapsed, crowd: CROWD, node: process.version },
  joined: results.filter(Boolean).length, joinSeconds, extraRefusedFull: extraClosed === 4001,
  perClient: {
    inKBs: stat(per.map((p) => p.inKBs)), inKBsCrowd: crowdIn, inKBsSpread: spreadIn, outKBs: stat(per.map((p) => p.outKBs)),
    msgsInPerSec: stat(per.map((p) => p.msgs)), playersSeenCrowd: stat(per.filter((p) => p.kind === 'crowd').map((p) => p.seen)),
    rttMs: stat(per.map((p) => p.rtt)), rttMaxMs: stat(per.map((p) => p.rttMax)),
  },
  corrections: totals.corrections, refusedSpawns: totals.refusedSpawns, socketErrors: totals.errors, closes: totals.closed,
  server: start && end ? {
    rssMB: { start: start.process.rss / 1048576, end: end.process.rss / 1048576, max: Math.max(...samples.map((s) => s.rss)) / 1048576 },
    heapMB: { end: end.process.heapUsed / 1048576, max: Math.max(...samples.map((s) => s.heap)) / 1048576 },
    cpuPercent: ((end.process.cpuUserMs + end.process.cpuSystemMs) - (start.process.cpuUserMs + start.process.cpuSystemMs)) / (elapsed * 10),
    tickMs: end.tick, msgsInPerSec: (end.msgsIn - start.msgsIn) / elapsed, msgsOutPerSec: (end.msgsOut - start.msgsOut) / elapsed,
    KBsOut: (end.bytesOut - start.bytesOut) / 1024 / elapsed, KBsIn: (end.bytesIn - start.bytesIn) / 1024 / elapsed,
    droppedUpdates: end.dropped - start.dropped, rssBeforeJoinsMB: before ? before.process.rss / 1048576 : null,
  } : null,
};
const f1 = (v) => (typeof v === 'number' ? v.toFixed(1) : v);
console.log('\nresults');
console.log(`  per player received: mean ${f1(report.perClient.inKBs.mean)} KB/s, most ${f1(report.perClient.inKBs.max)} KB/s (gathered: mean ${f1(crowdIn.mean)}, spread: mean ${f1(spreadIn.mean)}); sent ${f1(report.perClient.outKBs.mean)} KB/s`);
console.log(`  messages received a second: mean ${f1(report.perClient.msgsInPerSec.mean)}; players seen by each gathered player: ${f1(report.perClient.playersSeenCrowd.mean)}`);
console.log(`  round trip (best per player): median ${f1(report.perClient.rttMs.p50)} ms, worst ${f1(report.perClient.rttMaxMs.max)} ms`);
console.log(`  corrections: ${JSON.stringify(totals.corrections)}; spawns refused then retried: ${totals.refusedSpawns}; socket errors: ${totals.errors}`);
if (report.server) {
  const sv = report.server;
  console.log(`  server memory: rss ${f1(sv.rssBeforeJoinsMB)} MB before joins, ${f1(sv.rssMB.max)} MB at most with ${CLIENTS} players (heap ${f1(sv.heapMB.max)} MB)`);
  console.log(`  server CPU: ${f1(sv.cpuPercent)}% of one core; tick ${f1(sv.tickMs.mean)} ms mean, ${f1(sv.tickMs.p99)} ms p99, ${f1(sv.tickMs.max)} ms max`);
  console.log(`  server traffic: in ${f1(sv.KBsIn)} KB/s (${f1(sv.msgsInPerSec)} msgs/s), out ${f1(sv.KBsOut)} KB/s (${f1(sv.msgsOutPerSec)} msgs/s); movement updates skipped for slow clients: ${sv.droppedUpdates}`);
} else console.log('  (server metrics not available: run the server here, or with MP_METRICS=1)');
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(report, null, 2));
for (const b of bots) b.stop();
await wait(500);
const ok = report.joined === CLIENTS && report.extraRefusedFull;
process.exit(ok ? 0 : 1);
