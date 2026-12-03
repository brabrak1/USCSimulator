// Checks the start of play without a browser (src/deploy.js, src/ui/intro.js
// and index.html): after a spot is chosen on the starting map, the steps run
// in order (put down behind the cover, frames drawn there, the cover fades,
// then play begins), only once however many clicks arrive, an invalid choice
// does nothing, and a step that fails hands the map back so another spot can
// be chosen. Also that the opening screen has a state that hides the menu
// under the dark fade, and that main.js removes the opening screen once the
// starting map covers the screen (the cause of the old flash: the map faded
// away onto the menu, which then faded out over the game).
// Run with: node scripts/check-deploy.mjs
import { readFileSync } from 'node:fs';
import { createDeployment } from '../src/deploy.js';

let failed = 0, count = 0;
function check(name, ok, detail = '') {
  count++;
  if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); }
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 1));
const good = { ok: true, x: 10, y: 0, z: 20 };

// A stand-in screen: what is covered and what has happened, in order
function screen({ failAt = null, slow = 0 } = {}) {
  const log = [];
  const state = { covered: true, placedAt: null, frames: 0, playing: false, failures: 0 };
  const steps = {
    async place(spot) { log.push('place'); if (failAt === 'place') throw new Error('place'); state.placedAt = spot; },
    async settle() { log.push('settle'); for (let i = 0; i < 2 + slow; i++) { await tick(); state.frames++; } if (failAt === 'settle') throw new Error('settle'); },
    async reveal() { log.push('reveal'); if (!state.placedAt || state.frames < 2) log.push('REVEALED-EARLY'); await tick(); state.covered = false; },
    begin() { log.push('begin'); if (state.covered) log.push('BEGAN-COVERED'); state.playing = true; },
    fail() { state.failures++; log.push('fail'); },
  };
  return { log, state, deployment: createDeployment(steps) };
}

{
  const { log, state, deployment } = screen();
  const first = deployment.deploy(good);
  const again = deployment.deploy(good); // a second click while the first is under way
  check('a second click during deployment is ignored at once', deployment.busy && (await again) === false);
  check('the deployment completes', (await first) === true && state.playing);
  check('steps run in order: place, settle, reveal, begin', log.join(',') === 'place,settle,reveal,begin', log.join(','));
  check('the world is revealed only after the player is placed and frames are drawn there', !log.includes('REVEALED-EARLY'));
  check('play (the scooter message, the clock) begins only once uncovered', !log.includes('BEGAN-COVERED'));
  check('after it is done, more clicks do nothing', (await deployment.deploy(good)) === false && deployment.count === 1 && log.filter((s) => s === 'place').length === 1);
}
{
  const { log, deployment } = screen({ slow: 30 });
  const clicks = [];
  for (let i = 0; i < 10; i++) { clicks.push(deployment.deploy(good)); await tick(); }
  const results = await Promise.all(clicks);
  check('slow drawing: ten clicks, one deployment', results.filter(Boolean).length === 1 && deployment.count === 1 && log.filter((s) => s === 'place').length === 1, JSON.stringify(results));
}
{
  const { log, deployment } = screen();
  check('an invalid choice does nothing', (await deployment.deploy({ ok: false, why: 'building' })) === false && (await deployment.deploy(null)) === false && log.length === 0);
}
for (const failAt of ['place', 'settle']) {
  const { log, state, deployment } = screen({ failAt });
  const result = await deployment.deploy(good);
  check(`a failure in ${failAt}: handed back, nothing revealed or begun`, result === false && state.failures === 1 && state.covered && !state.playing && !deployment.busy && !deployment.done, log.join(','));
}
{
  // After a failure, choosing again works
  let fail = true;
  const log = [];
  const deployment = createDeployment({
    place() { log.push('place'); if (fail) { fail = false; throw new Error('once'); } },
    settle() {}, reveal() { log.push('reveal'); }, begin() { log.push('begin'); }, fail() { log.push('fail'); },
  });
  const a = await deployment.deploy(good), b = await deployment.deploy(good);
  check('after a failure, a new choice deploys', a === false && b === true && log.join(',') === 'place,fail,place,reveal,begin', log.join(','));
}

// ---------- the opening screen ----------
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const intro = readFileSync(new URL('../src/ui/intro.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
check('index.html: the covered state keeps the dark fade over everything', /#intro\[data-state="covered"\] \.intro-fade \{ opacity: 1; \}/.test(html));
check('index.html: the covered state hides the title, the buttons, the credits and the caption', /#intro\[data-state="covered"\] \.intro-center/.test(html) && /#intro\[data-state="covered"\] \.intro-credits/.test(html) && /#intro\[data-state="covered"\] \.intro-foot-left/.test(html));
check('index.html: the menu is shown only in the menu state', /#intro\[data-state="menu"\] \.intro-menu/.test(html) && /\.intro-menu, \.intro-error \{ opacity: 0;/.test(html));
check('intro.js: cover() and dismiss() exist', /cover\(seconds\)/.test(intro) && /dismiss\(\)/.test(intro));
const explore = main.slice(main.indexOf('async function startExploring'), main.indexOf('const deployment'));
const order = ['intro.cover(', 'startMap.show(', 'intro.dismiss('].map((s) => explore.indexOf(s));
check('main.js: Explore covers the menu, shows the starting map, then removes the opening screen', order.every((i) => i >= 0) && order[0] < order[1] && order[1] < order[2], JSON.stringify(order));
const deploySteps = main.slice(main.indexOf('const deployment'), main.indexOf('function beginAt'));
check('main.js: deployment never brings the opening screen back (no intro.leave or menu)', !/intro\.(leave|showMenu|fadeIn)\(/.test(deploySteps));
check('main.js: the scooter message and the clock start in begin, after the reveal', /begin\(\) \{[\s\S]*exploredFor = 0[\s\S]*clock\.resume\('screen'\)/.test(deploySteps) && deploySteps.indexOf('begin()') > deploySteps.indexOf('async reveal()'));
check('main.js: nothing else starts play from the starting map', (main.match(/state = 'exploring'/g) ?? []).length === 1);

console.log(failed ? `${failed} of ${count} start-of-play checks FAILED` : `All ${count} start-of-play checks passed`);
process.exit(failed ? 1 : 0);
