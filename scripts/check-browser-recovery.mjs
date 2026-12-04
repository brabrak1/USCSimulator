// Checks, in a real browser driving the real game, that a correction from the
// multiplayer server is taken at once and then believed: one correction, no
// loop of refusals, no kick. Each case below used to end in "Disconnected by
// the server after too many refused messages" within a few seconds:
//   1. the server restarts (forgetting everything) while the player flies the drone, a scooter parked below
//   2. the connection drops and the player takes off before it is back
//   3. ...or lands before it is back
//   4. a drone reports a scooter the server does not have (it was summoned again beside a walker who was not there)
//   5. a correction while riding in a Coliseum tunnel (the scooter was put on the stands above)
//   6. ...and one for the scooter parked there
// Cases 4 to 6 seed the refusal that starts them (one implausible report); 1 to 3 are real restarts and drops.
// Runs its own campus server (on a free port, restarted for case 1); needs the dev server for the page:
//   npx vite --port 5288      (or set URL)
// and Playwright (PLAYWRIGHT_DIR, as for npm run check-browser).
// Run with: npm run check-browser-recovery [-- --verbose]
import { createRequire } from 'node:module';
import { startServer } from '../server/index.mjs';
import { MODE } from '../src/net/protocol.js';

const URL = process.env.URL ?? 'http://localhost:5288';
let chromium;
try {
  const require = createRequire(process.env.PLAYWRIGHT_DIR ? `${process.env.PLAYWRIGHT_DIR.replace(/\/$/, '')}/node_modules/` : import.meta.url);
  ({ chromium } = require('playwright'));
} catch {
  console.log('Playwright was not found: set PLAYWRIGHT_DIR to a folder whose node_modules has it. Browser checks skipped.');
  process.exit(0);
}
let failed = 0, count = 0;
const verbose = process.argv.includes('--verbose');
function check(name, ok, detail = '') {
  count++;
  if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } else if (verbose) console.log(`ok  ${name} ${detail}`);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, every = 100) { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await wait(every); } }

