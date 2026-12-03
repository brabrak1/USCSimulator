// Checks height-aware collision on the real campus with the real mover (no
// browser): passages that were invisible walls, the walls beside them, low
// rails that can be jumped, tall ones that cannot, ceilings, falls, levels
// above and below one another, sprinting into thin things, and every
// Coliseum entrance. Run with: node scripts/check-collision.mjs
// Add --list to print every result, not only failures.
import { loadWorld } from './nav/world.mjs';
import { createMover } from '../src/player/mover.js';
import { PLAYER, WALK_SPEED, RUN_SPEED } from '../src/config.js';
import { entranceRoutes, aisleNear, rowR, rowY, tunnelShape, floorAt, ceilingOf, TUNNELS, TUNNEL, stepGeometry, stepOverTunnel } from '../src/landmarks/coliseum-access.js';
import { S, N, CROSS_AISLE, at, point, polar } from '../src/landmarks/coliseum-geometry.js';
import { CAMPUS_GRID } from '../src/landmarks/campus-grid.js';

const LIST = process.argv.includes('--list');
const world = await loadWorld();
const DT = 1 / 60;
let failed = 0, count = 0;
function check(name, ok, detail = '') {
  count++;
  if (!ok) { failed++; console.error(`FAILED: ${name} ${detail}`); } else if (LIST) console.log(`ok: ${name} ${detail}`);
}
const fmt = (s) => `(${s.x.toFixed(2)}, ${s.y.toFixed(2)}, ${s.z.toFixed(2)})`;
const grid = (x, z) => { const c = Math.cos(CAMPUS_GRID.angle), s = Math.sin(CAMPUS_GRID.angle); return { x: x * c + z * s, z: -x * s + z * c }; };

// A mover standing at (x, z); `from`: stand on the highest level at most a step above it
function at0(x, z, from = 0) { const m = createMover(world); m.teleport(x, z, from); return m; }
// Steers toward each point in turn; each(state) after every step. Returns { ok, state }
function walk(m, points, { speed = WALK_SPEED, timeout = 30, dt = DT, each, jumpWhen } = {}) {
  for (const p of points) {
    let t = 0;
    while (Math.hypot(p.x - m.state.x, p.z - m.state.z) > 0.25) {
      if (t > timeout) return { ok: false, state: m.state, target: p };
      const jump = jumpWhen?.(m.state) ?? false;
      m.step(dt, { x: p.x - m.state.x, z: p.z - m.state.z, speed, jump });
      each?.(m.state);
      t += dt;
    }
  }
  for (let t = 0; t < 1.5 && !m.state.grounded; t += dt) m.step(dt, {}); // finish any fall
  return { ok: true, state: m.state };
}
// Pushes in a direction for a while (into a wall)
function push(m, dx, dz, seconds, speed = WALK_SPEED, opts = {}) {
  for (let t = 0; t < seconds; t += opts.dt ?? DT) m.step(opts.dt ?? DT, { x: dx, z: dz, speed, jump: opts.jumpWhen?.(m.state) ?? false });
  for (let t = 0; t < 2 && !m.state.grounded; t += DT) m.step(DT, {});
  return m.state;
}
const solidsOf = (id) => world.collision.solids.filter((s) => s.id === id);
// Each ring of an outline, with its own height range
function ringsOf(id, pred = () => true) {
  const out = [];
  for (const s of solidsOf(id)) for (const ring of s.rings) if (pred(s, ring)) out.push({ ring, y0: s.y0, y1: s.y1 });
  return out;
}
// A thin ring's middle, its long direction and its normal
function axisOf(ring) {
  let best = null;
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b.x - a.x, b.z - a.z); if (!best || l > best.l) best = { a, b, l }; }
  const cx = ring.reduce((s, p) => s + p.x, 0) / ring.length, cz = ring.reduce((s, p) => s + p.z, 0) / ring.length;
  const dx = (best.b.x - best.a.x) / best.l, dz = (best.b.z - best.a.z) / best.l;
  return { cx, cz, dx, dz, nx: -dz, nz: dx, length: best.l };
}
const side = (ax, s) => Math.sign((s.x - ax.cx) * ax.nx + (s.z - ax.cz) * ax.nz);

