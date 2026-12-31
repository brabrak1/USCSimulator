// Checks the controls in a real browser playing the real game (offline):
//   desktop   keys and mouse behave as they always have, and the touch overlay never shows
//             (the numbers are those recorded before touch controls were added)
//   touch     a phone (touch screen, landscape): the joystick, looking by dragging, the buttons of each
//             mode, several fingers at once, cancelled touches, help opening over them, losing focus
//   mixed     keys and touch together: letting go of one never lets go of the other
// Real key presses and mouse moves (Playwright); touches are real multi-finger touch events (Chrome
// DevTools Protocol), which the page receives as pointer events of type touch. Pointer lock cannot be
// granted to an automated browser, so the desktop part stands in for it (requestPointerLock and Esc
// behave as the browser's; the game's own mouse and Esc handling run unchanged).
// Needs the dev server (npx vite --port 5288, or set URL) and Playwright (PLAYWRIGHT_DIR, as for npm run check-browser).
// Run with: npm run check-browser-controls [-- --verbose]
import { createRequire } from 'node:module';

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
const near = (v, want, within) => Math.abs(v - want) <= within;
const fmt = (v) => (typeof v === 'number' ? v.toFixed(2) : JSON.stringify(v));

// Pointer lock as the browser grants it (an automated browser is refused the real one)
const POINTER_LOCK = `(() => {
  let locked = null;
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get() { return locked; } });
  Element.prototype.requestPointerLock = function () { locked = this; queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange'))); return Promise.resolve(); };
  Document.prototype.exitPointerLock = function () { if (!locked) return; locked = null; queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange'))); };
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && locked) document.exitPointerLock(); }, true);
})();`;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errors = [];
async function play(name, contextOptions, { query = '', lock = false } = {}) {
  const context = await browser.newContext(contextOptions);
  if (lock) await context.addInitScript(POINTER_LOCK);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|ERR_CONNECTION|404/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  await page.goto(`${URL}/?debug&npc=0&time=12${query}`);
  await page.waitForFunction(() => window.__debug && window.__debug.state === 'intro', null, { timeout: 300000, polling: 300 });
  const D = (fn, arg) => page.evaluate(fn, arg);
  return { context, page, D };
}
async function begin(p, tap = false) {
  if (tap) await p.page.tap('.intro-explore'); else await p.page.click('.intro-explore');
  await p.page.waitForFunction(() => window.__debug.state === 'choosing' && window.__debug.startMap.ready, null, { timeout: 120000, polling: 100 });
  await p.D(() => window.__debug.chooseStart(20, 8));
  await p.page.waitForFunction(() => window.__debug.state === 'exploring', null, { timeout: 60000, polling: 100 });
  await wait(800);
}
const where = (p) => p.D(() => { const s = window.__debug.walkControls.position; return { x: s.x, y: s.y, z: s.z }; });
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const hint = (p) => p.D(() => { const h = document.querySelector('.hud-hint'); return h.hidden ? '' : h.textContent; });
const overlayShown = (p) => p.D(() => { const t = document.querySelector('.touch-controls'); return !!t && !t.hidden; });

