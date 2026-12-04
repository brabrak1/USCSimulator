// How a browser copes with a crowd of real players: one browser joins the
// campus with the full student population, its frame times and draw calls are
// measured alone, and then again with 99 simulated players gathered around it
// (scripts/load-test-multiplayer.mjs, walking, running, jumping, riding and
// flying in one place: the worst case). The server is measured separately
// by the load test; this is only the browser drawing.
//   npm run server ; npx vite --port 5288      (in other terminals)
//   URL=http://localhost:5288 node scripts/check-render-crowd.mjs [--seconds 15] [--npc 400] [--headed]
// Headless Chromium draws with the machine's GPU through ANGLE here; the GPU it reports is printed,
// so numbers from a software renderer are not mistaken for a real browser's.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_DIR ? path.join(process.env.PLAYWRIGHT_DIR, 'node_modules', 'playwright') : 'playwright');
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const URL = process.env.URL ?? 'http://localhost:5173';
const SECONDS = Number(arg('seconds', 15)), NPC = arg('npc', '400');
const AT = { x: 158, z: 77 }; // open ground in front of Doheny Library
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ headless: !process.argv.includes('--headed'), args: ['--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
// The game's own work in each frame (every requestAnimationFrame callback's run time), apart from waiting for the display
await context.addInitScript(() => {
  const raf = window.requestAnimationFrame.bind(window);
  window.__frameWork = [];
  window.requestAnimationFrame = (callback) => raf((t) => { const s = performance.now(); callback(t); window.__frameWork.push(performance.now() - s); });
});
const page = await context.newPage();
await page.goto(`${URL}/?debug&online&npc=${NPC}&time=12`);
await page.waitForFunction(() => window.__debug && window.__debug.state === 'intro', null, { timeout: 300000, polling: 300 });
await page.fill('.intro-name-input', 'Viewer');
await page.click('.intro-explore');
await page.waitForFunction(() => window.__debug.state === 'choosing' && window.__debug.startMap.ready, null, { timeout: 60000, polling: 100 });
await page.evaluate(([x, z]) => window.__debug.chooseStart(x, z), [AT.x, AT.z]);
await page.waitForFunction(() => window.__debug.state === 'exploring', null, { timeout: 60000, polling: 100 });
const gpu = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const ext = gl?.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'; });

// Frame times (requestAnimationFrame) and what each frame drew, over `seconds`
async function measure(label) {
  // Face the gathering, a little downward, from where the viewer stands
  await page.evaluate(([x, z]) => { const w = window.__debug.walkControls, at = w.position; w.look(Math.atan2(-(x - at.x), -(z - at.z + 6)), 0.15); }, [AT.x, AT.z]);
  await wait(1500);
  const result = await page.evaluate((seconds) => new Promise((resolve) => {
    window.__frameWork.length = 0;
    const deltas = [], calls = [], triangles = []; let last = performance.now(); const end = last + seconds * 1000;
    const info = window.__debug.renderer.info;
    function frame(t) {
      deltas.push(t - last); last = t; calls.push(info.render.calls); triangles.push(info.render.triangles);
      if (t < end) requestAnimationFrame(frame); else resolve({ deltas, calls, triangles, work: window.__frameWork.filter((v) => v > 0.05) });
    }
    requestAnimationFrame(frame);
  }), SECONDS);
  const d = result.deltas.slice(1).sort((a, b) => a - b), q = (p) => d[Math.min(d.length - 1, Math.floor(p * d.length))];
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  const remotes = await page.evaluate(() => window.__debug.multiplayer.remotes.info());
  const heap = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null);
  const w = result.work.sort((a, b) => a - b), wq = (p) => w[Math.min(w.length - 1, Math.floor(p * w.length))];
  const row = { label, work: { mean: mean(w), p95: wq(0.95), p99: wq(0.99) }, fps: 1000 / mean(d), frameMs: { mean: mean(d), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: d.at(-1) }, over33ms: d.filter((v) => v > 33.4).length / d.length, drawCalls: Math.round(mean(result.calls)), triangles: Math.round(mean(result.triangles)), remotes, heapMB: heap };
  console.log(`${label}: ${row.fps.toFixed(1)} fps; frame ${row.frameMs.mean.toFixed(1)} ms mean, ${row.frameMs.p95.toFixed(1)} p95, ${row.frameMs.p99.toFixed(1)} p99, ${row.frameMs.max.toFixed(0)} max; ${(row.over33ms * 100).toFixed(1)}% of frames over 33 ms`);
  console.log(`   the game's work in a frame (CPU): ${row.work.mean.toFixed(1)} ms mean, ${row.work.p95.toFixed(1)} p95, ${row.work.p99.toFixed(1)} p99 (of the 16.7 ms a 60 Hz frame allows)`);
  console.log(`   ${row.drawCalls} draw calls, ${(row.triangles / 1e6).toFixed(2)} M triangles a frame; players: ${remotes.players} known, ${remotes.figures} full figures, ${remotes.crowd} simple figures, ${remotes.tags} name tags, ${remotes.scooters} scooters, ${remotes.drones} drones${heap ? `; JS heap ${heap.toFixed(0)} MB` : ''}`);
  return row;
}

console.log(`browser: Chromium, ${gpu}; 1280 x 720; ${NPC} students; ${SECONDS} s each`);
const alone = await measure('alone (students only)');

// 99 players gather around the viewer
const bots = spawn(process.execPath, [path.join(ROOT, 'scripts', 'load-test-multiplayer.mjs'), '--clients', '99', '--crowd', '1', '--at', `${AT.x},${AT.z}`, '--seconds', String(SECONDS + 40)], { stdio: ['ignore', 'pipe', 'inherit'] });
let botLog = ''; bots.stdout.on('data', (d) => { botLog += d; });
await page.waitForFunction(() => window.__debug.multiplayer.remotes.info().players >= 95, null, { timeout: 60000, polling: 500 });
await wait(8000); // every figure built
// Also under the worst moment: the crowd as some of it rides and flies (wait for both to be on show)
await page.waitForFunction(() => { const i = window.__debug.multiplayer.remotes.info(); return i.scooters >= 5 && i.drones >= 2; }, null, { timeout: 30000, polling: 250 }).catch(() => {});
const crowded = await measure('99 players gathered around (plus the students)');
bots.kill('SIGINT');
await browser.close();
console.log(`cost of the crowd: ${(crowded.work.mean - alone.work.mean).toFixed(1)} ms more of the game's work a frame on average, ${crowded.drawCalls - alone.drawCalls} more draw calls`);
if (process.argv.includes('--json')) console.log(JSON.stringify({ gpu, alone, crowded }, null, 2));