// ---------- 1. passages that were invisible walls, both ways ----------
// Every landmark hands over the crossings of its own openings, made from the
// same opening lists that draw and block them (arches, doorways, recesses,
// covered walks: see openingPassages() in landmarks/kit-solids.js). Each open
// one is walked both ways; its ends must be clear ground, and the body must
// never be inside a solid on the way.
const inSolid = (s) => world.collision.buildingAt(s.x, s.z, s.y) !== null;
const groundNear = (p, y) => { const h = world.surfaces.heightAt(p.x, p.z, y + 0.45); return Math.abs(h - y) < 0.46 ? h : null; };
const passages = world.outlines.flatMap((o) => (o.passages ?? []).map((p) => ({ ...p, id: o.id })));
check('landmarks hand over their passages', passages.length > 50, `${passages.length}`);
const byKind = (kind) => passages.filter((p) => p.kind === kind);
let facing = 0;
for (const p of byKind('open')) {
  // Arches whose outside is another building's wall (the Dauterive arcade against its neighbor): nothing to walk through to
  const other = world.collision.buildingAt(p.a.x, p.a.z, p.y);
  if (other && other !== p.id) { facing++; continue; }
  for (const [label, a, b] of [['one way', p.a, p.b], ['back', p.b, p.a]]) {
    const ya = groundNear(a, p.y);
    const m = ya === null ? null : at0(a.x, a.z, ya + 0.05);
    if (!m || inSolid(m.state)) { check(`passage open: ${p.name} (${label})`, false, `start ${a.x.toFixed(1)}, ${a.z.toFixed(1)} is not clear ground at ${p.y}`); continue; }
    let entered = null;
    const r = walk(m, [b], { timeout: 3 + (1.5 * Math.hypot(b.x - a.x, b.z - a.z)) / WALK_SPEED, each: (s) => { if (!entered && inSolid(s)) entered = fmt(s); } });
    check(`passage open: ${p.name} (${label})`, r.ok && !entered && Math.abs(m.state.y - p.y) < 0.5, !r.ok ? `stopped at ${fmt(r.state)}` : entered ? `went inside a solid at ${entered}` : `ended at ${fmt(m.state)}`);
  }
}

if (LIST) console.log(`${facing} arches face another building's wall and were skipped`);

// ---------- 2. the walls, piers, doors and glass beside them still block ----------
// Each wide piece of wall between openings (and the shut doors and glass the
// landmarks name) is walked into from every side that has clear ground: the
// body stops at the first solid on the line and never ends up inside one.
let blockedTried = 0;
for (const p of byKind('blocked')) {
  for (const [label, a, b] of [['from outside', p.a, p.b], ['from inside', p.b, p.a]]) {
    const ya = groundNear(a, p.y);
    if (ya === null) continue;
    const m = at0(a.x, a.z, ya + 0.05);
    if (inSolid(m.state)) continue;
    const length = Math.hypot(b.x - a.x, b.z - a.z), wallAt = world.collision.raycast(a.x, a.z, b.x, b.z, ya + 0.3, ya + 0.3, 0.2);
    const s = push(m, b.x - a.x, b.z - a.z, 4);
    const progress = ((s.x - a.x) * (b.x - a.x) + (s.z - a.z) * (b.z - a.z)) / length;
    blockedTried++;
    check(`still blocks: ${p.name} (${label})`, wallAt < 1 && progress <= wallAt * length + 0.01 && !inSolid(s), `wall at ${(wallAt * length).toFixed(2)} m, got to ${progress.toFixed(2)} m`);
  }
}
check('wall pieces beside the passages were tried', blockedTried > 20, `${blockedTried}`);
for (const p of byKind('pier')) { // piers and columns narrower than a body: solid where they stand, and in the way
  const solidThere = world.collision.solidAt(p.c.x, p.c.z, p.y + 0.3, p.y + 1.5);
  const hit = world.collision.raycast(p.a.x, p.a.z, p.b.x, p.b.z, p.y + 1, p.y + 1, 0.2);
  check(`still blocks: ${p.name}`, solidThere !== null && hit < 1, solidThere ? `line hits at ${hit.toFixed(2)}` : 'no solid at its middle');
}
for (const p of byKind('rail')) { // rails across openings: walking stops at them
  const ya = groundNear(p.b, p.y);
  if (ya === null) continue;
  const m = at0(p.b.x, p.b.z, ya + 0.05), s = push(m, p.a.x - p.b.x, p.a.z - p.b.z, 3);
  const length = Math.hypot(p.a.x - p.b.x, p.a.z - p.b.z), progress = ((s.x - p.b.x) * (p.a.x - p.b.x) + (s.z - p.b.z) * (p.a.z - p.b.z)) / length;
  check(`still blocks walking: ${p.name}`, progress < length / 2 && Math.abs(s.y - ya) < 0.05, `got to ${progress.toFixed(2)} of ${length.toFixed(2)} m`);
}
{ // New North's link wing: undrawn before, now a drawn wall
  const m = at0(312.5, -69.8), s = push(m, 318.6 - 312.5, -72.8 + 69.8, 6);
  check('still blocks: New North link wing wall', !inSolid(s) && Math.hypot(318.6 - s.x, -72.8 - s.z) > 1, `ended at ${fmt(s)}`);
}

