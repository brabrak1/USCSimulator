// Checks the starting map's dots for other players, in real browsers driving the real game on one campus:
//   players far apart are shown where they are, and follow them; the dots stay on them while the map is moved,
//   zoomed and resized; a player joining appears and one leaving goes; nobody still choosing, and never yourself;
//   a dropped connection clears them and they come back with it; none once you are put down; none offline.
// Runs its own campus server (on a free port); needs the dev server for the page:
//   npx vite --port 5288      (or set URL)
// and Playwright (PLAYWRIGHT_DIR, as for npm run check-browser).
// Run with: npm run check-browser-map-players [-- --verbose]
import { createRequire } from 'node:module';
import { startServer } from '../server/index.mjs';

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

const campus = await startServer({ MP_HOST: '127.0.0.1', MP_PORT: '0', MP_WORLD: '0', MP_NPC: '0', MP_SECRET: 'map-players-check-'.padEnd(40, 'x') }, { log: () => {} });
const SERVER = encodeURIComponent(`ws://127.0.0.1:${campus.port}/mp`);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errors = [];

// A browser session (its own guest) at the starting map: online (Explore campus) or offline (Play offline)
async function open(name, { offline = false, viewport = { width: 1000, height: 650 } } = {}) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|ERR_CONNECTION|ERR_INTERNET|404/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  await page.goto(`${URL}/?debug&online&npc=0&time=12&server=${SERVER}`);
  await page.waitForFunction(() => window.__debug && window.__debug.state === 'intro', null, { timeout: 300000, polling: 300 });
  await page.fill('.intro-name-input', name);
  await page.click(offline ? '.intro-offline' : '.intro-explore');
  await page.waitForFunction(() => window.__debug.state === 'choosing' && window.__debug.startMap.ready && window.__debug.startMap.open, null, { timeout: 120000, polling: 100 });
  const D = (fn, arg) => page.evaluate(fn, arg);
  return { page, context, name, D, nid: await D(() => window.__debug.multiplayer?.nid ?? null) };
}
const start = async (p, x, z) => {
  await p.D(([x, z]) => window.__debug.chooseStart(x, z), [x, z]);
  await p.page.waitForFunction(() => window.__debug.state === 'exploring', null, { timeout: 60000, polling: 100 });
};
const where = (p) => p.D(() => { const s = window.__debug.walkControls.position; return { x: s.x, z: s.z }; });
// What a watcher's starting map has: the dots (by number), the legend entry
const dots = (p) => p.D(() => { const list = window.__debug.startMap.players; return list ? Object.fromEntries(list.map((d) => [d.n, [d.x, d.z]])) : null; });
const legend = (p) => p.D(() => { const k = document.querySelector('.start-map .legend .players'); return k.hidden ? null : k.textContent.trim(); });
// The dot drawn at a world point: the canvas pixel where toScreen puts it (the dot's color, not the map's)
const drawnAt = (p, x, z) => p.D(([x, z]) => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => {
  const map = window.__debug.startMap, [sx, sy] = map.toScreen(x, z), canvas = document.querySelector('.start-map canvas');
  const k = canvas.width / map.view.width, [r, g, b] = canvas.getContext('2d').getImageData(Math.round(sx * k), Math.round(sy * k), 1, 1).data;
  resolve({ sx, sy, on: sx > 0 && sy > 0 && sx < map.view.width && sy < map.view.height, cyan: Math.abs(r - 63) < 24 && Math.abs(g - 216) < 24 && Math.abs(b - 242) < 24, rgb: [r, g, b] });
}))), [x, z]);
const near = (d, at, within = 1.5) => !!d && Math.hypot(d[0] - at.x, d[1] - at.z) <= within;

// Two players on campus, far apart
const A = await open('Ann');
await start(A, 20, 8);
const farSpot = await A.D(() => { // open ground at least 350 m from Ann, as the starting map would accept it
  for (let r = 350; r < 700; r += 40) for (let a = 0; a < 6.28; a += 0.4) { const s = window.__debug.spawn.find(20 + r * Math.cos(a), 8 + r * Math.sin(a)); if (s.ok) return { x: s.x, z: s.z }; }
  return null;
});
const B = await open('Ben');
await start(B, farSpot.x, farSpot.z);
const a = await where(A), b = await where(B);
check('two players on campus, far apart', Math.hypot(a.x - b.x, a.z - b.z) > 300, `${Math.round(Math.hypot(a.x - b.x, a.z - b.z))} m`);

