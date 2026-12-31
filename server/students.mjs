// The campus students (NPCs), run once on the server, so every player sees the
// same students in the same places doing the same things. The students are the
// game's own (src/npc/population.js: the same seed, schedules, routes, seats
// and walking), run on the shared campus clock with no drawing, for everyone at
// once: detail is spent near any player, and students keep their distance from
// every player. Browsers only draw them (src/multiplayer/remote-students.js).
//
// What each browser hears about (forViewer): students outdoors within
// NET.students.far meters of its player (droneFar from the drone, which sees
// far crowds), nearer ones more often, at most maxSent of them, and only when
// something changed (a seated student costs nothing until they get up).
// Asking a student where they are going is answered here, so the student stops
// and turns for everyone, not only for the one who asked.
//
// Nothing here knows about connections: game.mjs hands in the players on campus
// each broadcast. The students go on whether or not anyone is connected.
import { NET } from '../src/net/settings.js';
import { encodeStudent } from '../src/net/protocol.js';
import { createGrid } from './interest.mjs';

const TALKABLE = new Set(['walking', 'standing', 'seated', 'blocked', 'resting']);
const round = (v) => Math.round(v * 100) / 100;
const ASK_SLACK = 1.5; // meters beyond the game's reach still accepted (the asker's place is a little behind)