// ---------- 3. low rails: block walking, can be jumped; 4. tall ones cannot ----------
// Picks one ring of an outline whose top is `top` (to within 2 cm) and crosses its middle
function crossing(id, top, { pick = 0, from = null } = {}) {
  const rings = ringsOf(id, (s) => Math.abs(s.y1 - top) < 0.02).sort((p, q) => axisOf(q.ring).length - axisOf(p.ring).length);
  const r = rings[pick];
  if (!r) return null;
  const ax = axisOf(r.ring);
  // Which side is higher ground (where a person stands behind a rail)?
  const pt = (d) => ({ x: ax.cx + ax.nx * d, z: ax.cz + ax.nz * d });
  const h = (d) => world.surfaces.heightAt(pt(d).x, pt(d).z);
  const s = from ?? (h(1) >= h(-1) ? 1 : -1);
  return { ax, start: (d) => pt(s * d), end: (d) => pt(-s * d), high: Math.max(h(1), h(-1)), low: Math.min(h(1), h(-1)), top };
}
function railTest(name, id, top, { jumpable, from = null, pick = 0 }) {
  const c = crossing(id, top, { from, pick });
  if (!c) { check(`${name}: found`, false, `no ring of ${id} with top ${top}`); return; }
  const startY = (d) => world.surfaces.heightAt(c.start(d).x, c.start(d).z);
  { // walking into it: stopped
    const m = at0(c.start(1).x, c.start(1).z, startY(1));
    const y0 = m.state.y, s = push(m, c.end(1).x - c.start(1).x, c.end(1).z - c.start(1).z, 3);
    check(`${name}: blocks walking (top ${(top - y0).toFixed(2)} m above the feet)`, side(c.ax, s) === side(c.ax, c.start(1)), `ended at ${fmt(s)}`);
  }
  { // a running jump: over (jumpable) or not
    const m = at0(c.start(4).x, c.start(4).z, startY(4));
    const dist = (st) => Math.abs((st.x - c.ax.cx) * c.ax.nx + (st.z - c.ax.cz) * c.ax.nz);
    let pressed = false;
    // pressed so the top of the jump (0.3 s after take-off, 2.4 m on at a run) comes over the rail
    const s = push(m, c.end(1).x - c.start(1).x, c.end(1).z - c.start(1).z, 2.2, RUN_SPEED, { jumpWhen: (st) => (!pressed && st.grounded && dist(st) < 2.45 ? (pressed = true) : false) });
    const over = side(c.ax, s) !== side(c.ax, c.start(1));
    check(`${name}: a running jump ${jumpable ? 'clears it' : 'does not clear it'}`, over === jumpable && s.grounded, `ended at ${fmt(s)}, ${over ? 'over' : 'not over'}`);
    if (jumpable && over) check(`${name}: lands on the other side at its ground`, Math.abs(s.y - world.surfaces.heightAt(s.x, s.z, s.y + 0.01, 0.02)) < 0.05 || Math.abs(s.y - world.collision.supportAt(s.x, s.z, s.y, 0.02, 0.15)) < 0.05, `y ${s.y.toFixed(2)}`);
  }
}
railTest('Leavey terrace parapet (0.45 m)', 'usc/LVL', 1.25, { jumpable: true });
railTest('Doheny terrace wall, from the terrace (0.95 m)', 'usc/DML', 2.75, { jumpable: true });
railTest('Dauterive deck rail (1.03 m)', 'usc/VPD', 6.03, { jumpable: true, from: -1 });
railTest('Tutor arcade rail (1.0 m)', 'usc/TCC', 3.1, { jumpable: true });
railTest('Doheny terrace wall, from the street (2.75 m)', 'usc/DML', 2.75, { jumpable: false, from: -1 });
railTest('Rawlinson field fence (2 m)', 'usc/RWS', 2.0, { jumpable: false });
{ // a seating tier too tall to step onto (0.42 m): walking stops, a jump lands on top
  const c = crossing('usc/TCC', 0.42, { from: null });
  const ring = ringsOf('usc/TCC', (s) => Math.abs(s.y1 - 0.42) < 0.02).map((r) => r.ring)[0];
  const cx = ring.reduce((t, p) => t + p.x, 0) / ring.length, cz = ring.reduce((t, p) => t + p.z, 0) / ring.length;
  const outside = [c.start(1.5), c.end(1.5)].find((p) => world.collision.buildingAt(p.x, p.z, 0) === null && world.surfaces.heightAt(p.x, p.z, 0.45) === 0);
  const m = at0(outside.x, outside.z), s = push(m, cx - outside.x, cz - outside.z, 2);
  check('Tutor union seating tier (0.42 m): blocks walking', s.y === 0, fmt(s));
  const m2 = at0(outside.x, outside.z); let pressed = false;
  const s2 = push(m2, cx - outside.x, cz - outside.z, 1.2, WALK_SPEED, { jumpWhen: (st) => (!pressed ? (pressed = true) : false) });
  check('Tutor union seating tier (0.42 m): a jump lands on top of a tier', s2.y > 0.4 && Math.abs(s2.y / 0.42 - Math.round(s2.y / 0.42)) < 0.05 && s2.grounded, fmt(s2));
}
// The Coliseum's railing along the peristyle deck, from the deck at a slice between aisles
const deckRail = (() => {
  const k = 150.5, r = at.rTop(k), [cx, cz] = point(k, r + 0.2), [ox, oz] = point(k, r + 5);
  const l = Math.hypot(ox - cx, oz - cz), nx = (ox - cx) / l, nz = (oz - cz) / l;
  const ax = { cx, cz, nx, nz };
  return { ax, start: (d) => ({ x: cx + nx * d, z: cz + nz * d }), end: (d) => ({ x: cx - nx * d, z: cz - nz * d }) };
})();
{
  const c = deckRail;
  const m = at0(c.start(1).x, c.start(1).z), s = push(m, -c.ax.nx, -c.ax.nz, 3);
  check('Coliseum deck railing (1.06 m): blocks walking from the deck', side(c.ax, s) === side(c.ax, c.start(1)) && s.y === 0, fmt(s));
  const dist = (st) => Math.abs((st.x - c.ax.cx) * c.ax.nx + (st.z - c.ax.cz) * c.ax.nz);
  const m2 = at0(c.start(4).x, c.start(4).z); let pressed = false;
  const s2 = push(m2, -c.ax.nx, -c.ax.nz, 2.2, RUN_SPEED, { jumpWhen: (st) => (!pressed && st.grounded && dist(st) < 2.45 ? (pressed = true) : false) });
  check('Coliseum deck railing (1.06 m): a running jump does not clear it', side(c.ax, s2) === side(c.ax, c.start(1)), fmt(s2));
}