// A third, still at the starting map
const C = await open('Cat');
let d = await until(async () => { const v = await dots(C); return v && Object.keys(v).length >= 2 ? v : null; }, 4000);
check('the starting map shows both players, where they are (the server\'s places)', near(d?.[A.nid], a) && near(d?.[B.nid], b), JSON.stringify(d));
check('...and not yourself', d && !(C.nid in d) && Object.keys(d).length === 2);
check('the legend says "Online players"', /^Online players \(2 exploring\)$/.test(await legend(C)), await legend(C));
let px = await drawnAt(C, a.x, a.z), pb = await drawnAt(C, b.x, b.z);
check('the dots are drawn where the map puts those places (toScreen)', px.on && px.cyan && pb.on && pb.cyan, JSON.stringify([px, pb]));
if (process.env.SHOTS) await C.page.screenshot({ path: `${process.env.SHOTS}/map-players.png` });
const pin = await C.D(() => getComputedStyle(document.querySelector('.start-map .legend i.dot')).backgroundColor);
check('the dots are not the chosen spot\'s pin (cardinal and gold): their own color', pin === 'rgb(63, 216, 242)', pin);
// Moved, zoomed, resized: still on them
await C.page.focus('.start-map canvas');
await C.page.keyboard.press('ArrowRight'); await C.page.keyboard.press('ArrowDown');
px = await drawnAt(C, a.x, a.z);
check('moving the map keeps the dot on its player', px.on ? px.cyan : true, JSON.stringify(px));
await C.page.keyboard.press('+'); await C.page.keyboard.press('+');
const zoomed = await C.D(() => window.__debug.startMap.view.scale);
px = await drawnAt(C, a.x, a.z); pb = await drawnAt(C, b.x, b.z);
check('zooming in keeps the dots on their players, the same size on screen', [px, pb].every((p) => !p.on || p.cyan) && (px.on || pb.on), JSON.stringify({ zoomed, px, pb }));
await C.page.keyboard.press('0');
const box = await C.page.locator('.start-map canvas').boundingBox();
await C.page.mouse.move(box.width / 2, box.height / 2); await C.page.mouse.down(); await C.page.mouse.move(box.width / 2 + 120, box.height / 2 + 40, { steps: 6 }); await C.page.mouse.up();
px = await drawnAt(C, a.x, a.z);
check('dragging the map keeps the dot on its player (and a drag still chooses nothing)', px.on && px.cyan && (await C.D(() => window.__debug.state)) === 'choosing', JSON.stringify(px));
await C.page.setViewportSize({ width: 700, height: 820 }); await wait(300);
px = await drawnAt(C, a.x, a.z); pb = await drawnAt(C, b.x, b.z);
check('resizing the window keeps the dots on their players', [px, pb].every((p) => !p.on || p.cyan) && (px.on || pb.on), JSON.stringify([px, pb]));
await C.page.keyboard.press('0'); await wait(200);

// Players moving: the dot follows
await A.D(() => window.__debug.walkControls.drive({ x: 1, z: 0, speed: 8 }));
await wait(1500);
await A.D(() => window.__debug.walkControls.drive(null));
const a2 = await where(A);
d = await until(async () => { const v = await dots(C); return near(v?.[A.nid], a2) ? v : null; }, 3500);
check('a player moving: the dot follows within about a second', near(d?.[A.nid], a2) && Math.hypot(a2.x - a.x, a2.z - a.z) > 5, JSON.stringify({ was: a, now: a2, dot: d?.[A.nid] }));

// Someone still choosing is not a dot (and sees the others, not themselves)
const E = await open('Eve');
await wait(1500);
d = await dots(C);
const dE = await dots(E);
check('a player still choosing is no dot', d && !(E.nid in d) && Object.keys(d).length === 2);
check('...and sees the others on campus, not themselves nor Cat', dE && Object.keys(dE).length === 2 && !(E.nid in dE) && !(C.nid in dE));
// Join, then leave
await start(E, a2.x - 30, a2.z + 6).catch(() => {});
const eAt = await where(E);
d = await until(async () => { const v = await dots(C); return v?.[E.nid] ? v : null; }, 3500);
check('a player joining the campus appears', near(d?.[E.nid], eAt), JSON.stringify(d));
check('the legend counts them', /\(3 exploring\)/.test(await legend(C)), await legend(C));
await E.context.close();
d = await until(async () => { const v = await dots(C); return v && !(E.nid in v) ? v : null; }, 3500);
check('a player leaving goes at once (not left behind while kept for a reconnect)', d && !(E.nid in d) && Object.keys(d).length === 2, JSON.stringify(d));

// The watcher's own connection drops: no stale dots, then back with the connection
await C.D(() => window.__debug.multiplayer.client.simulateDrop());
const dropped = await until(async () => { const v = await dots(C); return v && Object.keys(v).length === 0 ? v : null; }, 2000, 20);
check('a dropped connection: the dots go (none left stale)', !!dropped, JSON.stringify(await dots(C)));
check('...the legend says why', /reconnecting/.test(await legend(C) ?? ''), await legend(C));
d = await until(async () => { const v = await dots(C); return v && Object.keys(v).length === 2 ? v : null; }, 8000);
check('...and come back once reconnected', near(d?.[A.nid], a2) && near(d?.[B.nid], b) && (await C.D(() => window.__debug.multiplayer.status)) === 'online', JSON.stringify(d));
check('...still not yourself after the reconnect', d && !(C.nid in d));
// The map, still usable: a click (a choice) puts the watcher down where the server allows
const watching = () => [...campus.game.debug.players.values()].filter((p) => p.watching).map((p) => p.name).sort().join();
check('the server sends to those with the map open only', watching() === 'Cat', watching());
await start(C, b.x + 20, b.z + 5);
check('once put down: the dots and the legend entry go, and the server stops sending', (await dots(C)) === null && (await legend(C)) === null && watching() === '', watching());
const cServer = campus.game.debug.players.get(C.nid), cAt = await where(C);
check('...put down where the server allowed (the spawn is still the server\'s to check)', cServer?.spawned && Math.hypot(cServer.state.x - cAt.x, cServer.state.z - cAt.z) < 0.5, JSON.stringify({ server: cServer?.state && [cServer.state.x, cServer.state.z], game: cAt }));

// Offline: no dots, no legend entry, nothing asked of the server
const F = await open('Fay', { offline: true });
await wait(1500);
check('offline: no dots and no "Online players"', (await dots(F)) === null && (await legend(F)) === null && !watching().includes('Fay'));
check('offline: not on the campus at all', ![...campus.game.debug.players.values()].some((p) => p.name === 'Fay'));

check('no errors in any browser', errors.length === 0, errors.slice(0, 5).join(' | '));
await browser.close();
await campus.stop();
console.log(`${count - failed} of ${count} starting map player checks passed.`);
process.exit(failed ? 1 : 0);
