// Finds invisible walls: stretches of collision that stop a person standing
// on the ground where nothing is drawn. Run with:
//   node scripts/audit-collision.mjs [--all] [--json file] [id ...]
// It loads the game's own buildings and collision without a browser, takes
// every drawn triangle that reaches into a standing person's height range
// (0.15 to 1.6 m above the ground) and marks the ground cells under it. Then
// it walks along every collision edge that blocks at that height. Where an
// edge runs for more than MIN_RUN meters with nothing drawn within NEAR
// meters of it, that is reported, with how open it is behind the edge.
// The drawn set is everything the building layers draw (walls, glass,
// railings, posts); fountains and Village furniture are outlines only here.
import { writeFile } from 'node:fs/promises';
import { loadWorld } from './nav/world.mjs';

const CELL = 0.2; // meters per grid cell of the drawn map
const NEAR = 0.45; // a drawn surface this close to an edge backs it
const MIN_RUN = 0.8; // shorter unbacked stretches are ignored (posts, corners)
const BAND = [0.15, 1.6]; // heights a standing person fills, above the street

const args = process.argv.slice(2);
const only = args.filter((a) => !a.startsWith('--') && !a.endsWith('.json'));
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;

const world = await loadWorld();

// ---------- what is drawn at standing height ----------
const drawn = new Set();
const key = (cx, cz) => cx * 100003 + cz;
const mark = (x, z) => drawn.add(key(Math.floor(x / CELL), Math.floor(z / CELL)));
function clipToBand(tri) { // Sutherland-Hodgman against lo <= y <= hi
  let poly = tri;
  for (const [limit, keep] of [[BAND[0], (y) => y >= BAND[0]], [BAND[1], (y) => y <= BAND[1]]]) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      if (keep(p[1])) out.push(p);
      if (keep(p[1]) !== keep(q[1])) { const t = (limit - p[1]) / (q[1] - p[1]); out.push([p[0] + (q[0] - p[0]) * t, limit, p[2] + (q[2] - p[2]) * t]); }
    }
    poly = out;
    if (poly.length < 3 && !(poly.length === 2)) return poly;
  }
  return poly;
}
let triangles = 0;
world.mesh.traverse((child) => {
  if (!child.isMesh) return;
  const p = child.geometry.attributes.position;
  for (let i = 0; i < p.count; i += 3) {
    const tri = [0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]);
    const ys = tri.map((v) => v[1]);
    if (Math.max(...ys) < BAND[0] || Math.min(...ys) > BAND[1]) continue;
    triangles++;
    const poly = clipToBand(tri);
    if (poly.length < 2) continue;
    // the outline of the clipped piece, seen from above, sampled every half cell
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k], b = poly[(k + 1) % poly.length];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / (CELL / 2)));
      for (let s = 0; s <= n; s++) mark(a[0] + ((b[0] - a[0]) * s) / n, a[2] + ((b[2] - a[2]) * s) / n);
    }
  }
});
const drawnNear = (x, z, r = NEAR) => {
  const c = Math.ceil(r / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) if (drawn.has(key(cx + i, cz + j)) && Math.hypot(i * CELL, j * CELL) <= r + CELL) return true;
  return false;
};

// Raised ground (a terrace or stair, solid down to the street) backs an edge on its own
const raised = (x, z) => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([dx, dz]) => world.surfaces.heightAt(x + dx, z + dz) > 0.4);