// ---------- 5. ceilings: a jump without room bumps ----------
{ // The Moon's carport: 2.5 m clear
  const p = grid(1003 - 2.25, 3 - 3.5), m = at0(p.x, p.z);
  let top = 0, bumped = false;
  m.step(DT, { jump: true });
  for (let t = 0; t < 1.2; t += DT) { const vy = m.state.vy; m.step(DT, {}); top = Math.max(top, m.state.y); if (vy > 0 && m.state.vy === 0 && !m.state.grounded) bumped = true; }
  check('a jump in the carport bumps its ceiling', bumped && top <= 2.5 - PLAYER.height + 0.02 && m.state.grounded && m.state.y === 0, `feet reached ${top.toFixed(2)}`);
}

// ---------- 6. landing, and falling where it is open ----------
{
  // the first spot near the middle of campus with street-level ground and nothing within 3 m, at any height
  let spot = null;
  for (let r = 0; r < 200 && !spot; r += 2) for (let a = 0; a < 16 && !spot; a++) {
    const x = Math.cos((a / 16) * 2 * Math.PI) * r, z = Math.sin((a / 16) * 2 * Math.PI) * r;
    if (world.surfaces.heightAt(x, z, 3) === 0 && world.collision.solidsIn(x - 3, z - 3, x + 3, z + 3).every((sd) => !(sd.box[0] < x + 3 && sd.box[2] > x - 3 && sd.box[1] < z + 3 && sd.box[3] > z - 3)) && world.surfaces.ceilingAbove(x, z, 0) === Infinity) spot = { x, z };
  }
  const m = at0(spot.x, spot.z); m.step(DT, { jump: true });
  let top = 0;
  for (let t = 0; t < 1.5; t += DT) { m.step(DT, {}); top = Math.max(top, m.state.y); }
  check('a jump on open ground rises the full jump height and lands where it began', m.state.grounded && m.state.y === 0 && Math.abs(top - PLAYER.jumpHeight) < 0.03 && m.state.x === spot.x, `${fmt(m.state)}, feet reached ${top.toFixed(2)}`);
}
{ // walking off a raised edge with nothing in the way falls: off the Coliseum's front row onto the field
  const k = 150.5, [x, z] = point(k, (rowR(k, 0) + rowR(k, 1)) / 2), [fx, fz] = point(k, at.rIn(k) - 3);
  const m = at0(x, z, Infinity), y0 = m.state.y;
  let fell = false, landed = false;
  const w = walk(m, [{ x: fx, z: fz }], { each: (st) => { if (!st.grounded && st.vy < -2) fell = true; if (st.landed) landed = true; } });
  check('walking off the front row falls onto the field and lands', w.ok && fell && landed && Math.abs(m.state.y - S.field) < 0.02 && y0 > S.field + 1, `from ${y0.toFixed(2)} to ${m.state.y.toFixed(2)}`);
}

