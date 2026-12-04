// Checks the Credits page in a real browser: the button beside Controls and Play offline (and like them),
// opening and closing it (Close, Escape), focus going in and coming back to the button, Tab staying inside,
// sections opening from the keyboard, scrolling, links opening in a new tab, the reference list loading,
// unknown provenance marked, small screens, the menu left as it was, and the attribution always on screen.
// Runs its own campus server (so the menu offers Play offline); needs the dev server for the page:
//   npx vite --port 5288      (or set URL)
// and Playwright (PLAYWRIGHT_DIR, as for npm run check-browser).
// Run with: npm run check-browser-credits [-- --verbose]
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

const campus = await startServer({ MP_HOST: '127.0.0.1', MP_PORT: '0', MP_WORLD: '0', MP_NPC: '0', MP_SECRET: 'credits-check-'.padEnd(40, 'x') }, { log: () => {} });
const SERVER = encodeURIComponent(`ws://127.0.0.1:${campus.port}/mp`);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'] });
const errors = [];
async function open(viewport, extra = {}) {
  const context = await browser.newContext({ viewport, ...extra });
  await context.route((url) => !/^http:\/\/(localhost|127\.0\.0\.1)/.test(url.href), (route) => route.abort()); // links are followed nowhere
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|ERR_CONNECTION|ERR_FAILED|ERR_INTERNET|404/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${URL}/?debug&online&npc=0&time=12&server=${SERVER}`);
  await page.waitForFunction(() => window.__debug && window.__debug.state === 'intro' && document.getElementById('intro').dataset.state === 'menu', null, { timeout: 300000, polling: 300 });
  return { context, page, D: (fn, arg) => page.evaluate(fn, arg) };
}
const focused = (p) => p.D(() => { const a = document.activeElement; return a ? (a.className || a.tagName) + (a.tagName === 'SUMMARY' ? `:${a.textContent.trim().slice(0, 30)}` : '') : null; });
const panelOpen = (p) => p.D(() => !document.querySelector('.intro-credits-panel').hidden);

const P = await open({ width: 1200, height: 760 });
const { page, D } = P;
// ---------- the button ----------
const row = await D(() => [...document.querySelector('.intro-menu .row').children].map((b) => ({ text: b.textContent, cls: b.className, shown: !b.hidden })));
check('Credits sits beside Controls and Play offline', JSON.stringify(row.map((b) => b.text)) === '["Controls","Credits","Play offline"]' && row.every((b) => b.shown), JSON.stringify(row));
const looks = await D(() => ['.intro-open-controls', '.intro-open-credits', '.intro-offline'].map((s) => { const c = getComputedStyle(document.querySelector(s)); return [c.fontSize, c.letterSpacing, c.textTransform, c.color, c.backgroundColor, c.padding, c.opacity].join('|'); }));
check('...styled exactly as they are', looks[0] === looks[1] && looks[1] === looks[2], JSON.stringify(looks));
const attribution = await D(() => document.querySelector('.intro-credits').textContent);
check('the attribution line is still on the menu', attribution === '© OpenStreetMap contributors · Building data: USC Facilities Planning & Management', attribution);
// Reached from the keyboard, in order
await page.focus('.intro-open-controls');
await page.keyboard.press('Tab');
check('Tab goes from Controls to Credits', (await focused(P)) === 'quiet intro-open-credits', await focused(P));
await page.fill('.intro-name-input', 'Pat'); await page.focus('.intro-open-credits');

// ---------- opening ----------
await page.keyboard.press('Enter'); await wait(150);
check('Enter on Credits opens the page, as a dialog', await panelOpen(P) && (await D(() => { const d = document.querySelector('.intro-credits-panel'); return d.getAttribute('role') === 'dialog' && d.getAttribute('aria-modal') === 'true' && document.getElementById(d.getAttribute('aria-labelledby')).textContent === 'Credits'; })));
check('it says "Built and developed by Brady K \'30"', (await D(() => document.querySelector('.intro-credits-author').textContent)) === "Built and developed by Brady K '30");
check('focus moves into it (the first section)', /^SUMMARY:Map and survey data/.test(await focused(P)) || (await focused(P)).startsWith(':Map') || (await focused(P)).includes('Map and survey data'), await focused(P));
const sections = await D(() => [...document.querySelectorAll('.credit-section')].map((s) => [s.querySelector('.credit-title').textContent, s.querySelector('.credit-kind').textContent, s.open]));
check('sections, each saying whether it is in the game or reference only, all closed at first', sections.length === 7 && sections.every((s) => !s[2]) && sections.filter((s) => s[1] === 'Reference only').length === 3 && sections.filter((s) => s[1] === 'In the game').length === 2, JSON.stringify(sections));
// Sections open from the keyboard
await page.keyboard.press('Enter'); await wait(80);
check('Enter opens a section', await D(() => document.querySelector('.credit-section[data-id="data"]').open));
const data = await D(() => document.querySelector('.credit-section[data-id="data"]').innerText);
check('...OpenStreetMap with its license, USC FPM, USGS 3DEP and USDA NAIP, each with what it was used for', /OpenStreetMap/.test(data) && /Open Database License/.test(data) && /Facilities Planning/.test(data) && /3DEP/.test(data) && /NAIP/.test(data) && /used to line the map data up/.test(data));
check('...FPM\'s unrecorded terms are marked, not invented', await D(() => [...document.querySelectorAll('.credit-section[data-id="data"] .credit-entry.unknown')].some((e) => /Facilities Planning/.test(e.textContent) && /Provenance not recorded/.test(e.textContent))));
await page.keyboard.press('Space'); await wait(80);
check('Space closes it again', !(await D(() => document.querySelector('.credit-section[data-id="data"]').open)));
// Open everything, through the keyboard: Tab to each section, Enter
// Tab from heading to heading (a closed section's contents are skipped), then Enter on each from the last back up
const headings = [];
for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); headings.push(await focused(P)); }
check('Tab goes from section to section while they are closed', headings.every((h) => h.startsWith('SUMMARY:')) && new Set(headings).size === 6, JSON.stringify(headings));
for (let i = 0; i < 7; i++) { await page.keyboard.press('Enter'); await wait(30); await page.keyboard.press('Shift+Tab'); }
const allOpen = await D(() => [...document.querySelectorAll('.credit-section')].map((s) => s.open));
check('every section opens from the keyboard', allOpen.every(Boolean), JSON.stringify(allOpen));
check('the statue models and the clock tower package: creator and license marked as not recorded', await D(() => { const t = [...document.querySelectorAll('.credit-section[data-id="assets"] .credit-entry')]; return t.length === 2 && t.every((e) => e.classList.contains('unknown') && /Provenance not recorded/.test(e.textContent)); }));
await page.waitForFunction(() => document.querySelectorAll('.credit-references .credit-group').length > 10, null, { timeout: 10000 });
const refs = await D(() => ({ groups: document.querySelectorAll('.credit-references .credit-group').length, count: document.querySelector('.credit-references .credit-count').textContent, unrecorded: /No source recorded/.test(document.querySelector('.credit-references').textContent) }));
check('the reference list loads when opened, with its count and the images with no source recorded', refs.groups > 20 && /^\d{3} images and documents in all\.$/.test(refs.count) && refs.unrecorded, JSON.stringify(refs));
// One landmark group: the creators, licenses and pages, as recorded
await D(() => document.querySelector('.credit-references .credit-group').open = true);
await D(() => [...document.querySelectorAll('.credit-references .credit-group')].find((g) => /Tommy Trojan/.test(g.querySelector('summary').textContent)).open = true);
const tommy = await D(() => [...document.querySelectorAll('.credit-references .credit-group')].find((g) => /Tommy Trojan/.test(g.querySelector('summary').textContent)).innerText);
check('a landmark\'s photographs keep their creators, licenses and links', /Lchung9779/.test(tommy) && /CC0/.test(tommy) && /EEJCC/.test(tommy) && /CC BY-SA 4\.0/.test(tommy) && /Seauton/.test(tommy));
// Links
const links = await D(() => [...document.querySelectorAll('.intro-credits-body a')].map((a) => ({ href: a.getAttribute('href'), target: a.target, rel: a.rel })));
check('every link is a web address that opens in a new tab', links.length > 60 && links.every((l) => /^https?:\/\//.test(l.href) && l.target === '_blank' && /noopener/.test(l.rel)), `${links.length} links; ${JSON.stringify(links.find((l) => !/^https?:\/\//.test(l.href) || l.target !== '_blank'))}`);
const [popup] = await Promise.all([P.context.waitForEvent('page', { timeout: 5000 }).catch(() => null), page.click('.credit-section[data-id="data"] .credit-name a')]);
check('...clicking one opens a new tab and leaves the game where it was', !!popup && (await D(() => document.getElementById('intro').dataset.state)) === 'menu' && await panelOpen(P), popup ? popup.url() : 'no new tab');
await popup?.close();
// Scrolling
const scroll = await D(() => { const b = document.querySelector('.intro-credits-body'); const before = b.scrollTop; b.scrollBy(0, 400); return { scrollable: b.scrollHeight > b.clientHeight + 100, moved: b.scrollTop > before, fits: document.querySelector('.intro-credits-panel').getBoundingClientRect().bottom <= innerHeight }; });
check('long contents scroll inside the panel, which stays on screen', scroll.scrollable && scroll.moved && scroll.fits, JSON.stringify(scroll));
await page.mouse.move(600, 380); await page.mouse.wheel(0, 600); await wait(150);
check('...with the mouse wheel too', await D(() => document.querySelector('.intro-credits-body').scrollTop > 400));
check('Close stays in reach while scrolling', await D(() => { const r = document.querySelector('.intro-close-credits').getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; }));
// Tab stays inside
await page.focus('.intro-close-credits');
await page.keyboard.press('Tab');
const wrapped = await focused(P);
let inside = true;
for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); inside &&= await D(() => document.querySelector('.intro-credits-panel').contains(document.activeElement)); }
check('Tab goes round inside the page (from Close back to the top)', wrapped.includes('Map and survey data') && inside, wrapped);
await page.focus('.credit-section[data-id="data"] > summary');
await page.keyboard.press('Shift+Tab');
check('Shift+Tab from the top goes to Close', (await focused(P)) === 'glass close intro-close-credits', await focused(P));
// ---------- closing ----------
await page.keyboard.press('Escape'); await wait(100);
check('Escape closes it and focus is back on Credits', !(await panelOpen(P)) && (await focused(P)) === 'quiet intro-open-credits', await focused(P));
check('the menu is as it was: same screen, the name still typed', (await D(() => [document.getElementById('intro').dataset.state, document.querySelector('.intro-name-input').value].join())) === 'menu,Pat');
await page.click('.intro-open-credits'); await wait(100);
const reopened = await D(() => ({ top: document.querySelector('.intro-credits-body').scrollTop, open: document.querySelector('.credit-section[data-id="data"]').open }));
check('opening it again starts at the top', reopened.top === 0, JSON.stringify(reopened));
await page.click('.intro-close-credits'); await wait(100);
check('Close closes it and focus is back on Credits', !(await panelOpen(P)) && (await focused(P)) === 'quiet intro-open-credits');
await page.click('.intro-open-controls'); await wait(100);
check('Controls still opens as before (and says how touch works)', await D(() => !document.querySelector('.intro-controls').hidden && /Left thumb/.test(document.querySelector('.intro-controls').textContent)));
await page.keyboard.press('Escape'); await wait(100);
check('...and closes with Escape, focus back on Controls', (await focused(P)) === 'quiet intro-open-controls');
// Leaving the menu with the credits open: they go with it
await page.click('.intro-open-credits'); await wait(100);
await D(() => document.querySelector('.intro-explore').click());
await page.waitForFunction(() => window.__debug.state === 'choosing' && window.__debug.startMap.open, null, { timeout: 60000, polling: 100 });
check('going on to the starting map closes them', !(await panelOpen(P)));
const mapCredit = await D(() => document.querySelector('.start-map .credit').textContent);
check('the starting map\'s attribution is unchanged (from the shared credits)', mapCredit === '© OpenStreetMap contributors · USC Facilities Planning & Management', mapCredit);
await P.context.close();

// ---------- small screens ----------
for (const [label, viewport] of [['phone upright', { width: 390, height: 844 }], ['phone sideways', { width: 844, height: 390 }]]) {
  const S = await open(viewport, { hasTouch: true, isMobile: true });
  await S.page.tap('.intro-open-credits'); await wait(150);
  await S.D(() => document.querySelectorAll('.credit-section').forEach((s) => { s.open = true; }));
  await wait(100);
  const fit = await S.D(() => { const r = document.querySelector('.intro-credits-panel').getBoundingClientRect(), c = document.querySelector('.intro-close-credits').getBoundingClientRect(), b = document.querySelector('.intro-credits-body');
    return { inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, close: c.bottom <= innerHeight, scrolls: b.scrollHeight > b.clientHeight, wide: document.documentElement.scrollWidth <= innerWidth }; });
  check(`${label}: the page fits the screen, scrolls, and Close is in reach`, fit.inside && fit.close && fit.scrolls && fit.wide, JSON.stringify(fit));
  await S.page.tap('.intro-close-credits'); await wait(100);
  check(`${label}: a tap on Close closes it`, !(await S.D(() => !document.querySelector('.intro-credits-panel').hidden)));
  await S.context.close();
}

check('no errors', errors.length === 0, errors.slice(0, 5).join(' | '));
await browser.close();
await campus.stop();
console.log(`${count - failed} of ${count} credits checks passed.`);
process.exit(failed ? 1 : 0);
