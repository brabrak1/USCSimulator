// Gives every entrance one can go in by a door to see. Entrances whose building already has one drawn there
// are listed in entrances-with-doors.json (looked at one by one, 2026-12-31); at each of the others this looks,
// in the real campus in a real browser, for the nearest stretch of wall that has room for a door, and writes
// src/interiors/door-spots.js (drawn by src/interiors/entrance-doors.js). Where the door stands is the
// university's map of entrances; what it looks like is a guess.
// Run again after buildings, entrances or interiors change. Needs the dev server (npx vite --port 5288, or set
// URL) and Playwright (PLAYWRIGHT_DIR, as for npm run check-browser). --look <folder>: also pictures of them all.
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';

const URL_ = process.env.URL ?? 'http://localhost:5288', look = process.argv.includes('--look') ? process.argv[process.argv.indexOf('--look') + 1] : null;
const require = createRequire(process.env.PLAYWRIGHT_DIR ? `${process.env.PLAYWRIGHT_DIR.replace(/\/$/, '')}/node_modules/` : import.meta.url);
const { chromium } = require('playwright');
const have = JSON.parse(await readFile(new URL('./entrances-with-doors.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 480, height: 384 } })).newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`${URL_}/?debug&npc=0&time=12`);
await page.waitForFunction(() => window.__debug?.state === 'intro', null, { timeout: 120000, polling: 300 });
await page.evaluate(() => window.__debug.startExploring(false));
await page.waitForFunction(() => window.__debug.state === 'choosing' && window.__debug.startMap.ready, null, { timeout: 60000, polling: 100 });

const found = await page.evaluate(async (have) => {
  const THREE = await import('/node_modules/.vite/deps/three.js'), { BUILDINGS } = await import('/src/interiors/index.js'), CELL = 8;
  window.THREE_ = THREE;
  // The campus's triangles, by where they are
  const cells = new Map(), scene = window.__debug.scene;
  for (const mesh of scene.getObjectByName('buildings').children) {
    if (!mesh.isMesh || mesh.isInstancedMesh) continue;
    const { index, attributes: { position } } = mesh.geometry, n = (index ?? position).count / 3;
    for (let t = 0; t < n; t++) {
      const p = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(position, index ? index.getX(t * 3 + k) : t * 3 + k));
      const xs = p.map((q) => q.x / CELL), zs = p.map((q) => q.z / CELL), x0 = Math.floor(Math.min(...xs)), x1 = Math.floor(Math.max(...xs)), z0 = Math.floor(Math.min(...zs)), z1 = Math.floor(Math.max(...zs));
      if (Math.min(...p.map((q) => q.y)) > 6 || (x1 - x0) * (z1 - z0) > 400) continue;
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = `${x},${z}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); }
    }
    await new Promise((r) => setTimeout(r, 0));
  }
  const ray = new THREE.Ray(), hit = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  // How far a wall is from (x, y, z) in direction (dx, dz), and which way it faces -> { far, nx, nz } or null
  function wall(x, y, z, dx, dz, reach) {
    ray.origin.set(x, y, z); ray.direction.set(dx, 0, dz);
    const near = new Set(); for (let s = 0; s <= reach + 2; s += 2) for (const p of cells.get(`${Math.floor((x + dx * s) / CELL)},${Math.floor((z + dz * s) / CELL)}`) ?? []) near.add(p);
    let best = null;
    for (const p of near) { if (!ray.intersectTriangle(p[0], p[1], p[2], false, hit)) continue; const far = hit.distanceTo(ray.origin); if (far < (best?.far ?? reach)) best = { far, p }; }
    if (!best) return null;
    a.subVectors(best.p[1], best.p[0]); b.subVectors(best.p[2], best.p[0]); a.cross(b); a.y = 0;
    if (a.length() < 1e-6) return null;
    a.normalize(); if (a.x * dx + a.z * dz > 0) a.negate();
    return { far: best.far, nx: a.x, nz: a.z };
  }
  const doors = [], none = [], all = [];
  for (const { id, doors: entrances } of BUILDINGS) for (const { at, to, out } of entrances) {
    all.push({ id, at });
    if (have[id]?.some(([x, z]) => Math.hypot(x - at.x, z - at.z) < 1)) continue;
    const yaw = out?.yaw ?? Math.atan2(to.x - at.x, to.z - at.z);
    let best = null;
    for (const [reach, turns] of [[2.5, [0]], [4, [0, 0.5, -0.5, Math.PI / 2, -Math.PI / 2]], [12, [0, 0.4, -0.4, Math.PI / 2, -Math.PI / 2, Math.PI]]]) {
      for (const turn of turns) {
        const ix = Math.sin(yaw + turn), iz = Math.cos(yaw + turn), first = wall(at.x, at.y + 1.1, at.z, ix, iz, reach);
        if (!first || first.nx * ix + first.nz * iz > -0.6) continue;
        // Straight at that wall: how deep it is every 10 cm to either side, at four heights
        const { nx, nz } = first, deep = [];
        for (let i = -32; i <= 32; i++) { const x = at.x + nz * i * 0.1, z = at.z - nx * i * 0.1, col = [0.4, 1.1, 1.8, 2.25].map((h) => wall(x, at.y + h, z, -nx, -nz, reach + 1)?.far ?? null); deep.push(col.includes(null) ? null : [Math.min(...col), Math.max(...col)]); }
        // The widest door there is room for, close by; then one that hides an uneven piece of wall
        for (const [half, aside, uneven] of [[10, 10, 0.12], [6, 12, 0.12], [10, 22, 0.12], [6, 22, 0.12], [10, 10, 0.45], [6, 22, 0.45], [6, 22, 1.2]]) {
          for (let s = 0; s <= aside && !best; s++) for (const side of s ? [s, -s] : [0]) {
            const span = deep.slice(Math.max(0, 32 + side - half), 32 + side + half + 1);
            if (span.length < 2 * half + 1 || span.includes(null)) continue;
            const front = Math.min(...span.map((d) => d[0])), back = Math.max(...span.map((d) => d[1]));
            if (back - front > uneven) continue;
            best = { id, at: `${at.x},${at.z}`, x: at.x + nz * side * 0.1 - nx * front, z: at.z - nx * side * 0.1 - nz * front, y: at.y, yaw: Math.atan2(nx, nz), leaves: half > 6 ? 2 : 1, from: front, aside: side * 0.1, back: back - front };
            break;
          }
          if (best) break;
        }
        if (best) break;
      }
      if (best) break;
    }
    if (best) doors.push(best); else none.push(`${id} ${at.x.toFixed(1)},${at.z.toFixed(1)}`);
  }
  // Entrances side by side share a door
  const kept = [];
  for (const d of doors.sort((p, q) => q.leaves - p.leaves)) if (!kept.some((k) => Math.abs(k.y - d.y) < 1.5 && Math.hypot(k.x - d.x, k.z - d.z) < (k.leaves + d.leaves) * 0.52 + 0.1)) kept.push(d);
  return { kept, made: doors.length, none, all: all.length };
}, have);
const cm = (v) => Math.round(v * 100) / 100;
await writeFile(new URL('../src/interiors/door-spots.js', import.meta.url), `// Made by scripts/build-entrance-doors.mjs. Doors drawn where a building has none of its own at an entrance:
// [x, y, z, the way it faces, leaves], the middle of its foot on the wall. Scene meters.
export const DOOR_SPOTS = [\n${found.kept.map((d) => `  [${[d.x, d.y, d.z].map(cm).join(', ')}, ${Math.round(d.yaw * 1000) / 1000}, ${d.leaves}],`).join('\n')}\n];\n`);
console.log(`${found.all} entrances: ${found.all - found.made - found.none.length} have a door of their own, ${found.made} get one (${found.kept.length} drawn, some shared), ${found.none.length} have no wall near`);
for (const line of found.none) console.log(`  no wall: ${line}`);
const far = found.kept.filter((d) => d.from > 5); if (far.length) console.log(`  more than 5 m from where E works: ${far.map((d) => `${d.id} ${d.from.toFixed(1)} at ${d.at}`).join("; ")}`);

if (look) { // three-quarter views, as a walker might see them
  await page.reload(); await page.waitForFunction(() => window.__debug?.state === 'intro', null, { timeout: 120000, polling: 300 });
  await page.evaluate(() => window.__debug.startExploring(false)); await page.waitForFunction(() => window.__debug.state === 'choosing' && window.__debug.startMap.ready, null, { timeout: 60000, polling: 100 });
  await page.evaluate(() => window.__debug.chooseStart(20, 8)); await page.waitForFunction(() => window.__debug.state === 'exploring', null, { timeout: 60000, polling: 100 });
  for (let s = 0; s * 96 < found.kept.length; s++) {
    const url = await page.evaluate(async (part) => {
      const THREE = await import('/node_modules/.vite/deps/three.js'), D = window.__debug, W = 160, H = 128, canvas = document.createElement('canvas'), g = canvas.getContext('2d'), cam = new THREE.PerspectiveCamera(50, 1.25, 0.2, 300);
      canvas.width = 12 * W; canvas.height = 8 * (H + 12); g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height);
      for (const [i, d] of part.entries()) {
        const nx = Math.sin(d.yaw), nz = Math.cos(d.yaw);
        cam.position.set(d.x + nx * 5 + nz * 2, d.y + 1.9, d.z + nz * 5 - nx * 2); cam.lookAt(d.x, d.y + 1.4, d.z); cam.updateMatrixWorld();
        D.renderer.render(D.scene, cam); g.drawImage(D.renderer.domElement, (i % 12) * W, Math.floor(i / 12) * (H + 12), W - 2, H);
        g.fillStyle = '#000'; g.font = '10px sans-serif'; g.fillText(`${d.id.slice(4)} ${d.from.toFixed(1)} ${d.aside.toFixed(1)} ${d.back.toFixed(1)}`, (i % 12) * W + 2, Math.floor(i / 12) * (H + 12) + H + 9);
        if (i % 12 === 0) await new Promise((r) => setTimeout(r, 0));
      }
      return canvas.toDataURL('image/jpeg', 0.85);
    }, found.kept.slice(s * 96, (s + 1) * 96));
    await writeFile(`${look}/new-doors-${s}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  }
}
await browser.close();