// ---------- 7. upper and lower levels over one another, no snapping ----------
const routes = new Map(entranceRoutes().map((r) => [r.id, r]));
{
  const t = TUNNELS.find((x) => x.id === 'T20'), kc = t.ks + 1, sh = tunnelShape(t, kc);
  // a row of seats that roofs the tunnel
  let row = null;
  for (let i = CROSS_AISLE; i < 36 && row === null; i++) if (stepOverTunnel(t.ks, i, -1) === 'deck' && stepOverTunnel(t.ks + 1, i, -1) === 'deck' && rowR(kc, i) > sh.rZero) row = i;
  const r = (rowR(kc, row) + rowR(kc, row + 1)) / 2;
  const under = point(kc, r);
  { // in the tunnel under that row: stays on the floor, a jump does not lift it onto the seats
    const r0 = routes.get('T20'), m = at0(r0.portal.x, r0.portal.z);
    let worst = 0;
    const w = walk(m, [{ x: under[0], z: under[1] }], { each: (s) => { if (s.grounded) worst = Math.max(worst, Math.abs(s.y - floorAt(sh, Math.hypot(s.x - S.center[0], s.z - S.center[1])))); } });
    check('walking in a tunnel under seats keeps to its floor', w.ok && worst < 0.06, `worst ${worst.toFixed(2)} m off the floor`);
    let top = 0; m.step(DT, { jump: true });
    for (let t2 = 0; t2 < 1.5; t2 += DT) { m.step(DT, {}); top = Math.max(top, m.state.y); }
    check('a jump under the seats comes back down to the floor', m.state.grounded && Math.abs(m.state.y - floorAt(sh, r)) < 0.06 && top < floorAt(sh, r) + TUNNEL.height - PLAYER.height + 0.05, `feet ${m.state.y.toFixed(2)}, top ${top.toFixed(2)}, seats at ${rowY(kc, row + 1).toFixed(2)}`);
  }
  { // along that row of seats, across the tunnel (following the row round the oval): stays on the row
    const along = [];
    for (let k = t.ks - 1.5; k <= t.ks + 3.5; k += 0.5) { const [x, z] = point(k, (rowR(k, row) + rowR(k, row + 1)) / 2); along.push({ x, z }); }
    const m = at0(along[0].x, along[0].z, Infinity);
    let worst = 0, lowest = Infinity;
    const w = walk(m, along.slice(1), { each: (s) => { const { k } = polar(s.x, s.z); worst = Math.max(worst, Math.abs(s.y - rowY(k, row + 1))); lowest = Math.min(lowest, s.y); } });
    check('walking along seats over a tunnel stays on the seats', w.ok && worst < 0.06 && lowest > floorAt(sh, r) + TUNNEL.height, w.ok ? `worst ${worst.toFixed(2)} m off the row, lowest ${lowest.toFixed(2)}` : `stopped at ${fmt(w.state)}`);
  }
}

