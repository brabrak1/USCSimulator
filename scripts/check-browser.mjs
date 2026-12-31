// Checks the real game in a browser: the start of play (no flash of the
// opening screen after choosing a spot, at normal speed and with the CPU
// slowed six times; repeated and invalid clicks) and the drone turning back
// into a walker in many situations. Needs the dev server (npm run dev) and
// Playwright, which is not a dependency of the game: point PLAYWRIGHT_DIR at
// a folder whose node_modules has it, or install it where Node can find it.
// Run with: npm run check-browser   (URL=http://localhost:5199 by default)
import { createRequire } from 'node:module';

const URL = process.env.URL ?? 'http://localhost:5199';
let chromium;
try {
  const require = createRequire(process.env.PLAYWRIGHT_DIR ? `${process.env.PLAYWRIGHT_DIR.replace(/\/$/, '')}/node_modules/` : import.meta.url);
  ({ chromium } = require('playwright'));
} catch {
  console.log('Playwright was not found: set PLAYWRIGHT_DIR to a folder whose node_modules has it. Browser checks skipped.');
  process.exit(0);
}

let failed = 0, count = 0;
function check(name, ok, detail = '') {
  count++;
  if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } else if (process.argv.includes('--verbose')) console.log(`ok  ${name} ${detail}`);
}
const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errors = [];