// count: how many students; campusNow(): campus seconds (the shared clock); rate: campus seconds per real second
export async function createServerStudents({ count, campusNow, rate, log = () => {}, settings = NET.students, campusFile = undefined }) {
  const started = performance.now();
  const { loadCampus, readNavigationData } = await import('./campus-data.mjs');
  let world;
  try { world = await loadCampus(campusFile); } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    log('campus data not found (npm run spawn-grid makes it): building the full campus world for the students instead');
    const { loadWorld } = await import('../scripts/nav/world.mjs');
    const fetchBefore = globalThis.fetch;
    try { world = await loadWorld(); } finally { if (fetchBefore) globalThis.fetch = fetchBefore; }
  }
  const { createNavigation } = await import('../src/nav/navigation.js');
  const { createPopulation } = await import('../src/npc/population.js');
  const { furnitureSeats } = await import('../src/furniture.js');
  const { NPC } = await import('../src/config.js');
  const navigation = createNavigation(readNavigationData());
  const seatList = furnitureSeats();
  const seatIndex = new Map(seatList.map((seat, i) => [seat.id, i]));
  const population = createPopulation({ world: { collision: world.collision, surfaces: world.surfaces, bounds: world.bounds }, navigation, count, makeCharacter: null, settings: { ...NPC, rate }, seats: seatList });
  population.spawn({ time: campusNow() });
  const byNumber = new Map(population.students.map((s) => [s.agent.number, s]));
  log(`campus students: ${population.students.length} placed in ${Math.round(performance.now() - started)} ms`);

  const grid = createGrid(50);
  const texts = new Map(); // number -> this broadcast's entry as JSON (made once, for every browser that hears it)
  const talks = new Map(); // player id -> { agent, until }: a student listening to a player
  const REMEMBER = 75 * 60; // campus seconds a student who went in is told about
  let entered = [], entries = 0; // who went in where: { seq, b, who: [number, x, z, campus time, pace] }
  const outdoors = new Set(); // who was outdoors at the last broadcast
  let stepMs = 0, steps = 0;

  // One broadcast: the students move on. players: [{ id, x, y, z }] on campus (on foot or riding)
  function step(dt, players) {
    const t = performance.now();
    const time = campusNow();
    for (const [id, talk] of talks) {
      const p = players.find((q) => q.id === id);
      if (!p || Math.hypot(talk.agent.body.x - p.x, talk.agent.body.z - p.z) > NPC.talk.walkAway || t / 1000 > talk.until || talk.agent.hidden) { talk.agent.stopListening(time); talks.delete(id); }
      else talk.agent.listen(p, time); // keeps facing the one who asked
    }
    population.update(dt, { players, time, rate });
    texts.clear();
    for (const s of population.students) {
      const a = s.agent;
      if (a.hidden || a.state === 'gone') {
        grid.remove(a.number);
        if (outdoors.delete(a.number) && a.state === 'inside' && a.here?.type === 'building') entered.push({ seq: ++entries, b: a.here.id, who: [a.number, round(a.body.x), round(a.body.z), Math.round(time), round(a.pace)] });
      } else { grid.set(a.number, a.body.x, a.body.z); outdoors.add(a.number); }
    }
    if (entered.length && Math.abs(time - entered[0].who[3]) > REMEMBER) entered = entered.filter((e) => Math.abs(time - e.who[3]) <= REMEMBER);
    stepMs += performance.now() - t; steps++;
  }

  function textOf(student) {
    const a = student.agent;
    let text = texts.get(a.number);
    if (text === undefined) {
      const seat = a.state === 'seated' || a.state === 'sitting' || a.state === 'rising' ? (a.here?.seat ?? a.seat) : null;
      texts.set(a.number, text = JSON.stringify(encodeStudent(a.number, a.body, a.heading, a.state, a.activity, seat ? seatIndex.get(seat.id) ?? -1 : -1)));
    }
    return text;
  }

  // What one browser should be told this broadcast. view: Map number -> the entry last sent (kept per player);
  // (x, z): its player; drone: flying (sees farther). -> { updates: [JSON], removed: [number], added }
  const candidates = [];
  function forViewer(view, x, z, drone, tick) {
    const far = drone ? settings.droneFar : settings.far, reach = far + settings.leaveMargin;
    candidates.length = 0;
    grid.near(x, z, reach, (n) => {
      const s = byNumber.get(n);
      if (!s) return;
      const d = Math.hypot(s.agent.body.x - x, s.agent.body.z - z);
      if (d <= far || (d <= reach && view.has(n))) candidates.push({ s, n, d });
    });
    candidates.sort((a, b) => a.d - b.d);
    if (candidates.length > settings.maxSent) candidates.length = settings.maxSent;
    const removed = [];
    if (view.size) {
      const kept = new Set(candidates.map((c) => c.n));
      for (const n of view.keys()) if (!kept.has(n)) { removed.push(n); view.delete(n); }
    }
    const updates = [];
    let added = 0;
    for (const { s, n, d } of candidates) {
      const text = textOf(s), sent = view.get(n);
      if (sent === text) continue; // nothing changed
      if (sent !== undefined) {
        const band = d <= settings.near ? 0 : d <= settings.mid ? 1 : d <= settings.far ? 2 : 3;
        if ((tick + n) % settings.every[band]) continue;
      } else added++;
      updates.push(text);
      view.set(n, text);
    }
    return { updates, removed, added };
  }

  // Who went into building b lately, after entry number `after`. -> { list: [[number, x, z, campus time, pace]], last }
  const wentIn = (b, after = 0) => ({ list: after >= entries ? [] : entered.filter((e) => e.seq > after && e.b === b).map((e) => e.who), last: entries });

  // A player asks student n where they are going. player: { id, x, y, z } (the server's place for them)
  // -> { ok: true, text, kind } or { ok: false, why }
  function ask(player, n) {
    const s = byNumber.get(n), a = s?.agent;
    if (!a) return { ok: false, why: 'unknown' };
    if (a.hidden || !TALKABLE.has(a.state)) return { ok: false, why: 'busy' };
    if (Math.hypot(a.body.x - player.x, a.body.z - player.z) > NPC.talk.reach + ASK_SLACK || Math.abs(a.body.y - player.y) > 1.5) return { ok: false, why: 'far' };
    release(player.id);
    a.listen(player, campusNow());
    talks.set(player.id, { agent: a, until: performance.now() / 1000 + NPC.talk.longest });
    return { ok: true, ...population.describe(a) };
  }
  // A player left or went back to the starting map: whoever they were talking to carries on
  function release(id) {
    const talk = talks.get(id);
    if (talk) { talk.agent.stopListening(campusNow()); talks.delete(id); }
  }

  return {
    step, forViewer, wentIn, ask, release,
    get count() { return population.students.length; },
    get population() { return population; },
    // For the metrics page and the checks
    info() {
      const outdoors = grid.size;
      const info = { count: population.students.length, outdoors, talking: talks.size, stepMs: steps ? stepMs / steps : 0 };
      stepMs = 0; steps = 0;
      return info;
    },
    student: (n) => byNumber.get(n)?.agent ?? null,
  };
}