// ---------- 8. sprinting (and slow frames) never skip through thin things ----------
for (const [name, id, top] of [['Rawlinson fence', 'usc/RWS', 2.0], ['Coliseum deck railing', null, 1.06], ['Doheny terrace wall from the street', 'usc/DML', 2.75]]) {
  for (const dt of [1 / 60, 1 / 15]) {
    const c = id ? crossing(id, top, name.includes('street') ? { from: -1 } : {}) : deckRail;
    const m = at0(c.start(3).x, c.start(3).z, world.surfaces.heightAt(c.start(3).x, c.start(3).z));
    const s = push(m, c.end(1).x - c.start(1).x, c.end(1).z - c.start(1).z, 2, RUN_SPEED, { dt, jumpWhen: (st) => st.grounded });
    check(`sprinting and jumping at ${name} (frames of ${(dt * 1000).toFixed(0)} ms) stays on its side`, side(c.ax, s) === side(c.ax, c.start(1)), fmt(s));
  }
}
{ // ...and into a tunnel's thin wall, from inside the tunnel
  // where seats roof it on both sides (3.5 m above its floor: too high to jump out)
  const t = TUNNELS.find((x) => x.id === 'T5'), kc = t.ks + 1, sh = tunnelShape(t, kc), r = (rowR(kc, 32) + rowR(kc, 33)) / 2;
  const [x, z] = point(kc, r), [wx, wz] = point(t.ks - 2, r);
  for (const dt of [1 / 60, 1 / 15]) {
    const m = at0(x, z, floorAt(sh, r) + 0.2);
    const s = push(m, wx - x, wz - z, 1.5, RUN_SPEED, { dt, jumpWhen: (st) => st.grounded });
    const inTunnel = Math.abs(s.y - floorAt(sh, Math.hypot(s.x - S.center[0], s.z - S.center[1]))) < 0.3;
    check(`sprinting at a tunnel wall (frames of ${(dt * 1000).toFixed(0)} ms) stays in the tunnel`, inTunnel, fmt(s));
  }
}