async function open({ slow = 1, npc = 30 } = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${URL}/?debug&npc=${npc}&time=12`);
  await page.waitForFunction(() => window.__debug && window.__debug.state === 'intro', null, { timeout: 300000, polling: 500 });
  if (slow > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slow });
  await page.click('.intro-explore');
  await page.waitForFunction(() => window.__debug.state === 'choosing' && window.__debug.startMap.ready, null, { timeout: 120000, polling: 200 });
  return page;
}

// ---------- the start of play ----------
for (const slow of [1, 6]) {
  const page = await open({ slow });
  const D = (fn, arg) => page.evaluate(fn, arg);
  const gone = await page.waitForFunction(() => window.__debug.intro.state === 'gone', null, { timeout: 15000, polling: 50 }).then(() => true, () => false);
  check(`(${slow}x CPU) the opening screen is removed once the starting map covers the screen`, gone);
  // Every frame from here: how much of the opening menu shows, how much the map covers, where the camera is
  await D(() => {
    const seen = (el) => { let o = 1; for (let e = el; e && e !== document; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || e.hidden) return 0; o *= +cs.opacity; } return o; };
    window.__frames = [];
    const t0 = performance.now();
    const tick = () => {
      // Covered: by the starting map, or (before it is fully in) by the opening screen's dark fade under it
      const map = Math.max(seen(document.querySelector('.start-map')), seen(document.querySelector('.intro-fade'))), menu = Math.max(seen(document.querySelector('.intro-menu')), seen(document.querySelector('.intro-title')));
      const c = window.__debug.camera.position;
      window.__frames.push({ map, menu, x: c.x, z: c.z, state: window.__debug.state });
      if (performance.now() - t0 < 6000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const toScreen = (x, z) => D(([x, z]) => window.__debug.startMap.toScreen(x, z), [x, z]);
  // An invalid click first (inside Doheny Library), then a good spot clicked three times quickly
  let [sx, sy] = await toScreen(158, 44);
  await page.mouse.click(sx, sy); await page.waitForTimeout(300);
  check(`(${slow}x CPU) an invalid spot is refused and the map stays`, await D(() => window.__debug.state === 'choosing' && /inside/i.test(window.__debug.startMap.toastText)));
  [sx, sy] = await toScreen(158, 77);
  for (let i = 0; i < 3; i++) { await page.mouse.click(sx, sy); await page.waitForTimeout(30); }
  await page.waitForFunction(() => window.__debug.state === 'exploring', null, { timeout: 60000, polling: 50 });
  await page.waitForTimeout(6200);
  const frames = await D(() => window.__frames);
  const showing = Math.max(...frames.map((f) => f.menu * (1 - f.map)));
  const early = frames.filter((f) => f.map < 0.999 && Math.hypot(f.x - 158, f.z - 77) > 10).length;
  const after = await D(() => ({ count: window.__debug.deployment.count, explored: window.__debug.exploredFor, banner: window.__debug.scooter.ui.bannerShown, x: window.__debug.walkControls.position.x, z: window.__debug.walkControls.position.z }));
  check(`(${slow}x CPU) the opening menu never shows after choosing a spot`, showing === 0, `most ${showing}`);
  check(`(${slow}x CPU) the world is never uncovered before the camera is at the spot`, early === 0, `${early} frames`);
  check(`(${slow}x CPU) three clicks, one deployment, at the spot`, after.count === 1 && Math.hypot(after.x - 158, after.z - 77) < 0.5, JSON.stringify(after));
  check(`(${slow}x CPU) the scooter message starts with play`, after.banner && after.explored < 7, JSON.stringify(after));
  await page.close();
}

// ---------- the drone back to a walker ----------
{
  const page = await open();
  const D = (fn, arg) => page.evaluate(fn, arg);
  await D(() => window.__debug.chooseStart(158, 77));
  await page.waitForFunction(() => window.__debug.state === 'exploring', null, { timeout: 30000, polling: 50 });
  await page.waitForTimeout(300);
  // What a landing left behind: walking, standing still on good ground, one of everything, the right things shown
  const status = () => D(() => {
    const d = window.__debug, w = d.walkControls, p = w.position, c = d.campus;
    let drones = 0, scooters = 0; d.scene.traverse((o) => { if (o.name === 'drone') drones++; if (o.name === 'scooter') scooters++; });
    const head = c.surfaces.ceilingAbove(p.x, p.z, p.y + 0.05) ?? Infinity;
    return {
      mode: d.mode, phase: d.drone.phase, x: p.x, y: p.y, z: p.z, vx: p.vx, vz: p.vz, vy: p.vy, grounded: p.grounded, enabled: w.enabled,
      inside: !!d.collision.buildingAt(p.x, p.z, p.y), head: head - p.y, ground: c.surfaces.heightAt(p.x, p.z, p.y + 0.3, 0.3),
      characterScale: d.character.group.scale.x, droneShown: !!d.drone.model?.group.visible, drones, scooters,
      dronePanel: d.drone.ui.panelText, notice: d.drone.ui.noticeText, firstPerson: w.firstPerson, camera: d.camera.position.toArray(),
    };
  });
  const tab = () => page.keyboard.press('Tab');
  async function toDrone() {
    await page.waitForFunction(() => window.__debug.drone.phase === null || window.__debug.drone.phase === 'flying', null, { timeout: 8000, polling: 50 });
    await D(() => window.__debug.drone.drive(null));
    if (await D(() => window.__debug.mode) !== 'drone') { await tab(); await page.waitForFunction(() => window.__debug.drone.flying, null, { timeout: 5000, polling: 50 }); }
  }
  async function landHere(label, setup, { expectRefused = false, reach = 3, input = null } = {}) {
    await toDrone();
    const at = await D(setup);
    if (input) { await D((i) => window.__debug.drone.drive(i), input); await page.waitForTimeout(500); }
    const from = await D(() => ({ ...window.__debug.drone.position }));
    await tab();
    await page.waitForTimeout(80);
    const phase = await D(() => window.__debug.drone.phase);
    if (expectRefused) {
      const s = await status();
      check(`${label}: refused, stays a drone, says why`, s.mode === 'drone' && s.phase === 'flying' && s.notice.length > 20, `${s.phase} "${s.notice}"`);
      return s;
    }
    check(`${label}: landing starts`, phase === 'landing', `${phase} "${(await status()).notice}" at ${JSON.stringify(at)}`);
    await page.waitForFunction(() => window.__debug.drone.phase === null, null, { timeout: 8000, polling: 50 });
    const s = await status();
    await page.waitForTimeout(500);
    const later = await status();
    const moved = Math.hypot(s.x - from.x, s.z - from.z);
    check(`${label}: walking on good ground (not inside, head room, not under the ground or in the air)`, s.mode === 'walk' && s.enabled && !s.inside && s.head >= 1.79 && s.grounded && Math.abs(s.y - s.ground) < 0.05, JSON.stringify(s));
    check(`${label}: within ${reach} m of the drone, below it`, moved <= reach + 0.05 && s.y <= from.y, `${moved.toFixed(2)} m`);
    check(`${label}: no speed carried over (still half a second later)`, Math.hypot(later.x - s.x, later.z - s.z) < 0.01 && Math.abs(later.y - s.y) < 0.01 && !later.vx && !later.vz, `${Math.hypot(later.x - s.x, later.z - s.z).toFixed(3)} m`);
    check(`${label}: the person back, the drone gone, one of each, the flight panel hidden`, later.characterScale === 1 && !later.droneShown && later.drones <= 1 && later.scooters <= 1 && later.dronePanel === '', JSON.stringify(later));
    return s;
  }
  const place = (x, y, z) => `(() => { const d = window.__debug.drone; d.flight.place(${x}, ${y}, ${z}); return { x: ${x}, y: ${y}, z: ${z} }; })()`;
  await landHere('hovering just above open ground', place(158, 0.6, 80), { reach: 0.01 });
  await landHere('from 100 m up', place(158, 100, 80), { reach: 0.01 });
  await landHere('flying fast across', place(150, 8, 90), { input: { forward: 1, fast: true } });
  await landHere('climbing', place(158, 6, 82), { input: { up: 1 } });
  await landHere('descending', place(158, 30, 84), { input: { up: -1, fast: true } });
  await toDrone();
  await D(() => { const d = window.__debug.drone; d.flight.place(158, 60, 44); d.drive({ up: -1, fast: true }); });
  await page.waitForTimeout(4500);
  await landHere('resting on Doheny Library\'s roof', () => window.__debug.drone.drive({}), { expectRefused: true });
  const spots = await D(() => {
    const c = window.__debug.campus, s = window.__debug.spawn, solids = c.collision.solids, surfaces = c.surfaces.surfaces;
    const mid = (b) => ({ x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2 });
    const tree = c.trees.trees.find((t) => { const f = s.find(t.x, t.z); return f.ok && !f.snapped; });
    const bench = solids.find((o) => /^furniture\//.test(o.id) && o.y1 < 1.2);
    const stair = surfaces.find((o) => o.tooSteep || o.slope > 0.25);
    const terrace = surfaces.find((o) => !o.ramp && o.y > 2 && s.find(...Object.values(mid(o.box ?? [0, 0, 0, 0])), { from: o.y + 0.3 }).ok);
    // A point really under something overhead (open below it), and one at the map's east edge with open ground inside it
    let over = null;
    for (const o of solids) {
      if (!(o.y0 > 2.4 && o.y0 < 6) || !o.box || over) continue;
      for (let x = o.box[0] + 0.5; x < o.box[2] && !over; x += 0.7) for (let z = o.box[1] + 0.5; z < o.box[3] && !over; z += 0.7) {
        // deep under it: everything within 3.6 m is under it too, so no landing spot is in reach
        const under = (px, pz) => c.collision.solidAt(px, pz, o.y0 + 0.02, o.y0 + 0.1)?.id === o.id;
        const deep = [...Array(12)].every((_, i) => under(x + Math.sin(i * Math.PI / 6) * 3.6, z + Math.cos(i * Math.PI / 6) * 3.6));
        if (under(x, z) && deep && !c.collision.buildingAt(x, z, 0, 1.8) && s.find(x, z, { reach: 0 }).ok) over = { x, z, top: o.y1, id: o.id };
      }
    }
    const b = window.__debug.campus.bounds ?? { maxX: 501.43 };
    let edge = null;
    for (let z = -800; z < 800 && !edge; z += 7) { const f = s.find(b.maxX - 3.2, z, { reach: 0 }); if (f.ok && s.find(b.maxX - 1.5, z, { reach: 3 }).ok) edge = { x: b.maxX - 1.45, z }; }
    return { tree: tree && { x: tree.x, z: tree.z, top: tree.height }, bench: bench && { ...mid(bench.box), top: bench.y1 }, stair: stair && { ...mid(stair.box), top: 6 },
      terrace: terrace && { ...mid(terrace.box), top: terrace.y }, over, edge };
  });
  if (spots.tree) await landHere('over a tree', place(spots.tree.x, spots.tree.top + 3, spots.tree.z), { reach: 0.01 });
  if (spots.bench) await landHere('over a bench or table', place(spots.bench.x, 2.5, spots.bench.z));
  if (spots.stair) await landHere('over stairs', place(spots.stair.x, spots.stair.top + 4, spots.stair.z));
  if (spots.terrace) { const s = await landHere('over a terrace', place(spots.terrace.x, spots.terrace.top + 3, spots.terrace.z)); check('over a terrace: onto the terrace', Math.abs(s.y - spots.terrace.top) < 0.05, `${s.y}`); }
  if (spots.over) {
    const s = await landHere(`over an overhang (${spots.over.id})`, place(spots.over.x, spots.over.top + 2, spots.over.z), { expectRefused: true });
    check('over an overhang: refused because something is in the way', /overhead|safe ground/i.test(s.notice), s.notice);
  }
  if (spots.edge) { const s = await landHere('at the east edge of the map', place(spots.edge.x, 20, spots.edge.z)); check('at the edge: moved inward, off the margin', s.x <= 501.43 - 3 + 1e-6, `${s.x}`); }
  check('test spots found (tree, bench, stairs, terrace, overhang, edge)', ['tree', 'bench', 'stair', 'terrace', 'over', 'edge'].every((k) => spots[k]), JSON.stringify(Object.keys(spots).filter((k) => !spots[k])));
  // Repeated switching: Tab six times in quick succession, then let it settle
  for (let i = 0; i < 6; i++) { await tab(); await page.waitForTimeout(120); }
  await page.waitForTimeout(3500);
  let s = await status();
  check('Tab six times quickly: settles in one mode, nothing left half-changed', (s.mode === 'walk' && s.phase === null && s.characterScale === 1) || (s.mode === 'drone' && s.phase === 'flying'), JSON.stringify({ mode: s.mode, phase: s.phase, scale: s.characterScale }));
  check('Tab six times quickly: one drone in the scene', s.drones <= 1, `${s.drones}`);
  // First person: V as a drone, land, the walker in first person at eye height
  await toDrone();
  await D(() => window.__debug.drone.flight.place(158, 6, 80));
  await page.keyboard.press('KeyV'); await page.waitForTimeout(200);
  await tab();
  await page.waitForFunction(() => window.__debug.drone.phase === null, null, { timeout: 8000, polling: 50 });
  s = await status();
  check('first person: lands in first person, the camera at eye height', s.firstPerson && Math.abs(s.camera[1] - (s.y + 1.7)) < 0.15, `${s.firstPerson} ${s.camera[1] - s.y}`);
  await page.keyboard.press('KeyV');
  // The camera does not jump when the walker takes over (third person)
  await toDrone();
  await D(() => window.__debug.drone.flight.place(158, 9, 80));
  await D(() => { window.__camTrace = []; const t = () => { window.__camTrace.push({ p: window.__debug.camera.position.toArray(), phase: window.__debug.drone.phase }); if (window.__camTrace.length < 400) requestAnimationFrame(t); }; requestAnimationFrame(t); });
  await tab();
  await page.waitForFunction(() => window.__debug.drone.phase === null, null, { timeout: 8000, polling: 50 });
  await page.waitForTimeout(300);
  const trace = await D(() => window.__camTrace);
  let jump = 0, at = -1;
  for (let i = 1; i < trace.length; i++) { const d = Math.hypot(...trace[i].p.map((v, k) => v - trace[i - 1].p[k])); if (trace[i - 1].phase === 'landing' && trace[i].phase !== 'landing' && d > jump) { jump = d; at = i; } }
  check('the camera does not jump as the walker takes over', jump < 0.35, `${jump.toFixed(3)} m at frame ${at}`);
  // From the scooter: Tab while riding, then land; the scooter parked, rideable again
  await D(() => { const w = window.__debug.walkControls; w.enter(25, 0, 2.749 + Math.PI, false); });
  await page.keyboard.press('KeyB'); await page.waitForTimeout(500); await page.keyboard.press('KeyE'); await page.waitForTimeout(300);
  await D(async () => { const w = window.__debug.walkControls; w.drive({ forward: 1, steer: 0 }); await new Promise((r) => setTimeout(r, 1200)); w.drive(null); });
  await tab(); await page.waitForTimeout(1000);
  s = await status();
  const parked = await D(() => ({ riding: window.__debug.scooter.riding, placed: window.__debug.scooter.placed }));
  check('from the scooter: stepped off, parked, a drone', s.mode === 'drone' && !parked.riding && parked.placed);
  await D(() => { const r = window.__debug.scooter.ride.state; window.__debug.drone.flight.place(r.x + 2, 3, r.z); });
  await tab();
  await page.waitForFunction(() => window.__debug.drone.phase === null, null, { timeout: 8000, polling: 50 });
  await D(() => { const r = window.__debug.scooter.ride.state; window.__debug.walkControls.enter(r.x + 1.2, r.z, 0, false); });
  await page.waitForTimeout(200);
  await page.keyboard.press('KeyE'); await page.waitForTimeout(300);
  check('from the scooter: after landing, E gets on again (walking keys restored)', await D(() => window.__debug.scooter.riding));
  await page.keyboard.press('KeyE'); await page.waitForTimeout(300);
  // Help opened during the landing glide freezes it; closing it lets it finish
  await toDrone();
  await D(() => window.__debug.drone.flight.place(158, 40, 80));
  await tab(); await page.waitForTimeout(250);
  await page.keyboard.press('Escape');
  const a = await D(() => ({ ...window.__debug.drone.position })); await page.waitForTimeout(600);
  const b = await D(() => ({ ...window.__debug.drone.position, phase: window.__debug.drone.phase }));
  check('help during the landing: everything holds still', Math.abs(a.y - b.y) < 0.001 && b.phase === 'landing', `${a.y} -> ${b.y} ${b.phase}`);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__debug.drone.phase === null, null, { timeout: 8000, polling: 50 });
  s = await status();
  check('help during the landing: once closed, it lands', s.mode === 'walk' && !s.inside && s.grounded);
  await page.close();
}

check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(failed ? `${failed} of ${count} browser checks FAILED` : `All ${count} browser checks passed`);
process.exit(failed ? 1 : 0);
