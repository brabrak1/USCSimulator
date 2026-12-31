// Checks multiplayer in real browsers: separate browser sessions (each its
// own storage, so each its own guest) on one campus, driving the real game.
// Needs the dev server with the multiplayer proxy and the multiplayer server:
//   npm run server            (port 8787)
//   npx vite --port 5288      (or set URL)
// and Playwright (PLAYWRIGHT_DIR, as for npm run check-browser).
// Run with: npm run check-browser-multiplayer [-- --verbose]
import { createRequire } from 'node:module';
import { WebSocket } from 'ws';

const URL = process.env.URL ?? 'http://localhost:5288';
const SERVER = process.env.MP_STATUS ?? 'http://localhost:8787';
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
const metrics = async () => (await fetch(`${SERVER}/mp/metrics`)).json();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errors = [];

// A new browser session (own storage) that joins as `name` and starts at (x, z)
async function join(name, x, z, { context = null, query = '' } = {}) {
  context ??= await browser.newContext({ viewport: { width: 1100, height: 700 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|ERR_CONNECTION|404/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  await page.goto(`${URL}/?debug&online&npc=40&time=12${query}`);
  await page.waitForFunction(() => window.__debug && window.__debug.state === 'intro', null, { timeout: 300000, polling: 300 });
  await page.fill('.intro-name-input', name);
  await page.click('.intro-explore');
  await page.waitForFunction(() => window.__debug.state === 'choosing' && window.__debug.startMap.ready, null, { timeout: 60000, polling: 100 });
  if (x !== null) await start(page, x, z);
  return { page, context, name, D: (fn, arg) => page.evaluate(fn, arg) };
}
async function start(page, x, z) {
  await page.evaluate(([x, z]) => window.__debug.chooseStart(x, z), [x, z]);
  await page.waitForFunction(() => window.__debug.state === 'exploring', null, { timeout: 60000, polling: 100 });
}
const me = (p) => p.D(() => ({ nid: window.__debug.multiplayer.nid, record: window.__debug.character.record, look: window.__debug.character.look, pos: { ...window.__debug.walkControls.position }, status: window.__debug.multiplayer.status }));
const seen = (p, nid) => p.D((n) => window.__debug.multiplayer.remotes.player(n), nid);
const sameLook = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Turn a player's view toward a point (forward is (-sin yaw, -cos yaw)), a little downward
const lookAt = (p, x, z) => p.D(([x, z]) => { const w = window.__debug.walkControls, at = w.position; w.look(Math.atan2(-(x - at.x), -(z - at.z)), 0.25); }, [x, z]);
const SHOTS = process.env.SHOTS ?? null; // a folder for screenshots of what each browser shows
const shot = async (p, label) => { if (SHOTS) await p.page.screenshot({ path: `${SHOTS}/${label}.png` }); };

// ---------- 1-3: two players join, see each other, each with their own look, seen the same by both ----------
const A = await join('Alice', 158, 77);
const B = await join('Bob', 161, 79);
await wait(2500);
let a = await me(A), b = await me(B);
await lookAt(A, b.pos.x, b.pos.z); await lookAt(B, a.pos.x, a.pos.z);
await wait(600);
await shot(A, '1-alice-sees-bob'); await shot(B, '1-bob-sees-alice');
let bSeesA = await seen(B, a.nid), aSeesB = await seen(A, b.nid);
check('1. two players join the same campus and see each other', bSeesA && aSeesB && bSeesA.figureVisible && aSeesB.figureVisible, JSON.stringify({ bSeesA: !!bSeesA, aSeesB: !!aSeesB }));
check('1. ...with readable name tags', await B.D(() => [...document.querySelectorAll('.mp-name')].some((e) => e.textContent === 'Alice')) && await A.D(() => [...document.querySelectorAll('.mp-name')].some((e) => e.textContent === 'Bob')));
check('2. the two players have different appearances', a.record && b.record && !sameLook(a.look, b.look));
check('3. Bob sees Alice exactly as Alice\'s own figure looks (same record, same built look)', sameLook(bSeesA.record, a.record) && sameLook(bSeesA.figureLook, a.look), `${bSeesA.record?.seed} vs ${a.record?.seed}`);
check('3. ...and Alice sees Bob as Bob looks', sameLook(aSeesB.record, b.record) && sameLook(aSeesB.figureLook, b.look));
check('the menu showed the online state and the HUD says online', await A.D(() => /Online · 2 on campus/.test(window.__debug.multiplayer.ui.text)));

// ---------- the campus students: the server runs them, so both players see the same ones ----------
const npc = (p) => p.D(() => { const r = window.__debug.talk.remote, at = window.__debug.walkControls.position; return r && { at: { x: at.x, z: at.z }, list: r.info().students, drawn: r.stats.shown }; });
{
  const [na, nb] = await Promise.all([npc(A), npc(B)]);
  check('students: both browsers draw the server\'s students, not their own', !!na && !!nb && na.list.length > 0 && nb.list.length > 0, `${na?.list.length} / ${nb?.list.length}`);
  if (na && nb) {
    const away = (s) => Math.hypot(s.x - na.at.x, s.z - na.at.z);
    const inA = new Map(na.list.filter((s) => away(s) < 150).map((s) => [s.n, s])), inB = new Map(nb.list.map((s) => [s.n, s]));
    const both = [...inA.keys()].filter((n) => inB.has(n));
    const gaps = both.map((n) => Math.hypot(inA.get(n).x - inB.get(n).x, inA.get(n).z - inB.get(n).z)).sort((p, q) => p - q);
    const sameState = both.filter((n) => inA.get(n).state === inB.get(n).state).length;
    check('students: the students around Alice are the ones Bob has too', inA.size > 0 && both.length === inA.size, `${both.length} of ${inA.size}`);
    check('students: ...in the same places (a walker\'s stride at most apart)', gaps.length > 0 && gaps[Math.floor(gaps.length / 2)] < 0.3 && gaps.at(-1) < 2.5, `median ${gaps[Math.floor(gaps.length / 2)]?.toFixed(2)} m, most ${gaps.at(-1)?.toFixed(2)} m, of ${gaps.length}`);
    check('students: ...doing the same things', both.length > 0 && sameState >= both.length * 0.9, `${sameState} of ${both.length}`);
  }
}

// ---------- 7: walking, running, jumping, scooter, drone, as others see them ----------
async function sample(p, nid, ms, every = 60) {
  const out = [];
  for (let t = 0; t < ms; t += every) { out.push(await p.page.evaluate((n) => { const p = window.__debug.multiplayer.remotes.player(n); return p && { ...p.pose, figure: p.figureVisible, drone: p.drone, scooter: p.scooterShown }; }, nid)); await wait(every); }
  return out.filter(Boolean);
}
await A.D(() => window.__debug.walkControls.drive({ x: 1, z: 0, speed: 3 }));
const walkView = await sample(B, a.nid, 1500);
await shot(B, '7-bob-sees-alice-walk');
await A.D(() => window.__debug.walkControls.drive({ x: 1, z: 0, speed: 8 }));
const runView = await sample(B, a.nid, 1200);
await A.D(() => window.__debug.walkControls.drive(null));
await wait(800);
const speedOf = (v) => (v.length > 2 ? Math.hypot(v.at(-1).x - v[0].x, v.at(-1).z - v[0].z) / ((v.length - 1) * 0.06 + v.length * 0.005) : 0);
check('7. walking is seen as walking (about 3 m/s)', speedOf(walkView) > 1.8 && speedOf(walkView) < 4, speedOf(walkView).toFixed(2));
check('7. running is seen as running (about 8 m/s)', speedOf(runView) > 5.5 && speedOf(runView) < 10, speedOf(runView).toFixed(2));
a = await me(A); bSeesA = await seen(B, a.nid);
check('no drift: once Alice stops, Bob sees her where she is (within 5 cm)', Math.hypot(bSeesA.pose.x - a.pos.x, bSeesA.pose.z - a.pos.z) < 0.05, Math.hypot(bSeesA.pose.x - a.pos.x, bSeesA.pose.z - a.pos.z).toFixed(3));
check('...facing the way she faces', Math.abs(Math.atan2(Math.sin(bSeesA.pose.h - (await A.D(() => window.__debug.character.group.rotation.y))), Math.cos(bSeesA.pose.h - (await A.D(() => window.__debug.character.group.rotation.y))))) < 0.01);
await A.D(() => window.__debug.walkControls.drive({ x: 0, z: 0, speed: 0, jump: true }));
const jumpView = await sample(B, a.nid, 1300, 40);
check('7. a jump is seen: off the ground, up, and back down', jumpView.some((v) => !v.g) && Math.max(...jumpView.map((v) => v.y)) > a.pos.y + 0.6 && jumpView.at(-1).g, `top ${Math.max(...jumpView.map((v) => v.y)).toFixed(2)}`);
await A.D(() => window.__debug.walkControls.drive(null));
// Scooter: summoned (seen parked), ridden (seen riding, moving), parked again
await A.D(() => window.__debug.summonScooter());
await wait(900);
bSeesA = await seen(B, a.nid);
check('7. a summoned scooter is seen by others, beside its owner', bSeesA.scooterShown && bSeesA.scooter && Math.hypot(bSeesA.scooter.x - a.pos.x, bSeesA.scooter.z - a.pos.z) < 9);
const mounted = await A.D(() => { const s = window.__debug.scooter.ride.state; window.__debug.walkControls.mover.teleport(s.x + 0.6, s.z); return window.__debug.scooter.interact(); });
await A.D(() => window.__debug.walkControls.drive({ forward: 1, steer: 0 }));
const rideView = await sample(B, a.nid, 1000);
await shot(B, '7-bob-sees-alice-ride');
rideView.push(...await sample(B, a.nid, 1200));
await A.D(() => window.__debug.walkControls.drive({ forward: 0, steer: 0 }));
await wait(2500);
check('7. riding is seen: the riding mode, moving, with the scooter under the rider', mounted && rideView.some((v) => v.m === 1) && speedOf(rideView.filter((v) => v.m === 1)) > 2 && rideView.filter((v) => v.m === 1).every((v) => v.scooter), `speed ${speedOf(rideView.filter((v) => v.m === 1)).toFixed(1)}`);
await A.D(() => { window.__debug.walkControls.drive(null); window.__debug.scooter.interact(); });
await wait(800);
bSeesA = await seen(B, a.nid);
const parked = await A.D(() => ({ ...window.__debug.scooter.ride.state }));
check('7. getting off is seen: walking again, the scooter parked where it stopped', bSeesA.pose.m === 0 && bSeesA.scooterShown && Math.hypot(bSeesA.scooter.x - parked.x, bSeesA.scooter.z - parked.z) < 0.05);
// Drone: take-off, flight, landing
await A.D(() => window.__debug.enterDrone());
const upView = await sample(B, a.nid, 900, 50);
await A.D(() => window.__debug.drone.drive({ forward: 1, right: 0, up: 1, fast: false }));
const flyView = await sample(B, a.nid, 1500);
await shot(B, '7-bob-sees-alice-drone');
await A.D(() => window.__debug.drone.drive({ forward: 0, right: 0, up: 0, fast: false }));
await wait(1200);
check('7. turning into the drone is seen (take-off, then the drone flying, the person gone)', upView.some((v) => v.m === 2) && flyView.some((v) => v.m === 3 && v.drone && !v.figure) && speedOf(flyView) > 3, `modes ${[...new Set([...upView, ...flyView].map((v) => v.m))]}`);
const landed = await A.D(() => window.__debug.landDrone());
const downView = await sample(B, a.nid, 3500, 60);
await A.D(() => window.__debug.drone.drive(null));
check('7. landing is seen: down, growing back, walking', landed && downView.some((v) => v.m === 4) && downView.at(-1).m === 0 && downView.at(-1).figure && !downView.at(-1).drone, `modes ${[...new Set(downView.map((v) => v.m))]}`);
a = await me(A);
check('no corrections were needed for any of this (the server believed every move)', (await A.D(() => window.__debug.multiplayer.client.correction)) === 0 && (await metrics()).corrections === 0, `client ${await A.D(() => window.__debug.multiplayer.client.correction)} server ${(await metrics()).corrections}`);

// ---------- 5: New appearance updates the avatar for everyone ----------
const oldRecord = a.record;
await A.page.click('.net-button');
await wait(1500);
a = await me(A); bSeesA = await seen(B, a.nid);
check('5. New appearance gives Alice a new look', a.record && !sameLook(a.record, oldRecord));
check('5. ...that Bob sees at once, built the same', sameLook(bSeesA.record, a.record) && sameLook(bSeesA.figureLook, a.look));
check('5. ...and saved in Alice\'s browser', sameLook(await A.D(() => window.__debug.multiplayer.store.appearance.record), a.record));

// ---------- 6: a late joiner gets the current state ----------
const C = await join('Cara', 159, 82);
await wait(2500);
const cSeesA = await seen(C, a.nid), cSeesB = await seen(C, b.nid);
a = await me(A); b = await me(B);
await lookAt(C, a.pos.x, a.pos.z); await wait(400); await shot(C, '6-cara-late');
check('6. a late joiner sees everyone already there', !!cSeesA && !!cSeesB && cSeesA.figureVisible && cSeesB.figureVisible);
check('6. ...with Alice\'s current (changed) appearance, her place and her parked scooter', sameLook(cSeesA.record, a.record) && Math.hypot(cSeesA.pose.x - a.pos.x, cSeesA.pose.z - a.pos.z) < 0.05 && cSeesA.scooterShown && Math.hypot(cSeesA.scooter.x - parked.x, cSeesA.scooter.z - parked.z) < 0.05);
const c = await me(C);
check('2. three players, three different appearances', new Set([a, b, c].map((p) => JSON.stringify(p.look))).size === 3);

// ---------- 10: a menu does not pause the shared clock ----------
await A.D(() => window.__debug.campus && document.querySelector('.hud-help') && window.__debug.clock && window.__debug.walkControls && window.__debug.drone && (window.__help = true));
await A.page.keyboard.press('Escape');
await wait(200);
const t0 = await A.D(() => ({ s: window.__debug.clock.seconds, open: !document.querySelector('.hud-help').hidden }));
await wait(2000);
const t1 = await A.D(() => window.__debug.clock.seconds);
const clocks = await Promise.all([A, B, C].map((p) => p.D(() => ({ s: window.__debug.clock.seconds, at: performance.timeOrigin + performance.now() }))));
const at = clocks[0].at, aligned = clocks.map((k) => k.s + ((at - k.at) / 1000) * 8);
check('10. with Alice\'s help menu open, the campus clock keeps running', t0.open && t1 - t0.s > 14 && t1 - t0.s < 18, `${(t1 - t0.s).toFixed(1)} campus s in 2 real s`);
check('10. ...and all three browsers show the same campus time (within 2 campus seconds)', Math.max(...aligned) - Math.min(...aligned) < 2, aligned.map((s) => s.toFixed(1)).join(' '));
await A.page.keyboard.press('Escape');

// ---------- 4: reloading keeps identity and appearance, without a duplicate ----------
const bBefore = await me(B);
await B.page.reload();
await B.page.waitForFunction(() => window.__debug && window.__debug.state === 'intro', null, { timeout: 300000, polling: 300 });
check('4. after a reload the name is remembered in the menu', (await B.page.inputValue('.intro-name-input')) === 'Bob');
await B.page.click('.intro-explore');
await B.page.waitForFunction(() => window.__debug.state === 'choosing' && window.__debug.startMap.ready, null, { timeout: 60000, polling: 100 });
check('4. ...the server still counts three players while Bob is back at the map (no duplicate)', (await metrics()).online === 3);
check('4. ...and others no longer see Bob on campus while he chooses a spot', !(await seen(A, bBefore.nid)));
await start(B.page, 163, 80);
await wait(2000);
b = await me(B);
const aSeesB2 = await seen(A, b.nid);
check('4. Bob comes back as the same player with the same appearance', b.nid === bBefore.nid && sameLook(b.record, bBefore.record) && sameLook(aSeesB2?.record, bBefore.record));
check('4. ...and there is still only one Bob', (await metrics()).online === 3 && (await A.D(() => window.__debug.multiplayer.remotes.nids.length)) === 2);

// ---------- 9: reconnecting restores one active player ----------
const aBefore = await me(A);
await A.D(() => window.__debug.multiplayer.client.simulateDrop());
await wait(300);
const during = await A.D(() => window.__debug.multiplayer.status);
await A.page.waitForFunction(() => window.__debug.multiplayer.status === 'online', null, { timeout: 15000, polling: 100 });
await wait(1500);
a = await me(A);
check('9. a dropped connection shows reconnecting, then comes back online by itself', during === 'reconnecting' && a.status === 'online', during);
check('9. ...as the same single player, where they were, with the same look', a.nid === aBefore.nid && sameLook(a.record, aBefore.record) && (await metrics()).online === 3 && (await A.D(() => window.__debug.multiplayer.client.welcome.resumed)));
const bSeesA3 = await seen(B, a.nid);
check('9. ...and others see one Alice again, in place', !!bSeesA3 && Math.hypot(bSeesA3.pose.x - a.pos.x, bSeesA3.pose.z - a.pos.z) < 0.1 && (await B.D(() => window.__debug.multiplayer.remotes.nids.length)) === 2);

// ---------- 8: disconnecting removes stale players and their scooter ----------
await C.D(() => window.__debug.summonScooter());
await wait(1200);
check('8. (Cara\'s scooter is seen by Alice)', (await seen(A, c.nid))?.scooterShown === true);
await C.context.close();
await wait(1500);
check('8. closing Cara\'s browser removes her, her figure and her scooter for the others', !(await seen(A, c.nid)) && !(await seen(B, c.nid)) && (await metrics()).online === 2);
// Each browser now draws exactly one other player, and only the scooters those players own (no leftover of Cara's)
const leftovers = (p) => p.D(() => { const r = window.__debug.multiplayer.remotes, info = r.info(); const owned = r.nids.filter((n) => r.player(n).scooter).length; return { players: info.players, scooters: info.scooters, owned, tags: info.tags }; });
const leftA = await leftovers(A), leftB = await leftovers(B);
check('8. ...with nothing of hers left drawn', [leftA, leftB].every((l) => l.players === 1 && l.scooters === l.owned && l.tags <= 1), JSON.stringify([leftA, leftB]));

// ---------- 11: the configured capacity, seen from a browser ----------
{
  const { startServer } = await import('../server/index.mjs');
  const { PROTOCOL_VERSION } = await import('../src/net/protocol.js');
  const small = await startServer({ MP_PORT: '0', MP_WORLD: '0', MP_NPC: '0', MP_CAPACITY: '2', MP_HOST: '127.0.0.1' }, { log: () => {} });
  const holders = [];
  for (let i = 0; i < 2; i++) {
    const ws = new WebSocket(`ws://127.0.0.1:${small.port}/mp`, { headers: { Origin: 'http://localhost:5288' } });
    await new Promise((r) => ws.on('open', r));
    const welcomed = new Promise((r) => ws.on('message', (d) => { if (JSON.parse(d).t === 'welcome') r(); }));
    ws.send(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, name: `Holder ${i}` }));
    await welcomed;
    const pings = setInterval(() => ws.send(JSON.stringify({ t: 'ping', c: 1 })), 5000); // a silent player is dropped, and the page can load slowly
    ws.on('close', () => clearInterval(pings));
    holders.push(ws);
  }
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  const page = await context.newPage();
  await page.goto(`${URL}/?debug&online&npc=0&server=ws://127.0.0.1:${small.port}/mp`);
  await page.waitForFunction(() => window.__debug && window.__debug.state === 'intro' && document.getElementById('intro').dataset.state === 'menu' && /full/i.test(document.querySelector('.intro-online').textContent), null, { timeout: 300000, polling: 300 });
  const menuSays = await page.textContent('.intro-online');
  await page.click('.intro-explore');
  await page.waitForFunction(() => document.getElementById('intro').dataset.state === 'neterror', null, { timeout: 15000, polling: 100 })
    .catch(async (error) => { console.log('intro state', await page.evaluate(() => [document.getElementById('intro').dataset.state, window.__debug.state, window.__debug.multiplayer?.status, window.__debug.multiplayer?.client.detail])); throw error; });
  const message = await page.textContent('.intro-error-text');
  check('11. a full campus is refused with a clear message and a way to try again or play offline', /full/i.test(message) && await page.isVisible('.intro-net-retry') && await page.isVisible('.intro-net-offline'), message);
  check('11. ...and the menu already said so', /full/i.test(menuSays), menuSays);
  holders[0].close();
  await wait(500);
  await page.click('.intro-net-retry');
  await page.waitForFunction(() => window.__debug.state === 'choosing', null, { timeout: 15000, polling: 100 });
  check('11. once someone leaves, trying again gets in', (await page.evaluate(() => window.__debug.multiplayer.status)) === 'online');
  await context.close();
  for (const ws of holders) ws.close();
  await small.stop();
}

// ---------- offline mode still works as before ----------
{
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  const page = await context.newPage();
  await page.goto(`${URL}/?npc=0&time=12`);
  await page.waitForFunction(() => document.getElementById('intro').dataset.state === 'menu', null, { timeout: 300000, polling: 300 });
  await page.click('.intro-offline');
  await page.waitForFunction(() => document.querySelector('.start-map') && getComputedStyle(document.querySelector('.start-map')).opacity === '1', null, { timeout: 30000, polling: 100 });
  check('"Play offline" goes to the starting map without joining', (await metrics()).online === 2);
  await context.close();
}

// ---------- asking one of the server's students ----------
{
  const seen = await npc(A);
  const pick = seen?.list.filter((s) => s.state === 'seated').sort((p, q) => Math.hypot(p.x - seen.at.x, p.z - seen.at.z) - Math.hypot(q.x - seen.at.x, q.z - seen.at.z))[0];
  if (!pick) check('students: someone seated to ask', false, `${seen?.list.length} students`);
  else {
    const D = await join('Dee', pick.x + 1.6, pick.z);
    await wait(2500);
    const target = await D.D((n) => { const a = window.__debug.talk.remote.student(n); return a && { x: a.body.x, z: a.body.z, state: a.state }; }, pick.n);
    const at = await D.D(() => ({ ...window.__debug.walkControls.position }));
    if (target) await lookAt(D, target.x, target.z);
    let asked = false;
    for (let i = 0; i < 20 && !asked; i++) { await wait(150); asked = await D.D(() => window.__debug.talk.ask()); }
    await wait(1200);
    const said = await D.D(() => { const v = window.__debug.talk.conversation.view(); return v.bubble && { text: v.bubble.text, n: v.bubble.agent.number }; });
    await shot(D, 'students-dee-asks');
    check('students: asking one gets the server\'s answer in the bubble', asked && !!said && said.text !== '…' && said.text.length > 3, JSON.stringify({ asked, said, target, at: { x: at.x, z: at.z } }));
    await D.context.close();
  }
}

check('no errors in any browser', errors.length === 0, errors.slice(0, 5).join(' | '));
await browser.close();
console.log(`${count - failed} of ${count} browser multiplayer checks passed.`);
if (failed) process.exit(1);
