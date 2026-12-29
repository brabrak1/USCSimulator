// A side-by-side picture of a building: photo | before | after, from the same
// viewpoints, plus two views from the air. For looking at changes, not a check.
//   node scripts/compare-building.mjs usc/WPH                 last commit against the working tree
//   node scripts/compare-building.mjs usc/WPH --before 159a5a0  another commit as "before"
//   node scripts/compare-building.mjs usc/WPH --view 135,-194,178  an extra eye-level view first: scene x,z,bearing[,elevation[,width in degrees]]; repeatable
// Writes reference/comparisons/<id>.png (git-ignored: the photos are private).
// "Before" is drawn from a temporary git worktree, so nothing in this folder is
// touched. Needs Playwright, as check-browser.mjs does (PLAYWRIGHT_DIR), and
// reference/building-data/; photos come from reference/building-photos/.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const at = args.indexOf('--before');
const before = at >= 0 ? args.splice(at, 2)[1] : 'HEAD';
const extra = [];
for (let i; (i = args.indexOf('--view')) >= 0;) {
  const [x, z, bearing, elev = 3, hfov = 75] = (args.splice(i, 2)[1] ?? '').split(',').map(Number);
  if (![x, z, bearing, elev, hfov].every(Number.isFinite)) { console.error('--view needs x,z,bearing[,elevation[,width]]'); process.exit(1); }
  extra.push({ title: 'Close up', x, z, y: 1.7, bearing, elev, hfov });
}
const id = args[0];
if (!id || !before) { console.error('Usage: node scripts/compare-building.mjs <record id> [--before <commit>]'); process.exit(1); }
let chromium;
try { ({ chromium } = createRequire(process.env.PLAYWRIGHT_DIR ? `${process.env.PLAYWRIGHT_DIR.replace(/\/$/, '')}/node_modules/` : import.meta.url)('playwright')); } catch { console.error('Playwright was not found: set PLAYWRIGHT_DIR to a folder whose node_modules has it.'); process.exit(1); }

const W = 1100, H = 800, PHOTOS = 4;
const file = id.replaceAll('/', '-');
const building = JSON.parse(await readFile(path.join(ROOT, 'reference/building-data', `${file}.json`), 'utf8'));
const photoFolder = path.join(ROOT, 'reference/building-photos', file);
const { photos } = JSON.parse(await readFile(path.join(photoFolder, 'index.json'), 'utf8').catch(() => '{"photos":[]}'));

const views = photos.filter((p) => p.camera).slice(0, PHOTOS).map((p) => ({ title: `Street, ${p.file.replace(/^\d+-|\.jpg$/g, '').replaceAll('-', ' ')}`, photo: path.join(photoFolder, p.file), ...p.camera }));
views.unshift(...extra);
// From the air, on two opposite corners, far enough back to see all of it
const all = building.footprint.flatMap(([outer]) => outer);
const xs = all.map((p) => p[0]), zs = all.map((p) => p[1]);
const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
const top = Math.max(building.drawnHeight, ...building.parts.map((p) => p.height));
const back = Math.max(Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)), top) * 1.25 + 12;
for (const [name, side] of [['south-east', 135], ['north-west', 315]]) {
  const r = (side * Math.PI) / 180, y = top * 0.6 + back * 0.55;
  views.push({ title: `Air, from ${name}`, x: cx + Math.sin(r) * back, z: cz - Math.cos(r) * back, y, bearing: (side + 180) % 360, elev: (-Math.atan2(y - top * 0.45, back) * 180) / Math.PI, hfov: 55 });
}

process.env.MP_DEV_SERVER = '0'; // the campus server is not needed
const temp = await mkdtemp(path.join(tmpdir(), 'compare-'));
const tree = path.join(temp, 'before');
const servers = [];
let browser;
async function shoot(root) {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.js'), logLevel: 'error', cacheDir: path.join(temp, `cache${servers.length}`), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
  servers.push(server);
  await server.listen();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error(`page error (${root === ROOT ? 'after' : 'before'}): ${e.message.slice(0, 300)}`));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug&npc=0&time=16`);
  await page.waitForFunction(() => window.__debug?.state === 'intro', null, { timeout: 120000, polling: 250 });
  await page.evaluate(() => { window.__debug.freeze(); document.querySelectorAll('body > *:not(canvas)').forEach((e) => (e.style.display = 'none')); });
  const shots = [];
  for (const v of views) {
    await page.evaluate(({ v, W, H }) => {
      const d = window.__debug, cam = d.camera, b = (v.bearing * Math.PI) / 180, e = (v.elev * Math.PI) / 180;
      cam.aspect = W / H; cam.near = 0.2;
      cam.fov = (2 * Math.atan(Math.tan((v.hfov * Math.PI) / 360) * (H / W)) * 180) / Math.PI;
      cam.updateProjectionMatrix();
      cam.position.set(v.x, v.y, v.z); cam.up.set(0, 1, 0);
      cam.lookAt(v.x + Math.sin(b) * Math.cos(e) * 100, v.y + Math.sin(e) * 100, v.z - Math.cos(b) * Math.cos(e) * 100);
      d.trees?.regroup?.(cam.position); d.grass?.update?.(cam.position, 0, 'walk');
    }, { v, W, H });
    await page.waitForTimeout(600);
    shots.push(await page.screenshot({ type: 'jpeg', quality: 90 }));
  }
  await page.close();
  return shots;
}

try {
  execFileSync('git', ['worktree', 'add', '--detach', '--quiet', tree, before], { cwd: ROOT });
  await symlink(path.join(ROOT, 'node_modules'), path.join(tree, 'node_modules'));
  browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const [old, now] = await Promise.all([shoot(tree), shoot(ROOT)]);
  const image = (data) => `<img src="data:image/jpeg;base64,${data.toString('base64')}">`;
  const text = (s) => String(s).replace(/[&<]/g, (c) => (c === '&' ? '&amp;' : '&lt;'));
  const rows = await Promise.all(views.map(async (v, i) => `<h2>${text(v.title)}</h2><div class="row">${v.photo ? image(await readFile(v.photo)) : '<div class="none">no photo of this view</div>'}${image(old[i])}${image(now[i])}</div>`));
  const page = await browser.newPage({ viewport: { width: 2100, height: 1200 }, deviceScaleFactor: 1 });
  await page.setContent(`<style>body{margin:0;padding:28px;background:#16181c;color:#fff;font:24px Helvetica,Arial,sans-serif}h1{margin:0 0 14px;font-size:44px}h2{margin:20px 0 8px;font-size:22px;color:#b8bec8;font-weight:400}
    .row{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.row img,.none{width:100%;aspect-ratio:${W}/${H};display:block}.none{display:grid;place-items:center;background:#22252b;color:#777}.head{font-weight:700}.head div:nth-child(2){color:#e0a070}.head div:nth-child(3){color:#7fd49a}</style>
    <h1>${text(building.shortName ?? building.name ?? id)} <span style="color:#777">${text(id)}</span></h1><div class="row head"><div>REAL PHOTO</div><div>BEFORE</div><div>AFTER</div></div>${rows.join('')}`);
  const out = path.join(ROOT, 'reference/comparisons', `${file}.png`);
  await mkdir(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, fullPage: true });
  console.log(`reference/comparisons/${file}.png`);
} finally {
  await browser?.close();
  await Promise.all(servers.map((s) => s.close()));
  try { execFileSync('git', ['worktree', 'remove', '--force', tree], { cwd: ROOT }); } catch { /* it was never made */ }
  await rm(temp, { recursive: true, force: true });
}
process.exit(0);