// ---------- desktop: as before ----------
{
  const P = await play('desktop', { viewport: { width: 1100, height: 700 } }, { lock: true });
  const { page, D } = P;
  const hold = async (keys, ms) => { for (const k of keys) await page.keyboard.down(k); await wait(ms); for (const k of [...keys].reverse()) await page.keyboard.up(k); };
  await begin(P);
  check('desktop: no touch overlay', !(await overlayShown(P)) && !(await D(() => document.body.classList.contains('touch-ui'))));
  check('desktop: the hint is the keyboard one', (await hint(P)) === 'Click to look aroundWASD to moveSpace to jumpTab for the droneEsc for help', await hint(P));
  let a = await where(P); await hold(['KeyW'], 1000); await wait(150); let b = await where(P);
  check('desktop: W walks (3 m/s)', near(flat(a, b), 3, 0.4), fmt(flat(a, b)));
  a = await where(P); await hold(['ShiftLeft', 'KeyW'], 1000); await wait(150); b = await where(P);
  check('desktop: Shift+W sprints (8 m/s)', near(flat(a, b), 8, 0.8), fmt(flat(a, b)));
  a = await where(P); await hold(['ArrowLeft'], 600); await wait(100); b = await where(P);
  check('desktop: arrows move too', near(flat(a, b), 1.8, 0.35), fmt(flat(a, b)));
  const y0 = (await where(P)).y;
  await page.keyboard.press('Space');
  let peak = y0; for (let i = 0; i < 25; i++) { await wait(25); peak = Math.max(peak, (await where(P)).y); }
  check('desktop: Space jumps (1.05 m)', near(peak - y0, 1.05, 0.06), fmt(peak - y0));
  await wait(600);
  let yaw0 = await D(() => window.__debug.walkControls.yaw);
  await page.mouse.move(550, 350); await page.mouse.move(650, 350);
  check('desktop: the mouse does not turn the view until the pointer is captured', (await D(() => window.__debug.walkControls.yaw)) === yaw0);
  await page.mouse.click(550, 350); await wait(300);
  check('desktop: a click captures the pointer, and the hint goes', (await D(() => document.pointerLockElement === document.querySelector('canvas'))) && (await hint(P)) === '');
  yaw0 = await D(() => window.__debug.walkControls.yaw);
  const pitch0 = await D(() => window.__debug.walkControls.pitch);
  await page.mouse.move(650, 350, { steps: 4 }); await page.mouse.move(650, 390, { steps: 2 }); await wait(100);
  const dyaw = (await D(() => window.__debug.walkControls.yaw)) - yaw0, dpitch = (await D(() => window.__debug.walkControls.pitch)) - pitch0;
  check('desktop: mouse look, 0.0025 rad a pixel', near(dyaw, -0.25, 0.001) && near(dpitch, 0.1, 0.001), `${fmt(dyaw)} ${fmt(dpitch)}`);
  await page.keyboard.down('KeyW'); await wait(300); await page.keyboard.press('Escape'); await wait(200);
  a = await where(P); await wait(500); b = await where(P); await page.keyboard.up('KeyW');
  check('desktop: Esc releases the pointer and lets go of keys still held', flat(a, b) < 0.05 && !(await D(() => document.pointerLockElement)), fmt(flat(a, b)));
  const helpUp = () => D(() => !document.querySelector('.hud-help').hidden);
  check('desktop: ...and opens help and settings', await helpUp());
  await page.keyboard.press('Escape'); await wait(150);
  check('desktop: Esc again closes them', !(await helpUp()));
  // A real browser keeps the Esc that frees the pointer to itself: the page only learns that the pointer was let go
  await page.mouse.click(550, 350); await wait(200);
  await D(() => document.exitPointerLock()); await wait(300);
  check('desktop: Esc with the pointer captured (no key press sent) opens help too', await helpUp());
  await page.keyboard.press('Escape'); await wait(150);
  await page.keyboard.press('KeyH'); await wait(150);
  check('desktop: H no longer opens help', !(await helpUp()));
  const fp = await D(() => window.__debug.walkControls.firstPerson);
  await page.keyboard.press('KeyV'); await wait(100);
  check('desktop: V switches the camera', (await D(() => window.__debug.walkControls.firstPerson)) !== fp);
  await page.keyboard.press('KeyV'); await wait(100);
  await page.keyboard.press('Escape'); await wait(150);
  a = await where(P); await hold(['KeyW'], 500); b = await where(P);
  check('desktop: Esc opens help, and nothing moves under it', (await D(() => !document.querySelector('.hud-help').hidden)) && flat(a, b) < 0.01);
  await page.keyboard.press('Escape'); await wait(150);
  check('desktop: Esc closes help', await D(() => document.querySelector('.hud-help').hidden));
  const mm = () => D(() => ({ hidden: window.__debug.surroundings.minimap.hidden, large: window.__debug.surroundings.minimap.large }));
  const m0 = await mm(); await page.keyboard.press('KeyM'); await wait(100); const m1 = await mm(); await page.keyboard.press('KeyM');
  await page.keyboard.press('KeyN'); await wait(100); const m2 = await mm(); await page.keyboard.press('KeyN'); await wait(100);
  check('desktop: M and N change the corner map', m1.hidden !== m0.hidden && m2.large !== m0.large);
  await page.keyboard.press('KeyB'); await wait(700);
  await D(() => { const s = window.__debug.scooter.ride.state; window.__debug.walkControls.mover.teleport(s.x - 0.5, s.z); }); await wait(300);
  await page.keyboard.press('KeyE'); await wait(300);
  check('desktop: B summons the scooter, E gets on', (await D(() => window.__debug.scooter.placed && window.__debug.walkControls.riding)));
  check('desktop: the riding hint', (await hint(P)) === 'Click to look aroundW / S speed and brakeA / D steerEsc for help', await hint(P));
  await page.mouse.click(550, 350); await wait(200);
  await hold(['KeyW'], 1500);
  const rideSpeed = await D(() => window.__debug.scooter.ride.speed);
  check('desktop: W rides (Eco, 1.5 s)', near(rideSpeed, 7, 0.6), fmt(rideSpeed));
  const mode0 = await D(() => window.__debug.scooter.ride.modeIndex);
  await page.keyboard.press('KeyR'); await wait(100);
  check('desktop: R changes the scooter mode', (await D(() => window.__debug.scooter.ride.modeIndex)) === mode0 + 1);
  await page.keyboard.press('KeyR'); await page.keyboard.press('KeyR'); await wait(100);
  await hold(['KeyS'], 1500);
  const braked = await D(() => window.__debug.scooter.ride.speed);
  check('desktop: S brakes, then backs up', braked < 0 && braked > -1, fmt(braked));
  await page.keyboard.press('Space'); await wait(400);
  check('desktop: Space jumps off', !(await D(() => window.__debug.walkControls.riding)));
  await wait(800);
  await page.keyboard.press('Tab'); await wait(1200);
  check('desktop: Tab turns into the drone (focus stays on the game)', JSON.stringify(await D(() => [window.__debug.mode, window.__debug.drone.phase, document.activeElement?.tagName])) === '["drone","flying","CANVAS"]');
  let alt0 = await D(() => window.__debug.drone.position.y);
  await hold(['KeyE'], 1000); await wait(300);
  const up = (await D(() => window.__debug.drone.position.y)) - alt0;
  alt0 = await D(() => window.__debug.drone.position.y);
  await hold(['KeyQ'], 500); await wait(300);
  const down = (await D(() => window.__debug.drone.position.y)) - alt0;
  check('desktop: E climbs, Q descends', near(up, 3.72, 0.4) && near(down, -1.48, 0.3), `${fmt(up)} ${fmt(down)}`);
  let d0 = await D(() => ({ ...window.__debug.drone.position })); await hold(['KeyW'], 1000); await wait(50);
  const fly = flat(d0, await D(() => ({ ...window.__debug.drone.position })));
  check('desktop: W flies', near(fly, 6.05, 0.7), fmt(fly));
  const dyaw0 = await D(() => window.__debug.drone.yaw);
  await page.mouse.move(700, 350, { steps: 4 }); await wait(100);
  check('desktop: the mouse turns the drone', near((await D(() => window.__debug.drone.yaw)) - dyaw0, -0.375, 0.002));
  await page.keyboard.press('Escape'); await wait(200); await page.keyboard.press('Escape'); await wait(150); // frees the pointer and opens help; closes help
  check('desktop: the drone hint', (await hint(P)) === 'Click to look aroundWASD flyE / Q up / downTab to landEsc for help', await hint(P));
  await page.keyboard.press('Tab'); await wait(4500);
  check('desktop: Tab lands', JSON.stringify(await D(() => [window.__debug.mode, window.__debug.drone.phase])) === '["walk",null]');
  check('desktop: the touch overlay never showed', !(await overlayShown(P)));
  await P.context.close();
}