// The campus server: one secret across restarts, as in production (credentials survive a restart; sessions do not)
const ENV = { MP_HOST: '127.0.0.1', MP_WORLD: '0', MP_NPC: '0', MP_SECRET: 'recovery-check-'.padEnd(40, 'x') };
const logs = [];
let campus = await startServer({ ...ENV, MP_PORT: '0' }, { log: (line) => logs.push(line) });
const PORT = campus.port;
const refused = () => campus.game.metrics().refused;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errors = [];
// A new browser session (own guest) on this campus, put down at (x, z). Every correction it receives is recorded
// (after the game has applied it: with the mode and drone phase it left the player in).
async function join(name, x, z) {
  const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|ERR_CONNECTION|ERR_INTERNET|404/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  await page.goto(`${URL}/?debug&online&npc=0&time=12&server=${encodeURIComponent(`ws://127.0.0.1:${PORT}/mp`)}`);
  await page.waitForFunction(() => window.__debug && window.__debug.state === 'intro', null, { timeout: 300000, polling: 300 });
  await page.fill('.intro-name-input', name);
  await page.click('.intro-explore');
  await page.waitForFunction(() => window.__debug.state === 'choosing' && window.__debug.startMap.ready, null, { timeout: 120000, polling: 100 });
  await page.evaluate(([x, z]) => window.__debug.chooseStart(x, z), [x, z]);
  await page.waitForFunction(() => window.__debug.state === 'exploring', null, { timeout: 60000, polling: 100 });
  await page.evaluate(() => {
    const d = window.__debug;
    window.__cs = [];
    d.multiplayer.client.on('c', (c) => window.__cs.push({ why: c.why, m: c.m, y: c.y, sc: c.sc, mode: d.mode, phase: d.drone.phase, riding: d.walkControls.riding }));
  });
  const D = (fn, arg) => page.evaluate(fn, arg);
  return {
    page, context, D,
    corrections: () => D(() => window.__cs),
    status: () => D(() => window.__debug.multiplayer.status),
    state: () => D(() => { const s = window.__debug.localState(); return s && { ...s, phase: window.__debug.drone.phase, mode: window.__debug.mode }; }),
    drive: (input) => D((i) => window.__debug.drone.drive(i), input),
  };
}
// Drop the connection and keep it down (the game goes on, "Reconnecting…"), then let it come back
const goOffline = async (p) => { await p.context.setOffline(true); await p.D(() => window.__debug.multiplayer.client.simulateDrop()); await wait(200); };
const goOnline = async (p) => { await p.context.setOffline(false); return until(async () => (await p.status()) === 'online', 20000); };
const flyUp = async (p, ms = 2000) => { await p.D(() => window.__debug.enterDrone()); await wait(1000); await p.drive({ forward: 1, right: 0, up: 1, fast: false }); await wait(ms); await p.drive({ forward: 0, right: 0, up: 0, fast: false }); await wait(600); };
const near = (a, b, d = 0.05) => a && b && Math.hypot(a[0] - b[0], a[2] - b[2]) < d && Math.abs(a[1] - b[1]) < 0.3;

// ---------- 1: the server restarts while flying the drone, a scooter parked below ----------
{
  const P = await join('Restart', 160, 80);
  await wait(1000);
  await P.D(() => window.__debug.summonScooter()); await wait(600);
  await flyUp(P, 2500);
  const before = await P.state();
  check('1. (flying, with a scooter parked below)', before.m === MODE.drone && Array.isArray(before.sc) && before.y > 6, JSON.stringify(before));
  await campus.stop();
  campus = await startServer({ ...ENV, MP_PORT: String(PORT) }, { log: (line) => logs.push(line) });
  const back = await until(async () => (await P.status()) === 'online', 20000);
  await wait(3000); // the old loop got its kick in about 2 seconds
  const after = await P.state(), cs = await P.corrections();
  check('1. after a server restart the drone reconnects and stays connected', back && (await P.status()) === 'online', await P.status());
  check('1. ...with nothing refused and no correction', cs.length === 0 && refused() === 0, `${cs.length} corrections (${[...new Set(cs.map((c) => c.why))]}), ${refused()} refused`);
  check('1. ...still flying, its scooter still where it was parked', after.m === MODE.drone && after.phase === 'flying' && near(after.sc, before.sc), JSON.stringify({ sc: after.sc, was: before.sc }));
  await P.context.close();
}

// ---------- 2 and 3: a dropped connection, and a take-off or landing before it is back ----------
const Q = await join('Outage', 170, 85);
{
  await wait(1500);
  const refusedBefore = refused();
  await goOffline(Q);
  await flyUp(Q, 2500);
  check('2. (took off and flew while the connection was down)', (await Q.state()).phase === 'flying');
  const back = await goOnline(Q);
  await wait(3000);
  const cs = await Q.corrections(), s = await Q.state();
  check('2. took off during an outage: one correction on reconnecting, back to walking where the server had the player', back && cs.length === 1 && cs[0].why === 'resume' && cs[0].m === MODE.walk, JSON.stringify(cs.slice(0, 4)));
  check('2. ...walking at once (no landing glide, whose modes the server refused until the kick)', cs[0]?.mode === 'walk' && cs[0]?.phase === null && s.m === MODE.walk, JSON.stringify(cs[0]));
  check('2. ...nothing refused (a resume correction is no strike), still connected', refused() - refusedBefore === 0 && (await Q.status()) === 'online', `${refused() - refusedBefore} refused`);
}
{
  await flyUp(Q, 1500);
  await Q.D(() => { window.__cs.length = 0; });
  const refusedBefore = refused();
  await goOffline(Q);
  await Q.D(() => window.__debug.landDrone());
  check('3. (landed while the connection was down)', await until(async () => (await Q.state()).phase === null, 8000));
  const back = await goOnline(Q);
  await wait(3000);
  const cs = await Q.corrections(), s = await Q.state();
  check('3. landed during an outage: one correction, to flying where the server had the drone', back && cs.length === 1 && cs[0].m === MODE.drone, JSON.stringify(cs.slice(0, 4)));
  check('3. ...flying at once (no take-off, whose modes the server refused)', cs[0]?.phase === 'flying' && s.phase === 'flying' && s.m === MODE.drone, JSON.stringify({ c: cs[0], now: s.phase }));
  check('3. ...nothing refused, still connected', refused() - refusedBefore === 0 && (await Q.status()) === 'online', `${refused() - refusedBefore} refused`);
}

// ---------- 4: a drone reporting a scooter the server does not have ----------
{
  await Q.D(() => { window.__cs.length = 0; });
  const refusedBefore = refused();
  // Seeded: a scooter appears 40 m from the drone (as one summoned beside a walker left behind at the take-off)
  await Q.D(() => { const p = window.__debug.drone.position; window.__debug.scooter.ride.place(p.x + 40, p.z, 0); });
  await wait(2500);
  const cs = await Q.corrections(), s = await Q.state();
  check('4. a drone told it has no scooter takes it away (and does not summon one again): one correction', cs.length === 1 && cs[0].why === 'scooter' && cs[0].sc === 0, JSON.stringify(cs.slice(0, 4)));
  check('4. ...no scooter reported after it, still flying, still connected', s.sc === null && s.phase === 'flying' && refused() - refusedBefore === 1 && (await Q.status()) === 'online', JSON.stringify({ sc: s.sc, refused: refused() - refusedBefore }));
  await Q.context.close();
}

// ---------- 5 and 6: Coliseum tunnel: the stands are more than 14 m above its floor near the mouth ----------
{
  const T = await join('Tunnel', -400, 725.4);
  await T.D(() => window.__debug.walkControls.look(-Math.PI / 2, 0.2)); // facing east, into the tunnel
  await wait(400);
  await T.D(() => window.__debug.summonScooter()); await wait(600);
  await T.D(() => { const s = window.__debug.scooter.ride.state; window.__debug.walkControls.mover.teleport(s.x - 0.6, s.z); }); await wait(500);
  await T.D(() => window.__debug.scooter.interact()); await wait(300);
  await T.D(() => window.__debug.walkControls.drive({ forward: 1, steer: 0 }));
  await until(async () => (await T.state()).y < -1.2, 8000);
  await T.D(() => window.__debug.walkControls.drive({ forward: -1, steer: 0 }));
  await until(() => T.D(() => window.__debug.scooter.ride.speed <= 0.05), 3000, 50);
  await T.D(() => window.__debug.walkControls.drive({ forward: 0, steer: 0 }));
  await wait(800);
  const inside = await T.state();
  const above = await T.D(([x, z]) => window.__debug.campus.surfaces.heightAt(x, z, Infinity, 0.15), [inside.x, inside.z]);
  check('5. (riding, stopped in a Coliseum tunnel with the stands far above)', inside.m === MODE.ride && inside.y < -1 && above - inside.y > 14.5, JSON.stringify({ y: inside.y, above }));
  const refusedBefore = refused();
  // Seeded: one implausible report (the scooter 60 m on), refused and corrected back to the tunnel
  await T.D(() => { const r = window.__debug.scooter.ride; r.place(r.state.x + 60, r.state.z, r.heading, r.state.y); });
  await wait(2500);
  let cs = await T.corrections(), s = await T.state();
  check('5. a correction while riding in the tunnel keeps the rider on the tunnel floor (not on the stands)', cs.length === 1 && cs[0].m === MODE.ride && Math.abs(s.y - cs[0].y) < 0.3 && s.m === MODE.ride, JSON.stringify({ c: cs[0], y: s.y }));
  check('5. ...nothing else refused, still connected', refused() - refusedBefore === 1 && (await T.status()) === 'online', `${refused() - refusedBefore} refused`);
  // Off, the scooter parked in the tunnel; then seeded: it jumps 200 m (refused) and is put back
  await T.D(() => window.__debug.scooter.interact()); await wait(800);
  await T.D(() => { window.__cs.length = 0; });
  const parked = (await T.state()).sc;
  await T.D(() => { const r = window.__debug.scooter.ride; r.place(r.state.x, r.state.z + 200, r.heading, 0); });
  await wait(2500);
  cs = await T.corrections(); s = await T.state();
  check('6. a parked scooter put back by a correction stays on the tunnel floor', cs.length === 1 && cs[0].why === 'scooter' && near(s.sc, parked), JSON.stringify({ sc: s.sc, parked, c: cs[0] }));
  check('6. ...nothing else refused, still connected', refused() - refusedBefore === 2 && (await T.status()) === 'online', `${refused() - refusedBefore} refused`);
  await T.context.close();
}

check('no kicks on the campus server', !logs.some((l) => /kicked/.test(l)), logs.filter((l) => /kicked/.test(l)).join(' | '));
check('no errors in any browser', errors.length === 0, errors.slice(0, 5).join(' | '));
await browser.close();
await campus.stop();
console.log(`${count - failed} of ${count} browser recovery checks passed.`);
if (failed) process.exit(1);