// ---------- 9. every Coliseum entrance: in, out, into the bowl, to the field ----------
const crossAislePoint = (kf) => { const r = (rowR(kf, CROSS_AISLE - 1) + rowR(kf, CROSS_AISLE)) / 2; const [x, z] = point(kf, r); return { x, z }; };
function toField(m, kc) {
  // along the cross aisle to the nearest aisle, down it, and off the front row onto the field
  const ka = aisleNear(Math.floor(kc)), pts = [];
  const steps = Math.ceil(Math.abs(ka + 0.5 - kc) / 0.5);
  for (let i = 1; i <= steps; i++) pts.push(crossAislePoint(kc + ((ka + 0.5 - kc) * i) / steps));
  for (let i = CROSS_AISLE - 1; i >= 0; i--) { const [x, z] = point(ka + 0.5, (rowR(ka + 0.5, i) + rowR(ka + 0.5, i + 1)) / 2); pts.push({ x, z }); }
  const [fx, fz] = point(ka + 0.5, at.rIn(ka + 0.5) - 4); pts.push({ x: fx, z: fz });
  return walk(m, pts, { timeout: 20 });
}
for (const r of entranceRoutes()) {
  const m = at0(r.street.x, r.street.z);
  const inn = walk(m, [r.portal, r.deepest, r.inside], { timeout: 40 });
  check(`Coliseum ${r.id}: in from the street`, inn.ok && Math.abs(m.state.y - r.inside.y) < 0.08, inn.ok ? `y ${m.state.y.toFixed(2)}` : `stopped at ${fmt(inn.state)}`);
  const m2 = at0(r.inside.x, r.inside.z, r.inside.y + 0.1);
  const out = walk(m2, [r.deepest, r.portal, r.street], { timeout: 40 });
  check(`Coliseum ${r.id}: out to the street`, out.ok && m2.state.y === 0, out.ok ? '' : `stopped at ${fmt(out.state)}`);
  if (!r.field) {
    const m3 = at0(r.inside.x, r.inside.z, r.inside.y + 0.1);
    const f = toField(m3, r.slices[0] + 1);
    check(`Coliseum ${r.id}: on into the bowl and down to the field`, f.ok && Math.abs(m3.state.y - S.field) < 0.05, f.ok ? '' : `stopped at ${fmt(f.state)}`);
  } else {
    check('Coliseum field tunnel: reaches the field', inn.ok && Math.abs(m.state.y - S.field) < 0.05, fmt(m.state));
  }
}
{ // the peristyle: through the gateway arch onto the deck, through the railing's gap at an aisle, down to the field
  const kc = (180.3 / 360) * N, back = 153.5;
  const p = (k, r) => { const [x, z] = point(k, r); return { x, z }; };
  const m = at0(...Object.values(p(kc, back + 8)));
  const ka = 147 + 0.5;
  const pts = [p(kc, back - 2), p(ka, at.rTop(ka) + 1.2)];
  for (let i = 35; i >= 0; i--) pts.push(p(ka, (rowR(ka, i) + rowR(ka, i + 1)) / 2));
  pts.push(p(ka, at.rIn(ka) - 4));
  const w = walk(m, pts, { timeout: 30 });
  check('Coliseum peristyle: through the arch, onto the deck, down an aisle to the field', w.ok && Math.abs(m.state.y - S.field) < 0.05, w.ok ? '' : `stopped at ${fmt(w.state)}`);
  const m2 = at0(...Object.values(p(kc, back - 2)));
  const s = push(m2, ...Object.values(p(kc + 1.5, at.rTop(kc) - 2)).map((v, i) => v - Object.values(p(kc, back - 2))[i]), 4);
  check('Coliseum peristyle deck: the railing still blocks between aisles', Math.hypot(s.x - S.center[0], s.z - S.center[1]) > at.rTop(kc) + 0.2, fmt(s));
}
{ // from the field back out: to the field tunnel and up to the street
  const r = routes.get('field'), m = at0(r.inside.x, r.inside.z, S.field);
  const w = walk(m, [r.deepest, r.portal, r.street], { timeout: 40 });
  check('Coliseum: from the field out through the field tunnel', w.ok && m.state.y === 0, w.ok ? '' : fmt(w.state));
}

// School of Cinematic Arts (landmarks/cinema.js): the entrance pavilion, the
// vaulted passage under the south wing, the courtyard arcades and the lane
// gateways can be walked through; the shut gates and the piers cannot.
{
  const through = [
    ['pavilion, middle arch', [256, -230.45], [246, -230.45]],
    ['pavilion, west arch', [256, -234.65], [246, -234.65]],
    ['pavilion, east arch', [256, -226.25], [246, -226.25]],
    ['passage under the south wing, middle aisle', [208.5, -230.4], [228, -230.4]],
    ['passage under the south wing, side aisle', [208.5, -233.7], [228, -233.7]],
    ['west arcade, along under it', [226.5, -241.2], [250.5, -241.2]],
    ['east arcade, in through an arch', [234, -224.5], [234, -219.4]],
    ['east lane gateway', [208.4, -196], [208.4, -188]],
    ['west lane gateway', [207.95, -265], [207.95, -273]],
    ['south lane gateway', [189, -230.35], [181, -230.35]],
  ];
  for (const [name, [x0, z0], [x1, z1]] of through) {
    const m = at0(...Object.values(grid(x0, z0)));
    const w = walk(m, [grid(x1, z1)], { timeout: 20 });
    check(`Cinematic Arts: walks through the ${name}`, w.ok && m.state.y < 0.2, w.ok ? '' : fmt(w.state));
  }
  const shut = [
    ['the gated screen west of the pavilion', [255, -238.5], [250, -238.5]],
    ['the gated screen east of the pavilion', [255, -219.6], [250, -219.6]],
    ['a pier of the west arcade', [228, -236], [228, -241.5]],
    ['a shut side gate of the east lane gateway', [206.05, -196], [206.05, -188]],
  ];
  for (const [name, [x0, z0], [x1, z1]] of shut) {
    const m = at0(...Object.values(grid(x0, z0)));
    const w = walk(m, [grid(x1, z1)], { timeout: 6 });
    check(`Cinematic Arts: ${name} blocks walking`, !w.ok, fmt(m.state));
  }
}

console.log(failed ? `${failed} of ${count} collision checks FAILED` : `${count} collision checks passed`);
if (failed) process.exitCode = 1;