// ---------- touch: a phone, held sideways ----------
const PHONE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
{
  const P = await play('phone', PHONE);
  const { page, D } = P;
  // Fingers on the screen: each event lists every finger down (Chrome presses, moves and lifts them one by one)
  const cdp = await P.context.newCDPSession(page);
  const fingers = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [...fingers].map(([id, p]) => ({ id, x: p.x, y: p.y })) });
  const down = (id, x, y) => { fingers.set(id, { x, y }); return send('touchStart'); };
  const move = async (id, x, y, steps = 4) => { const from = fingers.get(id); for (let i = 1; i <= steps; i++) { fingers.set(id, { x: from.x + ((x - from.x) * i) / steps, y: from.y + ((y - from.y) * i) / steps }); await send('touchMove'); } };
  const up = (id) => { fingers.delete(id); return send(fingers.size ? 'touchMove' : 'touchEnd'); };
  const tap = async (selector) => { const box = await page.locator(selector).boundingBox(); await down(9, box.x + box.width / 2, box.y + box.height / 2); await wait(60); await up(9); await wait(80); };
  const button = (id) => `.touch-buttons button[data-id="${id}"]`;
  const labels = () => D(() => [...document.querySelectorAll('.touch-buttons button')].map((b) => b.textContent));
  const held = (action) => D((a) => window.__debug.isHeld(a), action);
  const STICK = { x: 110, y: 300 }; // where the left thumb comes down
  const LOOK_AT = { x: 520, y: 250 }; // where a finger comes down to look (right of the joystick's side, clear of the corner map)

  check('touch: no overlay on the menu', !(await overlayShown(P)));
  await begin(P, true);
  check('touch: the overlay shows in play, with the walking buttons', (await overlayShown(P)) && JSON.stringify(await labels()) === '["Jump","Run","Talk","Scooter","Drone","View"]', JSON.stringify(await labels()));
  check('touch: the hint says how the thumbs work', /Left thumb to move/.test(await hint(P)), await hint(P));
  const layout = await D(() => {
    const r = (s) => document.querySelector(s)?.getBoundingClientRect();
    const box = r('.touch-buttons'), map = r('.minimap') ?? r('.hud-corner'), credits = r('.hud-credits');
    const overlap = (a, b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    return { inside: box.right <= innerWidth && box.bottom <= innerHeight && box.left >= 0, map: overlap(box, map), credits: overlap(box, credits) };
  });
  check('touch: the buttons are on screen, clear of the corner map and the attribution', layout.inside && !layout.map && !layout.credits, JSON.stringify(layout));

  // The joystick and looking, at the same time
  let a = await where(P);
  const yaw0 = await D(() => window.__debug.walkControls.yaw);
  await down(1, STICK.x, STICK.y); await move(1, STICK.x, STICK.y - 70);
  await wait(300);
  check('touch: the look finger lands on the overlay', await D(([x, y]) => document.elementFromPoint(x, y)?.className === 'touch-controls', [LOOK_AT.x, LOOK_AT.y]));
  await down(2, LOOK_AT.x, LOOK_AT.y); await move(2, LOOK_AT.x + 100, LOOK_AT.y, 5);
  await wait(700);
  await up(2);
  const lookTurn = (await D(() => window.__debug.walkControls.yaw)) - yaw0;
  await up(1); await wait(150);
  let b = await where(P);
  check('touch: the joystick walks while another finger looks round', flat(a, b) > 3.4 && flat(a, b) < 4.6, fmt(flat(a, b)));
  check('touch: dragging turns the view without a captured pointer (1.5 x the mouse)', near(lookTurn, -0.375, 0.01) && !(await D(() => document.pointerLockElement)), fmt(lookTurn));
  check('touch: lifting the thumb stops', !(await held('forward')) && flat(b, await where(P)) < 0.05);
  check('touch: the hint goes once the thumbs have been used', (await hint(P)) === '', await hint(P));
  // Part way: walking speed still (direction only), and the dead zone does nothing
  await down(1, STICK.x, STICK.y); await move(1, STICK.x + 5, STICK.y - 3); await wait(200);
  check('touch: a resting thumb (dead zone) holds nothing', !(await held('forward')) && !(await held('right')));
  await up(1);
  // Run (latched) with the joystick: sprinting with two thumbs free
  await tap(button('run'));
  a = await where(P);
  await down(1, STICK.x, STICK.y); await move(1, STICK.x, STICK.y - 70); await wait(1000); await up(1); await wait(150);
  b = await where(P);
  check('touch: Run stays on, and the joystick then sprints', flat(a, b) > 6.5 && (await D(() => document.querySelector('[data-id="run"]').getAttribute('aria-pressed'))) === 'true', fmt(flat(a, b)));
  await tap(button('run'));
  check('touch: Run off again', !(await held('sprint')));
  const y0 = (await where(P)).y;
  await tap(button('jump'));
  let peak = y0; for (let i = 0; i < 20; i++) { await wait(25); peak = Math.max(peak, (await where(P)).y); }
  check('touch: Jump jumps', near(peak - y0, 1.05, 0.08), fmt(peak - y0));
  await wait(500);
  const fp = await D(() => window.__debug.walkControls.firstPerson);
  await tap(button('view'));
  check('touch: View switches the camera', (await D(() => window.__debug.walkControls.firstPerson)) !== fp);
  await tap(button('view'));

  // A cancelled touch lets go
  await down(1, STICK.x, STICK.y); await move(1, STICK.x, STICK.y - 70); await wait(200);
  const wasHeld = await held('forward');
  fingers.clear(); await send('touchCancel'); await wait(100);
  a = await where(P); await wait(400);
  check('touch: a cancelled touch lets go of the joystick', wasHeld && !(await held('forward')) && flat(a, await where(P)) < 0.05);
  // Help over a held joystick: it opens, nothing moves, nothing is stuck when it closes
  await down(1, STICK.x, STICK.y); await move(1, STICK.x, STICK.y - 70); await wait(200);
  await tap('.touch-help');
  a = await where(P); await wait(400);
  check('touch: ? opens help, the overlay hides and nothing moves', (await D(() => !document.querySelector('.hud-help').hidden)) && !(await overlayShown(P)) && flat(a, await where(P)) < 0.02 && !(await held('forward')));
  check('touch: help explains touch', await D(() => getComputedStyle(document.querySelector('.hud-help .touch-note')).display !== 'none'));
  fingers.clear(); await send('touchEnd');
  await tap('.hud-help');
  a = await where(P); await wait(400);
  check('touch: closing help brings the overlay back, with nothing stuck', (await overlayShown(P)) && !(await held('forward')) && flat(a, await where(P)) < 0.02);
  // Losing focus lets go
  await tap(button('run'));
  await down(1, STICK.x, STICK.y); await move(1, STICK.x, STICK.y - 70); await wait(150);
  await D(() => window.dispatchEvent(new Event('blur')));
  await wait(100);
  check('touch: losing focus lets go of the joystick and of Run', !(await held('forward')) && !(await held('sprint')) && (await D(() => document.querySelector('[data-id="run"]').getAttribute('aria-pressed'))) !== 'true');
  fingers.clear(); await send('touchEnd'); await wait(100);

  // The scooter
  await tap(button('scooter')); await wait(600);
  await D(() => { const s = window.__debug.scooter.ride.state; window.__debug.walkControls.mover.teleport(s.x - 0.5, s.z); }); await wait(300);
  check('touch: Scooter summons it, and the E button offers to ride', (await D(() => window.__debug.scooter.placed)) && (await D(() => document.querySelector('[data-id="interact"]').textContent)) === 'Ride');
  await tap(button('interact')); await wait(300);
  check('touch: Ride gets on; the riding buttons', (await D(() => window.__debug.walkControls.riding)) && JSON.stringify(await labels()) === '["Jump off","Get off","Mode","Drone","View"]', JSON.stringify(await labels()));
  await down(1, STICK.x, STICK.y); await move(1, STICK.x, STICK.y - 70); await wait(1500);
  const speed = await D(() => window.__debug.scooter.ride.speed);
  await move(1, STICK.x + 70, STICK.y - 10); await wait(300);
  const steer = await D(() => window.__debug.scooter.ride.steer);
  await up(1);
  check('touch: the joystick is the throttle and the steering', speed > 5 && steer > 0.3, `${fmt(speed)} ${fmt(steer)}`);
  const mode0 = await D(() => window.__debug.scooter.ride.modeIndex);
  await tap(button('mode'));
  check('touch: Mode changes the scooter mode', (await D(() => window.__debug.scooter.ride.modeIndex)) === (mode0 + 1) % 3);
  await tap(button('mode')); await tap(button('mode'));
  await tap(button('jump')); await wait(400);
  check('touch: Jump off', !(await D(() => window.__debug.walkControls.riding)) && JSON.stringify(await labels()) === '["Jump","Run","Talk","Scooter","Drone","View"]');
  await wait(1500);

  // The drone
  await tap(button('drone')); await wait(1200);
  check('touch: Drone turns into the drone; the flying buttons', (await D(() => window.__debug.drone.phase)) === 'flying' && JSON.stringify(await labels()) === '["Up","Down","Fast","Land","Scooter","View"]', JSON.stringify(await labels()));
  const box = await page.locator(button('up')).boundingBox();
  let alt0 = await D(() => window.__debug.drone.position.y);
  await down(3, box.x + 30, box.y + 30); await wait(1000); await up(3); await wait(300);
  const climbed = (await D(() => window.__debug.drone.position.y)) - alt0;
  check('touch: holding Up climbs, and letting go stops', near(climbed, 3.72, 0.5) && !(await held('ascend')), fmt(climbed));
  const dy0 = await D(() => window.__debug.drone.yaw);
  let d0 = await D(() => ({ ...window.__debug.drone.position }));
  await down(1, STICK.x, STICK.y); await move(1, STICK.x, STICK.y - 70);
  await down(2, LOOK_AT.x, LOOK_AT.y); await move(2, LOOK_AT.x + 60, LOOK_AT.y); await up(2);
  await wait(1000); await up(1); await wait(50);
  const flown = flat(d0, await D(() => ({ ...window.__debug.drone.position })));
  check('touch: the joystick flies while a finger turns the drone', near(flown, 8, 1.5) && near((await D(() => window.__debug.drone.yaw)) - dy0, -0.225, 0.01), `${fmt(flown)}`);
  await tap(button('land')); await wait(4500);
  check('touch: Land lands, back to the walking buttons', (await D(() => [window.__debug.mode, window.__debug.drone.phase].join())) === 'walk,' && JSON.stringify(await labels()) === '["Jump","Run","Talk","Scooter","Drone","View"]');

  // ---------- mixed: keys and touch together ----------
  await page.keyboard.down('KeyW');
  await down(1, STICK.x, STICK.y); await move(1, STICK.x, STICK.y - 70); await wait(150);
  await up(1); await wait(100);
  a = await where(P); await wait(500); b = await where(P);
  check('mixed: lifting the thumb does not let go of W still held', (await held('forward')) && flat(a, b) > 1, fmt(flat(a, b)));
  await down(1, STICK.x, STICK.y); await move(1, STICK.x, STICK.y - 70); await wait(150);
  await page.keyboard.up('KeyW'); await wait(100);
  a = await where(P); await wait(500); b = await where(P);
  check('mixed: letting go of W does not let go of the thumb still down', (await held('forward')) && flat(a, b) > 1, fmt(flat(a, b)));
  await up(1); await wait(100);
  await page.keyboard.down('ShiftLeft'); await tap(button('run')); await page.keyboard.up('ShiftLeft');
  check('mixed: letting go of Shift leaves Run on', await held('sprint'));
  await page.keyboard.down('ShiftLeft'); await tap(button('run'));
  check('mixed: turning Run off leaves Shift held', await held('sprint'));
  await page.keyboard.up('ShiftLeft');
  check('mixed: and with both let go, nothing is held', !(await held('sprint')) && !(await held('forward')));
  await P.context.close();
}

// ---------- a laptop with a touch screen: the overlay comes with a touch and goes with the mouse ----------
{
  const P = await play('hybrid', { viewport: { width: 1100, height: 700 }, hasTouch: true });
  await begin(P);
  const coarse = await P.D(() => matchMedia('(pointer: coarse)').matches);
  check('hybrid: (no overlay while the mouse is the main pointer)', coarse || !(await overlayShown(P)));
  await P.page.touchscreen.tap(550, 350); await wait(200);
  check('hybrid: a touch brings the overlay', await overlayShown(P));
  await P.page.mouse.click(550, 350); await wait(200);
  check('hybrid: using the mouse hides it again', !(await overlayShown(P)));
  await P.context.close();
}

check('no errors in any browser', errors.length === 0, errors.slice(0, 5).join(' | '));
await browser.close();
console.log(`${count - failed} of ${count} browser control checks passed.`);
if (failed) process.exit(1);