// ---------- walk every blocking edge ----------
const findings = [];
for (const solid of world.collision.solids) {
  if (only.length && !only.includes(solid.id)) continue;
  if (!(solid.y1 > BAND[0] + 0.01 && solid.y0 < BAND[1])) continue; // does not stop a standing person on the street
  if (String(solid.id).startsWith('furniture/') || String(solid.id).startsWith('village/bench') || String(solid.id).startsWith('fountain/')) continue; // drawn outside the building layers
  for (const ring of solid.rings) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      const n = Math.max(1, Math.round(length / 0.2));
      let run = null;
      const flush = () => {
        if (run && run.length >= MIN_RUN) {
          // How open is it behind the edge? Look 1.5 m in, across the middle of the stretch
          const mx = (run.from[0] + run.to[0]) / 2, mz = (run.from[1] + run.to[1]) / 2;
          const nx = -(b.z - a.z) / length, nz = (b.x - a.x) / length; // one side of the edge
          const open = [1, -1].map((side) => !drawnNear(mx + nx * side * 1.5, mz + nz * side * 1.5, 0.6));
          findings.push({ id: solid.id, length: Math.round(run.length * 10) / 10, from: run.from.map((v) => Math.round(v * 10) / 10), to: run.to.map((v) => Math.round(v * 10) / 10), y: [solid.y0, solid.y1], openBothSides: open[0] && open[1] });
        }
        run = null;
      };
      for (let s = 0; s <= n; s++) {
        const x = a.x + ((b.x - a.x) * s) / n, z = a.z + ((b.z - a.z) * s) / n;
        const nx = (-(b.z - a.z) / length) * 0.08, nz = ((b.x - a.x) / length) * 0.08;
        const buried = world.collision.solidAt(x + nx, z + nz, BAND[0], BAND[1]) && world.collision.solidAt(x - nx, z - nz, BAND[0], BAND[1]); // solid on both sides: an inner edge
        if (buried || drawnNear(x, z) || raised(x, z)) { flush(); continue; }
        if (!run) run = { from: [x, z], to: [x, z], length: 0 };
        run.length += s ? length / n : 0; run.to = [x, z];
      }
      flush();
    }
  }
}
// ---------- the other way round: drawn at standing height, but nothing blocks ----------
// Drawn cells (outside every solid that stops a standing person, not over a
// walkable surface) more than PASS meters from any blocking edge: a body can
// walk through what is drawn there. Reported as clusters.
const PASS = 0.25;
const passThrough = [];
if (!args.includes('--no-reverse')) {
  const seen = new Set();
  const blockingNear = (x, z) => {
    let hit = false;
    for (const s of world.collision.solidsIn(x - 1, z - 1, x + 1, z + 1)) {
      if (!(s.y1 > BAND[0] + 0.01 && s.y0 < BAND[1])) continue;
      if (world.collision.solidAt(x, z, BAND[0], BAND[1])) return true;
      for (const ring of s.rings) for (let i = 0; i < ring.length && !hit; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz;
        const t = l ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l)) : 0;
        if (Math.hypot(x - a.x - t * dx, z - a.z - t * dz) < PASS + 0.3) hit = true;
      }
      if (hit) return true;
    }
    return false;
  };
  const cells = [...drawn].map((k) => { const cx = Math.round(k / 100003); return [cx, k - cx * 100003]; });
  const open = new Set();
  for (const [cx, cz] of cells) {
    const x = (cx + 0.5) * CELL, z = (cz + 0.5) * CELL;
    if (only.length) { const hit = world.collision.solidsIn(x - 3, z - 3, x + 3, z + 3).some((s) => only.includes(s.id)); if (!hit) continue; }
    if (world.surfaces.levelsAt(x, z).length > 1 || world.surfaces.heightAt(x, z) !== 0) continue; // stairs and terraces are drawn there
    if (!blockingNear(x, z)) open.add(key(cx, cz));
  }
  for (const k of open) {
    if (seen.has(k)) continue;
    const stack = [k], cluster = []; seen.add(k);
    while (stack.length) {
      const c = stack.pop(); cluster.push(c);
      const cx = Math.round(c / 100003), cz = c - cx * 100003;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = key(cx + i, cz + j); if (open.has(n) && !seen.has(n)) { seen.add(n); stack.push(n); } }
    }
    if (cluster.length < 3) continue;
    const xs = cluster.map((c) => (Math.round(c / 100003) + 0.5) * CELL), zs = cluster.map((c, i) => (c - Math.round(c / 100003) * 100003 + 0.5) * CELL);
    const near = world.collision.solidsIn(Math.min(...xs) - 15, Math.min(...zs) - 15, Math.max(...xs) + 15, Math.max(...zs) + 15).map((s) => s.id).filter((id) => !String(id).startsWith('furniture'));
    passThrough.push({ cells: cluster.length, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)].map((v) => Math.round(v * 10) / 10), near: [...new Set(near)].slice(0, 3) });
  }
  passThrough.sort((p, q) => q.cells - p.cells);
}

findings.sort((p, q) => (q.openBothSides - p.openBothSides) || q.length - p.length);
const byId = {};
for (const f of findings) (byId[f.id] ??= []).push(f);
console.log(`${triangles} drawn triangles reach standing height; ${findings.length} unbacked stretches of collision in ${Object.keys(byId).length} solids`);
const rows = Object.entries(byId).map(([id, list]) => [id, list.reduce((s, f) => s + f.length, 0), list.filter((f) => f.openBothSides).length, list]).sort((p, q) => q[1] - p[1]);
for (const [id, total, open, list] of rows.slice(0, args.includes('--all') ? rows.length : 40)) {
  console.log(`${id.padEnd(28)} ${total.toFixed(1).padStart(6)} m unbacked in ${list.length} stretches, ${open} open on both sides`);
  if (only.length || args.includes('--all')) for (const f of list.slice(0, 30)) console.log(`    ${f.length.toFixed(1).padStart(5)} m  (${f.from}) -> (${f.to})${f.openBothSides ? '  OPEN BOTH SIDES' : ''}`);
}
if (passThrough.length) {
  console.log(`\n${passThrough.length} places where something is drawn at standing height but nothing blocks (largest first):`);
  for (const p of passThrough.slice(0, args.includes('--all') ? passThrough.length : 40)) console.log(`  ${String(p.cells).padStart(5)} cells  x ${p.box[0]}..${p.box[2]}, z ${p.box[1]}..${p.box[3]}  near ${p.near.join(', ')}`);
}
if (jsonOut) await writeFile(jsonOut, JSON.stringify({ findings, passThrough }, null, 1));
