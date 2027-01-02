// Checks chat, muting and blocking in real browsers: two players side by side.
// Needs the game with chat on, and Playwright (PLAYWRIGHT_DIR, as check-browser):
//   MP_CHAT=1 MP_DEV_PORT=8797 npx vite --port 5298
//   URL=http://localhost:5298 node scripts/check-browser-chat.mjs
// With DATA=folder and MP_ADMIN_KEY=… given to both, the owner's page is checked too. SHOTS=folder keeps screenshots.
import { createRequire } from 'node:module';
const URL = process.env.URL ?? 'http://localhost:5298', SHOTS = process.env.SHOTS ?? null;
let chromium;
try {
  const require = createRequire(process.env.PLAYWRIGHT_DIR ? `${process.env.PLAYWRIGHT_DIR.replace(/\/$/, '')}/node_modules/` : import.meta.url);
  ({ chromium } = require('playwright'));
} catch { console.log('Playwright was not found: set PLAYWRIGHT_DIR. Browser checks skipped.'); process.exit(0); }
let failed = 0, count = 0;
function check(name, ok, detail = '') { count++; if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } else console.log(`ok  ${name}`); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errors = [];
async function join(name, x, z, { touch = false } = {}) {
  const context = await browser.newContext({ viewport: touch ? { width: 390, height: 780 } : { width: 1100, height: 700 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(`${URL}/?debug&online&npc=40&time=12`);
  await page.waitForFunction(() => window.__debug?.state === 'intro', null, { timeout: 120000, polling: 200 });
  await page.fill('.intro-name-input', name);
  await page.click('.intro-explore');
  await page.waitForFunction(() => window.__debug.state === 'choosing' && window.__debug.startMap.ready, null, { timeout: 60000, polling: 100 });
  await page.evaluate(([x, z]) => window.__debug.chooseStart(x, z), [x, z]);
  await page.waitForFunction(() => window.__debug.state === 'exploring', null, { timeout: 60000, polling: 100 });
  return page;
}
const shot = (page, label) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${label}.png` }) : null);
const notice = (page) => page.evaluate(() => window.__debug.multiplayer.ui.noticeText);
const bubbles = (page) => page.evaluate(() => window.__debug.multiplayer.chat.bubbles);
const around = (page) => page.evaluate(() => window.__debug.multiplayer.remotes.people().map((p) => p.name));
const lookAt = (page, x, z) => page.evaluate(([x, z]) => { const w = window.__debug.walkControls, at = w.position; w.look(Math.atan2(-(x - at.x), -(z - at.z)), 0.25); }, [x, z]);
const where = (page) => page.evaluate(() => ({ ...window.__debug.walkControls.position }));

const [a, b] = await Promise.all([join('Alice', 158, 77), join('Bob', 161, 79)]);
await wait(1500);
const [pa, pb] = await Promise.all([where(a), where(b)]);
await Promise.all([lookAt(a, pb.x, pb.z), lookAt(b, pa.x, pa.z)]);

const picker = (page) => page.evaluate(() => { const p = document.querySelector('.chat-picker'); return p.hidden ? null : { focused: p.contains(document.activeElement), group: p.querySelector('[aria-selected="true"]').textContent, messages: [...p.querySelectorAll('.messages span')].map((e) => e.textContent), disabled: [...p.querySelectorAll('.messages button')].every((e) => e.disabled), note: p.querySelector('.note').textContent, fields: p.querySelectorAll('input, textarea, [contenteditable]').length }; });
await b.keyboard.press('/');
let open = await picker(b);
check('/ opens the messages, with nothing to type in', open?.focused && open.group === 'Greetings' && open.messages[0] === 'Hi!' && open.fields === 0, JSON.stringify(open));
await shot(b, 'picker');
await b.keyboard.type('w s h b m v r'); await b.keyboard.press('Space'); await wait(300);
const still = await where(b);
check('letters send nothing, move nobody and trigger no shortcut', Math.hypot(still.x - pb.x, still.z - pb.z) < 0.05 && await b.evaluate(() => window.__debug.mode === 'walk') && !(await bubbles(b)).length && !!(await picker(b)));
await b.keyboard.press('4'); await wait(700);
const seen = await bubbles(a);
check('a number sends one: Alice sees the bubble over Bob', seen.length === 1 && seen[0].shown && seen[0].text === 'Fight On!', JSON.stringify(seen));
check('Bob sees his own', (await bubbles(b))[0]?.text === 'Fight On!');
check('sending closes the messages', !(await picker(b)) && await b.evaluate(() => !window.__debug.multiplayer.chat.isOpen));
await shot(a, 'bubble');
await wait(1600);
await b.keyboard.press('/'); await b.keyboard.press('ArrowRight'); open = await picker(b);
check('the arrows change group', open.group === 'Replies' && open.focused && open.messages[0] === 'Yes!');
await b.keyboard.press('e'); const next = (await picker(b)).group; await b.keyboard.press('q'); await b.keyboard.press('q'); await b.keyboard.press('q');
check('so do Q and E, round past the ends', next === 'Hang out' && (await picker(b)).group === 'Play');
await b.click('.chat-picker .turn:last-child'); open = await picker(b);
check('...and clicking the E at the end', open.group === 'Greetings' && open.focused);
await b.click('.chat-picker .tabs button:has-text("Campus")');
await b.click('.chat-picker .messages button:has-text("I need coffee")'); await wait(600);
check('and so does the mouse, which can send as well', (await bubbles(a))[0]?.text === 'I need coffee' && !(await picker(b)));
await b.keyboard.press('/'); await b.keyboard.press('/');
check('/ again closes it', !(await picker(b)));
await wait(1600);
await b.evaluate(() => { const c = window.__debug.multiplayer.client; c.say('my own words'); c.say('made-up'); }); await wait(600);
check('a changed browser cannot send its own words', (await bubbles(a)).every((x) => x.text === 'I need coffee'));

await a.keyboard.press('p');
check('P lists who is near, with what they last said', /Bob.*I need coffee/.test(await a.textContent('.players-panel .list')));
await shot(a, 'players');
await a.click('.players-panel .chat-acts button:has-text("Mute")');
await a.keyboard.press('Escape'); await wait(200);
check('Esc closes it without opening help', await a.evaluate(() => !window.__debug.multiplayer.chat.isOpen && document.querySelector('.hud-help').hidden));
await wait(1500);
await b.keyboard.press('/'); await b.keyboard.press('1'); await wait(700);
check('muted: nothing Bob says is shown, but he is still there', (await bubbles(b))[0] && !(await bubbles(a)).length && (await around(a)).includes('Bob'));
await a.keyboard.press('p'); await a.click('.players-panel .chat-acts button:has-text("Block")'); await wait(700);
check('blocked: Bob is gone from Alice\'s campus', !(await around(a)).includes('Bob') && await a.evaluate(() => ![...document.querySelectorAll('.mp-name')].some((e) => e.textContent === 'Bob')));
check('...but Bob still sees Alice', (await around(b)).includes('Alice'));
await shot(a, 'blocked');
await a.evaluate(() => window.__debug.multiplayer.client.simulateDrop());
await a.waitForFunction(() => window.__debug.multiplayer.status === 'online', null, { timeout: 15000 }); await wait(1200);
check('...still gone after a reconnect', !(await around(a)).includes('Bob'));
await a.evaluate(() => { const c = window.__debug.multiplayer.chat; if (!c.isOpen) c.open('players'); });
await a.click('.players-panel .chat-acts button:has-text("Undo")'); await wait(700);
check('undone: Bob is back', (await around(a)).includes('Bob'));
await a.keyboard.press('Escape');
await a.evaluate(() => window.__debug.multiplayer.chat.setHidden(true));
check('the Chat switch hides the chat button but not Players', await a.evaluate(() => { const [chat, players] = [...document.querySelectorAll('.net-row .net-button')].slice(-2); return chat.hidden && !players.hidden; }));
if (process.env.MP_ADMIN_KEY) {
  await a.evaluate(() => window.__debug.multiplayer.chat.setHidden(false));
  const owner = await (await browser.newContext({ viewport: { width: 390, height: 780 } })).newPage();
  owner.on('pageerror', (e) => errors.push(`owner: ${e.message}`));
  await owner.goto(`${URL}/mp/admin`);
  await owner.fill('#key', process.env.MP_ADMIN_KEY); await owner.click('#enter button');
  await owner.waitForSelector('main:not([hidden]) #log .item', { timeout: 5000 });
  check('owner: the page shows the saved chat', /<Bob> Fight On!/.test(await owner.textContent('#log')));
  await owner.click('#freeze'); await wait(400);
  await b.keyboard.press('/'); await shot(b, 'frozen');
  open = await picker(b); await b.keyboard.press('2'); await wait(500);
  check('owner: Freeze stops every message at once', open.disabled && /frozen/.test(open.note) && !(await bubbles(b)).some((x) => x.text === 'Hey, how’s it going?'));
  await shot(owner, 'owner');
  await owner.click('#nuke'); await wait(400);
  check('owner: Nuke clears every screen', (await Promise.all([a, b].map((p) => p.evaluate(() => document.querySelector('.chat-picker').hidden && !window.__debug.multiplayer.chat.bubbles.length && !window.__debug.multiplayer.chat.open('chat'))))).every(Boolean));
  await owner.click('#on'); await wait(400);
  check('owner: Chat on brings it back', await b.evaluate(() => { const c = window.__debug.multiplayer.chat, ok = c.open('chat'); c.close(); return ok; }));
  check('players are told that chat is saved', /saved/.test(await b.evaluate(() => document.querySelector('.chat-picker .note').textContent)));
}
await b.setViewportSize({ width: 390, height: 780 }); await wait(300);
await b.evaluate(() => window.__debug.multiplayer.chat.open('chat')); await shot(b, 'narrow');
check('every group fits on a narrow screen', await b.evaluate(() => { const t = document.querySelector('.chat-picker .tabs'); return t.scrollWidth <= t.clientWidth; }));
check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
console.log(failed ? `${failed} of ${count} browser chat checks failed.` : `All ${count} browser chat checks passed.`);
process.exit(failed ? 1 : 0);
